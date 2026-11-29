# FREUS AI — holat

> **2026-11-29:** barcha shablonlar egasining soʻrovi bilan olib tashlandi
> (`packages/templates/src/templates/`, `/templates`, `/create/[id]`, `/dev/qa`,
> `public/previews/`). Ular git tarixida saqlanadi. Video tizimi (Remotion asosi,
> studiya, AI storyboard, render) qoldi; shablon qoʻshish tartibi
> `packages/templates/src/registry.ts` boshida yozilgan. Shablon yoʻqligida studiya
> «Hozircha shablon yoʻq» deydi va API `no_templates` (503) qaytaradi.
> Quyidagi eski yozuvlar shablonlar olib tashlanishidan oldingi holat haqida.

## Avvalgi holat (2026-11-27)

Bu arxiv **tugallanmagan** ishning snapshot'i. Quyida nima ishlaydi va nima
ishlamaydi — tekshirilgan holatda yozilgan.

## Ishlaydi (tekshirilgan)

- **10 ta shablon** (`packages/templates`): kinetic-type, promo-burst,
  product-spotlight, app-showcase, logo-reveal, corporate-clean,
  stats-impact, social-quote, event-announce, brand-intro.
- **Layout testi PASS** — `npm run test:templates`:
  1237 tekshiruv (10 shablon × 4 format × demo/stress): sxema, safe area,
  matn sigʻishi, minimal shrift oʻlchami, kontrast ≥ 4.5:1, oʻqish vaqti,
  editable field ↔ content mosligi.
- **Bitta MP4 render** tasdiqlangan: `kinetic-type` 9:16, 1080×1920, 30fps,
  H.264, 444 kadr (14.8s) — `npm run render -- --template kinetic-type --format 9:16`.
- **Deterministik shrift metrikasi**: 6 ta shrift (Inter, Manrope, Montserrat,
  Rubik, Onest, Unbounded) vendoring qilingan, har bir belgi kengligi real
  woff2 fayldan oʻlchangan (`scripts/vendor-fonts.mjs`).
- **Web UI kodi yozilgan**: `/templates`, `/templates/[id]`, `/create/[id]`,
  `/dev/qa`, dark/light tokenlar, mobil sheet, sticky CTA, localStorage.

## Ishlamaydi / tugallanmagan

1. **`npm run build` (Next.js) xato beradi.** Turbopack RSC grafigida
   `@remotion/transitions` ESM importini koʻtarmayapti:
   server komponentlar `@freus/templates` barrel orqali `TemplateVideo`ni
   tortib oladi. Yechim: server tomoniga faqat statik meta (JSON) berish va
   client komponentlarda subpath import (`@freus/templates/fonts`,
   `@freus/templates/TemplateVideo`) ishlatish. Boshlangan, tugatilmagan.
2. **`render:all` / `thumbnails` toʻliq tugamagan.** Har bir render alohida
   jarayonda ishlaydi, lekin 2–3 render'dan keyin Chrome
   `Protocol error: Target closed` bilan qulaydi (konteyner resurslari).
   Tuzatish yoʻnalishlari: `--disable-dev-shm-usage`, konteyner xotirasini
   oshirish yoki `renderStill`ni bitta brauzer sessiyasida yuritish.
3. **`npm run qa`** — CLI tayyor, lekin 40 ta video yoʻq, shuning uchun
   ishga tushirilmagan.
4. **`npm run test:ui`** (Playwright) yozilmagan.
5. **`npm run lint`** — ESLint konfiguratsiyasi yozildi, ishga tushirilmagan.
6. **`docs/PLAN.md`, `docs/PROGRESS.md`** yozilmagan.
7. `docs/FREUS_AI_Product_Blueprint.md` bu ish maydonida yoʻq edi — ish
   topshiriq matnidagi spetsifikatsiya asosida bajarilgan.

## Muhit haqida

- Chrome uchun `libnss3`/`libnspr4` tizimda yoʻq; `scripts/setup-browser-deps.sh`
  ularni `.deps/lib` ga yuklab oladi (root kerak emas).
- `fonts.gstatic.com` bu muhitdagi headless Chrome'da CSS `@font-face`
  orqali yuklanmadi — shu sabab shriftlar loyihaga vendoring qilindi
  (preview va render bir xil boʻlishi uchun ham foydali).

## Buyruqlar

```bash
npm install
bash scripts/setup-browser-deps.sh     # Chrome kutubxonalari (root kerak emas)
npm run test:templates                 # PASS
npm run render -- --template kinetic-type --format 9:16
npm run dev                            # Next.js dev server (build hozircha xato)
```
