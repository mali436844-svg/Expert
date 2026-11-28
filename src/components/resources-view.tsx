"use client";

import { useMemo, useState } from "react";
import { ArrowDownToLine, ArrowLeft, ArrowRight, CalendarDays, Clock3, Edit3, MoreHorizontal, Phone, Plus, ReceiptText, Scissors, Trash2, UserRound, UsersRound, WalletCards } from "lucide-react";
import { Badge, Button, EmptyState, IconButton, PageIntro, SearchBox } from "@/components/ui";
import { DownloadLink } from "@/components/download-link";
import { Bi } from "@/lib/i18n";
import { businessDate, initials, money, prettyDate, prettyTime, shiftBusinessDate } from "@/lib/format";
import type { AppData, Customer, Expense, ResourceName, Sale, Service, Target } from "@/lib/types";

type Editable = Customer | Service | Sale | Expense | Target;
type CommonProps = {
  data: AppData;
  salonName?: string;
  onAdd: (resource: ResourceName) => void;
  onEdit: (resource: ResourceName, record: Editable) => void;
  onDelete: (resource: ResourceName, record: Editable) => void;
};

function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return <div className="row-actions"><IconButton label="Edit record" onClick={onEdit}><Edit3 size={16} /></IconButton><IconButton label="Delete record" className="delete-action" onClick={onDelete}><Trash2 size={16} /></IconButton></div>;
}

export function SalesView({ data, salonName, onAdd, onEdit, onDelete }: CommonProps) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [method, setMethod] = useState("all");
  const [period, setPeriod] = useState("all");
  const [page, setPage] = useState(1);
  const today = businessDate();
  const customerMap = useMemo(() => new Map(data.customers.map((item) => [item.id, item])), [data.customers]);
  const serviceMap = useMemo(() => new Map(data.services.map((item) => [item.id, item])), [data.services]);
  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    const weekStart = shiftBusinessDate(today, -7);
    return data.sales.filter((sale) => {
      const customer = sale.customerId ? customerMap.get(sale.customerId) : undefined;
      const service = sale.serviceId ? serviceMap.get(sale.serviceId) : undefined;
      const haystack = `${sale.invoiceNo} ${customer?.name ?? "walk-in"} ${service?.name ?? ""} ${sale.notes ?? ""}`.toLowerCase();
      const date = businessDate(sale.soldAt);
      return haystack.includes(q) && (status === "all" || sale.status === status) && (method === "all" || sale.paymentMethod === method) && (period === "all" || period === "today" && date === today || period === "week" && date > weekStart);
    });
  }, [data.sales, customerMap, serviceMap, query, status, method, period, today]);
  const perPage = 12;
  const pages = Math.max(1, Math.ceil(filtered.length / perPage));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * perPage, currentPage * perPage);
  const completed = filtered.filter((sale) => sale.status === "completed");
  const reset = () => { setQuery(""); setStatus("all"); setMethod("all"); setPeriod("all"); setPage(1); };
  return <div className="view-stack">
    <PageIntro eyebrow="Income & invoices" title="Sales ledger" description="Record every chair, track collections, and keep a clean invoice history." actions={<><DownloadLink type="sales" data={data} salonName={salonName} variant="secondary"><ArrowDownToLine size={16} /><Bi en="Download CSV" ur="سی ایس وی ڈاؤن لوڈ" /></DownloadLink><Button onClick={() => onAdd("sales")}><Plus size={17} />New sale</Button></>} />
    <div className="compact-stats"><div><span>Filtered records</span><strong>{filtered.length}</strong></div><div><span>Completed revenue</span><strong>{money(completed.reduce((sum, sale) => sum + sale.amount, 0))}</strong></div><div><span>Pending collection</span><strong>{money(filtered.filter((s) => s.status === "pending").reduce((sum, s) => sum + s.amount, 0))}</strong></div><div><span>Average paid ticket</span><strong>{money(completed.length ? completed.reduce((sum, sale) => sum + sale.amount, 0) / completed.length : 0)}</strong></div></div>
    <section className="panel table-panel">
      <div className="table-toolbar"><SearchBox value={query} onChange={(value) => { setQuery(value); setPage(1); }} placeholder="Search invoice, customer or service" /><div className="filter-group"><select value={period} onChange={(e) => { setPeriod(e.target.value); setPage(1); }} aria-label="Filter by date"><option value="all">All dates</option><option value="today">Today</option><option value="week">Last 7 days</option></select><select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status"><option value="all">All statuses</option><option value="completed">Completed</option><option value="pending">Pending</option><option value="cancelled">Cancelled</option></select><select value={method} onChange={(e) => { setMethod(e.target.value); setPage(1); }} aria-label="Filter by payment method"><option value="all">All payments</option><option value="cash">Cash</option><option value="easypaisa">EasyPaisa</option><option value="jazzcash">JazzCash</option><option value="card">Card</option></select></div></div>
      {visible.length ? <><div className="responsive-table"><table><thead><tr><th>Invoice / date</th><th>Customer</th><th>Service</th><th>Payment</th><th>Status</th><th className="align-right">Amount</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{visible.map((sale) => {
        const customer = sale.customerId ? customerMap.get(sale.customerId) : undefined;
        const service = sale.serviceId ? serviceMap.get(sale.serviceId) : undefined;
        return <tr key={sale.id}><td data-label="Invoice"><strong>{sale.invoiceNo}</strong><span>{prettyDate(sale.soldAt, { year: "numeric" })} · {prettyTime(sale.soldAt)}</span></td><td data-label="Customer"><strong>{customer?.name ?? "Walk-in customer"}</strong><span>{customer?.phone ?? "No customer profile"}</span></td><td data-label="Service"><strong>{service?.name ?? "Service removed"}</strong><span>{service?.category ?? sale.notes ?? "Historical sale"}</span></td><td data-label="Payment"><span className="payment-method">{sale.paymentMethod}</span></td><td data-label="Status"><Badge tone={sale.status === "completed" ? "success" : sale.status === "pending" ? "warning" : "danger"}>{sale.status}</Badge></td><td data-label="Amount" className="align-right amount-cell">{money(sale.amount)}</td><td><RowActions onEdit={() => onEdit("sales", sale)} onDelete={() => onDelete("sales", sale)} /></td></tr>;
      })}</tbody></table></div><div className="table-footer"><span>Showing {(currentPage - 1) * perPage + 1}–{Math.min(currentPage * perPage, filtered.length)} of {filtered.length}</span><div><IconButton label="Previous page" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}><ArrowLeft size={16} /></IconButton><span>Page {currentPage} / {pages}</span><IconButton label="Next page" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}><ArrowRight size={16} /></IconButton></div></div></> : <EmptyState filtered={Boolean(query || status !== "all" || method !== "all" || period !== "all")} title={query || status !== "all" || method !== "all" || period !== "all" ? "No matching sales" : "Your sales ledger is empty"} description={query || status !== "all" || method !== "all" || period !== "all" ? "Try clearing a filter or searching for another invoice." : "Record a sale to begin tracking income and customer visits."} actionLabel={query || status !== "all" || method !== "all" || period !== "all" ? "Clear filters" : "Record first sale"} onAction={query || status !== "all" || method !== "all" || period !== "all" ? reset : () => onAdd("sales")} />}
    </section>
  </div>;
}

export function CustomersView({ data, salonName, onAdd, onEdit, onDelete }: CommonProps) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const salesByCustomer = useMemo(() => {
    const map = new Map<string, { visits: number; spent: number; lastVisit: string | null }>();
    for (const sale of data.sales) {
      if (sale.status !== "completed" || !sale.customerId) continue;
      const entry = map.get(sale.customerId) ?? { visits: 0, spent: 0, lastVisit: null };
      entry.visits += 1;
      entry.spent += sale.amount;
      if (!entry.lastVisit || sale.soldAt > entry.lastVisit) entry.lastVisit = sale.soldAt;
      map.set(sale.customerId, entry);
    }
    return map;
  }, [data.sales]);
  const customers = useMemo(() => {
    const q = query.toLowerCase();
    return data.customers.map((customer) => {
      const stats = salesByCustomer.get(customer.id) ?? { visits: 0, spent: 0, lastVisit: null };
      return { customer, ...stats };
    }).filter((item) => `${item.customer.name} ${item.customer.phone} ${item.customer.email ?? ""} ${item.customer.notes ?? ""}`.toLowerCase().includes(q)).sort((a, b) => sort === "name" ? a.customer.name.localeCompare(b.customer.name) : sort === "spend" ? b.spent - a.spent : (b.lastVisit ?? a.customer.createdAt) < (a.lastVisit ?? a.customer.createdAt) ? -1 : 1);
  }, [data.customers, salesByCustomer, query, sort]);
  return <div className="view-stack"><PageIntro eyebrow="Relationships, not just receipts" title="Customer directory" description="Remember preferences, visit history and lifetime value for every regular." actions={<><DownloadLink type="customers" data={data} salonName={salonName} variant="secondary"><ArrowDownToLine size={16} /><Bi en="Download CSV" ur="سی ایس وی ڈاؤن لوڈ" /></DownloadLink><Button onClick={() => onAdd("customers")}><Plus size={17} />Add customer</Button></>} />
    <div className="compact-stats"><div><span>Total customers</span><strong>{data.customers.length}</strong></div><div><span>Returning customers</span><strong>{customers.filter((item) => item.visits > 1).length}</strong></div><div><span>Completed visits</span><strong>{customers.reduce((sum, item) => sum + item.visits, 0)}</strong></div><div><span>Directory value</span><strong>{money(customers.reduce((sum, item) => sum + item.spent, 0))}</strong></div></div>
    <section className="panel table-panel"><div className="table-toolbar"><SearchBox value={query} onChange={setQuery} placeholder="Search name, phone or notes" /><select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort customers"><option value="recent">Most recent visit</option><option value="name">Name A–Z</option><option value="spend">Highest lifetime value</option></select></div>
      {customers.length ? <div className="responsive-table"><table><thead><tr><th>Customer</th><th>Contact</th><th>Preference</th><th>Visits</th><th>Last visit</th><th className="align-right">Lifetime value</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{customers.map(({ customer, visits, spent, lastVisit }) => <tr key={customer.id}><td data-label="Customer"><div className="person-cell"><span className="customer-avatar">{initials(customer.name)}</span><div><strong>{customer.name}</strong><span>{customer.notes ?? "No customer notes yet"}</span></div></div></td><td data-label="Contact"><a href={`tel:${customer.phone.replace(/[^\d+]/g, "")}`} className="phone-link"><Phone size={13} />{customer.phone}</a><span>{customer.email ?? "No email added"}</span></td><td data-label="Preference"><strong>{customer.preferredService ?? "Not set"}</strong></td><td data-label="Visits"><strong>{visits}</strong><span>completed</span></td><td data-label="Last visit"><strong>{lastVisit ? prettyDate(lastVisit, { year: "numeric" }) : "No visit yet"}</strong></td><td data-label="Lifetime value" className="align-right amount-cell">{money(spent)}</td><td><RowActions onEdit={() => onEdit("customers", customer)} onDelete={() => onDelete("customers", customer)} /></td></tr>)}</tbody></table></div> : <EmptyState filtered={Boolean(query)} title={query ? "No customers match" : "No customers yet"} description={query ? "Try a different name, phone number or note." : "Add your regulars to keep their preferences and visit history together."} actionLabel={query ? "Clear search" : "Add first customer"} onAction={query ? () => setQuery("") : () => onAdd("customers")} />}
    </section>
  </div>;
}

export function ServicesView({ data, onAdd, onEdit, onDelete, onToggle }: CommonProps & { onToggle: (service: Service) => void }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const categories = useMemo(() => Array.from(new Set(data.services.map((service) => service.category))).sort(), [data.services]);
  const salesByService = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const sale of data.sales) {
      if (sale.status !== "completed" || !sale.serviceId) continue;
      const entry = map.get(sale.serviceId) ?? { count: 0, total: 0 };
      entry.count += 1;
      entry.total += sale.amount;
      map.set(sale.serviceId, entry);
    }
    return map;
  }, [data.sales]);
  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return data.services.filter((service) => `${service.name} ${service.description}`.toLowerCase().includes(q) && (category === "all" || category === "active" && service.active || category === "inactive" && !service.active || service.category === category));
  }, [data.services, query, category]);
  return <div className="view-stack"><PageIntro eyebrow="Your craft, clearly priced" title="Services & price list" description="Keep your menu, timings and chair revenue accurate and easy to use." actions={<Button onClick={() => onAdd("services")}><Plus size={17} />Add service</Button>} />
    <div className="service-toolbar"><SearchBox value={query} onChange={setQuery} placeholder="Search your price list" /><div className="category-pills"><button className={category === "all" ? "active" : ""} onClick={() => setCategory("all")}>All <span>{data.services.length}</span></button>{categories.map((item) => <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item}</button>)}<button className={category === "active" ? "active" : ""} onClick={() => setCategory("active")}>Active</button><button className={category === "inactive" ? "active" : ""} onClick={() => setCategory("inactive")}>Inactive</button></div></div>
    {filtered.length ? <div className="service-grid">{filtered.map((service, index) => {
      const stats = salesByService.get(service.id) ?? { count: 0, total: 0 };
      return <article className={`service-card ${!service.active ? "service-inactive" : ""}`} key={service.id} style={{ "--delay": `${index * 45}ms` } as React.CSSProperties}><div className="service-card-top"><span className="service-index">{String(index + 1).padStart(2, "0")}</span><Badge tone={service.active ? "success" : "neutral"}>{service.active ? "Active" : "Inactive"}</Badge><div className="row-actions"><IconButton label="Edit service" onClick={() => onEdit("services", service)}><Edit3 size={16} /></IconButton><IconButton label="Delete service" className="delete-action" onClick={() => onDelete("services", service)}><Trash2 size={16} /></IconButton></div></div><p className="eyebrow">{service.category}</p><h2>{service.name}</h2><p className="service-description">{service.description ?? "No service description added."}</p><div className="service-price"><strong>{money(service.price)}</strong><span><Clock3 size={14} />{service.durationMinutes} minutes</span></div><div className="service-stats"><span><strong>{stats.count}</strong> completed</span><span><strong>{money(stats.total)}</strong> all-time</span></div><label className="service-toggle"><span>{service.active ? "Available for new sales" : "Hidden from new sales"}</span><input type="checkbox" checked={service.active} onChange={() => onToggle(service)} /><i /></label></article>;
    })}</div> : <div className="panel"><EmptyState filtered={Boolean(query || category !== "all")} title="No services found" description="Adjust your filters or add a new item to the salon price list." actionLabel={query || category !== "all" ? "Clear filters" : "Add service"} onAction={query || category !== "all" ? () => { setQuery(""); setCategory("all"); } : () => onAdd("services")} /></div>}
  </div>;
}

export function ExpensesView({ data, salonName, onAdd, onEdit, onDelete }: CommonProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [period, setPeriod] = useState("all");
  const today = businessDate();
  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    const weekStart = shiftBusinessDate(today, -7);
    return data.expenses.filter((expense) => {
      const date = businessDate(expense.incurredAt);
      return `${expense.title} ${expense.notes ?? ""}`.toLowerCase().includes(q) && (category === "all" || expense.category === category) && (period === "all" || period === "today" && date === today || period === "week" && date > weekStart);
    });
  }, [data.expenses, query, category, period, today]);
  const total = filtered.reduce((sum, expense) => sum + expense.amount, 0);
  const categories = useMemo(() => Array.from(new Set(data.expenses.map((expense) => expense.category))).sort(), [data.expenses]);
  const clear = () => { setQuery(""); setCategory("all"); setPeriod("all"); };
  return <div className="view-stack"><PageIntro eyebrow="Know where every rupee goes" title="Shop expenses" description="Separate supplies, repairs and running costs from your actual earnings." actions={<><DownloadLink type="expenses" data={data} salonName={salonName} variant="secondary"><ArrowDownToLine size={16} /><Bi en="Download CSV" ur="سی ایس وی ڈاؤن لوڈ" /></DownloadLink><Button onClick={() => onAdd("expenses")}><Plus size={17} />Add expense</Button></>} />
    <section className="expense-banner"><div><span>Visible expense total</span><strong>{money(total)}</strong><p>{filtered.length} entries match your current filters.</p></div><WalletCards size={54} strokeWidth={1} /><div className="expense-banner-note"><ReceiptText size={17} /><span>Daily electricity and shop reserves are tracked separately under Targets, so they are never double-counted as expenses.</span></div></section>
    <section className="panel table-panel"><div className="table-toolbar"><SearchBox value={query} onChange={setQuery} placeholder="Search expenses or notes" /><div className="filter-group"><select value={period} onChange={(e) => setPeriod(e.target.value)}><option value="all">All dates</option><option value="today">Today</option><option value="week">Last 7 days</option></select><select value={category} onChange={(e) => setCategory(e.target.value)}><option value="all">All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></div></div>
      {filtered.length ? <div className="responsive-table"><table><thead><tr><th>Expense</th><th>Category</th><th>Date</th><th>Notes</th><th className="align-right">Amount</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{filtered.map((expense) => <tr key={expense.id}><td data-label="Expense"><strong>{expense.title}</strong></td><td data-label="Category"><Badge tone="blue">{expense.category}</Badge></td><td data-label="Date"><strong>{prettyDate(expense.incurredAt, { year: "numeric" })}</strong><span>{prettyTime(expense.incurredAt)}</span></td><td data-label="Notes"><span className="notes-cell">{expense.notes ?? "No notes"}</span></td><td data-label="Amount" className="align-right amount-cell">{money(expense.amount)}</td><td><RowActions onEdit={() => onEdit("expenses", expense)} onDelete={() => onDelete("expenses", expense)} /></td></tr>)}</tbody></table></div> : <EmptyState filtered={Boolean(query || category !== "all" || period !== "all")} title="No expenses found" description="Adjust your filters, or record a shop cost to start tracking it." actionLabel={query || category !== "all" || period !== "all" ? "Clear filters" : "Add expense"} onAction={query || category !== "all" || period !== "all" ? clear : () => onAdd("expenses")} />}
    </section>
  </div>;
}
