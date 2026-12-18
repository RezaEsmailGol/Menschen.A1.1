// Irregular verbs that occur in Menschen A1.1 (lesson = lesson where the verb is introduced).
// Perfekt forms follow the publisher's list "Menschen A1-A2 unregelmäßige Verben".
// In the sentences [x] marks the conjugated form; `person` is the index in PERSONS.
export const VERB_GROUPS = [
  { id: 'basis', de: 'sein, haben, wissen', fa: 'سه فعل پایه', hintFa: 'این سه فعل الگو ندارند ولی از همه پرکاربردترند. شکل ihr از wissen فقط «ihr wisst» است.' },
  { id: 'e-i', de: 'e → i', fa: 'تغییر e به i', hintFa: 'فقط در du و er/sie/es: sprechen، du sprichst، er spricht. شکل ihr عوض نمی‌شود: ihr sprecht.' },
  { id: 'e-ie', de: 'e → ie', fa: 'تغییر e به ie', hintFa: 'lesen: du liest، er liest. sehen: du siehst، er sieht. شکل ihr عوض نمی‌شود: ihr lest، ihr seht.' },
  { id: 'a-ae', de: 'a → ä', fa: 'تغییر a به ä', hintFa: 'fahren: du fährst، er fährt. شکل ihr اوملات ندارد: ihr fahrt.' },
  { id: 'modal', de: 'Modalverben', fa: 'فعل‌های وجهی', hintFa: 'ich و er/sie/es یکسان‌اند و پایان ‎-t ندارند: ich kann، er kann.' },
  { id: 'perfekt', de: 'Perfekt', fa: 'فقط در گذشته بی‌قاعده', hintFa: 'این فعل‌ها در زمان حال باقاعده‌اند، ولی Partizip آن‌ها را باید حفظ کرد: trinken، hat getrunken.' },
];

const v = (inf, fa, lesson, group, praesens, perfekt, person, sentence, sentenceFa) =>
  ({ inf, fa, lesson, group, praesens: praesens.split(' ').map(x => x.replace('_', ' ')), perfekt, person, sentence, sentenceFa });
const p = (inf, fa, lesson, perfekt) => ({ inf, fa, lesson, group: 'perfekt', perfekt });

export const IRREGULAR = [
  v('sein', 'بودن', 1, 'basis', 'bin bist ist sind seid sind', 'ist gewesen', 4, '[Seid] ihr heute zu Hause?', 'امروز خانه هستید؟'),
  v('haben', 'داشتن', 2, 'basis', 'habe hast hat haben habt haben', 'hat gehabt', 2, 'Sara [hat] heute keine Zeit.', 'سارا امروز وقت ندارد.'),
  v('wissen', 'دانستن', 8, 'basis', 'weiß weißt weiß wissen wisst wissen', 'hat gewusst', 0, 'Kommt er zum Kurs? – Ich [weiß] nicht.', 'به کلاس می‌آید؟ – نمی‌دانم.'),

  v('sprechen', 'صحبت کردن', 3, 'e-i', 'spreche sprichst spricht sprechen sprecht sprechen', 'hat gesprochen', 1, '[Sprichst] du Deutsch?', 'آلمانی صحبت می‌کنی؟'),
  v('treffen', 'ملاقات کردن', 7, 'e-i', 'treffe triffst trifft treffen trefft treffen', 'hat getroffen', 1, 'Wann [triffst] du mich?', 'کی مرا ملاقات می‌کنی؟'),
  v('essen', 'خوردن', 8, 'e-i', 'esse isst isst essen esst essen', 'hat gegessen', 1, 'Wann [isst] du dein Frühstück?', 'کی صبحانه‌ات را می‌خوری؟'),
  v('nehmen', 'گرفتن، برداشتن', 10, 'e-i', 'nehme nimmst nimmt nehmen nehmt nehmen', 'hat genommen', 2, 'Er [nimmt] eine Tablette.', 'او یک قرص می‌خورد.'),
  v('geben', 'دادن', 12, 'e-i', 'gebe gibst gibt geben gebt geben', 'hat gegeben', 2, 'Im Sommer [gibt] es viele Festivals.', 'تابستان جشنواره‌های زیادی هست.'),

  v('sehen', 'دیدن', 5, 'e-ie', 'sehe siehst sieht sehen seht sehen', 'hat gesehen', 1, '[Siehst] du heute Abend deinen Lieblingsfilm?', 'امشب فیلم مورد علاقه‌ات را می‌بینی؟'),
  v('lesen', 'خواندن', 7, 'e-ie', 'lese liest liest lesen lest lesen', 'hat gelesen', 1, '[Liest] du heute deinen Lieblingsroman?', 'امروز رمان مورد علاقه‌ات را می‌خوانی؟'),
  v('fernsehen', 'تلویزیون دیدن', 10, 'e-ie', 'sehe_fern siehst_fern sieht_fern sehen_fern seht_fern sehen_fern', 'hat ferngesehen', 2, 'Er [sieht] jeden Abend [fern].', 'او هر شب تلویزیون می‌بیند.'),
  v('ansehen', 'نگاه کردن', 10, 'e-ie', 'sehe_an siehst_an sieht_an sehen_an seht_an sehen_an', 'hat angesehen', 1, 'Was [siehst] du [an]?', 'به چه نگاه می‌کنی؟'),

  v('fahren', 'راندن، با وسیله رفتن', 7, 'a-ae', 'fahre fährst fährt fahren fahrt fahren', 'ist gefahren', 2, 'Mein Bruder [fährt] toll Auto.', 'برادرم عالی رانندگی می‌کند.'),
  v('abfahren', 'حرکت کردن', 10, 'a-ae', 'fahre_ab fährst_ab fährt_ab fahren_ab fahrt_ab fahren_ab', 'ist abgefahren', 2, 'Der Zug [fährt] um neun Uhr [ab].', 'قطار ساعت نه حرکت می‌کند.'),
  v('schlafen', 'خوابیدن', 11, 'a-ae', 'schlafe schläfst schläft schlafen schlaft schlafen', 'hat geschlafen', 2, 'Das Baby [schläft] jetzt.', 'نوزاد الان خواب است.'),
  v('einladen', 'دعوت کردن', 11, 'a-ae', 'lade_ein lädst_ein lädt_ein laden_ein ladet_ein laden_ein', 'hat eingeladen', 1, 'Wen [lädst] du zur Party [ein]?', 'چه کسی را به مهمانی دعوت می‌کنی؟'),
  v('anfangen', 'شروع شدن', 12, 'a-ae', 'fange_an fängst_an fängt_an fangen_an fangt_an fangen_an', 'hat angefangen', 2, 'Der Film [fängt] um acht [an].', 'فیلم ساعت هشت شروع می‌شود.'),
  v('gefallen', 'مورد پسند بودن', 12, 'a-ae', 'gefalle gefällst gefällt gefallen gefallt gefallen', 'hat gefallen', 2, 'Das Fest [gefällt] mir sehr.', 'از جشن خیلی خوشم می‌آید.'),

  v('können', 'توانستن', 7, 'modal', 'kann kannst kann können könnt können', null, 4, '[Könnt] ihr Deutsch sprechen?', 'می‌توانید آلمانی صحبت کنید؟'),
  v('wollen', 'خواستن (اراده)', 7, 'modal', 'will willst will wollen wollt wollen', null, 2, 'Er [will] in Deutschland arbeiten.', 'او می‌خواهد در آلمان کار کند.'),
  v('mögen', 'دوست داشتن', 9, 'modal', 'mag magst mag mögen mögt mögen', 'hat gemocht', 1, '[Magst] du keinen Käse?', 'پنیر دوست نداری؟'),
  v('möchten', 'خواستن (مؤدبانه)', 9, 'modal', 'möchte möchtest möchte möchten möchtet möchten', null, 4, 'Warum [möchtet] ihr Deutsch lernen?', 'چرا می‌خواهید آلمانی یاد بگیرید؟'),

  p('kommen', 'آمدن', 1, 'ist gekommen'), p('heißen', 'نام داشتن', 1, 'hat geheißen'), p('finden', 'پیدا کردن', 4, 'hat gefunden'),
  p('schreiben', 'نوشتن', 5, 'hat geschrieben'), p('bekommen', 'دریافت کردن', 5, 'hat bekommen'), p('gehen', 'رفتن', 6, 'ist gegangen'),
  p('schwimmen', 'شنا کردن', 7, 'ist geschwommen'), p('singen', 'آواز خواندن', 7, 'hat gesungen'), p('trinken', 'نوشیدن', 8, 'hat getrunken'),
  p('kennen', 'شناختن', 9, 'hat gekannt'), p('ankommen', 'رسیدن', 10, 'ist angekommen'), p('anrufen', 'زنگ زدن', 10, 'hat angerufen'),
  p('einsteigen', 'سوار شدن', 10, 'ist eingestiegen'), p('aussteigen', 'پیاده شدن', 10, 'ist ausgestiegen'), p('umsteigen', 'عوض کردن قطار/خط', 10, 'ist umgestiegen'),
  p('mitbringen', 'همراه آوردن', 10, 'hat mitgebracht'), p('denken', 'فکر کردن', 11, 'hat gedacht'), p('fliegen', 'پرواز کردن', 12, 'ist geflogen'), p('springen', 'پریدن', 12, 'ist gesprungen'),
];

export const PRAETERITUM = {
  sein: ['war', 'warst', 'war', 'waren', 'wart', 'waren'],
  haben: ['hatte', 'hattest', 'hatte', 'hatten', 'hattet', 'hatten'],
};
