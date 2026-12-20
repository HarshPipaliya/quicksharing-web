import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = {
  title: "About Quick Sharing",
  description: "Quick Sharing moves photos, videos and files from your phone to your PC without a USB cable, and lets you send files to anyone by link or email, with optional passwords and automatic expiry.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <InfoPage title="About Quick Sharing"
      intro="Quick Sharing is a free, browser-based way to share files. Move them between your phone and your computer without a USB cable, or send them to anyone by link or email."
      sections={[
        { title: "Why we built it", body: "Moving a photo from a phone to a computer should not need a cable, a cloud account or a chat app that compresses your pictures. Quick Sharing connects the two devices directly over your Wi-Fi or hotspot so files keep their original quality and never wait in a queue on someone else’s server." },
        { title: "Phone to PC", body: "Open Quick Sharing on your computer and scan the code with the phone app. After you allow the connection, your phone lists its photos (by album), videos, music, documents and installed apps in your browser. You can preview most files instantly, download them, or drag files from your computer to the phone." },
        { title: "Link and email", body: "Choose files on the home page, add a title and a message, and either create a link or enter an email address and we send it for you. Links can be protected with a password and always expire within 3 days, after which the files are deleted automatically." },
        { title: "What makes it different", body: "Phone to PC transfers travel directly between your devices: the pairing service only introduces them and never stores or sees your files. Links and emails are for when the other person is somewhere else. Either way there is nothing to install on the computer, and files keep their original quality." },
        { title: "Who it is for", body: "Anyone who wants to back up holiday photos, copy a video to edit on a laptop, send a PDF to a printer PC, grab an APK, or hand a file to a colleague without emailing it to themselves." },
        { title: "Get in touch", body: <p>Questions, feedback or a feature request? Visit the <Link href="/contact">contact page</Link>. Read how we handle data in our <Link href="/privacy">privacy policy</Link>.</p> },
      ]} />
  );
}
