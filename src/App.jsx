import React, { useEffect } from 'react';
import { catalog } from './content/index.js';
import { Link, usePath, Empty } from './ui/common.jsx';
import { SessionProvider } from './ui/Session.jsx';
import LessonPage from './ui/LessonPage.jsx';
import { Home, LevelOverview, Practice, Mistakes, Words, Settings } from './ui/pages.jsx';

const NAV = [
  ['/', 'خانه', '🏠'], ['/lessons', 'درس‌ها', '📚'], ['/practice', 'تمرین', '🎯'],
  ['/mistakes', 'دفتر خطا', '📝'], ['/words', 'واژه‌نامه', '🔎'], ['/settings', 'پیشرفت', '📈'],
];

function route(path) {
  const parts = path.split('/').filter(Boolean);
  if (!parts.length) return <Home />;
  const [a, b, c] = parts;
  switch (a) {
    case 'lessons': return <LevelOverview levelId={catalog.levels[0]?.id} />;
    case 'practice': return <Practice />;
    case 'mistakes': return <Mistakes />;
    case 'words': return <Words />;
    case 'settings': return <Settings />;
  }
  if (catalog.level(a)) {
    if (!b) return <LevelOverview levelId={a} />;
    const tab = ['wortschatz', 'grammatik', 'kb', 'ab', 'kommunikation'].includes(c) ? c : '';
    return <LessonPage levelId={a} n={b} tab={tab} />;
  }
  return <Empty icon="🧭" title="صفحه پیدا نشد"><Link to="/">بازگشت به خانه</Link></Empty>;
}

export default function App() {
  const path = usePath();
  const active = NAV.slice(1).find(([p]) => path.startsWith(p))?.[0] || (path === '/' ? '/' : catalog.level(path.split('/')[1]) ? '/lessons' : '');
  useEffect(() => { document.title = 'Menschen Trainer'; }, [path]);
  return <SessionProvider>
    <a href="#main" className="skip">رفتن به محتوا</a>
    <header className="topbar">
      <Link to="/" className="brand"><span className="flag" aria-hidden /> Menschen <b>Trainer</b></Link>
      <nav className="topnav" aria-label="منوی اصلی">
        {NAV.map(([p, label]) => <Link key={p} to={p} className={active === p ? 'on' : ''} aria-current={active === p ? 'page' : undefined}>{label}</Link>)}
      </nav>
    </header>
    <main id="main">{route(path)}</main>
    <nav className="bottomnav" aria-label="منوی پایین">
      {NAV.filter(([p]) => p !== '/words').map(([p, label, icon]) => <Link key={p} to={p} className={active === p ? 'on' : ''} aria-current={active === p ? 'page' : undefined}><span aria-hidden>{icon}</span>{label}</Link>)}
    </nav>
  </SessionProvider>;
}
