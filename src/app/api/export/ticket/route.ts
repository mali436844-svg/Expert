import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { reportTypes, type ReportType } from "@/lib/csv-report";
import { createDownloadTicket } from "@/lib/download-ticket";
import { businessDate } from "@/lib/format";

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const body = await request.json().catch(() => ({})) as { type?: string };
  if (!body.type || !reportTypes.includes(body.type as ReportType)) {
    return NextResponse.json({ error: "Choose a valid report." }, { status: 400 });
  }
  const ticket = createDownloadTicket(user.id, body.type as ReportType);
  const filename = `AJ-Saloon-${body.type}-${businessDate()}.csv`;
  return NextResponse.json({ url: `/api/export/csv?ticket=${encodeURIComponent(ticket)}`, filename });
}
