import type { Language } from "../types";

const loc = (lang: Language) => (lang === "fr" ? "fr-FR" : "en-US");

export function formatNumber(n: number | null | undefined, lang: Language, digits = 0): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return new Intl.NumberFormat(loc(lang), { maximumFractionDigits: digits }).format(n);
}

export function formatXAF(n: number | null | undefined, lang: Language): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return `${formatNumber(Math.round(n), lang)} XAF`;
}

export function formatDate(d: string | null | undefined, lang: Language): string {
  if (!d) return "—";
  const date = new Date(d.length <= 10 ? `${d}T00:00:00` : d);
  if (Number.isNaN(date.getTime())) return d;
  return new Intl.DateTimeFormat(loc(lang), { year: "numeric", month: "short", day: "numeric" }).format(date);
}

export const todayISO = () => {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
};

export const REGIONS = ["Adamawa", "Centre", "East", "Far North", "Littoral", "North", "Northwest", "West", "South", "Southwest"] as const;
export const COMMON_CROPS = ["maize", "beans", "tomatoes", "cassava", "plantain", "groundnuts", "cocoa", "coffee", "yams", "rice", "other"] as const;
