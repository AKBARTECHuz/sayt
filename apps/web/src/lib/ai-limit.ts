/** Small per-instance rate limit shared by the AI routes (protects the Gateway budget). */
export const AI_LIMIT = 8;
export const AI_WINDOW_MS = 10 * 60 * 1000;
const hits = new Map<string, number[]>();

export function clientKey(request: Request): string {
  return (request.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() || "local";
}

/** Records a hit; returns how many requests remain in the window, or -1 when over the limit. */
export function takeAiSlot(key: string): number {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((at) => now - at < AI_WINDOW_MS);
  if (recent.length >= AI_LIMIT) {
    hits.set(key, recent);
    return -1;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return AI_LIMIT - recent.length;
}

export const OFF_TOPIC_REPLY =
  "Men faqat video va motion dizayn boʻyicha yordam beraman: reklama, logo animatsiya, Reels, taqdimot va shunga oʻxshash videolar. Qanday video yaratmoqchisiz?";

export function gatewayErrorMessage(error: unknown): { status: number; error: string; code: string } {
  const message = error instanceof Error ? error.message : String(error);
  console.error("[ai] gateway error:", message);
  const setup = /credit card|billing|payment|auth|token|api key|401|403|unauthor/i.test(message);
  return setup
    ? { status: 503, code: "ai_not_enabled", error: "AI xizmati hali faollashtirilmagan. Sayt egasi Vercel AI Gateway'ni yoqishi kerak." }
    : { status: 502, code: "ai_unavailable", error: "AI hozir javob bermadi. Birozdan keyin qayta urinib koʻring." };
}
