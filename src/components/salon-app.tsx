"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BarChart3, BellRing, CheckCircle2, ChevronRight, CloudOff, Database, FileSpreadsheet, LayoutDashboard, LoaderCircle, LogOut, Menu, Moon, Plus, ReceiptText, RefreshCw, Scissors, Settings, Sun, Target as TargetIcon, UsersRound, WalletCards, Wifi, X } from "lucide-react";
import { DashboardView } from "@/components/dashboard-view";
import { LoginScreen } from "@/components/login-screen";
import { RecordForm } from "@/components/record-form";
import { CustomersView, ExpensesView, SalesView, ServicesView } from "@/components/resources-view";
import { SettingsView } from "@/components/settings-view";
import { ReportsView } from "@/components/reports-view";
import { TargetsView } from "@/components/targets-view";
import { Bi, useLanguage } from "@/lib/i18n";
import { Button, ConfirmDialog, IconButton, LoadingScreen } from "@/components/ui";
import { apiFetch, clearSessionToken } from "@/lib/client-api";
import { businessDate, downloadFile } from "@/lib/format";
import type { ApiResource } from "@/lib/resources";
import type { AppData, Customer, Expense, MutationMethod, OutboxItem, ResourceName, Sale, Service, Target, TargetLog, User, ViewName } from "@/lib/types";

type Editable = Customer | Service | Sale | Expense | Target;
type EditorState = { resource: ResourceName; record?: Editable };
type DeleteState = { resource: ApiResource; record: Editable | TargetLog };
type Toast = { id: number; message: string; tone: "success" | "error" | "info" };

const DATA_KEY = "aj-saloon-data-v1";
const USER_KEY = "aj-saloon-user-v1";
const OUTBOX_KEY = "aj-saloon-outbox-v1";
const THEME_KEY = "aj-saloon-theme";
const VIEW_KEY = "aj-saloon-view";
const REMINDER_KEY = "aj-saloon-reminders-v1";

const navigation: { id: ViewName; label: string; ur: string; icon: typeof LayoutDashboard; section?: string; sectionUr?: string }[] = [
  { id: "dashboard", label: "Overview", ur: "جائزہ", icon: LayoutDashboard, section: "Workspace", sectionUr: "ورک اسپیس" },
  { id: "sales", label: "Sales ledger", ur: "فروخت", icon: ReceiptText },
  { id: "customers", label: "Customers", ur: "گاہک", icon: UsersRound },
  { id: "services", label: "Services", ur: "سروسز", icon: Scissors, section: "Shop management", sectionUr: "دکان کا انتظام" },
  { id: "expenses", label: "Expenses", ur: "اخراجات", icon: WalletCards },
  { id: "target-logs", label: "Daily targets", ur: "روزانہ اہداف", icon: TargetIcon },
  { id: "reports", label: "Reports", ur: "رپورٹس", icon: FileSpreadsheet },
  { id: "settings", label: "Admin & settings", ur: "ترتیبات", icon: Settings, section: "System", sectionUr: "سسٹم" },
];

function readCache<T>(key: string): T | null {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) as T : null; } catch { return null; }
}

function optimistic(previous: AppData, resource: ApiResource, method: MutationMethod, body: Record<string, unknown>, id: string, addActivity = true): AppData {
  const now = new Date().toISOString();
  const apply = <T extends { id: string }>(items: T[]): T[] => {
    if (method === "DELETE") return items.filter((item) => item.id !== id);
    if (method === "PATCH") return items.map((item) => item.id === id ? { ...item, ...body, updatedAt: now } : item);
    return [{ ...body, id, createdAt: now, updatedAt: now } as unknown as T, ...items];
  };
  const next: AppData = {
    ...previous,
    customers: resource === "customers" ? apply(previous.customers) : previous.customers,
    services: resource === "services" ? apply(previous.services) : previous.services,
    sales: resource === "sales" ? apply(previous.sales) : previous.sales,
    expenses: resource === "expenses" ? apply(previous.expenses) : previous.expenses,
    targets: resource === "targets" ? apply(previous.targets) : previous.targets,
    targetLogs: resource === "target-logs" ? method === "POST" && previous.targetLogs.some((log) => log.targetId === body.targetId && log.businessDate === body.businessDate)
      ? previous.targetLogs.map((log) => log.targetId === body.targetId && log.businessDate === body.businessDate ? { ...log, ...body, updatedAt: now } : log)
      : apply(previous.targetLogs) : previous.targetLogs,
    activities: addActivity ? [{ id: `local-${crypto.randomUUID()}`, action: method === "POST" ? "created" : method === "PATCH" ? "updated" : "deleted", entity: resource, detail: String(body.name ?? body.title ?? body.label ?? body.invoiceNo ?? body.businessDate ?? id), createdAt: now }, ...previous.activities].slice(0, 16) : previous.activities,
  };
  if (resource === "targets" && method === "DELETE") next.targetLogs = next.targetLogs.filter((log) => log.targetId !== id);
  return next;
}

export function SalonApp() {
  const { language, setLanguage } = useLanguage();
  const [user, setUser] = useState<User | null>(null);
  const [data, setData] = useState<AppData | null>(null);
  const dataRef = useRef<AppData | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [view, setView] = useState<ViewName>("dashboard");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [online, setOnline] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [deleting, setDeleting] = useState<DeleteState | null>(null);
  const [deleteSaving, setDeleteSaving] = useState(false);
  const [outbox, setOutbox] = useState<OutboxItem[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const toastCounter = useRef(0);
  const syncingRef = useRef(false);
  const themeMounted = useRef(false);

  const notify = useCallback((message: string, tone: Toast["tone"] = "info") => {
    const id = ++toastCounter.current;
    setToast({ id, message, tone });
    window.setTimeout(() => setToast((current) => current?.id === id ? null : current), 4500);
  }, []);

  const commitData = useCallback((next: AppData) => {
    dataRef.current = next; setData(next);
    try { localStorage.setItem(DATA_KEY, JSON.stringify(next)); } catch { /* Storage may be full; PostgreSQL remains authoritative. */ }
  }, []);

  const clearLocalSession = useCallback((preserveOutbox = false) => {
    setUser(null); dataRef.current = null; setData(null);
    localStorage.removeItem(DATA_KEY); localStorage.removeItem(USER_KEY); clearSessionToken();
    if (!preserveOutbox) {
      setOutbox([]); localStorage.removeItem(OUTBOX_KEY);
    }
  }, []);

  const loadData = useCallback(async (quiet = false) => {
    if (!quiet) setRefreshing(true);
    try {
      const response = await apiFetch("/api/data");
      if (response.status === 401) {
        if (!quiet) notify("Your session expired. Sign out and sign in again.", "error");
        return false;
      }
      if (!response.ok) throw new Error("Server could not load your records.");
      const fresh = await response.json() as AppData;
      commitData(fresh);
      if (!quiet) notify("Workspace is up to date.", "success");
      return true;
    } catch (error) {
      if (!quiet) notify(error instanceof TypeError ? "Still offline. Showing your last saved device snapshot." : "Could not refresh records.", "error");
      return false;
    } finally { setRefreshing(false); }
  }, [commitData, notify]);

  const saveOutbox = useCallback((items: OutboxItem[]) => {
    setOutbox(items); localStorage.setItem(OUTBOX_KEY, JSON.stringify(items));
  }, []);

  const syncOutbox = useCallback(async () => {
    if (!navigator.onLine || syncingRef.current) return;
    const items = readCache<OutboxItem[]>(OUTBOX_KEY) ?? [];
    if (!items.length) { if (dataRef.current) await loadData(true); return; }
    syncingRef.current = true;
    setSyncing(true);
    let completed = 0;
    for (const item of items) {
      try {
        const response = await apiFetch(item.method === "POST" ? `/api/${item.resource}` : `/api/${item.resource}/${item.id}`, {
          method: item.method,
          headers: item.body ? { "Content-Type": "application/json" } : undefined,
          body: item.body ? JSON.stringify(item.body) : undefined,
        });
        if (response.status === 401) { notify("Sign in again before syncing offline changes.", "error"); break; }
        if (!response.ok) {
          const result = await response.json() as { error?: string };
          notify(`Sync paused: ${result.error ?? "a queued change needs attention."}`, "error"); break;
        }
        completed += 1;
        const remaining = (readCache<OutboxItem[]>(OUTBOX_KEY) ?? []).filter((queued) => queued.key !== item.key);
        saveOutbox(remaining);
      } catch { notify("Connection dropped. Unsent changes remain safely queued.", "error"); break; }
    }
    if (completed) { await loadData(true); notify(`${completed} offline ${completed === 1 ? "change" : "changes"} synced to PostgreSQL.`, "success"); }
    syncingRef.current = false;
    setSyncing(false);
  }, [loadData, notify, saveOutbox]);

  const mutate = useCallback(async (resource: ApiResource, method: MutationMethod, body: Record<string, unknown> = {}, id?: string): Promise<{ ok: true } | { ok: false; error: string }> => {
    const previous = dataRef.current;
    if (!previous) return { ok: false, error: "The workspace is still loading. Please try again." };
    const recordId = id ?? String(body.id ?? crypto.randomUUID());
    const label = { customers: "Customer", services: "Service", sales: "Sale", expenses: "Expense", targets: "Target rule", "target-logs": "Reserve check-in" }[resource];
    commitData(optimistic(previous, resource, method, { ...body, id: recordId }, recordId));
    try {
      if (!navigator.onLine) throw new TypeError("Offline");
      const response = await apiFetch(method === "POST" ? `/api/${resource}` : `/api/${resource}/${recordId}`, {
        method,
        headers: method === "DELETE" ? undefined : { "Content-Type": "application/json" },
        body: method === "DELETE" ? undefined : JSON.stringify({ ...body, id: recordId }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({})) as { error?: string };
        throw new Error(response.status === 401 ? "Your session expired. Sign out, sign in again, and retry this change." : result.error || "The change was not accepted.");
      }
      if (method !== "DELETE") {
        const saved = await response.json() as Record<string, unknown>;
        const current = dataRef.current;
        if (current) commitData(optimistic(current, resource, "PATCH", saved, recordId, false));
      }
      const action = method === "DELETE" ? "deleted" : method === "PATCH" ? "updated" : "added";
      notify(`${label} ${action}.`, "success");
      void loadData(true);
      return { ok: true };
    } catch (error) {
      if (error instanceof TypeError) {
        const items = readCache<OutboxItem[]>(OUTBOX_KEY) ?? [];
        const queued: OutboxItem = { key: crypto.randomUUID(), resource, method, id: recordId, body: method === "DELETE" ? undefined : { ...body, id: recordId }, queuedAt: new Date().toISOString() };
        saveOutbox([...items.filter((item) => !(item.resource === resource && item.id === recordId && item.method === method)), queued]);
        notify(`${label} saved on this device. It will sync when you reconnect.`, "info");
        return { ok: true };
      }
      commitData(previous);
      const message = error instanceof Error ? error.message : "The change could not be saved.";
      notify(message, "error");
      return { ok: false, error: message };
    }
  }, [commitData, loadData, notify, saveOutbox]);

  useEffect(() => {
    const savedTheme = localStorage.getItem(THEME_KEY);
    const savedView = localStorage.getItem(VIEW_KEY) as ViewName | null;
    queueMicrotask(() => {
      if (savedTheme === "dark" || savedTheme === "light") setTheme(savedTheme);
      else if (window.matchMedia("(prefers-color-scheme: dark)").matches) setTheme("dark");
      if (savedView && navigation.some((item) => item.id === savedView)) setView(savedView);
      setOnline(navigator.onLine);
      setOutbox(readCache<OutboxItem[]>(OUTBOX_KEY) ?? []);
    });
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    async function boot() {
      try {
        if (!navigator.onLine) throw new TypeError("Offline");
        const response = await apiFetch("/api/auth/me");
        if (response.status === 401) { clearLocalSession(Boolean(readCache<OutboxItem[]>(OUTBOX_KEY)?.length)); return; }
        if (!response.ok) throw new Error("Session service unavailable");
        const result = await response.json() as { user: User };
        setUser(result.user); localStorage.setItem(USER_KEY, JSON.stringify(result.user));
        const loaded = await loadData(true);
        if (loaded && readCache<OutboxItem[]>(OUTBOX_KEY)?.length) await syncOutbox();
      } catch (error) {
        const cachedUser = readCache<User>(USER_KEY);
        const cachedData = readCache<AppData>(DATA_KEY);
        if (cachedUser && cachedData) {
          setUser(cachedUser); commitData(cachedData);
          if (error instanceof TypeError) setOnline(false);
        } else clearLocalSession(Boolean(readCache<OutboxItem[]>(OUTBOX_KEY)?.length));
      } finally { setAuthChecking(false); }
    }
    void boot();
    const onOnline = () => { setOnline(true); void syncOutbox(); };
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline); window.addEventListener("offline", onOffline);
    return () => { window.removeEventListener("online", onOnline); window.removeEventListener("offline", onOffline); };
    // The boot sequence intentionally runs once; subsequent reconnects use the latest queued snapshot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!themeMounted.current) { themeMounted.current = true; return; }
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    if (!data || !user) return;
    const checkReminders = async () => {
      const parts = new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
      const minutes = Number(parts.find((part) => part.type === "hour")?.value) * 60 + Number(parts.find((part) => part.type === "minute")?.value);
      const today = businessDate();
      const sent = readCache<string[]>(REMINDER_KEY) ?? [];
      const due = data.targets.filter((target) => {
        if (!target.active) return false;
        const [hour, minute] = target.reminderTime.split(":").map(Number);
        const log = data.targetLogs.find((item) => item.targetId === target.id && item.businessDate === today);
        const met = log?.status === "reserved" && log.amountReserved >= target.amount;
        return minutes >= hour * 60 + minute && !met && !sent.includes(`${today}:${target.id}`);
      });
      if (!due.length) return;
      const keys = due.map((target) => `${today}:${target.id}`);
      localStorage.setItem(REMINDER_KEY, JSON.stringify([...sent, ...keys].slice(-40)));
      const labels = due.map((target) => target.label).join(" and ");
      notify(`Close-out reminder: ${labels} still needs attention.`, "info");
      if ("Notification" in window && Notification.permission === "granted") {
        const options = { body: `${labels}: review today's owner reserve before taking profit.`, icon: "/pwa-icon/192", badge: "/pwa-icon/192", tag: `aj-close-out-${today}` };
        try {
          const registration = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : null;
          if (registration) await registration.showNotification("AJ Saloon · Daily close-out", options);
          else new Notification("AJ Saloon · Daily close-out", options);
        } catch { /* The in-app reminder remains available if system notifications are blocked. */ }
      }
    };
    void checkReminders();
    const timer = window.setInterval(() => { void checkReminders(); }, 60000);
    return () => window.clearInterval(timer);
  }, [data, notify, user]);

  function navigate(next: ViewName) {
    setView(next); localStorage.setItem(VIEW_KEY, next); setMenuOpen(false);
    document.querySelector(".app-main")?.scrollTo({ top: 0, behavior: "smooth" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function login(loggedIn: User, snapshot?: AppData) {
    if (!snapshot) {
      const loaded = await loadData(true);
      snapshot = loaded ? dataRef.current ?? undefined : readCache<AppData>(DATA_KEY) ?? undefined;
    }
    if (!snapshot) throw new Error("The workspace could not be loaded. Please try signing in again.");
    commitData(snapshot);
    setUser(loggedIn);
    localStorage.setItem(USER_KEY, JSON.stringify(loggedIn));
    if (readCache<OutboxItem[]>(OUTBOX_KEY)?.length) await syncOutbox();
  }

  async function logout() {
    try {
      const response = await apiFetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error();
      clearLocalSession(); setEditor(null); setDeleting(null); navigate("dashboard");
    } catch { notify("Connect to the internet to sign out securely.", "error"); }
  }

  async function exportBackup() {
    try {
      if (!navigator.onLine) throw new TypeError("Offline");
      const response = await apiFetch("/api/export");
      if (!response.ok) throw new Error("Backup failed");
      const backup = await response.json();
      downloadFile(`aj-saloon-backup-${businessDate()}.json`, JSON.stringify(backup, null, 2), "application/json");
      notify("Full server backup downloaded.", "success");
    } catch (error) {
      if (error instanceof TypeError && dataRef.current && user) {
        downloadFile(`aj-saloon-device-backup-${businessDate()}.json`, JSON.stringify({ exportedAt: new Date().toISOString(), source: "offline-device-snapshot", salon: user.salonName, version: 1, data: dataRef.current }, null, 2), "application/json");
        notify("Offline device backup downloaded. Reconnect for a fresh server backup.", "info");
      } else notify("The backup could not be downloaded.", "error");
    }
  }

  function recordName(record: Editable | TargetLog) {
    if ("name" in record) return record.name;
    if ("title" in record) return record.title;
    if ("label" in record) return record.label;
    if ("invoiceNo" in record) return record.invoiceNo;
    return `Check-in for ${record.businessDate}`;
  }

  if (authChecking) return <LoadingScreen label="Opening your secure workspace" />;
  if (!user) return <LoginScreen onLogin={login} />;
  if (!data) return <LoadingScreen label="Loading customers, sales and daily targets" />;

  const common = {
    data,
    salonName: user.salonName,
    onAdd: (resource: ResourceName) => setEditor({ resource }),
    onEdit: (resource: ResourceName, record: Editable) => setEditor({ resource, record }),
    onDelete: (resource: ResourceName, record: Editable) => setDeleting({ resource, record }),
  };
  const title = navigation.find((item) => item.id === view)?.label ?? "AJ Saloon";

  return <div className="app-layout">
    <div className={`sidebar-overlay ${menuOpen ? "visible" : ""}`} onClick={() => setMenuOpen(false)} />
    <aside className={`app-sidebar ${menuOpen ? "open" : ""}`}>
      <div className="sidebar-brand"><span className="brand-glyph"><Scissors size={19} /></span><div><strong>{user.salonName}</strong><span>MANAGEMENT STUDIO</span></div><IconButton label="Close navigation" className="sidebar-close" onClick={() => setMenuOpen(false)}><X size={19} /></IconButton></div>
      <nav className="sidebar-nav" aria-label="Main navigation">{navigation.map((item) => { const Icon = item.icon; return <div key={item.id}>{item.section && <p><Bi en={item.section} ur={item.sectionUr ?? item.section} /></p>}<button className={view === item.id ? "active" : ""} onClick={() => navigate(item.id)}><Icon size={18} strokeWidth={1.8} /><span><Bi en={item.label} ur={item.ur} /></span>{item.id === "target-logs" && data.targets.some((target) => target.active && !data.targetLogs.some((log) => log.targetId === target.id && log.businessDate === businessDate())) && <i className="nav-alert" />}{view === item.id && <ChevronRight size={14} className="nav-chevron" />}</button></div>; })}</nav>
      <div className="sidebar-target-note"><span><BellRing size={16} /></span><p><strong><Bi en="Daily close-out" ur="روزانہ بندش" /></strong><Bi en="Shop charges PKR 1,200 · Electricity PKR 300" ur="دکان 1,200 روپے · بجلی 300 روپے" /></p><button onClick={() => navigate("target-logs")}>Open checklist <ChevronRight size={13} /></button></div>
      <div className="sidebar-user"><span className="customer-avatar">{user.displayName.slice(0, 2).toUpperCase()}</span><div><strong>{user.displayName}</strong><span>@{user.username} · Admin</span></div><IconButton label="Sign out" onClick={() => { void logout(); }}><LogOut size={17} /></IconButton></div>
    </aside>
    <div className="app-content">
      <header className="topbar"><div className="topbar-left"><IconButton label="Open navigation" className="menu-trigger" onClick={() => setMenuOpen(true)}><Menu size={20} /></IconButton><div><span>AJ SALOON <ChevronRight size={12} /></span><strong><Bi en={title} ur={navigation.find((item) => item.id === view)?.ur ?? title} /></strong></div></div><div className="topbar-actions"><div className="lang-switch" role="group" aria-label="Language"><button className={language === "both" ? "active" : ""} onClick={() => setLanguage("both")}>EN+اردو</button><button className={language === "en" ? "active" : ""} onClick={() => setLanguage("en")}>EN</button><button className={language === "ur" ? "active" : ""} onClick={() => setLanguage("ur")}>اردو</button></div><span className={`connection-pill ${online ? "online" : "offline"}`}>{online ? <Wifi size={13} /> : <CloudOff size={13} />}{online ? "Live" : "Offline"}</span><IconButton label="Refresh workspace" onClick={() => { if (readCache<OutboxItem[]>(OUTBOX_KEY)?.length) void syncOutbox(); else void loadData(); }} disabled={refreshing || syncing}><RefreshCw size={17} className={refreshing ? "spin" : ""} /></IconButton><IconButton label={`Switch to ${theme === "light" ? "dark" : "light"} mode`} onClick={() => setTheme(theme === "light" ? "dark" : "light")}>{theme === "light" ? <Moon size={17} /> : <Sun size={17} />}</IconButton><Button size="sm" className="topbar-sale" onClick={() => setEditor({ resource: "sales" })}><Plus size={16} />New sale</Button></div></header>
      {(!online || outbox.length > 0 || syncing) && <div className={`sync-banner ${online ? "queued" : "offline"}`}><span>{online ? <Database size={16} /> : <CloudOff size={16} />}</span><p><strong>{syncing ? "Syncing offline changes…" : !online ? "You're working offline" : `${outbox.length} ${outbox.length === 1 ? "change" : "changes"} waiting to sync`}</strong>{!online ? "View cached records and keep working. New changes are saved on this device." : "Your device snapshot is safe. Retry when your connection is stable."}</p>{online && !syncing && <button onClick={() => { void syncOutbox(); }}>Sync now <RefreshCw size={13} /></button>}{syncing && <LoaderCircle size={16} className="spin" />}</div>}
      <main className="app-main" key={view}>
        {view === "dashboard" && <DashboardView data={data} user={user} onNavigate={navigate} onNewSale={() => setEditor({ resource: "sales" })} />}
        {view === "sales" && <SalesView {...common} />}
        {view === "customers" && <CustomersView {...common} />}
        {view === "services" && <ServicesView {...common} onToggle={(service) => { void mutate("services", "PATCH", { active: !service.active }, service.id); }} />}
        {view === "expenses" && <ExpensesView {...common} />}
        {view === "reports" && <ReportsView data={data} salonName={user.salonName} />}
        {view === "target-logs" && <TargetsView data={data} salonName={user.salonName} onAddTarget={() => setEditor({ resource: "targets" })} onEditTarget={(target) => setEditor({ resource: "targets", record: target })} onDeleteTarget={(target) => setDeleting({ resource: "targets", record: target })} onSaveLog={(values, id) => mutate("target-logs", id ? "PATCH" : "POST", values, id)} onDeleteLog={async (log) => (await mutate("target-logs", "DELETE", {}, log.id)).ok} />}
        {view === "settings" && <SettingsView data={data} user={user} theme={theme} onTheme={setTheme} onUser={(updated) => { setUser(updated); localStorage.setItem(USER_KEY, JSON.stringify(updated)); }} onExport={() => { void exportBackup(); }} onNotify={notify} />}
      </main>
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">{navigation.slice(0, 3).map((item) => { const Icon = item.icon; return <button key={item.id} className={view === item.id ? "active" : ""} onClick={() => navigate(item.id)}><Icon size={19} /><span>{item.id === "dashboard" ? "Home" : item.id === "sales" ? "Sales" : "Customers"}</span></button>; })}<button className={view === "target-logs" ? "active" : ""} onClick={() => navigate("target-logs")}><TargetIcon size={19} /><span>Targets</span></button><button onClick={() => setMenuOpen(true)}><Menu size={19} /><span>More</span></button></nav>
    </div>
    {editor && <RecordForm resource={editor.resource} record={editor.record} data={data} onClose={() => setEditor(null)} onSubmit={(values, id) => mutate(editor.resource, id ? "PATCH" : "POST", values, id)} />}
    {deleting && <ConfirmDialog title={`Delete ${recordName(deleting.record)}?`} description={deleting.resource === "customers" ? "The customer profile will be removed. Existing sales stay in your ledger as walk-in sales." : deleting.resource === "services" ? "The service will be removed from your price list. Existing sales and their amounts remain intact." : deleting.resource === "targets" ? "This target rule and every associated reserve check-in will be permanently removed." : "This record will be permanently removed from the workspace. This action cannot be undone."} loading={deleteSaving} onClose={() => setDeleting(null)} onConfirm={async () => { setDeleteSaving(true); const result = await mutate(deleting.resource, "DELETE", {}, deleting.record.id); setDeleteSaving(false); if (result.ok) setDeleting(null); }} />}
    {toast && <div className={`toast toast-${toast.tone}`} role="status"><span>{toast.tone === "success" ? <CheckCircle2 size={18} /> : toast.tone === "error" ? <CloudOff size={18} /> : <Database size={18} />}</span><p>{toast.message}</p><button onClick={() => setToast(null)} aria-label="Dismiss notification"><X size={15} /></button></div>}
  </div>;
}
