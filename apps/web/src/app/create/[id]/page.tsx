import { notFound } from "next/navigation";
import { TEMPLATE_META, getMeta } from "@/lib/template-data";
import { Customizer } from "./Customizer";

export function generateStaticParams() {
  return TEMPLATE_META.map((template) => ({ id: template.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const meta = getMeta(id);
  return { title: meta ? `${meta.name} — moslashtirish` : "Shablon topilmadi" };
}

export default async function CreatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const meta = getMeta(id);
  if (!meta) notFound();
  return <Customizer template={meta} />;
}
