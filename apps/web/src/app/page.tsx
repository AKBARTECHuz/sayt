import { TEMPLATE_META } from "@/lib/template-data";
import { CATALOG_ROWS, FEATURED_ID, templatesForRow } from "@/lib/catalog";
import { CatalogProvider } from "@/components/catalog/CatalogContext";
import { CatalogRow } from "@/components/catalog/CatalogRow";
import { CategoryNav } from "@/components/catalog/CategoryNav";
import { FeaturedHero } from "@/components/catalog/FeaturedHero";
import { Marquee } from "@/components/catalog/Marquee";

export default function HomePage() {
  const featured = TEMPLATE_META.find((t) => t.id === FEATURED_ID) ?? TEMPLATE_META[0];
  return (
    <CatalogProvider related={TEMPLATE_META}>
      {featured ? <FeaturedHero template={featured} count={TEMPLATE_META.length} /> : null}
      <Marquee templates={TEMPLATE_META} />
      <CategoryNav mode="anchors" />
      <div className="pb-10">
        {CATALOG_ROWS.map((row, index) => (
          <CatalogRow key={row.id} row={row} index={index} templates={templatesForRow(TEMPLATE_META, row.id)} />
        ))}
      </div>
    </CatalogProvider>
  );
}
