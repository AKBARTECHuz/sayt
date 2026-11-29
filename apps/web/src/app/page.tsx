import { TEMPLATE_META } from "@/lib/template-data";
import { AiLanding } from "@/components/ai/AiLanding";
import { VideoCard } from "@/components/catalog/VideoCard";

export default function HomePage() {
  return (
    <AiLanding>
      <section id="shablonlar" aria-labelledby="videos-title" className="ai-videos">
        <div className="container-page">
          <div className="ai-videos-head">
            <h2 id="videos-title">Tayyor videolar</h2>
            <p>Istalganini bosing — toʻliq ekranda koʻring yoki oʻz brendingizga moslang.</p>
          </div>
          <ul className="grid grid-cols-1 gap-x-4 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 min-[1700px]:grid-cols-4">
            {TEMPLATE_META.map((template, index) => (
              <li key={template.id}>
                <VideoCard template={template} priority={index < 3} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </AiLanding>
  );
}
