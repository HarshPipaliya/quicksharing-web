"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, LoaderCircle, Search } from "lucide-react";
import { FileCard, FolderCard, MediaTile } from "@/components/file-tiles";
import { usePairing } from "@/components/pairing-provider";
import { sectionFor } from "@/lib/categories";
import { documentKind } from "@/lib/files";
import type { DocumentKind, SharedFile } from "@/lib/files";

const pageSize = 60;

const documentTabs: { key: DocumentKind | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pdf", label: "PDF" },
  { key: "docs", label: "Docs" },
  { key: "sheets", label: "Sheets" },
  { key: "slides", label: "Slides" },
  { key: "text", label: "Text" },
  { key: "archives", label: "Archives" },
  { key: "others", label: "Others" },
];

/** Gallery of every file in one section: photos and videos by folder, documents by type, and so on. */
export function Gallery() {
  const { category } = useParams<{ category: string }>();
  // Start fresh (no open folder, "All" documents) whenever another section is chosen.
  return <SectionGallery key={category} category={category} />;
}

function SectionGallery({ category }: { category: string }) {
  const section = sectionFor(category);
  const { grouped, catalogReady, view } = usePairing();
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(pageSize);
  const [folder, setFolder] = useState<string | null>(null);
  const [tab, setTab] = useState<DocumentKind | "all">("all");
  const sentinel = useRef<HTMLDivElement>(null);
  const files = useMemo(() => (section ? grouped[section.key] : []), [grouped, section]);
  const documents = section?.key === "documents";

  const folders = useMemo(() => {
    const result = new Map<string, SharedFile[]>();
    if (!section?.media) return result;
    for (const file of files) {
      const name = file.folder?.trim() || "Other";
      result.set(name, [...(result.get(name) ?? []), file]);
    }
    return new Map([...result].sort((a, b) => b[1].length - a[1].length));
  }, [files, section]);

  const tabCounts = useMemo(() => {
    const counts: Partial<Record<DocumentKind | "all", number>> = { all: files.length };
    if (documents) for (const file of files) counts[documentKind(file)] = (counts[documentKind(file)] ?? 0) + 1;
    return counts;
  }, [files, documents]);

  // Folder view only when the phone told us about folders; otherwise one flat gallery.
  const hasFolders = folders.size > 1 || (folders.size === 1 && !folders.has("Other"));
  const showFolders = Boolean(section?.media) && hasFolders && folder === null && !query.trim();
  const needle = query.trim().toLowerCase();
  const matches = useMemo(() => {
    let list = files;
    if (section?.media && folder !== null) list = folders.get(folder) ?? [];
    if (documents && tab !== "all") list = list.filter((file) => documentKind(file) === tab);
    return needle ? list.filter((file) => file.name.toLowerCase().includes(needle)) : list;
  }, [files, folders, folder, documents, tab, needle, section]);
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
  }, [matches.length, showFolders]);

  if (!section) return <p className="notice">This section does not exist.</p>;
  const Tile = section.media ? MediaTile : FileCard;
  const unit = (count: number) => (count === 1 ? section.noun : `${section.noun}s`);

  return (
    <section aria-labelledby="gallery-title">
      {documents && (
        <div className="sub-tabs" role="tablist" aria-label="Document types">
          {documentTabs.filter(({ key }) => key === "all" || key === "others" || (tabCounts[key] ?? 0) > 0).map(({ key, label }) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key}
              onClick={() => { setTab(key); setShown(pageSize); }}>
              {label}<em>{(tabCounts[key] ?? 0).toLocaleString()}</em>
            </button>
          ))}
        </div>
      )}

      <div className="gallery-head">
        <div className="gallery-title-row">
          {section.media && folder !== null && (
            <button className="back-button" type="button" onClick={() => { setFolder(null); setShown(pageSize); }}>
              <ArrowLeft size={16} /> Folders
            </button>
          )}
          <p id="gallery-title" className="gallery-count">
            {showFolders
              ? `${folders.size.toLocaleString()} ${folders.size === 1 ? "folder" : "folders"} · ${files.length.toLocaleString()} ${unit(files.length)}`
              : `${folder !== null ? `${folder} · ` : ""}${matches.length.toLocaleString()} ${unit(matches.length)}`}
          </p>
        </div>
        <label className="files-search">
          <Search size={16} />
          <input type="search" placeholder={`Search ${section.label.toLowerCase()}`} aria-label={`Search ${section.label}`}
            value={query} onChange={(event) => { setQuery(event.target.value); setShown(pageSize); }} />
        </label>
      </div>

      {!catalogReady ? (
        <div className="pair-empty" role="status"><LoaderCircle className="spin" size={28} /><strong>Loading from your phone…</strong></div>
      ) : showFolders ? (
        <div className="folder-grid">
          {[...folders].map(([name, list]) => <FolderCard key={name} name={name} files={list} onOpen={() => { setFolder(name); setShown(pageSize); }} />)}
        </div>
      ) : matches.length === 0 ? (
        <div className="pair-empty" role="status">
          <section.icon size={30} />
          <strong>{needle ? `No ${section.label.toLowerCase()} match “${query}”` : `No ${section.label.toLowerCase()} found`}</strong>
          {!needle && <p>{emptyHint(section.key)}</p>}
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

function emptyHint(key: string) {
  if (key === "documents") return "Allow “all files access” for Quick Sharing on your phone to list documents, then press Sync. You can also tap Add files on the phone.";
  if (key === "apps") return "Apps are listed from Android phones. Press Sync after updating Quick Sharing on your phone.";
  return "Allow photo, video and music access for Quick Sharing on your phone, then press Sync.";
}
