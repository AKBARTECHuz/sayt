"use client";

/**
 * Interface language. Strings are written in Uzbek (Latin) and used as keys;
 * Russian and English come from the dictionary. Uzbek Cyrillic needs no
 * dictionary: PrefsEffects transliterates the rendered Latin text.
 */

import { useCallback } from "react";
import { EN, RU } from "./i18n-dict";
import { usePrefs, type UiLanguage } from "./prefs";

export type Vars = Record<string, string | number>;

const fill = (text: string, vars?: Vars) =>
  vars ? text.replace(/\{(\w+)\}/g, (_, key: string) => (key in vars ? String(vars[key]) : `{${key}}`)) : text;

export function translate(lang: UiLanguage, text: string, vars?: Vars): string {
  const dict = lang === "ru" ? RU : lang === "en" ? EN : null;
  let out = dict?.[text] ?? text;
  // "singular||plural" entries pick a form from {n}.
  if (out.includes("||")) {
    const [one, other] = out.split("||") as [string, string];
    out = Number(String(vars?.n ?? "").replace(/\s/g, "")) === 1 ? one : other;
  }
  return fill(out, vars);
}

export type TFunction = (text: string, vars?: Vars) => string;

export function useT(): TFunction {
  const { settings } = usePrefs();
  const lang = settings.uiLanguage;
  return useCallback((text: string, vars?: Vars) => translate(lang, text, vars), [lang]);
}

export function useLang(): UiLanguage {
  return usePrefs().settings.uiLanguage;
}

/** For server components: <T>Matn</T> renders the translated text. */
export function T({ children, vars }: { children: string; vars?: Vars }) {
  const t = useT();
  return <>{t(children, vars)}</>;
}
