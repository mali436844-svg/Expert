import { NextResponse } from "next/server";
import { destroySession, readSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";

export async function POST(request: Request) {
  await destroySession((await readSessionToken(request)) ?? undefined);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, "", sessionCookieOptions(request, new Date(0)));
  return response;
}
