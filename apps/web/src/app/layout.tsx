import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter, Inter_Tight } from "next/font/google";
import "./globals.css";
import "./theme-light.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PrefsEffects } from "@/components/profile/PrefsEffects";
import { T } from "@/lib/i18n";
import { Splash } from "@/components/Splash";
import { PwaSetup } from "@/components/profile/InstallApp";

/* Runs before first paint so a saved light theme or language does not flash. */
const BOOT = `try{var s=JSON.parse(localStorage.getItem("freus-settings-v1")||"{}"),d=document.documentElement,t=s.theme||"dark";if(t==="system")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";d.dataset.theme=t;d.style.colorScheme=t;d.dataset.motion=s.reduceMotion?"reduce":"full";d.dataset.textSize=s.textSize||"m";var l=s.uiLanguage||(s.uiScript==="cyrl"?"uz-cyrl":"uz");d.lang={uz:"uz","uz-cyrl":"uz-Cyrl",ru:"ru",en:"en"}[l]||"uz";if(!sessionStorage.getItem("freus-splash")&&!s.reduceMotion&&!matchMedia("(prefers-reduced-motion: reduce)").matches){d.dataset.splash="1";sessionStorage.setItem("freus-splash","1")}}catch(e){}`;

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
  applicationName: "FREUS AI",
  appleWebApp: { capable: true, title: "FREUS AI", statusBarStyle: "black-translucent" },
  metadataBase: new URL("https://freus-ai.vercel.app"),
  title: "FREUS AI — sunʼiy intellekt bilan professional motion dizayn",
  description:
    "AI rejissyor bilan professional motion videolar: reklama, logo animatsiya, mahsulot taqdimoti va Reels. Gʻoyani yozing — AI videoni tuzadi.",
  openGraph: {
    title: "FREUS AI — chegarasiz yarating",
    description: "AI bilan professional motion video yaratish platformasi.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0c0c0c",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz" data-theme="dark" className={`${inter.variable} ${interTight.variable} ${plexMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-surface focus:px-4 focus:py-2"
        >
          <T>Asosiy kontentga oʻtish</T>
        </a>
        <Splash />
        <PwaSetup />
        <PrefsEffects />
        <Header />
        <main id="main" className="min-h-[100dvh] pt-16">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
