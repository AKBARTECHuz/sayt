"use client";

import { useEffect } from "react";
import { usePrefs } from "@/lib/prefs";
import { latinToCyrillic } from "@/lib/uz-translit";

/* Text that must stay as written: brand, code, emails, the video player, user input. */
const SKIP = "script,style,noscript,textarea,input,select,code,pre,svg,[data-no-translit],.player-shell";

/**
 * Applies site-wide settings: motion and text size as <html> attributes, and the
 * Uzbek Cyrillic interface by transliterating visible text in place.
 */
export function PrefsEffects() {
  const { settings } = usePrefs();

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.motion = settings.reduceMotion ? "reduce" : "full";
    root.dataset.textSize = settings.textSize;
  }, [settings.reduceMotion, settings.textSize]);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const apply = () => {
      const theme = settings.theme === "system" ? (media.matches ? "light" : "dark") : settings.theme;
      root.dataset.theme = theme;
      root.style.colorScheme = theme;
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "light" ? "#f6f6f4" : "#0c0c0c");
    };
    apply();
    if (settings.theme !== "system") return;
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [settings.theme]);

  useEffect(() => {
    document.documentElement.lang = { uz: "uz", "uz-cyrl": "uz-Cyrl", ru: "ru", en: "en" }[settings.uiLanguage];
  }, [settings.uiLanguage]);

  useEffect(() => {
    if (settings.uiLanguage !== "uz-cyrl") return;
    const originals = new WeakMap<Node, string>();
    const placeholders = new WeakMap<Element, string>();

    const convertText = (node: Text) => {
      const parent = node.parentElement;
      const value = node.nodeValue;
      if (!parent || !value || !/[A-Za-z]/.test(value) || parent.closest(SKIP)) return;
      const next = latinToCyrillic(value);
      if (next !== value) {
        originals.set(node, value);
        node.nodeValue = next;
      }
    };
    const convertPlaceholder = (el: Element) => {
      const value = el.getAttribute("placeholder");
      if (!value || !/[A-Za-z]/.test(value) || el.closest("[data-no-translit]")) return;
      const next = latinToCyrillic(value);
      if (next !== value) {
        placeholders.set(el, value);
        el.setAttribute("placeholder", next);
      }
    };
    const walk = (start: Node) => {
      if (start.nodeType === Node.TEXT_NODE) return convertText(start as Text);
      if (!(start instanceof Element)) return;
      if (start.hasAttribute("placeholder")) convertPlaceholder(start);
      const walker = document.createTreeWalker(start, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) convertText(n as Text);
      start.querySelectorAll("[placeholder]").forEach(convertPlaceholder);
    };

    walk(document.body);
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === "characterData") convertText(record.target as Text);
        else if (record.type === "attributes") convertPlaceholder(record.target as Element);
        else record.addedNodes.forEach(walk);
      }
    });
    observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["placeholder"] });

    return () => {
      observer.disconnect();
      // Put the Latin text back where React has not replaced it since.
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const original = originals.get(n);
        if (original !== undefined && n.nodeValue === latinToCyrillic(original)) n.nodeValue = original;
      }
      document.querySelectorAll("[placeholder]").forEach((el) => {
        const original = placeholders.get(el);
        if (original !== undefined) el.setAttribute("placeholder", original);
      });
    };
  }, [settings.uiLanguage]);

  return null;
}
