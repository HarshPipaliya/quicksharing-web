import type { Metadata } from "next";
import { ContactForm } from "@/components/contact-form";
import { InfoPage } from "@/components/info-page";
import { SITE_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get help with Quick Sharing, report a problem or suggest a feature. We read every message.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <InfoPage title="Contact us"
      intro="Questions, feedback or something not working? Send us a message and we will get back to you."
      sections={[
        { title: "Before you write", body: "Most connection problems are fixed by putting the phone and computer on the same Wi-Fi network (or connecting the computer to the phone’s hotspot), then scanning a fresh QR code. Guest and office networks sometimes block devices from talking to each other." },
        { title: "Send a message", body: <ContactForm email={SITE_EMAIL} /> },
        { title: "Email", body: <p>You can also write to <a href={`mailto:${SITE_EMAIL}`}>{SITE_EMAIL}</a>.</p> },
      ]} />
  );
}
