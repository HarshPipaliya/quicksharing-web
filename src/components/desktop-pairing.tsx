"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CircleAlert, Link2, LoaderCircle, Monitor, RefreshCw, Smartphone } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { usePairing } from "@/components/pairing-provider";
import { isLoopbackHostname } from "@/lib/pairing-link";

/**
 * Shared logic for the QR panels: starts pairing, opens /files once a phone connects, and quietly gets a
 * new code if the connection to the pairing service drops while nobody has scanned yet. A code never
 * expires just because time has passed.
 */
function usePairingPanel() {
  const router = useRouter();
  const { status, start, startNewSession } = usePairing();
  const [copied, setCopied] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const retries = useRef(0);
  const { phase } = status;

  useEffect(() => start(), [start]);

  useEffect(() => {
    if (phase === "waiting") retries.current = 0;
    if (phase === "connected") router.push("/files");
  }, [phase, router]);

  // The session ended before any phone showed up (for example the connection dropped): try again by itself.
  const reconnecting = status.phase === "ended" && !status.afterPhone;
  useEffect(() => {
    if (!reconnecting) return;
    const delay = Math.min(30_000, 1_500 * 2 ** retries.current);
    const timer = setTimeout(() => { retries.current += 1; startNewSession(); }, delay);
    return () => clearTimeout(timer);
  }, [reconnecting, startNewSession]);

  async function copyLink() {
    if (status.phase !== "waiting") return;
    try {
      await navigator.clipboard.writeText(status.link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setShowLink(true);
    }
  }

  function newCode() {
    setCopied(false);
    setShowLink(false);
    startNewSession();
  }

  return { status, phase, copied, showLink, reconnecting, copyLink, newCode };
}

type Panel = ReturnType<typeof usePairingPanel>;

/** What to show in place of the QR code while there is no code to scan. */
function Waiting({ panel }: { panel: Panel }) {
  const { phase, status, reconnecting } = panel;
  const closed = phase === "ended" && !reconnecting;
  return (
    <div className="pair-empty" role="status">
      {closed ? <CircleAlert size={29} /> : <LoaderCircle className="spin" size={29} />}
      <strong>
        {closed ? "Session closed"
          : reconnecting ? "Reconnecting…"
            : phase === "connecting" || phase === "awaiting" ? "Tap Allow on your phone"
              : phase === "connected" ? "Opening your files…"
                : "Creating a pairing code…"}
      </strong>
      {status.phase === "ended" && closed && <p>{status.message}</p>}
      {(phase === "connecting" || phase === "awaiting") && <p>Your phone is asking for permission to connect both devices securely.</p>}
    </div>
  );
}

function LoopbackHint({ link }: { link: string }) {
  if (!isLoopbackHostname(new URL(link).hostname)) return null;
  return <p className="network-hint">To connect a phone to this local server, open this page using your computer’s Wi-Fi IP address.</p>;
}

/** The QR code inside an iPhone-style frame, shown in the home page hero. */
export function PhonePairing() {
  const panel = usePairingPanel();
  const { status, phase, copied, showLink, reconnecting, copyLink, newCode } = panel;
  const linkInput = useRef<HTMLInputElement>(null);
  useEffect(() => { if (showLink) linkInput.current?.select(); }, [showLink]);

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
            <div className="phone-qr">
              {status.phase === "waiting" ? (
                <QRCodeSVG value={status.link} size={256} marginSize={2} level="M" bgColor="#ffffff" fgColor="#0b1427" title="Pairing QR code" />
              ) : (
                <Waiting panel={panel} />
              )}
            </div>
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
        ) : phase === "ended" && !reconnecting && (
          <button className="text-button" type="button" onClick={newCode}><RefreshCw size={15} /> New code</button>
        )}
      </div>
      {status.phase === "waiting" && showLink && <input className="text-input link-field" ref={linkInput} aria-label="Pairing link" value={status.link} readOnly />}
      {status.phase === "waiting" && <LoopbackHint link={status.link} />}
    </section>
  );
}

/** QR code panel as a plain card. As soon as a phone connects, the browser opens the /files page. */
export function DesktopPairing() {
  const panel = usePairingPanel();
  const { status, phase, copied, showLink, reconnecting, copyLink, newCode } = panel;
  const linkInput = useRef<HTMLInputElement>(null);
  useEffect(() => { if (showLink) linkInput.current?.select(); }, [showLink]);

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
        {status.phase === "waiting" ? (
          <div className="qr-frame">
            <QRCodeSVG value={status.link} size={240} marginSize={4} level="M" bgColor="#ffffff" fgColor="#0b1427" title="Pairing QR code" />
          </div>
        ) : (
          <Waiting panel={panel} />
        )}
        {status.phase === "waiting" && showLink && (
          <input className="text-input link-field" ref={linkInput} aria-label="Pairing link" value={status.link} readOnly />
        )}
        {status.phase === "waiting" && <LoopbackHint link={status.link} />}
      </div>

      <div className="pair-footer">
        <span className={`connection-status ${phase === "ended" && !reconnecting ? "inactive" : ""}`} role="status">
          <span />{phase === "waiting" ? "Ready to pair" : phase === "ended" && !reconnecting ? "Disconnected" : "Connecting"}
        </span>
        {status.phase === "waiting" ? (
          <button className="text-button" type="button" onClick={() => void copyLink()}>
            {copied ? <Check size={15} /> : <Link2 size={15} />}{copied ? "Link copied" : "Copy link"}
          </button>
        ) : phase === "ended" && !reconnecting && (
          <button className="text-button" type="button" onClick={newCode}><RefreshCw size={15} /> New code</button>
        )}
      </div>
      <p className="pair-caption">Keep your phone and computer on the same Wi-Fi or mobile hotspot.</p>
    </section>
  );
}
