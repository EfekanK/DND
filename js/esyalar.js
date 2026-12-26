/* Eşya kataloğu: silah/zırh ayrıntıları + macera eşyaları, aletler, paketler.
   Açıklamalar bu program için yazılmış kısa özetlerdir. Fiyatlar: ap=altın, gp=gümüş, bp=bakır. Ağırlık: lb (≈0,45 kg). */
'use strict';

const SILAH_EK = { // id: [fiyat, ağırlık lb]
  Club: ['1 gp', 2], Dagger: ['2 ap', 1], Greatclub: ['2 gp', 10], Handaxe: ['5 ap', 2], Javelin: ['5 gp', 2], 'Light hammer': ['2 ap', 2],
  Mace: ['5 ap', 4], Quarterstaff: ['2 gp', 4], Sickle: ['1 ap', 2], Spear: ['1 ap', 3], 'Light crossbow': ['25 ap', 5], Dart: ['5 bp', 0.25],
  Shortbow: ['25 ap', 2], Sling: ['1 gp', 0], Battleaxe: ['10 ap', 4], Flail: ['10 ap', 2], Glaive: ['20 ap', 6], Greataxe: ['30 ap', 7],
  Greatsword: ['50 ap', 6], Halberd: ['20 ap', 6], Lance: ['10 ap', 6], Longsword: ['15 ap', 3], Maul: ['10 ap', 10], Morningstar: ['15 ap', 4],
  Pike: ['5 ap', 18], Rapier: ['25 ap', 2], Scimitar: ['25 ap', 3], Shortsword: ['10 ap', 2], Trident: ['5 ap', 4], 'War pick': ['5 ap', 2],
  Warhammer: ['15 ap', 2], Whip: ['2 ap', 3], Blowgun: ['10 ap', 1], 'Hand crossbow': ['75 ap', 3], 'Heavy crossbow': ['50 ap', 18], Longbow: ['50 ap', 2], Musket: ['500 ap', 10], Pistol: ['250 ap', 3],
};
const ZIRH_EK = { Padded: ['5 ap', 8], Leather: ['10 ap', 10], 'Studded leather': ['45 ap', 13], Hide: ['10 ap', 12], 'Chain shirt': ['50 ap', 20],
  'Scale mail': ['50 ap', 45], Breastplate: ['400 ap', 20], 'Half plate': ['750 ap', 40], 'Ring mail': ['30 ap', 40], 'Chain mail': ['75 ap', 55],
  Splint: ['200 ap', 60], Plate: ['1500 ap', 65], Shield: ['10 ap', 6] };

const OZELLIK_ACIKLAMA = {
  finesse: 'Çeviklik: Saldırı ve hasarda GÜÇ yerine ÇEV kullanılabilir.',
  light: 'Hafif: İki silahla dövüşe uygundur; ikinci el saldırısı bonus eylemle yapılır.',
  thrown: 'Fırlatılabilir: Menzilli saldırı için fırlatılabilir; yakın dövüş silahıysa yine GÜÇ kullanılır.',
  'two-handed': 'İki el: Saldırırken iki el gerekir.',
  heavy: 'Ağır: Küçük boyutlu yaratıklar bu silahla saldırırken dezavantaj alır.',
  reach: 'Uzun erim: Saldırı menziline 5 ft eklenir (fırsat saldırıları dahil).',
  loading: 'Doldurma: Bir eylem/tepki/bonus eylemde, kaç saldırın olursa olsun yalnızca bir mermi atılır.',
  versatile: 'Çok yönlü: İki elle tutulursa parantezdeki hasar zarı kullanılır.',
};

/* [Türkçe ad, eşleşme anahtarları (virgülle), fiyat, ağırlık lb, açıklama] */
const ESYA_HAM = [
  // Paketler
  ['Kâşif çantası', 'kâşif çantası,kaşif çantası,explorer', '10 ap', 59, 'Sırt çantası, uyku tulumu, yemek takımı, çakmak kutusu, 10 meşale, 10 günlük erzak, matara ve 50 ft kenevir ip.'],
  ['Zindan çantası', 'zindan çantası,dungeoneer', '12 ap', 61.5, 'Sırt çantası, levye, çekiç, 10 çivi (piton), 10 meşale, çakmak kutusu, 10 günlük erzak, matara ve 50 ft kenevir ip.'],
  ['Rahip çantası', 'rahip çantası,priest', '19 ap', 24, 'Sırt çantası, battaniye, 10 mum, çakmak kutusu, sadaka kutusu, 2 kalıp tütsü, buhurdan, cüppe, 2 günlük erzak ve matara.'],
  ['Akademisyen çantası', 'akademisyen çantası,scholar', '40 ap', 10, 'Sırt çantası, bilgi kitabı, mürekkep şişesi, tüy kalem, 10 sayfa parşömen, küçük kum torbası ve küçük bıçak.'],
  ['Diplomat çantası', 'diplomat çantası,diplomat', '39 ap', 36, 'Sandık, 2 harita kılıfı, şık kıyafet, mürekkep ve kalem, kandil, 2 şişe yağ, 5 kâğıt, parfüm, mühür mumu ve sabun.'],
  ['Sanatçı çantası', 'sanatçı çantası,eğlence çantası,entertainer', '40 ap', 38, 'Sırt çantası, uyku tulumu, 2 kostüm, 5 mum, 5 günlük erzak, matara ve kılık değiştirme kiti.'],
  ['Hırsız çantası', 'hırsız çantası,burglar', '16 ap', 44.5, 'Sırt çantası, 1000 bilye, 10 ft ip, çan, 5 mum, levye, çekiç, 10 çivi, kapaklı fener, 2 şişe yağ, 5 günlük erzak, çakmak kutusu, matara ve 50 ft ip.'],
  // Büyü odakları
  ['Bileşen kesesi', 'bileşen kesesi,component pouch', '25 ap', 2, 'Malzeme bileşeni gereken, fiyatı belirtilmemiş büyüler için gerekli malzemeleri içeren su geçirmez kese.'],
  ['Arkana odağı', 'arkana odağı,arcane focus,kristal,küre,değnek', '10–20 ap', 1, 'Kristal, küre, çubuk, asa veya değnek. Büyücü, efsuncu ve warlock sınıfları fiyatı belirtilmemiş malzeme bileşenleri yerine kullanabilir.'],
  ['Kutsal sembol', 'kutsal sembol,holy symbol', '5 ap', 1, 'Muska, amblem veya kutsal emanet. Ruhban ve paladinler büyü odağı olarak kullanır; elde tutulmalı, görünür takılmalı veya kalkana işlenmiş olmalı.'],
  ['Druid odağı', 'druid odağı,druidic focus,ökseotu', '1–10 ap', 1, 'Ökseotu dalı, porsuk asası, tahta asa veya totem. Druidler büyü odağı olarak kullanır.'],
  ['Büyü kitabı', 'büyü kitabı,spellbook', '50 ap', 3, '100 sayfalık deri ciltli kitap. Büyücünün öğrendiği büyüleri içerir; yeni büyü kopyalamak seviye başına 2 saat sürer, 50 ap tutar.'],
  // Işık
  ['Meşale', 'meşale,torch', '1 bp', 1, '1 saat yanar; 20 ft parlak, 20 ft daha loş ışık verir. Doğaçlama silah olarak vurursa 1 ateş hasarı verir.'],
  ['Mum', 'mum,candle', '1 bp', 0, '1 saat boyunca 5 ft parlak, 5 ft daha loş ışık verir.'],
  ['Kandil', 'kandil,lamp', '5 gp', 1, '15 ft parlak, 30 ft daha loş ışık verir; bir şişe yağla 6 saat yanar.'],
  ['Kapaklı fener', 'kapaklı fener,hooded lantern', '5 ap', 2, '30 ft parlak, 30 ft daha loş ışık; bir şişe yağla 6 saat yanar. Kapağı indirilince yalnızca 5 ft loş ışık verir.'],
  ['Yönlü fener', 'yönlü fener,bullseye', '10 ap', 2, '60 ft konide parlak, 60 ft daha loş ışık; bir şişe yağla 6 saat yanar.'],
  ['Yağ şişesi', 'yağ şişesi,yağ,oil', '1 gp', 1, 'Fener yakıtı. Fırlatılabilir (20 ft); yağa bulanan yere/yaratığa ateş değerse 2 tur boyunca 5 ateş hasarı verir.'],
  ['Çakmak kutusu', 'çakmak kutusu,tinderbox', '5 gp', 1, 'Çakmak taşı, çelik ve kav. Meşale gibi şeyleri bir eylemle, diğer ateşleri 1 dakikada yakar.'],
  // Genel
  ['Sırt çantası', 'sırt çantası,backpack', '2 ap', 5, '1 kübik ft / 30 lb eşya taşır.'],
  ['Uyku tulumu', 'uyku tulumu,bedroll', '1 ap', 7, 'Açık havada uyumak için.'],
  ['Battaniye', 'battaniye,blanket', '5 gp', 3, 'Soğuk gecelerde ısınmak için.'],
  ['Erzak', 'erzak,ration', '5 gp / gün', 2, 'Kurutulmuş et, peksimet, meyve ve kuruyemiş; bir günlük yiyecek.'],
  ['Matara', 'matara,waterskin', '2 gp', 5, 'Dolu iken yaklaşık 2 litre su alır.'],
  ['Kenevir ip (50 ft)', 'kenevir ip,hempen,50 ft ip,15 m ip', '1 ap', 10, '2 CP\'ye sahiptir; KZ 17 GÜÇ kontrolüyle koparılabilir.'],
  ['İpek ip (50 ft)', 'ipek ip,silk rope', '10 ap', 5, 'Hafif ip; 2 CP, KZ 17 GÜÇ kontrolüyle koparılabilir.'],
  ['Levye', 'levye,crowbar', '2 ap', 5, 'Kaldıraç sağlanabilen GÜÇ kontrollerinde avantaj verir.'],
  ['Çekiç', 'çekiç,hammer', '1 ap', 3, 'Çivi çakmak ve basit işler için.'],
  ['Çivi (piton)', 'çivi,piton', '5 bp', 0.25, 'Tırmanırken ip bağlamak veya kapıyı sıkıştırmak için.'],
  ['Kanca (ipli)', 'kanca,grappling', '2 ap', 4, 'İpe bağlanıp yüksek yerlere tutunmak için fırlatılır.'],
  ['Tırmanış kiti', 'tırmanış kiti,climber', '25 ap', 12, 'Özel çiviler ve kemer. Eylemle sabitlenince sabitlendiği noktadan 25 ft\'ten fazla düşemez, 25 ft\'ten fazla uzaklaşamaz.'],
  ['Şifacı çantası', 'şifacı çantası,healer\'s kit,ilk yardım', '5 ap', 3, '10 kullanım. Bir eylem ve bir kullanımla 0 CP\'deki bir yaratığı Tıp kontrolü gerekmeden dengeler.'],
  ['İyileşme iksiri', 'iyileşme iksiri,şifa iksiri,potion of healing,healing potion', '50 ap', 0.5, 'İçen yaratık 2d4 + 2 CP iyileşir. İçmek ya da içirmek bir eylemdir.'],
  ['Panzehir', 'panzehir,antitoxin', '50 ap', 0, 'İçen yaratık 1 saat boyunca zehre karşı kurtarmalarda avantaj kazanır.'],
  ['Kutsal su', 'kutsal su,holy water', '25 ap', 1, 'Fırlatılabilir (20 ft, doğaçlama menzilli saldırı). İblis veya ölümsüze isabet ederse 2d6 ışıma hasarı.'],
  ['Asit şişesi', 'asit,acid', '25 ap', 1, 'Fırlatılabilir (20 ft, doğaçlama menzilli saldırı); isabette 2d6 asit hasarı.'],
  ['Simya ateşi', 'simya ateşi,alchemist\'s fire', '50 ap', 1, 'Fırlatılabilir (20 ft); isabette hedef her turunun başında 1d4 ateş hasarı alır. Eylemle KZ 10 ÇEV kontrolüyle söndürülür.'],
  ['Temel zehir', 'temel zehir,poison,zehir şişesi', '100 ap', 0, 'Bir eylemle bir silahı veya 3 mermiyi kaplar (1 dakika). İsabet alan KZ 10 DAY kurtarmasında başarısızsa 1d4 zehir hasarı alır.'],
  ['Demir dikenler', 'demir diken,caltrops', '1 ap', 2, '5 ft karelik alana serilir. Alana giren KZ 15 ÇEV kurtarmasında başarısızsa durur, 1 delme hasarı alır ve 1 CP iyileşene dek hızı 10 ft azalır.'],
  ['Bilyeler', 'bilye,ball bearing', '1 ap', 2, '10 ft karelik alana dökülür. Alandan geçen KZ 10 ÇEV kurtarmasında başarısızsa yere düşer (yarı hızla yürüyen etkilenmez).'],
  ['Av kapanı', 'av kapanı,kapan,hunting trap', '5 ap', 25, 'Basan KZ 13 ÇEV kurtarmasında başarısızsa 1d4 delme hasarı alır ve kıstırılır. Kurtulmak için KZ 13 GÜÇ kontrolü.'],
  ['Kelepçe', 'kelepçe,manacles', '2 ap', 6, 'Küçük/Orta yaratığı bağlar. Kurtulmak KZ 20 ÇEV, kırmak KZ 20 GÜÇ kontrolü; 15 CP.'],
  ['Zincir (10 ft)', 'zincir,chain', '5 ap', 10, '10 CP; KZ 20 GÜÇ kontrolüyle koparılabilir.'],
  ['Kilit', 'kilit,lock', '10 ap', 1, 'Anahtarı olmayan biri KZ 15 ÇEV (hırsız aletleri) kontrolüyle açabilir.'],
  ['Dürbün', 'dürbün,spyglass', '1000 ap', 1, 'Bakılan nesneleri iki kat büyütür.'],
  ['Büyüteç', 'büyüteç,magnifying', '100 ap', 0, 'Küçük ayrıntılı eşyaları değerlendirmede avantaj; güneşte ateş yakmaya yarar (5 dakika).'],
  ['Çelik ayna', 'ayna,mirror', '5 ap', 0.5, 'Köşelerin arkasına bakmak veya sinyal vermek için.'],
  ['Taşınabilir koçbaşı', 'koçbaşı,ram', '4 ap', 35, 'Kapı kırmak için yapılan GÜÇ kontrollerine +4; başka biri yardım ederse avantaj.'],
  ['Kürek', 'kürek,shovel', '2 ap', 5, 'Kazı yapmak için.'],
  ['Kazma (madenci)', 'kazma,miner\'s pick', '2 ap', 10, 'Toprak ve taş kazmak için.'],
  ['Çadır (2 kişilik)', 'çadır,tent', '2 ap', 20, 'İki kişinin barınabileceği basit çadır.'],
  ['Yemek takımı', 'yemek takımı,yemek kabı,mess kit', '2 gp', 1, 'Kapaklı teneke kutu; tabak ve kap olarak kullanılır.'],
  ['Demir tencere', 'tencere,iron pot', '2 ap', 10, 'Yaklaşık 4 litrelik pişirme kabı.'],
  ['Sadak', 'sadak,quiver', '1 ap', 1, '20 ok alır.'],
  ['Ok (20)', 'ok,arrow', '1 ap', 1, 'Yay mermisi. Savaştan sonra 1 dakika arayarak atılanların yarısı toplanabilir.'],
  ['Arbalet oku (20)', 'arbalet oku,arbalet okları,cıvata,bolt', '1 ap', 1.5, 'Arbalet mermisi. Savaştan sonra atılanların yarısı toplanabilir.'],
  ['Sapan taşı (20)', 'sapan taşı,sling bullet', '4 bp', 1.5, 'Sapan mermisi.'],
  ['Üfleme iğnesi (50)', 'iğne,blowgun needle', '1 ap', 1, 'Üfleme borusu mermisi.'],
  ['Ağ', 'ağ,net', '1 ap', 3, 'Fırlatılır (5/15 ft). İsabet eden Büyük veya daha küçük yaratık Kısıtlanmış olur; KZ 10 GÜÇ kontrolüyle ya da 5 kesme hasarıyla (ZS 10) kurtulur.'],
  ['Mürekkep şişesi', 'mürekkep,ink', '10 ap', 0, '30 ml mürekkep.'],
  ['Tüy kalem', 'tüy kalem,ink pen', '2 bp', 0, 'Yazı yazmak için.'],
  ['Parşömen', 'parşömen,parchment', '1 gp', 0, 'Bir yaprak parşömen.'],
  ['Kitap', 'kitap,book', '25 ap', 5, 'Şiir, tarih, bilgi veya herhangi bir konuda yazılmış kitap.'],
  ['Mühür yüzüğü', 'mühür yüzüğü,signet', '5 ap', 0, 'Mühür mumuna basmak için ailenin veya kurumun işaretini taşır.'],
  ['Günlük kıyafet', 'günlük kıyafet,common clothes', '5 gp', 3, 'Sade gündelik giysiler.'],
  ['Gezgin kıyafeti', 'gezgin kıyafeti,traveler', '2 ap', 4, 'Yolculuğa uygun dayanıklı giysiler.'],
  ['Şık kıyafet', 'şık kıyafet,fine clothes', '15 ap', 6, 'Soylulara yakışan pahalı giysiler.'],
  ['Kostüm', 'kostüm,costume', '5 ap', 4, 'Sahne veya kılık için kıyafet.'],
  ['Cüppe', 'cüppe,robe', '1 ap', 4, 'Uzun, bol giysi.'],
  ['Kese', 'kese,pouch', '5 gp', 1, 'Küçük deri kese; 20 sikke veya küçük eşyalar alır.'],
  ['Sandık', 'sandık,chest', '5 ap', 25, '12 kübik ft / 300 lb eşya alır.'],
  ['Çan', 'çan,bell', '1 ap', 0, 'Küçük zil; alarm kurmak için.'],
  ['Bileme taşı', 'bileme taşı,whetstone', '1 bp', 1, 'Bıçak bilemek için.'],
  ['Kum saati', 'kum saati,hourglass', '25 ap', 1, 'Zamanı ölçmek için.'],
  ['Olta takımı', 'olta,fishing', '1 ap', 4, 'Olta, ip, yem ve kancalar.'],
  // Aletler
  ['Hırsız aletleri', 'hırsız aletleri,thieves\' tools', '25 ap', 1, 'Maymuncuk, eğe, ayna ve küçük aletler. Yeterlilikle kilit açma ve tuzak etkisizleştirme kontrollerine yeterlilik bonusu eklenir.'],
  ['Şifalı ot kiti', 'herbalism,şifalı ot kiti,şifacı kiti,bitki kiti,bitki bilimi kiti', '5 ap', 3, 'Bitkileri tanımak, panzehir ve iyileşme iksiri yapmak için kullanılır.'],
  ['Kılık değiştirme kiti', 'kılık değiştirme,disguise', '25 ap', 3, 'Makyaj, saç boyası ve küçük aksesuarlar; görünüşünü değiştirmeye yarar.'],
  ['Sahtecilik kiti', 'sahtecilik,forgery', '15 ap', 5, 'Kâğıt, mürekkep, mühür mumu ve araçlar; belge taklidi için.'],
  ['Zehirci kiti', 'zehirci,poisoner', '50 ap', 2, 'Zehir hazırlamak ve uygulamak için cam kaplar ve araçlar.'],
  ['Seyrüsefer aletleri', 'seyrüsefer,navigator', '25 ap', 2, 'Harita ve pusula; denizde ve karada yön bulmak için.'],
  ['Tamirci aletleri', 'tamirci,tinker', '50 ap', 10, 'Küçük mekanik eşyaları onarmak ve yapmak için.'],
  ['Demirci aletleri', 'demirci,smith', '20 ap', 8, 'Metal işlemek için çekiç, maşa ve araçlar.'],
  ['Simyacı malzemeleri', 'simyacı,alchemist\'s supplies', '50 ap', 8, 'Asit, simya ateşi gibi karışımları hazırlamak için.'],
  ['Lavta', 'lavta,lute,ud', '35 ap', 2, 'Telli müzik aleti. Yeterlilikle Performans kontrollerinde kullanılabilir; ozanlar büyü odağı yapabilir.'],
  ['Flüt', 'flüt,flute', '2 ap', 1, 'Üflemeli müzik aleti.'],
  ['Davul', 'davul,drum', '6 ap', 3, 'Vurmalı müzik aleti.'],
  ['Lir', 'lir,lyre', '30 ap', 2, 'Telli müzik aleti.'],
  ['Zar takımı', 'zar takımı,dice set', '1 gp', 0, 'Şans oyunları için zarlar.'],
  ['İskambil destesi', 'iskambil,playing card', '5 gp', 0, 'Kart oyunları için.'],
];

const ESYA_KATALOG = ESYA_HAM.map(a => ({ ad: a[0], anahtarlar: a[1].split(',').map(x => x.trim().toLocaleLowerCase('tr')), fiyat: a[2], agirlik: a[3], aciklama: a[4] }));

/* Bir eşya satırını katalogla eşleştir: {tur:'silah'|'zirh'|'esya', ...} ya da null */
function esyaBul(metin) {
  const m = String(metin || '').toLocaleLowerCase('tr');
  if (!m.trim()) return null;
  const silah = SILAHLAR.filter(w => m.includes(w.ad.toLocaleLowerCase('tr')) || m.includes(w.id.toLowerCase()))
    .sort((a, b) => b.ad.length - a.ad.length)[0]; // "Üç dişli mızrak" ≠ "Mızrak"
  const zirh = ZIRHLAR.filter(z => z.id !== 'none' && (m.includes(z.ad.toLocaleLowerCase('tr')) || m.includes(z.id.toLowerCase())))
    .sort((a, b) => b.ad.length - a.ad.length)[0];
  let enIyi = null, uzunluk = 0;
  ESYA_KATALOG.forEach(e => e.anahtarlar.forEach(a => { if (a && m.includes(a) && a.length > uzunluk) { enIyi = e; uzunluk = a.length; } }));
  // en uzun eşleşme kazanır (ör. "arbalet oku" silahtan önce)
  const adaylar = [];
  if (silah) adaylar.push({ tur: 'silah', v: silah, u: Math.max(silah.ad.length, 0) });
  if (zirh) adaylar.push({ tur: 'zirh', v: zirh, u: zirh.ad.length });
  if (m.includes('kalkan') || m.includes('shield')) adaylar.push({ tur: 'kalkan', v: null, u: 6 });
  if (enIyi) adaylar.push({ tur: 'esya', v: enIyi, u: uzunluk });
  adaylar.sort((a, b) => b.u - a.u);
  return adaylar[0] || null;
}

/* Modal için HTML */
function esyaDetayHTML(metin) {
  const b = esyaBul(metin);
  const e = s => esc(s);
  if (!b) return `<h3>${e(metin)}</h3><p class="modal-alt">Bu eşya katalogda bulunamadı.</p><p class="modal-not">Adında katalogdaki bir kelime geçerse (ör. "meşale", "iyileşme iksiri") açıklaması otomatik gösterilir.</p>`;
  if (b.tur === 'silah') {
    const w = typeof ESYA_K24 !== 'undefined' && ESYA_K24 ? silahKural(b.v, { kural: '2024' }) : b.v, ek = SILAH_EK[w.id] || ['—', '—'];
    const ozl = w.ozl.map(o => o.split(':')[0]);
    return `<h3>${e(w.ad)} <small>(${e(w.id)})</small></h3>
      <p class="modal-alt">${w.kat === 'simple' ? 'Basit' : 'Savaş'} ${w.tur === 'melee' ? 'yakın dövüş' : 'menzilli'} silahı</p>
      <dl class="modal-dl"><dt>Hasar</dt><dd>${e(w.zar)} ${e(w.hasarTuru)}${w.ozl.find(o => o.startsWith('versatile')) ? ` (iki elle ${e(w.ozl.find(o => o.startsWith('versatile')).split(':')[1])})` : ''}</dd>
      ${w.menzil ? `<dt>Menzil</dt><dd>${e(w.menzil)} ft (normal/uzun; uzun menzilde dezavantaj)</dd>` : ''}
      <dt>Fiyat</dt><dd>${e(ek[0])}</dd><dt>Ağırlık</dt><dd>${ek[1]} lb</dd></dl>
      ${ozl.length ? `<ul class="modal-liste">${ozl.map(o => `<li>${e(OZELLIK_ACIKLAMA[o] || o)}</li>`).join('')}</ul>` : '<p class="modal-metin">Özel bir niteliği yok.</p>'}
      ${w.tur === 'ranged' && !ozl.includes('thrown') ? '<p class="modal-not">Mermi kullanır: her saldırıda bir mermi harcanır; savaştan sonra yarısı toplanabilir. Saldırı ve hasarda ÇEV kullanılır.</p>' : ''}
      ${w.id === 'Lance' && !(typeof ESYA_K24 !== 'undefined' && ESYA_K24) ? '<p class="modal-not">Kargı: 5 ft içindeki hedefe dezavantajlı saldırır; binekli değilken iki el gerekir.</p>' : ''}`;
  }
  if (b.tur === 'zirh') {
    const z = b.v, ek = ZIRH_EK[z.id] || ['—', '—'];
    return `<h3>${e(z.ad)} <small>(${e(z.id)})</small></h3>
      <p class="modal-alt">${ZIRH_TUR_AD[z.tur]}</p>
      <dl class="modal-dl"><dt>Zırh Sınıfı</dt><dd>${z.zs}${z.cevSinir === null ? ' + ÇEV değiştiricisi' : z.cevSinir ? ' + ÇEV değiştiricisi (en fazla +2)' : ' (ÇEV eklenmez)'}</dd>
      <dt>GÜÇ gereksinimi</dt><dd>${z.guc ? z.guc + ' (karşılanmazsa hız 10 ft azalır)' : '—'}</dd>
      <dt>Gizlilik</dt><dd>${z.gizlilikDez ? 'Dezavantaj' : 'Normal'}</dd><dt>Fiyat</dt><dd>${e(ek[0])}</dd><dt>Ağırlık</dt><dd>${ek[1]} lb</dd></dl>
      <p class="modal-not">Yeterlilik yoksa GÜÇ/ÇEV içeren kontrol, kurtarma ve saldırılarda dezavantaj alır, büyü yapamazsın. Giymek/çıkarmak: hafif 1/1, orta 5/1, ağır 10/5 dakika.</p>`;
  }
  if (b.tur === 'kalkan') {
    return `<h3>Kalkan <small>(Shield)</small></h3><dl class="modal-dl"><dt>Zırh Sınıfı</dt><dd>+2</dd><dt>Fiyat</dt><dd>10 ap</dd><dt>Ağırlık</dt><dd>6 lb</dd></dl>
      <p class="modal-metin">Bir elde taşınır; aynı anda yalnızca bir kalkandan yararlanılır. Takmak/çıkarmak bir eylemdir.</p>`;
  }
  const x = b.v;
  return `<h3>${e(x.ad)}</h3><dl class="modal-dl"><dt>Fiyat</dt><dd>${e(x.fiyat)}</dd><dt>Ağırlık</dt><dd>${x.agirlik} lb</dd></dl><p class="modal-metin">${e(x.aciklama)}</p>`;
}

/* PDF/sayfa için kısa özet: { ad, alt, metin } veya null */
function esyaOzet(metin) {
  const b = esyaBul(metin);
  if (!b) return null;
  if (b.tur === 'silah') {
    const w = typeof ESYA_K24 !== 'undefined' && ESYA_K24 ? silahKural(b.v, { kural: '2024' }) : b.v, ek = SILAH_EK[w.id] || ['—', '—'];
    const ozl = w.ozl.map(o => o.split(':')[0]);
    const iki = w.ozl.find(o => o.startsWith('versatile'));
    return { ad: metin, alt: `${w.kat === 'simple' ? 'Basit' : 'Savaş'} ${w.tur === 'melee' ? 'yakın dövüş' : 'menzilli'} silahı · ${ek[0]} · ${ek[1]} lb`,
      metin: `Hasar ${w.zar} ${w.hasarTuru}${iki ? ` (iki elle ${iki.split(':')[1]})` : ''}${w.menzil ? `, menzil ${w.menzil} ft` : ''}. ` + (ozl.length ? ozl.map(o => OZELLIK_ACIKLAMA[o] || o).join(' ') : 'Özel niteliği yok.') };
  }
  if (b.tur === 'zirh') {
    const z = b.v, ek = ZIRH_EK[z.id] || ['—', '—'];
    return { ad: metin, alt: `${ZIRH_TUR_AD[z.tur]} · ${ek[0]} · ${ek[1]} lb`,
      metin: `ZS ${z.zs}${z.cevSinir === null ? ' + ÇEV' : z.cevSinir ? ' + ÇEV (en fazla +2)' : ''}.${z.guc ? ` GÜÇ ${z.guc} gerekir, yoksa hız −10 ft.` : ''}${z.gizlilikDez ? ' Gizlilikte dezavantaj.' : ''}` };
  }
  if (b.tur === 'kalkan') return { ad: metin, alt: 'Kalkan · 10 ap · 6 lb', metin: 'ZS +2. Bir elde taşınır; takıp çıkarmak bir eylemdir.' };
  const x = b.v;
  return { ad: metin, alt: `${x.fiyat} · ${x.agirlik} lb`, metin: x.aciklama };
}
