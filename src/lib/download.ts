import { apiFetch } from "@/lib/client-api";

export async function saveReportToDevice(type: string) {
  const response = await apiFetch(`/api/export/csv?type=${encodeURIComponent(type)}`);
  if (!response.ok) {
    const result = await response.json().catch(() => ({})) as { error?: string };
    throw new Error(result.error || "The report could not be prepared.");
  }
  const blob = await response.blob();
  const encoded = response.headers.get("content-disposition")?.match(/filename\*=UTF-8''([^;]+)/)?.[1];
  const filename = decodeURIComponent(encoded ?? `AJ-Saloon-${type}.csv`);
  const file = new File([blob], filename, { type: "text/csv;charset=utf-8" });
  const mobile = /android|iphone|ipad|ipod/i.test(navigator.userAgent);
  if (mobile && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
    await navigator.share({ files: [file], title: filename, text: "AJ Saloon report / اے جے سیلون رپورٹ" });
    return "Choose Save to Files or Downloads to keep this report on your device. / فائل کو فون میں محفوظ کرنے کے لیے Save to Files یا Downloads منتخب کریں۔";
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  return "Report downloaded to this device. / رپورٹ اس ڈیوائس میں ڈاؤن لوڈ ہو گئی۔";
}
