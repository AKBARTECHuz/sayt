"use client";

import "./history.css";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Search, Sparkles } from "lucide-react";
import { useT } from "@/lib/i18n";
import { useVideos } from "@/lib/video-history";
import { HistoryCard } from "./VideoCard";
import { PageHeader } from "@/components/ui/PageHeader";

export function HistoryPage() {
  const t = useT();
  const videos = useVideos();
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? videos.filter((v) => `${v.title} ${v.prompt}`.toLowerCase().includes(q)) : videos;
  }, [videos, query]);

  return (
    <div className="container-page pb-24 pt-8 md:pt-12">
      <PageHeader
        title={t("Tarix")}
        description={t("Siz yaratgan videolar. Shu brauzerda saqlanadi.")}
        actions={
          videos.length ? (
            <label className="hv-search">
              <Search size={16} aria-hidden />
              <span className="sr-only">{t("Qidirish")}</span>
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Nomi yoki matni boʻyicha qidiring")} />
            </label>
          ) : null
        }
      />

      {videos.length === 0 ? (
        <div className="hv-empty">
          <Sparkles size={22} aria-hidden />
          <p className="text-[16px] font-medium">{t("Hali video yaratilmagan")}</p>
          <p className="text-[13.5px] text-muted">{t("Studiyada yaratgan har bir videongiz shu yerda saqlanadi.")}</p>
          <Link href="/yaratish" className="btn mt-2" data-variant="primary">
            {t("Video yaratish")}
          </Link>
        </div>
      ) : shown.length === 0 ? (
        <p className="mt-10 text-[14px] text-muted">{t("Hech narsa topilmadi.")}</p>
      ) : (
        <div className="hv-grid">
          {shown.map((v) => (
            <HistoryCard key={v.id} video={v} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Home page "Videolar" section: the latest videos, or an empty state. */
export function RecentVideos() {
  const t = useT();
  const videos = useVideos();
  return (
    <>
      <div className="ai-videos-head">
        <h2 id="videos-title">{t("Videolar")}</h2>
        <p>
          {videos.length ? (
            <Link href="/tarix" className="hv-all">
              {t("Barcha tarix")}
            </Link>
          ) : (
            t("Siz yaratgan videolar shu yerda chiqadi.")
          )}
        </p>
      </div>
      {videos.length ? (
        <div className="hv-grid hv-grid-home">
          {videos.slice(0, 6).map((v) => (
            <HistoryCard key={v.id} video={v} compact />
          ))}
        </div>
      ) : (
        <div className="ai-videos-empty">
          <p>{t("Hozircha video yoʻq.")}</p>
          <Link href="/yaratish" className="ai-start">
            {t("Birinchi videoni yaratish")}
          </Link>
        </div>
      )}
    </>
  );
}
