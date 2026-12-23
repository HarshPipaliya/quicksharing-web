"use client";

import { useState } from "react";
import { Clock, Lock, ShieldCheck, Zap } from "lucide-react";
import { PhonePairing } from "@/components/desktop-pairing";
import { FloatingFiles } from "@/components/floating-files";
import { SendCard } from "@/components/send-card";
import { SendPanel } from "@/components/send-panel";
import { useLogin } from "@/components/auth-dialog";
import { useSession } from "@/lib/api";

export function Hero() {
  const [files, setFiles] = useState<File[]>([]);
  const session = useSession();
  const openLogin = useLogin();

  function chooseFiles(selected: File[]) {
    setFiles(selected);
    if (!session) openLogin();
  }

  if (files.length > 0) {
    return (
      <section className="hero send-hero" aria-label="Send files">
        <FloatingFiles />
        <SendPanel files={files} setFiles={setFiles} onClose={() => setFiles([])} />
      </section>
    );
  }

  return (
    <section className="hero wrap" aria-labelledby="hero-title">
      <div className="hero-copy">
        <div className="network-pill"><Zap size={15} /> Quick, private, no clutter</div>
        <h1 id="hero-title">Share anything,<br className="wide-break" /> <em>instantly.</em></h1>
        <p>Move files from your phone to your PC without a USB cable, or send them to anyone by link or email.</p>
        <SendCard onFiles={chooseFiles} />
        <div className="hero-benefits">
          <span><ShieldCheck size={16} /> Direct phone to PC transfer</span>
          <span><Lock size={16} /> Optional password</span>
          <span><Clock size={16} /> Automatic expiry</span>
        </div>
      </div>
      <div className="hero-phone"><PhonePairing /></div>
    </section>
  );
}
