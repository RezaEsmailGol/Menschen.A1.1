// Persistence of the learner memory in one localStorage key, plus backup and
// a one-time import of the activity calendar from the v1 app.
import { useSyncExternalStore } from 'react';
import { emptyMemory, recordAnswer } from './memory.js';

export const STORAGE_KEY = 'menschen_v2';

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.version === 2) return { ...emptyMemory(), ...parsed, settings: { ...emptyMemory().settings, ...parsed.settings } };
    }
    return migrateFromV1(emptyMemory());
  } catch {
    return emptyMemory();
  }
}

/** v1 kept a per-day activity log in dt_mastery_v1; carry the streak calendar over. */
export function migrateFromV1(mem, storage = globalThis.localStorage) {
  try {
    const old = JSON.parse(storage?.getItem('dt_mastery_v1') || 'null');
    if (!old?.days || typeof old.days !== 'object') return mem;
    const days = { ...mem.days };
    for (const [k, v] of Object.entries(old.days)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && v?.attempts > 0) days[k] = { answers: v.attempts | 0, correct: v.correct | 0 };
    }
    return { ...mem, days, migratedFromV1: true };
  } catch {
    return mem;
  }
}

let state = typeof localStorage === 'undefined' ? emptyMemory() : load();
const listeners = new Set();

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
}

export function getMemory() { return state; }

export function setMemory(next) {
  state = next;
  save();
  listeners.forEach(l => l());
}

export function answer(event) { setMemory(recordAnswer(state, event)); }

export function updateSettings(patch) { setMemory({ ...state, settings: { ...state.settings, ...patch } }); }

export function markLessonVisit(lessonKey) {
  setMemory({ ...state, lastLesson: lessonKey, lessons: { ...state.lessons, [lessonKey]: { ...(state.lessons[lessonKey] || {}), visited: Date.now() } } });
}

/** Keep the result of a test. `name` = a lesson key or the name of a trainer; `score` 0..1. */
export function markTest(name, score) {
  const old = state.tests?.[name];
  setMemory({ ...state, tests: { ...state.tests, [name]: { best: Math.max(old?.best || 0, score), last: score, at: Date.now(), count: (old?.count || 0) + 1 } } });
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useMemory() {
  return useSyncExternalStore(subscribe, getMemory, getMemory);
}

export function exportBackup() {
  return JSON.stringify({ app: 'menschen-trainer', exportedAt: new Date().toISOString(), memory: state }, null, 1);
}

export function importBackup(text) {
  const parsed = JSON.parse(text);
  const mem = parsed?.memory;
  if (mem?.version !== 2 || typeof mem.items !== 'object') throw new Error('فایل پشتیبان معتبر نیست.');
  setMemory({ ...emptyMemory(), ...mem });
}

export function resetMemory() { setMemory(emptyMemory()); }
