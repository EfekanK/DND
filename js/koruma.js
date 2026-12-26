/* Koruma ve lanet büyüleri (2014 ve 5.5): Guidance, Resistance, Death Ward, Sanctuary, Protection from Evil and Good, Warding Bond,
   Beacon of Hope, Holy Aura, Foresight, Crusader's Mantle, Ray of Enfeeblement, Compelled Duel, Bestow Curse.
   Etki kayıtları etkiler.js, kurtarmalı olanlar kuralduzelt.js (KR_TEKRAR) düzenini kullanır; bu dosya en son yüklenir. */
'use strict';

const KO_ISIN = 'Ray of Enfeeblement', KO_DUELLO = 'Compelled Duel', KO_LANET = 'Bestow Curse', KO_MANTO = "Crusader's Mantle", KO_KOTU = 'Protection from Evil and Good';
const KO_YET = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
const KO_TUR = [['asit', 'asit'], ['ezme', 'ezici'], ['soğuk', 'soğuk'], ['ateş', 'ateş'], ['yıldırım', 'şimşek'], ['nekrotik', 'nekrotik'], ['delme', 'delici'], ['zehir', 'zehir'], ['ışıma', 'ışıyan'], ['kesme', 'kesici'], ['gök gürültüsü', 'gök gürültüsü']];
const koBeceri = n => Object.keys(BECERILER)[n - 1] || '';
const koL = o => ((o && o.etkiler) || []).filter(e => e && e.etki && !e.bitti);
const koE = (o, ad) => koL(o).find(e => e.ad === ad) || null;
const koOyun = ch => (ch && ch.oyun) || {};
/* büyüyü yapanın kurtarma zorluğu */
const koKZ = s => (s && s.buyuDC) || (KR_DM && +(dm.ini.spB || {}).kz) || 13;

/* ======================= yaparken yapılan seçim ======================= */
const KO_SECIM = {}; // büyü → son seçim
const KO_SOR = {
  'Guidance': () => (SURUM24.k24 ? { soru: 'Hangi beceri? Büyü sürdükçe o beceriyle yaptığı her kontrole 1d4 eklenir.', L: Object.keys(BECERILER).map(b => BECERILER[b].ad) } : null),
  'Resistance': () => (SURUM24.k24 ? { soru: 'Hangi hasar türü? Turda bir kez o türden aldığı hasar 1d4 azalır.', L: KO_TUR.map(t => t[0]) } : null),
  [KO_LANET]: () => ({ soru: 'Kurtaramayan hangi lanete uğrasın?', L: [...KO_YET.map(y => `${YETENEK_AD[y]}: kontrol ve kurtarmaları dezavantajlı`), 'Sana saldırıları dezavantajlı', 'Tur başında BİL kurtarması: başaramazsa o tur eylemi boşa gider', 'Saldırın ve büyün ona +1d8 nekrotik verir'] }),
};
const koLanetYazi = n => (n >= 1 && n <= 6 ? `${YETENEK_AD[KO_YET[n - 1]]} kontrol ve kurtarmaları dezavantajlı` : n === 7 ? 'lanetleyene saldırıları dezavantajlı' : n === 8 ? 'tur başında BİL kurtarması, başaramazsa eylemi boşa gider' : n === 9 ? 'lanetleyenin hasarına +1d8 nekrotik' : 'lanetli');
function koSec(ad, cb) {
  const S = KO_SOR[ad] && KO_SOR[ad](); if (!S) return false;
  const m = document.getElementById('modal'), ic = document.getElementById('modal-icerik');
  ic.innerHTML = `<h3>${esc(ad)}</h3><p>${esc(S.soru)}</p><div class="oz-secenek">${S.L.map((y, i) => `<button type="button" class="dugme" data-ko-sec="${i + 1}">${esc(y)}</button>`).join('')}</div>`;
  ic.querySelectorAll('[data-ko-sec]').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); m.hidden = true; KO_SECIM[ad] = +b.dataset.koSec; cb(+b.dataset.koSec); }));
  setTimeout(() => { m.hidden = false; }, 0); return true;
}

/* ======================= etki tanımları ======================= */
Object.assign(BUYU_ETKI, {
  'Guidance': { hedef: 1, deger: () => (SURUM24.k24 ? KO_SECIM.Guidance || 1 : 0), yazi: e => (e.n ? `${(BECERILER[koBeceri(e.n)] || {}).ad} kontrollerine +1d4` : 'sıradaki yetenek kontrolüne +1d4, sonra biter') },
  'Resistance': { hedef: 1, deger: () => (SURUM24.k24 ? KO_SECIM.Resistance || 1 : 0), yazi: e => (e.n ? `${(KO_TUR[e.n - 1] || [])[0]} hasarı turda bir kez −1d4` : 'sıradaki kurtarmasına +1d4, sonra biter') },
  'Death Ward': { hedef: 1, cok: false, yazi: () => '0 CP\'ye düşeceği ilk sefer 1 CP\'de kalır, sonra biter' },
  'Sanctuary': { hedef: 1, deger: s => koKZ(s), yazi: e => `ona saldıran önce KZ ${e.n} BİL kurtarması atar; kendisi saldırınca ya da zararlı büyü yapınca biter` },
  [KO_KOTU]: { hedef: 1, yazi: () => 'sapkın, göksel, elemental, peri, iblis ve ölümsüzlerin ona saldırıları dezavantajlı; onu büyüleyemez, korkutamazlar' },
  'Warding Bond': { hedef: 1, baska: true, zs: 1, yazi: () => 'ZS ve kurtarmalar +1, bütün hasara direnç; aldığı hasarı büyücü de alır (60 ft)' },
  'Beacon of Hope': { hedef: 30, yazi: () => 'BİL ve ölüm kurtarmaları avantajlı; iyileştirme en yüksek değeri verir' },
  'Holy Aura': { hedef: 30, deger: s => koKZ(s), yazi: () => 'kurtarmaları avantajlı, ona saldırılar dezavantajlı; yakından vuran iblis ya da ölümsüz kör olabilir' },
  'Foresight': { hedef: 1, yazi: () => 'bütün d20 atışları avantajlı, ona saldırılar dezavantajlı' },
  [KO_MANTO]: { hedef: 30, yazi: () => 'büyücünün 30 ft yakınındayken silah isabetine +1d4 ışıma' },
});
Object.assign(YETENEK_ETKI, {
  [KO_ISIN]: { yazi: e => (e.n === 1 ? 'sıradaki saldırısı dezavantajlı' : SURUM24.k24 ? 'GÜÇ ile atılan d20\'leri dezavantajlı, verdiği hasar −1d8' : 'GÜÇ ile yaptığı silah saldırıları yarı hasar') },
  [KO_DUELLO]: { yazi: e => `${e.kimden || 'büyücü'} dışındakilere saldırıları dezavantajlı, ondan 30 ft'ten uzağa gidemez` },
  [KO_LANET]: { yazi: e => koLanetYazi(+e.n) },
});
Object.assign(KR_TEKRAR, { [KO_ISIN]: { etki: true, yet: 'CON' }, [KO_DUELLO]: { etki: true }, [KO_LANET]: { etki: true, kons: sv => sv < 5 } });
KR_BITIS.push([/^Holy Aura/, k => (k ? 'hson' : '')]);
if (typeof OZ_HASAR_ATLA !== 'undefined') OZ_HASAR_ATLA.push(KO_MANTO);
const KO_DOST = ['Guidance', 'Resistance', 'Death Ward', 'Sanctuary', KO_KOTU, 'Warding Bond', 'Beacon of Hope', 'Holy Aura', 'Foresight', KO_MANTO];
{ const _bd = krBuyuDuzelt; krBuyuDuzelt = function (ad, sv, R) {
  const r = _bd.apply(this, arguments), bos = { zar: '', durumlar: [], tekrar: false, yari: false };
  if (KO_DOST.includes(ad)) return Object.assign(r, bos, { yet: '' });
  if (ad === KO_ISIN) return Object.assign(r, bos, { yet: SURUM24.k24 ? 'CON' : '' }); // 2014: büyü saldırısı
  if (ad === KO_DUELLO || ad === KO_LANET) return Object.assign(r, bos, { yet: 'WIS' }, ad === KO_LANET && sv >= 5 ? { kons: false } : null);
  return r;
}; }

/* ======================= avantaj ve dezavantaj ======================= */
/* oyuncunun bu saldırısı GÜÇ ile mi yapılıyor */
function koGucAd(ch, ad, sald) {
  if (sald !== 'melee' && sald !== 'ranged') return false; const s = hesapla(ch), a = (s.saldirilar || []).find(x => String(ad || '').endsWith(x.ad)); if (!a) return sald === 'melee';
  if (a.en === 'Unarmed') return s.mod.STR >= s.mod.DEX || !/Dövüş Sanatları|Göz Kamaştıran/.test(a.not || ''); if (a.en === 'Psychic Blade' || a.finesse) return s.mod.STR > s.mod.DEX; return a.tip === 'melee';
}
/* yaratığın bu silah eylemi GÜÇ ile mi yapılıyor: hasar bonusu hangi yeteneğe uyuyorsa o */
function koGucEylem(ie, a) {
  const y = ie && ie.yad ? yaratikBul(ie.yad) : null; if (!a || a[2] == null) return false; const t = String(a[1] || ''); if (/büyü saldırısı/i.test(t) || !/yakın|menzilli/i.test(t)) return false;
  if (!y) return /yakın/i.test(t); const g = yMod(y.puan[0]), c = yMod(y.puan[1]), m = /^\d*d\d+([+-]\d+)?/.exec(String(a[3] || '')), b = m ? +(m[1] || 0) : null;
  if (g !== c && b === g) return true; if (g !== c && b === c) return false; return /yakın/i.test(t) && g >= c;
}
{ const _de = durumEtkisi; durumEtkisi = function (dz, tur, yet) {
  const r = _de.apply(this, arguments), L = koL(dz && { etkiler: dz.etkiler }); if (!L.length || !['saldiri', 'kontrol', 'kurtarma'].includes(tur)) return r;
  const A = OZ._zirhAt && OZ._zirhAt.tur === tur ? OZ._zirhAt : null, olum = !!A && A.ad === 'Ölüm kurtarması', y = tur === 'saldiri' ? '' : krBec(tur, yet || '', A ? A.ad : '').y;
  L.forEach(e => {
    if (e.ad === 'Foresight') r.av.push(e.ad);
    if (e.ad === 'Holy Aura' && tur === 'kurtarma') r.av.push(e.ad);
    if (e.ad === 'Beacon of Hope' && tur === 'kurtarma' && (yet === 'WIS' || olum)) r.av.push(e.ad);
    if (e.ad === KO_LANET && y && y === KO_YET[e.n - 1]) r.dez.push(e.ad);
    if (e.ad === KO_ISIN && e.n === 1 && tur === 'saldiri') r.dez.push(e.ad);
    if (e.ad === KO_ISIN && e.n !== 1 && SURUM24.k24 && (y === 'STR' || (tur === 'saldiri' && A && dz.ch && koGucAd(dz.ch, A.ad, A.sald)))) r.dez.push(e.ad);
    if (tur === 'saldiri' && A && (OZ.hedefler || []).length) {
      if (e.ad === KO_DUELLO && !OZ.hedefler.includes(e.kimden)) r.dez.push(e.ad);
      if (e.ad === KO_LANET && e.n === 7 && OZ.hedefler.includes(e.kimden)) r.dez.push(e.ad);
    }
  });
  return r;
}; }
const KO_ETIKET = { 'Holy Aura': 'Korunuyor (Holy Aura)', 'Foresight': 'Korunuyor (Foresight)' };
const koTurKotu = ie => { const y = ie && !ie.kid && ie.yad ? yaratikBul(ie.yad) : null; return !!y && /sapkın|göksel|elemental|fey|peri|iblis|ölümsüz/i.test(String(y.tur || '')); };
{ const _sd = saldiriDurumModu; saldiriDurumModu = function (a, b, yakin, ie, hedefAd, eylem) {
  const r = _sd.apply(this, arguments), h = KR_DM && hedefAd ? hedefAdla(hedefAd) : null, o = h && etkiSahip(h);
  Object.keys(KO_ETIKET).forEach(ad => { if ((b || []).includes(KO_ETIKET[ad]) || koE(o, ad)) r.dez.push(ad); });
  if (!ie) return r;
  if (koE(o, KO_KOTU) && koTurKotu(ie)) r.dez.push(KO_KOTU);
  koL(ie).forEach(e => {
    if (e.ad === 'Foresight') r.av.push('saldıran: Foresight');
    if (e.ad === KO_DUELLO && hedefAd && hedefAd !== e.kimden) r.dez.push(KO_DUELLO);
    if (e.ad === KO_LANET && e.n === 7 && hedefAd === e.kimden) r.dez.push(KO_LANET);
    if (e.ad === KO_ISIN && (e.n === 1 || (SURUM24.k24 && koGucEylem(ie, eylem)))) r.dez.push(KO_ISIN);
  });
  return r;
}; }

/* ======================= Guidance ve 2014 Resistance zarı ======================= */
/* zar atılır; tek kullanımlık (2014) olan harcanır */
function koTekZar(o, tur, B) {
  let toplam = 0, detay = ''; const biten = [];
  koL(o).forEach(e => {
    const uy = e.ad === 'Guidance' ? tur === 'kontrol' && (!e.n || (B && B.k === koBeceri(e.n))) : e.ad === 'Resistance' && !e.n && tur === 'kurtarma'; if (!uy) return;
    const z = ozZar(4); toplam += z; detay += ` +✨${e.ad} 1d4[${z}]`; if (!e.n) { e.bitti = true; biten.push(e); }
  });
  if (biten.length) o.etkiler = o.etkiler.filter(e => !biten.includes(e)); return detay ? { toplam, detay, biten } : null;
}
if (!KR_DM) {
  const _d20 = ozD20; ozD20 = function (bonus, mod, tur) {
    const B = OZ._krBec, olum = OZ._zirhAt && OZ._zirhAt.ad === 'Ölüm kurtarması', d = _d20.apply(this, arguments), c = OZ.baglam && OZ.baglam();
    if (!c || olum || (typeof YJ !== 'undefined' && YJ.atis) || (tur !== 'kontrol' && tur !== 'kurtarma') || !koL(koOyun(c.ch)).length) return d;
    const z = koTekZar(c.ch.oyun, tur, B); if (!z) return d; d.toplam += z.toplam; d.detay += z.detay;
    z.biten.forEach(e => koKonsBitir(c, e)); if (z.biten.length) setTimeout(() => { hesapla(c.ch); c.kaydet(); c.yenile(); }, 0); return d;
  };
}
/* oyuncu: tek kullanımlık büyü bitti, yapanın konsantrasyonu da biter */
function koKonsBitir(c, e) {
  if (!e.kons) return; const o = koOyun(c.ch);
  if (e.kaynakEsId === (c.ch.esId || 'ben')) { if (o.kons === e.ad) { o.kons = ''; if (c.buyuYapildi) c.buyuYapildi(false); } }
  else if (typeof ES !== 'undefined' && ES.durum === 'acik' && ES.conn) esGonder(ES.conn, { t: 'etkiVer', tur: 'koBitti', ad: e.ad, kaynak: e.kaynakEsId, hedef: [] });
}

/* ======================= Warding Bond, Beacon of Hope, Crusader's Mantle ======================= */
{ const _h = hesapla; hesapla = function (ch) {
  const s = _h.apply(this, arguments); if (!s || !koE(koOyun(ch), 'Warding Bond')) return s; s.kurtarma = Object.assign({}, s.kurtarma); Object.keys(s.kurtarma).forEach(y => { s.kurtarma[y] += 1; }); return s;
}; }
/* ifadenin en yüksek sonucu: 2d4+2 → 10 */
function koEnCok(ifade) { const t = String(ifade).replace(/\s/g, '').replace(/−/g, '-'); let n = 0; t.replace(/([+-]?)(\d*)d(\d+)|([+-]?\d+)(?!\d*d)/g, (m, i, a, y, d) => { n += y ? (i === '-' ? -1 : 1) * (+a || 1) * +y : +d; return ''; }); return n; }
/* Beacon of Hope altındaki kişinin kendine attığı iyileştirme zarı */
function koSifa(ch, z, ifade) { if (!z || !koE(koOyun(ch), 'Beacon of Hope')) return z; const n = koEnCok(ifade); return n > z.toplam ? Object.assign({}, z, { toplam: n, detay: `${ifade} en yüksek (Beacon of Hope) = ${n}` }) : z; }
/* ölüm kurtarmasında avantaj (DM kartındaki düğme) */
const koOlumAv = ch => ['Beacon of Hope', 'Holy Aura', 'Foresight'].find(ad => koE(koOyun(ch), ad)) || (typeof s1OlumAv === 'function' ? s1OlumAv(ch) : '') || (K24(ch) && tpHunerVar(hesapla(ch), 'durable') ? 'Dayanıklı' : '');
{ const _se = ozSurekliEkler; ozSurekliEkler = function (sec, sald) {
  const L = _se.apply(this, arguments), c = (sald === 'melee' || sald === 'ranged') && OZ.baglam && OZ.baglam(), e = c && koE(koOyun(c.ch), KO_MANTO); if (!e) return L;
  if (typeof ES !== 'undefined' && ES.harita && !KR_DM && e.kimden !== (c.ch.ad || 'Ben')) { const a = mzBen(c), b = mzJeton(e.kimden); if (a && b && mzMesafe(a, b) > 30) return L; }
  L.push({ ad: KO_MANTO, zar: '1d4', tur: 'ışıma' }); return L;
}; }
/* Ray of Enfeeblement altındaki oyuncunun hasarı */
{ const _oh = ozHasarHesapla; ozHasarHesapla = function (c, ifade, sald) {
  const r = _oh.apply(this, arguments), e = r && c && koE(koOyun(c.ch), KO_ISIN); if (!e || e.n === 1 || !(r.toplam > 0) || (typeof YJ !== 'undefined' && YJ.atis)) return r;
  let yeni = r.toplam, not = ''; if (SURUM24.k24) { const z = ozZar(8); yeni = Math.max(0, r.toplam - z); not = `−1d8[${z}]`; } else if (koGucAd(c.ch, OZ._koAd || OZ._hasarAd || '', sald)) { yeni = Math.floor(r.toplam / 2); not = 'yarı hasar'; }
  if (!not) return r; const k = yeni / r.toplam; r.parca = (r.parca || []).map(p => [p[0] * k, p[1]]); r.toplam = yeni; r.detay = String(r.detay).replace(/<b>\d+<\/b>/, `<b>${yeni}</b>`) + ` <small>▼ ${KO_ISIN}: ${not}</small>`; return r;
}; }
{ const _ha = ozHasarAt; ozHasarAt = function (gid) { OZ._koAd = ((OZ.bekleyen || {})[gid] || {}).ad || ''; try { return _ha.apply(this, arguments); } finally { OZ._koAd = ''; } }; }

/* ======================= oyuncu sayfası ======================= */
if (!KR_DM) {
  /* seçim gereken büyüler: önce seçim, sonra büyü */
  { const _by = ozBuyuYap; ozBuyuYap = function (ad, yol, sv) {
    if (!KO_SOR[ad] || !KO_SOR[ad]() || OZ._koTaze === ad || OZ._alanGec) { OZ._koTaze = ''; return _by.apply(this, arguments); }
    if (!ksBuyuIzin(tpBaglam(), ad)) return undefined; const bek = OZ._kimeBekle = {};
    koSec(ad, () => {
      const g0 = OZ.gecmis[0], ek = ad === KO_LANET && +sv >= 5 && !['ritual', 'serbest'].includes(yol) ? Object.assign({}, bek.ek, { konsuz: true }) : bek.ek; OZ._kimeBekle = null; OZ._koTaze = ad;
      try { buyuEkle(ad, ek, () => ozBuyuYap(ad, yol, sv)); } finally { OZ._koTaze = ''; }
      if (OZ.gecmis[0] !== g0) { if (bek.bedel) bek.bedel(); } else if (OZ._kimeBekle) Object.assign(OZ._kimeBekle, { bedel: bek.bedel, ek });
    });
    return undefined;
  }; }
  { const _oe = ozEkle; ozEkle = function (g) { const K = g && g.kurtarma; if (K && K.buyu === KO_LANET && !K.n) K.n = KO_SECIM[KO_LANET] || 1; return _oe.apply(this, arguments); }; }
  /* 2014 Ray of Enfeeblement: isabet eden zayıflar */
  { const _ii = ozIsabetIsle; ozIsabetIsle = function (gid, L) {
    const r = _ii.apply(this, arguments), g = OZ.gecmis.find(x => x.gid === gid), V = g && Array.isArray(L) && !SURUM24.k24 && !g.koIsin && String(g.ad || '').startsWith('⚡ ' + KO_ISIN) ? L.filter(s => s.vurdu && !s.kurtarma).map(s => s.ad) : [];
    const c = V.length && tpBaglam(); if (c && ES.conn) { g.koIsin = 1; esGonder(ES.conn, { t: 'etkiVer', tur: 'koIsin', hedef: V, kz: krKZ(c) }); } return r;
  }; }
  /* Sanctuary: korunan saldırınca ya da zararlı büyü yapınca (5.5: herhangi bir büyü) biter. 5.5 Ray of Enfeeblement'ı kurtaranın tek saldırılık dezavantajı da harcanır */
  { const _gt = gorunmezTetik; gorunmezTetik = function (c) {
    const r = _gt.apply(this, arguments), o = koOyun(c.ch), e = koE(o, 'Sanctuary'), g = OZ.gecmis[0] || {}, ad = String(g.ad || ''), z = koL(o).find(x => x.ad === KO_ISIN && x.n === 1);
    if (z && g.saldiri) { o.etkiler = o.etkiler.filter(x => x !== z); c.kaydet(); }
    if (!e || /Sanctuary/.test(ad)) return r; const b = g.saldiri ? '' : tpBuyuAdBul(ad.replace(/^⚡ /, '').replace(/ →.*$| \(\d\. sv\).*$/g, '')), t = b && BUYU_BUL[b] ? ozBuyuEtki(b, BUYU_BUL[b].seviye) : null;
    if (t && !K24(c.ch) && !t.yet && !t.zar && !/büyü saldırısı/i.test(String((BUYU_DETAY[b] || [])[4] || '')) && b !== 'Magic Missile') return r;
    etkiSil(c.ch, 'Sanctuary'); setTimeout(() => { ozEkle({ ad: '🕊 Sanctuary bitti', toplam: '🕊', detay: 'Saldırdın ya da büyü yaptın.' }); c.kaydet(); c.yenile(); }, 0); return r;
  }; }
}

/* ======================= DM masası ======================= */
if (KR_DM) {
  const yaz = (kim, ne, detay, toplam) => kayitEkle({ kim, ne, detay: detay || '', toplam: toplam ?? '✨', oyuncu: true });
  const anah = h => h.k || h.x;
  /* herkes: [{ h, o }] */
  const herkes = () => [...dm.karakterler.map(k => ({ h: { k, ad: k.ch.ad }, o: koOyun(k.ch) })), ...dm.ini.liste.filter(x => !x.kid).map(x => ({ h: { x, ad: x.ad }, o: x }))];
  const kaldir = (h, ad) => { if (h.k) etkiSil(h.k.ch, ad); else { h.x.etkiler = (h.x.etkiler || []).filter(e => !(e.etki && e.ad === ad)); etkiYaratikIsle(h.x); } };
  const yapan = e => { const k = e.kaynakEsId && e.kaynakEsId !== 'dm' ? esDmKarakter(e.kaynakEsId) : null; if (k) return { k, ad: k.ch.ad }; return e.kimden ? hedefAdla(e.kimden) : null; };
  const konsBitir = (esId, ad) => { const k = esId && esId !== 'dm' && esDmKarakter(esId); if (k && koOyun(k.ch).kons === ad) { k.ch.oyun.kons = ''; k.kons = false; } };

  /* korunanlar oyuncuların listesinde de görünür: saldırıları kendiliğinden dezavantajlı */
  { const _ig = esIniGorunum; esIniGorunum = function () { const r = _ig.apply(this, arguments); if (r) dm.ini.liste.forEach((x, i) => { const k = x.kid && kBul(x.kid), o = (k ? k.ch.oyun : x) || {}; if (r.liste[i]) Object.keys(KO_ETIKET).forEach(ad => { if (koE(o, ad)) r.liste[i].durumlar = [...r.liste[i].durumlar, KO_ETIKET[ad]]; }); }); return r; }; }

  /* --- kurtarmalar: Warding Bond (yaratık), 2014 Resistance zarı */
  const ekle = (r, n, not, kz) => { if (r.oto) return r; r.toplam += n; r.basari = r.toplam >= kz; r.detay += not; return r; };
  { const _ck = canavarKurtarma; canavarKurtarma = function (ie, yet, kz) {
    const r = _ck.apply(this, arguments); if (!ie || !koL(ie).length) return r; if (koE(ie, 'Warding Bond')) ekle(r, 1, ' +1 Warding Bond', kz);
    const e = koE(ie, 'Resistance'), z = koTekZar(ie, 'kurtarma', null); if (z) { ekle(r, z.toplam, z.detay, kz); if (e && e.kons) konsBitir(e.kaynakEsId, e.ad); } return r;
  }; }
  { const _dk = krDmKurtarma; krDmKurtarma = function (k, yet, kz) {
    const r = _dk.apply(this, arguments), e = koE(koOyun(k.ch), 'Resistance'), z = e && koTekZar(k.ch.oyun, 'kurtarma', null); if (z) { ekle(r, z.toplam, z.detay, kz); r.bonus = r.toplam - r.nat; if (e.kons) konsBitir(e.kaynakEsId, e.ad); } return r;
  }; }
  { const _ga = krGrupAt; krGrupAt = function (x, sx, v) {
    const r = _ga.apply(this, arguments), kur = String(v).startsWith('kurtarma:'), o = koOyun(x.ch), L = koL(o).slice(), z = koTekZar(o, kur ? 'kurtarma' : 'kontrol', krBec(kur ? 'kurtarma' : 'kontrol', kur ? v.split(':')[1] : v, '')), g = dm.kayit[0];
    if (z && g) { g.toplam = +g.toplam + z.toplam; g.detay = (g.detay || '') + z.detay; L.filter(e => e.bitti && e.kons).forEach(e => konsBitir(e.kaynakEsId, e.ad)); } return r;
  }; }

  /* --- hasar: dirençler, 5.5 Resistance, Warding Bond paylaşımı */
  { const _od = oyuncuDirencleri; oyuncuDirencleri = function (k) { const L = _od.apply(this, arguments); if (koE(koOyun(k.ch), 'Warding Bond')) L.push({ t: ['hepsi'], ad: 'Warding Bond' }); return L; }; }
  { const _dh = direncHesapla; direncHesapla = function (h, mk) {
    const r = _dh.apply(this, arguments); if (!h || !h.x || h.k || !(r.mk > 0) || dm.direncOto === false || !koE(etkiSahip(h), 'Warding Bond') || /yarı/.test(r.not)) return r;
    return { mk: Math.floor(r.mk / 2), not: `${r.not} · Warding Bond: dirençli, yarı` };
  }; }
  const BAG = new WeakMap();
  { const _hv = hasarVer; hasarVer = function (h, mk, b) {
    if (!h || !(h.k || h.x) || !(mk > 0)) return _hv.apply(this, arguments); const o = etkiSahip(h); let ek = '';
    const d = koE(o, 'Resistance'), tur = `${dm.ini.tur}:${dm.ini.sira}`;
    if (d && d.n && d.tur !== tur) {
      const T = (KO_TUR[d.n - 1] || [])[1], P = ((b || {}).parca || []).map(p => p.slice()), i = P.findIndex(p => +p[0] > 0 && hasarTuru(p[1]) === T), top = P.reduce((t, p) => t + (+p[0] || 0), 0);
      if (i >= 0 && top > 0) { const oran = mk / top, z = ozZar(4), az = Math.min(z, P[i][0] * oran); P[i][0] -= az / oran; mk = Math.max(0, Math.round(mk - az)); d.tur = tur; b = Object.assign({}, b, { parca: P }); ek = ` · Resistance −1d4[${z}]`; }
    }
    const r = _hv.call(this, h, mk, b); if (ek) r.not += ek;
    const e = koE(o, 'Warding Bond'), y = e && r.mk > 0 ? yapan(e) : null;
    if (y && anah(y) !== anah(h)) { const kal = hedefHasar(y, r.mk); BAG.set(anah(h), { y, mk: r.mk }); yaz(y.ad, `🔗 Warding Bond: ${r.mk} hasar aldı`, `${h.ad} ile paylaştı · kalan CP ${kal ?? '?'}`, r.mk); koBagDenetle(); }
    return r;
  }; }

  /* --- Death Ward */
  const OLUM = new WeakMap();
  const olumKoru = (h, once) => {
    const o = etkiSahip(h), e = koE(o, 'Death Ward'), hp = h.k ? +o.hp : +h.x.hp; if (!e || !(once > 0) || hp !== 0) return false;
    o.etkiler = o.etkiler.filter(z => z !== e); OLUM.set(anah(h), e); o.hp = 1; yaz(h.ad, '🕯 Death Ward: 1 CP ile ayakta kaldı', 'büyü bitti', '🕯'); return true;
  };
  { const _hd = hpDegistir; hpDegistir = function (k, miktar, tur) {
    if (tur !== 'hasar' || !koE(koOyun(k.ch), 'Death Ward')) return _hd.apply(this, arguments);
    const o = k.ch.oyun, once = mevcutHP(k, hesaplaK(k)), B = o.olumB || 0, F = o.olumF || 0, yerde = (kDurum(k).durumlar || []).includes('Yerde'), n = dm.kayit.length, r = _hd.apply(this, arguments);
    if (+o.hp === 0 && once > 0) { if (dm.kayit.length > n) dm.kayit = dm.kayit.filter((x, i) => !(i < dm.kayit.length - n && x.toplam === '☠' && x.kim === k.ch.ad)); olumKoru({ k, ad: k.ch.ad }, once); o.olumB = B; o.olumF = F; bilincsizEsitle(o); if (!yerde) o.durumlar = (o.durumlar || []).filter(d => d !== 'Yerde'); }
    return r;
  }; }
  { const _hh = hedefHasar; hedefHasar = function (h) {
    const once = h && h.x ? +h.x.hp : 0; let r = _hh.apply(this, arguments);
    if (h && h.x && !h.k && olumKoru(h, once)) { const A = HASAR_ANI.get(h.x); if (A) A.sonra = haOku(h); r = h.x.hp; } return r;
  }; }
  /* geri alınan hasar: harcanan Death Ward geri gelir, Warding Bond'da büyücünün payı da döner */
  { const _hg = hedefGeri; hedefGeri = function (h, miktar) {
    const a = h && anah(h), E = a && OLUM.get(a), A = a && HASAR_ANI.get(a); if (E && A && A.sonra === haOku(h) && miktar <= A.miktar) { const o = etkiSahip(h); o.etkiler = (o.etkiler || []).concat([E]); OLUM.delete(a); }
    const r = _hg.apply(this, arguments), B = a && BAG.get(a);
    if (B && miktar > 0) { BAG.delete(a); const n = Math.min(miktar, B.mk); hedefGeri(B.y, n); yaz(B.y.ad, `↩ Warding Bond: ${n} CP geri aldı`, `${h.ad} aldığı hasar azaldı`, '↩'); } return r;
  }; }
  { const _eu = krEsikUygula; krEsikUygula = function (ad, sv, hedefler, v) {
    if (ad === 'Power Word Kill') { const h = hedefler[0], o = h && etkiSahip(h), e = koE(o, 'Death Ward'); if (e && tpDmHedefHP(h) <= 100) { o.etkiler = o.etkiler.filter(z => z !== e); return yaz(h.ad, `🕯 Death Ward: ${ad} boşa çıktı`, 'büyü bitti', '🕯'); } }
    return _eu.apply(this, arguments);
  }; }
  /* Warding Bond: büyücü 0 CP'ye düşünce ya da 60 ft'ten uzaklaşınca biter */
  window.koBagDenetle = function () {
    let d = false; herkes().forEach(({ h, o }) => {
      const e = koE(o, 'Warding Bond'); if (!e) return; const y = yapan(e); if (!y) return; const hp = y.k ? mevcutHP(y.k, hesaplaK(y.k)) : y.x.hp, u = dmUzaklik(y.ad, h.ad), n = hp != null && +hp <= 0 ? `${y.ad} 0 CP'ye düştü` : u > 60 ? `${y.ad} 60 ft'ten uzakta` : ''; if (!n) return;
      kaldir(h, e.ad); yaz(h.ad, '🔗 Warding Bond bitti', n, '✓'); d = true;
    }); return d;
  };
  { const _k = tpEtkiKonsKontrol; tpEtkiKonsKontrol = function () { const a = _k.apply(this, arguments), b = koBagDenetle(); return a || b; }; }

  /* --- yaratığın vuruşu: Ray of Enfeeblement azaltır; Bestow Curse ve Crusader's Mantle ekler */
  { const _hz = tpHzuAzalt; tpHzuAzalt = function (ie, h, mk, tip, a, r) {
    const z = _hz.apply(this, arguments); let m = z ? z.mk : mk, not = z ? z.not : ''; const e = koE(ie, KO_ISIN);
    if (e && e.n !== 1 && m > 0) { if (SURUM24.k24) { const n = ozZar(8); m = Math.max(0, m - n); not += ` · ▼ ${KO_ISIN} −1d8[${n}]`; } else if (koGucEylem(ie, a)) { m = Math.floor(m / 2); not += ` · ▼ ${KO_ISIN}: yarı`; } }
    const ek = (ad, yuz, tur) => { const n = ozZar(yuz); m += n; not += ` · +1d${yuz}[${n}] ${tur} (${ad})`; if (r) r.parca = (r.parca || [[mk, tip]]).concat([[n, tur]]); };
    const l = ie && h && koE(etkiSahip(h), KO_LANET); if (l && l.n === 9 && l.kimden === ie.ad && mk > 0) ek(KO_LANET, 8, 'nekrotik');
    const c = ie && koE(ie, KO_MANTO), u = c && dmUzaklik(c.kimden, ie.ad); if (c && mk > 0 && !(u > 30)) ek(KO_MANTO, 4, 'ışıma');
    return not ? { mk: m, not } : z;
  }; }
  /* yaratığın büyü hasarı (5.5 Ray of Enfeeblement) */
  window.koBuyuZar = function (x, r) {
    const e = r && x && SURUM24.k24 && koE(x, KO_ISIN); if (!e || e.n === 1 || !(r.toplam > 0)) return r; const n = ozZar(8), y = Math.max(0, r.toplam - n), k = y / r.toplam;
    if (r.parca) r.parca = r.parca.map(p => [p[0] * k, p[1]]); r.toplam = y; r.detay = `${r.detay || ''} ▼ ${KO_ISIN} −1d8[${n}]`; return r;
  };
  { const _es = etkiSaldirdi; etkiSaldirdi = function (x, zararsiz) {
    const r = _es.apply(this, arguments); if (!x || x.kid) return r; const s = koE(x, 'Sanctuary'), z = koL(x).find(e => e.ad === KO_ISIN && e.n === 1);
    if (z && !zararsiz) x.etkiler = x.etkiler.filter(e => e !== z);
    if (s && (!zararsiz || SURUM24.k24)) { kaldir({ x, ad: x.ad }, 'Sanctuary'); yaz(x.ad, '🕊 Sanctuary bitti', 'saldırdı ya da büyü yaptı', '🕊'); } return r;
  }; }

  /* --- Sanctuary: true dönerse saldırı ya da büyü bu hedefe yapılamaz */
  window.koSiginak = function (kim, h, ne) {
    const e = h && koE(etkiSahip(h), 'Sanctuary'); if (!e || !kim || anah(kim) === anah(h)) return false;
    const kz = e.n || 13, r = kim.k ? krDmKurtarma(kim.k, 'WIS', kz, { buyu: 'Sanctuary' }) : canavarKurtarma(kim.x, 'WIS', kz, true);
    yaz(kim.ad, `🕊 Sanctuary (${h.ad}): BİL kurtarması → ${r.basari ? 'saldırabilir' : 'saldıramaz, başka hedef seçmeli'}`, `${r.detay} = ${r.toplam} (KZ ${kz})${ne ? ' · ' + ne : ''}`, r.basari ? '✓' : '✗'); return !r.basari;
  };
  /* --- Compelled Duel'i bitiren işler. vuran: hasar alan / isabet alan adlar */
  const duelloBit = (h, e, neden) => { kaldir(h, KO_DUELLO); konsBitir(e.kaynakEsId, KO_DUELLO); yaz(h.ad, `⚔ ${KO_DUELLO} bitti`, neden, '✓'); ES.cizBekle = true; };
  const duello = (esId, hedefler, vuran) => {
    if (!esId) return; const dusman = a => { const z = hedefAdla(a); return !!(z && z.x); };
    herkes().forEach(({ h, o }) => { const e = koE(o, KO_DUELLO); if (!e || e.kaynakEsId === 'dm') return; if (e.kaynakEsId === esId) { const b = hedefler.find(a => a !== h.ad && dusman(a)); if (b) duelloBit(h, e, `${e.kimden} başkasına saldırdı (${b})`); } else if (vuran.includes(h.ad)) duelloBit(h, e, `${e.kimden} dışında biri ona hasar verdi`); });
  };
  { const _ih = esIsabetHesapla; esIsabetHesapla = function (hedefler, sd, esId) {
    const L = _ih.apply(this, arguments), k = esId && esDmKarakter(esId);
    if (k) L.forEach(s => { const h = hedefAdla(s.ad); if (h && koSiginak({ k, ad: k.ch.ad }, h, 'saldırı')) { s.vurdu = false; s.kritik = false; s.yariIska = false; } });
    duello(esId, hedefler, L.filter(s => s.vurdu).map(s => s.ad)); return L;
  }; }
  { const _ka = esKurtarmaAt; esKurtarmaAt = function (hedefler) {
    const B = ES._kurBaglam || {}, i = String(B.key || '').lastIndexOf(':'); if (i > 0 && B.buyu !== KO_DUELLO) duello(B.key.slice(0, i), hedefler, BUYU_BUL[B.buyu] && (ozBuyuEtki(B.buyu, B.sv || BUYU_BUL[B.buyu].seviye) || {}).zar ? hedefler : []); return _ka.apply(this, arguments);
  }; }

  /* --- lanetleyenin verdiği hasara +1d8 (esitleme.js, oyuncunun hedefli hasarı) */
  window.koLanetVur = function (esId, h) {
    const e = h && koE(etkiSahip(h), KO_LANET); if (!e || e.n !== 9 || e.kaynakEsId !== esId) return; const n = ozZar(8), dv = hasarVer(h, n, { parca: [[n, 'nekrotik']], buyu: true, buyuAd: KO_LANET });
    kayitEkle({ kim: e.kimden, ne: `🩸 ${KO_LANET} → ${h.ad}: ${dv.mk} nekrotik hasar`, detay: `1d8[${n}]${dv.not} · kalan CP ${dv.kalan ?? '?'}`, toplam: dv.mk, oyuncu: true, hid: tpHid(), hedef: [h.ad], hasar: n, parca: [[n, 'nekrotik']], buyu: true, uyg: { [h.ad]: dv.mk }, kalan: { [h.ad]: dv.kalan }, oran: { [h.ad]: dv.mk / n } });
  };
  /* --- 2014 Ray of Enfeeblement isabeti; Holy Aura'ya yakından vuran iblis ya da ölümsüz */
  window.koIsinVur = function (h, kz, esId, kim) { if (krTekrarEtki(h, KO_ISIN, kz, esId, kim)) yaz(h.ad, `▼ ${KO_ISIN}: zayıfladı`, `GÜÇ ile yaptığı silah saldırıları yarı hasar · her turunun sonunda DAY kurtarması (KZ ${kz})`, '▼'); };
  const haleVur = (h, kim, ne) => {
    const e = koE(etkiSahip(h), 'Holy Aura'), x = e && dm.ini.liste.find(z => z.ad === kim && !z.kid), y = x && x.yad ? yaratikBul(x.yad) : null; if (!y || !/iblis|ölümsüz/i.test(y.tur || '') || (x.durumlar || []).includes('Kör')) return;
    const a = (y.eylemler || []).find(z => String(ne || '').includes(z[0])); if (!a || !/yakın/i.test(a[1] || '')) return;
    const kz = e.n || 13, r = canavarKurtarma(x, 'CON', kz, true), V = r.basari ? [] : buyuDurumVer(x, ['Kör'], { buyu: 'Holy Aura', esId: e.kaynakEsId, kim: e.kimden, yet: 'CON', kz, tekrar: false, kons: !!e.kons || !!e.dmKons });
    yaz(x.ad, `☀ Holy Aura: DAY kurtarması → ${r.basari ? 'kurtardı' : V.length ? 'Kör' : 'etkilenmedi'}`, `${r.detay} = ${r.toplam} (KZ ${kz}) · ${h.ad} adlı korunana yakından vurdu`, r.basari ? '✓' : '☀');
  };
  { const _sb = tpSaldiriBildir; tpSaldiriBildir = function (h, v) {
    const r = _sb.apply(this, arguments); if (!h || !v || !v.isabet) return r;
    if (v.buyu === KO_ISIN && !SURUM24.k24) koIsinVur(h, +(dm.ini.spB || {}).kz || 13, 'dm', v.kim); else if (!v.buyu) haleVur(h, v.kim, v.ne); return r;
  }; }

  /* --- Protection from Evil and Good: korunan, bu türden bir yaratıkça büyülenemez ya da korkutulamaz */
  let kaynak = null; const kaynakla = (kim, f) => { const e = kaynak; kaynak = kim; try { return f(); } finally { kaynak = e; } };
  { const _eb = etkiBagisik; etkiBagisik = function (h, d) {
    const r = _eb.apply(this, arguments); if (r || !kaynak || (d !== 'Büyülenmiş' && d !== 'Korkmuş') ) return r; const x = dm.ini.liste.find(z => z.ad === kaynak && !z.kid); return koE(etkiSahip(h), KO_KOTU) && koTurKotu(x) ? KO_KOTU : gvCember(h, x);
  }; }
  { const _dc = tpDmCevap; tpDmCevap = function (b, m) { return kaynakla((TP.bekleyen[m && m.id] || {}).kim, () => _dc.apply(this, arguments)); }; }
  { const _yv = yEtkiVer; yEtkiVer = function (x) { return kaynakla(x && x.ad, () => _yv.apply(this, arguments)); }; }
  { const _bz = krBagsiz; krBagsiz = function (h, ad, sv, etk, kz, kim) { return kaynakla(kim, () => _bz.apply(this, arguments)); }; }

  /* --- oyuncudan gelen iletiler */
  { const _ev = tpDmEtkiVer; tpDmEtkiVer = function (b, m) {
    if (m.tur === 'koBitti') { const ad = String(m.ad || ''); if (['Guidance', 'Resistance'].includes(ad)) { konsBitir(String(m.kaynak || ''), ad); ES.cizBekle = true; } return undefined; }
    if (m.tur === 'koIsin') { const k = esDmKarakter(b.esId); if (!k || SURUM24.k24) return undefined; (Array.isArray(m.hedef) ? m.hedef : []).slice(0, 5).map(a => hedefAdla(String(a))).filter(Boolean).forEach(h => koIsinVur(h, Math.min(30, Math.max(8, +m.kz || 13)), b.esId, k.ch.ad)); ES.cizBekle = true; return undefined; }
    if (m.tur === 'iyiles' && +m.enCok > +m.miktar) { const h = hedefAdla(String((m.hedef || [])[0] || '')); if (h && koE(etkiSahip(h), 'Beacon of Hope')) m = Object.assign({}, m, { miktar: +m.enCok, ad: `${m.ad || 'İyileştirme'} (Beacon of Hope: en yüksek)`.slice(0, 40) }); }
    return _ev.call(this, b, m);
  }; }
  /* --- yaratık büyü yaparken seçim */
  { const _db = tpDmBuyu; tpDmBuyu = function () {
    const ad = String((dm.ini.spB || {}).ad || '').trim(), T = dm._koTaze === ad; dm._koTaze = ''; if (T || !KO_SOR[ad]) return _db.apply(this, arguments);
    const hv = (document.getElementById('sp-hedef') || {}).value; const acik = koSec(ad, () => { dm._koTaze = ad; const s = document.getElementById('sp-hedef'); if (s && hv) s.value = hv; tpDmBuyu(); ciz(); dmKaydet(); }); return acik ? undefined : _db.apply(this, arguments);
  }; }

  /* --- tur olayları: Compelled Duel uzaklığı, Bestow Curse'ün tur başı kurtarması */
  const lanetTur = ie => {
    const k = ie.kid && kBul(ie.kid), o = k ? koOyun(k.ch) : ie, e = koE(o, KO_LANET); if (!e || e.n !== 8) return; const kz = e.krKz || 13, ad = k ? k.ch.ad : ie.ad;
    if (k && tpTehdit({ k, ad, zs: hesaplaK(k).zs }, { kim: e.kimden, ne: `🔁 ${KO_LANET} (başaramazsan bu tur eylemin boşa gider)`, buyu: '', seviye: 0, tur: 'kurtarma', yet: 'WIS', kz, hasar: 0, durumlar: [], koLanet: 1 })) return;
    const r = k ? krDmKurtarma(k, 'WIS', kz, { buyu: KO_LANET }) : canavarKurtarma(ie, 'WIS', kz, true); if (!r.basari) ie.koKayip = `${dm.ini.tur}:${dm.ini.sira}`;
    yaz(ad, `🩸 ${KO_LANET}: BİL kurtarması → ${r.basari ? 'bu tur serbest' : 'bu tur eylemi boşa gidiyor'}`, `${r.detay} = ${r.toplam} (KZ ${kz})`, r.basari ? '✓' : '✗');
  };
  { const _ky = krYapabilir; krYapabilir = function (ie) { return _ky.apply(this, arguments) && (!ie || !ie.koKayip || ie.koKayip !== `${dm.ini.tur}:${dm.ini.sira}` || confirm(`${ie.ad} ${KO_LANET} yüzünden bu tur eylemini kaybetti.\n\nYine de yapsın mı?`)); }; }
  { const _il = iniIlerle; iniIlerle = function () {
    const once = dm.ini.liste[dm.ini.sira], k = once && once.kid && kBul(once.kid);
    try { if (k) herkes().forEach(({ h, o }) => { const e = koE(o, KO_DUELLO); if (e && e.kaynakEsId === k.ch.esId && dmUzaklik(k.ch.ad, h.ad) > 30) duelloBit(h, e, `${k.ch.ad} turunu 30 ft'ten uzakta bitirdi`); }); } catch (e) { console.warn(e); }
    const r = _il.apply(this, arguments); try { const ie = dm.ini.liste[dm.ini.sira]; if (ie) lanetTur(ie); } catch (e) { console.warn(e); } return r;
  }; }
}
