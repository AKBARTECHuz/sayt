"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, X } from "lucide-react";
import type { FormatId } from "@freus/templates";
import type { TemplateMeta } from "@/lib/types";
import { TemplateInfo } from "./TemplateInfo";
import { FORMAT_SIZE, LivePreview } from "./LivePreview";

export function PreviewModal({
  template,
  related,
  onClose,
  onSwitch,
}: {
  template: TemplateMeta;
  related: TemplateMeta[];
  onClose: () => void;
  onSwitch: (template: TemplateMeta) => void;
}) {
  const [format, setFormat] = useState<FormatId>(template.formats.includes("16:9") ? "16:9" : (template.formats[0] as FormatId));
  const dialog = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setFormat(template.formats.includes("16:9") ? "16:9" : (template.formats[0] as FormatId));
    dialog.current?.scrollTo({ top: 0 });
  }, [template]);

  useEffect(() => {
    closeButton.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "Tab" && dialog.current) {
        const focusable = dialog.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), [tabindex]:not([tabindex='-1'])");
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const size = FORMAT_SIZE[format];
  const tall = size.height > size.width;

  return (
    <div className="fixed inset-0 z-[70] flex items-stretch justify-center bg-black/80 backdrop-blur-sm sm:items-start sm:p-6 lg:p-10" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="preview-title"
        className="relative flex max-h-full w-full max-w-[1240px] flex-col overflow-y-auto border border-border bg-[var(--bg-elevated)] shadow-[var(--shadow-lg)]"
      >
        <div className="sticky top-0 z-10 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-[var(--bg-elevated)]/95 px-4 backdrop-blur">
          <p className="truncate text-[13px] text-muted">
            Preview · <span className="text-text">{template.name}</span>
          </p>
          <div className="flex items-center gap-2">
            <Link href={`/create/${template.id}?format=${encodeURIComponent(format)}`} className="hidden h-9 items-center gap-2 bg-[var(--accent)] px-3.5 text-[13px] font-semibold text-white hover:brightness-110 sm:inline-flex">
              Use This Template <ArrowRight size={15} aria-hidden />
            </Link>
            <button ref={closeButton} type="button" onClick={onClose} className="inline-flex h-9 w-9 items-center justify-center border border-border text-muted hover:text-text" aria-label="Yopish">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="grid gap-0 lg:grid-cols-[minmax(0,1.65fr)_minmax(320px,1fr)]">
          <div className="self-start border-b border-border lg:sticky lg:top-14 lg:border-b-0 lg:border-r">
            <div className="flex items-center justify-center bg-black">
              <div className="relative w-full" style={{ aspectRatio: `${size.width} / ${size.height}`, maxWidth: tall ? 420 : undefined, maxHeight: tall ? "70vh" : undefined }}>
                <LivePreview key={`${template.id}-${format}`} template={template} format={format} controls autoPlay className="absolute inset-0" />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3">
              <span className="mr-1 text-[12px] font-semibold uppercase tracking-[0.12em] text-faint">Format</span>
              {template.formats.map((item) => (
                <button key={item} type="button" className="chip h-8 px-3 text-[12px]" data-active={item === format} aria-pressed={item === format} onClick={() => setFormat(item)}>
                  {item}
                </button>
              ))}
              <span className="ml-auto flex items-center gap-2 text-[12px] text-faint">
                <span className="tag border border-border text-muted">Demo</span>
                Namoyish maʼlumoti — sizning videongiz emas
              </span>
            </div>
          </div>
          <div className="p-5 lg:p-6">
            <TemplateInfo template={template} format={format} headingId="preview-title" />
          </div>
        </div>

        {related.length ? (
          <div className="border-t border-border p-5 lg:p-6">
            <h3 className="mb-3 text-[14px] font-semibold text-text">Oʻxshash shablonlar</h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {related.map((item) => (
                <button key={item.id} type="button" onClick={() => onSwitch(item)} className="group text-left">
                  <div className="media-16x9 border border-border group-hover:border-[var(--accent)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.media.poster} alt="" loading="lazy" width={640} height={360} />
                  </div>
                  <p className="mt-1.5 truncate text-[12px] font-medium text-muted group-hover:text-text">{item.name}</p>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="sticky bottom-0 border-t border-border bg-[var(--bg-elevated)] p-3 sm:hidden">
          <Link href={`/create/${template.id}?format=${encodeURIComponent(format)}`} className="flex h-11 w-full items-center justify-center gap-2 bg-[var(--accent)] text-[14px] font-semibold text-white">
            Use This Template <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
      </div>
    </div>
  );
}
