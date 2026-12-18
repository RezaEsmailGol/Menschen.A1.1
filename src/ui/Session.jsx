import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { gradeQuestion } from '../engine/grade.js';
import { ALMOST_REASON_FA } from '../engine/answers.js';
import { answer, getMemory, useMemory } from '../engine/store.js';
import { dayKey, streakDays } from '../engine/memory.js';
import { openingSpeech } from '../engine/questions.js';
import { hush, say } from '../speech/speech.js';
import { Accuracy } from './Mic.jsx';
import { BookAudio, De, SpeakButton, faNum } from './common.jsx';
import Bear from './Bear.jsx';
import { play } from './sound.js';
import QuestionBody, { Intro, Pairs, Text, isComplete, orderResponseToWords } from './Question.jsx';

const SessionContext = createContext(() => {});
export const useStartSession = () => useContext(SessionContext);

export function SessionProvider({ children }) {
  const [session, setSession] = useState(null);
  /** opts: { requeue = true, onFinish(score 0..1) } */
  const start = useCallback((title, questions, opts = {}) => {
    if (!questions?.length) return;
    setSession({ title, questions, key: Date.now(), ...opts });
  }, []);
  useEffect(() => {
    document.body.classList.toggle('in-session', Boolean(session));
  }, [session]);
  return <SessionContext.Provider value={start}>
    {children}
    {session && <SessionPlayer key={session.key} title={session.title} questions={session.questions} requeue={session.requeue ?? true}
      onFinish={session.onFinish} onClose={() => setSession(null)} onRestart={(t, qs) => start(t, qs)} />}
  </SessionContext.Provider>;
}

const VERDICT = {
  correct: { cls: 'ok', titles: ['درست است!', 'آفرین!', 'عالی!', 'دقیقاً!'] },
  almost: { cls: 'almost', titles: ['تقریباً درست'] },
  wrong: { cls: 'bad', titles: ['این بار نشد'] },
};
const INSTANT = ['choice', 'tf', 'speak']; // answered with one tap, no "check" button

function SessionPlayer({ title, questions, onClose, onRestart, onFinish, requeue = true }) {
  const [queue, setQueue] = useState(questions);
  const [index, setIndex] = useState(0);
  const [response, setResponse] = useState(undefined);
  const [result, setResult] = useState(null);
  const [log, setLog] = useState([]);
  const [combo, setCombo] = useState(0);
  const requeued = useRef(new Set());
  const startedAt = useRef(Date.now());
  const finished = useRef(false);
  const speakLater = useRef(0);
  useEffect(() => () => { clearTimeout(speakLater.current); hush(); }, []);
  const q = queue[index];
  const done = index >= queue.length;

  /** Store a graded answer, show the feedback and bring a wrong question back at the end. */
  const settle = useCallback(r => {
    const firstTry = !requeued.current.has(q.id);
    const wrong = r.verdict === 'wrong';
    setResult(r);
    setCombo(c => (wrong ? 0 : c + 1));
    play(wrong ? 'wrong' : 'right');
    answer({ id: q.id, lesson: q.lesson, tags: q.tags, verdict: r.verdict, given: r.given, expected: r.expected, prompt: q.prompt });
    setLog(l => [...l, { q, r, firstTry }]);
    if (wrong && requeue && firstTry && q.type !== 'speak') {
      requeued.current.add(q.id);
      setQueue(qs => [...qs, q]);
    }
    if (q.item.tts && !openingSpeech(q.item) && getMemory().settings.autoSpeak !== false) speakLater.current = setTimeout(() => say(q.item.tts), 380);
  }, [q, requeue]);

  const submit = useCallback(override => {
    if (result || !q?.item) return;
    const resp = override !== undefined ? override : response;
    if (!isComplete(q, resp)) return;
    settle(gradeQuestion(q, q.item.type === 'order' || q.item.type === 'tiles' ? orderResponseToWords(q.item, resp) : resp));
  }, [q, response, result, settle]);

  /** "I cannot speak now": leave out the speaking questions without counting them as mistakes. */
  const skipSpeaking = () => {
    const rest = queue.filter((x, i) => i < index || x.type !== 'speak');
    if (rest.length <= index && !log.length) onClose(); else { setQueue(rest); setResponse(undefined); }
  };

  const giveUp = () => {
    const { expected } = gradeQuestion(q, ['order', 'tiles'].includes(q.item.type) ? [] : undefined);
    settle({ verdict: 'wrong', given: '(نمی‌دانم)', expected });
  };

  const pairsDone = useCallback(list => {
    for (const { q: pq, given } of list) {
      answer({ id: pq.id, lesson: pq.lesson, tags: pq.tags, verdict: given ? 'wrong' : 'correct', given: given || pq.item.options[pq.item.answer], expected: pq.item.options[pq.item.answer], prompt: pq.prompt });
    }
    setLog(l => [...l, ...list.map(({ q: pq, given }) => ({ q: pq, firstTry: true, r: { verdict: given ? 'wrong' : 'correct', given: given || '', expected: pq.item.options[pq.item.answer] } }))]);
    const missed = list.filter(x => x.given).length;
    setCombo(c => (missed ? 0 : c + 1));
    setResult({ verdict: 'correct', title: missed ? 'همهٔ جفت‌ها پیدا شد' : 'بدون خطا!' });
  }, []);

  const next = useCallback(() => { clearTimeout(speakLater.current); hush(); setIndex(i => i + 1); setResponse(undefined); setResult(null); }, []);

  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') onClose();
      // A focused button handles Enter itself (click); avoid advancing twice.
      // An input that has just submitted the answer with this same key press has prevented the default.
      if (e.key === 'Enter' && !e.defaultPrevented && (result || q?.type === 'intro') && !e.isComposing && e.target?.tagName !== 'BUTTON') { e.preventDefault(); next(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [result, q, next, onClose]);

  useEffect(() => {
    if (!done || finished.current) return;
    finished.current = true;
    play('done');
    const first = log.filter(x => x.firstTry);
    if (first.length) onFinish?.(first.filter(x => x.r.verdict !== 'wrong').length / first.length);
  }, [done, log, onFinish]);

  if (done) return <Summary title={title} log={log} ms={Date.now() - startedAt.current} onClose={onClose} onRestart={onRestart} />;

  const v = result && VERDICT[result.verdict];
  const isIntro = q.type === 'intro', isPairs = q.type === 'pairs';
  const canCheck = !isIntro && !isPairs && !result && isComplete(q, response);
  return <div className="session" role="dialog" aria-modal="true" aria-label={title}>
    <header className="session-head">
      <button type="button" className="icon-btn plain" onClick={onClose} aria-label="بستن">✕</button>
      <div className="session-progress" role="progressbar" aria-valuemin={0} aria-valuemax={queue.length} aria-valuenow={index} aria-label="پیشرفت جلسه"><span style={{ width: `${(index / queue.length) * 100}%` }} /></div>
      <span className={`combo ${combo >= 3 ? 'on' : ''}`} aria-live="off">{combo >= 3 ? `🔥 ${faNum(combo)}` : `${faNum(index + 1)}/${faNum(queue.length)}`}</span>
    </header>
    <div className="session-body">
      {!isIntro && !isPairs && <div className="q-head">
        {index >= questions.length && <span className="q-again">یک بار دیگر</span>}
        {q.instructionFa && <h2 className="instr-fa">{q.instructionFa}</h2>}
        {q.instruction && <De as="p" className="instr-de">{q.instruction}</De>}
        {q.title && q.title !== 'واژگان' && <p className="q-source"><Text>{q.title}</Text></p>}
      </div>}
      {q.audio && <BookAudio refId={q.audio} />}
      {isIntro ? <Intro key={q.id} q={q} />
        : isPairs ? <Pairs key={`${q.id}-${index}`} q={q} result={result} onDone={pairsDone} />
        : <QuestionBody key={`${q.id}-${index}`} q={q} response={response} setResponse={setResponse} result={result} onSubmit={submit} onSkipSpeaking={skipSpeaking} />}
    </div>
    <footer className={`session-foot ${v ? v.cls : ''}`}>
      <div className="foot-inner">
        {result && <div className="feedback" role="status" aria-live="polite">
          <strong>{result.title || v.titles[index % v.titles.length]}</strong>
          {result.verdict === 'almost' && result.reason && <p>{ALMOST_REASON_FA[result.reason]}</p>}
          {result.verdict !== 'correct' && result.expected && <p>پاسخ درست: <Text className="expected">{result.expected}</Text></p>}
          {result.verdict !== 'correct' && q.explainFa && <p className="explain">{q.explainFa}</p>}
          {q.fa && <p className="translation">{q.fa}</p>}
          {result.score !== undefined && <Accuracy r={result} />}
        </div>}
        <div className="foot-actions">
          {result && !isPairs && <SpeakButton text={q.item.tts || (/[A-Za-zÄÖÜäöüß]/.test(result.expected || '') ? result.expected : '')} />}
          {isIntro || result
            ? <button type="button" className={`btn ${v ? v.cls : ''}`} onClick={next} autoFocus>ادامه</button>
            : isPairs ? <span className="muted">واژه و معنی آن را پشت سر هم بزن.</span>
            : <>
              <button type="button" className="btn ghost" onClick={giveUp}>نمی‌دانم</button>
              {!INSTANT.includes(q.item.type) && <button type="button" className="btn" disabled={!canCheck} onClick={() => submit()}>بررسی</button>}
            </>}
        </div>
      </div>
    </footer>
  </div>;
}

function Summary({ title, log, ms, onClose, onRestart }) {
  const mem = useMemory();
  const first = log.filter(x => x.firstTry);
  const right = first.filter(x => x.r.verdict !== 'wrong').length;
  const wrong = first.filter(x => x.r.verdict === 'wrong');
  const share = first.length ? right / first.length : 1;
  const xp = log.filter(x => x.r.verdict !== 'wrong').length * 10;
  const min = Math.floor(ms / 60000), sec = Math.round(ms / 1000) % 60;
  const today = mem.days[dayKey()]?.answers || 0, goal = mem.settings.dailyGoal || 30;
  const streak = streakDays(mem);
  return <div className="session" role="dialog" aria-modal="true" aria-label={title}>
    <div className="session-body summary">
      <Bear mood={share >= 0.6 ? 'happy' : 'think'} size={132} />
      <h2>{share === 1 ? 'بدون یک خطا!' : share >= 0.7 ? 'درس تمام شد!' : 'تمام شد. با یک تکرار بهتر می‌شود.'}</h2>
      <p className="muted">{title}</p>
      <dl className="score-row">
        <div className="gold"><dt>امتیاز</dt><dd>+{faNum(xp)}</dd></div>
        <div className="green"><dt>دقت</dt><dd>{faNum(Math.round(share * 100))}٪</dd></div>
        <div className="violet"><dt>زمان</dt><dd>{faNum(min)}:{faNum(sec).padStart(2, '۰')}</dd></div>
      </dl>
      <p>{today >= goal ? `هدف امروز کامل شد${streak > 1 ? ` و ${faNum(streak)} روز پشت سر هم تمرین کرده‌ای` : ''}.` : `تا هدف امروز ${faNum(goal - today)} پاسخ مانده است.`}</p>
      {wrong.length > 0 && <section className="summary-mistakes">
        <h3>این‌ها دوباره به تو برمی‌گردند</h3>
        <ul className="mistake-list">
          {wrong.map(({ q, r }, i) => <li key={i}>
            <p className="mistake-prompt"><Text>{q.prompt}</Text></p>
            <div><span className="tag-ok">درست:</span> <Text>{r.expected}</Text></div>
            {r.given && <div className="muted">پاسخ تو: <Text>{r.given}</Text></div>}
          </li>)}
        </ul>
      </section>}
    </div>
    <footer className="session-foot"><div className="foot-inner"><div className="foot-actions">
      {wrong.length > 0 && <button type="button" className="btn secondary" onClick={() => onRestart('تکرار خطاها', wrong.map(x => x.q))}>تکرار خطاها</button>}
      <button type="button" className="btn" onClick={onClose} autoFocus>پایان</button>
    </div></div></footer>
  </div>;
}
