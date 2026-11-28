"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Language = "both" | "en" | "ur";
const KEY = "aj-saloon-language";

const LanguageContext = createContext<{ language: Language; setLanguage: (language: Language) => void }>({
  language: "both",
  setLanguage: () => undefined,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>("both");
  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    if (saved === "en" || saved === "ur" || saved === "both") {
      queueMicrotask(() => setLanguage(saved));
    }
  }, []);
  function update(next: Language) {
    setLanguage(next);
    localStorage.setItem(KEY, next);
    document.documentElement.lang = next === "ur" ? "ur" : "en";
  }
  return <LanguageContext.Provider value={{ language, setLanguage: update }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function Bi({ en, ur, className = "" }: { en: string; ur: string; className?: string }) {
  const { language } = useLanguage();
  if (language === "en") return <span className={className}>{en}</span>;
  if (language === "ur") return <span className={`urdu ${className}`} dir="rtl" lang="ur">{ur}</span>;
  return <span className={`bilingual ${className}`}><span>{en}</span><span className="urdu" dir="rtl" lang="ur">{ur}</span></span>;
}

export function greeting(hour: number) {
  if (hour < 12) return { en: "Good morning", ur: "صبح بخیر" };
  if (hour < 17) return { en: "Good afternoon", ur: "دوپہر بخیر" };
  return { en: "Good evening", ur: "شام بخیر" };
}
