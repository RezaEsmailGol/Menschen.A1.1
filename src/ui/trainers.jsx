// Pages for the big topics: Akkusativ, clock, calendar, numbers, irregular verbs and the teacher's lessons.
import React, { useMemo, useState } from 'react';
import { catalog, KURS_GROUP } from '../content/index.js';
import { IRREGULAR, PRAETERITUM, VERB_GROUPS } from '../content/a1.1/unregelmaessig.js';
import { markTest, useMemory } from '../engine/store.js';
import { AKK_TOPICS, regularForm, trainerIds, trainerSession, trainerTest, uhrMinuteStats, UHR_MODES, VERB_MODES } from '../engine/trainers.js';
import { KAL_TOPICS, MONTHS, SEASONS } from '../engine/calendar.js';
import { zahlHint, zahlwort, ziffern, ZAHL_MODES, ZAHL_SETS, digitsOnly } from '../engine/numbers.js';
import { DAYTIMES, daytimeOf, digital, formalTime, informalTime, WEEKDAYS } from '../engine/time.js';
import { PERSONS, lessonKey } from '../engine/questions.js';
import { grammarSession, progressOf } from '../engine/sessions.js';
import { wordGame, wordLesson, isNew } from '../engine/words.js';
import { say } from '../speech/speech.js';
import { Bar, De, Link, SpeakButton, faNum, pct } from './common.jsx';
import { ClockFace, SkyScene, WeekStrip } from './visuals.jsx';
import { GrammarBody } from './GrammarBody.jsx';
import { useStartSession } from './Session.jsx';

const rightCount = (ids, mem) => ids.reduce((n, id) => n + (mem.items[id]?.right ? 1 : 0), 0);
const accuracy = (ids, mem) => { let r = 0, t = 0; for (const id of ids) { const it = mem.items[id]; if (it) { r += it.right; t += it.right + it.wrong; } } return t ? r / t : null; };

/** modes: [{ id, icon, fa, de, ids }] */
function Modes({ name, title, modes, test }) {
  const mem = useMemory();
  const start = useStartSession();
  const best = mem.tests?.[name];
  const all = modes.flatMap(m => m.ids);
  return <section>
    <h2 className="section-title">تمرین</h2>
    <div className="mode-grid">
      <button type="button" className="mode main" onClick={() => start(title, trainerSession(all, mem, { limit: 15 }))}>
        <span className="mode-icon" aria-hidden>🎲</span><b>مخلوط</b><span className="muted">۱۵ سؤال، از ضعیف‌ها شروع می‌شود</span>
      </button>
      {modes.map(m => { const a = accuracy(m.ids, mem); return <button key={m.id} type="button" className="mode" onClick={() => start(m.fa, trainerSession(m.ids, mem))}>
        <span className="mode-icon" aria-hidden>{m.icon}</span><b>{m.fa}</b><De className="muted">{m.de}</De>
        {a !== null && <small>دقت {pct(a)}، {faNum(rightCount(m.ids, mem))} مورد درست</small>}
      </button>; })}
      {test !== false && <button type="button" className="mode test" onClick={() => start(`تست ${title}`, trainerTest(modes.map(m => m.ids)), { requeue: false, onFinish: s => markTest(name, s) })}>
        <span className="mode-icon" aria-hidden>🏆</span><b>تست ۲۰ سؤالی</b>
        <span className="muted">{best ? `بهترین نمره ${pct(best.best)}، آخرین ${pct(best.last)}` : 'هر سؤال فقط یک بار'}</span>
      </button>}
    </div>
  </section>;
}

function Head({ title, de, children }) {
  return <header className="page-head"><h1>{title}</h1><De as="p" className="page-de">{de}</De>{children && <p>{children}</p>}</header>;
}

// ================= Akkusativ =================
const AKK_TABLE = [['m', 'der', 'den', 'ein', 'einen', 'kein', 'keinen', 'er', 'ihn'], ['f', 'die', 'die', 'eine', 'eine', 'keine', 'keine', 'sie', 'sie'], ['n', 'das', 'das', 'ein', 'ein', 'kein', 'kein', 'es', 'es'], ['pl', 'die', 'die', '–', '–', 'keine', 'keine', 'sie', 'sie']];
export function AkkusativPage() {
  return <div className="page">
    <Head title="آکوزاتیو" de="Ich brauche einen Stuhl.">مفعول در آلمانی Akkusativ می‌گیرد. فقط مذکر عوض می‌شود؛ بقیه همان می‌مانند.</Head>
    <div className="table-wrap card"><table dir="ltr" lang="de" className="akk-table">
      <thead><tr><th /><th colSpan="2">der, die, das</th><th colSpan="2">ein</th><th colSpan="2">kein</th><th colSpan="2">Pronomen</th></tr>
        <tr><th />{[0, 1, 2, 3].map(i => <React.Fragment key={i}><th>Nom</th><th>Akk</th></React.Fragment>)}</tr></thead>
      <tbody>{AKK_TABLE.map(([g, ...c]) => <tr key={g}><th>{g}</th>{c.map((x, i) => <td key={i} className={i % 2 && x !== c[i - 1] ? 'changed' : ''}>{x}</td>)}</tr>)}</tbody>
    </table></div>
    <Modes name="akk" title="آکوزاتیو" modes={AKK_TOPICS.map(t => ({ ...t, ids: trainerIds('akk', { topic: t.id }) }))} />
    <p className="more-link"><Link to="/a1.1/6/grammatik">درسنامهٔ کامل در درس ۶</Link></p>
  </div>;
}

// ================= Uhr =================
export function UhrPage() {
  const mem = useMemory();
  const now = new Date();
  const [t, setT] = useState({ h: now.getHours(), m: Math.floor(now.getMinutes() / 5) * 5 });
  const move = min => setT(x => { const s = ((x.h * 60 + x.m + min) % 1440 + 1440) % 1440; return { h: Math.floor(s / 60), m: s % 60 }; });
  const informal = informalTime(t.h, t.m), formal = formalTime(t.h, t.m), day = daytimeOf(t.h);
  const stats = uhrMinuteStats(mem);
  return <div className="page">
    <Head title="ساعت" de="Wie spät ist es?">عقربه‌ها را بچرخان و ببین چه می‌گوییم. رنگ دور ساعت نشان می‌دهد nach بگویی یا vor.</Head>
    <section className="card clock-lab">
      <div className="clock-side">
        <ClockFace h={t.h} m={t.m} size={300} zones onChange={(h, m) => setT({ h, m })} />
        <div className="clock-steps" dir="ltr"><button type="button" className="chip" onClick={() => move(-60)}>−1 h</button><button type="button" className="chip" onClick={() => move(-5)}>−5 min</button><button type="button" className="chip" onClick={() => move(5)}>+5 min</button><button type="button" className="chip" onClick={() => move(60)}>+1 h</button><button type="button" className="chip" onClick={() => move(720)}>± 12 h</button></div>
      </div>
      <dl className="clock-words">
        <div><dt>در گفت‌وگو</dt><dd><De as="b" className="big">{informal[0]}</De> <SpeakButton text={`Es ist ${informal[0]}.`} />{informal.slice(1).filter(x => !/^viertel/.test(x)).map(x => <De key={x} as="span" className="muted alt">{x}</De>)}</dd></div>
        <div><dt>رسمی (رادیو، ایستگاه)</dt><dd><De as="b">{formal}</De> <SpeakButton text={`Es ist ${formal}.`} /><De className="muted alt">{digital(t.h, t.m)}</De></dd></div>
        <div><dt>وقتِ روز</dt><dd><De as="b">{day.am}</De> <span className="muted">{day.fa}</span><SkyScene hour={t.h + t.m / 60} height={90} showLabel={false} /></dd></div>
      </dl>
    </section>
    <Modes name="uhr" title="ساعت" modes={UHR_MODES.map(m => ({ ...m, ids: trainerIds('uhr', { mode: m.id }) }))} />
    <h2 className="section-title">کدام دقیقه‌ها را خوب بلدی؟</h2>
    <MinuteGrid stats={stats} />
    <p className="more-link"><Link to="/zeit">روزها، ماه‌ها و اوقات شبانه‌روز</Link></p>
  </div>;
}

function MinuteGrid({ stats }) {
  const start = useStartSession();
  const mem = useMemory();
  const modes = ['read', 'set', 'write'];
  return <div className="minute-grid" dir="ltr">
    {[...stats].map(([m, s]) => {
      const total = s.right + s.wrong, share = total ? s.right / total : null;
      const ids = () => modes.flatMap(mode => trainerIds('uhr', { mode })).filter(id => id.split('/')[4].endsWith(String(m).padStart(2, '0')));
      return <button key={m} type="button" className={`minute ${share === null ? '' : share >= 0.8 ? 'strong' : share >= 0.5 ? 'mid' : 'weak'}`} onClick={() => start(`:${String(m).padStart(2, '0')}`, trainerSession(ids(), mem, { limit: 10 }))}>
        <b>:{String(m).padStart(2, '0')}</b><De>{informalTime(4, m)[0]}</De><small dir="rtl">{share === null ? 'تمرین نشده' : pct(share)}</small>
      </button>;
    })}
  </div>;
}

// ================= Tage, Monate, Tageszeiten =================
export function ZeitPage() {
  const today = (new Date().getDay() + 6) % 7, month = new Date().getMonth();
  const [day, setDay] = useState(today);
  const [mon, setMon] = useState(month);
  const [dt, setDt] = useState(daytimeOf(new Date().getHours()).id);
  const at = k => WEEKDAYS[(day + k + 7) % 7].de;
  const hour = { morgen: 7, vormittag: 10, mittag: 12.5, nachmittag: 16, abend: 19.5, nacht: 24.5 };
  const d = DAYTIMES.find(x => x.id === dt);
  return <div className="page">
    <Head title="روز، ماه و اوقات شبانه‌روز" de="Wann? am Montag, im Juli, in der Nacht">روی هر مورد بزن تا تلفظ آن را بشنوی.</Head>
    <section className="card"><h2>روزهای هفته</h2>
      <WeekStrip active={day} mark={today} onPick={i => { setDay(i); say(WEEKDAYS[i].de); }} />
      <p className="day-line" dir="ltr" lang="de"><span>gestern <b>{at(-1)}</b></span><span className="now">heute <b>{at(0)}</b></span><span>morgen <b>{at(1)}</b></span><span>übermorgen <b>{at(2)}</b></span></p>
    </section>
    <section className="card"><h2>ماه‌ها و فصل‌ها</h2>
      <div className="seasons" dir="ltr">{[3, 0, 1, 2].map(s => <div key={s} className={`season ${SEASONS[s].id}`}>
        <button type="button" className="season-name" onClick={() => say(`der ${SEASONS[s].de}`)}><span aria-hidden>{SEASONS[s].icon}</span> <De>{SEASONS[s].de}</De> <small dir="rtl">{SEASONS[s].fa}</small></button>
        {MONTHS.map((m, i) => [m, i]).filter(([m]) => m.season === s).sort((a, b) => ((a[1] + 1) % 12) - ((b[1] + 1) % 12)).map(([m, i]) => <button key={m.de} type="button" className={`month ${i === mon ? 'on' : ''}`} onClick={() => { setMon(i); say(`im ${m.de}`); }}><small>{i + 1}</small><De>{m.de}</De><small dir="rtl">{m.fa}</small></button>)}
      </div>)}</div>
    </section>
    <section className="card"><h2>اوقات شبانه‌روز</h2>
      <SkyScene hour={hour[dt]} width={640} height={150} showLabel={false} />
      <p className="daytime-line"><De as="b" className="big">{d.am}</De><span>{d.fa}</span><De className="muted">{`${d.from % 24}–${d.to % 24} Uhr, ${d.adv}`}</De></p>
      <div className="chips" dir="ltr">{DAYTIMES.map(x => <button key={x.id} type="button" className={`chip ${x.id === dt ? 'on' : ''}`} onClick={() => { setDt(x.id); say(x.am); }}><span aria-hidden>{x.icon}</span> <De>{x.de}</De></button>)}</div>
    </section>
    <Modes name="kal" title="روز، ماه و اوقات روز" modes={KAL_TOPICS.map(t => ({ ...t, ids: trainerIds('kal', { topic: t.id }) }))} />
    <p className="more-link"><Link to="/uhr">تمرین ساعت</Link></p>
  </div>;
}

// ================= Zahlen =================
export function ZahlenPage() {
  const [text, setText] = useState('23');
  const [sets, setSets] = useState(['bis20', 'bis100']);
  const raw = digitsOnly(text);
  const n = /^\d{1,7}$/.test(raw) && Number(raw) <= 1_000_000 ? Number(raw) : null;
  const pick = x => { setText(String(x)); say(zahlwort(x)); };
  const toggle = id => setSets(s => (s.includes(id) ? (s.length > 1 ? s.filter(x => x !== id) : s) : [...s, id]));
  const two = n > 20 && n < 100 && n % 10 > 0;
  return <div className="page">
    <Head title="اعداد" de="einundzwanzig = eins + zwanzig">در آلمانی اول یکان می‌آید، بعد دهگان؛ درست برعکس فارسی.</Head>
    <section className="card number-lab">
      <label>عددی بنویس (تا یک میلیون)<input className="number-input" dir="ltr" inputMode="numeric" maxLength={9} value={text} onChange={e => setText(e.target.value)} /></label>
      <div className="number-word" aria-live="polite">{n === null ? <span className="muted">یک عدد از ۰ تا ۱٬۰۰۰٬۰۰۰ بنویس.</span> : <>
        <p>{two ? <De as="b" className="big"><span className="unit">{zahlwort(n % 10).replace(/^eins$/, 'ein')}</span>und<span className="ten">{zahlwort(n - (n % 10))}</span></De> : <De as="b" className="big">{zahlwort(n)}</De>} <SpeakButton text={zahlwort(n)} /></p>
        <p className="muted">{ziffern(n) !== raw ? <De>{ziffern(n)} </De> : null}{zahlHint('n', n)}</p></>}
      </div>
      <details><summary>جدول ۰ تا ۱۰۰، با لمس هر عدد تلفظش را بشنو</summary><div className="number-grid" dir="ltr">{Array.from({ length: 101 }, (_, i) => <button key={i} type="button" className={i === n ? 'on' : ''} onClick={() => pick(i)}>{i}</button>)}</div></details>
    </section>
    <h2 className="section-title">با کدام عددها تمرین کنیم؟</h2>
    <div className="chips">{ZAHL_SETS.map(s => <button key={s.id} type="button" className={`chip ${sets.includes(s.id) ? 'on' : ''}`} aria-pressed={sets.includes(s.id)} onClick={() => toggle(s.id)}>{s.fa}</button>)}</div>
    <Modes name="zahl" title="اعداد" modes={ZAHL_MODES.map(m => ({ ...m, ids: trainerIds('zahl', { mode: m.id, sets }) }))} />
  </div>;
}

// ================= unregelmäßige Verben =================
export function VerbenPage() {
  const [group, setGroup] = useState('alle');
  const g = VERB_GROUPS.find(x => x.id === group);
  const verbs = IRREGULAR.filter(v => group === 'alle' ? v.praesens : v.group === group);
  const infs = group === 'alle' ? undefined : verbs.map(v => v.inf);
  const modes = VERB_MODES.map(m => ({ ...m, ids: trainerIds('verb', { mode: m.id, infs }) })).filter(m => m.ids.length);
  const prefix = v => v.praesens[0].split(' ')[1];
  return <div className="page">
    <Head title="فعل‌های بی‌قاعدهٔ کتاب" de="du fährst, er nimmt, ihr wisst">{`${faNum(IRREGULAR.length)} فعل از درس‌های ۱ تا ۱۲. شکل‌های رنگی با قاعده فرق دارند.`}</Head>
    <div className="chips"><button type="button" className={`chip ${group === 'alle' ? 'on' : ''}`} onClick={() => setGroup('alle')}>همه</button>
      {VERB_GROUPS.map(x => <button key={x.id} type="button" className={`chip ${group === x.id ? 'on' : ''}`} onClick={() => setGroup(x.id)}>{/[a-z]/i.test(x.de) && x.id.includes('-') ? <De>{x.de}</De> : x.fa}</button>)}</div>
    {g && <p className="tips">{g.hintFa}</p>}
    <Modes name="verb" title="فعل‌های بی‌قاعده" modes={modes} test={modes.length > 1 ? undefined : false} />
    <h2 className="section-title">جدول فعل‌ها</h2>
    {group === 'perfekt'
      ? <div className="table-wrap card"><table dir="ltr" lang="de"><thead><tr><th>Infinitiv</th><th>Perfekt</th><th>فارسی</th><th /></tr></thead><tbody>{verbs.map(v => <tr key={v.inf}><th>{v.inf}</th><td className={v.perfekt.startsWith('ist') ? 'changed' : ''}>{v.perfekt}</td><td lang="fa" dir="rtl">{v.fa}</td><td><SpeakButton small text={`${v.inf}, ${v.perfekt}`} /></td></tr>)}</tbody></table></div>
      : <div className="table-wrap card"><table dir="ltr" lang="de"><thead><tr><th>Infinitiv</th>{PERSONS.map(p => <th key={p}>{p}</th>)}<th>Perfekt</th></tr></thead>
        <tbody>{verbs.map(v => <tr key={v.inf}><th>{v.inf} <SpeakButton small text={`${v.inf}. ${v.praesens.map((f, i) => `${PERSONS[i].split('/')[0]} ${f}`).join(', ')}`} /><small lang="fa" dir="rtl">{v.fa}</small></th>
          {v.praesens.map((f, p) => <td key={p} className={f !== regularForm(v.inf, p, prefix(v)) ? 'changed' : ''}>{f}</td>)}<td>{v.perfekt || '–'}</td></tr>)}</tbody></table></div>}
    {['alle', 'basis'].includes(group) && <div className="table-wrap card"><table dir="ltr" lang="de"><thead><tr><th>Präteritum</th>{PERSONS.map(p => <th key={p}>{p}</th>)}</tr></thead><tbody>{Object.entries(PRAETERITUM).map(([inf, f]) => <tr key={inf}><th>{inf}</th>{f.map((x, i) => <td key={i} className="changed">{x}</td>)}</tr>)}</tbody></table></div>}
  </div>;
}

// ================= Kurs =================
const dateFa = iso => new Date(`${iso}T12:00`).toLocaleDateString('fa-IR', { weekday: 'long', day: 'numeric', month: 'long' });
const dateDe = iso => new Date(`${iso}T12:00`).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });

export function KursPage() {
  const mem = useMemory();
  const start = useStartSession();
  const level = catalog.levels[0];
  const days = useMemo(() => {
    const map = new Map();
    for (const l of level.lessons) for (const g of l.grammar) if (g.kurs) { if (!map.has(g.kurs)) map.set(g.kurs, []); map.get(g.kurs).push({ l, g }); }
    return [...map].sort((a, b) => a[0].localeCompare(b[0]));
  }, [level]);
  const rows = useMemo(() => level.lessons.flatMap(l => l.vocab.filter(w => w.group === KURS_GROUP).map(w => ({ l, w, key: lessonKey(level.id, l) }))), [level]);
  const learnWords = () => {
    const pool = catalog.pool(level.id);
    const l = level.lessons.find(x => rows.some(r => r.l === x && isNew(mem, r.key, r.w)));
    if (!l) { start('واژه‌های کلاس', wordGame(level.id, rows, mem, 'recall', { pool })); return; }
    start(`واژه‌های کلاس، درس ${faNum(l.id)}`, wordLesson(level.id, l, rows.filter(r => r.l === l && isNew(mem, r.key, r.w)).slice(0, 7).map(r => r.w), mem, { pool: catalog.pool(level.id, l.id) }));
  };
  return <div className="page">
    <Head title="کلاس استاد" de="Was haben wir im Kurs gelernt?">مطالب تختهٔ کلاس به ترتیب تاریخ، هر کدام با درسنامه و تمرین.</Head>
    <div className="actions">
      <button type="button" className="btn" onClick={learnWords}>واژه‌های کلاس ({faNum(rows.length)})</button>
      <button type="button" className="btn secondary" onClick={() => start('تمرین مخلوط کلاس', days.flatMap(([, list]) => list.flatMap(({ l, g }) => grammarSession(level.id, l, g))).sort(() => Math.random() - 0.5).slice(0, 15))}>تمرین مخلوط کلاس</button>
      <button type="button" className="btn secondary" onClick={() => start('تست کلاس', days.flatMap(([, list]) => list.flatMap(({ l, g }) => grammarSession(level.id, l, g).slice(0, 2))).sort(() => Math.random() - 0.5).slice(0, 20), { requeue: false, onFinish: s => markTest('kurs', s) })}>تست کلاس{mem.tests?.kurs ? `، بهترین ${pct(mem.tests.kurs.best)}` : ''}</button>
    </div>
    <ol className="kurs-days">
      {days.map(([date, list]) => <li key={date}>
        <h2>{dateFa(date)} <De className="muted">{dateDe(date)}</De></h2>
        {list.map(({ l, g }) => {
          const p = progressOf(g.drills.map((_, i) => `${lessonKey(level.id, l)}/g/${g.id}/${i}`), mem).done;
          return <details key={g.id} className="card kurs-unit">
            <summary><span><b>{g.titleFa}</b><De className="muted">{g.title}</De><Bar value={p} label={g.titleFa} /></span></summary>
            <GrammarBody g={g} />
            <p className="muted">درس {faNum(l.id)} کتاب</p>
            <button type="button" className="btn" onClick={() => start(g.titleFa, grammarSession(level.id, l, g))}>تمرین ({faNum(g.drills.length)})</button>
          </details>;
        })}
      </li>)}
    </ol>
  </div>;
}
