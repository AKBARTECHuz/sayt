import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-3 text-[28px] font-semibold tracking-tight md:text-[36px]">
        Sahifa topilmadi
      </h1>
      <p className="mt-3 max-w-md text-sm text-muted">
        Manzil xato boʻlishi yoki sahifa oʻchirilgan boʻlishi mumkin.
      </p>
      <Link href="/" className="btn mt-6" data-variant="primary">
        Bosh sahifaga qaytish
      </Link>
    </div>
  );
}
