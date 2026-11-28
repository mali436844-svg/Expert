import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { createSession, hashPassword, requireUser, SESSION_COOKIE, sessionCookieOptions, verifyPassword } from "@/lib/auth";

export async function PATCH(request: Request) {
  const current = await requireUser(request);
  if (!current) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    const body = await request.json() as Record<string, unknown>;
    const rows = await db.select().from(users).where(eq(users.id, current.id)).limit(1);
    if (!rows[0] || !verifyPassword(String(body.currentPassword ?? ""), rows[0].passwordHash)) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
    }
    const username = String(body.username ?? "").trim();
    const displayName = String(body.displayName ?? "").trim();
    const salonName = String(body.salonName ?? "").trim();
    const newPassword = String(body.newPassword ?? "");
    if (!/^[a-zA-Z0-9._-]{3,40}$/.test(username)) {
      return NextResponse.json({ error: "Username must be 3–40 letters, numbers, dots, dashes or underscores." }, { status: 400 });
    }
    if (!displayName || !salonName || displayName.length > 80 || salonName.length > 80) {
      return NextResponse.json({ error: "Owner and salon names are required (80 characters maximum)." }, { status: 400 });
    }
    if (newPassword && (newPassword.length < 8 || newPassword.length > 128)) {
      return NextResponse.json({ error: "New password must be between 8 and 128 characters." }, { status: 400 });
    }
    const updated = await db.update(users).set({
      username,
      displayName,
      salonName,
      ...(newPassword ? { passwordHash: hashPassword(newPassword) } : {}),
      updatedAt: new Date(),
    }).where(eq(users.id, current.id)).returning();
    await db.delete(sessions).where(eq(sessions.userId, current.id));
    const session = await createSession(current.id);
    const response = NextResponse.json({ token: session.token, user: {
      id: updated[0].id,
      username: updated[0].username,
      displayName: updated[0].displayName,
      salonName: updated[0].salonName,
      role: updated[0].role,
    } });
    response.cookies.set(SESSION_COOKIE, session.token, sessionCookieOptions(request, session.expiresAt));
    return response;
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "23505") return NextResponse.json({ error: "That username is already in use." }, { status: 409 });
    console.error(error);
    return NextResponse.json({ error: "Settings could not be saved." }, { status: 500 });
  }
}
