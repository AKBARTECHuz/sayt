import type { Metadata } from "next";
import { TEMPLATE_META } from "@/lib/template-data";
import { Studio } from "@/components/studio/Studio";

export const metadata: Metadata = {
  title: "Yaratish studiyasi — FREUS AI",
  description: "Matndan professional motion video: AI ssenariy yozadi, sahnalarni tuzadi, siz brend, format va harakatni boshqarasiz.",
};

export default function StudioPage() {
  return <Studio templates={TEMPLATE_META} />;
}
