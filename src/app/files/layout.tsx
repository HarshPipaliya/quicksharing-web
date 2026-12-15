import type { ReactNode } from "react";
import { FilesShell } from "@/components/files-shell";

export default function FilesLayout({ children }: { children: ReactNode }) {
  return <main id="main" className="wrap files-main"><FilesShell>{children}</FilesShell></main>;
}
