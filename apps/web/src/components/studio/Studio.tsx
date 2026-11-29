"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PlayerRef } from "@remotion/player";
import {
  AudioLines,
  Box,
  Check,
  CircleCheck,
  CircleX,
  Download,
  FileText,
  FolderOpen,
  LoaderCircle,
  Lock,
  Mic,
  Music,
  Package,
  Plus,
  Redo2,
  RotateCcw,
  Smartphone,
  Sparkles,
  TriangleAlert,
  Type,
  Undo2,
  Upload,
  WandSparkles,
  Trash2,
} from "lucide-react";
import { FONT_IDS, FONTS } from "@freus/templates/fonts";
import { getTemplate } from "@freus/templates/registry";
import { CLIP_TRANSITION_FRAMES, clipStarts, projectFrames, type ProjectProps } from "@freus/templates/ProjectVideo";
import type { FontId, FormatId, MotionLevel, Theme } from "@freus/templates/types";
import { FormatIcon, Segmented } from "@/components/ui/Segmented";
import {
  DURATIONS,
  FORMAT_OPTIONS,
  LANGUAGES,
  LOGO_STYLES,
  MODES,
  MODE_BY_ID,
  MOTION_OPTIONS,
  PROMPT_MAX,
  QUALITY_OPTIONS,
  type DurationSec,
  type LogoStyle,
  type ModeId,
  type Quality,
  type VideoLanguage,
} from "@/lib/studio";
import type { TemplateMeta } from "@/lib/types";
import { cyrillicToLatin, hasCyrillic, latinToCyrillic } from "@/lib/uz-translit";
import { ClipList } from "./ClipList";
import { ProjectPlayer } from "./ProjectPlayer";
import { checkProject, clipFromTemplate, fitDurations, projectSeconds, uid, type StudioClip } from "./project";

/* ------------------------------------------------------------------ state */

interface StudioState {
  mode: ModeId;
  style: LogoStyle | null;
  prompt: string;
  language: VideoLanguage;
  brandName: string;
  website: string;
  theme: Theme;
  fontId: FontId;
  logo: string | null;
  brandLock: boolean;
  format: FormatId;
  durationSec: DurationSec;
  quality: Quality;
  motion: MotionLevel;
  selected: string[];
  title: string;
  clips: StudioClip[];
}

const PALETTES: { name: string; theme: Theme }[] = [
  { name: "FREUS", theme: { primary: "#05070D", secondary: "#14213D", accent: "#2F6BFF" } },
  { name: "Oltin", theme: { primary: "#0A0806", secondary: "#2A1E12", accent: "#D9B26B" } },
  { name: "Zumrad", theme: { primary: "#04110D", secondary: "#0F3328", accent: "#2DD4BF" } },
  { name: "Yoqut", theme: { primary: "#120810", secondary: "#33102A", accent: "#FF4D6D" } },
  { name: "Binafsha", theme: { primary: "#0D0B1E", secondary: "#2F2A6B", accent: "#8B7CFF" } },
  { name: "Oq", theme: { primary: "#F5F6F8", secondary: "#E5E8EF", accent: "#1F4ED8" } },
];

const INITIAL: StudioState = {
  mode: "text",
  style: null,
  prompt: "",
  language: "uz",
  brandName: "",
  website: "",
  theme: PALETTES[0]!.theme,
  fontId: "montserrat",
  logo: null,
  brandLock: true,
  format: "16:9",
  durationSec: 30,
  quality: "1080p",
  motion: "smooth",
  selected: [],
  title: "",
  clips: [],
};

const STORAGE_KEY = "freus-studio-v1";
const HEX = /^#([0-9a-fA-F]{6})$/;

const MODE_ICONS: Record<ModeId, React.ReactNode> = {
  text: <FileText size={20} />,
  product: <Package size={20} />,
  logo: <Sparkles size={20} />,
  kinetic: <Type size={20} />,
  social: <Smartphone size={20} />,
  showcase: <Box size={20} />,
};

/** Undo/redo over the whole studio state; rapid edits to one field merge. */
function useHistory(initial: StudioState) {
  const [history, setHistory] = useState({ past: [] as StudioState[], present: initial, future: [] as StudioState[] });
  const last = useRef<{ key: string | null; at: number }>({ key: null, at: 0 });

  const commit = useCallback((updater: (state: StudioState) => StudioState, key?: string) => {
    const now = Date.now();
    const merge = Boolean(key) && last.current.key === key && now - last.current.at < 1500;
    last.current = { key: key ?? null, at: now };
    setHistory((h) => {
      const next = updater(h.present);
      if (next === h.present) return h;
      if (merge) return { ...h, present: next, future: [] };
      return { past: [...h.past.slice(-80), h.present], present: next, future: [] };
    });
  }, []);

  const undo = useCallback(() => {
    last.current = { key: null, at: 0 };
    setHistory((h) => (h.past.length ? { past: h.past.slice(0, -1), present: h.past[h.past.length - 1]!, future: [h.present, ...h.future] } : h));
  }, []);
  const redo = useCallback(() => {
    last.current = { key: null, at: 0 };
    setHistory((h) => (h.future.length ? { past: [...h.past, h.present], present: h.future[0]!, future: h.future.slice(1) } : h));
  }, []);
  const replace = useCallback((state: StudioState) => setHistory({ past: [], present: state, future: [] }), []);

  return { state: history.present, commit, undo, redo, replace, canUndo: history.past.length > 0, canRedo: history.future.length > 0 };
}

function Step({ n, title, hint, children, id }: { n: number; title: string; hint?: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="card scroll-mt-24 p-5 md:p-6" aria-labelledby={`step-${n}`}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[13px] font-bold text-[#0a0a0b] tabular-nums">{n}</span>
        <div className="min-w-0">
          <h2 id={`step-${n}`} className="text-[17px] font-semibold tracking-tight">
            {title}
          </h2>
          {hint ? <p className="mt-0.5 text-[13px] text-muted">{hint}</p> : null}
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function fmt(seconds: number) {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/* ------------------------------------------------------------------ studio */

export function Studio({ templates }: { templates: TemplateMeta[] }) {
  const metaById = useMemo(() => new Map(templates.map((t) => [t.id, t])), [templates]);
  const { state, commit, undo, redo, replace, canUndo, canRedo } = useHistory(INITIAL);
  const [hydrated, setHydrated] = useState(false);
  const [ai, setAi] = useState<{ status: "idle" | "loading" | "done" | "error"; message?: string; notes?: string[] }>({ status: "idle" });
  const [prepared, setPrepared] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [activeClip, setActiveClip] = useState<string | null>(null);
  const [autoRun, setAutoRun] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const playerRef = useRef<PlayerRef | null>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const say = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  }, []);

  /* ---------- restore + autosave ---------- */
  useEffect(() => {
    let restored: StudioState = INITIAL;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StudioState>;
        restored = {
          ...INITIAL,
          ...parsed,
          clips: Array.isArray(parsed.clips) ? parsed.clips.filter((c) => getTemplate(c.templateId)) : [],
        };
      }
    } catch {
      /* ignore broken drafts */
    }
    const wanted = new URLSearchParams(window.location.search).get("shablon");
    const meta = wanted ? templates.find((t) => t.id === wanted) : undefined;
    if (meta) {
      restored = {
        ...restored,
        format: meta.formats.includes(restored.format) ? restored.format : meta.formats[0]!,
        clips: [...restored.clips, clipFromTemplate(meta)],
      };
    }
    replace(restored);
    setHydrated(true);
    const params = new URLSearchParams(window.location.search);
    if (params.get("ai") === "1") {
      params.delete("ai");
      const query = params.toString();
      window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
      if (restored.prompt.trim().length >= 8) setAutoRun(true);
    }
  }, [replace, templates]);

  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, logo: null }));
        } catch {
          /* storage full */
        }
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [state, hydrated]);

  /* ---------- keyboard undo/redo (outside text fields) ---------- */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.closest("input, textarea, select, [contenteditable=true]") || target.isContentEditable)) return;
      if (!(event.metaKey || event.ctrlKey)) return;
      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undo();
      } else if ((key === "z" && event.shiftKey) || key === "y") {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  useEffect(() => setPrepared(false), [state]);

  /* ---------- derived ---------- */
  const mode = MODE_BY_ID[state.mode];
  const modeTemplates = useMemo(() => {
    const ids = state.mode === "logo" && state.style ? LOGO_STYLES.find((s) => s.id === state.style)?.templates ?? mode.templates : mode.templates;
    return ids.map((id) => metaById.get(id)).filter((t): t is TemplateMeta => Boolean(t));
  }, [state.mode, state.style, mode.templates, metaById]);

  const renderClips = useMemo(
    () =>
      state.clips.map((clip) => {
        if (state.brandLock) return clip;
        const meta = metaById.get(clip.templateId);
        return meta ? { ...clip, theme: meta.theme, fontId: meta.catalog.defaultFontId } : clip;
      }),
    [state.clips, state.brandLock, metaById],
  );
  const frames = state.clips.length ? projectFrames(state.clips) : 30;
  const starts = useMemo(() => clipStarts(state.clips), [state.clips]);
  const project: ProjectProps = {
    format: state.format,
    theme: state.theme,
    fontId: state.fontId,
    logo: state.logo,
    motion: state.motion,
    clips: renderClips,
  };
  const checks = useMemo(
    () => checkProject({ clips: state.clips, format: state.format, theme: state.theme, targetSec: state.durationSec, metaById }),
    [state.clips, state.format, state.theme, state.durationSec, metaById],
  );
  const errors = checks.filter((c) => c.level === "error");
  const issueIds = useMemo(() => new Set(errors.map((e) => e.clipId).filter(Boolean) as string[]), [errors]);
  const seconds = projectSeconds(state.clips);
  const fit = useMemo(() => fitDurations(state.clips, state.durationSec).status, [state.clips, state.durationSec]);

  /* ---------- actions ---------- */
  const set = <K extends keyof StudioState>(key: K, value: StudioState[K], coalesce?: string) =>
    commit((s) => ({ ...s, [key]: value }), coalesce);

  const chooseMode = (id: ModeId) =>
    commit((s) => ({
      ...s,
      mode: id,
      style: id === "logo" ? s.style ?? "cinematic" : null,
      format: s.clips.length ? s.format : MODE_BY_ID[id].defaultFormat,
      selected: [],
    }));

  const toggleSelected = (id: string) =>
    commit((s) => ({ ...s, selected: s.selected.includes(id) ? s.selected.filter((x) => x !== id) : [...s.selected, id] }));

  const addTemplate = (meta: TemplateMeta) => {
    commit((s) => ({
      ...s,
      format: meta.formats.includes(s.format) ? s.format : meta.formats[0]!,
      clips: [...s.clips, clipFromTemplate(meta)],
    }));
    say(`“${meta.name}” sahnalarga qoʻshildi — matnini 5-bosqichda oʻzgartiring.`);
  };

  const updateClip = (id: string, patch: Partial<StudioClip>, key?: string) =>
    commit((s) => ({ ...s, clips: s.clips.map((c) => (c.id === id ? { ...c, ...patch } : c)) }), key);

  const moveClip = (from: number, to: number) =>
    commit((s) => {
      if (to < 0 || to >= s.clips.length) return s;
      const clips = [...s.clips];
      const [item] = clips.splice(from, 1);
      clips.splice(to, 0, item!);
      return { ...s, clips };
    });

  const duplicateClip = (id: string) =>
    commit((s) => {
      const index = s.clips.findIndex((c) => c.id === id);
      if (index < 0) return s;
      const copy = { ...s.clips[index]!, id: uid(), content: { ...s.clips[index]!.content }, sceneDurations: [...s.clips[index]!.sceneDurations] };
      const clips = [...s.clips];
      clips.splice(index + 1, 0, copy);
      return { ...s, clips };
    });

  const removeClip = (id: string) => commit((s) => ({ ...s, clips: s.clips.filter((c) => c.id !== id) }));

  const replaceTemplate = (id: string, templateId: string) => {
    const meta = metaById.get(templateId);
    if (!meta) return;
    commit((s) => ({
      ...s,
      clips: s.clips.map((c) => {
        if (c.id !== id) return c;
        const content: Record<string, string | number> = {};
        for (const field of meta.fields) content[field.key] = c.content[field.key] ?? meta.demoData[field.key] ?? "";
        return { ...c, templateId, content, sceneDurations: meta.scenes.map((sc) => sc.defaultSec) };
      }),
    }));
  };

  const refit = (durationSec: DurationSec = state.durationSec) =>
    commit((s) => ({ ...s, durationSec, clips: fitDurations(s.clips, durationSec).clips }));

  const focusClip = (id: string) => {
    const index = state.clips.findIndex((c) => c.id === id);
    setActiveClip(id);
    if (index >= 0) playerRef.current?.seekTo(index === 0 ? 0 : (starts[index] ?? 0) + CLIP_TRANSITION_FRAMES + 2);
  };

  const onLogo = async (file: File | undefined) => {
    setLogoError(null);
    if (!file) return;
    if (!["image/png", "image/webp", "image/jpeg", "image/svg+xml"].includes(file.type)) {
      setLogoError("PNG, WEBP, JPG yoki SVG yuklang.");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setLogoError("Fayl 3 MB dan kichik boʻlsin.");
      return;
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    }).catch(() => null);
    if (dataUrl) set("logo", dataUrl);
    else setLogoError("Faylni oʻqib boʻlmadi.");
  };

  const convertContent = (content: Record<string, string | number>, to: "cyrl" | "latn") => {
    const next: Record<string, string | number> = {};
    for (const [key, value] of Object.entries(content)) {
      next[key] = typeof value === "string" ? (to === "cyrl" ? latinToCyrillic(value) : cyrillicToLatin(value)) : value;
    }
    return next;
  };

  const isCyrillic = state.clips.some((c) => Object.values(c.content).some((v) => typeof v === "string" && hasCyrillic(v)));

  const toggleScript = () => {
    const to = isCyrillic ? "latn" : "cyrl";
    commit((s) => ({ ...s, clips: s.clips.map((c) => ({ ...c, content: convertContent(c.content, to) })) }));
    say(to === "cyrl" ? "Barcha sahnalar kirillchaga oʻtkazildi." : "Barcha sahnalar lotinchaga oʻtkazildi.");
  };

  const generate = async () => {
    if (state.prompt.trim().length < 8) {
      setAi({ status: "error", message: "3-bosqichda video nima haqida ekanini yozing (kamida bir jumla)." });
      document.getElementById("ssenariy")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    setAi({ status: "loading" });
    try {
      const response = await fetch("/api/storyboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: state.mode,
          style: state.mode === "logo" ? state.style : null,
          prompt: state.prompt,
          language: state.language === "uz-cyrl" ? "uz" : state.language,
          brandName: state.brandName,
          website: state.website,
          format: state.format,
          durationSec: state.durationSec,
          templateIds: state.selected,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        notes?: string[];
        title?: string;
        clips?: { templateId: string; purpose: string; content: Record<string, string | number> }[];
      };
      if (!response.ok || !data.clips) {
        setAi({ status: "error", message: data.error ?? "AI javob bermadi.", notes: data.notes });
        return;
      }
      const clips: StudioClip[] = data.clips
        .filter((c) => metaById.has(c.templateId))
        .map((c) => ({
          id: uid(),
          templateId: c.templateId,
          content: c.content,
          sceneDurations: metaById.get(c.templateId)!.scenes.map((s) => s.defaultSec),
          purpose: c.purpose,
        }));
      const scripted = state.language === "uz-cyrl" ? clips.map((c) => ({ ...c, content: convertContent(c.content, "cyrl") })) : clips;
      const fitted = fitDurations(scripted, state.durationSec).clips;
      commit((s) => ({ ...s, title: data.title ?? s.title, clips: fitted }));
      setAi({ status: "done", notes: data.notes });
      if (fitted[0]) setTimeout(() => playerRef.current?.seekTo(0), 50);
    } catch {
      setAi({ status: "error", message: "Internet aloqasini tekshirib, qayta urinib koʻring." });
    }
  };

  const exportProject = () => {
    const plan = {
      app: "FREUS AI",
      version: 1,
      title: state.title || "Yangi loyiha",
      format: state.format,
      quality: state.quality,
      fps: 30,
      motion: state.motion,
      theme: state.theme,
      fontId: state.fontId,
      brandLock: state.brandLock,
      logo: state.logo,
      clips: state.clips.map(({ templateId, content, sceneDurations, purpose }) => ({ templateId, purpose, content, sceneDurations })),
      durationSec: Number(seconds.toFixed(2)),
      renderCost: "unmeasured",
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

  const importProject = async (file: File | undefined) => {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text()) as Partial<StudioState> & { clips?: Partial<StudioClip>[] };
      const clips = (data.clips ?? [])
        .filter((c) => c.templateId && getTemplate(c.templateId))
        .map((c) => {
          const meta = metaById.get(c.templateId!)!;
          return {
            id: uid(),
            templateId: c.templateId!,
            purpose: String(c.purpose ?? ""),
            content: { ...meta.demoData, ...(c.content ?? {}) },
            sceneDurations:
              Array.isArray(c.sceneDurations) && c.sceneDurations.length === meta.scenes.length
                ? c.sceneDurations.map((n) => Number(n) || 1)
                : meta.scenes.map((s) => s.defaultSec),
          };
        });
      if (clips.length === 0) throw new Error("empty");
      commit((s) => ({
        ...s,
        title: typeof data.title === "string" ? data.title : s.title,
        format: data.format && FORMAT_OPTIONS.some((f) => f.value === data.format) ? data.format : s.format,
        motion: data.motion && MOTION_OPTIONS.some((m) => m.value === data.motion) ? data.motion : s.motion,
        theme: data.theme && HEX.test(data.theme.primary) ? data.theme : s.theme,
        fontId: data.fontId && FONT_IDS.includes(data.fontId) ? data.fontId : s.fontId,
        logo: typeof data.logo === "string" ? data.logo : s.logo,
        clips,
      }));
      say("Loyiha ochildi.");
    } catch {
      say("Bu fayl FREUS loyihasi emas.");
    }
  };

  const prepare = () => {
    setPrepared(true);
    if (errors.length) {
      say("Avval sifat tekshiruvidagi xatolarni tuzating.");
      const visible = Array.from(document.querySelectorAll<HTMLElement>("[data-check]")).find((el) => el.offsetParent !== null);
      visible?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const startOver = () => {
    replace({ ...INITIAL });
    setAi({ status: "idle" });
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    say("Yangi loyiha boshlandi.");
  };

  useEffect(() => {
    if (!autoRun || !hydrated) return;
    setAutoRun(false);
    document.getElementById("ai-rejissyor")?.scrollIntoView({ behavior: "smooth", block: "start" });
    void generate();
    // generate reads the restored state of this render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRun, hydrated]);

  const finish = (
    <>
          <div data-check className="card p-4">
            <span className="text-[14px] font-semibold">Sifat tekshiruvi</span>
            <ul className="mt-3 flex flex-col gap-2">
              {checks.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-[12.5px] leading-snug">
                  {item.level === "ok" ? (
                    <CircleCheck size={15} className="mt-[1px] shrink-0" style={{ color: "var(--success)" }} />
                  ) : item.level === "warn" ? (
                    <TriangleAlert size={15} className="mt-[1px] shrink-0" style={{ color: "#f5b94a" }} />
                  ) : (
                    <CircleX size={15} className="mt-[1px] shrink-0" style={{ color: "var(--danger)" }} />
                  )}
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
          </div>

          <div className="card p-4">
            <span className="flex items-center gap-2 text-[14px] font-semibold">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[12px] font-bold text-[#0a0a0b]">9</span>
              Yaratish
            </span>
            <button type="button" className="btn mt-3 w-full" data-variant="primary" style={{ height: 48 }} onClick={prepare} disabled={state.clips.length === 0}>
              <Sparkles size={16} /> Videoni tayyorlash
            </button>
            {prepared && errors.length === 0 ? (
              <div className="mt-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] p-3.5" role="status">
                <p className="flex items-center gap-2 text-[13px] font-semibold" style={{ color: "var(--success)" }}>
                  <CircleCheck size={16} /> Loyiha tayyor — {fmt(seconds)}, {state.clips.length} sahna
                </p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
                  Video yuqorida jonli ijro etilmoqda. MP4 faylga render qilish serveri keyingi bosqichda ulanadi — hozircha loyihani saqlab qoʻying, keyin aynan shu holatda render qilinadi.
                </p>
                <button type="button" className="btn mt-3 w-full" onClick={exportProject}>
                  <Download size={16} /> Loyiha faylini yuklab olish
                </button>
              </div>
            ) : prepared ? (
              <p className="mt-3 text-[12px]" style={{ color: "var(--danger)" }} role="alert">
                {errors.length} ta xato bor — sifat tekshiruvidagi qizil bandlarni tuzating.
              </p>
            ) : (
              <p className="mt-2 text-[12px] text-faint">Tayyorlashdan oldin loyiha avtomatik tekshiriladi.</p>
            )}
          </div>
    </>
  );

  /* ------------------------------------------------------------------ view */
  return (
    <div className="container-page pb-20 pt-8 md:pt-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-[13px] font-medium text-[var(--accent)]">Yaratish studiyasi</p>
          <h1 className="mt-1 text-[30px] font-semibold leading-tight tracking-tight md:text-[40px]">
            {state.title || "Gʻoyadan tayyor motion videoga"}
          </h1>
          <p className="mt-2 text-[15px] text-muted">
            Usulni tanlang, nimani aytmoqchi ekaningizni yozing — AI ssenariy va sahnalarni tuzadi, siz esa har bir detalni boshqarasiz.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="btn" data-size="icon" onClick={undo} disabled={!canUndo} aria-label="Bekor qilish (Ctrl+Z)" title="Bekor qilish (Ctrl+Z)">
            <Undo2 size={16} />
          </button>
          <button type="button" className="btn" data-size="icon" onClick={redo} disabled={!canRedo} aria-label="Qaytarish (Ctrl+Shift+Z)" title="Qaytarish (Ctrl+Shift+Z)">
            <Redo2 size={16} />
          </button>
          <button type="button" className="btn" onClick={() => importInput.current?.click()}>
            <FolderOpen size={16} /> Ochish
          </button>
          <button type="button" className="btn" data-variant="ghost" onClick={startOver}>
            <RotateCcw size={16} /> Yangi
          </button>
          <input ref={importInput} type="file" accept="application/json,.json" className="sr-only" onChange={(e) => void importProject(e.target.files?.[0])} />
        </div>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:items-start xl:grid-cols-[minmax(0,1fr)_minmax(0,500px)]">
        {/* ============================================================ steps */}
        <div className="order-2 flex flex-col gap-5 lg:order-1">
          <Step n={1} title="Yaratish usuli" hint="Qanday video kerakligini tanlang — AI shunga mos shablonlardan foydalanadi.">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {MODES.map((m) => {
                const active = m.id === state.mode;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => chooseMode(m.id)}
                    aria-pressed={active}
                    className="rounded-[14px] border p-4 text-left transition-colors"
                    style={{
                      borderColor: active ? "rgba(255,255,255,0.9)" : "var(--border)",
                      background: active ? "var(--control-active)" : "var(--surface-2)",
                    }}
                  >
                    <span className="flex items-center justify-between">
                      <span style={{ color: active ? "#fff" : "var(--text-muted)" }}>{MODE_ICONS[m.id]}</span>
                      {active ? <Check size={16} /> : null}
                    </span>
                    <span className="mt-3 block text-[15px] font-semibold">{m.title}</span>
                    <span className="mt-1 block text-[12.5px] leading-snug text-muted">{m.description}</span>
                  </button>
                );
              })}
            </div>
            {state.mode === "logo" ? (
              <div className="mt-4">
                <p className="text-[13px] font-medium">Logo uslubi</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {LOGO_STYLES.map((s) => (
                    <button key={s.id} type="button" className="chip" data-active={state.style === s.id} onClick={() => set("style", s.id)}>
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </Step>

          <Step
            n={2}
            title="Shablonlar"
            hint={
              state.selected.length
                ? `AI faqat belgilangan ${state.selected.length} ta shablondan foydalanadi.`
                : "AI quyidagilardan oʻzi tanlaydi. Belgilasangiz — faqat belgilanganlaridan. “+” bilan qoʻlda qoʻshing."
            }
          >
            <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2">
              {modeTemplates.map((t) => {
                const picked = state.selected.includes(t.id);
                const ok = t.formats.includes(state.format);
                return (
                  <div key={t.id} className="w-[200px] shrink-0 snap-start">
                    <button
                      type="button"
                      onClick={() => toggleSelected(t.id)}
                      aria-pressed={picked}
                      className="relative block aspect-video w-full overflow-hidden rounded-[12px] bg-black"
                      style={{ outline: picked ? "2px solid #fff" : "none", outlineOffset: 2, opacity: ok ? 1 : 0.45 }}
                      title={ok ? "AI uchun belgilash" : `${state.format} formatini qoʻllamaydi`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={t.media.poster} alt="" className="h-full w-full object-cover" loading="lazy" />
                      <span
                        className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border"
                        style={{ background: picked ? "#fff" : "rgba(0,0,0,0.55)", color: "#0a0a0b", borderColor: picked ? "#fff" : "rgba(255,255,255,0.5)" }}
                      >
                        {picked ? <Check size={14} /> : null}
                      </span>
                    </button>
                    <div className="mt-2 flex items-start justify-between gap-2">
                      <span className="line-clamp-2 text-[13px] font-medium leading-snug">{t.name}</span>
                      <button type="button" className="btn shrink-0" data-size="icon" aria-label={`${t.name} — sahnaga qoʻshish`} onClick={() => addTemplate(t)} disabled={!ok}>
                        <Plus size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Step>

          <Step n={3} id="ssenariy" title="Ssenariy" hint="Biznesingiz va video maqsadini oddiy soʻzlar bilan yozing. Raqamlar (narx, chegirma, sana) faqat siz yozsangiz ishlatiladi.">
            <label className="flex flex-col gap-1.5">
              <span className="flex items-baseline justify-between">
                <span className="text-[13px] font-medium">{mode.promptLabel}</span>
                <span className="text-[11px] tabular-nums text-faint">
                  {state.prompt.length}/{PROMPT_MAX}
                </span>
              </span>
              <textarea
                className="input"
                rows={6}
                maxLength={PROMPT_MAX}
                value={state.prompt}
                placeholder={mode.placeholder}
                onChange={(e) => set("prompt", e.target.value, "prompt")}
              />
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              {mode.examples.map((example) => (
                <button key={example} type="button" className="chip" onClick={() => set("prompt", state.prompt ? `${state.prompt.trim()}\n${example}` : example)}>
                  + {example}
                </button>
              ))}
            </div>
            <div className="mt-4 max-w-md">
              <span className="text-[13px] font-medium">Video tili</span>
              <Segmented
                className="mt-2"
                size="sm"
                label="Video tili"
                value={state.language}
                onChange={(v) => set("language", v)}
                options={LANGUAGES.map((l) => ({ value: l.value, label: l.label }))}
              />
            </div>
          </Step>

          <Step n={4} title="Brend" hint="Logo, ranglar va shrift barcha sahnalarda bir xil qoʻllanadi.">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium">Brend nomi</span>
                <input className="input" maxLength={40} value={state.brandName} placeholder="Masalan: Sharq Choy" onChange={(e) => set("brandName", e.target.value, "brandName")} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium">Sayt yoki sahifa</span>
                <input className="input" maxLength={60} value={state.website} placeholder="@sahifa yoki sayt.uz" onChange={(e) => set("website", e.target.value, "website")} />
              </label>
            </div>

            <div className="mt-5">
              <span className="text-[13px] font-medium">Logo</span>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <button type="button" className="btn" onClick={() => logoInput.current?.click()}>
                  <Upload size={16} /> {state.logo ? "Almashtirish" : "Logo yuklash"}
                </button>
                {state.logo ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={state.logo} alt="Yuklangan logo" className="h-10 w-auto rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] object-contain px-2" />
                    <button type="button" className="btn" data-variant="ghost" onClick={() => set("logo", null)}>
                      <Trash2 size={16} /> Olib tashlash
                    </button>
                  </>
                ) : (
                  <span className="text-[12px] text-faint">PNG, WEBP, JPG yoki SVG · 3 MB gacha · shaffof fon tavsiya etiladi</span>
                )}
                <input ref={logoInput} type="file" accept="image/png,image/webp,image/jpeg,image/svg+xml" className="sr-only" onChange={(e) => void onLogo(e.target.files?.[0])} />
              </div>
              {logoError ? (
                <p className="mt-2 text-[12px]" style={{ color: "var(--danger)" }} role="alert">
                  {logoError}
                </p>
              ) : null}
            </div>

            <div className="mt-5">
              <span className="text-[13px] font-medium">Ranglar</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {PALETTES.map((p) => {
                  const active = p.theme.primary === state.theme.primary && p.theme.accent === state.theme.accent && p.theme.secondary === state.theme.secondary;
                  return (
                    <button key={p.name} type="button" className="chip" data-active={active} onClick={() => set("theme", p.theme)}>
                      <span className="flex -space-x-1" aria-hidden>
                        {[p.theme.primary, p.theme.secondary, p.theme.accent].map((c) => (
                          <span key={c} className="h-3.5 w-3.5 rounded-full border border-white/20" style={{ background: c }} />
                        ))}
                      </span>
                      {p.name}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {(["primary", "secondary", "accent"] as const).map((key) => (
                  <label key={key} className="flex flex-col gap-1.5">
                    <span className="text-[12px] text-muted">{key === "primary" ? "Asosiy (fon)" : key === "secondary" ? "Ikkinchi" : "Urgʻu"}</span>
                    <span className="flex items-center gap-2">
                      <input
                        type="color"
                        aria-label={`${key} rang`}
                        value={HEX.test(state.theme[key]) ? state.theme[key] : "#000000"}
                        onChange={(e) => set("theme", { ...state.theme, [key]: e.target.value.toUpperCase() }, `color:${key}`)}
                        className="h-10 w-12 shrink-0 cursor-pointer rounded-[10px] border border-[var(--border)] bg-[var(--surface-2)] p-1"
                      />
                      <input
                        className="input"
                        value={state.theme[key]}
                        aria-invalid={!HEX.test(state.theme[key])}
                        onChange={(e) => set("theme", { ...state.theme, [key]: e.target.value.toUpperCase() }, `hex:${key}`)}
                      />
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 sm:items-end">
              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium">Shrift</span>
                <select className="input" value={state.fontId} onChange={(e) => set("fontId", e.target.value as FontId)}>
                  {FONT_IDS.map((id) => (
                    <option key={id} value={id}>
                      {FONTS[id].label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex cursor-pointer items-center gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5">
                <input type="checkbox" className="h-4 w-4 accent-white" checked={state.brandLock} onChange={(e) => set("brandLock", e.target.checked)} />
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 text-[13px] font-medium">
                    <Lock size={13} /> Brend qulfi
                  </span>
                  <span className="block text-[12px] text-faint">Oʻchirilsa, har sahna oʻz shablon ranglarida</span>
                </span>
              </label>
            </div>
          </Step>

          <Step n={5} id="ai-rejissyor" title="AI rejissyor" hint="AI ssenariy yozadi, uni sahnalarga boʻladi, har biriga shablon tanlaydi va matnni vaqtga moslaydi.">
            <div className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-2)] p-4">
              <p className="text-[13px] text-muted">
                {mode.title} · {state.format} · {state.durationSec} s · {MOTION_OPTIONS.find((m) => m.value === state.motion)?.label}
                {state.selected.length ? ` · ${state.selected.length} ta shablon` : ""} —{" "}
                <a href="#sozlamalar" className="underline underline-offset-2">
                  sozlamalar
                </a>
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button type="button" className="btn" data-variant="primary" onClick={() => void generate()} disabled={ai.status === "loading"}>
                  {ai.status === "loading" ? <LoaderCircle size={16} className="animate-spin" /> : <WandSparkles size={16} />}
                  {ai.status === "loading" ? "AI ishlamoqda…" : state.clips.length ? "AI bilan qayta yaratish" : "AI bilan sahnalarni yaratish"}
                </button>
                {ai.status === "loading" ? <span className="text-[12px] text-faint">Odatda 10–30 soniya</span> : null}
              </div>
              {ai.status === "error" ? (
                <p className="mt-3 flex items-start gap-2 text-[13px]" style={{ color: "var(--danger)" }} role="alert">
                  <TriangleAlert size={16} className="mt-0.5 shrink-0" /> {ai.message}
                </p>
              ) : null}
              {ai.status === "done" ? (
                <p className="mt-3 flex items-center gap-2 text-[13px]" style={{ color: "var(--success)" }} role="status">
                  <CircleCheck size={16} /> {state.clips.length} ta sahna tayyor. Matnlarni pastda tahrirlashingiz mumkin.
                </p>
              ) : null}
              {ai.notes?.length ? (
                <ul className="mt-2 list-disc pl-5 text-[12px] text-faint">
                  {ai.notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div className="mt-5 flex items-center justify-between">
              <h3 className="text-[14px] font-semibold">Sahnalar {state.clips.length ? `· ${state.clips.length}` : ""}</h3>
              {state.clips.length ? (
                <span className="flex flex-wrap justify-end gap-1">
                  <button type="button" className="btn" data-size="sm" data-variant="ghost" onClick={toggleScript} title="Barcha matnlarni oʻzbek lotin ⇄ kirill">
                    {isCyrillic ? "Lotinchaga oʻtkazish" : "Kirillchaga oʻtkazish"}
                  </button>
                  <button type="button" className="btn" data-size="sm" data-variant="ghost" onClick={() => refit()}>
                    Vaqtni avtomatik moslash
                  </button>
                </span>
              ) : null}
            </div>
            {state.clips.length ? (
              <div className="mt-3">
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
                <p className="mt-2 text-[12px] text-faint">Sahnani sudrab yoki ↑↓ bilan joyini almashtiring. Bosib, matn va vaqtini tahrirlang.</p>
              </div>
            ) : (
              <p className="mt-3 rounded-[14px] border border-dashed border-[var(--border-strong)] p-5 text-center text-[13px] text-muted">
                Hali sahna yoʻq. AI bilan yarating yoki 2-bosqichda “+” bilan shablon qoʻshing.
              </p>
            )}
          </Step>

          <Step n={6} title="Ovoz va musiqa" hint="Keyingi bosqichda qoʻshiladi — hozircha video ovozsiz tayyorlanadi.">
            <div className="grid gap-2.5 sm:grid-cols-3">
              {[
                { icon: <Mic size={18} />, title: "AI ovoz", text: "Matnni tabiiy ovozga aylantirish" },
                { icon: <Music size={18} />, title: "Musiqa tanlash", text: "Kayfiyatga mos fon musiqasi" },
                { icon: <AudioLines size={18} />, title: "Ritmga moslash", text: "Animatsiyani musiqa zarbiga bogʻlash" },
              ].map((item) => (
                <div key={item.title} className="rounded-[14px] border border-[var(--border)] bg-[var(--surface-2)] p-4 opacity-70" aria-disabled="true">
                  <span className="flex items-center justify-between text-muted">
                    {item.icon}
                    <span className="tag">Tez orada</span>
                  </span>
                  <span className="mt-3 block text-[14px] font-semibold">{item.title}</span>
                  <span className="mt-1 block text-[12px] text-faint">{item.text}</span>
                </div>
              ))}
            </div>
          </Step>

          <Step n={7} id="sozlamalar" title="Sozlamalar" hint="Format, davomiylik, sifat va harakat kuchi.">
            <div className="flex flex-col gap-6">
              <div>
                <span className="text-[13px] font-medium">Format</span>
                <Segmented
                  className="mt-2"
                  label="Format"
                  stacked
                  value={state.format}
                  onChange={(v) => set("format", v)}
                  options={FORMAT_OPTIONS.map((f) => ({ value: f.value, label: `${f.label} · ${f.hint}`, icon: <FormatIcon format={f.value} /> }))}
                />
              </div>
              <div>
                <span className="text-[13px] font-medium">Davomiylik</span>
                <Segmented
                  className="mt-2"
                  label="Davomiylik"
                  value={String(state.durationSec) as `${DurationSec}`}
                  onChange={(v) => refit(Number(v) as DurationSec)}
                  options={DURATIONS.map((d) => ({ value: String(d) as `${DurationSec}`, label: `${d} s` }))}
                />
                <p className="mt-2 text-[12px] text-faint">
                  {state.clips.length === 0
                    ? "AI shu davomiylikka mos sonda sahna tuzadi."
                    : fit === "short"
                      ? `Hozirgi ${state.clips.length} ta sahna bilan eng koʻpi ${Math.round(seconds)} s chiqadi — AI bilan qayta yarating yoki sahna qoʻshing.`
                      : fit === "long"
                        ? `Matnlar oʻqilishi uchun kamida ${Math.round(seconds)} s kerak — sahnani olib tashlang yoki matnni qisqartiring.`
                        : `Sahnalar vaqti ${state.durationSec} s ga moslandi.`}
                </p>
              </div>
              <div>
                <span className="text-[13px] font-medium">Sifat</span>
                <Segmented
                  className="mt-2"
                  label="Sifat"
                  value={state.quality}
                  onChange={(v) => set("quality", v)}
                  options={QUALITY_OPTIONS.map((q) => ({ value: q.value, label: q.available ? `${q.label} · ${q.size}` : `${q.label}*`, disabled: !q.available, hint: q.available ? undefined : "Render infratuzilmasi kerak" }))}
                />
                <p className="mt-2 text-[12px] text-faint">* 4K render infratuzilmasi ulanganda yoqiladi. Kadrlar tezligi: 30 FPS.</p>
              </div>
              <div>
                <span className="text-[13px] font-medium">Harakat kuchi</span>
                <Segmented
                  className="mt-2"
                  size="sm"
                  label="Harakat kuchi"
                  value={state.motion}
                  onChange={(v) => set("motion", v)}
                  options={MOTION_OPTIONS.map((m) => ({ value: m.value, label: m.label, hint: m.hint }))}
                />
                <p className="mt-2 text-[12px] text-faint">{MOTION_OPTIONS.find((m) => m.value === state.motion)?.hint} — barcha sahnalarga qoʻllanadi.</p>
              </div>
            </div>
          </Step>
          <div className="flex flex-col gap-4 lg:hidden">{finish}</div>
        </div>

        {/* ============================================================ preview + generate */}
        <aside className="order-1 flex min-w-0 flex-col gap-4 lg:sticky lg:top-24 lg:order-2">
          <div className="card p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-[14px] font-semibold">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[12px] font-bold text-[#0a0a0b]">8</span>
                Koʻrish
              </span>
              <span className="text-[12px] tabular-nums text-faint">
                {state.format} · {state.quality} · {fmt(seconds)}
              </span>
            </div>
            {state.clips.length ? (
              <ProjectPlayer project={project} durationInFrames={frames} playerRef={playerRef} />
            ) : (
              <div className="flex aspect-[16/7] flex-col items-center justify-center gap-2 rounded-[12px] border border-dashed border-[var(--border-strong)] p-6 text-center lg:aspect-video">
                <WandSparkles size={22} className="text-muted" />
                <p className="text-[13px] text-muted">Sahnalar yaratilgach, video shu yerda jonli koʻrinadi.</p>
              </div>
            )}
            {state.clips.length ? (
              <div className="mt-3 flex h-9 w-full gap-[3px] overflow-hidden rounded-[10px]" role="list" aria-label="Vaqt chizigʻi">
                {state.clips.map((clip, index) => {
                  const meta = metaById.get(clip.templateId);
                  const width = clip.sceneDurations.reduce((a, b) => a + b, 0);
                  return (
                    <button
                      key={clip.id}
                      type="button"
                      role="listitem"
                      onClick={() => focusClip(clip.id)}
                      title={`${index + 1}. ${meta?.name ?? ""}`}
                      className="relative min-w-0 overflow-hidden text-left"
                      style={{ flexGrow: width, flexBasis: 0, background: issueIds.has(clip.id) ? "rgba(255,107,129,0.25)" : activeClip === clip.id ? "var(--control-active)" : "var(--control)" }}
                    >
                      <span className="block truncate px-2 text-[11px] font-medium leading-9">
                        {index + 1}. {meta?.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <div className="hidden flex-col gap-4 lg:flex">{finish}</div>
        </aside>
      </div>

      {toast ? (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-[12px] border border-[var(--border-strong)] px-4 py-2.5 text-[13px]"
          style={{ background: "var(--surface-3)", boxShadow: "var(--shadow-md)" }}
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
