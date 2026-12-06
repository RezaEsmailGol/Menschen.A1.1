import React, { useEffect, useMemo, useRef, useState } from 'react';
import { parseGaps } from '../content/schema.js';
import { shuffle } from '../engine/questions.js';
import { canListen, listen, say } from '../speech/speech.js';
import { De, SpeakButton, Word } from './common.jsx';

const LATIN = /[A-Za-zÄÖÜäöüß]/;
const isGerman = t => LATIN.test(String(t || '')) && !/[؀-ۿ]/.test(String(t || ''));
export function Text({ children, className }) {
  return isGerman(children) ? <De className={className}>{children}</De> : <span className={className}>{children}</span>;
}

// Insert ä ö ü ß into the focused input.
let lastInput = null;
function rememberInput(e) { lastInput = e.target; }
export function UmlautKeys() {
  const insert = ch => {
    const el = lastInput;
    if (!el || !document.body.contains(el)) return;
    const { selectionStart: s = el.value.length, selectionEnd: e = el.value.length } = el;
    const next = el.value.slice(0, s) + ch + el.value.slice(e);
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set;
    setter.call(el, next);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.focus();
    el.setSelectionRange(s + 1, s + 1);
  };
  return <div className="umlauts" dir="ltr" aria-label="حروف ویژهٔ آلمانی">
    {['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'].map(ch => <button key={ch} type="button" tabIndex={-1} onMouseDown={e => e.preventDefault()} onClick={() => insert(ch)}>{ch}</button>)}
  </div>;
}

const inputProps = { autoCapitalize: 'off', autoComplete: 'off', autoCorrect: 'off', spellCheck: false, lang: 'de', dir: 'ltr', onFocus: rememberInput };

// ---------- gap ----------
function Gap({ item, response, setResponse, result, onSubmit }) {
  const parts = useMemo(() => parseGaps(item.text), [item.text]);
  const n = parts.filter(p => p.gap).length;
  const values = Array.isArray(response) ? response : Array(n).fill('');
  const refs = useRef([]);
  useEffect(() => { if (!result) refs.current[0]?.focus({ preventScroll: true }); }, [item, result]);
  const set = (i, v) => { const next = [...values]; next[i] = v; setResponse(next); };
  let gi = -1;
  return <div className="gap-block">
    <De as="p" className="gap-text">
      {parts.map((p, k) => {
        if (!p.gap) return <span key={k}>{p.text}</span>;
        const i = ++gi;
        const r = result?.perGap?.[i];
        const size = Math.max(3, ...p.gap.map(a => a.length)) + 1;
        return <span key={k} className="gap-wrap">
          <input {...inputProps} ref={el => (refs.current[i] = el)} className={`gap ${r ? `v-${r.verdict}` : ''}`} style={{ width: `${size + 1}ch` }}
            value={values[i] || ''} disabled={Boolean(result)} aria-label={`جای خالی ${i + 1}`}
            onChange={e => set(i, e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (i < n - 1) refs.current[i + 1]?.focus(); else onSubmit(); } }} />
          {r && r.verdict !== 'correct' && <span className="gap-fix">{p.gap[0]}</span>}
        </span>;
      })}
    </De>
    {item.bank && <div className="chips" dir="ltr">
      {item.bank.map((b, k) => <button type="button" key={k} className="chip" disabled={Boolean(result)} onClick={() => {
        const i = values.findIndex(v => !v);
        if (i >= 0) set(i, b);
      }}><De>{b}</De></button>)}
    </div>}
    {!result && <UmlautKeys />}
  </div>;
}

// ---------- choice ----------
function Choice({ item, response, setResponse, result, onSubmit }) {
  return <div>
    <div className="q-line">
      <Text className="q-text">{item.q}</Text>
      {item.tts && <SpeakButton text={item.tts} />}
    </div>
    <div className={`options ${item.options.length <= 3 && item.options.every(o => o.length < 6) ? 'row' : ''}`}>
      {item.options.map((o, i) => {
        const state = result ? (i === item.answer ? 'v-correct' : i === response ? 'v-wrong' : 'dim') : response === i ? 'picked' : '';
        return <button key={i} type="button" className={`option ${state}`} disabled={Boolean(result)}
          onClick={() => { setResponse(i); onSubmit(i); }}><Text>{o}</Text></button>;
      })}
    </div>
  </div>;
}

// ---------- true / false ----------
function TrueFalse({ item, response, setResponse, result, onSubmit }) {
  return <div>
    <p className="q-line"><Text className="q-text">{item.statement}</Text></p>
    <div className="options row">
      {[[true, 'richtig ✓'], [false, 'falsch ✗']].map(([v, label]) => {
        const state = result ? (v === item.answer ? 'v-correct' : v === response ? 'v-wrong' : 'dim') : '';
        return <button key={label} type="button" className={`option ${state}`} disabled={Boolean(result)}
          onClick={() => { setResponse(v); onSubmit(v); }}><De>{label}</De></button>;
      })}
    </div>
  </div>;
}

// ---------- word order ----------
function Order({ item, response, setResponse, result }) {
  const words = useMemo(() => {
    const ws = item.words || item.answer.split(' ');
    let s = shuffle(ws.map((w, i) => ({ w, i })));
    for (let tries = 0; tries < 5 && s.map(x => x.w).join(' ') === ws.join(' ') && ws.length > 1; tries++) s = shuffle(s);
    return s;
  }, [item]);
  const picked = Array.isArray(response) ? response : [];
  const used = new Set(picked);
  return <div className="order">
    <div className={`order-line ${result ? `v-${result.verdict}` : ''}`} dir="ltr">
      {picked.length === 0 && <span className="muted">کلمه‌ها را به ترتیب درست انتخاب کن</span>}
      {picked.map((k, i) => <button key={i} type="button" className="chip on" disabled={Boolean(result)}
        onClick={() => setResponse(picked.filter((_, j) => j !== i))}><De>{words.find(x => x.i === k).w}</De></button>)}
    </div>
    <div className="chips" dir="ltr">
      {words.map(x => <button key={x.i} type="button" className="chip" disabled={used.has(x.i) || Boolean(result)}
        onClick={() => setResponse([...picked, x.i])}><De>{x.w}</De></button>)}
    </div>
  </div>;
}
export const orderResponseToWords = (item, response) => {
  const ws = item.words || item.answer.split(' ');
  return (response || []).map(i => ws[i]);
};

// ---------- match ----------
function Match({ item, response, setResponse, result }) {
  const rights = useMemo(() => shuffle(item.pairs.map((p, i) => ({ text: p[1], i }))), [item]);
  const map = Array.isArray(response) ? response : Array(item.pairs.length).fill(null);
  const [active, setActive] = useState(null);
  const pairOf = r => map.indexOf(r);
  const assign = r => {
    if (active === null) return;
    const next = map.map(v => (v === r ? null : v));
    next[active] = r;
    setResponse(next);
    const free = next.findIndex(v => v === null);
    setActive(free >= 0 ? free : null);
  };
  return <div className="match">
    <div className="match-col">
      {item.pairs.map((p, i) => {
        const ok = result && map[i] === i;
        return <button key={i} type="button" disabled={Boolean(result)}
          className={`match-item ${active === i ? 'active' : ''} ${map[i] !== null ? 'paired' : ''} ${result ? (ok ? 'v-correct' : 'v-wrong') : ''}`}
          onClick={() => setActive(i)}>
          <span className="badge">{i + 1}</span><Text>{p[0]}</Text>
          {result && !ok && <small className="fix"> → <Text>{p[1]}</Text></small>}
        </button>;
      })}
    </div>
    <div className="match-col">
      {rights.map(r => {
        const left = pairOf(r.i);
        return <button key={r.i} type="button" disabled={Boolean(result) || active === null}
          className={`match-item ${left >= 0 ? 'paired' : ''}`} onClick={() => assign(r.i)}>
          {left >= 0 && <span className="badge">{left + 1}</span>}<Text>{r.text}</Text>
        </button>;
      })}
    </div>
    {!result && <p className="hint">ابتدا یک مورد از ستون اول، سپس جفت آن را از ستون دوم انتخاب کن.</p>}
  </div>;
}

// ---------- sort into categories ----------
function Sort({ item, response, setResponse, result }) {
  const values = Array.isArray(response) ? response : Array(item.items.length).fill(null);
  return <div className="sort">
    {item.items.map(([text, cat], i) => <div key={i} className={`sort-row ${result ? (values[i] === cat ? 'v-correct' : 'v-wrong') : ''}`}>
      <Text className="sort-text">{text}</Text>
      <div className="seg">
        {item.categories.map((c, k) => <button key={k} type="button" disabled={Boolean(result)}
          className={`${values[i] === k ? 'on' : ''} ${result && k === cat && values[i] !== cat ? 'should' : ''}`}
          onClick={() => { const next = [...values]; next[i] = k; setResponse(next); }}><Text>{c}</Text></button>)}
      </div>
    </div>)}
  </div>;
}

// ---------- write ----------
function Write({ item, response, setResponse, result, onSubmit }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!result) ref.current?.focus({ preventScroll: true });
    if (item.listen && !result) setTimeout(() => say(item.tts), 250);
  }, [item, result]);
  const multiline = item.answers.some(a => a.length > 60);
  const Tag = multiline ? 'textarea' : 'input';
  return <div className="write">
    {item.listen
      ? <div className="q-line"><button type="button" className="big-play" onClick={() => say(item.tts)}>🔊 دوباره پخش کن</button>
        <button type="button" className="link-btn" onClick={() => say(item.tts, { rate: 0.6 })}>آهسته</button></div>
      : <div className="q-line"><Text className="q-text">{item.prompt}</Text></div>}
    <Tag {...inputProps} ref={ref} className={`write-input ${result ? `v-${result.verdict}` : ''}`} rows={multiline ? 3 : undefined}
      value={response || ''} disabled={Boolean(result)} placeholder="پاسخ به آلمانی…"
      onChange={e => setResponse(e.target.value)}
      onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onSubmit(); } }} />
    {!result && <UmlautKeys />}
  </div>;
}

// ---------- speak ----------
function Speak({ item, response, setResponse, result, onSubmit }) {
  const [busy, setBusy] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');
  const start = async () => {
    setBusy(true); setError(''); setInterim('');
    try {
      const heard = await listen({ onInterim: setInterim });
      setResponse({ heard });
      onSubmit({ heard });
    } catch (e) {
      setError(e.message === 'not-allowed' ? 'دسترسی میکروفون داده نشده است.' : 'صدایی شنیده نشد؛ دوباره امتحان کن.');
    } finally { setBusy(false); }
  };
  return <div className="speak">
    <div className="q-line"><De className="q-text">{item.text}</De><SpeakButton text={item.text} /></div>
    {canListen() ? <>
      <button type="button" className={`mic ${busy ? 'on' : ''}`} disabled={busy || Boolean(result)} onClick={start}>
        {busy ? '🎙️ در حال گوش دادن…' : '🎙️ بگو'}
      </button>
      {(interim || response?.heard) && <p className="heard">شنیده شد: <De>{response?.heard || interim}</De></p>}
      {error && <p className="error">{error}</p>}
    </> : !result && <div className="self-grade">
      <p className="muted">مرورگر تشخیص گفتار ندارد؛ جمله را بلند بگو و خودت ارزیابی کن.</p>
      <div className="options row">
        <button type="button" className="option" onClick={() => onSubmit({ self: true })}>درست گفتم</button>
        <button type="button" className="option" onClick={() => onSubmit({ self: false })}>هنوز نه</button>
      </div>
    </div>}
  </div>;
}

// ---------- intro card (new word) ----------
export function Intro({ q }) {
  const w = q.word;
  useEffect(() => { say(q.tts); }, [q]);
  return <div className="intro">
    <div className="intro-word"><Word w={w} /><SpeakButton text={q.tts} /></div>
    <p className="intro-fa">{w.fa}</p>
    {w.note && <p className="muted">{w.note}</p>}
    {w.example && <div className="example"><De as="p">{w.example.de}</De><p>{w.example.fa}</p></div>}
  </div>;
}

const RENDERERS = { gap: Gap, choice: Choice, tf: TrueFalse, order: Order, match: Match, sort: Sort, write: Write, speak: Speak };

export function isComplete(q, response) {
  const it = q.item;
  switch (it.type) {
    case 'gap': return Array.isArray(response) && response.filter(v => String(v || '').trim()).length === parseGaps(it.text).filter(p => p.gap).length;
    case 'order': return Array.isArray(response) && response.length === (it.words || it.answer.split(' ')).length;
    case 'match': return Array.isArray(response) && response.every(v => v !== null);
    case 'sort': return Array.isArray(response) && response.every(v => v !== null);
    case 'write': return String(response || '').trim().length > 0;
    default: return response !== undefined && response !== null;
  }
}

export default function QuestionBody(props) {
  const R = RENDERERS[props.q.item.type];
  return R ? <R item={props.q.item} {...props} /> : <p>نوع تمرین پشتیبانی نمی‌شود.</p>;
}
