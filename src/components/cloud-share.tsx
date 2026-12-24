"use client";

import Link from "next/link";
import { ArrowUpRight, ScanLine, ShieldCheck, Wifi, Zap } from "lucide-react";
import { DesktopPairing } from "@/components/desktop-pairing";

/** The home page hero. */
export function CloudShare() {
  return (
    <section className="hero wrap" aria-labelledby="hero-title">
      <div className="hero-copy">
        <div className="network-pill"><Wifi size={16} /> Built for Wi-Fi and hotspots</div>
        <h1 id="hero-title">From your phone<br className="wide-break" /> to your <em>computer.</em></h1>
        <p>Transfer photos, videos and files over Wi-Fi. Scan the QR code, pick what to share, and download it on your computer.</p>
        <div className="hero-actions">
          <a className="button primary-button" href="/receive" target="_blank" rel="noopener">Open desktop tab <ArrowUpRight size={17} /></a>
          <Link className="button secondary-button" href="/scan"><ScanLine size={17} /> Open scanner</Link>
        </div>
        <div className="hero-benefits">
          <span><ShieldCheck size={16} /> No account needed</span>
          <span><Zap size={16} /> Direct file transfer</span>
        </div>
      </div>
      <div className="hero-phone"><DesktopPairing variant="phone" /></div>
    </section>
  );
}
