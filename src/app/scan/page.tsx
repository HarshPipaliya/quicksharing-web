import type { Metadata } from "next";
import { Scanner } from "@/components/scanner";

export const metadata: Metadata = {
  title: "QR Scanner",
  description: "Scan the pairing code on your computer to share files from your phone.",
  alternates: { canonical: "/scan" },
  robots: { index: false, follow: true },
};

export default function ScanPage() {
  return <main id="main" className="utility-main wrap"><Scanner /></main>;
}
