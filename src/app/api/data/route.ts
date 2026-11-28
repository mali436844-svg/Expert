import { NextResponse } from "next/server";
import { getAppData } from "@/lib/data";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!await requireUser(request)) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    return NextResponse.json(await getAppData());
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load salon data." }, { status: 500 });
  }
}
