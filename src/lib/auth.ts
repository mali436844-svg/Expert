import { createHash, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies, headers } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import type { User } from "@/lib/types";

export const SESSION_COOKIE = "aj_saloon_session_v2";
const SESSION_DAYS = 30;

export function sessionCookieOptions(request: Request, expires: Date) {
  const secure = isSecureRequest(request);
  return {
    httpOnly: true,
    sameSite: secure ? "none" as const : "lax" as const,
    secure,
    partitioned: secure,
    expires,
    path: "/",
  };
}

export function isSecureRequest(request: Request) {
  const url = new URL(request.url);
  const requestHost = (request.headers.get("host") ?? url.host).split(":")[0].toLowerCase();
  const isLocalHost = requestHost === "localhost" || requestHost.endsWith(".local") ||
    /^(127\.|10\.|192\.168\.|169\.254\.)/.test(requestHost) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(requestHost);
  if (url.protocol === "http:" && isLocalHost) return false;
  const forwardedProtocol = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwardedProtocol) return forwardedProtocol === "https";
  return url.protocol === "https:";
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(key, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

function tokenId(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000);
  await db.insert(sessions).values({ id: tokenId(token), userId, expiresAt });
  return { token, expiresAt };
}

export async function destroySession(token?: string) {
  if (token) await db.delete(sessions).where(eq(sessions.id, tokenId(token)));
}

function cleanToken(value: string | null | undefined) {
  const token = value?.trim();
  return token && token !== "null" && token !== "undefined" ? token : null;
}

export async function readSessionToken(request?: Request) {
  if (request) {
    const custom = cleanToken(request.headers.get("x-aj-session"));
    if (custom) return custom;
    const bearer = cleanToken(request.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1]);
    if (bearer) return bearer;
    const queryToken = cleanToken(new URL(request.url).searchParams.get("aj_session"));
    if (queryToken) return queryToken;
    const cookieHeader = request.headers.get("cookie") ?? "";
    const cookieMatch = cookieHeader.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
    if (cookieMatch?.[1]) return cleanToken(decodeURIComponent(cookieMatch[1]));
  }
  try {
    const headerStore = await headers();
    const custom = cleanToken(headerStore.get("x-aj-session"));
    if (custom) return custom;
    const bearer = cleanToken(headerStore.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1]);
    if (bearer) return bearer;
  } catch { /* Route handlers also receive the request directly. */ }
  try {
    const store = await cookies();
    return cleanToken(store.get(SESSION_COOKIE)?.value);
  } catch { return null; }
}

export async function getCurrentUser(request?: Request): Promise<User | null> {
  const token = await readSessionToken(request);
  if (!token) return null;
  const rows = await db.select({
    id: users.id,
    username: users.username,
    displayName: users.displayName,
    salonName: users.salonName,
    role: users.role,
  }).from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, tokenId(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return rows[0] ?? null;
}

export async function requireUser(request?: Request) {
  return getCurrentUser(request);
}
