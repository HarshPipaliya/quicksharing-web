import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Quick Sharing handles your files and data: files move directly between your devices and are never uploaded to our servers.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <InfoPage title="Privacy Policy" updated="December 2026"
      intro="Quick Sharing is designed so that your files stay between your own devices. This page explains what is and is not collected."
      sections={[
        { title: "Your files", body: "Photos, videos, music, documents and apps you share travel directly from your phone to your computer’s browser (and back) over your local network or an encrypted peer-to-peer connection. We do not upload, copy, scan or store them on our servers." },
        { title: "What the pairing service sees", body: "To introduce your two devices, our pairing service briefly handles a single-use pairing code, connection-setup messages and the kind of device that joined (for example “Android app” or “desktop web”). Pairing codes expire after ten minutes and records are temporary." },
        { title: "Permissions on your phone", body: "The phone app asks for access to your photos, videos and audio, and optionally to your documents and the list of installed apps, only so they can be shown to the computer you chose to pair with. The camera is used only to scan the pairing code. You can revoke any permission in your phone’s settings at any time." },
        { title: "Accounts and tracking", body: "There are no accounts. We do not sell personal data and we do not use your files for advertising." },
        { title: "Cookies and local storage", body: "The website keeps a pairing session in memory while a tab is open. The phone app stores only your appearance choice and a short list of recent sessions (counts and times, never file names) on the phone." },
        { title: "Contact", body: <p>Questions about privacy? Reach us through the <Link href="/contact">contact page</Link>.</p> },
      ]} />
  );
}
