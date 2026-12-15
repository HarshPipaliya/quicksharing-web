"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { browserDownloadLimit, canSaveDirectly, fileCategory, fileKey, openDownloadTarget, previewKind, previewLimit, receiveFiles, safeName } from "@/lib/files";
import type { FileCategory, SharedFile } from "@/lib/files";
import { pairingLink } from "@/lib/pairing-link";
import { connectPeer } from "@/lib/peer";

export type PairingStatus =
  | { phase: "idle" | "starting" | "connecting" | "awaiting" | "connected" }
  | { phase: "waiting"; link: string; expiresAt: number }
  | { phase: "ended"; message: string };

export type FilterKey = FileCategory | "all";

export interface Viewer {
  file: SharedFile;
  /** Object URL once the content has arrived. */
  url?: string;
  /** What the object URL contains. */
  kind?: "image" | "video" | "audio" | "pdf";
  percent: number;
  error?: string;
}

interface Receiver {
  fail: (message: string) => void;
  refresh: () => void;
  requestThumbnail: (file: SharedFile) => Promise<string | null>;
  request: (file: SharedFile, onProgress: (percent: number) => void, target?: Parameters<ReturnType<typeof receiveFiles>["request"]>[2], limit?: number, variant?: "preview") => Promise<Blob | null>;
}

interface Pairing {
  status: PairingStatus;
  files: SharedFile[];
  grouped: Record<FilterKey, SharedFile[]>;
  catalogReady: boolean;
  syncing: boolean;
  notice: string;
  activeDownload?: { id: string; percent: number };
  viewer?: Viewer;
  /** Gallery thumbnails already received, by fileKey(). */
  thumbs: ReadonlyMap<string, string>;
  start: () => void;
  startNewSession: () => void;
  disconnect: () => void;
  /** Ask the phone to rescan its files. */
  sync: () => void;
  /** Ask the phone for a gallery thumbnail (deduplicated and queued). */
  loadThumbnail: (file: SharedFile) => void;
  /** Open the full-size viewer for a file. */
  view: (file: SharedFile) => void;
  closeViewer: () => void;
  download: (file: SharedFile) => Promise<void>;
}

const PairingContext = createContext<Pairing | null>(null);

export function usePairing() {
  const value = useContext(PairingContext);
  if (!value) throw new Error("usePairing must be used inside PairingProvider.");
  return value;
}

const emptyGroups = (): Record<FileCategory, SharedFile[]> => ({ photos: [], videos: [], audio: [], documents: [], apps: [], other: [] });
const maxParallelThumbnails = 4;

export function PairingProvider({ children }: { children: ReactNode }) {
  const [wanted, setWanted] = useState(false);
  const [session, setSession] = useState(0);
  const [status, setStatus] = useState<PairingStatus>({ phase: "idle" });
  const [files, setFiles] = useState<SharedFile[]>([]);
  const [catalogReady, setCatalogReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState("");
  const [activeDownload, setActiveDownload] = useState<{ id: string; percent: number }>();
  const [viewer, setViewer] = useState<Viewer>();
  const [thumbs, setThumbs] = useState<ReadonlyMap<string, string>>(new Map());
  const transfer = useRef<Receiver | undefined>(undefined);
  const busy = useRef(false);
  const requested = useRef(new Set<string>());
  const thumbQueue = useRef<SharedFile[]>([]);
  const thumbsInFlight = useRef(0);
  const previews = useRef(new Map<string, { url: string; kind: "image" | "video" | "audio" | "pdf" }>());

  const grouped = useMemo(() => {
    const result = emptyGroups();
    for (const file of files) result[fileCategory(file)].push(file);
    return { ...result, all: files };
  }, [files]);

  const clearCaches = useCallback(() => {
    for (const { url } of previews.current.values()) URL.revokeObjectURL(url);
    previews.current.clear();
    requested.current.clear();
    thumbQueue.current = [];
    thumbsInFlight.current = 0;
    setThumbs(new Map());
    setViewer(undefined);
  }, []);

  const pumpRef = useRef<() => void>(() => {});
  const pumpThumbnails = useCallback(() => {
    const connection = transfer.current;
    while (connection && thumbsInFlight.current < maxParallelThumbnails && thumbQueue.current.length) {
      const file = thumbQueue.current.shift()!;
      thumbsInFlight.current += 1;
      void connection.requestThumbnail(file).then((url) => {
        if (transfer.current !== connection) return;
        if (url) setThumbs((current) => new Map(current).set(fileKey(file), url));
      }).finally(() => {
        if (transfer.current !== connection) return;
        thumbsInFlight.current -= 1;
        pumpRef.current();
      });
    }
  }, []);

  useEffect(() => {
    pumpRef.current = pumpThumbnails;
  }, [pumpThumbnails]);

  const loadThumbnail = useCallback((file: SharedFile) => {
    const key = fileKey(file);
    if (requested.current.has(key) || !transfer.current) return;
    requested.current.add(key);
    thumbQueue.current.push(file);
    pumpThumbnails();
  }, [pumpThumbnails]);

  useEffect(() => {
    if (!wanted) return;
    return connectPeer({
      onCode: (token, expiresAt) => setStatus({ phase: "waiting", link: pairingLink(token), expiresAt }),
      onConnecting: () => setStatus({ phase: "connecting" }),
      onChannel: (channel) => {
        transfer.current = receiveFiles(channel, {
          onCatalog: (catalog) => {
            requested.current.clear();
            thumbQueue.current = [];
            setThumbs(new Map());
            setFiles(catalog);
            setCatalogReady(true);
            setSyncing(false);
            // Preload the first screen of each gallery so it is ready when opened.
            for (const file of catalog.filter((item) => ["photos", "videos"].includes(fileCategory(item))).slice(0, 48)) loadThumbnail(file);
          },
          onAccepted: () => setStatus({ phase: "connected" }),
          onDenied: () => {
            transfer.current?.fail("Connection declined.");
            transfer.current = undefined;
            channel.close();
            setStatus({ phase: "ended", message: "The connection was declined on your phone." });
          },
        });
        setStatus({ phase: "awaiting" });
      },
      onEnd: (message) => {
        transfer.current?.fail(message);
        transfer.current = undefined;
        setSyncing(false);
        setStatus((current) => current.phase === "ended" ? current : { phase: "ended", message });
      },
    });
  }, [session, wanted, loadThumbnail]);

  // Development only: /files?demo shows the page with sample files so the layout can be reviewed without a phone.
  useEffect(() => {
    if (process.env.NODE_ENV !== "development" || !location.search.includes("demo") || !location.pathname.startsWith("/files")) return;
    const kinds: [string, string, number][] = [["IMG_%.jpg", "image/jpeg", 2.4e6], ["Clip_%.mp4", "video/mp4", 48e6], ["Song_%.mp3", "audio/mpeg", 5.2e6],
      ["Report_%.pdf", "application/pdf", 180e3], ["Notes_%.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", 42e3],
      ["App_%.apk", "application/vnd.android.package-archive", 31e6], ["Backup_%.zip", "application/zip", 91e6]];
    const demo: SharedFile[] = Array.from({ length: 84 }, (_, index) => {
      const [name, type, size] = kinds[index % kinds.length]!;
      return { id: String(index + 1), name: name.replace("%", String(index + 1)), type, size: Math.round(size) };
    });
    const picture = (file: SharedFile) => {
      const hue = (Number(file.id) * 47) % 360;
      return `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="hsl(${hue} 70% 60%)"/><circle cx="128" cy="110" r="46" fill="hsl(${hue} 70% 85%)"/></svg>`)}`;
    };
    transfer.current = {
      fail: () => {},
      refresh: () => setTimeout(() => setSyncing(false), 800),
      requestThumbnail: async (file) => picture(file),
      request: async (file, onProgress) => {
        for (const percent of [20, 60, 100]) { onProgress(percent); await new Promise((resolve) => setTimeout(resolve, 150)); }
        return new Blob([decodeURIComponent(picture(file).split(",")[1] ?? "")], { type: "image/svg+xml" });
      },
    };
    const timer = setTimeout(() => {
      setFiles(demo);
      setCatalogReady(true);
      setStatus({ phase: "connected" });
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => () => clearCaches(), [clearCaches]);

  const reset = useCallback(() => {
    transfer.current?.fail("The session ended.");
    transfer.current = undefined;
    setFiles([]);
    setCatalogReady(false);
    setSyncing(false);
    setNotice("");
    setActiveDownload(undefined);
    clearCaches();
  }, [clearCaches]);

  const start = useCallback(() => {
    setWanted(true);
    setStatus((current) => current.phase === "idle" ? { phase: "starting" } : current);
  }, []);

  const startNewSession = useCallback(() => {
    reset();
    setWanted(true);
    setStatus({ phase: "starting" });
    setSession((value) => value + 1);
  }, [reset]);

  const disconnect = useCallback(() => {
    reset();
    setWanted(false);
    setStatus({ phase: "idle" });
    setSession((value) => value + 1);
  }, [reset]);

  const sync = useCallback(() => {
    if (!transfer.current || syncing) return;
    setSyncing(true);
    transfer.current.refresh();
    setTimeout(() => setSyncing(false), 60_000);
  }, [syncing]);

  const view = useCallback((file: SharedFile) => {
    const connection = transfer.current;
    if (!connection) return;
    const cached = previews.current.get(fileKey(file));
    if (cached) {
      setViewer({ file, url: cached.url, kind: cached.kind, percent: 100 });
      return;
    }
    const kind = previewKind(file);
    if (!kind) {
      setViewer({ file, percent: 0 });
      return;
    }
    setViewer({ file, percent: 0 });
    if (busy.current) {
      setViewer({ file, percent: 0, error: "Another file is still transferring. Try again in a moment." });
      return;
    }
    busy.current = true;
    const update = (percent: number) => setViewer((current) => current?.file === file ? { ...current, percent } : current);
    // Photos arrive as a screen-sized copy, so they open quickly and HEIC photos work in every browser.
    const variant = kind === "image" ? "preview" : undefined;
    connection.request(variant ? { ...file, size: null } : file, update, undefined, previewLimit, variant).then((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      previews.current.set(fileKey(file), { url, kind });
      setViewer((current) => current?.file === file ? { file, url, kind, percent: 100 } : current);
    }).catch((error: unknown) => {
      setViewer((current) => current?.file === file
        ? { ...current, error: error instanceof Error ? error.message : "Could not load this file." } : current);
    }).finally(() => { busy.current = false; });
  }, []);

  const closeViewer = useCallback(() => setViewer(undefined), []);

  const download = useCallback(async (file: SharedFile) => {
    const connection = transfer.current;
    if (!connection || busy.current) return;
    busy.current = true;
    setNotice("");
    setActiveDownload({ id: file.id, percent: 0 });
    try {
      const saveToDisk = file.size === null ? canSaveDirectly() : file.size > browserDownloadLimit;
      const target = saveToDisk ? await openDownloadTarget(file.name) : undefined;
      const blob = await connection.request(file, (percent) => setActiveDownload({ id: file.id, percent }), target);
      if (!blob) {
        setNotice(`Saved ${file.name}.`);
        return;
      }
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = safeName(file.name);
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      setNotice(`Downloaded ${file.name}.`);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setNotice(error instanceof Error ? error.message : "Could not transfer this file.");
      }
    } finally {
      busy.current = false;
      setActiveDownload(undefined);
    }
  }, []);

  const value = useMemo<Pairing>(() => ({
    status, files, grouped, catalogReady, syncing, notice, activeDownload, viewer, thumbs,
    start, startNewSession, disconnect, sync, loadThumbnail, view, closeViewer, download,
  }), [status, files, grouped, catalogReady, syncing, notice, activeDownload, viewer, thumbs, start, startNewSession, disconnect, sync, loadThumbnail, view, closeViewer, download]);

  return <PairingContext.Provider value={value}>{children}</PairingContext.Provider>;
}
