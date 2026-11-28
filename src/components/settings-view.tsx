"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Activity, ArrowDownToLine, BellRing, Check, Database, KeyRound, LockKeyhole, Moon, ShieldCheck, Sun, UserRound } from "lucide-react";
import { InstallCard } from "@/components/install-card";
import { Badge, Button, Field, PageIntro } from "@/components/ui";
import { apiFetch, saveSessionToken } from "@/lib/client-api";
import { money, prettyDate, prettyTime } from "@/lib/format";
import type { AppData, User } from "@/lib/types";

export function SettingsView({ data, user, theme, onTheme, onUser, onExport, onNotify }: {
  data: AppData;
  user: User;
  theme: "light" | "dark";
  onTheme: (theme: "light" | "dark") => void;
  onUser: (user: User) => void;
  onExport: () => void;
  onNotify: (message: string, tone?: "success" | "error") => void;
}) {
  const [form, setForm] = useState({ username: user.username, displayName: user.displayName, salonName: user.salonName, currentPassword: "", newPassword: "", confirmPassword: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | "unsupported">("default");
  useEffect(() => {
    queueMicrotask(() => {
      setNotificationPermission("Notification" in window ? Notification.permission : "unsupported");
    });
  }, []);
  async function enableNotifications() {
    if (!("Notification" in window)) { setNotificationPermission("unsupported"); return; }
    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
    onNotify(permission === "granted" ? "Browser close-out notifications enabled." : "Notifications were not enabled. In-app reminders will still appear.", permission === "granted" ? "success" : "error");
  }
  const set = (key: keyof typeof form, value: string) => setForm((current) => ({ ...current, [key]: value }));
  async function submit(event: FormEvent) {
    event.preventDefault(); setError("");
    if (form.newPassword !== form.confirmPassword) { setError("New password and confirmation do not match."); return; }
    setSaving(true);
    try {
      const response = await apiFetch("/api/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const result = await response.json() as { user?: User; token?: string; error?: string };
      if (!response.ok || !result.user) throw new Error(result.error === "Authentication required." ? "Your session was not recognized. Sign out, sign in again, and retry." : result.error || "Settings could not be saved.");
      if (result.token) saveSessionToken(result.token);
      onUser(result.user);
      const changedPassword = Boolean(form.newPassword);
      const changedUsername = form.username !== user.username;
      setForm((current) => ({ ...current, username: result.user?.username ?? current.username, displayName: result.user?.displayName ?? current.displayName, salonName: result.user?.salonName ?? current.salonName, currentPassword: "", newPassword: "", confirmPassword: "" }));
      onNotify(changedPassword ? `Password updated${changedUsername ? ` and username is now ${result.user.username}` : ""}. You remain signed in on this device.` : "Admin profile updated.", "success");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Settings could not be saved."); }
    finally { setSaving(false); }
  }
  return <div className="view-stack settings-view"><PageIntro eyebrow="Your workspace, your controls" title="Admin & settings" description="Manage secure access, appearance, backups and installation from one place." />
    <div className="settings-grid"><div className="settings-main">
      <section className="panel settings-section"><div className="settings-section-heading"><span className="settings-icon"><KeyRound size={19} /></span><div><h2>Admin profile & credentials</h2><p>Your current password is required to authorize every change.</p></div><Badge tone="success"><ShieldCheck size={12} />Admin</Badge></div><form onSubmit={submit} className="record-form settings-form"><Field label="Salon name"><input value={form.salonName} onChange={(e) => set("salonName", e.target.value)} required maxLength={80} /></Field><Field label="Owner display name"><input value={form.displayName} onChange={(e) => set("displayName", e.target.value)} required maxLength={80} /></Field><Field label="Admin username"><input value={form.username} onChange={(e) => set("username", e.target.value)} required minLength={3} maxLength={40} autoComplete="off" /></Field><Field label="Current password"><input type="password" value={form.currentPassword} onChange={(e) => set("currentPassword", e.target.value)} required autoComplete="off" placeholder="Required to save" /></Field><div className="settings-divider field-full"><span>Change password <small>Leave both fields empty to keep your current password.</small></span></div><Field label="New password" hint="Minimum 8 characters"><input type="password" value={form.newPassword} onChange={(e) => set("newPassword", e.target.value)} minLength={8} autoComplete="off" /></Field><Field label="Confirm new password"><input type="password" value={form.confirmPassword} onChange={(e) => set("confirmPassword", e.target.value)} minLength={8} autoComplete="off" /></Field>{error && <div className="form-error field-full" role="alert">{error}</div>}<div className="form-actions field-full"><span className="security-note"><LockKeyhole size={14} />Saving signs out other devices.</span><Button type="submit" loading={saving}>Save admin settings</Button></div></form></section>
      <InstallCard />
    </div><aside className="settings-side">
      <section className="panel settings-section"><div className="settings-section-heading"><span className="settings-icon">{theme === "light" ? <Sun size={19} /> : <Moon size={19} />}</span><div><h2>Appearance</h2><p>Choose what feels comfortable at the chair.</p></div></div><div className="theme-options"><button className={theme === "light" ? "active" : ""} onClick={() => onTheme("light")}><span className="theme-preview light-preview"><i /><i /><i /></span><strong><Sun size={15} />Light</strong>{theme === "light" && <Check size={15} />}</button><button className={theme === "dark" ? "active" : ""} onClick={() => onTheme("dark")}><span className="theme-preview dark-preview"><i /><i /><i /></span><strong><Moon size={15} />Dark</strong>{theme === "dark" && <Check size={15} />}</button></div></section>
      <section className="panel settings-section"><div className="settings-section-heading"><span className="settings-icon"><BellRing size={19} /></span><div><h2>Close-out reminders</h2><p>Browser alerts at each target’s reminder time.</p></div></div><div className="reminder-status"><Badge tone={notificationPermission === "granted" ? "success" : notificationPermission === "denied" || notificationPermission === "unsupported" ? "danger" : "warning"}>{notificationPermission === "granted" ? "Enabled" : notificationPermission === "denied" ? "Blocked in browser" : notificationPermission === "unsupported" ? "Not supported" : "Permission needed"}</Badge><p>In-app reminders always work while AJ Saloon is open, including offline. System notifications use this device’s browser permission.</p></div><Button variant="secondary" size="sm" className="full-button" onClick={() => { void enableNotifications(); }} disabled={notificationPermission === "granted" || notificationPermission === "unsupported" || notificationPermission === "denied"}><BellRing size={14} />{notificationPermission === "granted" ? "Notifications enabled" : notificationPermission === "denied" ? "Blocked — use browser site settings" : notificationPermission === "unsupported" ? "Browser not supported" : "Enable browser notifications"}</Button></section>
      <section className="panel settings-section"><div className="settings-section-heading"><span className="settings-icon"><Database size={19} /></span><div><h2>Data & backup</h2><p>Persistent PostgreSQL storage with portable exports.</p></div></div><div className="data-summary"><div><span>Customers</span><strong>{data.customers.length}</strong></div><div><span>Sales</span><strong>{data.sales.length}</strong></div><div><span>Expenses</span><strong>{data.expenses.length}</strong></div><div><span>Target logs</span><strong>{data.targetLogs.length}</strong></div></div><Button variant="secondary" className="full-button" onClick={onExport}><ArrowDownToLine size={16} />Download full JSON backup</Button><p className="subtle-note">The backup includes all catalog, customer, ledger, target and activity records. CSV exports are also available in each workspace.</p></section>
      <section className="panel settings-section"><div className="settings-section-heading"><span className="settings-icon"><UserRound size={19} /></span><div><h2>Signed in</h2><p>{user.salonName} · {user.role}</p></div></div><div className="account-line"><span className="customer-avatar">{user.displayName.slice(0, 2).toUpperCase()}</span><div><strong>{user.displayName}</strong><span>@{user.username}</span></div></div></section>
    </aside></div>
    <section className="panel settings-section activity-section"><div className="settings-section-heading"><span className="settings-icon"><Activity size={19} /></span><div><h2>Recent activity</h2><p>A server-side audit trail of changes in this workspace.</p></div></div><div className="activity-list">{data.activities.map((activity) => <div key={activity.id}><span className={`activity-dot ${activity.action}`} /><div><strong>{activity.detail}</strong><p>{activity.action} · {activity.entity}</p></div><time>{prettyDate(activity.createdAt)}<span>{prettyTime(activity.createdAt)}</span></time></div>)}</div></section>
    <p className="settings-footnote">AJ Saloon DMS · All monetary values in Pakistani Rupees (PKR) · Business dates use Asia/Karachi time.</p>
  </div>;
}
