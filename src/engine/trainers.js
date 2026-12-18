// Generated practice for the big A1.1 topics of the course: Akkusativ (a1.1/6), Uhrzeit (a1.1/8),
// irregular verbs (lesson of the verb) and numbers (a1.1/2, /4, /12).
// Ids are stable, so spaced repetition and the mistake notebook work as for every other question:
//   a1.1/6/t/akk/<topic>/<key>   a1.1/8/t/uhr/<hhmm>/<mode>   a1.1/<n>/t/verb/<infinitive>/<mode>
//   a1.1/<n>/t/zahl/<set>.<number>/<mode>
import { base, PERSONS, shuffle } from './questions.js';
import { strength } from './memory.js';
import { acceptedAnswers, daytimeOf, digital, formalTime, informalTime } from './time.js';
import { calendarQuestions } from './calendar.js';
import { nearValues, zahlHint, zahlInfo, ZAHL_SETS } from './numbers.js';
import { IRREGULAR, PRAETERITUM } from '../content/a1.1/unregelmaessig.js';

const LEVEL = 'a1.1';

// ================= Akkusativ =================
const NOUNS = {
  tisch: ['der', 'Tisch', 'میز'], stuhl: ['der', 'Stuhl', 'صندلی'], schrank: ['der', 'Schrank', 'کمد'], teppich: ['der', 'Teppich', 'فرش'], lampe: ['die', 'Lampe', 'چراغ'], bett: ['das', 'Bett', 'تخت'],
  laptop: ['der', 'Laptop', 'لپ‌تاپ'], computer: ['der', 'Computer', 'کامپیوتر'], handy: ['das', 'Handy', 'موبایل'], drucker: ['der', 'Drucker', 'چاپگر'], kalender: ['der', 'Kalender', 'تقویم'],
  schluessel: ['der', 'Schlüssel', 'کلید'], schirm: ['der', 'Regenschirm', 'چتر'], brille: ['die', 'Brille', 'عینک'], tasche: ['die', 'Tasche', 'کیف'], buch: ['das', 'Buch', 'کتاب'], roman: ['der', 'Roman', 'رمان'],
  zeitung: ['die', 'Zeitung', 'روزنامه'], mail: ['die', 'E-Mail', 'ایمیل'], brief: ['der', 'Brief', 'نامه'], termin: ['der', 'Termin', 'قرار'], auto: ['das', 'Auto', 'ماشین'], bruder: ['der', 'Bruder', 'برادر'], schwester: ['die', 'Schwester', 'خواهر'],
  film: ['der', 'Film', 'فیلم'], bild: ['das', 'Bild', 'عکس'], kuchen: ['der', 'Kuchen', 'کیک'], apfel: ['der', 'Apfel', 'سیب'], suppe: ['die', 'Suppe', 'سوپ'], brot: ['das', 'Brötchen', 'نان کوچک'], salat: ['der', 'Salat', 'سالاد'], ei: ['das', 'Ei', 'تخم‌مرغ'],
  kaffee: ['der', 'Kaffee', 'قهوه'], tee: ['der', 'Tee', 'چای'], cola: ['die', 'Cola', 'کولا'], bier: ['das', 'Bier', 'آبجو'], saft: ['der', 'Saft', 'آبمیوه'],
  freund: ['der', 'Freund', 'دوست (مرد)'], freundin: ['die', 'Freundin', 'دوست (زن)'], kind: ['das', 'Kind', 'بچه'], kollege: ['der', 'Kollege', 'همکار (مرد)'], lehrerin: ['die', 'Lehrerin', 'معلم (زن)'], arzt: ['der', 'Arzt', 'پزشک'],
  zug: ['der', 'Zug', 'قطار'], bus: ['der', 'Bus', 'اتوبوس'], taxi: ['das', 'Taxi', 'تاکسی'], ubahn: ['die', 'U-Bahn', 'مترو'], koffer: ['der', 'Koffer', 'چمدان'],
};
NOUNS.kollege.akk = 'Kollegen'; // n-Deklination: den Kollegen
const MY_FA = { bruder: 'برادرم', schwester: 'خواهرم', kind: 'بچه‌ام', freund: 'دوستم', freundin: 'دوستم', kollege: 'همکارم' };

// stem: Persian present stem. opt.before: Persian word before the object (then without «را»).
// opt.my: the object is a person, so the sentence says "meinen Bruder" instead of "einen Bruder".
// opt.noDef: objects that sound wrong with "den / die / das" or a pronoun.
const V = (inf, fa, forms, stem, objs, opt = {}) => ({ inf, fa, forms: forms.split(' '), stem, objs: objs.split(' '), ...opt });
const AKK_VERBS = [
  V('brauchen', 'لازم داشتن', 'brauche brauchst braucht brauchen braucht brauchen', 'لازم دار', 'tisch stuhl lampe handy termin drucker', { noDef: ['termin'] }),
  V('suchen', 'دنبالِ چیزی گشتن', 'suche suchst sucht suchen sucht suchen', 'می‌گرد', 'schluessel brille handy kalender schirm', { before: 'دنبالِ' }),
  V('kaufen', 'خریدن', 'kaufe kaufst kauft kaufen kauft kaufen', 'می‌خر', 'laptop schrank tasche bett koffer teppich'),
  V('haben', 'داشتن', 'habe hast hat haben habt haben', 'دار', 'bruder schwester auto termin computer', { noDef: ['bruder', 'schwester', 'termin'] }),
  V('lesen', 'خواندن', 'lese liest liest lesen lest lesen', 'می‌خوان', 'roman zeitung buch brief mail'),
  V('schreiben', 'نوشتن', 'schreibe schreibst schreibt schreiben schreibt schreiben', 'می‌نویس', 'brief mail buch'),
  V('sehen', 'دیدن', 'sehe siehst sieht sehen seht sehen', 'می‌بین', 'film bild bus kind'),
  V('essen', 'خوردن', 'esse isst isst essen esst essen', 'می‌خور', 'kuchen apfel suppe brot salat ei'),
  V('trinken', 'نوشیدن', 'trinke trinkst trinkt trinken trinkt trinken', 'می‌نوش', 'kaffee tee cola bier saft'),
  V('treffen', 'ملاقات کردن', 'treffe triffst trifft treffen trefft treffen', 'ملاقات می‌کن', 'freund freundin kollege', { my: true }),
  V('besuchen', 'به دیدن کسی رفتن', 'besuche besuchst besucht besuchen besucht besuchen', 'می‌رو', 'bruder schwester kind', { my: true, before: 'به دیدنِ' }),
  V('kennen', 'شناختن', 'kenne kennst kennt kennen kennt kennen', 'می‌شناس', 'arzt lehrerin kollege'),
  V('nehmen', 'گرفتن، سوار شدن', 'nehme nimmst nimmt nehmen nehmt nehmen', 'می‌شو', 'zug ubahn taxi bus', { before: 'سوارِ' }),
];
const FA_PERSON = ['من', 'تو', 'او', 'ما', 'شما', 'آن‌ها'];
const FA_END = ['م', 'ی', 'د', 'یم', 'ید', 'ند'];
const SUBJECTS = [['Ich', 'ich', 0], ['Du', 'du', 1], ['Er', 'er', 2], ['Wir', 'wir', 3], ['Ihr', 'ihr', 4], ['Sie', 'sie', 5]];
const GENDER_FA = { der: 'مذکر', die: 'مؤنث', das: 'خنثی' };
const AKK = { der: { def: 'den', ein: 'einen', kein: 'keinen', mein: 'meinen' }, die: { def: 'die', ein: 'eine', kein: 'keine', mein: 'meine' }, das: { def: 'das', ein: 'ein', kein: 'kein', mein: 'mein' } };
const NOM = { der: { def: 'der', ein: 'ein' }, die: { def: 'die', ein: 'eine' }, das: { def: 'das', ein: 'ein' } };
const PRON = { der: 'ihn', die: 'sie', das: 'es' };
const acc = n => n.akk || n[1];

const PAIRS = AKK_VERBS.flatMap((v, vi) => v.objs.map((o, oi) => ({ v, o, n: NOUNS[o], p: (vi * 2 + oi) % 6 })));
const plain = n => n[2].replace(/ \(.*\)/, '');
const faSentence = ({ v, o, n, p }, kind) => {
  if (kind === 'kein') return undefined; // the negated Persian verb is irregular; the German is clear enough
  const definite = kind === 'def' || kind === 'mein';
  const obj = `${kind === 'mein' ? MY_FA[o] : kind === 'def' ? plain(n) : `یک ${plain(n)}`}${definite && !v.before ? ' را' : ''}`;
  return `${FA_PERSON[p]} ${v.before ? `${v.before} ` : ''}${obj} ${v.stem}${FA_END[p]}.`;
};
const why = (n, right) => n[0] === 'der'
  ? `«${n[1]}» مذکر است (der ${n[1]}) و اینجا مفعول است، پس «${right}».${n.akk ? ` خود اسم هم عوض می‌شود: ${n[1]}، ${n.akk}.` : ''}`
  : `«${n[1]}» ${GENDER_FA[n[0]]} است (${n[0]} ${n[1]}). فقط مذکر در Akkusativ عوض می‌شود، پس «${right}».`;

const PLACES = [
  ['in den', 'Park', 'der Park'], ['in den', 'Laden', 'der Laden'], ['in den', 'Iran', 'der Iran'], ['in den', 'Kurs', 'der Kurs'], ['in den', 'Supermarkt', 'der Supermarkt'],
  ['in die', 'Schule', 'die Schule'], ['in die', 'Disco', 'die Disco'], ['in die', 'Türkei', 'die Türkei'], ['in die', 'Schweiz', 'die Schweiz'], ['in die', 'Kneipe', 'die Kneipe'], ['in die', 'Stadt', 'die Stadt'],
  ['ins', 'Kino', 'das Kino'], ['ins', 'Café', 'das Café'], ['ins', 'Büro', 'das Büro'], ['ins', 'Museum', 'das Museum'], ['ins', 'Schwimmbad', 'das Schwimmbad'], ['ins', 'Theater', 'das Theater'],
  ['nach', 'Istanbul', null], ['nach', 'Deutschland', null], ['nach', 'Wien', null], ['nach', 'Österreich', null], ['nach', 'Berlin', null], ['nach', 'Hause', null],
];
const PREP = [
  ['Das Geschenk ist für', 'mein', 'der', 'Vater', 'هدیه برای پدرم است.'], ['Ich kaufe Blumen für', 'mein', 'die', 'Mutter', 'برای مادرم گل می‌خرم.'], ['Ich koche heute für', 'mein', 'das', 'Kind', 'امروز برای بچه‌ام غذا می‌پزم.'],
  ['Ich gehe nicht ohne', 'mein', 'der', 'Bruder', 'بدون برادرم نمی‌روم.'], ['Ich reise nicht ohne', 'mein', 'die', 'Schwester', 'بدون خواهرم سفر نمی‌کنم.'], ['Ich brauche ein Geschenk für', 'mein', 'der', 'Kollegen', 'برای همکارم هدیه لازم دارم.'],
  ['Hast du ein Foto für', 'mein', 'das', 'Buch', 'برای کتابم عکسی داری؟'], ['Wir gehen nicht ohne', 'dein', 'der', 'Freund', 'بدون دوستت نمی‌رویم.'], ['Das ist ein Kuchen für', 'dein', 'der', 'Geburtstag', 'این کیکی برای تولدت است.'],
  ['Ich habe eine Idee für', 'dein', 'die', 'Party', 'ایده‌ای برای مهمانی‌ات دارم.'], ['Ich arbeite nicht ohne', 'mein', 'der', 'Computer', 'بدون کامپیوترم کار نمی‌کنم.'],
];
const PEOPLE = [['ich', 'mich', 'مرا', 'من'], ['du', 'dich', 'تو را', 'تو'], ['er', 'ihn', 'او را', 'او'], ['sie', 'sie', 'او را', 'او'], ['wir', 'uns', 'ما را', 'ما'], ['ihr', 'euch', 'شما را', 'شما']];
const PRON_FRAMES = [
  ['ruf', 'Sara ruft', 'nicht an.', 'سارا به ‹› زنگ نمی‌زند.'], ['kenn', 'Paul kennt', 'gut.', 'پاول … خوب می‌شناسد.'], ['lad', 'Frau Roth lädt', 'zur Party ein.', 'خانم Roth … به مهمانی دعوت می‌کند.'],
];
const WERWEN = [
  ['___ triffst du heute? – Meinen Bruder.', 1], ['___ kommt heute zur Party? – Mein Bruder.', 0], ['___ rufst du an? – Meine Mutter.', 1], ['___ ist das? – Das ist Frau Weber.', 0],
  ['___ lädst du ein? – Alle meine Freunde.', 1], ['___ besucht dich am Sonntag? – Meine Oma.', 0], ['___ liebst du? – Dich.', 1], ['___ kocht heute? – Ich.', 0],
];

export const AKK_TOPICS = [
  { id: 'ein', icon: '1️⃣', de: 'ein → einen', fa: 'یک …: ein, eine, einen', tag: 'g:akkusativ' },
  { id: 'def', icon: '👉', de: 'der → den', fa: 'آن …: den, die, das', tag: 'g:akkusativ' },
  { id: 'kein', icon: '🚫', de: 'kein → keinen', fa: 'هیچ …: kein, keine, keinen', tag: 'g:akkusativ' },
  { id: 'satz', icon: '✍️', de: 'Verb + Objekt', fa: 'فعل را صرف کن و مفعول را Akk کن', tag: 'g:akkusativ' },
  { id: 'nomakk', icon: '⚖️', de: 'Nominativ oder Akkusativ?', fa: 'فاعل است یا مفعول؟', tag: 'g:akkusativ' },
  { id: 'pron', icon: '🙋', de: 'mich, dich, ihn …', fa: 'ضمیر مفعولی', tag: 'g:akk-pronomen' },
  { id: 'wohin', icon: '📍', de: 'Wohin? in / nach', fa: 'به کجا؟', tag: 'g:wohin' },
  { id: 'prep', icon: '🎁', de: 'für, ohne', fa: 'حرف اضافه با Akk', tag: 'g:praep-akk' },
  { id: 'order', icon: '🧩', de: 'Satzbau', fa: 'جمله بساز', tag: 'g:akkusativ' },
];

function akkQuestions() {
  const out = [];
  const topic = Object.fromEntries(AKK_TOPICS.map(t => [t.id, t]));
  const add = (t, key, item, instructionFa) => out.push([`${LEVEL}/6/t/akk/${t}/${key}`, () =>
    base(LEVEL, 6, `${LEVEL}/6/t/akk/${t}/${key}`, item, { tags: [topic[t].tag], title: 'آکوزاتیو', instructionFa })]);
  for (const x of PAIRS) {
    const { v, o, n, p } = x;
    const key = `${v.inf}-${o}`;
    const [Subj, subj] = SUBJECTS[p];
    const verb = v.forms[p];
    const speak = art => `${Subj} ${verb} ${art} ${acc(n)}.`;
    const own = v.my ? 'mein' : 'ein';
    const noDef = v.my || v.noDef?.includes(o);
    for (const kind of [own, ...(noDef ? [] : ['def']), ...(v.my ? [] : ['kein'])]) {
      const right = AKK[n[0]][kind];
      const options = kind === 'def' ? ['der', 'den', 'die', 'das'] : ['', 'e', 'en'].map(e => kind + e);
      add(kind === 'mein' ? 'ein' : kind, key, { type: 'choice', q: `${Subj} ${verb} ___ ${acc(n)}.`, options, answer: options.indexOf(right), fa: faSentence(x, kind), explainFa: why(n, right), tts: speak(right), quiet: true }, `حرف تعریف درست برای «${n[1]}»؟`);
    }
    add('satz', key, { type: 'gap', text: `${Subj} [${verb}] [${AKK[n[0]][own]}] ${acc(n)}.`, fa: faSentence(x, own), explainFa: `${subj} ${verb}. ${why(n, AKK[n[0]][own])}`, tts: speak(AKK[n[0]][own]) }, `فعل ${v.inf} (${v.fa}) را صرف کن و ${own} را در Akkusativ بنویس:`);
    if (p !== 4) add('order', key, { type: 'order', answer: `Heute ${verb} ${subj} ${AKK[n[0]][own]} ${acc(n)}.`, prompt: faSentence(x, own).replace(/^\S+/, m => `امروز ${m}`), explainFa: 'زمان در جای اول، فعل در جای دوم، بعد فاعل، بعد مفعول.', tts: `Heute ${verb} ${subj} ${AKK[n[0]][own]} ${acc(n)}.` }, 'جمله را با Heute شروع کن:');
  }
  for (const [key, n] of Object.entries(NOUNS)) {
    if (key === 'termin') continue; // a date cannot be seen
    const a = AKK[n[0]], b = NOM[n[0]];
    add('nomakk', key, { type: 'gap', text: `[${b.def === 'der' ? 'Der' : b.def === 'die' ? 'Die' : 'Das'}] ${n[1]} ist hier. Siehst du [${a.def}] ${acc(n)}?`, fa: `${plain(n)} اینجاست. ${plain(n)} را می‌بینی؟`, explainFa: `اول فاعل (Nominativ): ${b.def} ${n[1]}. بعد مفعولِ sehen (Akkusativ): ${a.def} ${acc(n)}.` }, 'حرف تعریف معین را در هر دو جا بنویس:');
  }
  for (const x of PAIRS.filter(({ v, o }, i) => i % 2 === 0 && !v.my && !v.noDef?.includes(o))) {
    const { v, o, n, p } = x;
    const [Subj] = SUBJECTS[p];
    add('pron', `${v.inf}-${o}`, { type: 'gap', text: `${Subj} ${v.forms[p]} ${AKK[n[0]].def} ${acc(n)}. → ${Subj} ${v.forms[p]} [${PRON[n[0]]}].`, fa: faSentence(x, 'def'), explainFa: `${n[0]} ${n[1]}، در Akkusativ: ${AKK[n[0]].def} ${acc(n)}، و ضمیر آن: ${PRON[n[0]]}.` }, 'به‌جای اسم، ضمیر بنویس:');
  }
  for (const [id, before, after, hint] of PRON_FRAMES) for (const [nom, right, fa, who] of PEOPLE) {
    const options = [...new Set([nom, right, ...(nom === 'sie' ? ['ihn'] : []), nom === 'ihr' ? 'euer' : nom === 'sie' ? 'ihr' : nom === 'wir' ? 'unser' : nom === 'er' ? 'sein' : nom === 'ich' ? 'mein' : 'dein'])];
    add('pron', `${id}-${nom}`, { type: 'choice', q: `${before} ___ ${after}`, options, answer: options.indexOf(right), fa: hint.replace('…', fa).replace('‹›', who), explainFa: `${nom} → ${right} (Akkusativ)`, tts: `${before} ${right} ${after}`, quiet: true }, `ضمیر «${nom}» را در حالت مفعولی انتخاب کن (${fa}):`);
  }
  WERWEN.forEach(([q, answer], i) => add('nomakk', `werwen-${i}`, { type: 'choice', q, options: ['Wer', 'Wen'], answer, explainFa: answer ? 'جواب مفعول است (چه کسی را؟): Wen.' : 'جواب فاعل است (چه کسی؟): Wer.', tts: q.replace('___', answer ? 'Wen' : 'Wer'), quiet: true }, 'Wer یا Wen؟'));
  for (const [right, place, full] of PLACES) {
    const options = ['in den', 'in die', 'ins', 'nach'];
    add('wohin', place.toLowerCase().replace(/ü/g, 'ue').replace(/ö/g, 'oe').replace(/é/g, 'e'), { type: 'choice', q: `Wohin gehst du? – Ich gehe ___ ${place}.`.replace(/gehst|gehe/g, m => (right === 'nach' && place !== 'Hause') || ['Türkei', 'Schweiz', 'Iran'].includes(place) ? { gehst: 'reist', gehe: 'reise' }[m] : m),
      options, answer: options.indexOf(right), tts: `${right} ${place}`, quiet: true,
      explainFa: place === 'Hause' ? 'عبارت ثابت: nach Hause.' : right === 'nach' ? 'شهر و کشور بدون حرف تعریف: nach.' : `${full}: ${right} ${place}${right === 'ins' ? ' (in das = ins)' : ''}.` }, 'به کجا؟ حرف اضافهٔ درست را انتخاب کن:');
  }
  PREP.forEach(([before, poss, g, noun, fa], i) => {
    const right = AKK[g].mein.replace('m', poss === 'dein' ? 'd' : 'm');
    const end = before.startsWith('Hast') ? '?' : '.';
    add('prep', String(i), { type: 'gap', text: `${before} [${right}] ${noun}${end}`, fa, explainFa: `بعد از für و ohne همیشه Akkusativ می‌آید: ${right} ${noun}.`, tts: `${before} ${right} ${noun}${end}` }, `«${poss}» را در شکل درست بنویس:`);
  });
  return out;
}

// ================= Uhrzeit =================
export const UHR_MODES = [
  { id: 'read', icon: '👀', de: 'Uhr lesen', fa: 'ساعت را بخوان (چهارگزینه‌ای)' },
  { id: 'set', icon: '🕰️', de: 'Zeiger stellen', fa: 'عقربه‌ها را بچین' },
  { id: 'hear', icon: '👂', de: 'Hören und stellen', fa: 'بشنو و عقربه‌ها را بچین' },
  { id: 'write', icon: '✍️', de: 'Uhrzeit schreiben', fa: 'ساعت را بنویس' },
  { id: 'formal', icon: '📻', de: 'offiziell', fa: 'ساعت رسمی را بنویس' },
  { id: 'match24', icon: '🔄', de: 'offiziell → Gespräch', fa: 'رسمی به محاوره‌ای' },
];
const pad = n => String(n).padStart(2, '0');

function uhrWhy(h, m) {
  const t = `${digital(h, m)}: ${informalTime(h, m)[0]}.`;
  if (m === 0) return `ساعت کامل. ${t}`;
  if (m < 25) return `${m} دقیقه گذشته، پس nach و همان ساعت. ${t}`;
  if (m === 25) return `۵ دقیقه مانده به نیم؛ نیم با ساعت بعدی گفته می‌شود. ${t}`;
  if (m === 30) return `halb یعنی نیم ساعت مانده به ساعت بعدی. ${t}`;
  if (m === 35) return `۵ دقیقه بعد از نیم؛ نیم با ساعت بعدی گفته می‌شود. ${t}`;
  return `${60 - m} دقیقه مانده به ساعت بعدی، پس vor. ${t}`;
}

/** Typical mistakes: wrong hour after halb/vor, vor and nach swapped. */
function timeOptions(h, m) {
  const right = informalTime(h, m)[0];
  const swap = right.includes('nach') ? right.replace('nach', 'vor') : right.includes('vor') ? right.replace('vor', 'nach') : informalTime(h, (m + 30) % 60)[0];
  const list = [right, informalTime((h + 11) % 12 || 12, m)[0], swap, informalTime((h % 12) + 1, m)[0], informalTime(h, (60 - m) % 60)[0]];
  return [...new Set(list)].slice(0, 4);
}

function uhrQuestions() {
  const out = [];
  const add = (h, m, mode, make) => { const id = `${LEVEL}/8/t/uhr/${pad(h)}${pad(m)}/${mode}`; out.push([id, () => { const { item, fa } = make(); return base(LEVEL, 8, id, item, { tags: ['g:uhrzeit', ...(mode === 'hear' ? ['s:hoeren'] : [])], title: 'ساعت', instructionFa: fa }); }]); };
  for (let h = 1; h <= 12; h++) for (let m = 0; m < 60; m += 5) {
    const [main] = informalTime(h, m);
    const visual = { kind: 'clock', h, m };
    add(h, m, 'read', () => { const options = shuffle(timeOptions(h, m)); return { item: { type: 'choice', q: 'Wie spät ist es?', options, answer: options.indexOf(main), visual, explainFa: uhrWhy(h, m), tts: `Es ist ${main}.`, quiet: true }, fa: 'ساعت چند است؟' }; });
    add(h, m, 'write', () => ({ item: { type: 'write', prompt: 'Es ist …', answers: writeAnswers(h, m), visual, explainFa: uhrWhy(h, m), tts: `Es ist ${main}.` }, fa: 'ساعت را به شکل محاوره‌ای بنویس:' }));
    add(h, m, 'set', () => ({ item: { type: 'setclock', h, m, prompt: `Es ist ${main}.`, explainFa: uhrWhy(h, m), tts: `Es ist ${main}.` }, fa: 'عقربه‌ها را روی این ساعت بگذار:' }));
    add(h, m, 'hear', () => ({ item: { type: 'setclock', h, m, prompt: `Es ist ${main}.`, listen: true, explainFa: uhrWhy(h, m), tts: `Es ist ${main}.` }, fa: 'گوش کن و عقربه‌ها را تنظیم کن:' }));
  }
  for (let h = 13; h <= 23; h++) for (let m = 0; m < 60; m += 5) {
    const formal = formalTime(h, m);
    add(h, m, 'formal', () => ({ item: { type: 'write', prompt: digital(h, m), answers: acceptedAnswers([formal]), explainFa: `رسمی: اول ساعت، بعد Uhr، بعد دقیقه. ${digital(h, m)}: ${formal}.`, tts: `Es ist ${formal}.` }, fa: 'ساعت رسمی را با حروف بنویس (مثل رادیو و ایستگاه):' }));
    add(h, m, 'match24', () => { const options = shuffle(timeOptions(h, m)); const [main] = informalTime(h, m); return { item: { type: 'choice', q: `${formal}`, options, answer: options.indexOf(main), explainFa: `${digital(h, m)} در گفت‌وگو ساعت ${h - 12} است. ${uhrWhy(h, m)}`, tts: `Es ist ${main} ${daytimeOf(h).am}.`, quiet: true }, fa: 'در گفت‌وگو چه می‌گوییم؟' }; });
  }
  return out;
}

/** The teacher also wrote "fünf nach vier Uhr"; that form is accepted too. */
function writeAnswers(h, m) {
  const forms = informalTime(h, m);
  return acceptedAnswers([...forms, ...(m ? forms.map(f => `${f} Uhr`) : [])]);
}

/** Accuracy per minute position (0, 5, … 55), so the weak forms can be practised first. */
export function uhrMinuteStats(mem) {
  const stats = new Map(Array.from({ length: 12 }, (_, i) => [i * 5, { right: 0, wrong: 0 }]));
  for (const [id, it] of Object.entries(mem.items)) {
    const m = /\/t\/uhr\/\d\d(\d\d)\//.exec(id);
    if (!m) continue;
    const s = stats.get(Number(m[1]));
    if (s) { s.right += it.right; s.wrong += it.wrong; }
  }
  return stats;
}

// ================= unregelmäßige Verben =================
export const VERB_MODES = [
  { id: 'wahl', icon: '🔀', de: 'richtige Form', fa: 'شکل درست را انتخاب کن' },
  { id: 'form', icon: '✍️', de: 'Form schreiben', fa: 'شکل فعل را بنویس' },
  { id: 'tabelle', icon: '📋', de: 'ganze Tabelle', fa: 'جدول کامل صرف' },
  { id: 'satz', icon: '💬', de: 'im Satz', fa: 'فعل در جملهٔ استاد و کتاب' },
  { id: 'perfekt', icon: '⏮️', de: 'Perfekt', fa: 'گذشته: hat / ist + Partizip' },
  { id: 'praet', icon: '🕰️', de: 'war, hatte', fa: 'ماضی سادهٔ sein و haben' },
];

/** What a learner would say if the verb were regular. */
export function regularForm(inf, p, prefix) {
  const stem = (prefix ? inf.slice(prefix.length) : inf).replace(/e?n$/, '');
  const end = ['e', /[sßz]$/.test(stem) ? 't' : 'st', 't', 'en', 't', 'en'][p];
  return `${stem}${end}${prefix ? ` ${prefix}` : ''}`;
}

const tagsOf = v => ['g:verb-unregelmaessig', ...(['können'].includes(v.inf) ? ['g:modalverb-koennen'] : ['wollen'].includes(v.inf) ? ['g:modalverb-wollen'] : ['mögen', 'möchten'].includes(v.inf) ? ['g:moegen-moechte'] : /^e-|^a-/.test(v.group) ? ['g:verb-vokalwechsel'] : [])];

function verbQuestions() {
  const out = [];
  const add = (v, mode, item, instructionFa, tags) => { const id = `${LEVEL}/${v.lesson}/t/verb/${v.inf}/${mode}`; out.push([id, () => base(LEVEL, v.lesson, id, item, { tags: tags || tagsOf(v), title: `${v.inf} (${v.fa})`, instructionFa })]); };
  for (const v of IRREGULAR) {
    if (v.praesens) {
      const prefix = v.praesens[0].split(' ')[1];
      PERSONS.forEach((person, p) => {
        const form = v.praesens[p];
        const explainFa = `${person} ${form}. ${v.inf}: ${v.praesens.slice(0, 3).join('، ')}`;
        add(v, `form-${p}`, { type: 'gap', text: `${person} [${form}]`, explainFa, tts: `${person.split('/')[0]} ${form}` }, `فعل ${v.inf} (${v.fa}) را صرف کن:`);
        const options = [...new Set([form, regularForm(v.inf, p, prefix), ...[1, 2, 4, 0, 3].map(k => v.praesens[k])])].slice(0, 4).sort();
        if (p !== 3 && p !== 5) add(v, `wahl-${p}`, { type: 'choice', q: `${person} ___`, options, answer: options.indexOf(form), explainFa, tts: `${person.split('/')[0]} ${form}`, quiet: true }, `شکل درستِ ${v.inf} (${v.fa}) کدام است؟`);
      });
      add(v, 'tabelle', { type: 'gap', layout: 'lines', text: PERSONS.map((person, p) => `${person} [${v.praesens[p]}]`).join('\n'), explainFa: `${v.inf}: ${v.praesens.join('، ')}` }, `همهٔ شکل‌های ${v.inf} (${v.fa}) را بنویس:`);
      add(v, 'satz', { type: 'gap', text: v.sentence, fa: v.sentenceFa, explainFa: `${PERSONS[v.person]} ${v.praesens[v.person]} (${v.inf})`, tts: v.sentence.replace(/[[\]]/g, '') }, `جای خالی را با ${v.inf} (${v.fa}) پر کن:`);
    }
    if (v.perfekt) {
      const [aux, part] = v.perfekt.split(' ');
      add(v, 'perfekt', { type: 'gap', text: `er [${aux}] … [${part}]`, explainFa: `${v.inf}: ${v.perfekt}.${aux === 'ist' ? ' فعل حرکت یا تغییر حالت: sein.' : ''}`, tts: v.perfekt }, `${v.inf} (${v.fa}) را در Perfekt بنویس (hat یا ist + Partizip):`, [aux === 'ist' ? 'g:perfekt-sein' : 'g:perfekt-haben', 'g:verb-unregelmaessig']);
    }
  }
  for (const [inf, forms] of Object.entries(PRAETERITUM)) {
    const v = { inf, lesson: 12, fa: inf === 'sein' ? 'بودن' : 'داشتن' };
    const tags = ['g:praeteritum'];
    PERSONS.forEach((person, p) => add(v, `praet-${p}`, { type: 'gap', text: `gestern: ${person} [${forms[p]}]`, explainFa: `${inf} در گذشته: ${forms.join('، ')}`, tts: `${person.split('/')[0]} ${forms[p]}` }, `${inf} (${v.fa}) را در Präteritum بنویس:`, tags));
    add(v, 'praet-tabelle', { type: 'gap', layout: 'lines', text: PERSONS.map((person, p) => `${person} [${forms[p]}]`).join('\n'), explainFa: `${inf}: ${forms.join('، ')}` }, `همهٔ شکل‌های ${inf} (${v.fa}) را در Präteritum بنویس:`, tags);
  }
  return out;
}

// ================= Zahlen =================
function zahlQuestions() {
  const out = [];
  for (const set of ZAHL_SETS) for (const n of set.list) {
    const { show, word, forms, digits } = zahlInfo(set.kind, n);
    const explainFa = [`${show} = ${word}.`, zahlHint(set.kind, n)].filter(Boolean).join(' ');
    const near = () => [...new Set(nearValues(set.kind, n))].slice(0, 3);
    const add = (mode, make, instructionFa, tags = []) => {
      const id = `${LEVEL}/${set.lesson}/t/zahl/${set.id}.${n}/${mode}`;
      out.push([id, () => base(LEVEL, set.lesson, id, { explainFa, tts: word, ...make() }, { tags: ['t:zahlen', ...(set.kind === 'p' ? ['t:preise'] : []), ...tags], title: `اعداد: ${set.fa}`, instructionFa })]);
    };
    add('wort', () => { const options = shuffle([word, ...near().map(x => zahlInfo(set.kind, x).word)]); return { type: 'choice', q: show, options, answer: options.indexOf(word), quiet: true }; }, 'این عدد را چطور می‌خوانیم؟');
    add('ziffer', () => { const options = shuffle([show, ...near().map(x => zahlInfo(set.kind, x).show)]); return { type: 'choice', q: word, options, answer: options.indexOf(show), quiet: true }; }, 'کلمه را بخوان. کدام عدد است؟', ['s:lesen']);
    add('hoeren', () => ({ type: 'write', prompt: show, answers: digits, digits: true, listen: true, autoplay: true }), 'گوش کن و عدد را با رقم بنویس:', ['s:hoeren']);
    add('schreiben', () => ({ type: 'write', prompt: show, answers: forms }), 'عدد را با حروف آلمانی بنویس:', ['s:schreiben']);
    add('diktat', () => ({ type: 'write', prompt: show, answers: forms, listen: true, autoplay: true }), 'املا: گوش کن و با حروف بنویس:', ['s:hoeren', 's:schreiben']);
    add('sprechen', () => ({ type: 'speak', text: word, show, also: digits }), 'عدد را بلند بخوان:', ['s:sprechen']);
  }
  return out;
}

// ================= access =================
let cache = null;
export function trainerFactories(levelId) {
  if (levelId !== LEVEL) return new Map();
  cache ||= new Map([...akkQuestions(), ...uhrQuestions(), ...verbQuestions(), ...zahlQuestions(), ...calendarQuestions()]);
  return cache;
}

/**
 * Ids of one trainer, filtered: trainerIds('akk' or 'kal', { topic }), trainerIds('uhr', { mode }),
 * trainerIds('verb', { mode, infs }), trainerIds('zahl', { mode, sets }).
 */
export function trainerIds(kind, { topic, mode, infs, sets } = {}) {
  return [...trainerFactories(LEVEL).keys()].filter(id => {
    const [, , , k, a, b] = id.split('/');
    if (k !== kind) return false;
    if (kind === 'akk' || kind === 'kal') return !topic || a === topic;
    if (kind === 'uhr') return !mode || b === mode;
    if (kind === 'zahl') return (!mode || b === mode) && (!sets || sets.includes(a.split('.')[0]));
    const modeOk = !mode || b === mode || b.startsWith(`${mode}-`);
    return modeOk && (!infs || infs.includes(a));
  });
}

/**
 * A test: the same number of random questions from every mode, without speaking.
 * `parts` = lists of ids, one per mode.
 */
export function trainerTest(parts, { size = 20, random = Math.random } = {}) {
  const f = trainerFactories(LEVEL);
  const lists = parts.map(p => p.filter(id => !id.endsWith('/sprechen'))).filter(p => p.length).map(p => shuffle(p, random));
  const ids = [];
  for (let i = 0; ids.length < size && lists.some(l => l[i]); i++) for (const l of lists) if (l[i] && ids.length < size) ids.push(l[i]);
  return shuffle(ids, random).map(id => f.get(id)());
}

/** Weak and unseen questions first, with some chance so that sessions differ. */
export function trainerSession(ids, mem, { limit = 12, now = Date.now(), random = Math.random } = {}) {
  const minutes = uhrMinuteStats(mem);
  const score = id => {
    const it = mem.items[id];
    const m = /\/t\/uhr\/\d\d(\d\d)\//.exec(id);
    const s = m && minutes.get(Number(m[1]));
    const known = s ? (s.right + 1) / (s.right + s.wrong + 2) : 0.5;
    return (it ? (it.open ? -0.6 : it.due <= now ? 0.2 : strength(it) + 0.5) : 0.25) + known * 0.5 + random() * 0.6;
  };
  const f = trainerFactories(LEVEL);
  const picked = ids.map(id => [id, score(id)]).sort((a, b) => a[1] - b[1]).slice(0, limit).map(([id]) => id);
  return shuffle(picked, random).map(id => f.get(id)());
}
