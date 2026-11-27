"use client";

import { useEffect } from "react";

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
      <p className="eyebrow">Xatolik</p>
      <h1 className="mt-3 text-[24px] font-semibold tracking-tight">
        Nimadir notoʻgʻri ketdi
      </h1>
      <p className="mt-3 max-w-md text-sm text-muted">
        Sahifani qayta yuklab koʻring. Muammo takrorlansa, shablonlar roʻyxatiga qayting.
      </p>
      <button type="button" className="btn mt-6" data-variant="primary" onClick={reset}>
        Qayta urinish
      </button>
    </div>
  );
}
