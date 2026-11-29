"use client";

import "./settings.css";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChartColumn,
  Check,
  Clapperboard,
  Database,
  Download,
  Languages,
  MessageSquare,
  MonitorSmartphone,
  Trash2,
  UserRound,
} from "lucide-react";
import type { FormatId } from "@freus/templates/types";
import { Avatar } from "@/components/profile/ProfileMenu";
import { FormatIcon, Segmented } from "@/components/ui/Segmented";
import { formatTokens, onUsage, readHistory, readUsage, type DailyUsage, type DayUsage } from "@/lib/ai-usage";
import {
  CHAT_KEY,
  EMAIL_RE,
  clearAllData,
  displayName,
  exportData,
  updateProfile,
  updateSettings,
  usePrefs,
  type Settings,
} from "@/lib/prefs";
import { DURATIONS, FORMAT_OPTIONS, LANGUAGES, type DurationSec } from "@/lib/studio";
import { useT } from "@/lib/i18n";
import { InstallButton } from "@/components/profile/InstallApp";

const TABS = [
  { id: "profil", label: "Profil", icon: UserRound },
  { id: "til", label: "Til", icon: Languages },
  { id: "chat", label: "Chat va AI", icon: MessageSquare },
  { id: "studiya", label: "Studiya", icon: Clapperboard },
  { id: "korinish", label: "Koʻrinish", icon: MonitorSmartphone },
  { id: "foydalanish", label: "Foydalanish", icon: ChartColumn },
  { id: "malumotlar", label: "Maʼlumotlar", icon: Database },
] as const;
type TabId = (typeof TABS)[number]["id"];

/* ---------------- small building blocks ---------------- */

function Row({ title, desc, children, stack = false }: { title: string; desc?: string; children: React.ReactNode; stack?: boolean }) {
  return (
    <div className="st-row" data-stack={stack || undefined}>
      <div className="st-row-text">
        <p className="st-row-title">{title}</p>
        {desc ? <p className="st-row-desc">{desc}</p> : null}
      </div>
      <div className="st-row-control">{children}</div>
    </div>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className="st-switch" onClick={() => onChange(!checked)}>
      <span />
    </button>
  );
}

function Section({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="st-section">
      <h2 className="st-h2">{title}</h2>
      {desc ? <p className="st-desc">{desc}</p> : null}
      <div className="st-card">{children}</div>
    </section>
  );
}

/** Counts from 0 to the value once it is shown. */
function CountUp({ value, format = (n: number) => String(n) }: { value: number; format?: (n: number) => string }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (document.documentElement.dataset.motion === "reduce" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 800);
      setShown(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{format(shown)}</>;
}

function shortDate(iso: string) {
  const [, m, d] = iso.split("-");
  return `${Number(d)}.${m}`;
}

/* ---------------- usage chart: tokens per day, single series ---------------- */

function UsageChart({ days }: { days: DayUsage[] }) {
  const t = useT();
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((d) => d.tokens));
  const nice = (() => {
    const pow = 10 ** Math.floor(Math.log10(max));
    const step = [1, 2, 2.5, 5, 10].find((s) => s * pow >= max) ?? 10;
    return step * pow;
  })();
  const active = hover !== null ? days[hover] : null;
  return (
    <figure className="st-chart" aria-label={t("Soʻnggi 14 kundagi tokenlar")}>
      <figcaption className="st-chart-cap">
        <span>{t("Tokenlar · soʻnggi 14 kun")}</span>
        <span className="st-chart-hover" aria-live="polite">
          {active ? t("{date} — {tokens} token, {n} soʻrov", { date: shortDate(active.date), tokens: formatTokens(active.tokens), n: active.requests }) : ""}
        </span>
      </figcaption>
      <div className="st-chart-plot">
        <div className="st-chart-grid" aria-hidden="true">
          <span data-v={formatTokens(nice)} />
          <span data-v={formatTokens(nice / 2)} />
          <span data-v="0" />
        </div>
        <div className="st-chart-bars" onMouseLeave={() => setHover(null)}>
          {days.map((d, i) => (
            <button
              key={d.date}
              type="button"
              className="st-chart-col"
              aria-label={t("{date} — {tokens} token, {n} soʻrov", { date: shortDate(d.date), tokens: formatTokens(d.tokens), n: d.requests })}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              data-active={hover === i || undefined}
            >
              <span className="st-chart-bar" style={{ height: `${(d.tokens / nice) * 100}%`, "--i": i } as React.CSSProperties} data-zero={d.tokens === 0 || undefined} />
            </button>
          ))}
        </div>
      </div>
      <div className="st-chart-x" aria-hidden="true">
        {days.map((d, i) => (
          <span key={d.date}>{i % 2 === 1 || i === days.length - 1 ? shortDate(d.date) : ""}</span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{t("Kunlik foydalanish")}</caption>
        <thead>
          <tr>
            <th>{t("Sana")}</th>
            <th>{t("Soʻrov")}</th>
            <th>{t("Token")}</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}>
              <td>{d.date}</td>
              <td>{d.requests}</td>
              <td>{d.tokens}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/* ---------------- page ---------------- */

export function SettingsPage() {
  const t = useT();
  const params = useSearchParams();
  const router = useRouter();
  const { profile, settings } = usePrefs();
  const wanted = params.get("bolim");
  const tab: TabId = TABS.some((t) => t.id === wanted) ? (wanted as TabId) : "profil";
  const [saved, setSaved] = useState(false);
  const [usage, setUsage] = useState<DailyUsage | null>(null);
  const [history, setHistory] = useState<DayUsage[]>([]);
  const [confirmAll, setConfirmAll] = useState(false);
  const [note, setNote] = useState("");
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const load = () => {
      setUsage(readUsage());
      setHistory(readHistory(14));
    };
    load();
    return onUsage(load);
  }, []);

  const flash = () => {
    setSaved(true);
    if (savedTimer.current) clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setSaved(false), 1400);
  };
  const setS = (patch: Partial<Settings>) => {
    updateSettings(patch);
    flash();
  };
  const setP = (patch: Parameters<typeof updateProfile>[0]) => {
    updateProfile(patch);
    flash();
  };

  const emailBad = profile.email.trim() !== "" && !EMAIL_RE.test(profile.email.trim());
  const total14 = useMemo(() => history.reduce((a, d) => a + d.tokens, 0), [history]);
  const limit = usage?.limit ?? 8;

  const download = () => {
    const blob = new Blob([exportData()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `freus-malumotlar-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNote(t("Maʼlumotlar fayli yuklab olindi."));
  };

  return (
    <div className="container-page pb-24 pt-8 md:pt-12">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight md:text-[34px]">{t("Sozlamalar")}</h1>
          <p className="mt-1 text-[14px] text-muted">{t("Oʻzgarishlar darhol saqlanadi.")}</p>
        </div>
        <span className="st-saved" data-show={saved || undefined} role="status" aria-live="polite">
          {saved ? (
            <>
              <Check size={14} aria-hidden /> {t("Saqlandi")}
            </>
          ) : null}
        </span>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-[220px_minmax(0,1fr)] md:gap-10">
        <nav className="st-nav" aria-label={t("Sozlamalar boʻlimlari")}>
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className="st-tab"
              aria-current={tab === id ? "page" : undefined}
              onClick={() => {
                setConfirmAll(false);
                setNote("");
                router.replace(`/sozlamalar?bolim=${id}`, { scroll: false });
              }}
            >
              <Icon size={16} aria-hidden /> {t(label)}
            </button>
          ))}
        </nav>

        <div className="min-w-0">
          {tab === "profil" ? (
            <Section title={t("Profil")} desc={t("Burchakdagi profil belgisida shu maʼlumotlar koʻrinadi.")}>
              <div className="st-profile-preview">
                <Avatar size={52} />
                <div className="min-w-0">
                  <p className="text-[16px] font-semibold" data-no-translit={profile.name.trim() || profile.email.trim() ? true : undefined}>
                    {displayName(profile)}
                  </p>
                  <p className="truncate text-[13px] text-muted" data-no-translit>
                    {profile.email.trim() || t("Email kiritilmagan")}
                  </p>
                </div>
              </div>
              <Row title={t("Ism")} desc={t("Menyuda va AI suhbatida murojaat uchun.")}>
                <input className="input st-input" maxLength={60} value={profile.name} placeholder={t("Masalan: Akbar")} onChange={(e) => setP({ name: e.target.value })} autoComplete="name" />
              </Row>
              <Row title={t("Email")} desc={emailBad ? t("Email notoʻgʻri koʻrinadi — tekshiring.") : t("Ism boʻlmasa, burchakda email koʻrinadi.")}>
                <input
                  className="input st-input"
                  type="email"
                  maxLength={120}
                  value={profile.email}
                  placeholder={t("siz@example.uz")}
                  aria-invalid={emailBad || undefined}
                  onChange={(e) => setP({ email: e.target.value })}
                  autoComplete="email"
                  data-no-translit
                />
              </Row>
              <Row title={t("Biznesingiz haqida")} desc={t("AI chat videolar rejasini tuzishda shuni hisobga oladi.")} stack>
                <textarea
                  className="input st-input"
                  rows={3}
                  maxLength={400}
                  value={profile.business}
                  placeholder={t("Masalan: “Sharq Choy” choyxonasi, Toshkent. Mijozlar — oilalar va ofis xodimlari. Instagram: @sharqchoy")}
                  onChange={(e) => setP({ business: e.target.value })}
                />
              </Row>
              <p className="st-foot">{t("Profil shu brauzerda saqlanadi. Parolli akkaunt va boshqa qurilmalarda kirish server ulangach qoʻshiladi.")}</p>
            </Section>
          ) : null}

          {tab === "til" ? (
            <Section title={t("Til")}>
              <Row title={t("Interfeys tili")} desc={t("Sayt menyulari, tugmalar va matnlar shu tilda.")} stack>
                <Segmented
                  size="sm"
                  label={t("Interfeys tili")}
                  value={settings.uiLanguage}
                  onChange={(v) => setS({ uiLanguage: v })}
                  options={[
                    { value: "uz", label: "Oʻzbekcha" },
                    { value: "uz-cyrl", label: "Ўзбекча" },
                    { value: "ru", label: "Русский" },
                    { value: "en", label: "English" },
                  ]}
                />
              </Row>
              <Row title={t("AI javob tili")} desc={t("«Avto» — AI siz yozgan tilda javob beradi.")} stack>
                <Segmented
                  size="sm"
                  label={t("AI javob tili")}
                  value={settings.aiLanguage}
                  onChange={(v) => setS({ aiLanguage: v })}
                  options={[
                    { value: "auto", label: t("Avto") },
                    { value: "uz", label: "Oʻzbekcha" },
                    { value: "uz-cyrl", label: "Ўзбекча" },
                    { value: "ru", label: "Русский" },
                    { value: "en", label: "English" },
                  ]}
                />
              </Row>
              <Row title={t("Ovozli kiritish tili")} desc={t("Mikrofon bosilganda nutq shu tilda yoziladi.")} stack>
                <Segmented
                  size="sm"
                  label={t("Ovozli kiritish tili")}
                  value={settings.micLanguage}
                  onChange={(v) => setS({ micLanguage: v })}
                  options={[
                    { value: "uz-UZ", label: "Oʻzbekcha" },
                    { value: "ru-RU", label: "Русский" },
                    { value: "en-US", label: "English" },
                  ]}
                />
              </Row>
            </Section>
          ) : null}

          {tab === "chat" ? (
            <Section title={t("Chat va AI")}>
              <Row title={t("Javob uslubi")} desc={t("Qisqa — 120 soʻzgacha, batafsil — 220 soʻzgacha.")}>
                <Segmented
                  size="sm"
                  label={t("Javob uslubi")}
                  value={settings.replyStyle}
                  onChange={(v) => setS({ replyStyle: v })}
                  options={[
                    { value: "short", label: t("Qisqa") },
                    { value: "detailed", label: t("Batafsil") },
                  ]}
                />
              </Row>
              <Row title={t("Enter bilan yuborish")} desc={t("Oʻchirilsa: Enter — yangi qator, Ctrl+Enter — yuborish.")}>
                <Switch label={t("Enter bilan yuborish")} checked={settings.enterToSend} onChange={(v) => setS({ enterToSend: v })} />
              </Row>
              <Row title={t("Token sonini koʻrsatish")} desc={t("Har javob ostida va input tagida sarflangan tokenlar.")}>
                <Switch label={t("Token sonini koʻrsatish")} checked={settings.showTokens} onChange={(v) => setS({ showTokens: v })} />
              </Row>
              <Row title={t("Suhbatni saqlash")} desc={t("Sahifa yangilansa ham suhbat qoladi (shu brauzerda).")}>
                <Switch label={t("Suhbatni saqlash")} checked={settings.saveChat} onChange={(v) => setS({ saveChat: v })} />
              </Row>
            </Section>
          ) : null}

          {tab === "studiya" ? (
            <Section title={t("Studiya")} desc={t("Yangi loyiha shu sozlamalar bilan ochiladi.")}>
              <Row title={t("Standart video tili")} stack>
                <Segmented size="sm" label={t("Standart video tili")} value={settings.videoLanguage} onChange={(v) => setS({ videoLanguage: v })} options={LANGUAGES.map((l) => ({ value: l.value, label: l.label }))} />
              </Row>
              <Row title={t("Standart format")} stack>
                <Segmented
                  label={t("Standart format")}
                  stacked
                  value={settings.videoFormat}
                  onChange={(v) => setS({ videoFormat: v as FormatId })}
                  options={FORMAT_OPTIONS.map((f) => ({ value: f.value, label: `${f.label} · ${f.hint}`, icon: <FormatIcon format={f.value} /> }))}
                />
              </Row>
              <Row title={t("Standart davomiylik")} stack>
                <Segmented
                  size="sm"
                  label={t("Standart davomiylik")}
                  value={String(settings.videoDuration) as `${DurationSec}`}
                  onChange={(v) => setS({ videoDuration: Number(v) as DurationSec })}
                  options={DURATIONS.map((d) => ({ value: String(d) as `${DurationSec}`, label: `${d} s` }))}
                />
              </Row>
            </Section>
          ) : null}

          {tab === "korinish" ? (
            <Section title={t("Koʻrinish")}>
              <Row title={t("Mavzu")} desc={t("«Tizim» — qurilmangiz sozlamasiga qarab.")}>
                <Segmented
                  size="sm"
                  label={t("Mavzu")}
                  value={settings.theme}
                  onChange={(v) => setS({ theme: v })}
                  options={[
                    { value: "dark", label: t("Qorongʻi") },
                    { value: "light", label: t("Yorugʻ") },
                    { value: "system", label: t("Tizim") },
                  ]}
                />
              </Row>
              <Row title={t("3D lenta fon")} desc={t("Bosh sahifadagi harakatlanuvchi lenta (kompyuterda).")}>
                <Switch label={t("3D lenta fon")} checked={settings.ribbon} onChange={(v) => setS({ ribbon: v })} />
              </Row>
              <Row title={t("Yozilayotgan misollar")} desc={t("Input ichida misol soʻrovlar oʻzi yozilib turadi.")}>
                <Switch label={t("Yozilayotgan misollar")} checked={settings.typingPlaceholder} onChange={(v) => setS({ typingPlaceholder: v })} />
              </Row>
              <Row title={t("Animatsiyalarni kamaytirish")} desc={t("Kirish animatsiyalari va harakatlar oʻchadi.")}>
                <Switch label={t("Animatsiyalarni kamaytirish")} checked={settings.reduceMotion} onChange={(v) => setS({ reduceMotion: v })} />
              </Row>
              <Row title={t("Ilova sifatida oʻrnatish")} desc={t("Telefon yoki kompyuterda alohida ilova kabi ochiladi.")}>
                <InstallButton />
              </Row>
              <Row title={t("Chat matni oʻlchami")}>
                <Segmented
                  size="sm"
                  label={t("Chat matni oʻlchami")}
                  value={settings.textSize}
                  onChange={(v) => setS({ textSize: v })}
                  options={[
                    { value: "s", label: t("Kichik") },
                    { value: "m", label: t("Oʻrta") },
                    { value: "l", label: t("Katta") },
                  ]}
                />
              </Row>
            </Section>
          ) : null}

          {tab === "foydalanish" ? (
            <Section title={t("Foydalanish")} desc={t("AI soʻrovlari va sarflangan tokenlar. Hisob shu brauzerda yuritiladi.")}>
              <div className="st-stats">
                <div className="st-stat">
                  <span>{t("Bugungi soʻrovlar")}</span>
                  <b>
                    <CountUp value={usage?.requests ?? 0} />
                  </b>
                </div>
                <div className="st-stat">
                  <span>{t("Bugungi tokenlar")}</span>
                  <b>
                    <CountUp value={usage?.tokens ?? 0} format={formatTokens} />
                  </b>
                </div>
                <div className="st-stat">
                  <span>{t("14 kunda tokenlar")}</span>
                  <b>
                    <CountUp value={total14} format={formatTokens} />
                  </b>
                </div>
                <div className="st-stat">
                  <span>{t("Limit (10 daqiqa)")}</span>
                  <b>
                    {usage?.remaining ?? limit}/{limit}
                  </b>
                </div>
              </div>
              <UsageChart days={history} />
              <p className="st-foot">{t("Bir qurilmadan 10 daqiqada {limit} tagacha AI soʻrovi yuborish mumkin. Tariflar ulanganda limitlar shu yerda koʻrsatiladi.", { limit })}</p>
            </Section>
          ) : null}

          {tab === "malumotlar" ? (
            <Section title={t("Maʼlumotlar")} desc={t("Profil, sozlamalar, suhbat va loyihalar faqat shu brauzerda saqlanadi.")}>
              <Row title={t("Maʼlumotlarni yuklab olish")} desc={t("Profil, sozlamalar, foydalanish va suhbat — bitta JSON faylda.")}>
                <button type="button" className="btn" data-size="sm" onClick={download}>
                  <Download size={15} aria-hidden /> {t("Yuklab olish")}
                </button>
              </Row>
              <Row title={t("Suhbat tarixini oʻchirish")} desc={t("Bosh sahifadagi saqlangan suhbat oʻchadi.")}>
                <button
                  type="button"
                  className="btn"
                  data-size="sm"
                  onClick={() => {
                    try {
                      localStorage.removeItem(CHAT_KEY);
                    } catch {
                      /* ignore */
                    }
                    window.dispatchEvent(new Event("freus-new-chat"));
                    setNote(t("Suhbat tarixi oʻchirildi."));
                  }}
                >
                  <Trash2 size={15} aria-hidden /> {t("Oʻchirish")}
                </button>
              </Row>
              <Row title={t("Barcha maʼlumotlarni oʻchirish")} desc={t("Profil, sozlamalar, foydalanish, suhbat va studiya loyihasi. Qaytarib boʻlmaydi.")}>
                {confirmAll ? (
                  <span className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn st-danger"
                      data-size="sm"
                      onClick={() => {
                        clearAllData();
                        setConfirmAll(false);
                        setNote(t("Barcha maʼlumotlar oʻchirildi."));
                      }}
                    >
                      {t("Ha, oʻchirilsin")}
                    </button>
                    <button type="button" className="btn" data-size="sm" data-variant="ghost" onClick={() => setConfirmAll(false)}>
                      {t("Bekor qilish")}
                    </button>
                  </span>
                ) : (
                  <button type="button" className="btn st-danger" data-size="sm" onClick={() => setConfirmAll(true)}>
                    <Trash2 size={15} aria-hidden /> {t("Hammasini oʻchirish")}
                  </button>
                )}
              </Row>
              {note ? (
                <p className="st-foot" role="status">
                  {note}
                </p>
              ) : null}
            </Section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
