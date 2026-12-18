import test from 'node:test';
import assert from 'node:assert/strict';
import { gradeQuestion } from '../src/engine/grade.js';
import { emptyMemory } from '../src/engine/memory.js';
import { openingSpeech, vocabQuestion } from '../src/engine/questions.js';
import { trainerFactories } from '../src/engine/trainers.js';
import { wordChunks, wordGame, wordLesson, wordRows } from '../src/engine/words.js';
import lesson from '../src/content/a1.1/lesson-06.js';

const say = (text, ...alternatives) => gradeQuestion({ item: { type: 'speak', text } }, { heard: alternatives[0], alternatives });
const level = { id: 'a1.1', lessons: [lesson] };

test('a word said well is right, whatever the recogniser does with case, breaks or order of guesses', () => {
  assert.equal(say('der Apfel', 'der Apfel').score, 1);
  assert.equal(say('der Arbeitsplatz', 'der Arbeits Platz').score, 1);
  assert.equal(say('das Büro', 'das pure', 'das Büro').verdict, 'correct');
  assert.equal(say('dreiundzwanzig', '23').verdict, 'correct');
  assert.equal(say('Es ist zehn vor acht.', 'es ist 10 vor 8').verdict, 'correct');
});

test('a wrong or missing article is never fully right and is named', () => {
  for (const heard of ['die Arbeitsplatz', 'Arbeitsplatz']) {
    const r = say('der Arbeitsplatz', heard);
    assert.equal(r.verdict, 'almost', heard);
    assert.equal(r.reason, 'article');
    assert.deepEqual(r.words.map(w => w.score), [0, 1]);
  }
});

test('another word, or nothing, is wrong; the missed words are marked', () => {
  assert.equal(say('der Apfel', 'die Birne').verdict, 'wrong');
  assert.equal(say('der Apfel', '').score, 0);
  const r = say('Ich esse jeden Tag einen Apfel.', 'ich esse jeden Tag einen');
  assert.ok(r.score > 0.6 && r.score < 0.85);
  assert.deepEqual(r.words.filter(w => w.score < 0.6).map(w => w.text), ['Apfel']);
});

test('spoken flash cards show Persian and keep the German hidden and silent until the answer', () => {
  const w = lesson.vocab.find(x => x.de === 'Computer');
  const q = vocabQuestion('a1.1', lesson, w, 'sprechen');
  assert.equal(q.prompt, w.fa);
  assert.equal(openingSpeech(q.item), '');
  assert.equal(gradeQuestion(q, { heard: 'der Computer' }).verdict, 'correct');
  const cards = wordGame('a1.1', wordRows(level), emptyMemory(), 'sprechen', { pool: lesson.vocab });
  assert.equal(cards.length, 12);
  assert.ok(cards.every(c => c.type === 'speak'));
});

test('word lessons have a microphone on the cards and speaking at the end, unless it is switched off', () => {
  const words = wordChunks(lesson)[0];
  const on = wordLesson('a1.1', lesson, words, emptyMemory());
  assert.ok(on.filter(q => q.type === 'intro').some(q => q.speak));
  assert.deepEqual(on.slice(-2).map(q => q.type), ['speak', 'speak']);
  const mem = emptyMemory(); mem.settings.mic = false;
  assert.ok(wordLesson('a1.1', lesson, words, mem).every(q => q.type !== 'speak'));
});

test('what is read aloud at the start never gives the answer away', () => {
  const questions = [...trainerFactories('a1.1').values()].map(make => make());
  for (const w of lesson.vocab) for (const f of ['meaning', 'pick', 'article', 'hear', 'recall', 'plural', 'sprechen']) if (f !== 'article' || w.article) questions.push(vocabQuestion('a1.1', lesson, w, f));
  for (const q of questions) {
    const spoken = openingSpeech(q.item);
    if (!spoken || q.item.listen) continue;
    if (q.type === 'choice') assert.ok(!spoken.includes(q.item.options[q.item.answer]) || q.item.q.includes(q.item.options[q.item.answer]), `${q.id}: ${spoken}`);
    else assert.ok(['setclock', 'speak'].includes(q.type), q.id);
  }
});

test('either of two expressions is enough in dictation and recall', () => {
  const w = { id: 'heissen', type: 'phrase', de: 'Ich heiße … / Ich bin …', fa: 'اسم من … است' };
  for (const f of ['listen', 'recall']) {
    const q = vocabQuestion('a1.1', { id: 1, vocab: [w] }, w, f);
    for (const given of ['Ich heiße', 'Ich bin …', 'Ich heiße … / Ich bin …']) assert.equal(gradeQuestion(q, given).verdict, 'correct', given);
    assert.equal(gradeQuestion(q, 'Ich habe').verdict, 'wrong');
  }
});
