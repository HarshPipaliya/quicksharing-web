import type { Metadata } from "next";
import { FileShare } from "@/components/file-share";

export const metadata: Metadata = {
  title: "File Sharing",
  description: "Send files by shareable link or email. Choose your files, set an expiry and share.",
  alternates: { canonical: "/file-sharing" },
};

export default function FileSharingPage() {
  return <main id="main"><FileShare /></main>;
}
