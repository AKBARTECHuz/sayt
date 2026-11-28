import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter, Inter_Tight } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

const inter = Inter({
  subsets: ["latin", "latin-ext", "cyrillic"],
  display: "swap",
  variable: "--font-inter",
});

const interTight = Inter_Tight({
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-inter-tight",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-plex-mono",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://freus-ai.vercel.app"),
  title: "FREUS AI — sunʼiy intellekt bilan professional motion dizayn",
  description:
    "Professional motion video shablonlar katalogi: logo animatsiya, kino sarlavhalar, mahsulot reklamasi, reels va 3D. Matn va brendingizni kiriting — 4 formatda tayyor.",
  openGraph: {
    title: "FREUS AI — chegarasiz yarating",
    description: "Professional motion design shablonlari va AI video yaratish platformasi.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#050507",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz" data-theme="dark" className={`${inter.variable} ${interTight.variable} ${plexMono.variable}`} suppressHydrationWarning>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-surface focus:px-4 focus:py-2"
        >
          Asosiy kontentga oʻtish
        </a>
        <Header />
        <main id="main" className="min-h-[100dvh] pt-16">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
