import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage } from "@/components/info-page";
import { SITE_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Quick Sharing handles direct device transfers, cloud transfers and account information.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <InfoPage title="Privacy Policy" updated="December 2026"
      intro="Quick Sharing supports direct device transfers and cloud sharing by link or email."
      sections={[
        { title: "Your files", body: "Photos, videos, music, documents and apps you share travel directly from your phone to your computer’s browser (and back) over your local network or an encrypted peer-to-peer connection. Files sent by link or email are streamed to configured cloud storage providers and scheduled for automatic deletion after expiry. Transfer records (such as the title, recipients, size, dates and download count) are kept after the files are gone, for account history and quota tracking." },
        { title: "What the pairing service sees", body: "To introduce your two devices, our pairing service briefly handles a single-use pairing code, connection-setup messages and the kind of device that joined (for example “Android app” or “desktop web”). Pairing codes expire after ten minutes and records are temporary." },
        { title: "Permissions on your phone", body: "The phone app asks for access to your photos, videos and audio, and optionally to your documents and the list of installed apps, only so they can be shown to the computer you chose to pair with. The camera is used only to scan the pairing code. You can revoke any permission in your phone’s settings at any time." },
        { title: "Accounts and tracking", body: "Google sign-in supplies your verified email for your account and workspace. We retain your email, profile name and transfer details, including recipients you enter for email delivery. We do not sell personal data and we do not use your files for advertising." },
        { title: "Emails we send", body: "When you send a transfer by email we email the recipients you enter; your address is shown to them so they know who sent it. We may also email you when one of your transfers expires. Email is delivered through an email provider." },
        { title: "Service providers", body: "We rely on Google for sign-in, cloud storage providers to hold transferred files and an email provider to deliver messages. They process data only as needed to provide those functions." },
        { title: "Cookies and local storage", body: "The website keeps pairing sessions in memory and saves your cloud sharing session in browser storage, with a small cookie that only records that you are signed in. The phone app stores only your appearance choice and a short list of recent sessions (counts and times, never file names) on the phone." },
        { title: "Your choices", body: <p>To ask for a copy of your account data, or to have your account or a transfer deleted, write to <a href={`mailto:${SITE_EMAIL}`}>{SITE_EMAIL}</a>.</p> },
        { title: "Contact", body: <p>Questions about privacy? Write to <a href={`mailto:${SITE_EMAIL}`}>{SITE_EMAIL}</a> or use the <Link href="/contact">contact page</Link>.</p> },
      ]} />
  );
}
