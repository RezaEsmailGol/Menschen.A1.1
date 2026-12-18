import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { validateLesson } from '../src/content/schema.js';
import { LEVELS } from '../src/content/levels.js';
import { buildCatalog } from '../src/content/registry.js';
import { gradeQuestion } from '../src/engine/grade.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const contentDir = path.join(here, '..', 'src', 'content');
const byLevel = {};
const kursByLevel = {};
for (const level of LEVELS) {
  const dir = path.join(contentDir, level.id);
  if (!existsSync(dir)) continue;
  if (existsSync(path.join(dir, 'kurs.js'))) kursByLevel[level.id] = (await import(pathToFileURL(path.join(dir, 'kurs.js')).href)).default;
  for (const f of readdirSync(dir).filter(f => /^lesson-\d+\.js$/.test(f))) {
    (byLevel[level.id] ||= []).push((await import(pathToFileURL(path.join(dir, f)).href)).default);
  }
}
const catalog = buildCatalog(LEVELS, byLevel, kursByLevel);

test('every lesson listed in levels.js exists and validates', () => {
  for (const level of LEVELS) for (const m of level.modules) for (const n of m.lessons) {
    const lesson = catalog.lesson(level.id, n);
    assert.ok(lesson, `${level.id} lesson ${n} missing`);
    assert.deepEqual(validateLesson(lesson, level.id), [], `${level.id}/${n}`);
  }
});

test('every question builds and its own expected answer grades as correct', () => {
  let n = 0;
  for (const id of catalog.questionIds()) {
    const q = catalog.question(id);
    assert.ok(q, id);
    const it = q.item;
    const perfect = {
      gap: () => it.text.match(/\[([^\]]+)\]/g).map(g => g.slice(1, -1).split('|')[0]),
      choice: () => it.answer, tf: () => it.answer,
      order: () => it.answer.split(' '),
      match: () => it.pairs.map((_, i) => i),
      sort: () => it.items.map(x => x[1]),
      write: () => it.answers.at(-1),
      speak: () => ({ heard: it.text }),
      tiles: () => it.tiles,
      setclock: () => ({ h: it.h, m: it.m }),
    }[it.type]();
    assert.equal(gradeQuestion(q, perfect).verdict, 'correct', `${id}: ${JSON.stringify(perfect)}`);
    n++;
  }
  assert.ok(n > 1000, `only ${n} questions`);
});

test('order items given as explicit words can form the answer', () => {
  for (const id of catalog.questionIds()) {
    const q = catalog.question(id);
    if (q.item.type !== 'order' || !q.item.words) continue;
    assert.deepEqual(q.item.words.join(' ').split(' ').sort(), q.item.answer.split(' ').sort(), id); // tiles may be words or whole sentences
  }
});

const AUDIO = { kb: path.join(here, '..', '..', 'Menschen A1.1 Kursbuch Audio'), ab: path.join(here, '..', '..', 'Menschen A1.1 Arbeitsbuch Audio') };
test('audio references point to existing book audio files', { skip: !existsSync(AUDIO.kb) && 'book audio folders not present' }, () => {
  const missing = [];
  for (const level of catalog.levels) for (const lesson of level.lessons) for (const ex of lesson.exercises) {
    if (!ex.audio) continue;
    const [book, file] = [ex.audio.slice(0, 2), ex.audio.slice(3)];
    if (!existsSync(path.join(AUDIO[book], file))) missing.push(`L${lesson.id} ${ex.id}: ${ex.audio}`);
  }
  assert.deepEqual(missing, []);
});
