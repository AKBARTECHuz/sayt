"use client";

import "./ai-landing.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { RibbonHero } from "@/components/catalog/RibbonHero";

/**
 * FREUS AI — AI section: hero composer + "how the director thinks" chat panel.
 * The composer is real: text (typed or dictated) and an optional logo go to the
 * studio, which runs the AI director on arrival.
 */

const REVEAL = "cubic-bezier(0.16, 1, 0.3, 1)";
const LIFT = "cubic-bezier(0.22, 1, 0.36, 1)";
const STUDIO_KEY = "freus-studio-v1";

const NAV = [
  { href: "#features", label: "Imkoniyatlar" },
  { href: "#shablonlar", label: "Videolar" },
  { href: "/yaratish", label: "Studiya" },
  { href: "/templates", label: "Shablonlar" },
];

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function getRecognition(): Recognition | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

/* ---------------- icons (inline SVG only) ---------------- */
const PlusIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
    <path d="M12 5v14M5 12h14" />
  </svg>
);
const BulbIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3Z" />
  </svg>
);
const MicIcon = ({ filled = false }: { filled?: boolean }) => (
  <svg viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" />
  </svg>
);
const ArrowUp = ({ color }: { color: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 19V5M6 11l6-6 6 6" />
  </svg>
);
const UserIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="#f2f2f2" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="8.5" r="3.6" />
    <path d="M5 20c1.2-3.6 4-5.4 7-5.4s5.8 1.8 7 5.4" />
  </svg>
);

/* ---------------- WAAPI helpers ---------------- */
function lift(el: Element | null, distance: number, delay: number, duration = 500, easing = LIFT): Animation | null {
  if (!el) return null;
  return el.animate(
    [
      { opacity: 0, transform: `translate3d(0, ${distance}px, 0)` },
      { opacity: 1, transform: "translate3d(0, 0, 0)" },
    ],
    { duration, delay, easing, fill: "both" },
  );
}
function maskLine(el: Element, delay: number): Animation {
  return el.animate(
    [
      { opacity: 0, transform: "translateY(108%)" },
      { opacity: 1, offset: 0.14 },
      { opacity: 1, transform: "translateY(0)" },
    ],
    { duration: 950, delay, easing: REVEAL, fill: "both" },
  );
}

export function AiLanding({ children }: { children?: React.ReactNode }) {
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const s2 = useRef<HTMLElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<Recognition | null>(null);
  const [menu, setMenu] = useState(false);
  const [text, setText] = useState("");
  const [deep, setDeep] = useState(false);
  const [logo, setLogo] = useState<{ name: string; dataUrl: string } | null>(null);
  const [hint, setHint] = useState("");
  const [micOk, setMicOk] = useState(true);
  const [listening, setListening] = useState<null | "hero" | "chat">(null);
  const [chatText, setChatText] = useState("");

  /* ---------- entrance choreography ---------- */
  useEffect(() => {
    const page = root.current;
    if (!page) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      page.classList.remove("entrance", "entrance-s2");
      return;
    }
    const D = window.matchMedia("(max-width: 680px)").matches ? 0.7 : 1;
    const q = (sel: string) => page.querySelector(sel);
    const qa = (sel: string) => Array.from(page.querySelectorAll(sel));
    let cancelled = false;
    const s1: Animation[] = [];
    const failsafe = window.setTimeout(() => page.classList.remove("entrance"), 3500);

    const runHero = () => {
      if (cancelled) return;
      const push = (a: Animation | null) => a && s1.push(a);
      const logoEl = q(".section-one .ai-logo");
      if (logoEl)
        s1.push(
          logoEl.animate([{ opacity: 0, transform: "scale(0.92)" }, { opacity: 1, transform: "scale(1)" }], {
            duration: 600,
            easing: LIFT,
            fill: "both",
          }),
        );
      qa(".section-one .nav-links a").forEach((el, i) => push(lift(el, 10, 100 + i * 50)));
      push(lift(q(".section-one .ai-burger"), 10, 160));
      push(lift(q(".section-one .ai-top-right .ai-start"), 10, 260));
      qa(".section-one .hl-line").forEach((el, i) => s1.push(maskLine(el, 200 + i * 90)));
      push(lift(q(".section-one .ai-sub"), 14, 520, 650));
      const shell = q(".section-one .composer-shell");
      if (shell)
        s1.push(
          shell.animate(
            [
              { opacity: 0, transform: `translate3d(0, ${22 * D}px, 0) scale(0.985)` },
              { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" },
            ],
            { duration: 950, delay: 640, easing: REVEAL, fill: "both" },
          ),
        );
      push(lift(q(".section-one .composer textarea"), 10, 780, 550));
      qa(".section-one .controls > [data-enter]").forEach((el, i) => push(lift(el, 10, 840 + i * 55)));
      const glow = q(".section-one .composer-glow");
      if (glow)
        s1.push(
          glow.animate(
            [
              { opacity: 0, clipPath: "inset(0 40% 0 40%)" },
              { opacity: 0.95, clipPath: "inset(0 0% 0 0%)" },
            ],
            { duration: 800, delay: 940, easing: REVEAL, fill: "both" },
          ),
        );
      qa(".section-one .strip li").forEach((el, i) => push(lift(el, 12, 1080 + i * 60)));
      Promise.all(s1.map((a) => a.finished))
        .catch(() => undefined)
        .then(() => {
          if (cancelled) return;
          window.clearTimeout(failsafe);
          page.classList.remove("entrance");
          s1.forEach((a) => a.cancel());
          page.classList.add("hero-ready");
        });
    };

    // Wait for the font (or 400 ms) so the headline never swaps mid-tween.
    let started = false;
    const go = () => {
      if (started) return;
      started = true;
      runHero();
    };
    const fontTimer = window.setTimeout(go, 400);
    document.fonts?.ready.then(go).catch(go);

    /* section two: once, when 20% into view */
    const section = s2.current;
    const s2Anims: Animation[] = [];
    let observer: IntersectionObserver | null = null;
    if (section) {
      observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          observer?.disconnect();
          const sq = (sel: string) => section.querySelector(sel);
          const sqa = (sel: string) => Array.from(section.querySelectorAll(sel));
          const push = (a: Animation | null) => a && s2Anims.push(a);
          sqa(".hl-line").forEach((el, i) => s2Anims.push(maskLine(el, i * 90)));
          push(lift(sq(".s2-sub"), 14, 300, 650));
          const panel = sq(".ai-panel");
          if (panel)
            s2Anims.push(
              panel.animate(
                [
                  { opacity: 0, transform: `translate3d(0, ${26 * D}px, 0) scale(0.985)` },
                  { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" },
                ],
                { duration: 1000, delay: 400, easing: REVEAL, fill: "both" },
              ),
            );
          push(lift(sq(".reasoning"), 10, 680));
          const chat = sq(".chat");
          if (chat)
            s2Anims.push(
              chat.animate([{ transform: `translate3d(0, ${18 * D}px, 0)` }, { transform: "translate3d(0, 0, 0)" }], {
                duration: 850,
                delay: 720,
                easing: REVEAL,
                fill: "both",
              }),
            );
          sqa(".msg").forEach((el, i) => push(lift(el, 10, 880 + i * 65)));
          push(lift(sq(".inputbar"), 10, 1240));
          Promise.all(s2Anims.map((a) => a.finished))
            .catch(() => undefined)
            .then(() => {
              page.classList.remove("entrance-s2");
              s2Anims.forEach((a) => a.cancel());
            });
        },
        { rootMargin: "0px 0px -20% 0px", threshold: 0 },
      );
      observer.observe(section);
    }

    return () => {
      cancelled = true;
      window.clearTimeout(failsafe);
      window.clearTimeout(fontTimer);
      observer?.disconnect();
    };
  }, []);

  /* ---------- mobile menu ---------- */
  useEffect(() => {
    document.body.classList.toggle("menu-open", menu);
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    const onResize = () => window.innerWidth > 1024 && setMenu(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      document.body.classList.remove("menu-open");
    };
  }, [menu]);

  useEffect(() => setMicOk(Boolean(getRecognition())), []);

  /* ---------- actions ---------- */
  const toggleMic = (target: "hero" | "chat") => {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const rec = getRecognition();
    if (!rec) {
      setMicOk(false);
      return;
    }
    rec.lang = "uz-UZ";
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (event) => {
      const said = Array.from(event.results)
        .map((r) => r[0]?.transcript ?? "")
        .join(" ")
        .trim();
      if (!said) return;
      if (target === "hero") setText((t) => (t ? `${t.trim()} ${said}` : said));
      else setChatText((t) => (t ? `${t.trim()} ${said}` : said));
    };
    rec.onend = () => setListening(null);
    rec.onerror = () => setListening(null);
    recRef.current = rec;
    setListening(target);
    rec.start();
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (!["image/png", "image/webp", "image/jpeg", "image/svg+xml"].includes(file.type) || file.size > 3 * 1024 * 1024) {
      setHint("Logo: PNG, WEBP, JPG yoki SVG, 3 MB gacha.");
      return;
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    }).catch(() => "");
    if (dataUrl) {
      setLogo({ name: file.name, dataUrl });
      setHint("");
    }
  };

  const sendToStudio = useCallback(
    (brief: string) => {
      const clean = brief.trim();
      if (clean.length < 8) {
        setHint("Kamida bitta toʻliq jumla yozing — masalan, biznesingiz va video maqsadi.");
        return;
      }
      try {
        const raw = localStorage.getItem(STUDIO_KEY);
        const current = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
        localStorage.setItem(
          STUDIO_KEY,
          JSON.stringify({
            ...current,
            mode: "text",
            prompt: clean.slice(0, 1200),
            durationSec: deep ? 60 : 30,
            ...(logo ? { logo: logo.dataUrl } : {}),
          }),
        );
      } catch {
        /* storage blocked: the studio still opens with the brief in the URL-less state */
      }
      router.push("/yaratish?ai=1");
    },
    [deep, logo, router],
  );

  return (
    <div ref={root} className="ai-page entrance entrance-s2">
      <noscript>
        <style>{`.ai-page [data-enter],.ai-page .hl-line{opacity:1!important}`}</style>
      </noscript>

      {/* ============================== SECTION 1 ============================== */}
      <section className="section-one" id="home">
        <RibbonHero backdrop />
        <div className="ai-shell">
          <header className="ai-topbar">
            <Link href="#home" className="ai-logo" aria-label="FREUS AI — yuqoriga" data-enter>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/freus-mark.png" alt="" width={52} height={52} />
              <span>
                FREUS <b>AI</b>
              </span>
            </Link>
            <nav aria-label="AI boʻlimi">
              <ul className="nav-links">
                {NAV.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} data-enter>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="ai-top-right">
              <Link href="/yaratish" className="ai-start" data-enter>
                Bepul boshlash
              </Link>
              <button
                type="button"
                className="ai-burger"
                aria-label={menu ? "Menyuni yopish" : "Menyuni ochish"}
                aria-expanded={menu}
                aria-controls="navOverlay"
                onClick={() => setMenu((open) => !open)}
                data-enter
              >
                <span />
                <span />
                <span />
              </button>
            </div>
          </header>

          <div className="ai-hero">
            <h1>
              <span className="hl-mask">
                <span className="hl-line">Gʻoyangizni yozing.</span>
              </span>
              <span className="hl-mask">
                <span className="hl-line">Videoni AI tuzadi</span>
              </span>
            </h1>
            <p className="ai-sub" data-enter>
              Ssenariy, sahna va brend uslubini tuzadigan AI rejissyor —{" "}
              <br />
              shunchaki javob emas, tayyor video rejasi.
            </p>

            <div className="composer-shell" data-enter>
              <form
                className="composer"
                onSubmit={(e) => {
                  e.preventDefault();
                  sendToStudio(text);
                }}
              >
                <span className="composer-glow" aria-hidden="true" data-enter />
                <label htmlFor="ai-brief" className="sr-only">
                  Video uchun brief
                </label>
                <textarea
                  id="ai-brief"
                  rows={2}
                  maxLength={1200}
                  value={text}
                  placeholder="Biznesingiz, mahsulotingiz yoki gʻoyangiz haqida yozing…"
                  onChange={(e) => {
                    setText(e.target.value);
                    if (hint) setHint("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendToStudio(text);
                    }
                  }}
                  data-enter
                />
                <div className="controls">
                  <button type="button" className="ai-chip ai-chip-round" aria-label="Logo biriktirish" title="Logo biriktirish" onClick={() => fileRef.current?.click()} data-enter>
                    <PlusIcon />
                  </button>
                  <input ref={fileRef} type="file" accept="image/png,image/webp,image/jpeg,image/svg+xml" className="sr-only" tabIndex={-1} onChange={(e) => void onFile(e.target.files?.[0])} />
                  {logo ? (
                    <span className="attach-thumb">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={logo.dataUrl} alt="" />
                      <button type="button" aria-label="Logoni olib tashlash" onClick={() => setLogo(null)}>
                        ×
                      </button>
                    </span>
                  ) : null}
                  <button
                    type="button"
                    className="ai-chip ai-chip-pill"
                    aria-pressed={deep}
                    title="60 soniyalik, koʻproq sahnali batafsil video"
                    onClick={() => setDeep((d) => !d)}
                    data-enter
                  >
                    <BulbIcon />
                    Chuqur reja
                    <span className="pill-meta">· 60 s</span>
                  </button>
                  <span className="controls-spacer" />
                  <button
                    type="button"
                    className="mic"
                    aria-label={listening === "hero" ? "Tinglashni toʻxtatish" : "Ovoz bilan yozish"}
                    title={micOk ? "Ovoz bilan yozish" : "Brauzeringiz ovozli kiritishni qoʻllamaydi"}
                    disabled={!micOk}
                    data-live={listening === "hero"}
                    onClick={() => toggleMic("hero")}
                    data-enter
                  >
                    <MicIcon />
                  </button>
                  <button type="submit" className="send" aria-label="Studiyaga yuborish" data-enter>
                    <span className="send-inner">
                      <ArrowUp color="#fafafa" />
                    </span>
                  </button>
                </div>
              </form>
            </div>
            <p className="composer-hint" role="status">
              {hint}
            </p>
          </div>

          <ul className="strip" aria-label="FREUS AI imkoniyatlari">
            <li data-enter>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="3" y="3" width="7.5" height="7.5" rx="2" />
                <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" />
                <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" />
                <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" />
              </svg>
              23 ta shablon
            </li>
            <li data-enter>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="2.5" y="6" width="12" height="8" rx="1.5" />
                <rect x="16.5" y="3" width="5" height="9" rx="1.2" />
                <rect x="9" y="16" width="6" height="6" rx="1.2" />
              </svg>
              4 format
            </li>
            <li data-enter>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M3 12h18M12 3c2.6 2.6 2.6 15.4 0 18M12 3c-2.6 2.6-2.6 15.4 0 18" />
              </svg>
              3 til
            </li>
            <li data-enter>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 2.5l2.4 6.1 6.1 2.4-6.1 2.4L12 19.5l-2.4-6.1-6.1-2.4 6.1-2.4L12 2.5Z" />
              </svg>
              AI rejissyor
            </li>
          </ul>
        </div>
      </section>

      {/* ============================== MOBILE OVERLAY ============================== */}
      <div id="navOverlay" className={`nav-overlay${menu ? " open" : ""}`} role="dialog" aria-modal="true" aria-label="Menyu" aria-hidden={!menu}>
        <ul>
          {NAV.map((item) => (
            <li key={item.href}>
              <Link href={item.href} onClick={() => setMenu(false)} tabIndex={menu ? 0 : -1}>
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="overlay-foot">
          <div className="bar" />
          <Link href="/yaratish" className="ai-start" onClick={() => setMenu(false)} tabIndex={menu ? 0 : -1}>
            Bepul boshlash
          </Link>
        </div>
      </div>

      {/* ============================== SECTION 2 ============================== */}
      <section ref={s2} className="section-two" id="features" aria-labelledby="features-title">
        <div className="s2-wrap">
          <h2 id="features-title">
            <span className="hl-mask">
              <span className="hl-line">Biznes tilida gaplashadi.</span>
            </span>
            <span className="hl-mask">
              <span className="hl-line">Motion dizayn tilida javob beradi.</span>
            </span>
          </h2>
          <p className="s2-sub" data-enter>
            Gʻoyani oddiy soʻzlar bilan yozing. Sahna, format va uslubni AI tanlaydi —{" "}
            <br />
            siz esa har bir detalni boshqarasiz.
          </p>

          <div className="ai-panel" data-enter>
            <div className="reasoning" data-enter>
              <i aria-hidden="true" />
              AI rejissyor · namuna suhbat
            </div>
            <div className="chat">
              <div className="msg user" data-enter>
                <div className="bubble">
                  <p>Choyxonamiz uchun Instagramʼga 30 soniyalik reklama kerak.</p>
                </div>
                <span className="avatar user">
                  <UserIcon />
                </span>
              </div>
              <div className="msg ai" data-enter>
                <span className="avatar ai" aria-hidden="true" />
                <div className="bubble">
                  <p>Videoni uch qismga boʻlaman:</p>
                  <div className="gap" />
                  <p>• Kirish: brend va kayfiyat</p>
                  <p>• Menyu va asosiy taom</p>
                  <p>• Manzil va chaqiruv</p>
                  <div className="gap" />
                  <p>Format 9:16 boʻlsinmi yoki 1:1?</p>
                </div>
              </div>
              <div className="msg user" data-enter>
                <div className="bubble">
                  <p>9:16. Brend ranglarimiz — toʻq yashil va oltin.</p>
                </div>
                <span className="avatar user">
                  <UserIcon />
                </span>
              </div>
              <div className="msg ai" data-enter>
                <span className="avatar ai" aria-hidden="true" />
                <div className="bubble">
                  <p>Ranglarni barcha sahnalarga qulfladim va har bir matnni oʻqish vaqtiga moslab joylashtirdim. Narx yoki manzilni yozsangiz, chaqiruv sahnasiga qoʻshaman.</p>
                </div>
              </div>
              <div className="msg user" data-enter>
                <div className="bubble">
                  <p>Endi shu videoning kirillcha versiyasini ham tayyorla.</p>
                </div>
                <span className="avatar user">
                  <UserIcon />
                </span>
              </div>

              <form
                className="inputbar"
                data-enter
                onSubmit={(e) => {
                  e.preventDefault();
                  if (chatText.trim().length < 8) {
                    setHint("Kamida bitta toʻliq jumla yozing.");
                    document.getElementById("ai-brief")?.scrollIntoView({ behavior: "smooth", block: "center" });
                    return;
                  }
                  sendToStudio(chatText);
                }}
              >
                <label htmlFor="ai-chat-input" className="sr-only">
                  Video gʻoyasi
                </label>
                <input id="ai-chat-input" value={chatText} maxLength={1200} placeholder="Bugun qanday video yaratamiz?" onChange={(e) => setChatText(e.target.value)} />
                <button
                  type="button"
                  className="ib-mic"
                  aria-label={listening === "chat" ? "Tinglashni toʻxtatish" : "Ovoz bilan yozish"}
                  disabled={!micOk}
                  onClick={() => toggleMic("chat")}
                >
                  <MicIcon filled />
                </button>
                <button type="submit" className="ib-send" aria-label="Studiyaga yuborish">
                  <ArrowUp color="#ffffff" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {children}
    </div>
  );
}
