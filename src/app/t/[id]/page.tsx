import type { Metadata } from "next";
import { Suspense } from "react";
import { LoaderCircle } from "lucide-react";
import { TransferView } from "@/components/transfer-view";

export const metadata: Metadata = {
  title: "Download files",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

// Links are created at any time, so the page cannot be generated ahead of time.
export const instant = false;

export default function TransferPage() {
  return (
    <main id="main" className="utility-main wrap">
      <Suspense fallback={<div className="share-card share-center" role="status"><LoaderCircle className="spin" size={30} /><p>Loading…</p></div>}>
        <TransferView />
      </Suspense>
    </main>
  );
}
