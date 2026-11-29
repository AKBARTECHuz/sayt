"use client";

import "./ai-landing.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { RibbonHero } from "@/components/catalog/RibbonHero";
import { ProfileMenu } from "@/components/profile/ProfileMenu";
import { CHAT_KEY, readProfile, readSettings, usePrefs } from "@/lib/prefs";
import { useT } from "@/lib/i18n";
import { latinToCyrillic } from "@/lib/uz-translit";
import { ArrowDown, Check, Copy, RotateCcw, ThumbsDown, ThumbsUp } from "lucide-react";
import { formatTokens, onUsage, readUsage, recordUsage, type DailyUsage } from "@/lib/ai-usage";

/**
 * FREUS AI home: a video & motion chat (ChatGPT-style) over the 3D ribbon,
 * plus a sample-conversation section. The assistant only talks about video;
 * any plan can be sent to the studio, which builds the video.
 */

const REVEAL = "cubic-bezier(0.16, 1, 0.3, 1)";
const LIFT = "cubic-bezier(0.22, 1, 0.36, 1)";
const STUDIO_KEY = "freus-studio-v2";
const OFF_TOPIC_START = "Men faqat video va motion dizayn";

const NAV = [
  { href: "#features", label: "Imkoniyatlar" },
  { href: "#videolar", label: "Videolar" },
  { href: "/yaratish", label: "Studiya" },
  { href: "/tarix", label: "Tarix" },
];

const EXAMPLES = [
  "Choyxonam uchun 30 soniyalik Instagram reklama kerak…",
  "Yangi mahsulotimiz uchun 3D taqdimot videosi…",
  "Kompaniyamiz logotipi uchun kinematik intro…",
  "Haftalik aksiya haqida Reels: 20% chegirma…",
  "Onlayn kursimiz uchun YouTube reklama…",
];

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  pending?: boolean;
  error?: boolean;
  tokens?: number;
  rating?: "up" | "down";
}

type SpeechResult = { isFinal: boolean; 0: { transcript: string } };
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: { resultIndex: number; results: ArrayLike<SpeechResult> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  start: () => void;
  stop: () => void;
};

function getRecognition(): Recognition | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

const uid = () => Math.random().toString(36).slice(2, 10);
const joinSpeech = (base: string, said: string) => {
  const clean = said.replace(/\s+/g, " ").trim();
  if (!clean) return base;
  const head = base.trim();
  return head ? `${head} ${clean}` : clean.charAt(0).toUpperCase() + clean.slice(1);
};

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
const StopIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="7" y="7" width="10" height="10" rx="2" fill="#fafafa" />
  </svg>
);
const UserIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="#f2f2f2" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="8.5" r="3.6" />
    <path d="M5 20c1.2-3.6 4-5.4 7-5.4s5.8 1.8 7 5.4" />
  </svg>
);

/** Five level bars; AiLanding drives their height from the microphone. */
const MicWave = () => (
  <span className="mic-wave" aria-hidden="true">
    <i />
    <i />
    <i />
    <i />
    <i />
  </span>
);

/** Headline whose letters rise one by one; the word "AI" carries a moving shine. */
function SplitHeadline({ text, cyrillic }: { text: string; cyrillic: boolean }) {
  let n = 0;
  return (
    <span className="hl-line hl-chars" data-no-translit>
      {text.split(" ").map((word, w, words) => {
        const shown = cyrillic && word !== "AI" ? latinToCyrillic(word) : word;
        return (
          <Fragment key={w}>
            <span className={word === "AI" ? "hl-word ai-word" : "hl-word"}>
              {Array.from(shown).map((ch, i) => (
                <span key={i} className="ch" style={{ "--i": n++ } as React.CSSProperties}>
                  {ch}
                </span>
              ))}
            </span>
            {w < words.length - 1 ? " " : null}
          </Fragment>
        );
      })}
    </span>
  );
}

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
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const threadEnd = useRef<HTMLDivElement>(null);
  const recRef = useRef<Recognition | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [menu, setMenu] = useState(false);
  const [text, setText] = useState("");
  const [deep, setDeep] = useState(false);
  const [logo, setLogo] = useState<{ name: string; dataUrl: string } | null>(null);
  const [hint, setHint] = useState("");
  const [micOk, setMicOk] = useState(true);
  const [listening, setListening] = useState<null | "hero" | "chat">(null);
  const [chatText, setChatText] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [usage, setUsage] = useState<DailyUsage | null>(null);
  const [placeholder, setPlaceholder] = useState("Video haqida yozing…");
  const [focused, setFocused] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [ripple, setRipple] = useState(0);
  const [atBottom, setAtBottom] = useState(true);
  /* Entrance flags live in React state: an imperative classList change would be
     undone the next time React writes className (e.g. when the chat starts). */
  const [introDone, setIntroDone] = useState(false);
  const [featuresDone, setFeaturesDone] = useState(false);
  const [heroReady, setHeroReady] = useState(false);
  const [charsGo, setCharsGo] = useState(false);
  const chatting = messages.length > 0;
  const t = useT();
  const lastAssistantId = [...messages].reverse().find((m) => m.role === "assistant")?.id;
  const { settings } = usePrefs();

  /* ---------- entrance choreography ---------- */
  useEffect(() => {
    const page = root.current;
    if (!page) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches || readSettings().reduceMotion;
    if (reduce) {
      setIntroDone(true);
      setFeaturesDone(true);
      return;
    }
    const D = window.matchMedia("(max-width: 680px)").matches ? 0.7 : 1;
    const q = (sel: string) => page.querySelector(sel);
    const qa = (sel: string) => Array.from(page.querySelectorAll(sel));
    let cancelled = false;
    const s1: Animation[] = [];
    const failsafe = window.setTimeout(() => setIntroDone(true), 3500);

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
      push(lift(q(".section-one .ai-top-right .ai-profile"), 10, 260));
      qa(".section-one .hl-line:not(.hl-chars)").forEach((el, i) => s1.push(maskLine(el, 200 + i * 90)));
      page.classList.add("chars-go");
      setCharsGo(true);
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
      push(lift(q(".section-one .usage-line"), 12, 1080));
      Promise.all(s1.map((a) => a.finished))
        .catch(() => undefined)
        .then(() => {
          if (cancelled) return;
          window.clearTimeout(failsafe);
          page.classList.remove("entrance"); // sync, so cancelling the fills cannot flash
          page.classList.add("hero-ready");
          setIntroDone(true);
          setHeroReady(true);
          s1.forEach((a) => a.cancel());
        });
    };

    let started = false;
    const go = () => {
      if (started) return;
      started = true;
      runHero();
    };
    // First visit in a session shows the splash screen; start the hero as it lifts.
    const splashing = document.documentElement.dataset.splash === "1";
    const fontTimer = window.setTimeout(go, splashing ? 1250 : 400);
    if (!splashing) document.fonts?.ready.then(go).catch(go);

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
              setFeaturesDone(true);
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

  /* ---------- usage, mic support ---------- */
  useEffect(() => {
    setMicOk(Boolean(getRecognition()));
    setUsage(readUsage());
    return onUsage(() => setUsage(readUsage()));
  }, []);

  /* ---------- typing placeholder ---------- */
  useEffect(() => {
    if (text || focused || chatting) {
      setPlaceholder(chatting ? t("Javob yozing yoki aniqlashtiring…") : t("Video haqida yozing…"));
      return;
    }
    if (!settings.typingPlaceholder) {
      setPlaceholder(t("Video haqida yozing…"));
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || settings.reduceMotion) {
      setPlaceholder(t(EXAMPLES[0] ?? ""));
      return;
    }
    let example = 0;
    let chars = 0;
    let deleting = false;
    let timer = 0;
    const tick = () => {
      const current = t(EXAMPLES.at(example % EXAMPLES.length) ?? "");
      if (!deleting) {
        chars += 1;
        setPlaceholder(current.slice(0, chars));
        if (chars >= current.length) {
          deleting = true;
          timer = window.setTimeout(tick, 1700);
          return;
        }
        timer = window.setTimeout(tick, 42);
      } else {
        chars -= 2;
        setPlaceholder(current.slice(0, Math.max(0, chars)));
        if (chars <= 0) {
          deleting = false;
          chars = 0;
          example += 1;
          timer = window.setTimeout(tick, 380);
          return;
        }
        timer = window.setTimeout(tick, 18);
      }
    };
    timer = window.setTimeout(tick, 1400);
    return () => window.clearTimeout(timer);
  }, [text, focused, chatting, settings.typingPlaceholder, settings.reduceMotion, t]);

  /* ---------- saved conversation (Settings → Chat → save) ---------- */
  useEffect(() => {
    if (!readSettings().saveChat) return;
    try {
      const raw = localStorage.getItem(CHAT_KEY);
      const saved = raw ? (JSON.parse(raw) as ChatMessage[]) : [];
      if (Array.isArray(saved) && saved.length) setMessages(saved.filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string").slice(-40));
    } catch {
      /* ignore broken history */
    }
  }, []);

  useEffect(() => {
    if (sending) return;
    try {
      if (!settings.saveChat || messages.length === 0) localStorage.removeItem(CHAT_KEY);
      else localStorage.setItem(CHAT_KEY, JSON.stringify(messages.filter((m) => !m.pending).slice(-40)));
    } catch {
      /* storage blocked */
    }
  }, [messages, sending, settings.saveChat]);

  /* ---------- is the end of the thread on screen? (scroll button) ---------- */
  const atBottomRef = useRef(true);
  useEffect(() => {
    const end = threadEnd.current;
    if (!chatting || !end) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = Boolean(entry?.isIntersecting);
        atBottomRef.current = visible;
        setAtBottom(visible);
      },
      { rootMargin: "0px 0px -170px 0px" },
    );
    observer.observe(end);
    return () => observer.disconnect();
  }, [chatting]);

  /* ---------- keep the newest message in view ---------- */
  useEffect(() => {
    if (!chatting) return;
    if (atBottomRef.current) threadEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, chatting]);

  /* ---------- mic waveform: bars follow the input level while dictating ---------- */
  useEffect(() => {
    if (!listening || !navigator.mediaDevices?.getUserMedia) return;
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;
    let raf = 0;
    let stopped = false;
    void (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (stopped) return stream.getTracks().forEach((track) => track.stop());
        ctx = new AudioContext();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        ctx.createMediaStreamSource(stream).connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteFrequencyData(data);
          const bars = document.querySelectorAll<HTMLElement>(".mic-wave i");
          bars.forEach((bar, i) => {
            const v = (data[2 + i * 3] ?? 0) / 255;
            bar.style.transform = `scaleY(${(0.18 + v * 1.1).toFixed(2)})`;
          });
          raf = requestAnimationFrame(tick);
        };
        document.querySelectorAll(".mic-wave").forEach((w) => w.setAttribute("data-live", "true"));
        tick();
      } catch {
        /* no level meter: the bars keep their idle animation */
      }
    })();
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((track) => track.stop());
      void ctx?.close();
    };
  }, [listening]);

  /* ---------- dictation: writes every phrase as it is spoken ---------- */
  const toggleMic = (target: "hero" | "chat") => {
    if (listening) {
      recRef.current?.stop();
      setListening(null);
      return;
    }
    const rec = getRecognition();
    if (!rec) {
      setMicOk(false);
      setHint("Bu brauzer ovozli kiritishni qoʻllamaydi. Chrome yoki Edge'da oching.");
      return;
    }
    rec.lang = readSettings().micLanguage;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    const base = target === "hero" ? text : chatText;
    let finals = "";
    rec.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (!result) continue;
        if (result.isFinal) finals += `${result[0].transcript} `;
        else interim += result[0].transcript;
      }
      const value = joinSpeech(base, `${finals}${interim}`);
      if (target === "hero") setText(value);
      else setChatText(value);
    };
    rec.onend = () => setListening(null);
    rec.onerror = (event) => {
      setListening(null);
      if (event?.error === "not-allowed") setHint("Mikrofonga ruxsat berilmadi. Brauzer sozlamalarida ruxsat bering.");
    };
    recRef.current = rec;
    setListening(target);
    setHint("");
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

  /* ---------- chat ---------- */
  /** Streams a new assistant reply after `base` (which ends with the user's message). */
  const streamReply = useCallback(
    async (base: ChatMessage[]) => {
      const reply: ChatMessage = { id: uid(), role: "assistant", content: "", pending: true };
      const history = base.filter((m) => !m.error && !m.pending).map((m) => ({ role: m.role, content: m.content }));
      setMessages([...base, reply]);
      setSending(true);
      const controller = new AbortController();
      abortRef.current = controller;
      const patch = (update: Partial<ChatMessage>) =>
        setMessages((list) => list.map((m) => (m.id === reply.id ? { ...m, ...update } : m)));
      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: history,
            prefs: (() => {
              // Read at send time: this callback can outlive a settings change.
              const now = readSettings();
              const who = readProfile();
              return {
                language: now.aiLanguage,
                style: now.replyStyle,
                name: who.name.trim().slice(0, 60),
                business: who.business.trim().slice(0, 400),
              };
            })(),
          }),
          signal: controller.signal,
        });
        if (!response.ok || !response.body) {
          const data = (await response.json().catch(() => ({}))) as { error?: string };
          patch({ content: data.error ?? "AI javob bermadi.", pending: false, error: true });
          return;
        }
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          patch({ content: buffer.split("\u0000")[0] ?? "" });
        }
        const [answer, meta] = buffer.split("\u0000");
        let tokens = 0;
        let failed: string | null = null;
        if (meta?.startsWith("USAGE ")) {
          try {
            tokens = (JSON.parse(meta.slice(6)) as { total?: number }).total ?? 0;
          } catch {
            /* ignore */
          }
        } else if (meta?.startsWith("ERROR ")) {
          try {
            failed = (JSON.parse(meta.slice(6)) as { error?: string }).error ?? "AI javob bermadi.";
          } catch {
            failed = "AI javob bermadi.";
          }
        }
        if (failed) patch({ content: answer?.trim() ? `${answer.trim()}\n\n${failed}` : failed, pending: false, error: true });
        else {
          patch({ content: (answer ?? "").trim(), pending: false, tokens });
          recordUsage(tokens, response);
        }
      } catch (error) {
        const aborted = error instanceof DOMException && error.name === "AbortError";
        setMessages((list) =>
          list.map((m) =>
            m.id === reply.id
              ? { ...m, pending: false, error: !aborted || !m.content, content: m.content || (aborted ? "Toʻxtatildi." : "Internet aloqasini tekshiring.") }
              : m,
          ),
        );
      } finally {
        setSending(false);
        abortRef.current = null;
      }
    },
    [],
  );

  const sendChat = useCallback(
    async (raw: string) => {
      const content = raw.trim();
      if (!content || sending) return;
      if (listening) {
        recRef.current?.stop();
        setListening(null);
      }
      setText("");
      setChatText("");
      setHint("");
      await streamReply([...messages, { id: uid(), role: "user", content }]);
    },
    [messages, sending, listening, streamReply],
  );

  /** Asks again for the last answer. */
  const regenerate = () => {
    if (sending) return;
    const lastUser = messages.map((m) => m.role).lastIndexOf("user");
    if (lastUser >= 0) void streamReply(messages.slice(0, lastUser + 1));
  };

  const copyReply = async (m: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(m.content);
      setCopied(m.id);
      window.setTimeout(() => setCopied((id) => (id === m.id ? null : id)), 1600);
    } catch {
      setHint(t("Nusxa olib boʻlmadi."));
    }
  };

  const rate = (m: ChatMessage, rating: "up" | "down") => {
    const next = m.rating === rating ? undefined : rating;
    setMessages((list) => list.map((x) => (x.id === m.id ? { ...x, rating: next } : x)));
    if (next) {
      void fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: next, reply: m.content.slice(0, 600) }),
      }).catch(() => undefined);
    }
  };

  const sendToStudio = useCallback(
    (brief: string) => {
      const clean = brief.trim();
      if (clean.length < 8) {
        setHint("Kamida bitta toʻliq jumla yozing — biznesingiz va video maqsadi.");
        return;
      }
      try {
        const raw = localStorage.getItem(STUDIO_KEY);
        const current = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
        localStorage.setItem(
          STUDIO_KEY,
          JSON.stringify({
            ...current,
            prompt: clean.slice(0, 1200),
            durationSec: deep ? 60 : 30,
            clips: [],
            ...(logo ? { logo: logo.dataUrl } : {}),
          }),
        );
      } catch {
        /* storage blocked */
      }
      const go = () => router.push("/yaratish?ai=1");
      const doc = document as Document & { startViewTransition?: (cb: () => Promise<void>) => { finished: Promise<void> } };
      if (!doc.startViewTransition || readSettings().reduceMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return go();
      // The composer morphs into the studio form while the studio loads.
      const root = document.documentElement;
      root.classList.add("vt-brief");
      const transition = doc.startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            const done = () => {
              window.removeEventListener("freus-studio-ready", done);
              resolve();
            };
            window.addEventListener("freus-studio-ready", done);
            window.setTimeout(done, 1500);
            go();
          }),
      );
      void transition.finished.finally(() => root.classList.remove("vt-brief"));
    },
    [deep, logo, router],
  );

  const briefFromChat = () => {
    // Skip questions the AI declined as off-topic: they are not part of the brief.
    const users = messages
      .filter((m, i) => m.role === "user" && !messages[i + 1]?.content.startsWith(OFF_TOPIC_START))
      .map((m) => m.content);
    const plan = [...messages].reverse().find((m) => m.role === "assistant" && !m.error && !m.content.startsWith(OFF_TOPIC_START));
    const parts = [users.join("\n")];
    if (plan?.content) parts.push(`Kelishilgan reja:\n${plan.content}`); // brief for the AI: stays in Uzbek
    return parts.join("\n\n").slice(0, 1200);
  };

  const newChat = () => {
    abortRef.current?.abort();
    try {
      localStorage.removeItem(CHAT_KEY);
    } catch {
      /* ignore */
    }
    setMessages([]);
    setText("");
    setHint("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const newChatRef = useRef(newChat);
  useEffect(() => {
    newChatRef.current = newChat;
  });
  useEffect(() => {
    const onNew = () => newChatRef.current();
    window.addEventListener("freus-new-chat", onNew);
    return () => window.removeEventListener("freus-new-chat", onNew);
  }, []);

  const submitHero = () => {
    if (text.trim().length < 2) {
      setHint("Avval video haqida bir-ikki soʻz yozing.");
      textareaRef.current?.focus();
      return;
    }
    void sendChat(text);
  };

  return (
    <div
      ref={root}
      className={`ai-page${introDone ? "" : " entrance"}${featuresDone ? "" : " entrance-s2"}${heroReady ? " hero-ready" : ""}${charsGo ? " chars-go" : ""}${chatting ? " chatting" : ""}`}
    >
      <noscript>
        <style>{`.ai-page [data-enter],.ai-page .hl-line{opacity:1!important}`}</style>
      </noscript>

      {/* ============================== SECTION 1 — CHAT ============================== */}
      <section className="section-one" id="home">
        {settings.ribbon ? <RibbonHero backdrop paused={chatting} /> : null}
        <div className="aurora" data-always={settings.ribbon ? undefined : true} aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div className="ai-shell">
          <header className="ai-topbar">
            <Link href="#home" className="ai-logo" aria-label={t("FREUS AI — yuqoriga")} data-enter data-no-translit>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/freus-mark.png" alt="" width={52} height={52} />
              <span>
                FREUS <b>AI</b>
              </span>
            </Link>
            <nav aria-label={t("Asosiy navigatsiya")}>
              <ul className="nav-links">
                {NAV.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} data-enter>
                      {t(item.label)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="ai-top-right">
              <span className="ai-profile" data-enter>
                <ProfileMenu />
              </span>
              <button
                type="button"
                className="ai-burger"
                aria-label={menu ? t("Menyuni yopish") : t("Menyuni ochish")}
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

          <div className="ai-hero" data-mode={chatting ? "chat" : "empty"}>
            {chatting ? (
              <div className="thread" aria-live="polite">
                <div className="thread-top">
                  <span>
                    <span data-no-translit>FREUS AI</span> · {t("video va motion boʻyicha suhbat")}
                  </span>
                  <button type="button" onClick={newChat}>
                    {t("Yangi suhbat")}
                  </button>
                </div>
                {messages.map((m) =>
                  m.role === "user" ? (
                    <div key={m.id} className="msg user">
                      <div className="bubble" data-no-translit>
                        <p className="pre">{m.content}</p>
                      </div>
                      <span className="avatar user">
                        <UserIcon />
                      </span>
                    </div>
                  ) : (
                    <div key={m.id} className="msg ai">
                      <span className="avatar ai" aria-hidden="true" />
                      <div className="msg-col">
                        <div className="bubble" data-error={m.error ? "true" : undefined}>
                          {m.error ? (
                            <p className="pre">{t(m.content)}</p>
                          ) : m.pending && m.content ? (
                            // While streaming, each new word fades in; earlier words keep their spans.
                            <p className="pre streaming" data-no-translit>
                              {m.content.split(/(\s+)/).map((part, i) => (/^\s+$/.test(part) || !part ? part : <span key={i} className="w">{part}</span>))}
                            </p>
                          ) : m.content ? (
                            <p className="pre" data-no-translit>
                              {m.content}
                            </p>
                          ) : (
                            <span className="thinking">{t("Oʻylayapti…")}</span>
                          )}
                        </div>
                        {!m.pending ? (
                          <div className="msg-actions">
                            {!m.error ? (
                              <button type="button" className="ma-btn" onClick={() => void copyReply(m)} aria-label={t("Nusxa olish")} title={t("Nusxa olish")}>
                                {copied === m.id ? <Check size={15} /> : <Copy size={15} />}
                              </button>
                            ) : null}
                            {m.id === lastAssistantId ? (
                              <button type="button" className="ma-btn" onClick={regenerate} disabled={sending} aria-label={t("Qayta yozdirish")} title={t("Qayta yozdirish")}>
                                <RotateCcw size={15} />
                              </button>
                            ) : null}
                            {!m.error ? (
                              <>
                                <button
                                  type="button"
                                  className="ma-btn"
                                  aria-pressed={m.rating === "up"}
                                  onClick={() => rate(m, "up")}
                                  aria-label={t("Yaxshi javob")}
                                  title={t("Yaxshi javob")}
                                >
                                  <ThumbsUp size={15} />
                                </button>
                                <button
                                  type="button"
                                  className="ma-btn"
                                  aria-pressed={m.rating === "down"}
                                  onClick={() => rate(m, "down")}
                                  aria-label={t("Yomon javob")}
                                  title={t("Yomon javob")}
                                >
                                  <ThumbsDown size={15} />
                                </button>
                              </>
                            ) : null}
                            {m.tokens && settings.showTokens && !m.error ? <span className="ma-tokens">{t("{n} token", { n: formatTokens(m.tokens) })}</span> : null}
                            {!m.error && !m.content.startsWith(OFF_TOPIC_START) ? (
                              <button type="button" className="ma-studio" onClick={() => sendToStudio(briefFromChat())}>
                                {t("Studiyada yaratish")} →
                              </button>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ),
                )}
                <div ref={threadEnd} className="thread-end" />
              </div>
            ) : (
              <div className="ai-intro">
                <h1 aria-label={`${t("Gʻoyangizni yozing.")} ${t("Videoni AI tuzadi")}`}>
                  <span className="hl-mask" aria-hidden="true">
                    <span className="hl-line">{t("Gʻoyangizni yozing.")}</span>
                  </span>
                  <span className="hl-mask hl-mask-chars" aria-hidden="true">
                    <SplitHeadline text={t("Videoni AI tuzadi")} cyrillic={settings.uiLanguage === "uz-cyrl"} />
                  </span>
                </h1>
                <p className="ai-sub" data-enter>
                  {t("Reklama, logo animatsiya, Reels va taqdimot videolari uchun AI rejissyor —")}{" "}
                  <br />
                  {t("faqat video va motion dizayn boʻyicha.")}
                </p>
              </div>
            )}

            <div className="composer-dock">
              {chatting && !atBottom ? (
                <button type="button" className="to-bottom" onClick={() => threadEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" })} aria-label={t("Pastga tushish")}>
                  <ArrowDown size={17} />
                </button>
              ) : null}
              <div className="composer-shell" data-enter>
                <form
                  className="composer"
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitHero();
                  }}
                >
                  <span className="composer-glow" aria-hidden="true" data-enter />
                  <span className="composer-ring" aria-hidden="true" />
                  <label htmlFor="ai-brief" className="sr-only">
                    {t("AI'ga xabar")}
                  </label>
                  <textarea
                    id="ai-brief"
                    ref={textareaRef}
                    rows={2}
                    maxLength={1200}
                    value={text}
                    placeholder={placeholder}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    onChange={(e) => {
                      setText(e.target.value);
                      if (hint) setHint("");
                    }}
                    onKeyDown={(e) => {
                      const modifier = e.ctrlKey || e.metaKey;
                      if (e.key === "Enter" && !e.shiftKey && (settings.enterToSend || modifier)) {
                        e.preventDefault();
                        submitHero();
                      }
                    }}
                    data-enter
                  />
                  <div className="controls">
                    <button type="button" className="ai-chip ai-chip-round" aria-label={t("Logo biriktirish")} title={t("Logo biriktirish")} onClick={() => fileRef.current?.click()} data-enter>
                      <PlusIcon />
                    </button>
                    <input ref={fileRef} type="file" accept="image/png,image/webp,image/jpeg,image/svg+xml" className="sr-only" tabIndex={-1} onChange={(e) => void onFile(e.target.files?.[0])} />
                    {logo ? (
                      <span className="attach-thumb">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={logo.dataUrl} alt="" />
                        <button type="button" aria-label={t("Logoni olib tashlash")} onClick={() => setLogo(null)}>
                          ×
                        </button>
                      </span>
                    ) : null}
                    <button
                      type="button"
                      className="ai-chip ai-chip-pill"
                      aria-pressed={deep}
                      title={t("60 soniyalik, koʻproq sahnali batafsil video")}
                      onClick={() => setDeep((d) => !d)}
                      data-enter
                    >
                      <BulbIcon />
                      {t("Chuqur reja")}
                      <span className="pill-meta">· 60 s</span>
                    </button>
                    <span className="controls-spacer" />
                    <button
                      type="button"
                      className="mic"
                      aria-label={listening === "hero" ? t("Tinglashni toʻxtatish") : t("Ovoz bilan yozish")}
                      title={micOk ? t("Ovoz bilan yozish") : t("Brauzeringiz ovozli kiritishni qoʻllamaydi")}
                      disabled={!micOk}
                      data-live={listening === "hero"}
                      onClick={() => toggleMic("hero")}
                      data-enter
                    >
                      <MicIcon />
                    </button>
                    {sending ? (
                      <button type="button" className="send" aria-label={t("Javobni toʻxtatish")} onClick={() => abortRef.current?.abort()} data-enter>
                        <span className="send-inner">
                          <StopIcon />
                        </span>
                      </button>
                    ) : (
                      <button type="submit" className="send" aria-label={t("Yuborish")} data-enter onPointerDown={() => setRipple((n) => n + 1)}>
                        <span className="send-inner">
                          <ArrowUp color="#fafafa" />
                        </span>
                        {ripple ? <span key={ripple} className="send-ripple" aria-hidden="true" /> : null}
                      </button>
                    )}
                  </div>
                </form>
              </div>
              <p className="usage-line" aria-live="polite" data-enter>
                {listening === "hero" ? (
                  <span className="listening">
                    <MicWave /> {t("Tinglanmoqda — gapiring, matn inputga yoziladi")}
                  </span>
                ) : hint ? (
                  <span className="hint">{t(hint)}</span>
                ) : !settings.showTokens ? null : (
                  <>
                    <span>{t("Bugun: {n} soʻrov", { n: usage?.requests ?? 0 })}</span>
                    <span>{t("{n} token", { n: formatTokens(usage?.tokens ?? 0) })}</span>
                    <span>
                      {t("Limit: {left}/{limit} · 10 daqiqa", { left: usage?.remaining ?? usage?.limit ?? 8, limit: usage?.limit ?? 8 })}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================== MOBILE OVERLAY ============================== */}
      <div id="navOverlay" className={`nav-overlay${menu ? " open" : ""}`} role="dialog" aria-modal="true" aria-label={t("Menyu")} aria-hidden={!menu}>
        <ul>
          {NAV.map((item) => (
            <li key={item.href}>
              <Link href={item.href} onClick={() => setMenu(false)} tabIndex={menu ? 0 : -1}>
                {t(item.label)}
              </Link>
            </li>
          ))}
        </ul>
        <div className="overlay-foot">
          <div className="bar" />
          <Link href="/sozlamalar" className="overlay-link" onClick={() => setMenu(false)} tabIndex={menu ? 0 : -1}>
            {t("Sozlamalar")}
          </Link>
          <Link href="/yaratish" className="ai-start" onClick={() => setMenu(false)} tabIndex={menu ? 0 : -1}>
            {t("Video yaratish")}
          </Link>
        </div>
      </div>

      {/* ============================== SECTION 2 — FEATURES ============================== */}
      <section ref={s2} className="section-two" id="features" aria-labelledby="features-title">
        <div className="s2-wrap">
          <h2 id="features-title">
            <span className="hl-mask">
              <span className="hl-line">{t("Biznes tilida gaplashadi.")}</span>
            </span>
            <span className="hl-mask">
              <span className="hl-line">{t("Motion dizayn tilida javob beradi.")}</span>
            </span>
          </h2>
          <p className="s2-sub" data-enter>
            {t("Gʻoyani oddiy soʻzlar bilan yozing — AI sahnalar, vaqt va formatni rejalashtiradi.")}{" "}
            <br />
            {t("Mavzudan chetga chiqmaydi: faqat videongiz haqida.")}
          </p>

          <div className="ai-panel" data-enter>
            <div className="reasoning" data-enter>
              <i aria-hidden="true" />
              {t("AI rejissyor · namuna suhbat")}
            </div>
            <div className="chat">
              <div className="msg user" data-enter>
                <div className="bubble">
                  <p>{t("Choyxonamiz uchun Instagramʼga 30 soniyalik reklama kerak.")}</p>
                </div>
                <span className="avatar user">
                  <UserIcon />
                </span>
              </div>
              <div className="msg ai" data-enter>
                <span className="avatar ai" aria-hidden="true" />
                <div className="bubble">
                  <p>{t("Uch sahnali reja taklif qilaman:")}</p>
                  <div className="gap" />
                  <p>{t("1. Kirish — 8 s: brend nomi va kayfiyat")}</p>
                  <p>{t("2. Menyu — 12 s: palov va koʻk choy")}</p>
                  <p>{t("3. Chaqiruv — 10 s: manzil va buyurtma")}</p>
                  <div className="gap" />
                  <p>{t("Format: 9:16 (Reels). Logo va brend ranglarini yuborasizmi?")}</p>
                </div>
              </div>
              <div className="msg user" data-enter>
                <div className="bubble">
                  <p>{t("Logoni yukladim. Ranglarimiz — toʻq yashil va oltin.")}</p>
                </div>
                <span className="avatar user">
                  <UserIcon />
                </span>
              </div>
              <div className="msg ai" data-enter>
                <span className="avatar ai" aria-hidden="true" />
                <div className="bubble">
                  <p>{t("Ranglar barcha sahnalarga qulflandi, har bir yozuv oʻqish vaqtiga moslandi. «Studiyada yaratish» tugmasini bosing — video shu rejada tuziladi.")}</p>
                </div>
              </div>
              <div className="msg user" data-enter>
                <div className="bubble">
                  <p>{t("Aytgancha, ertaga ob-havo qanday boʻladi?")}</p>
                </div>
                <span className="avatar user">
                  <UserIcon />
                </span>
              </div>
              <div className="msg ai" data-enter>
                <span className="avatar ai" aria-hidden="true" />
                <div className="bubble">
                  <p>{t("Men faqat video va motion dizayn boʻyicha yordam beraman. Videoning kirillcha versiyasini ham tayyorlaymi?")}</p>
                </div>
              </div>

              <form
                className="inputbar"
                data-enter
                onSubmit={(e) => {
                  e.preventDefault();
                  const value = chatText.trim();
                  if (!value) return;
                  window.scrollTo({ top: 0, behavior: "smooth" });
                  void sendChat(value);
                }}
              >
                <label htmlFor="ai-chat-input" className="sr-only">
                  {t("Video gʻoyasi")}
                </label>
                {listening === "chat" ? <MicWave /> : null}
                <input id="ai-chat-input" value={chatText} maxLength={1200} placeholder={t("Bugun qanday video yaratamiz?")} onChange={(e) => setChatText(e.target.value)} />
                <button
                  type="button"
                  className="ib-mic"
                  aria-label={listening === "chat" ? t("Tinglashni toʻxtatish") : t("Ovoz bilan yozish")}
                  disabled={!micOk}
                  data-live={listening === "chat"}
                  onClick={() => toggleMic("chat")}
                >
                  <MicIcon filled />
                </button>
                <button type="submit" className="ib-send" aria-label={t("Yuborish")}>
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
