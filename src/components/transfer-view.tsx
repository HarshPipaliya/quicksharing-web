"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useParams } from "next/navigation";
import { ArrowDownToLine, CircleAlert, Clock, File as FileIcon, LoaderCircle, Lock, Music, ShieldCheck, Video } from "lucide-react";
import { API_BASE, api, ApiError } from "@/lib/api";
import { formatBytes } from "@/lib/files";

interface SharedFile { id: string; name: string; mimeType: string; size: number }
interface Contents { requiresPassword: false; title: string; description: string; from: string; expiresAt: string; totalSize: number; files: SharedFile[] }
interface Locked { requiresPassword: true; expiresAt: string }
type View = { kind: "loading" } | { kind: "error"; status: number; message: string } | { kind: "locked"; data: Locked } | { kind: "open"; data: Contents };

const storageKey = (id: string) => `qs.unlock.${id}`;

function readUnlock(id: string): string {
  try { return sessionStorage.getItem(storageKey(id)) ?? ""; } catch { return ""; }
}

/** The page a recipient sees after opening a share link. */
export function TransferView() {
  const { id } = useParams<{ id: string }>();
  const [view, setView] = useState<View>({ kind: "loading" });
  const [unlock, setUnlock] = useState("");
  const [password, setPassword] = useState("");
  const [checking, setChecking] = useState(false);
  const [wrong, setWrong] = useState("");

  async function load(token: string) {
    try {
      const data = await api<Contents | Locked>(`/t/${encodeURIComponent(id)}`, { headers: token ? { "X-Unlock-Token": token } : undefined });
      setView(data.requiresPassword ? { kind: "locked", data } : { kind: "open", data });
    } catch (failure) {
      setView({ kind: "error", status: failure instanceof ApiError ? failure.status : 0, message: failure instanceof ApiError ? failure.message : "Could not load this link." });
    }
  }

  useEffect(() => {
    const saved = readUnlock(id);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- remember a password entered earlier in this tab
    setUnlock(saved);
    void load(saved);
    // `load` only depends on the id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setChecking(true);
    setWrong("");
    try {
      const { token } = await api<{ token: string | null }>(`/t/${encodeURIComponent(id)}/unlock`, { json: { password } });
      if (token) {
        try { sessionStorage.setItem(storageKey(id), token); } catch { /* it just will not be remembered */ }
        setUnlock(token);
        await load(token);
      }
    } catch (failure) {
      setWrong(failure instanceof ApiError ? failure.message : "Could not check the password.");
    } finally {
      setChecking(false);
    }
  }

  const fileUrl = (file: SharedFile, inline = false) =>
    `${API_BASE}/api/t/${encodeURIComponent(id)}/files/${file.id}?${unlock ? `unlock=${encodeURIComponent(unlock)}&` : ""}${inline ? "inline=1" : "dl=1"}`;

  if (view.kind === "loading") {
    return <div className="share-card share-center" role="status"><LoaderCircle className="spin" size={30} /><p>Loading…</p></div>;
  }

  if (view.kind === "error") {
    const gone = view.status === 410;
    return (
      <div className="share-card share-center">
        <span className="share-icon"><CircleAlert size={26} /></span>
        <h1>{gone ? "This link has expired" : view.status === 404 ? "Link not found" : "Something went wrong"}</h1>
        <p>{gone ? "The files were deleted automatically. Ask the sender to share them again." : view.message}</p>
      </div>
    );
  }

  if (view.kind === "locked") {
    return (
      <form className="share-card share-center" onSubmit={(event) => void submit(event)}>
        <span className="share-icon"><Lock size={26} /></span>
        <h1>This link is password protected</h1>
        <p>Enter the password the sender gave you to see and download the files.</p>
        <input className="text-input" type="password" autoComplete="off" autoFocus aria-label="Password" placeholder="Password" value={password} onChange={(event) => setPassword(event.target.value)} />
        {wrong && <p className="dlg-error" role="alert"><CircleAlert size={16} /> {wrong}</p>}
        <button className="button primary-button" type="submit" disabled={checking || !password}>
          {checking ? <LoaderCircle className="spin" size={17} /> : <Lock size={17} />}{checking ? "Checking…" : "Unlock"}
        </button>
      </form>
    );
  }

  const { data } = view;
  function downloadAll() {
    data.files.forEach((file, index) => {
      setTimeout(() => {
        const link = document.createElement("a");
        link.href = fileUrl(file);
        link.download = file.name;
        document.body.append(link);
        link.click();
        link.remove();
      }, index * 600);
    });
  }

  return (
    <div className="share-card">
      <p className="share-from"><ShieldCheck size={15} /> Shared by {data.from}</p>
      <h1>{data.title}</h1>
      {data.description && <p className="share-description">{data.description}</p>}
      <p className="share-meta"><Clock size={14} /> Available until {new Date(data.expiresAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })} · {data.files.length} {data.files.length === 1 ? "file" : "files"} · {formatBytes(data.totalSize)}</p>

      <ul className="share-files">
        {data.files.map((file) => {
          const image = /^image\/(png|jpe?g|gif|webp|avif|bmp)$/i.test(file.mimeType);
          return (
            <li key={file.id}>
              <span className="share-thumb">
                {image
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={fileUrl(file, true)} alt="" loading="lazy" />
                  : file.mimeType.startsWith("video/") ? <Video size={20} /> : file.mimeType.startsWith("audio/") ? <Music size={20} /> : <FileIcon size={20} />}
              </span>
              <span className="share-name"><strong title={file.name}>{file.name}</strong><em>{formatBytes(file.size)}</em></span>
              <a className="button secondary-button share-download" href={fileUrl(file)} download={file.name}><ArrowDownToLine size={16} /> Download</a>
            </li>
          );
        })}
      </ul>
      {data.files.length > 1 && <button className="button primary-button" type="button" onClick={downloadAll}><ArrowDownToLine size={17} /> Download all</button>}
    </div>
  );
}
