import Link from "next/link";
import { AiLanding } from "@/components/ai/AiLanding";

export default function HomePage() {
  return (
    <AiLanding>
      <section id="shablonlar" aria-labelledby="videos-title" className="ai-videos">
        <div className="container-page">
          <div className="ai-videos-head">
            <h2 id="videos-title">Videolar</h2>
            <p>Siz yaratgan videolar shu yerda chiqadi.</p>
          </div>
          <div className="ai-videos-empty">
            <p>Hozircha video yoʻq.</p>
            <Link href="/yaratish" className="ai-start">
              Birinchi videoni yaratish
            </Link>
          </div>
        </div>
      </section>
    </AiLanding>
  );
}
