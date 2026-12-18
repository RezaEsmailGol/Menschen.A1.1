// Runtime validator for lesson content. See SCHEMA.md for the authoring guide.
import { isKnownTag } from './tags.js';

export const ITEM_TYPES = ['gap', 'choice', 'order', 'match', 'tf', 'sort', 'write', 'speak', 'tiles', 'setclock'];
export const VOCAB_TYPES = ['noun', 'verb', 'adj', 'adv', 'phrase', 'other'];
export const ARTICLES = ['der', 'das', 'die'];

/** Split "Woher komm[st] du?" into text and gap segments. Alternatives: [a|b]. */
export function parseGaps(text) {
  const parts = [];
  const re = /\[([^\]]+)\]/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index) });
    parts.push({ gap: m[1].split('|').map(s => s.trim()) });
    last = re.lastIndex;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

const isStr = v => typeof v === 'string' && v.trim().length > 0;
const isId = v => typeof v === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(v);

function checkTags(tags, where, errors) {
  if (tags === undefined) return;
  if (!Array.isArray(tags)) { errors.push(`${where}: tags must be an array`); return; }
  for (const t of tags) if (!isKnownTag(t)) errors.push(`${where}: unknown tag "${t}"`);
}

export function validateItem(item, where, errors) {
  if (!item || typeof item !== 'object') { errors.push(`${where}: item must be an object`); return; }
  if (!ITEM_TYPES.includes(item.type)) { errors.push(`${where}: unknown item type "${item.type}"`); return; }
  checkTags(item.tags, where, errors);
  switch (item.type) {
    case 'gap': {
      if (!isStr(item.text)) { errors.push(`${where}: gap needs text`); break; }
      const gaps = parseGaps(item.text).filter(p => p.gap);
      if (!gaps.length) errors.push(`${where}: gap text has no [answer]`);
      if (gaps.some(g => g.gap.some(a => !a))) errors.push(`${where}: empty gap answer`);
      if (item.bank !== undefined && (!Array.isArray(item.bank) || !item.bank.every(isStr))) errors.push(`${where}: bank must be strings`);
      break;
    }
    case 'choice':
      if (!isStr(item.q)) errors.push(`${where}: choice needs q`);
      if (!Array.isArray(item.options) || item.options.length < 2 || !item.options.every(isStr)) errors.push(`${where}: choice needs ≥2 string options`);
      else if (!Number.isInteger(item.answer) || item.answer < 0 || item.answer >= item.options.length) errors.push(`${where}: choice answer must be an option index`);
      else if (new Set(item.options).size !== item.options.length) errors.push(`${where}: duplicate options`);
      break;
    case 'order':
      if (!isStr(item.answer)) errors.push(`${where}: order needs answer sentence`);
      if (item.words !== undefined && (!Array.isArray(item.words) || item.words.length < 2)) errors.push(`${where}: order words must be an array`);
      break;
    case 'match':
      if (!Array.isArray(item.pairs) || item.pairs.length < 2 || !item.pairs.every(p => Array.isArray(p) && p.length === 2 && isStr(p[0]) && isStr(p[1])))
        errors.push(`${where}: match needs ≥2 [left,right] pairs`);
      else if (new Set(item.pairs.map(p => p[0])).size !== item.pairs.length || new Set(item.pairs.map(p => p[1])).size !== item.pairs.length)
        errors.push(`${where}: match sides must be unique`);
      break;
    case 'tf':
      if (!isStr(item.statement)) errors.push(`${where}: tf needs statement`);
      if (typeof item.answer !== 'boolean') errors.push(`${where}: tf answer must be boolean`);
      break;
    case 'sort':
      if (!Array.isArray(item.categories) || item.categories.length < 2) errors.push(`${where}: sort needs ≥2 categories`);
      else if (!Array.isArray(item.items) || item.items.length < 2 || !item.items.every(p => Array.isArray(p) && isStr(p[0]) && Number.isInteger(p[1]) && p[1] >= 0 && p[1] < item.categories.length))
        errors.push(`${where}: sort items must be [text, categoryIndex]`);
      break;
    case 'write':
      if (!isStr(item.prompt)) errors.push(`${where}: write needs prompt`);
      if (!Array.isArray(item.answers) || !item.answers.length || !item.answers.every(isStr)) errors.push(`${where}: write needs answers[]`);
      break;
    case 'tiles':
      if (!Array.isArray(item.tiles) || item.tiles.length < 2 || !item.tiles.every(isStr)) errors.push(`${where}: tiles needs ≥2 tiles`);
      else if (item.tiles.join(item.sep || '') !== item.answer) errors.push(`${where}: tiles do not spell the answer`);
      break;
    case 'setclock':
      if (!Number.isInteger(item.h) || !Number.isInteger(item.m) || item.m % 5) errors.push(`${where}: setclock needs h and m (5-minute steps)`);
      break;
    case 'speak':
      if (!isStr(item.text)) errors.push(`${where}: speak needs text`);
      break;
  }
}

export function validateLesson(lesson, levelId = 'a1.1') {
  const errors = [];
  const L = `${levelId}/L${lesson?.id}`;
  if (!lesson || typeof lesson !== 'object') return ['lesson is not an object'];
  if (!Number.isInteger(lesson.id) || lesson.id < 1) errors.push(`${L}: id must be a positive integer`);
  for (const k of ['title', 'topic', 'titleFa']) if (!isStr(lesson[k])) errors.push(`${L}: missing ${k}`);
  if (!Number.isInteger(lesson.module)) errors.push(`${L}: module must be an integer`);
  if (!lesson.pages || !Array.isArray(lesson.pages.kb)) errors.push(`${L}: pages.kb [from,to] required`);
  if (!Array.isArray(lesson.goalsFa) || !lesson.goalsFa.length) errors.push(`${L}: goalsFa required`);

  // Vocabulary
  const vocabIds = new Set();
  if (!Array.isArray(lesson.vocab) || lesson.vocab.length < 10) errors.push(`${L}: vocab needs at least 10 entries`);
  for (const [i, v] of (lesson.vocab || []).entries()) {
    const w = `${L}.vocab[${i}]${v?.de ? ` (${v.de})` : ''}`;
    if (!isId(v?.id)) errors.push(`${w}: id must be kebab-case ascii`);
    else if (vocabIds.has(v.id)) errors.push(`${w}: duplicate id ${v.id}`);
    else vocabIds.add(v.id);
    if (!isStr(v?.de) || !isStr(v?.fa)) errors.push(`${w}: de and fa required`);
    if (!VOCAB_TYPES.includes(v?.type)) errors.push(`${w}: type must be one of ${VOCAB_TYPES}`);
    if (v?.type === 'noun') {
      if (!ARTICLES.includes(v.article) && v.article !== null) errors.push(`${w}: noun needs article der/das/die (or null for no-article nouns)`);
      if (v.plural !== undefined && v.plural !== null && !isStr(v.plural)) errors.push(`${w}: plural must be a string or null`);
      if (/^(der|die|das) /.test(v.de)) errors.push(`${w}: put the article in "article", not in "de"`);
    }
    if (v?.example && (!isStr(v.example.de) || !isStr(v.example.fa))) errors.push(`${w}: example needs de and fa`);
  }

  // Verbs
  for (const [i, v] of (lesson.verbs || []).entries()) {
    const w = `${L}.verbs[${i}]`;
    if (!isStr(v?.inf) || !isStr(v?.fa)) errors.push(`${w}: inf and fa required`);
    if (!Array.isArray(v?.praesens) || v.praesens.length !== 6 || !v.praesens.every(isStr)) errors.push(`${w}: praesens needs 6 forms (ich, du, er/sie/es, wir, ihr, sie/Sie)`);
    if (v?.perfekt !== undefined && !isStr(v.perfekt)) errors.push(`${w}: perfekt must be a string like "hat gemacht"`);
  }

  // Grammar
  if (!Array.isArray(lesson.grammar) || !lesson.grammar.length) errors.push(`${L}: grammar points required`);
  const grammarIds = new Set();
  for (const [i, g] of (lesson.grammar || []).entries()) {
    const w = `${L}.grammar[${i}]`;
    if (!isId(g?.id) || grammarIds.has(g.id)) errors.push(`${w}: unique kebab-case id required`);
    grammarIds.add(g?.id);
    if (!isKnownTag(g?.tag) || !String(g.tag).startsWith('g:')) errors.push(`${w}: tag must be a grammar tag from tags.js`);
    if (!isStr(g?.title) || !isStr(g?.titleFa)) errors.push(`${w}: title and titleFa required`);
    if (!Array.isArray(g?.explainFa) || !g.explainFa.length || !g.explainFa.every(isStr)) errors.push(`${w}: explainFa paragraphs required`);
    for (const [t, table] of (g?.tables || []).entries()) {
      if (!Array.isArray(table.head) || !Array.isArray(table.rows) || !table.rows.every(r => Array.isArray(r) && r.length === table.head.length))
        errors.push(`${w}.tables[${t}]: every row must have head.length cells`);
    }
    for (const [e, ex] of (g?.examples || []).entries()) if (!isStr(ex?.de) || !isStr(ex?.fa)) errors.push(`${w}.examples[${e}]: de and fa required`);
    if (!Array.isArray(g?.drills) || g.drills.length < 6) errors.push(`${w}: at least 6 drills required`);
    for (const [d, item] of (g?.drills || []).entries()) validateItem(item, `${w}.drills[${d}]`, errors);
  }

  // Kommunikation phrases
  for (const [i, p] of (lesson.phrases || []).entries()) {
    if (!isStr(p?.de) || !isStr(p?.fa) || !isStr(p?.group)) errors.push(`${L}.phrases[${i}]: group, de and fa required`);
  }

  // Book exercises
  const exIds = new Set();
  if (!Array.isArray(lesson.exercises) || !lesson.exercises.length) errors.push(`${L}: exercises required`);
  for (const [i, ex] of (lesson.exercises || []).entries()) {
    const w = `${L}.exercises[${i}]${ex?.id ? ` (${ex.id})` : ''}`;
    if (!isId(ex?.id) || exIds.has(ex.id)) errors.push(`${w}: unique kebab-case id required (e.g. kb-3b, ab-12)`);
    exIds.add(ex?.id);
    if (!['KB', 'AB'].includes(ex?.book)) errors.push(`${w}: book must be KB or AB`);
    if (!isStr(ex?.ref)) errors.push(`${w}: ref (book numbering, e.g. "3b") required`);
    if (!Number.isInteger(ex?.page)) errors.push(`${w}: page must be an integer`);
    if (!isStr(ex?.instruction) || !isStr(ex?.instructionFa)) errors.push(`${w}: instruction and instructionFa required`);
    if (ex?.audio !== undefined && !/^(kb|ab):.+\.mp3$/.test(ex.audio)) errors.push(`${w}: audio must look like "kb:Lektion 1, 3.mp3"`);
    checkTags(ex?.tags, w, errors);
    if (!Array.isArray(ex?.items) || !ex.items.length) errors.push(`${w}: items required`);
    for (const [j, item] of (ex?.items || []).entries()) validateItem(item, `${w}.items[${j}]`, errors);
  }
  return errors;
}
