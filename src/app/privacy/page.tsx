import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Quick Sharing handles your files and data: phone to PC transfers go directly between your devices, and link or email transfers are stored temporarily and deleted automatically.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <InfoPage title="Privacy Policy" updated="December 2026"
      intro="Quick Sharing has two ways to share. Phone to PC transfers stay between your own devices. Link and email transfers are stored for a short time so the other person can download them. This page explains what is and is not collected."
      sections={[
        { title: "Phone to PC transfers", body: "Photos, videos, music, documents and apps you share travel directly from your phone to your computer’s browser (and back) over your local network or an encrypted peer-to-peer connection. We do not upload, copy, scan or store them on our servers." },
        { title: "Files sent by link or email", body: "When you send files by link or email, they are uploaded to our file storage provider so the recipient can download them. They are kept only until the transfer expires, which is at most 3 days, and are then deleted automatically. We do not open, scan or use them for any other purpose. Anyone who has a link (and its password, if you set one) can download the files until it expires, so share links only with people you trust." },
        { title: "Your email address", body: "To send by link or email we ask for your email address and verify it once with a 6-digit code. We use it to confirm it is you, to show recipients who sent the files, and to send the transfer email you asked for. We do not send marketing email. For each transfer we keep a short record (title, message, sender and recipient addresses, file names, sizes and dates) so that sending limits are applied correctly." },
        { title: "Passwords on links", body: "If you protect a link with a password, only a scrambled (hashed) version is stored. We cannot read it or recover it for you." },
        { title: "What the pairing service sees", body: "To introduce your two devices, our pairing service briefly handles a single-use pairing code, connection-setup messages and the kind of device that joined (for example “Android app” or “desktop web”). A code on a computer’s screen stays valid while that page is open, and phone app codes expire after ten minutes. Pairing records are temporary." },
        { title: "Permissions on your phone", body: "The phone app asks for access to your photos, videos and audio, and optionally to your documents and the list of installed apps, only so they can be shown to the computer you chose to pair with. The camera is used only to scan the pairing code. You can revoke any permission in your phone’s settings at any time." },
        { title: "Accounts and tracking", body: "Phone to PC transfers need no account. Sending by link or email creates a simple account tied to your email address, with no password. We do not sell personal data and we do not use your files for advertising." },
        { title: "Cookies and local storage", body: "The website keeps a pairing session in memory while a tab is open. If you verify your email, your browser stores a sign-in token so you do not have to repeat the code; it also remembers your light or dark mode choice. The phone app stores only your appearance choice and a short list of recent sessions (counts and times, never file names) on the phone." },
        { title: "Contact", body: <p>Questions about privacy? Reach us through the <Link href="/contact">contact page</Link>.</p> },
      ]} />
  );
}
