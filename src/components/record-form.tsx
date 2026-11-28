"use client";

import { useState, type FormEvent } from "react";
import { Button, Field, Modal } from "@/components/ui";
import { fromPakistanInput, inputDateTime, invoiceNumber } from "@/lib/format";
import type { AppData, Customer, Expense, ResourceName, Sale, Service, Target } from "@/lib/types";

type Editable = Customer & Service & Sale & Expense & Target;
type Values = Record<string, string | boolean>;

export function RecordForm({ resource, record, data, onClose, onSubmit }: {
  resource: ResourceName;
  record?: Customer | Service | Sale | Expense | Target;
  data: AppData;
  onClose: () => void;
  onSubmit: (values: Record<string, unknown>, id?: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const item = record as Partial<Editable> | undefined;
  const firstService = data.services.find((service) => service.active);
  const [values, setValues] = useState<Values>((): Values => {
    if (resource === "customers") return { name: item?.name ?? "", phone: item?.phone ?? "", email: item?.email ?? "", preferredService: item?.preferredService ?? "", notes: item?.notes ?? "" };
    if (resource === "services") return { name: item?.name ?? "", category: item?.category ?? "Hair", description: item?.description ?? "", price: String(item?.price ?? 500), durationMinutes: String(item?.durationMinutes ?? 30), active: item?.active ?? true };
    if (resource === "sales") return { invoiceNo: item?.invoiceNo ?? invoiceNumber(), customerId: item?.customerId ?? "", serviceId: item?.serviceId ?? firstService?.id ?? "", amount: String(item?.amount ?? firstService?.price ?? 0), paymentMethod: item?.paymentMethod ?? "cash", status: item?.status ?? "completed", soldAt: inputDateTime(item?.soldAt), notes: item?.notes ?? "" };
    if (resource === "expenses") return { title: item?.title ?? "", category: item?.category ?? "Supplies", amount: String(item?.amount ?? ""), incurredAt: inputDateTime(item?.incurredAt), notes: item?.notes ?? "" };
    return { kind: item?.kind ?? "other", label: item?.label ?? "", amount: String(item?.amount ?? ""), conditionText: item?.conditionText ?? "", reminderTime: item?.reminderTime ?? "21:30", active: item?.active ?? true };
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (key: string, value: string | boolean) => setValues((current) => ({ ...current, [key]: value }));
  const titles: Record<ResourceName, [string, string]> = {
    customers: ["Customer directory", record ? "Edit customer" : "Add a customer"],
    services: ["Price list", record ? "Edit service" : "Add a service"],
    sales: ["Sales ledger", record ? "Edit sale" : "Record a new sale"],
    expenses: ["Shop expenses", record ? "Edit expense" : "Record an expense"],
    targets: ["Owner targets", record ? "Edit target rule" : "Add a target rule"],
  };

  async function submit(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError("");
    const payload: Record<string, unknown> = { ...values, id: record?.id ?? crypto.randomUUID() };
    if (resource === "services") { payload.price = Number(values.price); payload.durationMinutes = Number(values.durationMinutes); }
    if (resource === "sales") { payload.amount = Number(values.amount); payload.soldAt = fromPakistanInput(String(values.soldAt)); payload.customerId = values.customerId || null; payload.serviceId = values.serviceId || null; }
    if (resource === "expenses") { payload.amount = Number(values.amount); payload.incurredAt = fromPakistanInput(String(values.incurredAt)); }
    if (resource === "targets") payload.amount = Number(values.amount);
    const result = await onSubmit(payload, record?.id);
    setSaving(false);
    if (result.ok) onClose();
    else setError(result.error || "The record could not be saved.");
  }

  return <Modal title={titles[resource][1]} eyebrow={titles[resource][0]} onClose={onClose} wide={resource === "sales" || resource === "targets"}>
    <form onSubmit={submit} className="record-form">
      {resource === "customers" && <>
        <Field label="Full name"><input value={String(values.name)} onChange={(e) => set("name", e.target.value)} required maxLength={100} placeholder="e.g. Ahmed Raza" autoFocus /></Field>
        <Field label="Phone number"><input value={String(values.phone)} onChange={(e) => set("phone", e.target.value)} required maxLength={40} placeholder="03XX XXX XXXX" inputMode="tel" /></Field>
        <Field label="Email" hint="Optional"><input type="email" value={String(values.email)} onChange={(e) => set("email", e.target.value)} placeholder="customer@example.com" /></Field>
        <Field label="Preferred service"><input value={String(values.preferredService)} onChange={(e) => set("preferredService", e.target.value)} list="service-names" placeholder="Signature Haircut" /><datalist id="service-names">{data.services.map((service) => <option key={service.id} value={service.name} />)}</datalist></Field>
        <Field label="Customer notes" hint="Preferences, sensitivities, reminders" full><textarea value={String(values.notes)} onChange={(e) => set("notes", e.target.value)} rows={4} maxLength={1000} placeholder="What should you remember before their next visit?" /></Field>
      </>}
      {resource === "services" && <>
        <Field label="Service name"><input value={String(values.name)} onChange={(e) => set("name", e.target.value)} required placeholder="e.g. Signature Haircut" autoFocus /></Field>
        <Field label="Category"><select value={String(values.category)} onChange={(e) => set("category", e.target.value)}>{["Hair", "Beard", "Skin", "Wellness", "Packages", "Other"].map((item) => <option key={item}>{item}</option>)}</select></Field>
        <Field label="Price (PKR)"><input type="number" min="0" step="1" value={String(values.price)} onChange={(e) => set("price", e.target.value)} required /></Field>
        <Field label="Duration (minutes)"><input type="number" min="5" max="480" step="5" value={String(values.durationMinutes)} onChange={(e) => set("durationMinutes", e.target.value)} required /></Field>
        <Field label="Description" full><textarea value={String(values.description)} onChange={(e) => set("description", e.target.value)} rows={3} placeholder="What is included in this service?" /></Field>
        <label className="toggle-row field-full"><span><strong>Available for new sales</strong><small>Inactive services remain on old invoices.</small></span><input type="checkbox" checked={Boolean(values.active)} onChange={(e) => set("active", e.target.checked)} /><i /></label>
      </>}
      {resource === "sales" && <>
        <Field label="Invoice number"><input value={String(values.invoiceNo)} onChange={(e) => set("invoiceNo", e.target.value)} required /></Field>
        <Field label="Date & time" hint="Pakistan time"><input type="datetime-local" value={String(values.soldAt)} onChange={(e) => set("soldAt", e.target.value)} required /></Field>
        <Field label="Customer"><select value={String(values.customerId)} onChange={(e) => set("customerId", e.target.value)}><option value="">Walk-in customer</option>{data.customers.slice().sort((a, b) => a.name.localeCompare(b.name)).map((customer) => <option value={customer.id} key={customer.id}>{customer.name} · {customer.phone}</option>)}</select></Field>
        <Field label="Service"><select value={String(values.serviceId)} onChange={(e) => { const service = data.services.find((item) => item.id === e.target.value); setValues((current) => ({ ...current, serviceId: e.target.value, amount: String(service?.price ?? current.amount) })); }} required><option value="" disabled>Select a service</option>{data.services.map((service) => <option value={service.id} key={service.id} disabled={!service.active && service.id !== values.serviceId}>{service.name} · PKR {service.price}{!service.active ? " (inactive)" : ""}</option>)}</select></Field>
        <Field label="Amount (PKR)" hint="Editable for discounts or extras"><input type="number" min="0" step="1" value={String(values.amount)} onChange={(e) => set("amount", e.target.value)} required /></Field>
        <Field label="Payment method"><select value={String(values.paymentMethod)} onChange={(e) => set("paymentMethod", e.target.value)}>{[["cash", "Cash"], ["easypaisa", "EasyPaisa"], ["jazzcash", "JazzCash"], ["card", "Card"]].map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></Field>
        <Field label="Payment status"><select value={String(values.status)} onChange={(e) => set("status", e.target.value)}><option value="completed">Completed / paid</option><option value="pending">Pending collection</option><option value="cancelled">Cancelled</option></select></Field>
        <Field label="Sale notes" hint="Optional" full><textarea value={String(values.notes)} onChange={(e) => set("notes", e.target.value)} rows={3} placeholder="Discount reason, special request, or collection note" /></Field>
      </>}
      {resource === "expenses" && <>
        <Field label="Expense title"><input value={String(values.title)} onChange={(e) => set("title", e.target.value)} required placeholder="e.g. Fresh razor blades" autoFocus /></Field>
        <Field label="Category"><select value={String(values.category)} onChange={(e) => set("category", e.target.value)}>{["Supplies", "Inventory", "Maintenance", "Hospitality", "Utilities", "Rent", "Wages", "Other"].map((item) => <option key={item}>{item}</option>)}</select></Field>
        <Field label="Amount (PKR)"><input type="number" min="0" step="1" value={String(values.amount)} onChange={(e) => set("amount", e.target.value)} required /></Field>
        <Field label="Date & time" hint="Pakistan time"><input type="datetime-local" value={String(values.incurredAt)} onChange={(e) => set("incurredAt", e.target.value)} required /></Field>
        <Field label="Notes" hint="Optional" full><textarea value={String(values.notes)} onChange={(e) => set("notes", e.target.value)} rows={4} placeholder="Supplier, quantity, or other useful detail" /></Field>
      </>}
      {resource === "targets" && <>
        <Field label="Target type"><select value={String(values.kind)} onChange={(e) => set("kind", e.target.value)} disabled={Boolean(record)}><option value="electricity">Electricity</option><option value="shop">Shop charges</option><option value="other">Other reserve</option></select></Field>
        <Field label="Daily amount (PKR)"><input type="number" min="0" step="1" value={String(values.amount)} onChange={(e) => set("amount", e.target.value)} required /></Field>
        <Field label="Target label" full><input value={String(values.label)} onChange={(e) => set("label", e.target.value)} required placeholder="Daily electricity reserve" /></Field>
        <Field label="Owner condition" hint="Exactly when can this be marked as met?" full><textarea value={String(values.conditionText)} onChange={(e) => set("conditionText", e.target.value)} rows={5} required placeholder="Reserve the amount from completed sales before calculating take-home profit..." /></Field>
        <Field label="Reminder time"><input type="time" value={String(values.reminderTime)} onChange={(e) => set("reminderTime", e.target.value)} required /></Field>
        <label className="toggle-row"><span><strong>Target is active</strong><small>Include in daily close-out goals.</small></span><input type="checkbox" checked={Boolean(values.active)} onChange={(e) => set("active", e.target.checked)} /><i /></label>
      </>}
      {error && <div className="form-error field-full" role="alert">{error}</div>}
      <div className="form-actions field-full"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" loading={saving}>{record ? "Save changes" : resource === "sales" ? "Record sale" : "Add record"}</Button></div>
    </form>
  </Modal>;
}
