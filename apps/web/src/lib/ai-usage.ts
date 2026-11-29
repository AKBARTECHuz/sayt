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
    const history = readHistoryMap();
    history[next.date] = { requests: next.requests, tokens: next.tokens };
    const keep = Object.keys(history).sort().slice(-60);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(Object.fromEntries(keep.map((d) => [d, history[d]]))));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(EVENT));
  return next;
}

/* ---------- per-day history (last 60 days) ---------- */

const HISTORY_KEY = "freus-usage-history-v1";

export interface DayUsage {
  date: string;
  requests: number;
  tokens: number;
}

function readHistoryMap(): Record<string, { requests: number; tokens: number }> {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as Record<string, { requests: number; tokens: number }>) : {};
  } catch {
    return {};
  }
}

/** The last `days` days, oldest first, including days with no use. */
export function readHistory(days = 14): DayUsage[] {
  const map = readHistoryMap();
  const todayUsage = readUsage();
  map[todayUsage.date] = { requests: todayUsage.requests, tokens: todayUsage.tokens };
  const out: DayUsage[] = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i)).toISOString().slice(0, 10);
    out.push({ date: d, requests: map[d]?.requests ?? 0, tokens: map[d]?.tokens ?? 0 });
  }
  return out;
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
