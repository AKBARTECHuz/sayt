import Link from "next/link";

/** FREUS AI lockup — the same on every page: chrome F mark, white "FREUS", blue "AI". */
export function Logo({ compact = false }: { compact?: boolean }) {
  const size = compact ? 28 : 32;
  return (
    <Link href="/" className="site-logo" aria-label="FREUS AI" data-no-translit>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/freus-mark.png" alt="" width={size} height={size} />
      <span style={{ fontSize: compact ? 16 : 18 }}>
        FREUS <b>AI</b>
      </span>
    </Link>
  );
}
