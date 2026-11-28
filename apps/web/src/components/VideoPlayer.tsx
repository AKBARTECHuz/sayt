"use client";

import { useEffect, useRef, useState } from "react";
import type { PlayerRef } from "@remotion/player";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import type { FontId, FormatId, TemplateContent, Theme } from "@freus/templates";
import { PlayerHost } from "./PlayerHost";
import { t } from "@/lib/i18n";

const SIZES: Record<FormatId, { width: number; height: number }> = {
  "9:16": { width: 1080, height: 1920 },
  "16:9": { width: 1920, height: 1080 },
  "1:1": { width: 1080, height: 1080 },
  "4:5": { width: 1080, height: 1350 },
};

const time = (frames: number) => {
  const total = Math.max(0, Math.round(frames / 30));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

export function VideoPlayer({
  templateId,
  name,
  format,
  content,
  theme,
  fontId,
  logo,
  sceneDurations,
  durationInFrames,
  showControls = true,
  showDemoBadge = true,
  autoPlay = false,
}: {
  templateId: string;
  name: string;
  format: FormatId;
  content: TemplateContent;
  theme: Theme;
  fontId: FontId;
  logo: string | null;
  sceneDurations: number[];
  durationInFrames: number;
  showControls?: boolean;
  showDemoBadge?: boolean;
  autoPlay?: boolean;
}) {
  const playerRef = useRef<PlayerRef | null>(null);
  const [playing, setPlaying] = useState(autoPlay);
  const [muted, setMuted] = useState(true);
  const [frame, setFrame] = useState(0);
  const size = SIZES[format];

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    setFrame(player.getCurrentFrame());
    const onFrame = (event: { detail: { frame: number } }) => setFrame(event.detail.frame);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    player.addEventListener("frameupdate", onFrame);
    player.addEventListener("play", onPlay);
    player.addEventListener("pause", onPause);
    return () => {
      player.removeEventListener("frameupdate", onFrame);
      player.removeEventListener("play", onPlay);
      player.removeEventListener("pause", onPause);
    };
  }, [templateId, format]);

  const toggle = () => {
    const player = playerRef.current;
    if (!player) return;
    if (player.isPlaying()) player.pause();
    else player.play();
  };

  const toggleMute = () => {
    const player = playerRef.current;
    if (!player) return;
    if (player.isMuted()) {
      player.unmute();
      setMuted(false);
    } else {
      player.mute();
      setMuted(true);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <PlayerHost
          templateId={templateId}
          format={format}
          content={content}
          theme={theme}
          fontId={fontId}
          logo={logo}
          sceneDurations={sceneDurations}
          durationInFrames={durationInFrames}
          width={size.width}
          height={size.height}
          playerRef={playerRef}
          label={`${name} — ${format} jonli koʻrinish`}
        />
        {showDemoBadge ? (
          <span className="demo-badge" title={t.preview.demoHint}>
            {t.preview.demo}
          </span>
        ) : null}
      </div>

      {showControls ? (
        <div className="flex items-center gap-3 rounded-xl border border-border bg-surface px-3 py-2">
          <button
            type="button"
            className="btn"
            data-size="icon-sm"
            onClick={toggle}
            aria-label={playing ? t.preview.pause : t.preview.play}
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button
            type="button"
            className="btn"
            data-size="icon-sm"
            data-variant="ghost"
            onClick={toggleMute}
            aria-label={muted ? t.preview.unmute : t.preview.mute}
          >
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <span className="min-w-[42px] text-xs tabular-nums text-muted" aria-hidden>
            {time(frame)}
          </span>
          <label className="flex-1">
            <span className="sr-only">{t.preview.scrub}</span>
            <input
              type="range"
              min={0}
              max={Math.max(0, durationInFrames - 1)}
              value={Math.min(frame, Math.max(0, durationInFrames - 1))}
              onChange={(event) => {
                const next = Number(event.target.value);
                setFrame(next);
                playerRef.current?.seekTo(next);
              }}
              className="range"
              style={{ ["--fill" as string]: `${(Math.min(frame, Math.max(1, durationInFrames - 1)) / Math.max(1, durationInFrames - 1)) * 100}%` }}
            />
          </label>
          <span className="min-w-[42px] text-right text-xs tabular-nums text-faint">
            {time(durationInFrames)}
          </span>
        </div>
      ) : null}
    </div>
  );
}
