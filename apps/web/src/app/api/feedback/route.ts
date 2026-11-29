import { z } from "zod";
import { clientKey } from "@/lib/ai-limit";

/** 👍/👎 on AI replies. Logged for the site owner (Vercel runtime logs); no user text is stored. */
const schema = z.object({ rating: z.enum(["up", "down"]), reply: z.string().max(600) });
const seen = new Map<string, number[]>();

export async function POST(request: Request) {
  const body = schema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ ok: false }, { status: 400 });
  const key = clientKey(request);
  const now = Date.now();
  const recent = (seen.get(key) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 20) return Response.json({ ok: false }, { status: 429 });
  seen.set(key, [...recent, now]);
  console.info(`[feedback] ${body.data.rating} ${JSON.stringify(body.data.reply.slice(0, 300))}`);
  return Response.json({ ok: true });
}
