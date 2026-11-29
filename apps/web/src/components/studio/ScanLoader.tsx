"use client";

import "./scan-loader.css";
import type { FormatId } from "@freus/templates/types";
import { useT } from "@/lib/i18n";

/**
 * Shown while the AI prepares a video: a viewfinder frame with four corner
 * brackets, a blue scan line sweeping the frame and a 1–100 % counter.
 */
export function ScanLoader({ format, percent, label, opening = false }: { format: FormatId; percent: number; label: string; opening?: boolean }) {
  const t = useT();
  const value = Math.min(100, Math.max(1, Math.floor(percent)));
  const [w, h] = format.split(":").map(Number) as [number, number];
  return (
    <div
      className="scan-frame result-frame"
      data-opening={opening || undefined}
      style={{ aspectRatio: `${w} / ${h}`, maxWidth: format === "9:16" ? 340 : format === "4:5" ? 420 : "100%" }}
      role="progressbar"
      aria-label={t("Video tayyorlanmoqda")}
      aria-valuemin={1}
      aria-valuemax={100}
      aria-valuenow={value}
      aria-valuetext={`${value}% — ${label}`}
    >
      <span className="scan-grid" aria-hidden="true" />
      <span className="scan-beam" aria-hidden="true" />
      <span className="scan-corner tl" aria-hidden="true" />
      <span className="scan-corner tr" aria-hidden="true" />
      <span className="scan-corner bl" aria-hidden="true" />
      <span className="scan-corner br" aria-hidden="true" />

      <span className="scan-tag" aria-hidden="true">
        <i /> FREUS AI · {t("SKANER")}
      </span>
      <span className="scan-format" aria-hidden="true">
        {format}
      </span>
      <span className="scan-label" aria-hidden="true">
        {label}
      </span>
      <span className="scan-percent" aria-hidden="true">
        {value}
        <small>%</small>
      </span>
      <span className="scan-track" aria-hidden="true">
        <span style={{ transform: `scaleX(${value / 100})` }} />
      </span>
    </div>
  );
}
