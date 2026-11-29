"use client";

/**
 * Profile and settings, kept in this browser (localStorage) until server
 * accounts exist. Components read them with usePrefs(); every change is
 * broadcast so all open parts of the site update at once.
 */

import { useSyncExternalStore } from "react";
import type { FormatId } from "@freus/templates/types";
import type { DurationSec, VideoLanguage } from "./studio";

export interface Profile {
  name: string;
  email: string;
  /** Short note about the business; the AI uses it as context. */
  business: string;
  color: string;
}

export type UiLanguage = "uz" | "uz-cyrl" | "ru" | "en";
export type Theme = "dark" | "light" | "system";

export interface Settings {
  uiLanguage: UiLanguage;
  theme: Theme;
  aiLanguage: "auto" | "uz" | "uz-cyrl" | "ru" | "en";
  micLanguage: "uz-UZ" | "ru-RU" | "en-US";
  replyStyle: "short" | "detailed";
  enterToSend: boolean;
  showTokens: boolean;
  saveChat: boolean;
  videoLanguage: VideoLanguage;
  videoFormat: FormatId;
  videoDuration: DurationSec;
  ribbon: boolean;
  typingPlaceholder: boolean;
  reduceMotion: boolean;
  textSize: "s" | "m" | "l";
}

const AVATAR_COLORS = ["#2F6BFF", "#8B5CF6", "#10B981", "#F59E0B", "#EF4444", "#EC4899", "#14B8A6", "#64748B"];

/** Stable avatar colour picked from the name or email. */
export function avatarColor(profile: Profile): string {
  const source = (profile.name.trim() || profile.email.trim()).toLowerCase();
  let hash = 0;
  for (const ch of source) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length]!;
}

export const DEFAULT_PROFILE: Profile = { name: "", email: "", business: "", color: AVATAR_COLORS[0]! };

export const DEFAULT_SETTINGS: Settings = {
  uiLanguage: "uz",
  theme: "dark",
  aiLanguage: "auto",
  micLanguage: "uz-UZ",
  replyStyle: "short",
  enterToSend: true,
  showTokens: true,
  saveChat: false,
  videoLanguage: "uz",
  videoFormat: "16:9",
  videoDuration: 30,
  ribbon: true,
  typingPlaceholder: true,
  reduceMotion: false,
  textSize: "m",
};

const PROFILE_KEY = "freus-profile-v1";
const SETTINGS_KEY = "freus-settings-v1";
export const CHAT_KEY = "freus-chat-v1";
const EVENT = "freus-prefs";

/* ---------- raw access (safe outside React, e.g. inside effects) ---------- */

function readJson<T extends object>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...(JSON.parse(raw) as Partial<T>) } : fallback;
  } catch {
    return fallback;
  }
}

export const readProfile = () => readJson(PROFILE_KEY, DEFAULT_PROFILE);
export const readSettings = (): Settings => {
  const settings = readJson(SETTINGS_KEY, DEFAULT_SETTINGS) as Settings & { uiScript?: "latn" | "cyrl" };
  // Older versions stored only the Uzbek script.
  if (settings.uiScript === "cyrl" && !hasKey(SETTINGS_KEY, "uiLanguage")) settings.uiLanguage = "uz-cyrl";
  delete settings.uiScript;
  // v2: "save chat" became opt-in. Earlier versions stored it with every change.
  if (!hasKey(SETTINGS_KEY, "v")) settings.saveChat = false;
  return settings;
};

function hasKey(key: string, field: string): boolean {
  try {
    return field in (JSON.parse(localStorage.getItem(key) ?? "{}") as object);
  } catch {
    return false;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked or full */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function updateProfile(patch: Partial<Profile>) {
  write(PROFILE_KEY, { ...readProfile(), ...patch });
}

export function updateSettings(patch: Partial<Settings>) {
  write(SETTINGS_KEY, { ...readSettings(), ...patch, v: 2 });
}

export function signOut() {
  write(PROFILE_KEY, { ...DEFAULT_PROFILE, color: readProfile().color });
}

/** Every key this site keeps in the browser. */
export function siteKeys(): string[] {
  const keys: string[] = [];
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key?.startsWith("freus-")) keys.push(key);
    }
  } catch {
    /* ignore */
  }
  return keys;
}

export function clearAllData() {
  for (const key of siteKeys()) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  }
  window.dispatchEvent(new Event(EVENT));
  window.dispatchEvent(new Event("freus-usage"));
}

export function exportData(): string {
  const data: Record<string, unknown> = { app: "FREUS AI", exportedAt: new Date().toISOString() };
  for (const key of siteKeys()) {
    try {
      data[key] = JSON.parse(localStorage.getItem(key) ?? "null");
    } catch {
      data[key] = localStorage.getItem(key);
    }
  }
  return `${JSON.stringify(data, null, 2)}\n`;
}

/* ---------- React hook ---------- */

interface Prefs {
  profile: Profile;
  settings: Settings;
}

const SERVER: Prefs = { profile: DEFAULT_PROFILE, settings: DEFAULT_SETTINGS };
let cacheKey = "";
let cache: Prefs = SERVER;

function snapshot(): Prefs {
  let raw = "";
  try {
    raw = `${localStorage.getItem(PROFILE_KEY) ?? ""}\u0000${localStorage.getItem(SETTINGS_KEY) ?? ""}`;
  } catch {
    return SERVER;
  }
  if (raw !== cacheKey) {
    cacheKey = raw;
    cache = { profile: readProfile(), settings: readSettings() };
  }
  return cache;
}

function subscribe(listener: () => void) {
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

export function usePrefs(): Prefs {
  return useSyncExternalStore(subscribe, snapshot, () => SERVER);
}

/* ---------- display helpers ---------- */

export function displayName(profile: Profile): string {
  return profile.name.trim() || profile.email.trim() || "Mehmon";
}

export function initials(profile: Profile): string {
  const source = profile.name.trim() || profile.email.trim().split("@")[0] || "";
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  const letters = parts.length >= 2 ? `${parts[0]![0]}${parts[1]![0]}` : source.slice(0, 2);
  return letters.toUpperCase() || "?";
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
