"use client";

import { useSyncExternalStore } from "react";

/** Set NEXT_PUBLIC_API_URL when the API runs on another address. Otherwise `/api` is forwarded by Next.js. */
export const API_BASE = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "") ?? "";

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// --- Signed-in session (kept in this browser) --------------------------------------------------

const TOKEN_KEY = "qs.token";
const EMAIL_KEY = "qs.email";
const CHANGED = "qs:session";

export interface Session { token: string; email: string }
let memorySession = "";

function read(): string {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const email = localStorage.getItem(EMAIL_KEY);
    return token && email ? JSON.stringify({ token, email }) : memorySession;
  } catch {
    return memorySession;
  }
}

export const getSession = (): Session | null => {
  const raw = read();
  return raw ? JSON.parse(raw) as Session : null;
};

export function saveSession(token: string, email: string) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(EMAIL_KEY, email);
  } catch { memorySession = JSON.stringify({ token, email }); }
  window.dispatchEvent(new Event(CHANGED));
}

export function clearSession() {
  memorySession = "";
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(EMAIL_KEY);
  } catch { /* nothing to clear */ }
  window.dispatchEvent(new Event(CHANGED));
}

function subscribe(listener: () => void) {
  window.addEventListener(CHANGED, listener);
  window.addEventListener("storage", listener);
  return () => { window.removeEventListener(CHANGED, listener); window.removeEventListener("storage", listener); };
}

/** The signed-in person, or null. Always null on the server, so the first paint matches. */
export function useSession(): Session | null {
  const raw = useSyncExternalStore(subscribe, read, () => "");
  return raw ? JSON.parse(raw) as Session : null;
}

// --- Requests --------------------------------------------------------------------------------

async function failure(response: Response): Promise<ApiError> {
  let code = "ERROR";
  let message = "Something went wrong. Please try again.";
  try {
    const body = await response.json() as { error?: { code?: string; message?: string } };
    code = body.error?.code ?? code;
    message = body.error?.message ?? message;
  } catch { /* not JSON */ }
  return new ApiError(response.status, code, message);
}

export async function api<T>(path: string, options: { method?: string; json?: unknown; token?: string; headers?: Record<string, string> } = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api${path}`, {
      method: options.method ?? (options.json ? "POST" : "GET"),
      headers: {
        ...(options.json ? { "Content-Type": "application/json" } : {}),
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
        ...options.headers,
      },
      body: options.json ? JSON.stringify(options.json) : undefined,
    });
  } catch {
    throw new ApiError(0, "NETWORK", "Could not reach the server. Check your internet connection and try again.");
  }
  if (!response.ok) throw await failure(response);
  return await response.json() as T;
}

export interface TransferResult {
  shareId: string;
  url: string;
  type: "link" | "email";
  expiresAt: string;
  totalSize: number;
  fileCount: number;
  hasPassword: boolean;
  recipients: string[];
  emailed: boolean;
}

/** Uploads with progress. Returns a promise and a function that cancels the upload. */
export function uploadTransfer(form: FormData, token: string, onProgress: (percent: number) => void) {
  const request = new XMLHttpRequest();
  const promise = new Promise<TransferResult>((resolve, reject) => {
    request.open("POST", `${API_BASE}/api/transfers`);
    request.setRequestHeader("Authorization", `Bearer ${token}`);
    request.upload.onprogress = (event) => { if (event.lengthComputable) onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100))); };
    request.onerror = () => reject(new ApiError(0, "NETWORK", "The upload was interrupted. Check your internet connection and try again."));
    request.onabort = () => reject(new ApiError(0, "ABORTED", "The upload was cancelled."));
    request.onload = () => {
      let body: unknown;
      try { body = JSON.parse(request.responseText); } catch { /* handled below */ }
      if (request.status >= 200 && request.status < 300) {
        onProgress(100);
        resolve(body as TransferResult);
        return;
      }
      const error = (body as { error?: { code?: string; message?: string } } | undefined)?.error;
      reject(new ApiError(request.status, error?.code ?? "ERROR", error?.message ?? "The upload failed. Please try again."));
    };
    request.send(form);
  });
  return { promise, cancel: () => request.abort() };
}

export interface Limits { maxFileBytes: number | null; maxTransferBytes: number | null; maxExpiryHours: number | null; maxFiles: number }
