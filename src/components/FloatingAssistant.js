"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "@/i18n/I18nProvider";

const ACRES_PER_HECTARE = 2.47105;

const detectLang = (text = "") => {
  const t = String(text);
  if (/\p{Script=Devanagari}/u.test(t)) {
    // Rough heuristic: Marathi commonly uses ळ/ण/ञ/ळ more frequently, but overlap is huge.
    // Prefer Marathi when we see a few common Marathi words.
    if (/(माझा|माझी|शेती|एकर|हेक्टर|कृपया)/.test(t)) return "mr";
    if (/(कृपया|एकड़|हेक्टेयर|जिला|गांव|उपकरण)/.test(t)) return "hi";
    return "hi";
  }
  return "en";
};

const STRINGS = {
  en: {
    title: "Assistant",
    start: "Start",
    placeholder: "Type your answer...",
    mic: "Mic",
    stop: "Stop",
    reset: "Reset",
    send: "Send",
    clickMe: "Click me",
    close: "Close",
    openAssistant: "Open assistant",
    q1: "What is your field size? (acres or hectares)",
    q2: "What is the crop type?",
    q3: "What is your location? (village/district/state or GPS)",
    q4: "What equipment do you have? (comma separated, or 'none')",
    fq1: "What is your name?",
    fq2: "Which state are you in?",
    fq3: "Which district are you in?",
    fq4: "What is the crop type?",
    fq5: "What is your land size? (acres or hectares)",
    fq6: "What equipment do you have? (comma separated, or 'none')",
    fq7: "Available residue (tons)?",
    fq8: "Price per ton?",
    done: "Done.",
    clarifySize: "Please tell the field size as a number, e.g. 5 acres or 2 hectares.",
    clarifyNumber: "Please enter a valid number.",
  },
  hi: {
    title: "सहायक",
    start: "शुरू करें",
    placeholder: "अपना उत्तर लिखें...",
    mic: "माइक",
    stop: "रोकें",
    reset: "रीसेट",
    send: "भेजें",
    clickMe: "यहाँ क्लिक करें",
    close: "बंद",
    openAssistant: "सहायक खोलें",
    q1: "आपकी खेत का आकार कितना है? (एकड़ या हेक्टेयर)",
    q2: "फसल का प्रकार क्या है?",
    q3: "आपका स्थान क्या है? (गांव/जिला/राज्य या GPS)",
    q4: "आपके पास कौन-से उपकरण हैं? (कॉमा से अलग करें, या 'none')",
    fq1: "आपका नाम क्या है?",
    fq2: "आप किस राज्य में हैं?",
    fq3: "आप किस जिले में हैं?",
    fq4: "फसल का प्रकार क्या है?",
    fq5: "आपकी जमीन कितनी है? (एकड़ या हेक्टेयर)",
    fq6: "आपके पास कौन-से उपकरण हैं? (कॉमा से अलग करें, या 'none')",
    fq7: "उपलब्ध अवशेष (टन) कितना है?",
    fq8: "प्रति टन कीमत क्या है?",
    done: "हो गया।",
    clarifySize: "कृपया खेत का आकार संख्या में बताएं, जैसे 5 एकड़ या 2 हेक्टेयर।",
    clarifyNumber: "कृपया सही संख्या लिखें।",
  },
  mr: {
    title: "सहाय्यक",
    start: "सुरू करा",
    placeholder: "तुमचे उत्तर लिहा...",
    mic: "माइक",
    stop: "थांबा",
    reset: "रीसेट",
    send: "पाठवा",
    clickMe: "इथे क्लिक करा",
    close: "बंद",
    openAssistant: "सहाय्यक उघडा",
    q1: "तुमच्या शेताचा आकार किती आहे? (एकर किंवा हेक्टर)",
    q2: "पीक कोणते आहे?",
    q3: "तुमचे ठिकाण काय आहे? (गाव/जिल्हा/राज्य किंवा GPS)",
    q4: "तुमच्याकडे कोणते उपकरण आहे? (कॉमा ने वेगळे करा, किंवा 'none')",
    fq1: "तुमचे नाव काय आहे?",
    fq2: "तुम्ही कोणत्या राज्यात आहात?",
    fq3: "तुम्ही कोणत्या जिल्ह्यात आहात?",
    fq4: "पीक कोणते आहे?",
    fq5: "तुमची जमीन किती आहे? (एकर किंवा हेक्टर)",
    fq6: "तुमच्याकडे कोणते उपकरण आहे? (कॉमा ने वेगळे करा, किंवा 'none')",
    fq7: "उपलब्ध अवशेष (टन) किती आहे?",
    fq8: "प्रति टन किंमत किती आहे?",
    done: "झालं.",
    clarifySize: "कृपया शेताचा आकार संख्या मध्ये सांगा, उदा. 5 एकर किंवा 2 हेक्टर.",
    clarifyNumber: "कृपया योग्य संख्या लिहा.",
  },
};

const parseNumber = (answer) => {
  const raw = String(answer || "").trim();
  const m = raw.match(/(\d+(?:\.\d+)?)/);
  if (!m) return { ok: false };
  const n = Number(m[1]);
  if (!Number.isFinite(n)) return { ok: false };
  return { ok: true, value: n };
};

const parseFieldSizeToAcres = (answer) => {
  const raw = String(answer || "").trim().toLowerCase();
  const numMatch = raw.match(/(\d+(?:\.\d+)?)/);
  if (!numMatch) return { ok: false };
  const n = Number(numMatch[1]);
  if (!Number.isFinite(n) || n <= 0) return { ok: false };

  const isHectare = /(hectare|hectares|ha|हेक्टर|हेक्टेयर|हेक्टेअर|हेक्टर)/i.test(raw);
  const acres = isHectare ? n * ACRES_PER_HECTARE : n;
  return { ok: true, acres: Number(acres.toFixed(4)) };
};

const parseEquipment = (answer) => {
  const raw = String(answer || "").trim();
  if (!raw) return [];

  const lower = raw.toLowerCase();
  if (/(^|\s)(none|no|n\/a|नहीं|नाही)(\s|$)/i.test(lower)) return [];

  return raw
    .split(/,|\n|\//)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => s.toLowerCase());
};

const parseLocationParts = (locationRaw) => {
  const raw = String(locationRaw || "").trim();
  if (!raw) return {};

  const gps = raw.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
  if (gps) {
    return {
      gps: { lat: Number(gps[1]), lng: Number(gps[2]) },
    };
  }

  const parts = raw
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 1) {
    return { district: parts[0] };
  }

  if (parts.length === 2) {
    return { district: parts[0], state: parts[1] };
  }

  // Village, District, State
  return { district: parts[parts.length - 2], state: parts[parts.length - 1] };
};

const extractExtras = (answer) => {
  const raw = String(answer || "");
  const lower = raw.toLowerCase();

  const updates = {};

  // Crop type heuristic
  const cropMap = [
    { re: /\b(wheat|gehun|गेहूं)\b/i, val: "wheat" },
    { re: /\b(rice|paddy|धान)\b/i, val: "rice" },
    { re: /\b(sugarcane|गन्ना)\b/i, val: "sugarcane" },
    { re: /\b(maize|corn|मक्का)\b/i, val: "maize" },
    { re: /\b(cotton|कपास)\b/i, val: "cotton" },
  ];
  for (const c of cropMap) {
    if (c.re.test(raw)) {
      updates.cropType = updates.cropType || c.val;
      break;
    }
  }

  // GPS heuristic: if answer contains two decimals separated by comma/space
  const gps = raw.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
  if (gps) updates.location = updates.location || `${gps[1]}, ${gps[2]}`;

  // Location words heuristic
  if (!updates.location && /(village|district|state|taluka|gaon|गांव|जिला|राज्य|गाव|जिल्हा|राज्य)/i.test(raw)) {
    updates.location = raw.trim();
  }

  // Name heuristic
  const nameMatch = raw.match(/(?:my name is|i am|मेरा नाम|मैं|माझं नाव|मी)\s+([^,\n]+)/i);
  if (nameMatch && nameMatch[1]) {
    const n = String(nameMatch[1]).trim();
    if (n.length >= 2 && n.length <= 60) updates.name = n;
  }

  // Equipment heuristic
  if (/(tractor|baler|shredder|happy seeder|combine|rotavator|thresher|ट्रैक्टर|ट्रॅक्टर|बेलर|श्रेडर|सीडर)/i.test(raw)) {
    const eq = parseEquipment(raw);
    if (eq.length) updates.equipment = eq;
  }

  // If user explicitly says none
  if (/(^|\s)(none|no|n\/a|नहीं|नाही)(\s|$)/i.test(lower)) {
    updates.equipment = [];
  }

  return updates;
};

export default function FloatingAssistant({ onComplete, onUpdate, variant = "default" }) {
  const { lang: uiLang } = useI18n();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0); // 0..4
  const [input, setInput] = useState("");
  const [lang, setLang] = useState("en");
  const [hovering, setHovering] = useState(false);

  const [data, setData] = useState({
    fieldSize: null,
    cropType: "",
    location: "",
    equipment: [],
  });

  const [farmerData, setFarmerData] = useState({
    name: "",
    state: "",
    district: "",
    cropType: "",
    landSizeAcres: null,
    equipment: [],
    availableResidueTons: null,
    pricePerTon: null,
  });

  const [messages, setMessages] = useState([]);

  const inputRef = useRef(null);
  const recognitionRef = useRef(null);
  const [listening, setListening] = useState(false);

  const S = useMemo(() => STRINGS[lang] || STRINGS.en, [lang]);

  useEffect(() => {
    // Follow the app language (Navbar language switch). Only en/hi are controlled globally.
    // Marathi is supported via input auto-detect, but global switch should override.
    if (uiLang === "hi" || uiLang === "en") setLang(uiLang);
  }, [uiLang]);

  const questionForStep = (s) => {
    if (s === 1) return S.q1;
    if (s === 2) return S.q2;
    if (s === 3) return S.q3;
    if (s === 4) return S.q4;
    return null;
  };

  useEffect(() => {
    if (open) {
      const id = window.setTimeout(() => inputRef.current?.focus?.(), 0);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (messages.length > 0) return;

    const initialLang = uiLang === "hi" ? "hi" : "en";
    const firstQuestion = variant === "farmer" ? STRINGS[initialLang].fq1 : STRINGS[initialLang].q1;
    setMessages([{ role: "assistant", text: firstQuestion }]);
    setStep(1);
  }, [open, messages.length, uiLang, variant]);

  const append = (m) => setMessages((p) => [...p, m]);

  const reset = () => {
    setStep(0);
    setInput("");
    setData({ fieldSize: null, cropType: "", location: "", equipment: [] });
    setFarmerData({
      name: "",
      state: "",
      district: "",
      cropType: "",
      landSizeAcres: null,
      equipment: [],
      availableResidueTons: null,
      pricePerTon: null,
    });
    setMessages([]);
  };

  const finishJson = (payload, meta) => {
    const json = JSON.stringify(payload, null, 2);
    append({ role: "assistant", text: json, isJson: true });
    setStep(5);

    try {
      onComplete?.(payload, meta);
    } catch {
      // ignore
    }
  };

  const onSubmit = () => {
    const ans = input.trim();
    if (!ans) return;

    const detected = detectLang(ans);
    setLang(detected);

    append({ role: "user", text: ans });
    setInput("");

    const extras = extractExtras(ans);
    if (Object.keys(extras).length) {
      setData((p) => ({
        ...p,
        cropType: extras.cropType ? p.cropType || extras.cropType : p.cropType,
        location: extras.location ? p.location || extras.location : p.location,
        equipment: extras.equipment ? (p.equipment?.length ? p.equipment : extras.equipment) : p.equipment,
      }));
    }

    if (variant === "farmer") {
      if (step === 1) {
        const name = extras.name || ans;
        setFarmerData((p) => ({ ...p, name: name }));
        try {
          onUpdate?.({ name: name });
        } catch { }
        append({ role: "assistant", text: STRINGS[detected].fq2 });
        setStep(2);
        return;
      }

      if (step === 2) {
        const state = ans;
        setFarmerData((p) => ({ ...p, state }));
        try {
          onUpdate?.({ state });
        } catch { }
        append({ role: "assistant", text: STRINGS[detected].fq3 });
        setStep(3);
        return;
      }

      if (step === 3) {
        const district = ans;
        setFarmerData((p) => ({ ...p, district }));
        try {
          onUpdate?.({ district });
        } catch { }
        append({ role: "assistant", text: STRINGS[detected].fq4 });
        setStep(4);
        return;
      }

      if (step === 4) {
        const cropType = ans;
        setFarmerData((p) => ({ ...p, cropType }));
        try {
          onUpdate?.({ cropType });
        } catch { }
        append({ role: "assistant", text: STRINGS[detected].fq5 });
        setStep(5);
        return;
      }

      if (step === 5) {
        const parsed = parseFieldSizeToAcres(ans);
        if (!parsed.ok) {
          append({ role: "assistant", text: STRINGS[detected].clarifySize });
          return;
        }
        setFarmerData((p) => ({ ...p, landSizeAcres: parsed.acres }));
        try {
          onUpdate?.({ landSize: parsed.acres });
        } catch { }
        append({ role: "assistant", text: STRINGS[detected].fq6 });
        setStep(6);
        return;
      }

      if (step === 6) {
        const equipment = parseEquipment(ans);
        setFarmerData((p) => ({ ...p, equipment }));
        try {
          onUpdate?.({ equipment });
        } catch { }
        append({ role: "assistant", text: STRINGS[detected].fq7 });
        setStep(7);
        return;
      }

      if (step === 7) {
        const n = parseNumber(ans);
        if (!n.ok) {
          append({ role: "assistant", text: STRINGS[detected].clarifyNumber });
          return;
        }
        setFarmerData((p) => ({ ...p, availableResidueTons: n.value }));
        try {
          onUpdate?.({ availableResidue: n.value });
        } catch { }
        append({ role: "assistant", text: STRINGS[detected].fq8 });
        setStep(8);
        return;
      }

      if (step === 8) {
        const n = parseNumber(ans);
        if (!n.ok) {
          append({ role: "assistant", text: STRINGS[detected].clarifyNumber });
          return;
        }
        const price = n.value;

        const final = {
          name: farmerData.name || extras.name || "",
          state: farmerData.state || "",
          district: farmerData.district || "",
          cropType: farmerData.cropType || extras.cropType || "",
          landSizeAcres: farmerData.landSizeAcres,
          equipment: farmerData.equipment,
          availableResidueTons: farmerData.availableResidueTons,
          pricePerTon: price,
        };

        try {
          onUpdate?.({ pricePerTon: price });
        } catch { }

        // For farmer variant we don't force JSON output here; we just complete and close the loop.
        try {
          onComplete?.(final);
        } catch { }
        append({ role: "assistant", text: STRINGS[detected].done });
        setStep(9);
        return;
      }
    }

    if (step === 1) {
      const parsed = parseFieldSizeToAcres(ans);
      if (!parsed.ok) {
        append({ role: "assistant", text: STRINGS[detected].clarifySize });
        return;
      }

      setData((p) => ({ ...p, fieldSize: parsed.acres }));
      append({ role: "assistant", text: STRINGS[detected].q2 });
      setStep(2);
      return;
    }

    if (step === 2) {
      setData((p) => ({ ...p, cropType: ans }));
      append({ role: "assistant", text: STRINGS[detected].q3 });
      setStep(3);
      return;
    }

    if (step === 3) {
      setData((p) => ({ ...p, location: ans }));
      append({ role: "assistant", text: STRINGS[detected].q4 });
      setStep(4);
      return;
    }

    if (step === 4) {
      const equipment = parseEquipment(ans);
      const locationStr = data.location || extras.location || "";
      const locationParts = parseLocationParts(locationStr);

      const finalPayload = {
        fieldSize: data.fieldSize,
        cropType: data.cropType || extras.cropType || ans,
        location: locationStr,
        equipment,
      };

      const meta = {
        name: extras.name,
        locationParts,
      };

      finishJson(finalPayload, meta);
      setData((p) => ({ ...p, equipment }));
      return;
    }
  };

  const startListening = () => {
    if (typeof window === "undefined") return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;

    try {
      const rec = new SR();
      rec.lang = lang === "mr" ? "mr-IN" : lang === "hi" ? "hi-IN" : "en-IN";
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onresult = (e) => {
        const text = e?.results?.[0]?.[0]?.transcript;
        if (text) setInput((p) => (p ? `${p} ${text}` : text));
      };
      rec.onerror = () => {
        setListening(false);
      };
      rec.onend = () => {
        setListening(false);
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
    <div className="fixed bottom-5 right-5 z-[60]">
      {open ? (
        <div className="w-[340px] overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl ring-1 ring-black/5 dark:border-white/10 dark:bg-zinc-950 dark:ring-white/10">
          <div className="flex items-center justify-between border-b border-zinc-200/70 px-4 py-3 dark:border-white/10">
            <div className="text-sm font-semibold text-zinc-900 dark:text-white">{S.title}</div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={reset}
                className="rounded-full px-3 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/10"
              >
                {S.reset}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-zinc-100 dark:hover:bg-white/10"
                aria-label={S.close}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-5 w-5" strokeWidth="2" strokeLinecap="round">
                  <path d="M6 6l12 12" />
                  <path d="M18 6l-12 12" />
                </svg>
              </button>
            </div>
          </div>

          <div className="max-h-[340px] space-y-3 overflow-auto px-4 py-3">
            {messages.map((m, idx) => (
              <div key={idx} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <div
                  className={
                    m.role === "user"
                      ? "max-w-[85%] rounded-2xl bg-emerald-600 px-3 py-2 text-sm text-white"
                      : "max-w-[85%] rounded-2xl bg-zinc-100 px-3 py-2 text-sm text-zinc-900 dark:bg-white/10 dark:text-white"
                  }
                  style={m.isJson ? { fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace", whiteSpace: "pre-wrap" } : undefined}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          {(variant === "farmer" ? step >= 1 && step <= 8 : step >= 1 && step <= 4) ? (
            <div className="border-t border-zinc-200/70 p-3 dark:border-white/10">
              <div className="flex gap-2">
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      onSubmit();
                    }
                  }}
                  placeholder={S.placeholder}
                  className="h-11 flex-1 rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-white/10 dark:bg-zinc-950 dark:text-white"
                />
                <button
                  type="button"
                  onClick={onSubmit}
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
                >
                  {S.send}
                </button>
              </div>

              <div className="mt-2 flex items-center justify-between">
                <div className="text-xs text-zinc-500 dark:text-zinc-400">EN / HI / MR</div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={listening ? stopListening : startListening}
                    className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-semibold text-zinc-800 shadow-sm hover:bg-zinc-50 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-white/5"
                  >
                    {listening ? S.stop : S.mic}
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {!open ? (
        <div
          className={`pointer-events-none mb-2 flex justify-end transition-opacity ${hovering ? "opacity-100" : "opacity-90"}`}
        >
          <div className="rounded-full bg-zinc-950 px-3 py-1 text-xs font-semibold text-white shadow-sm dark:bg-white dark:text-zinc-900">
            {S.clickMe}
          </div>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
        onFocus={() => setHovering(true)}
        onBlur={() => setHovering(false)}
        className="mt-3 inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg ring-1 ring-black/10 hover:bg-emerald-700"
        aria-label={S.openAssistant}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="h-6 w-6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z" />
        </svg>
      </button>
    </div>
  );
}
