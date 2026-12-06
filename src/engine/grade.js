// Grades a learner response for any question type.
import { gradeText, speechScore } from './answers.js';
import { parseGaps } from '../content/schema.js';

const worst = verdicts => verdicts.includes('wrong') ? 'wrong' : verdicts.includes('almost') ? 'almost' : 'correct';

export function gradeQuestion(q, response) {
  const it = q.item;
  switch (it.type) {
    case 'gap': {
      const parts = parseGaps(it.text);
      const gaps = parts.filter(p => p.gap);
      const answers = Array.isArray(response) ? response : [];
      const results = gaps.map((g, i) => gradeText(answers[i] ?? '', g.gap));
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
      const r = gradeText(response, it.answers);
      return { verdict: r.verdict, given: String(response ?? ''), expected: r.expected, reason: r.reason };
    }
    case 'speak': {
      if (response && typeof response.self === 'boolean') return { verdict: response.self ? 'correct' : 'wrong', given: '(ارزیابی خودم)', expected: it.text, selfGraded: true };
      const score = speechScore(response?.heard ?? '', it.text);
      return { verdict: score >= 0.85 ? 'correct' : score >= 0.6 ? 'almost' : 'wrong', given: response?.heard ?? '', expected: it.text, score };
    }
    default:
      throw new Error(`cannot grade ${it.type}`);
  }
}
