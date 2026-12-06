# Lesson content format

Every lesson is one ES module: `src/content/<level>/lesson-NN.js` (e.g. `a1.1/lesson-03.js`)
with `export default { ... }`. Run `npm run validate` after editing — it must print no errors.

The goal is to **mirror the book exactly** (Menschen A1.1 Kursbuch + Arbeitsbuch):
same exercise numbering, same sentences, same answers (from the Lösungen PDFs),
plus Persian (fa) explanations and translations. UI language is Persian; German stays German.

```js
export default {
  id: 1,                         // lesson number
  module: 1,                     // book Modul
  title: 'Hallo! Ich bin Nicole ...',   // book lesson title
  topic: 'Begrüßung, Befinden',         // book topic line
  titleFa: 'سلام! من نیکول هستم …',
  pages: { kb: [9, 12], ab: [6, 11] },  // printed page ranges
  goalsFa: ['سلام و خداحافظی کنید', '…'],   // "what you can do after this lesson"

  // FULL Lernwortschatz of the lesson (Arbeitsbuch LERNWORTSCHATZ page) + key words of the KB pages.
  vocab: [
    { id: 'hallo', de: 'Hallo', fa: 'سلام', type: 'phrase', group: 'Begrüßung und Abschied',
      note: 'A: Servus / Grüß dich · CH: Hoi / Salü' },               // optional regional/usage note (fa or de)
    { id: 'frau', de: 'Frau', article: 'die', plural: 'die Frauen', fa: 'خانم؛ زن', type: 'noun', group: 'Personalien' },
    { id: 'land', de: 'Land', article: 'das', plural: 'die Länder', fa: 'کشور', type: 'noun', group: 'Länder' },
    { id: 'deutschland', de: 'Deutschland', article: null, fa: 'آلمان', type: 'noun', group: 'Länder' }, // no article in use
    { id: 'kommen', de: 'kommen', fa: 'آمدن', type: 'verb',
      example: { de: 'Ich komme aus dem Iran.', fa: 'من اهل ایران هستم.' } },
  ],
  // type: noun | verb | adj | adv | phrase | other.  Nouns: "de" WITHOUT article; article der/das/die or null;
  // plural as a full form "die Länder" (null = no plural / only singular). ids: kebab-case ASCII, unique per lesson
  // (ä→ae, ö→oe, ü→ue, ß→ss).

  // Verbs that are conjugated/learned in this lesson (drives the conjugation trainer).
  verbs: [
    { inf: 'kommen', fa: 'آمدن', praesens: ['komme', 'kommst', 'kommt', 'kommen', 'kommt', 'kommen'] },
    // praesens order: ich, du, er/sie/es, wir, ihr, sie/Sie.  Optional: perfekt: 'ist gekommen'
  ],

  // Grammar points (the GRAMMATIK box of the lesson + the AB "Grammatik entdecken" parts).
  grammar: [{
    id: 'konjugation-sg',
    tag: 'g:verb-konj-sg',               // MUST be a key of GRAMMAR_TAGS in tags.js
    title: 'Verb: Konjugation',
    titleFa: 'صرف فعل',
    explainFa: [                          // short Persian paragraphs, clear for a beginner; German in «…»
      'در آلمانی فعل با فاعل تغییر می‌کند: «ich komme»، «du kommst» …',
    ],
    tables: [{ head: ['', 'kommen', 'heißen', 'sein'], rows: [['ich', 'komme', 'heiße', 'bin'] /* … */] }],
    examples: [{ de: 'Woher kommst du?', fa: 'اهل کجایی؟' }],
    tipsFa: ['اشتباه رایج: …'],           // optional — typical mistakes of Persian speakers
    drills: [ /* ≥ 6 items (see item types). Original practice sentences, using only vocab up to this lesson. */ ],
  }],

  // KOMMUNIKATION box: useful phrases, grouped like the book.
  phrases: [{ group: 'Herkunft', de: 'Woher kommen Sie?', fa: 'اهل کجا هستید؟' }],

  // Book exercises. One entry per numbered exercise (or sub-exercise) of KB and AB.
  exercises: [{
    id: 'kb-3b',                 // kb-<ref> / ab-<ref>, kebab-case
    book: 'KB',                  // KB | AB
    ref: '3b',                   // numbering as printed
    page: 10,                    // printed page
    instruction: 'Ergänzen Sie und vergleichen Sie mit a.',   // German instruction as printed
    instructionFa: 'کامل کنید و با a مقایسه کنید.',
    audio: 'kb:Lektion 1, 3.mp3',  // optional: kb:<file in Kursbuch Audio> | ab:<file in Arbeitsbuch Audio>
    tags: ['g:verb-konj-sg'],      // applied to every item of the exercise
    items: [ /* item objects */ ],
  }],
};
```

## Item types (used in `exercises[].items` and `grammar[].drills`)

Every item may also have: `tags: [...]` (extra tags), `fa` (Persian translation shown after answering),
`explainFa` (WHY the answer is right — shown when the learner makes a mistake; write it for every
grammar-relevant item).

| type | fields | notes |
|---|---|---|
| `gap` | `text` with `[answer]` or `[answer|alternative]`, optional `bank: [...]` | Multiple gaps per text allowed. `'Woher komm[st] du?'` |
| `choice` | `q`, `options: [...]`, `answer: index` | Single correct option. |
| `order` | `answer: 'Woher kommst du?'`, optional `words: [...]` | Words default to the answer split on spaces. |
| `match` | `pairs: [[left, right], ...]` | Left/right sides unique. |
| `tf` | `statement`, `answer: true|false` | richtig/falsch |
| `sort` | `categories: [...]`, `items: [[text, categoryIndex], ...]` | "Ordnen Sie zu" into groups. |
| `write` | `prompt` (German or Persian), `answers: [...]` (all accepted German answers) | Free writing / translation. |
| `speak` | `text` (German model sentence) | Speaking / pronunciation; checked with speech recognition. |

## Tags
- Grammar: only keys of `GRAMMAR_TAGS` (`src/content/tags.js`).
- Skills: `s:hoeren`, `s:lesen`, `s:schreiben`, `s:sprechen`, `s:aussprache`, `s:wortschatz`.
- Topics: `t:<kebab>` free-form (e.g. `t:zahlen`, `t:uhrzeit`, `t:laender`, `t:familie`).

## Rules for book exercises
- Keep the exact book sentences and answers (Lösungen). If an exercise needs a picture, describe it in
  Persian inside `q`/`prompt` (e.g. «تصویر: یک میز چوبی») or turn it into an equivalent text item.
- Open/personal tasks ("Individuelle Lösung", partner games) → `speak` or `write` items with sensible model answers.
- Listening tasks: set `audio` to the matching file; the items are the questions as printed.
- Do not invent answers: if the Lösungen do not give one and it cannot be determined, skip that item.
