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

const MONTHS = {
  uz: ["yan", "fev", "mar", "apr", "may", "iyun", "iyul", "avg", "sen", "okt", "noy", "dek"],
  ru: ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
} as const;

/** "30 noy, 09:25" — browsers have no reliable Uzbek month names, so they are spelled out here. */
function formatDate(iso: string, lang: string) {
  const d = new Date(iso);
  const months = lang === "ru" ? MONTHS.ru : lang === "en" ? MONTHS.en : MONTHS.uz;
  const time = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return lang === "en" ? `${months[d.getMonth()]} ${d.getDate()}, ${time}` : `${d.getDate()} ${months[d.getMonth()]}, ${time}`;
}

export function HistoryCard({ video, compact = false }: { video: SavedVideo; compact?: boolean }) {
  const t = useT();
  const lang = useLang();
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const playable = video.clips.length > 0 && video.clips.every((c) => getTemplate(c.templateId));
  const size = FORMAT_SIZE[video.format];
  const frames = playable ? projectFrames(video.clips) : 1;
  const first = playable ? TEMPLATE_META.find((m) => m.id === video.clips[0]!.templateId) : undefined;
  const date = formatDate(video.updatedAt, lang);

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
              <Clapperboard size={20} aria-hidden />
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
          <span>{date}</span>
          <span className="hv-tag">{video.format}</span>
          <span className="hv-tag">{Math.round(video.seconds)} s</span>
        </p>
        {playable ? null : <p className="hv-note">{t("Shablon oʻchirilgan — koʻrib boʻlmaydi")}</p>}
        {compact ? null : (
          <p className="hv-prompt" data-no-translit>
            {video.prompt}
          </p>
        )}
        <div className="hv-actions">
          <button type="button" className="btn" data-size="sm" onClick={open}>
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
