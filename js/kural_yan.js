/* Kısa süreli yan etkiler ve genel savaş kuralları (2014 ve 5.5): silah ustalıkları, isabet ve kurtarma sonrası etkiler, siper,
   yakalama / itme / kurtulma, Yardım, Hazırlanma, ikinci silah, itme. gorus.js'ten sonra yüklenir; sınıf, büyü ve yaratık dosyaları
   buradaki YAN tablosunu ve yanVer / yanKur / yanIt / YAN_ISABET yardımcılarını kullanır. */
'use strict';

/* ======================= yan etki tanımları ======================= */
/* bit: 'bas' yapanın sıradaki turunun başı · 'son' yapanın sıradaki turunun sonu · 'hbas' / 'hson' hedefinki · 'buson' yapanın bu turunun sonu
   atDez: saldırıları dezavantajlı ('ilk' = yalnız ilki) · atDezBaska: yapandan başkasına saldırıları dezavantajlı · atAv: saldırıları avantajlı
   konAv / konDez: kontrolleri · kurDez / kurAv: { ilk, yet } kurtarmaları · kurZar: { zar, eksi } sıradaki kurtarmasına zar
   hedefAv: ona saldırılar avantajlı; { ilk, kim: 'yapan' | 'baska' | '' } · gorunur: görünmezlikten yararlanamaz
   hiz: hızına eklenir · tepkiYok · sifaYok · eylemYok */
const YAN = {};
/* yeni tanım ekle: YETENEK_ETKI'ye de yazılır ki etki çipinde görünsün */
function yanTanim(ad, T) { YAN[ad] = T; YETENEK_ETKI[ad] = Object.assign(YETENEK_ETKI[ad] || {}, T); return ad; }
const yanL = o => ((o && o.etkiler) || []).filter(e => e && e.etki && !e.bitti && YAN[e.ad]);
const yanO = h => (h ? etkiSahip(h) : null);

yanTanim('Sersemletme', { bit: 'bas', atDez: 'ilk', yazi: () => 'sıradaki saldırısı dezavantajlı' });
yanTanim('Yavaşlatma', { bit: 'bas', hiz: -10, yazi: () => 'hızı −10 ft' });
yanTanim('Kışkırtılmış', { bit: 'son', hedefAv: { ilk: true, kim: 'yapan' }, yazi: e => `${e.kimden || 'vuran'} ona yapacağı sıradaki saldırıda avantajlı` });
yanTanim('Yardım', { bit: 'bas', atAv: 'ilk', konAv: 'ilk', yazi: () => 'sıradaki saldırısı ya da kontrolü avantajlı' });

/* ======================= DM: etkiyi yaz ======================= */
/* h: hedef {k|x, ad} · v: { kim, esId, n, kons, ek } ; savaş listesi yoksa süresi izlenemeyeceği için bir turluk sayılmaz, elle × ile kalkar */
function yanKur(h, ad, v) {
  const T = YAN[ad]; if (!T || !h || !(h.k || h.x)) return false; v = v || {};
  if (T.bagisik && etkiBagisik(h, T.bagisik)) return false;
  const E = Object.assign({ id: tpId(), etki: true, ad, n: +v.n || 0, zar: '', turler: [], tek: false, kons: !!v.kons && v.esId !== 'dm', dmKons: !!v.kons && v.esId === 'dm', kimden: v.kim || '', kaynakEsId: v.esId || 'dm' }, v.ek || {});
  const L = (dm.ini || {}).liste || [], bit = v.bit || T.bit;
  if (bit && L.length) {
    const kAd = z => { const k = z.kid && kBul(z.kid); return k ? k.ch.ad : z.ad; }, hd = L.find(z => (h.k ? z.kid === h.k.id : z === h.x)), by = L.find(z => kAd(z) === v.kim || z.ad === v.kim), cur = L[dm.ini.sira];
    const Z = { bas: [by || hd, 'bas'], son: [by || hd, 'son'], buson: [cur, 'son'], hbas: [hd, 'bas'], hson: [hd, 'son'] }[bit];
    if (Z && Z[0]) E.krBit = { tip: Z[1], ad: Z[0].ad, n: Z[1] === 'son' && bit !== 'buson' && cur === Z[0] ? 2 : 1 };
  }
  etkiKurH(h, E); if (h.k) hesaplaK(h.k); if (typeof ES !== 'undefined') ES.cizBekle = true; return true;
}
function yanSil(h, e) { const o = yanO(h); if (!o) return; o.etkiler = (o.etkiler || []).filter(z => z !== e); if (h.k) hesaplaK(h.k); else etkiYaratikIsle(h.x); }
/* oyuncu: yan etkiyi hedeflere gönder (DM yazar). Oturum yoksa yalnızca not düşülür */
function yanVer(c, hedef, ad, v) {
  const L = (hedef || []).filter(Boolean); if (!L.length || !YAN[ad]) return false; if (KR_DM) { L.forEach(a => { const h = hedefAdla(a); if (h) yanKur(h, ad, v); }); return true; }
  if (typeof ES === 'undefined' || ES.durum !== 'acik' || !ES.conn) return false;
  esGonder(ES.conn, Object.assign({ t: 'etkiVer', tur: 'yan', ad, hedef: L }, v ? { n: v.n || 0, kons: !!v.kons, bit: v.bit || '' } : {})); return true;
}

/* ======================= itme ve çekme: jetonu haritada kaydır ======================= */
/* ft > 0 iter, ft < 0 çeker; duvarda ve kenarda durur. Kaç ft kaydığını döndürür, harita yoksa null */
function yanIt(h, kimAd, ft) {
  if (!KR_DM || !h || !dmHaritali()) return null; const H = hrDm(), J = hrDmJetonlar(), a = J.find(j => j.ad === kimAd), b = J.find(j => j.ad === h.ad); if (!a || !b || a === b) return null;
  const ox = (a.x + ((a.boy || 1) - 1) / 2) - (b.x + ((b.boy || 1) - 1) / 2), oy = (a.y + ((a.boy || 1) - 1) / 2) - (b.y + ((b.boy || 1) - 1) / 2), en = Math.max(Math.abs(ox), Math.abs(oy)) || 1;
  const yon = ft > 0 ? -1 : 1, dx = ox / en * yon, dy = oy / en * yon, n = Math.round(Math.abs(ft) / 5); let son = [b.x, b.y], gitti = 0;
  for (let i = 1; i <= n; i++) {
    const p = [Math.round(b.x + dx * i), Math.round(b.y + dy * i)]; if (p[0] < 0 || p[1] < 0) break;
    if (typeof dvYolEngel === 'function' && dvYolEngel(H, son, p, b.boy || 1)) break;
    if (J.some(j => j !== b && !j.dustu && !j.bekle && mzMesafe(Object.assign({}, b, { x: p[0], y: p[1] }), j) === 0)) break;
    son = p; gitti = i;
  }
  if (gitti) { H.konum[b.ad] = son; dmKaydet(); hrDmYenile(); } return gitti * 5;
}
/* oyuncu: hedefi it / çek */
function yanItGonder(hedef, ft, ad) { if (typeof ES !== 'undefined' && ES.durum === 'acik' && ES.conn && hedef.length) esGonder(ES.conn, { t: 'etkiVer', tur: 'yanIt', hedef, ft, ad: ad || '' }); }

/* ======================= avantaj ve dezavantaj ======================= */
const YAN_ACIK = 'Açık verdi'; // oyuncunun savaş listesindeki etiket: "Açık verdi", "Açık verdi: Ali", "Açık verdi, Ali hariç"
const yanEtiket = e => { const T = YAN[e.ad].hedefAv; return !T ? '' : T.kim === 'yapan' ? `${YAN_ACIK}: ${e.kimden}` : T.kim === 'baska' ? `${YAN_ACIK}, ${e.kimden} hariç` : YAN_ACIK; };
const yanUyar = (T, kimden, vuran) => !!T && (T.kim === 'yapan' ? kimden === vuran : T.kim === 'baska' ? kimden !== vuran : true);
let YAN_SON = null; // DM: çözülen son yaratık saldırısının hedefi
{ const _sd = saldiriDurumModu; saldiriDurumModu = function (a, b, yakin, ie, hedefAd) {
  const r = _sd.apply(this, arguments), h = KR_DM && hedefAd ? hedefAdla(hedefAd) : null;
  if (ie) { YAN_SON = h ? { h, kim: ie.ad } : null; yanL(ie).forEach(e => { const T = YAN[e.ad]; if (T.atDez) r.dez.push(e.ad); if (T.atAv) r.av.push(e.ad); if (T.atDezBaska && hedefAd && hedefAd !== e.kimden) r.dez.push(e.ad); }); }
  if (h) yanL(yanO(h)).forEach(e => { const T = YAN[e.ad]; if (yanUyar(T.hedefAv, e.kimden, ie ? ie.ad : '')) r.av.push(`hedef: ${e.ad}`); });
  else if (!KR_DM) {
    const c = tpBaglam(), ben = (typeof YJ !== 'undefined' && YJ.atis) || (c && (c.ch.ad || 'Ben'));
    (b || []).forEach(d => { const s = String(d); if (!s.startsWith(YAN_ACIK)) return; const y = s.slice(YAN_ACIK.length); if (!y || (y.startsWith(': ') ? y.slice(2) === ben : y.startsWith(', ') && y.slice(2, -6) !== ben)) r.av.push('hedef açık verdi'); });
  }
  /* görünmezlikten yararlanamayan hedef */
  if ((b || []).includes('Görünmez') && ((b || []).includes('Görünür kılındı') || (h && yanL(yanO(h)).some(e => YAN[e.ad].gorunur)))) r.dez = r.dez.filter(n => n !== 'hedef görünmez');
  if (ie && yanL(ie).some(e => YAN[e.ad].gorunur)) r.av = r.av.filter(n => n !== 'saldıran görünmez');
  return r;
}; }
{ const _de = durumEtkisi; durumEtkisi = function (dz, tur, yet) {
  const r = _de.apply(this, arguments), y = BECERILER[yet] ? BECERILER[yet].y : yet;
  yanL(dz).forEach(e => {
    const T = YAN[e.ad], uy = v => v && (!v.yet || v.yet === y);
    if (tur === 'saldiri') { if (T.atDez) r.dez.push(e.ad); if (T.atAv) r.av.push(e.ad); if (T.atDezBaska && !KR_DM && OZ.hedefler.length && !OZ.hedefler.includes(e.kimden)) r.dez.push(e.ad); }
    if (tur === 'kontrol') { if (T.konDez && uy(T.konDez)) r.dez.push(e.ad); if (T.konAv) r.av.push(e.ad); }
    if (tur === 'kurtarma') { if (uy(T.kurDez)) r.dez.push(e.ad); if (uy(T.kurAv)) r.av.push(e.ad); }
  }); return r;
}; }
/* tek kullanımlıkları harca: olay 'sald' | 'kon' | 'kur' ; yet: kurtarmanın yeteneği */
function yanHarca(o, olay, yet) {
  const B = yanL(o).filter(e => { const T = YAN[e.ad], uy = v => v && v.ilk && (!v.yet || v.yet === yet); return olay === 'sald' ? T.atDez === 'ilk' || T.atAv === 'ilk' : olay === 'kon' ? T.konAv === 'ilk' : uy(T.kurDez) || uy(T.kurAv) || T.kurZar; });
  if (B.length) o.etkiler = o.etkiler.filter(e => !B.includes(e)); return B;
}
/* sıradaki kurtarmaya eklenen / düşen zar */
function yanKurZar(o) { let n = 0, d = ''; yanL(o).forEach(e => { const Z = YAN[e.ad].kurZar; if (!Z) return; const r = ozIfade(Z.zar); n += Z.eksi ? -r.toplam : r.toplam; d += ` ${Z.eksi ? '−' : '+'}${e.ad} ${r.detay}`; }); return d ? { n, d } : null; }

/* ======================= hız, tepki, iyileşme, en yüksek CP ======================= */
{ const _tp = krTepkiYok; krTepkiYok = function (c) { return _tp.apply(this, arguments) || (yanL((c && c.ch && c.ch.oyun) || {}).find(e => YAN[e.ad].tepkiYok) || {}).ad || ''; }; }
/* DM: bu ad tepki kullanamaz mı */
function yanTepkisiz(ad) { const h = KR_DM && hedefAdla(ad), o = h && yanO(h); if (!o) return ''; return (yanL(o).find(e => YAN[e.ad].tepkiYok) || (o.etkiler || []).find(e => e.etki && ['Slow', 'Confusion', 'Staggering Smite', HASTE_SON].includes(e.ad)) || {}).ad || ''; }
const yanSifaYok = o => (yanL(o).find(e => YAN[e.ad].sifaYok) || {}).ad || '';
{ const _h = hesapla; hesapla = function (ch) {
  const s = _h.apply(this, arguments), o = ch && ch.oyun; if (!s || !o) return s;
  const az = Math.max(0, +o.azamiEksi || 0); if (az) { s.hp = Math.max(1, s.hp - az); s.azamiEksi = az; if (typeof o.hp === 'number') o.hp = Math.min(o.hp, s.hp); }
  if (s.hiz < 0) s.hiz = 0;
  if (yanSifaYok(o) && typeof o.hp === 'number') { if (typeof o.yanHp === 'number' && o.hp > o.yanHp && !o.form) o.hp = o.yanHp; o.yanHp = o.hp; } else delete o.yanHp;
  ikinciElSatir(ch, s); return s;
}; }
/* DM: en yüksek CP'yi düşür (Can Emme, Harm…); uzun dinlenmede döner */
function azamiDus(h, n) { n = Math.floor(n); if (!h || !(n > 0)) return; if (h.k) { const o = h.k.ch.oyun = h.k.ch.oyun || {}; o.azamiEksi = (+o.azamiEksi || 0) + n; hesaplaK(h.k); } else if (h.x && h.x.maxhp != null) { h.x.maxhp = Math.max(1, h.x.maxhp - n); if (h.x.hp != null) h.x.hp = Math.min(h.x.hp, h.x.maxhp); } }
{ const _ky = kaynakYenile; kaynakYenile = function (ch, s, tur) { if (tur === 'uzun' && ch.oyun) delete ch.oyun.azamiEksi; const r = _ky.apply(this, arguments); if (ch.oyun) { delete ch.oyun.yanHp; ch.oyun.etkiler = (ch.oyun.etkiler || []).filter(e => !(YAN[e.ad] && YAN[e.ad].bit)); } return r; }; }

/* ======================= ikinci silah ======================= */
/* iki hafif silah (2014 Çift Silahlı: tek elli iki yakın silah) kuşanılıysa bonus eylemle ikinci el saldırısı satırı */
function ikinciElSatir(ch, s) {
  if (!Array.isArray(s.saldirilar) || s.saldirilar.some(a => a.ikinciEl) || ch.kalkan) return;
  const W = [...new Set(ch.silahlar || [])].map(id => SILAHLAR.find(w => w.id === id)).filter(Boolean), cift = tpHunerVar(s, 'dual wielder');
  const say = w => { const x = ozEkipmanSatirlari(ch).map(satirAdet).filter(z => trKucuk(z.ad) === trKucuk(w.ad)).reduce((n, z) => n + z.adet, 0); return Math.max(1, x); };
  const hafif = w => w.ozl.includes('light') && (s.k24 || w.tur === 'melee'), tekEl = w => w.tur === 'melee' && !w.ozl.includes('two-handed');
  const L = s.k24 ? W.filter(hafif) : W.filter(cift ? tekEl : hafif), top = L.reduce((n, w) => n + say(w), 0); if (!L.length) return;
  const ikinci = s.k24 && cift ? W.filter(w => hafif(w) || tekEl(w)) : L; if (top < 2 && ikinci.length < 2) return;
  const stil = [s.stil, s.stil2, s.stil3].includes(SAVAS_STILLERI.twf);
  ikinci.forEach(w => {
    const a = s.saldirilar.find(z => z.en === w.id && !/\((bonus|iki elle)\)/.test(z.ad)); if (!a || (ikinci.length < 2 && say(w) < 2)) return;
    const mod = s.mod[a.finesse ? (s.mod.DEX >= s.mod.STR ? 'DEX' : 'STR') : w.tur === 'ranged' ? 'DEX' : 'STR'], m = /^(\d*d\d+|\d+)([+-]\d+)?(.*)$/.exec(String(a.hasar).replace(/−/g, '-')); if (!m) return;
    const b = (+m[2] || 0) - (stil ? 0 : Math.max(0, mod)) - (/Düello \+2/.test(a.not || '') ? 2 : 0), hasar = `${m[1]}${b ? (b > 0 ? '+' : '') + b : ''}${m[3]}`, nick = a.ustalik === 'nick' || (s.k24 && w.ozl.includes('light') && s.saldirilar.some(z => z.ustalik === 'nick'));
    s.saldirilar.push(Object.assign({}, a, { ad: `${a.ad}: ikinci el ${nick ? '(Çentik)' : '(bonus)'}`, hasar, firlat: null, ikinciEl: true, not: `ikinci el saldırısı${stil ? ' · İki Silahla Dövüş' : mod > 0 ? ' · hasara yetenek eklenmez' : ''}${nick ? ' · Saldırı eyleminin içinde, turda bir kez' : ' · bonus eylem'}` }));
  });
}

/* ======================= isabetten sonra ======================= */
/* YAN_ISABET: oyuncunun saldırısı çözülünce çağrılır. f(c, s, R) ; R = { gid, g, b, a: saldırı satırı, ad, sald, vur: [isabet alan adlar], iska: [], kritik, tur: hasar türü }
   Döndürdüğü düğmeler [{ yazi, is: c => … }] kaydın altında çıkar; boş dizi / undefined olabilir */
const YAN_ISABET = [];
const yanSatir = (s, ad) => (s.saldirilar || []).filter(a => String(ad || '').endsWith(a.ad)).sort((p, q) => q.ad.length - p.ad.length)[0] || null;
const yanTurHak = (c, id) => { const E = ekoAl(c); E.yan = E.yan || {}; if (E.yan[id]) return false; E.yan[id] = 1; return true; };
const yanTurVar = (c, id) => !((ekoAl(c).yan || {})[id]);
{ const _es = ekoSifirla; ekoSifirla = function (c) { const r = _es.apply(this, arguments); if (c) { const E = ekoAl(c); delete E.yan; delete E.hazir; OZ.siper = 0; } return r; }; }
if (!KR_DM) {
  const _ii = ozIsabetIsle; ozIsabetIsle = function (gid, L) {
    const g0 = OZ.gecmis.find(x => x.gid === gid), r = _ii.apply(this, arguments), g = OZ.gecmis.find(x => x.gid === gid), c = tpBaglam();
    if (!g || !g0 || !c || !Array.isArray(L) || !L.length || L.every(s => s.kurtarma) || !g.saldiri || (typeof YJ !== 'undefined' && YJ.atis)) return r;
    const vur = L.filter(s => s.vurdu && !s.kurtarma).map(s => s.ad), iska = L.filter(s => !s.vurdu && !s.kurtarma).map(s => s.ad), once = g.yanIslendi || []; g.yanIslendi = vur;
    const yeni = vur.filter(a => !once.includes(a)); if (g.yanIslendi && once.length && !yeni.length) return r;
    const s = hesapla(c.ch), b = OZ.bekleyen[gid] || {}, ad = b.ad || String(g.ad || '').replace(/ → .*$/, ''), a = yanSatir(s, ad), R = { gid, g, b, a, ad, sald: b.sald || g.saldiri.sald || '', vur, iska, kritik: L.some(z => z.kritik), tur: String(b.hasar || '').replace(/^\s*\d*(?:d\d+)?(?:\s*[+\-−]\s*\d+(?:d\d+)?)*\s*/, '') }, D = [];
    YAN_ISABET.forEach(f => { try { const x = f(c, s, R); if (Array.isArray(x)) D.push(...x.filter(Boolean)); } catch (e) { console.warn(e); } });
    if (D.length) yanDugme(g, D); return r;
  };
}
/* kaydın altına düğmeler; D = [{ yazi, is }] ; is false döndürmezse düğme kalkar */
function yanDugme(g, D) {
  const id = 'yan' + (++OZ.sayac); OZ.yanD = OZ.yanD || {}; OZ.yanD[id] = D;
  g.detay = (g.detay || '') + `<br><span class="zp-ekler">${D.map((d, i) => `<button type="button" class="zp-at" data-yan-d="${id}:${i}" title="${esc(d.not || '')}">${esc(d.yazi)}</button>`).join(' ')}</span><!--yn-->`; ozPanel();
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-yan-d]'); if (!b) return; e.stopPropagation(); const [id, i] = b.dataset.yanD.split(':'), D = ((OZ.yanD || {})[id] || [])[i], c = tpBaglam(); if (!D || D.bitti || !c) return;
  if (D.is(c) === false) return; D.bitti = true; const im = `data-yan-d="${id}:${i}"`;
  OZ.gecmis.forEach(g => { if (g.detay && g.detay.includes(im)) g.detay = g.detay.replace(new RegExp(`<button type="button" class="zp-at" ${im}[^]*?</button>`), '<small>✓</small>'); }); c.kaydet(); ozPanel();
}, true);
const yanModu = (s, a) => { if (!a) return Math.max(s.mod.STR, s.mod.DEX); if (a.modYet) return s.mod[a.modYet]; if (a.finesse || a.en === 'Psychic Blade') return Math.max(s.mod.STR, s.mod.DEX); return a.tip === 'ranged' ? s.mod.DEX : s.mod.STR; };

/* silah ustalıkları (5.5) */
function yanUstalikYap(c, s, R, u) {
  const a = R.a, m = yanModu(s, a), dc = 8 + s.pb + m, D = [];
  if (R.vur.length) {
    if (u === 'sap') { yanVer(c, R.vur, 'Sersemletme'); R.g.detay += '<br><small>✨ Sersemletme: sıradaki saldırısı dezavantajlı</small>'; }
    if (u === 'slow') { yanVer(c, R.vur, 'Yavaşlatma'); R.g.detay += '<br><small>✨ Yavaşlatma: hızı −10 ft</small>'; }
    if (u === 'vex') { yanVer(c, R.vur, 'Kışkırtılmış'); R.g.detay += '<br><small>✨ Kışkırtma: ona yapacağın sıradaki saldırı avantajlı</small>'; }
    if (u === 'push') D.push({ yazi: '💨 İtme: 10 ft it', not: 'Büyük ya da daha küçük hedef', is: c2 => { yanItGonder(R.vur, 10, 'İtme ustalığı'); ozEkle({ ad: `💨 İtme → ${R.vur.join(', ')}`, toplam: '10 ft', detay: 'Büyük ya da daha küçükse 10 ft uzağa itilir.' }); } });
    if (u === 'topple') D.push({ yazi: `🦵 Devirme (KZ ${dc} DAY)`, is: c2 => { krGiris(c2, { ad: '🦵 Devirme', hdf: R.vur, yet: 'CON', kz: dc, durumlar: ['Yerde'], buyu: 'Devirme' }); } });
    if (u === 'cleave' && yanTurVar(c, 'yarma')) D.push({ yazi: '🪓 Yarma: yanındakine de saldır', not: '5 ft yakınındaki ikinci hedefi seç, sonra bas. Turda bir kez', is: c2 => {
      const L = OZ.hedefler.filter(z => !R.vur.includes(z)).slice(0, 1); if (!L.length && OZ.hedefBilgi && OZ.hedefBilgi().length) { alert('Önce ilk hedefin 5 ft yakınındaki ikinci yaratığı hedef seç.'); return false; }
      if (!yanTurHak(c2, 'yarma')) return true; yanEkSaldiri(c2, a, { ad: a.ad + ' (Yarma)', modsuz: true, hedef: L }); } });
  } else if (u === 'graze' && R.iska.length && m > 0) krGiris(c, { ad: '✨ Sıyırma', hdf: R.iska, zar: `${m} ${R.tur || (/ ([^ ].*)$/.exec(a.hasar) || [])[1] || ''}`, not: 'Iskalasan da yetenek değiştiricin kadar hasar.' });
  return D;
}
YAN_ISABET.push((c, s, R) => {
  if (!s.k24 || !R.a || R.sald === 'buyu') return; const u = R.a.ustalik || (R.a.en === 'Psychic Blade' ? 'vex' : ''); if (!u) return;
  const D = yanUstalikYap(c, s, R, u);
  /* Taktik Usta (savaşçı 9): ustalığın yerine itme, sersemletme ya da yavaşlatma */
  if (R.vur.length && TP_SV(s, 'fighter') >= 9) ['push', 'sap', 'slow'].filter(x => x !== u).forEach(x => D.push({ yazi: `⚔ Taktik Usta: ${USTALIK[x].ad}`, not: `${USTALIK[u].ad} yerine`, is: c2 => { const D2 = yanUstalikYap(c2, hesapla(c2.ch), R, x); D2.forEach(d => d.is(c2)); } }));
  return D;
});
/* eylem harcamayan ek saldırı: a satırıyla; modsuz: hasara pozitif yetenek eklenmez */
function yanEkSaldiri(c, a, v) {
  v = v || {}; const s = hesapla(c.ch), el = document.createElement('span'), m = /^(\d*d\d+|\d+)([+-]\d+)?(.*)$/.exec(String(a.hasar).replace(/−/g, '-')); let hasar = a.hasar;
  if (v.modsuz && m) { const b = (+m[2] || 0) - Math.max(0, yanModu(s, a)); hasar = `${m[1]}${b ? (b > 0 ? '+' : '') + b : ''}${m[3]}`; }
  Object.assign(el.dataset, { r: String(a.atak), rAd: v.ad || a.ad, rTur: 'saldiri', rSald: a.tip, rHasar: v.hasar || hasar }); if (a.finesse) el.dataset.rFinesse = '';
  const once = OZ.hedefler, sus = OZ._ekoSus; if (v.hedef && v.hedef.length) OZ.hedefler = v.hedef.slice(); OZ._ekoSus = true; try { ozAt(el); } finally { OZ.hedefler = once; OZ._ekoSus = sus; }
}

/* ======================= siper ======================= */
/* oyuncu: OZ.siper 0 | 2 | 5 ; hedef değişince sıfırlanır */
if (!KR_DM) {
  const siper = () => { const k = OZ.hedefler.join('|'); if (OZ.siperH !== k) { OZ.siper = 0; OZ.siperH = k; } return +OZ.siper || 0; };
  { const _ep = ozEkPanelHTML; ozEkPanelHTML = function (c) {
    const h = _ep.apply(this, arguments); if (!OZ.hedefler.length) return h; const n = siper();
    return h + `<div class="zp-siper">${[[0, 'Siper yok'], [2, '½ siper'], [5, '¾ siper']].map(([v, t]) => `<button type="button" class="zp-chip${n === v ? ' aktif' : ''}" data-siper="${v}" title="${v ? `Hedefin ZS'sine ve ÇEV kurtarmasına +${v}` : 'Hedef açıkta'}">${v ? '🧱 ' : ''}${t}</button>`).join('')}</div>`;
  }; }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-siper]'); if (!b || b.dataset.dm) return; e.stopPropagation(); siper(); OZ.siper = +b.dataset.siper; ozPanel(); }, true);
  { const _oe = ozEkle; ozEkle = function (g) {
    const n = g && (g.saldiri || (g.kurtarma && g.kurtarma.yet === 'DEX')) ? siper() : 0, c = n && tpBaglam();
    if (c) {
      const s = hesapla(c.ch), silah = g.saldiri && g.saldiri.sald !== 'buyu', yok = g.saldiri && (silah ? tpHunerVar(s, 'sharpshooter') && g.saldiri.sald === 'ranged' : tpHunerVar(s, 'spell sniper') || (n === 2 && (c.ch.esyalar || []).some(x => /savaş büyücüsü değneği|war mage/i.test(String((x && (x.ad || x.id)) || x)))));
      if (g.saldiri && !yok && !g.saldiri.siper) { g.saldiri.siper = n; g.detay = (g.detay || '') + ` <small>🧱 siper: hedefin ZS'si +${n}</small>`; }
      else if (g.saldiri && yok) g.detay = (g.detay || '') + ' <small>🧱 siper yok sayıldı</small>';
      else if (g.kurtarma && !g.kurtarma.siper && !/^(Sacred Flame)$/.test(g.kurtarma.buyu || '')) { g.kurtarma.siper = n; g.kurtarma.kz -= n; g.detay = (g.detay || '') + ` <small>🧱 siper: ÇEV kurtarması +${n}</small>`; }
    } return _oe.apply(this, arguments);
  }; }
}

/* ======================= yakala, it, kurtul, yardım, hazırlan ======================= */
if (typeof SV_EYLEM !== 'undefined') SV_EYLEM.push(
  ['yakala', '🤼', 'Yakala', 'Yakala (Grapple): Saldırı eyleminin bir saldırısı yerine; tutarsan hedefin hızı 0 olur'],
  ['it', '💨', 'İt / devir', 'İt (Shove): Saldırı eyleminin bir saldırısı yerine; hedefi 5 ft it ya da yere düşür'],
  ['hazirla', '⏳', 'Hazırlan', 'Hazırlan (Ready): eylemini bir tetiğe sakla; tetik olunca sıra sende değilken tepkinle yaparsın']);
const yanGures = s => Math.max(((s.beceri || {}).athletics || {}).bonus || 0, 0);
function yanTutKZ(s) { const monk = TP_SV(s, 'monk') > 0; return 8 + s.pb + (monk ? Math.max(s.mod.STR, s.mod.DEX) : s.mod.STR); }
if (!KR_DM && typeof svEylemTik === 'function') {
  const _sv = svEylemTik; svEylemTik = function (id) {
    const c = tpBaglam(); if (!c || !['yakala', 'it', 'hazirla', 'yardim'].includes(id)) return _sv.apply(this, arguments); const s = hesapla(c.ch);
    if (id === 'yardim') {
      const g0 = OZ.gecmis[0]; if (typeof ES === 'undefined' || ES.durum !== 'acik') return _sv.apply(this, arguments);
      tpKisiSec({ baslik: '🤝 Kime yardım ediyorsun?', aciklama: 'Sıradaki saldırısı ya da kontrolü avantajlı olur (sıradaki turuna kadar). Saldırı için hedefin 5 ft yakınında olman gerekir.', benDahil: false, disi: true, max: 1 }, sec => { _sv.call(this, id); if (OZ.gecmis[0] !== g0 && sec[0]) yanVer(c, sec.slice(0, 1), 'Yardım'); }); return undefined;
    }
    if (id === 'hazirla') { const r = _sv.apply(this, arguments), g = OZ.gecmis[0]; if (g && /Hazırlan/.test(g.ad)) { ekoAl(c).hazir = 1; ekoKaydet(c); g.detay += ' <small>· Büyü hazırladıysan yuvası şimdi harcanır ve konsantrasyon ister.</small>'; ozPanel(); } return r; }
    if (OZ.hedefler.length !== 1 && OZ.hedefBilgi && OZ.hedefBilgi().length) { alert('Önce tek bir hedef seç.'); return undefined; }
    const it = id === 'it', yere = it && confirm('Yere mi düşürüyorsun?\n\nTamam: yere düşür. İptal: 5 ft it.'); const iz = ekoIzin(c, 'saldiri', it ? 'itme' : 'yakalama'); if (!iz) return undefined; if (iz !== 'bonus') ekoSaldiri(c);
    const ad = it ? (yere ? '💨 Yere düşürme' : '💨 İtme') : '🤼 Yakalama', hdf = OZ.hedefler.slice(0, 1);
    if (s.k24) { const kz = yanTutKZ(s); krGiris(c, { ad, hdf, yet: 'STR', kz, durumlar: it ? (yere ? ['Yerde'] : []) : ['Yakalanmış'], buyu: it ? (yere ? 'Yere düşürme' : 'İtme') : 'Yakalama', not: 'Hedef GÜÇ ya da ÇEV kurtarmasından iyi olanını atar; senden en çok bir boy büyük olabilir.' }); }
    else { const zm = kontrolModu(c, 'athletics'), d = ozD20(yanGures(s), zm.mod, 'kontrol'); ozEkle({ ad: ad + (hdf.length ? ' → ' + hdf[0] : ''), toplam: d.toplam, sinif: d.nat === 20 ? 'nat20' : d.nat === 1 ? 'nat1' : '', detay: esc(`${d.detay}${zm.not} Atletizm · hedef Atletizm ya da Akrobasi ile karşı koyar`) }); if (hdf.length && ES.conn) esGonder(ES.conn, { t: 'etkiVer', tur: 'gures', ne: it ? (yere ? 'yere' : 'it') : 'yakala', toplam: d.toplam, hedef: hdf }); }
    return undefined;
  };
  /* yakalanmışken kurtulma */
  { const _ep = ekoPanelHTML; ekoPanelHTML = function () { const h = _ep.apply(this, arguments), c = tpBaglam(); return c && ozDurumlar(c.ch).durumlar.includes('Yakalanmış') ? h.replace(/<button type="button" class="eko-mini" data-eko="atil"/, '<button type="button" class="eko-mini" data-yan-kurtul title="Eylemle Atletizm ya da Akrobasi: tutarsa yakalanmadan kurtulursun">🤼 Kurtul</button>$&') : h; }; }
  document.addEventListener('click', e => {
    if (!(e.target.closest && e.target.closest('[data-yan-kurtul]'))) return; e.stopPropagation(); const c = tpBaglam(); if (!c || !ekoIzin(c, 'e', 'kurtulma')) return; const s = hesapla(c.ch), B = ['athletics', 'acrobatics'].map(k => [k, ((s.beceri || {})[k] || {}).bonus || 0]).sort((a, b) => b[1] - a[1])[0], zm = kontrolModu(c, B[0]);
    ekoHarca(c, 'e', 'Kurtulma'); const d = ozD20(B[1], zm.mod, 'kontrol'), o = c.ch.oyun || {}, on = typeof ES !== 'undefined' && ES.durum === 'acik' && ES.conn;
    ozEkle({ ad: '🤼 Yakalanmadan kurtulma', toplam: d.toplam, detay: esc(`${d.detay}${zm.not} ${BECERILER[B[0]].ad}${o.yakKz ? ' · KZ ' + o.yakKz : ''}${on ? ' — DM karşılaştırıyor…' : ''}`) });
    if (on) esGonder(ES.conn, { t: 'etkiVer', tur: 'gures', ne: 'kurtul', toplam: d.toplam, hedef: [] });
  }, true);
  /* Hazırlanma: sırası dışında yapılan ilk iş tepkiyi harcar */
  { const _iz = ekoIzin; ekoIzin = function (c, tur, ne) {
    const E = c && ekoAl(c); if (!E || !E.hazir || tur === 't' || !ekoZorunlu() || ekoSiram(c)) return _iz.apply(this, arguments);
    if (!_iz.call(this, c, 't', 'hazırlanan eylem')) return false; if (!confirm(`Hazırladığın eylemi tepkinle mi yapıyorsun?${ne ? ` (${ne})` : ''}`)) return false;
    delete E.hazir; E.t = (E.t || 0) + 1; E.son = 'Hazırlanan eylem'; ekoKaydet(c); return tur === 'saldiri' ? 'bonus' : true;
  }; }
}

/* ---- ikinci el, doldurma, tek kullanımlık etkilerin harcanması */
if (!KR_DM) {
  { const _oa = ozAt; ozAt = function (el) {
    let d = (el && el.dataset) || {}; const c = tpBaglam(); if (!c || d.rTur !== 'saldiri' || OZ._ekoSus || d.r === undefined || d.r === '') return _oa.apply(this, arguments);
    const s = hesapla(c.ch), E = ekoAl(c), a = yanSatir(s, d.rAd), eylemYok = !(E.sk > 0) && !(E.serbest > 0) && (E.e || 0) >= (E.eMax || 1);
    /* eylem bitince hafif silahla saldırı: ikinci el satırına döner */
    if (a && !a.ikinciEl && eylemYok && ekoZorunlu() && ekoSiram(c)) { const i = s.saldirilar.find(z => z.ikinciEl && z.en === a.en); if (i && ((E.b || 0) < 1 || (/Çentik/.test(i.ad) && yanTurVar(c, 'nick')))) { const n = document.createElement('span'); Object.assign(n.dataset, d, { r: String(i.atak), rAd: i.ad, rHasar: i.hasar }); el = n; d = n.dataset; } }
    if (/ikinci el \(Çentik\)/.test(d.rAd || '')) {
      if (!ekoIzinSira(c)) return undefined; if (!yanTurHak(c, 'nick')) { alert('Çentik ek saldırısı bu tur kullanıldı.'); return undefined; } if (!(E.e > 0) && ekoZorunlu()) { delete E.yan.nick; ekoUyar('🗡 Çentik ek saldırısı Saldırı eyleminin parçasıdır: önce hafif silahınla saldır.'); return undefined; }
      const sus = OZ._ekoSus; OZ._ekoSus = true; try { return _oa.call(this, el); } finally { OZ._ekoSus = sus; }
    }
    /* doldurma: eylem başına tek atış */
    const w = a && SILAHLAR.find(z => z.id === a.en); if (w && (w.ozl || []).some(z => /^loading/.test(z)) && !tpHunerVar(s, 'crossbow expert') && ekoZorunlu()) { E.yan = E.yan || {}; const k = `dol${E.e || 0}`; if (E.sk > 0 && E.yan[k]) { ekoUyar(`🏹 ${w.ad} doldurmalı: bir eylemde tek atış yapılır.`); return undefined; } setTimeout(() => { const E2 = ekoAl(c); E2.yan = E2.yan || {}; E2.yan[`dol${E2.e || 0}`] = 1; }, 0); }
    return _oa.call(this, el);
  }; }
  window.ekoIzinSira = c => !ekoZorunlu() || ekoSiram(c) || ekoUyar('⏳ Sıra sende değil.');
  { const _gt = gorunmezTetik; gorunmezTetik = function (c) {
    const r = _gt.apply(this, arguments), g = OZ.gecmis[0] || {}; if (g.saldiri && !(typeof YJ !== 'undefined' && YJ.atis) && yanHarca(koOyun(c.ch), 'sald').length) { hesapla(c.ch); c.kaydet(); } return r;
  }; }
  { const _d20 = ozD20; ozD20 = function (bonus, mod, tur) {
    const B = OZ._krBec, d = _d20.apply(this, arguments), c = OZ.baglam && OZ.baglam(); if (!c || (tur !== 'kontrol' && tur !== 'kurtarma') || (typeof YJ !== 'undefined' && YJ.atis) || (OZ._zirhAt && OZ._zirhAt.ad === 'Ölüm kurtarması')) return d; const o = koOyun(c.ch); if (!yanL(o).length) return d;
    if (tur === 'kurtarma') { const z = yanKurZar(o); if (z) { d.toplam += z.n; d.detay += z.d; } }
    if (yanHarca(o, tur === 'kurtarma' ? 'kur' : 'kon', (B && B.y) || '').length) setTimeout(() => { hesapla(c.ch); c.kaydet(); c.yenile(); }, 0); return d;
  }; }
}

/* ======================= DM masası ======================= */
if (KR_DM) {
  const yaz = (kim, ne, detay, toplam) => kayitEkle({ kim, ne, detay: detay || '', toplam: toplam ?? '✨', oyuncu: true });
  const kAdi = h => h.ad;
  /* oyuncuların savaş listesindeki etiketler */
  { const _ig = esIniGorunum; esIniGorunum = function () { const r = _ig.apply(this, arguments); if (r) dm.ini.liste.forEach((x, i) => {
    const k = x.kid && kBul(x.kid), o = (k ? k.ch.oyun : x) || {}, L = yanL(o); if (!r.liste[i] || !L.length) return;
    const ek = [...new Set(L.map(yanEtiket).filter(Boolean).concat(L.some(e => YAN[e.ad].gorunur) ? ['Görünür kılındı'] : []))]; if (ek.length) r.liste[i].durumlar = [...r.liste[i].durumlar, ...ek];
  }); return r; }; }
  /* saldırı çözülünce "ilk saldırı" etkileri harcanır; kimin kime vurduğu (Hareketli hüneri) saklanır */
  const hedefHarca = (h, vuran) => { const o = yanO(h), B = o ? yanL(o).filter(e => { const T = YAN[e.ad].hedefAv; return T && T.ilk && yanUyar(T, e.kimden, vuran); }) : []; if (B.length) { o.etkiler = o.etkiler.filter(e => !B.includes(e)); if (h.k) hesaplaK(h.k); } };
  window.YAN_VURDU = new Map(); // esId → { anah, adlar }
  window.yanVurduMu = (esId, ad) => { const V = YAN_VURDU.get(esId); return !!V && V.anah === `${dm.ini.tur}:${dm.ini.sira}` && V.adlar.has(ad); };
  { const _ih = esIsabetHesapla; esIsabetHesapla = function (hedefler, sd, esId) {
    const n = [2, 5].includes(+(sd || {}).siper) ? +sd.siper : 0, L = _ih.call(this, hedefler, n ? Object.assign({}, sd, { toplam: +sd.toplam - n }) : sd, esId); if (n) L.forEach(s => { s.zs = `${s.zs}+${n} siper`; });
    const k = esId && esDmKarakter(esId), ad = k ? k.ch.ad : ''; if (k) { const a = `${dm.ini.tur}:${dm.ini.sira}`, V = YAN_VURDU.get(esId); if (!V || V.anah !== a) YAN_VURDU.set(esId, { anah: a, adlar: new Set(hedefler) }); else hedefler.forEach(z => V.adlar.add(z)); }
    L.forEach(s => { const h = hedefAdla(s.ad); if (h) hedefHarca(h, ad); }); return L;
  }; }
  { const _es = etkiSaldirdi; etkiSaldirdi = function (x, zararsiz) { const r = _es.apply(this, arguments); if (x && !x.kid && !zararsiz) { if (yanHarca(x, 'sald').length) etkiYaratikIsle(x); if (YAN_SON && YAN_SON.kim === x.ad) hedefHarca(YAN_SON.h, x.ad); YAN_SON = null; } return r; }; }
  /* kurtarmalar */
  { const _ck = canavarKurtarma; canavarKurtarma = function (ie, yet, kz) {
    const r = _ck.apply(this, arguments); if (!ie || !yanL(ie).length) return r; const z = r.oto ? null : yanKurZar(ie); if (z) { r.toplam += z.n; r.basari = r.toplam >= kz; r.detay += z.d; } if (yanHarca(ie, 'kur', yet).length) etkiYaratikIsle(ie); return r;
  }; }
  { const _dk = krDmKurtarma; krDmKurtarma = function (k, yet, kz) {
    const r = _dk.apply(this, arguments), o = koOyun(k.ch); if (!yanL(o).length) return r; const z = r.oto ? null : yanKurZar(o); if (z) { r.toplam += z.n; r.basari = r.toplam >= kz; r.detay += z.d; r.bonus = r.toplam - r.nat; } yanHarca(o, 'kur', yet); return r;
  }; }
  /* yakalama ve itmede hedef GÜÇ ya da ÇEV'den iyisini seçer */
  const GURES = ['Yakalama', 'İtme', 'Yere düşürme'];
  const iyiYet = h => { if (h.k) { const s = hesaplaK(h.k); return s.kurtarma.DEX > s.kurtarma.STR ? 'DEX' : 'STR'; } const y = h.x && h.x.yad ? yaratikBul(h.x.yad) : null; return y && yKurtarma(y, 'DEX') > yKurtarma(y, 'STR') ? 'DEX' : 'STR'; };
  const boyNo = h => { if (h.k) return BOY_SIRA.indexOf(hesaplaK(h.k).boyut || 'Orta'); const y = h.x && h.x.yad ? yaratikBul(h.x.yad) : null; return y ? BOY_SIRA.indexOf(String(y.tur || '').split(' ')[0]) : 2; };
  const cokBuyuk = (kim, h) => { const a = boyNo(kim), b = boyNo(h); return a >= 0 && b > a + 1; };
  { const _ka = esKurtarmaAt; esKurtarmaAt = function (hedefler, yet, kz, yari, dez, koru) {
    const B = ES._kurBaglam || {}; if (!GURES.includes(B.buyu)) return _ka.apply(this, arguments); const kim = hedefAdla(B.kim);
    return hedefler.flatMap(a => { const h = hedefAdla(a); if (h && kim && cokBuyuk(kim, h)) { yaz(h.ad, `${B.buyu}: olmadı`, 'hedef çok büyük', '—'); return [{ ad: a, yet, toplam: 0, basari: true, yari: false, kurtarma: true, vurdu: false, detay: '(çok büyük)', oto: 'çok büyük' }]; } return _ka.call(this, [a], h ? iyiYet(h) : yet, kz, yari, dez, koru); });
  }; }
  const tut = (h, kim, kz) => { if (etkiBagisik(h, 'Yakalanmış')) return yaz(h.ad, 'Yakalanamaz', 'bu duruma bağışık', '🛡'); hedefDurum(h, 'Yakalanmış', true); const o = yanO(h); o.yakalayan = kim; o.yakKz = kz || 0; yaz(h.ad, '🤼 Yakalandı', `${kim} tutuyor: hızı 0; eylemle kurtulabilir${kz ? ` (KZ ${kz})` : ''}`, '🤼'); return true; };
  { const _te = tpKurtarmaEtki; tpKurtarmaEtki = function (buyu, kur, esId, kim, kz) {
    const r = _te.apply(this, arguments); if (!GURES.includes(buyu)) return r;
    kur.forEach(s => { if (s.basari) return; const h = hedefAdla(s.ad); if (!h) return; if (buyu === 'İtme') { const ft = yanIt(h, kim, 5); yaz(h.ad, '💨 5 ft itildi', ft == null ? 'jetonu elle oynatın' : '', '💨'); } else if (buyu === 'Yakalama') { const o = yanO(h); if (h.k) hedefDurum(h, 'Yakalanmış', true); o.yakalayan = kim; o.yakKz = kz; } else if (h.k) hedefDurum(h, 'Yerde', true); }); return r;
  }; }
  const beceriB = (h, b) => { if (h.k) return ((hesaplaK(h.k).beceri || {})[b] || {}).bonus || 0; const y = h.x && h.x.yad ? yaratikBul(h.x.yad) : null, m = y && new RegExp(BECERILER[b].ad + '\\s*([+−-]\\d+)').exec(String(y.beceri || '')); return m ? +m[1].replace('−', '-') : y ? yMod(y.puan[b === 'athletics' ? 0 : 1]) : 0; };
  const beceriAt = h => { const B = ['athletics', 'acrobatics'].map(b => [b, beceriB(h, b)]).sort((a, b) => b[1] - a[1])[0], e = durumEtkisi(h.k ? ozDurumlar(h.k.ch) : { durumlar: h.x.durumlar || [], etkiler: h.x.etkiler || [], yorgunluk: 0, k24: SURUM24.k24 }, 'kontrol', B[0]), m = zarModuBirlestir('normal', e), a = ozZar(20), b = ozZar(20), n = m === 'avantaj' ? Math.max(a, b) : m === 'dezavantaj' ? Math.min(a, b) : a; return { toplam: n + B[1], detay: `d20[${m === 'normal' ? a : a + ',' + b}] ${isaret(B[1])} ${BECERILER[B[0]].ad}` }; };
  window.yanKurtul = function (h, toplam, detay) {
    const o = yanO(h), kim = o.yakalayan ? hedefAdla(o.yakalayan) : null, karsi = o.yakKz ? { toplam: o.yakKz, detay: 'KZ ' + o.yakKz } : kim ? beceriAt(kim) : { toplam: 10, detay: 'KZ 10' }, tamam = toplam > karsi.toplam || (o.yakKz && toplam >= karsi.toplam);
    if (tamam) { hedefDurum(h, 'Yakalanmış', false); delete o.yakalayan; delete o.yakKz; if (h.x) h.x.buyuDurum = (h.x.buyuDurum || []).filter(z => z.d !== 'Yakalanmış'); }
    yaz(h.ad, `🤼 Kurtulma: ${toplam} - ${karsi.toplam} → ${tamam ? 'kurtuldu' : 'kurtulamadı'}`, `${detay || ''} · ${karsi.detay}`, tamam ? '✓' : '✗');
  };
  { const _ev = tpDmEtkiVer; tpDmEtkiVer = function (b, m) {
    if (!['yan', 'yanIt', 'gures'].includes(m.tur)) return _ev.apply(this, arguments); const kay = esDmKarakter(b.esId); if (!kay) return undefined; const kim = kay.ch.ad || 'Oyuncu', L = (Array.isArray(m.hedef) ? m.hedef : []).slice(0, 30).map(a => hedefAdla(String(a))).filter(Boolean); ES.cizBekle = true;
    if (m.tur === 'yan') {
      const ad = String(m.ad || ''); if (!Object.prototype.hasOwnProperty.call(YAN, ad) || YAN[ad].yalnizDm) return undefined;
      const V = L.filter(h => yanKur(h, ad, { kim, esId: b.esId, n: Math.max(0, Math.min(99, Math.floor(+m.n) || 0)), kons: !!m.kons, bit: ['bas', 'son', 'hbas', 'hson', 'buson'].includes(m.bit) ? m.bit : '' })); if (V.length) yaz(kim, `✨ ${ad} → ${V.map(kAdi).join(', ')}`, YAN[ad].yazi({ ad, kimden: kim, n: +m.n || 0 }), '✨'); return undefined;
    }
    if (m.tur === 'yanIt') { const ft = Math.max(-60, Math.min(60, Math.round(+m.ft) || 0)); L.forEach(h => { if (boyNo(h) > 3 && /ustalığı/.test(m.ad || '')) return yaz(h.ad, 'İtilmedi', 'Büyük boydan iri', '—'); const g = yanIt(h, kim, ft); yaz(h.ad, `💨 ${Math.abs(ft)} ft ${ft > 0 ? 'itildi' : 'çekildi'}`, `${String(m.ad || '').slice(0, 40)}${g == null ? ' · jetonu elle oynatın' : g < Math.abs(ft) ? ` · engel: ${g} ft gitti` : ''}`, '💨'); return undefined; }); return undefined; }
    const top = Math.max(-10, Math.min(60, Math.floor(+m.toplam) || 0)), ben = { k: kay, ad: kim }; if (m.ne === 'kurtul') { yanKurtul(ben, top, ''); return undefined; }
    L.slice(0, 1).forEach(h => {
      if (cokBuyuk(ben, h)) { yaz(h.ad, 'Yakalama / itme olmadı', 'hedef çok büyük', '—'); return; } const e = krEtkisiz((h.k ? kDurum(h.k).durumlar : h.x.durumlar) || []), z = e ? { toplam: -99, detay: e + ': karşı koyamaz' } : beceriAt(h), kaz = top > z.toplam;
      yaz(h.ad, `🤼 Karşı koyma: ${e ? '—' : z.toplam} - ${top} → ${kaz ? 'yenildi' : 'direndi'}`, z.detay, kaz ? '✗' : '✓'); if (!kaz) return;
      if (m.ne === 'yakala') tut(h, kim, 0); else if (m.ne === 'yere') { if (!etkiBagisik(h, 'Yerde')) hedefDurum(h, 'Yerde', true); } else { const ft = yanIt(h, kim, 5); yaz(h.ad, '💨 5 ft itildi', ft == null ? 'jetonu elle oynatın' : '', '💨'); }
    }); return undefined;
  }; }
  /* yakalayan etkisiz kalınca ya da hedefi bırakacak kadar uzaklaşınca tutma biter */
  window.yanTutDenetle = function () {
    [...dm.karakterler.map(k => ({ k, ad: k.ch.ad })), ...dm.ini.liste.filter(x => !x.kid).map(x => ({ x, ad: x.ad }))].forEach(h => {
      const o = yanO(h), D = h.k ? (h.k.ch.oyun || {}).durumlar || [] : h.x.durumlar || []; if (!o || !o.yakalayan) return; if (!D.includes('Yakalanmış')) { delete o.yakalayan; delete o.yakKz; return; }
      const y = hedefAdla(o.yakalayan); if (!y || !(y.k || y.x)) return; const n = krEtkisiz((y.k ? kDurum(y.k).durumlar : y.x.durumlar) || []) || (y.x && y.x.hp === 0 ? '0 CP' : ''); if (!n) return;
      hedefDurum(h, 'Yakalanmış', false); yaz(h.ad, '🤼 Yakalanma bitti', `${o.yakalayan}: ${n}`, '✓'); delete o.yakalayan; delete o.yakKz;
    });
  };
  { const _c = ciz; ciz = function () { try { yanTutDenetle(); } catch (e) { console.warn(e); } return _c.apply(this, arguments); }; }
  /* iyileşemez */
  { const _hi = hedefIyiles; hedefIyiles = function (h, n) { const e = n > 0 && h && yanSifaYok(yanO(h)); if (e) { yaz(h.ad, `▼ ${e}: iyileşemedi`, '', '✗'); return undefined; } return _hi.apply(this, arguments); }; }
  { const _yi = etkiYaratikIsle; etkiYaratikIsle = function (x) { const r = _yi.apply(this, arguments); if (x && !x.kid && x.hp != null) { if (yanSifaYok(x)) { if (typeof x.yanHp === 'number' && x.hp > x.yanHp) x.hp = x.yanHp; x.yanHp = x.hp; } else delete x.yanHp; } return r; }; }
  /* etkisiz kalanın konsantrasyonu biter */
  { const _hd = hedefDurum; hedefDurum = function (h, d, ekle) {
    const r = _hd.apply(this, arguments); if (!ekle || !h || !krEtkisiz([d])) return r; const D = h.k ? kDurum(h.k).durumlar : h.x.durumlar || []; if (!D.includes(d)) return r;
    const o = h.k ? h.k.ch.oyun = h.k.ch.oyun || {} : h.x, b = o.kons; if (b) { o.kons = ''; if (h.k) h.k.kons = false; yaz(h.ad, `🧠 ${b}: konsantrasyon bitti`, `${d}`, '✗'); } return r;
  }; }
  { const _bv = buyuDurumVer; buyuDurumVer = function (ie, durumlar) { const V = _bv.apply(this, arguments); if (ie && ie.kons && krEtkisiz(V)) { yaz(ie.ad, `🧠 ${ie.kons}: konsantrasyon bitti`, V.join(', '), '✗'); ie.kons = ''; } return V; }; }

  /* sıradaki yaratığın paneli: siper, yakalanmadan kurtulma */
  { const _hc = hedefCoz; hedefCoz = function (v) { const h = _hc.apply(this, arguments); if (h && dm.ini.siper && dm.ini.siperH === v) h.zs = (parseInt(h.zs) || 0) + dm.ini.siper; return h; }; }
  { const _sp = siradakiPanel; siradakiPanel = function () {
    let r = _sp.apply(this, arguments); const x = dm.ini.liste[dm.ini.sira]; if (!x || x.kid) return r; const n = dm.ini.siperH === dm.ini.sonHedef ? dm.ini.siper || 0 : 0;
    r = r.replace(/(<div class="sp-satir">Hedef: [^]*?<\/select>)/, `$1 <span class="sp-siper" title="Hedefin ZS'sine siper bonusu">🧱 ${[[0, 'yok'], [2, '½'], [5, '¾']].map(([v, t]) => `<button type="button" class="dugme kucuk${n === v ? ' ana' : ''}" data-siper="${v}" data-dm="1" title="${v ? `Hedef siperde: ZS +${v}` : 'Siper yok'}">${t}</button>`).join('')}</span>`);
    if ((x.durumlar || []).includes('Yakalanmış')) r = `<div class="sp-satir"><b>${esc(x.ad)} yakalanmış${x.yakalayan ? ` (${esc(x.yakalayan)})` : ''}.</b> <button type="button" class="dugme kucuk" data-yan-dkurtul>🤼 Kurtulmayı dene</button> <small>eylem harcar</small></div>` + r; return r;
  }; }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-siper][data-dm], [data-yan-dkurtul]'); if (!b) return; e.stopPropagation(); const x = dm.ini.liste[dm.ini.sira]; if (!x) return;
    if (b.dataset.siper !== undefined) { const v = (document.getElementById('sp-hedef') || {}).value || ''; dm.ini.sonHedef = v; dm.ini.siper = +b.dataset.siper; dm.ini.siperH = v; } else { const h = { x, ad: x.ad }, z = beceriAt(h); yanKurtul(h, z.toplam, z.detay); }
    dmKaydet(); ciz();
  }, true);
  { const _il = iniIlerle; iniIlerle = function () { dm.ini.siper = 0; return _il.apply(this, arguments); }; }
}

/* ======================= menzil ve fırsat saldırısı ======================= */
/* DM: jetonun yakın dövüş erimi (ft) */
function yanErim(j) {
  if (!KR_DM || !j) return 5; const h = hedefAdla(j.ad); if (!h) return 5;
  if (h.k) return (hesaplaK(h.k).saldirilar || []).some(a => { const w = SILAHLAR.find(z => z.id === a.en); return w && w.tur === 'melee' && w.ozl.includes('reach'); }) ? 10 : 5;
  const y = h.x && h.x.yad ? yaratikBul(h.x.yad) : null; return Math.max(5, ...((y && y.eylemler) || []).filter(e => e[2] != null && /yakın/i.test(e[1] || '')).map(e => +(/(\d+)\s*ft/.exec(e[1]) || [])[1] || 5));
}
/* DM: bu jeton hareketiyle fırsat saldırısı tetiklemez mi (Uçarak Geçiş; Hareketli hüneriyle saldırdığından uzaklaşma) */
function yanFirsatYok(j, z) {
  const h = hedefAdla(j.ad); if (!h) return false; if (h.k) { const s = hesaplaK(h.k); return tpHunerVar(s, 'mobile') && !s.k24 && yanVurduMu(h.k.ch.esId, z.ad); }
  const y = h.x && h.x.yad ? yaratikBul(h.x.yad) : null; return !!y && (y.ozellikler || []).some(o => /fırsat saldırısı (almaz|tetiklemez)|fırsat saldırısına yol açmaz/i.test(o[1] || ''));
}

/* ======================= süren büyüler: her tur yeniden kullanılan düğmeler ======================= */
/* YAN_SUREN[büyü] = { sure: tur sayısı (konsantrasyonlu büyüde yazılmaz), kural: true|false (yalnız 5.5 / 2014),
     L: (c, s, sv, m) => [{ yazi, eko: 'e' | 'b' | 't' | '' | 'saldiri', not, hedef: true, is: c => … }] } ; m: büyü yeteneği değiştiricisi
   Konsantrasyonlu olanın düğmeleri o.kons sürdükçe, ötekininki sure bitene dek görünür. Yuva seviyesi saklanır. */
const YAN_SUREN = {};
const yanBlok = (s, ad) => (s.tumBuyu || []).find(b => (b.seviyeli || []).concat(b.cantripler || []).some(x => x.ad === ad)) || s.buyu || {};
function yanSurenL(c) {
  const o = koOyun(c.ch), s = hesapla(c.ch), R = [], ekle = (ad, sv) => { const T = YAN_SUREN[ad]; if (!T || (T.kural != null && T.kural !== s.k24)) return; const b = yanBlok(s, ad), L = T.L(c, s, sv, Math.max(0, s.mod[b.yetenek] || 0)) || []; if (L.length) R.push({ ad, sv, L }); };
  if (o.kons && YAN_SUREN[o.kons]) ekle(o.kons, +o.konsSv || (BUYU_BUL[o.kons] || {}).seviye || 0);
  Object.keys(o.suren || {}).forEach(ad => { if (ad !== o.kons) ekle(ad, +o.suren[ad].sv || 0); }); return R;
}
if (!KR_DM) {
  { const _by = ozBuyuYap; ozBuyuYap = function (ad, yol, sv) { const bb = BUYU_BUL[ad] || {}; OZ._yanSv = { ad, sv: ['ritual', 'serbest'].includes(yol) ? bb.seviye || 0 : Math.max(bb.seviye || 0, +sv || 0) }; return _by.apply(this, arguments); }; }
  { const _eb = ekoBuyu; ekoBuyu = function (ad) {
    const c = tpBaglam(), S = OZ._yanSv; if (c && S && S.ad === ad) { const o = c.ch.oyun = c.ch.oyun || {}, T = YAN_SUREN[ad]; if (o.kons === ad) o.konsSv = S.sv; else if (T && T.sure) { o.suren = o.suren || {}; o.suren[ad] = { sv: S.sv, n: T.sure }; } } return _eb.apply(this, arguments);
  }; }
  { const _es = ekoSifirla; ekoSifirla = function (c, yeni) { const r = _es.apply(this, arguments), o = c && yeni && koOyun(c.ch); if (o && o.suren) { Object.keys(o.suren).forEach(ad => { if (--o.suren[ad].n <= 0) delete o.suren[ad]; }); if (!Object.keys(o.suren).length) delete o.suren; } return r; }; }
  { const _ky = kaynakYenile; kaynakYenile = function (ch) { if (ch.oyun) delete ch.oyun.suren; return _ky.apply(this, arguments); }; }
  { const _ep = ozEkPanelHTML; ozEkPanelHTML = function (c) {
    const h = _ep.apply(this, arguments), G = yanSurenL(c); if (!G.length) return h;
    return h + G.map(g => `<div class="zp-suren"><span class="zp-yk-grup">✨ ${esc(g.ad)} sürüyor${g.ad === koOyun(c.ch).kons ? '' : ` <button type="button" class="eko-mini" data-yan-surenbit="${esc(g.ad)}" title="Büyüyü bitir">×</button>`}</span>${g.L.map((x, i) => `<button type="button" class="zp-chip" data-yan-suren="${esc(g.ad)}|${i}" title="${esc(((x.eko && { e: 'Eylem. ', b: 'Bonus eylem. ', t: 'Tepki. ', saldiri: 'Saldırı. ' }[x.eko]) || '') + (x.not || ''))}">${esc(x.yazi)}</button>`).join('')}</div>`).join('');
  }; }
  document.addEventListener('click', e => {
    const q = z => e.target.closest && e.target.closest(z), b = q('[data-yan-suren]'), k = q('[data-yan-surenbit]'), c = (b || k) && tpBaglam(); if (!c) return; e.stopPropagation(); const o = koOyun(c.ch);
    if (k) { if (o.suren) delete o.suren[k.dataset.yanSurenbit]; c.kaydet(); ozPanel(); return; }
    const [ad, i] = b.dataset.yanSuren.split('|'), g = yanSurenL(c).find(x => x.ad === ad), x = g && g.L[+i]; if (!x) return;
    if (x.hedef && !OZ.hedefler.length && OZ.hedefBilgi && OZ.hedefBilgi().length) { alert('Önce hedef seç.'); return; }
    if (x.eko && !ekoIzin(c, x.eko, ad)) return; const g0 = OZ.gecmis[0], sus = OZ._ekoSus; OZ._ekoSus = true; let r; try { r = x.is(c); } finally { OZ._ekoSus = sus; }
    if (r !== false && x.eko && (OZ.gecmis[0] !== g0 || r === true)) { if (x.eko === 'saldiri') ekoSaldiri(c); else ekoHarca(c, x.eko, ad); } c.kaydet(); ozPanel();
  }, true);
}
/* süren büyünün saldırısı: bonus ve hasar verilir */
function yanBuyuSaldiri(c, ad, hasar, v) { const s = hesapla(c.ch), b = yanBlok(s, v && v.buyu || ad), el = document.createElement('span'); Object.assign(el.dataset, { r: String(v && v.atak != null ? v.atak : b.atak || 0), rAd: ad, rTur: 'saldiri', rSald: 'buyu', rHasar: hasar }); ozAt(el); }

/* ======================= hasarla biten / yeniden kurtarma attıran etkiler; kurtarma avantajları ======================= */
/* HASAR_SON[büyü] = { kim: 'herkes' | 'taraf' (yapan ya da dostu vurunca), ne: 'bit' | 'tekrar', av: yeniden atış avantajlı, k24: true|false } */
const HASAR_SON = {};
/* YAN_KURMOD: f(ie, yet, K, av, dez) — yaratığın kurtarmasına avantaj / dezavantaj nedeni ekler. K = { buyu, kim, durumlar, buyuya } */
const YAN_KURMOD = [];
let YAN_KB = null; // o an çözülen kurtarmanın bağlamı
function yanKurMod(ie, yet, buyuya, durumlar, av, dez) { const K = Object.assign({ buyu: '', kim: '' }, YAN_KB || {}, { buyuya: !!buyuya, durumlar: durumlar || (YAN_KB || {}).durumlar || [] }); YAN_KURMOD.forEach(f => { try { f(ie, yet, K, av, dez); } catch (e) { console.warn(e); } }); }
if (KR_DM) {
  { const _ka = esKurtarmaAt; esKurtarmaAt = function () { const once = YAN_KB; YAN_KB = Object.assign({}, ES._kurBaglam || {}); try { return _ka.apply(this, arguments); } finally { YAN_KB = once; } }; }
  const oyuncuMu = ad => { const h = ad && hedefAdla(ad); return h ? !!h.k : null; };
  const isle = (h, vuran) => {
    const uy = (b, kim) => { const T = HASAR_SON[b]; if (!T || (T.k24 != null && T.k24 !== SURUM24.k24)) return null; if (T.kim === 'taraf' && vuran && vuran !== kim) { const a = oyuncuMu(vuran), z = oyuncuMu(kim); if (a != null && z != null && a !== z) return null; } return T; };
    const at = (yet, kz, b, T, D) => { if (h.k) return krDmKurtarma(h.k, yet, kz, { buyu: b, durumlar: D }); const f = (i, y, K, av) => { if (T.av) av.push('hasar aldı'); }; YAN_KURMOD.push(f); try { return canavarKurtarma(h.x, yet, kz, true, D); } finally { YAN_KURMOD.splice(YAN_KURMOD.indexOf(f), 1); } };
    const son = (b, r) => kayitEkle({ kim: h.ad, ne: r ? `${b}: hasar aldı, ${YETENEK_KISA[r.yet]} kurtarması → ${r.basari ? 'kurtuldu' : 'sürüyor'}` : `${b} bitti`, detay: r ? `${r.detay} = ${r.toplam}` : 'hasar aldı', toplam: !r || r.basari ? '✓' : '✗', oyuncu: true });
    const G = {}; if (h.x) (h.x.buyuDurum || []).forEach(z => { G[z.buyu] = z; }); else { const ie = dm.ini.liste.find(z => z.kid === h.k.id); ((ie || {}).oyTekrar || []).forEach(z => { G[z.buyu] = z; }); }
    Object.keys(G).forEach(b => { const z = G[b], T = uy(b, z.kim); if (!T) return; if (T.ne === 'tekrar' && z.yet && z.kz) { const r = Object.assign(at(z.yet, z.kz, b, T, z.durumlar || [z.d]), { yet: z.yet }); son(b, r); if (!r.basari) return; } else son(b); krDurumBitir(h, b); });
    const o = etkiSahip(h); (o && o.etkiler || []).filter(e => e.etki && HASAR_SON[e.ad]).forEach(e => { const T = uy(e.ad, e.kimden); if (!T) return; if (T.ne === 'tekrar' && e.krYet && e.krKz) { const r = Object.assign(at(e.krYet, e.krKz, e.ad, T, []), { yet: e.krYet }); son(e.ad, r); if (!r.basari) return; } else son(e.ad); yanSil(h, e); });
  };
  { const _hv = hasarVer; hasarVer = function (h, mk, b) { const r = _hv.apply(this, arguments); if (h && (h.k || h.x) && r && r.mk > 0) { try { isle(h, (b || {}).kim || ''); } catch (e) { console.warn(e); } } return r; }; }
}
