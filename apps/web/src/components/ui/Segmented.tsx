"use client";

import type { FormatId } from "@freus/templates";

/** Small aspect-ratio glyph, like the format picker in video tools. */
export function FormatIcon({ format, size = 16 }: { format: FormatId; size?: number }) {
  const dims: Record<FormatId, [number, number]> = {
    "16:9": [1, 0.62],
    "9:16": [0.62, 1],
    "1:1": [0.8, 0.8],
    "4:5": [0.72, 0.9],
  };
  const [w, h] = dims[format];
  return (
    <span aria-hidden className="inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <span style={{ width: size * w, height: size * h, border: "2px solid currentColor", borderRadius: 3 }} />
    </span>
  );
}

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  disabled?: boolean;
  hint?: string;
}

/**
 * Segmented control in the style of modern video-generation tools: each
 * option is its own rounded tile; the selected tile lifts (grey) or inverts
 * (white, tone="light").
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  tone = "grey",
  stacked = false,
  size = "md",
  className = "",
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  tone?: "grey" | "light";
  stacked?: boolean;
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={`seg ${className}`} data-tone={tone} data-size={size} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={option.disabled}
            title={option.hint}
            className="seg-btn"
            data-active={active}
            data-stacked={stacked && option.icon ? "true" : undefined}
            onClick={() => onChange(option.value)}
          >
            {option.icon}
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
