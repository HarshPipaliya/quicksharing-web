"use client";

import { useRef, useState } from "react";
import { Link2, Mail, UploadCloud } from "lucide-react";

/** The hero's file picker. Choosing files hands them to the hero, which switches to the send screen. */
export function SendCard({ onFiles }: { onFiles: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  function add(list: FileList | null) {
    if (list?.length) onFiles(Array.from(list));
  }

  return (
    <div className="send-card">
      <div
        className={`send-drop${over ? " over" : ""}`}
        onDragOver={(event) => { event.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => { event.preventDefault(); setOver(false); add(event.dataTransfer.files); }}
      >
        <span className="icon-tile"><UploadCloud size={22} /></span>
        <div className="send-drop-text">
          <strong>Send files by link or email</strong>
          <span>Drop files here, or browse. Up to 3 days, optional password.</span>
        </div>
        <input ref={input} type="file" multiple hidden onChange={(event) => { add(event.currentTarget.files); event.currentTarget.value = ""; }} />
        <button className="button primary-button" type="button" onClick={() => input.current?.click()}>Select files</button>
      </div>
      <p className="send-hint"><span><Link2 size={14} /> Shareable link</span><span><Mail size={14} /> Straight to an inbox</span></p>
    </div>
  );
}
