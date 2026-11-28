"use client";

import { ArrowDownToLine, FileSpreadsheet, ReceiptText, UsersRound, WalletCards, Zap } from "lucide-react";
import { DownloadLink } from "@/components/download-link";
import { PageIntro } from "@/components/ui";
import { Bi } from "@/lib/i18n";
import { businessDate, money, prettyDate } from "@/lib/format";
import type { AppData } from "@/lib/types";

const reports = [
  { type: "report", en: "Today's full report", ur: "آج کی مکمل رپورٹ", detail: "Sales, expenses and both daily targets", urDetail: "فروخت، اخراجات اور دونوں روزانہ اہداف", icon: FileSpreadsheet },
  { type: "sales", en: "Sales ledger", ur: "فروخت کی فہرست", detail: "Every invoice currently saved", urDetail: "تمام محفوظ انوائس", icon: ReceiptText },
  { type: "customers", en: "Customer directory", ur: "گاہکوں کی فہرست", detail: "Names and phone numbers", urDetail: "نام اور فون نمبر", icon: UsersRound },
  { type: "expenses", en: "Expenses", ur: "اخراجات", detail: "Shop costs, separate from reserves", urDetail: "دکان کے اخراجات، ریزرو سے الگ", icon: WalletCards },
  { type: "targets", en: "Target history", ur: "اہداف کی تاریخ", detail: "Electricity and shop-charge check-ins", urDetail: "بجلی اور دکان کے چارجز کی تصدیق", icon: Zap },
] as const;

export function ReportsView({ data, salonName = "AJ Saloon" }: { data: AppData; salonName?: string }) {
  const today = businessDate();
  const sales = data.sales.filter((sale) => sale.status === "completed" && businessDate(sale.soldAt) === today).reduce((sum, sale) => sum + sale.amount, 0);
  const shop = data.targets.find((target) => target.kind === "shop")?.amount ?? 1200;
  const electricity = data.targets.find((target) => target.kind === "electricity")?.amount ?? 300;
  return <div className="view-stack">
    <PageIntro eyebrow={<Bi en="Reports for the owner" ur="مالک کے لیے رپورٹس" />} title={<Bi en="Download to this device" ur="اس ڈیوائس میں ڈاؤن لوڈ کریں" />} description={<Bi en="Tap Download CSV. Works online & offline. Android saves it in Downloads. iPhone asks you to Save to Files. Developed By Ali Raza." ur="ڈاؤن لوڈ دبائیں۔ آن لائن اور آف لائن دونوں میں کام کرتا ہے۔ اینڈرائیڈ میں Downloads فولڈر کھولیں۔ آئی فون پر Save to Files دبائیں۔ تیار کردہ: علی رضا۔" />} />
    <section className="report-summary">
      <div><Bi en="Business date" ur="کاروباری تاریخ" /><strong>{prettyDate(new Date(), { year: "numeric" })}</strong></div>
      <div><Bi en="Completed sales" ur="مکمل فروخت" /><strong>{money(sales)}</strong></div>
      <div><Bi en="Shop charges" ur="دکان کے چارجز" /><strong>{money(shop)}</strong></div>
      <div><Bi en="Electricity" ur="بجلی کے چارجز" /><strong>{money(electricity)}</strong></div>
    </section>
    <div className="report-grid">{reports.map((report) => {
      const Icon = report.icon;
      return <article className="panel report-card" key={report.type}>
        <span className="settings-icon"><Icon size={18} /></span>
        <h2><Bi en={report.en} ur={report.ur} /></h2>
        <p><Bi en={report.detail} ur={report.urDetail} /></p>
        <DownloadLink type={report.type} data={data} salonName={salonName}><ArrowDownToLine size={16} /><Bi en="Download CSV" ur="سی ایس وی ڈاؤن لوڈ" /></DownloadLink>
      </article>;
    })}</div>
    <p className="settings-footnote">Developed By Ali Raza · تیار کردہ: علی رضا · UTF-8 CSV with Urdu text</p>
  </div>;
}
