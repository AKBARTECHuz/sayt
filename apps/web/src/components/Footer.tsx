import Link from "next/link";
import { CATALOG_ROWS } from "@/lib/catalog";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="border-t border-border bg-[var(--bg-elevated)]">
      <div className="container-page grid gap-8 py-10 md:grid-cols-[1.2fr_2fr]">
        <div>
          <Logo compact />
          <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-muted">
            Sunʼiy intellekt yordamida professional motion dizayn. Shablonlar, AI rejalashtirish va aniq render — bitta platformada.
          </p>
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-faint">Chegarasiz yarating</p>
        </div>
        <nav aria-label="Footer kategoriyalar" className="grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
          {CATALOG_ROWS.map((row) => (
            <Link key={row.id} href={`/templates?category=${row.id}`} className="text-[13px] text-muted hover:text-text">
              {row.title}
            </Link>
          ))}
        </nav>
      </div>
      <div className="border-t border-border">
        <div className="container-page flex flex-col gap-1 py-4 text-[12px] text-faint sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} FREUS AI</span>
          <span>Koʻrish va render bitta komponentdan · 30 kadr/s · H.264</span>
        </div>
      </div>
    </footer>
  );
}
