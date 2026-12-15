"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CircleAlert, LayoutDashboard, LoaderCircle, LogOut, RefreshCw, ShieldCheck, Smartphone } from "lucide-react";
import { usePairing } from "@/components/pairing-provider";
import { Viewer } from "@/components/viewer";
import { sectionFor, sections } from "@/lib/categories";

/** Sidebar layout shared by every /files page. */
export function FilesShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { status, grouped, files, syncing, sync, disconnect, startNewSession } = usePairing();
  const { phase } = status;

  // Nobody is paired (page opened directly or the tab was reloaded): go back to the QR code.
  useEffect(() => {
    const demo = process.env.NODE_ENV === "development" && window.location.search.includes("demo");
    if (phase === "idle" && !demo) router.replace("/");
  }, [phase, router]);

  if (phase === "ended" || phase === "waiting") {
    return (
      <div className="pair-empty files-state" role="status">
        <CircleAlert size={30} />
        <strong>{phase === "ended" ? "Session closed" : "No phone connected"}</strong>
        <p>{status.phase === "ended" ? status.message : "Scan the QR code with your phone to see its files."}</p>
        <button className="button primary-button" type="button" onClick={() => { startNewSession(); router.push("/"); }}>
          <RefreshCw size={16} /> Show a new QR code
        </button>
      </div>
    );
  }

  if (phase !== "connected") {
    const awaiting = phase === "awaiting";
    return (
      <div className="pair-empty files-state" role="status">
        {awaiting ? <ShieldCheck size={32} /> : <LoaderCircle className="spin" size={30} />}
        <strong>{awaiting ? "Please click Accept on your phone" : "Connecting to your phone…"}</strong>
        <p>{awaiting ? "Your phone is asking for permission to connect both devices securely." : "This only takes a moment."}</p>
      </div>
    );
  }

  const slug = pathname.split("/")[2] ?? "";
  const current = sectionFor(slug);
  const title = current?.label ?? "Dashboard";

  return (
    <div className="files-layout">
      <aside className="files-side">
        <div className="side-device">
          <span className="icon-tile"><Smartphone size={21} /></span>
          <div><strong>Your phone</strong><span className="connection-status" role="status"><span />Connected</span></div>
        </div>
        <nav aria-label="File categories">
          <Link href="/files" aria-current={!current ? "page" : undefined}><LayoutDashboard size={19} /><span>Dashboard</span></Link>
          {sections.map(({ key, slug: target, label, icon: Icon }) => (
            <Link key={key} href={`/files/${target}`} aria-current={current?.key === key ? "page" : undefined}>
              <Icon size={19} /><span>{label}</span><em>{grouped[key].length.toLocaleString()}</em>
            </Link>
          ))}
        </nav>
        <button className="side-disconnect" type="button" onClick={() => { disconnect(); router.push("/"); }}>
          <LogOut size={17} /> Disconnect
        </button>
      </aside>

      <div className="files-content">
        <div className="files-topbar">
          <div>
            <h1>{title}</h1>
            <p>{files.length.toLocaleString()} {files.length === 1 ? "file" : "files"} on your phone</p>
          </div>
          <button className="sync-button" type="button" onClick={sync} disabled={syncing} aria-label="Sync files from your phone" title="Sync files from your phone">
            <RefreshCw size={18} className={syncing ? "spin" : undefined} /><span>{syncing ? "Syncing…" : "Sync"}</span>
          </button>
        </div>
        <Notice />
        {children}
      </div>
      <Viewer />
    </div>
  );
}

function Notice() {
  const { notice } = usePairing();
  return notice ? <p className="notice" role="status">{notice}</p> : null;
}
