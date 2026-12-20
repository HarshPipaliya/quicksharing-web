"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Dispatch, FormEvent, SetStateAction } from "react";
import { ArrowLeft, Check, CircleAlert, Clock, Copy, ExternalLink, File as FileIcon, Link2, LoaderCircle, Lock, Mail, Plus, X } from "lucide-react";
import { api, ApiError, clearSession, saveSession, uploadTransfer, useSession } from "@/lib/api";
import type { Limits, TransferResult } from "@/lib/api";
import { formatBytes } from "@/lib/files";

type Tab = "link" | "email";
type Step = "form" | "code" | "sending" | "done";

const expiryChoices = [
  { hours: 1, label: "1 hour" },
  { hours: 6, label: "6 hours" },
  { hours: 12, label: "12 hours" },
  { hours: 24, label: "1 day" },
  { hours: 48, label: "2 days" },
  { hours: 72, label: "3 days" },
];

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The "send files" screen. It replaces the home page hero once files are chosen (like WeTransfer or TransferNow). */
export function SendPanel({ files, setFiles, onClose }: { files: File[]; setFiles: Dispatch<SetStateAction<File[]>>; onClose: () => void }) {
  const session = useSession();
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const cancel = useRef<(() => void) | undefined>(undefined);

  const [tab, setTab] = useState<Tab>("link");
  const [step, setStep] = useState<Step>("form");
  const [limits, setLimits] = useState<Limits>();
  const [fromEmail, setFromEmail] = useState("");
  const [toEmails, setToEmails] = useState("");
  const [title, setTitle] = useState(files[0]?.name.replace(/\.[^.]+$/, "") ?? "");
  const [description, setDescription] = useState("");
  const [protect, setProtect] = useState(false);
  const [password, setPassword] = useState("");
  const [expiry, setExpiry] = useState(72);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [percent, setPercent] = useState(0);
  const [wait, setWait] = useState(0);
  const [result, setResult] = useState<TransferResult>();
  const [copied, setCopied] = useState(false);

  const token = session?.token;
  const sending = step === "sending";
  const choices = expiryChoices.filter(({ hours }) => !limits || hours <= limits.maxExpiryHours);
  const total = files.reduce((sum, file) => sum + file.size, 0);

  useEffect(() => {
    let live = true;
    api<Limits>("/transfers/limits", { token }).then((value) => {
      if (!live) return;
      setLimits(value);
      setExpiry((current) => Math.min(current, value.maxExpiryHours));
    }).catch(() => {});
    return () => { live = false; };
  }, [token]);

  // Start with the cursor in the first empty field.
  useEffect(() => {
    panel.current?.querySelector<HTMLElement>("input:not([type=hidden]):not([type=checkbox]), textarea")?.focus();
  }, []);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  function close() {
    if (sending) return;
    onClose();
  }

  function problem(): string {
    if (!session && !emailPattern.test(fromEmail.trim())) return "Enter your email address in “From”. We use it to verify you and to tell the recipient who sent the files.";
    if (!title.trim()) return "Add a title so people know what the files are.";
    if (tab === "email") {
      const list = toEmails.split(/[\s,;]+/).filter(Boolean);
      if (list.length === 0) return "Enter the email address to send the files to.";
      const bad = list.find((email) => !emailPattern.test(email));
      if (bad) return `“${bad}” is not a valid email address.`;
      if (list.length > 10) return "You can send to up to 10 people at once.";
    }
    if (tab === "link" && protect && password.length < 4) return "Use a password of at least 4 characters.";
    if (limits) {
      if (files.length > limits.maxFiles) return `You can send up to ${limits.maxFiles} files at once.`;
      const big = limits.maxFileBytes === null ? undefined : files.find((file) => file.size > limits.maxFileBytes!);
      if (big) return `“${big.name}” is larger than the ${formatBytes(limits.maxFileBytes!)} limit for one file.`;
      if (limits.maxTransferBytes !== null && total > limits.maxTransferBytes) return `Together the files are over the ${formatBytes(limits.maxTransferBytes)} limit for one transfer.`;
    }
    if (files.some((file) => file.size === 0)) return "One of the files is empty. Remove it and try again.";
    return "";
  }

  async function requestCode() {
    setBusy(true);
    setError("");
    try {
      await api("/auth/otp", { json: { email: fromEmail.trim() } });
      setCode("");
      setStep("code");
      setWait(30);
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : "Could not send the code. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function send(authToken: string) {
    setStep("sending");
    setPercent(0);
    setError("");
    const form = new FormData();
    // Text fields go first so the server can check them before the files arrive.
    form.append("type", tab);
    form.append("title", title.trim());
    form.append("description", description.trim());
    if (tab === "link") {
      form.append("expiresInHours", String(expiry));
      if (protect && password) form.append("password", password);
    } else {
      form.append("recipients", toEmails);
    }
    for (const file of files) form.append("files", file, file.name);

    const upload = uploadTransfer(form, authToken, setPercent);
    cancel.current = upload.cancel;
    try {
      setResult(await upload.promise);
      setStep("done");
    } catch (failure) {
      if (failure instanceof ApiError && failure.code === "ABORTED") { setStep("form"); return; }
      if (failure instanceof ApiError && failure.status === 401) {
        // The saved sign-in is no longer valid, so ask for a new code.
        clearSession();
        setFromEmail((current) => current || session?.email || "");
        setStep("form");
        setError("Your sign-in expired. Press Create transfer again to verify your email.");
        return;
      }
      setStep("form");
      setError(failure instanceof ApiError ? failure.message : "The upload failed. Please try again.");
    } finally {
      cancel.current = undefined;
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const issue = problem();
    if (issue) { setError(issue); return; }
    if (!token) { await requestCode(); return; }
    await send(token);
  }

  async function verify(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const signedIn = await api<{ token: string; user: { email: string } }>("/auth/verify", { json: { email: fromEmail.trim(), code: code.trim() } });
      saveSession(signedIn.token, signedIn.user.email);
      setBusy(false);
      await send(signedIn.token);
    } catch (failure) {
      setBusy(false);
      setError(failure instanceof ApiError ? failure.message : "Could not verify the code. Please try again.");
    }
  }

  async function copy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* the link stays selectable in the box */ }
  }

  const fileList = (
    <ul className="dlg-files" aria-label="Selected files">
      {files.map((file, index) => (
        <li key={`${file.name}-${file.size}-${index}`}>
          <FileIcon size={16} />
          <span title={file.name}>{file.name}</span>
          <em>{formatBytes(file.size)}</em>
          <button type="button" aria-label={`Remove ${file.name}`} onClick={() => setFiles((current) => current.filter((_, position) => position !== index))}><X size={15} /></button>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="send-panel" ref={panel} role="region" aria-labelledby={titleId}>
      <div className="panel-inner">
        <header className="dlg-head">
          <button className="back-link" type="button" disabled={sending} onClick={close}><ArrowLeft size={16} /> {step === "done" ? "Done" : "Back"}</button>
          <h2 id={titleId}>{step === "done" ? "Your transfer is ready" : step === "code" ? "Verify your email" : "Send files"}</h2>
        </header>

        {step === "form" && (
          <form className="dlg-body" onSubmit={(event) => void submit(event)} noValidate>
            <div className="dlg-tabs" role="tablist" aria-label="How to send">
              <button type="button" role="tab" aria-selected={tab === "link"} onClick={() => { setTab("link"); setError(""); }}><Link2 size={16} /> Link</button>
              <button type="button" role="tab" aria-selected={tab === "email"} onClick={() => { setTab("email"); setError(""); }}><Mail size={16} /> Email</button>
            </div>

            <div className="dlg-files-wrap">
              {fileList}
              <input ref={picker} type="file" multiple hidden onChange={(event) => { const list = event.currentTarget.files; if (list?.length) setFiles((current) => [...current, ...Array.from(list)]); event.currentTarget.value = ""; }} />
              <div className="dlg-files-foot">
                <button className="text-button" type="button" onClick={() => picker.current?.click()}><Plus size={15} /> Add more files</button>
                <small>{files.length} {files.length === 1 ? "file" : "files"} · {formatBytes(total)}{limits?.maxTransferBytes ? ` of ${formatBytes(limits.maxTransferBytes)}` : ""}</small>
              </div>
            </div>

            <label className="field">
              <span>From</span>
              {session ? (
                <span className="field-static">{session.email} <button className="text-button" type="button" onClick={clearSession}>Not you?</button></span>
              ) : (
                <input className="text-input" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={fromEmail} onChange={(event) => setFromEmail(event.target.value)} />
              )}
            </label>

            {tab === "email" && (
              <label className="field">
                <span>To</span>
                <input className="text-input" type="text" inputMode="email" autoComplete="off" placeholder="friend@example.com, colleague@example.com" value={toEmails} onChange={(event) => setToEmails(event.target.value)} />
              </label>
            )}

            <div className={tab === "link" ? "field-row-2" : undefined}>
              <label className="field">
                <span>Title</span>
                <input className="text-input" type="text" maxLength={120} placeholder="Holiday photos" value={title} onChange={(event) => setTitle(event.target.value)} />
              </label>
              {tab === "link" && (
                <label className="field">
                  <span><Clock size={14} /> Expires after</span>
                  <select className="text-input" value={expiry} onChange={(event) => setExpiry(Number(event.target.value))}>
                    {choices.map(({ hours, label }) => <option key={hours} value={hours}>{label}</option>)}
                  </select>
                </label>
              )}
            </div>
            <label className="field">
              <span>Description <em>(optional)</em></span>
              <textarea className="text-input" rows={2} maxLength={2000} placeholder="Add a message" value={description} onChange={(event) => setDescription(event.target.value)} />
            </label>

            {tab === "link" && (
              <>
                <div className="protect-row">
                  <label className="switch-row">
                    <input type="checkbox" checked={protect} onChange={(event) => setProtect(event.target.checked)} />
                    <span><Lock size={14} /> Password</span>
                  </label>
                  {protect && (
                    <input className="text-input" type="password" aria-label="Password" autoComplete="new-password" maxLength={100} placeholder="At least 4 characters" value={password} onChange={(event) => setPassword(event.target.value)} />
                  )}
                </div>
              </>
            )}

            {error && <p className="dlg-error" role="alert"><CircleAlert size={16} /> {error}</p>}
            <button className="button primary-button dlg-submit" type="submit" disabled={busy}>
              {busy ? <LoaderCircle className="spin" size={17} /> : tab === "link" ? <Link2 size={17} /> : <Mail size={17} />}
              {busy ? "Please wait…" : tab === "link" ? "Create link" : "Send email"}
            </button>
            <p className="dlg-fine">Files are deleted automatically when the {tab === "link" ? "link expires" : "transfer expires (up to 3 days)"}.</p>
          </form>
        )}

        {step === "code" && (
          <form className="dlg-body" onSubmit={(event) => void verify(event)}>
            <p className="dlg-lead">We sent a 6-digit code to <strong>{fromEmail.trim()}</strong>. Enter it to continue. You only need to do this once on this browser.</p>
            <label className="field">
              <span>Verification code</span>
              <input className="text-input code-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="123456" autoFocus value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} />
            </label>
            {error && <p className="dlg-error" role="alert"><CircleAlert size={16} /> {error}</p>}
            <button className="button primary-button dlg-submit" type="submit" disabled={busy || code.length !== 6}>
              {busy ? <LoaderCircle className="spin" size={17} /> : <Check size={17} />}{busy ? "Verifying…" : "Verify and send"}
            </button>
            <div className="dlg-links">
              <button className="text-button" type="button" disabled={wait > 0 || busy} onClick={() => void requestCode()}>{wait > 0 ? `Resend code in ${wait}s` : "Resend code"}</button>
              <button className="text-button" type="button" onClick={() => { setStep("form"); setError(""); }}>Change email</button>
            </div>
          </form>
        )}

        {step === "sending" && (
          <div className="dlg-body dlg-center" role="status">
            <LoaderCircle className="spin" size={34} />
            <strong>Uploading {files.length} {files.length === 1 ? "file" : "files"}… {percent}%</strong>
            <div className="progress-bar" aria-label={`${percent}%`}><span style={{ width: `${percent}%` }} /></div>
            <button className="text-button" type="button" onClick={() => cancel.current?.()}>Cancel</button>
          </div>
        )}

        {step === "done" && result && (
          <div className="dlg-body">
            <div className="dlg-success"><Check size={22} /></div>
            {result.type === "email" ? (
              result.emailed
                ? <p className="dlg-lead">We emailed the link to <strong>{result.recipients.join(", ")}</strong>.</p>
                : <p className="dlg-error"><CircleAlert size={16} /> The files are uploaded, but we could not send the email. Share this link yourself instead.</p>
            ) : (
              <p className="dlg-lead">Anyone with this link can download your files{result.hasPassword ? ", after entering the password you set" : ""}.</p>
            )}
            <div className="copy-row">
              <input className="text-input" readOnly aria-label="Share link" value={result.url} onFocus={(event) => event.currentTarget.select()} />
              <button className="button primary-button" type="button" onClick={() => void copy()}>{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? "Copied" : "Copy"}</button>
            </div>
            <p className="dlg-fine"><Clock size={13} /> Available until {new Date(result.expiresAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}. {result.fileCount} {result.fileCount === 1 ? "file" : "files"} · {formatBytes(result.totalSize)}</p>
            <div className="dlg-links">
              <a className="text-button" href={result.url} target="_blank" rel="noopener"><ExternalLink size={14} /> Open link</a>
              <button className="text-button" type="button" onClick={onClose}>Send more files</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
