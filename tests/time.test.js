import test from 'node:test';
import assert from 'node:assert/strict';
import { numberWord, informalTime, formalTime, daytimeOf, acceptedAnswers } from '../src/engine/time.js';

test('number words', () => {
  assert.equal(numberWord(21), 'einundzwanzig');
  assert.equal(numberWord(17), 'siebzehn');
  assert.equal(numberWord(45), 'fünfundvierzig');
  assert.equal(numberWord(30), 'dreißig');
});
test('informal times as in the book', () => {
  assert.equal(informalTime(15, 15)[0], 'Viertel nach drei');
  assert.equal(informalTime(8, 30)[0], 'halb neun');
  assert.equal(informalTime(12, 30)[0], 'halb eins');
  assert.equal(informalTime(16, 40)[0], 'zwanzig vor fünf');
  assert.equal(informalTime(9, 25)[0], 'fünf vor halb zehn');
  assert.equal(informalTime(11, 45)[0], 'Viertel vor zwölf');
  assert.equal(informalTime(13, 0)[1], 'ein Uhr');
  assert.equal(informalTime(0, 0)[0], 'zwölf');
});
test('formal times', () => {
  assert.equal(formalTime(15, 20), 'fünfzehn Uhr zwanzig');
  assert.equal(formalTime(1, 0), 'ein Uhr');
  assert.equal(formalTime(21, 45), 'einundzwanzig Uhr fünfundvierzig');
  assert.equal(formalTime(0, 5), 'null Uhr fünf');
});
test('times of day and accepted answers', () => {
  assert.equal(daytimeOf(7).id, 'morgen');
  assert.equal(daytimeOf(15).id, 'nachmittag');
  assert.equal(daytimeOf(23).id, 'nacht');
  assert.equal(daytimeOf(3).id, 'nacht');
  assert.ok(acceptedAnswers(['halb neun']).includes('Es ist halb neun.'));
});
