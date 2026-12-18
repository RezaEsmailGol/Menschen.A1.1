// Fixed registry of grammar tags. Exercises and drills reference these so that
// a mistake anywhere in the app counts against the right grammar point.
// Adding a new level = appending its grammar points here.
export const GRAMMAR_TAGS = Object.freeze({
  // A1.1 · Lektion 1
  'g:verb-konj-sg': { lesson: 'a1.1/1', de: 'Verbkonjugation Singular', fa: 'صرف فعل (مفرد)' },
  'g:w-fragen': { lesson: 'a1.1/1', de: 'W-Fragen: wer, wie, woher', fa: 'پرسش‌واژه‌ها (W-Fragen)' },
  'g:position2': { lesson: 'a1.1/1', de: 'Aussage: Verb auf Position 2', fa: 'جملهٔ خبری: فعل در جایگاه دوم' },
  // Lektion 2
  'g:verb-konj-pl': { lesson: 'a1.1/2', de: 'Verbkonjugation Singular und Plural', fa: 'صرف کامل فعل (مفرد و جمع)' },
  'g:negation-nicht': { lesson: 'a1.1/2', de: 'Negation mit nicht', fa: 'منفی کردن با nicht' },
  'g:wortbildung-in': { lesson: 'a1.1/2', de: 'Wortbildung -in', fa: 'ساخت مؤنث با ‎-in' },
  'g:praep-als-bei-in': { lesson: 'a1.1/2', de: 'Präpositionen als, bei, in', fa: 'حروف اضافهٔ als، bei و in' },
  // Lektion 3
  'g:ja-nein-fragen': { lesson: 'a1.1/3', de: 'Ja/Nein-Fragen', fa: 'پرسش‌های بله/خیر' },
  'g:ja-nein-doch': { lesson: 'a1.1/3', de: 'ja – nein – doch', fa: 'پاسخ با ja / nein / doch' },
  'g:possessiv-mein-dein': { lesson: 'a1.1/3', de: 'Possessivartikel mein/dein', fa: 'ضمیر ملکی mein / dein' },
  'g:verb-vokalwechsel': { lesson: 'a1.1/3', de: 'Verben mit Vokalwechsel', fa: 'فعل‌های با تغییر واکه' },
  // Lektion 4
  'g:artikel-definit': { lesson: 'a1.1/4', de: 'definiter Artikel der/das/die', fa: 'حرف تعریف معین der / das / die' },
  'g:personalpronomen': { lesson: 'a1.1/4', de: 'Personalpronomen er/es/sie', fa: 'ضمیر شخصی er / es / sie' },
  // Lektion 5
  'g:artikel-indefinit': { lesson: 'a1.1/5', de: 'indefiniter Artikel ein/eine', fa: 'حرف تعریف نامعین ein / eine' },
  'g:negativartikel-kein': { lesson: 'a1.1/5', de: 'Negativartikel kein/keine', fa: 'حرف تعریف منفی kein / keine' },
  // Lektion 6
  'g:plural': { lesson: 'a1.1/6', de: 'Singular – Plural', fa: 'مفرد و جمع اسم‌ها' },
  'g:akkusativ': { lesson: 'a1.1/6', de: 'Akkusativ', fa: 'حالت مفعولی (Akkusativ)' },
  'g:akk-pronomen': { lesson: 'a1.1/6', de: 'Personalpronomen im Akkusativ', fa: 'ضمیر مفعولی (mich, dich, ihn …)' },
  'g:praep-akk': { lesson: 'a1.1/6', de: 'für, ohne, gegen, um, durch + Akkusativ', fa: 'حروف اضافه با Akkusativ' },
  'g:wohin': { lesson: 'a1.1/6', de: 'Wohin? in + Akkusativ, nach', fa: 'به کجا؟ (in + Akk یا nach)' },
  // Lektion 7
  'g:modalverb-koennen': { lesson: 'a1.1/7', de: 'Modalverb können', fa: 'فعل کمکی können' },
  'g:modalverb-wollen': { lesson: 'a1.1/7', de: 'Modalverben wollen, möchten', fa: 'فعل‌های وجهی wollen و möchten' },
  'g:verb-unregelmaessig': { lesson: 'a1.1/7', de: 'unregelmäßige Verben', fa: 'صرف فعل‌های بی‌قاعده' },
  'g:haeufigkeit': { lesson: 'a1.1/7', de: 'Wie oft? jeden, jede, jedes', fa: 'قید تکرار و صرف jed-' },
  'g:satzklammer': { lesson: 'a1.1/7', de: 'Satzklammer', fa: 'قاب جمله (Satzklammer)' },
  // Lektion 8
  'g:verbposition': { lesson: 'a1.1/8', de: 'Verbposition im Satz', fa: 'جایگاه فعل در جمله' },
  'g:praep-am-um': { lesson: 'a1.1/8', de: 'temporale Präpositionen am, um', fa: 'حروف اضافهٔ زمانی am و um' },
  'g:uhrzeit': { lesson: 'a1.1/8', de: 'Uhrzeit: offiziell und inoffiziell', fa: 'گفتن ساعت (رسمی و محاوره‌ای)' },
  // Lektion 9
  'g:moegen-moechte': { lesson: 'a1.1/9', de: 'Konjugation mögen, „möchte“', fa: 'صرف mögen و möchte' },
  'g:komposita': { lesson: 'a1.1/9', de: 'Wortbildung Nomen + Nomen', fa: 'اسم مرکب (اسم + اسم)' },
  // Lektion 10
  'g:trennbare-verben': { lesson: 'a1.1/10', de: 'trennbare Verben', fa: 'فعل‌های جداشدنی' },
  // Lektion 11
  'g:perfekt-haben': { lesson: 'a1.1/11', de: 'Perfekt mit haben', fa: 'زمان گذشتهٔ Perfekt با haben' },
  'g:zeitangaben': { lesson: 'a1.1/11', de: 'letzt-, nächst-', fa: 'قبلی و بعدی (letzt-, nächst-)' },
  'g:praep-von-bis-ab': { lesson: 'a1.1/11', de: 'temporale Präpositionen von ... bis, ab', fa: 'حروف اضافهٔ زمانی von … bis و ab' },
  // Lektion 12
  'g:perfekt-sein': { lesson: 'a1.1/12', de: 'Perfekt mit sein', fa: 'زمان گذشتهٔ Perfekt با sein' },
  'g:praeteritum': { lesson: 'a1.1/12', de: 'Präteritum war, hatte', fa: 'ماضی سادهٔ war و hatte' },
  'g:praep-im': { lesson: 'a1.1/12', de: 'temporale Präposition im', fa: 'حرف اضافهٔ زمانی im' },
});

// Skill tags: the four book skills plus pronunciation.
export const SKILL_TAGS = Object.freeze({
  's:hoeren': 'شنیداری',
  's:lesen': 'خواندن',
  's:schreiben': 'نوشتن',
  's:sprechen': 'گفتاری',
  's:aussprache': 'تلفظ',
  's:wortschatz': 'واژگان',
});

// Topic tags ("t:…") are free-form, e.g. t:zahlen, t:uhrzeit, t:laender.
export function isKnownTag(tag) {
  if (typeof tag !== 'string') return false;
  if (tag.startsWith('t:')) return /^t:[a-z0-9-]+$/.test(tag);
  return Object.hasOwn(GRAMMAR_TAGS, tag) || Object.hasOwn(SKILL_TAGS, tag);
}

const TOPIC_FA = { 't:zahlen': 'اعداد', 't:preise': 'قیمت‌ها', 't:uhrzeit': 'ساعت', 't:essen': 'خوراک', 't:verkehr': 'رفت‌وآمد', 't:beruf': 'شغل', 't:familie': 'خانواده', 't:freizeit': 'اوقات فراغت', 't:wochentage': 'روزهای هفته', 't:tageszeiten': 'اوقات روز', 't:laender': 'کشورها', 't:farben': 'رنگ‌ها', 't:telefon': 'تلفن', 't:monate': 'ماه‌ها', 't:jahreszeiten': 'فصل‌ها' };

export function tagLabel(tag) {
  if (TOPIC_FA[tag]) return TOPIC_FA[tag];
  if (GRAMMAR_TAGS[tag]) return GRAMMAR_TAGS[tag].fa;
  if (SKILL_TAGS[tag]) return SKILL_TAGS[tag];
  if (typeof tag === 'string' && tag.startsWith('t:')) return tag.slice(2).replace(/-/g, ' ');
  return String(tag);
}
