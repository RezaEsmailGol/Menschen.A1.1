import React, { useEffect, useMemo, useState } from 'react';
import { catalog } from '../content/index.js';
import { useMemory, markLessonVisit } from '../engine/store.js';
import { strength } from '../engine/memory.js';
import { lessonKey, phraseQuestions } from '../engine/questions.js';
import { newWordsSession, vocabPracticeSession, exerciseSession, grammarSession, verbSession, lessonTest, progressOf } from '../engine/sessions.js';
import { Bar, De, Link, SpeakButton, Word, Empty, faNum, pct } from './common.jsx';
import { useStartSession } from './Session.jsx';

const TABS = [
  ['', 'نمای کلی'], ['wortschatz', 'واژگان'], ['grammatik', 'گرامر'],
  ['kb', 'کتاب درسی'], ['ab', 'کتاب کار'], ['kommunikation', 'مکالمه'],
];

export function sectionIds(key, lesson) {
  const all = catalog.lessonIds(key);
  return {
    vocab: all.filter(id => id.includes('/v/')),
    grammar: all.filter(id => id.includes('/g/') || id.includes('/c/')),
    kb: all.filter(id => id.includes('/x/kb-')),
    ab: all.filter(id => id.includes('/x/ab-')),
    phrases: all.filter(id => id.includes('/p/')),
    all,
  };
}

export default function LessonPage({ levelId, n, tab = '' }) {
  const level = catalog.level(levelId);
  const lesson = catalog.lesson(levelId, n);
  const key = lessonKey(levelId, Number(n));
  useEffect(() => { if (lesson) markLessonVisit(key); }, [key, lesson]);
  if (!lesson) return <Empty icon="📭" title="این درس هنوز اضافه نشده است"><Link to={`/${levelId}`}>بازگشت به فهرست درس‌ها</Link></Empty>;
  const base = `/${levelId}/${lesson.id}`;
  const prev = catalog.lesson(levelId, lesson.id - 1), next = catalog.lesson(levelId, lesson.id + 1);
  return <div className="page lesson-page">
    <nav className="crumbs"><Link to={`/${levelId}`}>{level.book}</Link> › <span>Lektion {lesson.id}</span></nav>
    <header className="lesson-head">
      <span className="lesson-num">{faNum(lesson.id)}</span>
      <div>
        <De as="h1">{lesson.title}</De>
        <p className="muted">{lesson.titleFa} · <De>{lesson.topic}</De></p>
      </div>
    </header>
    <div className="tabs" role="tablist">
      {TABS.map(([t, label]) => <Link key={t} to={t ? `${base}/${t}` : base} role="tab" aria-selected={tab === t} className={`tab ${tab === t ? 'on' : ''}`}>{label}</Link>)}
    </div>
    {tab === '' && <Overview levelId={levelId} lesson={lesson} base={base} />}
    {tab === 'wortschatz' && <Vocab levelId={levelId} lesson={lesson} />}
    {tab === 'grammatik' && <Grammar levelId={levelId} lesson={lesson} />}
    {(tab === 'kb' || tab === 'ab') && <Exercises levelId={levelId} lesson={lesson} book={tab.toUpperCase()} />}
    {tab === 'kommunikation' && <Phrases levelId={levelId} lesson={lesson} />}
    <nav className="lesson-pager">
      {prev ? <Link to={`/${levelId}/${prev.id}`}>→ درس {faNum(prev.id)}</Link> : <span />}
      {next ? <Link to={`/${levelId}/${next.id}`}>درس {faNum(next.id)} ←</Link> : <span />}
    </nav>
  </div>;
}

function Overview({ levelId, lesson, base }) {
  const mem = useMemory();
  const start = useStartSession();
  const key = lessonKey(levelId, lesson);
  const ids = useMemo(() => sectionIds(key, lesson), [key, lesson]);
  const p = Object.fromEntries(Object.entries(ids).map(([k, v]) => [k, progressOf(v, mem)]));
  const newWords = lesson.vocab.filter(w => !mem.items[`${key}/v/${w.id}/meaning`]).length;
  const open = ids.all.filter(id => mem.items[id]?.open).length;
  const sections = [
    ['wortschatz', 'واژگان', `${faNum(lesson.vocab.length)} واژه`, p.vocab],
    ['grammatik', 'گرامر', `${faNum(lesson.grammar.length)} مبحث`, p.grammar],
    ['kb', 'کتاب درسی (KB)', `${faNum(lesson.exercises.filter(e => e.book === 'KB').length)} تمرین`, p.kb],
    ['ab', 'کتاب کار (AB)', `${faNum(lesson.exercises.filter(e => e.book === 'AB').length)} تمرین`, p.ab],
    ['kommunikation', 'مکالمه', `${faNum((lesson.phrases || []).length)} عبارت`, p.phrases],
  ];
  const step = newWords > 0 ? { label: `یادگیری ${faNum(Math.min(8, newWords))} واژهٔ جدید`, run: () => start('واژه‌های جدید', newWordsSession(levelId, lesson, mem, { pool: catalog.pool(levelId, lesson.id) })) }
    : p.grammar.done < 0.6 ? { label: 'تمرین گرامر این درس', href: `${base}/grammatik` }
    : p.kb.done < 0.8 ? { label: 'تمرین‌های کتاب درسی', href: `${base}/kb` }
    : p.ab.done < 0.8 ? { label: 'تمرین‌های کتاب کار', href: `${base}/ab` }
    : { label: 'آزمون درس', run: () => start(`آزمون درس ${lesson.id}`, lessonTest(levelId, lesson, { pool: catalog.pool(levelId, lesson.id) })) };
  return <section>
    <div className="card next-step">
      <div>
        <p className="eyebrow">قدم بعدی</p>
        <h2>{step.label}</h2>
      </div>
      {step.run ? <button type="button" className="btn" onClick={step.run}>شروع</button> : <Link className="btn" to={step.href}>برو</Link>}
    </div>
    {open > 0 && <div className="card warn-card">
      <span>{faNum(open)} خطای باز در این درس داری.</span>
      <Link className="btn small secondary" to="/mistakes">دفتر خطا</Link>
    </div>}
    <div className="grid sections">
      {sections.map(([t, title, sub, prog]) => <Link key={t} to={`${base}/${t}`} className="card section-card">
        <h3>{title}</h3><p className="muted">{sub}</p>
        <Bar value={prog.done} label={title} /><small className="muted">انجام‌شده {pct(prog.done)} · تسلط {pct(prog.strength)}</small>
      </Link>)}
    </div>
    <div className="card">
      <h3>در پایان این درس می‌توانی:</h3>
      <ul className="goals">{lesson.goalsFa.map((g, i) => <li key={i}>{g}</li>)}</ul>
      <p className="muted">صفحه‌های کتاب درسی: {faNum(lesson.pages.kb[0])}–{faNum(lesson.pages.kb[1])}{lesson.pages.ab ? ` · کتاب کار: ${faNum(lesson.pages.ab[0])}–${faNum(lesson.pages.ab[1])}` : ''}</p>
      <button type="button" className="btn secondary" onClick={() => start(`آزمون درس ${lesson.id}`, lessonTest(levelId, lesson, { pool: catalog.pool(levelId, lesson.id) }))}>آزمون درس</button>
    </div>
  </section>;
}

function Vocab({ levelId, lesson }) {
  const mem = useMemory();
  const start = useStartSession();
  const [filter, setFilter] = useState('');
  const key = lessonKey(levelId, lesson);
  const pool = catalog.pool(levelId, lesson.id);
  const fresh = lesson.vocab.filter(w => !mem.items[`${key}/v/${w.id}/meaning`]).length;
  const groups = useMemo(() => {
    const g = new Map();
    for (const w of lesson.vocab) {
      if (filter && !`${w.de} ${w.fa} ${w.plural || ''}`.toLowerCase().includes(filter.toLowerCase())) continue;
      const k = w.group || 'Weitere Wörter';
      if (!g.has(k)) g.set(k, []);
      g.get(k).push(w);
    }
    return [...g];
  }, [lesson, filter]);
  const wordStrength = w => {
    const ss = ['meaning', 'recall', 'article', 'plural'].map(f => mem.items[`${key}/v/${w.id}/${f}`]).filter(Boolean);
    return ss.length ? ss.reduce((s, it) => s + strength(it), 0) / ss.length : null;
  };
  return <section>
    <div className="actions">
      <button type="button" className="btn" disabled={!fresh} onClick={() => start('واژه‌های جدید', newWordsSession(levelId, lesson, mem, { pool }))}>
        یادگیری واژه‌های جدید {fresh ? `(${faNum(fresh)} باقی‌مانده)` : '✓'}
      </button>
      <button type="button" className="btn secondary" disabled={fresh === lesson.vocab.length} onClick={() => start('تمرین واژگان', vocabPracticeSession(levelId, lesson, mem, { pool }))}>تمرین واژه‌های خوانده‌شده</button>
    </div>
    <input className="search" type="search" placeholder="جست‌وجو در واژه‌ها…" value={filter} onChange={e => setFilter(e.target.value)} />
    <p className="legend"><span className="article art-der">der</span> مذکر · <span className="article art-das">das</span> خنثی · <span className="article art-die">die</span> مؤنث</p>
    {groups.map(([g, words]) => <div key={g} className="card vocab-group">
      <De as="h3">{g}</De>
      <ul className="vocab-list">
        {words.map(w => {
          const s = wordStrength(w);
          return <li key={w.id}>
            <span className={`dot ${s === null ? 'new' : s > 0.6 ? 'strong' : s > 0.25 ? 'mid' : 'weak'}`} title={s === null ? 'هنوز تمرین نشده' : `تسلط ${pct(s)}`} />
            <Word w={w} />
            <span className="fa">{w.fa}</span>
            <SpeakButton small text={w.type === 'noun' && w.article ? `${w.article} ${w.de}` : w.de} />
            {(w.example || w.note) && <details className="more"><summary aria-label="بیشتر">…</summary>
              {w.note && <p className="muted">{w.note}</p>}
              {w.example && <><De as="p">{w.example.de}</De><p className="muted">{w.example.fa}</p></>}
            </details>}
          </li>;
        })}
      </ul>
    </div>)}
  </section>;
}

function Grammar({ levelId, lesson }) {
  const mem = useMemory();
  const start = useStartSession();
  const key = lessonKey(levelId, lesson);
  return <section>
    {lesson.grammar.map(g => {
      const prog = progressOf(g.drills.map((_, i) => `${key}/g/${g.id}/${i}`), mem);
      return <article key={g.id} className="card grammar">
        <header className="grammar-head">
          <div><De as="h3">{g.title}</De><p className="muted">{g.titleFa}</p></div>
          <button type="button" className="btn small" onClick={() => start(g.titleFa, grammarSession(levelId, lesson, g))}>تمرین ({faNum(g.drills.length)})</button>
        </header>
        <Bar value={prog.done} label={g.titleFa} />
        {g.explainFa.map((para, i) => <p key={i} className="explain-p">{para}</p>)}
        {(g.tables || []).map((t, i) => <div className="table-wrap" key={i}><table dir="ltr" lang="de">
          <thead><tr>{t.head.map((h, k) => <th key={k}>{h}</th>)}</tr></thead>
          <tbody>{t.rows.map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
        </table></div>)}
        {g.examples?.length > 0 && <ul className="examples">
          {g.examples.map((ex, i) => <li key={i}><De>{ex.de}</De><SpeakButton small text={ex.de} /><span className="muted">{ex.fa}</span></li>)}
        </ul>}
        {g.tipsFa?.length > 0 && <div className="tips">{g.tipsFa.map((t, i) => <p key={i}>⚠️ {t}</p>)}</div>}
      </article>;
    })}
    {lesson.verbs?.length > 0 && <article className="card grammar">
      <header className="grammar-head">
        <div><h3>صرف فعل‌های این درس</h3><p className="muted">ich · du · er/sie/es · wir · ihr · sie/Sie</p></div>
        <button type="button" className="btn small" onClick={() => start('صرف فعل', verbSession(levelId, lesson, lesson.verbs))}>تمرین صرف</button>
      </header>
      <div className="table-wrap"><table dir="ltr" lang="de" className="verbs-table">
        <thead><tr><th></th>{lesson.verbs.map(v => <th key={v.inf}>{v.inf}<br /><small dir="rtl">{v.fa}</small></th>)}</tr></thead>
        <tbody>{['ich', 'du', 'er/sie/es', 'wir', 'ihr', 'sie/Sie'].map((p, i) => <tr key={p}><th>{p}</th>{lesson.verbs.map(v => <td key={v.inf}>{v.praesens[i]}</td>)}</tr>)}
          {lesson.verbs.some(v => v.perfekt) && <tr><th>Perfekt</th>{lesson.verbs.map(v => <td key={v.inf}>{v.perfekt || '—'}</td>)}</tr>}
        </tbody>
      </table></div>
    </article>}
  </section>;
}

function Exercises({ levelId, lesson, book }) {
  const mem = useMemory();
  const start = useStartSession();
  const key = lessonKey(levelId, lesson);
  const list = lesson.exercises.filter(e => e.book === book);
  if (!list.length) return <Empty icon="📘" title="تمرینی ثبت نشده است" />;
  return <section>
    <p className="muted">ترتیب و شمارهٔ تمرین‌ها مطابق کتاب است. هر خطا در دفتر خطا ثبت می‌شود.</p>
    <ul className="exercise-list">
      {list.map(ex => {
        const prog = progressOf(ex.items.map((_, i) => `${key}/x/${ex.id}/${i}`), mem);
        const open = ex.items.filter((_, i) => mem.items[`${key}/x/${ex.id}/${i}`]?.open).length;
        return <li key={ex.id}>
          <button type="button" className="card exercise" onClick={() => start(`${book} ${ex.ref} · Lektion ${lesson.id}`, exerciseSession(levelId, lesson, ex), { requeue: true })}>
            <span className={`ex-ref ${prog.done >= 1 ? 'done' : ''}`}>{ex.ref}</span>
            <span className="ex-main">
              <De className="ex-instr">{ex.instruction}</De>
              <span className="muted">{ex.instructionFa}</span>
              <span className="ex-meta">ص {faNum(ex.page)} · {faNum(ex.items.length)} مورد{ex.audio ? ' · 🎧' : ''}{open ? <b className="tag-bad"> · {faNum(open)} خطا</b> : ''}</span>
            </span>
            <span className="ex-pct">{pct(prog.done)}</span>
          </button>
        </li>;
      })}
    </ul>
  </section>;
}

function Phrases({ levelId, lesson }) {
  const start = useStartSession();
  const groups = useMemo(() => {
    const g = new Map();
    for (const p of lesson.phrases || []) { if (!g.has(p.group)) g.set(p.group, []); g.get(p.group).push(p); }
    return [...g];
  }, [lesson]);
  if (!groups.length) return <Empty icon="💬" title="عبارتی ثبت نشده است" />;
  return <section>
    <div className="actions"><button type="button" className="btn" onClick={() => start('تمرین گفتاری', phraseQuestions(levelId, lesson))}>🎙️ تمرین تلفظ عبارت‌ها</button></div>
    {groups.map(([g, ps]) => <div className="card" key={g}>
      <De as="h3">{g}</De>
      <ul className="phrases">{ps.map((p, i) => <li key={i}><De>{p.de}</De><SpeakButton small text={p.de} /><span className="muted">{p.fa}</span></li>)}</ul>
    </div>)}
  </section>;
}
