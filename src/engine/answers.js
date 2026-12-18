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
};

/** Word overlap score 0..1 between recognised speech and the model sentence. */
export function speechScore(heard, target) {
  const words = s => looseNormalize(s).split(' ').filter(Boolean);
  const t = words(target), h = words(heard);
  if (!t.length) return 0;
  const pool = [...h];
  let hit = 0;
  for (const w of t) {
    const i = pool.findIndex(x => x === w || (w.length > 4 && levenshtein(x, w) <= 1));
    if (i >= 0) { hit++; pool.splice(i, 1); }
  }
  return hit / t.length;
}
