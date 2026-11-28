import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getAppData } from "@/lib/data";
import { requireUser } from "@/lib/auth";
import { businessDate } from "@/lib/format";
import { buildCsv, reportTypes, type ReportType } from "@/lib/csv-report";
import { verifyDownloadTicket } from "@/lib/download-ticket";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const ticket = verifyDownloadTicket(url.searchParams.get("ticket") ?? "");
  let salonName = "AJ Saloon";
  let type = url.searchParams.get("type") ?? "report";
  if (ticket) {
    const rows = await db.select({ salonName: users.salonName }).from(users).where(eq(users.id, ticket.userId)).limit(1);
    if (!rows[0]) return Response.json({ error: "Authentication required." }, { status: 401 });
    salonName = rows[0].salonName;
    type = ticket.type;
  } else {
    const user = await requireUser(request);
    if (!user) return Response.json({ error: "Authentication required." }, { status: 401 });
    salonName = user.salonName;
  }
  if (!reportTypes.includes(type as ReportType)) return Response.json({ error: "Unknown report." }, { status: 404 });
  const data = await getAppData();
  const filename = `AJ-Saloon-${type}-${businessDate()}.csv`;
  const body = `\uFEFF${buildCsv(type as ReportType, data, salonName)}`;
  return new Response(body, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Content-Length": String(Buffer.byteLength(body)),
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
