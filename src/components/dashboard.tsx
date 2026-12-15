"use client";

import Link from "next/link";
import { ChevronRight, ShieldCheck } from "lucide-react";
import { MediaTile } from "@/components/file-tiles";
import { usePairing } from "@/components/pairing-provider";
import { sections } from "@/lib/categories";
import { formatBytes } from "@/lib/files";

export function Dashboard() {
  const { grouped, files, catalogReady, view } = usePairing();
  const total = files.reduce((sum, file) => sum + (file.size ?? 0), 0);
  const recent = [...grouped.photos.slice(0, 8), ...grouped.videos.slice(0, 4)];

  return (
    <div className="dashboard">
      <div className="stat-hero">
        <div>
          <p>Shared from your phone</p>
          <strong>{catalogReady ? files.length.toLocaleString() : "…"} <span>files</span></strong>
          {catalogReady && total > 0 && <small>{formatBytes(total)} in total</small>}
        </div>
        <span className="secure-note"><ShieldCheck size={16} /> Direct, encrypted connection. Nothing is uploaded to a server.</span>
      </div>

      <div className="stat-grid">
        {sections.map(({ key, slug, label, icon: Icon }) => {
          const list = grouped[key];
          const size = list.reduce((sum, file) => sum + (file.size ?? 0), 0);
          return (
            <Link key={key} href={`/files/${slug}`} className="stat-card">
              <span className="icon-tile"><Icon size={21} /></span>
              <span className="stat-text"><strong>{label}</strong><span>{list.length.toLocaleString()} {list.length === 1 ? "item" : "items"}{size > 0 && ` · ${formatBytes(size)}`}</span></span>
              <ChevronRight size={18} />
            </Link>
          );
        })}
      </div>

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
