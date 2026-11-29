"use client";

/** Per-browser daily AI usage: requests and tokens, kept in localStorage. */

const KEY = "freus-usage-v1";
const EVENT = "freus-usage";

export interface DailyUsage {
  date: string;
  requests: number;
  tokens: number;
  remaining: number | null;
  limit: number | null;
}

const today = () => new Date().toISOString().slice(0, 10);

export function readUsage(): DailyUsage {
  const empty: DailyUsage = { date: today(), requests: 0, tokens: 0, remaining: null, limit: null };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as DailyUsage;
    return parsed.date === today() ? { ...empty, ...parsed } : { ...empty, remaining: parsed.remaining ?? null, limit: parsed.limit ?? null };
  } catch {
    return empty;
  }
}

export function recordUsage(tokens: number, response?: Response): DailyUsage {
  const current = readUsage();
  const limit = Number(response?.headers.get("X-RateLimit-Limit"));
  const remaining = Number(response?.headers.get("X-RateLimit-Remaining"));
  const next: DailyUsage = {
    ...current,
    requests: current.requests + 1,
    tokens: current.tokens + Math.max(0, Math.round(tokens || 0)),
    limit: Number.isFinite(limit) && limit > 0 ? limit : current.limit,
    remaining: Number.isFinite(remaining) && response?.headers.has("X-RateLimit-Remaining") ? remaining : current.remaining,
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(EVENT));
  return next;
}

export function onUsage(listener: () => void): () => void {
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", listener);
  };
}

export function formatTokens(n: number): string {
  return n.toLocaleString("uz-UZ").replace(/,/g, " ");
}
