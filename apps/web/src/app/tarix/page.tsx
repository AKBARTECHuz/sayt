import type { Metadata } from "next";
import { HistoryPage } from "@/components/history/HistoryPage";

export const metadata: Metadata = {
  title: "Tarix — FREUS AI",
  description: "Siz yaratgan videolar tarixi.",
};

export default function Page() {
  return <HistoryPage />;
}
