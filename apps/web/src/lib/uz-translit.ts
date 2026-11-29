/**
 * Uzbek Latin ⇄ Cyrillic transliteration (official 1995 Latin alphabet).
 * Handles oʻ/gʻ with any apostrophe form, sh/ch digraphs, yo/yu/ya/ye,
 * word-initial e → э, and the tutuq belgisi ʼ → ъ. Handles, URLs and e-mails
 * are left as they are.
 */

const APOS = "ʻ‘'’`ʼ";
const isApos = (c: string | undefined) => c !== undefined && c.length === 1 && APOS.includes(c);
const VOWELS_LAT = "aeiouAEIOU";

const L2C: Record<string, string> = {
  a: "а", b: "б", d: "д", e: "е", f: "ф", g: "г", h: "ҳ", i: "и", j: "ж", k: "к", l: "л", m: "м", n: "н",
  o: "о", p: "п", q: "қ", r: "р", s: "с", t: "т", u: "у", v: "в", x: "х", y: "й", z: "з", c: "с", w: "в",
};

function matchCase(source: string, target: string, nextIsUpper: boolean): string {
  if (source === source.toLowerCase()) return target;
  // "SH" in an all-caps word → "Ш"; "Sh" → "Ш"
  if (target.length === 1) return target.toUpperCase();
  return nextIsUpper ? target.toUpperCase() : target.charAt(0).toUpperCase() + target.slice(1);
}

function isProtected(token: string): boolean {
  return /[@/\\]|^https?:|^www\.|\.(uz|com|net|org|ru|io|app)\b/i.test(token);
}

function wordToCyrillic(word: string): string {
  let out = "";
  for (let i = 0; i < word.length; i += 1) {
    const ch = word.charAt(i);
    const lower = ch.toLowerCase();
    const next = word.charAt(i + 1);
    const nextLower = next.toLowerCase();
    const prev = i > 0 ? word.charAt(i - 1) : "";
    const upperWord = word === word.toUpperCase() && /[A-Z]/.test(word);

    if ((lower === "o" || lower === "g") && isApos(next)) {
      const t = lower === "o" ? "ў" : "ғ";
      out += ch === lower ? t : t.toUpperCase();
      i += 1;
      continue;
    }
    if (lower === "s" && nextLower === "h") {
      out += ch === lower ? "ш" : "Ш";
      i += 1;
      continue;
    }
    if (lower === "c" && nextLower === "h") {
      out += ch === lower ? "ч" : "Ч";
      i += 1;
      continue;
    }
    if (lower === "y" && "ouae".includes(nextLower) && nextLower !== "" && !(nextLower === "o" && isApos(word.charAt(i + 2)))) {
      const map: Record<string, string> = { o: "ё", u: "ю", a: "я", e: "е" };
      const t = map[nextLower] ?? "";
      out += ch === lower ? t : t.toUpperCase();
      i += 1;
      continue;
    }
    if (lower === "e") {
      const start = i === 0 || !/[a-zA-Zʻ‘'’`ʼ]/.test(prev) || VOWELS_LAT.includes(prev);
      const t = start ? "э" : "е";
      out += ch === lower ? t : t.toUpperCase();
      continue;
    }
    if (isApos(ch)) {
      // tutuq belgisi between letters
      out += /[a-zA-Z]/.test(prev) && /[a-zA-Z]/.test(next) ? (upperWord ? "Ъ" : "ъ") : ch;
      continue;
    }
    const mapped = L2C[lower];
    if (mapped) {
      out += matchCase(ch, mapped, false);
      continue;
    }
    out += ch;
  }
  return out;
}

export function latinToCyrillic(text: string): string {
  return text
    .split(/(\s+)/)
    .map((token) => (isProtected(token) ? token : wordToCyrillic(token)))
    .join("");
}

const C2L: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m",
  н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "x", ц: "ts", ч: "ch", ш: "sh", ъ: "ʼ",
  ь: "", э: "e", ю: "yu", я: "ya", ў: "oʻ", қ: "q", ғ: "gʻ", ҳ: "h",
};

export function cyrillicToLatin(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charAt(i);
    const lower = ch.toLowerCase();
    const mapped = C2L[lower];
    if (mapped === undefined) {
      out += ch;
      continue;
    }
    // "е" at word start is "ye" in Latin
    let t = mapped;
    if (lower === "е" && (i === 0 || !/[\p{L}]/u.test(text.charAt(i - 1)))) t = "ye";
    if (ch !== lower) {
      const nextUpper = text.charAt(i + 1) !== text.charAt(i + 1).toLowerCase();
      t = nextUpper ? t.toUpperCase() : t.charAt(0).toUpperCase() + t.slice(1);
    }
    out += t;
  }
  return out;
}

export function hasCyrillic(text: string): boolean {
  return /[Ѐ-ӿ]/.test(text);
}
