import type { Metadata } from "next";
import Link from "next/link";
import { AppWindow, ArrowDownToLine, ArrowRight, ArrowUpRight, ChevronDown, FileText, FolderOpen, Image as ImageIcon, Laptop, Music, ScanLine, ShieldCheck, Smartphone, UploadCloud, Wifi, Zap } from "lucide-react";
import { DesktopPairing } from "@/components/desktop-pairing";
import { HomeMotion } from "@/components/home-motion";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./home.css";

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME} | Transfer Photos, Videos & Files from Phone to PC over Wi-Fi` },
  description: "Free phone to computer file transfer in your browser. Scan a QR code and browse your phone’s photos by album, videos, music, documents and apps on your PC, then download them in original quality. No cable, no account, no cloud upload.",
  keywords: ["transfer files from phone to pc", "android to pc file transfer", "iphone to computer transfer", "wifi file transfer", "send photos from phone to computer", "qr code file sharing", "share files without cable", "phone to laptop transfer", "wireless file transfer app"],
  alternates: { canonical: "/" },
};

const features = [
  { icon: ImageIcon, title: "Photos and videos by album", text: "See your Camera, Screenshots and WhatsApp folders just like the gallery on your phone, with fast thumbnails and full-size previews." },
  { icon: FileText, title: "Documents sorted by type", text: "PDFs, Word, Excel, PowerPoint and text files each get their own tab, with everything else under Others." },
  { icon: AppWindow, title: "Apps as APK files", text: "Browse the apps installed on your Android phone, see their icons and save the APK to your computer." },
  { icon: Music, title: "Music with cover art", text: "Play songs in the browser or download them in their original quality." },
  { icon: UploadCloud, title: "Drag and drop to your phone", text: "Drop files on the Home page and they appear on your phone. Save them to the phone when you want." },
  { icon: ShieldCheck, title: "Private by design", text: "Files move directly between your devices over your own network. Nothing is stored on our servers and no account is needed." },
];

const comparison = [
  ["Cable (USB)", "Needs the right cable and drivers; slow to set up", "Works, but you must plug in every time"],
  ["Cloud storage", "Uploads to a third party and uses your data plan", "Files wait in the cloud and may be compressed"],
  ["Messaging apps", "Compresses photos and limits file size", "Hard to find files later"],
  ["Bluetooth", "Very slow for videos and large folders", "Pairing can be fiddly"],
  ["Quick Sharing", "Scan once, browse in the browser, download in original quality", "Direct over Wi-Fi or hotspot, no account, no cable"],
];

const steps = [
  { icon: ScanLine, title: "Scan the QR code", text: "Open this page on your computer. Point your phone’s camera at the code to pair the two devices." },
  { icon: FolderOpen, title: "Share a media folder", text: "Allow access to a folder on your phone to list its photos, videos and audio on your computer." },
  { icon: ArrowDownToLine, title: "Download on your computer", text: "Preview supported media or save the files you need straight to your computer." },
];

const questions = [
  { title: "How do I transfer photos from my phone to my computer without a cable?", text: "Open Quick Sharing on your computer, scan the QR code with the Quick Sharing app on your phone and tap Allow. Your photos appear in the browser grouped by album. Open one to preview it or press the download button to save the original file." },
  { title: "Does it work with Android and iPhone?", text: "The Quick Sharing app on Android shares photos, videos, music, documents and apps. On iPhone you can share photos, videos and files you pick. Any modern browser on Windows, macOS, Linux or ChromeOS works on the computer." },
  { title: "Is Quick Sharing free and do I need an account?", text: "It is free and there is no account or sign-up. Just scan and share." },
  { title: "Are my files uploaded to the internet?", text: "No. Files are read from your phone and sent straight to your browser over your local network. Our pairing service only helps the two devices find each other." },
  { title: "Do both devices need the same Wi-Fi?", text: "Yes. Connect both devices to the same Wi-Fi network or use a mobile hotspot. Some guest networks block devices from talking to one another, so try your hotspot if pairing stalls." },
  { title: "Which files can I share?", text: "You can share photos, videos, documents and other files available in your phone’s file picker. Your computer can preview common image, audio and video formats. For files larger than 512 MB, use a desktop browser that can save directly to disk, such as Chrome or Edge over HTTPS." },
  { title: "Can I share a whole folder?", text: "Choose Share media folder on your phone to list its photos, videos and audio in the desktop tab. If your phone’s picker only offers individual files, you can select several at once." },
  { title: "What if my phone can’t scan the code?", text: "Copy the pairing link from your computer and open it on your phone. The scanner page also accepts a QR-code image or a pasted pairing link." },
  { title: "Where do my files go?", text: "Files move directly between your browsers and remain available while both tabs are connected. The pairing service handles the connection and keeps temporary device platform records. Your files stay out of server storage." },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: SITE_NAME,
      url: SITE_URL.href,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      description: "Free browser-based phone to computer file transfer over Wi-Fi.",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "FAQPage",
      mainEntity: questions.map(({ title, text }) => ({ "@type": "Question", name: title, acceptedAnswer: { "@type": "Answer", text } })),
    },
  ],
};

export default function Home() {
  return (
    <main id="main" className="home-page">
      <HomeMotion />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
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
        <div className="hero-phone"><DesktopPairing variant="phone" /></div>
      </section>

      <section className="steps-section home-process" id="how-it-works" aria-labelledby="steps-title">
        <div className="wrap">
          <div className="section-intro">
            <h2 id="steps-title">How it works</h2>
            <p>Keep both devices on the same network and both browser tabs open.</p>
          </div>
          <ol className="step-list">
            {steps.map(({ icon: Icon, title, text }) => (
              <li className="step-card home-reveal" key={title}>
                <span className="icon-tile"><Icon size={26} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="wrap steps-features" id="features" aria-labelledby="features-title">
        <div className="section-intro">
          <h2 id="features-title">Everything on your phone, on your computer</h2>
          <p>Quick Sharing turns your browser into a window onto your phone’s files.</p>
        </div>
        <div className="home-feature-layout">
          <div className="home-gallery home-reveal" aria-hidden="true">
            <span className="home-gallery-label"><ImageIcon size={19} /> Camera album</span>
          </div>
          <ul className="feature-grid">
            {features.map(({ icon: Icon, title, text }) => (
              <li className="feature-card home-reveal" key={title}>
                <span className="icon-tile"><Icon size={23} /></span>
                <div><h3>{title}</h3><p>{text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="steps-section home-comparison" aria-labelledby="compare-title">
        <div className="wrap">
          <div className="section-intro">
            <h2 id="compare-title">A faster way to move files from phone to PC</h2>
            <p>How Quick Sharing compares with the usual options.</p>
          </div>
          <div className="compare-wrap home-reveal" tabIndex={0} role="region" aria-labelledby="compare-title">
            <table className="compare">
              <thead><tr><th scope="col">Method</th><th scope="col">The catch</th><th scope="col">The experience</th></tr></thead>
              <tbody>{comparison.map(([method, catch_, experience]) => <tr key={method}><td>{method}</td><td>{catch_}</td><td>{experience}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="wrap guide-section" aria-labelledby="guide-title">
        <div className="section-intro"><h2 id="guide-title">Wireless file transfer between phone and computer</h2></div>
        <div className="home-transfer-art home-reveal" aria-hidden="true">
          <Smartphone size={66} strokeWidth={1.4} />
          <span><ArrowRight size={30} /></span>
          <Laptop size={82} strokeWidth={1.4} />
        </div>
        <div className="seo-text">
          <p>Quick Sharing is a free wireless file transfer tool for Android phones, iPhones and computers. Instead of plugging in a USB cable, emailing files to yourself or waiting for a cloud upload, you scan a QR code and your phone’s library opens in your browser. It is built for the everyday jobs people search for: copying holiday photos to a laptop, moving videos to edit on a PC, sending a PDF to a desktop, backing up documents or grabbing an APK.</p>
          <h3>Send photos from phone to computer in original quality</h3>
          <p>Photos and videos are never recompressed. What you download is the exact file stored on your phone, including HEIC photos, long videos and RAW images. Albums are shown as folders, so finding last weekend’s pictures takes seconds.</p>
          <h3>Transfer files from computer to phone</h3>
          <p>Drop files onto the Home page and they appear on your phone first. When you are ready you save them to the gallery or the Downloads folder, so nothing lands on your phone without your say-so.</p>
          <h3>Works on your own Wi-Fi or hotspot</h3>
          <p>Keep both devices on the same Wi-Fi network, or connect your computer to your phone’s mobile hotspot when you are away from a router. Because the transfer stays on your local network it is fast, works with a weak internet connection and keeps your data close to home.</p>
        </div>
      </section>

      <section className="faq-section wrap" id="faq" aria-labelledby="faq-title">
        <div className="section-intro">
          <h2 id="faq-title">Frequently asked questions</h2>
          <Link className="text-button" href="/scan">Go to scanner <ArrowUpRight size={16} /></Link>
        </div>
        <div className="faq-list home-reveal">
          {questions.map(({ title, text }) => (
            <details key={title}><summary>{title}<ChevronDown size={18} /></summary><p>{text}</p></details>
          ))}
        </div>
      </section>
    </main>
  );
}
