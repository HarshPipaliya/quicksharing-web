"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, X } from "lucide-react";
import { API_BASE, api, ApiError, clearSession, getSession, markSignedIn, saveSession, useSession } from "@/lib/api";
import { SIGNED_IN_COOKIE } from "@/lib/session-cookie";

type Mode = "login" | "signup";
const LoginContext = createContext<(mode?: Mode, onSuccess?: () => void) => void>(() => {});
export const useLogin = () => useContext(LoginContext);

export function LoginButton() {
  const open = useLogin();
  const session = useSession();
  return (
    <div className="account-actions">
      {session ? <Link className="button secondary-button" href="/dashboard">Dashboard</Link> : <>
        <button className="button secondary-button" onClick={() => open("login")} type="button">Login</button>
        <button className="button primary-button" onClick={() => open("signup")} type="button">Sign up</button>
      </>}
    </div>
  );
}

/** Google's "G" mark, in its official colours. */
function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const onSuccess = useRef<(() => void) | undefined>(undefined);
  const dialog = useRef<HTMLDialogElement>(null);
  const popup = useRef<Window | null>(null);
  const dispose = useRef<(() => void) | null>(null);
  const animation = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [mode, setMode] = useState<Mode>("login");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const resetPopup = useCallback(() => {
    dispose.current?.();
    dispose.current = null;
    popup.current?.close();
    popup.current = null;
  }, []);

  useEffect(() => {
    const session = getSession();
    markSignedIn(Boolean(session));
    if (session) {
      void api("/auth/me", { token: session.token }).catch((failure) => {
        if (failure instanceof ApiError && failure.status === 401 && getSession()?.token === session.token) clearSession();
      });
    }
    return () => {
      resetPopup();
      if (animation.current) clearTimeout(animation.current);
    };
  }, [resetPopup]);

  const open = useCallback((nextMode: Mode = "login", afterSignIn?: () => void) => {
    if (!dialog.current || dialog.current.open) return;
    onSuccess.current = afterSignIn;
    setMode(nextMode);
    setError("");
    dialog.current.showModal();
  }, []);

  const close = useCallback((afterClose?: () => void) => {
    const element = dialog.current;
    if (!element?.open || animation.current) return;
    resetPopup();
    setBusy(false);
    onSuccess.current = undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      element.close();
      afterClose?.();
      return;
    }
    element.classList.add("is-closing");
    animation.current = setTimeout(() => {
      element.close();
      element.classList.remove("is-closing");
      animation.current = null;
      afterClose?.();
    }, 190);
  }, [resetPopup]);

  // proxy.ts sends signed-out visitors here with ?login=1 when they ask for the dashboard.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("login") !== "1") return;
    url.searchParams.delete("login");
    window.history.replaceState(window.history.state, "", url);
    if (!getSession()) open("login", () => router.push("/dashboard"));
    // Signed in before the cookie existed: it has just been set, so the dashboard will open now.
    else if (document.cookie.includes(SIGNED_IN_COOKIE)) window.location.replace("/dashboard");
  }, [open, router]);

  function google() {
    const url = new URL((API_BASE || window.location.origin) + "/api/auth/google");
    if (!globalThis.crypto?.randomUUID) {
      setError("Open Quick Sharing over HTTPS or localhost to sign in.");
      return;
    }
    const flow = crypto.randomUUID();
    url.searchParams.set("origin", window.location.origin);
    url.searchParams.set("flow", flow);
    const child = window.open(url, "_blank", "popup,width=520,height=680");
    if (!child) {
      setError("Allow popups for this site and try again.");
      return;
    }
    popup.current = child;
    setError("");
    setBusy(true);
    const receive = (event: MessageEvent) => {
      if (event.origin !== url.origin || event.source !== child || event.data?.type !== "qs:oauth" || event.data.flow !== flow) return;
      const data = event.data;
      resetPopup();
      setBusy(false);
      if (typeof data.token === "string" && typeof data.user?.email === "string") {
        saveSession(data.token, data.user.email);
        close(onSuccess.current);
      } else {
        setError(typeof data.error === "string" ? data.error : "Google sign-in did not finish. Try again.");
      }
    };
    window.addEventListener("message", receive);
    const timer = window.setInterval(() => {
      if (!child.closed) return;
      resetPopup();
      setBusy(false);
      setError("The sign-in window closed. Try again to continue.");
    }, 800);
    const timeout = window.setTimeout(() => {
      resetPopup();
      setBusy(false);
      setError("Google sign-in timed out. Please try again.");
    }, 10 * 60_000);
    dispose.current = () => {
      window.removeEventListener("message", receive);
      window.clearInterval(timer);
      window.clearTimeout(timeout);
    };
  }

  return (
    <LoginContext.Provider value={open}>
      {children}
      <dialog
        className="auth-dialog" aria-labelledby="login-title" ref={dialog}
        onCancel={(event) => { event.preventDefault(); close(); }}
        onClick={(event) => { if (event.target === event.currentTarget) close(); }}
      >
        <div className="auth-content">
          <button className="auth-close" type="button" aria-label="Close sign-in" onClick={() => close()}><X size={20} /></button>
          <span className="brand-mark auth-mark"><ArrowLeftRight size={23} /></span>
          <h2 id="login-title">{mode === "signup" ? "Sign up" : "Log in"}</h2>
          <p>Use your Google account to send files by link or email.</p>
          <button type="button" className="button google-button" onClick={google} disabled={busy}>
            <GoogleLogo />
            {busy ? "Waiting for Google…" : "Continue with Google"}
          </button>
          {error && <p className="dlg-error" role="alert">{error}</p>}
        </div>
      </dialog>
    </LoginContext.Provider>
  );
}
