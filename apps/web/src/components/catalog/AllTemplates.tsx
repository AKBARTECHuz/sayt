"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SearchX } from "lucide-react";
import type { CatalogCategory } from "@freus/templates";
import { CATALOG_ROWS, ROW_BY_ID, inRow, searchTemplates } from "@/lib/catalog";
import type { TemplateMeta } from "@/lib/types";
import { CategoryNav } from "./CategoryNav";
import { VideoCard } from "./VideoCard";

const TIERS = [
  { id: "all", label: "Hammasi" },
  { id: "free", label: "Free" },
  { id: "premium", label: "Premium" },
] as const;

export function AllTemplates({ templates }: { templates: TemplateMeta[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const q = params.get("q") ?? "";
  const categoryParam = params.get("category");
  const category = categoryParam && ROW_BY_ID.has(categoryParam as CatalogCategory) ? (categoryParam as CatalogCategory) : null;
  const tier = (params.get("tier") ?? "all") as (typeof TIERS)[number]["id"];

  const results = useMemo(() => {
    let list = searchTemplates(templates, q);
    if (category) list = list.filter((t) => inRow(t, category));
    if (tier !== "all") list = list.filter((t) => t.catalog.tier === tier);
    return list;
  }, [templates, q, category, tier]);

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`/templates${next.toString() ? `?${next}` : ""}`, { scroll: false });
  };

  const title = category ? ROW_BY_ID.get(category)?.title : q ? `“${q}” boʻyicha natijalar` : "Barcha shablonlar";
  const note = category ? ROW_BY_ID.get(category)?.note : "Kategoriya, tarif yoki qidiruv boʻyicha saralang";

  return (
    <>
      <CategoryNav mode="links" active={category} />
      <div className="container-page py-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-faint">
              <Link href="/" className="hover:text-text">Katalog</Link> / {category ? "Kategoriya" : "Shablonlar"}
            </p>
            <h1 className="mt-2 text-[28px] font-extrabold tracking-[-0.02em] text-text md:text-[34px]">{title}</h1>
            <p className="mt-1 text-[14px] text-muted">{note}</p>
          </div>
          <div className="flex items-center gap-1.5" role="group" aria-label="Tarif">
            {TIERS.map((item) => (
              <button key={item.id} type="button" className="chip h-9" data-active={tier === item.id} aria-pressed={tier === item.id} onClick={() => setParam("tier", item.id === "all" ? null : item.id)}>
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-4 text-[13px] text-faint" aria-live="polite">
          {results.length} ta shablon
          {q || category || tier !== "all" ? (
            <>
              {" · "}
              <Link href="/templates" className="text-[var(--accent-2)] hover:underline">
                filtrlarni tozalash
              </Link>
            </>
          ) : null}
        </p>

        {results.length ? (
          <ul className="mt-5 grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {results.map((template, index) => (
              <li key={template.id}>
                <VideoCard template={template} priority={index < 6} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-10 flex flex-col items-center border border-dashed border-border py-16 text-center">
            <SearchX size={28} className="text-faint" aria-hidden />
            <p className="mt-3 text-[16px] font-semibold text-text">Hech narsa topilmadi</p>
            <p className="mt-1 text-[14px] text-muted">Qidiruvni qisqartiring yoki boshqa kategoriyani tanlang.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {CATALOG_ROWS.slice(0, 5).map((row) => (
                <Link key={row.id} href={`/templates?category=${row.id}`} className="chip">
                  {row.title}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
