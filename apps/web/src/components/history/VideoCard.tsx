"use client";

import dynamic from "next/dynamic";
import "./history.css";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Clapperboard, Copy, Play, Trash2 } from "lucide-react";
import { getTemplate } from "@freus/templates/registry";
import { projectFrames } from "@freus/templates/ProjectVideo";
import { FORMAT_SIZE } from "@/components/studio/ProjectPlayer";
import { TEMPLATE_META } from "@/lib/template-data";
import { useLang, useT } from "@/lib/i18n";
import { duplicateVideo, loadIntoStudio, removeVideo, type SavedVideo } from "@/lib/video-history";

const Thumb = dynamic(() => import("./ProjectThumbInner"), { ssr: false, loading: () => <div className="absolute inset-0 skeleton" aria-hidden /> });

const LOCALE = { uz: "uz-UZ", "uz-cyrl": "uz-Cyrl-UZ", ru: "ru-RU", en: "en-GB" } as const;

export function HistoryCard({ video, compact = false }: { video: SavedVideo; compact?: boolean }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const playable = video.clips.length > 0 && video.clips.every((c) => getTemplate(c.templateId));
  const size = FORMAT_SIZE[video.format];
  const frames = playable ? projectFrames(video.clips) : 1;
  const first = playable ? TEMPLATE_META.find((m) => m.id === video.clips[0]!.templateId) : undefined;
  const date = new Date(video.updatedAt).toLocaleString(LOCALE[lang], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  const open = () => {
    loadIntoStudio(video);
    router.push("/yaratish");
  };

  return (
    <article className="hv-card">
      <button type="button" className="hv-thumb" onClick={open} aria-label={t("Ochish: {title}", { title: video.title })}>
        <span className="hv-frame" style={{ aspectRatio: `${size.width} / ${size.height}` }}>
          {playable ? (
            <Thumb
              project={{
                format: video.format,
                theme: first?.theme ?? { primary: "#05070D", secondary: "#14213D", accent: "#2F6BFF" },
                fontId: first?.catalog.defaultFontId ?? "montserrat",
                logo: video.logo,
                motion: video.motion,
                clips: video.clips.map((c) => {
                  const meta = TEMPLATE_META.find((m) => m.id === c.templateId);
                  return meta ? { ...c, theme: meta.theme, fontId: meta.catalog.defaultFontId } : c;
                }),
              }}
              width={size.width}
              height={size.height}
              durationInFrames={frames}
              frame={45}
            />
          ) : (
            <span className="hv-missing">
              <Clapperboard size={22} aria-hidden />
              <span>{t("Shablon oʻchirilgan — koʻrib boʻlmaydi")}</span>
            </span>
          )}
        </span>
        <span className="hv-play" aria-hidden>
          <Play size={18} fill="currentColor" />
        </span>
      </button>
      <div className="hv-body">
        <h3 className="hv-title" data-no-translit>
          {video.title}
        </h3>
        <p className="hv-meta">
          {date} · {video.format} · {Math.round(video.seconds)} s · {t("{n} sahna", { n: video.clips.length })}
        </p>
        {compact ? null : (
          <p className="hv-prompt" data-no-translit>
            {video.prompt}
          </p>
        )}
        <div className="hv-actions">
          <button type="button" className="btn" data-size="sm" data-variant="primary" onClick={open}>
            {t("Ochish")}
          </button>
          <button type="button" className="btn" data-size="sm" data-variant="ghost" onClick={() => duplicateVideo(video.id, t("(nusxa)"))} title={t("Nusxa olish")} aria-label={t("Nusxa olish")}>
            <Copy size={15} aria-hidden />
          </button>
          {confirm ? (
            <button type="button" className="btn hv-danger" data-size="sm" onClick={() => removeVideo(video.id)} onBlur={() => setConfirm(false)} autoFocus>
              {t("Oʻchirilsinmi?")}
            </button>
          ) : (
            <button type="button" className="btn" data-size="sm" data-variant="ghost" onClick={() => setConfirm(true)} title={t("Oʻchirish")} aria-label={t("Oʻchirish")}>
              <Trash2 size={15} aria-hidden />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
