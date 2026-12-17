import React from "react";
import { Sprout } from "lucide-react";
import { useI18n } from "../../i18n";

export const Logo: React.FC<{ light?: boolean; className?: string }> = ({ light, className = "" }) => (
  <span className={`inline-flex items-center gap-2.5 ${className}`}>
    <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${light ? "bg-white text-brand-600" : "bg-brand-600 text-white"}`}>
      <Sprout className="w-5 h-5" aria-hidden="true" />
    </span>
    <span className={`font-display text-xl font-extrabold tracking-tight ${light ? "text-white" : "text-ink-950"}`}>MboaAgri</span>
  </span>
);

export const LanguageSwitcher: React.FC<{ onDark?: boolean }> = ({ onDark }) => {
  const { lang, setLang, t } = useI18n();
  return (
    <div role="group" aria-label={t("common.language")} className={`inline-flex rounded-xl p-0.5 border ${onDark ? "border-white/30 bg-white/10" : "border-surface-200 bg-white"}`}>
      {(["en", "fr"] as const).map((l) => (
        <button key={l} type="button" onClick={() => setLang(l)} aria-pressed={lang === l} title={l === "en" ? "English" : "Français"}
          className={`px-3 py-1.5 text-xs font-bold rounded-[10px] transition-colors cursor-pointer ${
            lang === l ? (onDark ? "bg-white text-brand-700" : "bg-brand-600 text-white") : onDark ? "text-white/90 hover:bg-white/10" : "text-ink-700 hover:bg-surface-100"}`}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
};
