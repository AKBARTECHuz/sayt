"use client";

/**
 * History of videos made in the studio (kept in this browser). Every successful
 * "Video yaratish" adds an entry; later edits to the same project update it.
 */

import { useSyncExternalStore } from "react";
import type { FormatId, MotionLevel } from "@freus/templates/types";
import type { StudioClip } from "@/components/studio/project";
import type { DurationSec, VideoLanguage } from "./studio";

export interface SavedVideo {
  id: string;
  title: string;
  prompt: string;
  createdAt: string;
  updatedAt: string;
  format: FormatId;
  durationSec: DurationSec;
  seconds: number;
  language: VideoLanguage;
  styleId: string | null;
  motion: MotionLevel;
  /** Dropped when too large for browser storage. */
  logo: string | null;
  clips: StudioClip[];
}

const KEY = "freus-videos-v1";
const EVENT = "freus-videos";
const MAX = 30;
const MAX_LOGO = 300_000;
export const STUDIO_KEY = "freus-studio-v2";

function read(): SavedVideo[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as SavedVideo[]) : [];
    return Array.isArray(list) ? list.filter((v) => v && typeof v.id === "string" && Array.isArray(v.clips)) : [];
  } catch {
    return [];
  }
}

function write(list: SavedVideo[]) {
  const sorted = [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(sorted));
  } catch {
    // Storage full: keep the newest half without logos rather than lose the entry.
    try {
      localStorage.setItem(KEY, JSON.stringify(sorted.slice(0, Math.ceil(sorted.length / 2)).map((v) => ({ ...v, logo: null }))));
    } catch {
      /* give up silently */
    }
  }
  window.dispatchEvent(new Event(EVENT));
}

export function newVideoId(): string {
  return `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Insert or update by id. */
export function saveVideo(entry: Omit<SavedVideo, "createdAt" | "updatedAt"> & { createdAt?: string }) {
  const list = read();
  const now = new Date().toISOString();
  const existing = list.find((v) => v.id === entry.id);
  const logo = entry.logo && entry.logo.length <= MAX_LOGO ? entry.logo : null;
  if (existing) {
    // Opening a project re-saves it; only a real change should move it to the top.
    const { createdAt: _c, updatedAt: _u, ...before } = existing;
    const { createdAt: _n, ...after } = { ...entry, logo };
    if (JSON.stringify(before) === JSON.stringify({ ...before, ...after })) return;
  }
  const next: SavedVideo = { ...entry, logo, createdAt: existing?.createdAt ?? entry.createdAt ?? now, updatedAt: now };
  write([next, ...list.filter((v) => v.id !== entry.id)]);
}

export function removeVideo(id: string) {
  write(read().filter((v) => v.id !== id));
}

export function duplicateVideo(id: string, suffix: string): SavedVideo | null {
  const source = read().find((v) => v.id === id);
  if (!source) return null;
  const now = new Date().toISOString();
  const copy: SavedVideo = { ...source, id: newVideoId(), title: `${source.title} ${suffix}`.trim(), createdAt: now, updatedAt: now };
  write([copy, ...read()]);
  return copy;
}

/** Puts a saved video into the studio's working state. */
export function loadIntoStudio(video: SavedVideo) {
  try {
    localStorage.setItem(
      STUDIO_KEY,
      JSON.stringify({
        historyId: video.id,
        styleId: video.styleId,
        prompt: video.prompt,
        language: video.language,
        logo: video.logo,
        format: video.format,
        durationSec: video.durationSec,
        motion: video.motion,
        title: video.title,
        clips: video.clips,
      }),
    );
  } catch {
    /* storage blocked */
  }
}

/* ---------- React ---------- */

let cacheRaw: string | null = "";
let cache: SavedVideo[] = [];
const EMPTY: SavedVideo[] = [];

function snapshot(): SavedVideo[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    cache = read();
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

export function useVideos(): SavedVideo[] {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY);
}
