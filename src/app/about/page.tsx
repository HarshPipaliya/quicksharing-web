import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage } from "@/components/info-page";
import { SITE_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "About Quick Sharing",
  description: "Quick Sharing moves photos, videos, music, documents and apps between your phone and computer over Wi-Fi, or share them by link or email.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <InfoPage title="About Quick Sharing"
      intro="Quick Sharing is a free, browser-based way to move files between your phone and your computer. Scan a QR code, browse your phone’s files on the big screen and download what you need."
      sections={[
        { title: "Why we built it", body: "Moving a photo from a phone to a computer should not need a cable, a cloud account or a chat app that compresses your pictures. Quick Sharing connects the two devices directly over your Wi-Fi or hotspot so files keep their original quality and never wait in a queue on someone else’s server." },
        { title: "How it works", body: "Open Quick Sharing on your computer and scan the code with the phone app. After you allow the connection, your phone lists its photos (by album), videos, music, documents and installed apps in your browser. You can preview most files instantly, download them, or drag files from your computer to the phone." },
        { title: "What makes it different", body: "Files travel directly between your devices. For direct transfers, the pairing service only introduces the two devices to each other; it never stores or sees your files. There is nothing to install on the computer, no sign-up and no file-size limit when your browser can save directly to disk. If you choose to share by link or email instead, sign in with Google; those files are kept in cloud storage until the transfer expires." },
        { title: "Who it is for", body: "Anyone who wants to back up holiday photos, copy a video to edit on a laptop, send a PDF to a printer PC, grab an APK, or hand a file to a colleague without emailing it to themselves." },
        { title: "Get in touch", body: <p>Questions, feedback or a feature request? Write to <a href={`mailto:${SITE_EMAIL}`}>{SITE_EMAIL}</a> or visit the <Link href="/contact">contact page</Link>. Read how we handle data in our <Link href="/privacy">privacy policy</Link>.</p> },
      ]} />
  );
}
