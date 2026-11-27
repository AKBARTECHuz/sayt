import { notFound } from "next/navigation";
import { TEMPLATE_META, getMeta } from "@/lib/template-data";
import { PreviewClient } from "./PreviewClient";

export function generateStaticParams() {
  return TEMPLATE_META.map((template) => ({ id: template.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const meta = getMeta(id);
  return { title: meta ? `${meta.name} — FREUS AI` : "Shablon topilmadi — FREUS AI" };
}

export default async function TemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const meta = getMeta(id);
  if (!meta) notFound();
  return <PreviewClient template={meta} />;
}
