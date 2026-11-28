import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { TEMPLATE_META, getMeta } from "@/lib/template-data";
import { CatalogProvider } from "@/components/catalog/CatalogContext";
import { TemplateDetail } from "@/components/catalog/TemplateDetail";

export function generateStaticParams() {
  return TEMPLATE_META.map((template) => ({ id: template.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const meta = getMeta(id);
  if (!meta) return { title: "Shablon topilmadi — FREUS AI" };
  return {
    title: `${meta.name} — FREUS AI motion shablon`,
    description: meta.description,
    openGraph: { images: [meta.media.poster] },
  };
}

export default async function TemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const meta = getMeta(id);
  if (!meta) notFound();
  const related = TEMPLATE_META.filter((t) => t.id !== meta.id && t.catalog.categories.some((c) => meta.catalog.categories.includes(c))).slice(0, 8);
  return (
    <CatalogProvider related={TEMPLATE_META}>
      <TemplateDetail template={meta} related={related} />
    </CatalogProvider>
  );
}
