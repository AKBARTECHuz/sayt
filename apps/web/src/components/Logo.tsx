import Link from "next/link";

/** FREUS AI lockup: the chrome "F" mark + chrome wordmark with a blue "AI". */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="group flex shrink-0 items-center gap-2.5" aria-label="FREUS AI — bosh sahifa" data-no-translit>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/freus-mark.png" alt="" width={34} height={34} className="h-[34px] w-[34px] object-contain drop-shadow-[0_0_10px_rgba(47,107,255,0.35)]" />
      <span className={`flex items-baseline gap-1.5 whitespace-nowrap ${compact ? "text-[17px]" : "text-[19px]"} font-extrabold tracking-[-0.01em]`}>
        <span className="chrome-text">FREUS</span>
        <span className="accent-text">AI</span>
      </span>
    </Link>
  );
}
