"use client";

import { useMemo, useRef, useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";

export default function VoiceDictationButton({ onResult, className = "" }) {
  const { lang, t } = useI18n();
  const [listening, setListening] = useState(false);
  const recRef = useRef(null);

  const speechLang = useMemo(() => {
    if (lang === "hi") return "hi-IN";
    return "en-IN";
  }, [lang]);

  const supported = useMemo(() => {
    if (typeof window === "undefined") return false;
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }, []);

  const stop = () => {
    try {
      recRef.current?.stop?.();
    } catch {
      // ignore
    }
    setListening(false);
  };

  const start = () => {
    if (typeof window === "undefined") return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;

    try {
      const rec = new SR();
      rec.lang = speechLang;
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onresult = (e) => {
        const text = e?.results?.[0]?.[0]?.transcript;
        if (text) {
          try {
            onResult?.(String(text));
          } catch {
            // ignore
          }
        }
      };

      rec.onerror = () => {
        setListening(false);
      };

      rec.onend = () => {
        setListening(false);
      };

      recRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <button
      type="button"
      disabled={!supported}
      onClick={listening ? stop : start}
      className={`inline-flex h-9 items-center justify-center rounded-lg border border-zinc-200 bg-white px-3 text-xs font-semibold text-zinc-900 shadow-sm ring-1 ring-black/5 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-zinc-900 dark:text-white dark:ring-white/10 dark:hover:bg-white/10 ${className}`}
      aria-label={t("voice.voiceInput")}
      title={supported ? (listening ? t("voice.stop") : t("voice.mic")) : t("voice.micNotSupported")}
    >
      {listening ? t("voice.stop") : t("voice.mic")}
    </button>
  );
}
