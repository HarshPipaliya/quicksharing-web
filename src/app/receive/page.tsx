import type { Metadata } from "next";
import { DesktopPairing } from "@/components/desktop-pairing";

export const metadata: Metadata = {
  title: "Receive Files",
  description: "Pair your phone and view the files it shares with this computer.",
  alternates: { canonical: "/receive" },
  robots: { index: false, follow: true },
};

export default function ReceivePage() {
  return (
    <main id="main" className="wrap receive-main">
      <h1>Receive files</h1>
      <DesktopPairing />
    </main>
  );
}
