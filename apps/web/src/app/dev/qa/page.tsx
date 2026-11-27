import { notFound } from "next/navigation";
import { TEMPLATE_META } from "@/lib/template-data";
import { QaGrid } from "./QaGrid";

export const metadata = { title: "QA — FREUS AI" };

export default function QaPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <QaGrid templates={TEMPLATE_META} />;
}
