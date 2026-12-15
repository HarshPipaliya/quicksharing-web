import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftRight, ScanLine } from "lucide-react";
import { PairingProvider } from "@/components/pairing-provider";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import "@fontsource-variable/manrope";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: SITE_URL,
  applicationName: SITE_NAME,
  title: { default: `${SITE_NAME} | Transfer Files from Phone to Computer`, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    title: `${SITE_NAME} | Transfer Files from Phone to Computer`,
    description: SITE_DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
  referrer: "same-origin",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <header className="site-header">
          <div className="wrap header-inner">
            <Link href="/" className="brand"><span className="brand-mark"><ArrowLeftRight size={20} /></span>{SITE_NAME}</Link>
            <nav aria-label="Main navigation">
              <Link className="nav-link" href="/#how-it-works">How it works</Link>
              <Link className="nav-link" href="/#faq">FAQ</Link>
              <Link className="button nav-button" href="/scan"><ScanLine size={17} /> Scanner</Link>
            </nav>
          </div>
        </header>
        <PairingProvider>{children}</PairingProvider>
        <footer className="site-footer">
          <div className="wrap footer-inner">
            <Link href="/" className="brand"><span className="brand-mark"><ArrowLeftRight size={18} /></span>{SITE_NAME}</Link>
            <p>Direct file sharing between your devices.</p>
            <Link href="/#faq" className="nav-link">Help &amp; FAQ</Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
