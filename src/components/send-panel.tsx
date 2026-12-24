"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Dispatch, FormEvent, SetStateAction } from "react";
import { ArrowLeft, Check, CircleAlert, Clock, Copy, ExternalLink, File as FileIcon, Link2, LoaderCircle, Lock, Mail, Plus, X } from "lucide-react";
import { api, ApiError, clearSession, getSession, uploadTransfer, useSession } from "@/lib/api";
import type { Limits, TransferResult } from "@/lib/api";
import { useLogin } from "@/components/auth-dialog";
import { formatBytes } from "@/lib/files";

type Tab = "link" | "email";
type Step = "form" | "sending" | "done";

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
  const openLogin = useLogin();
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const cancel = useRef<(() => void) | undefined>(undefined);

  const [tab, setTab] = useState<Tab>("link");
  const [step, setStep] = useState<Step>("form");
  const [limits, setLimits] = useState<Limits>();
  const [toEmails, setToEmails] = useState("");
  const [title, setTitle] = useState(files[0]?.name.replace(/\.[^.]+$/, "") ?? "");
  const [description, setDescription] = useState("");
  const [protect, setProtect] = useState(false);
  const [password, setPassword] = useState("");
  const [expiry, setExpiry] = useState("");
  const [error, setError] = useState("");
  const [percent, setPercent] = useState(0);
  const [result, setResult] = useState<TransferResult>();
  const [copied, setCopied] = useState(false);

  const token = session?.token;
  const sending = step === "sending";
  const maxExpiry = limits?.maxExpiryHours;
  const choices = expiryChoices.filter(({ hours }) => maxExpiry == null || hours <= maxExpiry);
  if (maxExpiry != null && maxExpiry < 72 && !choices.some(({ hours }) => hours === maxExpiry)) {
    choices.push({ hours: maxExpiry, label: `${maxExpiry} hours` });
  }
  const selectedExpiry = choices.some(({ hours }) => String(hours) === expiry) ? expiry : "";
  const total = files.reduce((sum, file) => sum + file.size, 0);

  useEffect(() => {
    let live = true;
    if (!token) return;
    api<Limits>("/transfers/limits", { token }).then((value) => {
      if (!live) return;
      setLimits(value);
    }).catch(() => {});
    return () => { live = false; };
  }, [token]);

  // Start with the cursor in the first empty field.
  useEffect(() => {
    panel.current?.querySelector<HTMLElement>("input:not([type=hidden]):not([type=checkbox]), textarea")?.focus();
  }, []);

  function close() {
    if (sending) return;
    onClose();
  }

  function problem(limits: Limits): string {
    if (!files.length) return "Add at least one file.";
    if (limits.remainingBytes !== null && total > limits.remainingBytes) return "These files exceed your workspace’s remaining transfer quota.";
    if (tab === "link" && protect && !limits.passwordProtection) return "Your plan does not include password protection.";
    if (tab === "link" && selectedExpiry && limits.maxExpiryHours !== null && Number(selectedExpiry) > limits.maxExpiryHours) return "Choose an expiry within your plan limit.";
    if (!title.trim()) return "Add a title so people know what the files are.";
    if (tab === "email") {
      const list = toEmails.split(/[\s,;]+/).filter(Boolean);
      if (list.length === 0) return "Enter the email address to send the files to.";
      const bad = list.find((email) => !emailPattern.test(email));
      if (bad) return `“${bad}” is not a valid email address.`;
      if (list.length > 10) return "You can send to up to 10 people at once.";
    }
    if (tab === "link" && protect && (password.length < 4 || new TextEncoder().encode(password).length > 72)) return "Use at least 4 characters and at most 72 bytes for the password.";
    if (limits) {
      if (files.length > limits.maxFiles) return `You can send up to ${limits.maxFiles} files at once.`;
      const big = limits.maxFileBytes === null ? undefined : files.find((file) => file.size > limits.maxFileBytes!);
      if (big) return `“${big.name}” is larger than the ${formatBytes(limits.maxFileBytes!)} limit for one file.`;
      if (limits.maxTransferBytes !== null && total > limits.maxTransferBytes) return `Together the files are over the ${formatBytes(limits.maxTransferBytes)} limit for one transfer.`;
    }
    if (files.some((file) => file.size === 0)) return "One of the files is empty. Remove it and try again.";
    return "";
  }

  async function send(authToken: string) {
    const form = new FormData();
    // Text fields go first so the server can check them before the files arrive.
    form.append("type", tab);
    form.append("title", title.trim());
    form.append("description", description.trim());
    if (tab === "link") {
      if (selectedExpiry) form.append("expiresInHours", selectedExpiry);
      if (protect && password) form.append("password", password);
    } else {
      form.append("recipients", toEmails);
    }
    for (const file of files) form.append("files", file, file.name);

    try {
      for (let attempt = 0; ; attempt++) {
        setPercent(0);
        const upload = uploadTransfer(form, authToken, setPercent);
        cancel.current = upload.cancel;
        try {
          setResult(await upload.promise);
          setStep("done");
          break;
        } catch (failure) {
          if (!(failure instanceof ApiError && failure.code === "STORAGE_RETRY") || attempt >= 7) throw failure;
        }
      }
    } catch (failure) {
      if (failure instanceof ApiError && failure.code === "ABORTED") { setStep("form"); return; }
      if (failure instanceof ApiError && failure.status === 401) {
        if (getSession()?.token === authToken) clearSession();
        setStep("form");
        setError("Your sign-in expired. Sign in again to send these files.");
        openLogin();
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
    if (!token) { openLogin(); return; }
    setStep("sending");
    setError("");
    setPercent(0);
    const controller = new AbortController();
    cancel.current = () => controller.abort();
    try {
      const current = await api<Limits>("/transfers/limits", { token, signal: controller.signal });
      setLimits(current);
      const issue = problem(current);
      if (issue) { setError(issue); setStep("form"); return; }
      if (controller.signal.aborted) { setStep("form"); return; }
      await send(token);
    } catch (failure) {
      setStep("form");
      if (controller.signal.aborted) return;
      if (failure instanceof ApiError && failure.status === 401) {
        if (getSession()?.token === token) clearSession();
        openLogin();
      }
      setError(failure instanceof ApiError ? failure.message : "Could not check your plan. Try again.");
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
          <h2 id={titleId}>{step === "done" ? "Your transfer is ready" : "Send files"}</h2>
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

            <div className="field">
              <span>From</span>
              {session ? (
                <span className="field-static">{session.email} <button className="text-button" type="button" onClick={() => { clearSession(); openLogin(); }}>Switch account</button></span>
              ) : (
                <button className="button secondary-button" type="button" onClick={() => openLogin()}>Sign in with Google</button>
              )}
            </div>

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
                  <select className="text-input" value={selectedExpiry} onChange={(event) => setExpiry(event.target.value)}>
                    <option value="">Plan maximum</option>
                    {choices.map(({ hours, label }) => <option key={hours} value={hours}>{label}</option>)}
                  </select>
                </label>
              )}
            </div>
            <label className="field">
              <span>Description <em>(optional)</em></span>
              <textarea className="text-input" rows={2} maxLength={2000} placeholder="Add a message" value={description} onChange={(event) => setDescription(event.target.value)} />
            </label>

            {tab === "link" && limits?.passwordProtection && (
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
            <button className="button primary-button dlg-submit" type="submit">
              {tab === "link" ? <Link2 size={17} /> : <Mail size={17} />}
              {!session ? "Sign in to continue" : tab === "link" ? "Create link" : "Send email"}
            </button>
            <p className="dlg-fine">Files are deleted automatically when the transfer expires.</p>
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
