// German numbers as taught in A1.1: 0–100 (Lektion 2), up to a million and prices (Lektion 4), years (Lektion 12).
import { numberWord } from './time.js';

/** 351 → "dreihunderteinundfünfzig"; 0 … 1 000 000. */
export function zahlwort(n) {
  if (n === 1_000_000) return 'eine Million';
  if (n < 100) return numberWord(n);
  const part = (count, unit) => `${count === 1 ? 'ein' : zahlwort(count).replace(/eins$/, 'ein')}${unit}`;
  if (n < 1000) return part(Math.floor(n / 100), 'hundert') + (n % 100 ? numberWord(n % 100) : '');
  return part(Math.floor(n / 1000), 'tausend') + (n % 1000 ? zahlwort(n % 1000) : '');
}

/** "einhundert" and "hundert", "eintausend" and "tausend" are both right. */
export function zahlForms(n) {
  const full = zahlwort(n);
  const out = [full];
  if (/^ein(hundert|tausend)/.test(full)) out.unshift(full.slice(3));
  return out;
}

/** 1993 → "neunzehnhundertdreiundneunzig", 2026 → "zweitausendsechsundzwanzig". */
export function jahrwort(y) {
  if (y < 1100 || y >= 2000) return zahlwort(y);
  return `${numberWord(Math.floor(y / 100))}hundert${y % 100 ? numberWord(y % 100) : ''}`;
}

/** 3.5 → "drei Euro fünfzig", 0.99 → "neunundneunzig Cent" */
export function preiswort(cents) {
  const e = Math.floor(cents / 100), c = cents % 100;
  if (!e) return `${numberWord(c)} Cent`;
  return `${e === 1 ? 'ein' : zahlwort(e)} Euro${c ? ` ${numberWord(c)}` : ''}`;
}

/** 12500 → "12 500", as printed in the book */
export const ziffern = n => (n >= 10000 ? String(n).replace(/\B(?=(\d{3})+$)/g, ' ') : String(n));
export const preisziffern = cents => `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, '0')} €`;

/** "۲۳", "12.500", "12 500" → "23", "12500" */
export function digitsOnly(text) {
  return String(text ?? '')
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\s.€]/g, '')
    .replace(/[٫،]/g, ',');
}

/** Typical confusions: 23 ↔ 32, 13 ↔ 30, one more or less. */
export function nearNumbers(n) {
  const out = [];
  const t = Math.floor(n / 10) % 10, o = n % 10, rest = n - (n % 100);
  if (n >= 13 && t && o && t !== o) out.push(rest + o * 10 + t);
  if (n % 100 >= 13 && n % 100 <= 19) out.push(rest + (n % 10) * 10);
  if (n >= 30 && o === 0 && t >= 3) out.push(rest + 10 + t);
  if (n >= 1000 && n % 1000 === 0) out.push(n / 10, n * 10);
  if (n >= 100 && n % 100 === 0 && n < 1000) out.push(n + 10, n * 10);
  if (n > 100 && t !== o) out.push(n + 10);
  out.push(n + 1, n - 1, n + 10, n - 10, n + 2);
  return [...new Set(out)].filter(x => Number.isInteger(x) && x >= 0 && x <= 1_000_000 && x !== n);
}

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
export const ZAHL_SETS = [
  { id: 'bis20', fa: 'صفر تا بیست', de: '0–20', lesson: 2, kind: 'n', list: range(0, 20) },
  { id: 'bis100', fa: 'بیست‌ویک تا صد', de: '21–100', lesson: 2, kind: 'n', list: range(21, 100) },
  { id: 'hundert', fa: 'صدها', de: '101–999', lesson: 4, kind: 'n', list: [101, 110, 112, 120, 135, 150, 199, 200, 217, 222, 250, 300, 323, 332, 351, 365, 400, 444, 487, 500, 516, 560, 600, 651, 700, 718, 789, 800, 845, 900, 967, 999] },
  { id: 'tausend', fa: 'هزارها', de: '1000 …', lesson: 4, kind: 'n', list: [1000, 1010, 1100, 1250, 1500, 2000, 2300, 3700, 5000, 8400, 10000, 12500, 17000, 25000, 46200, 64200, 70000, 99000, 100000, 350000, 898000, 1000000] },
  { id: 'preis', fa: 'قیمت‌ها', de: '3,50 €', lesson: 4, kind: 'p', list: [50, 99, 100, 120, 199, 250, 350, 475, 590, 999, 1250, 1799, 2400, 3995, 4950, 8900, 12900, 14980, 24900, 49999] },
  { id: 'jahr', fa: 'سال‌ها', de: '1993, 2026', lesson: 12, kind: 'y', list: [1871, 1945, 1949, 1961, 1975, 1979, 1984, 1989, 1990, 1993, 1999, 2000, 2001, 2006, 2010, 2014, 2018, 2020, 2024, 2025, 2026] },
];

export const ZAHL_MODES = [
  { id: 'wort', icon: '👀', de: 'Zahl lesen', fa: 'عدد را بخوان: کدام کلمه است؟' },
  { id: 'ziffer', icon: '🔢', de: 'Wort → Ziffer', fa: 'کلمه را بخوان و رقمش را پیدا کن' },
  { id: 'hoeren', icon: '👂', de: 'Zahl hören', fa: 'بشنو و با رقم بنویس' },
  { id: 'schreiben', icon: '✍️', de: 'Zahl schreiben', fa: 'عدد را با حروف بنویس' },
  { id: 'diktat', icon: '📝', de: 'Zahlendiktat', fa: 'املا: بشنو و با حروف بنویس' },
  { id: 'sprechen', icon: '🎙️', de: 'laut lesen', fa: 'عدد را بلند بخوان' },
];

/** All forms of one number: what is shown, what is said, what may be written. */
export function zahlInfo(kind, n) {
  if (kind === 'p') return { show: preisziffern(n), word: preiswort(n), forms: priceForms(n), digits: priceDigits(n) };
  if (kind === 'y') return { show: String(n), word: jahrwort(n), forms: [jahrwort(n)], digits: [String(n)] };
  return { show: ziffern(n), word: zahlForms(n)[0], forms: zahlForms(n), digits: [String(n)] };
}
function priceForms(cents) {
  const main = preiswort(cents);
  const c = cents % 100;
  return [main, ...(cents >= 100 && c ? [`${main} Cent`, main.replace(' Euro ', ' Euro und ') + ' Cent'] : []), ...zahlVariant(main)];
}
const zahlVariant = text => (/^ein(hundert|tausend)/.test(text) ? [text.slice(3)] : []);
function priceDigits(cents) {
  const e = Math.floor(cents / 100), c = String(cents % 100).padStart(2, '0');
  return [`${e},${c}`, ...(c === '00' ? [String(e)] : []), ...(c.endsWith('0') && c !== '00' ? [`${e},${c[0]}`] : [])];
}
export function nearValues(kind, n) {
  if (kind === 'p') {
    const e = Math.floor(n / 100), c = n % 100;
    return [...nearNumbers(c).filter(x => x < 100 && x > 0).slice(0, 2).map(x => e * 100 + x), ...nearNumbers(e).filter(x => x > 0).slice(0, 3).map(x => x * 100 + c)].filter(x => x !== n);
  }
  if (kind === 'y') return [...nearNumbers(n % 100).filter(x => x < 100).map(x => n - (n % 100) + x), n + 100, n - 100].filter(x => x !== n && x < 2100);
  return nearNumbers(n);
}

export function zahlHint(kind, n) {
  if (kind === 'p') return 'قیمت: اول Euro، بعد سنت بدون گفتن کلمهٔ Cent.';
  if (kind === 'y') return n < 2000 ? 'سال‌های زیر ۲۰۰۰ را با hundert می‌گوییم: neunzehnhundert …' : 'از ۲۰۰۰ به بعد: zweitausend …';
  const t = n % 100;
  if ([16, 17].includes(t)) return 'دقت کن: sechzehn بدون s و siebzehn بدون en.';
  if (t === 30) return 'تنها دهگانی که ‎-ßig دارد: dreißig.';
  if ([60, 70].includes(t)) return 'دقت کن: sechzig بدون s و siebzig بدون en.';
  if (t > 20 && t % 10) return `برعکس فارسی: اول یکان، بعد دهگان. ${numberWord(t)} = ${t % 10 === 1 ? 'ein' : numberWord(t % 10)} + und + ${numberWord(t - (t % 10))}.`;
  if (n > 100) return 'عددهای زیر یک میلیون سرِ هم نوشته می‌شوند.';
  return undefined;
}
