import Link from "next/link";
import { Logo } from "./Logo";
import { T } from "@/lib/i18n";

export function Footer() {
  return (
    <footer className="border-t border-border bg-[var(--bg-elevated)]">
      <div className="container-page flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
        <div>
          <Logo compact />
          <p className="mt-3 max-w-md text-[13px] leading-relaxed text-muted">
            <T>Biznesingiz uchun professional motion videolar: reklama, mahsulot taqdimoti va ijtimoiy tarmoqlar uchun AI rejissyor.</T>
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-2">
          <Link href="/" className="btn" data-size="sm"><T>AI chat</T></Link>
          <Link href="/yaratish" className="btn" data-size="sm"><T>Video yaratish</T></Link>
        </nav>
      </div>
      <div className="border-t border-border">
        <div className="container-page flex flex-col gap-1 py-4 text-[12px] text-faint sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} FREUS AI</span>
          <span><T>Koʻrish va render bitta komponentdan · 30 kadr/s · H.264</T></span>
        </div>
      </div>
    </footer>
  );
}
