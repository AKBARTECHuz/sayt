/** The site's main navigation — one list for the home top bar and the page header. */
export const SITE_NAV = [
  { href: "/", label: "Chat" },
  { href: "/yaratish", label: "Studiya" },
  { href: "/tarix", label: "Tarix" },
] as const;

export const isCurrent = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
