import Link from "next/link";
import { Logo } from "./Logo";
import { T } from "@/lib/i18n";

const LINKS = [
  { href: "/", label: "Chat" },
  { href: "/yaratish", label: "Studiya" },
  { href: "/tarix", label: "Tarix" },
  { href: "/sozlamalar", label: "Sozlamalar" },
];

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container-page site-footer-row">
        <div className="site-footer-brand">
          <Logo compact />
          <p>
            <T>AI rejissyor bilan biznesingiz uchun motion videolar.</T>
          </p>
        </div>
        <nav aria-label="Footer" className="site-footer-links">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href}>
              <T>{l.label}</T>
            </Link>
          ))}
        </nav>
      </div>
      <div className="container-page site-footer-base">
        <span>© {new Date().getFullYear()} FREUS AI</span>
      </div>
    </footer>
  );
}
