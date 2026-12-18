import React from 'react';

/** The app's companion: a Berlin bear with a scarf in the German colours. mood: hi | happy | think */
export default function Bear({ mood = 'hi', size = 96, className = '' }) {
  const closed = mood === 'happy';
  return <svg viewBox="0 0 120 120" width={size} height={size} className={`bear ${mood} ${className}`} aria-hidden="true">
    <g className="bear-body">
      <ellipse cx="60" cy="112" rx="34" ry="5" fill="rgba(0,0,0,.12)" />
      <path d="M30 112 C26 84 40 74 60 74 C80 74 94 84 90 112 Z" fill="#7a4a2b" />
      <ellipse cx="60" cy="102" rx="17" ry="14" fill="#c99a6b" />
      <circle cx="33" cy="24" r="13" fill="#7a4a2b" /><circle cx="87" cy="24" r="13" fill="#7a4a2b" />
      <circle cx="33" cy="25" r="6.5" fill="#c99a6b" /><circle cx="87" cy="25" r="6.5" fill="#c99a6b" />
      <ellipse cx="60" cy="46" rx="36" ry="32" fill="#8a5632" />
      <ellipse cx="60" cy="57" rx="18" ry="14" fill="#e2bd93" />
      <ellipse cx="60" cy="50" rx="6.5" ry="4.6" fill="#2a1a12" />
      <path d={mood === 'think' ? 'M54 63 L66 62' : 'M50 60 Q60 71 70 60'} stroke="#2a1a12" strokeWidth="3" fill={closed ? '#a33' : 'none'} strokeLinecap="round" strokeLinejoin="round" />
      {closed
        ? <><path d="M39 40 Q45 33 51 40" className="bear-line" /><path d="M69 40 Q75 33 81 40" className="bear-line" /></>
        : <><circle cx="45" cy="39" r="4.6" fill="#2a1a12" /><circle cx="75" cy="39" r="4.6" fill="#2a1a12" />
          <circle cx={mood === 'think' ? 44 : 46.6} cy="37.2" r="1.5" fill="#fff" /><circle cx={mood === 'think' ? 74 : 76.6} cy="37.2" r="1.5" fill="#fff" /></>}
      <path d="M33 73 Q60 88 87 73 L88 79 Q60 94 32 79 Z" fill="#1d1d1d" />
      <path d="M32 79 Q60 94 88 79 L88.5 85 Q60 100 31.5 85 Z" fill="#d7263d" />
      <path d="M31.5 85 Q60 100 88.5 85 L89 91 Q60 106 31 91 Z" fill="#ffc517" />
    </g>
    {mood !== 'think' && <path d="M88 88 Q106 78 103 60" stroke="#7a4a2b" strokeWidth="13" strokeLinecap="round" fill="none" className="bear-arm" />}
  </svg>;
}
