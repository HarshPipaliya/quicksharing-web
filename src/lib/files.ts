export interface SharedFile {
  id: string;
  name: string;
  size: number | null;
  type: string;
  /** Gallery album or folder on the phone. */
  folder?: string;
}

type DownloadTarget = {
  write: (chunk: ArrayBuffer) => Promise<void>;
  close: () => Promise<void>;
  abort: () => Promise<void>;
};

type SavePicker = (options: { suggestedName: string }) => Promise<{
  createWritable: () => Promise<DownloadTarget>;
}>;

function savePicker() {
  return (window as Window & { showSaveFilePicker?: SavePicker }).showSaveFilePicker;
}

export function canSaveDirectly() {
  return typeof savePicker() === "function";
}

export const browserDownloadLimit = 512 * 1024 * 1024;
export const previewLimit = 128 * 1024 * 1024;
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
  // HEIC/HEIF photos are converted by the phone, which sends a JPEG copy for viewing.
  if (/^image\/(avif|bmp|gif|jpeg|png|webp|x-icon|heic|heif)$/.test(file.type)) return "image";
  if (file.type === "application/pdf") return "pdf";
  if (/^text\/(plain|csv|markdown|xml)$/.test(file.type) || file.type === "application/json" || /\.(txt|md|csv|json|log|xml)$/i.test(file.name)) return "text";
  if (/^video\/(mp4|webm|ogg|quicktime)$/.test(file.type)) return "video";
  if (/^audio\/(mpeg|aac|wav|ogg|mp4|webm|x-m4a)$/.test(file.type)) return "audio";
  return null;
}

type FileInfo = Pick<SharedFile, "name" | "type">;
type MediaCategory = "photos" | "videos" | "audio";
export type FileCategory = MediaCategory | "documents" | "apps";

export type DocumentKind = "pdf" | "docs" | "sheets" | "slides" | "text" | "archives" | "others";

/** Which Documents tab a file belongs to. */
export function documentKind(file: FileInfo): DocumentKind {
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  if (type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (/\.(docx?|odt|rtf|pages)$/.test(name) || /msword|wordprocessingml|opendocument\.text|rtf/.test(type)) return "docs";
  if (/\.(xlsx?|ods|csv|numbers)$/.test(name) || /ms-excel|spreadsheetml|opendocument\.spreadsheet|text\/csv/.test(type)) return "sheets";
  if (/\.(pptx?|odp|key)$/.test(name) || /ms-powerpoint|presentationml|opendocument\.presentation/.test(type)) return "slides";
  if (/\.(txt|md|json|xml|log)$/.test(name) || type.startsWith("text/") || type === "application/json" || type === "application/xml") return "text";
  if (/\.(zip|rar|7z|tar|gz|tgz|bz2|xz)$/.test(name) || /zip|rar|7z|tar|gzip/.test(type)) return "archives";
  return "others";
}

/** Stable cache key: ids are reassigned when the phone refreshes its list. */
export function fileKey(file: Pick<SharedFile, "id" | "name" | "size">) {
  return `${file.id}|${file.name}|${file.size ?? ""}`;
}

function mediaCategory(file: FileInfo): MediaCategory | undefined {
  const type = file.type.toLowerCase();
  if (type.startsWith("image/")) return "photos";
  if (type.startsWith("video/")) return "videos";
  if (type.startsWith("audio/")) return "audio";
  if (/\.(avif|bmp|dng|gif|heic|heif|jpe?g|png|raw|tiff?|webp)$/i.test(file.name)) return "photos";
  if (/\.(3gp|avi|m4v|mkv|mov|mp4|mpeg|mpg|ogv|webm)$/i.test(file.name)) return "videos";
  if (/\.(aac|flac|m4a|mp3|oga|ogg|opus|wav)$/i.test(file.name)) return "audio";
}

export function fileCategory(file: FileInfo): FileCategory {
  const media = mediaCategory(file);
  if (media) return media;
  if (/^application\/(vnd\.android\.package-archive|x-msdownload|x-apple-diskimage|x-msi)/i.test(file.type) ||
    /\.(apk|apks|xapk|aab|exe|msi|dmg|pkg|ipa|appimage)$/i.test(file.name)) return "apps";
  if (/^(text\/|application\/(pdf|msword|rtf|vnd\.(ms-(excel|powerpoint)|openxmlformats-officedocument|oasis\.opendocument)))/i.test(file.type) ||
    /\.(csv|docx?|epub|json|md|od[psft]|pdf|pptx?|rtf|txt|xlsx?|xml)$/i.test(file.name)) return "documents";
  // Archives, installers and every other file type live under Documents → Others.
  return "documents";
}

export function isMediaFile(file: File) {
  return mediaCategory(file) !== undefined;
}

export function safeName(value: string) {
  return value.replace(/[\\/:*?"<>|]/g, "_").replace(/^[. ]+|[. ]+$/g, "").slice(0, 220) || "file";
}

export async function openDownloadTarget(name: string) {
  const picker = savePicker();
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
  const { id, name, size, type, folder } = value as Record<string, unknown>;
  return typeof id === "string" && id.length <= 48 &&
    typeof name === "string" && name.length > 0 && name.length <= 255 &&
    (size === null || (typeof size === "number" && Number.isSafeInteger(size) && size >= 0)) &&
    typeof type === "string" && type.length <= 128 &&
    (folder === undefined || (typeof folder === "string" && folder.length <= 128));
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
    if (!file || (typeof message.limit === "number" && file.size > message.limit)) {
      channel.send(JSON.stringify({ action: "failed", id: message.id, reason: file ? "too-large" : "unavailable" }));
      return;
    }
    void sendFile(message.id, file);
  };

  sendCatalog();
  return sendCatalog;
}

interface Transfer {
  file: SharedFile;
  target?: DownloadTarget;
  expectedSize: number | null;
  limit: number;
  type: string;
  chunks: ArrayBuffer[];
  received: number;
  percent: number;
  onProgress: (percent: number) => void;
  resolve: (result: Blob | null) => void;
  reject: (error: Error) => void;
}

/** Where the phone's own file server can be reached on the local network. */
export interface DirectInfo { port: number; token: string; addresses: string[] }

function directInfo(value: unknown): DirectInfo | undefined {
  if (!value || typeof value !== "object") return undefined;
  const { port, token, addresses } = value as Record<string, unknown>;
  if (typeof port !== "number" || !Number.isInteger(port) || port < 1 || port > 65535) return undefined;
  if (typeof token !== "string" || !/^[a-f0-9]{16,128}$/.test(token)) return undefined;
  if (!Array.isArray(addresses)) return undefined;
  const hosts = addresses.filter((address): address is string =>
    typeof address === "string" && /^(10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(address)).slice(0, 6);
  return hosts.length ? { port, token, addresses: hosts } : undefined;
}

export interface ReceiverEvents {
  onCatalog: (files: SharedFile[]) => void;
  /** The person on the phone tapped Accept. `direct` is set when the phone offers fast local access. */
  onAccepted: (direct?: DirectInfo) => void;
  /** The person on the phone tapped Deny. */
  onDenied: () => void;
}

export function receiveFiles(channel: RTCDataChannel, { onCatalog, onAccepted, onDenied }: ReceiverEvents) {
  const thumbnails = new Map<string, (data: string | null) => void>();
  let accepted = false;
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

  function refreshTimeout(duration = timeoutMs) {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      fail("The transfer timed out. Reconnect both devices and try again.");
      channel.close();
    }, duration);
  }

  async function handleMessage(data: unknown) {
    const active = transfer;
    if (data instanceof ArrayBuffer) {
      if (!active) return;
      const received = active.received + data.byteLength;
      const size = active.expectedSize;
      if (size === null || received > size || data.byteLength > chunkSize || !data.byteLength) {
        throw new Error("Received an invalid file chunk.");
      }
      if (active.target) await active.target.write(data);
      else active.chunks.push(data);
      if (transfer !== active) return;

      active.received = received;
      const percent = Math.floor(100 * received / size);
      if (percent !== active.percent) active.onProgress(percent);
      active.percent = percent;
      if (received % windowSize === 0 && received < size) {
        channel.send(JSON.stringify({ action: "receipt", bytes: received }));
      }
      return;
    }

    const message = parseMessage(data);
    if (message?.action === "denied") {
      onDenied();
      return;
    }
    if (!accepted && (message?.action === "accepted" || message?.action === "catalog:start" || message?.action === "catalog")) {
      accepted = true;
      onAccepted(directInfo(message?.http));
    }
    if (!accepted) return;
    if ((message?.action === "thumb" || message?.action === "thumb:failed") && typeof message.id === "string") {
      const resolve = thumbnails.get(message.id);
      thumbnails.delete(message.id);
      const { type, data: image } = message;
      resolve?.(message.action === "thumb" && typeof image === "string" && /^[A-Za-z0-9+/=]+$/.test(image) && (type === "image/jpeg" || type === "image/png")
        ? `data:${type};base64,${image}` : null);
      return;
    }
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
    if (message.action === "preparing" && active.expectedSize === null) refreshTimeout(120_000);
    if (message.action === "begin") {
      const { size, type } = message;
      if (typeof size !== "number" || !Number.isSafeInteger(size) || size < 0 || size > active.limit ||
          (active.expectedSize !== null && active.expectedSize !== size) || active.received) {
        throw new Error("The phone sent an invalid file size.");
      }
      active.expectedSize = size;
      if (typeof type === "string" && type.length <= 128) active.type = type;
      refreshTimeout();
    }
    if (message.action === "failed") {
      fail(message.reason === "too-large"
        ? "This file is too large for this action. Try downloading it directly to disk in Chrome or Edge."
        : `The phone could not ${message.detail === "open" ? "open" : message.detail === "preview" ? "prepare" : "read"} this file. Keep Quick Sharing open on the phone, check that the file still exists, and try again.`);
    }
    if (message.action !== "complete") return;
    if (active.received !== active.expectedSize) throw new Error("The phone sent an incomplete file.");

    clearTimeout(timeout);
    if (active.target) await active.target.close();
    if (transfer !== active) return;
    transfer = undefined;
    active.resolve(active.target ? null : new Blob(active.chunks, { type: active.type }));
  }

  channel.onmessage = ({ data }) => {
    if (data instanceof ArrayBuffer && transfer) refreshTimeout();
    queue = queue.then(() => handleMessage(data)).catch((error: unknown) => {
      fail(error instanceof Error ? error.message : "The file transfer failed.");
      channel.close();
    });
  };
  channel.addEventListener("close", () => {
    fail("The devices disconnected before the transfer finished.");
    for (const resolve of thumbnails.values()) resolve(null);
    thumbnails.clear();
  });

  return {
    fail,
    /** Ask the phone to rebuild its file list (picks up new photos). The list arrives through onCatalog. */
    refresh() {
      if (channel.readyState === "open") channel.send(JSON.stringify({ action: "refresh" }));
    },
    /** Small preview image for the gallery, as a data URL, or null if the phone cannot make one. */
    requestThumbnail(file: SharedFile) {
      return new Promise<string | null>((resolve) => {
        if (channel.readyState !== "open") return resolve(null);
        const timer = setTimeout(() => { thumbnails.delete(file.id); resolve(null); }, 45_000);
        thumbnails.set(file.id, (data) => { clearTimeout(timer); resolve(data); });
        channel.send(JSON.stringify({ action: "thumb", id: file.id }));
      });
    },
    request(file: SharedFile, onProgress: (percent: number) => void, target?: DownloadTarget, limit = browserDownloadLimit, variant?: "preview") {
      return new Promise<Blob | null>((resolve, reject) => {
        const byteLimit = target ? Number.MAX_SAFE_INTEGER : limit;
        if (transfer || channel.readyState !== "open" || (file.size !== null && file.size > byteLimit)) {
          void target?.abort().catch(() => {});
          reject(new Error("This transfer cannot start. Check the connection and try again."));
          return;
        }
        transfer = {
          file, target, onProgress, expectedSize: file.size, limit: byteLimit, type: file.type,
          chunks: [], received: 0, percent: 0, resolve, reject,
        };
        try {
          channel.send(JSON.stringify({ action: "request", id: file.id, limit: byteLimit, ...(variant && { variant }) }));
          refreshTimeout();
        } catch {
          fail("The devices disconnected before the transfer started.");
        }
      });
    },
  };
}
