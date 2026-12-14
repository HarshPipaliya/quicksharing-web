export interface SharedFile {
  id: string;
  name: string;
  size: number;
  type: string;
}

type DownloadTarget = {
  write: (chunk: ArrayBuffer) => Promise<void>;
  close: () => Promise<void>;
  abort: () => Promise<void>;
};

type SavePicker = (options: { suggestedName: string }) => Promise<{
  createWritable: () => Promise<DownloadTarget>;
}>;

export const browserDownloadLimit = 512 * 1024 * 1024;
export const previewLimit = 64 * 1024 * 1024;
const catalogBatchSize = 16;
const chunkSize = 16 * 1024;
const windowSize = 512 * 1024;
const timeoutMs = 30_000;

export function formatBytes(bytes: number) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  const unit = Math.min(bytes > 0 ? Math.floor(Math.log(bytes) / Math.log(1024)) : 0, units.length - 1);
  return `${new Intl.NumberFormat("en", { maximumFractionDigits: unit ? 1 : 0 }).format(bytes / 1024 ** unit)} ${units[unit]}`;
}

export function previewKind(file: SharedFile) {
  if (/^image\/(avif|bmp|gif|jpeg|png|webp|x-icon)$/.test(file.type)) return "image";
  if (/^video\/(mp4|webm|ogg|quicktime)$/.test(file.type)) return "video";
  if (/^audio\/(mpeg|aac|wav|ogg|mp4|webm|x-m4a)$/.test(file.type)) return "audio";
  return null;
}

export function isMediaFile(file: File) {
  return /^(image|video|audio)\//i.test(file.type) ||
    /\.(avif|bmp|dng|gif|heic|heif|jpe?g|png|raw|tiff?|webp|3gp|avi|m4v|mkv|mov|mp4|mpeg|mpg|webm|aac|flac|m4a|mp3|oga|ogg|opus|wav)$/i.test(file.name);
}

export function safeName(value: string) {
  return value.replace(/[\\/:*?"<>|]/g, "_").replace(/^[. ]+|[. ]+$/g, "").slice(0, 220) || "file";
}

export async function openDownloadTarget(name: string) {
  const picker = (window as Window & { showSaveFilePicker?: SavePicker }).showSaveFilePicker;
  if (!picker) {
    throw new Error("This file exceeds the 512 MB browser download limit. Open this page in Chrome or Edge over HTTPS to save it directly to disk.");
  }

  const handle = await picker.call(window, { suggestedName: safeName(name) });
  return handle.createWritable();
}

function parseMessage(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "string" || value.length > 300_000) return null;
  try {
    const message: unknown = JSON.parse(value);
    return message && typeof message === "object" ? message as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

function isSharedFile(value: unknown): value is SharedFile {
  if (!value || typeof value !== "object") return false;
  const { id, name, size, type } = value as Record<string, unknown>;
  return typeof id === "string" && id.length <= 48 &&
    typeof name === "string" && name.length > 0 && name.length <= 255 &&
    typeof size === "number" && Number.isSafeInteger(size) && size >= 0 &&
    typeof type === "string" && type.length <= 128;
}

export function serveFiles(channel: RTCDataChannel, getFiles: () => ReadonlyMap<string, File>) {
  let busy = false;
  let catalogVersion = 0;
  let acknowledge: ((bytes: unknown) => void) | undefined;

  async function publishCatalog(version: number) {
    const files = Array.from(getFiles());
    channel.send(JSON.stringify({ action: "catalog:start" }));
    for (let offset = 0; offset < files.length; offset += catalogBatchSize) {
      const deadline = Date.now() + timeoutMs;
      while (channel.bufferedAmount > windowSize) {
        await new Promise((resolve) => setTimeout(resolve, 25));
        if (version !== catalogVersion || channel.readyState !== "open") return;
        if (Date.now() >= deadline) throw new Error("The file list could not be sent.");
      }
      const batch = files.slice(offset, offset + catalogBatchSize).map(([id, file]) => ({
        id,
        name: file.name.slice(0, 255),
        size: file.size,
        type: file.type.slice(0, 128),
      }));
      channel.send(JSON.stringify({ action: "catalog:batch", files: batch }));
    }
    channel.send(JSON.stringify({ action: "catalog:end" }));
  }

  function sendCatalog() {
    if (channel.readyState !== "open") return;
    const version = ++catalogVersion;
    void publishCatalog(version).catch(() => {
      if (version === catalogVersion) channel.close();
    });
  }

  function waitForReceipt(bytes: number) {
    return new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => {
        acknowledge = undefined;
        reject(new Error("The receiver stopped responding."));
      }, timeoutMs);
      acknowledge = (received) => {
        if (received !== bytes) return;
        clearTimeout(timeout);
        acknowledge = undefined;
        resolve();
      };
    });
  }

  async function sendFile(id: string, file: File) {
    busy = true;
    try {
      for (let offset = 0; offset < file.size; offset += chunkSize) {
        const chunk = await file.slice(offset, offset + chunkSize).arrayBuffer();
        const sent = offset + chunk.byteLength;
        channel.send(chunk);
        if (sent % windowSize === 0 && sent < file.size) await waitForReceipt(sent);
      }
      channel.send(JSON.stringify({ action: "complete", id }));
    } catch {
      if (channel.readyState === "open") channel.send(JSON.stringify({ action: "failed", id }));
    } finally {
      busy = false;
    }
  }

  channel.onmessage = ({ data }) => {
    const message = parseMessage(data);
    if (message?.action === "receipt") {
      acknowledge?.(message.bytes);
      return;
    }
    if (message?.action !== "request" || typeof message.id !== "string" || busy) return;
    const file = getFiles().get(message.id);
    if (file) void sendFile(message.id, file);
    else channel.send(JSON.stringify({ action: "failed", id: message.id }));
  };

  sendCatalog();
  return sendCatalog;
}

interface Transfer {
  file: SharedFile;
  target?: DownloadTarget;
  chunks: ArrayBuffer[];
  received: number;
  percent: number;
  onProgress: (percent: number) => void;
  resolve: (result: Blob | null) => void;
  reject: (error: Error) => void;
}

export function receiveFiles(channel: RTCDataChannel, onCatalog: (files: SharedFile[]) => void) {
  let transfer: Transfer | undefined;
  let catalog: Map<string, SharedFile> | undefined;
  let timeout: ReturnType<typeof setTimeout>;
  let queue = Promise.resolve();

  function fail(message: string) {
    clearTimeout(timeout);
    const active = transfer;
    transfer = undefined;
    if (!active) return;
    void active.target?.abort().catch(() => {});
    active.reject(new Error(message));
  }

  function refreshTimeout() {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      fail("The transfer timed out. Reconnect both devices and try again.");
      channel.close();
    }, timeoutMs);
  }

  async function handleMessage(data: unknown) {
    const active = transfer;
    if (data instanceof ArrayBuffer) {
      if (!active) return;
      const received = active.received + data.byteLength;
      if (received > active.file.size || data.byteLength > chunkSize || !data.byteLength) {
        throw new Error("Received an invalid file chunk.");
      }
      if (active.target) await active.target.write(data);
      else active.chunks.push(data);
      if (transfer !== active) return;

      active.received = received;
      const percent = Math.floor(100 * received / active.file.size);
      if (percent !== active.percent) active.onProgress(percent);
      active.percent = percent;
      if (received % windowSize === 0 && received < active.file.size) {
        channel.send(JSON.stringify({ action: "receipt", bytes: received }));
      }
      return;
    }

    const message = parseMessage(data);
    if (message?.action === "catalog:start") {
      catalog = new Map();
    } else if (message?.action === "catalog:batch" && catalog && Array.isArray(message.files)) {
      for (const file of message.files.slice(0, catalogBatchSize).filter(isSharedFile)) {
        catalog.set(file.id, file);
      }
    } else if (message?.action === "catalog:end" && catalog) {
      onCatalog(Array.from(catalog.values()));
      catalog = undefined;
    } else if (message?.action === "catalog" && Array.isArray(message.files)) {
      const files = message.files.filter(isSharedFile);
      onCatalog(Array.from(new Map(files.map((file) => [file.id, file])).values()));
    }
    if (!active || message?.id !== active.file.id) return;
    if (message.action === "failed") fail("The phone could not send this file. Select it again and retry.");
    if (message.action !== "complete") return;
    if (active.received !== active.file.size) throw new Error("The phone sent an incomplete file.");

    clearTimeout(timeout);
    if (active.target) await active.target.close();
    if (transfer !== active) return;
    transfer = undefined;
    active.resolve(active.target ? null : new Blob(active.chunks, { type: active.file.type }));
  }

  channel.onmessage = ({ data }) => {
    if (data instanceof ArrayBuffer && transfer) refreshTimeout();
    queue = queue.then(() => handleMessage(data)).catch((error: unknown) => {
      fail(error instanceof Error ? error.message : "The file transfer failed.");
      channel.close();
    });
  };
  channel.addEventListener("close", () => fail("The devices disconnected before the transfer finished."));

  return {
    fail,
    request(file: SharedFile, onProgress: (percent: number) => void, target?: DownloadTarget) {
      return new Promise<Blob | null>((resolve, reject) => {
        if (transfer || channel.readyState !== "open" || (!target && file.size > browserDownloadLimit)) {
          void target?.abort().catch(() => {});
          reject(new Error("This transfer cannot start. Check the connection and try again."));
          return;
        }
        transfer = { file, target, onProgress, chunks: [], received: 0, percent: 0, resolve, reject };
        try {
          channel.send(JSON.stringify({ action: "request", id: file.id }));
          refreshTimeout();
        } catch {
          fail("The devices disconnected before the transfer started.");
        }
      });
    },
  };
}
