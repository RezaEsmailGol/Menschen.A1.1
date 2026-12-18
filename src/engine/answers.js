// Answer comparison with learner-friendly grading.
//  correct – exact (ignoring surrounding spaces and final punctuation)
//  almost  – right word, but capitalisation / umlaut spelling (ae, oe, ue, ss) / one typo
//  wrong   – anything else
// "almost" counts as correct for the memory but is shown as a hint, and the
// learner sees exactly what differed.

const PUNCT = /[.,!?;:¿¡"“”„«»()…–—-]/g;

export function basicNormalize(text) {
  return String(text ?? '')
    .normalize('NFC')
    .replace(/[’`´]/g, "'")
    .replace(PUNCT, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function looseNormalize(text) {
  return basicNormalize(text)
    .toLocaleLowerCase('de')
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

/** Grade one answer against one or more accepted answers. typo: false where a single letter is what the question is about. */
export function gradeText(given, accepted, { typo = true } = {}) {
  const list = (Array.isArray(accepted) ? accepted : [accepted]).filter(a => String(a ?? '').trim());
  const g = basicNormalize(given);
  if (!g) return { verdict: 'wrong', expected: list[0] ?? '', reason: 'empty' };
  for (const a of list) if (basicNormalize(a) === g) return { verdict: 'correct', expected: a };
  for (const a of list) {
    const na = basicNormalize(a);
    if (na.toLocaleLowerCase('de') === g.toLocaleLowerCase('de')) return { verdict: 'almost', expected: a, reason: 'case' };
    if (looseNormalize(a) === looseNormalize(g)) return { verdict: 'almost', expected: a, reason: 'umlaut' };
  }
  // One typo is tolerated for longer answers (not for short grammar endings like "st").
  if (typo) for (const a of list) {
    const la = looseNormalize(a), lg = looseNormalize(g);
    if (la.length >= 6 && levenshtein(la, lg) === 1) return { verdict: 'almost', expected: a, reason: 'typo' };
  }
  return { verdict: 'wrong', expected: list[0] ?? '' };
}

export const ALMOST_REASON_FA = {
  case: 'حروف بزرگ/کوچک را دقت کن (اسم‌ها در آلمانی با حرف بزرگ شروع می‌شوند).',
  umlaut: 'املای اوملات/ß را دقیق بنویس: ä ö ü ß',
  typo: 'یک حرف اشتباه تایپ شده است.',
  article: 'خود واژه خوب بود؛ der، die یا das را هم درست و واضح بگو.',
};

const closeness = (a, b) => 1 - levenshtein(a, b) / Math.max(a.length, b.length, 1);

/**
 * How close recognised speech is to the German text: { score 0..1, words: [{ text, score }] }.
 * Every word counts by its length. A noun said with the wrong article, or without it, never counts as fully right.
 */
export function pronounce(heard, target) {
  const pool = looseNormalize(heard).split(' ').filter(Boolean);
  const words = basicNormalize(target).split(' ').filter(Boolean).map(text => ({ text, key: looseNormalize(text), score: 0 }));
  const all = words.map(w => w.key).join(''), total = all.length;
  if (!total || !pool.length) return { score: 0, words: words.map(({ text }) => ({ text, score: 0 })) };
  // "Arbeits Platz" for "Arbeitsplatz": word breaks are the recogniser's business, not the learner's.
  const whole = closeness(pool.join(''), all);
  const take = (w, i, score) => { w.score = score; w.done = true; pool.splice(i, 1); };
  const tokens = [...pool];
  for (const w of words) { const i = pool.indexOf(w.key); if (i >= 0) take(w, i, 1); }
  for (const w of words.filter(x => !x.done)) {
    const best = pool.map((x, i) => [closeness(x, w.key), i]).sort((a, b) => b[0] - a[0])[0];
    if (best && best[0] >= 0.5) take(w, best[1], best[0]);
  }
  let score = Math.max(whole, words.reduce((n, w) => n + w.score * w.key.length, 0) / total);
  if (whole === 1) words.forEach(w => { w.score = 1; });
  let reason;
  if (words.length === 2 && /^(der|die|das)$/.test(words[0].key) && !tokens.includes(words[0].key) && whole < 1) {
    words[0].score = 0;
    score = Math.min(score, 0.84);
    if (words[1].score >= 0.85) reason = 'article';
  }
  return { score, reason, words: words.map(({ text, score: n }) => ({ text, score: n })) };
}
