"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Check, CircleAlert, File, FolderOpen, LoaderCircle, Plus, ScanLine, Smartphone, X } from "lucide-react";
import { PagedFiles } from "@/components/paged-files";
import { formatBytes, isMediaFile, serveFiles } from "@/lib/files";
import { pairingToken } from "@/lib/pairing-link";
import { connectPeer } from "@/lib/peer";

function subscribeToLink(callback: () => void) {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

export function PhoneShare() {
  const link = useSyncExternalStore(subscribeToLink, () => window.location.href, () => null);
  const token = link ? pairingToken(link) : null;

  if (link === null) return <p role="status">Opening your pairing link…</p>;
  if (!token) return (
    <div className="utility-content">
      <span className="icon-tile"><CircleAlert size={22} /></span>
      <h1>Pairing link unavailable</h1>
      <p>Open a fresh QR code on your computer and scan it with your phone.</p>
      <Link className="button primary-button" href="/scan"><ScanLine size={18} /> Open scanner</Link>
    </div>
  );

  return <PhoneSession key={token} token={token} />;
}

function PhoneSession({ token }: { token: string }) {
  const [status, setStatus] = useState<"connecting" | "connected" | "ended">("connecting");
  const [message, setMessage] = useState("");
  const [files, setFiles] = useState<[string, File][]>([]);
  const localFiles = useRef(new Map<string, File>());
  const nextId = useRef(0);
  const publish = useRef<(() => void) | undefined>(undefined);
  const picker = useRef<HTMLInputElement>(null);
  const folderPicker = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return connectPeer({
      token,
      onConnecting: () => setStatus("connecting"),
      onChannel: (channel) => {
        publish.current = serveFiles(channel, () => localFiles.current);
        setStatus("connected");
      },
      onEnd: (reason) => {
        publish.current = undefined;
        localFiles.current.clear();
        setFiles([]);
        setMessage(reason);
        setStatus("ended");
      },
    });
  }, [token]);

  function selectFiles(selected: FileList | null, mediaFolder = false) {
    if (!selected?.length) return;
    const additions = mediaFolder ? Array.from(selected).filter(isMediaFile) : selected;
    if (!additions.length) {
      setMessage("No photos, videos or audio files were found in this folder.");
      return;
    }
    for (const file of additions) {
      localFiles.current.set(String(nextId.current++), file);
    }
    setFiles(Array.from(localFiles.current));
    setMessage("");
    publish.current?.();
  }

  function openFolder() {
    const input = folderPicker.current;
    if (input && "webkitdirectory" in input) {
      setMessage("");
      input.click();
    } else {
      setMessage("This browser’s picker only supports individual files. Use Choose files to select several at once.");
    }
  }

  function removeFile(id: string) {
    localFiles.current.delete(id);
    setFiles(Array.from(localFiles.current));
    setMessage("");
    publish.current?.();
  }

  function stopSharing() {
    localFiles.current.clear();
    setFiles([]);
    setMessage("");
    publish.current?.();
  }

  return (
    <div className="utility-content">
      <span className="icon-tile"><Smartphone size={22} /></span>
      <h1>{status === "ended" ? "Pairing ended" : "Share from your phone"}</h1>
      {status === "connecting" && <p className="inline-status" role="status"><LoaderCircle className="spin" size={18} /> Connecting to your computer…</p>}
      {status === "ended" && <>
        <p role="status">{message}</p>
        <Link className="button primary-button" href="/scan"><ScanLine size={18} /> Scan a new code</Link>
      </>}
      {status === "connected" && <>
        <p>Share a media folder in one step. Its photos, videos and audio will appear on your computer. Keep this tab open during transfers.</p>
        <div className="connected-note" role="status"><Check size={16} /> Connected to your computer</div>
        <input type="file" webkitdirectory="" ref={folderPicker} hidden onChange={(event) => {
          selectFiles(event.currentTarget.files, true);
          event.currentTarget.value = "";
        }} />
        <input type="file" multiple ref={picker} hidden onChange={(event) => {
          selectFiles(event.currentTarget.files);
          event.currentTarget.value = "";
        }} />
        <div className="utility-actions">
          <button className="button primary-button" type="button" onClick={openFolder}><FolderOpen size={19} /> Share media folder</button>
          <button className="button secondary-button" type="button" onClick={() => picker.current?.click()}>
            <Plus size={19} /> {files.length ? "Add files" : "Choose files"}
          </button>
        </div>
        {message && <p className="notice" role="status">{message}</p>}
        {files.length > 0 && (
          <div className="phone-files">
            <div className="file-list-heading">
              <strong role="status">{files.length} {files.length === 1 ? "file" : "files"} shared</strong>
              <button className="text-button" type="button" onClick={stopSharing}>Stop sharing all</button>
            </div>
            <PagedFiles files={files} label="Shared files" renderFile={([id, file]) => (
              <li key={id} className="file-row">
                <span className="file-icon"><File size={18} /></span>
                <div className="file-details"><strong>{file.name}</strong><span>{formatBytes(file.size)}</span></div>
                <button className="icon-button" type="button" aria-label={`Stop sharing ${file.name}`} onClick={() => removeFile(id)}><X size={18} /></button>
              </li>
            )} />
          </div>
        )}
      </>}
    </div>
  );
}
