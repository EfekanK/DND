/* Yaratıkların direnç / bağışıklık / zayıflığını ve oyuncuların kalıcı dirençlerini hasardan otomatik düşme, geri alma, 5.5 inisiyatif avantajı, 6. seviye yorgunluk. */
'use strict';

/* ---------- hasar türleri */
const HT_SINIR = s => new RegExp(`(^|[^a-zçğıöşü])(${s})(?![a-zçğıöşü])`);
const HT_RE = [['ezici', 'ezici|ezme'], ['delici', 'delici|delme'], ['kesici', 'kesici|kesme'], ['ateş', 'ateş'], ['soğuk', 'soğuk'], ['asit', 'asit'], ['zehir', 'zehir'], ['nekrotik', 'nekrotik'],
  ['ışıyan', 'ışıyan|ışıma|ışıltı'], ['şimşek', 'şimşek|yıldırım'], ['gök gürültüsü', 'gök gürültüsü|gürleme'], ['güç', 'güç|kuvvet'], ['psişik', 'psişik']].map(([t, r]) => [t, HT_SINIR(r)]);
const HT_FIZ = ['ezici', 'delici', 'kesici'];
const hasarTurleri = metin => HT_RE.filter(([, r]) => r.test(String(metin || ''))).map(([t]) => t);
const hasarTuru = metin => { const L = hasarTurleri(metin); return L.length === 1 ? L[0] : ''; };

/* bir yaratık alanı ("soğuk; büyüsüz silahlardan ezici/delici/kesici") bu türü kapsıyor mu */
function direncKapsar(alan, tur, b) {
  return String(alan || '').split(';').some(p => {
    if (/büyülerden gelen/.test(p)) return !!b.buyu;
    if (!hasarTurleri(p).includes(tur)) return false;
    return /büyüsüz/.test(p) ? !!b.silah && !b.buyulu : true; // gümüş / adamantin bilinemez: DM ↶ ile düzeltir
  });
}
/* h: hedef, mk: kurtarmadan sonraki hasar, b: { parca: [[miktar, tür]], silah, buyulu, buyu, yoksay } → { mk, not } */
/* oyuncunun tür ve sınıfından gelen kalıcı dirençleri: [{ t: [türler] | 'buyu' | 'hepsi', ad, buyusuz }] */
const KALICI_DIRENC = { 'Cüce Dayanıklılığı': ['zehir'], 'Gürbüz Direnci': ['zehir'], 'Cehennemi Direnç': ['ateş'], 'Göksel Direnç': ['nekrotik', 'ışıyan'], 'Abis Mirası': ['zehir'], 'Yeraltı Mirası': ['nekrotik'], 'Cehennem Mirası': ['ateş'],
  'Düşünce Kalkanı': ['psişik'], 'Korunan Zihin': ['psişik'], 'Psişik Savunma': ['psişik'], 'Işıltılı Ruh': ['ışıyan'], 'Ölümsüzlüğe Alışkın': ['nekrotik'], 'Savaşın Avatarı': HT_FIZ };
const ARAZI_DIRENC = { arid: 'ateş', polar: 'soğuk', temperate: 'şimşek', tropical: 'zehir' };
function oyuncuDirencleri(k) {
  const s = hesaplaK(k), ch = k.ch, L = [], var_ = new Set((s.ozellikler || []).flatMap(g => (g.liste || []).map(o => String(o.ad)))), ekle = (t, ad, ek) => { t = [].concat(t || []).filter(Boolean); if (t.length) L.push(Object.assign({ t, ad }, ek)); };
  Object.keys(KALICI_DIRENC).forEach(ad => { if (var_.has(ad)) ekle(KALICI_DIRENC[ad], ad, ad === 'Savaşın Avatarı' && !s.k24 ? { buyusuz: true } : null); });
  if (var_.has('Hasar Direnci') && s.ejder) ekle(hasarTurleri(trKucuk(s.ejder.hasar)), 'Hasar Direnci');
  if (s.k24 && var_.has('Elemental Yakınlık') && s.ejderAtasi) ekle(hasarTurleri(trKucuk(s.ejderAtasi.hasar)), 'Elemental Yakınlık');
  if (s.k24 && var_.has('Doğanın Koruması')) { const e = ch.sinif === 'druid' ? ch : (ch.ekSiniflar || []).find(z => z.sinif === 'druid') || {}; ekle(ARAZI_DIRENC[e.arazi], 'Doğanın Koruması'); }
  if (var_.has('Büyü Direnci')) ekle('buyu', 'Büyü Direnci');
  if ((kDurum(k).durumlar || []).includes('Taşlaşmış')) ekle('hepsi', 'taşlaşmış');
  // Kadimler paladini (7+): kendisi ve auradaki dostlar
  const J = typeof hrDmJetonlar === 'function' ? hrDmJetonlar() : [], hj = J.find(j => j.ad === ch.ad);
  for (const k2 of dm.karakterler) {
    const s2 = hesaplaK(k2), sv = TP_SV(s2, 'paladin'); if (sv < 7 || !(s2.altVar && s2.altVar('paladin', 'ancients')) || mevcutHP(k2, s2) <= 0) continue;
    if (k2 !== k) { const j2 = J.find(j => j.ad === k2.ch.ad); if (!hj || !j2 || mzMesafe(j2, hj) > (sv >= 18 ? 30 : 10)) continue; }
    ekle(s2.k24 ? ['nekrotik', 'psişik', 'ışıyan'] : 'buyu', 'Kadimler aurası' + (k2 !== k ? ' (' + k2.ch.ad + ')' : '')); break;
  }
  return L;
}
function oyuncuDirenc(h, mk, b) {
  h._dir = null; if (!(mk > 0) || dm.direncOto === false) return { mk, not: '' };
  const D = oyuncuDirencleri(h.k), P = (b.parca || []).filter(p => p && +p[0] > 0), top = P.reduce((t, p) => t + +p[0], 0); if (!D.length || !top) return { mk, not: '' };
  const oran = mk / top, not = []; let yeni = 0;
  const uyar = (d, z) => d.t.includes('hepsi') || (d.t.includes('buyu') ? !!b.buyuAd : d.t.includes(z) && !(d.buyusuz && !(b.silah && !b.buyulu)) && !(d.silah && !b.silah));
  const dir = P.map(([n, t]) => {
    const T = hasarTurleri(t), tur = T.length === 1 ? T[0] : ''; let m = +n * oran; const d = D.find(x => x.bagisik && uyar(x, tur)) || D.find(x => uyar(x, tur));
    if (d && d.bagisik) { m = 0; not.push(`${tur}: bağışık (${d.ad})`); } else if (d) { m = oran === 1 ? Math.floor(m / 2) : m / 2; not.push(`${tur ? tur + ': ' : ''}dirençli (${d.ad}), yarı`); } else if (T.length > 1 && D.some(x => T.some(z => uyar(x, z)))) not.push('hasar türü belirsiz, direnci elle ayarlayın');
    yeni += m; return d ? [Math.floor(m), t, 1] : [Math.floor(m), t];
  });
  if (!not.length) return { mk, not: '' };
  yeni = Math.floor(yeni + 1e-9); if (dir.some(p => p[2])) h._dir = dir; // öfke gibi seçmeli dirençler aynı parçayı ikinci kez yarılamasın
  return { mk: yeni, not: ` · 🛡 ${[...new Set(not)].join(', ')} ${yeni !== mk ? ` (${mk} → ${yeni})` : ''}` };
}
function direncHesapla(h, mk, b) {
  if (h && h.k) return oyuncuDirenc(h, mk, b);
  const y = h && h.x && !h.k ? yaratikBul(h.x.yad) : null; if (!(mk > 0) || !h || !h.x || h.k || dm.direncOto === false) return { mk, not: '' };
  const tas = (h.x.durumlar || []).includes('Taşlaşmış'); if (!tas && !(y && (y.direnc || y.bagisik || y.zayif))) return { mk, not: '' };
  const P = (b.parca || []).filter(p => p && +p[0] > 0); const top = P.reduce((t, p) => t + +p[0], 0); if (!top) return { mk, not: '' };
  const oran = mk / top; const not = []; let yeni = 0;
  P.forEach(([n, t]) => {
    const T = hasarTurleri(t), tur = T.length === 1 ? T[0] : ''; let m = +n * oran;
    // "nekrotik/ışıltı" ya da türü yazılmamış: tahmin edilmez, DM uyarılır
    if (y && !tur && (!T.length || T.some(z => direncKapsar(y.bagisik, z, b) || direncKapsar(y.direnc, z, b) || direncKapsar(y.zayif, z, b)))) not.push('hasar türü belirsiz, direnci elle ayarlayın');
    if (y && tur && direncKapsar(y.bagisik, tur, b)) { m = 0; not.push(`${tur}: bağışık`); }
    else {
      if ((tas && !(tur && tur === b.yoksay)) || (y && tur && tur !== b.yoksay && direncKapsar(y.direnc, tur, b))) { m = oran === 1 ? Math.floor(m / 2) : m / 2; not.push(tas ? 'taşlaşmış: yarı' : `${tur}: dirençli, yarı`); }
      if (y && tur && direncKapsar(y.zayif, tur, b)) { m *= 2; not.push(`${tur}: zayıf, iki kat`); }
    }
    yeni += m;
  });
  if (!not.length) return { mk, not: '' };
  yeni = Math.floor(yeni + 1e-9); return { mk: yeni, not: ` · 🛡 ${[...new Set(not)].join(', ')} ${yeni !== mk ? ` (${mk} → ${yeni})` : ''}` };
}
/* hasarı dirençle uygular */
function hasarVer(h, mk, b) { const d = direncHesapla(h, mk, b || {}); return { mk: d.mk, not: d.not, kalan: d.mk > 0 ? hedefHasar(h, d.mk) : h.k ? mevcutHP(h.k, hesaplaK(h.k)) : h.x.hp }; }
/* geri alınan hasar: araya başka değişiklik girmediyse vuruş öncesine dönülür (0'da kesilen, geçici CP'den ya da hayvan biçiminden giden hasar fazladan can vermesin) */
const HASAR_ANI = new WeakMap(), HA_ALAN = ['hp', 'gecici', 'olumB', 'olumF', 'form', 'kalkan', 'amansizKul'];
const haOku = h => h.k ? JSON.stringify(HA_ALAN.map(a => (h.k.ch.oyun || {})[a] ?? null)) : `${h.x.hp}|${parseInt(h.x.gecici) || 0}`;
/* yaratığın geçici CP'si hasarı önce karşılar; kalan hasarı döndürür */
function xGecici(x, m) { const g = parseInt(x.gecici) || 0, em = Math.min(g, Math.max(0, +m || 0)); if (em) x.gecici = g - em || ''; return m - em; }
if (typeof hedefHasar === 'function' && typeof dm !== 'undefined') { const _hhG = hedefHasar; hedefHasar = function (h, miktar) {
  if (!h || !(h.k || h.x)) return _hhG.apply(this, arguments); const once = haOku(h), yerde = h.k ? (kDurum(h.k).durumlar || []).includes('Yerde') : true, r = h.x ? _hhG.call(this, h, xGecici(h.x, miktar)) : _hhG.apply(this, arguments);
  HASAR_ANI.set(h.k || h.x, { once, yerde, sonra: haOku(h), miktar: +miktar || 0 }); return r;
}; }
function hedefGeri(h, miktar) {
  if (!(miktar > 0)) return; const A = HASAR_ANI.get(h.k || h.x);
  if (!A || A.sonra !== haOku(h) || miktar > A.miktar) return hedefIyiles(h, miktar);
  const net = A.miktar - miktar;
  if (h.k) { const o = h.k.ch.oyun = h.k.ch.oyun || {}, V = JSON.parse(A.once); if (o.amansizKul && !V[HA_ALAN.indexOf('amansizKul')] && o.kaynak) delete o.kaynak.dayanik; const oldu = o.olumF >= 3 && !(V[3] >= 3); HA_ALAN.forEach((a, i) => { if (V[i] == null) delete o[a]; else o[a] = V[i]; });
    if (!A.yerde && o.bilincsizOto) o.durumlar = (o.durumlar || []).filter(d => d !== 'Yerde'); bilincsizEsitle(o);
    if (oldu) kayitEkle({ kim: h.ad || h.k.ch.ad, ne: '↩ Ölüm geri alındı', detay: 'öldüren hasar geri alındı ya da azaldı', toplam: '↩' });
    if (net > 0) hpDegistir(h.k, net, 'hasar'); }
  else { const [hp0, g0] = String(A.once).split('|'); h.x.gecici = +g0 || ''; const kal = xGecici(h.x, net); if (isFinite(hp0)) h.x.hp = Math.max(0, +hp0 - kal); }
  HASAR_ANI.set(h.k || h.x, Object.assign(A, { sonra: haOku(h), miktar: net }));
}
/* yaratık saldırısı: silah sayılır; "Büyülü Silah" özelliği varsa büyülü */
function yaratikSilahi(ad, r, mk, tip) {
  const ie = (dm.ini.liste || []).find(z => z.ad === ad); const y = ie && yaratikBul(ie.yad);
  return { kim: ad, parca: r && r.parca || [[mk, tip]], silah: true, buyulu: koL(ie).some(e => e.ad === DS_MW || e.ad === DS_EW) || !!(y && (y.ozellikler || []).some(o => /Büyülü Silah|Magic Weapon/i.test(o[0]))) };
}
/* oyuncudan gelen zar iletisi; Sinsi Saldırı gibi türü yazmayan ekler o isabetin silah türünü alır */
const HT_SON = {};
function oyuncuHasarBilgi(m, detay, esId) {
  const key = esId + ':' + String(m.kaynak || ''); const S = m.silah && typeof m.silah === 'object' ? { silah: true, buyulu: !!m.silah.buyulu } : null;
  let parca = Array.isArray(m.parca) ? m.parca.slice(0, 12).map(p => Array.isArray(p) ? [Math.max(0, +p[0] || 0), String(p[1] || '').slice(0, 40)] : null).filter(Boolean) : null;
  let b;
  if (parca && parca.length) { b = Object.assign({ parca }, S || { buyu: true }); if (S) HT_SON[key] = HT_SON[esId] = { tur: parca[0][1], silah: true, buyulu: S.buyulu }; }
  else {
    const L = hasarTurleri(detay); const son = !L.length && ((m.kaynak && HT_SON[key]) || (/üstünlük zarı|silah türünde/i.test(`${detay} ${m.ad || ''}`) && HT_SON[esId]));
    b = son ? { parca: [[m.hasar, son.tur]], silah: true, buyulu: son.buyulu } : { parca: [[m.hasar, L.join('/')]], buyu: true };
  }
  if (!b.silah && typeof tpBuyuAdBul === 'function') b.buyuAd = tpBuyuAdBul(m.ad);
  b.yoksay = hasarTuru(m.yoksay); return b;
}

/* ---------- oyuncu tarafı: hasar parçaları ve silahın büyülü olup olmadığı */
function silahBuyulu(c, ad) {
  const s = hesapla(c.ch), o = c.ch.oyun || {}; const sv = x => s.sinifSv ? s.sinifSv(x) : 0;
  return /(^|\s)\+\d/.test(ad) || /Shillelagh|True Strike|Pakt/i.test(ad) || (/Silahsız/i.test(ad) && sv('monk') >= 6) || (/🐾/.test(ad) && sv('druid') >= 6 && !!(s.altVar && s.altVar('druid', 'moon')))
    || dsBuyuluMu(c.ch, ad) || /Holy Weapon|Shillelagh/.test(`${o.kons || ''} ${(o.etkiler || []).map(e => e && e.ad || '').join(' ')}`);
}
function yoksayTur(c) { return /elemental adept/i.test(c.ch.hunerler || '') ? String(((c.ch.hunerSecim || {})['elemental adept'] || {}).tur || '') : ''; }
if (typeof ozHasarHesapla === 'function') {
  const _oh = ozHasarHesapla;
  ozHasarHesapla = function (c, ifade, sald) {
    const r = _oh.apply(this, arguments); const ad = OZ._hasarAd || '';
    OZ._hasarEk = r && r.parca ? { gid: arguments[5], parca: r.parca, silah: sald === 'melee' || sald === 'ranged' ? (/⚡/.test(ad) ? null : { buyulu: silahBuyulu(c, ad) }) : null, yoksay: yoksayTur(c) } : null; return r;
  };
}
if (typeof ozEkle === 'function') {
  const _oe = ozEkle;
  ozEkle = function (g) { const E = OZ._hasarEk; if (g && E && E.gid === g.gid && typeof g.hasar === 'number') { Object.assign(g, { parca: E.parca, silah: E.silah, yoksay: E.yoksay }); OZ._hasarEk = null; } return _oe.apply(this, arguments); };
}

/* ---------- inisiyatif (5.5): Görünmez avantaj; Etkisiz ve onu içeren durumlar dezavantaj */
const INI_DEZ24 = ['Etkisiz', 'Felçli', 'Taşlaşmış', 'Sersemlemiş', 'Bilinçsiz'];
function iniEtki24(ch) {
  if (!K24(ch)) return { av: [], dez: [] }; const D = ozDurumlar(ch).durumlar;
  return { av: D.filter(d => d === 'Görünmez'), dez: D.filter(d => INI_DEZ24.includes(d)) };
}
const iniMod24 = ch => { const e = iniEtki24(ch); return e.av.length && !e.dez.length ? 'avantaj' : e.dez.length && !e.av.length ? 'dezavantaj' : 'normal'; };

/* ---------- 6. seviye yorgunluk (iki sürümde de ölüm); onay verilmezse false */
function yorgunlukSor(ch, yeni) {
  if (yeni < 6) { cpSinirla14(ch, yeni); return true; }
  if (!confirm(`6. seviye yorgunluk: ${ch.ad || 'karakter'} ölür. Uygulansın mı?`)) return false;
  yorgunOlum(ch); return true;
}
/* 2014: seviye 4+ olunca o anki CP yeni (yarı) üst sınırı aşamaz */
function cpSinirla14(ch, yeni) {
  if (K24(ch) || yeni < 4) return; const o = ch.oyun = ch.oyun || {}; if (typeof o.hp !== 'number') return;
  const m = hesapla(Object.assign({}, ch, { oyun: Object.assign({}, o, { yorgunluk: yeni }) })).hp; if (o.hp > m) o.hp = m;
}
function yorgunOlum(ch) { const o = ch.oyun = ch.oyun || {}; o.hp = 0; o.gecici = ''; o.olumB = 0; o.olumF = 3; o.kons = ''; }

/* ======================= oyuncu: durumların yürümeye ve tura etkisi ======================= */
const HIZ_SIFIR = ['Yakalanmış', 'Kısıtlanmış', 'Felçli', 'Taşlaşmış', 'Bilinçsiz'];
/* hızı 0 yapan neden ('' = yok); 2014'te Sersemlemiş de hareket edemez, 5.5'te edebilir */
function hizEngeli(ch) {
  const { durumlar: D, yorgunluk: y, k24 } = ozDurumlar(ch); const o = (ch && ch.oyun) || {};
  if (typeof o.hp === 'number' && o.hp <= 0) return '0 CP';
  if ((o.eko || {}).nisan) return 'Sabit Nişan';
  return D.find(d => HIZ_SIFIR.includes(d) || (d === 'Sersemlemiş' && !k24)) || (!k24 && y >= 5 ? `yorgunluk ${y}` : '');
}
function hareketHizi(ch, s) { if (hizEngeli(ch)) return 0; const h = (s || hesapla(ch)).hiz || 0; return !K24(ch) && (+(ch.oyun || {}).yorgunluk || 0) >= 2 ? Math.floor(h / 2) : h; }
const yerdeMi = ch => ozDurumlar(ch).durumlar.includes('Yerde');
const kalkmaFt = (ch, s) => tpHunerVar(s, 'athlete') ? 5 : Math.floor(hareketHizi(ch, s) / 2);
if (typeof ekoKalanFt === 'function') {
  ekoKalanFt = function (c) { const E = ekoAl(c), h = hareketHizi(c.ch); return h ? Math.max(0, h + (E.ftEk || 0) - (E.ft || 0)) : 0; };
  /* Yerdeyken her kare iki kat hareket harcar */
  const _eh = ekoHareket; ekoHareket = function (ft) { const c = tpBaglam(); return _eh.call(this, c && yerdeMi(c.ch) ? ft * 2 : ft); };
}
if (typeof hrOySec !== 'undefined' && hrOySec.maxFt) {
  const _mf = hrOySec.maxFt; hrOySec.maxFt = j => { const v = _mf(j), c = tpBaglam(); return v && c && yerdeMi(c.ch) ? Math.floor(v / 10) * 5 : v; };
  const _fz = hrOySec.fazla; hrOySec.fazla = (ft, max) => {
    const c = tpBaglam(); if (!c || !ekoSiram(c)) return _fz(ft, max);
    const n = hizEngeli(c.ch); if (n) return ekoUyar(`⛓ Yürüyemezsin: ${n} (hızın 0).`);
    if (yerdeMi(c.ch)) return ekoUyar(`⬇ Yerdesin: sürünerek her 5 ft için 10 ft hareket harcarsın. ${ft} ft istedin, en fazla ${max} ft sürünebilirsin. Önce "🧍 Ayağa kalk" diyebilirsin.`);
    return _fz(ft, max);
  };
}

/* etkisiz karakter eylem, bonus eylem ve tepki kullanamaz */
if (typeof ekoIzin === 'function') {
  const _ei = ekoIzin; ekoIzin = function (c, tur, ne) {
    if (ekoZorunlu() && c && tpEtkisizMi(c)) {
      const o = c.ch.oyun || {}; const n = typeof o.hp === 'number' && o.hp <= 0 ? '0 CP’desin' : ozDurumlar(c.ch).durumlar.find(d => TP_ETKISIZ.includes(d));
      return ekoUyar(`💫 ${n}: eylem, bonus eylem ve tepki kullanamazsın${ne ? ` (${ne})` : ''}.`);
    }
    return _ei.apply(this, arguments);
  };
}

/* 5.5: bir turda büyü yapmak için yalnızca bir yuva harcanır (cantrip, ritüel ve yuvasız haklar sayılmaz) */
const yuvaMi = yol => /^oyun\.(pakt|yuva\.\d)/.test(String(yol || ''));
function yuvaIzin24(c) {
  if (!c || !K24(c.ch) || !ekoZorunlu() || !ekoSiram(c) || !ekoAl(c).yuva24) return true;
  return ekoUyar(`🔮 Bu tur zaten bir büyü yuvası harcadın (${ekoAl(c).yuva24}). 5.5 kuralında bir turda yalnızca bir yuvayla büyü yapılır; cantrip ya da yuvasız haklarını kullanabilirsin.`);
}
const yuvaYaz24 = (c, ad) => { if (c && K24(c.ch) && ekoZorunlu() && ekoSiram(c)) ekoAl(c).yuva24 = ad; };
if (typeof ozBuyuYap === 'function' && typeof ekoBuyu === 'function') {
  const _oby = ozBuyuYap; ozBuyuYap = function (ad, yol) { if (yuvaMi(yol) && !yuvaIzin24(tpBaglam())) return; OZ._yuva24 = yuvaMi(yol) ? ad : ''; return _oby.apply(this, arguments); };
  const _eb = ekoBuyu; ekoBuyu = function (ad) { if (OZ._yuva24 === ad) { yuvaYaz24(tpBaglam(), ad); OZ._yuva24 = ''; } const c = tpBaglam(); if (c) saklanmaBitir(c); return _eb.apply(this, arguments); };
  const _es = ekoSifirla; ekoSifirla = function (c) { const r = _es.apply(this, arguments); if (c) delete ekoAl(c).yuva24; return r; };
  const _ek = ozEkAt; ozEkAt = function (el) {
    const c = tpBaglam(); const sm = c && el.dataset.ozEk === 'smite' && el.dataset.ozSv !== '0' && K24(c.ch); if (sm && !yuvaIzin24(c)) return;
    const g0 = OZ.gecmis[0]; const r = _ek.apply(this, arguments); if (sm && OZ.gecmis[0] !== g0) { yuvaYaz24(c, 'İlahi Darbe'); ekoKaydet(c); } return r;
  };
}

/* iyileşme iksiri: 5.5'te bonus eylem, 2014'te eylem harcar */
if (typeof ozSarfKullan === 'function') {
  const _sk = ozSarfKullan; ozSarfKullan = function (i) {
    const c = tpBaglam(); const x = c && ozEkipmanSatirlari(c.ch)[i]; const o = c && c.ch.oyun || {};
    const tur = x && K24(c.ch) ? 'b' : 'e'; const say = x && iyilesmeIksiri(satirAdet(x).ad) && !(typeof o.hp === 'number' && o.hp <= 0); // 0 CP'de iksiri başkası içirir
    if (say && !ekoIzin(c, tur, 'İksir içme')) return;
    const r = _sk.apply(this, arguments); if (say) ekoHarca(c, tur, 'İksir'); return r;
  };
}

/* 5.5: Saklanma KZ 15; başarılıysa saldırana ya da büyü yapana kadar Görünmez sayılırsın */
function saklanmaBitir(c) {
  if (typeof gorunmezTetik === 'function') gorunmezTetik(c);
  const o = c.ch.oyun || {}; if (!o.saklandi) return; delete o.saklandi; o.durumlar = (o.durumlar || []).filter(d => d !== 'Görünmez'); c.kaydet();
}
function saklanmaSonuc(c, g0) {
  const g = OZ.gecmis[0]; if (!c || !g || g === g0 || !K24(c.ch) || typeof g.toplam !== 'number') return;
  const o = c.ch.oyun = c.ch.oyun || {}; const D = Array.isArray(o.durumlar) ? o.durumlar : []; const ok = g.toplam >= 15;
  if (ok && !D.includes('Görünmez')) { o.durumlar = [...D, 'Görünmez']; o.saklandi = true; }
  g.detay = (g.detay || '') + (ok ? ' · <b>KZ 15 başarılı</b>: saldırana, büyü yapana ya da bulunana kadar Görünmez sayılırsın (bulmak için Algı KZ ' + g.toplam + ')' : ' · KZ 15 başarısız: saklanamadın');
  if (c.kayit) c.kayit('👁 Gizlilik sonucu', { ad: ok ? '👁 Saklandı' : '👁 Saklanamadı', toplam: g.toplam, detay: ok ? `KZ 15 başarılı: Görünmez sayılır · bulmak için Algı KZ ${g.toplam}` : 'KZ 15 başarısız' });
  c.kaydet(); ozPanel();
}
if (typeof scYap === 'function') { const _sc = scYap; scYap = function (c, s, id, alt) { const g0 = OZ.gecmis[0]; const r = _sc.apply(this, arguments); if (id === 'kurnaz' && alt === 'saklan') saklanmaSonuc(c, g0); return r; }; }
if (typeof ozAt === 'function' && typeof dm === 'undefined') {
  const _oa = ozAt; ozAt = function (el) { const g0 = OZ.gecmis[0]; const r = _oa.apply(this, arguments); if (el && el.dataset && el.dataset.rTur === 'saldiri' && OZ.gecmis[0] !== g0) { const c = tpBaglam(); if (c) saklanmaBitir(c); } return r; };
}
/* savas.js bu dosyadan sonra yüklenir */
document.addEventListener('DOMContentLoaded', () => { if (typeof svEylemTik === 'function') { const _sv = svEylemTik; svEylemTik = function (id) { const g0 = OZ.gecmis[0]; const r = _sv.apply(this, arguments); if (id === 'saklan') saklanmaSonuc(tpBaglam(), g0); return r; }; } });

/* ======================= 2014'e özgü tur ve yorgunluk kuralları ======================= */
/* Bonus eylemle büyü yapılan turda, bunun dışında yalnızca 1 eylemlik cantrip yapılabilir (sıra fark etmez) */
if (typeof ozBuyuYap === 'function' && typeof ekoBuyu === 'function') {
  const turda14 = c => c && !K24(c.ch) && ekoZorunlu() && ekoSiram(c);
  const cantripMi = (ad, tur) => tur === 'e' && (BUYU_BUL[ad] || {}).seviye === 0;
  const _b14 = ozBuyuYap; ozBuyuYap = function (ad) {
    const c = tpBaglam(); const tur = ekoBuyuTur(ad);
    if (tur && turda14(c)) {
      const E = ekoAl(c);
      if (E.bonusBuyu && !cantripMi(ad, tur)) { ekoUyar(`🔮 Bu tur bonus eylemle büyü yaptın (${E.bonusBuyu}). 2014 kuralında aynı tur başka büyü olarak yalnızca 1 eylemlik cantrip yapabilirsin.`); return; }
      if (tur === 'b' && E.digerBuyu) { ekoUyar(`🔮 Bu tur zaten ${E.digerBuyu} yaptın. 2014 kuralında bonus eylemle büyü yaptığın tur, başka büyü olarak yalnızca 1 eylemlik cantrip yapılabilir.`); return; }
    }
    return _b14.apply(this, arguments);
  };
  const _eb14 = ekoBuyu; ekoBuyu = function (ad) {
    const c = tpBaglam(), tur = ekoBuyuTur(ad);
    if (tur && turda14(c)) { const E = ekoAl(c); if (tur === 'b') E.bonusBuyu = ad; else if (!cantripMi(ad, tur)) E.digerBuyu = ad; }
    return _eb14.apply(this, arguments);
  };
  const _es14 = ekoSifirla; ekoSifirla = function (c) { const r = _es14.apply(this, arguments); if (c) { const E = ekoAl(c); delete E.bonusBuyu; delete E.digerBuyu; } return r; };
}
/* 4. seviyeden itibaren CP üst sınırı yarıya iner */
{ const _h14 = hesapla; hesapla = function (ch) { const s = _h14.apply(this, arguments); if (s && !K24(ch) && (+((ch || {}).oyun || {}).yorgunluk || 0) >= 4) s.hp = Math.max(1, Math.floor(s.hp / 2)); return s; }; }
