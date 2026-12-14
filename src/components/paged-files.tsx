"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const filesPerPage = 50;

export function PagedFiles<T>({ files, label, renderFile }: {
  files: readonly T[];
  label: string;
  renderFile: (file: T) => ReactNode;
}) {
  const [selectedPage, setSelectedPage] = useState(0);
  const lastPage = Math.max(0, Math.ceil(files.length / filesPerPage) - 1);
  const page = Math.min(selectedPage, lastPage);
  const start = page * filesPerPage;
  const end = Math.min(start + filesPerPage, files.length);

  return (
    <div className="paged-files">
      <ul className="file-list" key={page} aria-label={label}>
        {files.slice(start, end).map(renderFile)}
      </ul>
      {lastPage > 0 && (
        <div className="file-pagination">
          <span role="status">{start + 1}–{end} of {files.length} files</span>
          <button className="icon-button" type="button" disabled={page === 0}
            aria-label="Previous files" onClick={() => setSelectedPage(page - 1)}><ChevronLeft size={17} /></button>
          <button className="icon-button" type="button" disabled={page === lastPage}
            aria-label="Next files" onClick={() => setSelectedPage(page + 1)}><ChevronRight size={17} /></button>
        </div>
      )}
    </div>
  );
}
