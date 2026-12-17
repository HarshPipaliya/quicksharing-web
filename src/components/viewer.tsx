"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownToLine, ChevronLeft, ChevronRight, CircleAlert, LoaderCircle, X } from "lucide-react";
import { CategoryIcon } from "@/components/file-tiles";
import { usePairing } from "@/components/pairing-provider";
import { fileCategory, formatBytes, previewKind } from "@/lib/files";

/** Full-screen viewer for a photo, video, song, PDF or any other file. */
export function Viewer() {
  const { viewer, grouped, view, closeViewer, download, activeDownload, thumbUrl } = usePairing();
  const [brokenUrl, setBrokenUrl] = useState<string>();
  const [loadedUrl, setLoadedUrl] = useState<string>();
  const closeButton = useRef<HTMLButtonElement>(null);
  const file = viewer?.file;
  const list = file ? grouped[fileCategory(file)] : [];
  const index = file ? list.findIndex((item) => item.id === file.id) : -1;
  const previous = index > 0 ? list[index - 1] : undefined;
  const next = index >= 0 ? list[index + 1] : undefined;

  useEffect(() => {
    if (!file) return;
    closeButton.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeViewer();
      if (event.key === "ArrowLeft" && previous) view(previous);
      if (event.key === "ArrowRight" && next) view(next);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [file, previous, next, view, closeViewer]);

  if (!viewer || !file) return null;
  const broken = viewer.url !== undefined && brokenUrl === viewer.url;
  const downloading = activeDownload?.id === file.id;
  const previewable = previewKind(file) !== null;
  const loading = viewer.url !== undefined && loadedUrl !== viewer.url && (viewer.kind === "image" || viewer.kind === "video");
  const placeholder = loading && viewer.kind === "image" ? thumbUrl(file) : undefined;

  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-label={file.name}>
      <button className="viewer-backdrop" type="button" aria-label="Close" tabIndex={-1} onClick={closeViewer} />
      <div className="viewer-panel">
        <header>
          <div><strong title={file.name}>{file.name}</strong><span>{file.size === null ? "" : formatBytes(file.size)}</span></div>
          <button className="icon-button" type="button" disabled={!!activeDownload} onClick={() => void download(file)}>
            {downloading ? <><LoaderCircle className="spin" size={16} /> {activeDownload.percent}%</> : <><ArrowDownToLine size={16} /> Download</>}
          </button>
          <button className="icon-button" type="button" ref={closeButton} onClick={closeViewer} aria-label="Close viewer"><X size={18} /></button>
        </header>

        <div className="viewer-stage">
          {previous && <button className="viewer-nav prev" type="button" onClick={() => view(previous)} aria-label="Previous"><ChevronLeft size={24} /></button>}
          {viewer.error ? (
            <div className="viewer-message"><CircleAlert size={32} /><strong>Could not open this file</strong><p>{viewer.error}</p></div>
          ) : viewer.url && viewer.kind && !broken ? (
            viewer.kind === "image" ? (
              <>
                {/* The small thumbnail is already on screen, so the picture appears instantly while the sharper one loads. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {placeholder && <img className="viewer-thumb" src={placeholder} alt="" />}
                {/* The picture is streamed from your own phone. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={viewer.url} alt={file.name} onLoad={() => setLoadedUrl(viewer.url)} onError={() => setBrokenUrl(viewer.url)} />
              </>
            ) : viewer.kind === "video" ? (
              <video src={viewer.url} controls autoPlay playsInline onLoadedData={() => setLoadedUrl(viewer.url)} onError={() => setBrokenUrl(viewer.url)} />
            ) : viewer.kind === "audio" ? (
              <div className="viewer-message"><CategoryIcon file={file} size={40} /><audio src={viewer.url} controls autoPlay onError={() => setBrokenUrl(viewer.url)} /></div>
            ) : (
              <iframe src={viewer.url} title={file.name} />
            )
          ) : broken ? (
            <div className="viewer-message"><CircleAlert size={32} /><strong>Your browser can’t show this file</strong><p>Download it to open it in another app.</p></div>
          ) : previewable ? (
            <div className="viewer-message" role="status">
              <LoaderCircle className="spin" size={32} /><strong>Fetching from your phone…</strong>
              <div className="progress" aria-label={`${viewer.percent}%`}><span style={{ width: `${viewer.percent}%` }} /></div>
            </div>
          ) : (
            <div className="viewer-message"><CategoryIcon file={file} size={44} /><strong>No preview for this file type</strong><p>Download it to open it on your computer.</p></div>
          )}
          {loading && !placeholder && <LoaderCircle className="spin viewer-spinner" size={30} aria-label="Loading" />}
          {next && <button className="viewer-nav next" type="button" onClick={() => view(next)} aria-label="Next"><ChevronRight size={24} /></button>}
        </div>
      </div>
    </div>
  );
}
