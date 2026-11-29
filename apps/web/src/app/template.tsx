"use client";

import { usePathname } from "next/navigation";

/** Each page (except the home page, which has its own entrance) rises in on navigation. */
export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return <div className={pathname === "/" ? undefined : "page-enter"}>{children}</div>;
}
