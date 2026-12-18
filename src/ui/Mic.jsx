// Speaking practice: record, compare with the German text, show how close it was.
import React, { useEffect, useRef, useState } from 'react';
import { gradeQuestion } from '../engine/grade.js';
import { listen, stopListening } from '../speech/speech.js';
import { De, faNum } from './common.jsx';

const ERROR_FA = {
  'not-allowed': 'مرورگر اجازهٔ میکروفون ندارد. از نشان قفل کنار نشانی سایت، میکروفون را مجاز کن.',
  'service-not-allowed': 'تشخیص گفتار در این مرورگر خاموش است. Chrome یا Edge را امتحان کن.',
  'audio-capture': 'میکروفونی پیدا نشد.',
  network: 'تشخیص گفتار به اینترنت نیاز دارد. اتصال را بررسی کن.',
  'no-speech': 'صدایی شنیده نشد. نزدیک‌تر به میکروفون دوباره بگو.',
};

/** Records one attempt at the given speak question and hands over the graded answer. */
export function useMic(q, onGraded) {
  const [busy, setBusy] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; stopListening(); }; }, []);
  const toggle = async () => {
    if (busy) { stopListening('stop'); return; }
    setBusy(true); setError(''); setInterim('');
    try {
      const response = await listen({ onInterim: t => alive.current && setInterim(t) });
      if (alive.current) onGraded(gradeQuestion(q, response), response);
    } catch (e) {
      if (alive.current && e.message !== 'aborted') setError(ERROR_FA[e.message] || 'ضبط صدا کار نکرد. دوباره امتحان کن.');
    } finally { if (alive.current) setBusy(false); }
  };
  return { busy, interim, error, toggle };
}

export function MicButton({ mic, label = 'بگو', disabled }) {
  return <>
    <button type="button" className={`mic ${mic.busy ? 'on' : ''}`} disabled={disabled} aria-pressed={mic.busy} onClick={mic.toggle}>
      <span aria-hidden>🎙️</span> {mic.busy ? 'می‌شنوم … (پایان)' : label}
    </button>
    {mic.busy && mic.interim && <p className="heard"><De>{mic.interim}</De></p>}
    {mic.error && <p className="error" role="alert">{mic.error}</p>}
  </>;
}

const tone = s => (s >= 0.85 ? 'ok' : s >= 0.6 ? 'almost' : 'bad');
/** Accuracy in percent, with every word marked, and what the browser understood. */
export function Accuracy({ r }) {
  return <div className={`accuracy ${tone(r.score)}`} role="status">
    <b className="accuracy-num">{faNum(Math.round(r.score * 100))}٪</b>
    <div>
      <p dir="ltr" lang="de" className="accuracy-words">{r.words.map((w, i) => <span key={i} className={tone(w.score)}>{w.text} </span>)}</p>
      <p className="muted">شنیده شد: <De>{r.given || '–'}</De></p>
    </div>
  </div>;
}
