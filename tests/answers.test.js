import test from 'node:test';
import assert from 'node:assert/strict';
import { gradeText, pronounce } from '../src/engine/answers.js';

test('exact and punctuation-insensitive answers are correct', () => {
  assert.equal(gradeText('Woher kommst du?', 'Woher kommst du').verdict, 'correct');
  assert.equal(gradeText('  die Frau ', ['die Frau']).verdict, 'correct');
});
test('case, umlaut spelling and a single typo are "almost"', () => {
  assert.deepEqual([gradeText('die frau', 'die Frau').verdict, gradeText('die frau', 'die Frau').reason], ['almost', 'case']);
  assert.equal(gradeText('Oesterreich', 'Österreich').reason, 'umlaut');
  assert.equal(gradeText('heissen', 'heißen').verdict, 'almost');
  assert.equal(gradeText('Deutschlnd', 'Deutschland').reason, 'typo');
});
test('short endings get no typo tolerance and wrong words are wrong', () => {
  assert.equal(gradeText('t', 'st').verdict, 'wrong');
  assert.equal(gradeText('der Frau', 'die Frau').verdict, 'wrong');
  assert.equal(gradeText('', 'x').verdict, 'wrong');
});
test('alternatives are accepted', () => {
  assert.equal(gradeText("Wie geht's", ["Wie geht's?", 'Wie geht es dir?']).verdict, 'correct');
  assert.equal(gradeText('Wie geht es dir', ["Wie geht's?", 'Wie geht es dir?']).verdict, 'correct');
});
test('speech score counts matching words', () => {
  assert.equal(pronounce('ich komme aus dem Iran', 'Ich komme aus dem Iran.').score, 1);
  assert.ok(pronounce('ich komme aus', 'Ich komme aus dem Iran.').score < 0.7);
});
