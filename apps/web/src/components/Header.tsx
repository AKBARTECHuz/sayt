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
        className="h-10 w-full border border-border bg-surface-2 pl-10 pr-24 text-[14px] text-text placeholder:text-faint focus:border-[var(--accent)] focus:outline-none"
      />
      <button type="submit" className="absolute right-1 top-1 h-8 bg-[var(--accent)] px-3 text-[13px] font-semibold text-white hover:brightness-110">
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
        <div className="mx-auto hidden w-full max-w-[560px] md:block">
          <Suspense fallback={<div className="h-10 w-full bg-surface-2" />}>
            <SearchBox />
          </Suspense>
        </div>
        <nav className="ml-auto flex items-center gap-1 md:ml-0" aria-label="Asosiy navigatsiya">
          <Link
            href="/"
            className={`hidden h-10 items-center gap-2 px-3 text-[14px] font-medium sm:inline-flex ${isHome ? "text-text" : "text-muted hover:text-text"}`}
            aria-current={isHome ? "page" : undefined}
          >
            <LayoutGrid size={16} aria-hidden /> Katalog
          </Link>
          <Link
            href="/templates"
            className={`hidden h-10 items-center px-3 text-[14px] font-medium lg:inline-flex ${isAll ? "text-text" : "text-muted hover:text-text"}`}
            aria-current={isAll ? "page" : undefined}
          >
            Barcha shablonlar
          </Link>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center text-muted hover:text-text md:hidden"
            aria-label={mobileSearch ? "Qidiruvni yopish" : "Qidiruvni ochish"}
            aria-expanded={mobileSearch}
            onClick={() => setMobileSearch((open) => !open)}
          >
            {mobileSearch ? <X size={20} /> : <Search size={20} />}
          </button>
          <Link
            href="/templates"
            className="ml-1 inline-flex h-10 items-center gap-2 bg-[var(--accent)] px-3.5 text-[14px] font-semibold text-white hover:brightness-110 sm:px-4"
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
