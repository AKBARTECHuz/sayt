import type { Metadata } from "next";
import { Suspense } from "react";
import { SettingsPage } from "@/components/settings/SettingsPage";

export const metadata: Metadata = {
  title: "Sozlamalar — FREUS AI",
  description: "Profil, til, chat, studiya, koʻrinish va foydalanish sozlamalari.",
};

export default function Page() {
  return (
    <Suspense fallback={<div className="container-page pt-12 text-muted">Yuklanmoqda…</div>}>
      <SettingsPage />
    </Suspense>
  );
}
