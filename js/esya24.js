/* 5.5 (2024): eşya fiyatları, ağırlıkları, açıklamaları ve sınıfların başlangıç ekipmanı.
   ESYA_KATALOG ve SILAH_EK, surum24() ile birlikte yerinde değişir; 2014'e dönünce özgün liste aynen gelir. */
'use strict';

const E24_KZ = 'KZ 8 + ÇEV değiştiricin + yeterlilik bonusun ÇEV kurtarması';
/* var olan eşyalarda değişenler: ad: [fiyat, ağırlık, açıklama] (null = aynı) */
const ESYA24_DEGISEN = {
  'Kâşif çantası': [null, 55, 'Sırt çantası, uyku tulumu, 2 şişe yağ, 10 günlük erzak, halat, çakmak kutusu, 10 meşale ve matara.'],
  'Zindan çantası': [null, 55, 'Sırt çantası, demir dikenler, levye, 2 şişe yağ, 10 günlük erzak, halat, çakmak kutusu, 10 meşale ve matara.'],
  'Rahip çantası': ['33 ap', 29, 'Sırt çantası, battaniye, kutsal su, kandil, 7 günlük erzak, cüppe ve çakmak kutusu.'],
  'Akademisyen çantası': [null, 22, 'Sırt çantası, kitap, mürekkep, tüy kalem, kandil, 10 şişe yağ, 10 yaprak parşömen ve çakmak kutusu.'],
  'Diplomat çantası': [null, 39, 'Sandık, şık kıyafet, mürekkep, 5 tüy kalem, kandil, 2 harita kılıfı, 4 şişe yağ, 5 yaprak kâğıt, 5 yaprak parşömen, parfüm ve çakmak kutusu.'],
  'Sanatçı çantası': [null, 58.5, 'Sırt çantası, uyku tulumu, çan, yönlü fener, 3 kostüm, ayna, 8 şişe yağ, 9 günlük erzak, çakmak kutusu ve matara.'],
  'Hırsız çantası': [null, 42, 'Sırt çantası, bilyeler, çan, 10 mum, levye, kapaklı fener, 7 şişe yağ, 5 günlük erzak, halat, çakmak kutusu ve matara.'],
  'Meşale': [null, null, '1 saat yanar; 20 ft parlak, 20 ft daha loş ışık verir. Saldırı eyleminde basit yakın dövüş silahı gibi vurulabilir: isabette 1 ateş hasarı.'],
  'Yağ şişesi': [null, null, `Kandil ve fener yakıtı (6 saat). Saldırı eylemindeki bir saldırının yerine 20 ft içine fırlatılır: ${E24_KZ}, başaramayan 1 dakika yağlı kalır ve ateş hasarı alırsa 5 ateş hasarı daha alır. Yere dökülüp yakılırsa 5 ft karede 2 tur yanar (5 ateş).`],
  'Çakmak kutusu': [null, null, 'Mum, kandil, fener ya da meşaleyi bonus eylemle, diğer ateşleri 1 dakikada yakar.'],
  'Kanca (ipli)': [null, null, 'Eylemle 50 ft içindeki bir çıkıntıya atılır; KZ 13 ÇEV (Akrobasi) kontrolüyle tutunur. Halat bağlıysa tırmanılır.'],
  'Tırmanış kiti': [null, null, 'Eylemle kendini sabitlersin: sabit noktadan 25 ft\'ten fazla düşmez, 25 ft\'ten fazla uzaklaşamazsın. Bonus eylemle çözülür.'],
  'İyileşme iksiri': [null, null, 'Bonus eylemle içilir ya da 5 ft içindeki birine içirilir; içen 2d4 + 2 CP iyileşir.'],
  'Panzehir': [null, null, 'Bonus eylemle içilir; 1 saat boyunca Zehirlenmiş durumuna karşı ve onu bitirmek için yapılan kurtarmalarda avantaj.'],
  'Kutsal su': [null, null, `Saldırı eylemindeki bir saldırının yerine 20 ft içindeki bir yaratığa fırlatılır: ${E24_KZ}, başaramayan iblis ya da ölümsüz 2d8 ışıma hasarı alır.`],
  'Asit şişesi': [null, null, `Saldırı eylemindeki bir saldırının yerine 20 ft içine fırlatılır: ${E24_KZ}, başaramayan 2d6 asit hasarı alır.`],
  'Simya ateşi': [null, null, `Saldırı eylemindeki bir saldırının yerine 20 ft içine fırlatılır: ${E24_KZ}, başaramayan 1d4 ateş hasarı alır ve yanmaya başlar (her turunun başında 1d4 ateş).`],
  'Temel zehir': [null, null, 'Bonus eylemle bir silaha ya da 3 mermiye sürülür (1 dakika). O silahtan delme ya da kesme hasarı alan 1d4 zehir hasarı daha alır; zehir bir kez işler.'],
  'Demir dikenler': [null, null, '5 ft karelik alana serilir. Alana giren KZ 15 ÇEV kurtarmasını başaramazsa 1 delme hasarı alır ve hızı sonraki turunun başına kadar 0 olur.'],
  'Bilyeler': [null, null, '10 ft karelik alana dökülür. Alana giren KZ 10 ÇEV kurtarmasını başaramazsa Yerde olur.'],
  'Av kapanı': [null, null, 'Basan KZ 13 ÇEV kurtarmasını başaramazsa 1d4 delme hasarı alır, hızı sonraki turunun başına kadar 0 olur ve zincirin boyundan (3 ft) uzağa gidemez.'],
  'Kelepçe': [null, null, 'Yakalanmış, Etkisiz ya da Kısıtlanmış Küçük/Orta yaratığa KZ 13 ÇEV (El Çabukluğu) ile takılır; takılı olan saldırılarda dezavantajlıdır. Kurtulmak KZ 20 ÇEV, kırmak KZ 25 GÜÇ (Atletizm).'],
  'Zincir (10 ft)': [null, null, 'Yakalanmış, Etkisiz ya da Kısıtlanmış yaratığa KZ 13 GÜÇ (Atletizm) ile sarılır. Kurtulmak KZ 18 ÇEV (Akrobasi) ister.'],
  'Ağ': [null, null, `Saldırı eylemindeki bir saldırının yerine 15 ft içindeki yaratığa atılır: ${E24_KZ}, başaramayan Kısıtlanmış olur. KZ 10 GÜÇ (Atletizm) ya da ağı parçalamak (ZS 10, 5 CP) kurtarır; Devasa ve üstü etkilenmez.`],
};
/* 5.5 listesinde olmayanlar: eski karakterlerde tanınır ama dükkânda görünmez */
const ESYA24_YOK = ['Kenevir ip (50 ft)', 'İpek ip (50 ft)', 'Çekiç', 'Çivi (piton)', 'Kazma (madenci)', 'Yemek takımı', 'Mühür yüzüğü', 'Günlük kıyafet', 'Bileme taşı', 'Kum saati', 'Olta takımı', 'Arkana odağı', 'Druid odağı'];
const ESYA24_YENI = [
  ['Arkana odağı (kristal)', 'arkana odağı (kristal),kristal', '10 ap', 1, 'Efsuncu, warlock ve büyücüler büyü odağı olarak kullanır.'],
  ['Arkana odağı (küre)', 'arkana odağı (küre),küre', '20 ap', 3, 'Efsuncu, warlock ve büyücüler büyü odağı olarak kullanır.'],
  ['Arkana odağı (çubuk)', 'arkana odağı (çubuk)', '10 ap', 2, 'Efsuncu, warlock ve büyücüler büyü odağı olarak kullanır.'],
  ['Arkana odağı (değnek)', 'arkana odağı (değnek),değnek', '10 ap', 1, 'Efsuncu, warlock ve büyücüler büyü odağı olarak kullanır.'],
  ['Odak asası', 'odak asası', '5 ap', 0, 'Hem büyü odağı hem de Asa (Quarterstaff) silahıdır; envantere konunca Asa silah listene de eklenir ve ağırlığı (4 lb) orada sayılır.'],
  ['Ökseotu dalı (druid odağı)', 'ökseotu dalı (druid odağı),ökseotu', '1 ap', 0, 'Druid ve korucular büyü odağı olarak kullanır.'],
  ['Porsuk değneği (druid odağı)', 'porsuk değneği', '10 ap', 1, 'Druid ve korucular büyü odağı olarak kullanır.'],
  ['Kurşun (10)', 'kurşun,firearm bullet', '3 ap', 2, 'Tüfek ve tabanca mermisi.'],
  ['Halat', 'halat,rope', '1 ap', 5, 'KZ 10 ÇEV (El Çabukluğu) ile düğümlenir; KZ 20 GÜÇ (Atletizm) ile koparılır. Yakalanmış, Etkisiz ya da Kısıtlanmış birini bağlar; kurtulmak KZ 15 ÇEV (Akrobasi).'],
  ['Demir çivi (10)', 'demir çivi,iron spike', '1 ap', 5, 'Çekiçle çakılır; kapı sıkıştırmaya ya da halat bağlamaya yarar.'],
  ['Arbalet oku kılıfı', 'arbalet oku kılıfı,cıvatası kılıfı,cıvata kılıfı', '1 ap', 1, '20 arbalet oku alır.'],
  ['Harita ya da parşömen kılıfı', 'harita kılıfı,parşömen kılıfı', '1 ap', 1, '10 yaprak kâğıt ya da 5 yaprak parşömen alır.'],
  ['Harita', 'harita', '1 ap', 0, 'İlgili bölgede yön bulmak için yapılan Hayatta Kalma kontrollerine +5.'],
  ['Kâğıt', 'kâğıt,kağıt', '2 gp', 0, 'Bir yaprak kâğıt.'],
  ['Parfüm', 'parfüm,perfume', '5 ap', 0, 'Sürüldükten sonra 1 saat boyunca 5 ft içindeki sana kayıtsız insansılara karşı İkna kontrollerinde avantaj.'],
  ['Fıçı', 'fıçı,barrel', '2 ap', 70, 'Yaklaşık 150 litre sıvı alır.'],
  ['Sepet', 'sepet,basket', '4 gp', 2, '40 lb eşya alır.'],
  ['Cam şişe', 'cam şişe', '2 ap', 2, 'Yaklaşık yarım litre alır.'],
  ['Kova', 'kova,bucket', '5 bp', 2, 'Yaklaşık 15 litre alır.'],
  ['Makara takımı', 'makara,block and tackle', '1 ap', 5, 'Kaldırabileceğin ağırlığı dört katına çıkarır.'],
  ['Testi', 'testi,jug', '2 bp', 4, 'Yaklaşık 4 litre alır.'],
  ['Merdiven', 'merdiven,ladder', '1 gp', 25, '10 ft uzunluğundadır.'],
  ['Sırık', 'sırık,pole', '5 bp', 7, '10 ft uzunluğundadır; uzağa dokunmak ve atlamak için.'],
  ['Çuval', 'çuval,sack', '1 bp', 0.5, '30 lb eşya alır.'],
  ['İşaret düdüğü', 'düdük,düdüğü', '5 bp', 0, 'Sesi 600 ft öteden duyulur.'],
  ['Sicim', 'sicim', '1 gp', 0, '10 ft uzunluğundadır.'],
  ['Küçük cam şişe', 'küçük cam şişe,vial', '1 ap', 0, 'Yaklaşık 100 ml alır.'],
  ['Büyü parşömeni (cantrip)', 'büyü parşömeni (cantrip)', '30 ap', 0, 'Listendeki bir cantripi malzemesiz yapmanı sağlar; kullanılınca dağılır (KZ 13, saldırı +5).'],
  ['Büyü parşömeni (1. seviye)', 'büyü parşömeni (1. seviye)', '50 ap', 0, 'Listendeki 1. seviye bir büyüyü malzemesiz yapmanı sağlar; kullanılınca dağılır (KZ 13, saldırı +5).'],
];
ESYA24_YENI.push(['Ejderha satrancı', 'ejderha satrancı,dragonchess', '1 ap', 0, 'Oyun takımı.'], ['Üç ejder oyunu', 'üç ejder,three-dragon', '1 ap', 0, 'Kartlarla oynanan oyun takımı.']);
/* zanaatkâr aletleri: [ad, fiyat ap, lb] */
const ZANAAT24 = [['Ahşap oyma aletleri', 1, 5], ['Aşçı gereçleri', 1, 8], ['Ayakkabıcı aletleri', 5, 5], ['Boyacı malzemeleri', 10, 5], ['Camcı aletleri', 30, 5], ['Çömlekçi aletleri', 10, 3], ['Demirci aletleri', 20, 8], ['Deri işleme aletleri', 5, 5],
  ['Dokumacı aletleri', 1, 5], ['Duvarcı aletleri', 10, 8], ['Haritacı aletleri', 15, 6], ['Hattat malzemeleri', 10, 5], ['Kuyumcu aletleri', 25, 2], ['Marangoz aletleri', 8, 6], ['Mayacı malzemeleri', 20, 9], ['Simyacı malzemeleri', 50, 8], ['Tamirci aletleri', 50, 10]];
const MUZIK24 = [['Davul', 6, 3], ['Flüt', 2, 1], ['Gayda', 30, 6], ['Korno', 3, 2], ['Lavta', 35, 2], ['Lir', 30, 2], ['Pan flüt', 12, 2], ['Santur', 25, 10], ['Viyola', 30, 1], ['Zurna', 2, 1]];

const ESYA14 = ESYA_KATALOG.slice();
const ESYA24 = (() => {
  const L = ESYA14.map(e => { const d = ESYA24_DEGISEN[e.ad]; const y = d ? Object.assign({}, e, { fiyat: d[0] || e.fiyat, agirlik: d[1] ?? e.agirlik, aciklama: d[2] || e.aciklama }) : Object.assign({}, e); if (ESYA24_YOK.includes(e.ad)) y.eski = true; if (e.ad === 'Sadak') y.anahtarlar = [...e.anahtarlar, 'ok kılıfı']; if (e.ad === 'Kitap') y.anahtarlar = [...e.anahtarlar, 'kitabı']; if (e.ad === 'Kandil') y.anahtarlar = [...e.anahtarlar, 'lamba']; if (/herbalism/.test(e.anahtarlar.join())) y.anahtarlar = [...e.anahtarlar, 'şifalı ot kiti']; return y; });
  const ekle = (ad, anahtar, fiyat, agirlik, aciklama) => { if (!L.some(x => x.ad === ad)) L.push({ ad, anahtarlar: anahtar.split(',').map(x => x.trim().toLocaleLowerCase('tr')), fiyat, agirlik, aciklama }); };
  ESYA24_YENI.forEach(a => ekle(...a));
  ZANAAT24.forEach(([ad, f, a]) => ekle(ad, ad, f + ' ap', a, 'Zanaatkâr aleti. Yeterliysen ilgili kontrollere yeterlilik bonusunu eklersin; ilgili beceride de yeterliysen avantaj alırsın.'));
  MUZIK24.forEach(([ad, f, a]) => ekle(ad, ad, f + ' ap', a, 'Müzik aleti; ozanlar büyü odağı olarak kullanabilir.'));
  return L;
})();
const SILAH14_CEKIC = SILAH_EK.Warhammer; const OZL14_HEAVY = OZELLIK_ACIKLAMA.heavy;
let ESYA_K24 = false;
function esyaSurum(k24) {
  k24 = !!k24; if (ESYA_K24 === k24) return; ESYA_K24 = k24;
  ESYA_KATALOG.splice(0, ESYA_KATALOG.length, ...(k24 ? ESYA24 : ESYA14));
  SILAH_EK.Warhammer = k24 ? ['15 ap', 5] : SILAH14_CEKIC;
  OZELLIK_ACIKLAMA.heavy = k24 ? 'Ağır: Yakın dövüş silahında GÜÇ, menzilli silahta ÇEV puanın 13\'ten düşükse saldırıların dezavantajlıdır.' : OZL14_HEAVY;
}
{ const _s = surum24; surum24 = function (k24) { _s(k24); esyaSurum(k24); }; }

/* ---------- sınıfların başlangıç ekipmanı: seçenekler; '#15' = 15 altın */
const BASLANGIC24 = {
  barbarian: [['Büyük balta', '4 El baltası', 'Kâşif çantası', '#15'], ['#75']],
  bard: [['Deri zırh', '2 Hançer', '@muzik24', 'Sanatçı çantası', '#19'], ['#90']],
  cleric: [['Zincir gömlek', 'Kalkan', 'Gürz', 'Kutsal sembol', 'Rahip çantası', '#7'], ['#110']],
  druid: [['Deri zırh', 'Kalkan', 'Orak', 'Odak asası', 'Kâşif çantası', 'Şifalı ot kiti', '#9'], ['#50']],
  fighter: [['Zincir zırh', 'Büyük kılıç', 'Zincirli topuz', '8 Cirit', 'Zindan çantası', '#4'], ['Çivili deri zırh', 'Pala', 'Kısa kılıç', 'Uzun yay', '20 ok', 'Sadak', 'Zindan çantası', '#11'], ['#155']],
  monk: [['Mızrak', '5 Hançer', '@alet24', 'Kâşif çantası', '#11'], ['#50']],
  paladin: [['Zincir zırh', 'Kalkan', 'Uzun kılıç', '6 Cirit', 'Kutsal sembol', 'Rahip çantası', '#9'], ['#150']],
  ranger: [['Çivili deri zırh', 'Pala', 'Kısa kılıç', 'Uzun yay', '20 ok', 'Sadak', 'Ökseotu dalı (druid odağı)', 'Kâşif çantası', '#7'], ['#150']],
  rogue: [['Deri zırh', '2 Hançer', 'Kısa kılıç', 'Kısa yay', '20 ok', 'Sadak', 'Hırsız aletleri', 'Hırsız çantası', '#8'], ['#100']],
  sorcerer: [['Mızrak', '2 Hançer', 'Arkana odağı (kristal)', 'Zindan çantası', '#28'], ['#50']],
  warlock: [['Deri zırh', 'Orak', '2 Hançer', 'Arkana odağı (küre)', 'Kitap (gizli ilimler)', 'Akademisyen çantası', '#15'], ['#100']],
  wizard: [['2 Hançer', 'Odak asası', 'Cüppe', 'Büyü kitabı', 'Akademisyen çantası', '#5'], ['#55']],
};
const AP24_ALTIN = 50; // geçmiş eşyaları yerine
const AP24_SECIM = { 'oyun takımı': '@oyun24', 'müzik aleti': '@muzik24', 'zanaatkâr aletleri': '@zanaat24' };
const OYUN24 = [['Zar takımı', 0.1, 0], ['Ejderha satrancı', 1, 0], ['İskambil destesi', 0.5, 0], ['Üç ejder oyunu', 1, 0]];
if (typeof BS_SECIM !== 'undefined') {
  const ls = L => L.map(a => ({ id: a[0], ad: a[0] })).sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
  BS_SECIM['@muzik24'] = ['Bir müzik aleti', () => ls(MUZIK24)];
  BS_SECIM['@zanaat24'] = ['Bir zanaatkâr aleti', () => ls(ZANAAT24)];
  BS_SECIM['@oyun24'] = ['Bir oyun takımı', () => ls(OYUN24)];
  BS_SECIM['@alet24'] = ['Yeterli olduğun zanaatkâr ya da müzik aleti', () => [...ls(ZANAAT24), ...ls(MUZIK24)]];
}
