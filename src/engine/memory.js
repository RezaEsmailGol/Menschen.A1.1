// The single learner memory. Every answer anywhere in the app goes through
// recordAnswer(), so spaced repetition, the mistake notebook and weak-point
// practice all see the same data. Pure functions; persistence is in store.js.

export const MINUTE = 60_000;
export const DAY = 86_400_000;
export const MAX_MISTAKES = 2000;

export function emptyMemory() {
  return { version: 2, items: {}, mistakes: [], tags: {}, days: {}, lessons: {}, tests: {}, settings: { ttsRate: 0.85, dailyGoal: 30, showFa: true, sound: true, autoSpeak: true, mic: true } };
}

export function dayKey(ts = Date.now()) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** SM-2 style scheduling. grade: 'again' | 'hard' | 'good' */
export function schedule(prev, grade, now = Date.now()) {
  const p = prev || {};
  let ease = Number.isFinite(p.ease) ? p.ease : 2.5;
  let reps = p.reps || 0;
  let interval = p.interval || 0; // days
  let lapses = p.lapses || 0;
  if (grade === 'again') {
    lapses += 1; reps = 0; ease = Math.max(1.3, ease - 0.2);
    interval = 0;
    return { ease, reps, interval, lapses, due: now + 10 * MINUTE };
  }
  reps += 1;
  if (grade === 'hard') {
    ease = Math.max(1.3, ease - 0.15);
    interval = reps === 1 ? 0.5 : Math.max(1, Math.round(interval * 1.2));
  } else {
    interval = reps === 1 ? 1 : reps === 2 ? 3 : Math.max(4, Math.round(interval * ease));
    ease = Math.min(3, ease + 0.05);
  }
  return { ease, reps, interval, lapses, due: now + interval * DAY };
}

/**
 * @param {object} mem
 * @param {{id:string, lesson:string, tags?:string[], verdict:'correct'|'almost'|'wrong',
 *          given?:string, expected?:string, prompt?:string, practiceOnly?:boolean}} ev
 */
export function recordAnswer(mem, ev, now = Date.now()) {
  if (!ev?.id || !['correct', 'almost', 'wrong'].includes(ev.verdict)) throw new Error('invalid answer event');
  const m = mem && mem.version === 2 ? mem : emptyMemory();
  const ok = ev.verdict !== 'wrong';
  const before = m.items[ev.id];
  // Answering the same item again within minutes is practice, not proof of memory:
  // it may fix a mistake but does not grow the interval.
  const rapid = before?.last && now - before.last < 5 * MINUTE && ok;
  const grade = !ok ? 'again' : ev.verdict === 'almost' ? 'hard' : 'good';
  const sched = rapid ? { ease: before.ease, reps: before.reps, interval: before.interval, lapses: before.lapses, due: before.due } : schedule(before, grade, now);
  const streak = ok ? (before?.streak || 0) + 1 : 0;
  const item = {
    ...sched,
    lesson: ev.lesson || before?.lesson || '',
    tags: ev.tags || before?.tags || [],
    right: (before?.right || 0) + (ok ? 1 : 0),
    wrong: (before?.wrong || 0) + (ok ? 0 : 1),
    streak,
    last: now,
    // An item stays "open" in the mistake notebook until answered right twice in a row.
    open: !ok ? true : before?.open ? streak < 2 : false,
  };
  const tags = { ...m.tags };
  for (const t of item.tags) {
    const s = tags[t] || { right: 0, wrong: 0, ema: 0 };
    tags[t] = { right: s.right + (ok ? 1 : 0), wrong: s.wrong + (ok ? 0 : 1), ema: +(s.ema * 0.75 + (ok ? 0 : 0.25)).toFixed(4) };
  }
  const dk = dayKey(now);
  const day = m.days[dk] || { answers: 0, correct: 0 };
  let mistakes = m.mistakes;
  if (ev.verdict !== 'correct') {
    mistakes = [...mistakes, {
      id: ev.id, at: now, verdict: ev.verdict, lesson: item.lesson, tags: item.tags,
      given: String(ev.given ?? '').slice(0, 300), expected: String(ev.expected ?? '').slice(0, 300), prompt: String(ev.prompt ?? '').slice(0, 300),
    }].slice(-MAX_MISTAKES);
  }
  return {
    ...m,
    items: { ...m.items, [ev.id]: item },
    tags,
    mistakes,
    days: { ...m.days, [dk]: { answers: day.answers + 1, correct: day.correct + (ok ? 1 : 0) } },
  };
}

export function isDue(item, now = Date.now()) { return Boolean(item) && item.due <= now; }

export function dueIds(mem, now = Date.now()) {
  return Object.entries(mem.items).filter(([, it]) => it.due <= now).sort((a, b) => a[1].due - b[1].due).map(([id]) => id);
}

export function openMistakeIds(mem) {
  return Object.entries(mem.items).filter(([, it]) => it.open)
    .sort((a, b) => (b[1].wrong - b[1].right) - (a[1].wrong - a[1].right) || b[1].last - a[1].last)
    .map(([id]) => id);
}

/** Latest mistake entry per item (for the notebook). */
export function latestMistakes(mem) {
  const map = new Map();
  for (const x of mem.mistakes) map.set(x.id, x);
  return [...map.values()].reverse();
}

/** Tags ranked by weakness. A tag is weak when its recent error rate is high. */
export function weakTags(mem, { min = 3, threshold = 0.2 } = {}) {
  return Object.entries(mem.tags)
    .filter(([, s]) => s.right + s.wrong >= min && s.ema >= threshold)
    .sort((a, b) => b[1].ema - a[1].ema)
    .map(([tag, s]) => ({ tag, ...s, total: s.right + s.wrong }));
}

/** 0..1 strength for an item: how well it is known now. */
export function strength(item) {
  if (!item) return 0;
  if (item.open) return 0.1;
  return Math.min(1, (item.interval || 0) / 21 + (item.streak ? 0.15 : 0));
}

/** 10 points per right answer; derived, so old progress counts too. */
export function xpOf(mem) { return Object.values(mem.days).reduce((s, d) => s + (d.correct || 0), 0) * 10; }

export function streakDays(mem, now = Date.now()) {
  let n = 0;
  const d = new Date(now);
  if (!mem.days[dayKey(d.getTime())]) d.setDate(d.getDate() - 1);
  while (mem.days[dayKey(d.getTime())]?.answers) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
