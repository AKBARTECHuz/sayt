"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles } from "lucide-react";
import { Logo } from "./Logo";
import { ProfileMenu } from "./profile/ProfileMenu";
import { useT } from "@/lib/i18n";

export function Header() {
  const pathname = usePathname();
  const t = useT();

  // The home page (AI section) has its own full-screen top bar.
  if (pathname === "/" || pathname === "/ai") return null;

  return (
    <header className="glass fixed inset-x-0 top-0 z-50 border-b border-border">
      <div className="container-page flex h-16 items-center gap-4">
        <Logo />
        <nav className="ml-auto flex items-center gap-1" aria-label={t("Asosiy navigatsiya")}>
          <Link href="/" className="btn hidden sm:inline-flex" data-variant="ghost" data-size="sm">
            {t("AI chat")}
          </Link>
          <Link href="/yaratish" className="btn ml-1" data-variant="primary" data-size="sm" aria-current={pathname.startsWith("/yaratish") ? "page" : undefined}>
            <Sparkles size={16} aria-hidden />
            <span className="hidden sm:inline">{t("Video yaratish")}</span>
            <span className="sm:hidden">{t("Yaratish")}</span>
          </Link>
          <span className="ml-2">
            <ProfileMenu />
          </span>
        </nav>
      </div>
    </header>
  );
}
