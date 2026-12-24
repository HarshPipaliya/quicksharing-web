import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftRight, Share2 } from "lucide-react";
import { AuthProvider, LoginButton } from "@/components/auth-dialog";
import { PairingProvider } from "@/components/pairing-provider";
import { SiteFooter } from "@/components/site-footer";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import "@fontsource-variable/manrope";
import "./globals.css";
import "./file-sharing.css";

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
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <AuthProvider>
          <header className="site-header">
            <div className="wrap header-inner">
              <Link href="/" className="brand"><span className="brand-mark"><ArrowLeftRight size={20} /></span>{SITE_NAME}</Link>
              <nav aria-label="Main navigation">
                <Link className="share-nav" href="/file-sharing"><Share2 size={16} /> File Sharing</Link>
                <Link className="nav-link" href="/#how-it-works">How it works</Link>
                <Link className="nav-link" href="/#faq">FAQ</Link>
                <LoginButton />
              </nav>
            </div>
          </header>
          <PairingProvider>
            {children}
            <SiteFooter />
          </PairingProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
