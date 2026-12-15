"use client";

import { useEffect, useRef } from "react";
import { ArrowDownToLine, LoaderCircle, Play } from "lucide-react";
import { usePairing } from "@/components/pairing-provider";
import { extensionOf, sections } from "@/lib/categories";
import { fileCategory, fileKey, formatBytes } from "@/lib/files";
import type { SharedFile } from "@/lib/files";

export function CategoryIcon({ file, size = 22 }: { file: SharedFile; size?: number }) {
  const Icon = sections.find((section) => section.key === fileCategory(file))?.icon ?? sections[5]!.icon;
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

/** Photo or video thumbnail. The phone sends the picture; until then a placeholder is shown. */
export function MediaTile({ file, onOpen }: { file: SharedFile; onOpen: (file: SharedFile) => void }) {
  const { thumbs, loadThumbnail } = usePairing();
  const thumb = thumbs.get(fileKey(file));
  const ref = useRef<HTMLDivElement>(null);
  const video = fileCategory(file) === "videos";

  useEffect(() => {
    const element = ref.current;
    if (!element || thumb) return;
    // Request the thumbnail as the tile approaches the screen.
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { loadThumbnail(file); observer.disconnect(); }
    }, { rootMargin: "400px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [file, thumb, loadThumbnail]);

  return (
    <div className="media-tile" ref={ref}>
      <button className="tile-open" type="button" onClick={() => onOpen(file)} aria-label={`Open ${file.name}`}>
        {thumb
          // The thumbnail is a local data URL from your phone.
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={thumb} alt="" loading="lazy" draggable={false} />
          : <span className="tile-placeholder"><CategoryIcon file={file} size={26} /></span>}
        {video && <span className="tile-badge"><Play size={13} fill="currentColor" /></span>}
        <span className="tile-caption"><strong>{file.name}</strong><span>{sizeLabel(file)}</span></span>
      </button>
      <DownloadButton file={file} />
    </div>
  );
}

/** Documents, music, apps and other files. */
export function FileCard({ file, onOpen }: { file: SharedFile; onOpen: (file: SharedFile) => void }) {
  return (
    <div className="file-card">
      <button className="tile-open" type="button" onClick={() => onOpen(file)} aria-label={`Open ${file.name}`}>
        <span className="file-card-icon"><CategoryIcon file={file} size={30} /><b>{extensionOf(file.name)}</b></span>
        <span className="file-card-name" title={file.name}>{file.name}</span>
        <span className="file-card-size">{sizeLabel(file)}</span>
      </button>
      <DownloadButton file={file} />
    </div>
  );
}
