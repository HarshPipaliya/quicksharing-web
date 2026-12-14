"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownToLine, Check, CircleAlert, Eye, File, FileImage, Link2, LoaderCircle, Monitor, RefreshCw, ScanLine, Smartphone, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { PagedFiles } from "@/components/paged-files";
import { browserDownloadLimit, formatBytes, openDownloadTarget, previewKind, previewLimit, receiveFiles, safeName } from "@/lib/files";
import type { SharedFile } from "@/lib/files";
import { pairingLink } from "@/lib/pairing-link";
import { connectPeer } from "@/lib/peer";

type Status =
  | { phase: "starting" | "connecting" | "connected" }
  | { phase: "waiting"; link: string; expiresAt: number }
  | { phase: "ended"; message: string };

export function DesktopPairing() {
  const [session, setSession] = useState(0);
  const [status, setStatus] = useState<Status>({ phase: "starting" });
  const [files, setFiles] = useState<SharedFile[]>([]);
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const [activeFile, setActiveFile] = useState<{ id: string; percent: number }>();
  const [preview, setPreview] = useState<{ file: SharedFile; url: string }>();
  const transfer = useRef<ReturnType<typeof receiveFiles> | undefined>(undefined);
  const linkInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return connectPeer({
      onCode: (token, expiresAt) => setStatus({ phase: "waiting", link: pairingLink(token), expiresAt }),
      onConnecting: () => setStatus({ phase: "connecting" }),
      onChannel: (channel) => {
        transfer.current = receiveFiles(channel, setFiles);
        setStatus({ phase: "connected" });
      },
      onEnd: (message) => {
        transfer.current?.fail(message);
        transfer.current = undefined;
        setStatus({ phase: "ended", message });
      },
    });
  }, [session]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview.url);
  }, [preview]);

  useEffect(() => {
    if (showLink) linkInput.current?.select();
  }, [showLink]);

  function startNewSession() {
    transfer.current?.fail("The session ended.");
    transfer.current = undefined;
    setFiles([]);
    setPreview(undefined);
    setNotice("");
    setActiveFile(undefined);
    setCopied(false);
    setShowLink(false);
    setStatus({ phase: "starting" });
    setSession((value) => value + 1);
  }

  async function copyLink() {
    if (status.phase !== "waiting") return;
    try {
      await navigator.clipboard.writeText(status.link);
      setCopied(true);
    } catch {
      setShowLink(true);
    }
  }

  async function getFile(file: SharedFile, mode: "preview" | "download") {
    const connection = transfer.current;
    if (!connection || activeFile) return;
    setNotice("");
    setActiveFile({ id: file.id, percent: 0 });

    try {
      const target = mode === "download" && file.size > browserDownloadLimit
        ? await openDownloadTarget(file.name)
        : undefined;
      const blob = await connection.request(file, (percent) => setActiveFile({ id: file.id, percent }), target);
      if (!blob) {
        setNotice(`Saved ${file.name}.`);
        return;
      }

      const url = URL.createObjectURL(blob);
      if (mode === "preview") {
        setPreview({ file, url });
      } else {
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = safeName(file.name);
        document.body.append(anchor);
        anchor.click();
        anchor.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30_000);
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setNotice(error instanceof Error ? error.message : "Could not transfer this file.");
      }
    } finally {
      setActiveFile(undefined);
    }
  }

  const { phase } = status;
  return (
    <section className="pair-card" id="pair" aria-labelledby="pair-title">
      <div className="pair-heading">
        <span className="icon-tile"><Monitor size={21} /></span>
        <div>
          <h2 id="pair-title">{phase === "connected" ? "Shared files" : "Connect your phone"}</h2>
          <p>{phase === "connected" ? "Choose a file to preview or download." : "Scan this code with your phone’s camera."}</p>
        </div>
      </div>

      {phase === "connected" ? (
        <div className="desktop-files">
          {files.length === 0 && (
            <div className="pair-empty"><Smartphone size={29} /><strong>Your phone is connected</strong>
              <p>Share a media folder or choose files on your phone. They’ll appear here automatically.</p>
            </div>
          )}
          {files.length > 0 && (
            <PagedFiles files={files} label="Files from your phone" renderFile={(file) => (
                <li key={file.id} className="file-row">
                  <span className="file-icon">{previewKind(file) === "image" ? <FileImage size={18} /> : <File size={18} />}</span>
                  <div className="file-details"><strong title={file.name}>{file.name}</strong><span>
                    {activeFile?.id === file.id ? `${activeFile.percent}% received` : formatBytes(file.size)}
                  </span></div>
                  {previewKind(file) && file.size <= previewLimit && (
                    <button className="icon-button" type="button" disabled={!!activeFile} aria-label={`Preview ${file.name}`}
                      onClick={() => void getFile(file, "preview")}><Eye size={18} /></button>
                  )}
                  <button className="icon-button" type="button" disabled={!!activeFile} aria-label={`Download ${file.name}`}
                    onClick={() => void getFile(file, "download")}><ArrowDownToLine size={18} /></button>
                </li>
            )} />
          )}
          {notice && <p className="notice" role="status">{notice}</p>}
          {preview && (
            <div className="file-preview">
              <div><strong>{preview.file.name}</strong>
                <button className="icon-button" type="button" onClick={() => setPreview(undefined)} aria-label="Close preview"><X size={18} /></button>
              </div>
              {previewKind(preview.file) === "image" && (
                // The image exists only as a local browser object URL.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview.url} alt={preview.file.name} />
              )}
              {previewKind(preview.file) === "video" && <video src={preview.url} controls playsInline aria-label={preview.file.name} />}
              {previewKind(preview.file) === "audio" && <audio src={preview.url} controls aria-label={preview.file.name} />}
            </div>
          )}
        </div>
      ) : (
        <div className="qr-area">
          {phase === "waiting" ? (
            <div className="qr-frame">
              <QRCodeSVG value={status.link} size={208} marginSize={4} level="M" fgColor="#102c23" title="Pairing QR code" />
            </div>
          ) : (
            <div className="pair-empty" role="status">
              {phase === "ended" ? <CircleAlert size={29} /> : <LoaderCircle className="spin" size={29} />}
              <strong>{phase === "ended" ? "Session closed" : phase === "connecting" ? "Connecting to your phone…" : "Creating a pairing code…"}</strong>
              {phase === "ended" && <p>{status.message}</p>}
            </div>
          )}
          {phase === "waiting" && showLink && (
            <input className="text-input link-field" ref={linkInput} aria-label="Pairing link" value={status.link} readOnly />
          )}
          {phase === "waiting" && /\/\/(localhost|127\.0\.0\.1|\[::1\])(?=[:/])/.test(status.link) && (
            <p className="network-hint">For a phone to reach this local server, open the desktop page using your computer’s Wi-Fi IP address.</p>
          )}
        </div>
      )}

      <div className="pair-footer">
        <span className={`connection-status ${phase === "ended" ? "inactive" : ""}`} role="status">
          <span />{phase === "connected" ? "Phone connected" : phase === "waiting" ? "Ready to pair" : phase === "ended" ? "Disconnected" : "Connecting"}
        </span>
        {phase === "waiting" ? (
          <button className="text-button" type="button" onClick={() => void copyLink()}>
            {copied ? <Check size={15} /> : <Link2 size={15} />}{copied ? "Link copied" : "Copy link"}
          </button>
        ) : (phase === "ended" || phase === "connected") && (
          <button className="text-button" type="button" onClick={startNewSession}><RefreshCw size={15} /> New code</button>
        )}
      </div>
      {phase === "waiting" && <p className="pair-caption"><ScanLine size={15} /> Single-use code · Expires in 10 minutes</p>}
    </section>
  );
}
