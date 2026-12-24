"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useLogin } from "@/components/auth-dialog";
import { api, ApiError, clearSession, getSession, useSession } from "@/lib/api";
import type { Limits } from "@/lib/api";
import { formatBytes } from "@/lib/files";

interface Profile { email: string; displayName: string }
interface Dashboard {
  user: Profile;
  subscription: { planName: string; startedAt: string; period: "day" | "month" | "year" | "account" };
  limits: Limits;
  recent: { id: string; url: string; title: string; type: "link" | "email"; size: number;
    createdAt: string; expiresAt: string; status: "ready" | "expired"; downloads: number }[];
}

const periods = { day: "Daily", month: "Monthly", year: "Yearly", account: "Per account" };
const date = (value: string) => new Date(value).toLocaleDateString();
const bytes = (value: number | null) => value === null ? "Unlimited" : formatBytes(value);

export function TransferDashboard() {
  const token = useSession()?.token;
  const login = useLogin();
  const router = useRouter();
  const [request, setRequest] = useState<{ token: string; data?: Dashboard; error?: string }>();
  const [refresh, setRefresh] = useState(0);

  // Signing out here (or in another tab) leaves the dashboard.
  useEffect(() => {
    if (!getSession()) router.replace("/");
  }, [token, router]);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    void api<Dashboard>("/dashboard", { token, signal: controller.signal }).then((data) => {
      if (!controller.signal.aborted) setRequest({ token, data });
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      if (error instanceof ApiError && error.status === 401 && getSession()?.token === token) {
        clearSession();
        login("login", () => router.push("/dashboard"));
      } else setRequest({ token, error: error instanceof Error ? error.message : "Could not load your dashboard." });
    });
    return () => controller.abort();
  }, [token, refresh, login, router]);

  const result = request?.token === token ? request : undefined;
  if (!token) return <main id="main" className="utility-main wrap" />;
  if (!result?.data) {
    return (
      <main id="main" className="utility-main wrap">
        {result?.error ? (
          <div className="dashboard-section">
            <p role="alert">{result.error}</p>
            <button className="button secondary-button" onClick={() => setRefresh((value) => value + 1)} type="button">Retry</button>
          </div>
        ) : <p role="status">Loading your dashboard…</p>}
      </main>
    );
  }

  const { user, subscription, limits, recent } = result.data;
  return (
    <main id="main" className="wrap transfer-dashboard">
      <nav className="dashboard-menu" aria-label="Dashboard navigation">
        <a className="button secondary-button" href="#subscription">Plan and limits</a>
        <a className="button secondary-button" href="#recent">Recent transfers</a>
        <a className="button secondary-button" href="#profile">Profile</a>
        <Link className="button secondary-button" href="/">Back to home</Link>
        <button className="button secondary-button" onClick={clearSession} type="button">Sign out</button>
      </nav>
      <div className="dashboard-content">
        <h1>Dashboard</h1>
        <section className="dashboard-section" id="subscription">
          <h2>Plan and limits</h2>
          <dl>
            <div><dt>Current plan</dt><dd>{subscription.planName}</dd></div>
            <div><dt>Subscribed since</dt><dd>{date(subscription.startedAt)}</dd></div>
            <div><dt>{periods[subscription.period]} quota</dt><dd>{bytes(limits.totalBytes)}</dd></div>
            <div><dt>Used</dt><dd>{bytes(limits.usedBytes)}</dd></div>
            <div><dt>Remaining</dt><dd>{bytes(limits.remainingBytes)}</dd></div>
            {limits.resetsAt && <div><dt>Quota resets</dt><dd>{date(limits.resetsAt)}</dd></div>}
            <div><dt>Per transfer</dt><dd>{bytes(limits.maxTransferBytes)}</dd></div>
            <div><dt>Per file</dt><dd>{bytes(limits.maxFileBytes)}</dd></div>
            <div><dt>Files per transfer</dt><dd>{limits.maxFiles}</dd></div>
            <div><dt>Maximum retention</dt><dd>{limits.maxExpiryHours === null ? "Unlimited" : Number((limits.maxExpiryHours / 24).toFixed(2)) + " days"}</dd></div>
            <div><dt>Password protection</dt><dd>{limits.passwordProtection ? "Included" : "Unavailable"}</dd></div>
          </dl>
        </section>
        <section className="dashboard-section" id="recent">
          <h2>Recent transfers</h2>
          {recent.length === 0 ? <p>Shared files will appear here after your first transfer.</p> : (
            <div className="dashboard-table" tabIndex={0} role="region" aria-label="Recent transfers">
              <table>
                <thead><tr><th>Transfer</th><th>Method</th><th>Size</th><th>Sent</th><th>Expires</th><th>Downloads</th></tr></thead>
                <tbody>{recent.map((item) => <tr key={item.id}>
                  <td>{item.status === "expired" ? item.title : <a href={item.url}>{item.title}</a>}</td>
                  <td>{item.type === "email" ? "Email" : "Link"}</td><td>{bytes(item.size)}</td>
                  <td>{date(item.createdAt)}</td>
                  <td>{item.status === "expired" ? "Expired" : date(item.expiresAt)}</td>
                  <td>{item.downloads}</td>
                </tr>)}</tbody>
              </table>
            </div>
          )}
        </section>
        <section className="dashboard-section" id="profile">
          <h2>Profile</h2>
          <ProfileForm key={token} user={user} token={token} />
        </section>
      </div>
    </main>
  );
}

function ProfileForm({ user, token }: { user: Profile; token: string }) {
  const [name, setName] = useState(user.displayName);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setStatus("");
    try {
      const result = await api<{ user: Profile }>("/auth/me", { method: "PATCH", token, json: { displayName: name } });
      setName(result.user.displayName);
      setStatus("Profile saved.");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401 && getSession()?.token === token) clearSession();
      setStatus(error instanceof Error ? error.message : "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <form onSubmit={(event) => void save(event)}>
      <p>{user.email}</p>
      <label className="field">
        <span>Display name</span>
        <input className="text-input" value={name} maxLength={100} onChange={(event) => setName(event.target.value)} />
      </label>
      <button className="button primary-button" disabled={saving} type="submit">Save profile</button>
      {status && <p role="status">{status}</p>}
    </form>
  );
}
