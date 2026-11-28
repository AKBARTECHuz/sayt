import Link from "next/link";
import type { TemplateMeta } from "@/lib/types";
import { CATALOG_ROWS } from "@/lib/catalog";

/** Each wordmark gets its own typographic treatment so the band reads like a
 * wall of brand marks — built only from FREUS's own template names. */
const STYLES: React.CSSProperties[] = [
  { fontWeight: 900, letterSpacing: "-0.04em", textTransform: "uppercase" },
  { fontWeight: 300, letterSpacing: "0.02em", fontStyle: "italic" },
  { fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", fontSize: "0.78em" },
  { fontWeight: 700, letterSpacing: "-0.03em" },
  { fontWeight: 500, letterSpacing: "0.22em", textTransform: "uppercase", fontSize: "0.62em" },
  { fontWeight: 900, letterSpacing: "-0.02em", fontStyle: "italic" },
];

function Track({ items, reverse, duration }: { items: { label: string; href: string }[]; reverse?: boolean; duration: number }) {
  // Two identical halves → translate -50% loops seamlessly.
  const doubled = [...items, ...items];
  return (
    <div className="marquee" data-reverse={reverse ? "true" : undefined} style={{ ["--marquee-duration" as string]: `${duration}s` }}>
      <ul className="marquee-track">
        {doubled.map((item, index) => (
          <li key={`${item.label}-${index}`} aria-hidden={index >= items.length ? true : undefined}>
            <Link href={item.href} tabIndex={index >= items.length ? -1 : undefined} className="marquee-item" style={STYLES[index % STYLES.length]}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Marquee({ templates }: { templates: TemplateMeta[] }) {
  const names = templates.map((t) => ({ label: t.name, href: `/templates/${t.id}` }));
  const rows = CATALOG_ROWS.filter((r) => r.id !== "premium" && r.id !== "new").map((r) => ({ label: r.title, href: `/templates?category=${r.id}` }));
  return (
    <section aria-labelledby="marquee-title" className="overflow-hidden border-b border-border py-12 md:py-16">
      <div className="container-page mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-10">
        <h2 id="marquee-title" className="max-w-[22ch] text-[26px] font-semibold leading-[1.15] tracking-[-0.02em] text-text md:text-[36px]">
          Har bir uslub uchun <span className="chrome-text">original animatsion shablon</span>
        </h2>
        <p className="max-w-[44ch] text-[14px] leading-relaxed text-muted">
          {templates.length} ta shablon, {rows.length} ta yoʻnalish — logo animatsiyadan 3D mahsulot reklamasigacha. Barchasi FREUS AI jamoasi tomonidan yaratilgan.
        </p>
      </div>
      <div className="flex flex-col gap-6 md:gap-8">
        <Track items={names} duration={Math.max(40, names.length * 3.2)} />
        <Track items={rows} reverse duration={Math.max(34, rows.length * 4)} />
      </div>
    </section>
  );
}
