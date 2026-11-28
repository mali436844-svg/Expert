import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ensureSeed } from "@/db/seed";
import { getAppData } from "@/lib/data";
import { createSession, SESSION_COOKIE, sessionCookieOptions, verifyPassword } from "@/lib/auth";

const attempts = new Map<string, { count: number; resetAt: number }>();

function allowLogin(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const current = attempts.get(ip);
  if (!current || current.resetAt < now) {
    attempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  current.count += 1;
  return current.count <= 8;
}

export async function POST(request: Request) {
  try {
    if (!process.env.DB_HOST && !process.env.DATABASE_URL) {
      return NextResponse.json({ error: "Database is not configured. Add DB_HOST/DB_USER/DB_PASS/DB_NAME to your environment variables." }, { status: 503 });
    }
    if (!allowLogin(request)) return NextResponse.json({ error: "Too many sign-in attempts. Please wait 15 minutes and try again." }, { status: 429 });
    await ensureSeed();
    const body = await request.json() as { username?: string; password?: string };
    const username = body.username?.trim() ?? "";
    const password = body.password ?? "";
    if (!username || !password) return NextResponse.json({ error: "Enter your username and password." }, { status: 400 });
    const user = await db.select().from(users).where(eq(users.username, username)).limit(1);
    if (!user[0] || !verifyPassword(password, user[0].passwordHash)) {
      return NextResponse.json({ error: "Username or password is incorrect." }, { status: 401 });
    }
    const session = await createSession(user[0].id);
    const profile = {
      id: user[0].id,
      username: user[0].username,
      displayName: user[0].displayName,
      salonName: user[0].salonName,
      role: user[0].role,
    };
    let data = null;
    try { data = await getAppData(); } catch (error) { console.error(error); }
    const response = NextResponse.json({ user: profile, token: session.token, data });
    response.cookies.set(SESSION_COOKIE, session.token, sessionCookieOptions(request, session.expiresAt));
    return response;
  } catch (error) {
    console.error(error);
    const code = (error as { code?: string }).code;
    if (code === "42P01") {
      return NextResponse.json({ error: "Database tables are missing. Run: npx drizzle-kit push" }, { status: 503 });
    }
    return NextResponse.json({ error: "Unable to sign in. Check your database connection and try again." }, { status: 500 });
  }
}
