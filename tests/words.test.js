import test from 'node:test';
import assert from 'node:assert/strict';
import lesson6 from '../src/content/a1.1/lesson-06.js';
import lesson4 from '../src/content/a1.1/lesson-04.js';
import kurs from '../src/content/a1.1/kurs.js';
import { mergeKurs, buildCatalog, KURS_GROUP } from '../src/content/registry.js';
import { GRAMMAR_TAGS } from '../src/content/tags.js';
import { emptyMemory, recordAnswer, xpOf } from '../src/engine/memory.js';
import { gradeQuestion } from '../src/engine/grade.js';
import { spellTiles, vocabQuestion } from '../src/engine/questions.js';
import { isNew, nextFacet, smartWords, wordChunks, wordGame, wordLesson, wordLevel, wordRows, wordTest } from '../src/engine/words.js';

const lesson = mergeKurs(lesson6, kurs[6]);
const level = { id: 'a1.1', lessons: [lesson] };
const key = 'a1.1/6';
const word = de => lesson.vocab.find(w => w.de === de);
const learn = (m, w, facet, verdict = 'correct', t = 1e12) => recordAnswer(m, { id: `${key}/v/${w.id}/${facet}`, lesson: key, tags: [], verdict }, t);

test('class content is merged into the lesson, dated and tagged', () => {
  assert.ok(lesson.vocab.some(w => w.group === KURS_GROUP && w.de === 'Laden'));
  for (const extra of Object.values(kurs)) for (const g of extra.grammar) {
    assert.match(g.kurs, /^2026-1[12]-\d\d$/);
    assert.ok(GRAMMAR_TAGS[g.tag], g.tag);
  }
  assert.equal(mergeKurs(lesson6, undefined), lesson6);
});

test('trainers and word games do not count for lesson progress', () => {
  const c = buildCatalog([{ id: 'a1.1', modules: [] }], { 'a1.1': [lesson6] }, { 'a1.1': kurs });
  assert.ok(c.question('a1.1/6/t/akk/ein/brauchen-tisch'));
  assert.equal(c.question('a1.1/8/t/uhr/0400/read'), null, 'lesson 8 is not loaded');
  assert.ok(!c.lessonIds(key).some(id => id.includes('/t/') || id.endsWith('/spell')));
});

test('word level climbs from recognising to writing and drops with a mistake', () => {
  const w = word('Computer');
  let m = emptyMemory();
  assert.equal(wordLevel(m, key, w), 0);
  assert.ok(isNew(m, key, w));
  m = learn(m, w, 'meaning'); assert.equal(wordLevel(m, key, w), 1);
  m = learn(m, w, 'hear'); assert.equal(wordLevel(m, key, w), 2);
  m = learn(m, w, 'spell'); assert.equal(wordLevel(m, key, w), 3);
  m = learn(m, w, 'recall'); assert.equal(wordLevel(m, key, w), 4);
  const bad = learn(m, w, 'article', 'wrong');
  assert.equal(wordLevel(bad, key, w), 3);
  assert.equal(nextFacet(bad, key, w), 'article', 'the open mistake comes first');
  for (const day of [1, 4, 12]) m = learn(m, w, 'recall', 'correct', 1e12 + day * 86_400_000);
  assert.equal(wordLevel(m, key, w), 5);
  assert.ok(xpOf(m) > 0);
});

test('chunks cover every word once', () => {
  const chunks = wordChunks(lesson);
  assert.deepEqual(chunks.flat().map(w => w.id), lesson.vocab.map(w => w.id));
  assert.ok(chunks.every(c => c.length >= 4 && c.length <= 10));
});

test('a word lesson introduces every word first, then trains it', () => {
  const words = wordChunks(lesson)[0];
  const s = wordLesson('a1.1', lesson, words, emptyMemory());
  for (const w of words) {
    const intro = s.findIndex(x => x.type === 'intro' && x.word.id === w.id);
    const first = s.findIndex(x => x.id?.startsWith(`${key}/v/${w.id}/`));
    assert.ok(intro >= 0 && first > intro, w.de);
  }
  assert.ok(s.some(x => x.type === 'pairs'));
  let m = emptyMemory();
  for (const w of words) m = learn(m, w, 'meaning');
  assert.ok(wordLesson('a1.1', lesson, words, m).every(x => x.type !== 'intro'), 'second round has no cards');
});

test('spelling tiles form the word', () => {
  assert.deepEqual(spellTiles('Maus'), ['M', 'a', 'u', 's']);
  assert.equal(spellTiles('Wörterbuch').join(''), 'Wörterbuch');
  assert.deepEqual(spellTiles('nach Hause'), ['nach', 'Hause']);
  assert.equal(spellTiles('Wie alt …?'), null);
});

test('games and test build from any scope', () => {
  const rows = wordRows(level);
  const opts = { pool: lesson.vocab };
  for (const g of ['pairs', 'picture', 'hear', 'article', 'spell', 'recall', 'listen', 'plural', 'satz', 'diktat', 'lesen']) assert.ok(wordGame('a1.1', rows, emptyMemory(), g, opts).length, g);
  assert.equal(wordTest('a1.1', rows, emptyMemory(), { ...opts, size: 12 }).length, 12);
  assert.equal(smartWords('a1.1', rows, emptyMemory(), opts).length, 0, 'nothing met yet');
});

test('picture question: one right picture; „(ein)hundert“ may be written both ways', () => {
  const p = vocabQuestion('a1.1', lesson, word('Computer'), 'picture', lesson.vocab).item;
  assert.equal(new Set(p.options).size, 4);
  const h = lesson4.vocab.find(w => w.de === '(ein)hundert');
  const r = vocabQuestion('a1.1', lesson4, h, 'recall', lesson4.vocab);
  for (const a of ['hundert', 'einhundert']) assert.equal(gradeQuestion(r, a).verdict, 'correct', a);
});
