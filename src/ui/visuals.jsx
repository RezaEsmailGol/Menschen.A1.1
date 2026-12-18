import React, { useRef } from 'react';
import { daytimeOf, WEEKDAYS } from '../engine/time.js';

// ---------- analog clock (optionally draggable) ----------
export function ClockFace({ h, m, onChange, size = 220, step = 5, showDigits = true, zones = false, label }) {
  const ref = useRef(null);
  const drag = useRef(null);
  const R = 100;
  const V = zones ? 148 : 110; // half of the view box
  const minAngle = m * 6, hourAngle = ((h % 12) + m / 60) * 30;
  const hand = (angle, len) => {
    const a = (angle - 90) * Math.PI / 180;
    return [Math.cos(a) * len, Math.sin(a) * len];
  };
  const pointerAngle = e => {
    const r = ref.current.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
    return { angle: (Math.atan2(y, x) * 180 / Math.PI + 90 + 360) % 360, dist: Math.hypot(x, y) / (r.width / 2) * V / 110 };
  };
  const apply = e => {
    if (!drag.current || !onChange) return;
    const { angle } = pointerAngle(e);
    if (drag.current === 'minute') {
      let nm = Math.round(angle / 6 / step) * step % 60;
      let nh = h;
      if (m >= 45 && nm < 15) nh = (h + 1) % 24;
      else if (m < 15 && nm >= 45) nh = (h + 23) % 24;
      onChange(nh, nm);
    } else {
      const h12 = Math.round(angle / 30) % 12;
      onChange((h >= 12 ? 12 : 0) + h12, m);
    }
  };
  const interactive = Boolean(onChange);
  const [mx, my] = hand(minAngle, 78), [hx, hy] = hand(hourAngle, 50);
  const night = h < 6 || h >= 20;
  return <svg ref={ref} viewBox={`${-V} ${-V} ${2 * V} ${2 * V}`} width={size} height={size} className={`clock ${interactive ? 'interactive' : ''}`}
    role="img" aria-label={label || `ساعت ${h}:${String(m).padStart(2, '0')}`}
    onPointerDown={e => { if (!interactive) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = pointerAngle(e).dist < 0.55 ? 'hour' : 'minute'; apply(e); }}
    onPointerMove={apply}
    onPointerUp={() => { drag.current = null; }}
    style={{ touchAction: interactive ? 'none' : undefined }}>
    {zones && ZONES.map(z => <Zone key={z.from} {...z} on={m > z.from && m < z.to} />)}
    <circle r={R + 6} className="clock-rim" />
    <circle r={R} className={`clock-face ${night ? 'night' : ''}`} />
    {Array.from({ length: 60 }, (_, i) => {
      const [x1, y1] = hand(i * 6, i % 5 ? 92 : 86), [x2, y2] = hand(i * 6, 97);
      return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className={i % 5 ? 'tick' : 'tick big'} />;
    })}
    {showDigits && Array.from({ length: 12 }, (_, i) => {
      const [x, y] = hand((i + 1) * 30, 72);
      return <text key={i} x={x} y={y} className="clock-num" textAnchor="middle" dominantBaseline="central">{i + 1}</text>;
    })}
    <line x1={0} y1={0} x2={hx} y2={hy} className="hand hour" />
    <line x1={0} y1={0} x2={mx} y2={my} className="hand minute" />
    {interactive && <circle cx={mx} cy={my} r={9} className="hand-knob" />}
    {interactive && <circle cx={hx} cy={hy} r={8} className="hand-knob hour" />}
    <circle r={5} className="clock-center" />
  </svg>;
}

// The four parts of the dial as the teacher drew them: after the hour, before half, after half, before the next hour.
const ZONES = [
  { from: 0, to: 22.5, kind: 'nach', text: 'nach' }, { from: 22.5, to: 30, kind: 'vor', text: 'vor halb' },
  { from: 30, to: 37.5, kind: 'nach', text: 'nach halb' }, { from: 37.5, to: 60, kind: 'vor', text: 'vor' },
];
function Zone({ from, to, kind, text, on }) {
  const at = (min, r) => { const a = (min * 6 - 90) * Math.PI / 180; return [Math.cos(a) * r, Math.sin(a) * r]; };
  const [x1, y1] = at(from + 0.6, 112), [x2, y2] = at(to - 0.6, 112), [tx, ty] = at((from + to) / 2, 125);
  return <g className={`zone ${kind} ${on ? 'on' : ''}`}>
    <path d={`M${x1} ${y1} A112 112 0 0 1 ${x2} ${y2}`} />
    <text x={tx} y={ty} textAnchor={tx > 60 ? 'start' : tx < -60 ? 'end' : 'middle'} dominantBaseline="central">{text}</text>
  </g>;
}

// ---------- sky: sun / moon position and colours by hour ----------
const SKY = {
  morgen: ['#ffb38a', '#ffe3b3'], vormittag: ['#5aa9f0', '#bfe3ff'], mittag: ['#3d95ea', '#a9dbff'],
  nachmittag: ['#4f9de6', '#ffe1a8'], abend: ['#4b3a8c', '#ff8f6b'], nacht: ['#0b1433', '#1f2d5c'],
};
export function SkyScene({ hour, width = 320, height = 150, showLabel = true }) {
  const d = daytimeOf(Math.floor(hour));
  const [top, bottom] = SKY[d.id];
  // Sun travels 6–20 h, moon 20–6 h, along a half circle.
  const isDay = hour >= 6 && hour < 20;
  const t = isDay ? (hour - 6) / 14 : ((hour + 24 - 20) % 24) / 10;
  const cx = 30 + t * (width - 60), cy = height - 30 - Math.sin(t * Math.PI) * (height - 60);
  const lit = hour >= 18 || hour < 7;
  const id = `sky-${Math.round(hour * 10)}`;
  return <svg viewBox={`0 0 ${width} ${height}`} className="sky" role="img" aria-label={`${d.de} — ${d.fa}`} preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={bottom} /></linearGradient></defs>
    <rect width={width} height={height} fill={`url(#${id})`} />
    {!isDay && [[40, 20], [90, 40], [150, 18], [210, 35], [270, 22], [300, 50], [120, 60]].map(([x, y], i) => <circle key={i} cx={x * width / 320} cy={y} r={1.4} fill="#fff" opacity=".85" />)}
    {isDay
      ? <g><circle cx={cx} cy={cy} r={18} fill="#ffd54a" /><circle cx={cx} cy={cy} r={26} fill="#ffd54a" opacity=".25" /></g>
      : <g><circle cx={cx} cy={cy} r={14} fill="#f4f1de" /><circle cx={cx + 6} cy={cy - 4} r={12} fill={top} /></g>}
    <path d={`M0 ${height - 28} Q ${width * 0.25} ${height - 52} ${width * 0.5} ${height - 30} T ${width} ${height - 34} V ${height} H 0 Z`} fill={isDay ? '#5bb36a' : '#1e3b2a'} />
    <g transform={`translate(${width * 0.68} ${height - 62})`}>
      <rect width="46" height="34" y="12" fill={isDay ? '#f3e3c3' : '#3b3550'} />
      <path d="M-4 14 L23 -6 L50 14 Z" fill={isDay ? '#c0503d' : '#5b2b2b'} />
      <rect x="8" y="20" width="10" height="10" fill={lit ? '#ffd86b' : '#9cc9f0'} />
      <rect x="28" y="20" width="10" height="10" fill={lit ? '#ffd86b' : '#9cc9f0'} />
    </g>
    {showLabel && <g><rect x="8" y="8" rx="10" width="118" height="26" fill="rgba(0,0,0,.35)" /><text x="18" y="26" className="sky-label">{d.am}</text></g>}
  </svg>;
}

// ---------- week strip ----------
export function WeekStrip({ active, onPick, mark }) {
  return <div className="week" dir="ltr" role="list">
    {WEEKDAYS.map((d, i) => <button key={d.de} type="button" role="listitem" className={`day ${i === active ? 'on' : ''} ${i >= 5 ? 'weekend' : ''} ${mark === i ? 'mark' : ''}`}
      onClick={() => onPick?.(i)} disabled={!onPick}>
      <b>{d.short}</b><small>{d.de}</small><small className="fa" dir="rtl">{d.fa}</small>
    </button>)}
  </div>;
}

/** Visual attached to a question item (item.visual). */
export function ItemVisual({ visual }) {
  if (!visual) return null;
  switch (visual.kind) {
    case 'clock': return <div className="visual-box"><ClockFace h={visual.h} m={visual.m} size={190} />{visual.daytime && <SkyScene hour={visual.h + visual.m / 60} height={70} showLabel={false} />}</div>;
    case 'sky': return <div className="visual-box wide"><SkyScene hour={visual.hour} showLabel={false} /></div>;
    case 'week': return <div className="visual-box wide"><WeekStrip active={visual.active} mark={visual.mark} /></div>;
    case 'emoji': return <div className="visual-emoji" aria-hidden>{visual.emoji}</div>;
    default: return null;
  }
}
