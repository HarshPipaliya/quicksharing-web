"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownToLine, Folder, LoaderCircle, Play } from "lucide-react";
import { usePairing } from "@/components/pairing-provider";
import { extensionOf, sections } from "@/lib/categories";
import { fileCategory, fileKey, formatBytes } from "@/lib/files";
import type { SharedFile } from "@/lib/files";

export function CategoryIcon({ file, size = 22 }: { file: SharedFile; size?: number }) {
  const Icon = sections.find((section) => section.key === fileCategory(file))?.icon ?? sections[3]!.icon;
  return <Icon size={size} />;
}

function sizeLabel(file: SharedFile) {
  return file.size === null ? "Size shown on download" : formatBytes(file.size);
}

function DownloadButton({ file }: { file: SharedFile }) {
  const { download, activeDownload } = usePairing();
  const active = activeDownload?.id === file.id;
  return (
    <button className="tile-download" type="button" disabled={!!activeDownload}
      aria-label={`Download ${file.name}`} onClick={(event) => { event.stopPropagation(); void download(file); }}>
      {active ? <><LoaderCircle className="spin" size={15} /><span>{activeDownload.percent}%</span></> : <ArrowDownToLine size={16} />}
    </button>
  );
}

/** The picture for a file: loaded straight from the phone when possible, otherwise sent over the paired connection. */
function useThumbnail(file: SharedFile, wanted = true) {
  const { thumbs, thumbUrl, loadThumbnail } = usePairing();
  const [failed, setFailed] = useState<string>();
  const direct = thumbUrl(file);
  const received = thumbs.get(fileKey(file));
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!wanted || !element || received || direct) return;
    // Ask the phone for the thumbnail as the tile approaches the screen.
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { loadThumbnail(file); observer.disconnect(); }
    }, { rootMargin: "400px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [file, received, direct, wanted, loadThumbnail]);

  const url = wanted ? direct ?? received : undefined;
  return { ref, url: url && failed !== url ? url : undefined, onError: () => setFailed(url) };
}

/** Photo or video thumbnail. The phone sends the picture; until then a placeholder is shown. */
export function MediaTile({ file, onOpen }: { file: SharedFile; onOpen: (file: SharedFile) => void }) {
  const { ref, url, onError } = useThumbnail(file);
  const video = fileCategory(file) === "videos";

  return (
    <div className="media-tile" ref={ref}>
      <button className="tile-open" type="button" onClick={() => onOpen(file)} aria-label={`Open ${file.name}`}>
        {url
          // The thumbnail comes from your own phone.
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={url} alt="" loading="lazy" draggable={false} onError={onError} />
          : <span className="tile-placeholder"><CategoryIcon file={file} size={26} /></span>}
        {video && <span className="tile-badge"><Play size={13} fill="currentColor" /></span>}
        <span className="tile-caption"><strong>{file.name}</strong><span>{sizeLabel(file)}</span></span>
      </button>
      <DownloadButton file={file} />
    </div>
  );
}

/** A gallery folder on the phone (Camera, Screenshots, WhatsApp Images…). */
export function FolderCard({ name, files, onOpen }: { name: string; files: SharedFile[]; onOpen: () => void }) {
  const { ref, url, onError } = useThumbnail(files[0]!);
  return (
    <div className="folder-card" ref={ref}>
      <button className="tile-open" type="button" onClick={onOpen} aria-label={`Open folder ${name}`}>
        <span className="folder-cover">
          {url
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={url} alt="" loading="lazy" draggable={false} onError={onError} />
            : <span className="tile-placeholder"><Folder size={30} /></span>}
        </span>
        <span className="folder-meta"><strong title={name}>{name}</strong><span>{files.length.toLocaleString()} {files.length === 1 ? "item" : "items"}</span></span>
      </button>
    </div>
  );
}

/** Documents, music and apps. Apps and songs show their icon or cover when the phone can provide it. */
export function FileCard({ file, onOpen }: { file: SharedFile; onOpen: (file: SharedFile) => void }) {
  const category = fileCategory(file);
  const { ref, url, onError } = useThumbnail(file, category === "apps" || category === "audio");
  return (
    <div className="file-card" ref={ref}>
      <button className="tile-open" type="button" onClick={() => onOpen(file)} aria-label={`Open ${file.name}`}>
        <span className="file-card-icon">
          {url
            // eslint-disable-next-line @next/next/no-img-element
            ? <img className={category === "apps" ? "app-icon" : "cover-art"} src={url} alt="" loading="lazy" draggable={false} onError={onError} />
            : <CategoryIcon file={file} size={30} />}
          <b>{extensionOf(file.name)}</b>
        </span>
        <span className="file-card-name" title={file.name}>{file.name}</span>
        <span className="file-card-size">{sizeLabel(file)}</span>
      </button>
      <DownloadButton file={file} />
    </div>
  );
}
