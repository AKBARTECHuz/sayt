import { TEMPLATE_META } from "@/lib/template-data";
import { CatalogProvider } from "@/components/catalog/CatalogContext";
import { RibbonHero } from "@/components/catalog/RibbonHero";
import { VideoCard } from "@/components/catalog/VideoCard";

export default function HomePage() {
  return (
    <CatalogProvider related={TEMPLATE_META}>
      <RibbonHero />
      <section id="shablonlar" aria-labelledby="videos-title" className="scroll-mt-20 pb-16 pt-6 md:pt-10">
        <div className="container-page">
          <h2 id="videos-title" className="sr-only">
            Video shablonlar
          </h2>
          <ul className="grid grid-cols-1 gap-x-4 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 min-[1700px]:grid-cols-4">
            {TEMPLATE_META.map((template, index) => (
              <li key={template.id}>
                <VideoCard template={template} priority={index < 6} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </CatalogProvider>
  );
}
