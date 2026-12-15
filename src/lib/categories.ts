import { Film, FileText, Folder, Image as ImageIcon, Music, Package } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { FileCategory } from "@/lib/files";

export interface Section {
  key: FileCategory;
  slug: string;
  label: string;
  /** Singular noun used in counts. */
  noun: string;
  icon: LucideIcon;
  /** Shown as a picture gallery (thumbnails) rather than cards. */
  media: boolean;
}

export const sections: readonly Section[] = [
  { key: "photos", slug: "photos", label: "Photos", noun: "photo", icon: ImageIcon, media: true },
  { key: "videos", slug: "videos", label: "Videos", noun: "video", icon: Film, media: true },
  { key: "audio", slug: "music", label: "Music", noun: "song", icon: Music, media: false },
  { key: "documents", slug: "documents", label: "Documents", noun: "document", icon: FileText, media: false },
  { key: "apps", slug: "apps", label: "Apps", noun: "app", icon: Package, media: false },
  { key: "other", slug: "other", label: "Other files", noun: "file", icon: Folder, media: false },
];

export function sectionFor(slug: string) {
  return sections.find((section) => section.slug === slug);
}

export function extensionOf(name: string) {
  const dot = name.lastIndexOf(".");
  return dot > 0 && dot < name.length - 1 ? name.slice(dot + 1, dot + 6).toUpperCase() : "FILE";
}
