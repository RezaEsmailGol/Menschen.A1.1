// Builds practice sessions (ordered lists of questions) from the catalog and the memory.
import { dueIds, openMistakeIds, weakTags, strength } from './memory.js';
import { extraFacetsFor, exerciseQuestions, drillQuestions, conjugationQuestions, vocabQuestion, facetsFor, lessonKey, shuffle, withArticle } from './questions.js';

const keyOf = id => id.split('/').slice(0, 2).join('/');

/** Due reviews across everything learned so far. */
export function reviewSession(catalog, mem, { now = Date.now(), limit = 25 } = {}) {
  const out = [];
  for (const id of dueIds(mem, now)) {
    const q = catalog.question(id);
    if (q && q.type !== 'speak') out.push(q);
    if (out.length >= limit) break;
  }
  return out;
}

/**
 * Weak-point practice: open mistakes first (each one again, in a fresh form where possible),
 * then unmastered questions from the weakest grammar/skill tags, then due reviews.
 */
export function weakSession(catalog, mem, { now = Date.now(), limit = 20, random = Math.random } = {}) {
  const chosen = new Map();
  const speaking = mem.settings?.mic !== false;
  const add = q => { if (q && !chosen.has(q.id) && (q.type !== 'speak' || speaking) && chosen.size < limit) chosen.set(q.id, q); };
  for (const id of openMistakeIds(mem).slice(0, Math.ceil(limit * 0.6))) add(catalog.question(id));

  const tags = weakTags(mem).map(t => t.tag).filter(t => !t.startsWith('s:'));
  if (tags.length && chosen.size < limit) {
    const visited = new Set(Object.keys(mem.lessons || {}));
    // Vocab meaning/recall/listen questions carry no grammar tag; skip building them.
    const candidates = shuffle(catalog.questionIds()
      .filter(id => !chosen.has(id) && (visited.size === 0 || visited.has(keyOf(id))))
      .filter(id => !id.includes('/v/') || /\/(article|plural|recall)$/.test(id))
      .filter(id => strength(mem.items[id]) < 0.6), random)
      .map(id => catalog.question(id)).filter(q => q && q.type !== 'speak');
    for (const tag of tags) {
      const qs = candidates.filter(q => !chosen.has(q.id) && q.tags.includes(tag));
      for (const q of qs.slice(0, Math.max(3, Math.ceil((limit - chosen.size) / tags.length)))) add(q);
      if (chosen.size >= limit) break;
    }
  }
  for (const id of dueIds(mem, now)) { if (chosen.size >= limit) break; add(catalog.question(id)); }
  return shuffle([...chosen.values()], random);
}

/** New words of a lesson: intro cards in small batches, each followed by a quiz on that batch. */
export function newWordsSession(levelId, lesson, mem, { count = 8, batch = 4, pool, random = Math.random } = {}) {
  const key = lessonKey(levelId, lesson);
  const fresh = lesson.vocab.filter(w => !mem.items[`${key}/v/${w.id}/meaning`]).slice(0, count);
  const out = [];
  for (let i = 0; i < fresh.length; i += batch) {
    const group = fresh.slice(i, i + batch);
    for (const w of group) out.push(introCard(levelId, lesson, w));
    const quiz = [];
    for (const w of group) {
      quiz.push(vocabQuestion(levelId, lesson, w, 'meaning', pool || lesson.vocab, random));
      if (w.type === 'noun' && w.article) quiz.push(vocabQuestion(levelId, lesson, w, 'article', pool || lesson.vocab, random));
    }
    out.push(...shuffle(quiz, random));
    for (const w of shuffle(group, random)) out.push(vocabQuestion(levelId, lesson, w, 'recall', pool || lesson.vocab, random));
  }
  return out;
}

export function introCard(levelId, lesson, w) {
  // speak: the same word as a speaking question, for the microphone on the card
  const speak = extraFacetsFor(w).includes('sprechen') ? vocabQuestion(levelId, lesson, w, 'sprechen') : null;
  return { id: `intro:${lessonKey(levelId, lesson)}/${w.id}`, lesson: lessonKey(levelId, lesson), type: 'intro', word: w, tts: withArticle(w), speak, tags: [] };
}

/** Practise already-introduced words of a lesson in all facets, weakest first. */
export function vocabPracticeSession(levelId, lesson, mem, { limit = 20, pool, random = Math.random } = {}) {
  const key = lessonKey(levelId, lesson);
  const qs = [];
  for (const w of lesson.vocab) {
    if (!mem.items[`${key}/v/${w.id}/meaning`]) continue;
    for (const f of facetsFor(w)) qs.push({ w, f, s: strength(mem.items[`${key}/v/${w.id}/${f}`]) + random() * 0.2 });
  }
  return qs.sort((a, b) => a.s - b.s).slice(0, limit).map(x => vocabQuestion(levelId, lesson, x.w, x.f, pool || lesson.vocab, random));
}

export function exerciseSession(levelId, lesson, ex) { return exerciseQuestions(levelId, lesson, ex); }

export function grammarSession(levelId, lesson, g, { random = Math.random } = {}) {
  return shuffle(drillQuestions(levelId, lesson, g), random);
}

export function verbSession(levelId, lesson, verbs, { random = Math.random, limit = 18 } = {}) {
  return shuffle(verbs.flatMap(v => conjugationQuestions(levelId, lesson, v)), random).slice(0, limit);
}

/** Lesson test: a mix of words, grammar drills and book items (no speaking). */
export function lessonTest(levelId, lesson, { random = Math.random, pool } = {}) {
  const words = shuffle(lesson.vocab, random).slice(0, 6).map((w, i) => vocabQuestion(levelId, lesson, w, i % 2 ? 'recall' : 'meaning', pool || lesson.vocab, random));
  const drills = shuffle(lesson.grammar.flatMap(g => drillQuestions(levelId, lesson, g)), random).slice(0, 8);
  const book = shuffle(lesson.exercises.flatMap(ex => exerciseQuestions(levelId, lesson, ex)).filter(q => q.type !== 'speak' && !q.audio), random).slice(0, 6);
  return shuffle([...words, ...drills, ...book], random);
}

/** Progress of a lesson section: share of questions answered right at least once, and mean strength. */
export function progressOf(ids, mem) {
  if (!ids.length) return { done: 0, strength: 0, total: 0 };
  let done = 0, s = 0;
  for (const id of ids) { const it = mem.items[id]; if (it?.right) done++; s += strength(it); }
  return { done: done / ids.length, strength: s / ids.length, total: ids.length };
}
