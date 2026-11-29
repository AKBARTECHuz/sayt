"use client";

import "./profile.css";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ChartColumn, Check, ChevronDown, History, Languages, LogOut, MessageSquarePlus, Settings, Sparkles, UserRound } from "lucide-react";
import { formatTokens, onUsage, readUsage, type DailyUsage } from "@/lib/ai-usage";
import { useT } from "@/lib/i18n";
import { CHAT_KEY, avatarColor, displayName, initials, signOut, updateSettings, usePrefs, type UiLanguage } from "@/lib/prefs";

const UI_LANGUAGES: { value: UiLanguage; label: string }[] = [
  { value: "uz", label: "Oʻzbekcha" },
  { value: "uz-cyrl", label: "Ўзбекча" },
  { value: "ru", label: "Русский" },
  { value: "en", label: "English" },
];

export function Avatar({ size = 30 }: { size?: number }) {
  const { profile } = usePrefs();
  const known = Boolean(profile.name.trim() || profile.email.trim());
  return (
    <span className="pf-avatar" style={{ width: size, height: size, background: known ? avatarColor(profile) : "var(--pf-empty, #2a2a2d)", fontSize: size * 0.38 }} aria-hidden="true" data-no-translit>
      {known ? initials(profile) : <UserRound size={size * 0.55} />}
    </span>
  );
}

/** Corner profile chip with a Claude-style menu: settings, usage, language, new chat. */
export function ProfileMenu({ compact = false }: { compact?: boolean }) {
  const { profile, settings } = usePrefs();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [usage, setUsage] = useState<DailyUsage | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const known = Boolean(profile.name.trim() || profile.email.trim());
  const t = useT();

  useEffect(() => {
    setUsage(readUsage());
    return onUsage(() => setUsage(readUsage()));
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      const items = Array.from(root.current?.querySelectorAll<HTMLElement>("[role=menuitem],[role=menuitemradio]") ?? []);
      const index = items.indexOf(document.activeElement as HTMLElement);
      if (e.key === "Escape") {
        setOpen(false);
        root.current?.querySelector<HTMLElement>(".pf-chip")?.focus();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        items[(index + 1) % items.length]?.focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        items[(index - 1 + items.length) % items.length]?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    const first = root.current?.querySelector<HTMLElement>("[role=menuitem]");
    first?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const newChat = () => {
    try {
      localStorage.removeItem(CHAT_KEY);
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event("freus-new-chat"));
    setOpen(false);
    if (pathname !== "/") router.push("/");
  };

  const limit = usage?.limit ?? 8;
  const left = usage?.remaining ?? limit;

  return (
    <div ref={root} className="pf-root">
      <button
        type="button"
        className="pf-chip"
        data-compact={compact || undefined}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${t("Profil")}: ${known ? displayName(profile) : t("Mehmon")}`}
        onClick={() => setOpen((o) => !o)}
      >
        <Avatar size={compact ? 32 : 28} />
        {compact ? null : (
          <>
            <span className="pf-chip-name" data-no-translit={known ? true : undefined}>
              {known ? displayName(profile) : t("Profil")}
            </span>
            <ChevronDown size={15} className="pf-chip-caret" aria-hidden />
          </>
        )}
      </button>

      {open ? (
        <div id={menuId} className="pf-menu" role="menu" aria-label={t("Profil menyusi")}>
          <div className="pf-head">
            <Avatar size={38} />
            <div className="min-w-0">
              <p className="pf-name" data-no-translit={profile.name.trim() ? true : undefined}>
                {known ? profile.name.trim() || t("Ism kiritilmagan") : t("Mehmon")}
              </p>
              {profile.email.trim() ? (
                <p className="pf-email" data-no-translit>
                  {profile.email.trim()}
                </p>
              ) : (
                <Link href="/sozlamalar?bolim=profil" className="pf-email pf-link" role="menuitem">
                  {t("Profilni toʻldiring")}
                </Link>
              )}
            </div>
          </div>

          <Link href="/sozlamalar?bolim=foydalanish" className="pf-usage" role="menuitem">
            <span className="pf-usage-row">
              <span>{t("Bugun")}</span>
              <span className="tabular-nums">
                {t("{n} soʻrov", { n: usage?.requests ?? 0 })} · {t("{n} token", { n: formatTokens(usage?.tokens ?? 0) })}
              </span>
            </span>
            <span className="pf-bar" aria-hidden="true">
              <span style={{ transform: `scaleX(${Math.max(0, Math.min(1, left / limit))})` }} />
            </span>
            <span className="pf-usage-note">
              {t("Limit: {left}/{limit} soʻrov · 10 daqiqa", { left, limit })}
            </span>
          </Link>

          <div className="pf-sep" />
          <Link href="/sozlamalar" className="pf-item" role="menuitem">
            <Settings size={16} aria-hidden /> {t("Sozlamalar")}
          </Link>
          <Link href="/sozlamalar?bolim=foydalanish" className="pf-item" role="menuitem">
            <ChartColumn size={16} aria-hidden /> {t("Foydalanish")}
          </Link>
          <Link href="/tarix" className="pf-item" role="menuitem">
            <History size={16} aria-hidden /> {t("Tarix")}
          </Link>
          <button type="button" className="pf-item" role="menuitem" onClick={newChat}>
            <MessageSquarePlus size={16} aria-hidden /> {t("Yangi suhbat")}
          </button>
          <Link href="/yaratish" className="pf-item" role="menuitem">
            <Sparkles size={16} aria-hidden /> {t("Video yaratish")}
          </Link>

          <div className="pf-sep" />
          <p className="pf-label">
            <Languages size={14} aria-hidden /> {t("Interfeys tili")}
          </p>
          {UI_LANGUAGES.map((option) => (
            <button
              key={option.value}
              type="button"
              className="pf-item pf-radio"
              role="menuitemradio"
              aria-checked={settings.uiLanguage === option.value}
              onClick={() => updateSettings({ uiLanguage: option.value })}
              data-no-translit
            >
              {option.label} {settings.uiLanguage === option.value ? <Check size={15} aria-hidden /> : null}
            </button>
          ))}

          {known ? (
            <>
              <div className="pf-sep" />
              <button
                type="button"
                className="pf-item pf-danger"
                role="menuitem"
                onClick={() => {
                  signOut();
                  setOpen(false);
                }}
              >
                <LogOut size={16} aria-hidden /> {t("Chiqish")}
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
