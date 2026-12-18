import test from 'node:test';
import assert from 'node:assert/strict';
import { gradeQuestion } from '../src/engine/grade.js';
import { trainerFactories } from '../src/engine/trainers.js';
import { vocabQuestion } from '../src/engine/questions.js';

const gap = (text, ...given) => gradeQuestion({ item: { type: 'gap', text } }, given).verdict;

test('one letter is a wrong form, not a typo, when a gap asks for a form', () => {
  assert.equal(gap('Ein Kuchen für [deinen] Geburtstag.', 'einen'), 'wrong');
  assert.equal(gap('Ich besuche [meinen] Bruder.', 'meinem'), 'wrong');
  assert.equal(gap('du [schläfst]', 'schlafst'), 'wrong');
  assert.equal(gap('du [schläfst]', 'schlaefst'), 'almost');
  assert.equal(gap('Wo ist der [Computer]?', 'Komputer'), 'almost');
});

test('the singular is not accepted as a plural, spelling slips in other words still are', () => {
  const w = { id: 'kollege', type: 'noun', article: 'der', de: 'Kollege', plural: 'die Kollegen', fa: 'همکار' };
  const lesson = { id: 6, vocab: [w] };
  assert.equal(gradeQuestion(vocabQuestion('a1.1', lesson, w, 'plural'), 'die Kollege').verdict, 'wrong');
  assert.equal(gradeQuestion(vocabQuestion('a1.1', lesson, w, 'plural'), 'die Kollegen').verdict, 'correct');
  assert.equal(gradeQuestion(vocabQuestion('a1.1', lesson, w, 'recall'), 'der Kolege').verdict, 'almost');
});

test('no trainer gap takes another form of the same paradigm for the right one', () => {
  const forms = ['ein', 'eine', 'einen', 'mein', 'meine', 'meinen', 'dein', 'deine', 'deinen', 'kein', 'keine', 'keinen'];
  let checked = 0;
  for (const [id, make] of trainerFactories('a1.1')) {
    if (!id.includes('/t/akk/')) continue;
    const q = make(), m = q.item.type === 'gap' && q.item.text.match(/\[[^\]]+\]/g);
    if (!m || m.length !== 1) continue;
    const right = m[0].slice(1, -1).split('|');
    for (const f of forms) if (!right.includes(f)) { checked++; assert.equal(gradeQuestion(q, [f]).verdict, 'wrong', `${id}: ${f}`); }
  }
  assert.ok(checked > 50);
});
