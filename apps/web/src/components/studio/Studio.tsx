"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { PlayerRef } from "@remotion/player";
import {
  ChevronDown,
  CircleCheck,
  Download,
  ImagePlus,
  LoaderCircle,
  RotateCcw,
  Trash2,
  TriangleAlert,
  WandSparkles,
} from "lucide-react";
import { getTemplate } from "@freus/templates/registry";
import { CLIP_TRANSITION_FRAMES, clipStarts, projectFrames, type ProjectProps } from "@freus/templates/ProjectVideo";
import type { FormatId, MotionLevel } from "@freus/templates/types";
import { LivePreview } from "@/components/catalog/LivePreview";
import { FormatIcon, Segmented } from "@/components/ui/Segmented";
import { formatTokens, recordUsage } from "@/lib/ai-usage";
import { readSettings } from "@/lib/prefs";
import { newVideoId, saveVideo } from "@/lib/video-history";
import { DURATIONS, FORMAT_OPTIONS, LANGUAGES, PROMPT_MAX, type DurationSec, type VideoLanguage } from "@/lib/studio";
import type { TemplateMeta } from "@/lib/types";
import { cyrillicToLatin, hasCyrillic, latinToCyrillic } from "@/lib/uz-translit";
import { ClipList } from "./ClipList";
import { ProjectPlayer } from "./ProjectPlayer";
import { ScanLoader } from "./ScanLoader";
import { checkProject, fitDurations, projectSeconds, uid, type StudioClip } from "./project";
import { useT } from "@/lib/i18n";

/* ------------------------------------------------------------------ state */

interface StudioState {
  /** Entry in the video history this project belongs to. */
  historyId: string | null;
  /** Template the video should look like; null lets the AI choose. */
  styleId: string | null;
  prompt: string;
  language: VideoLanguage;
  logo: string | null;
  format: FormatId;
  durationSec: DurationSec;
  motion: MotionLevel;
  title: string;
  clips: StudioClip[];
}

const INITIAL: StudioState = {
  historyId: null,
  styleId: null,
  prompt: "",
  language: "uz",
  logo: null,
  format: "16:9",
  durationSec: 30,
  motion: "smooth",
  title: "",
  clips: [],
};

const STORAGE_KEY = "freus-studio-v2";
const LEGACY_KEY = "freus-studio-v1";

const NO_TEMPLATES = "Hozircha shablon yoʻq. Video yaratish uchun avval shablon qoʻshing.";

const STEPS = ["Ssenariy tahlil qilinmoqda", "Sahnalar va vaqt rejalashtirilmoqda", "Matnlar ekranga moslanmoqda", "Video yigʻilmoqda"];

type AiState =
  | { status: "idle" }
  | { status: "loading"; step: number }
  | { status: "done"; tokens: number; notes?: string[] }
  | { status: "error"; message: string; notes?: string[] };

const reduceMotion = () =>
  typeof window !== "undefined" && (window.matchMedia("(prefers-reduced-motion: reduce)").matches || readSettings().reduceMotion);

function fmt(seconds: number) {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** A new project, with the defaults from Settings → Studio. */
function freshState(): StudioState {
  const prefs = readSettings();
  return {
    ...INITIAL,
    language: LANGUAGES.some((l) => l.value === prefs.videoLanguage) ? prefs.videoLanguage : INITIAL.language,
    format: FORMAT_OPTIONS.some((f) => f.value === prefs.videoFormat) ? prefs.videoFormat : INITIAL.format,
    durationSec: DURATIONS.includes(prefs.videoDuration) ? prefs.videoDuration : INITIAL.durationSec,
  };
}

function restore(templates: TemplateMeta[]): StudioState {
  const read = (key: string) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as Partial<StudioState>) : null;
    } catch {
      return null;
    }
  };
  const saved = read(STORAGE_KEY) ?? read(LEGACY_KEY) ?? {};
  const ids = new Set(templates.map((t) => t.id));
  const defaults = freshState();
  return {
    historyId: typeof saved.historyId === "string" ? saved.historyId : null,
    styleId: typeof saved.styleId === "string" && ids.has(saved.styleId) ? saved.styleId : null,
    prompt: typeof saved.prompt === "string" ? saved.prompt.slice(0, PROMPT_MAX) : "",
    language: LANGUAGES.some((l) => l.value === saved.language) ? (saved.language as VideoLanguage) : defaults.language,
    logo: typeof saved.logo === "string" ? saved.logo : null,
    format: FORMAT_OPTIONS.some((f) => f.value === saved.format) ? (saved.format as FormatId) : defaults.format,
    durationSec: DURATIONS.includes(saved.durationSec as DurationSec) ? (saved.durationSec as DurationSec) : defaults.durationSec,
    motion: (saved.motion as MotionLevel) ?? "smooth",
    title: typeof saved.title === "string" ? saved.title : "",
    clips: Array.isArray(saved.clips) ? saved.clips.filter((c) => c && getTemplate(c.templateId)) : [],
  };
}

const convertContent = (content: Record<string, string | number>, to: "cyrl" | "latn") => {
  const next: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(content)) {
    next[key] = typeof value === "string" ? (to === "cyrl" ? latinToCyrillic(value) : cyrillicToLatin(value)) : value;
  }
  return next;
};

function Field({ label, hint, htmlFor, children }: { label: string; hint?: string; htmlFor?: string; children: React.ReactNode }) {
  const t = useT();
  label = t(label);
  hint = hint === undefined ? undefined : t(hint);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="text-[13px] font-medium">
            {label}
          </label>
        ) : (
          <span className="text-[13px] font-medium">{label}</span>
        )}
        {hint ? <span className="text-[11.5px] text-faint">{hint}</span> : null}
      </div>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ studio */

export function Studio({ templates }: { templates: TemplateMeta[] }) {
  const metaById = useMemo(() => new Map(templates.map((t) => [t.id, t])), [templates]);
  const groups = useMemo(() => {
    const map = new Map<string, TemplateMeta[]>();
    for (const t of templates) map.set(t.category, [...(map.get(t.category) ?? []), t]);
    return [...map.entries()];
  }, [templates]);

  const t = useT();
  const [state, setState] = useState<StudioState>(INITIAL);
  const [hydrated, setHydrated] = useState(false);
  const [ai, setAi] = useState<AiState>({ status: "idle" });
  const [autoRun, setAutoRun] = useState(false);
  const [playPending, setPlayPending] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [activeClip, setActiveClip] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [progress, setProgressState] = useState(0);
  const [opening, setOpening] = useState(false);
  const [revealKey, setRevealKey] = useState(0);
  const progressRef = useRef(0);
  const playerRef = useRef<PlayerRef | null>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const say = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  }, []);

  const setProgress = (value: number) => {
    progressRef.current = value;
    setProgressState(value);
  };
  /** Runs the counter from where it is to 100 %, then resolves. */
  const finishProgress = () =>
    new Promise<void>((resolve) => {
      const from = progressRef.current;
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / 650);
        setProgress(from + (100 - from) * (1 - (1 - t) ** 3));
        if (t < 1) requestAnimationFrame(tick);
        else window.setTimeout(resolve, 300);
      };
      requestAnimationFrame(tick);
    });

  /** Runs a state change inside a view transition, so the video frame resizes smoothly. */
  const morph = (change: () => void) => {
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (!doc.startViewTransition || reduceMotion()) return change();
    doc.startViewTransition(() => flushSync(change));
  };

  const set = <K extends keyof StudioState>(key: K, value: StudioState[K]) => setState((s) => ({ ...s, [key]: value }));

  /* ---------- restore, ?shablon, ?ai, autosave ---------- */
  useEffect(() => {
    let restored = restore(templates);
    const params = new URLSearchParams(window.location.search);
    const wanted = params.get("shablon");
    const meta = wanted ? templates.find((t) => t.id === wanted) : undefined;
    if (meta) restored = { ...restored, styleId: meta.id, format: meta.formats.includes(restored.format) ? restored.format : meta.formats[0]! };
    setState(restored);
    setHydrated(true);
    window.dispatchEvent(new Event("freus-studio-ready"));
    if (params.get("ai") === "1") {
      params.delete("ai");
      const query = params.toString();
      window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
      if (restored.prompt.trim().length >= 8) setAutoRun(true);
    }
  }, [templates]);

  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      if (state.historyId && state.clips.length) {
        saveVideo({
          id: state.historyId,
          title: state.title || state.prompt.slice(0, 60) || "Video",
          prompt: state.prompt,
          format: state.format,
          durationSec: state.durationSec,
          seconds: Number(projectSeconds(state.clips).toFixed(1)),
          language: state.language,
          styleId: state.styleId,
          motion: state.motion,
          logo: state.logo,
          clips: state.clips,
        });
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, logo: null }));
        } catch {
          /* storage full */
        }
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [state, hydrated]);

  /* ---------- derived ---------- */
  const style = state.styleId ? metaById.get(state.styleId) : undefined;
  const formatOk = (format: FormatId) => !style || style.formats.includes(format);
  const renderClips = useMemo(
    () =>
      state.clips.map((clip) => {
        const meta = metaById.get(clip.templateId);
        return meta ? { ...clip, theme: meta.theme, fontId: meta.catalog.defaultFontId } : clip;
      }),
    [state.clips, metaById],
  );
  const firstMeta = state.clips[0] ? metaById.get(state.clips[0].templateId) : undefined;
  const project: ProjectProps = {
    format: state.format,
    theme: firstMeta?.theme ?? style?.theme ?? { primary: "#05070D", secondary: "#14213D", accent: "#2F6BFF" },
    fontId: firstMeta?.catalog.defaultFontId ?? "montserrat",
    logo: state.logo,
    motion: state.motion,
    clips: renderClips,
  };
  const frames = state.clips.length ? projectFrames(state.clips) : 30;
  const starts = useMemo(() => clipStarts(state.clips), [state.clips]);
  const seconds = projectSeconds(state.clips);
  const checks = useMemo(
    () => checkProject({ clips: state.clips, format: state.format, theme: project.theme, targetSec: state.durationSec, metaById, t }),
    [state.clips, state.format, project.theme, state.durationSec, metaById, t],
  );
  const problems = checks.filter((c) => c.level !== "ok");
  const issueIds = useMemo(() => new Set(problems.filter((p) => p.level === "error").map((e) => e.clipId).filter(Boolean) as string[]), [problems]);
  const isCyrillic = state.clips.some((c) => Object.values(c.content).some((v) => typeof v === "string" && hasCyrillic(v)));
  const loading = ai.status === "loading";

  /* ---------- actions ---------- */
  const chooseStyle = (id: string) => {
    const meta = id ? metaById.get(id) : undefined;
    setState((s) => ({ ...s, styleId: meta?.id ?? null, format: meta && !meta.formats.includes(s.format) ? meta.formats[0]! : s.format }));
  };

  const chooseDuration = (durationSec: DurationSec) =>
    setState((s) => ({ ...s, durationSec, clips: s.clips.length ? fitDurations(s.clips, durationSec).clips : s.clips }));

  const onLogo = async (file: File | undefined) => {
    setLogoError(null);
    if (!file) return;
    if (!["image/png", "image/webp", "image/jpeg", "image/svg+xml"].includes(file.type)) return setLogoError("PNG, WEBP, JPG yoki SVG yuklang.");
    if (file.size > 3 * 1024 * 1024) return setLogoError("Fayl 3 MB dan kichik boʻlsin.");
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    }).catch(() => null);
    if (dataUrl) set("logo", dataUrl);
    else setLogoError("Faylni oʻqib boʻlmadi.");
  };

  const generate = async () => {
    if (templates.length === 0) {
      setAi({ status: "error", message: NO_TEMPLATES });
      return;
    }
    if (state.prompt.trim().length < 8) {
      setAi({ status: "error", message: "Ssenariyni yozing: biznesingiz va video maqsadi haqida kamida bitta jumla." });
      document.getElementById("ssenariy")?.focus();
      return;
    }
    setAi({ status: "loading", step: 0 });
    setProgress(1);
    window.setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    // The server answers in one piece, so the counter eases toward 94 % while it works
    // (about 66 % at 10 s, 86 % at 20 s) and runs to 100 % once the answer arrives.
    const ticker = window.setInterval(() => {
      const next = Math.min(94, progressRef.current + Math.max(0.03, (94 - progressRef.current) * 0.012));
      setProgress(next);
      setAi((a) => (a.status === "loading" && a.step < 3 ? { ...a, step: next < 30 ? 0 : next < 62 ? 1 : 2 } : a));
    }, 100);
    try {
      const response = await fetch("/api/storyboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "text",
          style: null,
          prompt: state.prompt,
          language: state.language === "uz-cyrl" ? "uz" : state.language,
          brandName: "",
          website: "",
          format: state.format,
          durationSec: state.durationSec,
          templateIds: [],
          styleId: state.styleId,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        notes?: string[];
        title?: string;
        usage?: { total?: number };
        clips?: { templateId: string; purpose: string; content: Record<string, string | number> }[];
      };
      const tokens = data.usage?.total ?? 0;
      if (tokens) recordUsage(tokens, response);
      window.clearInterval(ticker);
      if (!response.ok || !data.clips) {
        setAi({ status: "error", message: data.error ?? "AI javob bermadi.", notes: data.notes });
        return;
      }
      setAi({ status: "loading", step: 3 });
      const clips: StudioClip[] = data.clips
        .filter((c) => metaById.has(c.templateId))
        .map((c) => ({
          id: uid(),
          templateId: c.templateId,
          content: state.language === "uz-cyrl" ? convertContent(c.content, "cyrl") : c.content,
          sceneDurations: metaById.get(c.templateId)!.scenes.map((s) => s.defaultSec),
          purpose: c.purpose,
        }));
      const fitted = fitDurations(clips, state.durationSec).clips;
      await finishProgress();
      // The viewfinder opens (corners spread, beam fades) and the video comes out of it.
      setOpening(true);
      await new Promise((r) => window.setTimeout(r, reduceMotion() ? 0 : 520));
      setOpening(false);
      setRevealKey((k) => k + 1);
      // A new generation is a new entry in the history (autosave writes it).
      setState((s) => ({ ...s, historyId: newVideoId(), title: data.title ?? s.title, clips: fitted }));
      setAi({ status: "done", tokens, notes: data.notes });
      setPlayPending(true);
    } catch {
      setAi({ status: "error", message: "Internet aloqasini tekshirib, qayta urinib koʻring." });
    } finally {
      window.clearInterval(ticker);
    }
  };

  /* Start playback once the (lazy) player has mounted. */
  useEffect(() => {
    if (!playPending) return;
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      const player = playerRef.current;
      if (player) {
        player.seekTo(0);
        player.play();
        setPlayPending(false);
        window.clearInterval(timer);
      } else if (tries > 40) {
        setPlayPending(false);
        window.clearInterval(timer);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [playPending]);

  useEffect(() => {
    if (!autoRun || !hydrated) return;
    setAutoRun(false);
    void generate();
    // generate reads the restored state of this render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRun, hydrated]);

  const updateClip = (id: string, patch: Partial<StudioClip>) =>
    setState((s) => ({ ...s, clips: s.clips.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
  const moveClip = (from: number, to: number) =>
    setState((s) => {
      if (to < 0 || to >= s.clips.length) return s;
      const clips = [...s.clips];
      const [item] = clips.splice(from, 1);
      clips.splice(to, 0, item!);
      return { ...s, clips };
    });
  const duplicateClip = (id: string) =>
    setState((s) => {
      const index = s.clips.findIndex((c) => c.id === id);
      if (index < 0) return s;
      const source = s.clips[index]!;
      const clips = [...s.clips];
      clips.splice(index + 1, 0, { ...source, id: uid(), content: { ...source.content }, sceneDurations: [...source.sceneDurations] });
      return { ...s, clips };
    });
  const removeClip = (id: string) => setState((s) => ({ ...s, clips: s.clips.filter((c) => c.id !== id) }));
  const replaceTemplate = (id: string, templateId: string) => {
    const meta = metaById.get(templateId);
    if (!meta) return;
    setState((s) => ({
      ...s,
      clips: s.clips.map((c) => {
        if (c.id !== id) return c;
        const content: Record<string, string | number> = {};
        for (const field of meta.fields) content[field.key] = c.content[field.key] ?? meta.demoData[field.key] ?? "";
        return { ...c, templateId, content, sceneDurations: meta.scenes.map((sc) => sc.defaultSec) };
      }),
    }));
  };
  const focusClip = (id: string) => {
    const index = state.clips.findIndex((c) => c.id === id);
    setActiveClip(id);
    if (index >= 0) playerRef.current?.seekTo(index === 0 ? 0 : (starts[index] ?? 0) + CLIP_TRANSITION_FRAMES + 2);
  };
  const toggleScript = () => {
    const to = isCyrillic ? "latn" : "cyrl";
    setState((s) => ({ ...s, clips: s.clips.map((c) => ({ ...c, content: convertContent(c.content, to) })) }));
    say(to === "cyrl" ? "Barcha matnlar kirillchaga oʻtkazildi." : "Barcha matnlar lotinchaga oʻtkazildi.");
  };

  const exportProject = () => {
    const plan = {
      app: "FREUS AI",
      version: 2,
      title: state.title || "Yangi loyiha",
      format: state.format,
      fps: 30,
      motion: state.motion,
      styleId: state.styleId,
      logo: state.logo,
      clips: state.clips.map(({ templateId, content, sceneDurations, purpose }) => ({ templateId, purpose, content, sceneDurations })),
      durationSec: Number(seconds.toFixed(2)),
    };
    const blob = new Blob([`${JSON.stringify(plan, null, 2)}\n`], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(state.title || "freus-loyiha").toLowerCase().replace(/[^a-z0-9ʻʼ'-]+/gi, "-").replace(/^-|-$/g, "") || "freus-loyiha"}.freus.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    say("Loyiha fayli yuklab olindi.");
  };

  const startOver = () => {
    setState(freshState());
    setAi({ status: "idle" });
    setEditOpen(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LEGACY_KEY);
    } catch {
      /* ignore */
    }
    say("Yangi loyiha boshlandi.");
  };

  /* ------------------------------------------------------------------ view */
  const previewFormat: FormatId = style && !style.formats.includes(state.format) ? style.formats[0]! : state.format;
  const previewWidth = previewFormat === "9:16" ? 200 : previewFormat === "4:5" ? 260 : previewFormat === "1:1" ? 280 : undefined;

  return (
    <div className="container-page pb-20 pt-8 md:pt-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-[13px] font-medium text-[var(--accent)]">{t("Yaratish studiyasi")}</p>
          <h1 className="mt-1 text-[30px] font-semibold leading-tight tracking-tight md:text-[38px]">{state.title || t("Video yaratish")}</h1>
          <p className="mt-2 text-[15px] text-muted">{t("Logoni yuklang va qisqacha yozing — AI maʼlumotlarni tahlil qilib, videoni tuzadi.")}</p>
        </div>
        <button type="button" className="btn" data-variant="ghost" onClick={startOver}>
          <RotateCcw size={16} /> {t("Yangi loyiha")}
        </button>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:items-start">
        {/* ============================================================ form */}
        <form
          className="studio-form card flex min-w-0 flex-col gap-6 p-5 md:p-6"
          onSubmit={(e) => {
            e.preventDefault();
            void generate();
          }}
          aria-label={t("Video sozlamalari")}
        >
          {templates.length === 0 ? (
            <div className="rounded-[14px] border border-dashed border-[var(--border-strong)] bg-[var(--surface-2)] p-4" role="status">
              <p className="text-[14px] font-semibold">{t("Hozircha shablon yoʻq")}</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                {t("Video shablonlar asosida yigʻiladi. Shablon qoʻshilgach, bu yerda «Qaysi videoga oʻxshasin» roʻyxati paydo boʻladi va «Video yaratish» ishlaydi.")}
              </p>
            </div>
          ) : (
          <Field label="Qaysi videoga oʻxshasin" htmlFor="style" hint={t("{n} ta namuna", { n: templates.length })}>
            <select id="style" className="input" value={state.styleId ?? ""} onChange={(e) => chooseStyle(e.target.value)}>
                <option value="">{t("AI oʻzi tanlasin")}</option>
                {groups.map(([category, list]) => (
                  <optgroup key={category} label={category}>
                    {list.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
            </select>
            {style ? (
              <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-2)] p-3">
                <div
                  className="relative mx-auto w-full overflow-hidden rounded-[10px] bg-black"
                  style={{ aspectRatio: previewFormat.replace(":", " / "), maxWidth: previewWidth }}
                >
                  <LivePreview key={`${style.id}-${previewFormat}`} template={style} format={previewFormat} />
                </div>
                <p className="mt-2.5 text-[12.5px] leading-snug text-muted">
                  <span className="font-medium text-[var(--text)]">{style.name}</span> — {style.description}
                </p>
                <p className="mt-1 text-[11.5px] text-faint">{t("Namuna matn bilan koʻrsatilmoqda. Sizning videongizda matn ssenariydan olinadi.")}</p>
              </div>
            ) : (
              <p className="text-[12px] text-faint">AI ssenariyga qarab {templates.length} ta namunadan eng moslarini tanlaydi.</p>
            )}
          </Field>
          )}

          <Field label="Logo" hint="PNG, WEBP, JPG yoki SVG · 3 MB gacha">
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="btn" onClick={() => logoInput.current?.click()}>
                <ImagePlus size={16} /> {state.logo ? t("Almashtirish") : t("Logo yuklash")}
              </button>
              {state.logo ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={state.logo} alt={t("Yuklangan logo")} className="h-10 w-auto max-w-[120px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] object-contain px-2" />
                  <button type="button" className="btn" data-variant="ghost" data-size="icon" aria-label={t("Logoni olib tashlash")} onClick={() => set("logo", null)}>
                    <Trash2 size={16} />
                  </button>
                </>
              ) : (
                <span className="text-[12px] text-faint">{t("Ixtiyoriy · shaffof fon tavsiya etiladi")}</span>
              )}
              <input ref={logoInput} type="file" accept="image/png,image/webp,image/jpeg,image/svg+xml" className="sr-only" onChange={(e) => void onLogo(e.target.files?.[0])} />
            </div>
            {logoError ? (
              <p className="text-[12px]" style={{ color: "var(--danger)" }} role="alert">
                {t(logoError)}
              </p>
            ) : null}
          </Field>

          <Field label="Ssenariy" htmlFor="ssenariy" hint={`${state.prompt.length}/${PROMPT_MAX}`}>
            <textarea
              id="ssenariy"
              className="input"
              rows={5}
              maxLength={PROMPT_MAX}
              value={state.prompt}
              placeholder={t("Qisqacha yozing: biznesingiz, nimani koʻrsatish kerak va video maqsadi. Masalan: “Sharq Choy” choyxonasi, Toshkent. Palov va koʻk choy. Maqsad — Instagramdan buyurtma olish.")}
              onChange={(e) => set("prompt", e.target.value)}
            />
            <p className="text-[11.5px] text-faint">{t("Narx, chegirma, sana kabi raqamlar faqat siz yozsangiz ishlatiladi.")}</p>
          </Field>

          <Field label="Til">
            <Segmented size="sm" label={t("Video tili")} value={state.language} onChange={(v) => set("language", v)} options={LANGUAGES.map((l) => ({ value: l.value, label: l.label }))} />
          </Field>

          <Field label="Davomiylik">
            <Segmented
              size="sm"
              label={t("Davomiylik")}
              value={String(state.durationSec) as `${DurationSec}`}
              onChange={(v) => chooseDuration(Number(v) as DurationSec)}
              options={DURATIONS.map((d) => ({ value: String(d) as `${DurationSec}`, label: `${d} s` }))}
            />
          </Field>

          <Field label="Format" hint={style && style.formats.length < 4 ? t("“{name}” {formats} formatlarda", { name: style.name, formats: style.formats.join(", ") }) : undefined}>
            <Segmented
              label={t("Format")}
              stacked
              value={state.format}
              onChange={(v) => morph(() => set("format", v))}
              options={FORMAT_OPTIONS.map((f) => ({
                value: f.value,
                label: `${f.label} · ${f.hint}`,
                icon: <FormatIcon format={f.value} />,
                disabled: !formatOk(f.value),
                hint: formatOk(f.value) ? undefined : t("Tanlangan namuna bu formatni qoʻllamaydi"),
              }))}
            />
          </Field>

          <div>
            <button type="submit" className="btn w-full" data-variant="primary" style={{ height: 50, fontSize: 15 }} disabled={loading || templates.length === 0}>
              {loading ? <LoaderCircle size={17} className="animate-spin" /> : <WandSparkles size={17} />}
              {loading ? t("AI tahlil qilmoqda…") : templates.length === 0 ? t("Avval shablon qoʻshing") : state.clips.length ? t("Videoni qayta yaratish") : t("Video yaratish")}
            </button>
            {ai.status === "error" ? (
              <p className="mt-3 flex items-start gap-2 text-[13px]" style={{ color: "var(--danger)" }} role="alert">
                <TriangleAlert size={16} className="mt-0.5 shrink-0" /> {t(ai.message)}
              </p>
            ) : null}
          </div>
        </form>

        {/* ============================================================ result */}
        <aside ref={resultRef} className="flex min-w-0 scroll-mt-24 flex-col gap-4 lg:sticky lg:top-24" aria-label={t("Natija")}>
          <div className="card p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <span className="text-[14px] font-semibold">{t("Video")}</span>
              {state.clips.length ? (
                <span className="text-[12px] tabular-nums text-faint">
                  {state.format} · {fmt(seconds)} · {t("{n} sahna", { n: state.clips.length })}
                </span>
              ) : null}
            </div>

            {loading ? (
              <>
                <ScanLoader format={state.format} percent={progress} label={t(STEPS[ai.status === "loading" ? ai.step : 0] ?? STEPS[0]!)} opening={opening} />
                <p className="mt-2.5 text-center text-[12px] text-faint">{t("AI maʼlumotlarni tahlil qilmoqda · odatda 10–30 soniya")}</p>
              </>
            ) : state.clips.length ? (
              <div key={revealKey} className={revealKey ? "reveal-in result-frame" : "result-frame"}>
                <ProjectPlayer project={project} durationInFrames={frames} playerRef={playerRef} />
              </div>
            ) : (
              <div
                className="result-frame mx-auto flex flex-col items-center justify-center gap-2 rounded-[12px] border border-dashed border-[var(--border-strong)] p-6 text-center"
                style={{ aspectRatio: state.format.replace(":", " / "), maxWidth: state.format === "9:16" ? 300 : state.format === "4:5" ? 380 : "100%", width: "100%" }}
              >
                <WandSparkles size={22} className="text-muted" />
                <p className="text-[13px] text-muted">
                  {templates.length === 0 ? t("Shablon qoʻshilgach, video shu yerda ijro etiladi.") : t("Formani toʻldirib, «Video yaratish»ni bosing — video shu yerda ijro etiladi.")}
                </p>
              </div>
            )}

            {state.clips.length && !loading ? (
              <>
                <div className="mt-3 flex h-8 w-full gap-[3px] overflow-hidden rounded-[10px]" role="list" aria-label={t("Sahnalar")}>
                  {state.clips.map((clip, index) => {
                    const meta = metaById.get(clip.templateId);
                    return (
                      <button
                        key={clip.id}
                        type="button"
                        role="listitem"
                        onClick={() => focusClip(clip.id)}
                        title={`${index + 1}. ${clip.purpose || meta?.name || ""}`}
                        className="relative min-w-0 overflow-hidden text-left"
                        style={{
                          flexGrow: clip.sceneDurations.reduce((a, b) => a + b, 0),
                          flexBasis: 0,
                          background: issueIds.has(clip.id) ? "rgba(255,107,129,0.25)" : activeClip === clip.id ? "var(--control-active)" : "var(--control)",
                        }}
                      >
                        <span className="block truncate px-2 text-[11px] font-medium leading-8">
                          {index + 1}. {meta?.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                  {ai.status === "done" ? (
                    <span className="flex items-center gap-1.5" style={{ color: "var(--success)" }}>
                      <CircleCheck size={14} /> {t("Tayyor")}{ai.tokens ? ` · ${t("{n} token", { n: formatTokens(ai.tokens) })}` : ""}
                    </span>
                  ) : (
                    <span className="text-faint">{t("Saqlangan loyiha")}</span>
                  )}
                  <span className={problems.some((p) => p.level === "error") ? "" : "text-faint"} style={problems.some((p) => p.level === "error") ? { color: "var(--danger)" } : undefined}>
                    {problems.length === 0 ? t("Sifat tekshiruvi: hammasi joyida") : t("Tekshiruv: {n} ta eslatma", { n: problems.length })}
                  </span>
                </div>
                {problems.length ? (
                  <ul className="mt-2 flex flex-col gap-1.5">
                    {problems.slice(0, 4).map((item, i) => (
                      <li key={i} className="flex items-start gap-2 text-[12px] leading-snug text-muted">
                        <TriangleAlert size={13} className="mt-[1px] shrink-0" style={{ color: item.level === "error" ? "var(--danger)" : "#f5b94a" }} />
                        {item.clipId ? (
                          <button type="button" className="text-left hover:underline" onClick={() => focusClip(item.clipId!)}>
                            {item.text}
                          </button>
                        ) : (
                          <span>{item.text}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {ai.status === "done" && ai.notes?.length ? (
                  <ul className="mt-2 list-disc pl-5 text-[11.5px] text-faint">
                    {ai.notes.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                  </ul>
                ) : null}
              </>
            ) : null}
          </div>

          {state.clips.length && !loading ? (
            <div className="card p-4">
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn" aria-expanded={editOpen} onClick={() => setEditOpen((o) => !o)}>
                  <ChevronDown size={16} style={{ transform: editOpen ? "rotate(180deg)" : undefined, transition: "transform 0.2s" }} /> {t("Matnlarni tahrirlash")}
                </button>
                <button type="button" className="btn" data-variant="ghost" onClick={toggleScript} title={t("Barcha matnlar: oʻzbek lotin ⇄ kirill")}>
                  {isCyrillic ? t("Lotinchaga") : t("Kirillchaga")}
                </button>
                <button type="button" className="btn" data-variant="ghost" onClick={exportProject}>
                  <Download size={16} /> {t("Loyiha fayli")}
                </button>
              </div>
              <p className="mt-2.5 text-[11.5px] leading-relaxed text-faint">{t("Video brauzerda jonli ijro etiladi. MP4 yuklab olish render serveri ulangach qoʻshiladi.")}</p>
              {editOpen ? (
                <div className="mt-4">
                  <ClipList
                    clips={state.clips}
                    metaById={metaById}
                    templates={templates}
                    format={state.format}
                    issues={issueIds}
                    activeId={activeClip}
                    onChange={updateClip}
                    onMove={moveClip}
                    onDuplicate={duplicateClip}
                    onRemove={removeClip}
                    onReplace={replaceTemplate}
                    onFocus={focusClip}
                  />
                </div>
              ) : null}
            </div>
          ) : null}
        </aside>
      </div>

      {toast ? (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-[12px] border border-[var(--border-strong)] px-4 py-2.5 text-[13px]"
          style={{ background: "var(--surface-3)", boxShadow: "var(--shadow-md)" }}
        >
          {t(toast)}
        </div>
      ) : null}
    </div>
  );
}
