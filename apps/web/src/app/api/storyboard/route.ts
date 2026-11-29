import { generateText, jsonSchema, Output } from "ai";
import { z } from "zod";
import { TEMPLATE_META } from "@/lib/template-data";
import {
  CLIPS_FOR_DURATION,
  DURATIONS,
  MODE_BY_ID,
  PROMPT_MAX,
  type DurationSec,
  type ModeId,
} from "@/lib/studio";
import type { TemplateMeta } from "@/lib/types";
import { AI_LIMIT, OFF_TOPIC_REPLY, clientKey, gatewayErrorMessage, takeAiSlot } from "@/lib/ai-limit";

/**
 * AI director: turns a brief into an ordered storyboard of template clips with
 * their on-screen copy filled in. Runs through Vercel AI Gateway (OIDC on
 * Vercel, or AI_GATEWAY_API_KEY elsewhere). The model never invents numbers:
 * any digits it writes must already appear in the user's brief or brand.
 */

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = process.env.AI_STORYBOARD_MODEL || "anthropic/claude-sonnet-5.5";

const requestSchema = z.object({
  mode: z.enum(["text", "product", "logo", "kinetic", "social", "showcase"]),
  style: z.enum(["3d", "glass", "neon", "cinematic"]).nullable().optional(),
  prompt: z.string().trim().min(8).max(PROMPT_MAX),
  language: z.enum(["uz", "ru", "en"]),
  brandName: z.string().trim().max(40).optional().default(""),
  website: z.string().trim().max(60).optional().default(""),
  format: z.enum(["9:16", "16:9", "1:1", "4:5"]),
  durationSec: z.union([z.literal(15), z.literal(30), z.literal(60), z.literal(90)]),
  templateIds: z.array(z.string().max(40)).max(23).optional().default([]),
  /** "Make it look like this video": the client's chosen reference template. */
  styleId: z.string().max(40).nullable().optional(),
});

/** The reference template first, then the templates closest to it in look. */
function stylePool(styleId: string, format: string): string[] {
  const reference = TEMPLATE_META.find((t) => t.id === styleId);
  if (!reference) return [];
  const score = (t: TemplateMeta) =>
    (t.category === reference.category ? 3 : 0) + t.tags.filter((tag) => reference.tags.includes(tag)).length;
  const close = TEMPLATE_META.filter((t) => t.id !== styleId && t.formats.includes(format as TemplateMeta["formats"][number]))
    .map((t) => ({ id: t.id, score: score(t) }))
    .filter((t) => t.score > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, 5)
    .map((t) => t.id);
  return [styleId, ...close];
}

const NO_TEMPLATES = "Hozircha shablon yoʻq. Video yaratish uchun avval shablon qoʻshing.";

/* ---------- helpers ---------- */
const LANGUAGE_NAME = { uz: "Uzbek (Latin script)", ru: "Russian", en: "English" } as const;

function digitRuns(text: string): string[] {
  return text.match(/\d+/g) ?? [];
}

function fitLength(value: string, max: number | undefined): string {
  const clean = value.replace(/\s+/g, " ").trim();
  if (!max || clean.length <= max) return clean;
  const cut = clean.slice(0, max + 1);
  const space = cut.lastIndexOf(" ");
  const trimmed = (space > max * 0.5 ? cut.slice(0, space) : clean.slice(0, max)).trim();
  return trimmed.replace(/[\s,;:—–-]+$/u, "");
}

function catalogFor(templates: TemplateMeta[]) {
  return templates.map((t) => ({
    id: t.id,
    name: t.name,
    about: t.description,
    scenes: t.scenes.map((s) => s.label),
    length: `${t.minDurationSec}–${t.maxDurationSec}s`,
    fields: t.fields.map((f) => ({
      key: f.key,
      label: f.label,
      type: f.type,
      ...(f.maxLength ? { maxChars: f.maxLength } : {}),
      ...(f.type === "number" ? { min: f.min, max: f.max } : {}),
      ...(f.hint ? { hint: f.hint } : {}),
    })),
  }));
}

function systemPrompt(language: keyof typeof LANGUAGE_NAME, clipRange: [number, number], duration: DurationSec) {
  return [
    "You are the AI director of FREUS AI, a motion-design video studio for businesses in Uzbekistan.",
    "You turn a client's brief into a storyboard: an ordered list of clips. Each clip is one motion template from the catalog with its text fields filled in.",
    "",
    "Rules:",
    `1. Write every on-screen text value in ${LANGUAGE_NAME[language]}.${language === "uz" ? " Use correct Uzbek Latin letters: oʻ and gʻ with ʻ (U+02BB), and ʼ (U+02BC) for the tutuq belgisi, e.g. “maʼlumot”." : ""}`,
    "2. On-screen text is read in a few seconds: short, concrete, confident and professional. Headlines 2–6 words. No hashtags, no emojis, no exclamation marks in a row, no clickbait.",
    "3. Never exceed a field's maxChars. Aim for about 75% of the limit.",
    "4. Use only facts from the brief and brand info. Never invent numbers, prices, discounts, dates, times, statistics, phone numbers, addresses, URLs, people's names or awards.",
    "   If a field asks for something the brief does not give (price, date, website, handle, speaker), write a short neutral line that still fits the label (for example a call to action) and use no digits in it.",
    "   Pick templates with numeric fields (statistics, discounts, countdowns) or event details only when the brief contains those exact facts; copy numbers exactly.",
    "5. Use the brand name exactly as given for brand / company / app name fields.",
    "6. Story structure: a strong opening (hook or brand), then value, benefits or proof, and a clear call to action at the end. Do not repeat the same template unless the catalog is too small or the client chose a look-and-feel reference.",
    `7. The video is about ${duration} seconds: use between ${clipRange[0]} and ${clipRange[1]} clips.`,
    "8. 'purpose': one short line in Uzbek about the clip's role, e.g. “Kirish: brendni tanishtirish”.",
    "9. 'title': a short project title in Uzbek.",
    "10. For each clip, fill every field of that template using the exact field keys. Values are strings (write numbers as digits).",
    "11. Scope: only briefs for a video (an ad, product, brand, logo, event, social post, presentation and similar). If the brief is not a request for a video — for example a general question, homework, code, or anything unrelated — set onTopic to false and return an empty clips array.",
  ].join("\n");
}

function outputSchema(ids: string[]) {
  return jsonSchema<{
    onTopic: boolean;
    title: string;
    clips: { templateId: string; purpose: string; fields: { key: string; value: string }[] }[];
  }>({
    type: "object",
    additionalProperties: false,
    properties: {
      onTopic: { type: "boolean" },
      title: { type: "string" },
      clips: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            templateId: { type: "string", enum: ids },
            purpose: { type: "string" },
            fields: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                properties: { key: { type: "string" }, value: { type: "string" } },
                required: ["key", "value"],
              },
            },
          },
          required: ["templateId", "purpose", "fields"],
        },
      },
    },
    required: ["onTopic", "title", "clips"],
  });
}

export async function POST(request: Request) {
  // No templates installed yet: answer before spending an AI request.
  if (TEMPLATE_META.length === 0) {
    return Response.json({ error: NO_TEMPLATES, code: "no_templates" }, { status: 503 });
  }
  const remaining = takeAiSlot(clientKey(request));
  if (remaining < 0) {
    return Response.json(
      { error: "Juda koʻp soʻrov yuborildi. 10 daqiqadan keyin qayta urinib koʻring.", code: "rate_limited" },
      { status: 429, headers: { "X-RateLimit-Limit": String(AI_LIMIT), "X-RateLimit-Remaining": "0" } },
    );
  }

  let body: z.infer<typeof requestSchema>;
  try {
    body = requestSchema.parse(await request.json());
  } catch {
    return Response.json({ error: "Soʻrov notoʻgʻri: matn 8–1200 belgi boʻlishi kerak." }, { status: 400 });
  }

  const mode = MODE_BY_ID[body.mode as ModeId];
  const reference = body.styleId ? TEMPLATE_META.find((t) => t.id === body.styleId && t.formats.includes(body.format)) : undefined;
  if (body.styleId && !reference) {
    return Response.json({ error: "Tanlangan video bu formatni qoʻllamaydi. Boshqa format tanlang." }, { status: 400 });
  }
  const pool = reference ? stylePool(reference.id, body.format) : body.templateIds.length > 0 ? body.templateIds : TEMPLATE_META.map((t) => t.id);
  const templates = pool
    .map((id) => TEMPLATE_META.find((t) => t.id === id))
    .filter((t): t is TemplateMeta => Boolean(t) && t!.formats.includes(body.format));
  if (templates.length === 0) {
    return Response.json({ error: "Tanlangan formatda mos shablon yoʻq. Boshqa format yoki shablon tanlang." }, { status: 400 });
  }

  const duration = (DURATIONS.includes(body.durationSec as DurationSec) ? body.durationSec : 30) as DurationSec;
  const range = CLIPS_FOR_DURATION[duration];
  const userMessage = [
    `Mode: ${mode.title} — ${mode.description}`,
    body.mode === "logo" && body.style ? `Logo style: ${body.style}` : null,
    `Format: ${body.format}. Target length: ${duration} s.`,
    reference
      ? `Look-and-feel reference chosen by the client: “${reference.name}” (${reference.id}). Open the video with this template and use it more than any other; the other catalog templates are close to it in style.`
      : null,
    `Brand name: ${body.brandName || "(not given)"}`,
    `Website or handle: ${body.website || "(not given)"}`,
    "",
    "Brief from the client:",
    body.prompt,
    "",
    "Template catalog (JSON):",
    JSON.stringify(catalogFor(templates)),
  ]
    .filter((line) => line !== null)
    .join("\n");

  let result: Awaited<ReturnType<typeof generateText>>;
  try {
    result = await generateText({
      model: MODEL,
      system: systemPrompt(body.language, range, duration),
      prompt: userMessage,
      output: Output.object({ schema: outputSchema(templates.map((t) => t.id)) }),
      maxOutputTokens: 4000,
      temperature: 0.6,
      abortSignal: AbortSignal.timeout(55_000),
    });
  } catch (error) {
    const failure = gatewayErrorMessage(error);
    return Response.json({ error: failure.error, code: failure.code }, { status: failure.status });
  }

  const plan = (result as unknown as { output?: { onTopic?: boolean; title?: string; clips?: unknown[] } }).output;
  const usage = {
    input: result.usage?.inputTokens ?? 0,
    output: result.usage?.outputTokens ?? 0,
    total: result.usage?.totalTokens ?? 0,
  };
  if (!plan || !Array.isArray(plan.clips)) {
    return Response.json({ error: "AI javobini oʻqib boʻlmadi. Qayta urinib koʻring.", usage }, { status: 502 });
  }
  if (plan.onTopic === false) {
    return Response.json({ error: OFF_TOPIC_REPLY, code: "off_topic", usage }, { status: 422 });
  }

  /* ---------- validate the plan against the real templates ---------- */
  const allowedDigits = new Set([...digitRuns(body.prompt), ...digitRuns(body.brandName), ...digitRuns(body.website)]);
  const notes: string[] = [];
  const clips: { templateId: string; purpose: string; content: Record<string, string | number> }[] = [];

  for (const raw of plan.clips.slice(0, range[1] + 1)) {
    const clip = raw as { templateId?: string; purpose?: string; fields?: { key?: string; value?: string }[] };
    const meta = templates.find((t) => t.id === clip.templateId);
    if (!meta) continue;
    const given = new Map((clip.fields ?? []).map((f) => [String(f.key ?? ""), String(f.value ?? "")]));
    const content: Record<string, string | number> = {};
    let drop = false;
    for (const field of meta.fields) {
      const value = given.get(field.key) ?? "";
      if (field.type === "number") {
        const digits = value.replace(/[^\d.-]/g, "");
        const numeric = Number(digits);
        const verified = digits.length > 0 && allowedDigits.has(String(Math.trunc(Math.abs(numeric))));
        const inRange =
          Number.isFinite(numeric) &&
          (field.min === undefined || numeric >= field.min) &&
          (field.max === undefined || numeric <= field.max);
        if (!verified || !inRange) {
          drop = true;
          break;
        }
        content[field.key] = numeric;
        continue;
      }
      let text = fitLength(value, field.maxLength);
      if (digitRuns(text).some((run) => !allowedDigits.has(run))) {
        text = "";
        notes.push(`“${meta.name}”: “${field.label}” maydonidagi raqam matningizda yoʻq edi — oʻzingiz toʻldiring.`);
      }
      content[field.key] = text;
    }
    if (drop) {
      notes.push(`“${meta.name}” olib tashlandi: unga kerakli raqamlar matningizda koʻrsatilmagan.`);
      continue;
    }
    clips.push({
      templateId: meta.id,
      purpose: fitLength(String(clip.purpose ?? ""), 80),
      content,
    });
  }

  if (clips.length === 0) {
    return Response.json(
      { error: "AI mos sahna tuza olmadi. Matnni batafsilroq yozing yoki boshqa shablonni tanlang.", notes, usage },
      { status: 422 },
    );
  }

  return Response.json({
    title: fitLength(String(plan.title ?? ""), 60) || "Yangi loyiha",
    clips,
    notes,
    model: MODEL,
    usage,
  }, { headers: { "X-RateLimit-Limit": String(AI_LIMIT), "X-RateLimit-Remaining": String(remaining) } });
}
