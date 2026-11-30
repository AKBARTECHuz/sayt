import Link from "next/link";
import { T } from "@/lib/i18n";

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[62vh] flex-col items-center justify-center py-20 text-center">
      <p className="not-found-code" aria-hidden="true">
        404
      </p>
      <h1 className="mt-2 text-[26px] font-semibold md:text-[32px]">
        <T>Sahifa topilmadi</T>
      </h1>
      <p className="mt-3 max-w-md text-[15px] text-muted">
        <T>Manzil xato boʻlishi yoki sahifa oʻchirilgan boʻlishi mumkin.</T>
      </p>
      <Link href="/" className="btn mt-7" data-variant="primary">
        <T>Bosh sahifaga qaytish</T>
      </Link>
    </div>
  );
}
