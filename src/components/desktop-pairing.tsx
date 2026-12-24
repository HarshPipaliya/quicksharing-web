"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CircleAlert, Link2, LoaderCircle, Monitor, RefreshCw, ScanLine, Smartphone, Wifi } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { usePairing } from "@/components/pairing-provider";
import { isLoopbackHostname } from "@/lib/pairing-link";

/** QR code panel. As soon as a phone connects, the browser opens the /files page. */
export function DesktopPairing({ variant = "card" }: { variant?: "card" | "phone" }) {
  const router = useRouter();
  const { status, start, startNewSession } = usePairing();
  const [copied, setCopied] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const linkInput = useRef<HTMLInputElement>(null);
  const [slow, setSlow] = useState(false);
  const { phase } = status;
  const code = status.phase === "waiting" ? status.link : "";

  // If nobody scans the code for a while, the usual cause is that the phone is on a different network.
  useEffect(() => {
    if (!code) return;
    const timer = setTimeout(() => setSlow(true), 25_000);
    return () => { clearTimeout(timer); setSlow(false); };
  }, [code]);

  useEffect(() => start(), [start]);

  useEffect(() => {
    if (phase === "connected") router.push("/files");
  }, [phase, router]);

  useEffect(() => {
    if (showLink) linkInput.current?.select();
  }, [showLink]);

  async function copyLink() {
    if (status.phase !== "waiting") return;
    try {
      await navigator.clipboard.writeText(status.link);
      setCopied(true);
    } catch {
      setShowLink(true);
    }
  }

  function newCode() {
    setCopied(false);
    setShowLink(false);
    startNewSession();
  }

  const pairingCode = status.phase === "waiting" ? (
    <div className="qr-frame qr-scan">
      <QRCodeSVG value={status.link} size={240} marginSize={4} level="M" title="Pairing QR code" />
    </div>
  ) : phase === "idle" || phase === "starting" ? (
    <div className="qr-frame qr-loading" role="status" aria-label="Creating a pairing code">
      <span className="qr-skeleton" aria-hidden="true" />
    </div>
  ) : (
    <div className="pair-empty" role="status">
      {phase === "ended" ? <CircleAlert size={29} /> : <LoaderCircle className="spin" size={29} />}
      <strong>{phase === "ended" ? "Session closed" : phase === "connecting" || phase === "awaiting" ? "Please click Accept on your phone" : "Opening your files."}</strong>
      {status.phase === "ended" && <p>{status.message}</p>}
      {(phase === "connecting" || phase === "awaiting") && <p>Your phone is asking for permission to connect both devices securely.</p>}
    </div>
  );
  const linkField = status.phase === "waiting" && showLink && (
    <input className="text-input link-field" ref={linkInput} aria-label="Pairing link" value={status.link} readOnly />
  );
  const networkHint = status.phase === "waiting" && isLoopbackHostname(new URL(status.link).hostname) && (
    <p className="network-hint">For a phone to reach this local server, open the desktop page using your computer&apos;s Wi-Fi IP address.</p>
  );

  if (variant === "phone") {
    return (
      <section className="phone-wrap" id="pair" aria-labelledby="pair-title">
        <div className="phone">
          <span className="phone-button phone-button-a" aria-hidden />
          <span className="phone-button phone-button-b" aria-hidden />
          <span className="phone-button phone-button-c" aria-hidden />
          <div className="phone-screen">
            <span className="phone-island" aria-hidden />
            <div className="phone-body">
              <span className="phone-chip"><Smartphone size={14} /> Connect a Device</span>
              <h2 id="pair-title">Scan with Quick Sharing app from your device</h2>
              <div className="phone-qr">{pairingCode}</div>
              <p className="phone-note">Device must be connected to the same Wi-Fi router or mobile hotspot.</p>
            </div>
            <span className="phone-bar" aria-hidden />
          </div>
        </div>
        <div className="phone-actions">
          {status.phase === "waiting" ? (
            <button className="text-button" type="button" onClick={() => void copyLink()}>
              {copied ? <Check size={15} /> : <Link2 size={15} />}{copied ? "Link copied" : "Copy pairing link"}
            </button>
          ) : phase === "ended" && (
            <button className="text-button" type="button" onClick={newCode}><RefreshCw size={15} /> New code</button>
          )}
        </div>
        {linkField}
        {networkHint}
      </section>
    );
  }

  return (
    <section className="pair-card" id="pair" aria-labelledby="pair-title">
      <div className="pair-heading">
        <span className="icon-tile"><Monitor size={21} /></span>
        <div>
          <h2 id="pair-title">Connect your phone</h2>
          <p>Open Quick Sharing on your phone and scan this code.</p>
        </div>
      </div>

      <div className="qr-area">
        {pairingCode}
        {linkField}
        {status.phase === "waiting" && (
          <p className={`wifi-hint${slow ? " alert" : ""}`} role="status">
            <Wifi size={15} />
            {slow ? "Still waiting for your phone. Make sure the phone and computer are on the same Wi-Fi or connected through the same mobile hotspot."
              : "Keep your phone and computer on the same Wi-Fi or mobile hotspot."}
          </p>
        )}
        {networkHint}
      </div>

      <div className="pair-footer">
        <span className={`connection-status ${phase === "ended" ? "inactive" : ""}`} role="status">
          <span />{phase === "waiting" ? "Ready to pair" : phase === "ended" ? "Disconnected" : "Connecting"}
        </span>
        {status.phase === "waiting" ? (
          <button className="text-button" type="button" onClick={() => void copyLink()}>
            {copied ? <Check size={15} /> : <Link2 size={15} />}{copied ? "Link copied" : "Copy link"}
          </button>
        ) : phase === "ended" && (
          <button className="text-button" type="button" onClick={newCode}><RefreshCw size={15} /> New code</button>
        )}
      </div>
      {status.phase === "waiting" && <p className="pair-caption"><ScanLine size={15} /> Single-use code · Expires in 10 minutes</p>}
    </section>
  );
}
