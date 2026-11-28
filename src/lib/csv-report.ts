import { businessDate, money } from "@/lib/format";
import type { AppData } from "@/lib/types";

export const reportTypes = ["report", "sales", "customers", "expenses", "targets"] as const;
export type ReportType = (typeof reportTypes)[number];

function cell(value: string | number | null | undefined) {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

function sheet(rows: (string | number | null | undefined)[][]) {
  return rows.map((row) => row.map(cell).join(",")).join("\r\n");
}

export function buildCsv(type: ReportType, data: AppData, salonName: string) {
  const today = businessDate();
  const customerMap = new Map(data.customers.map((item) => [item.id, item]));
  const serviceMap = new Map(data.services.map((item) => [item.id, item]));
  const targetMap = new Map(data.targets.map((item) => [item.id, item]));

  if (type === "customers") {
    return sheet([
      ["Name / نام", "Phone / فون", "Email / ای میل", "Preferred service / پسندیدہ سروس", "Notes / نوٹ"],
      ...data.customers.map((customer) => [customer.name, customer.phone, customer.email, customer.preferredService, customer.notes]),
    ]);
  }
  if (type === "sales") {
    return sheet([
      ["Invoice / انوائس", "Date / تاریخ", "Customer / گاہک", "Service / سروس", "Amount PKR / رقم", "Payment / ادائیگی", "Status / حیثیت", "Notes / نوٹ"],
      ...data.sales.map((sale) => [
        sale.invoiceNo, sale.soldAt, (sale.customerId ? customerMap.get(sale.customerId)?.name : undefined) ?? "Walk-in / واک اِن",
        (sale.serviceId ? serviceMap.get(sale.serviceId)?.name : undefined) ?? "", sale.amount, sale.paymentMethod, sale.status, sale.notes,
      ]),
    ]);
  }
  if (type === "expenses") {
    return sheet([
      ["Title / عنوان", "Date / تاریخ", "Category / قسم", "Amount PKR / رقم", "Notes / نوٹ"],
      ...data.expenses.map((expense) => [expense.title, expense.incurredAt, expense.category, expense.amount, expense.notes]),
    ]);
  }
  if (type === "targets") {
    return sheet([
      ["Date / تاریخ", "Target / ہدف", "Kind / قسم", "Target PKR / مقررہ رقم", "Reserved PKR / محفوظ رقم", "Status / حیثیت", "Condition / شرط", "Owner note / مالک کا نوٹ"],
      ...data.targetLogs.map((log) => {
        const target = targetMap.get(log.targetId);
        return [log.businessDate, target?.label ?? "", target?.kind ?? "", target?.amount ?? "", log.amountReserved, log.status, target?.conditionText ?? "", log.note];
      }),
    ]);
  }
  const todaySales = data.sales.filter((sale) => businessDate(sale.soldAt) === today);
  const revenue = todaySales.filter((sale) => sale.status === "completed").reduce((sum, sale) => sum + sale.amount, 0);
  const expenses = data.expenses.filter((expense) => businessDate(expense.incurredAt) === today).reduce((sum, item) => sum + item.amount, 0);
  const shop = data.targets.find((target) => target.kind === "shop");
  const electricity = data.targets.find((target) => target.kind === "electricity");
  const activeTargetTotal = data.targets.filter((target) => target.active).reduce((sum, target) => sum + target.amount, 0);
  return sheet([
    ["AJ Saloon report / اے جے سیلون رپورٹ"],
    ["Salon / سیلون", salonName],
    ["Owner / مالک", "Ali Shan / علی شان"],
    ["Developed By / تیار کردہ", "Ali Raza / علی رضا"],
    ["Business date / کاروباری تاریخ", today],
    [],
    ["Summary / خلاصہ", "Amount PKR / رقم"],
    ["Completed sales / مکمل فروخت", revenue],
    ["Today expenses / آج کے اخراجات", expenses],
    ["Shop charges target / دکان کے چارجز", shop?.amount ?? 1200],
    ["Electricity charges target / بجلی کے چارجز", electricity?.amount ?? 300],
    ["Projected take-home / متوقع بچت", revenue - expenses - activeTargetTotal],
    [],
    ["Target rules / ہدف کے اصول", "Daily PKR / روزانہ رقم", "Condition / شرط"],
    ...data.targets.filter((target) => target.active).map((target) => [target.label, target.amount, target.conditionText]),
    [],
    ["Today sales / آج کی فروخت"],
    ["Invoice / انوائس", "Customer / گاہک", "Service / سروس", "Amount / رقم", "Status / حیثیت"],
    ...todaySales.map((sale) => [
      sale.invoiceNo, (sale.customerId ? customerMap.get(sale.customerId)?.name : undefined) ?? "Walk-in / واک اِن",
      (sale.serviceId ? serviceMap.get(sale.serviceId)?.name : undefined) ?? "", money(sale.amount), sale.status,
    ]),
  ]);
}
