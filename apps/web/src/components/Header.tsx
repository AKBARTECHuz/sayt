"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { t } from "@/lib/i18n";

function ThemeToggle() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const current = document.documentElement.dataset.theme;
    setTheme(current === "light" ? "light" : "dark");
    setMounted(true);
  }, []);

  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("freus-theme", next);
    } catch {
      /* storage blocked — theme still switches for this session */
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className="btn"
      data-size="icon"
      data-variant="ghost"
      aria-label={theme === "dark" ? t.nav.themeLight : t.nav.themeDark}
      title={theme === "dark" ? t.nav.themeLight : t.nav.themeDark}
    >
      {mounted && theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

export function Header() {
  const pathname = usePathname();
  const isGallery = pathname === "/templates";

  return (
    <header className="glass fixed inset-x-0 top-0 z-50 border-b">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/templates" className="flex items-center gap-2.5" aria-label={t.brand}>
          <span
            aria-hidden
            className="grid h-8 w-8 place-items-center rounded-[10px] text-[13px] font-extrabold tracking-tight"
            style={{ background: "var(--accent)", color: "var(--accent-contrast)" }}
          >
            F
          </span>
          <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight">{t.brand}</span>
          <span className="badge ml-1 hidden sm:inline-flex">{t.nav.gallery}</span>
        </Link>

        <nav className="flex items-center gap-1" aria-label="Asosiy navigatsiya">
          <Link
            href="/templates"
            className="btn"
            data-variant={isGallery ? "primary" : "ghost"}
            data-size="sm"
          >
            {t.nav.gallery}
          </Link>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
