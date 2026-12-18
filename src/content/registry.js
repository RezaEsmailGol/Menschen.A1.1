// Catalog over all levels/lessons: lookup, question resolution by memory id, word pools.
import { lessonQuestionFactories, lessonKey, EXTRA_FACETS } from '../engine/questions.js';
import { trainerFactories } from '../engine/trainers.js';

export const KURS_GROUP = 'Aus dem Kurs';

/** Add what the teacher taught in class (kurs.js) to the book lesson. */
export function mergeKurs(lesson, extra) {
  if (!extra) return lesson;
  const known = new Set((lesson.verbs || []).map(v => v.inf));
  return {
    ...lesson,
    vocab: [...(lesson.vocab || []), ...(extra.vocab || []).map(w => ({ group: KURS_GROUP, ...w }))],
    grammar: [...(lesson.grammar || []), ...(extra.grammar || [])],
    verbs: [...(lesson.verbs || []), ...(extra.verbs || []).filter(v => !known.has(v.inf))],
  };
}

const EXTRA_ID = new RegExp(`/t/|/v/[^/]+/(${EXTRA_FACETS.join('|')})$`);

/** kursByLevel: { [levelId]: { [lessonId]: { vocab, grammar, verbs } } } */
export function buildCatalog(levelMetas, lessonsByLevel, kursByLevel = {}) {
  const levels = levelMetas.map(meta => ({
    ...meta,
    lessons: (lessonsByLevel[meta.id] || []).map(l => mergeKurs(l, kursByLevel[meta.id]?.[l.id])).sort((a, b) => a.id - b.id),
  }));
  const byKey = new Map();
  for (const level of levels) for (const lesson of level.lessons) byKey.set(lessonKey(level.id, lesson), { level, lesson });
  const pools = new Map(levels.map(l => [l.id, l.lessons.flatMap(x => x.vocab || [])]));
  let factories = null;
  const ensure = () => {
    if (factories) return factories;
    factories = new Map();
    for (const { level, lesson } of byKey.values()) {
      const upTo = level.lessons.filter(l => l.id <= lesson.id).flatMap(l => l.vocab || []);
      for (const [id, f] of lessonQuestionFactories(level.id, lesson, upTo)) factories.set(id, f);
    }
    for (const level of levels) for (const [id, f] of trainerFactories(level.id)) {
      if (byKey.has(id.split('/').slice(0, 2).join('/'))) factories.set(id, f);
    }
    return factories;
  };
  return {
    levels,
    level: id => levels.find(l => l.id === id),
    lesson: (levelId, n) => byKey.get(lessonKey(levelId, Number(n)))?.lesson,
    entry: key => byKey.get(key),
    entries: () => [...byKey.values()],
    /** Words of a level, optionally only lessons up to `upTo` (for quiz distractors). */
    pool: (levelId, upTo = Infinity) => (levels.find(l => l.id === levelId)?.lessons || []).filter(l => l.id <= upTo).flatMap(l => l.vocab || []),
    /** Build the question for a memory id, or null if content changed. */
    question: id => { const f = ensure().get(id); return f ? f() : null; },
    questionIds: () => [...ensure().keys()],
    /** Ids that count for the progress of a lesson: trainers and the extra word games are left out. */
    lessonIds: key => [...ensure().keys()].filter(id => id.startsWith(key + '/') && !EXTRA_ID.test(id)),
  };
}
