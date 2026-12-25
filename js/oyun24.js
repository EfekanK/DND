/* 5.5 (2024) oyun düğmeleri: İlahi Kanal, tur başına bir kez eklenen hasarlar, sınıf eylemleri, kaynak etkileri.
   2014 karakterlerinde hiçbiri devreye girmez (hepsi s.k24 ile başlar). */
'use strict';

const o24Alt = (s, k, a, l) => !!(s.altVar && s.altVar(k, a)) && TP_SV(s, k) >= (l || 3);
const o24Mod = n => (n ? (n > 0 ? '+' : '') + n : '');
const o24Dovus = s => 'd' + S24_KADEME(TP_SV(s, 'monk'), [[1, 6], [5, 8], [11, 10], [17, 12]]);
const o24Kay = (s, id) => (s.kaynaklar || []).find(r => r.id === id);
const o24Sade = ad => ad.replace(/^[^\p{L}]+/u, '').replace(/ \(.*\)/, '');

function ilahi24(s) {
  if (!s.secim) return null;
  if (s.secim('kutsalVurus', 'ilahi')) return { zar: (TP_SV(s, 'cleric') >= 14 ? 2 : 1) + 'd8', tur: 'nekrotik/ışıltı' };
  if (s.secim('elementOfke', 'ilkel')) return { zar: (TP_SV(s, 'druid') >= 15 ? 2 : 1) + 'd8', tur: 'soğuk/ateş/yıldırım/gök gürültüsü' };
  return null;
}

/* isabetten sonra eklenebilen, tur başına bir kez verilen hasarlar */
function ek24Tum(c, s) {
  const o = c.ch.oyun || {}, E = ekoAl(c), L = []; const b = TP_SV(s, 'barbarian'); const psi = o24Kay(s, 'psi'), ki = o24Kay(s, 'ki'), deh = o24Kay(s, 'dehset');
  const m = 'melee', silah = ['melee', 'ranged'];
  if (o24Alt(s, 'barbarian', 'berserker') && o.ofkeli) L.push({ id: 'cilgin', ad: 'Çılgınlık', zar: S24_KADEME(b, [[1, 2], [9, 3], [16, 4]]) + 'd6', sald: [m], not: 'Pervasız Saldırı kullandıysan, turun ilk GÜÇ isabetinde' });
  if (o24Alt(s, 'barbarian', 'zealot') && o.ofkeli) L.push({ id: 'hiddet', ad: 'İlahi Hiddet', zar: '1d6' + o24Mod(Math.floor(b / 2)), tur: 'nekrotik/ışıltı', sald: silah });
  if (b >= 9 && E.pervasiz) L.push({ id: 'vahsidarbe', ad: 'Vahşi Darbe', zar: b >= 17 ? '2d10' : '1d10', sald: [m], not: 'Bu saldırının avantajından vazgeçtiysen. Etkiler: 15 ft it ve yaklaş / hız −15 ft' + (b >= 13 ? ' / sıradaki kurtarması dezavantajlı / ona sıradaki saldırı +5' : '') });
  if (deh) L.push({ id: 'dehset', ad: 'Dehşetli Vuruş', zar: TP_SV(s, 'ranger') >= 11 ? '2d8' : '2d6', tur: 'psişik', sald: silah, kay: deh, n: 1 });
  if (o24Alt(s, 'ranger', 'feywanderer')) L.push({ id: 'urperti', ad: 'Ürpertici Vuruşlar', zar: TP_SV(s, 'ranger') >= 11 ? '1d6' : '1d4', tur: 'psişik', sald: silah, serbest: true, not: 'Yaratık başına turda bir kez' });
  if (o24Alt(s, 'fighter', 'psiwarrior') && psi) L.push({ id: 'psidarbe', ad: 'Psionik Darbe', zar: psi.zar + o24Mod(s.mod.INT), tur: 'güç', sald: silah, kay: psi, n: 1 });
  if (o24Alt(s, 'monk', 'mercy') && ki) L.push({ id: 'zarareli', ad: 'Zarar Eli (1 odak)', zar: '1' + o24Dovus(s) + o24Mod(s.mod.WIS), tur: 'nekrotik', sald: [m], kay: ki, n: 1, not: 'Silahsız isabette' + (TP_SV(s, 'monk') >= 6 ? '; hedef Zehirlenmiş olur' : '') });
  if (o24Alt(s, 'monk', 'elements', 17)) L.push({ id: 'zirve', ad: 'Element Zirvesi', zar: '1' + o24Dovus(s), tur: 'element', sald: [m], not: 'Element Uyumu sürerken' });
  if (o24Alt(s, 'druid', 'moon', 14) && o.form) L.push({ id: 'aybicim', ad: 'Ay Biçimi', zar: '2d10', tur: 'ışıltı', sald: [m, 'ranged'] });
  if (o24Alt(s, 'rogue', 'assassin')) L.push({ id: 'suikast', ad: 'Suikast', zar: String(TP_SV(s, 'rogue')), sald: silah, not: 'Savaşın ilk turunda Sinsi Saldırı isabetinde' });
  if (s.secim && s.secim('cagri', 'eldritchsmite')) { const y = ozYuvalar(c.ch, s, 1).find(x => x.yol === 'oyun.pakt' && x.kul < x.max); if (y) L.push({ id: 'gizemlidarbe', ad: 'Gizemli Darbe (pakt yuvası)', zar: (1 + y.seviye) + 'd8', tur: 'güç', sald: silah, yuva: y, not: 'Pakt silahıyla isabette; Devasa ya da küçükse Yerde' }); }
  const dev = o24Kay(s, 'devsoyu'); if (dev && dev.isabet) L.push({ id: 'devsoyu', ad: dev.ad, zar: dev.isabet, tur: dev.tur, sald: silah, serbest: true, kay: dev, n: 1, not: dev.soy === 'frost' ? 'Hedefin hızı sıradaki turunun başına dek 10 ft azalır' : '' });
  const ga = typeof etkiVar === 'function' && etkiVar(c.ch, 'Göksel Açılış'); if (ga) L.push({ id: 'goksel', ad: 'Göksel Açılış', zar: String(s.pb), tur: ga.n === 3 ? 'nekrotik' : 'ışıltı', sald: ['melee', 'ranged', 'buyu'] });
  const ts = (s.saldirilar || []).find(a => a.ts24); if (ts) L.push({ id: 'truestrike', ad: 'True Strike', zar: ts.ts24 + 'd6', tur: 'ışıma', sald: silah, serbest: true, yalniz: /^True Strike/ });
  if (o.kons === 'Fount of Moonlight') L.push({ id: 'aypinari', ad: 'Fount of Moonlight', zar: '2d6', tur: 'ışıma', sald: [m], serbest: true });
  if (o.kons === 'Conjure Minor Elementals') L.push({ id: 'minorel', ad: 'Conjure Minor Elementals', zar: 2 + Math.max(0, (o.konsSv || 4) - 4) + 'd8', tur: 'element', sald: ['melee', 'ranged', 'buyu'], serbest: true, not: '15 ft içindeki hedefe' });
  return L;
}
function ek24Liste(c, s, sald) {
  const K = ekoAl(c).ek24 || {};
  return ek24Tum(c, s).filter(x => x.sald.includes(sald) && (!x.yalniz || x.yalniz.test(String(OZ._hasarAd || '').replace(/^[^\p{L}]+/u, ''))) && (x.serbest || !K[x.id]) && (!x.kay || ykKalan(c, x.kay) >= x.n));
}
function ek24At(c, s, id, kritik) {
  const x = ek24Tum(c, s).find(y => y.id === id); if (!x) return null; const E = ekoAl(c);
  if (!x.serbest && E.ek24 && E.ek24[id]) { alert(`${x.ad} bu tur zaten kullanıldı.`); return null; }
  if (x.kay && !ykHarca(c, x.kay, x.n)) { alert(`${o24Sade(x.kay.ad)} hakkın kalmadı.`); return null; }
  if (x.yuva) yolAyarla(c.ch, x.yuva.yol, x.yuva.kul + 1);
  if (!x.serbest) { E.ek24 = E.ek24 || {}; E.ek24[id] = 1; }
  const h = ozIfade(x.zar, kritik && /d/.test(x.zar));
  return { ad: x.ad + (kritik ? ' (kritik)' : ''), toplam: h.toplam, detay: `${esc(h.detay)} ${esc(x.tur || 'silah türünde')}${x.not ? ' · ' + esc(x.not) : ''}${x.kay ? ` · kalan ${ykKalan(c, x.kay)}/${x.kay.max}` : ''}` };
}
{ const _es24 = ekoSifirla; ekoSifirla = function (c) { const r = _es24.apply(this, arguments); if (c) { const E = ekoAl(c); delete E.ek24; delete E.sinsiDus; delete E.kurnaz24; delete E.isilti; delete E.nisan; } return r; }; }

/* ---- İlahi Kanal (5.5) */
function kanal24(s) {
  const L = []; const cl = TP_SV(s, 'cleric'), pa = TP_SV(s, 'paladin'); const kur = (yet, durum, not) => ({ yet, durum, not });
  if (cl >= 2) {
    const dc = 8 + s.pb + s.mod.WIS, w = Math.max(1, s.mod.WIS); const kiv = S24_KADEME(cl, [[1, 1], [7, 2], [13, 3], [18, 4]]) + 'd8' + o24Mod(s.mod.WIS);
    L.push({ id: 'kivilcimSifa', ad: '💚 İlahi Kıvılcım: iyileştir', eko: 'e', sifa: 'biri', zar: kiv, not: `30 ft içindeki biri ${kiv} CP iyileşir` });
    L.push({ id: 'kivilcim', ad: '✨ İlahi Kıvılcım: hasar', eko: 'e', hedef: true, zar: kiv, kz: dc, kur: kur('CON', null, `30 ft: KZ ${dc} DAY kurtarması; ${kiv} nekrotik ya da ışıltı, başarılıysa yarısı`) });
    L.push({ id: 'kovma', ad: '☀ Ölümsüzleri Kovma', eko: 'e', hedef: true, kz: dc, zar: cl >= 5 ? w + 'd8' : undefined, yari: false, kur: kur('WIS', ['Korkmuş', 'Etkisiz'], `30 ft içindeki seçtiğin ölümsüzler KZ ${dc} BİL kurtarması; başarısızsa 1 dk Korkmuş ve Etkisiz, senden kaçar${cl >= 5 ? `; ayrıca ${w}d8 ışıltı (kovmayı bitirmez)` : ''}`) });
    if (o24Alt(s, 'cleric', 'life')) L.push({ id: 'yasam', ad: '💚 Yaşamı Koru', eko: 'e', not: `${5 * cl} CP'yi 30 ft içindeki yaralı yaratıklara dağıt (her biri en fazla CP'sinin yarısına kadar)` });
    if (o24Alt(s, 'cleric', 'light')) L.push({ id: 'safak', ad: '🌅 Şafağın Işıltısı', eko: 'e', hedef: true, zar: `2d10+${cl}`, kz: dc, kur: kur('CON', null, `30 ft içindeki seçtiklerin KZ ${dc} DAY kurtarması; 2d10+${cl} ışıltı, başarılıysa yarısı; büyülü karanlık dağılır`) });
    if (o24Alt(s, 'cleric', 'trickery')) L.push({ id: 'ikiz', ad: '🎭 İkizini Çağır', eko: 'b', not: '1 dk, konsantrasyonsuz: 30 ft içinde kopyan; büyülerini onun yerinden yapabilirsin, ikiniz de düşmanın 5 ft yanındaysanız ona saldırıların avantajlı' });
    if (o24Alt(s, 'cleric', 'war')) { L.push({ id: 'rehber', ad: '🎯 Rehber Vuruş (+10)', not: 'Iskalayan saldırı zarına +10; müttefik için kullanırsan tepkin gider' }); if (cl >= 6) L.push({ id: 'savasTanri24', ad: '🛡 Savaş Tanrısının Lütfu', eko: 'b', not: 'Shield of Faith ya da Spiritual Weapon: yuvasız, konsantrasyonsuz, 1 dk' }); }
  }
  if (pa >= 3) {
    const dc = 8 + s.pb + s.mod.CHA, k = Math.max(1, s.mod.CHA);
    L.push({ id: 'sezgi24', ad: '👁 İlahi Sezgi', eko: 'b', not: '10 dk: 60 ft içindeki göksel, iblis ve ölümsüzlerin yerini ve türünü bilirsin' });
    if (pa >= 9) L.push({ id: 'sindir', ad: '😱 Düşmanları Sindir', eko: 'e', hedef: true, kz: dc, kur: kur('WIS', 'Korkmuş', `60 ft içinde en çok ${k} yaratık, KZ ${dc} BİL kurtarması; başarısızsa 1 dk ya da hasar alana dek Korkmuş; turunda hareket, eylem ya da bonus eylemden yalnızca biri`) });
    if (o24Alt(s, 'paladin', 'devotion')) L.push({ id: 'kutsal', ad: '✨ Kutsal Silah', not: `Saldırı eyleminin parçası, 10 dk: tuttuğun yakın silahın saldırı zarına +${k}; hasarı ışıltı olabilir` });
    if (o24Alt(s, 'paladin', 'glory')) { L.push({ id: 'esinleyen', ad: '🏅 Esinleyen Darbe', zar: `2d8+${pa}`, not: 'İlahi Darbe\'den hemen sonra: bu kadar geçici CP\'yi 30 ft içindekilere dağıt' }); L.push({ id: 'esatlet', ad: '🏃 Eşsiz Atlet', eko: 'b', not: '1 saat: Atletizm ve Akrobaside avantaj, atlama +10 ft' }); }
    if (o24Alt(s, 'paladin', 'ancients')) L.push({ id: 'dogaOfke', ad: '🌿 Doğanın Öfkesi', eko: 'e', hedef: true, kz: dc, kur: kur('STR', 'Kısıtlanmış', `15 ft içindeki seçtiklerin KZ ${dc} GÜÇ kurtarması; başarısızsa 1 dk Kısıtlanmış (tur sonunda yeniden atar)`) });
    if (o24Alt(s, 'paladin', 'vengeance')) L.push({ id: 'yemin', ad: '🗡 Düşmanlık Yemini', hedef: true, not: 'Saldırı eyleminin parçası, 1 dk: 30 ft içindeki hedefe saldırıların avantajlı; düşerse yemini aktarabilirsin' });
  }
  return L;
}

/* ---- kaynağa bağlı olmayan ya da birden çok kaynak kullanan sınıf eylemleri.
   { id, grup, ad, not, eko, kay, n, zar, tur, hedef, kur:{yet,kz,durum,yari}, sifa:'ben'|'biri'|'gecici', at:{bonus,hasar}, onay, yap } */
function eylem24(c, s) {
  const L = [], o = c.ch.oyun || {}, E = ekoAl(c); const kz = y => 8 + s.pb + s.mod[y]; const sv = k => TP_SV(s, k);
  const ekle = x => L.push(x); const W = s.mod.WIS, art = n => Math.max(1, n);
  if (sv('fighter') >= 2) ekle({ id: 'taktik', grup: '⚔ Savaşçı', ad: '🧠 Taktik Zekâ (1d10)', kay: 'ikinci', n: 1, zar: '1d10', not: 'Başarısız yetenek kontrolüne ekle; yine başarısızsa İkinci Nefes hakkını geri al' });
  if (o24Alt(s, 'fighter', 'psiwarrior')) {
    const p = (o24Kay(s, 'psi') || {}).zar || '1d6';
    ekle({ id: 'koruyucualan', grup: '🔮 Psionik', ad: '🛡 Koruyucu Alan', eko: 't', kay: 'psi', n: 1, zar: p + o24Mod(s.mod.INT), not: '30 ft içindeki birinin aldığı hasarı bu kadar azalt' });
    ekle({ id: 'telehareket', grup: '🔮 Psionik', ad: '🌀 Telekinetik Hareket', eko: 'e', kay: 'psi', n: 1, not: 'Büyük ya da küçük bir nesneyi ya da gönüllüyü 30 ft taşı (kısa dinlenmede ilki bedava: hakkı elle geri verin)' });
    if (sv('fighter') >= 7) ekle({ id: 'teleit', grup: '🔮 Psionik', ad: '💥 Telekinetik İtiş', hedef: true, kur: { yet: 'STR', kz: kz('INT'), durum: 'Yerde' }, not: 'Psionik Darbe\'den sonra: başarısızsa Yerde ya da 10 ft itilir' });
  }
  if (sv('rogue') >= 3) ekle({ id: 'sabitnisan', grup: '🗝 Düzenbaz', ad: '🎯 Sabit Nişan', eko: 'b', not: 'Bu tur hareket etmediysen: sıradaki saldırı avantajlı, hızın tur sonuna dek 0', yap: () => { const sira = typeof ES !== 'undefined' && ES.ini && (ES.ini.liste || []).length && ekoSiram(c); if (sira && E.ft > 0) { alert(`Bu tur ${E.ft} ft yürüdün; Sabit Nişan hareket etmeden önce kullanılır.`); return false; } OZ.mod = 'avantaj'; if (sira && !o24Alt(s, 'rogue', 'assassin', 9)) E.nisan = 1; } });
  if (sv('rogue') >= 5) {
    const D = kz('DEX'); const V = (id, ad, n, k, not) => ekle({ id: 'kv' + id, grup: '🗡 Kurnaz Vuruş (Sinsi Saldırıdan önce seç)', ad: `${ad} (−${n}d6)`, dus: n, hedef: !!k, kur: k, not });
    V('zehir', 'Zehir', 1, { yet: 'CON', kz: D, durum: 'Zehirlenmiş' }, '1 dk; tur sonunda yeniden atar. Zehirci kiti gerekir'); V('celme', 'Çelme', 1, { yet: 'DEX', kz: D, durum: 'Yerde' }, 'Büyük ya da küçük hedef'); V('cekil', 'Çekil', 1, null, 'Hızının yarısı kadar, fırsat saldırısı almadan hareket');
    if (sv('rogue') >= 14) { V('sasirt', 'Şaşırt', 2, { yet: 'CON', kz: D }, 'Sıradaki turunda hareket, eylem ya da bonus eylemden yalnızca biri'); V('korlet', 'Körlet', 3, { yet: 'DEX', kz: D, durum: 'Kör' }, 'Sıradaki turunun sonuna dek'); V('bayilt', 'Bayılt', 6, { yet: 'CON', kz: D, durum: 'Bilinçsiz' }, '1 dk ya da hasar alana dek'); }
  }
  if (o24Alt(s, 'rogue', 'soulknife')) {
    const p = (o24Kay(s, 'psi') || {}).zar || '1d6';
    ekle({ id: 'psibeceri', grup: '🔮 Psionik', ad: '🎲 Psi Destekli Beceri', kay: 'psi', n: 1, zar: p, not: 'Başarısız beceri/araç kontrolüne ekle; yine başarısızsa zar harcanmaz (hakkı geri verin)' });
    if (sv('rogue') >= 9) { ekle({ id: 'ruhisabet', grup: '🔮 Psionik', ad: '🗡 Güdümlü Bıçak', kay: 'psi', n: 1, zar: p, not: 'Iskalayan Psişik Bıçak saldırısına ekle' }); ekle({ id: 'ruhisinlan', grup: '🔮 Psionik', ad: '✨ Psişik Işınlanma', eko: 'b', kay: 'psi', n: 1, zar: p, not: 'Zarın 10 katı ft ışınlan' }); }
  }
  if (o24Alt(s, 'monk', 'mercy')) ekle({ id: 'sifaeli', grup: '☯ Merhamet', ad: '💚 Şifa Eli (1 odak)', eko: 'e', kay: 'ki', n: 1, zar: '1' + o24Dovus(s) + o24Mod(W), sifa: 'biri', not: 'Dokunuş' + (sv('monk') >= 6 ? '; Kör, Sağır, Felçli, Zehirlenmiş ya da Sersemlemiş durumlarından birini bitirir' : '') });
  if (o24Alt(s, 'monk', 'shadow')) { ekle({ id: 'karanlik', grup: '🌑 Gölge', ad: '🌑 Darkness (1 odak)', eko: 'e', buyu: 'Darkness', kay: 'ki', n: 1, not: 'Yuvasız Darkness; içini görürsün, her tur 60 ft taşırsın' }); if (sv('monk') >= 17) ekle({ id: 'golgepelerin', grup: '🌑 Gölge', ad: '👤 Gölge Pelerini (3 odak)', eko: 'e', kay: 'ki', n: 3, gorunmez: {}, not: '1 dk Görünmez; Darbe Yağmuru puansız' }); }
  if (o24Alt(s, 'monk', 'elements')) { ekle({ id: 'uyum24', grup: '🌊 Elementler', ad: '🌀 Element Uyumu (1 odak)', kay: 'ki', n: 1, not: '10 dk: silahsız vuruş erimi +10 ft ve element hasarı' }); ekle({ id: 'uyumit', grup: '🌊 Elementler', ad: '↔ 10 ft oynat', hedef: true, kur: { yet: 'STR', kz: kz('WIS') }, not: 'Element hasarlı isabetten sonra: başarısızsa hedefi 10 ft oynatırsın' }); if (sv('monk') >= 6) ekle({ id: 'patlama', grup: '🌊 Elementler', ad: '💥 Element Patlaması (2 odak)', eko: 'e', kay: 'ki', n: 2, hedef: true, zar: '3' + o24Dovus(s), tur: 'element', kur: { yet: 'DEX', kz: kz('WIS'), yari: true }, not: '120 ft içinde 20 ft yarıçap' }); }
  if (o24Alt(s, 'barbarian', 'worldtree') && o.ofkeli) { const n = S24_KADEME(sv('barbarian'), [[1, 2], [9, 3], [16, 4]]); ekle({ id: 'canlilik', grup: '🌳 Dünya Ağacı', ad: `💚 Ağacın Canlılığı (${n}d6)`, zar: n + 'd6', sifa: 'geciciBiri', not: 'Tur başında 10 ft içindeki başka birine geçici CP' }); if (sv('barbarian') >= 6) ekle({ id: 'dallar', grup: '🌳 Dünya Ağacı', ad: '🌿 Ağacın Dalları', eko: 't', hedef: true, kur: { yet: 'STR', kz: kz('STR') }, not: '30 ft içinde turuna başlayan: başarısızsa yanına ışınlanır, hızını 0 yapabilirsin' }); }
  if (o24Alt(s, 'barbarian', 'worldtree') && o.ofkeli) ekle({ id: 'agacgecici', grup: '🌳 Dünya Ağacı', ad: `🛡 Öfke dalgası (+${sv('barbarian')} geçici CP)`, zar: String(sv('barbarian')), sifa: 'gecici', not: 'Öfkelendiğin anda' });
  if (s.secim && s.secim('yabanOfke', 'kartal') && o.ofkeli) ekle({ id: 'kartal24', grup: '🦅 Yaban Yüreği', ad: '🦅 Atılma + Geri Çekilme', eko: 'b', not: 'Hareketine hızın eklenir, fırsat saldırısı almazsın', yap: () => { E.ftEk = (E.ftEk || 0) + (s.hiz || 30); } });
  const vahsi = (id, grup, x) => ekle(Object.assign({ id, grup, kay: 'vahsi', n: 1 }, x));
  if (o24Alt(s, 'druid', 'land')) { const n = S24_KADEME(sv('druid'), [[1, 2], [10, 3], [14, 4]]); vahsi('toprak', '🌿 Toprak Çemberi', { ad: `🌿 Toprağın Yardımı: hasar (${n}d6)`, eko: 'e', hedef: true, zar: n + 'd6', tur: 'nekrotik', kur: { yet: 'CON', kz: kz('WIS'), yari: true }, not: '60 ft içinde 10 ft yarıçap; bir yaratık da iyileşir (yandaki düğme)' }); ekle({ id: 'topraksifa', grup: '🌿 Toprak Çemberi', ad: `💚 Toprağın Yardımı: şifa (${n}d6)`, zar: n + 'd6', sifa: 'biri', not: 'Hasar düğmesinden sonra; ek hak harcamaz' }); if (sv('druid') >= 14) vahsi('siginak', '🌿 Toprak Çemberi', { ad: '🌳 Doğanın Sığınağı', eko: 'e', not: '15 ft küp, 1 dk: yarım siper ve arazi direnci' }); }
  if (o24Alt(s, 'druid', 'sea')) { const g = { hedef: true, zar: art(W) + 'd6', tur: 'soğuk', kur: { yet: 'CON', kz: kz('WIS') }, eko: 'b' }; vahsi('gazap', '🌊 Deniz Çemberi', Object.assign({ ad: '🌊 Denizin Gazabı: aç', not: '10 dk serpinti; başarısız olan hasar alır ve 15 ft itilir' }, g)); ekle(Object.assign({ id: 'gazap2', grup: '🌊 Deniz Çemberi', ad: '🌊 Serpinti: yinele', not: 'Serpinti açıkken sonraki turlarda' }, g)); }
  if (o24Alt(s, 'druid', 'stars')) { const n = sv('druid') >= 10 ? 2 : 1, z = n + 'd8' + o24Mod(W); vahsi('yildizli', '✨ Yıldızlar Çemberi', { ad: '✨ Yıldızlı Biçim', eko: 'b', not: '10 dk: Okçu, Kadeh ya da Ejder' }); ekle({ id: 'okcu', grup: '✨ Yıldızlar Çemberi', ad: '🏹 Okçu oku', eko: 'b', at: { bonus: s.pb + W, hasar: z + ' ışıltı' }, not: '60 ft menzilli büyü saldırısı (Okçu biçimi)' }); ekle({ id: 'kadeh', grup: '✨ Yıldızlar Çemberi', ad: `🏆 Kadeh (${z})`, zar: z, sifa: 'biri', not: 'Yuvayla iyileştirme büyüsü yapınca 30 ft içindeki biri' }); }
  if (sv('druid') >= 5) ekle({ id: 'yuvadanbicim', grup: '🐾 Druid', ad: '🐾 Yuva → Vahşi Biçim hakkı', not: 'Vahşi Biçim hakkın kalmadıysa, turda bir kez', yap: () => { const r = o24Kay(s, 'vahsi'); if (!r || ykKalan(c, r) > 0) { alert('Vahşi Biçim hakkın bitmiş olmalı.'); return false; } const y = ozYuvalar(c.ch, s, 1).find(x => x.kul < x.max && x.yol.startsWith('oyun.yuva') && !x.yol.includes('ark')); if (!y) { alert('Boş yuva yok.'); return false; } yolAyarla(c.ch, y.yol, y.kul + 1); o24Ver(c, r, 1); } });
  if (o24Alt(s, 'ranger', 'feywanderer', 7)) ekle({ id: 'donus', grup: '🍃 Peri Gezgini', ad: '🌀 Kandıran Dönüş', eko: 't', hedef: true, kur: { yet: 'WIS', kz: kz('WIS'), durum: 'Büyülenmiş' }, not: '120 ft; Büyülenmiş ya da Korkmuş, 1 dk' });
  if (o24Alt(s, 'ranger', 'gloomstalker', 11)) ekle({ id: 'telas', grup: '🌑 Karanlık Takipçisi', ad: '😱 Toplu Korku', hedef: true, kur: { yet: 'WIS', kz: kz('WIS'), durum: 'Korkmuş' }, not: 'Dehşetli Vuruş\'tan sonra: hedef ve 10 ft çevresi' });
  if (o24Alt(s, 'bard', 'glamour')) { const r = o24Kay(s, 'ilham'); const y = +((/d(\d+)/.exec((r || {}).not || '') || [])[1]) || 6; ekle({ id: 'pelerin', grup: '🎭 Göz Alıcılık', ad: '✨ İlham Pelerini', eko: 'b', kay: 'ilham', n: 1, zar: '1d' + y, kat: 2, not: `60 ft içindeki en çok ${art(s.mod.CHA)} kişi bu kadar geçici CP alır ve fırsat saldırısı almadan hareket eder` }); }
  if (o.kons === 'Haşmet Pelerini') ekle({ id: 'hasmet2', grup: '🎭 Göz Alıcılık', ad: '👑 Command (Haşmet Pelerini)', eko: 'b', buyu: 'Command', not: 'Pelerin sürdükçe her turunda yuvasız Command' });
  if (o24Alt(s, 'bard', 'dance', 6)) { const r = o24Kay(s, 'ilham'); const y = +((/d(\d+)/.exec((r || {}).not || '') || [])[1]) || 6; ekle({ id: 'ayak', grup: '💃 Dans', ad: '👣 Uyumlu Ayaklar', kay: 'ilham', n: 1, zar: '1d' + y, not: 'İnisiyatif atınca: sen ve 30 ft içindeki müttefiklerin inisiyatifine ekle' }); ekle({ id: 'esinhareket', grup: '💃 Dans', ad: '🩰 Esinleyen Hareket', eko: 't', kay: 'ilham', n: 1, not: 'Düşman turunu 5 ft yanında bitirince sen ve bir müttefik hızınızın yarısı kadar gidersiniz' }); }
  if (o24Alt(s, 'bard', 'lore', 14)) { const r = o24Kay(s, 'ilham'); const y = +((/d(\d+)/.exec((r || {}).not || '') || [])[1]) || 6; ekle({ id: 'essiz', grup: '📚 Bilgi Okulu', ad: '🎲 Eşsiz Beceri', kay: 'ilham', n: 1, zar: '1d' + y, not: 'Başarısız kontrol ya da saldırına ekle; yine başarısızsa hak harcanmaz' }); }
  if (sv('sorcerer') >= 7) { const e = o24Kay(s, 'efsun'); if (e && ykKalan(c, e) < 1) ekle({ id: 'efsun2', grup: '✨ Efsuncu', ad: '✨ Doğuştan Efsun (2 puan)', eko: 'b', etki: 'Doğuştan Efsun', kay: 'buyuPuani', n: 2, not: '1 dk: KZ +1, büyü saldırıları avantajlı' }); }
  if (o24Alt(s, 'sorcerer', 'clockwork', 6)) ekle({ id: 'kale', grup: '⚙ Saat Düzeni', ad: '🛡 Yasanın Kalesi', eko: 'e', kay: 'buyuPuani', sor: 5, zarN: 'd8', not: 'Puan başına bir d8 koruma; hasar alınca zarları at ve azalt' });
  /* hünerler */
  const hv = k => tpHunerVar(s, k), hy = (k, v) => hunerYet24(s, k) || v, G = '🏅 Hünerler';
  if (hv('shield master') && c.ch.kalkan) ekle({ id: 'kalkan24', grup: G, ad: '🛡 Kalkan darbesi', hedef: true, kur: { yet: 'STR', kz: kz('STR'), durum: 'Yerde' }, not: 'Turda bir kez, yakın silah isabetinden sonra: başarısızsa 5 ft itilir ya da yere düşer (sen seçersin)' });
  if (hv('telekinetic')) ekle({ id: 'telekin', grup: G, ad: '🖐 Telekinetik itme', eko: 'b', hedef: true, kur: { yet: 'STR', kz: kz(hy('telekinetic', 'INT')) }, not: '30 ft: başarısızsa sana doğru ya da senden 5 ft oynar' });
  if (hv('boon of energy resistance')) ekle({ id: 'enerjiyon', grup: G, ad: '⚡ Enerji yönlendir', eko: 't', hedef: true, zar: '2d12' + o24Mod(s.mod.CON), tur: 'enerji', kur: { yet: 'DEX', kz: kz('CON') }, not: 'Direnç gösterdiğin türden hasar alınca, 60 ft içindeki birine' });
  if (hv('durable')) ekle({ id: 'dayanikli', grup: G, ad: '💪 Hızlı toparlanma (1 can zarı)', eko: 'b', yap: () => { const kl = o.canZari === '' || o.canZari == null ? s.toplamSeviye : +o.canZari; if (kl < 1) { alert('Can zarın kalmadı.'); return false; } o.canZari = kl - 1; }, zar: '1d' + o24CanZar(s), sifa: 'ben' });
  /* çağrılan ruhun saldırıları (konsantrasyon sürdükçe) */
  if (CAGRI24[o.kons]) { const y = CAGRI24[o.kons](o.konsSv || BUYU_BUL[o.kons].seviye), b0 = (s.tumBuyu || []).find(b => (b.seviyeli || []).some(x => x.ad === o.kons)) || s.buyu || {};
    y.sal.forEach(([ad, zar, tur, sald, yet], i) => ekle({ id: 'cagri' + i, grup: `👻 ${o.kons}: ZS ${y.zs}, CP ${y.cp}, ${y.hiz}, turda ${y.n} saldırı`, ad: '⚔ ' + ad, ...(yet ? { hedef: true, zar, tur, kur: { yet, kz: b0.dc, yari: true } } : { at: { bonus: b0.atak || 0, hasar: `${zar} ${tur}`, sald } }), not: 'Ruh senden hemen sonra oynar' })); }
  return L;
}
const o24CanZar = s => Math.max(...(String(s.canZari || '').match(/d(\d+)/g) || ['d8']).map(z => +z.slice(1)));
/* kaynağa n hak geri ver */
function o24Ver(c, r, n) {
  const o = c.ch.oyun = c.ch.oyun || {};
  if (r.sayi) { o.kalan = o.kalan || {}; o.kalan[r.id] = Math.min(r.max, ykKalan(c, r) + n); } else { o.kaynak = o.kaynak || {}; o.kaynak[r.id] = Math.max(0, (o.kaynak[r.id] || 0) - n); }
}
/* bir etkiyi (şifa, geçici CP, hasar + kurtarma, düz zar) uygular; harca() hakkı düşürür ve kalan yazısını döndürür */
function o24Uygula(c, s, x, harca) {
  const o = c.ch.oyun = c.ch.oyun || {}; const hedef = OZ.hedefler.slice(); const ad0 = o24Sade(x.ad);
  if (x.hedef && !hedef.length) { alert('Önce hedefleri seçin (inisiyatif listesi ya da harita).'); return; }
  if (x.eko && !ekoIzin(c, x.eko, ad0)) return;
  const hazirla = () => { OZ._ekoBekle = x.eko ? { tur: x.eko, neden: ad0 } : null; };
  const not = x.not || '';
  const at = () => { let z = x.zar ? ozIfade(x.zar) : null; if (z && x.kat) z = { toplam: z.toplam * x.kat, detay: `${z.detay} × ${x.kat}` }; return z; };
  const ben = z => { if (/^gecici/.test(x.sifa)) { o.gecici = Math.max(parseInt(o.gecici) || 0, z.toplam); return `geçici CP ${o.gecici}`; } const once = o.hp === '' || o.hp == null ? s.hp : +o.hp; o.hp = Math.min(s.hp, once + (x.kat ? z : koSifa(c.ch, z, x.zar)).toplam); if (o.hp > 0) { o.olumB = 0; o.olumF = 0; } return `CP ${once} → ${o.hp}/${s.hp}`; };
  if (x.sifa === 'biri' || x.sifa === 'geciciBiri') {
    const gec = x.sifa === 'geciciBiri';
    tpKisiSec({ baslik: `${ad0} kime?`, aciklama: not, benDahil: !gec }, sec => {
      const kal = harca(); if (kal === false) return; hazirla(); const z = at(); const ad = sec[0]; let son;
      if (ad === (c.ch.ad || 'Ben')) son = ben(z);
      else { son = gec ? 'geçici CP' : 'CP iyileştirme'; if (tpOturumdaMi(ad) && typeof ES !== 'undefined' && ES.conn) { esGonder(ES.conn, { t: 'etkiVer', tur: gec ? 'gecici' : 'iyiles', miktar: z.toplam, enCok: x.kat ? 0 : koEnCok(x.zar), hedef: [ad], ad: ad0 }); son += ' (DM\'e gitti)'; } }
      ykBitir(c, { ad: `${ad0} → ${ad}`, toplam: z.toplam, detay: esc(`${z.detay} · ${son}${kal}`) });
    });
    return;
  }
  if (x.yap && x.yap() === false) return;
  const kal = harca(); if (kal === false) return; hazirla(); const z = at();
  if (x.sifa) return ykBitir(c, { ad: ad0, toplam: z.toplam, detay: esc(`${z.detay} · ${ben(z)}${kal}`) });
  const g = { ad: ad0 + (x.hedef ? ' → ' + hedef.join(', ') : ''), toplam: z ? z.toplam : '✓', detay: esc([z ? z.detay + (x.tur ? ' ' + x.tur : '') : '', x.kur ? `KZ ${x.kur.kz} ${YETENEK_KISA[x.kur.yet]} kurtarması${x.kur.yari ? ', başarıda yarı' : ''}` : '', not].filter(Boolean).join(' · ') + kal) };
  if (x.etki) etkiKendim(c, x.etki, x.etkiN);
  if (x.gorunmez) gorunmezOl(c, ad0, x.gorunmez);
  if (x.durumVer && hedef.length) Object.assign(g, { hedef, durumVer: x.durumVer });
  if (!x.kur && x.hasarVer && z && hedef.length) Object.assign(g, { hedef, hasar: z.toplam, gid: 'k24' + Date.now().toString(36) });
  if (x.kur && hedef.length) Object.assign(g, { hedef, gid: 'k24' + Date.now().toString(36), kurtarma: { yet: x.kur.yet, kz: x.kur.kz, yari: !!x.kur.yari, durumlar: x.kur.durum ? [].concat(x.kur.durum) : [], buyu: ad0 } }, z ? { hasar: z.toplam } : {});
  return ykBitir(c, g);
}
function o24Harca(c, r, n) { return () => { if (!ykHarca(c, r, n)) { alert(`${o24Sade(r.ad)}: yeterli hak yok (${n} gerekir).`); return false; } return ` · kalan ${ykKalan(c, r)}/${r.max}${r.id === 'ki' ? ' odak' : ''}`; }; }
{ const _p24 = scPanelHTML; scPanelHTML = function (c, s, d) {
  const h = _p24.apply(this, arguments); if (!s.k24) return h;
  let grup = '', b = '';
  eylem24(c, s).forEach(x => { if (x.grup !== grup) { grup = x.grup; b += `<span class="zp-yk-grup">${esc(grup)}</span>`; } const r = x.kay && o24Kay(s, x.kay); b += d('sc:k24:' + x.id, esc(x.ad), ({ e: 'Eylem: ', b: 'Bonus eylem: ', t: 'Tepki: ' }[x.eko] || '') + (x.kur ? `KZ ${x.kur.kz} ${YETENEK_KISA[x.kur.yet]} kurtarması. ` : '') + x.not, !!(x.kay && (!r || ykKalan(c, r) < (x.n || 1)))); });
  return h + b;
}; }
{ const _y24 = scYap; scYap = function (c, s, id, alt) {
  if (!s.k24) return _y24.apply(this, arguments);
  if (id === 'kanal') {
    const K = kanal24(s).find(x => x.id === alt), r = o24Kay(s, 'kanal');
    if (alt === 'savasTanri24' && r) { if (ykKalan(c, r) < 1) { alert('İlahi Kanal hakkın kalmadı (dinlenince yenilenir).'); return; } return buyuSecModal('Savaş Tanrısının Lütfu', 'Yuva ve konsantrasyon istemez, 1 dk sürer.', ['Shield of Faith', 'Spiritual Weapon'], ad => buyuHakla(ad, BUYU_BUL[ad].seviye, () => { ykHarca(c, r); c.kaydet(); c.yenile(); ozPanel(); }, { tur: 'b', konsuz: true })); }
    if (K && r && !['yasam', 'rehber', 'kutsal', 'yemin'].includes(alt)) return o24Uygula(c, s, Object.assign({}, K, { tur: K.kur ? 'ışıltı' : '', not: K.kur ? K.kur.not : K.not, kur: K.kur ? { yet: K.kur.yet, kz: K.kz, durum: K.kur.durum, yari: !!K.zar && K.yari !== false } : null }), o24Harca(c, r, 1));
    return _y24.apply(this, arguments);
  }
  if (id !== 'k24') return _y24.apply(this, arguments);
  let x = eylem24(c, s).find(e => e.id === alt); if (!x) return; const E = ekoAl(c);
  if (x.dus) {
    const sinirK = TP_SV(s, 'rogue') >= 11 ? 2 : 1; const kalanZar = Math.ceil(TP_SV(s, 'rogue') / 2) - (E.sinsiDus || 0);
    if (E.sinsi) { alert('Sinsi Saldırı bu tur zaten atıldı; Kurnaz Vuruş ondan önce seçilir.'); return; }
    if ((E.kurnaz24 || 0) >= sinirK) { alert(`Bir Sinsi Saldırıda en çok ${sinirK} Kurnaz Vuruş etkisi kullanılır.`); return; }
    if (kalanZar < x.dus) { alert('Yeterli Sinsi Saldırı zarı yok.'); return; }
    return o24Uygula(c, s, x, () => { E.kurnaz24 = (E.kurnaz24 || 0) + 1; E.sinsiDus = (E.sinsiDus || 0) + x.dus; return ` · Sinsi Saldırı ${kalanZar - x.dus}d6 kaldı`; });
  }
  if (x.at) { // büyü saldırısı düğmesi (Okçu)
    if (x.eko && !ekoIzin(c, x.eko, o24Sade(x.ad))) return; const el = document.createElement('button');
    Object.assign(el.dataset, { r: String(x.at.bonus), rAd: o24Sade(x.ad), rTur: 'saldiri', rSald: 'buyu', rHasar: x.at.hasar }); // sald 'buyu': karakterin silah ekleri karışmaz
    const once = OZ.gecmis[0]; OZ._ekoSus = true; try { ozAt(el); } finally { OZ._ekoSus = false; } if (x.eko && OZ.gecmis[0] !== once) ekoHarca(c, x.eko, o24Sade(x.ad)); return;
  }
  const r = x.kay && o24Kay(s, x.kay); let n = x.n || 1;
  if (x.buyu) { if (r && ykKalan(c, r) < n) { alert(`${o24Sade(r.ad)}: yeterli hak yok (${n} gerekir).`); return; } return buyuHakla(x.buyu, BUYU_BUL[x.buyu].seviye, () => { if (r) ykHarca(c, r, n); c.kaydet(); c.yenile(); ozPanel(); }, { tur: x.eko }); }
  if (x.sor) { n = parseInt(prompt(`${o24Sade(x.ad)}: kaç puan? (1–${Math.min(x.sor, ykKalan(c, r))})`, '1')); if (!(n > 0) || n > x.sor) return; x = Object.assign({}, x, { zar: n + x.zarN }); }
  return o24Uygula(c, s, x, r ? o24Harca(c, r, n) : () => '');
}; }

/* ---- kaynak düğmeleri: zar, şifa, kurtarma, büyü, yenileme (2014'te yalnızca "kullanıldı" yazar) */
{ const _yt24 = ykTik; ykTik = function (v) {
  const [a, id] = v.split(':'); const c = a === 'kullan' ? tpBaglam() : null; if (!c) return _yt24.apply(this, arguments);
  const s = hesapla(c.ch), r = o24Kay(s, id), o = c.ch.oyun = c.ch.oyun || {}; if (!K24(c.ch) && !(r && r.oz14)) return _yt24.apply(this, arguments); if (!r) return;
  const hak = () => (ykKalan(c, r) >= 1 ? true : (alert('Bu yeteneğin hakkı kalmadı (dinlenince yenilenir).'), false));
  const buyuYap = ad => buyuHakla(ad, (BUYU_BUL[ad] || {}).seviye || 1, () => { ykHarca(c, r); if (r.surdur) { o.kons = r.surdur; c.buyuYapildi && c.buyuYapildi(true); } c.kaydet(); c.yenile(); ozPanel(); }, r.eko ? { tur: r.eko } : null);
  if (r.buyu) { if (hak()) buyuYap(r.buyu); return; }
  if (r.buyuSec) {
    if (!hak()) return; const L = r.buyuSec === 'rahip' ? BUYULER.filter(b => b.siniflar.includes('C') && ((b.seviye > 0 && b.seviye <= 5) || (b.ad === 'Wish' && TP_SV(s, 'cleric') >= 20)) && !/tepki/i.test((BUYU_DETAY[b.ad] || [])[0] || '')).map(b => b.ad).concat(TP_SV(s, 'cleric') >= 20 ? ['Wish'] : []) : r.buyuSec === 'cember' ? ((ARAZI24[c.ch.arazi] || {}).b || []).filter(([l, ad]) => TP_SV(s, 'druid') >= l && (BUYU_BUL[ad] || {}).seviye > 0).map(x => x[1]) : r.buyuSec;
    if (!L.length) { alert('Önce karakter oluşturucuda çember arazini seç.'); return; }
    return buyuSecModal(r.ad, 'Yuva harcanmaz.' + (r.id === 'hayali' ? ' Çağırdığın yaratığın CP’si yarıdır.' : ''), L, buyuYap);
  }
  if (id === 'smite24') { alert('İlahi Darbe isabetten sonra yapılır: yakın saldırın isabet edince zar panelindeki "+ İlahi Darbe (yuvasız, 2d8)" düğmesine bas.'); return; }
  if (r.isabet) { alert(`${r.ad} isabetten sonra eklenir: saldırın isabet edince zar panelindeki "+ ${r.ad}" düğmesine bas.`); return; }
  const ek = {};
  if (id === 'dirilis') ek.yap = () => {
    if (!hak()) return false; const v = o24Kay(s, 'vahsi'), y = ozYuvalar(c.ch, s, 1).find(x => x.yol === 'oyun.yuva.1');
    if (!y || !y.kul) { alert('Harcanmış 1. seviye yuvan yok; hakkın duruyor.'); return false; }
    if (!v || !ykHarca(c, v)) { alert('Vahşi Biçim hakkın kalmadı.'); return false; } yolAyarla(c.ch, y.yol, y.kul - 1);
  };
  if (r.atilma) ek.yap = () => { const E = ekoAl(c); E.ftEk = (E.ftEk || 0) + hareketHizi(c.ch, s); };
  if (r.doldur) { const h = o24Kay(s, r.doldur); ek.yap = () => { if (!hak()) return false; if (o.kaynak) delete o.kaynak[h.id]; if (o.kalan) delete o.kalan[h.id]; }; }
  if (r.puanVer) { const h = o24Kay(s, r.puanVer[0]); ek.yap = () => { if (!hak()) return false; o24Ver(c, h, r.puanVer[1]); }; }
  if (r.pakt) ek.yap = () => { if (!hak()) return false; const y = ozYuvalar(c.ch, s, 1).find(x => x.yol === 'oyun.pakt'); if (!y || !y.kul) { alert('Harcanmış pakt yuvan yok.'); return false; } o.pakt = Math.max(0, y.kul - Math.ceil(y.max * r.pakt)); };
  if (r.maliyet) { const h = o24Kay(s, r.maliyet[0]); ek.yap = () => { if (!hak()) return false; if (!ykHarca(c, h, r.maliyet[1])) { alert(`${r.maliyet[1]} odak gerekir.`); return false; } }; }
  if (!r.eko && !r.zar && !r.kur && !r.durumVer && !r.etki && !ek.yap) return _yt24.apply(this, arguments);
  if (!hak()) return; let n = 1, zar = r.zar;
  if (r.coklu) { const m = Math.min(ykKalan(c, r), r.coklu === true ? 99 : r.coklu); n = parseInt(prompt(`${o24Sade(r.ad)}: kaç zar? (1–${m})`, '1')); if (!(n > 0)) return; if (n > m) { alert(`En çok ${m} zar.`); return; } zar = zar.replace(/^1d/, n + 'd'); }
  if (id === 'gokselacilis') { if (!ekoIzin(c, 'b', r.ad)) return; return gokselSec(n => { const kefen = n === 3 && OZ.hedefler.length; o24Uygula(c, s, { ad: r.ad, eko: 'b', etki: r.etki, etkiN: n, hedef: !!kefen, kur: kefen ? { yet: 'CHA', kz: 8 + s.pb + s.mod.CHA, durum: 'Korkmuş' } : null, not: etkiYazi({ etki: true, ad: r.etki, n }) + (n === 3 && !kefen ? ' (hedef seçmedin: 10 ft içindekilerin KAR kurtarmasını DM\'e söyle)' : '') }, o24Harca(c, r, 1)); }); }
  let kur = r.kur; if (kur && kur.durumSec) { if (!OZ.hedefler.length) { alert('Önce hedefleri seçin (inisiyatif listesi ya da harita).'); return; } kur = Object.assign({}, kur, { durum: confirm(`${r.ad}: hedefler Büyülenmiş mi olsun? (İptal = Korkmuş)`) ? 'Büyülenmiş' : 'Korkmuş' }); }
  o24Uygula(c, s, Object.assign({ ad: r.ad, eko: r.eko, zar, sifa: r.sifa, kur, hedef: !!kur || !!r.hedef, hasarVer: !!r.hedef, durumVer: r.durumVer, gorunmez: r.gorunmez, etki: r.etki, tur: r.hasar || '', not: r.aciklama || (s.k24 && YK_ACIKLAMA24[id]) || r.not || '' }, ek), o24Harca(c, r, n));
}; }

/* ---- 5.5 büyüleri: konsantrasyon seviyesi ve kendine etki eden büyüler */
{ const _by24 = ozBuyuYap; ozBuyuYap = function (ad, yol, sv) {
  const c = tpBaglam(); if (!c || !K24(c.ch)) return _by24.apply(this, arguments);
  const once = OZ.gecmis[0]; const r = _by24.apply(this, arguments); if (OZ.gecmis[0] === once) return r;
  const o = c.ch.oyun = c.ch.oyun || {}, bb = BUYU_BUL[ad] || {}, n = yol === 'ritual' || yol === 'serbest' ? bb.seviye : +sv || bb.seviye, fark = Math.max(0, n - bb.seviye); if (bb.kons) o.konsSv = n;
  const s = hesapla(c.ch), blok = (s.tumBuyu || []).find(b => (b.seviyeli || []).some(x => x.ad === ad)) || s.buyu || {}, mod = s.mod[blok.yetenek] || 0;
  if (ad === 'Arcane Vigor') {
    const kl = o.canZari === '' || o.canZari == null ? s.toplamSeviye : +o.canZari, k = Math.min(kl, 2 + fark); if (k < 1) { alert('Harcanacak can zarın yok.'); return r; }
    const z = ozIfade(`${k}d${o24CanZar(s)}${o24Mod(mod)}`), e0 = o.hp === '' || o.hp == null ? s.hp : +o.hp; o.hp = Math.min(s.hp, e0 + Math.max(0, z.toplam)); o.canZari = kl - k;
    ykBitir(c, { ad: '💚 Arcane Vigor', toplam: z.toplam, detay: esc(`${z.detay} · CP ${e0} → ${o.hp}/${s.hp} · kalan can zarı ${o.canZari}`) });
  } else if (ad === 'False Life') {
    const z = ozIfade(`2d4+${4 + 5 * fark}`); o.gecici = Math.max(parseInt(o.gecici) || 0, z.toplam); ykBitir(c, { ad: '🛡 False Life', toplam: z.toplam, detay: esc(`${z.detay} · geçici CP ${o.gecici}`) });
  } else if (ad === 'Power Word Fortify') {
    tpKisiSec({ baslik: '🛡 Power Word Fortify kimlere?', aciklama: '120 geçici CP seçilenlere eşit bölünür.', benDahil: true, coklu: true, max: 6 }, sec => {
      const pay = Math.floor(120 / Math.max(1, sec.length));
      sec.forEach(a => { if (a === (c.ch.ad || 'Ben')) o.gecici = Math.max(parseInt(o.gecici) || 0, pay); else if (tpOturumdaMi(a) && typeof ES !== 'undefined' && ES.conn) esGonder(ES.conn, { t: 'etkiVer', tur: 'gecici', miktar: pay, hedef: [a], ad }); });
      ykBitir(c, { ad: `🛡 Power Word Fortify → ${sec.join(', ')}`, toplam: pay, detay: esc(`kişi başı ${pay} geçici CP`) });
    });
  }
  return r;
}; }

/* hangi büyü yapılsın? Çok seçenek varsa seviyelere ayrılır */
function buyuSecModal(ad, not, L, sec) {
  const m = document.getElementById('modal'), ic = document.getElementById('modal-icerik'), cok = L.length > 12, S = {};
  L.forEach(a => { const l = cok ? BUYU_BUL[a].seviye : 0; (S[l] = S[l] || []).push(a); });
  const dugme = a => `<button type="button" class="dugme${cok ? ' kucuk' : ''}" data-sec-buyu="${esc(a)}" title="${esc((BUYU_DETAY[a] || [])[4] || '')}">${esc(a)}</button>`;
  ic.innerHTML = `<h3>${esc(ad)}</h3><p>Hangi büyü yapılsın? ${esc(not)}</p>` + Object.keys(S).map(l => (cok ? `<h4>${l}. seviye</h4><div class="buyu-sec-cok">` : '<div class="oz-secenek">') + S[l].map(dugme).join('') + '</div>').join('');
  ic.querySelectorAll('[data-sec-buyu]').forEach(b => b.addEventListener('click', () => { m.hidden = true; sec(b.dataset.secBuyu); })); m.hidden = false;
}

/* ---- yeteneklerin verdiği görünmezlik (iki kural). o.gorunmez = { ad, biter: 'saldiri' | 'hasar' | '', bas: tur başında biter, son: kalan tur sonu } */
function gorunmezOl(c, ad, x) {
  const o = c.ch.oyun = c.ch.oyun || {}, savas = typeof ES !== 'undefined' && ES.ini && (ES.ini.liste || []).length;
  o.gorunmez = { ad, biter: x.biter || '', bas: x.bas ? 1 : 0, son: x.son ? (savas && !ekoSiram(c) ? 1 : 2) : 0 };
  delete o.saklandi; o.durumlar = [...new Set([...(Array.isArray(o.durumlar) ? o.durumlar : []), 'Görünmez'])];
}
function gorunmezBitir(c, neden) {
  const o = c.ch.oyun || {}, g = o.gorunmez; if (!g) return; delete o.gorunmez;
  if (!(o.durumlar || []).includes('Görünmez')) return; // elle kaldırılmış
  o.durumlar = o.durumlar.filter(d => d !== 'Görünmez');
  setTimeout(() => { ozEkle({ ad: `👁 Görünmezlik bitti: ${g.ad}`, toplam: '👁', detay: esc(neden) }); c.kaydet(); c.yenile(); }, 0);
}
/* saldırı ya da büyüden sonra (direnc.js, saklanmaBitir) */
function gorunmezTetik(c) {
  const g = (c.ch.oyun || {}).gorunmez, son = OZ.gecmis[0]; if (!g) return;
  if (g.biter === 'saldiri') gorunmezBitir(c, 'Saldırdın ya da büyü yaptın.'); else if (g.biter === 'hasar' && son && son.kurtarma) gorunmezBitir(c, 'Birini kurtarma zarına zorladın.');
}
function gorunmezTurSonu(c) { const g = (c.ch.oyun || {}).gorunmez; if (g && g.son && --g.son < 1) gorunmezBitir(c, 'Turun bitti.'); }
if (typeof dm === 'undefined') {
  const _ohG = ozHasarAt; ozHasarAt = function () { const g0 = OZ.gecmis[0], r = _ohG.apply(this, arguments), c = tpBaglam(); if (c && OZ.gecmis[0] !== g0 && ((c.ch.oyun || {}).gorunmez || {}).biter === 'hasar') gorunmezBitir(c, 'Hasar verdin.'); return r; };
  const _esG = ekoSifirla; ekoSifirla = function (c, yeniTur) { const r = _esG.apply(this, arguments); if (yeniTur && c && ((c.ch.oyun || {}).gorunmez || {}).bas) gorunmezBitir(c, 'Turun başladı.'); return r; };
}
/* 2014 gölge keşişi: Gölge Sanatları (2 ki) ve Gölge Pelerini; görünmezliği elle bitirme */
{ const _pG = scPanelHTML; scPanelHTML = function (c, s, d) {
  let h = _pG.apply(this, arguments); const o = c.ch.oyun || {};
  if (!s.k24 && o24Alt(s, 'monk', 'shadow')) {
    const ki = o24Kay(s, 'ki'); h += d('sc:golgesanat', '🌑 Gölge Sanatları (2 ki)', 'Eylem: Darkness, Darkvision, Pass without Trace ya da Silence; yuva ve malzeme istemez', !ki || ykKalan(c, ki) < 2);
    if (TP_SV(s, 'monk') >= 11) h += d('sc:golgeortu', '👤 Gölge Pelerini', 'Eylem: loş ışıkta ya da karanlıkta görünmez olursun; saldırınca, büyü yapınca ya da parlak ışığa girince biter', false);
  }
  if (o.gorunmez && (o.durumlar || []).includes('Görünmez')) h += d('sc:gorunmezBitir', `👻 Görünmez (${esc(o.gorunmez.ad)}) · bitir`, 'Görünmezliği sonlandır', false, true);
  return h;
}; }
{ const _yG = scYap; scYap = function (c, s, id, alt) {
  if (id === 'gorunmezBitir') return gorunmezBitir(c, 'Sen bitirdin.');
  if (id === 'golgeortu') return o24Uygula(c, s, { ad: '👤 Gölge Pelerini', eko: 'e', gorunmez: { biter: 'saldiri' }, not: 'Saldırınca, büyü yapınca ya da parlak ışığa girince biter' }, () => '');
  if (id === 'golgesanat') {
    const ki = o24Kay(s, 'ki'); if (!ki || ykKalan(c, ki) < 2) { alert('2 ki gerekir.'); return; }
    return buyuSecModal('Gölge Sanatları (2 ki)', 'Yuva harcanmaz.', ['Darkness', 'Darkvision', 'Pass without Trace', 'Silence'], ad => buyuHakla(ad, BUYU_BUL[ad].seviye, () => { ykHarca(c, ki, 2); c.kaydet(); c.yenile(); ozPanel(); }));
  }
  const g0 = OZ.gecmis[0], r = _yG.apply(this, arguments);
  if (id === 'kanal' && alt === 'golgepelerin' && OZ.gecmis[0] !== g0) { gorunmezOl(c, 'Gölgelerin Pelerini', { biter: 'saldiri', son: 1 }); c.kaydet(); c.yenile(); ozPanel(); }
  return r;
}; }
