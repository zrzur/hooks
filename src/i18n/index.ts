import { createMemo, createSignal } from "solid-js";

import { ar } from "./ar.ts";
import { de } from "./de.ts";
import { en, type Dict, type Key } from "./en.ts";
import { es } from "./es.ts";
import { fr } from "./fr.ts";
import { ru } from "./ru.ts";
import { zhHans } from "./zh-Hans.ts";

export type Lang = "ar" | "en" | "de" | "fr" | "es" | "ru" | "zh-Hans";

export const LANGUAGES: Array<{ code: Lang; name: string }> = [
  { code: "ar", name: "العربية" },
  { code: "en", name: "English" },
  { code: "de", name: "Deutsch" },
  { code: "fr", name: "Français" },
  { code: "es", name: "Español" },
  { code: "ru", name: "Русский" },
  { code: "zh-Hans", name: "简体中文" },
];

const DICTS: Record<Lang, Dict> = { ar, en, de, fr, es, ru, "zh-Hans": zhHans };
const KEY = "zrzur-hooks.lang";

function isLang(value: unknown): value is Lang {
  return typeof value === "string" && value in DICTS;
}

function firstLang(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (isLang(saved)) return saved;
  } catch {
    // storage blocked: use the browser's language
  }
  for (const tag of navigator.languages ?? [navigator.language]) {
    const lower = tag.toLowerCase();
    if (lower.startsWith("zh")) return "zh-Hans";
    const base = lower.split("-")[0];
    if (isLang(base)) return base;
  }
  return "en";
}

const [lang, setLangSignal] = createSignal<Lang>(firstLang());
export { lang };

export function setLang(next: Lang) {
  setLangSignal(next);
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // not saved; it still applies now
  }
}

export const dir = createMemo(() => (lang() === "ar" ? "rtl" : "ltr"));

/** The text for `key` in the current language, with `{name}` parts filled in */
export function t(key: Key, values?: Record<string, string | number>): string {
  const text = DICTS[lang()][key] ?? en[key];
  if (!values) return text;
  return text.replace(/\{(\w+)\}/g, (all, name: string) =>
    name in values ? formatValue(values[name]!) : all,
  );
}

function formatValue(value: string | number): string {
  return typeof value === "number" ? new Intl.NumberFormat(locale()).format(value) : value;
}

/** For Intl: Arabic numbers in Arabic */
export function locale(): string {
  return lang() === "ar" ? "ar" : lang();
}

export type { Key };
