"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { LoaderCircle, Search } from "lucide-react";
import { FileCard, MediaTile } from "@/components/file-tiles";
import { usePairing } from "@/components/pairing-provider";
import { sectionFor } from "@/lib/categories";

const pageSize = 60;

/** Gallery of every file in one category (photos, videos, music, documents, apps, other). */
export function Gallery() {
  const { category } = useParams<{ category: string }>();
  const section = sectionFor(category);
  const { grouped, catalogReady, view } = usePairing();
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(pageSize);
  const sentinel = useRef<HTMLDivElement>(null);
  const files = useMemo(() => (section ? grouped[section.key] : []), [grouped, section]);
  const needle = query.trim().toLowerCase();
  const matches = useMemo(() => (needle ? files.filter((file) => file.name.toLowerCase().includes(needle)) : files), [files, needle]);
  const visible = matches.slice(0, shown);

  useEffect(() => {
    const element = sentinel.current;
    if (!element) return;
    // Show the next page as the end of the gallery scrolls into view.
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setShown((count) => count + pageSize);
    }, { rootMargin: "600px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [matches.length]);

  if (!section) return <p className="notice">This section does not exist.</p>;
  const Tile = section.media ? MediaTile : FileCard;

  return (
    <section aria-labelledby="gallery-title">
      <div className="gallery-head">
        <p id="gallery-title" className="gallery-count">
          {matches.length.toLocaleString()} {matches.length === 1 ? section.noun : `${section.noun}s`}
        </p>
        <label className="files-search">
          <Search size={16} />
          <input type="search" placeholder={`Search ${section.label.toLowerCase()}`} aria-label={`Search ${section.label}`}
            value={query} onChange={(event) => { setQuery(event.target.value); setShown(pageSize); }} />
        </label>
      </div>

      {!catalogReady ? (
        <div className="pair-empty" role="status"><LoaderCircle className="spin" size={28} /><strong>Loading from your phone…</strong></div>
      ) : matches.length === 0 ? (
        <div className="pair-empty" role="status">
          <section.icon size={30} />
          <strong>{needle ? `No ${section.label.toLowerCase()} match “${query}”` : `No ${section.label.toLowerCase()} shared`}</strong>
          {!needle && <p>Tap Add files or Add folder on your phone to share more, then press Sync.</p>}
        </div>
      ) : (
        <div className={section.media ? "media-grid" : "card-grid"}>
          {visible.map((file) => <Tile key={`${file.id}|${file.name}`} file={file} onOpen={view} />)}
        </div>
      )}
      <div ref={sentinel} aria-hidden="true" />
    </section>
  );
}
