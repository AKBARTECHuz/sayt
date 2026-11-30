"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { Logo } from "./Logo";
import { ProfileMenu } from "./profile/ProfileMenu";
import { SITE_NAV, isCurrent } from "./site-nav";
import { useT } from "@/lib/i18n";

export function Header() {
  const pathname = usePathname();
  const t = useT();

  // The home page draws the same bar over its 3D hero.
  if (pathname === "/" || pathname === "/ai") return null;

  return (
    <header className="site-header">
      <div className="container-page site-header-row">
        <Logo />
        <nav className="site-nav" aria-label={t("Asosiy navigatsiya")}>
          {SITE_NAV.map((item) => (
            <Link key={item.href} href={item.href} aria-current={isCurrent(pathname, item.href) ? "page" : undefined}>
              {t(item.label)}
            </Link>
          ))}
        </nav>
        <div className="site-header-end">
          {pathname.startsWith("/yaratish") ? null : (
            <Link href="/yaratish" className="btn" data-variant="primary" data-size="sm">
              <Plus size={16} aria-hidden />
              <span className="hidden sm:inline">{t("Video yaratish")}</span>
            </Link>
          )}
          <ProfileMenu />
        </div>
      </div>
    </header>
  );
}
