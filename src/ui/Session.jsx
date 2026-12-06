import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { gradeQuestion } from '../engine/grade.js';
import { ALMOST_REASON_FA } from '../engine/answers.js';
import { answer } from '../engine/store.js';
import { BookAudio, De, SpeakButton, faNum } from './common.jsx';
import QuestionBody, { Intro, Text, isComplete, orderResponseToWords } from './Question.jsx';

const SessionContext = createContext(() => {});
export const useStartSession = () => useContext(SessionContext);

export function SessionProvider({ children }) {
  const [session, setSession] = useState(null);
  const start = useCallback((title, questions, opts = {}) => {
    if (!questions?.length) return;
    setSession({ title, questions, key: Date.now(), ...opts });
  }, []);
  useEffect(() => {
    document.body.classList.toggle('in-session', Boolean(session));
  }, [session]);
  return <SessionContext.Provider value={start}>
    {children}
    {session && <SessionPlayer key={session.key} title={session.title} questions={session.questions} requeue={session.requeue ?? true} onClose={() => setSession(null)} onRestart={(t, qs) => start(t, qs)} />}
  </SessionContext.Provider>;
}

const VERDICT = {
  correct: { cls: 'ok', title: 'درست است!' },
  almost: { cls: 'almost', title: 'تقریباً درست' },
  wrong: { cls: 'bad', title: 'اشتباه' },
};

function SessionPlayer({ title, questions, onClose, onRestart, requeue = true }) {
  const [queue, setQueue] = useState(questions);
  const [index, setIndex] = useState(0);
  const [response, setResponse] = useState(undefined);
  const [result, setResult] = useState(null);
  const [log, setLog] = useState([]);
  const requeued = useRef(new Set());
  const q = queue[index];
  const done = index >= queue.length;

  const submit = useCallback(override => {
    if (result || !q || q.type === 'intro') return;
    const resp = override !== undefined ? override : response;
    if (!isComplete(q, resp)) return;
    const r = gradeQuestion(q, q.item.type === 'order' ? orderResponseToWords(q.item, resp) : resp);
    setResult(r);
    const firstTry = !requeued.current.has(q.id);
    answer({ id: q.id, lesson: q.lesson, tags: q.tags, verdict: r.verdict, given: r.given, expected: r.expected, prompt: q.prompt });
    setLog(l => [...l, { q, r, firstTry }]);
    if (r.verdict === 'wrong' && requeue && firstTry && q.type !== 'speak') {
      requeued.current.add(q.id);
      setQueue(qs => [...qs, q]);
    }
  }, [q, response, result, requeue]);

  const next = useCallback(() => { setIndex(i => i + 1); setResponse(undefined); setResult(null); }, []);

  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') onClose();
      // A focused button handles Enter itself (click); avoid advancing twice.
      if (e.key === 'Enter' && (result || q?.type === 'intro') && !e.isComposing && e.target?.tagName !== 'BUTTON') { e.preventDefault(); next(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [result, q, next, onClose]);

  if (done) {
    const first = log.filter(x => x.firstTry);
    const right = first.filter(x => x.r.verdict !== 'wrong').length;
    const wrong = first.filter(x => x.r.verdict === 'wrong');
    return <div className="session" role="dialog" aria-modal="true" aria-label={title}>
      <header className="session-head"><h2>{title}</h2><button type="button" className="icon-btn" onClick={onClose} aria-label="بستن">✕</button></header>
      <div className="session-body summary">
        <div className="score-ring" style={{ '--p': first.length ? right / first.length : 1 }}><span>{faNum(right)}/{faNum(first.length)}</span></div>
        <h3>{!first.length ? 'تمام شد' : right === first.length ? 'عالی! همه درست بود 🎉' : right / first.length >= 0.7 ? 'خوب بود! 👏' : 'ادامه بده، با تکرار بهتر می‌شود 💪'}</h3>
        {wrong.length > 0 && <>
          <p className="muted">این موارد در «دفتر خطا» ثبت شدند و در تمرین نقاط ضعف دوباره می‌آیند:</p>
          <ul className="mistake-list">
            {wrong.map(({ q: mq, r }, i) => <li key={i}>
              <small className="muted">{mq.title}</small>
              <div><span className="tag-bad">پاسخ تو:</span> <Text>{r.given || '—'}</Text></div>
              <div><span className="tag-ok">درست:</span> <Text>{r.expected}</Text></div>
            </li>)}
          </ul>
        </>}
      </div>
      <footer className="session-foot">
        {wrong.length > 0 && <button type="button" className="btn secondary" onClick={() => onRestart('تکرار خطاها', wrong.map(x => x.q))}>تکرار خطاها</button>}
        <button type="button" className="btn" onClick={onClose}>پایان</button>
      </footer>
    </div>;
  }

  const v = result && VERDICT[result.verdict];
  const isIntro = q.type === 'intro';
  const canCheck = !isIntro && !result && isComplete(q, response) && !['choice', 'tf', 'speak'].includes(q.item.type);
  return <div className="session" role="dialog" aria-modal="true" aria-label={title}>
    <header className="session-head">
      <button type="button" className="icon-btn" onClick={onClose} aria-label="بستن">✕</button>
      <div className="session-progress"><span style={{ width: `${(index / queue.length) * 100}%` }} /></div>
      <span className="count">{faNum(Math.min(index + 1, queue.length))}/{faNum(queue.length)}</span>
    </header>
    <div className="session-body">
      {!isIntro && <div className="q-head">
        {q.title && <span className="q-source">{q.title}</span>}
        {index >= questions.length && <span className="q-again">دوباره</span>}
        {q.instruction && <De as="p" className="instr-de">{q.instruction}</De>}
        {q.instructionFa && <p className="instr-fa">{q.instructionFa}</p>}
      </div>}
      {q.audio && <BookAudio refId={q.audio} />}
      {isIntro ? <Intro q={q} /> : <QuestionBody key={`${q.id}-${index}`} q={q} response={response} setResponse={setResponse} result={result} onSubmit={submit} />}
    </div>
    {result && <div className={`feedback ${v.cls}`} role="status" aria-live="polite">
      <strong>{v.title}</strong>
      {result.verdict === 'almost' && result.reason && <p>{ALMOST_REASON_FA[result.reason]}</p>}
      {result.verdict !== 'correct' && result.expected && <p>پاسخ درست: <Text className="expected">{result.expected}</Text> <SpeakButton small text={/[A-Za-zÄÖÜäöüß]/.test(result.expected) ? result.expected : ''} /></p>}
      {result.verdict !== 'correct' && q.explainFa && <p className="explain">💡 {q.explainFa}</p>}
      {q.fa && <p className="translation">{q.fa}</p>}
      {result.score !== undefined && <p className="muted">تطابق تلفظ: {faNum(Math.round(result.score * 100))}٪</p>}
    </div>}
    <footer className="session-foot">
      {isIntro || result
        ? <button type="button" className="btn" onClick={next} autoFocus>ادامه ←</button>
        : <>
          {['choice', 'tf', 'speak'].includes(q.item.type) ? null : <button type="button" className="btn" disabled={!canCheck} onClick={() => submit()}>بررسی</button>}
          <button type="button" className="btn ghost" onClick={() => {
            const r = { verdict: 'wrong', given: '(نمی‌دانم)', expected: gradeQuestion(q, q.item.type === 'order' ? [] : undefined).expected };
            setResult(r);
            answer({ id: q.id, lesson: q.lesson, tags: q.tags, verdict: 'wrong', given: r.given, expected: r.expected, prompt: q.prompt });
            setLog(l => [...l, { q, r, firstTry: !requeued.current.has(q.id) }]);
            if (requeue && !requeued.current.has(q.id) && q.type !== 'speak') { requeued.current.add(q.id); setQueue(qs => [...qs, q]); }
          }}>نمی‌دانم</button>
        </>}
    </footer>
  </div>;
}
