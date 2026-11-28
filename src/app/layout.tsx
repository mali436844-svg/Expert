import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Noto_Naskh_Arabic } from "next/font/google";
import { LanguageProvider } from "@/lib/i18n";
import "./globals.css";

const urduFont = Noto_Naskh_Arabic({ subsets: ["arabic"], weight: ["400", "600", "700"], variable: "--font-urdu" });

export const metadata: Metadata = {
  title: { default: "AJ Saloon · Management Studio", template: "%s · AJ Saloon" },
  description: "Secure offline-ready salon management for customers, sales, expenses and daily owner targets.",
  applicationName: "AJ Saloon DMS",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "AJ Saloon" },
  formatDetection: { telephone: false },
  icons: {
    icon: [{ url: "/pwa-icon/192", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/pwa-icon/192", sizes: "192x192", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f4ef" },
    { media: "(prefers-color-scheme: dark)", color: "#11140f" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: `try{const t=localStorage.getItem('aj-saloon-theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t;else if(matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.dataset.theme='dark'}catch(e){}` }} /></head>
    <body className={urduFont.variable}><LanguageProvider>{children}</LanguageProvider></body>
  </html>;
}
