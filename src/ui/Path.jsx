// Home: the learning path. Every lesson is a row of small steps; word steps come first and most often.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { catalog, KURS_GROUP } from '../content/index.js';
import { emojiOf } from '../content/emoji.js';
import { markLessonVisit, markTest, useMemory } from '../engine/store.js';
import { dayKey, dueIds, openMistakeIds, streakDays } from '../engine/memory.js';
import { lessonKey, phraseQuestions } from '../engine/questions.js';
import { grammarSession, lessonTest, progressOf, reviewSession, verbSession, weakSession } from '../engine/sessions.js';
import { trainerIds, trainerSession } from '../engine/trainers.js';
import { MAX_LEVEL, wordChunks, wordLesson, wordLevel } from '../engine/words.js';
import { Bar, De, LevelPips, Link, SpeakButton, Word, faNum, navigate, pct } from './common.jsx';
import Bear from './Bear.jsx';
import { useStartSession } from './Session.jsx';

const T = (icon, title, kind, filter, target, to) => ({ icon, title, ids: () => trainerIds(kind, filter), target, to });
const TRAINERS = {
  2: [T('🔢', 'اعداد ۰ تا ۲۰', 'zahl', { sets: ['bis20'] }, 20, '/zahlen'), T('💯', 'اعداد ۲۱ تا ۱۰۰', 'zahl', { sets: ['bis100'] }, 30, '/zahlen')],
  4: [T('🔢', 'اعداد بزرگ', 'zahl', { sets: ['hundert', 'tausend'] }, 25, '/zahlen'), T('💶', 'قیمت‌ها', 'zahl', { sets: ['preis'] }, 15, '/zahlen')],
  6: [T('🎯', 'مفعول: ein یا einen؟', 'akk', { topic: 'ein' }, 18, '/akkusativ'), T('👉', 'مفعول: der یا den؟', 'akk', { topic: 'def' }, 16, '/akkusativ'), T('✍️', 'فعل و مفعول با هم', 'akk', { topic: 'satz' }, 16, '/akkusativ'),
    T('🙋', 'mich, dich, ihn', 'akk', { topic: 'pron' }, 14, '/akkusativ'), T('📍', 'به کجا؟ in یا nach', 'akk', { topic: 'wohin' }, 14, '/akkusativ')],
  7: [T('🔀', 'فعل‌های بی‌قاعده', 'verb', { mode: 'wahl' }, 30, '/verben'), T('💬', 'فعل بی‌قاعده در جمله', 'verb', { mode: 'satz' }, 14, '/verben')],
  8: [T('🕰️', 'خواندن ساعت', 'uhr', { mode: 'read' }, 24, '/uhr'), T('📅', 'روزهای هفته', 'kal', { topic: 'tage' }, 20, '/zeit'), T('🕹️', 'چیدن عقربه‌ها', 'uhr', { mode: 'set' }, 16, '/uhr'), T('🌅', 'اوقات شبانه‌روز', 'kal', { topic: 'tageszeit' }, 14, '/zeit'), T('❓', 'am, im, um', 'kal', { topic: 'wann' }, 16, '/zeit')],
  11: [T('⏮️', 'Perfekt فعل‌های بی‌قاعده', 'verb', { mode: 'perfekt' }, 24, '/verben')],
  12: [T('🗓️', 'ماه‌ها', 'kal', { topic: 'monate' }, 20, '/zeit'), T('🍂', 'فصل‌ها', 'kal', { topic: 'saison' }, 12, '/zeit'), T('🎂', 'سال‌ها', 'zahl', { sets: ['jahr'] }, 12, '/zahlen'), T('⏳', 'war و hatte', 'verb', { mode: 'praet' }, 12, '/verben')],
};

const opts = level => lesson => ({ pool: catalog.pool(level.id, lesson.id) });

/** Steps of one lesson in order: two word steps, then one grammar / class / trainer step, and so on. */
function buildSteps(level, lesson) {
  const key = lessonKey(level.id, lesson), o = opts(level)(lesson);
  const chunks = wordChunks(lesson);
  const words = chunks.map((chunk, i) => ({
    id: `w${i}`, kind: 'words', icon: chunk.map(emojiOf).find(Boolean) || '🔤', title: `واژه‌ها ${faNum(i + 1)} از ${faNum(chunks.length)}`, de: chunk[0].group === KURS_GROUP ? 'کلاس استاد' : chunk[0].group, chunk,
    progress: mem => { const ls = chunk.map(w => wordLevel(mem, key, w)); return { p: ls.reduce((a, b) => a + b, 0) / (ls.length * MAX_LEVEL), done: ls.every(l => l > 0) }; },
    run: mem => wordLesson(level.id, lesson, chunk, mem, o),
  }));
  const ofIds = (ids, share) => mem => { const p = progressOf(ids, mem).done; return { p, done: p >= share }; };
  const grammar = lesson.grammar.map(g => ({
    id: `g-${g.id}`, kind: g.kurs ? 'kurs' : 'grammar', icon: g.kurs ? '👩‍🏫' : '🧩', title: g.titleFa, de: g.title, note: g.kurs ? 'از تختهٔ کلاس' : undefined, read: `/${level.id}/${lesson.id}/grammatik#${g.id}`,
    progress: ofIds(g.drills.map((_, i) => `${key}/g/${g.id}/${i}`), 0.7), run: () => grammarSession(level.id, lesson, g),
  }));
  const trainers = (TRAINERS[lesson.id] || []).map((t, i) => ({
    id: `t${i}`, kind: 'trainer', icon: t.icon, title: t.title, read: t.to,
    progress: mem => { const n = t.ids().filter(id => mem.items[id]?.right).length; return { p: Math.min(1, n / t.target), done: n >= t.target * 0.7 }; },
    run: mem => trainerSession(t.ids(), mem),
  }));
  const extra = [];
  if (lesson.verbs?.length) extra.push({ id: 'verbs', kind: 'grammar', icon: '🔁', title: 'صرف فعل‌های درس', progress: ofIds(lesson.verbs.flatMap(v => [0, 1, 2, 3, 4, 5].map(p => `${key}/c/${v.inf}/${p}`)), 0.6), run: () => verbSession(level.id, lesson, lesson.verbs, { limit: 14 }) });
  if (lesson.phrases?.length) extra.push({ id: 'speak', kind: 'speak', icon: '🎙️', title: 'بلند بخوان و بگو', progress: ofIds(lesson.phrases.map((_, i) => `${key}/p/${i}`), 0.5), run: () => phraseQuestions(level.id, lesson).slice(0, 12) });
  // Mix the sources so that topics alternate.
  const others = [];
  const lists = [grammar.filter(g => g.kind === 'grammar'), trainers, grammar.filter(g => g.kind === 'kurs'), extra].map(l => [...l]);
  while (lists.some(l => l.length)) for (const l of lists) if (l.length) others.push(l.shift());
  const steps = [];
  const per = Math.max(1, Math.round(words.length / Math.max(1, others.length)));
  while (words.length || others.length) { steps.push(...words.splice(0, Math.min(2, per))); if (others.length) steps.push(others.shift()); }
  for (const [book, title] of [['kb', 'تمرین‌های کتاب درسی'], ['ab', 'تمرین‌های کتاب کار']]) {
    const ids = lesson.exercises.filter(e => e.book === book.toUpperCase()).flatMap(e => e.items.map((_, i) => `${key}/x/${e.id}/${i}`));
    if (ids.length) steps.push({ id: book, kind: 'book', icon: book === 'kb' ? '📘' : '📗', title, go: `/${level.id}/${lesson.id}/${book}`, progress: ofIds(ids, 0.8) });
  }
  steps.push({ id: 'test', kind: 'test', icon: '🏆', title: `آزمون درس ${faNum(lesson.id)}`, note: 'با ۸۰٪ پاسخ درست قبول می‌شوی', progress: mem => { const b = mem.tests?.[key]?.best || 0; return { p: b, done: b >= 0.8 }; },
    run: () => lessonTest(level.id, lesson, o), opts: { requeue: false, onFinish: s => markTest(key, s) } });
  return steps;
}

const stepCache = new Map();
const stepsOf = (level, lesson) => { const k = lessonKey(level.id, lesson); if (!stepCache.has(k)) stepCache.set(k, buildSteps(level, lesson)); return stepCache.get(k); };

export default function Home() {
  const mem = useMemory();
  const level = catalog.levels[0];
  const lastId = Number(mem.lastLesson?.split('/')[1]) || 1;
  const [open, setOpen] = useState(lastId);
  return <div className="page home">
    <Today level={level} lessonId={lastId} />
    <div className="path-list">
      {level.modules.map((m, mi) => m.lessons.map(n => {
        const lesson = catalog.lesson(level.id, n);
        return lesson && <LessonPath key={n} level={level} lesson={lesson} tone={mi + 1} open={open === n} onToggle={() => setOpen(open === n ? null : n)} />;
      }))}
    </div>
  </div>;
}

function Today({ level, lessonId }) {
  const mem = useMemory();
  const start = useStartSession();
  const goal = mem.settings.dailyGoal || 30, today = mem.days[dayKey()]?.answers || 0;
  const streak = streakDays(mem);
  const due = useMemo(() => dueIds(mem).filter(id => !id.includes('/p/') && !id.endsWith('/lesen') && !id.endsWith('/sprechen')).length, [mem]);
  const open = openMistakeIds(mem).length;
  const lesson = catalog.lesson(level.id, lessonId);
  const steps = stepsOf(level, lesson);
  const next = steps.find(s => !s.progress(mem).done) || steps.at(-1);
  const go = () => { markLessonVisit(lessonKey(level.id, lesson)); if (next.go) navigate(next.go); else start(next.title, next.run(mem), next.opts); };
  return <aside className="today" aria-label="امروز">
    <div className="today-head">
      <Bear mood={today >= goal ? 'happy' : 'hi'} size={88} />
      <div>
        <h1>{today >= goal ? 'هدف امروز کامل شد' : today ? `${faNum(goal - today)} پاسخ تا هدف امروز` : streak ? `روز ${faNum(streak + 1)} را شروع کن` : 'Hallo! شروع کنیم؟'}</h1>
        <Bar value={today / goal} label="هدف امروز" tone="gold" />
      </div>
    </div>
    <button type="button" className="btn wide" onClick={go}>ادامهٔ درس {faNum(lesson.id)}</button>
    <p className="today-next muted">{next.title}</p>
    <div className="today-actions">
      <button type="button" className="btn secondary" disabled={!due} onClick={() => start('مرور', reviewSession(catalog, mem, { limit: 20 }))}>مرور <b>{faNum(due)}</b></button>
      <button type="button" className="btn secondary" disabled={!open} onClick={() => start('خطاهای من', weakSession(catalog, mem))}>خطاها <b>{faNum(open)}</b></button>
    </div>
  </aside>;
}

function LessonPath({ level, lesson, tone, open, onToggle }) {
  const mem = useMemory();
  const start = useStartSession();
  const key = lessonKey(level.id, lesson);
  const steps = stepsOf(level, lesson);
  const states = useMemo(() => steps.map(s => s.progress(mem)), [steps, mem]);
  const current = states.findIndex(s => !s.done);
  const doneCount = states.filter(s => s.done).length;
  const [sel, setSel] = useState(null);
  const currentRef = useRef(null);
  useEffect(() => {
    // Bring the current step into view when a lesson is opened far down the path.
    if (open && current > 2 && !document.body.classList.contains('in-session')) currentRef.current?.scrollIntoView({ block: 'center' });
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const cardRef = useRef(null);
  useEffect(() => { if (sel) cardRef.current?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, [sel]);
  const run = s => {
    markLessonVisit(key); setSel(null);
    if (s.go) navigate(s.go); else start(s.title, s.run(mem), s.opts);
  };
  return <section className={`lesson-path tone-${tone} ${open ? 'open' : ''}`} id={`lektion-${lesson.id}`}>
    <button type="button" className="lesson-banner" aria-expanded={open} onClick={onToggle}>
      <span className="banner-num">{faNum(lesson.id)}</span>
      <span className="banner-text"><De as="b">{lesson.title}</De><span>{lesson.titleFa}</span></span>
      <span className="banner-done" aria-label={`${doneCount} از ${steps.length} گام`}>{faNum(doneCount)}/{faNum(steps.length)}</span>
    </button>
    {open && <>
      <p className="path-links"><Link to={`/${level.id}/${lesson.id}`}>صفحهٔ درس</Link><Link to={`/${level.id}/${lesson.id}/grammatik`}>درسنامهٔ گرامر</Link><Link to={`/${level.id}/${lesson.id}/wortschatz`}>فهرست واژه‌ها</Link></p>
      <ol className="steps">
        {steps.map((s, i) => {
          const st = states[i], isCur = i === current;
          return <li key={s.id} className={`step ${s.kind} ${st.done ? 'done' : ''} ${isCur ? 'current' : ''}`} style={{ '--x': Math.round(Math.sin(i * Math.PI / 4) * 100) / 100 }} ref={isCur ? currentRef : null}>
            <div className="step-node">
              {isCur && sel !== s.id && <span className="step-flag" aria-hidden>شروع</span>}
              <button type="button" className="node" aria-expanded={sel === s.id} aria-label={`${s.title}، ${Math.round(st.p * 100)} درصد`} style={{ '--p': st.p }} onClick={() => setSel(sel === s.id ? null : s.id)}>
                <span aria-hidden>{s.icon}</span>{st.done && <i className="node-check" aria-hidden>✓</i>}
              </button>
              {isCur && <Bear className="step-bear" size={72} />}
            </div>
            {sel === s.id && <div className="step-card" ref={cardRef}>
              <h3>{s.title}</h3>
              {s.de && <p className="muted">{/[A-Za-z]/.test(s.de) ? <De>{s.de}</De> : s.de}</p>}
              {s.note && <p className="muted">{s.note}</p>}
              {s.chunk && <ul className="step-words">{s.chunk.map(w => <li key={w.id}><SpeakButton small text={w.type === 'noun' && w.article ? `${w.article} ${w.de}` : w.de} /><Word w={w} showPlural={false} /><span>{w.fa}</span><LevelPips level={wordLevel(mem, key, w)} /></li>)}</ul>}
              <div className="step-actions">
                <button type="button" className="btn" onClick={() => run(s)}>{st.p > 0 ? 'تمرین دوباره' : 'شروع'}</button>
                {s.read && <Link className="btn secondary" to={s.read}>{s.kind === 'trainer' ? 'صفحهٔ تمرین' : 'درسنامه'}</Link>}
              </div>
              {st.p > 0 && <small className="muted">پیشرفت {pct(st.p)}</small>}
            </div>}
          </li>;
        })}
      </ol>
    </>}
  </section>;
}
