import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage } from "@/components/info-page";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "The terms for using the Quick Sharing website and mobile app.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <InfoPage title="Terms of Use" updated="December 2026"
      intro="By using the Quick Sharing website or app you agree to these terms. They are short on purpose."
      sections={[
        { title: "Using the service", body: "Quick Sharing lets you move files between devices you own or are allowed to use. Only pair devices you control, and only approve a connection request on your phone when you started it yourself." },
        { title: "Your content", body: "You are responsible for the files you share. Do not use the service to share anything illegal, harmful or that you do not have the right to share. We may remove a transfer or block an account that breaks these terms." },
        { title: "Links, email and storage", body: "Files you send by link or email are stored temporarily and deleted automatically when the transfer expires (at most 3 days). Do not rely on Quick Sharing as long-term storage. Sending limits, such as file size and total space, depend on your plan and may change." },
        { title: "Availability", body: "The service is provided as is and as available. Transfers depend on your network, your browser and your phone, so we cannot guarantee uninterrupted or error-free operation. Keep copies of important files." },
        { title: "Acceptable use", body: "Do not attempt to disrupt the pairing service, probe other people’s devices, or bypass the permission prompts built into the app." },
        { title: "Changes", body: "We may update these terms or the service from time to time. Continuing to use Quick Sharing after a change means you accept the updated terms." },
        { title: "Contact", body: <p>Need to reach us? Use the <Link href="/contact">contact page</Link>.</p> },
      ]} />
  );
}
