import type { Metadata } from "next";
import { Gallery } from "@/components/gallery";
import { sections } from "@/lib/categories";

export const metadata: Metadata = {
  title: "Your Phone’s Files",
  robots: { index: false, follow: false },
};

export function generateStaticParams() {
  return sections.map(({ slug }) => ({ category: slug }));
}

export const instant = false;

export default function CategoryPage() {
  return <Gallery />;
}
