"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Camera, ImagePlus, LoaderCircle, ScanLine } from "lucide-react";
import { pairingToken } from "@/lib/pairing-link";

export function Scanner() {
  const router = useRouter();
  const [camera, setCamera] = useState<"idle" | "starting" | "live">("idle");
  const [link, setLink] = useState("");
  const [message, setMessage] = useState("");
  const [readingImage, setReadingImage] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const imagePicker = useRef<HTMLInputElement>(null);
  const stop = useRef<(() => void) | undefined>(undefined);

  useEffect(() => () => stop.current?.(), []);

  function openPairing(value: string) {
    const token = pairingToken(value);
    if (!token) return false;
    stop.current?.();
    router.replace(`/share#${token}`);
    return true;
  }

  async function startCamera() {
    setMessage("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setMessage("The in-page camera requires HTTPS. Use your phone’s Camera app, upload a QR image, or paste the pairing link.");
      return;
    }

    setCamera("starting");
    let stream: MediaStream | undefined;
    let frame = 0;
    let stopped = false;
    stop.current = () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((track) => track.stop());
      if (video.current) video.current.srcObject = null;
    };

    try {
      const { default: decode } = await import("jsqr");
      if (stopped) return;
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      const player = video.current;
      if (stopped || !player) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      player.srcObject = stream;
      await player.play();
      if (stopped) return;
      setCamera("live");

      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("A camera preview could not be created.");
      let lastRead = 0;

      function readFrame(time: number) {
        if (stopped) return;
        if (player && context && player.videoWidth && time - lastRead > 150) {
          lastRead = time;
          const scale = Math.min(1, 640 / Math.max(player.videoWidth, player.videoHeight));
          const width = Math.round(player.videoWidth * scale);
          const height = Math.round(player.videoHeight * scale);
          if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
          }
          context.drawImage(player, 0, 0, width, height);
          const image = context.getImageData(0, 0, width, height);
          const code = decode(image.data, width, height, { inversionAttempts: "dontInvert" });
          if (code && openPairing(code.data)) return;
          if (code) setMessage("That QR code does not match this site. Scan the code shown on your computer.");
        }
        frame = requestAnimationFrame(readFrame);
      }
      frame = requestAnimationFrame(readFrame);
    } catch {
      if (stopped) return;
      stop.current?.();
      setCamera("idle");
      setMessage("The camera could not be opened. Check your browser permissions or use one of the other options below.");
    }
  }

  async function scanImage(file?: File) {
    if (!file) return;
    setMessage("");
    setReadingImage(true);
    try {
      const { default: decode } = await import("jsqr");
      const image = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      const context = canvas.getContext("2d");
      context?.drawImage(image, 0, 0, canvas.width, canvas.height);
      image.close();
      const pixels = context?.getImageData(0, 0, canvas.width, canvas.height);
      const code = pixels && decode(pixels.data, pixels.width, pixels.height);
      if (!code || !openPairing(code.data)) setMessage("No pairing code was found in this image. Try a clearer photo or paste the link.");
    } catch {
      setMessage("This image could not be read. Try another image or paste the link.");
    } finally {
      setReadingImage(false);
    }
  }

  return (
    <div className="utility-content">
      <span className="icon-tile"><ScanLine size={23} /></span>
      <h1>Scan a QR code</h1>
      <p>Point your phone at the pairing code on your computer. Keep both devices on the same Wi-Fi or hotspot.</p>
      <div className="camera-view" data-active={camera === "live"}>
        <video ref={video} muted playsInline aria-label="QR scanner camera preview" />
        {camera !== "live" && (camera === "starting" ? <LoaderCircle className="spin" size={34} /> : <ScanLine size={44} />)}
      </div>
      <div className="utility-actions">
        {camera === "idle" ? (
          <button className="button primary-button" type="button" onClick={() => void startCamera()}><Camera size={17} /> Start camera</button>
        ) : (
          <button className="button secondary-button" type="button" onClick={() => {
            stop.current?.();
            setCamera("idle");
          }}>Stop camera</button>
        )}
        <input type="file" accept="image/*" hidden ref={imagePicker} onChange={(event) => {
          void scanImage(event.currentTarget.files?.[0]);
          event.currentTarget.value = "";
        }} />
        <button className="button secondary-button" type="button" disabled={readingImage} onClick={() => imagePicker.current?.click()}>
          <ImagePlus size={17} /> {readingImage ? "Reading image…" : "Upload QR image"}
        </button>
      </div>
      <form className="link-form" onSubmit={(event) => {
        event.preventDefault();
        if (!openPairing(link)) setMessage("Paste the full pairing link copied from your computer.");
      }}>
        <label htmlFor="pairing-link">Or paste a pairing link</label>
        <div>
          <input className="text-input" id="pairing-link" type="url" required autoCapitalize="none"
            autoComplete="off" spellCheck={false} placeholder="https://…" value={link} onChange={(event) => setLink(event.target.value)} />
          <button className="button secondary-button" type="submit" aria-label="Open pairing link"><ArrowRight size={19} /></button>
        </div>
      </form>
      {message && <p className="notice" role="status">{message}</p>}
    </div>
  );
}
