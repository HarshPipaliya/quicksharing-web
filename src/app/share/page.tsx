import type { Metadata } from "next";
import { PhoneShare } from "@/components/phone-share";

export const metadata: Metadata = {
  title: "Share Files",
  alternates: { canonical: "/share" },
  robots: { index: false, follow: false },
};

export default function SharePage() {
  return <main id="main" className="utility-main wrap"><PhoneShare /></main>;
}
