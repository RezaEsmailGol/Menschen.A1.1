// Picture for a word, keyed by its German form. Used for picture questions and path icons.
// Pictures that are easy to confuse are never offered together (see lookAlike).
export const EMOJI = {
  // Länder, Begrüßung
  Deutschland: '🇩🇪', Österreich: '🇦🇹', Schweiz: '🇨🇭', Spanien: '🇪🇸', Mexiko: '🇲🇽', Türkei: '🇹🇷', Frankreich: '🇫🇷',
  Italien: '🇮🇹', Portugal: '🇵🇹', Brasilien: '🇧🇷', Russland: '🇷🇺', Ägypten: '🇪🇬', Indien: '🇮🇳', Großbritannien: '🇬🇧',
  Musik: '🎵', Alphabet: '🔤', Gespräch: '💬', Hallo: '👋', 'Gute Nacht': '🌃', 'Guten Morgen': '🌅',
  // Berufe, Schule
  Schule: '🏫', Universität: '🎓', Arzt: '👨‍⚕️', Ärztin: '👩‍⚕️', Lehrer: '👨‍🏫', Lehrerin: '👩‍🏫', Student: '👨‍🎓', Studentin: '👩‍🎓',
  Mechatroniker: '👨‍🔧', Mechatronikerin: '👩‍🔧', Friseur: '💇‍♂️', Friseurin: '💇‍♀️', Architekt: '📐', Schauspieler: '🎭', Kind: '🧒',
  Handy: '📱', Telefonnummer: '🔢', Koch: '👨‍🍳', Köchin: '👩‍🍳', Sänger: '👨‍🎤', Sängerin: '👩‍🎤', Maler: '👨‍🎨', Bäcker: '🥖', Bäckerei: '🏪',
  // Familie
  Familie: '👨‍👩‍👧‍👦', Opa: '👴', Oma: '👵', Baby: '👶', Wörterbuch: '📖', Hochzeit: '💒', Stammbaum: '🌳',
  // Möbel, Dinge
  Bett: '🛏️', Bild: '🖼️', Lampe: '💡', Sofa: '🛋️', Stuhl: '🪑', Euro: '💶', Geld: '💰', Kaffee: '☕', Geschenk: '🎁',
  Bleistift: '✏️', Brille: '👓', Buch: '📕', Geldbörse: '👛', Kette: '📿', Kugelschreiber: '🖊️', Regenschirm: '☂️', Ring: '💍',
  Schlüssel: '🔑', Seife: '🧼', Tasche: '👜', Uhr: '🕐', Wanduhr: '🕰️', 'E-Mail': '📧', Fax: '📠', Telefon: '☎️', Fotoapparat: '📷', Holz: '🪵',
  Zeitung: '📰', Straße: '🛣️', Farbe: '🎨',
  blau: '🔵', grün: '🟢', rot: '🔴', gelb: '🟡', orange: '🟠', schwarz: '⚫', weiß: '⚪', braun: '🟤',
  // Büro
  Bildschirm: '🖥️', Briefmarke: '✉️', Büro: '🏢', Computer: '💻', Drucker: '🖨️', Kalender: '📅', Maus: '🖱️', Notizbuch: '📓', Rechnung: '🧾', Stress: '😫', Park: '🏞️', Laden: '🏬',
  // Freizeit
  Film: '🎬', Kino: '🍿', Auto: '🚗', Internet: '🌐', Natur: '🌲', Schach: '♟️', Fußball: '⚽', Tennis: '🎾', Gitarre: '🎸', Auge: '👁️',
  backen: '🧁', kochen: '🍳', lesen: '📚', malen: '🖌️', 'Rad fahren': '🚴', schwimmen: '🏊', singen: '🎤', tanzen: '💃', rauchen: '🚬', 'Ski fahren': '⛷️',
  'spazieren gehen': '🚶', lieben: '❤️', telefonieren: '📞', fotografieren: '📸', Mund: '👄',
  // Stadt, Zeit
  Ausstellung: '🖼️', Bar: '🍸', Disco: '🪩', Kneipe: '🍻', Konzert: '🎼', Museum: '🏛️', Restaurant: '🍽️', Schwimmbad: '🏊‍♂️', Theater: '🎭', Café: '🫖',
  Nacht: '🌙', Morgen: '🌅', Mittag: '🌞', Abend: '🌆', Fernsehen: '📺', Radio: '📻', Idee: '💡', Nordsee: '🌊',
  // Essen
  Apfel: '🍎', Braten: '🍖', Brot: '🍞', Brötchen: '🥯', Butter: '🧈', Ei: '🥚', Eis: '🍨', Fisch: '🐟', Fleisch: '🥩', Käse: '🧀', Kartoffel: '🥔',
  Kuchen: '🍰', Milch: '🥛', Orange: '🍊', Reis: '🍚', Salat: '🥗', Schokolade: '🍫', Suppe: '🍲', Tee: '🍵', Tomate: '🍅', Wurst: '🌭', Zitrone: '🍋',
  Zwiebel: '🧅', Frühstück: '🥐', Kühlschrank: '🧊', Wasser: '💧', Saft: '🧃', Bier: '🍺', Cola: '🥤', Banane: '🍌', Obst: '🍇', Gemüse: '🥕', Getränk: '🥤',
  Wein: '🍷', Käsebrötchen: '🥪', Einladung: '💌', hungrig: '🤤', durstig: '🥵',
  // Reisen
  Bahnhof: '🚉', Bus: '🚌', Haltestelle: '🚏', Flughafen: '🛫', Flugzeug: '✈️', Koffer: '🧳', Gepäck: '🛄', 'S-Bahn': '🚈', Straßenbahn: '🚋', Taxi: '🚕',
  'U-Bahn': '🚇', Zug: '🚆', Gleis: '🛤️', anrufen: '📞', einkaufen: '🛒', fernsehen: '📺', Tablette: '💊', krank: '🤒', schnell: '⚡',
  // Alltag, Feste
  Arbeit: '💼', Pause: '⏸️', Fahrrad: '🚲', Party: '🥳', Reise: '🗺️', Sport: '🏋️', Cello: '🎻', Orchester: '🎼', lachen: '😂', schlafen: '😴', denken: '🤔',
  Schatz: '💝', Frühling: '🌷', Sommer: '☀️', Herbst: '🍂', Winter: '❄️', Karneval: '🎉', Silvester: '🎆', Geburtstag: '🎂', Welt: '🌍', Fallschirm: '🪂',
  Tagebuch: '📔', feiern: '🎊', segeln: '⛵', wandern: '🥾', fliegen: '🛩️', Interview: '🎙️', Rockmusik: '🤘',
};
/** Flags are left out: Windows shows them as two letters (FR), which would give the answer away. */
const isFlag = e => /[\u{1F1E6}-\u{1F1FF}]/u.test(e || '');
const lookup = w => (w.type === 'noun' || w.type === 'verb' || w.type === 'adj' || w.type === 'phrase' ? EMOJI[w.de.replace(/·/g, '')] : undefined);
export const emojiOf = w => { const e = lookup(w); return isFlag(e) ? undefined : e; };

const GROUPS = [
  ['🕐', '🕰️'], ['📞', '☎️', '📱', '📠'], ['🎵', '🎼', '🎤', '🤘', '🎻', '🎸', '👩‍🎤', '👨‍🎤'], ['🚆', '🚉', '🚈', '🚇', '🛤️', '🚋', '🚏', '🚌'],
  ['🌃', '🌙', '🌆', '🌅', '🌞', '☀️'], ['🥖', '🍞', '🥯', '🥐', '🥪', '🏪'], ['🍰', '🎂', '🧁'], ['💶', '💰', '🧾'], ['🖥️', '💻', '🖱️', '🖨️'], ['✉️', '📧', '💌'],
  ['📕', '📖', '📚', '📓', '📔'], ['✏️', '🖊️'], ['🎉', '🥳', '🎊', '🎆'], ['🏢', '🏫', '🏬', '🏪', '🏛️'], ['🥤', '🧃', '💧'], ['🍺', '🍻', '🍸', '🍷'], ['🌳', '🌲', '🏞️'],
  ['🛫', '✈️', '🛩️'], ['🚲', '🚴'], ['🧳', '🛄', '🗺️'], ['🏊', '🏊‍♂️', '🌊'], ['🎬', '🍿', '📺'], ['👜', '👛', '💼'], ['🖼️', '🎨', '🖌️', '👨‍🎨'], ['🎓', '🏫', '👨‍🎓', '👩‍🎓', '👨‍🏫', '👩‍🏫'],
  ['🍖', '🥩', '🌭'], ['☕', '🍵', '🫖'], ['🎁', '💝', '❤️'], ['👴', '👨‍👩‍👧‍👦', '👵', '👶', '🧒'], ['🍳', '👨‍🍳', '👩‍🍳', '🍲', '🍽️'], ['👨‍⚕️', '👩‍⚕️', '🤒', '💊'], ['🚗', '🚕'], ['🥾', '🚶'], ['💡', '🤔'],
];
export const lookAlike = (a, b) => GROUPS.some(g => g.includes(a) && g.includes(b));
