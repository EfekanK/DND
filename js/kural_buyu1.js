/* Kural tamamlamaları: cantrip, 1. ve 2. seviye büyüler; yaratık büyüleri ve harita alanları (ortak düzen). kural_yan.js yardımcılarını kullanır.

   1) YARATIK BÜYÜLERİ (DM panelindeki "Büyü yap"): B1_DM_BUYU[büyü] = { … } ya da K => ({ … })
      K = { ad, sv: yapılan seviye, fark: taban üstü seviye, x: yapan savaş satırı, y: yaratık verisi, kim, kz, atak, mod: büyü yeteneği, csv: büyücü seviyesi (yoksa TD), kat: cantrip katı 1-4, k24 }
      Açıklamadan okunan etkinin (ozBuyuEtki) üstüne yazılır; hasar cantriplerinin zarı kat ile kendiliğinden çarpılır, 5.5 darbelerinin zarı kendiliğinden gelir.
        zar, yet, durumlar, yari, tekrar, kesin (kurtaran da tam hasar alır): ozBuyuEtki ile aynı
        isin: n            ayrı saldırı sayısı; birden çok hedef varsa paylaştırılır
        bol: { n, zar }    kendiliğinden isabet eden n parça hedeflere bölünür (Magic Missile)
        zarH: h => zar     hedefe göre hasar zarı (Toll the Dead)
        saldiriZar: zar    önce ana hedefe saldırı, sonra herkese kurtarma (Ice Knife)
        iskaYari: true     ıskada yarı hasar
        kendi: true        hedef seçilmez, yapanın kendisi
        vur: (h, K) => …   saldırı isabet edince · oto: (h, K) => … kurtarmasız ve saldırısız büyü işlenince
      İki sayfada ortak: B1_ISABET[büyü] = { yan, it, boy } isabetten sonra yan etki ya da itme; B1_BASARISIZ / B1_BASARI[büyü] = (h, K) => 'kayda ek' (DM'de kurtarma sonucu; K = { kz, esId, kim, sv, n, k24 }).
      B1_SONRA: yapılınca kurtarma attırmayan, sonradan düğmeyle ya da alanla işleyen büyüler (oyuncu).

   2) HARİTA ALANLARI: ALAN_HASAR[büyü] alanları (zaman, yet, mod, zar, secici, ek yanında)
        durum: ['Yerde']   hasarsız: kurtaramayana durum verir (Web, Grease)
        it: 15             kurtaramayan yapandan bu kadar ft itilir
        is: (z, h, H) => … kurtaramayana özel iş (z: alan, H: { yet, kz, zar })
        girme: false       alana girince değil, yalnızca tur başında / sonunda
        ilk: false         haritaya konunca yapılış anında kurtarma yok
        gorus: 'karanlik' | 'sis'   içi görülmez: saldırılara avantaj / dezavantaj
        sessiz: true       sözlü büyü yapılamaz, gök gürültüsü işlemez
        hareket: '2d4 delme'   içinde yürünen her 5 ft için hasar önerisi */
'use strict';

const B1_DM_BUYU = {}, B1_ISABET = {}, B1_BASARISIZ = {}, B1_BASARI = {};
const B1_SONRA = new Set();
const b1Var = (T, ad) => Object.prototype.hasOwnProperty.call(T, ad);
const b1Seviye = ad => (BUYU_BUL[ad] || {}).seviye || 0;
const b1Metin = ad => String((BUYU_DETAY[ad] || [])[4] || '');
const b1Acik = () => typeof ES !== 'undefined' && ES.durum === 'acik' && !!ES.conn;
/* zar dökümünden tek tek zarlar: "2d8[3,5]" → [3, 5] */
const b1Zarlar = detay => { const m = /\[([\d,\s]+)\]/.exec(String(detay || '')); return m ? m[1].split(',').map(Number) : []; };

/* ======================= etkinin düzeltilmesi (iki sayfa) ======================= */
const B1_TUR_ORB = ['asit', 'soğuk', 'ateş', 'yıldırım', 'zehir', 'gök gürültüsü'], B1_TUR_NEFES = B1_TUR_ORB.slice(0, 5), B1_TUR_BURST = [...B1_TUR_ORB, 'psişik'];
const b1TurSor = L => () => ({ soru: 'Hangi hasar türü?', L: L.map(t => t[0].toLocaleUpperCase('tr-TR') + t.slice(1)) });
const B1_TURLU = { 'Chromatic Orb': B1_TUR_ORB, 'Sorcerous Burst': B1_TUR_BURST, "Dragon's Breath": B1_TUR_NEFES };
Object.keys(B1_TURLU).forEach(ad => { KO_SOR[ad] = b1TurSor(B1_TURLU[ad]); });
KO_SOR['Blindness/Deafness'] = () => ({ soru: 'Kurtaramayan ne olsun?', L: ['Kör', 'Sağır'] });
{ const _bd = krBuyuDuzelt; krBuyuDuzelt = function (ad, sv, R) {
  const r = _bd.apply(this, arguments), k = SURUM24.k24, fark = Math.max(0, (sv || 0) - b1Seviye(ad)), n = KO_SECIM[ad];
  switch (ad) {
    case 'Flame Blade': return Object.assign(r, { zar: `${3 + (k ? fark : Math.floor(fark / 2))}d6 ateş` });
    case 'Ice Knife': return Object.assign(r, { yet: 'DEX', zar: `${2 + fark}d6 soğuk`, ekSaldiri: '1d10 delme', yari: false });
    case 'Blindness/Deafness': return Object.assign(r, { durumlar: [n === 2 ? 'Sağır' : 'Kör'] });
    case 'Phantasmal Force': return Object.assign(r, { zar: '', yari: false, durumlar: [] }); // hasar her tur: KR_TEKRAR
    case 'Branding Smite': return !k && !KR_DM ? Object.assign(r, { zar: '' }) : r;
    case 'Spiritual Weapon': return r;
  }
  if (B1_TURLU[ad]) r.zar = String(r.zar || '').replace(/^(\d+d\d+(?:[+-]\d+)?).*$/, `$1${n && B1_TURLU[ad][n - 1] ? ' ' + B1_TURLU[ad][n - 1] : B1_TURLU[ad] === B1_TUR_ORB ? '' : ad === 'Sorcerous Burst' ? ' büyü' : ' nefes'}`);
  return r;
}; }
/* Toll the Dead: CP'si eksik hedefte d12 (oyuncu savaş listesindeki sağlık yazısından bilir) */
{ const _be = ozBuyuEtki; ozBuyuEtki = function (ad) {
  const r = _be.apply(this, arguments);
  if (ad === 'Toll the Dead' && !KR_DM && r && OZ.hedefler.length === 1 && OZ.hedefBilgi) { const h = OZ.hedefBilgi().find(x => x.ad === OZ.hedefler[0]); if (h && /yaralı|düştü/.test(h.saglik || '')) r.zar = String(r.zar).replace('d8', 'd12'); }
  return r;
}; }
/* yapılış anında: sonradan işleyen büyüde ve haritaya konan alanda kurtarma da hasar da yok (oyunzar.js çağırır) */
function b1YapEtk(ad, etk) {
  const A = ALAN_HASAR[ad], alanda = !KR_DM && A && A.ilk === false && OZ._alanSon && OZ._alanSon.ad === ad;
  return B1_SONRA.has(ad) || alanda ? Object.assign({}, etk, { yet: '', zar: '', durumlar: [], ekSaldiri: '', zarOnce: '', zarKesin: '' }) : etk;
}
/* ıskada yarı hasar (oyunzar.js çağırır) */
const b1YariIska = ad => /Melf's Acid Arrow/.test(String(ad || ''));

/* ======================= isabet sonrası etkiler ======================= */
yanTanim('Guiding Bolt', { bit: 'son', hedefAv: { ilk: true }, yazi: () => 'ona yapılacak ilk saldırı avantajlı' });
yanTanim('Shocking Grasp', { bit: 'hbas', yazi: () => (SURUM24.k24 ? 'fırsat saldırısı yapamaz' : 'tepki kullanamaz') });
Object.defineProperty(YAN['Shocking Grasp'], 'tepkiYok', { get: () => KR_DM || !SURUM24.k24 }); // 5.5: yalnız fırsat saldırısı (onu DM sayfası denetler)
yanTanim('Ray of Frost', { bit: 'bas', hiz: -10, yazi: () => 'hızı −10 ft' });
yanTanim('Chill Touch', { sifaYok: true, yazi: () => 'iyileşemez' });
Object.defineProperty(YAN['Chill Touch'], 'bit', { get: () => (SURUM24.k24 ? 'son' : 'bas') });
yanTanim('Ürperten el', { bit: 'son', yazi: e => `${e.kimden || 'büyücü'} hedefli saldırıları dezavantajlı` });
yanTanim('Starry Wisp', { bit: 'son', gorunur: true, yazi: () => 'ışık saçar, görünmezlikten yararlanamaz' });
yanTanim('Shining Smite', { hedefAv: { kim: '' }, gorunur: true, yazi: () => 'ona saldırılar avantajlı, görünmezlikten yararlanamaz' });
yanTanim('Branding Smite', { gorunur: true, yazi: () => 'ışık saçar, görünmez olamaz' });
yanTanim('True Strike', { bit: 'son', hedefAv: { ilk: true, kim: 'yapan' }, yazi: e => `${e.kimden || 'yapan'} ona ilk saldırısında avantajlı` });
Object.assign(B1_ISABET, { 'Guiding Bolt': { yan: 'Guiding Bolt' }, 'Shocking Grasp': { yan: 'Shocking Grasp' }, 'Ray of Frost': { yan: 'Ray of Frost' }, 'Chill Touch': { yan: 'Chill Touch' }, 'Starry Wisp': { yan: 'Starry Wisp' }, 'Thorn Whip': { it: -10, boy: 3 } });

/* ======================= kurtaramayana kalan etkiler ======================= */
const B1_EMIR = ['Yaklaş', 'Bırak', 'Kaç', 'Yere Kapan', 'Dur'], B1_EMIR_YAZI = ['yapana doğru gider, 5 ft yanına varınca turu biter', 'elindekini bırakır, turu biter', 'bütün turunu uzaklaşarak geçirir', 'yere kapanır, turu biter', 'yerinden kıpırdamaz, eylem yapamaz'];
KO_SOR.Command = () => ({ soru: 'Emir?', L: B1_EMIR.map((e, i) => `${e}: ${B1_EMIR_YAZI[i]}`) });
KO_SOR['Calm Emotions'] = () => ({ soru: 'Kurtaramayanlarda ne olsun?', L: ['Büyülenme ve korku bastırılır', 'Düşmanlıklarını bırakırlar'] });
yanTanim('Faerie Fire', { hedefAv: { kim: '' }, gorunur: true, yazi: () => 'ona saldırılar avantajlı, görünmezlikten yararlanamaz' });
yanTanim('Vicious Mockery', { bit: 'hson', atDez: 'ilk', yazi: () => 'sıradaki saldırısı dezavantajlı' });
yanTanim('Arms of Hadar', { bit: 'hbas', tepkiYok: true, yazi: () => 'tepki kullanamaz' });
yanTanim('Mind Sliver', { bit: 'son', kurZar: { zar: '1d4', eksi: true }, yazi: () => 'sıradaki kurtarmasına −1d4' });
yanTanim('Mind Spike', { yazi: e => `${e.kimden || 'büyücü'} yerini hep bilir; ona karşı görünmez olamaz` });
yanTanim('Dissonant Whispers', { bit: 'hbas', tepkiYok: true, yazi: () => 'tepkisini harcadı' });
yanTanim('Command', { bit: 'hson', yazi: e => `emir: ${B1_EMIR[(+e.n || 1) - 1] || ''} (${B1_EMIR_YAZI[(+e.n || 1) - 1] || ''})` });
yanTanim('Enthrall', { yazi: () => (SURUM24.k24 ? 'Algı kontrolleri ve pasif Algısı −10' : 'yapandan başkasını fark etmek için Algısı dezavantajlı') });
yanTanim('Calm Emotions', { yazi: () => (SURUM24.k24 ? 'büyülenmez ve korkmaz' : 'büyülenme ve korku bastırıldı') });
yanTanim('Hex', { yazi: e => `${YETENEK_AD[KO_YET[(+e.n || 1) - 1]] || ''} kontrolleri dezavantajlı` });
yanTanim('Heat Metal', { bit: 'bas', atDez: 'hep', konDez: {}, yazi: () => 'kızgın metal: saldırı ve kontrolleri dezavantajlı' });
['Büyülenmiş', 'Korkmuş'].forEach(d => { ETKI_BAGISIK[d] = (ETKI_BAGISIK[d] || []).concat('Calm Emotions'); });
Object.assign(KR_TEKRAR, {
  'Faerie Fire': { yan: true, kons: true }, 'Vicious Mockery': { yan: true }, 'Arms of Hadar': { yan: true }, 'Mind Sliver': { yan: true }, 'Mind Spike': { yan: true, kons: true },
  'Dissonant Whispers': { yan: true }, 'Command': { yan: true }, 'Calm Emotions': { yan: true, kons: true }, 'Enthrall': { yan: true, get kons() { return SURUM24.k24; } },
  'Phantasmal Force': { dot: (f, k) => ({ zar: k ? '2d8' : '1d6', tur: 'psişik', zaman: 'bas', yet: '' }) },
});
/* itme: haritada kaydırır, harita yoksa yazıyla söyler */
const b1It = ft => (h, K) => { const g = yanIt(h, K.kim, ft); return `${Math.abs(ft)} ft itildi${g == null ? ' (jetonu elle oynatın)' : g < Math.abs(ft) ? ` (engel: ${g} ft)` : ''}`; };
Object.assign(B1_BASARISIZ, { 'Thunderwave': b1It(10), 'Thunderous Smite': b1It(10), 'Gust of Wind': b1It(15) });
/* Heat Metal, elindeki nesne: bırakmayan dezavantajlı olur */
B1_BASARISIZ['Heat Metal'] = () => 'nesneyi bıraktı';
B1_BASARI['Heat Metal'] = (h, K) => (yanKur(h, 'Heat Metal', { kim: K.kim, esId: K.esId }) ? 'bırakmadı: saldırı ve kontrolleri dezavantajlı' : '');
Object.assign(HASAR_SON, {
  "Tasha's Hideous Laughter": { kim: 'herkes', ne: 'tekrar', av: true }, 'Charm Person': { kim: 'taraf', ne: 'bit' }, 'Animal Friendship': { kim: 'taraf', ne: 'bit' },
  'Suggestion': { kim: 'taraf', ne: 'bit', k24: true }, 'Friends': { kim: 'herkes', ne: 'bit', k24: true },
});

/* yeteneğe ya da beceriye göre değişen dezavantajlar */
{ const _de = durumEtkisi; durumEtkisi = function (dz, tur, yet) {
  const r = _de.apply(this, arguments), L = yanL(dz), y = BECERILER[yet] ? BECERILER[yet].y : yet;
  if (tur === 'kontrol') L.forEach(e => {
    if (e.ad === 'Hex' && KO_YET[(+e.n || 1) - 1] === y) r.dez.push('Hex');
    if (e.ad === 'Enthrall' && yet === 'perception' && !SURUM24.k24) r.dez.push('Enthrall');
  });
  if (tur === 'kontrol' && yet === 'intimidation' && koL(dz).some(e => e.ad === 'Gür ses')) r.av.push('Gür ses');
  return r;
}; }
YETENEK_ETKI['Gür ses'] = { sure: 10, yazi: () => 'Gözdağı kontrolleri avantajlı' };

/* ======================= görüş: Darkness ve Fog Cloud ======================= */
/* L: [{ g: 'karanlik' | 'sis', S: Set('x,y') }]; a ile b arasındaki çizgi (uçlar dahil) hangi örtüden geçiyor */
function b1Ortu(L, a, b) {
  const m = j => [j.x + (j.boy || 1) / 2, j.y + (j.boy || 1) / 2], p = m(a), q = m(b), n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * 4)), R = {};
  for (let i = 0; i <= n; i++) { const k = Math.floor(p[0] + (q[0] - p[0]) * i / n) + ',' + Math.floor(p[1] + (q[1] - p[1]) * i / n); L.forEach(z => { if (z.S.has(k)) R[z.g] = true; }); }
  return R;
}
/* D: { g: gerçek görüş, k: kör görüş, d: Şeytan Görüşü } */
const b1Gorur = (D, O, ft) => (!O.karanlik && !O.sis) || (D.k || 0) >= ft || (!O.sis && ((D.g || 0) >= ft || (!!D.d && ft <= 120)));
const b1Hucre = L => new Set((L || []).map(c => c[0] + ',' + c[1]));
/* saldıran göremiyorsa dezavantaj, hedef onu göremiyorsa avantaj */
function b1GorusEkle(r, L, a, b, Da, Db) {
  if (!a || !b || a === b || a.bekle || b.bekle || !L.length) return r; const O = b1Ortu(L, a, b); if (!O.karanlik && !O.sis) return r;
  const ft = mzMesafe(a, b), ad = O.sis ? 'sis' : 'karanlık'; if (!b1Gorur(Da, O, ft) && !Da.v) r.dez.push(`hedef görülmüyor (${ad})`); if (!b1Gorur(Db, O, ft)) r.av.push(`hedef göremiyor (${ad})`); return r;
}
const b1Seytan = ch => ((ch.secimler || {}).cagri || []).includes('devilsight');
/* oyuncu: haritadaki örtü alanları */
const b1OyAlan = alan => (((typeof ES !== 'undefined' && ES.harita) || {}).alanlar || []).filter(z => ALAN_HASAR[z.ad] && ALAN_HASAR[z.ad][alan]);
if (!KR_DM) { const _de = durumEtkisi; durumEtkisi = function (dz, tur) {
  const r = _de.apply(this, arguments); if (tur !== 'saldiri' || !OZ.hedefler || OZ.hedefler.length !== 1) return r; const c = OZ.baglam && OZ.baglam(); if (!c) return r;
  const yj = typeof YJ !== 'undefined' && YJ.atis, hb = ((OZ.hedefBilgi && OZ.hedefBilgi()) || []).find(x => x.ad === OZ.hedefler[0]) || {}, D = (hb.durumlar || []).map(String);
  if (!yj && /Shocking Grasp/.test((OZ._zirhAt || {}).ad || '') && !SURUM24.k24 && D.includes('Metal zırhlı')) r.av.push('metal zırh');
  const L = b1OyAlan('gorus'); if (!L.length) return r; const d = re => +(D.map(x => (re.exec(x) || [])[1]).find(Boolean) || 0);
  const Da = yj ? {} : Object.assign(gvEtkiDuyu(gvDuyuCh(c.ch), koOyun(c.ch), koOyun(c.ch).durumlar), { d: b1Seytan(c.ch) });
  return b1GorusEkle(r, L.map(z => ({ g: ALAN_HASAR[z.ad].gorus, S: b1Hucre(z.hucreler) })), yj ? mzJeton(yj) : mzBen(c), mzJeton(OZ.hedefler[0]), Da, { k: d(/^Kör görüş (\d+)/), g: d(/^Gerçek görüş (\d+)/), d: D.includes('Şeytan Görüşü') });
}; }
/* Mind Spike: yapan için görünmez değil (oyuncu, listedeki etiketten) */
{ const _sd = saldiriDurumModu; saldiriDurumModu = function (a, b, yakin, ie, hedefAd) {
  const r = _sd.apply(this, arguments), G = 'hedef görünmez';
  if (KR_DM) {
    if (!ie || !hedefAd) return r; const h = hedefAdla(hedefAd), o = h && (h.k || h.x) ? etkiSahip(h) : null;
    if (r.dez.includes(G) && koL(o).some(e => e.ad === 'Mind Spike' && e.kimden === ie.ad)) gvSil(r, 'dez', G);
    if (koL(ie).some(e => e.ad === 'Ürperten el' && e.kimden === hedefAd)) r.dez.push('Chill Touch');
    const L = b1DmAlan('gorus'); if (h && L.length && dmHaritali()) { const J = hrDmJetonlar(); b1GorusEkle(r, L.map(z => ({ g: ALAN_HASAR[z.ad].gorus, S: b1Hucre(alanHucre(z, J)) })), J.find(j => j.ad === ie.ad), J.find(j => j.ad === hedefAd), b1DmDuyu({ x: ie }), b1DmDuyu(h)); }
  } else if (r.dez.includes(G)) { const c = tpBaglam(); if (c && (b || []).includes(`Yeri biliniyor: ${c.ch.ad || 'Ben'}`)) gvSil(r, 'dez', G); }
  return r;
}; }

/* ======================= harita alanları: ortak düzen ======================= */
Object.assign(ALAN_HASAR, {
  'Web': { zaman: 'bas', yet: 'DEX', durum: ['Kısıtlanmış'], ilk: false }, 'Grease': { zaman: 'son', yet: 'DEX', durum: ['Yerde'] },
  'Flaming Sphere': { zaman: 'son', yet: 'DEX', mod: 'yari', girme: false, ilk: false }, 'Gust of Wind': { zaman: 'bas', yet: 'STR', it: 15, girme: false, get ilk() { return SURUM24.k24; } }, // 2014: yalnız turuna orada başlayan
 
  'Darkness': { gorus: 'karanlik', ilk: false }, 'Fog Cloud': { gorus: 'sis', ilk: false }, 'Silence': { sessiz: true, ilk: false }, 'Spike Growth': { hareket: '2d4 delme', ilk: false },
});
Object.assign(ALAN_AD_GORUNUM, { 'Flaming Sphere': ['🔥', 'rgba(255,110,30,.35)'], 'Gust of Wind': ['🌬', 'rgba(180,220,255,.35)'] });
const b1Kurmali = A => !!A && !A.zar && !!(A.durum || A.it || A.is); // zarsız ama kurtarmalı
{ const _ab = alanBilgi; alanBilgi = function (ad) {
  if (ad === "Dragon's Breath") return null; // koni yapılışta değil, üflerken
  if (ad === 'Flaming Sphere') return { sekil: 'kup', ft: 15, kendi: false }; // küre ve 5 ft çevresi
  return _ab.apply(this, arguments) || (ad === 'Grease' ? { sekil: 'kup', ft: 10, kendi: false } : null);
}; }
{ const _at = alanTanim; alanTanim = function (ad, sv, kz) { const v = _at.apply(this, arguments), A = ALAN_HASAR[ad]; v.kz = kz; if (A && (A.hareket || A.gorus || A.sessiz || b1Kurmali(A))) v.hasar = null; return v; }; }
{ const _dg = tpDotGonder; tpDotGonder = function (L, v) { return v && v.kons && !v.kur && b1Kurmali(ALAN_HASAR[v.kons]) ? 0 : _dg.apply(this, arguments); }; }

/* ======================= DM masası ======================= */
const b1DmAlan = alan => (KR_DM ? alanListe().filter(z => ALAN_HASAR[z.ad] && ALAN_HASAR[z.ad][alan]) : []);
const b1DmDuyu = h => Object.assign(gvDuyu(h), { d: h.k ? b1Seytan(h.k.ch) : ((h.x.yad && yaratikBul(h.x.yad)) || { ozellikler: [] }).ozellikler.some(o => /Şeytan Görüşü/.test(o[0])) });
const b1DmMetal = h => (h.k ? ['Chain shirt', 'Scale mail', 'Breastplate', 'Half plate', 'Ring mail', 'Chain mail', 'Splint', 'Plate'].includes(h.k.ch.zirh) : /zincir|pullu|plaka|tam zırh|göğüslük|parçalı|halkalı|şerit/i.test(((h.x.yad && yaratikBul(h.x.yad)) || {}).zsNot || ''));
const b1Boy = h => BOY_SIRA.indexOf(h.k ? hesaplaK(h.k).boyut || 'Orta' : String(((h.x.yad && yaratikBul(h.x.yad)) || {}).tur || 'Orta').split(' ')[0]);
const b1Tur = ie => String(((ie && ie.yad && yaratikBul(ie.yad)) || {}).tur || '');
/* yaratığın büyücü seviyesi: "9. seviye büyücü"; yoksa tehlike derecesi */
function b1DmSv(x) {
  const kx = x && x.kid && kBul(x.kid); if (kx) return hesaplaK(kx).toplamSeviye || +kx.ch.seviye || 1; const y = x && x.yad ? yaratikBul(x.yad) : null; if (!y) return 1;
  const m = /(\d+)\.\s*seviye/.exec((y.ozellikler || []).filter(o => /Büyü Kullanımı|Büyücülük/.test(o[0])).map(o => o[1]).join(' ')); return m ? +m[1] : Math.max(1, Math.floor(+y.kd || 0));
}
function b1DmMod(x) {
  const kx = x && x.kid && kBul(x.kid); if (kx) { const s = hesaplaK(kx); return s.mod[(s.buyu || {}).yetenek] || 0; } const y = x && x.yad ? yaratikBul(x.yad) : null; if (!y) return 3;
  const m = /\b(ZEK|BİL|KAR)\b/.exec((y.ozellikler || []).filter(o => /Büyü/.test(o[0]) && /KZ/.test(o[1])).map(o => o[1]).join(' ')); return m ? yMod(y.puan[{ ZEK: 3, 'BİL': 4, KAR: 5 }[m[1]]]) : Math.max(...y.puan.slice(3).map(yMod));
}
/* yaratığın yaptığı büyünün etkisi: açıklamadan okunan + cantrip katı + B1_DM_BUYU */
function b1DmEtk(ad, sv, x) {
  const R = ozBuyuEtki(ad, sv), B = dm.ini.spB || {}, bb = BUYU_BUL[ad] || {}, k24 = SURUM24.k24, csv = b1DmSv(x), E = Object.assign({}, R);
  const K = { ad, sv, fark: Math.max(0, sv - (bb.seviye || 0)), x, y: x && x.yad ? yaratikBul(x.yad) : null, kim: x ? x.ad : 'DM', esId: 'dm', kz: +B.kz || 13, atak: B.atak === '' || B.atak == null ? 5 : +B.atak, mod: b1DmMod(x), csv, kat: csv >= 17 ? 4 : csv >= 11 ? 3 : csv >= 5 ? 2 : 1, k24 };
  if (bb.seviye === 0 && E.zar) E.zar = E.zar.replace(/^(\d+)d/, (m, a) => `${+a * K.kat}d`);
  const son = () => { const g = dm.kayit.find(z => z.kim === K.kim && /→ (İSABET|KRİTİK|ISKA)/.test(z.ne || '')); return !!g && /→ KRİTİK/.test(g.ne); };
  if (k24 && BUYU_DARBE24.includes(ad) && R.zarKesin) Object.assign(E, { zar: R.zarKesin, kesin: true, yari: false, krt: son() });
  else if (!k24 && b1Var(KR_DARBE14, ad) && KR_DARBE14[ad].zar(K.fark)) { const D = KR_DARBE14[ad]; Object.assign(E, { zar: D.zar(K.fark), kesin: true, yari: false, yet: D.yet || '', durumlar: (D.d || []).slice(), tekrar: !!D.tekrar, krt: son() }); }
  if (R.ekSaldiri) E.saldiriZar = R.ekSaldiri;
  const T = b1Var(B1_DM_BUYU, ad) ? (typeof B1_DM_BUYU[ad] === 'function' ? B1_DM_BUYU[ad](K) : B1_DM_BUYU[ad]) : null; return Object.assign(E, T, { K });
}
/* hedef başına ayrı hasar gerekiyorsa h => zar sonucu (null: bu hedefe düşmedi) */
function b1DmPay(etk, L) {
  if (!etk.bol && !etk.zarH) return null; const M = new Map(), N = [...new Set(L.map(h => h.ad))];
  return h => {
    if (!h) return null; if (M.has(h.ad)) return M.get(h.ad); let r;
    if (etk.zarH) r = tpZarAt(etk.zarH(h, etk.K), false);
    else { const i = N.indexOf(h.ad), n = Math.floor(etk.bol.n / N.length) + (i < etk.bol.n % N.length ? 1 : 0); if (!n) r = null; else { const Z = Array.from({ length: n }, () => ozIfade(etk.bol.zar, false)), t = Z.reduce((a, z) => a + z.toplam, 0), tur = (/ (.+)$/.exec(etk.bol.zar) || [])[1] || ''; r = { toplam: t, detay: `${n} dart: ${Z.map(z => z.toplam).join('+')} ${tur}`, tip: tur, parca: [[t, tur]] }; } }
    M.set(h.ad, r); return r;
  };
}
const b1IsinPay = (etk, L, h) => { const n = etk.isin || 1, N = [...new Set(L.map(z => z.ad))], i = N.indexOf(h.ad); return N.length < 2 || i < 0 ? n : Math.floor(n / N.length) + (i < n % N.length ? 1 : 0); };
/* haritaya konunca yapılış anında işlemeyen alan */
const b1IlkYok = ad => !!ALAN_HASAR[ad] && ALAN_HASAR[ad].ilk === false;
/* patlayan zar: her 8 için bir zar daha, en çok n */
function b1Patla(r, n) {
  let kal = Math.max(0, n), bekle = b1Zarlar(r.detay).filter(z => z === 8).length; const Z = []; while (bekle > 0 && kal > 0) { const z = ozZar(8); Z.push(z); kal--; if (z !== 8) bekle--; }
  if (!Z.length) return r; const t = Z.reduce((a, z) => a + z, 0); r.toplam += t; r.detay = `${r.detay} +8'ler[${Z.join(',')}]`; if (r.parca && r.parca[0]) r.parca[0] = [+r.parca[0][0] + t, r.parca[0][1]]; return r;
}
/* isabet etkileri; eklenen yan etkilerin adlarını döndürür */
function b1DmVur(h, ad, kim, esId) {
  const T = b1Var(B1_ISABET, ad) ? B1_ISABET[ad] : null, V = []; if (!T) return V;
  if (T.yan && yanKur(h, T.yan, { kim, esId })) { V.push(T.yan); kayitEkle({ kim: h.ad, ne: `▼ ${ad}: ${YAN[T.yan].yazi({ ad: T.yan, kimden: kim })}`, detay: '', toplam: '▼', oyuncu: !!h.k }); }
  if (T.it && (T.boy == null || b1Boy(h) <= T.boy)) { const g = yanIt(h, kim, T.it); kayitEkle({ kim: h.ad, ne: `💨 ${ad}: ${Math.abs(T.it)} ft ${T.it > 0 ? 'itildi' : 'çekildi'}`, detay: g == null ? 'jetonu elle oynatın' : g < Math.abs(T.it) ? `engel: ${g} ft gitti` : '', toplam: '💨', oyuncu: !!h.k }); }
  return V;
}
/* kurtarma büyüsü "sıradaki saldırı" etkilerini harcamaz */
let b1Saldirisiz = false;
{ const _h = yanHarca; yanHarca = function (o, olay) { return olay === 'sald' && b1Saldirisiz ? [] : _h.apply(this, arguments); }; }
function b1Yapti(x, zararsiz) { b1Saldirisiz = true; try { etkiSaldirdi(x, zararsiz); } finally { b1Saldirisiz = false; } }
/* büyü saldırısı: her ışın ayrı atılır. v: { x, kim, h, ad, atak, kz, etk, durum, zar?, isin? } ; toplam hasarı döndürür */
function b1DmSaldiri(v) {
  const { x, kim, h, ad, etk } = v, bagli = !!(h.k && tpBaglanti(h.k)), n = v.isin || 1, zar = v.zar != null ? v.zar : etk.zar; let top = 0, isabetN = 0;
  for (let i = 1; i <= n; i++) {
    const zs = h.k ? hesaplaK(h.k).zs : parseInt(h.x.zs) || 0, de = dmBuyuMod(kim, x ? x.durumlar || [] : v.durum || [], h, ad), t0 = d20At(+v.atak || 0, kim, `✨ ${ad}${n > 1 ? ` (${i}/${n})` : ''} → ${h.ad}${de.neden ? ` [${de.neden}]` : ''}`, zarModuBirlestir(dm.zarModu, de)), satir = dm.kayit[0], nat = satir.nat;
    const at = t0 + tpSatirEk(x, satir, 'saldiri', h), isabet = nat === 20 || (nat !== 1 && at >= zs), krt = isabet && (nat === 20 || !!de.kritik); satir.ne += ` · ZS ${zs} → ${isabet ? (krt ? 'KRİTİK' : 'İSABET') : 'ISKA'}`; if (isabet) isabetN++;
    if (isabet && ad === KO_ISIN && !bagli) koIsinVur(h, v.kz, 'dm', kim);
    let r = null, mk = 0, kalan = null;
    if (zar && (isabet || etk.iskaYari)) {
      r = tpZarAt(zar, krt); if (etk.patla) b1Patla(r, etk.patla); r = koBuyuZar(x, r); if (!isabet) { const y = Math.floor(r.toplam / 2), k = r.toplam ? y / r.toplam : 0; r.parca = (r.parca || []).map(p => [p[0] * k, p[1]]); r.toplam = y; r.detay += ' · ıska: yarısı'; }
      const dv = r.toplam ? hasarVer(h, r.toplam, { parca: r.parca, buyu: true, buyuAd: ad, kim }) : null; if (dv) { mk = dv.mk; kalan = dv.kalan; r.detay += dv.not; }
      kayitEkle({ kim, ne: `✨ ${ad} → ${h.ad}: ${mk} hasar`, detay: `${r.detay} · kalan CP ${kalan ?? '?'}`, toplam: mk }); top += mk;
    }
    if (x && !x.kid) etkiSaldirdi(x, false);
    const V = isabet ? b1DmVur(h, ad, kim, 'dm') : [], once = (dm.ini.dotlar || []).slice(); if (isabet && etk.vur) etk.vur(h, etk.K);
    if (bagli) {
      tpSaldiriBildir(h, { kim, ne: ad, buyu: ad, toplam: at, nat, detay: satir.detay, zs, isabet, kritik: krt, hasar: mk, hasarDetay: r ? r.detay : '', tip: r ? r.tip : '', kalan });
      const P = Object.values(TP.bekleyen).filter(p => p.tur === 'saldiri' && p.kid === h.k.id).pop(); if (P) { P.b1Yan = V; P.b1Dot = (dm.ini.dotlar || []).filter(d => !once.includes(d)); }
    }
  }
  return { mk: top, isabet: isabetN };
}
/* tek bir hedefe kurtarma (yaratıkta hemen, bağlı oyuncuda kart); sonucu KR_TEKRAR / B1_BASARI işler */
function b1DmKur(h, yet, K, ne) {
  if (tpTehdit(h, { kim: K.kim, ne, buyu: K.ad, seviye: K.sv, tur: 'kurtarma', yet, kz: K.kz, hasar: 0, durumlar: [] })) return;
  const r = h.x ? canavarKurtarma(h.x, yet, K.kz, true) : krDmKurtarma(h.k, yet, K.kz, { buyu: K.ad }); kayitEkle({ kim: h.ad, ne: `${ne}: ${YETENEK_KISA[yet]} kurtarması → ${r.basari ? 'başarılı' : 'başarısız'}`, detay: `${r.detay} = ${r.toplam} (KZ ${K.kz})`, toplam: r.basari ? '✓' : '✗', oyuncu: true });
  if (r.basari) krBasariEtki(h, K.ad, 'dm', K.kim); else krTekrarEtki(h, K.ad, K.kz, 'dm', K.kim, K.sv);
}
const b1DmDot = (h, v) => { const hedef = h.k ? 'k:' + h.k.id : 'm:' + h.ad; dm.ini.dotlar = (dm.ini.dotlar || []).filter(d => !(d.ad === v.ad && d.hedef === hedef)).concat([Object.assign({ hedef, hedefAd: h.ad, kalan: 0, yet: '', kz: 0, mod: '', kons: null, bitir: '' }, v)]); };
/* önce hasar, sonra kurtarma (5.5 Searing Smite); true: söndü. dm.js, dotTetikle çağırır */
function b1DotOnce(h, d) {
  const r = h.x ? canavarKurtarma(h.x, d.yet, d.kz, true) : krDmKurtarma(h.k, d.yet, d.kz, { buyu: true, tip: d.tur });
  kayitEkle({ kim: h.ad, ne: `${d.ad}: ${YETENEK_KISA[d.yet]} kurtarması ${r.basari ? 'başarılı → etki bitti' : 'başarısız'}`, detay: `${r.detay} = ${r.toplam} (KZ ${d.kz})`, toplam: r.basari ? '✓' : '✗', oyuncu: true }); return r.basari;
}
/* zarsız alan: kurtaramayana durum / itme (tepki.js, alanTetik çağırır) */
function b1AlanDurum(z, h, H, neden) {
  const A = ALAN_HASAR[z.ad]; if (!A) return; const yaz = (ne, detay) => kayitEkle({ kim: h.ad, ne: `${z.ikon} ${z.ad}: ${ne}`, detay: detay || neden, toplam: z.ikon, oyuncu: true });
  (A.durum || []).forEach(d => {
    const e = etkiBagisik(h, d); if (e) { yaz(`${d} olmadı`, `bağışık (${e})`); return; }
    if (d === 'Yerde') hedefDurum(h, d, true);
    else if (h.x) { if (!buyuDurumVer(h.x, [d], { buyu: z.ad, esId: z.sahipEsId || 'dm', kim: z.sahip, yet: H.yet, kz: H.kz, tekrar: false, kons: !!z.kons }).length) return; }
    else { hedefDurum(h, d, true); const ie = dm.ini.liste.find(q => q.kid === h.k.id); if (ie) ie.oyTekrar = (ie.oyTekrar || []).filter(q => q.buyu !== z.ad).concat([{ buyu: z.ad, yet: H.yet, kz: H.kz, durumlar: [d], kim: z.sahip, tekrar: false, kons: !!z.kons }]); }
    yaz(d);
  });
  if (A.it) yaz(b1It(A.it)(h, { kim: z.sahip })); if (A.is) A.is(z, h, H);
}
if (KR_DM) {
  const yaz = (kim, ne, detay, toplam) => kayitEkle({ kim, ne, detay: detay || '', toplam: toplam ?? '✨', oyuncu: true });
  Object.assign(B1_DM_BUYU, {
    'Eldritch Blast': K => ({ zar: '1d10 güç', isin: K.kat }), 'Scorching Ray': K => ({ isin: 3 + K.fark }),
    'Magic Missile': K => ({ zar: '1d4+1 güç', bol: { n: 3 + K.fark, zar: '1d4+1 güç' } }),
    'Toll the Dead': K => ({ zarH: h => { const [hp, en] = h.k ? [mevcutHP(h.k, hesaplaK(h.k)), hesaplaK(h.k).hp] : [h.x.hp, h.x.maxhp]; return `${K.kat}d${hp != null && en && hp < en ? 12 : 8} nekrotik`; } }),
    'Sorcerous Burst': K => ({ patla: K.mod }),
    'Spiritual Weapon': K => ({ zar: `${1 + (K.k24 ? K.fark : Math.floor(K.fark / 2))}d8${K.mod ? isaret(K.mod) : ''} güç` }),
    'Flame Blade': K => (K.k24 ? { zar: `${3 + K.fark}d6${K.mod ? isaret(K.mod) : ''} ateş` } : {}),
    "Melf's Acid Arrow": K => ({ yari: false, iskaYari: true, vur: h => b1DmDot(h, { ad: '🧪 Asit Oku', zar: `${2 + K.fark}d4`, tur: 'asit', zaman: 'son', kalan: 1 }) }),
    'Searing Smite': K => ({ yet: '', durumlar: [], oto: h => b1DmDot(h, { ad: '🔥 Searing Smite', zar: `${K.k24 ? 1 + K.fark : 1}d6`, tur: 'ateş', zaman: 'bas', yet: 'CON', kz: K.kz, once: K.k24, kons: K.k24 ? null : { esId: 'dm', buyu: 'Searing Smite', kim: K.kim } }) }),
    'Shining Smite': K => ({ oto: h => { yanKur(h, 'Shining Smite', { kim: K.kim, esId: 'dm', kons: true }); } }), 'Branding Smite': K => ({ krt: false, oto: h => { yanKur(h, 'Branding Smite', { kim: K.kim, esId: 'dm', kons: true }); } }),
    'True Strike': K => (K.k24 ? {} : { oto: h => { yanKur(h, 'True Strike', { kim: K.kim, esId: 'dm', kons: true }); } }),
    'Heat Metal': K => ({ oto: h => b1DmKur(h, 'CON', K, 'Heat Metal: nesneyi elinde tutma') }),
    'Hex': K => ({ zar: '', oto: h => { yanKur(h, 'Hex', { kim: K.kim, esId: 'dm', kons: true, n: KO_SECIM.Hex || 1 }); } }),
    'False Life': K => ({ kendi: true, zar: '', oto: h => { const z = ozIfade(`${K.k24 ? 2 : 1}d4+${4 + 5 * K.fark}`), o = h.k ? h.k.ch.oyun = h.k.ch.oyun || {} : h.x; o.gecici = Math.max(parseInt(o.gecici) || 0, z.toplam); yaz(h.ad, `🛡 False Life: ${o.gecici} geçici CP`, z.detay, '🛡'); } }),
    'Arcane Vigor': K => ({ kendi: true, zar: '', oto: h => { const d = h.k ? 8 : +(/d(\d+)/.exec((K.y || {}).hpZar || '') || [])[1] || 8, z = ozIfade(`${2 + K.fark}d${d}${isaret(K.mod)}`); hedefIyiles(h, z.toplam); yaz(h.ad, `💚 Arcane Vigor: +${z.toplam} CP`, `${z.detay} · harcanmamış can zarı varsa`, '+' + z.toplam); } }),
  });

  /* --- kurtarma bağlamı: büyünün adı ve yapanı */
  const baglamla = (K, f) => { const e = YAN_KB; YAN_KB = K; try { return f(); } finally { YAN_KB = e; } };
  { const _db = tpDmBuyu; tpDmBuyu = function () {
    const x = dm.ini.liste[dm.ini.sira], ad = String((dm.ini.spB || {}).ad || '').trim();
    if (x && dmHaritali() && dm._koTaze !== ad && /(^|\W)V(\W|$)/.test(String((BUYU_DETAY[ad] || [])[2] || '')) && b1Sessiz(x.ad) && !confirm(`${x.ad} Silence alanında: sözlü büyü yapamaz.\n\nYine de yapsın mı?`)) return undefined;
    return baglamla({ buyu: ad, kim: x ? x.ad : 'DM' }, () => _db.apply(this, arguments));
  }; }
  /* kart yanıtı: Ice Knife saldırısı kurtarmadan önce; kurtarmasız büyünün ek işi */
  { const _dc = tpDmCevap; tpDmCevap = function (b, m) {
    const P = TP.bekleyen[m && m.id], h = P && P.b1E ? hedefAdla(P.hedefAd) : null; if (!h || P.esId !== b.esId) return _dc.apply(this, arguments);
    if (P.b1Sal && m.secim === 'kurtarma' && Number.isFinite(+m.toplam)) { const S = P.b1Sal; delete P.b1Sal; b1DmSaldiri(Object.assign({}, S, { h })); }
    if (m.secim === 'kurtarma' && kendiKurtarir(h, P.buyu, P.kim)) m = Object.assign({}, m, { toplam: Math.max(+m.toplam || 0, P.kz), oto: '', detay: `${m.detay || ''} (kendiliğinden kurtarır)` });
    const r = _dc.call(this, b, m); if (P.etki === 'oto' && P.b1E.oto && m.secim === 'devam' && !TP.bekleyen[m.id]) { P.b1E.oto(h, P.b1E.K); ES.cizBekle = true; } return r;
  }; }
  { const _yg = yEtkiGeri; yEtkiGeri = function (P, h) { const r = _yg.apply(this, arguments), o = h && P && (P.b1Yan || []).length ? etkiSahip(h) : null; if (o) { o.etkiler = (o.etkiler || []).filter(e => !P.b1Yan.includes(e.ad)); if (h.k) hesaplaK(h.k); } if (P && (P.b1Dot || []).length) dm.ini.dotlar = (dm.ini.dotlar || []).filter(d => !P.b1Dot.includes(d)); return r; }; }
  { const _bm = dmBuyuMod; dmBuyuMod = function (kim, durumlar, h, buyu) { const de = _bm.apply(this, arguments); if (buyu === 'Shocking Grasp' && !SURUM24.k24 && b1DmMetal(h)) { de.av.push('metal zırh'); de.neden = [...de.av.map(z => z + ': avantaj'), ...de.dez.map(z => z + ': dezavantaj')].join(', '); } return de; }; }

  /* --- kurtarma sonrası: seçimin numarası, ek işler */
  { const _kt = krTekrarEtki; krTekrarEtki = function (h, ad, kz, esId, kim, sv) {
    const B = ES._kurBaglam, n = esId === 'dm' ? (KO_SOR[ad] ? KO_SECIM[ad] || 1 : 0) : +(B || {}).n || 0; let r;
    if (ad === 'Calm Emotions' && n === 2) { yaz(h.ad, '🕊 Calm Emotions: düşmanlığını bıraktı', 'zarar görürse ya da dostları zarar görürse biter', '🕊'); return true; }
    if (esId === 'dm') ES._kurBaglam = Object.assign({}, B, { n }); try { r = _kt.apply(this, arguments); } finally { ES._kurBaglam = B; }
    if (h && b1Var(B1_BASARISIZ, ad)) { const t = B1_BASARISIZ[ad](h, { kz, esId, kim, sv: +sv || 0, n, k24: SURUM24.k24 }); if (t) yaz(h.ad, `${ad}: ${t}`, '', '▼'); }
    return r;
  }; }
  { const _kb = krBasariEtki; krBasariEtki = function (h, ad, esId, kim) { const r = _kb.apply(this, arguments); if (h && b1Var(B1_BASARI, ad)) { const t = B1_BASARI[ad](h, { esId, kim, kz: 0, sv: 0, n: 0, k24: SURUM24.k24 }); if (t) yaz(h.ad, `${ad}: ${t}`, '', '▼'); } return r; }; }
  /* tpKurtarmaEtki, KR_TEKRAR'da olmayan büyüde krTekrarEtki'yi çağırmaz */
  { const _te = tpKurtarmaEtki; tpKurtarmaEtki = function (buyu, kur, esId, kim, kz) { const r = _te.apply(this, arguments); if (!b1Var(KR_TEKRAR, buyu) && b1Var(B1_BASARISIZ, buyu)) kur.forEach(s => { const h = s.basari ? null : hedefAdla(s.ad); if (h) krTekrarEtki(h, buyu, kz, esId, kim); }); return r; }; }
  /* 2014 Chill Touch: ölümsüz, büyücüye saldırırken dezavantajlı */
  { const _yk = yanKur; yanKur = function (h, ad, v) { const r = _yk.apply(this, arguments); if (r && ad === 'Chill Touch' && !SURUM24.k24 && h.x && /ölümsüz/i.test(b1Tur(h.x))) _yk.call(this, h, 'Ürperten el', v); return r; }; }
  /* Thorn Whip: Büyükten iri olan çekilmez */
  { const _ev = tpDmEtkiVer; tpDmEtkiVer = function (b, m) { if (m && m.tur === 'yanIt' && m.ad === 'Thorn Whip') m = Object.assign({}, m, { hedef: (Array.isArray(m.hedef) ? m.hedef : []).filter(a => { const h = hedefAdla(String(a)); return h && b1Boy(h) <= 3; }) }); return _ev.call(this, b, m); }; }

  /* --- kurtarma avantajları */
  const savasta = (ie, kim) => { const h = kim && hedefAdla(kim); return !!h && !!h.k && (dm.ini.tur > 1 || dm.ini.sira > 0 || (ie.hp != null && ie.maxhp != null && ie.hp < ie.maxhp)); };
  YAN_KURMOD.push((ie, yet, K, av, dez) => {
    const t = b1Tur(ie), y = (ie.yad && yaratikBul(ie.yad)) || {}, k24 = SURUM24.k24;
    if ((K.buyu === 'Charm Person' || (K.buyu === 'Enthrall' && !k24)) && savasta(ie, K.kim)) av.push('savaşıyor');
    if (K.buyu === 'Ensnaring Strike' && b1Boy({ x: ie }) >= 3) av.push('iri hedef');
    if (K.buyu === 'Shatter' && /yapı/i.test(t)) dez.push(k24 ? 'yapı' : 'inorganik');
    if (K.buyu === 'Moonbeam' && !k24 && (/şekil değiştiren/i.test(t) || (y.ozellikler || []).concat(y.eylemler || []).some(o => /Şekil Değiştir/.test(o[0])))) dez.push('şekil değiştiren');
  });
  /* 5.5: kendiliğinden kurtaranlar */
  const kendiKurtarir = (h, buyu, kim) => {
    if (!SURUM24.k24) return ''; const y = h.x && h.x.yad ? yaratikBul(h.x.yad) : null;
    if (buyu === 'Sleep') return y ? (/yorgun/i.test(y.durumBagisik || '') ? 'yorgunluğa bağışık' : '') : h.k && /elf/i.test(h.k.ch.irk || '') && !/half/i.test(h.k.ch.irk || '') ? 'uyumaz' : '';
    if (buyu === 'Enthrall' && h.x && savasta(h.x, kim)) return 'savaşıyor';
    if (buyu === 'Friends' && h.x) return y && !/insansı/i.test(y.tur || '') ? 'insansı değil' : savasta(h.x, kim) ? 'savaşıyor' : ''; return '';
  };
  const kendi = (r, n) => (n && !r.basari ? Object.assign(r, { basari: true, oto: '', detay: `${r.detay} (${n}: kendiliğinden kurtarır)` }) : r);
  { const _ck = canavarKurtarma; canavarKurtarma = function (ie) { const r = _ck.apply(this, arguments), K = YAN_KB || {}; return ie && K.buyu ? kendi(r, kendiKurtarir({ x: ie }, K.buyu, K.kim)) : r; }; }
  { const _dk = krDmKurtarma; krDmKurtarma = function (k) { const r = _dk.apply(this, arguments), K = YAN_KB || {}; return k && K.buyu ? kendi(r, kendiKurtarir({ k }, K.buyu, K.kim)) : r; }; }

  /* --- 5.5 Sleep: sıradaki turunun sonunda bir kez daha; tutmazsa uyur */
  const uyut = h => { if (h.x) { const L = (h.x.buyuDurum || []).filter(z => z.buyu === 'Sleep' && z.d === 'Etkisiz'), z = L[0]; if (!z) return; h.x.buyuDurum = h.x.buyuDurum.filter(q => !L.includes(q)); if (!h.x.buyuDurum.some(q => q.d === 'Etkisiz')) h.x.durumlar = h.x.durumlar.filter(d => d !== 'Etkisiz'); buyuDurumVer(h.x, ['Bilinçsiz'], Object.assign({}, z, { d: undefined, t: Date.now(), b1: 1, goruldu: z.goruldu, d2: 1 })); (h.x.buyuDurum || []).forEach(q => { if (q.d2) { q.d = 'Bilinçsiz'; delete q.d2; } }); }
    hedefDurum(h, 'Yerde', true); yaz(h.ad, '💤 Sleep: uykuya daldı', 'büyü boyunca; hasar alınca ya da biri eylemle sarsınca uyanır', '💤'); };
  { const _ts = buyuDurumTurSonu; buyuDurumTurSonu = function (ie) {
    const r = _ts.apply(this, arguments), z = SURUM24.k24 && ie && (ie.buyuDurum || []).find(q => q.buyu === 'Sleep' && q.d === 'Etkisiz' && !q.b1); if (!z) return r;
    const c = baglamla({ buyu: 'Sleep', kim: z.kim }, () => canavarKurtarma(ie, 'WIS', z.kz, true, ['Bilinçsiz'])); yaz(ie.ad, `Sleep: ikinci BİL kurtarması → ${c.basari ? 'kendine geldi' : 'başarısız'}`, `${c.detay} = ${c.toplam} (KZ ${z.kz})`, c.basari ? '✓' : '✗');
    if (c.basari) buyuDurumKaldir(ie, ie.buyuDurum.filter(q => q.buyu === 'Sleep'), 'Sleep etkisinden kurtuldu'); else uyut({ x: ie, ad: ie.ad }); return r;
  }; }
  const oyUyut = (h, z) => { hedefDurum(h, 'Etkisiz', false); hedefDurum(h, 'Bilinçsiz', true); z.durumlar = ['Bilinçsiz']; z.b1 = 1; uyut(h); };
  { const _ot = tpOyTekrarIsle; tpOyTekrarIsle = function (P, h, basari) { const r = _ot.apply(this, arguments); if (P && P.b1Uyku && !basari && h && h.k) oyUyut(h, P.oyTekrar); return r; }; }

  /* --- sıra ilerlerken */
  { const _il = iniIlerle; iniIlerle = function () {
    const o = dm.ini.liste[dm.ini.sira], ko = o && o.kid && kBul(o.kid);
    if (ko && SURUM24.k24) (o.oyTekrar || []).filter(z => z.buyu === 'Sleep' && !z.b1 && z.durumlar.includes('Etkisiz')).forEach(z => {
      const h = { k: ko, ad: ko.ch.ad, zs: hesaplaK(ko).zs }; z.b1 = 1; if (tpTehdit(h, { kim: z.kim, ne: '🔁 Sleep', buyu: '', seviye: 0, tur: 'kurtarma', yet: 'WIS', kz: z.kz, hasar: 0, durumlar: [], oyTekrar: z, b1Uyku: 1 })) return;
      const c = baglamla({ buyu: 'Sleep', kim: z.kim }, () => krDmKurtarma(ko, 'WIS', z.kz, { buyu: 'Sleep', durumlar: ['Bilinçsiz'] })); yaz(h.ad, `Sleep: ikinci BİL kurtarması → ${c.basari ? 'kendine geldi' : 'başarısız'}`, `${c.detay} = ${c.toplam} (KZ ${z.kz})`, c.basari ? '✓' : '✗'); if (c.basari) krDurumBitir(h, 'Sleep'); else oyUyut(h, z);
    });
    const r = _il.apply(this, arguments), ie = dm.ini.liste[dm.ini.sira], k = ie && ie.kid && kBul(ie.kid), h = ie && (k ? { k, ad: k.ch.ad } : { x: ie, ad: ie.ad });
    const e = h && yanL(etkiSahip(h)).find(z => z.ad === 'Command'); if (e) { if (+e.n === 4) hedefDurum(h, 'Yerde', true); yaz(h.ad, `🗣 Command: ${B1_EMIR[(+e.n || 1) - 1]}`, B1_EMIR_YAZI[(+e.n || 1) - 1], '🗣'); } return r;
  }; }
  { const _ky = krYapabilir; krYapabilir = function (ie) { const e = ie && !ie.kid && yanL(ie).find(z => z.ad === 'Command'); return _ky.apply(this, arguments) && (!e || confirm(`${ie.ad} emre uyuyor (${B1_EMIR[(+e.n || 1) - 1]}): bu tur başka eylem yapamaz.\n\nYine de yapsın mı?`)); }; }

  /* --- harita alanları */
  { const _ae = alanEkle; alanEkle = function (v, sahip, sahipEsId) {
    const z = _ae.apply(this, arguments), A = z && ALAN_HASAR[z.ad]; if (!A) return z; const k = sahipEsId && esDmKarakter(sahipEsId);
    if (!z.hasar && b1Kurmali(A)) { z.hasar = { zar: '', tur: '', zaman: A.zaman === 'son' ? 'son' : 'bas', yet: A.yet || '', kz: Math.max(1, Math.min(k ? hesaplaK(k).buyuDC || 30 : 40, parseInt(v.kz) || 13)), mod: '', secici: !!A.secici }; z.not += ` · ${z.hasar.zaman === 'bas' ? 'tur başında' : 'tur sonunda'}${A.girme === false ? '' : ' / girince'} KZ ${z.hasar.kz} ${YETENEK_KISA[z.hasar.yet] || ''}${A.durum ? ': ' + A.durum.join(', ') : A.it ? `: ${A.it} ft itme` : ''}`; }
    else if (A.girme === false) z.not = z.not.replace(' / girince', ''); if (A.gorus) z.not += ' · içi görülmez'; if (A.sessiz) z.not += ' · sözlü büyü yok, içindekiler Sağır'; if (A.hareket) z.not += ` · her 5 ft ${A.hareket}`; return z;
  }; }
  { const _at = alanTetik; alanTetik = function (z, ad, neden, H2) {
    const A = ALAN_HASAR[z.ad] || {}, H = H2 || z.hasar; if (H && !H.zar && A.durum) { const h = hedefAdla(ad), D = h ? (h.k ? kDurum(h.k).durumlar : h.x.durumlar) || [] : []; if (A.durum.every(d => D.includes(d))) return undefined; }
    return baglamla({ buyu: z.ad, kim: z.sahip, durumlar: A.durum || [] }, () => _at.apply(this, arguments));
  }; }
  /* içinde yürünen her 5 ft için hasar önerisi */
  { const _fk = tpFirsatKontrol; tpFirsatKontrol = function (J, ad, eski) {
    const r = _fk.apply(this, arguments), j = eski && (J || []).find(z => z.ad === ad); if (!j) return r;
    b1DmAlan('hareket').forEach(z => {
      const n = Math.max(Math.abs(j.x - eski[0]), Math.abs(j.y - eski[1])); let k = 0; for (let i = 1; i <= n; i++) if (alanIcinde(z, Object.assign({}, j, { x: Math.round(eski[0] + (j.x - eski[0]) * i / n), y: Math.round(eski[1] + (j.y - eski[1]) * i / n) }), J)) k++; if (!k) return;
      const [, a, d, tur] = /^(\d+)d(\d+) ?(.*)$/.exec(ALAN_HASAR[z.ad].hareket) || []; if (!a) return; const t = ozIfade(`${a * k}d${d}`);
      kayitEkle({ kim: z.sahip || z.ad, ne: `${z.ikon} ${z.ad} → ${ad}: ${k * 5} ft içinde yürüdü, ${t.toplam} ${tur}`, detay: `${t.detay} · kendi yürüdüyse uygula`, toplam: t.toplam, hid: tpHid(), hedef: [ad], hasar: t.toplam, parca: [[t.toplam, tur]], buyu: true, buyuAd: z.ad });
    }); return r;
  }; }
  window.b1Sessiz = ad => { const L = b1DmAlan('sessiz'); if (!L.length || !dmHaritali()) return false; const J = hrDmJetonlar(), j = J.find(q => q.ad === ad); return !!j && !j.bekle && L.some(z => alanIcinde(z, j, J)); };
  { const _dd = dsDirencler; dsDirencler = function (h) { const L = _dd.apply(this, arguments); if (h && b1Sessiz(h.ad || (h.k && h.k.ch.ad) || (h.x && h.x.ad))) L.push({ t: ['gök gürültüsü'], ad: 'Silence', bagisik: true }); return L; }; }

  /* --- oyuncuların savaş listesindeki etiketler */
  { const _ig = esIniGorunum; esIniGorunum = function () {
    const r = _ig.apply(this, arguments); if (!r) return r; const ortu = b1DmAlan('gorus').length > 0, kav = !SURUM24.k24 && dm.karakterler.some(k => k.ch && (hesaplaK(k).tumBuyu || []).some(b => (b.cantripler || []).some(c => c.ad === 'Shocking Grasp')));
    dm.ini.liste.forEach((x, i) => {
      if (!r.liste[i]) return; const k = x.kid && kBul(x.kid), o = (k ? k.ch.oyun : x) || {}, ek = koL(o).filter(e => e.ad === 'Mind Spike').map(e => `Yeri biliniyor: ${e.kimden}`);
      if (!k && kav && b1DmMetal({ x })) ek.push('Metal zırhlı'); if (ortu) { const D = b1DmDuyu(k ? { k } : { x }); if (D.k) ek.push(`Kör görüş ${D.k} ft`); if (D.g) ek.push(`Gerçek görüş ${D.g} ft`); if (D.d) ek.push('Şeytan Görüşü'); }
      if (ek.length) r.liste[i].durumlar = [...r.liste[i].durumlar, ...ek];
    }); return r;
  }; }
  /* Darkvision büyüsü değişince görüş yeniden hesaplanır */
  if (typeof hsGorusBul === 'function') { let son = ''; const _gb = hsGorusBul; hsGorusBul = function () { const a = (dm.karakterler || []).map(k => (k.ch && koE(koOyun(k.ch), 'Darkvision') ? k.id : '')).join(); if (a !== son) { son = a; HS.gorA = ''; } return _gb.apply(this, arguments); }; }
}

/* ======================= süren etkiler: Pass without Trace, Darkvision, saldırı satırları ======================= */
Object.assign(BUYU_ETKI, {
  'Pass without Trace': { hedef: 30, yazi: () => 'Gizlilik kontrollerine +10, iz bırakmaz' },
  'Darkvision': { hedef: 1, yazi: () => `${SURUM24.k24 ? 150 : 60} ft karanlık görüş` },
});
KO_DOST.push('Pass without Trace', 'Darkvision');
{ const _kg = hsKaranlikGorus; hsKaranlikGorus = function (c) { const n = _kg.apply(this, arguments); return c && koE(koOyun(c), 'Darkvision') ? Math.max(n, SURUM24.k24 ? 150 : 60) : n; }; }
const b1Isaretli = n => (n ? (n > 0 ? '+' : '−') + Math.abs(n) : '');
function b1SaldiriSatir(ch, s) {
  const o = koOyun(ch), S = s.saldirilar; if (!Array.isArray(S)) return;
  /* 2014 Shillelagh: sopa ya da asa, d8 ve büyü yeteneği */
  if (!s.k24) { let m = null; (s.tumBuyu || []).forEach(b => (b.cantripler || []).forEach(c => { if (c.ad === 'Shillelagh' && m === null) m = s.mod[(c.kaynak && c.kaynak.yetenek) || b.yetenek] || 0; }));
    if (m !== null) S.filter(a => ['Club', 'Quarterstaff'].includes(a.en) && a.tip === 'melee' && !a.ikinciEl && !/\((bonus|iki elle)\)|^Shillelagh/.test(a.ad)).forEach(a => {
      const h = /^(\d+d\d+|\d+)([+−-]\d+)?\s*(.*)$/.exec(a.hasar); if (!h) return; const f = m - s.mod.STR;
      S.push(Object.assign({}, a, { ad: 'Shillelagh: ' + a.ad, guc: '', atak: a.atak + f, hasar: `1d8${b1Isaretli((h[2] ? +h[2].replace('−', '-') : 0) + f)} ${h[3]}`, not: 'bonus eylemle büyüle, 1 dk; büyülü sayılır' + (a.not ? ' · ' + a.not : ''), modYet: undefined }));
    }); }
  /* Alter Self: doğal silahlar */
  if (o.kons === 'Alter Self' && (o.b1Sec || {})['Alter Self'] === 3) {
    const a = S.find(z => z.en === 'Unarmed') || { tip: 'melee', en: 'Unarmed' }, m = s.k24 ? s.mod[(yanBlok(s, 'Alter Self') || {}).yetenek] || 0 : s.mod.STR, ek = s.k24 ? 0 : 1;
    S.push(Object.assign({}, a, { ad: 'Doğal silah (Alter Self)', atak: m + s.pb + ek, hasar: `1d6${b1Isaretli(m + ek)} kesme`, not: s.k24 ? 'büyü yeteneğiyle; delme ya da ezme de olabilir' : 'büyülü sayılır; delme ya da ezme de olabilir' }));
  }
}
{ const _h = hesapla; hesapla = function (ch) {
  const s = _h.apply(this, arguments); if (!s || !ch) return s;
  if (koE(koOyun(ch), 'Pass without Trace') && s.beceri && s.beceri.stealth) s.beceri = Object.assign({}, s.beceri, { stealth: Object.assign({}, s.beceri.stealth, { bonus: s.beceri.stealth.bonus + 10 }) });
  b1SaldiriSatir(ch, s); return s;
}; }

/* ======================= oyuncu: yapınca olanlar ======================= */
KO_SOR['Alter Self'] = () => (KR_DM ? null : { soru: 'Hangi biçim? Süre içinde eylemle değiştirebilirsin.', L: ['Suya uyum: suda nefes, hızın kadar yüzme', 'Görünüşünü değiştir', 'Doğal silahlar: 1d6'] });
KO_SOR.Hex = () => ({ soru: 'Hangi yeteneğin kontrolleri dezavantajlı olsun?', L: KO_YET.map(y => YETENEK_AD[y]) });
["Dragon's Breath", 'Cordon of Arrows', 'Flaming Sphere'].forEach(ad => B1_SONRA.add(ad));
if (typeof OZ_HASAR_ATLA !== 'undefined') OZ_HASAR_ATLA.push('Flame Blade', 'Heat Metal', 'Branding Smite');
KR_DARBE14['Branding Smite'] = { zar: n => `${2 + n}d6 ışıma`, yan: 'Branding Smite', menzilli: true, not: 'hedef ışık saçar, büyü bitene dek görünmez olamaz' };
const b1Not = t => { const g = OZ.gecmis[0]; if (g) { g.detay = (g.detay || '') + `<br><small>${esc(t)}</small>`; ozPanel(); } };
const b1Sakla = (c, ad) => { const o = c.ch.oyun = c.ch.oyun || {}; o.b1Sec = Object.assign({}, o.b1Sec, { [ad]: KO_SECIM[ad] || 1 }); };
const b1Sakli = (c, ad) => ((koOyun(c.ch).b1Sec || {})[ad]) || KO_SECIM[ad] || 1;
/* Heat Metal: elindekini bırakabilir (DAY), giydiğini bırakamaz */
const b1Kizdir = (c, sv, giyili) => {
  const hdf = OZ.hedefler.slice(); krGiris(c, { ad: '🔥 Heat Metal hasarı', hdf, zar: `${sv}d8 ateş`, buyu: 'Heat Metal' });
  if (giyili) { yanVer(c, hdf, 'Heat Metal'); b1Not('Giydiğini bırakamaz: senin sıradaki turunun başına dek saldırı ve kontrolleri dezavantajlı.'); } else krGiris(c, { ad: '🔥 Heat Metal: bırakır mı', hdf, yet: 'CON', buyu: 'Heat Metal', not: 'Başaramayan nesneyi bırakır; tutmayı sürdüren saldırı ve kontrollerinde dezavantajlı olur.' });
};
const b1KizdirL = (sv, eko) => [['elinde tutuyor', false], ['giyiyor', true]].map(([t, g]) => ({ yazi: `🔥 Kızdır: ${t}`, eko, hedef: true, not: `${sv}d8 ateş; ${g ? 'dezavantajlı olur' : 'DAY kurtarması'}`, is: c => { b1Kizdir(c, sv, g); } }));
/* büyü yapılınca (kurtarma ve hasar kaydından önce) */
const B1_YAPINCA = {
  'Hex': (c, sv, hdf) => { if (yanVer(c, hdf.slice(0, 1), 'Hex', { kons: true, n: KO_SECIM.Hex || 1 })) b1Not(`Lanetli hedefin ${YETENEK_AD[KO_YET[(KO_SECIM.Hex || 1) - 1]]} kontrolleri dezavantajlı.`); },
  'True Strike': (c, sv, hdf, s) => { if (!s.k24 && yanVer(c, hdf.slice(0, 1), 'True Strike', { kons: true })) b1Not('Sıradaki turunda bu hedefe ilk saldırın avantajlı.'); },
  'Alter Self': c => b1Sakla(c, 'Alter Self'), "Dragon's Breath": c => b1Sakla(c, "Dragon's Breath"),
  'Heat Metal': (c, sv) => krHazir(c, '🔥 Heat Metal: ilk hasar', 'Nesneye dokunan yaratığı hedef seç. Sonraki turlarda bonus eylemle yinelenir.', b1KizdirL(sv, ''), true),
  'Thaumaturgy': (c, sv, hdf, s) => { if (s.k24) krHazir(c, '🗣 Thaumaturgy', 'Gür sesi seçtiysen Gözdağı kontrollerin 1 dakika avantajlı.', [{ yazi: '🗣 Gür ses', is: c2 => { etkiKendim(c2, 'Gür ses'); c2.kaydet(); c2.yenile(); } }], true); },
  'Friends': (c, sv, hdf, s) => b1Not(s.k24 ? 'Hedef hasar alırsa ya da sen saldırır, hasar verir ya da birini kurtarmaya zorlarsan biter.' : 'Ona yönelik KAR kontrollerini avantajlı at (zar panelinden Avantaj).'),
  'Prayer of Healing': (c, sv, hdf, s) => { if (s.k24) b1Not('İyileşenler kısa dinlenmenin yararını da görür; aynı kişi uzun dinlenmeye dek bir kez.'); },
  'Flame Blade': () => b1Not('Kılıç elinde: saldırı düğmesi zar panelinde, eylem harcar.'),
  'Calm Emotions': () => b1Not('Bastırılan etki büyü bitince sürüyorsa geri gelir (DM).'),
  'Phantasmal Force': () => b1Not('Kurtaramayan her turunun başında hasar alır; yanılsama tehlikeli değilse DM süreli hasarı kaldırır.'),
};
{ const _bs = krBuyuSon; krBuyuSon = function (c, ad, sv, hdf) { if (!KR_DM && b1Var(B1_YAPINCA, ad)) try { B1_YAPINCA[ad](c, Math.max(+sv || 0, b1Seviye(ad)), (hdf || []).slice(), hesapla(c.ch)); } catch (e) { console.warn(e); } return _bs.apply(this, arguments); }; }

/* ======================= oyuncu: süren büyülerin tur düğmeleri ======================= */
const b1ModYazi = m => (m ? (m > 0 ? '+' : '') + m : '');
const b1Kure = (c, sv) => krGiris(c, { ad: '🔥 Flaming Sphere', yet: 'DEX', zar: `${sv}d6 ateş`, yari: true, buyu: 'Flaming Sphere' });
Object.assign(YAN_SUREN, {
  'Flame Blade': { L: (c, s, sv, m) => [{ yazi: '🔥 Kılıçla saldır', eko: 'e', hedef: true, is: () => { yanBuyuSaldiri(c, '⚡ Flame Blade', `${3 + (s.k24 ? sv - 2 : Math.floor((sv - 2) / 2))}d6${s.k24 ? b1ModYazi(m) : ''} ateş`, { buyu: 'Flame Blade' }); } }] },
  'Spiritual Weapon': { sure: 10, L: (c, s, sv, m) => [{ yazi: '⚔ Silahla saldır', eko: 'b', hedef: true, not: 'silahı 20 ft oynatabilirsin', is: () => { yanBuyuSaldiri(c, '⚡ Spiritual Weapon', `${1 + (s.k24 ? sv - 2 : Math.floor((sv - 2) / 2))}d8${b1ModYazi(m)} güç`, { buyu: 'Spiritual Weapon' }); } }] },
  'Witch Bolt': { L: (c, s) => [{ yazi: '⚡ Sürdür: 1d12 yıldırım', eko: s.k24 ? 'b' : 'e', hedef: true, not: `kendiliğinden isabet${s.k24 ? ' (ilk saldırı ıskalasa da)' : '; ilk saldırı isabet ettiyse'}; hedef menzilde kalmalı`, is: c2 => { krGiris(c2, { ad: '⚡ Witch Bolt', zar: '1d12 yıldırım', buyu: 'Witch Bolt' }); } }] },
  'Heat Metal': { L: (c, s, sv) => b1KizdirL(sv, 'b') },
  'Flaming Sphere': { L: (c, s, sv) => [
    { yazi: '🔥 Çarptır', eko: 'b', hedef: true, not: 'küreyi 30 ft yuvarla; çarptığı yaratık ÇEV kurtarması atar', is: c2 => { b1Kure(c2, sv); } },
    b1Acik() && ES.harita && mzBen(c) ? { yazi: '🗺 Küreyi taşı', eko: '', not: 'haritada yeni yerini seç (çarptırmayla aynı bonus eylem)', is: c2 => b1KureTasi(c2, sv) } : { yazi: '🔥 Yanında turunu bitirdi', eko: '', hedef: true, is: c2 => { b1Kure(c2, sv); } }] },
  "Dragon's Breath": { L: (c, s, sv) => { const z = `${1 + sv}d6 ${B1_TUR_NEFES[b1Sakli(c, "Dragon's Breath") - 1] || 'ateş'}`, is = c2 => { krGiris(c2, { ad: "🐉 Dragon's Breath", yet: 'DEX', zar: z, yari: true, buyu: "Dragon's Breath" }); }; return [{ yazi: `🐉 Üfle: ${z}`, eko: 'e', hedef: true, not: '15 ft koni', is }, { yazi: '🐉 Dostun üfledi', eko: '', hedef: true, not: 'nefesi alan eylemini harcar', is }]; } },
  'Cordon of Arrows': { sure: 4800, L: (c, s, sv) => { const o = koOyun(c.ch), S = (o.suren || {})['Cordon of Arrows'] || {}, n = 4 + 2 * (sv - 2) - (S.k || 0); return n > 0 ? [{ yazi: `🏹 Mühimmat fırlasın (kalan ${n})`, eko: '', hedef: true, not: '30 ft içine giren ya da orada turunu bitiren', is: c2 => { krGiris(c2, { ad: '🏹 Cordon of Arrows', hdf: OZ.hedefler.slice(0, 1), yet: 'DEX', zar: '1d6 delme', buyu: 'Cordon of Arrows' }); S.k = (S.k || 0) + 1; if (n === 1 && o.suren) delete o.suren['Cordon of Arrows']; } }] : []; } },
});
/* küreyi haritada yeniden yerleştir */
function b1KureTasi(c, sv) {
  const once = OZ.hedefler.slice(); alanSor(c, 'Flaming Sphere', () => {
    const A = OZ._alanSon; OZ._alanSon = null; OZ.hedefler = once; if (!A || !b1Acik()) return; esGonder(ES.conn, Object.assign({ t: 'alanVer' }, alanTanim('Flaming Sphere', sv, krKZ(c), A))); ozEkle({ ad: '🔥 Flaming Sphere taşındı', toplam: '🗺', sinif: 'buyu', detay: 'Yanında turunu bitiren ÇEV kurtarması atar.' });
  });
}

/* ======================= oyuncu sayfası ======================= */
if (!KR_DM) {
  /* isabet sonrası */
  YAN_ISABET.push((c, s, R) => {
    if (R.sald !== 'buyu' && !/^⚡/.test(R.ad) && !(R.a && BUYU_BUL[R.a.en])) return; const ad = (R.a && BUYU_BUL[R.a.en] && R.a.en) || tpBuyuAdBul(R.ad), T = b1Var(B1_ISABET, ad) ? B1_ISABET[ad] : null; if (!T || !R.vur.length) return;
    if (T.yan && yanVer(c, R.vur, T.yan)) R.g.detay += `<br><small>✨ ${esc(ad)}: ${esc(YAN[T.yan].yazi({ ad: T.yan, kimden: c.ch.ad || 'Ben' }))}</small>`; if (T.it) yanItGonder(R.vur, T.it, ad);
  });
  /* Melf's Acid Arrow'un ıska yazısı */
  { const _ii = ozIsabetIsle; ozIsabetIsle = function (gid) { const r = _ii.apply(this, arguments), g = OZ.gecmis.find(x => x.gid === gid); if (g && b1YariIska(g.ad) && /Güçlü Cantrip:/.test(g.detay || '')) { g.detay = g.detay.replace(/Güçlü Cantrip:/g, "Melf's Acid Arrow:"); ozPanel(); } return r; }; }
  /* kurtarma isteğine seçim numarası */
  { const _oe = ozEkle; ozEkle = function (g) { const K = g && g.kurtarma; if (K && ['Command', 'Calm Emotions'].includes(K.buyu) && !K.n) K.n = KO_SECIM[K.buyu] || 1; return _oe.apply(this, arguments); }; }
  /* Sorcerous Burst saldırı satırı da tür sorar */
  { const _oa = ozAt; ozAt = function (el) { const d = (el && el.dataset) || {}; if (d.rAd === 'Sorcerous Burst' && d.rTur === 'saldiri' && !(typeof YJ !== 'undefined' && YJ.atis)) { ozBuyuYap('Sorcerous Burst', 'serbest', 0); return undefined; } return _oa.apply(this, arguments); }; }
  /* patlayan 8'ler */
  { const _hh = ozHasarHesapla; ozHasarHesapla = function (c, ifade) {
    const r = _hh.apply(this, arguments); if (!r || !/Sorcerous Burst/.test(OZ._koAd || '') || !/^\d+d8/.test(ifade)) return r; const s = hesapla(c.ch), b = (s.tumBuyu || []).find(z => (z.cantripler || []).some(q => q.ad === 'Sorcerous Burst')) || s.buyu || {}, t0 = r.toplam, d0 = r.detay;
    b1Patla(r, s.mod[b.yetenek] || 0); if (r.toplam !== t0) r.detay = d0.replace(`<b>${t0}</b>`, `<b>${r.toplam}</b>`) + ` <small>${esc(r.detay.slice(d0.length))}</small>`; return r;
  }; }
  /* 5.5 Chromatic Orb: aynı zar gelirse sıçrar */
  { const _ha = ozHasarAt; ozHasarAt = function (gid) {
    const b = Object.assign({}, (OZ.bekleyen || {})[gid]), g0 = OZ.gecmis[0], r = _ha.apply(this, arguments), g = OZ.gecmis[0], c = tpBaglam(); if (!c || !SURUM24.k24 || g === g0 || !/Chromatic Orb/.test(b.ad || '')) return r;
    const Z = b1Zarlar(g.detay), n = +(/sıçrama (\d+)/.exec(b.ad) || [])[1] || 0, enCok = (parseInt(b.hasar) || 3) - 2, vur = b1Vuran(gid, b.hedef || []); if (new Set(Z).size === Z.length || n >= enCok) return r;
    yanDugme(g, [{ yazi: '↪ Başka hedefe sıçrat', not: 'ilk hedefin 30 ft yakınındaki, bu büyünün vurmadığı bir hedef seç', is: c2 => { const L = OZ.hedefler.filter(a => !vur.includes(a)).slice(0, 1); if (!L.length && OZ.hedefBilgi && OZ.hedefBilgi().length) { alert('Önce sıçrayacağı yeni hedefi seç.'); return false; } const once = OZ.hedefler, sus = OZ._ekoSus; if (L.length) OZ.hedefler = L; OZ._ekoSus = true; try { yanBuyuSaldiri(c2, `⚡ Chromatic Orb (sıçrama ${n + 1})`, b.hasar, { buyu: 'Chromatic Orb' }); } finally { OZ.hedefler = once; OZ._ekoSus = sus; } return true; } }]); return r;
  }; }
  /* 5.5 darbeleri listeden yapılınca: son saldırı kritikse zar iki katı; Shining Smite hedefi parlatır */
  { const _bh = ozBuyuHasar; ozBuyuHasar = function (c, ad, sv, etk, hdf) {
    const son = OZ.gecmis.find(x => x.saldiri), g0 = OZ.gecmis[0], r = _bh.apply(this, arguments); if (!SURUM24.k24 || !BUYU_DARBE24.includes(ad) || ad === 'Ensnaring Strike') return r;
    const g = OZ.gecmis[0], b = g !== g0 && OZ.bekleyen[g.gid], vur = son ? b1Vuran(son.gid, son.hedef || []) : [], krt = !!son && (son.sinif === 'nat20' || (son.isabetSonuc || []).some(z => z.kritik));
    if (b) { if (krt) { b.kritik = true; g.detay = g.detay.replace('🎲 Hasar at', '🎲 Hasar at (kritik)'); } if (!b.hedef.length) b.hedef = vur.slice(0, 1); }
    if (ad === 'Shining Smite') yanVer(c, (hdf && hdf.length ? hdf : vur).slice(0, 1), 'Shining Smite', { kons: true }); ozPanel(); return r;
  }; }
  /* Silence alanında sözlü büyü */
  { let taze = ''; const _bi = ksBuyuIzin; ksBuyuIzin = function (c, ad) {
    if (!_bi.apply(this, arguments)) return false; if (!c || !ad || !/(^|\W)V(\W|$)/.test(String((BUYU_DETAY[ad] || [])[2] || ''))) return true;
    const j = b1Acik() && ES.harita ? mzBen(c) : null, var_ = j && b1OyAlan('sessiz').some(z => { const S = b1Hucre(z.hucreler), b = j.boy || 1; for (let p = 0; p < b; p++) for (let q = 0; q < b; q++) if (S.has((j.x + p) + ',' + (j.y + q))) return true; return false; }); if (!var_) { taze = ''; return true; }
    const k = ad + '|' + Math.floor(j.x) + ',' + Math.floor(j.y); if (taze.startsWith(k + '|') && Date.now() - +taze.split('|')[2] < 60000) return true;
    if (!confirm(`Silence alanındasın: ${ad} sözlü bileşen ister, burada yapılamaz.\n\nDM izin verdiyse Tamam'a bas.`)) return false; taze = `${k}|${Date.now()}`; return true;
  }; }
  /* 5.5 Friends: sen saldırınca ya da birini kurtarmaya zorlayınca biter */
  { const _gt = gorunmezTetik; gorunmezTetik = function (c) {
    const r = _gt.apply(this, arguments), g = OZ.gecmis[0] || {}, o = koOyun(c.ch); if (!K24(c.ch) || o.kons !== 'Friends' || /Friends/.test(g.ad || '') || !(g.saldiri || g.kurtarma)) return r;
    krKons(c); setTimeout(() => { ozEkle({ ad: '🙂 Friends bitti', toplam: '⏱', detay: 'Saldırdın ya da birini kurtarmaya zorladın.' }); c.kaydet(); c.yenile(); }, 0); return r;
  }; }
}
/* saldırının isabet ettiği hedefler; sonuç henüz gelmediyse hepsi */
function b1Vuran(gid, L) { const g = OZ.gecmis.find(x => x.gid === gid && x.isabetSonuc), S = g && g.isabetSonuc; return S ? L.filter(a => { const s = S.find(z => z.ad === a); return !s || s.vurdu; }) : L; }
