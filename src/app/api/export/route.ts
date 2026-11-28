import { NextResponse } from "next/server";
import { getAppData } from "@/lib/data";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const data = await getAppData();
  return NextResponse.json({ exportedAt: new Date().toISOString(), salon: user.salonName, version: 1, data }, {
    headers: { "Content-Disposition": `attachment; filename="aj-saloon-backup-${new Date().toISOString().slice(0, 10)}.json"` },
  });
}
