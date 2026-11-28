"use client";

import type { ReactNode } from "react";
import { buildCsv, type ReportType } from "@/lib/csv-report";
import { businessDate } from "@/lib/format";
import type { AppData } from "@/lib/types";

function saveFile(file: File) {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = file.name;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function DownloadLink({
  type,
  data,
  salonName = "AJ Saloon",
  children,
  variant = "primary",
}: {
  type: ReportType;
  data: AppData;
  salonName?: string;
  children: ReactNode;
  variant?: "primary" | "secondary";
}) {
  function download() {
    const filename = `AJ-Saloon-${type}-${businessDate()}.csv`;
    const csv = `\uFEFF${buildCsv(type, data, salonName)}`;
    const file = new File([csv], filename, { type: "text/csv;charset=utf-8" });
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (ios && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
      void navigator.share({ files: [file], title: filename }).catch(() => saveFile(file));
      return;
    }
    saveFile(file);
  }

  return (
    <button type="button" className={`button button-${variant} download-link`} onClick={download}>
      {children}
    </button>
  );
}
