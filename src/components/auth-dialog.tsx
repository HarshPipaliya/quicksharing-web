"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ArrowLeftRight, LogIn, LogOut, X } from "lucide-react";
import { API_BASE, api, ApiError, clearSession, getSession, saveSession, useSession } from "@/lib/api";

const LoginContext = createContext<() => void>(() => {});
export const useLogin = () => useContext(LoginContext);

export function LoginButton() {
  const open = useLogin();
  const session = useSession();
  return session ? (
    <button aria-label="Sign out" className="button nav-button auth-nav" title={session.email} onClick={clearSession} type="button">
      <LogOut size={16} /> <span>Sign out</span>
    </button>
  ) : (
    <button aria-label="Log in or sign up" className="button nav-button auth-nav" onClick={open} type="button">
      <LogIn size={16} /> <span>Log in / Sign up</span>
    </button>
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const popup = useRef<Window | null>(null);
  const dispose = useRef<(() => void) | null>(null);
  const animation = useRef<ReturnType<typeof setTimeout> | null>(null);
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

  const open = useCallback(() => {
    if (!dialog.current || dialog.current.open) return;
    setError("");
    dialog.current.showModal();
  }, []);

  const close = useCallback(() => {
    const element = dialog.current;
    if (!element?.open || animation.current) return;
    resetPopup();
    setBusy(false);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      element.close();
      return;
    }
    element.classList.add("is-closing");
    animation.current = setTimeout(() => {
      element.close();
      element.classList.remove("is-closing");
      animation.current = null;
    }, 190);
  }, [resetPopup]);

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
        close();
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
          <button className="auth-close" type="button" aria-label="Close sign-in" onClick={close}><X size={20} /></button>
          <span className="brand-mark auth-mark"><ArrowLeftRight size={23} /></span>
          <h2 id="login-title">Log in or sign up</h2>
          <p>Use your Google account to send files by link or email.</p>
          <button type="button" className="button google-button" onClick={google} disabled={busy}>
            <span className="google-mark" aria-hidden="true">G</span>
            {busy ? "Waiting for Google…" : "Continue with Google"}
          </button>
          {error && <p className="dlg-error" role="alert">{error}</p>}
        </div>
      </dialog>
    </LoginContext.Provider>
  );
}
