import React, { useEffect, useMemo, useRef, useState } from 'react';
import { parseGaps } from '../content/schema.js';
import { openingSpeech, shuffle, withArticle } from '../engine/questions.js';
import { digital } from '../engine/time.js';
import { emojiOf } from '../content/emoji.js';
import { ALMOST_REASON_FA } from '../engine/answers.js';
import { getMemory, answer } from '../engine/store.js';
import { canListen, hush, say } from '../speech/speech.js';
import { ArticleWord, De, SpeakButton, Word } from './common.jsx';
import { ClockFace, ItemVisual } from './visuals.jsx';
import { Accuracy, MicButton, useMic } from './Mic.jsx';
import { play } from './sound.js';

/** Reads German texts one after the other as soon as they are on screen, and stops when they leave. */
function useAutoplay(texts) {
  const all = texts.filter(Boolean).join('\n');
  useEffect(() => {
    if (!all) return undefined;
    let on = true;
    const t = setTimeout(async () => { for (const text of all.split('\n')) if (!on || !await say(text)) return; }, 120);
    return () => { on = false; clearTimeout(t); hush(); };
  }, [all]);
}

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
    <De as={item.layout === 'lines' ? 'div' : 'p'} className={`gap-text ${item.layout || ''}`}>
      {parts.map((p, k) => {
        if (!p.gap) return <span key={k}>{item.layout === 'lines' ? p.text.trim() : p.text}</span>;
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
const typing = e => ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target?.tagName);

function Choice({ item, response, setResponse, result, onSubmit }) {
  const choose = i => { setResponse(i); onSubmit(i); };
  // Number keys 1–9 pick an option.
  useEffect(() => {
    if (result) return undefined;
    const onKey = e => { const i = Number(e.key) - 1; if (!typing(e) && !e.ctrlKey && !e.metaKey && !e.altKey && i >= 0 && i < item.options.length) { e.preventDefault(); choose(i); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const short = item.options.length <= 4 && item.options.every(o => o.length < 8);
  return <div>
    <ItemVisual visual={item.visual} />
    {item.listen
      ? <ListenButtons text={item.tts} reveal={result && item.q} />
      : <div className="q-line">
        {item.emoji && <span className="q-emoji" aria-hidden>{item.emoji}</span>}
        <QText>{item.q}</QText>
        {item.tts && !item.quiet && <SpeakButton text={item.tts} />}
      </div>}
    <div className={`options ${item.cards ? 'cards' : short ? 'row' : ''}`}>
      {item.options.map((o, i) => {
        const state = result ? (i === item.answer ? 'v-correct' : i === response ? 'v-wrong' : 'dim') : response === i ? 'picked' : '';
        return <button key={i} type="button" className={`option ${state}`} disabled={Boolean(result)} onClick={() => choose(i)}>
          <kbd aria-hidden>{i + 1}</kbd><ArticleWord as={Text}>{o}</ArticleWord></button>;
      })}
    </div>
  </div>;
}

/** German question text; a leading der/das/die gets its colour. */
function QText({ children }) { return <ArticleWord as={Text} className="q-text">{children}</ArticleWord>; }

function ListenButtons({ text, reveal }) {
  return <div className="listen-row">
    <button type="button" className="big-play" onClick={() => say(text)} aria-label="پخش دوباره">🔊</button>
    <button type="button" className="big-play slow" onClick={() => say(text, { rate: 0.55 })} aria-label="پخش آهسته">🐢</button>
    {reveal && <QText>{reveal}</QText>}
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
    {item.prompt && <div className="q-line"><QText>{item.prompt}</QText></div>}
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
  const ws = item.tiles || item.words || item.answer.split(' ');
  return (response || []).map(i => ws[i]);
};

// ---------- spell a word with tiles ----------
function Tiles({ item, response, setResponse, result, onSubmit }) {
  const tiles = useMemo(() => {
    let s = shuffle(item.tiles.map((t, i) => ({ t, i })));
    for (let k = 0; k < 5 && s.map(x => x.t).join('') === item.tiles.join(''); k++) s = shuffle(s);
    return s;
  }, [item]);
  const picked = Array.isArray(response) ? response : [];
  const used = new Set(picked);
  const letters = item.tiles.every(t => t.length === 1);
  useEffect(() => {
    if (result) return undefined;
    const onKey = e => {
      if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Backspace') { e.preventDefault(); setResponse(picked.slice(0, -1)); return; }
      if (e.key === 'Enter' && picked.length === item.tiles.length && e.target?.tagName !== 'BUTTON') { e.preventDefault(); onSubmit(); return; }
      const free = letters && e.key.length === 1 && (tiles.find(x => !used.has(x.i) && x.t === e.key) || tiles.find(x => !used.has(x.i) && x.t.toLowerCase() === e.key.toLowerCase()));
      if (free) { e.preventDefault(); setResponse([...picked, free.i]); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return <div className="tiles">
    <div className="q-line">{item.emoji && <span className="q-emoji" aria-hidden>{item.emoji}</span>}<QText>{item.prompt}</QText></div>
    <div className={`tile-line ${result ? `v-${result.verdict}` : ''}`} dir="ltr" lang="de">
      {item.lead && <span className={`article art-${item.lead}`}>{item.lead}</span>}
      {picked.map((k, i) => <button key={k} type="button" className="tile" disabled={Boolean(result)} onClick={() => setResponse(picked.filter((_, j) => j !== i))}>{item.tiles[k]}</button>)}
      {!picked.length && <span className="muted" dir="rtl" lang="fa">حرف‌ها را به ترتیب بزن</span>}
    </div>
    <div className="tile-bank" dir="ltr" lang="de">
      {tiles.map(x => <button key={x.i} type="button" className="tile" disabled={used.has(x.i) || Boolean(result)} onClick={() => { play('tap'); setResponse([...picked, x.i]); }}>{x.t}</button>)}
    </div>
  </div>;
}

// ---------- set the hands of the clock ----------
function SetClock({ item, response, setResponse, result }) {
  const t = response || { h: 12, m: 0 };
  const move = min => { const total = ((t.h * 60 + t.m + min) % 720 + 720) % 720; setResponse({ h: Math.floor(total / 60) || 12, m: total % 60 }); };
  const wrong = result?.verdict === 'wrong';
  return <div className="setclock">
    {item.listen ? <ListenButtons text={item.tts} reveal={result && item.prompt} /> : <div className="q-line"><QText>{item.prompt}</QText><SpeakButton text={item.tts} /></div>}
    <div className="clock-pair">
      <figure className={result ? `v-${result.verdict}` : ''}>
        <ClockFace h={t.h} m={t.m} size={wrong ? 170 : 240} onChange={result ? undefined : (h, m) => setResponse({ h: h % 12 || 12, m })} />
        {wrong && <figcaption>ساعت تو</figcaption>}
      </figure>
      {wrong && <figure className="v-correct"><ClockFace h={item.h} m={item.m} size={170} /><figcaption>ساعت درست</figcaption></figure>}
    </div>
    {!result && <div className="clock-steps" dir="ltr">
      <button type="button" className="chip" onClick={() => move(-60)}>−1 h</button><button type="button" className="chip" onClick={() => move(-5)}>−5 min</button>
      <output className="clock-digital">{digital(t.h, t.m)}</output>
      <button type="button" className="chip" onClick={() => move(5)}>+5 min</button><button type="button" className="chip" onClick={() => move(60)}>+1 h</button>
    </div>}
  </div>;
}

// ---------- find the pairs (several words at once) ----------
export function Pairs({ q, result, onDone }) {
  const left = useMemo(() => shuffle(q.words.map((x, i) => i)), [q]);
  const right = useMemo(() => shuffle(q.words.map((x, i) => i)), [q]);
  const [sel, setSel] = useState(null); // { side, i }
  const [found, setFound] = useState([]);
  const [bad, setBad] = useState(null);
  const missed = useRef(new Map());
  const tap = (side, i) => {
    if (found.includes(i) || result) return;
    if (side === 'de') say(withArticle(q.words[i].w));
    if (!sel || sel.side === side) { setSel({ side, i }); setBad(null); return; }
    if (sel.i === i) {
      const next = [...found, i];
      setFound(next); setSel(null); play('right');
      if (next.length === q.words.length) onDone(q.words.map((x, k) => ({ q: x.q, given: missed.current.get(k) })));
      return;
    }
    const de = side === 'de' ? i : sel.i, fa = side === 'de' ? sel.i : i;
    if (!missed.current.has(de)) missed.current.set(de, q.words[fa].w.fa);
    play('wrong'); setBad({ de, fa }); setSel(null);
    setTimeout(() => setBad(b => (b?.de === de && b?.fa === fa ? null : b)), 600);
  };
  const cls = (side, i) => `option ${found.includes(i) ? 'found' : sel?.side === side && sel.i === i ? 'picked' : bad?.[side] === i ? 'v-wrong shake' : ''}`;
  return <div>
    <h2 className="instr-fa">جفت‌ها را پیدا کن</h2>
    <div className="pairs">
      <div>{right.map(i => <button key={i} type="button" className={cls('fa', i)} disabled={found.includes(i)} onClick={() => tap('fa', i)}>{q.words[i].w.fa}</button>)}</div>
      <div>{left.map(i => <button key={i} type="button" className={cls('de', i)} disabled={found.includes(i)} onClick={() => tap('de', i)}><ArticleWord as={De}>{withArticle(q.words[i].w)}</ArticleWord></button>)}</div>
    </div>
  </div>;
}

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
  useEffect(() => { if (!result) ref.current?.focus({ preventScroll: true }); }, [item, result]);
  const multiline = item.answers.some(a => a.length > 60);
  const Tag = multiline ? 'textarea' : 'input';
  return <div className="write">
    <ItemVisual visual={item.visual} />
    {item.listen
      ? <ListenButtons text={item.tts} />
      : <div className="q-line">{item.emoji && <span className="q-emoji" aria-hidden>{item.emoji}</span>}<QText>{item.prompt}</QText></div>}
    <Tag {...inputProps} ref={ref} className={`write-input ${result ? `v-${result.verdict}` : ''}`} rows={multiline ? 3 : undefined}
      value={response || ''} disabled={Boolean(result)} inputMode={item.digits ? 'decimal' : undefined} placeholder={item.digits ? '0 … 9' : 'پاسخ به آلمانی…'}
      onChange={e => setResponse(e.target.value)}
      onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onSubmit(); } }} />
    {!result && !item.digits && <UmlautKeys />}
  </div>;
}

// ---------- speak ----------
const MAX_TRIES = 3; // recognition slips, so a miss may be said again before it counts
function Speak({ q, item, setResponse, result, onSubmit, onSkipSpeaking }) {
  const [miss, setMiss] = useState(null);
  const tries = useRef(0);
  const mic = useMic(q, (r, response) => {
    tries.current += 1;
    if (r.verdict === 'wrong' && tries.current < MAX_TRIES) { setMiss(r); play('wrong'); return; }
    setResponse(response);
    onSubmit(response);
  });
  const hidden = item.show && !result;
  return <div className="speak">
    <div className="q-line">
      {item.emoji && <span className="q-emoji" aria-hidden>{item.emoji}</span>}
      {hidden && item.word ? <QText>{item.show}</QText> : <De className={`q-text ${item.show && !item.word ? 'big-number' : ''}`}>{hidden ? item.show : item.text}</De>}
      {!hidden && <SpeakButton text={item.text} />}
    </div>
    {!result && (canListen() ? <>
      {miss && !mic.busy && <Accuracy r={item.show ? { ...miss, words: [] } : miss} />}
      <MicButton mic={mic} label={miss ? `دوباره بگو (${tries.current === 1 ? 'دو فرصت' : 'یک فرصت'} مانده)` : 'بگو'} />
    </> : <div className="self-grade">
      <p className="muted">این مرورگر تشخیص گفتار ندارد. بلند بگو و خودت ارزیابی کن؛ در Chrome یا Edge دقت خودکار سنجیده می‌شود.</p>
      <div className="options row">
        <button type="button" className="option" onClick={() => onSubmit({ self: true })}>درست گفتم</button>
        <button type="button" className="option" onClick={() => onSubmit({ self: false })}>هنوز نه</button>
      </div>
    </div>)}
    {!result && onSkipSpeaking && <p><button type="button" className="link-btn" onClick={onSkipSpeaking}>الان نمی‌توانم حرف بزنم</button></p>}
  </div>;
}

// ---------- intro card (new word) ----------
export function Intro({ q }) {
  const w = q.word;
  const emoji = emojiOf(w);
  const [said, setSaid] = useState(null);
  const saved = useRef(false);
  useAutoplay([q.tts, w.example?.de]);
  const mic = useMic(q.speak, r => {
    setSaid(r);
    play(r.verdict === 'wrong' ? 'wrong' : 'right');
    if (r.verdict === 'wrong' || saved.current) return;
    saved.current = true; // one good attempt per card is remembered, misses may simply be repeated
    answer({ id: q.speak.id, lesson: q.lesson, tags: q.speak.tags, verdict: r.verdict, given: r.given, expected: r.expected, prompt: q.speak.prompt });
  });
  return <div className={`intro ${w.type === 'noun' && w.article ? `is-${w.article}` : ''}`}>
    <p className="intro-label">واژهٔ جدید</p>
    <button type="button" className="intro-card" onClick={() => say(q.tts)} aria-label="پخش تلفظ">
      {emoji && <span className="intro-emoji" aria-hidden>{emoji}</span>}
      <span className="intro-word"><Word w={w} /></span>
      <span className="intro-fa">{w.fa}</span>
      <span className="intro-play" aria-hidden>🔊</span>
    </button>
    {q.speak && canListen() && getMemory().settings.mic !== false && <div className="intro-mic">
      <MicButton mic={mic} label={said ? 'دوباره بگو' : 'حالا تو بگو'} />
      {said && !mic.busy && <Accuracy r={said} />}
      {said?.reason && !mic.busy && <p className="muted">{ALMOST_REASON_FA[said.reason]}</p>}
    </div>}
    {w.note && <p className="muted">{w.note}</p>}
    {w.example && <div className="example"><De as="p">{w.example.de} <SpeakButton small text={w.example.de} /></De><p>{w.example.fa}</p></div>}
  </div>;
}

const RENDERERS = { gap: Gap, choice: Choice, tf: TrueFalse, order: Order, match: Match, sort: Sort, write: Write, speak: Speak, tiles: Tiles, setclock: SetClock };

export function isComplete(q, response) {
  const it = q.item;
  switch (it.type) {
    case 'gap': return Array.isArray(response) && response.filter(v => String(v || '').trim()).length === parseGaps(it.text).filter(p => p.gap).length;
    case 'order': return Array.isArray(response) && response.length === (it.words || it.answer.split(' ')).length;
    case 'tiles': return Array.isArray(response) && response.length === it.tiles.length;
    case 'match': return Array.isArray(response) && response.every(v => v !== null);
    case 'sort': return Array.isArray(response) && response.every(v => v !== null);
    case 'write': return String(response || '').trim().length > 0;
    default: return response !== undefined && response !== null;
  }
}

export default function QuestionBody(props) {
  // Questions about a book recording have their own sound.
  useAutoplay([!props.q.audio && (props.q.item.listen || getMemory().settings.autoSpeak !== false) && openingSpeech(props.q.item)]);
  const R = RENDERERS[props.q.item.type];
  return R ? <R item={props.q.item} {...props} /> : <p>نوع تمرین پشتیبانی نمی‌شود.</p>;
}
