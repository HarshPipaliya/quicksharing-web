import type { Metadata } from "next";
import { TransferDashboard } from "@/components/transfer-dashboard";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

export default function DashboardPage() {
  return <TransferDashboard />;
}
