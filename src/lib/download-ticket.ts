import { createHmac, timingSafeEqual } from "crypto";
import { reportTypes, type ReportType } from "@/lib/csv-report";

const FIVE_MINUTES = 5 * 60 * 1000;

function secret() {
  const value = process.env.AUTH_SECRET || process.env.DATABASE_URL;
  if (!value) throw new Error("AUTH_SECRET or DATABASE_URL is required to sign downloads.");
  return value;
}

export function createDownloadTicket(userId: number, type: ReportType) {
  const payload = Buffer.from(JSON.stringify({ u: userId, t: type, e: Date.now() + FIVE_MINUTES })).toString("base64url");
  const signature = createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyDownloadTicket(token: string) {
  const split = token.lastIndexOf(".");
  if (split <= 0) return null;
  const payload = token.slice(0, split);
  const signature = token.slice(split + 1);
  const expected = createHmac("sha256", secret()).update(payload).digest("base64url");
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString()) as { u?: number; t?: string; e?: number };
    if (!parsed.u || !parsed.t || !parsed.e || parsed.e < Date.now()) return null;
    if (!reportTypes.includes(parsed.t as ReportType)) return null;
    return { userId: parsed.u, type: parsed.t as ReportType };
  } catch { return null; }
}
