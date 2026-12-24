"use client";

import { useRef, useState } from "react";
import { Link2, Mail, UploadCloud } from "lucide-react";
import { FloatingFiles } from "@/components/floating-files";
import { SendPanel } from "@/components/send-panel";
import { useLogin } from "@/components/auth-dialog";
import { getSession, useSession } from "@/lib/api";

/** File sharing by link or email: choose files first, then fill in the transfer details. */
export function FileShare() {
  const [files, setFiles] = useState<File[]>([]);
  const [composing, setComposing] = useState(false);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const session = useSession();
  const login = useLogin();

  function choose(list: FileList | null) {
    if (!list?.length) return;
    const chosen = Array.from(list);
    const compose = () => {
      setFiles(chosen);
      setComposing(true);
    };
    if (getSession()) compose();
    else login("login", compose);
  }

  return (
    <section
      className="send-hero" aria-label="Cloud file transfer"
      // Stops the browser from opening a file that is dropped just outside the box.
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => event.preventDefault()}
    >
      <FloatingFiles />
      {session && composing ? (
        <SendPanel files={files} setFiles={setFiles} onClose={() => { setFiles([]); setComposing(false); }} />
      ) : (
        <div className="picker">
          <h1>File Sharing</h1>
          <p>Send files with a shareable link or straight to an inbox. They are deleted automatically when the transfer expires.</p>
          <div
            className={`send-drop${over ? " over" : ""}`}
            onClick={() => input.current?.click()}
            onDragOver={(event) => { event.preventDefault(); setOver(true); }}
            onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false); }}
            onDrop={(event) => { event.preventDefault(); setOver(false); choose(event.dataTransfer.files); }}
          >
            <span className="icon-tile"><UploadCloud size={24} /></span>
            <strong>Drag and drop your files here</strong>
            <span>or choose them from your device</span>
            {/* The click bubbles up to the drop box, which opens the file window. */}
            <button className="button primary-button" type="button">Select files</button>
          </div>
          <input ref={input} type="file" multiple hidden onChange={(event) => { choose(event.currentTarget.files); event.currentTarget.value = ""; }} />
          <p className="send-hint"><span><Link2 size={14} /> Shareable link</span><span><Mail size={14} /> Straight to an inbox</span></p>
        </div>
      )}
    </section>
  );
}
