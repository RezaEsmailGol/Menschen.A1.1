// The word hub: new words, smart review, word games, dictation, a test and the dictionary.
import React, { useMemo, useState } from 'react';
import { catalog } from '../content/index.js';
import { emojiOf } from '../content/emoji.js';
import { markLessonVisit, markTest, useMemory } from '../engine/store.js';
import { lessonKey } from '../engine/questions.js';
import { isNew, isOpen, LEVEL_FA, smartWords, wordChunks, wordGame, wordLesson, wordLevel, wordRows, wordStats, wordTest } from '../engine/words.js';
import { De, Empty, LevelPips, Link, SpeakButton, Word, faNum, pct } from './common.jsx';
import { useStartSession } from './Session.jsx';

const GAMES = [
  ['sprechen', '🗣️', 'فلش‌کارت گفتاری', 'فارسی را ببین، آلمانی را بگو'], ['pairs', '🃏', 'جفت‌یابی', 'واژه و معنی'], ['picture', '🖼️', 'تصویر', 'کدام تصویر است؟'], ['hear', '👂', 'شنیدن', 'بشنو و معنی را پیدا کن'], ['article', '🚦', 'der, das, die', 'حرف تعریف اسم‌ها'],
  ['spell', '🧱', 'ساختن واژه', 'با کاشی حرف‌ها'], ['recall', '✍️', 'فارسی به آلمانی', 'از حفظ بنویس'], ['listen', '📝', 'املای واژه', 'بشنو و بنویس'], ['diktat', '🎧', 'املای جمله', 'جمله را بشنو و بنویس'],
  ['satz', '🧩', 'جمله‌سازی', 'واژه در جمله'], ['plural', '👥', 'جمع', 'شکل جمع با die'], ['lesen', '🎙️', 'بلند خواندن', 'بخوان؛ تلفظ سنجیده می‌شود'],
];

export default function WordsPage() {
  const mem = useMemory();
  const start = useStartSession();
  const level = catalog.levels[0];
  const lastId = Number(mem.lastLesson?.split('/')[1]) || 1;
  const [scope, setScope] = useState(lastId); // lesson number or 0 = all lessons
  const rows = useMemo(() => wordRows(level, scope ? [catalog.lesson(level.id, scope)] : level.lessons), [level, scope]);
  const stats = useMemo(() => wordStats(rows, mem), [rows, mem]);
  const pool = useMemo(() => catalog.pool(level.id, scope || Infinity), [level, scope]);
  const testName = `woerter-${scope || 'alle'}`, best = mem.tests?.[testName]?.best;

  const learnNew = () => {
    for (const lesson of scope ? [catalog.lesson(level.id, scope)] : level.lessons) {
      const key = lessonKey(level.id, lesson);
      const chunk = wordChunks(lesson).find(c => c.some(w => isNew(mem, key, w)));
      if (!chunk) continue;
      const fresh = chunk.filter(w => isNew(mem, key, w));
      markLessonVisit(key);
      start(`واژه‌های جدید درس ${faNum(lesson.id)}`, wordLesson(level.id, lesson, fresh, mem, { pool: catalog.pool(level.id, lesson.id) }));
      return;
    }
  };
  return <div className="page words-page">
    <header className="page-head"><h1>کلمات</h1></header>
    <div className="scope" role="group" aria-label="محدودهٔ واژه‌ها">
      <button type="button" className={`chip ${!scope ? 'on' : ''}`} aria-pressed={!scope} onClick={() => setScope(0)}>همهٔ درس‌ها</button>
      {level.lessons.map(l => <button key={l.id} type="button" className={`chip ${scope === l.id ? 'on' : ''}`} aria-pressed={scope === l.id} aria-label={`درس ${l.id}`} onClick={() => setScope(l.id)}>{faNum(l.id)}</button>)}
    </div>

    <section className="word-hero">
      <p className="word-count"><b>{faNum(stats.known)}</b> از {faNum(stats.total)} واژه را بلدی</p>
      <div className="level-bar" role="img" aria-label={stats.levels.map((n, i) => `${LEVEL_FA[i]}: ${n}`).join('، ')}>
        {stats.levels.map((n, i) => n > 0 && <span key={i} className={`lv-${i}`} style={{ flexGrow: n }} />).reverse()}
      </div>
      <ul className="level-legend">{stats.levels.map((n, i) => <li key={i}><i className={`lv-${i}`} />{LEVEL_FA[i]} <b>{faNum(n)}</b></li>).reverse()}</ul>
      <div className="actions">
        <button type="button" className="btn" disabled={!stats.levels[0]} onClick={learnNew}>{stats.levels[0] ? 'یادگیری واژه‌های جدید' : 'همهٔ واژه‌ها را دیده‌ای'}</button>
        <button type="button" className="btn secondary" disabled={!stats.met} onClick={() => start('مرور هوشمند', smartWords(level.id, rows, mem, { pool }))}>مرور هوشمند{stats.due ? ` (${faNum(stats.due)})` : ''}</button>
        <button type="button" className="btn secondary" onClick={() => start('تست واژه‌ها', wordTest(level.id, rows, mem, { pool }), { requeue: false, onFinish: s => markTest(testName, s) })}>تست ۲۰ سؤالی{best !== undefined ? `، بهترین ${pct(best)}` : ''}</button>
      </div>
    </section>

    <h2 className="section-title">بازی با واژه‌ها</h2>
    <div className="mode-grid">
      {GAMES.map(([id, icon, title, sub]) => <button key={id} type="button" className="mode" onClick={() => start(title, wordGame(level.id, rows, mem, id, { pool }))}>
        <span className="mode-icon" aria-hidden>{icon}</span><b>{title}</b><span className="muted">{sub}</span></button>)}
    </div>
    <Dictionary level={level} rows={rows} mem={mem} />
  </div>;
}

function Dictionary({ level, rows, mem }) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('');
  const ql = q.trim().toLowerCase();
  const list = rows.filter(({ w }) => !ql || `${w.de} ${w.fa} ${w.plural || ''}`.toLowerCase().includes(ql))
    .filter(({ key, w }) => filter === 'open' ? isOpen(mem, key, w) : filter === 'new' ? isNew(mem, key, w) : filter === 'known' ? wordLevel(mem, key, w) >= 4 : true);
  return <section>
    <h2 className="section-title">واژه‌نامه</h2>
    <input className="search" type="search" aria-label="جست‌وجو در واژه‌نامه" placeholder="جست‌وجو به آلمانی یا فارسی" value={q} onChange={e => setQ(e.target.value)} />
    <div className="chips filter">{[['', 'همه'], ['open', 'اشتباه‌ها'], ['new', 'جدید'], ['known', 'بلدم']].map(([id, label]) => <button key={id} type="button" className={`chip ${filter === id ? 'on' : ''}`} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}</div>
    {!list.length ? <Empty icon="🔎" title="واژه‌ای با این شرط نیست" />
      : <ul className="card vocab-list dictionary">
        {list.slice(0, 200).map(({ l, w, key }) => <li key={`${l.id}-${w.id}`}>
          <SpeakButton small text={w.type === 'noun' && w.article ? `${w.article} ${w.de}` : w.de} />
          <span className="dict-emoji" aria-hidden>{emojiOf(w)}</span>
          <Word w={w} /><span className="fa">{w.fa}</span>
          <LevelPips level={wordLevel(mem, key, w)} />
          <Link className="mini-tag" to={`/${level.id}/${l.id}/wortschatz`}>درس {faNum(l.id)}</Link>
          {w.example && <details className="more"><summary>مثال</summary><De as="p">{w.example.de}</De><p className="muted">{w.example.fa}</p></details>}
        </li>)}
      </ul>}
    {list.length > 200 && <p className="muted">{faNum(list.length - 200)} واژهٔ دیگر. برای دیدنشان یک درس را انتخاب یا جست‌وجو کن.</p>}
  </section>;
}
