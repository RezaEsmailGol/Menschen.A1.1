import React, { useMemo, useRef, useState } from 'react';
import { catalog } from '../content/index.js';
import { tagLabel, GRAMMAR_TAGS } from '../content/tags.js';
import { useMemory, updateSettings, exportBackup, importBackup, resetMemory } from '../engine/store.js';
import { dueIds, openMistakeIds, weakTags, latestMistakes, streakDays, dayKey, xpOf } from '../engine/memory.js';
import { reviewSession, weakSession, progressOf } from '../engine/sessions.js';
import { lessonKey } from '../engine/questions.js';
import { wordRows, wordStats } from '../engine/words.js';
import { say } from '../speech/speech.js';
import { Bar, De, Link, Empty, faNum, pct } from './common.jsx';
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
    };
  }, [mem]);
}

export function LevelOverview({ levelId, compact }) {
  const mem = useMemory();
  const level = catalog.level(levelId) || defaultLevel();
  if (!level) return <Empty title="محتوایی یافت نشد" />;
  return <div className={compact ? '' : 'page'}>
    {!compact && <header className="page-head"><h1>{level.book}</h1><p className="muted">۱۲ درس در ۴ ماژول، دقیقاً مطابق ترتیب کتاب</p></header>}
    {compact && <h2 className="section-title">کتاب، درس به درس</h2>}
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

const TRAINER_LINKS = [
  ['/akkusativ', '🎯', 'آکوزاتیو', 'فعل و مفعول: einen, den, mich'], ['/uhr', '🕰️', 'ساعت', 'خواندن، شنیدن و چیدن عقربه‌ها'], ['/zeit', '🗓️', 'روز، ماه، اوقات روز', 'am Montag, im Juli, in der Nacht'],
  ['/zahlen', '🔢', 'اعداد', 'خواندن، املا، قیمت و سال'], ['/verben', '🔁', 'فعل‌های بی‌قاعده', 'صرف کامل فعل‌های کتاب'], ['/kurs', '👩‍🏫', 'کلاس استاد', 'تختهٔ کلاس، جلسه به جلسه'],
];

export function Practice() {
  const mem = useMemory();
  const start = useStartSession();
  const s = useStats(mem);
  const level = defaultLevel();
  return <div className="page">
    <header className="page-head"><h1>تمرین</h1></header>
    <div className="mode-grid wide">
      {TRAINER_LINKS.map(([to, icon, title, sub]) => <Link key={to} to={to} className="mode"><span className="mode-icon" aria-hidden>{icon}</span><b>{title}</b><Text className="muted">{sub}</Text></Link>)}
    </div>
    <h2 className="section-title">مرور</h2>
    <div className="mode-grid wide">
      <button type="button" className="mode" disabled={!s.due} onClick={() => start('مرور امروز', reviewSession(catalog, mem))}><span className="mode-icon" aria-hidden>📬</span><b>مرور فاصله‌دار</b><span className="muted">{s.due ? `${faNum(s.due)} مورد آماده` : 'فعلاً چیزی برای مرور نیست'}</span></button>
      <button type="button" className="mode" disabled={!s.open && !s.weak.length} onClick={() => start('تمرین نقاط ضعف', weakSession(catalog, mem))}><span className="mode-icon" aria-hidden>🩹</span><b>نقاط ضعف</b><span className="muted">{s.open || s.weak.length ? `${faNum(s.open)} خطای باز و ${faNum(s.weak.length)} مبحث ضعیف` : 'هنوز خطایی ثبت نشده'}</span></button>
    </div>
    {s.weak.length > 0 && <section className="card">
      <h2>مباحثی که بیشتر اشتباه می‌کنی</h2>
      <ul className="weak-tags">
        {s.weak.slice(0, 6).map(t => <li key={t.tag}>
          <span>{tagLabel(t.tag)}</span>
          <Bar value={t.ema} tone="bad" label={tagLabel(t.tag)} />
          <small className="muted">{faNum(t.wrong)} خطا از {faNum(t.total)}</small>
          {GRAMMAR_TAGS[t.tag] && <Link className="link-btn" to={`/${GRAMMAR_TAGS[t.tag].lesson}/grammatik`}>درسنامه</Link>}
        </li>)}
      </ul>
    </section>}
    <LevelOverview levelId={level.id} compact />
  </div>;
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

const TEST_NAMES = { akk: 'آکوزاتیو', uhr: 'ساعت', kal: 'روز، ماه و اوقات روز', zahl: 'اعداد', verb: 'فعل‌های بی‌قاعده', kurs: 'کلاس استاد', 'woerter-alle': 'واژه‌های همهٔ درس‌ها' };
function testName(k) {
  if (TEST_NAMES[k]) return TEST_NAMES[k];
  const word = /^woerter-(\d+)$/.exec(k), lesson = /\/(\d+)$/.exec(k);
  return word ? `واژه‌های درس ${faNum(word[1])}` : lesson ? `آزمون درس ${faNum(lesson[1])}` : null;
}

export function Settings() {
  const mem = useMemory();
  const s = useStats(mem);
  const words = useMemo(() => wordStats(wordRows(defaultLevel()), mem), [mem]);
  const tests = Object.entries(mem.tests || {}).filter(([k]) => testName(k)).sort((a, b) => b[1].at - a[1].at);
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
      <div className="card stat"><b>{faNum(xpOf(mem))}</b><span>امتیاز</span></div>
      <div className="card stat"><b>{pct(totals.answers ? totals.correct / totals.answers : 0)}</b><span>دقت</span></div>
      <div className="card stat"><b>{faNum(words.known)}</b><span>واژه‌ای که بلدی</span></div>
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
    {tests.length > 0 && <section className="card">
      <h3>نتیجهٔ تست‌ها</h3>
      <ul className="test-list">{tests.map(([k, t]) => <li key={k}><span>{testName(k)}</span><Bar value={t.best} tone={t.best >= 0.8 ? 'ok' : 'gold'} label={testName(k)} /><small>بهترین {pct(t.best)}، {faNum(t.count)} بار</small></li>)}</ul>
    </section>}
    <section className="card settings">
      <h3>تنظیمات</h3>
      <label className="switch"><input type="checkbox" checked={mem.settings.sound !== false} onChange={e => updateSettings({ sound: e.target.checked })} /> صدای درست و اشتباه</label>
      <label className="switch"><input type="checkbox" checked={mem.settings.autoSpeak !== false} onChange={e => updateSettings({ autoSpeak: e.target.checked })} /> پخش خودکار تلفظ</label>
      <label className="switch"><input type="checkbox" checked={mem.settings.mic !== false} onChange={e => updateSettings({ mic: e.target.checked })} /> تمرین تلفظ با میکروفون در درس واژه‌ها</label>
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
