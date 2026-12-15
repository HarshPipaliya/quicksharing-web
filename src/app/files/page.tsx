import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Browse, preview and download the files shared by your connected phone.",
  alternates: { canonical: "/files" },
  robots: { index: false, follow: false },
};

// The page content depends on the live phone connection, so it cannot be validated as an instant navigation.
export const instant = false;

export default function FilesPage() {
  return <Dashboard />;
}
