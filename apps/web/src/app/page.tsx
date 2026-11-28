import { TEMPLATE_META } from "@/lib/template-data";
import { CATALOG_ROWS, FEATURED_ID, RIBBON_IDS, templatesForRow } from "@/lib/catalog";
import { CatalogProvider } from "@/components/catalog/CatalogContext";
import { CatalogRow } from "@/components/catalog/CatalogRow";
import { CategoryNav } from "@/components/catalog/CategoryNav";
import { FeaturedHero } from "@/components/catalog/FeaturedHero";
import { Marquee } from "@/components/catalog/Marquee";
import { RibbonHero } from "@/components/catalog/RibbonHero";

export default function HomePage() {
  const featured = TEMPLATE_META.find((t) => t.id === FEATURED_ID) ?? TEMPLATE_META[0];
  const ribbon = RIBBON_IDS.map((id) => TEMPLATE_META.find((t) => t.id === id)).filter((t): t is (typeof TEMPLATE_META)[number] => Boolean(t));
  return (
    <CatalogProvider related={TEMPLATE_META}>
      <RibbonHero templates={ribbon} />
      <div id="katalog" className="scroll-mt-16" />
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
