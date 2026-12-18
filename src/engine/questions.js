// Turns lesson content into playable questions with stable memory ids.
//   vocab:     <level>/<lesson>/v/<wordId>/<facet>
//   exercise:  <level>/<lesson>/x/<exerciseId>/<index>
//   drill:     <level>/<lesson>/g/<grammarId>/<index>
//   verb:      <level>/<lesson>/c/<infinitive>/<person>
import { parseGaps } from '../content/schema.js';
import { EMOJI, emojiOf, lookAlike } from '../content/emoji.js';

export const PERSONS = ['ich', 'du', 'er/sie/es', 'wir', 'ihr', 'sie/Sie'];
export const VOCAB_FACETS = ['meaning', 'recall', 'article', 'plural', 'listen'];
// Word games: they train the same word but do not count for lesson progress.
export const EXTRA_FACETS = ['picture', 'pick', 'hear', 'spell', 'satz', 'diktat', 'lesen', 'sprechen'];

export function lessonKey(levelId, lesson) { return `${levelId}/${typeof lesson === 'object' ? lesson.id : lesson}`; }

export function shuffle(list, random = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function withArticle(w) { return w.type === 'noun' && w.article ? `${w.article} ${w.de}` : w.de; }

function promptText(item) {
  switch (item.type) {
    case 'gap': return item.text.replace(/\[[^\]]+\]/g, '___');
    case 'choice': return item.q;
    case 'order': return (item.words || item.answer.split(' ')).join(' / ');
    case 'match': return item.pairs.map(p => p[0]).join(' · ');
    case 'tf': return item.statement;
    case 'sort': return item.items.map(i => i[0]).join(' · ');
    case 'write': return item.prompt;
    case 'speak': return item.show || item.text;
    case 'tiles': return item.prompt;
    case 'setclock': return item.prompt;
    default: return '';
  }
}

/** German text that is read aloud as soon as the question appears: wherever a play button is shown. Never an answer. */
export function openingSpeech(item) {
  if (item.listen || item.autoplay) return item.tts || '';
  if (item.type === 'choice') return item.quiet ? '' : item.tts || '';
  if (item.type === 'setclock') return item.tts || '';
  if (item.type === 'speak') return item.show ? '' : item.text;
  return '';
}

export function base(levelId, lesson, id, item, extra) {
  return {
    id, lesson: lessonKey(levelId, lesson), type: item.type, item,
    tags: [...new Set([...(extra.tags || []), ...(item.tags || [])])],
    title: extra.title, instruction: extra.instruction, instructionFa: extra.instructionFa,
    audio: extra.audio, fa: item.fa, explainFa: item.explainFa, prompt: promptText(item),
  };
}

export function exerciseQuestions(levelId, lesson, ex) {
  const skill = ex.audio ? ['s:hoeren'] : [];
  return ex.items.map((item, i) => base(levelId, lesson, `${lessonKey(levelId, lesson)}/x/${ex.id}/${i}`, item, {
    tags: [...skill, ...(ex.tags || []), ...(item.type === 'speak' ? ['s:sprechen'] : item.type === 'write' ? ['s:schreiben'] : [])],
    title: `${ex.book} ${ex.ref} · ص ${ex.page}`, instruction: ex.instruction, instructionFa: ex.instructionFa, audio: ex.audio,
  }));
}

export function drillQuestions(levelId, lesson, g) {
  return g.drills.map((item, i) => base(levelId, lesson, `${lessonKey(levelId, lesson)}/g/${g.id}/${i}`, item, {
    tags: [g.tag], title: g.titleFa, instruction: g.title,
  }));
}

function conjTag(lesson) {
  const t = lesson.grammar?.map(g => g.tag).find(t => /konj|vokalwechsel|koennen|moegen|trennbar/.test(t));
  return t || 'g:verb-konj-pl';
}

export function conjugationQuestions(levelId, lesson, verb) {
  const key = lessonKey(levelId, lesson);
  return PERSONS.map((person, p) => {
    const form = verb.praesens[p];
    // Separable verbs: "steige ein" → "ich [steige] ... [ein]" is awkward; ask for the whole form.
    const item = { type: 'gap', text: `${person} [${form}]`, fa: `${verb.inf} — ${verb.fa}`,
      explainFa: `صرف «${verb.inf}» برای «${person}»: ${person} ${form}` };
    return base(levelId, lesson, `${key}/c/${verb.inf}/${p}`, item, {
      tags: [conjTag(lesson)], title: `صرف فعل · ${verb.inf}`, instruction: `Konjugieren Sie: ${verb.inf}`,
      instructionFa: `فعل «${verb.inf}» (${verb.fa}) را صرف کنید.`,
    });
  });
}

const ARTICLE_FA = { der: 'مذکر', das: 'خنثی', die: 'مؤنث' };

/** "(ein)hundert" may be written as "hundert" or "einhundert", "Ich heiße … / Ich bin …" as either of the two. */
function variants(text) {
  if (text.includes(' / ')) return [text, ...text.split(' / ').filter(x => /\p{L}/u.test(x))];
  if (!/\(\p{L}+\)\p{L}/u.test(text)) return [text];
  return [text.replace(/\((\p{L}+)\)/gu, '$1'), text.replace(/\(\p{L}+\)/gu, '')];
}

/** One vocab question. `pool` = words used for distractors (same level). */
export function vocabQuestion(levelId, lesson, w, facet, pool = lesson.vocab, random = Math.random) {
  const key = lessonKey(levelId, lesson);
  const id = `${key}/v/${w.id}/${facet}`;
  const title = 'واژگان';
  // Distractors: same lesson and same word type first, then earlier material — never later lessons.
  const differs = x => x.id !== w.id && x.fa !== w.fa;
  const local = lesson.vocab.filter(differs);
  const earlier = pool.filter(differs);
  const pick = n => {
    for (const list of [local.filter(x => x.type === w.type), earlier.filter(x => x.type === w.type), local, earlier]) {
      if (list.length >= n) return shuffle(list, random).slice(0, n);
    }
    return shuffle(earlier, random).slice(0, n);
  };
  switch (facet) {
    case 'meaning': {
      const opts = shuffle([w.fa, ...pick(3).map(x => x.fa)].filter((v, i, a) => a.indexOf(v) === i), random);
      return base(levelId, lesson, id, { type: 'choice', q: withArticle(w), options: opts, answer: opts.indexOf(w.fa), tts: withArticle(w), autoplay: true },
        { tags: ['s:wortschatz'], title, instructionFa: 'معنی این واژه چیست؟' });
    }
    case 'recall': {
      const answers = variants(withArticle(w));
      const explainFa = w.type === 'noun' && w.article ? `اسم را همیشه با حرف تعریف یاد بگیر: «${withArticle(w)}» (${ARTICLE_FA[w.article]}).` : undefined;
      return base(levelId, lesson, id, { type: 'write', prompt: w.fa, answers, explainFa, tts: withArticle(w), emoji: emojiOf(w) },
        { tags: ['s:wortschatz', ...(w.type === 'noun' && w.article ? ['g:artikel-definit'] : [])], title, instructionFa: w.type === 'noun' && w.article ? 'به آلمانی بنویس (با حرف تعریف):' : 'به آلمانی بنویس:' });
    }
    case 'article': {
      const options = ['der', 'das', 'die'];
      return base(levelId, lesson, id, { type: 'choice', q: w.de, options, answer: options.indexOf(w.article), fa: w.fa, tts: withArticle(w), quiet: true, emoji: emojiOf(w),
        explainFa: `«${w.de}» ${ARTICLE_FA[w.article]} است: ${withArticle(w)}` }, { tags: ['s:wortschatz', 'g:artikel-definit'], title, instructionFa: 'حرف تعریف درست را انتخاب کن:' });
    }
    case 'plural':
      return base(levelId, lesson, id, { type: 'write', exact: true, prompt: withArticle(w), answers: [w.plural], fa: w.fa, tts: w.plural,
        explainFa: `جمع «${withArticle(w)}» می‌شود «${w.plural}». حرف تعریف همهٔ اسم‌های جمع «die» است.` }, { tags: ['s:wortschatz', 'g:plural'], title, instructionFa: 'شکل جمع را بنویس (با die):' });
    case 'listen':
      return base(levelId, lesson, id, { type: 'write', prompt: w.fa, autoplay: true, answers: variants(withArticle(w)), fa: w.fa, tts: withArticle(w), listen: true },
        { tags: ['s:wortschatz', 's:hoeren'], title, instructionFa: 'املا: گوش کن و بنویس:' });
    case 'picture': {
      const own = emojiOf(w);
      const rest = [...pool.filter(x => x.type === w.type).map(emojiOf), ...shuffle(Object.values(EMOJI), random)].filter(e => e && e !== own && !lookAlike(e, own));
      const near = shuffle([...new Set(rest.slice(0, 24))], random).slice(0, 3);
      const options = shuffle([own, ...near], random);
      return base(levelId, lesson, id, { type: 'choice', q: withArticle(w), options, answer: options.indexOf(own), cards: true, tts: withArticle(w), autoplay: true, fa: w.fa },
        { tags: ['s:wortschatz'], title, instructionFa: 'کدام تصویر است؟' });
    }
    case 'pick': {
      const opts = shuffle([withArticle(w), ...pick(3).map(withArticle)].filter((v, i, a) => a.indexOf(v) === i), random);
      return base(levelId, lesson, id, { type: 'choice', q: w.fa, options: opts, answer: opts.indexOf(withArticle(w)), tts: withArticle(w), quiet: true, emoji: emojiOf(w) },
        { tags: ['s:wortschatz'], title, instructionFa: 'کدام واژهٔ آلمانی است؟' });
    }
    case 'hear': {
      const opts = shuffle([w.fa, ...pick(3).map(x => x.fa)].filter((v, i, a) => a.indexOf(v) === i), random);
      return base(levelId, lesson, id, { type: 'choice', q: withArticle(w), options: opts, answer: opts.indexOf(w.fa), tts: withArticle(w), autoplay: true, listen: true },
        { tags: ['s:wortschatz', 's:hoeren'], title, instructionFa: 'گوش کن. معنی آن چیست؟' });
    }
    case 'spell': {
      const tiles = spellTiles(w.de);
      return base(levelId, lesson, id, { type: 'tiles', prompt: w.fa, tiles, sep: w.de.includes(' ') ? ' ' : '', answer: w.de, lead: w.type === 'noun' && w.article ? w.article : undefined, tts: withArticle(w), emoji: emojiOf(w) },
        { tags: ['s:wortschatz', 's:schreiben'], title, instructionFa: w.de.includes(' ') ? 'عبارت را بساز:' : 'واژه را بساز:' });
    }
    case 'satz':
      return base(levelId, lesson, id, { type: 'order', answer: w.example.de, prompt: w.example.fa, fa: w.example.fa, tts: w.example.de },
        { tags: ['s:wortschatz'], title, instructionFa: 'جمله را به آلمانی بساز:' });
    case 'diktat':
      return base(levelId, lesson, id, { type: 'write', prompt: w.example.fa, answers: [w.example.de], fa: w.example.fa, tts: w.example.de, listen: true, autoplay: true },
        { tags: ['s:hoeren', 's:schreiben'], title, instructionFa: 'املا: جمله را گوش کن و بنویس:' });
    case 'lesen':
      return base(levelId, lesson, id, { type: 'speak', text: w.example?.de || withArticle(w), fa: w.example?.fa || w.fa },
        { tags: ['s:lesen', 's:sprechen'], title, instructionFa: 'بلند بخوان:' });
    case 'sprechen':
      return base(levelId, lesson, id, { type: 'speak', text: withArticle(w), show: w.fa, word: true, fa: w.fa, tts: withArticle(w), emoji: emojiOf(w) },
        { tags: ['s:wortschatz', 's:sprechen'], title, instructionFa: 'به آلمانی چه می‌شود؟ بلند بگو:' });
    default: throw new Error(`unknown facet ${facet}`);
  }
}

export function phraseQuestions(levelId, lesson) {
  return (lesson.phrases || []).map((p, i) => base(levelId, lesson, `${lessonKey(levelId, lesson)}/p/${i}`, { type: 'speak', text: p.de, fa: p.fa }, {
    tags: ['s:sprechen'], title: `Kommunikation · ${p.group}`, instructionFa: 'جمله را گوش کن و بلند تکرار کن.',
  }));
}

export function facetsFor(w) {
  const f = ['meaning', 'recall'];
  if (w.type === 'noun' && w.article) f.push('article');
  if (w.type === 'noun' && w.plural) f.push('plural');
  if (w.de.length <= 30) f.push('listen');
  return f;
}

/** Letters for short words, small groups of letters for long ones, words for phrases. Null = not suited. */
export function spellTiles(de) {
  const words = de.split(' ');
  if (words.length > 1) return words.length <= 7 && /^[\p{L} ,.!?'’-]+$/u.test(de) && words.every(Boolean) ? words : null;
  if (!/^[\p{L}-]{3,24}$/u.test(de)) return null;
  if (de.length <= 9) return [...de];
  const size = de.length <= 16 ? 2 : 3;
  return de.match(new RegExp(`.{1,${size}}`, 'gu'));
}

export function extraFacetsFor(w) {
  const f = ['pick', 'hear'];
  if (emojiOf(w)) f.unshift('picture');
  if (spellTiles(w.de)) f.push('spell');
  const n = w.example?.de.split(' ').length;
  if (n >= 3 && n <= 9) f.push('satz', 'diktat');
  if (!/…|\/|\(/.test(w.de)) f.push('lesen', 'sprechen');
  return f;
}

/** Every question of a lesson by id (vocab questions are built lazily). */
export function lessonQuestionFactories(levelId, lesson, pool) {
  const map = new Map();
  for (const ex of lesson.exercises || []) for (const q of exerciseQuestions(levelId, lesson, ex)) map.set(q.id, () => q);
  for (const g of lesson.grammar || []) for (const q of drillQuestions(levelId, lesson, g)) map.set(q.id, () => q);
  for (const q of phraseQuestions(levelId, lesson)) map.set(q.id, () => q);
  for (const v of lesson.verbs || []) for (const q of conjugationQuestions(levelId, lesson, v)) map.set(q.id, () => q);
  for (const w of lesson.vocab || []) for (const f of [...facetsFor(w), ...extraFacetsFor(w)]) map.set(`${lessonKey(levelId, lesson)}/v/${w.id}/${f}`, () => vocabQuestion(levelId, lesson, w, f, pool));
  return map;
}

export function gapParts(item) { return parseGaps(item.text); }
