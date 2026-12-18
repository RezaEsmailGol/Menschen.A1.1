// Learning words: levels 0–5 per word, small word lessons and the word games.
import { strength } from './memory.js';
import { extraFacetsFor, facetsFor, lessonKey, shuffle, vocabQuestion, withArticle } from './questions.js';
import { introCard } from './sessions.js';

export const CHUNK = 7;
export const MAX_LEVEL = 5;
export const LEVEL_FA = ['جدید', 'دیده‌ام', 'می‌شناسم', 'می‌سازم', 'می‌نویسم', 'بلدم'];

const RECEPTIVE = ['meaning', 'picture', 'pick', 'hear'];
const PRODUCTIVE = ['spell', 'listen', 'recall', 'satz', 'diktat'];
const itemsOf = (mem, key, w) => f => mem.items[`${key}/v/${w.id}/${f}`];

/**
 * 1 recognised once · 2 recognised in two ways · 3 built or written · 4 written from Persian ·
 * 5 still known after a week. An open mistake costs one level.
 */
export function wordLevel(mem, key, w) {
  const get = itemsOf(mem, key, w);
  const ok = f => get(f)?.right > 0;
  const receptive = RECEPTIVE.filter(ok).length, productive = PRODUCTIVE.some(ok);
  if (!receptive && !productive) return 0;
  const recall = ok('recall') && !get('recall').open;
  const longTerm = recall && [...RECEPTIVE, ...PRODUCTIVE].some(f => (get(f)?.interval || 0) >= 7);
  const level = 1 + (receptive >= 2 || productive ? 1 : 0) + (productive ? 1 : 0) + (recall ? 1 : 0) + (longTerm ? 1 : 0);
  return isOpen(mem, key, w) ? Math.max(1, level - 1) : level;
}

export function isOpen(mem, key, w) {
  const get = itemsOf(mem, key, w);
  return [...RECEPTIVE, ...PRODUCTIVE, 'article', 'plural'].some(f => get(f)?.open);
}
export function isNew(mem, key, w) {
  const get = itemsOf(mem, key, w);
  return ![...RECEPTIVE, ...PRODUCTIVE].some(f => get(f));
}
export function isDueWord(mem, key, w, now = Date.now()) {
  const get = itemsOf(mem, key, w);
  return [...RECEPTIVE, ...PRODUCTIVE, 'article', 'plural'].some(f => get(f)?.due <= now);
}

/** Word lists of a lesson in path order; the last list is never shorter than 4 words. */
export function wordChunks(lesson, size = CHUNK) {
  const out = [];
  for (let i = 0; i < lesson.vocab.length; i += size) out.push(lesson.vocab.slice(i, i + size));
  if (out.length > 1 && out.at(-1).length < 4) out.splice(-2, 2, [...out.at(-2), ...out.at(-1)]);
  return out;
}

/** The exercise that takes this word one step further. */
export function nextFacet(mem, key, w, random = Math.random) {
  const all = [...facetsFor(w), ...extraFacetsFor(w)];
  const level = wordLevel(mem, key, w);
  const wish = level <= 1 ? ['picture', 'hear', 'pick', 'meaning'] : level === 2 ? ['spell', 'article', 'pick'] : level === 3 ? ['recall', 'article', 'listen'] : ['recall', 'satz', 'plural', 'article', 'listen'];
  const get = itemsOf(mem, key, w);
  const open = all.filter(f => get(f)?.open);
  const list = open.length ? open : wish.filter(f => all.includes(f));
  const candidates = list.length ? list : ['recall'];
  return candidates.map(f => [f, strength(get(f)) + random() * 0.3]).sort((a, b) => a[1] - b[1])[0][0];
}

/** Find the pairs: five words at once. The answers are recorded per word (facet "meaning"). */
export function pairsCard(levelId, list, pool, random = Math.random) {
  const seen = new Set();
  const words = [];
  for (const x of list) {
    if (seen.has(x.w.fa) || seen.has(x.w.de)) continue;
    seen.add(x.w.fa); seen.add(x.w.de);
    words.push({ ...x, q: vocabQuestion(levelId, x.l, x.w, 'meaning', pool, random) });
    if (words.length === 5) break;
  }
  return words.length < 3 ? null : { id: `pairs:${words.map(x => x.w.id).join(',')}`, type: 'pairs', words, tags: [] };
}

/** One path step: meet the words in small groups, then recognise, hear, pair and build them. */
export function wordLesson(levelId, lesson, words, mem, { pool, random = Math.random } = {}) {
  const key = lessonKey(levelId, lesson);
  const p = pool || lesson.vocab;
  const q = (w, f) => vocabQuestion(levelId, lesson, w, f, p, random);
  const has = (w, f) => [...facetsFor(w), ...extraFacetsFor(w)].includes(f);
  // Two words to say from memory at the end, unless the microphone is switched off.
  const spoken = mem.settings?.mic === false ? [] : shuffle(words.filter(w => has(w, 'sprechen')), random).slice(0, 2).map(w => q(w, 'sprechen'));
  if (words.every(w => !isNew(mem, key, w))) {
    // Second and later rounds: no cards, every word one step further.
    const first = words.map(w => q(w, nextFacet(mem, key, w, random)));
    const second = words.filter(w => wordLevel(mem, key, w) >= 2 && has(w, 'spell')).slice(0, 3).map(w => q(w, 'recall'));
    const pairs = pairsCard(levelId, shuffle(words, random).map(w => ({ w, l: lesson })), p, random);
    return [...shuffle(first, random), ...(pairs ? [pairs] : []), ...second.filter(x => !first.some(y => y.id === x.id)), ...spoken];
  }
  const out = [];
  for (let i = 0; i < words.length; i += 3) {
    const group = words.slice(i, i + 3);
    if (group.length === 1 && out.length) { out.push(introCard(levelId, lesson, group[0]), q(group[0], 'meaning')); continue; }
    for (const w of group) out.push(introCard(levelId, lesson, w));
    out.push(...shuffle(group, random).map(w => q(w, has(w, 'picture') && random() < 0.7 ? 'picture' : 'meaning')));
  }
  out.push(...shuffle(words, random).map((w, i) => q(w, i % 2 ? 'hear' : 'pick')));
  const pairs = pairsCard(levelId, shuffle(words, random).map(w => ({ w, l: lesson })), p, random);
  if (pairs) out.push(pairs);
  out.push(...shuffle(words, random).map(w => q(w, has(w, 'spell') ? 'spell' : w.article ? 'article' : 'listen')).filter(x => x), ...spoken);
  return out;
}

/** All words of the lessons as {l, w, key}. */
export function wordRows(level, lessons = level.lessons) {
  return lessons.flatMap(l => l.vocab.map(w => ({ l, w, key: lessonKey(level.id, l) })));
}

const makeAll = (levelId, rows, facet, pool, random) => rows.map(({ l, w, key }) => vocabQuestion(levelId, l, w, typeof facet === 'function' ? facet(w, key) : facet, pool, random));

/** Review of known words: open mistakes, then due words, then the lowest levels. */
export function smartWords(levelId, rows, mem, { limit = 15, pool, now = Date.now(), random = Math.random } = {}) {
  const seen = rows.filter(r => !isNew(mem, r.key, r.w));
  const rank = r => (isOpen(mem, r.key, r.w) ? -10 : 0) + (isDueWord(mem, r.key, r.w, now) ? -5 : 0) + wordLevel(mem, r.key, r.w) + random();
  const chosen = seen.map(r => [r, rank(r)]).sort((a, b) => a[1] - b[1]).slice(0, limit).map(x => x[0]);
  return shuffle(makeAll(levelId, chosen, (w, key) => nextFacet(mem, key, w, random), pool, random), random);
}

/** One word game over known words (or the given rows when none are known yet). */
export function wordGame(levelId, rows, mem, game, { limit = 12, pool, random = Math.random } = {}) {
  const known = rows.filter(r => !isNew(mem, r.key, r.w));
  const base = known.length >= 5 ? known : rows.slice(0, 20);
  if (game === 'pairs') {
    const list = shuffle(base, random);
    const out = [];
    for (let i = 0; i + 3 <= list.length && out.length < 4; i += 5) { const c = pairsCard(levelId, list.slice(i, i + 5), pool, random); if (c) out.push(c); }
    return out;
  }
  const fits = base.filter(({ w }) => [...facetsFor(w), ...extraFacetsFor(w)].includes(game));
  const ranked = fits.map(r => [r, strength(mem.items[`${r.key}/v/${r.w.id}/${game}`]) + random() * 0.5]).sort((a, b) => a[1] - b[1]).slice(0, limit).map(x => x[0]);
  return shuffle(makeAll(levelId, ranked, game, pool, random), random);
}

export function wordStats(rows, mem, now = Date.now()) {
  const levels = Array(MAX_LEVEL + 1).fill(0);
  let due = 0, open = 0;
  for (const r of rows) {
    levels[wordLevel(mem, r.key, r.w)]++;
    if (isOpen(mem, r.key, r.w)) open++;
    if (isDueWord(mem, r.key, r.w, now)) due++;
  }
  return { levels, due, open, total: rows.length, met: rows.length - levels[0], known: levels[4] + levels[5] };
}

/** Word test: half recognising, half writing; only words already met (or the first ones of the scope). */
export function wordTest(levelId, rows, mem, { size = 20, pool, random = Math.random } = {}) {
  const known = rows.filter(r => !isNew(mem, r.key, r.w));
  const list = shuffle(known.length >= 8 ? known : rows, random).slice(0, size);
  const plan = ['meaning', 'recall', 'hear', 'article', 'recall', 'listen'];
  return list.map((r, i) => { const f = plan[i % plan.length]; return vocabQuestion(levelId, r.l, r.w, [...facetsFor(r.w), ...extraFacetsFor(r.w)].includes(f) ? f : 'recall', pool, random); });
}
