"use client";

import { useEffect, useState } from "react";
import { Check, Download, Share } from "lucide-react";
import { useT } from "@/lib/i18n";

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
declare global {
  interface Window {
    __freusInstall?: InstallPrompt | null;
  }
}

/** Registers the service worker and keeps the browser's install prompt for later. */
export function PwaSetup() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      window.__freusInstall = e as InstallPrompt;
      window.dispatchEvent(new Event("freus-install"));
    };
    const onInstalled = () => {
      window.__freusInstall = null;
      window.dispatchEvent(new Event("freus-install"));
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  return null;
}

/** Settings row control: install button, iOS instructions, or "installed". */
export function InstallButton() {
  const t = useT();
  const [state, setState] = useState<"installed" | "ready" | "ios" | "manual">("manual");
  useEffect(() => {
    const check = () => {
      const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone;
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      setState(standalone ? "installed" : window.__freusInstall ? "ready" : ios ? "ios" : "manual");
    };
    check();
    window.addEventListener("freus-install", check);
    return () => window.removeEventListener("freus-install", check);
  }, []);

  if (state === "installed")
    return (
      <span className="inline-flex items-center gap-1.5 text-[13px]" style={{ color: "var(--success)" }}>
        <Check size={15} aria-hidden /> {t("Oʻrnatilgan")}
      </span>
    );
  if (state === "ios")
    return (
      <span className="inline-flex max-w-[300px] items-start gap-1.5 text-[12.5px] text-muted">
        <Share size={15} className="mt-0.5 shrink-0" aria-hidden /> {t("Safari'da «Ulashish» → «Bosh ekranga qoʻshish»ni bosing.")}
      </span>
    );
  if (state === "manual")
    return <span className="max-w-[300px] text-[12.5px] text-muted">{t("Brauzer menyusidan «Ilovani oʻrnatish»ni tanlang (Chrome, Edge).")}</span>;
  return (
    <button
      type="button"
      className="btn"
      data-size="sm"
      data-variant="primary"
      onClick={async () => {
        const prompt = window.__freusInstall;
        if (!prompt) return;
        await prompt.prompt();
        await prompt.userChoice.catch(() => undefined);
        window.__freusInstall = null;
        window.dispatchEvent(new Event("freus-install"));
      }}
    >
      <Download size={15} aria-hidden /> {t("Oʻrnatish")}
    </button>
  );
}
