import type { Metadata } from "next";
import { AiLanding } from "@/components/ai/AiLanding";

export const metadata: Metadata = {
  title: "Gʻoyangizni yozing. Videoni AI tuzadi — FREUS AI",
  description: "FREUS AI rejissyori: biznesingiz haqida yozing — ssenariy, sahnalar va brend uslubi bilan tayyor motion video rejasi.",
};

export default function AiPage() {
  return <AiLanding />;
}
