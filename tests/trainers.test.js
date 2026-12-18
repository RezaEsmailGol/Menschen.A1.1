import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyMemory, recordAnswer } from '../src/engine/memory.js';
import { gradeQuestion } from '../src/engine/grade.js';
import { AKK_TOPICS, trainerFactories, trainerIds, trainerSession, trainerTest, uhrMinuteStats, UHR_MODES, VERB_MODES } from '../src/engine/trainers.js';
import { digitsOnly, jahrwort, nearValues, preiswort, zahlForms, zahlwort, ZAHL_MODES, ZAHL_SETS } from '../src/engine/numbers.js';
import { KAL_TOPICS } from '../src/engine/calendar.js';
import { IRREGULAR } from '../src/content/a1.1/unregelmaessig.js';

const f = trainerFactories('a1.1');
const q = id => f.get(id)();

test('every mode of every trainer has questions', () => {
  for (const t of AKK_TOPICS) assert.ok(trainerIds('akk', { topic: t.id }).length >= 7, t.id);
  for (const t of KAL_TOPICS) assert.ok(trainerIds('kal', { topic: t.id }).length >= 20, t.id);
  for (const m of UHR_MODES) assert.ok(trainerIds('uhr', { mode: m.id }).length > 100, m.id);
  for (const m of VERB_MODES) assert.ok(trainerIds('verb', { mode: m.id }).length >= 10, m.id);
  for (const s of ZAHL_SETS) for (const m of ZAHL_MODES) assert.equal(trainerIds('zahl', { mode: m.id, sets: [s.id] }).length, s.list.length, `${s.id}/${m.id}`);
});

test('choice questions have a single right option and at least two options', () => {
  for (const [id, make] of f) {
    const { item } = make();
    if (item.type !== 'choice') continue;
    assert.ok(item.options.length >= 2 && item.answer >= 0, id);
    assert.equal(new Set(item.options).size, item.options.length, id);
  }
});

test('Akkusativ: only masculine changes', () => {
  const right = id => { const i = q(id).item; return i.options[i.answer]; };
  assert.equal(right('a1.1/6/t/akk/ein/brauchen-tisch'), 'einen');
  assert.equal(right('a1.1/6/t/akk/ein/brauchen-lampe'), 'eine');
  assert.equal(right('a1.1/6/t/akk/def/lesen-buch'), 'das');
  assert.equal(right('a1.1/6/t/akk/wohin/tuerkei'), 'in die');
  const satz = q('a1.1/6/t/akk/satz/essen-kuchen');
  assert.equal(gradeQuestion(satz, ['isst', 'einen']).verdict, 'correct');
  assert.equal(gradeQuestion(satz, ['isst', 'ein']).verdict, 'wrong');
});

test('clock: hands are graded on the 12-hour dial, the form with „Uhr“ is accepted', () => {
  const set = q('a1.1/8/t/uhr/0425/set');
  assert.equal(gradeQuestion(set, { h: 16, m: 25 }).verdict, 'correct');
  assert.equal(gradeQuestion(set, { h: 5, m: 25 }).verdict, 'wrong');
  const write = q('a1.1/8/t/uhr/0405/write');
  for (const a of ['fünf nach vier', 'Es ist fünf nach vier.', 'fünf nach vier Uhr']) assert.equal(gradeQuestion(write, a).verdict, 'correct', a);
  assert.equal(gradeQuestion(write, 'vier nach fünf').verdict, 'wrong');
});

test('irregular verbs: six forms, regular guesses are wrong', () => {
  for (const v of IRREGULAR) if (v.praesens) assert.equal(v.praesens.length, 6, v.inf);
  const i = q('a1.1/7/t/verb/fahren/wahl-1').item;
  assert.equal(i.options[i.answer], 'fährst');
  assert.ok(i.options.includes('fahrst'));
  assert.equal(gradeQuestion(q('a1.1/8/t/verb/wissen/form-4'), ['weißt']).verdict, 'wrong');
  assert.equal(gradeQuestion(q('a1.1/7/t/verb/fahren/perfekt'), ['ist', 'gefahren']).verdict, 'correct');
});

test('every topic test really has 20 questions and no speaking', () => {
  const tests = { akk: AKK_TOPICS.map(t => trainerIds('akk', { topic: t.id })), uhr: UHR_MODES.map(m => trainerIds('uhr', { mode: m.id })), kal: KAL_TOPICS.map(t => trainerIds('kal', { topic: t.id })),
    verb: VERB_MODES.map(m => trainerIds('verb', { mode: m.id })), zahl: ZAHL_MODES.map(m => trainerIds('zahl', { mode: m.id, sets: ['bis20', 'bis100'] })) };
  for (const [k, parts] of Object.entries(tests)) { const qs = trainerTest(parts); assert.equal(qs.length, 20, k); assert.ok(qs.every(x => x.type !== 'speak'), k); }
});

test('calendar: neighbours wrap around, every time word has its preposition', () => {
  const right = id => { const i = q(id).item; return i.options[i.answer]; };
  assert.equal(right('a1.1/8/t/kal/tage/nach-sonntag'), 'Montag');
  assert.equal(right('a1.1/12/t/kal/monate/vor-januar'), 'Dezember');
  assert.equal(right('a1.1/12/t/kal/saison/maerz'), 'Frühling');
  assert.equal(right('a1.1/8/t/kal/wann/nacht'), 'in der');
  assert.equal(right('a1.1/12/t/kal/wann/juli'), 'im');
  assert.equal(right('a1.1/8/t/kal/wann/halb-neun'), 'um');
  assert.equal(right('a1.1/8/t/kal/tageszeit/bild-23'), 'in der Nacht');
  assert.equal(gradeQuestion(q('a1.1/8/t/kal/tage/heute-montag'), ['Dienstag', 'Sonntag']).verdict, 'correct');
});

test('number words', () => {
  const words = { 0: 'null', 16: 'sechzehn', 17: 'siebzehn', 21: 'einundzwanzig', 30: 'dreißig', 67: 'siebenundsechzig', 101: 'einhunderteins', 351: 'dreihunderteinundfünfzig', 1100: 'eintausendeinhundert',
    21000: 'einundzwanzigtausend', 898000: 'achthundertachtundneunzigtausend', 1000000: 'eine Million' };
  for (const [n, w] of Object.entries(words)) assert.equal(zahlwort(Number(n)), w);
  assert.deepEqual(zahlForms(100), ['hundert', 'einhundert']);
  assert.equal(jahrwort(1993), 'neunzehnhundertdreiundneunzig');
  assert.equal(jahrwort(2026), 'zweitausendsechsundzwanzig');
  assert.equal(preiswort(350), 'drei Euro fünfzig');
  assert.equal(preiswort(100), 'ein Euro');
  assert.equal(preiswort(99), 'neunundneunzig Cent');
  assert.ok(nearValues('n', 23).includes(32));
  assert.ok(nearValues('n', 13).includes(30));
});

test('heard numbers: Persian digits and spaces are fine, one wrong digit is wrong', () => {
  assert.equal(digitsOnly('۱۲ ۵۰۰'), '12500');
  const hear = q('a1.1/4/t/zahl/tausend.12500/hoeren');
  for (const a of ['12500', '12 500', '12.500', '۱۲۵۰۰']) assert.equal(gradeQuestion(hear, a).verdict, 'correct', a);
  assert.equal(gradeQuestion(hear, '125000').verdict, 'wrong');
  const price = q('a1.1/4/t/zahl/preis.350/hoeren');
  for (const a of ['3,50', '3,5', '3,50 €']) assert.equal(gradeQuestion(price, a).verdict, 'correct', a);
  assert.equal(gradeQuestion(q('a1.1/2/t/zahl/bis100.23/sprechen'), { heard: '23' }).verdict, 'correct');
});

test('sessions prefer mistakes; a test mixes all modes without speaking', () => {
  let m = emptyMemory();
  const id = 'a1.1/8/t/uhr/0325/read';
  m = recordAnswer(m, { id, lesson: 'a1.1/8', tags: ['g:uhrzeit'], verdict: 'wrong' }, 1e12);
  assert.ok(trainerSession(trainerIds('uhr', { mode: 'read' }), m, { limit: 12, now: 1e12, random: () => 0.5 }).some(x => x.id === id));
  assert.deepEqual(uhrMinuteStats(m).get(25), { right: 0, wrong: 1 });
  const t = trainerTest(ZAHL_MODES.filter(x => x.id !== 'sprechen').map(x => trainerIds('zahl', { mode: x.id })), { size: 20 });
  assert.equal(t.length, 20);
  assert.equal(new Set(t.map(x => x.id.split('/').pop())).size, 5);
});
