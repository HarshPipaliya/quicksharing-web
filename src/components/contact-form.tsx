"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Send } from "lucide-react";

/** Opens the visitor's email app with the message filled in (there is no server-side inbox to store it). */
export function ContactForm({ email }: { email: string }) {
  const [sent, setSent] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const subject = encodeURIComponent(`Quick Sharing: ${String(form.get("topic") ?? "Question")}`);
    const body = encodeURIComponent(`${String(form.get("message") ?? "")}\n\n— ${String(form.get("name") ?? "")}`);
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
    setSent(true);
  }

  return (
    <form className="contact-form" onSubmit={submit}>
      <label>Your name<input className="text-input" name="name" required maxLength={80} autoComplete="name" /></label>
      <label>Topic
        <select className="text-input" name="topic" defaultValue="Question">
          <option>Question</option><option>Problem connecting</option><option>Feature request</option><option>Feedback</option><option>Business</option>
        </select>
      </label>
      <label>Message<textarea className="text-input" name="message" required rows={5} maxLength={2000} /></label>
      <button className="button primary-button" type="submit"><Send size={17} /> Send message</button>
      {sent && <p className="notice" role="status">Your email app should open with the message ready to send.</p>}
    </form>
  );
}
