"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";

const pickSpeakText = (text) => {
  const t = String(text || "").trim();
  return t;
};

export default function GlobalAIVoiceAssistant() {
  const { lang: uiLang, t } = useI18n()
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [autoSend, setAutoSend] = useState(true);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: t("assistant.intro"),
    },
  ]);

  const recognitionRef = useRef(null);
  const inputRef = useRef(null);
  const messagesRef = useRef(messages);
  const pendingVoiceTextRef = useRef("");

  const speechLang = useMemo(() => {
    if (uiLang === "hi") return "hi-IN";
    return "en-IN";
  }, [uiLang]);

  useEffect(() => {
    setMessages((prev) => {
      if (!Array.isArray(prev) || prev.length !== 1) return prev;
      if (prev[0]?.role !== "assistant") return prev;
      return [{ role: "assistant", text: t("assistant.intro") }];
    });
  }, [uiLang, t]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => inputRef.current?.focus?.(), 0);
    return () => window.clearTimeout(id);
  }, [open]);

  const speak = (text) => {
    if (typeof window === "undefined") return;
    const synth = window.speechSynthesis;
    if (!synth) return;

    const t = pickSpeakText(text);
    if (!t) return;

    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(t);
      u.lang = speechLang;
      u.volume = 1;
      u.rate = 0.95;
      u.pitch = 1;
      synth.speak(u);
    } catch {
      // ignore
    }
  };

  const sendToAI = async (userText) => {
    const text = String(userText || "").trim();
    if (!text) return;

    const nextMessages = [...(messagesRef.current || []), { role: "user", text }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const envBase = String(process.env.NEXT_PUBLIC_API_URL || "").trim();
      const base = envBase || "http://localhost:5000";
      const res = await fetch(`${base}/api/ai/gemini`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });

      const data = await res.json().catch(() => null);
      const answer = String(data?.text || "").trim();

      if (!res.ok) {
        const errMsg = `${t("assistant.aiError")} (${res.status}). ${t("assistant.tryAgain")}`;
        setMessages((p) => [...p, { role: "assistant", text: errMsg }]);
        speak(errMsg);
        return;
      }

      const finalText = answer || t("assistant.noResponse");
      setMessages((p) => [...p, { role: "assistant", text: finalText }]);
      speak(finalText);
    } catch {
      const errMsg = t("assistant.networkError");
      setMessages((p) => [...p, { role: "assistant", text: errMsg }]);
      speak(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const startListening = () => {
    if (typeof window === "undefined") return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      const msg = t("assistant.micNotSupported");
      setMessages((p) => [...p, { role: "assistant", text: msg }]);
      speak(msg);
      return;
    }

    try {
      const rec = new SR();
      rec.lang = speechLang;
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      pendingVoiceTextRef.current = "";

      rec.onresult = (e) => {
        const t = e?.results?.[0]?.[0]?.transcript;
        if (t) {
          const next = String(t).trim();
          pendingVoiceTextRef.current = next;
          setInput(next);
        }
      };

      rec.onerror = () => {
        setListening(false);
      };

      rec.onend = () => {
        setListening(false);

        const spoken = String(pendingVoiceTextRef.current || "").trim();
        pendingVoiceTextRef.current = "";

        if (autoSend && spoken && !loading) {
          sendToAI(spoken);
        }
      };

      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const stopListening = () => {
    try {
      recognitionRef.current?.stop?.();
    } catch {
      // ignore
    }
    setListening(false);
  };

  return (
    <div className="fixed bottom-5 left-5 z-[70]">
      {open ? (
        <div className="w-[360px] rounded-xl border border-zinc-300 bg-white p-3 text-sm text-zinc-900 shadow-lg dark:border-white/10 dark:bg-zinc-900 dark:text-white">
          <div className="mb-2 flex items-center justify-between">
            <div className="font-semibold">{t("assistant.title")}</div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMessages([{ role: "assistant", text: t("assistant.intro") }])}
                className="rounded border border-zinc-300 px-2 py-1 text-xs dark:border-white/10"
              >
                {t("assistant.reset")}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded border border-zinc-300 px-2 py-1 text-xs dark:border-white/10"
              >
                {t("assistant.close")}
              </button>
            </div>
          </div>

          <div className="mb-2 max-h-[240px] overflow-auto rounded border border-zinc-200 bg-zinc-50 p-2 text-xs dark:border-white/10 dark:bg-white/5">
            {messages.map((m, idx) => (
              <div key={idx} className="mb-2">
                <div className="font-semibold">{m.role === "user" ? t("assistant.you") : t("assistant.ai")}</div>
                <div style={{ whiteSpace: "pre-wrap" }}>{m.text}</div>
              </div>
            ))}
          </div>

          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={loading ? t("assistant.thinking") : t("assistant.speakOrType")}
            rows={2}
            className="mb-2 w-full resize-none rounded border border-zinc-300 bg-white p-2 text-sm text-zinc-900 outline-none dark:border-white/10 dark:bg-zinc-900 dark:text-white"
          />

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => sendToAI(input)}
              className="rounded border border-zinc-300 px-3 py-2 text-xs font-semibold disabled:opacity-60 dark:border-white/10"
            >
              {t("assistant.send")}
            </button>

            <button
              type="button"
              onClick={() => setAutoSend((p) => !p)}
              className="rounded border border-zinc-300 px-3 py-2 text-xs font-semibold dark:border-white/10"
            >
              {autoSend ? t("assistant.autoSendOn") : t("assistant.autoSendOff")}
            </button>

            <button
              type="button"
              onClick={listening ? stopListening : startListening}
              className="rounded border border-zinc-300 px-3 py-2 text-xs font-semibold dark:border-white/10"
            >
              {listening ? t("voice.stop") : loading ? t("assistant.thinking") : t("voice.mic")}
            </button>
          </div>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="rounded-full border border-zinc-300 bg-white px-4 py-3 text-sm font-semibold shadow-md dark:border-white/10 dark:bg-zinc-900 dark:text-white"
        aria-label={t("assistant.title")}
      >
        {t("assistant.title")}
      </button>
    </div>
  );
}
