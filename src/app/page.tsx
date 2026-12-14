import Link from "next/link";
import { ArrowDownToLine, ArrowUpRight, ChevronDown, FolderOpen, ScanLine, ShieldCheck, Wifi, Zap } from "lucide-react";
import { DesktopPairing } from "@/components/desktop-pairing";

const steps = [
  { icon: ScanLine, title: "Scan the QR code", text: "Open this page on your computer. Point your phone’s camera at the code to pair the two devices." },
  { icon: FolderOpen, title: "Share a media folder", text: "Allow access to a folder on your phone to list its photos, videos and audio on your computer." },
  { icon: ArrowDownToLine, title: "Download on your computer", text: "Preview supported media or save the files you need straight to your computer." },
];

const questions = [
  { title: "Do both devices need the same Wi-Fi?", text: "Yes. Connect both devices to the same Wi-Fi network or use a mobile hotspot. Some guest networks block devices from talking to one another, so try your hotspot if pairing stalls." },
  { title: "Which files can I share?", text: "You can share photos, videos, documents and other files available in your phone’s file picker. Your computer can preview common image, audio and video formats. For files larger than 512 MB, use a desktop browser that can save directly to disk, such as Chrome or Edge over HTTPS." },
  { title: "Can I share a whole folder?", text: "Choose Share media folder on your phone to list its photos, videos and audio in the desktop tab. If your phone’s picker only offers individual files, you can select several at once." },
  { title: "What if my phone can’t scan the code?", text: "Copy the pairing link from your computer and open it on your phone. The scanner page also accepts a QR-code image or a pasted pairing link." },
  { title: "Where do my files go?", text: "Files move directly between your browsers and remain available while both tabs are connected. The pairing service handles the connection and keeps temporary device platform records. Your files stay out of server storage." },
];

export default function Home() {
  return (
    <main id="main">
      <section className="hero wrap" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="network-pill"><Wifi size={16} /> Built for Wi-Fi and hotspots</div>
          <h1 id="hero-title">From your phone<br className="wide-break" /> to your <em>computer.</em></h1>
          <p>Transfer photos, videos and files over Wi-Fi. Scan the QR code, pick what to share, and download it on your computer.</p>
          <div className="hero-actions">
            <a className="button primary-button" href="/receive" target="_blank" rel="noopener">Open desktop tab <ArrowUpRight size={17} /></a>
            <Link className="button secondary-button" href="/scan"><ScanLine size={17} /> Open scanner</Link>
          </div>
          <div className="hero-benefits">
            <span><ShieldCheck size={16} /> No account needed</span>
            <span><Zap size={16} /> Direct file transfer</span>
          </div>
        </div>
        <div className="pair-stage"><DesktopPairing /></div>
      </section>

      <section className="steps-section" id="how-it-works" aria-labelledby="steps-title">
        <div className="wrap">
          <div className="section-intro">
            <h2 id="steps-title">How it works</h2>
            <p>Keep both devices on the same network and both browser tabs open.</p>
          </div>
          <ol className="step-list">
            {steps.map(({ icon: Icon, title, text }) => (
              <li className="step-card" key={title}>
                <span className="icon-tile"><Icon size={21} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="faq-section wrap" id="faq" aria-labelledby="faq-title">
        <div className="section-intro">
          <h2 id="faq-title">Frequently asked questions</h2>
          <Link className="text-button" href="/scan">Go to scanner <ArrowUpRight size={16} /></Link>
        </div>
        <div className="faq-list">
          {questions.map(({ title, text }) => (
            <details key={title}><summary>{title}<ChevronDown size={18} /></summary><p>{text}</p></details>
          ))}
        </div>
      </section>
    </main>
  );
}
