// Grades a learner response for any question type.
import { gradeText, pronounce } from './answers.js';
import { parseGaps } from '../content/schema.js';
import { digitsOnly, zahlwort } from './numbers.js';
import { digital, informalTime } from './time.js';

const worst = verdicts => verdicts.includes('wrong') ? 'wrong' : verdicts.includes('almost') ? 'almost' : 'correct';

/** A single lower-case word in a gap is a verb form, article or possessive: meine / meinen is not a typo. */
const asksForm = word => /^[a-zäöüß]+$/.test(word);

export function gradeQuestion(q, response) {
  const it = q.item;
  switch (it.type) {
    case 'gap': {
      const parts = parseGaps(it.text);
      const gaps = parts.filter(p => p.gap);
      const answers = Array.isArray(response) ? response : [];
      const results = gaps.map((g, i) => gradeText(answers[i] ?? '', g.gap, { typo: !asksForm(g.gap[0]) }));
      let gi = 0;
      const given = parts.map(p => (p.gap ? `[${answers[gi++] ?? ''}]` : p.text)).join('');
      const expected = parts.map(p => (p.gap ? p.gap[0] : p.text)).join('').replace(/\s+/g, ' ');
      return { verdict: worst(results.map(r => r.verdict)), given, expected, perGap: results };
    }
    case 'choice':
      return { verdict: response === it.answer ? 'correct' : 'wrong', given: it.options[response] ?? '', expected: it.options[it.answer] };
    case 'tf':
      return { verdict: response === it.answer ? 'correct' : 'wrong', given: response === true ? 'richtig' : response === false ? 'falsch' : '', expected: it.answer ? 'richtig' : 'falsch' };
    case 'order': {
      const given = (Array.isArray(response) ? response : []).join(' ');
      const r = gradeText(given, [it.answer]);
      // Word order is the point of the exercise: a near-miss is still wrong.
      return { verdict: r.verdict === 'correct' ? 'correct' : 'wrong', given, expected: it.answer };
    }
    case 'match': {
      // response: array, response[leftIndex] = rightIndex (into it.pairs)
      const wrong = it.pairs.map((p, i) => (response?.[i] === i ? null : `${p[0]} → ${it.pairs[response?.[i]]?.[1] ?? '—'}`)).filter(Boolean);
      return { verdict: wrong.length ? 'wrong' : 'correct', given: wrong.join(' · '), expected: it.pairs.map(p => `${p[0]} → ${p[1]}`).join(' · '), wrongCount: wrong.length };
    }
    case 'sort': {
      const wrong = it.items.map(([text, cat], i) => (response?.[i] === cat ? null : `${text} → ${it.categories[response?.[i]] ?? '—'}`)).filter(Boolean);
      return { verdict: wrong.length ? 'wrong' : 'correct', given: wrong.join(' · '), expected: it.items.map(([t, c]) => `${t} → ${it.categories[c]}`).join(' · ') };
    }
    case 'write': {
      if (it.digits) {
        // Numbers: one wrong digit is a wrong number, so no typo tolerance.
        const given = digitsOnly(response);
        return { verdict: it.answers.includes(given) ? 'correct' : 'wrong', given: String(response ?? ''), expected: it.prompt };
      }
      const r = gradeText(response, it.answers, { typo: !it.exact });
      return { verdict: r.verdict, given: String(response ?? ''), expected: r.expected, reason: r.reason };
    }
    case 'tiles': {
      // response: the chosen tiles in order
      const given = (Array.isArray(response) ? response : []).join(it.sep || '');
      const lead = it.lead ? `${it.lead} ` : '';
      return { verdict: given === it.answer ? 'correct' : 'wrong', given: given && lead + given, expected: lead + it.answer };
    }
    case 'setclock': {
      // The dial has no a.m./p.m., so 4:15 and 16:15 are the same answer.
      const ok = response && response.h % 12 === it.h % 12 && response.m === it.m;
      const name = t => `${digital(t.h % 12 || 12, t.m)} (${informalTime(t.h, t.m)[0]})`;
      return { verdict: ok ? 'correct' : 'wrong', given: response ? name(response) : '', expected: name(it) };
    }
    case 'speak': {
      if (response && typeof response.self === 'boolean') return { verdict: response.self ? 'correct' : 'wrong', given: '(ارزیابی خودم)', expected: it.text, selfGraded: true };
      // Speech recognition often writes numbers as digits.
      const spell = t => t.replace(/\d+/g, d => (Number(d) <= 1_000_000 ? zahlwort(Number(d)) : d));
      const target = spell(it.text);
      const tries = (response?.alternatives?.length ? response.alternatives : [response?.heard ?? '']).map(given => {
        const r = pronounce(spell(given), target);
        return it.also?.includes(digitsOnly(given)) ? { given, score: 1, words: r.words.map(w => ({ ...w, score: 1 })) } : { given, ...r };
      });
      const best = tries.reduce((a, b) => (b.score > a.score ? b : a));
      return { ...best, verdict: best.score >= 0.85 ? 'correct' : best.score >= 0.6 ? 'almost' : 'wrong', expected: it.text };
    }
    default:
      throw new Error(`cannot grade ${it.type}`);
  }
}
