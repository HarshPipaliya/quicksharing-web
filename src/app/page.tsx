import type { Metadata } from "next";
import Link from "next/link";
import { AppWindow, ArrowDownToLine, ArrowUpRight, ChevronDown, Clock, FileText, FolderOpen, Image as ImageIcon, Link2, Lock, Mail, Music, ScanLine, ShieldCheck, UploadCloud } from "lucide-react";
import { Hero } from "@/components/hero";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME} | Share Files Instantly: Phone to PC, by Link or by Email` },
  description: "Share files the quick way. Move photos, videos and documents from your phone to your PC without a USB cable, or send files by link or email with an optional password and automatic expiry.",
  keywords: ["share files online", "send large files", "transfer files from phone to pc without usb", "send files by email", "share files with a link", "password protected file sharing", "android to pc file transfer", "iphone to computer transfer", "qr code file sharing", "wireless file transfer"],
  alternates: { canonical: "/" },
};

const features = [
  { icon: ScanLine, title: "Phone to PC, no USB cable", text: "Scan a QR code and your phone’s photos, videos, music, documents and apps open in your browser. It is the fastest way to move files between your phone and computer." },
  { icon: Link2, title: "Share with a link", text: "Choose files, add a title and get a link you can send anywhere. Set how long it lasts, up to 3 days." },
  { icon: Mail, title: "Send straight to an inbox", text: "Enter an email address and we send the link for you, with your title and message." },
  { icon: Lock, title: "Password protection", text: "Lock a link with a password. Nobody sees the files, or even the title, until it is entered." },
  { icon: Clock, title: "Deleted automatically", text: "Every transfer has an expiry date. When it passes, the files are removed from our storage." },
  { icon: UploadCloud, title: "Drag and drop to your phone", text: "While your phone is connected, drop files on the Home page and they appear on your phone. Save them when you want." },
];

const comparison = [
  ["USB cable", "Needs the right cable and drivers; slow to set up", "Works, but you must plug in every time"],
  ["Email attachments", "Size limits of a few megabytes", "Large files bounce or get blocked"],
  ["Messaging apps", "Compresses photos and limits file size", "Hard to find files later"],
  ["Cloud drives", "Needs accounts and sharing settings", "Files stay online until you clean them up"],
  ["Quick Sharing", "Scan once for phone to PC, or share a link in seconds", "Original quality, optional password, automatic expiry"],
];

const phoneSteps = [
  { icon: ScanLine, title: "Scan the QR code", text: "Open this page on your computer. Point the Quick Sharing app on your phone at the code to pair the two devices." },
  { icon: FolderOpen, title: "Share what you want", text: "Allow access to your photos, videos and files. They are listed on your computer, grouped like on your phone." },
  { icon: ArrowDownToLine, title: "Download on your computer", text: "Preview supported media or save the originals straight to your computer. Both devices stay on the same Wi-Fi or hotspot." },
];

const linkSteps = [
  { icon: UploadCloud, title: "Select your files", text: "Drop files into the box at the top of this page, or browse for them." },
  { icon: Link2, title: "Pick Link or Email", text: "Add a title and a message. For a link, choose when it expires and add a password if you like. For email, enter who it is for." },
  { icon: ShieldCheck, title: "Verify once, send", text: "Confirm your email with a code the first time. Then share the link, or let us email it for you." },
];

const questions = [
  { title: "How do I transfer photos from my phone to my computer without a cable?", text: "Open Quick Sharing on your computer, scan the QR code with the Quick Sharing app on your phone and tap Allow. Your photos appear in the browser grouped by album. Open one to preview it or press the download button to save the original file." },
  { title: "How do I send a file by link?", text: "Select your files in the box at the top of the home page, choose the Link tab, add a title and press Create link. Copy the link and send it by any app. You can set it to expire after up to 3 days and protect it with a password." },
  { title: "How do I send files by email?", text: "Choose the Email tab, enter the address of the person who should get the files, add a title and message and press Send email. They get a message with a link to view and download the files." },
  { title: "Do I need an account?", text: "Phone to PC transfers need no account. To send a link or an email we verify your email address once with a 6-digit code, then remember you on that browser. There is no password to create." },
  { title: "How long are my files kept?", text: "Files you send by link or email are kept until the transfer expires, which is at most 3 days, and are then deleted automatically. Phone to PC transfers are never stored: they go directly between your devices." },
  { title: "Is a link private?", text: "Links are long and unguessable, and you can add a password. Without the password, nobody can see the title, the message or the files. Share the link and the password through different channels for extra safety." },
  { title: "Does it work with Android and iPhone?", text: "The Quick Sharing app on Android shares photos, videos, music, documents and apps. On iPhone you can share photos, videos and files you pick. Any modern browser on Windows, macOS, Linux or ChromeOS works on the computer, and links work on any device." },
  { title: "Do both devices need the same Wi-Fi for phone to PC?", text: "Yes. Connect both devices to the same Wi-Fi network or use a mobile hotspot. Some guest networks block devices from talking to one another, so try your hotspot if pairing stalls. Links and emails work from anywhere." },
  { title: "Which files can I send, and how big can they be?", text: "Any type of file. Limits depend on your plan: the free plan allows up to 100 MB per file and 500 MB per transfer. Phone to PC transfers are limited only by your devices; for very large files use a desktop browser such as Chrome or Edge over HTTPS." },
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
      description: "Share files from phone to PC without a USB cable, or send files by link or email with password protection and automatic expiry.",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "FAQPage",
      mainEntity: questions.map(({ title, text }) => ({ "@type": "Question", name: title, acceptedAnswer: { "@type": "Answer", text } })),
    },
  ],
};

function Steps({ items }: { items: typeof phoneSteps }) {
  return (
    <ol className="step-list">
      {items.map(({ icon: Icon, title, text }) => (
        <li className="step-card" key={title}>
          <span className="icon-tile"><Icon size={21} /></span>
          <h3>{title}</h3>
          <p>{text}</p>
        </li>
      ))}
    </ol>
  );
}

export default function Home() {
  return (
    <main id="main">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Hero />

      <section className="steps-section" id="how-it-works" aria-labelledby="steps-title">
        <div className="wrap">
          <div className="section-intro">
            <h2 id="steps-title">How it works</h2>
            <p>Two ways to share, both in your browser.</p>
          </div>
          <h3 className="steps-label">Phone to PC, no USB cable</h3>
          <Steps items={phoneSteps} />
          <h3 className="steps-label">Share by link or email</h3>
          <Steps items={linkSteps} />
        </div>
      </section>

      <section className="wrap steps-features" id="features" aria-labelledby="features-title">
        <div className="section-intro">
          <h2 id="features-title">Everything you need to share files</h2>
          <p>Quick Sharing started as the easiest way to get files off your phone. Now it is a home for all your quick sharing.</p>
        </div>
        <ul className="feature-grid">
          {features.map(({ icon: Icon, title, text }) => (
            <li className="feature-card" key={title}>
              <span className="icon-tile"><Icon size={21} /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ul>
        <ul className="feature-grid feature-grid-small" aria-label="What you can browse from your phone">
          <li><ImageIcon size={16} /> Photos and videos by album</li>
          <li><FileText size={16} /> Documents sorted by type</li>
          <li><AppWindow size={16} /> Android apps as APK files</li>
          <li><Music size={16} /> Music with cover art</li>
        </ul>
      </section>

      <section className="steps-section" aria-labelledby="compare-title">
        <div className="wrap">
          <div className="section-intro">
            <h2 id="compare-title">A faster way to share files</h2>
            <p>How Quick Sharing compares with the usual options.</p>
          </div>
          <div className="compare-wrap">
            <table className="compare">
              <thead><tr><th scope="col">Method</th><th scope="col">The catch</th><th scope="col">The experience</th></tr></thead>
              <tbody>{comparison.map(([method, catch_, experience]) => <tr key={method}><td>{method}</td><td>{catch_}</td><td>{experience}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="wrap guide-section" aria-labelledby="guide-title">
        <div className="section-intro"><h2 id="guide-title">Free file sharing for phones, computers and inboxes</h2></div>
        <div className="seo-text">
          <p>Quick Sharing is a free tool for sharing files without friction. Instead of plugging in a USB cable, squeezing a video into an email or setting up a cloud folder, you either scan a QR code to open your phone’s library in your browser, or drop files on the page and get a link. It is built for everyday jobs: copying holiday photos to a laptop, moving videos to edit on a PC, sending a PDF to a colleague, or handing a client a folder of designs.</p>
          <h3>Transfer files from phone to computer in original quality</h3>
          <p>Photos and videos are never recompressed. What you download is the exact file stored on your phone, including HEIC photos, long videos and RAW images. Albums are shown as folders, so finding last weekend’s pictures takes seconds. These transfers go directly between your devices over your Wi-Fi or hotspot, and are never uploaded to our servers.</p>
          <h3>Send large files by link or email</h3>
          <p>Create a link in seconds and send it by any app, or let us email it for you. Set an expiry of up to three days and add a password if the files are sensitive. When the link expires, the files are deleted automatically.</p>
          <h3>Transfer files from computer to phone</h3>
          <p>While your phone is connected, drop files onto the Home page and they appear on your phone first. When you are ready you save them to the gallery or the Downloads folder, so nothing lands on your phone without your say-so.</p>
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
