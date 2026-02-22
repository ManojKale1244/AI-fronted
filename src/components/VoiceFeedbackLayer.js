"use client";

import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";

const STORAGE_KEY = "agriadvisor:voice";

const getEnabledFromStorage = () => {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === "1";
  } catch {
    return false;
  }
};

const pickSpeakText = (el) => {
  if (!el) return "";
  const aria = el.getAttribute?.("aria-label");
  if (aria) return aria;
  const title = el.getAttribute?.("title");
  if (title) return title;
  const data = el.getAttribute?.("data-tts");
  if (data) return data;

  const text = (el.innerText || el.textContent || "").trim();
  return text;
};

export default function VoiceFeedbackLayer() {
  const { lang } = useI18n();
  const [enabled, setEnabled] = useState(false);
  const [voices, setVoices] = useState([]);

  const speechLang = useMemo(() => {
    if (lang === "hi") return "hi-IN";
    return "en-IN";
  }, [lang]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setEnabled(getEnabledFromStorage());

    try {
      const synth = window.speechSynthesis;
      const load = () => {
        try {
          setVoices(Array.isArray(synth?.getVoices?.()) ? synth.getVoices() : []);
        } catch {
          setVoices([]);
        }
      };

      load();
      synth?.addEventListener?.("voiceschanged", load);
      // Some browsers only populate after a delay
      const id = window.setTimeout(load, 250);
      return () => {
        window.clearTimeout(id);
        synth?.removeEventListener?.("voiceschanged", load);
      };
    } catch {
      // ignore
    }

    const onStorage = (e) => {
      if (e?.key === STORAGE_KEY) setEnabled(getEnabledFromStorage());
    };

    const onCustom = (e) => {
      if (e?.detail && typeof e.detail.enabled === "boolean") setEnabled(e.detail.enabled);
      else setEnabled(getEnabledFromStorage());
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener("agriadvisor:voice", onCustom);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("agriadvisor:voice", onCustom);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!enabled) return;

    const handler = (evt) => {
      if (!enabled) return;
      const target = evt.target;
      const el = target?.closest?.("button, a, label, [role='button'], [data-tts]") || target;
      if (!el) return;

      const text = pickSpeakText(el);
      if (!text) return;

      const synth = window.speechSynthesis;
      if (!synth) return;

      try {
        synth.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = speechLang;
        u.volume = 1;
        u.rate = 0.95;
        u.pitch = 1;

        const langPrefix = speechLang.split("-")[0];
        const candidates = Array.isArray(voices) ? voices : [];
        const matching = candidates.filter((v) => (v?.lang || "").toLowerCase().startsWith(langPrefix));
        const preferred = matching.find((v) => /google|microsoft/i.test(v?.name || "")) || matching[0];
        if (preferred) u.voice = preferred;

        synth.speak(u);
      } catch {
        // ignore
      }
    };

    document.addEventListener("click", handler, true);
    return () => {
      document.removeEventListener("click", handler, true);
    };
  }, [enabled, speechLang, voices]);

  return null;
}
