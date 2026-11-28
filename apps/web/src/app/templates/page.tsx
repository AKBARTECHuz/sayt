import { Suspense } from "react";
import type { Metadata } from "next";
import { TEMPLATE_META } from "@/lib/template-data";
import { CatalogProvider } from "@/components/catalog/CatalogContext";
import { AllTemplates } from "@/components/catalog/AllTemplates";

export const metadata: Metadata = {
  title: "Barcha shablonlar — FREUS AI",
  description: "FREUS AI motion shablonlari: kategoriya boʻyicha filtr va qidiruv.",
};

export default function TemplatesPage() {
  return (
    <CatalogProvider related={TEMPLATE_META}>
      <Suspense fallback={<div className="container-page py-10 text-muted">Yuklanmoqda…</div>}>
        <AllTemplates templates={TEMPLATE_META} />
      </Suspense>
    </CatalogProvider>
  );
}
