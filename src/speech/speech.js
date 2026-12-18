// German text-to-speech, speech recognition and book-audio URLs.
import { getMemory } from '../engine/store.js';

const synth = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
let voice = null;
const isGerman = v => /^de/i.test(v.lang);
function pickVoice() {
  const voices = synth ? synth.getVoices() : [];
  voice = voices.find(v => /de[-_]DE/i.test(v.lang) && /google|natural|online/i.test(v.name))
    || voices.find(v => /de[-_]DE/i.test(v.lang)) || voices.find(isGerman) || null;
  return voice;
}
if (synth) synth.onvoiceschanged = pickVoice;

export const canSpeak = () => Boolean(synth);

// The browser needs up to two seconds to load its speech engine (and iOS wants a tap first),
// so the first tap anywhere starts it silently. Words then play as soon as they appear.
if (synth) window.addEventListener('click', () => {
  const u = new SpeechSynthesisUtterance('a');
  u.lang = 'de-DE'; u.volume = 0; u.rate = 4;
  synth.speak(u);
}, { once: true, capture: true });

let job = null; // what is being spoken now; also keeps the utterance alive until it ends
let delay = 0;

/** Stop speaking. */
export function hush() {
  clearTimeout(delay);
  if (!job) return;
  const old = job;
  job = null;
  synth.cancel();
  old.finish(false);
}

/** Speak German. Resolves with true when it was spoken to the end, false when it was interrupted. */
export function say(text, { rate } = {}) {
  if (!synth || !text) return Promise.resolve(false);
  const speed = rate ?? getMemory().settings.ttsRate ?? 0.85;
  // The same words are already on their way: starting again would only delay them.
  if (job && !job.started && job.text === text && job.speed === speed) return job.promise;
  const interrupts = Boolean(job);
  hush();
  const me = { text, speed, started: false };
  me.promise = new Promise(resolve => { me.finish = ok => { clearTimeout(me.guard); resolve(ok); }; });
  job = me;
  const end = ok => { if (job === me) job = null; me.finish(ok); };
  const run = (v, again) => {
    const u = new SpeechSynthesisUtterance(String(text));
    me.u = u;
    u.voice = v;
    u.lang = v?.lang || 'de-DE';
    u.rate = speed;
    // A voice that fails or never starts (an online voice without a connection) gives way to a local one.
    const fallback = () => {
      if (job !== me || me.u !== u) return;
      if (!again) { end(false); return; }
      me.u = null;
      synth.cancel();
      delay = setTimeout(() => run(synth.getVoices().find(x => isGerman(x) && x.localService) || null, false), 80);
    };
    u.onstart = () => { me.started = true; clearTimeout(me.guard); };
    u.onend = () => { if (me.u === u) end(true); };
    u.onerror = e => { if (e.error === 'not-allowed') end(false); else fallback(); };
    clearTimeout(me.guard);
    me.guard = setTimeout(() => { if (!me.started) fallback(); }, 5000);
    synth.resume();
    synth.speak(u);
  };
  // Chrome drops an utterance that follows cancel() at once.
  if (interrupts) delay = setTimeout(() => run(voice || pickVoice(), true), 60); else run(voice || pickVoice(), true);
  return me.promise;
}

const Recognition = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
export const canListen = () => Boolean(Recognition);

let ear = null;
/** End the recording: "stop" still evaluates what was said, "abort" drops it. */
export function stopListening(how = 'abort') { ear?.[how](); }

/** Listen once; resolves with { heard, alternatives }, the best transcript first. */
export function listen({ onInterim } = {}) {
  return new Promise((resolve, reject) => {
    if (!Recognition) { reject(new Error('unsupported')); return; }
    hush(); // or the microphone hears the app itself
    stopListening();
    const r = new Recognition();
    ear = r;
    r.lang = 'de-DE';
    r.interimResults = true;
    r.maxAlternatives = 5;
    let results = [];
    const read = k => results.map(res => (res[k] || res[0]).transcript.trim()).join(' ').trim();
    r.onresult = e => { results = [...e.results]; onInterim?.(read(0)); };
    r.onerror = e => reject(new Error(e.error || 'error'));
    r.onend = () => {
      if (ear === r) ear = null;
      const alternatives = [...new Set([0, 1, 2, 3, 4].map(read))].filter(Boolean);
      if (alternatives.length) resolve({ heard: alternatives[0], alternatives }); else reject(new Error('no-speech'));
    };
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
