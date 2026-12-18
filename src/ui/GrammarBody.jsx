import React from 'react';
import { De, SpeakButton } from './common.jsx';

/** Explanation, tables, examples and tips of one grammar point. */
export function GrammarBody({ g }) {
  return <>
    {g.explainFa.map((para, i) => <p key={i} className="explain-p">{para}</p>)}
    {(g.tables || []).map((t, i) => <div className="table-wrap" key={i}><table dir="ltr" lang="de">
      <thead><tr>{t.head.map((h, k) => <th key={k}>{h}</th>)}</tr></thead>
      <tbody>{t.rows.map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
    </table></div>)}
    {g.examples?.length > 0 && <ul className="examples">
      {g.examples.map((ex, i) => <li key={i}><De>{ex.de}</De><SpeakButton small text={ex.de} /><span className="muted">{ex.fa}</span></li>)}
    </ul>}
    {g.tipsFa?.length > 0 && <div className="tips">{g.tipsFa.map((t, i) => <p key={i}>{t}</p>)}</div>}
  </>;
}
