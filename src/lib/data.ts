import { desc } from "drizzle-orm";
import { db } from "@/db";
import { activities, customers, expenses, sales, services, targetLogs, targets } from "@/db/schema";
import { ensureSeed } from "@/db/seed";
import type { AppData } from "@/lib/types";

export async function getAppData(): Promise<AppData> {
  await ensureSeed();
  const [customerRows, serviceRows, saleRows, expenseRows, targetRows, logRows, activityRows] = await Promise.all([
    db.select().from(customers).orderBy(desc(customers.createdAt)),
    db.select().from(services).orderBy(services.category, services.name),
    db.select().from(sales).orderBy(desc(sales.soldAt)),
    db.select().from(expenses).orderBy(desc(expenses.incurredAt)),
    db.select().from(targets).orderBy(targets.kind),
    db.select().from(targetLogs).orderBy(desc(targetLogs.businessDate)),
    db.select().from(activities).orderBy(desc(activities.createdAt)).limit(16),
  ]);
  return JSON.parse(JSON.stringify({
    customers: customerRows,
    services: serviceRows,
    sales: saleRows,
    expenses: expenseRows,
    targets: targetRows,
    targetLogs: logRows,
    activities: activityRows,
  })) as AppData;
}
