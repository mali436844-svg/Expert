export const BUSINESS_TIMEZONE = "Asia/Karachi";

const compactMoneyFormatter = new Intl.NumberFormat("en-PK", { notation: "compact", maximumFractionDigits: 1 });
const fullMoneyFormatter = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });
const businessDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: BUSINESS_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const defaultPrettyDateFormatter = new Intl.DateTimeFormat("en-PK", {
  timeZone: BUSINESS_TIMEZONE,
  day: "numeric",
  month: "short",
});
const prettyTimeFormatter = new Intl.DateTimeFormat("en-PK", {
  timeZone: BUSINESS_TIMEZONE,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
const inputDateTimeFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: BUSINESS_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function money(value: number, compact = false) {
  if (compact && Math.abs(value) >= 1000) {
    return `PKR ${compactMoneyFormatter.format(value)}`;
  }
  return `PKR ${fullMoneyFormatter.format(Math.round(value))}`;
}

export function businessDate(value: Date | string = new Date()) {
  return businessDateFormatter.format(typeof value === "string" ? new Date(value) : value);
}

export function shiftBusinessDate(key: string, days: number) {
  const date = new Date(`${key}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function prettyDate(value: Date | string, options?: Intl.DateTimeFormatOptions) {
  const date = typeof value === "string" ? new Date(value) : value;
  if (!options) return defaultPrettyDateFormatter.format(date);
  return new Intl.DateTimeFormat("en-PK", {
    timeZone: BUSINESS_TIMEZONE,
    day: "numeric",
    month: "short",
    year: options.year ?? undefined,
    ...options,
  }).format(date);
}

export function prettyTime(value: Date | string) {
  return prettyTimeFormatter.format(typeof value === "string" ? new Date(value) : value);
}

export function inputDateTime(value?: Date | string) {
  const date = value ? (typeof value === "string" ? new Date(value) : value) : new Date();
  const parts = inputDateTimeFormatter.formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

export function fromPakistanInput(value: string) {
  if (!value) return new Date().toISOString();
  return new Date(`${value}:00+05:00`).toISOString();
}

export function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

export function invoiceNumber() {
  const stamp = businessDate().replaceAll("-", "").slice(2);
  return `AJ-${stamp}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

export function downloadFile(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}
