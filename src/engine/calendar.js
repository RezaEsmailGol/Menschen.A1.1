// Weekdays, months, seasons and times of day (Lektion 8 and 12). Ids: a1.1/<n>/t/kal/<topic>/<key>
import { base, shuffle } from './questions.js';
import { DAYTIMES, WEEKDAYS } from './time.js';

const LEVEL = 'a1.1';

export const SEASONS = [
  { id: 'fruehling', de: 'Frühling', fa: 'بهار', icon: '🌷' }, { id: 'sommer', de: 'Sommer', fa: 'تابستان', icon: '☀️' },
  { id: 'herbst', de: 'Herbst', fa: 'پاییز', icon: '🍂' }, { id: 'winter', de: 'Winter', fa: 'زمستان', icon: '❄️' },
];
const M = (de, fa, season) => ({ de, fa, season, short: de.slice(0, 3) });
export const MONTHS = [
  M('Januar', 'ژانویه', 3), M('Februar', 'فوریه', 3), M('März', 'مارس', 0), M('April', 'آوریل', 0), M('Mai', 'مه', 0), M('Juni', 'ژوئن', 1),
  M('Juli', 'ژوئیه', 1), M('August', 'اوت', 1), M('September', 'سپتامبر', 2), M('Oktober', 'اکتبر', 2), M('November', 'نوامبر', 2), M('Dezember', 'دسامبر', 3),
];

export const KAL_TOPICS = [
  { id: 'tage', icon: '📅', de: 'Wochentage', fa: 'روزهای هفته' },
  { id: 'monate', icon: '🗓️', de: 'Monate', fa: 'ماه‌ها' },
  { id: 'saison', icon: '🍂', de: 'Jahreszeiten', fa: 'فصل‌ها' },
  { id: 'tageszeit', icon: '🌅', de: 'Tageszeiten', fa: 'اوقات شبانه‌روز' },
  { id: 'wann', icon: '❓', de: 'Wann? am, im, um', fa: 'حرف اضافهٔ زمان' },
  { id: 'diktat', icon: '📝', de: 'Diktat', fa: 'املای روزها و ماه‌ها' },
];

const at = (list, i) => list[(i + list.length * 2) % list.length];
const ascii = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue');
// One clear hour for every time of day.
const HOURS = { morgen: [6, 7], vormittag: [10, 11], mittag: [12], nachmittag: [15, 16], abend: [19, 20], nacht: [1, 2, 23] };

export function calendarQuestions() {
  const out = [];
  const add = (lesson, topic, key, tags, instructionFa, make) => {
    const id = `${LEVEL}/${lesson}/t/kal/${topic}/${key}`;
    out.push([id, () => base(LEVEL, lesson, id, make(), { tags, title: KAL_TOPICS.find(t => t.id === topic).fa, instructionFa })]);
  };
  const pick = (right, others, extra) => { const options = shuffle([right, ...shuffle([...new Set(others)].filter(o => o !== right)).slice(0, 3)]); return { type: 'choice', options, answer: options.indexOf(right), ...extra }; };

  const series = [
    { topic: 'tage', lesson: 8, list: WEEKDAYS, tag: 't:wochentage', after: 'کدام روز بعد از آن می‌آید؟', before: 'کدام روز قبل از آن می‌آید؟', say: d => `am ${d.de}` },
    { topic: 'monate', lesson: 12, list: MONTHS, tag: 't:monate', after: 'کدام ماه بعد از آن می‌آید؟', before: 'کدام ماه قبل از آن می‌آید؟', say: d => `im ${d.de}` },
  ];
  for (const { topic, lesson, list, tag, after, before, say } of series) {
    const all = list.map(x => x.de), allFa = list.map(x => x.fa);
    list.forEach((d, i) => {
      const k = ascii(d.de), next = at(list, i + 1), prev = at(list, i - 1);
      add(lesson, topic, `fa-${k}`, [tag], 'معنی آن چیست؟', () => pick(d.fa, allFa, { q: d.de, tts: d.de, autoplay: true }));
      add(lesson, topic, `de-${k}`, [tag], 'به آلمانی کدام است؟', () => pick(d.de, all, { q: d.fa, tts: say(d), quiet: true }));
      add(lesson, topic, `nach-${k}`, [tag], after, () => pick(next.de, [prev.de, ...all.filter(x => x !== d.de)], { q: `${d.de} → ___`, tts: `${d.de}, ${next.de}`, quiet: true, fa: `${d.fa}، ${next.fa}` }));
      add(lesson, topic, `vor-${k}`, [tag], before, () => pick(prev.de, [next.de, ...all.filter(x => x !== d.de)], { q: `___ → ${d.de}`, tts: `${prev.de}, ${d.de}`, quiet: true, fa: `${prev.fa}، ${d.fa}` }));
      add(lesson, 'diktat', k, [tag, 's:hoeren', 's:schreiben'], 'املا: گوش کن و بنویس (با حرف بزرگ):', () => ({ type: 'write', prompt: d.fa, answers: [d.de], fa: d.fa, tts: d.de, listen: true, autoplay: true }));
    });
  }
  WEEKDAYS.forEach((d, i) => {
    const [g, m, v, u] = [-1, 1, -2, 2].map(k => at(WEEKDAYS, i + k));
    add(8, 'tage', `heute-${ascii(d.de)}`, ['t:wochentage'], 'امروز را می‌دانی؛ روزهای دیگر را بنویس:', () => ({ type: 'gap', text: `Heute ist ${d.de}. Morgen ist [${m.de}]. Gestern war [${g.de}].`, fa: `امروز ${d.fa} است. فردا ${m.fa} است. دیروز ${g.fa} بود.` }));
    add(8, 'tage', `ueber-${ascii(d.de)}`, ['t:wochentage'], 'übermorgen = پس‌فردا، vorgestern = پریروز', () => ({ type: 'gap', text: `Heute ist ${d.de}. Übermorgen ist [${u.de}]. Vorgestern war [${v.de}].`, fa: `امروز ${d.fa} است. پس‌فردا ${u.fa} است. پریروز ${v.fa} بود.` }));
  });

  MONTHS.forEach(m => {
    const s = SEASONS[m.season];
    add(12, 'saison', ascii(m.de), ['t:jahreszeiten'], 'این ماه در کدام فصل است؟', () => pick(s.de, SEASONS.map(x => x.de), { q: m.de, emoji: undefined, tts: `Der ${m.de} ist im ${s.de}.`, quiet: true, fa: `${m.fa}: ${s.fa}`, explainFa: `${m.de}: im ${s.de}` }));
  });
  SEASONS.forEach((s, i) => {
    add(12, 'saison', `bild-${s.id}`, ['t:jahreszeiten'], 'کدام فصل است؟', () => pick(`der ${s.de}`, SEASONS.map(x => `der ${x.de}`), { q: s.fa, emoji: s.icon, tts: `der ${s.de}`, quiet: true, explainFa: 'نام همهٔ فصل‌ها مذکر است: der.' }));
    add(12, 'saison', `nach-${s.id}`, ['t:jahreszeiten'], 'فصل بعدی کدام است؟', () => pick(at(SEASONS, i + 1).de, SEASONS.map(x => x.de).filter(x => x !== s.de), { q: `${s.de} → ___`, tts: `${s.de}, ${at(SEASONS, i + 1).de}`, quiet: true }));
    add(12, 'diktat', s.id, ['t:jahreszeiten', 's:hoeren', 's:schreiben'], 'املا: گوش کن و بنویس (با حرف بزرگ):', () => ({ type: 'write', prompt: s.fa, answers: [s.de], fa: s.fa, tts: s.de, listen: true, autoplay: true }));
  });
  for (let k = 0; k < 4; k++) {
    const items = MONTHS.filter((_, i) => i % 4 === k).concat(MONTHS.filter((_, i) => i % 4 === (k + 1) % 4));
    add(12, 'saison', `sort-${k}`, ['t:jahreszeiten'], 'هر ماه را در فصل خودش بگذار:', () => ({ type: 'sort', categories: SEASONS.map(s => s.de), items: items.map(m => [m.de, m.season]) }));
  }

  for (const d of DAYTIMES) {
    const others = DAYTIMES.filter(x => x !== d);
    add(8, 'tageszeit', `fa-${d.id}`, ['t:tageszeiten'], 'معنی آن چیست؟', () => pick(d.fa, others.map(x => x.fa), { q: d.de, tts: d.de, autoplay: true }));
    add(8, 'tageszeit', `de-${d.id}`, ['t:tageszeiten', 'g:praep-am-um'], 'به آلمانی کدام است؟', () => pick(d.am, others.map(x => x.am), { q: `(در) ${d.fa}`, tts: d.am, quiet: true }));
    add(8, 'tageszeit', `adv-${d.id}`, ['t:tageszeiten'], '«صبح‌ها، شب‌ها …»: قید آن کدام است؟', () => pick(d.adv, others.map(x => x.adv), { q: `${d.am} = ___`, tts: `${d.am}, ${d.adv}`, quiet: true, explainFa: `${d.adv} یعنی همیشه ${d.am}. با حرف کوچک نوشته می‌شود.` }));
    add(8, 'diktat', `tz-${d.id}`, ['t:tageszeiten', 's:hoeren', 's:schreiben'], 'املا: گوش کن و بنویس:', () => ({ type: 'write', prompt: d.fa, answers: [d.am], fa: d.fa, tts: d.am, listen: true, autoplay: true }));
    for (const h of HOURS[d.id]) add(8, 'tageszeit', `bild-${h}`, ['t:tageszeiten', 'g:praep-am-um'], `ساعت ${h}:۰۰ است. چه وقتِ روز؟`.replace(/\d+/, n => Number(n).toLocaleString('fa-IR')), () => pick(d.am, others.map(x => x.am), { q: 'Wann ist das?', visual: { kind: 'sky', hour: h }, tts: d.am, quiet: true, explainFa: d.id === 'nacht' ? 'فقط شب با in der می‌آید: in der Nacht.' : `${d.am} = ${d.fa}` }));
  }

  const WANN = [
    ...WEEKDAYS.map(d => [8, 'am', d.de, `روز هفته: am ${d.de}.`]), [8, 'am', 'Wochenende', 'am Wochenende = آخر هفته.'],
    ...DAYTIMES.map(d => [8, d.am.replace(/ \S+$/, ''), d.am.split(' ').pop(), d.id === 'nacht' ? 'استثنا: in der Nacht.' : `اوقات روز: ${d.am}.`]),
    ...['8 Uhr', 'halb neun', '19:30 Uhr', 'Viertel nach drei'].map(t => [8, 'um', t, `ساعت: um ${t}.`]),
    ...MONTHS.map(m => [12, 'im', m.de, `ماه: im ${m.de}.`]), ...SEASONS.map(s => [12, 'im', s.de, `فصل: im ${s.de}.`]),
  ];
  for (const [lesson, prep, what, explainFa] of WANN) {
    const options = ['am', 'im', 'um', 'in der'];
    add(lesson, 'wann', ascii(what).replace(/[^a-z0-9]+/g, '-'), [lesson === 12 ? 'g:praep-im' : 'g:praep-am-um'], 'حرف اضافهٔ درست کدام است؟', () => ({ type: 'choice', q: `Wann? – ___ ${what}`, options, answer: options.indexOf(prep), tts: `${prep} ${what}`, quiet: true, explainFa }));
  }
  return out;
}
