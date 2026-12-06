// German text-to-speech, speech recognition and book-audio URLs.
import { getMemory } from '../engine/store.js';

let voice = null;
function pickVoice() {
  if (typeof speechSynthesis === 'undefined') return null;
  const voices = speechSynthesis.getVoices();
  voice = voices.find(v => /de[-_]DE/i.test(v.lang) && /google|natural|online/i.test(v.name))
    || voices.find(v => /de[-_]DE/i.test(v.lang)) || voices.find(v => /^de/i.test(v.lang)) || null;
  return voice;
}
if (typeof speechSynthesis !== 'undefined') speechSynthesis.onvoiceschanged = pickVoice;

export const canSpeak = () => typeof speechSynthesis !== 'undefined';

export function say(text, { rate } = {}) {
  if (!canSpeak() || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(String(text));
  u.voice = voice || pickVoice();
  u.lang = u.voice?.lang || 'de-DE';
  u.rate = rate ?? getMemory().settings.ttsRate ?? 0.85;
  speechSynthesis.speak(u);
}

const Recognition = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
export const canListen = () => Boolean(Recognition);

/** Listen once; resolves with the best transcript (alternatives joined for scoring). */
export function listen({ onInterim } = {}) {
  return new Promise((resolve, reject) => {
    if (!Recognition) return reject(new Error('unsupported'));
    const r = new Recognition();
    r.lang = 'de-DE';
    r.interimResults = true;
    r.maxAlternatives = 3;
    let finalText = '';
    r.onresult = e => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalText += res[0].transcript + ' ';
        else interim += res[0].transcript;
      }
      onInterim?.(finalText + interim);
    };
    r.onerror = e => reject(new Error(e.error || 'error'));
    r.onend = () => resolve(finalText.trim());
    r.start();
  });
}

// Book audio: "kb:Lektion 1, 3.mp3" → /book-audio/kb/Lektion%201%2C%203.mp3
// Served from the local book folders in dev (see vite.config.js) or from VITE_AUDIO_BASE.
const AUDIO_BASE = (import.meta.env?.VITE_AUDIO_BASE || '/book-audio').replace(/\/$/, '');
export function audioUrl(ref) {
  const m = /^(kb|ab):(.+)$/.exec(ref || '');
  return m ? `${AUDIO_BASE}/${m[1]}/${encodeURIComponent(m[2])}` : null;
}
