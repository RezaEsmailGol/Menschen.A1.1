import React, { useMemo, useRef, useState } from 'react';
import { catalog } from '../content/index.js';
import { tagLabel, GRAMMAR_TAGS } from '../content/tags.js';
import { useMemory, updateSettings, exportBackup, importBackup, resetMemory } from '../engine/store.js';
import { dueIds, openMistakeIds, weakTags, latestMistakes, streakDays, dayKey, strength } from '../engine/memory.js';
import { reviewSession, weakSession, verbSession, progressOf } from '../engine/sessions.js';
import { lessonKey, vocabQuestion, facetsFor, shuffle } from '../engine/questions.js';
import { say } from '../speech/speech.js';
import { Bar, De, Link, SpeakButton, Word, Empty, faNum, pct } from './common.jsx';
import { Text } from './Question.jsx';
import { useStartSession } from './Session.jsx';

const defaultLevel = () => catalog.levels[0];

function useStats(mem) {
  return useMemo(() => {
    const now = Date.now();
    return {
      due: dueIds(mem, now).filter(id => !id.includes('/p/') && catalog.question(id)?.type !== 'speak').length,
      open: openMistakeIds(mem).length,
      weak: weakTags(mem).filter(t => !t.tag.startsWith('s:')),
      streak: streakDays(mem, now),
      today: mem.days[dayKey(now)] || { answers: 0, correct: 0 },
      known: Object.values(mem.items).filter(it => strength(it) >= 0.6).length,
    };
  }, [mem]);
}

export function Home() {
  const mem = useMemory();
  const start = useStartSession();
  const s = useStats(mem);
  const level = defaultLevel();
  const last = mem.lastLesson && catalog.entry(mem.lastLesson);
  const goal = mem.settings.dailyGoal || 30;
  return <div className="page home">
    <section className="hero">
      <div>
        <p className="eyebrow">{level?.book}</p>
        <h1>آلمانیِ امروز</h1>
        <p className="muted">{s.streak ? `${faNum(s.streak)} روز پشت سر هم تمرین کرده‌ای 🔥` : 'امروز را با چند تمرین کوتاه شروع کن.'}</p>
      </div>
      <div className="goal-ring" style={{ '--p': Math.min(1, s.today.answers / goal) }} aria-label="هدف روزانه">
        <span>{faNum(s.today.answers)}<small>/{faNum(goal)}</small></span>
      </div>
    </section>

    <div className="grid big-actions">
      <button type="button" className="card action review" disabled={!s.due} onClick={() => start('مرور امروز', reviewSession(catalog, mem))}>
        <span className="action-icon">🔁</span><b>مرور امروز</b>
        <span className="muted">{s.due ? `${faNum(s.due)} مورد آمادهٔ مرور` : 'فعلاً موردی برای مرور نیست'}</span>
      </button>
      <button type="button" className="card action weak" disabled={!s.open && !s.weak.length} onClick={() => start('تمرین نقاط ضعف', weakSession(catalog, mem))}>
        <span className="action-icon">🎯</span><b>نقاط ضعف من</b>
        <span className="muted">{s.open ? `${faNum(s.open)} خطای باز` : s.weak.length ? 'تمرین مباحث ضعیف' : 'هنوز خطایی ثبت نشده'}</span>
      </button>
      {last ? <Link className="card action continue" to={`/${last.level.id}/${last.lesson.id}`}>
        <span className="action-icon">📖</span><b>ادامهٔ درس {faNum(last.lesson.id)}</b>
        <De className="muted">{last.lesson.title}</De>
      </Link> : <Link className="card action continue" to={`/${level?.id}/1`}>
        <span className="action-icon">📖</span><b>شروع از درس ۱</b><span className="muted">Hallo! Ich bin Nicole …</span>
      </Link>}
    </div>

    {s.weak.length > 0 && <section className="card">
      <h2>مباحثی که بیشتر اشتباه می‌کنی</h2>
      <ul className="weak-tags">
        {s.weak.slice(0, 6).map(t => <li key={t.tag}>
          <span>{tagLabel(t.tag)}</span>
          <Bar value={t.ema} tone="bad" label={tagLabel(t.tag)} />
          <small className="muted">{faNum(t.wrong)} خطا از {faNum(t.total)}</small>
          {GRAMMAR_TAGS[t.tag] && <Link className="link-btn" to={lessonLinkForTag(t.tag)}>مرور درس</Link>}
        </li>)}
      </ul>
    </section>}

    <LevelOverview levelId={level?.id} compact />
  </div>;
}

function lessonLinkForTag(tag) {
  const [lv, n] = GRAMMAR_TAGS[tag].lesson.split('/');
  return `/${lv}/${n}/grammatik`;
}

export function LevelOverview({ levelId, compact }) {
  const mem = useMemory();
  const level = catalog.level(levelId) || defaultLevel();
  if (!level) return <Empty title="محتوایی یافت نشد" />;
  return <div className={compact ? '' : 'page'}>
    {!compact && <header className="page-head"><h1>{level.book}</h1><p className="muted">۱۲ درس در ۴ ماژول، دقیقاً مطابق ترتیب کتاب</p></header>}
    {compact && <h2 className="section-title">درس‌ها</h2>}
    {level.modules.map(m => <section key={m.n} className="module">
      <h3 className="module-title">Modul {m.n}</h3>
      <div className="grid lessons">
        {m.lessons.map(n => {
          const lesson = catalog.lesson(level.id, n);
          if (!lesson) return <div key={n} className="card lesson-card pending"><span className="lesson-num">{faNum(n)}</span><span className="muted">به‌زودی</span></div>;
          const ids = catalog.lessonIds(lessonKey(level.id, n));
          const p = progressOf(ids, mem);
          return <Link key={n} to={`/${level.id}/${n}`} className="card lesson-card">
            <span className="lesson-num">{faNum(n)}</span>
            <span className="lesson-info"><De className="lesson-title">{lesson.title}</De><span className="muted">{lesson.titleFa}</span>
              <Bar value={p.done} label={`پیشرفت درس ${n}`} /></span>
          </Link>;
        })}
      </div>
    </section>)}
  </div>;
}

export function Practice() {
  const mem = useMemory();
  const start = useStartSession();
  const s = useStats(mem);
  const level = defaultLevel();
  const visited = level.lessons.filter(l => mem.lessons?.[lessonKey(level.id, l)]);
  const scope = visited.length ? visited : level.lessons.slice(0, 1);
  const verbs = scope.flatMap(l => (l.verbs || []).map(v => ({ v, l })));
  const mixedWords = () => {
    const pool = catalog.pool(level.id, Math.max(...scope.map(l => l.id)));
    const qs = scope.flatMap(l => l.vocab.filter(w => mem.items[`${lessonKey(level.id, l)}/v/${w.id}/meaning`]).map(w => ({ l, w })));
    return shuffle(qs).slice(0, 20).map(({ l, w }) => { const fs = facetsFor(w); return vocabQuestion(level.id, l, w, fs[Math.floor(Math.random() * fs.length)], pool); });
  };
  const verbsQs = () => shuffle(verbs.flatMap(({ v, l }) => verbSession(level.id, l, [v], { limit: 6 }))).slice(0, 20);
  return <div className="page">
    <header className="page-head"><h1>تمرین</h1><p className="muted">همهٔ پاسخ‌ها در یک حافظهٔ واحد ثبت می‌شوند؛ هر چیزی که اشتباه کنی دوباره به تو برمی‌گردد.</p></header>
    <div className="grid practice-grid">
      <PracticeCard icon="🔁" title="مرور فاصله‌دار" sub={`${faNum(s.due)} مورد آماده`} disabled={!s.due} onClick={() => start('مرور امروز', reviewSession(catalog, mem))} />
      <PracticeCard icon="🎯" title="نقاط ضعف" sub={`${faNum(s.open)} خطای باز · ${faNum(s.weak.length)} مبحث ضعیف`} disabled={!s.open && !s.weak.length} onClick={() => start('تمرین نقاط ضعف', weakSession(catalog, mem))} />
      <PracticeCard icon="🧠" title="واژه‌های مخلوط" sub="از درس‌هایی که خوانده‌ای" disabled={!Object.keys(mem.items).some(id => id.includes('/v/'))} onClick={() => start('واژه‌های مخلوط', mixedWords())} />
      <PracticeCard icon="🔤" title="صرف فعل" sub={`${faNum(verbs.length)} فعل از درس‌های باز`} disabled={!verbs.length} onClick={() => start('صرف فعل', verbsQs())} />
    </div>
    <h2 className="section-title">تمرین هر درس</h2>
    <LevelOverview levelId={level.id} compact />
  </div>;
}

function PracticeCard({ icon, title, sub, onClick, disabled }) {
  return <button type="button" className="card action" disabled={disabled} onClick={onClick}>
    <span className="action-icon">{icon}</span><b>{title}</b><span className="muted">{sub}</span>
  </button>;
}

export function Mistakes() {
  const mem = useMemory();
  const start = useStartSession();
  const [showAll, setShowAll] = useState(false);
  const [tagFilter, setTagFilter] = useState('');
  const s = useStats(mem);
  const entries = latestMistakes(mem).filter(m => showAll || mem.items[m.id]?.open).filter(m => !tagFilter || m.tags?.includes(tagFilter));
  const byLesson = new Map();
  for (const m of entries) { if (!byLesson.has(m.lesson)) byLesson.set(m.lesson, []); byLesson.get(m.lesson).push(m); }
  return <div className="page">
    <header className="page-head">
      <h1>دفتر خطا</h1>
      <p className="muted">هر پاسخ اشتباه اینجا با «پاسخ تو» و «پاسخ درست» ثبت می‌شود. یک خطا وقتی بسته می‌شود که دو بار پشت سر هم درست جواب بدهی.</p>
    </header>
    <div className="actions">
      <button type="button" className="btn" disabled={!s.open && !s.weak.length} onClick={() => start('تمرین نقاط ضعف', weakSession(catalog, mem))}>🎯 تمرین خطاها و نقاط ضعف</button>
      <label className="toggle"><input type="checkbox" checked={showAll} onChange={e => setShowAll(e.target.checked)} /> نمایش خطاهای برطرف‌شده</label>
    </div>
    {s.weak.length > 0 && <div className="chips filter">
      <button type="button" className={`chip ${!tagFilter ? 'on' : ''}`} onClick={() => setTagFilter('')}>همه</button>
      {s.weak.map(t => <button key={t.tag} type="button" className={`chip ${tagFilter === t.tag ? 'on' : ''}`} onClick={() => setTagFilter(t.tag)}>{tagLabel(t.tag)}</button>)}
    </div>}
    {!entries.length && <Empty icon="✅" title={showAll ? 'هنوز خطایی ثبت نشده است' : 'خطای بازی نداری'}>تمرین کن؛ هر اشتباه اینجا جمع می‌شود تا هدفمند مرورش کنی.</Empty>}
    {[...byLesson].map(([lesson, list]) => {
      const entry = catalog.entry(lesson);
      return <section key={lesson} className="card">
        <h3>درس {faNum(entry?.lesson.id ?? lesson.split('/')[1])} <De className="muted">{entry?.lesson.title}</De></h3>
        <ul className="mistake-list">
          {list.map(m => {
            const it = mem.items[m.id];
            return <li key={m.id} className={it?.open ? '' : 'fixed'}>
              <div className="mistake-top">
                <small className="muted">{catalog.question(m.id)?.title || ''} · {new Date(m.at).toLocaleDateString('fa-IR')}</small>
                <small className={it?.open ? 'tag-bad' : 'tag-ok'}>{it?.open ? `${faNum(it.wrong)} بار اشتباه` : 'برطرف شد ✓'}</small>
              </div>
              {m.prompt && <p className="mistake-prompt"><Text>{m.prompt}</Text></p>}
              <div><span className="tag-bad">پاسخ تو:</span> <Text>{m.given || '—'}</Text></div>
              <div><span className="tag-ok">درست:</span> <Text>{m.expected}</Text></div>
              {m.tags?.filter(t => t.startsWith('g:')).map(t => <span key={t} className="mini-tag">{tagLabel(t)}</span>)}
            </li>;
          })}
        </ul>
      </section>;
    })}
  </div>;
}

export function Words() {
  const mem = useMemory();
  const [q, setQ] = useState('');
  const [onlyWeak, setOnlyWeak] = useState(false);
  const level = defaultLevel();
  const rows = useMemo(() => level.lessons.flatMap(l => l.vocab.map(w => ({ l, w }))), [level]);
  const ql = q.trim().toLowerCase();
  const filtered = rows.filter(({ w }) => !ql || `${w.de} ${w.fa} ${w.plural || ''}`.toLowerCase().includes(ql)).filter(({ l, w }) => {
    if (!onlyWeak) return true;
    return ['meaning', 'recall', 'article', 'plural'].some(f => mem.items[`${lessonKey(level.id, l)}/v/${w.id}/${f}`]?.open);
  });
  return <div className="page">
    <header className="page-head"><h1>واژه‌نامه</h1><p className="muted">{faNum(rows.length)} واژه از Lernwortschatz همهٔ درس‌ها</p></header>
    <input className="search" type="search" placeholder="جست‌وجو به آلمانی یا فارسی…" value={q} onChange={e => setQ(e.target.value)} />
    <label className="toggle"><input type="checkbox" checked={onlyWeak} onChange={e => setOnlyWeak(e.target.checked)} /> فقط واژه‌هایی که اشتباه کرده‌ام</label>
    <ul className="card vocab-list dictionary">
      {filtered.slice(0, 300).map(({ l, w }) => <li key={`${l.id}-${w.id}`}>
        <Word w={w} /><span className="fa">{w.fa}</span>
        <Link className="mini-tag" to={`/${level.id}/${l.id}/wortschatz`}>درس {faNum(l.id)}</Link>
        <SpeakButton small text={w.type === 'noun' && w.article ? `${w.article} ${w.de}` : w.de} />
      </li>)}
    </ul>
    {filtered.length > 300 && <p className="muted">{faNum(filtered.length - 300)} مورد دیگر — جست‌وجو را دقیق‌تر کن.</p>}
  </div>;
}

export function Settings() {
  const mem = useMemory();
  const s = useStats(mem);
  const fileRef = useRef(null);
  const [msg, setMsg] = useState('');
  const totals = Object.values(mem.days).reduce((a, d) => ({ answers: a.answers + d.answers, correct: a.correct + d.correct }), { answers: 0, correct: 0 });
  const last14 = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 13 + i); return { k: dayKey(d.getTime()), d }; });
  const max = Math.max(10, ...last14.map(x => mem.days[x.k]?.answers || 0));
  const download = () => {
    const blob = new Blob([exportBackup()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `menschen-backup-${dayKey()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return <div className="page">
    <header className="page-head"><h1>پیشرفت و تنظیمات</h1></header>
    <div className="grid stats">
      <div className="card stat"><b>{faNum(s.streak)}</b><span>روز پیاپی</span></div>
      <div className="card stat"><b>{faNum(totals.answers)}</b><span>کل پاسخ‌ها</span></div>
      <div className="card stat"><b>{pct(totals.answers ? totals.correct / totals.answers : 0)}</b><span>دقت</span></div>
      <div className="card stat"><b>{faNum(s.known)}</b><span>مورد تثبیت‌شده</span></div>
    </div>
    <section className="card">
      <h3>۱۴ روز اخیر</h3>
      <div className="chart" role="img" aria-label="نمودار پاسخ‌های روزانه">
        {last14.map(({ k, d }) => {
          const day = mem.days[k] || { answers: 0, correct: 0 };
          return <div key={k} className="col" title={`${d.toLocaleDateString('fa-IR')}: ${day.answers}`}>
            <span className="col-bar" style={{ height: `${(day.answers / max) * 100}%` }}><span className="col-ok" style={{ height: day.answers ? `${(day.correct / day.answers) * 100}%` : 0 }} /></span>
            <small>{d.toLocaleDateString('fa-IR', { weekday: 'narrow' })}</small>
          </div>;
        })}
      </div>
    </section>
    <section className="card settings">
      <h3>تنظیمات</h3>
      <label>سرعت تلفظ: {faNum(mem.settings.ttsRate)}
        <input type="range" min="0.5" max="1.2" step="0.05" value={mem.settings.ttsRate} onChange={e => updateSettings({ ttsRate: Number(e.target.value) })} />
      </label>
      <button type="button" className="btn small secondary" onClick={() => say('Guten Tag! Wie geht es Ihnen?')}>آزمایش صدا</button>
      <label>هدف روزانه (تعداد پاسخ)
        <input type="number" min="5" max="300" value={mem.settings.dailyGoal} onChange={e => updateSettings({ dailyGoal: Math.max(5, Number(e.target.value) || 30) })} />
      </label>
    </section>
    <section className="card settings">
      <h3>پشتیبان‌گیری</h3>
      <p className="muted">داده‌ها فقط در همین مرورگر ذخیره می‌شوند. برای انتقال به دستگاه دیگر، فایل پشتیبان بگیر.</p>
      <div className="actions">
        <button type="button" className="btn secondary" onClick={download}>دانلود فایل پشتیبان</button>
        <button type="button" className="btn secondary" onClick={() => fileRef.current?.click()}>بازیابی از فایل</button>
        <input ref={fileRef} type="file" accept="application/json" hidden onChange={async e => {
          const f = e.target.files?.[0]; if (!f) return;
          try { importBackup(await f.text()); setMsg('بازیابی انجام شد ✓'); } catch (err) { setMsg(err.message); }
          e.target.value = '';
        }} />
        <button type="button" className="btn danger" onClick={() => { if (window.confirm('همهٔ پیشرفت و دفتر خطا پاک شود؟ این کار برگشت‌پذیر نیست.')) resetMemory(); }}>پاک کردن همه</button>
      </div>
      {msg && <p role="status">{msg}</p>}
    </section>
  </div>;
}
