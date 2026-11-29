"use client";

import { useEffect } from "react";
import { T } from "@/lib/i18n";

export default function ErrorState({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="eyebrow"><T>Xatolik</T></p>
      <h1 className="mt-3 text-[24px] font-semibold tracking-tight">
        <T>Nimadir notoʻgʻri ketdi</T>
      </h1>
      <p className="mt-3 max-w-md text-sm text-muted">
        <T>Sahifani qayta yuklab koʻring. Muammo takrorlansa, bosh sahifaga qayting.</T>
      </p>
      <button type="button" className="btn mt-6" data-variant="primary" onClick={reset}>
        <T>Qayta urinish</T>
      </button>
    </div>
  );
}
