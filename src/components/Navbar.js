"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { useTheme } from "@/theme/ThemeProvider";

const NavLink = ({ href, children, onClick }) => {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="rounded-full px-3 py-2 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-white/10 dark:hover:text-white"
    >
      {children}
    </Link>
  );
};

export default function Navbar() {
  const { lang, setLang, t } = useI18n();
  const { theme, setTheme } = useTheme();
  const [authed, setAuthed] = useState(false);
  const [role, setRole] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      setVoiceEnabled(localStorage.getItem("agriadvisor:voice") === "1");
    } catch {
      setVoiceEnabled(false);
    }

    const syncFromStorage = () => {
      try {
        setAuthed(Boolean(localStorage.getItem("agriadvisor:token")));
        const u = JSON.parse(localStorage.getItem("agriadvisor:user") || "null");
        setRole(u?.role || "");
      } catch {
        setAuthed(false);
        setRole("");
      }
    };

    const onStorage = () => syncFromStorage();

    const id = window.setTimeout(() => syncFromStorage(), 0);

    window.addEventListener("storage", onStorage);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const toggleVoice = () => {
    const next = !voiceEnabled;
    setVoiceEnabled(next);
    try {
      localStorage.setItem("agriadvisor:voice", next ? "1" : "0");
    } catch {
      // ignore
    }

    try {
      window.dispatchEvent(new CustomEvent("agriadvisor:voice", { detail: { enabled: next } }));
    } catch {
      // ignore
    }
  };

  const logout = () => {
    try {
      localStorage.removeItem("agriadvisor:token");
      localStorage.removeItem("agriadvisor:user");
    } catch {
      // ignore
    }
    window.location.href = "/auth";
  };

  const closeMobile = () => setMobileOpen(false);

  const links = authed
    ? [
      { href: "/", label: t("nav.home") },
      { href: role === "farmer" ? "/farmer" : "/farmer/login", label: t("nav.farmer") },
      { href: role === "buyer" ? "/buyer" : "/buyer/login", label: t("nav.buyer") },
      { href: role === "measurer" ? "/measurer" : "/measurer/login", label: t("nav.measurer") },
      ...(role === "farmer" ? [{ href: "/dashboard", label: t("nav.dashboard") }] : []),
    ]
    : [
      { href: "/", label: t("nav.home") },
      { href: "/farmer/login", label: t("nav.farmer") },
      { href: "/buyer/login", label: t("nav.buyer") },
      { href: "/measurer/login", label: t("nav.measurer") },
    ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-zinc-200/70 bg-white/70 backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/70">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-zinc-950 dark:text-white">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-sm font-bold text-white shadow-sm ring-1 ring-black/10 dark:ring-white/10">
            A
          </span>
          <span className="hidden sm:inline">AgriAdvisor</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <NavLink key={l.href} href={l.href}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <label className="hidden sm:block">
            <span className="sr-only">{t("nav.language")}</span>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value === "hi" ? "hi" : "en")}
              className="h-10 rounded-full border border-zinc-200 bg-white px-3 text-sm font-semibold text-zinc-900 shadow-sm ring-1 ring-black/5 outline-none transition hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-950 dark:text-white dark:ring-white/10 dark:hover:bg-white/5"
            >
              <option value="en">{t("nav.english")}</option>
              <option value="hi">{t("nav.hindi")}</option>
            </select>
          </label>

          <button
            type="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="hidden h-10 items-center justify-center rounded-full border border-zinc-200 bg-white px-4 text-sm font-semibold text-zinc-900 shadow-sm ring-1 ring-black/5 hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-900 dark:text-white dark:ring-white/10 dark:hover:bg-white/10 sm:inline-flex"
            aria-label={t("nav.theme")}
            title={theme === "dark" ? t("nav.dark") : t("nav.light")}
          >
            {theme === "dark" ? t("nav.dark") : t("nav.light")}
          </button>

          <button
            type="button"
            onClick={toggleVoice}
            className="hidden h-10 items-center justify-center rounded-full border border-zinc-200 bg-white px-4 text-sm font-semibold text-zinc-900 shadow-sm ring-1 ring-black/5 hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-950 dark:text-white dark:ring-white/10 dark:hover:bg-white/5 sm:inline-flex"
            aria-label={t("nav.voiceFeedback")}
            title={voiceEnabled ? t("nav.voiceOn") : t("nav.voiceOff")}
          >
            {voiceEnabled ? t("nav.voiceOn") : t("nav.voiceOff")}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-900 shadow-sm ring-1 ring-black/5 hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-950 dark:text-white dark:ring-white/10 dark:hover:bg-white/5 md:hidden"
            aria-label="Toggle menu"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-5 w-5" strokeWidth="2" strokeLinecap="round">
              <path d="M4 6h16" />
              <path d="M4 12h16" />
              <path d="M4 18h16" />
            </svg>
          </button>

          {authed ? (
            <button
              type="button"
              onClick={logout}
              className="hidden h-10 items-center justify-center rounded-full border border-zinc-200 bg-white px-4 text-sm font-semibold text-zinc-900 shadow-sm ring-1 ring-black/5 hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-950 dark:text-white dark:ring-white/10 dark:hover:bg-white/5 sm:inline-flex"
            >
              {t("nav.logout")}
            </button>
          ) : (
            <Link
              href="/auth"
              className="hidden h-10 items-center justify-center rounded-full bg-gradient-to-r from-emerald-600 to-emerald-700 px-4 text-sm font-semibold text-white shadow-sm ring-1 ring-black/10 hover:from-emerald-700 hover:to-emerald-800 dark:ring-white/10 sm:inline-flex"
            >
              {t("nav.login")}
            </Link>
          )}
        </div>
      </div>

      {mobileOpen ? (
        <div className="border-t border-zinc-200/70 bg-white/80 px-4 py-3 backdrop-blur-md dark:border-white/10 dark:bg-zinc-950/70 md:hidden">
          <div className="mx-auto flex max-w-6xl flex-col gap-1">
            <div className="mb-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-zinc-900 dark:text-zinc-100">{t("nav.language")}</span>
                <select
                  value={lang}
                  onChange={(e) => setLang(e.target.value === "hi" ? "hi" : "en")}
                  className="h-11 w-full rounded-xl border border-zinc-200 bg-white px-4 text-sm text-zinc-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-white/10 dark:bg-zinc-950 dark:text-white"
                >
                  <option value="en">{t("nav.english")}</option>
                  <option value="hi">{t("nav.hindi")}</option>
                </select>
              </label>
            </div>

            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="mb-2 inline-flex h-11 w-full items-center justify-center rounded-xl border border-zinc-200 bg-white px-5 text-sm font-semibold text-zinc-900 shadow-sm ring-1 ring-black/5 hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-900 dark:text-white dark:ring-white/10 dark:hover:bg-white/10"
              aria-label={t("nav.theme")}
              title={theme === "dark" ? t("nav.dark") : t("nav.light")}
            >
              {theme === "dark" ? t("nav.dark") : t("nav.light")}
            </button>

            <button
              type="button"
              onClick={toggleVoice}
              className="mb-2 inline-flex h-11 w-full items-center justify-center rounded-xl border border-zinc-200 bg-white px-5 text-sm font-semibold text-zinc-900 shadow-sm ring-1 ring-black/5 hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-950 dark:text-white dark:ring-white/10 dark:hover:bg-white/5"
              aria-label={t("nav.voiceFeedback")}
              title={voiceEnabled ? t("nav.voiceOn") : t("nav.voiceOff")}
            >
              {voiceEnabled ? t("nav.voiceOn") : t("nav.voiceOff")}
            </button>

            {links.map((l) => (
              <NavLink key={l.href} href={l.href} onClick={closeMobile}>
                {l.label}
              </NavLink>
            ))}

            <div className="mt-2 flex gap-2">
              {authed ? (
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex h-11 w-full items-center justify-center rounded-full border border-zinc-200 bg-white px-5 text-sm font-semibold text-zinc-900 shadow-sm ring-1 ring-black/5 hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-950 dark:text-white dark:ring-white/10 dark:hover:bg-white/5"
                >
                  {t("nav.logout")}
                </button>
              ) : (
                <Link
                  href="/auth"
                  onClick={closeMobile}
                  className="inline-flex h-11 w-full items-center justify-center rounded-full bg-gradient-to-r from-emerald-600 to-emerald-700 px-5 text-sm font-semibold text-white shadow-sm ring-1 ring-black/10 hover:from-emerald-700 hover:to-emerald-800 dark:ring-white/10"
                >
                  {t("nav.login")}
                </Link>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
