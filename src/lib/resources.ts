import { db } from "@/db";
import { activities, customers, expenses, sales, services, targetLogs, targets } from "@/db/schema";
import { eq } from "drizzle-orm";
import type { ResourceName } from "@/lib/types";

export type ApiResource = ResourceName | "target-logs";
type Body = Record<string, unknown>;
type Clean = Record<string, unknown>;

const tables = { customers, services, sales, expenses, targets, "target-logs": targetLogs };

export function isResource(value: string): value is ApiResource {
  return value in tables;
}

function has(body: Body, key: string) {
  return Object.prototype.hasOwnProperty.call(body, key);
}

function text(body: Body, key: string, options: { required?: boolean; nullable?: boolean; max?: number } = {}) {
  const value = body[key];
  if ((value === null || value === "") && options.nullable) return null;
  if (typeof value !== "string" || !value.trim()) {
    if (options.required) throw new Error(`${key} is required.`);
    return options.nullable ? null : undefined;
  }
  const cleaned = value.trim();
  if (cleaned.length > (options.max ?? 500)) throw new Error(`${key} is too long.`);
  return cleaned;
}

function amount(body: Body, key = "amount") {
  const value = Number(body[key]);
  if (!Number.isInteger(value) || value < 0 || value > 100000000) {
    throw new Error(`${key} must be a whole, non-negative PKR amount.`);
  }
  return value;
}

function choice(body: Body, key: string, values: string[]) {
  const value = String(body[key] ?? "");
  if (!values.includes(value)) throw new Error(`Invalid ${key}.`);
  return value;
}

function dateValue(body: Body, key: string) {
  const value = new Date(String(body[key] ?? ""));
  if (Number.isNaN(value.getTime())) throw new Error(`${key} must be a valid date.`);
  return value;
}

function relation(body: Body, key: string) {
  const value = body[key];
  if (value === null || value === "") return null;
  if (typeof value !== "string" || value.length > 80) throw new Error(`Invalid ${key}.`);
  return value;
}

export function sanitize(resource: ApiResource, body: Body, partial = false): Clean {
  const out: Clean = {};
  const required = (key: string) => !partial || has(body, key);
  if (resource === "customers") {
    if (required("name")) out.name = text(body, "name", { required: true, max: 100 });
    if (required("phone")) out.phone = text(body, "phone", { required: true, max: 40 });
    if (required("email")) out.email = text(body, "email", { nullable: true, max: 160 });
    if (required("notes")) out.notes = text(body, "notes", { nullable: true, max: 1000 });
    if (required("preferredService")) out.preferredService = text(body, "preferredService", { nullable: true, max: 100 });
  }
  if (resource === "services") {
    if (required("name")) out.name = text(body, "name", { required: true, max: 100 });
    if (required("category")) out.category = text(body, "category", { required: true, max: 60 });
    if (required("description")) out.description = text(body, "description", { nullable: true, max: 600 });
    if (required("price")) out.price = amount(body, "price");
    if (required("durationMinutes")) {
      const duration = Number(body.durationMinutes);
      if (!Number.isInteger(duration) || duration < 5 || duration > 480) throw new Error("Duration must be between 5 and 480 minutes.");
      out.durationMinutes = duration;
    }
    if (required("active")) out.active = Boolean(body.active);
  }
  if (resource === "sales") {
    if (!partial && !has(body, "invoiceNo")) out.invoiceNo = `AJ-${Date.now().toString(36).toUpperCase()}`;
    if (has(body, "invoiceNo")) out.invoiceNo = text(body, "invoiceNo", { required: true, max: 60 });
    if (required("customerId")) out.customerId = relation(body, "customerId");
    if (required("serviceId")) out.serviceId = relation(body, "serviceId");
    if (required("amount")) out.amount = amount(body);
    if (required("paymentMethod")) out.paymentMethod = choice(body, "paymentMethod", ["cash", "easypaisa", "jazzcash", "card"]);
    if (required("status")) out.status = choice(body, "status", ["completed", "pending", "cancelled"]);
    if (required("soldAt")) out.soldAt = dateValue(body, "soldAt");
    if (required("notes")) out.notes = text(body, "notes", { nullable: true, max: 1000 });
  }
  if (resource === "expenses") {
    if (required("title")) out.title = text(body, "title", { required: true, max: 140 });
    if (required("category")) out.category = text(body, "category", { required: true, max: 60 });
    if (required("amount")) out.amount = amount(body);
    if (required("incurredAt")) out.incurredAt = dateValue(body, "incurredAt");
    if (required("notes")) out.notes = text(body, "notes", { nullable: true, max: 1000 });
  }
  if (resource === "targets") {
    if (required("kind")) out.kind = choice(body, "kind", ["electricity", "shop", "other"]);
    if (required("label")) out.label = text(body, "label", { required: true, max: 120 });
    if (required("amount")) out.amount = amount(body);
    if (required("conditionText")) out.conditionText = text(body, "conditionText", { required: true, max: 1500 });
    if (required("reminderTime")) {
      const value = text(body, "reminderTime", { required: true, max: 5 });
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value ?? "")) throw new Error("Reminder time must use HH:MM.");
      out.reminderTime = value;
    }
    if (required("active")) out.active = Boolean(body.active);
  }
  if (resource === "target-logs") {
    if (required("targetId")) out.targetId = relation(body, "targetId");
    if (required("businessDate")) {
      const value = text(body, "businessDate", { required: true, max: 10 });
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? "")) throw new Error("Invalid business date.");
      out.businessDate = value;
    }
    if (required("amountReserved")) out.amountReserved = amount(body, "amountReserved");
    if (required("status")) out.status = choice(body, "status", ["reserved", "partial", "skipped"]);
    if (required("note")) out.note = text(body, "note", { nullable: true, max: 1000 });
  }
  if (!Object.keys(out).length) throw new Error("No valid fields supplied.");
  return out;
}

function tableFor(resource: ApiResource) {
  return tables[resource] as typeof customers;
}

export async function listResource(resource: ApiResource) {
  return db.select().from(tableFor(resource));
}

export async function createResource(resource: ApiResource, body: Body) {
  const clean = sanitize(resource, body);
  const suppliedId = typeof body.id === "string" ? body.id : "";
  if (suppliedId && !/^[a-zA-Z0-9-]{3,80}$/.test(suppliedId)) throw new Error("Invalid record id.");
  const id = suppliedId || crypto.randomUUID();
  if (resource === "target-logs") {
    const rows = await db.insert(targetLogs).values({ ...clean, id } as typeof targetLogs.$inferInsert)
      .onConflictDoUpdate({
        target: [targetLogs.targetId, targetLogs.businessDate],
        set: { ...clean, updatedAt: new Date() } as never,
      }).returning();
    return rows[0];
  }
  const rows = await db.insert(tableFor(resource)).values({ ...clean, id } as never)
    .onConflictDoUpdate({
      target: tableFor(resource).id,
      set: { ...clean, updatedAt: new Date() } as never,
    }).returning();
  return rows[0];
}

export async function updateResource(resource: ApiResource, id: string, body: Body) {
  const clean = sanitize(resource, body, true);
  const rows = await db.update(tableFor(resource)).set({ ...clean, updatedAt: new Date() } as never)
    .where(eq(tableFor(resource).id, id)).returning();
  if (!rows[0]) throw new Error("Record not found.");
  return rows[0];
}

export async function deleteResource(resource: ApiResource, id: string) {
  const rows = await db.delete(tableFor(resource)).where(eq(tableFor(resource).id, id)).returning();
  if (!rows[0]) throw new Error("Record not found.");
  return rows[0];
}

export async function recordActivity(action: string, entity: string, detail: string) {
  await db.insert(activities).values({ action, entity, detail: detail.slice(0, 300) });
}
