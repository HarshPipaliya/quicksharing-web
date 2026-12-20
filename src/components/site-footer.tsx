"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight } from "lucide-react";
import { usePairing } from "@/components/pairing-provider";
import { SITE_NAME } from "@/lib/site";

const links = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/#faq", label: "Help & FAQ" },
];

/** Site footer. It is hidden while a phone is connected, so the file browser can use the whole screen. */
export function SiteFooter() {
  const pathname = usePathname();
  const { status } = usePairing();
  if (pathname.startsWith("/files") && status.phase === "connected") return null;

  return (
    <footer className="site-footer">
      <div className="wrap footer-inner">
        <Link href="/" className="brand"><span className="brand-mark"><ArrowLeftRight size={18} /></span>{SITE_NAME}</Link>
        <p>Share files instantly: phone to PC, by link or by email.</p>
        <nav aria-label="Footer" className="footer-links">
          {links.map(({ href, label }) => <Link key={href} href={href} className="nav-link">{label}</Link>)}
        </nav>
      </div>
    </footer>
  );
}
