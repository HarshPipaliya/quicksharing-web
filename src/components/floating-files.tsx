import { FileArchive, FileAudio, FileImage, FileSpreadsheet, FileText, FileVideo, Folder, Presentation } from "lucide-react";
import type { CSSProperties } from "react";

type Item = {
  name: string;
  icon: typeof FileText;
  tone: string;
  /** Position in percent of the hero. */
  x: number;
  y: number;
  /** How far it drifts (px), how much it tilts (deg), the loop time (s) and how far away it looks (1 = near). */
  dx: number;
  dy: number;
  tilt: number;
  time: number;
  depth: 1 | 2 | 3;
};

// Kept to the left and right edges so the form in the middle stays clear.
const items: Item[] = [
  { name: "holiday.jpg", icon: FileImage, tone: "green", x: 5, y: 12, dx: 26, dy: -22, tilt: 5, time: 11, depth: 1 },
  { name: "report.pdf", icon: FileText, tone: "red", x: 15, y: 34, dx: -20, dy: 24, tilt: -6, time: 13, depth: 2 },
  { name: "Trip photos", icon: Folder, tone: "amber", x: 4, y: 58, dx: 30, dy: 18, tilt: 4, time: 15, depth: 1 },
  { name: "invoice.docx", icon: FileText, tone: "blue", x: 17, y: 80, dx: -24, dy: -20, tilt: -4, time: 12, depth: 2 },
  { name: "clip.mp4", icon: FileVideo, tone: "purple", x: 77, y: 10, dx: -28, dy: 20, tilt: -5, time: 12, depth: 1 },
  { name: "logo.png", icon: FileImage, tone: "teal", x: 85, y: 32, dx: 22, dy: -24, tilt: 6, time: 14, depth: 2 },
  { name: "backup.zip", icon: FileArchive, tone: "orange", x: 76, y: 56, dx: -26, dy: -18, tilt: -4, time: 16, depth: 1 },
  { name: "budget.xlsx", icon: FileSpreadsheet, tone: "green", x: 86, y: 76, dx: 20, dy: 22, tilt: 5, time: 13, depth: 2 },
  { name: "song.mp3", icon: FileAudio, tone: "pink", x: 70, y: 86, dx: -18, dy: -22, tilt: -6, time: 15, depth: 3 },
  { name: "slides.pptx", icon: Presentation, tone: "orange", x: 3, y: 38, dx: 22, dy: 20, tilt: 5, time: 17, depth: 3 },
  { name: "notes.txt", icon: FileText, tone: "blue", x: 89, y: 8, dx: -20, dy: 24, tilt: -5, time: 14, depth: 3 },
  { name: "Documents", icon: Folder, tone: "purple", x: 3, y: 88, dx: 24, dy: -16, tilt: 4, time: 18, depth: 3 },
];

/** Files and folders drifting slowly behind the send screen. Purely decoration. */
export function FloatingFiles() {
  return (
    <div className="float-layer" aria-hidden="true">
      {items.map(({ name, icon: Icon, tone, x, y, dx, dy, tilt, time, depth }, index) => (
        <span
          key={name}
          className={`float-file tone-${tone} depth-${depth}`}
          style={{ left: `${x}%`, top: `${y}%`, "--dx": `${dx}px`, "--dy": `${dy}px`, "--tilt": `${tilt}deg`, animationDuration: `${time}s`, animationDelay: `${-index * 1.7}s` } as CSSProperties}
        >
          <span className="float-icon"><Icon size={20} /></span>
          <span className="float-name">{name}</span>
        </span>
      ))}
    </div>
  );
}
