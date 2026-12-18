import React, { useEffect } from 'react';
import { catalog } from './content/index.js';
import { dayKey, streakDays, xpOf } from './engine/memory.js';
import { useMemory } from './engine/store.js';
import { Link, usePath, Empty, faNum } from './ui/common.jsx';
import { SessionProvider } from './ui/Session.jsx';
import Home from './ui/Path.jsx';
import LessonPage from './ui/LessonPage.jsx';
import WordsPage from './ui/WordsPage.jsx';
import { AkkusativPage, KursPage, UhrPage, VerbenPage, ZahlenPage, ZeitPage } from './ui/trainers.jsx';
import { LevelOverview, Practice, Mistakes, Settings } from './ui/pages.jsx';

const NAV = [
  ['/', 'مسیر', '🗺️'], ['/words', 'کلمات', '🔤'], ['/practice', 'تمرین', '🎯'], ['/mistakes', 'خطاها', '📝'], ['/settings', 'پیشرفت', '📈'],
];
const PAGES = {
  lessons: () => <LevelOverview levelId={catalog.levels[0]?.id} />, words: () => <WordsPage />, practice: () => <Practice />, mistakes: () => <Mistakes />, settings: () => <Settings />,
  akkusativ: () => <AkkusativPage />, uhr: () => <UhrPage />, zeit: () => <ZeitPage />, zahlen: () => <ZahlenPage />, verben: () => <VerbenPage />, kurs: () => <KursPage />,
};
const UNDER_PRACTICE = ['akkusativ', 'uhr', 'zeit', 'zahlen', 'verben', 'kurs'];

function route(path) {
  const [a, b, c] = path.split('/').filter(Boolean);
  if (!a) return <Home />;
  if (Object.hasOwn(PAGES, a)) return PAGES[a]();
  if (catalog.level(a)) {
    if (!b) return <LevelOverview levelId={a} />;
    const tab = ['wortschatz', 'grammatik', 'kb', 'ab', 'kommunikation'].includes(c) ? c : '';
    return <LessonPage levelId={a} n={b} tab={tab} />;
  }
  return <Empty icon="🧭" title="صفحه پیدا نشد"><Link to="/">بازگشت به مسیر</Link></Empty>;
}

function Stats() {
  const mem = useMemory();
  const today = mem.days[dayKey()]?.answers || 0, goal = mem.settings.dailyGoal || 30;
  const streak = streakDays(mem);
  return <div className="top-stats">
    <span className={today ? 'lit' : ''} title="روزهای پشت سر هم"><i aria-hidden>🔥</i>{faNum(streak)}</span>
    <span title="امتیاز"><i aria-hidden>⭐</i>{faNum(xpOf(mem))}</span>
    <span title="هدف امروز"><i aria-hidden>🎯</i>{faNum(Math.min(today, goal))}/{faNum(goal)}</span>
  </div>;
}

export default function App() {
  const path = usePath();
  const first = path.split('/')[1];
  const active = UNDER_PRACTICE.includes(first) ? '/practice' : NAV.slice(1).find(([p]) => path === p)?.[0] || (path === '/' || catalog.level(first) ? '/' : '');
  useEffect(() => { document.title = 'Menschen Trainer'; }, [path]);
  const links = withIcon => NAV.map(([p, label, icon]) => <Link key={p} to={p} className={active === p ? 'on' : ''} aria-current={active === p ? 'page' : undefined}>{withIcon && <span aria-hidden>{icon}</span>}{label}</Link>);
  return <SessionProvider>
    <a href="#main" className="skip">رفتن به محتوا</a>
    <header className="topbar">
      <Link to="/" className="brand"><span className="flag" aria-hidden /><span>Menschen <b>Trainer</b></span></Link>
      <nav className="topnav" aria-label="منوی اصلی">{links(false)}</nav>
      <Stats />
    </header>
    <main id="main">{route(path)}</main>
    <nav className="bottomnav" aria-label="منوی پایین">{links(true)}</nav>
  </SessionProvider>;
}
