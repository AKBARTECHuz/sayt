import Link from "next/link";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="border-t border-border bg-[var(--bg-elevated)]">
      <div className="container-page flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
        <div>
          <Logo compact />
          <p className="mt-3 max-w-md text-[13px] leading-relaxed text-muted">
            Biznesingiz uchun professional motion videolar: reklama, mahsulot taqdimoti va ijtimoiy tarmoqlar — tayyor shablonlardan.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-2">
          <Link href="/#shablonlar" className="btn" data-size="sm">Shablonlar</Link>
          <Link href="/templates" className="btn" data-size="sm">Qidiruv va filtr</Link>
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
