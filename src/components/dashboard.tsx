"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { CircleAlert, CircleCheck, ChevronRight, LoaderCircle, ShieldCheck, UploadCloud } from "lucide-react";
import { MediaTile } from "@/components/file-tiles";
import { usePairing } from "@/components/pairing-provider";
import { sections } from "@/lib/categories";
import { formatBytes } from "@/lib/files";

/** Home: what the phone is sharing, and a drop box for sending files to the phone. */
export function Dashboard() {
  const { grouped, files, catalogReady, view } = usePairing();
  const total = files.reduce((sum, file) => sum + (file.size ?? 0), 0);
  const recent = [...grouped.photos.slice(0, 8), ...grouped.videos.slice(0, 4)];

  return (
    <div className="dashboard">
      <div className="stat-grid">
        {sections.map(({ key, slug, label, icon: Icon }) => {
          const list = grouped[key];
          const size = list.reduce((sum, file) => sum + (file.size ?? 0), 0);
          return (
            <Link key={key} href={`/files/${slug}`} className="stat-card">
              <span className="icon-tile"><Icon size={21} /></span>
              <span className="stat-text">
                <strong>{catalogReady ? list.length.toLocaleString() : "…"}</strong>
                <span>{label}{size > 0 && ` · ${formatBytes(size)}`}</span>
              </span>
              <ChevronRight size={18} />
            </Link>
          );
        })}
      </div>

      {catalogReady && files.length === 0 && (
        <p className="notice" role="status">
          Your phone isn’t sharing any files yet. Open Quick Sharing on the phone and allow access to photos, videos and music
          (Settings → Permissions), then press Sync here.
        </p>
      )}

      <DropBox />

      <p className="secure-note"><ShieldCheck size={16} />
        {catalogReady ? `${files.length.toLocaleString()} files${total > 0 ? ` · ${formatBytes(total)}` : ""} on your phone. ` : ""}
        Direct, encrypted connection. Nothing is uploaded to a server.
      </p>

      {recent.length > 0 && (
        <section aria-labelledby="recent-title">
          <h2 id="recent-title" className="dash-heading">Recent photos and videos</h2>
          <div className="media-grid">
            {recent.map((file) => <MediaTile key={`${file.id}|${file.name}`} file={file} onOpen={view} />)}
          </div>
        </section>
      )}
    </div>
  );
}

/** Drag files here (or browse) to send them to the phone. */
function DropBox() {
  const { upload, uploads, fastLink } = usePairing();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  function accept(list: FileList | null) {
    if (list?.length) upload(Array.from(list));
  }

  return (
    <section className="drop-section" aria-labelledby="drop-title">
      <div className={`drop-box${over ? " over" : ""}`}
        onDragOver={(event) => { event.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => { event.preventDefault(); setOver(false); accept(event.dataTransfer.files); }}>
        <span className="icon-tile"><UploadCloud size={26} /></span>
        <h2 id="drop-title">Send files to your phone</h2>
        <p>Drag and drop files here, or browse to choose them.</p>
        <input ref={input} type="file" multiple hidden onChange={(event) => { accept(event.currentTarget.files); event.currentTarget.value = ""; }} />
        <button className="button primary-button" type="button" onClick={() => input.current?.click()}>Browse files</button>
        {!fastLink && <small>Sending needs a direct link to your phone. Pair again on the same Wi-Fi or hotspot if this stays unavailable.</small>}
      </div>

      {uploads.length > 0 && (
        <ul className="upload-list" aria-label="Files sent to your phone">
          {uploads.map((item) => (
            <li key={item.id}>
              {item.state === "sending" ? <LoaderCircle className="spin" size={17} /> : item.state === "done" ? <CircleCheck size={17} /> : <CircleAlert size={17} />}
              <span title={item.name}>{item.name}</span>
              <em>{item.state === "sending" ? `${item.percent}%` : item.state === "done" ? "Saved on phone" : "Failed"}</em>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
