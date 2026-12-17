"use client";

import { useEffect } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeftRight, CircleAlert, House, LogOut, RefreshCw, Smartphone } from "lucide-react";
import { usePairing } from "@/components/pairing-provider";
import { Viewer } from "@/components/viewer";
import { sectionFor, sections } from "@/lib/categories";

/** Sidebar layout shared by every /files page. */
export function FilesShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { status, grouped, catalogReady, syncing, sync, disconnect, startNewSession } = usePairing();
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
    return <Splash title={awaiting ? "Please tap Allow on your phone" : "Connecting to your phone…"}
      text={awaiting ? "Your phone is asking for permission to connect both devices securely." : "This only takes a moment."} />;
  }

  // Connected, but the phone is still sending its file list.
  if (!catalogReady) return <Splash title="Loading your files…" text="Your phone is sending its photos, videos, music, documents and apps." />;

  const slug = pathname.split("/")[2] ?? "";
  const current = sectionFor(slug);
  const title = current?.label ?? "Home";

  return (
    <div className="files-layout">
      <aside className="files-side">
        <div className="side-device">
          <span className="icon-tile"><Smartphone size={21} /></span>
          <div><strong>Your phone</strong><span className="connection-status" role="status"><span />Connected</span></div>
        </div>
        <nav aria-label="File categories">
          <Link href="/files" aria-current={!current ? "page" : undefined}><House size={19} /><span>Home</span></Link>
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
            <p>{current ? "Browse, preview and download from your phone" : "Everything your phone is sharing, in one place"}</p>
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

/** Full-screen loader shown while the phone connects and sends its file list. */
function Splash({ title, text }: { title: string; text: string }) {
  return (
    <div className="splash" role="status" aria-live="polite">
      <div className="splash-orb">
        <span className="splash-ring" />
        <span className="splash-mark"><ArrowLeftRight size={34} /></span>
      </div>
      <strong>{title}</strong>
      <p>{text}</p>
      <div className="splash-bar" aria-hidden="true"><span /></div>
    </div>
  );
}
