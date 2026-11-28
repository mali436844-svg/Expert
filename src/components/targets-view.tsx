"use client";

import { useState, type FormEvent } from "react";
import { ArrowDownToLine, BellRing, Check, CheckCircle2, ChevronRight, CircleAlert, Clock3, Edit3, History, Plus, ReceiptText, ShieldCheck, Trash2, Zap } from "lucide-react";
import { DownloadLink } from "@/components/download-link";
import { Badge, Button, ConfirmDialog, EmptyState, Field, IconButton, Modal, PageIntro } from "@/components/ui";
import { Bi } from "@/lib/i18n";
import { businessDate, money, prettyDate, shiftBusinessDate } from "@/lib/format";
import type { AppData, Target, TargetLog } from "@/lib/types";

function TargetLogForm({ target, log, initialDate, onClose, onSave }: { target: Target; log?: TargetLog; initialDate?: string; onClose: () => void; onSave: (values: Record<string, unknown>, id?: string) => Promise<{ ok: boolean; error?: string }> }) {
  const [businessDay, setBusinessDay] = useState(log?.businessDate ?? initialDate ?? businessDate());
  const [amount, setAmount] = useState(String(log?.amountReserved ?? target.amount));
  const [status, setStatus] = useState(log?.status ?? "reserved");
  const [note, setNote] = useState(log?.note ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError("");
    const result = await onSave({ id: log?.id ?? crypto.randomUUID(), targetId: target.id, businessDate: businessDay, amountReserved: status === "skipped" ? 0 : Number(amount), status, note }, log?.id);
    setSaving(false);
    if (result.ok) onClose();
    else setError(result.error || "The check-in could not be saved.");
  }
  return <Modal title={log ? "Edit reserve check-in" : "Record daily reserve"} eyebrow={target.label} onClose={onClose}>
    <div className="condition-callout"><ShieldCheck size={19} /><p>{target.conditionText}</p></div>
    <form className="record-form" onSubmit={submit}>
      <Field label="Business date"><input type="date" value={businessDay} max={businessDate()} onChange={(e) => setBusinessDay(e.target.value)} required /></Field>
      <Field label="Status"><select value={status} onChange={(e) => { setStatus(e.target.value); if (e.target.value === "reserved") setAmount(String(target.amount)); }}><option value="reserved">Fully reserved</option><option value="partial">Partially reserved</option><option value="skipped">Skipped / not met</option></select></Field>
      {status !== "skipped" && <Field label={`Cash reserved (target ${money(target.amount)})`} full><input type="number" min="0" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} required autoFocus /></Field>}
      <Field label="Owner note" hint="Shortfall, envelope, or carry-forward detail" full><textarea rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder={status === "partial" ? "How much is being carried forward?" : "Cash separated at closing."} /></Field>
      {status !== "skipped" && Number(amount) < target.amount && <div className="inline-warning field-full"><CircleAlert size={16} />This is below the {money(target.amount)} target. Save it as partial to keep the shortfall visible.</div>}
      {error && <div className="form-error field-full" role="alert">{error}</div>}
      <div className="form-actions field-full"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={saving}>Save check-in</Button></div>
    </form>
  </Modal>;
}

export function TargetsView({ data, salonName, onAddTarget, onEditTarget, onDeleteTarget, onSaveLog, onDeleteLog }: {
  data: AppData;
  salonName?: string;
  onAddTarget: () => void;
  onEditTarget: (target: Target) => void;
  onDeleteTarget: (target: Target) => void;
  onSaveLog: (values: Record<string, unknown>, id?: string) => Promise<{ ok: boolean; error?: string }>;
  onDeleteLog: (log: TargetLog) => Promise<boolean>;
}) {
  const [logForm, setLogForm] = useState<{ target: Target; log?: TargetLog; date?: string } | null>(null);
  const [deleteLog, setDeleteLog] = useState<TargetLog | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [historyFilter, setHistoryFilter] = useState("all");
  const today = businessDate();
  const active = data.targets.filter((target) => target.active);
  const goal = active.reduce((sum, target) => sum + target.amount, 0);
  const todayLogs = data.targetLogs.filter((log) => log.businessDate === today && active.some((target) => target.id === log.targetId));
  const reserved = todayLogs.filter((log) => log.status !== "skipped").reduce((sum, log) => sum + log.amountReserved, 0);
  const days = Array.from({ length: 7 }, (_, index) => shiftBusinessDate(today, index - 6)).reverse();
  let streak = 0;
  for (let offset = 0; offset < 60; offset += 1) {
    const date = shiftBusinessDate(today, -offset);
    const met = active.length > 0 && active.every((target) => {
      const log = data.targetLogs.find((item) => item.targetId === target.id && item.businessDate === date);
      return log?.status === "reserved" && log.amountReserved >= target.amount;
    });
    if (met) streak += 1;
    else if (offset === 0) continue;
    else break;
  }
  const logs = data.targetLogs.filter((log) => historyFilter === "all" || log.targetId === historyFilter);
  return <div className="view-stack targets-view">
    <PageIntro eyebrow="Protect the shop first" title="Daily targets & close-out" description="Simple rules to remember electricity and shop charges before counting your own profit." actions={<><DownloadLink type="targets" data={data} salonName={salonName} variant="secondary"><ArrowDownToLine size={16} /><Bi en="Download CSV" ur="سی ایس وی ڈاؤن لوڈ" /></DownloadLink><Button variant="secondary" onClick={onAddTarget}><Plus size={16} />Custom target</Button></>} />
    <section className="target-hero"><div className="target-hero-copy"><p className="eyebrow">Today&apos;s reserve position</p><h2>{money(reserved)} <span>of {money(goal)}</span></h2><p>{reserved >= goal && goal > 0 ? "All active targets are covered. You can close with confidence." : `${money(Math.max(0, goal - reserved))} still needs to be recorded before close-out.`}</p><div className="large-progress"><span style={{ width: `${Math.min(100, goal ? reserved / goal * 100 : 0)}%` }} /></div><div className="target-hero-stats"><span><strong>{active.length}</strong> active rules</span><span><strong>{streak}</strong> day full-reserve streak</span><span><strong>{todayLogs.length}</strong> check-ins today</span></div></div><div className="target-seal"><ShieldCheck size={35} /><strong>SHOP<br />FIRST</strong><span>Owner&apos;s daily rule</span></div></section>
    <div className="target-rule-grid">{data.targets.map((target) => {
      const log = data.targetLogs.find((item) => item.targetId === target.id && item.businessDate === today);
      const amount = log?.status === "skipped" ? 0 : log?.amountReserved ?? 0;
      const met = log?.status === "reserved" && amount >= target.amount;
      return <article className={`target-rule-card ${!target.active ? "inactive" : ""}`} key={target.id}><div className="target-rule-heading"><span className={`target-symbol ${target.kind}`}>{target.kind === "electricity" ? <Zap size={20} /> : <ReceiptText size={20} />}</span><div><p className="eyebrow">{target.kind === "shop" ? <Bi en="Shop charges" ur="دکان کے چارجز" /> : target.kind === "electricity" ? <Bi en="Electricity charges" ur="بجلی کے چارجز" /> : target.kind}</p><h2><Bi en={target.kind === "shop" ? "Daily shop charges" : target.kind === "electricity" ? "Daily electricity charges" : target.label} ur={target.kind === "shop" ? "روزانہ دکان کے چارجز" : target.kind === "electricity" ? "روزانہ بجلی کے چارجز" : target.label} /></h2></div><div className="row-actions"><IconButton label="Edit target" onClick={() => onEditTarget(target)}><Edit3 size={16} /></IconButton><IconButton label="Delete target" className="delete-action" onClick={() => onDeleteTarget(target)}><Trash2 size={16} /></IconButton></div></div><div className="target-rule-amount"><strong>{money(target.amount)}</strong><span>every open day</span></div><div className="condition-box"><span>OWNER CONDITION</span><p>{target.conditionText}</p></div><div className="target-rule-meta"><span><BellRing size={15} />Reminder {target.reminderTime}</span><Badge tone={target.active ? met ? "success" : "warning" : "neutral"}>{target.active ? met ? "Met today" : log ? log.status : "Due today" : "Inactive"}</Badge></div><div className="target-progress"><span style={{ width: `${Math.min(100, target.amount ? amount / target.amount * 100 : 0)}%` }} /></div><div className="target-card-footer"><span>{log ? `${money(amount)} recorded` : "No check-in recorded"}</span><Button size="sm" variant={met ? "secondary" : "primary"} onClick={() => setLogForm({ target, log })}>{log ? "Review check-in" : "Record reserve"}<ChevronRight size={14} /></Button></div></article>;
    })}</div>
    <section className="panel reserve-matrix"><div className="panel-heading"><div><p className="eyebrow">Seven-day accountability</p><h2>Reserve matrix</h2></div><History size={19} /></div><div className="matrix-scroll"><table><thead><tr><th>Business day</th>{active.map((target) => <th key={target.id}>{target.kind === "electricity" ? "Electricity" : target.kind === "shop" ? "Shop charges" : target.label}</th>)}<th>Daily position</th></tr></thead><tbody>{days.map((day) => {
      const dayLogs = active.map((target) => data.targetLogs.find((log) => log.targetId === target.id && log.businessDate === day));
      const total = dayLogs.reduce((sum, log) => sum + (log?.status === "skipped" ? 0 : log?.amountReserved ?? 0), 0);
      return <tr key={day} className={day === today ? "matrix-today" : ""}><td><strong>{prettyDate(`${day}T12:00:00Z`, { weekday: "short" })}</strong><span>{prettyDate(`${day}T12:00:00Z`, { year: "numeric" })}</span></td>{active.map((target, index) => { const log = dayLogs[index]; return <td key={target.id}>{log ? <><strong>{money(log.amountReserved)}</strong><span className={`log-status ${log.status}`}>{log.status === "reserved" ? <Check size={12} /> : <Clock3 size={12} />}{log.status}</span></> : <button className="matrix-add" onClick={() => setLogForm({ target, date: day })}>Not recorded</button>}</td>; })}<td><strong>{money(total)}</strong><span>of {money(goal)}</span></td></tr>;
    })}</tbody></table></div></section>
    <section className="panel table-panel"><div className="panel-heading log-history-heading"><div><p className="eyebrow">Audit trail</p><h2>Check-in history</h2></div><select value={historyFilter} onChange={(e) => setHistoryFilter(e.target.value)}><option value="all">All target rules</option>{data.targets.map((target) => <option value={target.id} key={target.id}>{target.label}</option>)}</select></div>
      {logs.length ? <div className="responsive-table"><table><thead><tr><th>Date</th><th>Target</th><th>Status</th><th>Owner note</th><th className="align-right">Reserved</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{logs.map((log) => { const target = data.targets.find((item) => item.id === log.targetId); return <tr key={log.id}><td data-label="Date"><strong>{prettyDate(`${log.businessDate}T12:00:00Z`, { year: "numeric" })}</strong></td><td data-label="Target"><strong>{target?.label ?? "Deleted target"}</strong><span>Reminder {target?.reminderTime ?? "—"}</span></td><td data-label="Status"><Badge tone={log.status === "reserved" ? "success" : log.status === "partial" ? "warning" : "danger"}>{log.status}</Badge></td><td data-label="Owner note"><span className="notes-cell">{log.note ?? "No note"}</span></td><td data-label="Reserved" className="align-right amount-cell">{money(log.amountReserved)}</td><td><div className="row-actions"><IconButton label="Edit check-in" disabled={!target} onClick={() => target && setLogForm({ target, log })}><Edit3 size={16} /></IconButton><IconButton label="Delete check-in" className="delete-action" onClick={() => setDeleteLog(log)}><Trash2 size={16} /></IconButton></div></td></tr>; })}</tbody></table></div> : <EmptyState title="No check-ins yet" description="Record a reserve against an active target to build your owner audit trail." />}
    </section>
    {logForm && <TargetLogForm target={logForm.target} log={logForm.log} initialDate={logForm.date} onClose={() => setLogForm(null)} onSave={onSaveLog} />}
    {deleteLog && <ConfirmDialog title="Delete this check-in?" description={`The ${prettyDate(`${deleteLog.businessDate}T12:00:00Z`, { year: "numeric" })} reserve entry and its note will be removed. Your sales records will not change.`} onClose={() => setDeleteLog(null)} loading={deleting} onConfirm={async () => { setDeleting(true); const ok = await onDeleteLog(deleteLog); setDeleting(false); if (ok) setDeleteLog(null); }} />}
  </div>;
}
