import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage } from "@/components/info-page";
import { SITE_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "The terms for using the Quick Sharing website and mobile app.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <InfoPage title="Terms of Use" updated="December 2026"
      intro="By using the Quick Sharing website or app you agree to these terms. Please read them together with our privacy policy."
      sections={[
        { title: "Using the service", body: "Quick Sharing lets you move files directly between your devices, and share files by link or email. Only pair devices you control, and only approve a connection request on your phone when you started it yourself." },
        { title: "Your account", body: "Sending files by link or email needs a Google sign-in. You are responsible for what is done with your account, so keep your Google account secure and sign out on shared computers." },
        { title: "Plans and limits", body: "Each workspace has a plan that sets limits such as file size, transfer size, total sending space, number of files, how long transfers last and whether password protection is available. The storage service that holds a file may apply its own size limit. Your current limits are shown on your dashboard, and plans may change." },
        { title: "Expiry and deletion", body: "Every link and email transfer has an expiry time. After it, the link stops working and the files are scheduled for automatic deletion from cloud storage. Deleted files cannot be recovered. We may email you when one of your transfers expires. Quick Sharing is not a backup service, so always keep your own copy." },
        { title: "Sharing links and email", body: "Anyone who has a link, and its password if you set one, can download the files until it expires. Share links only with people you trust. Send email transfers only to people who expect to hear from you; do not use the service for spam or bulk mail." },
        { title: "Your content", body: "You keep the rights to your files. You allow us to store, copy and deliver them only as needed to provide the transfer you asked for. You are responsible for what you share and for having the right to share it." },
        { title: "Acceptable use", body: "Do not share anything illegal or harmful, including malware, material that exploits or abuses children, content that infringes other people’s rights, or private information shared without permission. Do not attempt to disrupt the service, probe other people’s devices, bypass plan limits or get around the permission prompts built into the app." },
        { title: "Reporting abuse", body: <p>If a link contains something that should not be there, or infringes your rights, send the link and an explanation to <a href={`mailto:${SITE_EMAIL}`}>{SITE_EMAIL}</a>.</p> },
        { title: "Suspension and removal", body: "We may remove transfers, limit or suspend accounts that break these terms, put other people or the service at risk, or where the law requires it." },
        { title: "Availability and liability", body: "The service is provided as is and as available. Transfers depend on your network, your browser, your phone and third-party providers, so we cannot guarantee uninterrupted or error-free operation. To the extent the law allows, we are not liable for lost data or for indirect losses arising from use of the service." },
        { title: "Changes", body: "We may update these terms or the service from time to time. Continuing to use Quick Sharing after a change means you accept the updated terms." },
        { title: "Contact", body: <p>Write to <a href={`mailto:${SITE_EMAIL}`}>{SITE_EMAIL}</a> or use the <Link href="/contact">contact page</Link>.</p> },
      ]} />
  );
}
