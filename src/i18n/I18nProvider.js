"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { messages } from "@/i18n/messages";

const I18nContext = createContext(null);

const STORAGE_KEY = "agriadvisor:lang";

export function I18nProvider({ children }) {
  const [lang, setLang] = useState("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "hi" || saved === "en") setLang(saved);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
      document.documentElement.lang = lang === "hi" ? "hi" : "en";
    } catch {
      // ignore
    }
  }, [lang]);

  const t = useMemo(() => {
    const dict = messages[lang] || messages.en;
    const fallback = messages.en;

    const lookup = (obj, key) => {
      const parts = String(key).split(".");
      let cur = obj;
      for (const p of parts) cur = cur?.[p];
      return typeof cur === "string" ? cur : null;
    };

    return (key) => lookup(dict, key) || lookup(fallback, key) || key;
  }, [lang]);

  const value = useMemo(() => ({ lang, setLang, t }), [lang, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
