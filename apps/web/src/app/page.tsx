import { AiLanding } from "@/components/ai/AiLanding";
import { RecentVideos } from "@/components/history/HistoryPage";

export default function HomePage() {
  return (
    <AiLanding>
      <section id="videolar" aria-labelledby="videos-title" className="ai-videos">
        <div className="container-page">
          <RecentVideos />
        </div>
      </section>
    </AiLanding>
  );
}
