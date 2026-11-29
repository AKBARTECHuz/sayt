/**
 * Creation studio: shared vocabulary for the page and the /api/storyboard route.
 * Pure data — no runtime import from @freus/templates, so the server route stays light.
 */
import type { FormatId, MotionLevel } from "@freus/templates/types";

export type ModeId = "text" | "product" | "logo" | "kinetic" | "social" | "showcase";
export type LogoStyle = "3d" | "glass" | "neon" | "cinematic";
export type VideoLanguage = "uz" | "uz-cyrl" | "ru" | "en";
export type DurationSec = 15 | 30 | 60 | 90;
export type Quality = "720p" | "1080p" | "4k";

export interface ModeDef {
  id: ModeId;
  title: string;
  description: string;
  defaultFormat: FormatId;
  promptLabel: string;
  placeholder: string;
  examples: string[];
}

export const MODES: ModeDef[] = [
  {
    id: "text",
    title: "Matndan video",
    description: "Matn yozasiz — AI uni sahnalarga ajratib, professional motion video tuzadi.",
    defaultFormat: "16:9",
    promptLabel: "Video nima haqida?",
    placeholder: "Masalan: Toshkentdagi “Navro‘z” qandolatxonasi. Har kuni yangi pishiriqlar, buyurtma 2 soatda yetkaziladi. Maqsad — yangi mijozlarni Instagram sahifamizga olib kelish.",
    examples: [
      "Kompaniyamiz haqida 30 soniyalik taqdimot",
      "Yangi xizmatimizni e’lon qiluvchi video",
      "Brendimiz qadriyatlari haqida qisqa film",
    ],
  },
  {
    id: "product",
    title: "Mahsulot reklamasi",
    description: "Mahsulot nomi, afzalliklari va narxidan reklama videosi.",
    defaultFormat: "16:9",
    promptLabel: "Mahsulot haqida yozing",
    placeholder: "Mahsulot nomi, kim uchun, 2–3 asosiy afzallik, narx yoki chegirma (bo‘lsa) va qanday buyurtma qilinadi.",
    examples: ["Yangi smartfon qopqog‘i reklamasi", "Kosmetika mahsuloti uchun reklama", "Onlayn kurs taqdimoti"],
  },
  {
    id: "logo",
    title: "Logo animatsiya",
    description: "Logotipni 3D, shisha, neon yoki kinematik uslubda jonlantirish.",
    defaultFormat: "16:9",
    promptLabel: "Brend haqida qisqacha",
    placeholder: "Brend nomi, shiori (slogan) va qanday kayfiyat kerakligi: jiddiy, zamonaviy, hashamatli…",
    examples: ["Kompaniya logotipi uchun intro", "YouTube kanal uchun logo kirish", "Taqdimot oxiri uchun logo"],
  },
  {
    id: "kinetic",
    title: "Kinetik tipografiya",
    description: "Kuchli jumlalarni ritmik, ta’sirli matn animatsiyasiga aylantirish.",
    defaultFormat: "16:9",
    promptLabel: "Qaysi fikrni aytmoqchisiz?",
    placeholder: "Asosiy g‘oya yoki shior, kimga qaratilgan va oxirida nima qilish kerakligi.",
    examples: ["Jamoamiz motivatsion shiori", "Mijozlarga minnatdorchilik xabari", "Yangi yil tabrigi"],
  },
  {
    id: "social",
    title: "Reels va Shorts",
    description: "Instagram, TikTok va YouTube Shorts uchun vertikal video.",
    defaultFormat: "9:16",
    promptLabel: "Post nima haqida?",
    placeholder: "Aksiya, yangilik yoki maslahat — qisqa va aniq. Sahifangiz nomini ham yozing.",
    examples: ["Haftalik aksiya haqida Reels", "Yangi menyu e’loni", "Foydali maslahat videosi"],
  },
  {
    id: "showcase",
    title: "3D namoyish",
    description: "Mahsulot yoki xizmatni 3D kamera harakati bilan ko‘rsatish.",
    defaultFormat: "16:9",
    promptLabel: "Nimani namoyish qilamiz?",
    placeholder: "Mahsulot, ilova yoki xizmat nomi va uning eng kuchli tomonlari.",
    examples: ["Mobil ilova taqdimoti", "Texnologik startap intro", "Yangi veb-sayt namoyishi"],
  },
];

export const MODE_BY_ID = Object.fromEntries(MODES.map((mode) => [mode.id, mode])) as Record<ModeId, ModeDef>;

export const DURATIONS: DurationSec[] = [15, 30, 60, 90];

/** How many clips a target length needs (templates run ~5–24 s each). */
export const CLIPS_FOR_DURATION: Record<DurationSec, [number, number]> = {
  15: [1, 2],
  30: [2, 3],
  60: [3, 5],
  90: [5, 7],
};

export const FORMAT_OPTIONS: { value: FormatId; label: string; hint: string }[] = [
  { value: "9:16", label: "9:16", hint: "Reels" },
  { value: "16:9", label: "16:9", hint: "YouTube" },
  { value: "1:1", label: "1:1", hint: "Kvadrat" },
  { value: "4:5", label: "4:5", hint: "Instagram" },
];

export const MOTION_OPTIONS: { value: MotionLevel; label: string; hint: string }[] = [
  { value: "subtle", label: "Yumshoq", hint: "Sokin, sekin kirishlar" },
  { value: "smooth", label: "Silliq", hint: "Shablon asl tezligi" },
  { value: "dynamic", label: "Dinamik", hint: "Tezroq kirish, yengil zarba" },
  { value: "cinematic", label: "Kinematik", hint: "Sekin kamera yaqinlashuvi" },
  { value: "extreme", label: "Ekstremal", hint: "Keskin, kuchli zarbalar" },
];

export const QUALITY_OPTIONS: { value: Quality; label: string; size: string; available: boolean }[] = [
  { value: "720p", label: "720p", size: "HD", available: true },
  { value: "1080p", label: "1080p", size: "Full HD", available: true },
  { value: "4k", label: "4K", size: "Ultra HD", available: false },
];

export const LANGUAGES: { value: VideoLanguage; label: string }[] = [
  { value: "uz", label: "Oʻzbekcha" },
  { value: "uz-cyrl", label: "Ўзбекча" },
  { value: "ru", label: "Русский" },
  { value: "en", label: "English" },
];

export const PROMPT_MAX = 1200;
