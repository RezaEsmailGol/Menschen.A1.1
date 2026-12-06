import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { say, audioUrl } from '../speech/speech.js';

// ---------- tiny router (History API) ----------
const routeListeners = new Set();
const currentPath = () => decodeURI(window.location.pathname).replace(/\/+$/, '') || '/';
window.addEventListener('popstate', () => routeListeners.forEach(l => l()));
export function navigate(to) {
  if (to === currentPath()) return;
  window.history.pushState(null, '', to);
  window.scrollTo(0, 0);
  routeListeners.forEach(l => l());
}
export function usePath() {
  return useSyncExternalStore(cb => { routeListeners.add(cb); return () => routeListeners.delete(cb); }, currentPath);
}
export function Link({ to, children, className, ...rest }) {
  return <a href={to} className={className} onClick={e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault(); navigate(to);
  }} {...rest}>{children}</a>;
}

// ---------- German text ----------
export function De({ children, className = '', as: Tag = 'span', ...rest }) {
  return <Tag lang="de" dir="ltr" className={`de ${className}`} {...rest}>{children}</Tag>;
}

export function SpeakButton({ text, label = 'پخش تلفظ', small }) {
  if (!text) return null;
  return <button type="button" className={`icon-btn${small ? ' small' : ''}`} aria-label={`${label}: ${text}`} title={label}
    onClick={e => { e.stopPropagation(); say(text); }}>🔊</button>;
}

const ARTICLE_CLASS = { der: 'art-der', das: 'art-das', die: 'art-die' };
export function Word({ w, showPlural = true }) {
  return <De className="word">
    {w.type === 'noun' && w.article && <span className={`article ${ARTICLE_CLASS[w.article]}`}>{w.article} </span>}
    <b>{w.de}</b>
    {showPlural && w.type === 'noun' && w.plural && <span className="plural">, {w.plural.replace(/^die /, '')}</span>}
  </De>;
}

export function Bar({ value, label, tone = 'accent' }) {
  const pct = Math.round(Math.max(0, Math.min(1, value || 0)) * 100);
  return <div className={`bar tone-${tone}`} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
    <span style={{ width: `${pct}%` }} />
  </div>;
}

export function BookAudio({ refId }) {
  const [failed, setFailed] = useState(false);
  const src = audioUrl(refId);
  useEffect(() => setFailed(false), [src]);
  if (!src) return null;
  return <div className="book-audio">
    <span className="book-audio-label">🎧 فایل صوتی کتاب</span>
    {failed
      ? <span className="muted">فایل صوتی پیدا نشد ({refId.slice(3)}). پوشهٔ صوت کتاب را در تنظیمات راهنما ببینید.</span>
      : <audio controls preload="none" src={src} onError={() => setFailed(true)} />}
  </div>;
}

export function Empty({ icon = '✨', title, children }) {
  return <div className="empty"><div className="empty-icon" aria-hidden>{icon}</div><h3>{title}</h3>{children}</div>;
}

export const faNum = n => Number(n).toLocaleString('fa-IR');
export const pct = v => `${faNum(Math.round((v || 0) * 100))}٪`;
