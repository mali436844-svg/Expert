"use client";

import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Banknote, CalendarDays, Check, ChevronRight, CircleAlert, Clock3, Plus, ReceiptText, Scissors, UsersRound, WalletCards, Zap } from "lucide-react";
import { Badge, Button, EmptyState, PageIntro } from "@/components/ui";
import { Bi, greeting } from "@/lib/i18n";
import { businessDate, initials, money, prettyDate, prettyTime, shiftBusinessDate } from "@/lib/format";
import type { AppData, User, ViewName } from "@/lib/types";

function RevenueChart({ data }: { data: AppData }) {
  const [days, setDays] = useState(7);
  const today = businessDate();
  const target = data.targets.filter((item) => item.active).reduce((sum, item) => sum + item.amount, 0);
  const points = useMemo(() => Array.from({ length: days }, (_, index) => {
    const date = shiftBusinessDate(today, index - days + 1);
    const value = data.sales.filter((sale) => sale.status === "completed" && businessDate(sale.soldAt) === date).reduce((sum, sale) => sum + sale.amount, 0);
    return { date, value };
  }), [data.sales, days, today]);
  const width = 760, height = 250, left = 28, right = 18, top = 24, bottom = 42;
  const max = Math.max(target, ...points.map((point) => point.value), 1000) * 1.18;
  const usable = width - left - right;
  const step = usable / days;
  const barWidth = Math.min(48, step * 0.58);
  const y = (value: number) => top + (height - top - bottom) * (1 - value / max);
  return <section className="panel chart-panel">
    <div className="panel-heading"><div><p className="eyebrow">Revenue rhythm</p><h2>Sales performance</h2></div><div className="segmented"><button className={days === 7 ? "active" : ""} onClick={() => setDays(7)}>7 days</button><button className={days === 30 ? "active" : ""} onClick={() => setDays(30)}>30 days</button></div></div>
    <div className="chart-legend"><span><i className="legend-bar" />Completed sales</span><span><i className="legend-line" />Daily reserve goal {money(target)}</span></div>
    <div className="chart-wrap"><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${days} day completed sales bar chart`}>
      {[0, .25, .5, .75, 1].map((ratio) => <g key={ratio}><line x1={left} x2={width - right} y1={y(max * ratio)} y2={y(max * ratio)} className="chart-grid" /><text x={left} y={y(max * ratio) - 6} className="chart-y-label">{ratio === 0 ? "" : money(max * ratio, true).replace("PKR ", "")}</text></g>)}
      {target > 0 && <g><line x1={left} x2={width - right} y1={y(target)} y2={y(target)} className="chart-target" /><text x={width - right} y={y(target) - 7} textAnchor="end" className="chart-target-label">RESERVE GOAL</text></g>}
      {points.map((point, index) => {
        const x = left + step * index + (step - barWidth) / 2;
        const barY = y(point.value);
        const isToday = point.date === today;
        return <g key={point.date} className="chart-column"><title>{prettyDate(`${point.date}T12:00:00Z`, { year: "numeric" })}: {money(point.value)}</title><rect x={x} y={point.value ? barY : y(0) - 2} width={barWidth} height={point.value ? Math.max(3, y(0) - barY) : 2} rx={Math.min(8, barWidth / 3)} className={isToday ? "bar-today" : "bar-normal"} /><rect x={left + step * index} y={top} width={step} height={height - top - bottom} fill="transparent" />{(days === 7 || index % 5 === 0 || isToday) && <text x={x + barWidth / 2} y={height - 15} textAnchor="middle" className={isToday ? "chart-x-label today" : "chart-x-label"}>{new Intl.DateTimeFormat("en-PK", { day: "numeric", month: days === 7 ? undefined : "short", weekday: days === 7 ? "short" : undefined, timeZone: "UTC" }).format(new Date(`${point.date}T12:00:00Z`))}</text>}</g>;
      })}
    </svg></div>
    <div className="chart-summary"><span>Period total <strong>{money(points.reduce((sum, point) => sum + point.value, 0))}</strong></span><span>Daily average <strong>{money(points.reduce((sum, point) => sum + point.value, 0) / days)}</strong></span><span>Best day <strong>{money(Math.max(...points.map((point) => point.value)))}</strong></span></div>
  </section>;
}

export function DashboardView({ data, user, onNavigate, onNewSale }: { data: AppData; user: User; onNavigate: (view: ViewName) => void; onNewSale: () => void }) {
  const today = businessDate();
  const todaySales = data.sales.filter((sale) => businessDate(sale.soldAt) === today);
  const completedToday = todaySales.filter((sale) => sale.status === "completed");
  const revenue = completedToday.reduce((sum, sale) => sum + sale.amount, 0);
  const pending = todaySales.filter((sale) => sale.status === "pending").reduce((sum, sale) => sum + sale.amount, 0);
  const expenses = data.expenses.filter((expense) => businessDate(expense.incurredAt) === today).reduce((sum, item) => sum + item.amount, 0);
  const activeTargets = data.targets.filter((target) => target.active);
  const targetTotal = activeTargets.reduce((sum, target) => sum + target.amount, 0);
  const reserved = data.targetLogs.filter((log) => log.businessDate === today && log.status !== "skipped").reduce((sum, log) => sum + log.amountReserved, 0);
  const available = revenue - expenses - targetTotal;
  const hour = Number(new Intl.DateTimeFormat("en-PK", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Karachi" }).format(new Date()));
  const hello = greeting(hour);
  const recent = data.sales.slice(0, 6);
  const customerMap = useMemo(() => new Map(data.customers.map((item) => [item.id, item])), [data.customers]);
  const serviceMap = useMemo(() => new Map(data.services.map((item) => [item.id, item])), [data.services]);
  const serviceRanks = useMemo(() => {
    const weekStart = shiftBusinessDate(today, -7);
    const stats = new Map<string, { count: number; revenue: number }>();
    for (const sale of data.sales) {
      if (sale.status !== "completed" || !sale.serviceId || businessDate(sale.soldAt) <= weekStart) continue;
      const entry = stats.get(sale.serviceId) ?? { count: 0, revenue: 0 };
      entry.count += 1;
      entry.revenue += sale.amount;
      stats.set(sale.serviceId, entry);
    }
    return data.services.map((service) => {
      const entry = stats.get(service.id) ?? { count: 0, revenue: 0 };
      return { ...service, count: entry.count, revenue: entry.revenue };
    }).sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  }, [data.sales, data.services, today]);
  const topService = serviceRanks[0];
  const payments = ["cash", "easypaisa", "jazzcash", "card"].map((method) => ({ method, amount: completedToday.filter((sale) => sale.paymentMethod === method).reduce((sum, sale) => sum + sale.amount, 0) }));

  return <div className="view-stack dashboard-view">
    <PageIntro eyebrow={<Bi en={`${prettyDate(new Date(), { weekday: "long", year: "numeric" })} · Pakistan`} ur="پاکستان · آج کا دن" />} title={<span className="greeting-title"><Bi en={`${hello.en}, Ali Shan.`} ur={`${hello.ur}، علی شان۔`} /></span>} description={<span className="greeting-copy"><Bi en="Here is what is happening across your chairs and cash drawer today." ur="آج آپ کی کرسیوں اور نقدی کا حال یہ ہے۔" /><span className="credit-line">Developed By <strong>Ali Raza</strong> <span className="urdu" dir="rtl" lang="ur">تیار کردہ: علی رضا</span></span></span>} actions={<Button onClick={onNewSale}><Plus size={17} /><Bi en="New sale" ur="نئی فروخت" /></Button>} />
    <section className="metrics-grid stagger-group">
      <article className="metric-card metric-featured"><div className="metric-top"><span>Today&apos;s completed sales</span><span className="metric-icon"><Banknote size={19} /></span></div><strong>{money(revenue)}</strong><div className="metric-foot"><span><ArrowUpRight size={14} />{completedToday.length} completed visits</span><small>{pending ? `${money(pending)} pending` : "No pending sales"}</small></div><div className="metric-watermark">AJ</div></article>
      <article className="metric-card"><div className="metric-top"><span>Projected take-home</span><span className="metric-icon soft"><WalletCards size={18} /></span></div><strong className={available < 0 ? "negative" : ""}>{money(available)}</strong><div className="metric-foot"><span>After {money(expenses)} expenses</span><small>& {money(targetTotal)} reserves</small></div></article>
      <article className="metric-card"><div className="metric-top"><span>Reserved today</span><span className="metric-icon soft"><Zap size={18} /></span></div><strong>{money(reserved)}</strong><div className="metric-progress"><span style={{ width: `${Math.min(100, targetTotal ? reserved / targetTotal * 100 : 0)}%` }} /></div><div className="metric-foot"><span>{targetTotal ? Math.round(reserved / targetTotal * 100) : 0}% of daily goal</span><small>{money(Math.max(0, targetTotal - reserved))} left</small></div></article>
      <article className="metric-card"><div className="metric-top"><span>Customer directory</span><span className="metric-icon soft"><UsersRound size={18} /></span></div><strong>{data.customers.length}<small className="metric-unit"> people</small></strong><div className="metric-foot"><span>{data.customers.filter((customer) => businessDate(customer.createdAt) === today).length} added today</span><button onClick={() => onNavigate("customers")}>View directory <ChevronRight size={13} /></button></div></article>
    </section>
    <div className="dashboard-main-grid">
      <RevenueChart data={data} />
      <section className="panel target-panel">
        <div className="panel-heading"><div><p className="eyebrow">Non-negotiables</p><h2>Daily reserves</h2></div><button className="text-button" onClick={() => onNavigate("target-logs")}>Manage <ArrowRight size={14} /></button></div>
        <p className="panel-subcopy">Protect the shop before counting personal profit.</p>
        <div className="target-list">{activeTargets.map((target) => {
          const log = data.targetLogs.find((item) => item.targetId === target.id && item.businessDate === today);
          const amount = log?.status === "skipped" ? 0 : log?.amountReserved ?? 0;
          const percent = Math.min(100, target.amount ? amount / target.amount * 100 : 0);
          return <article className="target-mini" key={target.id}><div className="target-mini-top"><span className={`target-symbol ${target.kind}`} >{target.kind === "electricity" ? <Zap size={17} /> : <ReceiptText size={17} />}</span><div><strong><Bi en={target.kind === "shop" ? "Daily shop charges" : target.kind === "electricity" ? "Daily electricity charges" : target.label} ur={target.kind === "shop" ? "روزانہ دکان کے چارجز" : target.kind === "electricity" ? "روزانہ بجلی کے چارجز" : target.label} /></strong><small><Bi en={`${money(target.amount)} daily`} ur={target.kind === "shop" ? "روزانہ 1,200 روپے" : target.kind === "electricity" ? "روزانہ 300 روپے" : money(target.amount)} /></small></div><span>{money(target.amount)}</span></div><div className="target-progress"><span style={{ width: `${percent}%` }} /></div><div className="target-mini-foot"><span className={percent >= 100 ? "done" : ""}>{percent >= 100 ? <Check size={13} /> : <Clock3 size={13} />}{log ? `${log.status} · ${money(amount)}` : "Not recorded yet"}</span><button onClick={() => onNavigate("target-logs")}>{log ? "Review" : "Record"}<ChevronRight size={13} /></button></div></article>;
        })}</div>
        <div className="owner-note"><CircleAlert size={17} /><p><strong>Owner reminder</strong>{activeTargets[0]?.conditionText ?? "Add a daily target to start tracking reserves."}</p></div>
      </section>
    </div>
    <div className="dashboard-lower-grid">
      <section className="panel recent-panel"><div className="panel-heading"><div><p className="eyebrow">Live ledger</p><h2>Recent sales</h2></div><button className="text-button" onClick={() => onNavigate("sales")}>All sales <ArrowRight size={14} /></button></div>
        {recent.length ? <div className="recent-list">{recent.map((sale) => {
          const customer = sale.customerId ? customerMap.get(sale.customerId) : undefined;
          const service = sale.serviceId ? serviceMap.get(sale.serviceId) : undefined;
          return <div className="recent-row" key={sale.id}><span className="customer-avatar">{customer ? initials(customer.name) : <Scissors size={16} />}</span><div className="recent-person"><strong>{customer?.name ?? "Walk-in customer"}</strong><span>{service?.name ?? "Service removed"} · {sale.invoiceNo}</span></div><div className="recent-time"><strong>{prettyTime(sale.soldAt)}</strong><span>{prettyDate(sale.soldAt)}</span></div><Badge tone={sale.status === "completed" ? "success" : sale.status === "pending" ? "warning" : "danger"}>{sale.status}</Badge><strong className="recent-amount">{money(sale.amount)}</strong></div>;
        })}</div> : <EmptyState title="No sales yet" description="Add your first sale to start the live ledger." actionLabel="New sale" onAction={onNewSale} />}
      </section>
      <section className="panel service-rank-panel"><div className="panel-heading"><div><p className="eyebrow">Last 7 days</p><h2>Top services</h2></div><Scissors size={18} /></div><div className="rank-list">{serviceRanks.map((service, index) => <div key={service.id} className="rank-row"><span className="rank-number">0{index + 1}</span><div><strong>{service.name}</strong><span>{service.count} completed · {service.durationMinutes} min</span></div><strong>{money(service.revenue)}</strong></div>)}</div>{topService && <div className="rank-insight"><ArrowUpRight size={16} /><span><strong>{topService.name}</strong> leads this week with {money(topService.revenue)} in completed sales.</span></div>}</section>
    </div>
    <section className="panel closing-panel"><div><p className="eyebrow">Close-out brief</p><h2>Three things to know tonight</h2></div><div className="closing-grid"><div><span>01</span><p><strong>{pending ? `${money(pending)} still pending` : "No collections outstanding"}</strong>{pending ? "Follow up before treating pending invoices as income." : "Every completed sale has been recorded as paid."}</p></div><div><span>02</span><p><strong>{reserved >= targetTotal ? "Daily reserves are covered" : `${money(targetTotal - reserved)} reserve remains`}</strong>{reserved >= targetTotal ? "Both rules have been acknowledged in today's log." : "Separate the remaining amount before taking cash home."}</p></div><div><span>03</span><p><strong>Today’s payment mix</strong>{payments.filter((item) => item.amount > 0).map((item) => `${item.method} ${money(item.amount)}`).join(" · ") || "No completed payments yet."}</p></div></div><button className="closing-action" onClick={() => onNavigate("target-logs")}>Open close-out checklist <ArrowRight size={16} /></button></section>
  </div>;
}
