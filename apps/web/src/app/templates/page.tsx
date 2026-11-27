import { Gallery } from "@/components/Gallery";
import { TEMPLATE_META } from "@/lib/template-data";

export const metadata = {
  title: "Shablonlar — FREUS AI",
};

export default function TemplatesPage() {
  return <Gallery templates={TEMPLATE_META} />;
}
