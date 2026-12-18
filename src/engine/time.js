// German clock time and times of day (Menschen A1.1, Lektion 8).

const ONES = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf',
  'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
const TENS = { 20: 'zwanzig', 30: 'dreißig', 40: 'vierzig', 50: 'fünfzig', 60: 'sechzig', 70: 'siebzig', 80: 'achtzig', 90: 'neunzig' };

export function numberWord(n) {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10) * 10, o = n % 10;
  if (!o) return TENS[t];
  return `${o === 1 ? 'ein' : ONES[o]}und${TENS[t]}`;
}

const hour12 = h => (h % 12) || 12;
const hourWord = h => numberWord(hour12(h));

/**
 * Informal ("im Gespräch") German for a time in 5-minute steps, as taught in the book.
 * Returns the main form plus all accepted alternatives (without "Es ist").
 */
export function informalTime(h, m) {
  const cur = hourWord(h), next = hourWord(h + 1);
  switch (m) {
    case 0: return [cur, `${cur === 'eins' ? 'ein' : cur} Uhr`];
    case 5: return [`fünf nach ${cur}`];
    case 10: return [`zehn nach ${cur}`];
    case 15: return [`Viertel nach ${cur}`, `viertel nach ${cur}`];
    case 20: return [`zwanzig nach ${cur}`, `zehn vor halb ${next}`];
    case 25: return [`fünf vor halb ${next}`];
    case 30: return [`halb ${next}`];
    case 35: return [`fünf nach halb ${next}`];
    case 40: return [`zwanzig vor ${next}`, `zehn nach halb ${next}`];
    case 45: return [`Viertel vor ${next}`, `viertel vor ${next}`, `drei viertel ${next}`];
    case 50: return [`zehn vor ${next}`];
    case 55: return [`fünf vor ${next}`];
    default: return [];
  }
}

/** Formal ("im Radio / am Bahnhof") German, 24-hour clock: "fünfzehn Uhr zwanzig". */
export function formalTime(h, m) {
  const hw = h === 1 ? 'ein' : numberWord(h);
  return m ? `${hw} Uhr ${numberWord(m)}` : `${hw} Uhr`;
}

export const digital = (h, m) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

/** Accept answers with or without "Es ist", with or without final dot. */
export function acceptedAnswers(forms) {
  const out = [];
  for (const f of forms) out.push(f, `Es ist ${f}.`, `Es ist ${f}`);
  return [...new Set(out)];
}

// Times of day as in the Bildlexikon of Lektion 8.
export const DAYTIMES = [
  { id: 'morgen', de: 'der Morgen', am: 'am Morgen', adv: 'morgens', fa: 'صبح', from: 5, to: 9, icon: '🌅' },
  { id: 'vormittag', de: 'der Vormittag', am: 'am Vormittag', adv: 'vormittags', fa: 'پیش از ظهر', from: 9, to: 12, icon: '☀️' },
  { id: 'mittag', de: 'der Mittag', am: 'am Mittag', adv: 'mittags', fa: 'ظهر', from: 12, to: 14, icon: '🌞' },
  { id: 'nachmittag', de: 'der Nachmittag', am: 'am Nachmittag', adv: 'nachmittags', fa: 'بعدازظهر', from: 14, to: 18, icon: '🌤️' },
  { id: 'abend', de: 'der Abend', am: 'am Abend', adv: 'abends', fa: 'عصر / سرِ شب', from: 18, to: 22, icon: '🌇' },
  { id: 'nacht', de: 'die Nacht', am: 'in der Nacht', adv: 'nachts', fa: 'شب', from: 22, to: 29, icon: '🌙' },
];

export function daytimeOf(hour) {
  const h = hour < 5 ? hour + 24 : hour;
  return DAYTIMES.find(d => h >= d.from && h < d.to) || DAYTIMES[5];
}

export const WEEKDAYS = [
  { de: 'Montag', fa: 'دوشنبه', short: 'Mo' },
  { de: 'Dienstag', fa: 'سه‌شنبه', short: 'Di' },
  { de: 'Mittwoch', fa: 'چهارشنبه', short: 'Mi' },
  { de: 'Donnerstag', fa: 'پنجشنبه', short: 'Do' },
  { de: 'Freitag', fa: 'جمعه', short: 'Fr' },
  { de: 'Samstag', fa: 'شنبه', short: 'Sa' },
  { de: 'Sonntag', fa: 'یکشنبه', short: 'So' },
];
