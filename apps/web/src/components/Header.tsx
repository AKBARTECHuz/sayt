"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { LayoutGrid, Search, Sparkles, X } from "lucide-react";
import { Logo } from "./Logo";

function SearchBox({ autoFocus = false, onDone }: { autoFocus?: boolean; onDone?: () => void }) {
  const router = useRouter();
  const params = useSearchParams();
  const [value, setValue] = useState(params.get("q") ?? "");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setValue(params.get("q") ?? "");
  }, [params]);

  useEffect(() => {
    if (autoFocus) input.current?.focus();
  }, [autoFocus]);

  return (
    <form
      role="search"
      className="relative w-full"
      onSubmit={(event) => {
        event.preventDefault();
        const q = value.trim();
        router.push(q ? `/templates?q=${encodeURIComponent(q)}` : "/templates");
        onDone?.();
      }}
    >
      <label htmlFor={autoFocus ? "search-mobile" : "search"} className="sr-only">
        Shablon qidirish
      </label>
      <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" aria-hidden />
      <input
        ref={input}
        id={autoFocus ? "search-mobile" : "search"}
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Shablonlarni qidiring: logo, 3D, reels…"
        autoComplete="off"
        className="h-11 w-full rounded-[14px] border border-transparent bg-[var(--control)] pl-10 pr-28 text-[14px] text-text placeholder:text-faint hover:bg-[var(--control-hover)] focus:border-[var(--border-strong)] focus:outline-none"
      />
      <button type="submit" className="btn absolute right-1.5 top-1.5" data-variant="primary" data-size="sm" style={{ height: 32 }}>
        Qidirish
      </button>
    </form>
  );
}

export function Header() {
  const pathname = usePathname();
  const [mobileSearch, setMobileSearch] = useState(false);
  const isHome = pathname === "/";
  const isAll = pathname.startsWith("/templates");

  return (
    <header className="glass fixed inset-x-0 top-0 z-50 border-b border-border">
      <div className="container-page flex h-16 items-center gap-4">
        <Logo />
        <div className="mx-auto hidden w-full max-w-[600px] md:block">
          <Suspense fallback={<div className="h-11 w-full rounded-[14px] bg-[var(--control)]" />}>
            <SearchBox />
          </Suspense>
        </div>
        <nav className="ml-auto flex items-center gap-1 md:ml-0" aria-label="Asosiy navigatsiya">
          <Link
            href="/"
            className="btn hidden sm:inline-flex"
            data-variant={isHome ? undefined : "ghost"}
            data-size="sm"
            aria-current={isHome ? "page" : undefined}
          >
            <LayoutGrid size={16} aria-hidden /> Katalog
          </Link>
          <Link
            href="/templates"
            className="btn hidden lg:inline-flex"
            data-variant={isAll ? undefined : "ghost"}
            data-size="sm"
            aria-current={isAll ? "page" : undefined}
          >
            Barcha shablonlar
          </Link>
          <button
            type="button"
            className="btn md:hidden"
            data-variant="ghost"
            data-size="icon-sm"
            aria-label={mobileSearch ? "Qidiruvni yopish" : "Qidiruvni ochish"}
            aria-expanded={mobileSearch}
            onClick={() => setMobileSearch((open) => !open)}
          >
            {mobileSearch ? <X size={20} /> : <Search size={20} />}
          </button>
          <Link
            href="/templates"
            className="btn ml-1"
            data-variant="primary"
            data-size="sm"
          >
            <Sparkles size={16} aria-hidden />
            <span className="hidden sm:inline">Video yaratish</span>
            <span className="sm:hidden">Yaratish</span>
          </Link>
        </nav>
      </div>
      {mobileSearch ? (
        <div className="container-page pb-3 md:hidden">
          <Suspense fallback={null}>
            <SearchBox autoFocus onDone={() => setMobileSearch(false)} />
          </Suspense>
        </div>
      ) : null}
    </header>
  );
}
