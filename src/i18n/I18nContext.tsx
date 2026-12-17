import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Language } from "../types";
import { translate, hasKey } from "./translations";

const LANG_KEY = "mboaagri_lang";

function initialLanguage(): Language {
  // English is the default language. Only an explicit previous choice overrides it.
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === "en" || saved === "fr") return saved;
  } catch { /* ignore */ }
  return "en";
}

interface I18nValue {
  lang: Language;
  setLang: (l: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  /** label("crop", "maize") -> t("crop.maize") when it exists, otherwise the raw value */
  label: (prefix: string, value: string | null | undefined) => string;
}

const Ctx = createContext<I18nValue>({
  lang: "en", setLang: () => {}, t: (k) => k, label: (_p, v) => v ?? "",
});

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(initialLanguage);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const setLang = useCallback((l: Language) => {
    setLangState(l);
    try { localStorage.setItem(LANG_KEY, l); } catch { /* ignore */ }
  }, []);

  const value = useMemo<I18nValue>(() => ({
    lang,
    setLang,
    t: (key, params) => translate(lang, key, params),
    label: (prefix, value) => {
      if (!value) return "";
      const key = `${prefix}.${value}`;
      return hasKey(key) ? translate(lang, key) : value;
    },
  }), [lang, setLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

export const useI18n = () => useContext(Ctx);
