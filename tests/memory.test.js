import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyMemory, recordAnswer, schedule, dueIds, openMistakeIds, weakTags, latestMistakes, streakDays, DAY, MINUTE } from '../src/engine/memory.js';

const ev = (id, verdict, extra = {}) => ({ id, lesson: 'a1.1/1', tags: ['g:verb-konj-sg'], verdict, given: 'x', expected: 'y', ...extra });

test('schedule grows intervals and resets on failure', () => {
  let s = schedule(null, 'good', 0); assert.equal(s.interval, 1);
  s = schedule(s, 'good', 0); assert.equal(s.interval, 3);
  s = schedule(s, 'good', 0); assert.ok(s.interval >= 7);
  s = schedule(s, 'again', 0); assert.equal(s.interval, 0); assert.equal(s.due, 10 * MINUTE); assert.equal(s.lapses, 1);
});

test('a mistake is logged, stays open until answered right twice, and feeds tag weakness', () => {
  let m = emptyMemory(); let t = 1e12;
  m = recordAnswer(m, ev('a', 'wrong', { given: 'kommt', expected: 'kommst' }), t);
  assert.deepEqual(openMistakeIds(m), ['a']);
  assert.equal(latestMistakes(m)[0].given, 'kommt');
  m = recordAnswer(m, ev('a', 'correct'), t += DAY);
  assert.deepEqual(openMistakeIds(m), ['a']);
  m = recordAnswer(m, ev('a', 'correct'), t += DAY);
  assert.deepEqual(openMistakeIds(m), []);
  m = recordAnswer(m, ev('b', 'wrong'), t);
  m = recordAnswer(m, ev('c', 'wrong'), t);
  assert.equal(weakTags(m)[0].tag, 'g:verb-konj-sg');
});

test('rapid repeats do not inflate the interval', () => {
  let m = emptyMemory(); const t = 1e12;
  m = recordAnswer(m, ev('a', 'correct'), t);
  const due = m.items.a.due;
  m = recordAnswer(m, ev('a', 'correct'), t + MINUTE);
  assert.equal(m.items.a.due, due);
});

test('almost answers count as right but are kept in the notebook', () => {
  let m = recordAnswer(emptyMemory(), ev('a', 'almost'), 1e12);
  assert.equal(m.items.a.right, 1);
  assert.equal(m.items.a.open, false);
  assert.equal(m.mistakes.length, 1);
});

test('due ids and streak days', () => {
  const t = new Date(2026, 11, 6, 12).getTime();
  let m = recordAnswer(emptyMemory(), ev('a', 'correct'), t - 2 * DAY);
  m = recordAnswer(m, ev('b', 'correct'), t - DAY);
  m = recordAnswer(m, ev('c', 'correct'), t);
  assert.deepEqual(dueIds(m, t), ['a', 'b']);
  assert.equal(streakDays(m, t), 3);
});
