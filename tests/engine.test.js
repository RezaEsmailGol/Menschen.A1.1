import test from 'node:test';
import assert from 'node:assert/strict';
import lesson from './fixtures/lesson.js';
import { validateLesson, parseGaps } from '../src/content/schema.js';
import { buildCatalog } from '../src/content/registry.js';
import { gradeQuestion } from '../src/engine/grade.js';
import { emptyMemory, recordAnswer } from '../src/engine/memory.js';
import { reviewSession, weakSession, newWordsSession, lessonTest } from '../src/engine/sessions.js';
import { vocabQuestion } from '../src/engine/questions.js';

const catalog = buildCatalog([{ id: 'a1.1', modules: [] }], { 'a1.1': [lesson] });
const seeded = () => { let s = 42; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

test('fixture is valid and gaps parse with alternatives', () => {
  assert.deepEqual(validateLesson(lesson), []);
  assert.deepEqual(parseGaps('a [b|c] d'), [{ text: 'a ' }, { gap: ['b', 'c'] }, { text: ' d' }]);
});

test('catalog resolves stable question ids of all kinds', () => {
  for (const id of ['a1.1/1/x/kb-3b/0', 'a1.1/1/g/konj/3', 'a1.1/1/c/kommen/1', 'a1.1/1/v/frau/article', 'a1.1/1/v/land/plural']) {
    assert.ok(catalog.question(id), id);
  }
  assert.equal(catalog.question('a1.1/1/v/hallo/article'), null);
});

test('grading of gap, choice, match, sort, order', () => {
  const gap = catalog.question('a1.1/1/x/kb-3b/0');
  assert.equal(gradeQuestion(gap, ['st']).verdict, 'correct');
  const wrong = gradeQuestion(gap, ['t']);
  assert.equal(wrong.verdict, 'wrong');
  assert.equal(wrong.given, 'Woher komm[t] du?');
  assert.equal(wrong.expected, 'Woher kommst du?');
  const mk = item => ({ item, type: item.type });
  assert.equal(gradeQuestion(mk({ type: 'match', pairs: [['a', '1'], ['b', '2']] }), [0, 1]).verdict, 'correct');
  assert.equal(gradeQuestion(mk({ type: 'match', pairs: [['a', '1'], ['b', '2']] }), [1, 0]).verdict, 'wrong');
  assert.equal(gradeQuestion(mk({ type: 'sort', categories: ['x', 'y'], items: [['a', 0], ['b', 1]] }), [0, 1]).verdict, 'correct');
  assert.equal(gradeQuestion(mk({ type: 'order', answer: 'Woher kommst du?' }), ['Woher', 'kommst', 'du?']).verdict, 'correct');
  assert.equal(gradeQuestion(mk({ type: 'order', answer: 'Woher kommst du?' }), ['Woher', 'du', 'kommst?']).verdict, 'wrong');
});

test('vocab questions: recall needs the article, plural is asked for nouns', () => {
  const w = lesson.vocab[1];
  const recall = vocabQuestion('a1.1', lesson, w, 'recall');
  assert.equal(gradeQuestion(recall, 'die Frau').verdict, 'correct');
  assert.equal(gradeQuestion(recall, 'Frau').verdict, 'wrong');
  const meaning = vocabQuestion('a1.1', lesson, w, 'meaning', lesson.vocab, seeded());
  assert.equal(meaning.item.options[meaning.item.answer], 'خانم');
  assert.equal(new Set(meaning.item.options).size, meaning.item.options.length);
});

test('weak session puts open mistakes first and adds items of the weak tag', () => {
  let m = emptyMemory(); const t = 1e12;
  m = { ...m, lessons: { 'a1.1/1': { visited: t } } };
  for (const id of ['a1.1/1/x/kb-3b/0', 'a1.1/1/g/konj/0', 'a1.1/1/g/konj/1']) {
    const q = catalog.question(id);
    m = recordAnswer(m, { id, lesson: q.lesson, tags: q.tags, verdict: 'wrong' }, t);
  }
  const s = weakSession(catalog, m, { now: t, limit: 8, random: seeded() });
  const ids = s.map(q => q.id);
  for (const id of ['a1.1/1/x/kb-3b/0', 'a1.1/1/g/konj/0', 'a1.1/1/g/konj/1']) assert.ok(ids.includes(id));
  assert.ok(s.length > 3, 'adds more items from the weak grammar tag');
  assert.ok(s.every(q => q.tags.includes('g:verb-konj-sg') || q.lesson));
});

test('review session returns only due items; new-word session introduces then quizzes', () => {
  let m = emptyMemory();
  const q = catalog.question('a1.1/1/v/frau/meaning');
  m = recordAnswer(m, { id: q.id, lesson: q.lesson, tags: q.tags, verdict: 'wrong' }, 0);
  assert.deepEqual(reviewSession(catalog, m, { now: 11 * 60_000 }).map(x => x.id), [q.id]);
  const s = newWordsSession('a1.1', lesson, m, { count: 4, random: seeded() });
  assert.equal(s[0].type, 'intro');
  assert.ok(!s.some(x => x.id === 'intro:a1.1/1/frau'), 'already-seen word is not new');
  assert.ok(lessonTest('a1.1', lesson, { random: seeded() }).length >= 6);
});
