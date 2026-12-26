/* Görünmezi görme (gerçek görüş, kör görüş, See Invisibility, True Seeing) ve elle yürütülen savaş büyüleri (2014 ve 5.5):
   Goodberry, Blink, Globe of Invulnerability, Magic Circle, Maze, Feign Death; Animate Objects ve Giant Insect saldırıları.
   koruma.js ile destek.js'in yardımcılarını kullanır, onlardan sonra yüklenir. */
'use strict';

const GV_GI = 'See Invisibility', GV_GG = 'True Seeing', GV_BLINK = 'Blink', GV_KURE = 'Globe of Invulnerability', GV_CEM = 'Magic Circle', GV_MAZE = 'Maze', GV_OLU = 'Feign Death', GV_MEYVE = 'Goodberry';
const GV_DUZLEM = 'Başka düzlemde', GV_ETIKET = 'Görünmezi görür';
const GV_TUR = [['Göksel', /göksel/i], ['Elemental', /elemental/i], ['Peri', /fey|peri/i], ['İblis', /iblis/i], ['Ölümsüz', /ölümsüz/i]];
const GV_OLU_DIR = ['ezici', 'delici', 'kesici', 'ateş', 'soğuk', 'asit', 'zehir', 'nekrotik', 'ışıyan', 'şimşek', 'gök gürültüsü', 'güç'];

/* ======================= seçimler ve etki tanımları ======================= */
KO_SOR[GV_CEM] = () => ({ soru: 'Çember hangi tür yaratıklara karşı korusun?', L: [...GV_TUR.map(t => t[0]), 'Hepsi'] });
Object.assign(BUYU_ETKI, {
  [GV_GI]: { kendi: true, yazi: () => 'görünmezleri görürsün: onlara saldırın dezavantajlı olmaz, sana saldırıları avantajlı olmaz' },
  [GV_GG]: { hedef: 1, yazi: () => '120 ft gerçek görüş: görünmezi ve yanılsamayı görür' },
  [GV_BLINK]: { kendi: true, yazi: e => (e.n === 1 ? 'Ethereal düzlemde: sıradaki turunun başına dek hedef alınamaz' : `her turunun sonunda ${SURUM24.k24 ? '1d6: 4–6' : 'd20: 11 ve üstü'} gelirse Ethereal düzleme geçer`) },
  [GV_KURE]: { hedef: 30, deger: (s, sv) => Math.max(5, sv - 1), yazi: e => `dışarıdan yapılan ${e.n || 5}. seviye ve altındaki büyüler işlemez` },
  [GV_CEM]: { hedef: 30, deger: () => KO_SECIM[GV_CEM] || 6, yazi: e => `${e.n >= 1 && e.n <= 5 ? GV_TUR[e.n - 1][0].toLocaleLowerCase('tr-TR') : 'göksel, elemental, peri, iblis ve ölümsüz'} yaratıkların çemberdekilere saldırıları dezavantajlı; onları büyüleyemez, korkutamazlar` },
  [GV_MAZE]: { hedef: 1, baska: true, dusman: true, hiz0: true, yazi: () => 'labirentte: hedef alınamaz; eylemiyle KZ 20 ZEK kontrolünü tutturursa kaçar', is: 'kaçmayı dene', isNot: 'Eylem: KZ 20 ZEK kontrolü (5.5: Araştırma)' },
  [GV_OLU]: { hedef: 1, hiz0: true, yazi: () => 'ölü gibi görünür: kör ve etkisiz, hızı 0; psişik dışındaki hasara direnç, zehirlenmez' },
  [GV_MEYVE]: { kendi: true, deger: () => 10, yazi: e => `${e.n} meyve kaldı, her biri ${e.sifa || 1} CP`, is: 'ye / yedir', isNot: 'Yemek yiyenin eylemini harcar (5.5: bonus eylem)' },
});
ETKI_BAGISIK['Zehirlenmiş'] = (ETKI_BAGISIK['Zehirlenmiş'] || []).concat(GV_OLU);
KO_DOST.push(GV_GI, GV_GG, GV_BLINK, GV_KURE, GV_CEM, GV_MAZE, GV_OLU, GV_MEYVE);

/* ======================= durumlar ve dirençler ======================= */
/* Maze ve Ethereal'daki Blink: başka düzlemde; Feign Death: kör ve etkisiz. o.gvD: bu dosyanın eklediği durumlar */
{ const _eo = etkiOrtak; etkiOrtak = function (o) {
  if (koE(o, GV_OLU) && (o.durumlar || []).includes('Zehirlenmiş')) o.gvZehir = 1; // yalnızca bastırılır, büyü bitince döner
  const r = _eo.apply(this, arguments), b = koE(o, GV_BLINK);
  if (b && b.n === 1 && (KR_DM || (typeof ES !== 'undefined' && ES.durum === 'acik')) && !etkiSavasta(o)) b.n = 0; // savaş bitti
  const ist = []; if (koE(o, GV_MAZE) || (b && b.n === 1)) ist.push(GV_DUZLEM); if (koE(o, GV_OLU)) ist.push('Kör', 'Etkisiz'); if (koE(o, 'Banishment') || koE(o, 'Banishing Smite')) ist.push(GV_DUZLEM, 'Etkisiz');
  const olan = Array.isArray(o.gvD) ? o.gvD : [], D = Array.isArray(o.durumlar) ? o.durumlar : [], yeni = ist.filter(d => !olan.includes(d) && !D.includes(d)), giden = olan.filter(d => !ist.includes(d));
  if (yeni.length || giden.length) o.durumlar = D.filter(d => !giden.includes(d) || (o.buyuDurum || []).some(z => z.d === d)).concat(yeni);
  const kal = olan.filter(d => ist.includes(d)).concat(yeni); if (kal.length) o.gvD = kal; else delete o.gvD;
  if (o.gvZehir && !koE(o, GV_OLU)) { delete o.gvZehir; if (!(o.durumlar || []).includes('Zehirlenmiş')) o.durumlar = (o.durumlar || []).concat('Zehirlenmiş'); }
  return r;
}; }
{ const _dd = dsDirencler; dsDirencler = function (h) { const L = _dd.apply(this, arguments); if (koE(etkiSahip(h), GV_OLU)) L.push({ t: GV_OLU_DIR, ad: GV_OLU }); return L; }; }
{ const _ek = etkiKur; etkiKur = function (ch, E) {
  if (E && E.ad === GV_MEYVE) { const e = koE(koOyun(ch), GV_MEYVE), s = hesapla(ch); E.sifa = !s.k24 && s.altVar && s.altVar('cleric', 'life') ? 4 : 1; if (e) E.n += +e.n || 0; } // 2014 Yaşamın Müridi: +2 + büyü seviyesi
  return _ek.apply(this, arguments);
}; }

/* ======================= duyular ======================= */
const gvFt = (t, re) => { const m = re.exec(String(t || '')); return m ? +m[1] : 0; };
/* { g: gerçek görüş, k: kör görüş, s: görünmezi görür, v: göremediğine saldırısı dezavantajsız } */
const gvDuyuY = yad => { const y = yad ? yaratikBul(yad) : null, t = y ? y.duyu : ''; return { g: gvFt(t, /gerçek görüş\D{0,4}(\d+)/i), k: gvFt(t, /kör görüş\D{0,4}(\d+)/i) }; };
function gvDuyuCh(ch) {
  const s = hesapla(ch), o = koOyun(ch), D = gvDuyuY(o.form && o.form.yad), kor = n => { D.k = Math.max(D.k, n); }, ger = n => { D.g = Math.max(D.g, n); };
  if (s.stil && s.stil === SAVAS_STILLERI.blind || s.stil2 && s.stil2 === SAVAS_STILLERI.blind) kor(10);
  if (tpOzellik(s, 'Yabani Duyular')) kor(30); if (tpOzellik(s, 'Vahşi Duyular')) D.v = true;
  if (s.k24 && tpHunerVar(s, 'skulker')) kor(10); if (tpHunerVar(s, 'boon of truesight')) ger(60);
  if (((ch.secimler || {}).cagri || []).includes('witchsight')) ger(30); return D;
}
function gvEtkiDuyu(D, o, durumlar) {
  if (koE(o, GV_GG)) D.g = Math.max(D.g, 120); D.s = !!koE(o, GV_GI); if ((durumlar || []).includes('Kör')) { D.g = 0; D.s = false; } return D;
}
/* masadaki biri: { k } ya da { x } */
const gvDuyu = h => gvEtkiDuyu(h.k ? gvDuyuCh(h.k.ch) : gvDuyuY(h.x.yad), etkiSahip(h), h.k ? kDurum(h.k).durumlar : h.x.durumlar);
/* uzaklık bilinmiyorsa yakın saldırı 5 ft, menzilli saldırı 30 ft sayılır */
const gvIc = (n, u, yakin) => n > 0 && n >= (u == null ? (yakin ? 5 : 30) : u);
const gvGorur = (D, u, yakin) => D.s || gvIc(D.g, u, yakin) || gvIc(D.k, u, yakin);
const gvHayalGor = (D, u, yakin) => gvIc(D.g, u, yakin) || gvIc(D.k, u, yakin); // yanılsama: Blur, Mirror Image
const gvSil = (r, liste, neden) => { r[liste] = r[liste].filter(z => z !== neden); };
/* oyuncuya giden etiketten: yaratık bu uzaklıktaki görünmezi görüyor mu */
function gvEtiketGor(durumlar, u, yakin) { const t = (durumlar || []).find(d => String(d).startsWith(GV_ETIKET)); if (!t) return false; const n = gvFt(t, /(\d+) ft/); return !n || gvIc(n, u, yakin); }

{ const _sd = saldiriDurumModu; saldiriDurumModu = function (a, b, yakin, ie, hedefAd) {
  const r = _sd.apply(this, arguments), G = 'saldıran görünmez', H = 'hedef görünmez'; let sal = null, hed = null, u = null;
  if (KR_DM) {
    const cem = ie && !ie.kid && hedefAd ? gvCember(hedefAdla(hedefAd), ie) : ''; if (cem) r.dez.push(cem);
    if (!r.av.includes(G) && !r.dez.includes(H) && !r.dez.includes('Blur')) return r;
    const h = hedefAd ? hedefAdla(hedefAd) : null, kx = ie && ie.kid ? kBul(ie.kid) : null; u = ie && hedefAd ? dmUzaklik(ie.ad, hedefAd) : null;
    sal = ie ? gvDuyu(kx ? { k: kx } : { x: ie }) : null; hed = h && (h.k || h.x) ? gvDuyu(h) : null;
  } else {
    const L = OZ.hedefler || []; if (L.length !== 1 || (!r.dez.includes(H) && !r.dez.includes('Blur'))) return r; const c = OZ.baglam && OZ.baglam(); if (!c) return r;
    const yj = typeof YJ !== 'undefined' && YJ.atis ? (c.ch.yoldaslar || []).find(y => y && (y.ad || y.yad) === YJ.atis) : null; if (typeof YJ !== 'undefined' && YJ.atis && !yj) return r;
    sal = yj ? gvEtkiDuyu(gvDuyuY(yj.yad), yj, yj.durumlar) : gvEtkiDuyu(gvDuyuCh(c.ch), koOyun(c.ch), koOyun(c.ch).durumlar); u = gvUzak(c, L[0]);
  }
  if (hed && gvGorur(hed, u, yakin)) gvSil(r, 'av', G);
  if (sal && (sal.v || gvGorur(sal, u, yakin))) gvSil(r, 'dez', H); if (sal && gvHayalGor(sal, u, yakin)) gvSil(r, 'dez', 'Blur'); return r;
}; }
/* oyuncu sayfası: hedefe uzaklık (harita yoksa null) */
function gvUzak(c, ad) { if (KR_DM || typeof ES === 'undefined' || !ES.harita) return null; const a = typeof YJ !== 'undefined' && YJ.atis ? mzJeton(YJ.atis) : mzBen(c), b = mzJeton(ad); return a && b ? mzMesafe(a, b) : null; }
/* görünmez oyuncunun saldırısı: hedef onu görüyorsa avantaj yok */
if (!KR_DM) { const _de = durumEtkisi; durumEtkisi = function (dz, tur) {
  const r = _de.apply(this, arguments); if (tur !== 'saldiri' || !r.av.includes('Görünmez') || !(OZ.hedefler || []).length || !OZ.hedefBilgi) return r;
  const c = OZ.baglam && OZ.baglam(), B = OZ.hedefBilgi(), A = OZ._zirhAt || {}; if (c && OZ.hedefler.every(ad => gvEtiketGor((B.find(x => x.ad === ad) || {}).durumlar, gvUzak(c, ad), A.sald === 'melee'))) gvSil(r, 'av', 'Görünmez'); return r;
}; }

/* ======================= çağrılan nesne ve böceklerin saldırıları ======================= */
/* sal: [ad, hasar, tür, menzil, kurtarma?, { atak, kz, yari, durum, cok }] */
const CAGRI14 = {
  'Animate Objects': s => { const n = 10 + 2 * (s - 5); return { bas: `en çok ${n} nesne (Orta 2, Büyük 4, Çok Büyük 8 sayılır)`, not: 'Her nesne turda bir kez saldırır',
    sal: [['Minik', 18, 20, 8, '1d4+4', 1], ['Küçük', 16, 25, 6, '1d8+2', 1], ['Orta', 13, 40, 5, '2d6+1', 2], ['Büyük', 10, 50, 6, '2d10+2', 4], ['Çok Büyük', 10, 80, 8, '2d12+4', 8]].map(([ad, zs, cp, atak, hasar, yer]) => [`${ad} (ZS ${zs}, CP ${cp})`, hasar, 'ezme', 'melee', '', { atak, cok: Math.floor(n / yer) }]) }; },
  'Giant Insect': () => ({ bas: '10 kırkayak, 3 örümcek, 5 yaban arısı ya da 1 akrep', not: 'Zehir: ısırık ya da iğne isabet edince', sal: [
    ['Kırkayak ısırığı (ZS 13, CP 4)', '1d4+2', 'delme', 'melee', '', { atak: 4, cok: 10 }], ['Kırkayak zehri', '3d6', 'zehir', '', 'CON', { kz: 11, yari: false }],
    ['Örümcek ısırığı (ZS 14, CP 26)', '1d8+3', 'delme', 'melee', '', { atak: 5, cok: 3 }], ['Örümcek zehri', '2d8', 'zehir', '', 'CON', { kz: 11, yari: true }],
    ['Yaban arısı iğnesi (ZS 12, CP 13)', '1d6+2', 'delme', 'melee', '', { atak: 4, cok: 5 }], ['Yaban arısı zehri', '3d6', 'zehir', '', 'CON', { kz: 11, yari: true }],
    ['Akrep kıskacı (ZS 15, CP 52)', '1d8+2', 'ezme', 'melee', '', { atak: 4, cok: 2 }], ['Akrep iğnesi', '1d10+2', 'delme', 'melee', '', { atak: 4 }], ['Akrep zehri', '4d10', 'zehir', '', 'CON', { kz: 12, yari: true }]] }),
};
CAGRI24['Animate Objects'] = (s, m) => { const f = s - 5, k = n => Math.max(1, Math.floor(m / n)); return { bas: `en çok ${Math.max(1, m)} nesne (Büyük 2, Çok Büyük 3 sayılır); ZS 15, 30 ft`, not: 'Her nesne turda bir kez saldırır',
  sal: [['Orta ya da küçük (CP 10)', `${1 + f}d4+3`, 1], ['Büyük (CP 20)', `${2 + f}d6+${3 + m}`, 2], ['Çok Büyük (CP 40)', `${2 + f}d12+${3 + m}`, 3]].map(([ad, zar, yer]) => [ad, zar, 'güç', 'melee', '', { cok: k(yer) }]) }; };
CAGRI24['Giant Insect'] = s => ({ n: Math.max(1, Math.floor(s / 2)), zs: 11 + s, cp: 30 + 10 * (s - 4), hiz: '40 ft, tırmanma 40 ft; yaban arısı 40 ft uçar',
  sal: [['Zehirli iğne (10 ft)', `1d6+${3 + s} delme & 1d4`, 'zehir', 'melee'], ['Ağ oku (yalnız örümcek, 60 ft; isabette hız 0)', `1d10+${3 + s}`, 'ezme', 'ranged'], ['Zehir püskürtme (yalnız kırkayak, bonus eylem, 10 ft)', '', '', '', 'CON', { durum: 'Zehirlenmiş' }]] });
/* konsantrasyon sürdükçe görünen düğmeler (oyun24.js, eylem24) */
function gvCagri(s, o) {
  const T = s.k24 ? CAGRI24 : CAGRI14, f = Object.prototype.hasOwnProperty.call(T, o.kons || '') ? T[o.kons] : null; if (!f) return [];
  const b0 = (s.tumBuyu || []).find(b => (b.seviyeli || []).some(x => x.ad === o.kons)) || s.buyu || {}, y = f(o.konsSv || BUYU_BUL[o.kons].seviye, Math.max(0, s.mod[b0.yetenek] || 0));
  return y.sal.map(([ad, zar, tur, sald, yet, v = {}], i) => ({ id: 'cagri' + i, grup: `👻 ${o.kons}: ${y.bas || `ZS ${y.zs}, CP ${y.cp}, ${y.hiz}, turda ${y.n} saldırı`}`, ad: (yet && !zar ? '☠ ' : '⚔ ') + ad, cok: v.cok > 1 && !y.n ? v.cok : 0,
    ...(yet ? { hedef: true, zar: zar || undefined, tur, kur: { yet, kz: v.kz || b0.dc, yari: v.yari !== false && !!zar, durum: v.durum } } : { at: { bonus: v.atak != null ? v.atak : b0.atak || 0, hasar: `${zar} ${tur}`, sald } }), not: y.not || 'Ruh senden hemen sonra oynar' }));
}
/* saldırı düğmesi; birden çok yaratık birlikte saldırabilir */
function gvCagriAt(x) {
  const n = x.cok ? parseInt(prompt(`${o24Sade(x.ad)}: kaç tanesi saldırsın? (1–${x.cok})`, '1')) : 1; if (!(n > 0)) return;
  for (let i = 1; i <= Math.min(n, x.cok || 1); i++) { const el = document.createElement('button'); Object.assign(el.dataset, { r: String(x.at.bonus), rAd: o24Sade(x.ad) + (n > 1 ? ` (${i}/${Math.min(n, x.cok)})` : ''), rTur: 'saldiri', rSald: 'buyu', rHasar: x.at.hasar }); ozAt(el); }
}
{ const _p = scPanelHTML; scPanelHTML = function (c, s, d) {
  const h = _p.apply(this, arguments); if (s.k24) return h; const L = gvCagri(s, koOyun(c.ch)); if (!L.length) return h;
  return h + `<span class="zp-yk-grup">${esc(L[0].grup)}</span>` + L.map(x => d('sc:cagri14:' + x.id, esc(x.ad), (x.kur ? `KZ ${x.kur.kz} ${YETENEK_KISA[x.kur.yet]} kurtarması. ` : '') + x.not, false)).join('');
}; }
{ const _y = scYap; scYap = function (c, s, id, alt) {
  if (id !== 'cagri14') return _y.apply(this, arguments); const x = gvCagri(s, koOyun(c.ch)).find(z => z.id === alt); if (!x) return undefined; if (!x.at) return o24Uygula(c, s, x, () => '');
  const eko = OZ._ekoSus; OZ._ekoSus = true; try { return gvCagriAt(x); } finally { OZ._ekoSus = eko; }
}; }

/* ======================= Blink ======================= */
const gvBlinkZar = e => { const y = SURUM24.k24 ? 6 : 20, z = ozZar(y), git = z >= (y === 6 ? 4 : 11); if (git) e.n = 1; return { git, detay: `d${y}[${z}]` }; };

/* ======================= oyuncu sayfası ======================= */
if (!KR_DM) {
  const acik = () => typeof ES !== 'undefined' && ES.durum === 'acik' && !!ES.conn;
  /* haritada alan yerleştirilince büyücü de içindeyse etkiyi alır; kimin içeride olduğuna DM haritası bakar */
  { const _by = ozBuyuYap; ozBuyuYap = function (ad, yol, sv) {
    if (OZ._alanGec && (ad === GV_KURE || ad === GV_CEM)) { const ben = (tpBaglam() || { ch: {} }).ch.ad || 'Ben'; if (!OZ.hedefler.includes(ben)) OZ.hedefler = OZ.hedefler.concat(ben); }
    const r = _by.apply(this, arguments), c = tpBaglam(), o = c && koOyun(c.ch), bb = BUYU_BUL[ad]; if (o && CAGRI14[ad] && !K24(c.ch) && o.kons === ad) { o.konsSv = ['ritual', 'serbest'].includes(yol) ? bb.seviye : Math.max(bb.seviye, +sv || 0); c.kaydet(); c.yenile(); ozPanel(); } return r; // 2014: çağrılanların sayısı yuvaya bağlı
  }; }
  { const _ts = gorunmezTurSonu; gorunmezTurSonu = function (c) {
    const r = _ts.apply(this, arguments), e = koE(koOyun(c.ch), GV_BLINK); if (!e || e.n === 1) return r; const z = gvBlinkZar(e); hesapla(c.ch);
    ozEkle({ ad: `🌀 ${GV_BLINK}: ${z.git ? 'Ethereal düzleme geçtin' : 'yerinde kaldın'}`, toplam: z.git ? '🌀' : '—', detay: esc(z.detay + (z.git ? ' · sıradaki turunun başına dek hedef alınamazsın' : '')) }); c.kaydet(); c.yenile(); return r;
  }; }
  { const _es = ekoSifirla; ekoSifirla = function (c, yeniTur) {
    const r = _es.apply(this, arguments), e = c && yeniTur && koE(koOyun(c.ch), GV_BLINK); if (!e || e.n !== 1) return r; e.n = 0; hesapla(c.ch);
    setTimeout(() => { ozEkle({ ad: `🌀 ${GV_BLINK}: geri döndün`, toplam: '🌀', detay: 'Ayrıldığın yerin 10 ft yakınında boş bir noktada belirirsin.' }); c.kaydet(); c.yenile(); }, 0); return r;
  }; }
  DS_IS[GV_MEYVE] = (c, e) => tpKisiSec({ baslik: '🫐 Meyveyi kim yiyor?', aciklama: `${e.n} meyve kaldı. Yiyen ${e.sifa || 1} CP kazanır ve ${K24(c.ch) ? 'bonus eylemini' : 'eylemini'} harcar.`, benDahil: true, coklu: false }, sec => {
    const ad = sec[0], n = e.sifa || 1, o = c.ch.oyun, ben = ad === (c.ch.ad || 'Ben'), s = hesapla(c.ch); let son; if (!koE(o, GV_MEYVE)) return;
    if (ben) { const tur = K24(c.ch) ? 'b' : 'e'; if (!ekoIzin(c, tur, GV_MEYVE)) return; OZ._ekoBekle = { tur, neden: GV_MEYVE }; const once = o.hp === '' || o.hp == null ? s.hp : +o.hp; o.hp = Math.min(s.hp, once + n); if (o.hp > 0) { o.olumB = 0; o.olumF = 0; } bilincsizEsitle(o); son = `CP ${once} → ${o.hp}`; }
    else { const g = tpOturumdaMi(ad) && acik(); if (g) esGonder(ES.conn, { t: 'etkiVer', tur: 'iyiles', miktar: n, hedef: [ad], ad: '🫐 Goodberry' }); son = g ? 'DM\'e gitti' : 'oturum dışı: CP\'sine elle ekleyin'; }
    e.n--; if (e.n < 1) etkiSil(c.ch, GV_MEYVE); else hesapla(c.ch); ykBitir(c, { ad: `🫐 Meyve → ${ad}`, toplam: '+' + n, detay: esc(`${son} · ${Math.max(0, e.n)} meyve kaldı`) });
  });
  DS_IS[GV_MAZE] = (c, e, s) => {
    if (!ekoIzin(c, 'e', 'labirentten kaçış')) return; OZ._ekoBekle = { tur: 'e', neden: 'labirentten kaçış' };
    const y = s.k24 ? 'investigation' : 'INT', m = kontrolModu(c, y), d = ozD20(s.k24 ? (s.beceri.investigation || {}).bonus || 0 : s.mod.INT, m.mod, 'kontrol'), ol = d.toplam >= 20;
    if (ol) { etkiSil(c.ch, GV_MAZE); if (e.kaynakEsId === (c.ch.esId || 'ben')) krKons(c); else if (acik()) esGonder(ES.conn, { t: 'etkiVer', tur: 'gvKac', kaynak: e.kaynakEsId, kimden: e.kimden, hedef: [] }); }
    ykBitir(c, { ad: `🌀 ${GV_MAZE}: ${ol ? 'labirentten kaçtın' : 'yolu bulamadın'}`, toplam: d.toplam, detay: esc(`${d.detay} · KZ 20 ${s.k24 ? 'ZEK (Araştırma)' : 'ZEK'}${m.not}`) });
  };
}

/* alan haritaya giderken: kürenin engellediği seviye, çemberin türü */
{ const _at = alanTanim; alanTanim = function (ad, sv) { const v = _at.apply(this, arguments); if (ad === GV_KURE) v.gv = Math.max(5, (+sv || 6) - 1); if (ad === GV_CEM) v.gv = KO_SECIM[GV_CEM] || 6; return v; }; }

/* ======================= DM masası ======================= */
/* çemberdeki kişiyi bu yaratık türü etkileyemez (koruma.js, etkiBagisik) */
function gvCember(h, ie) {
  if (!KR_DM || !h || !(h.k || h.x) || !ie || ie.kid) return ''; const L = gvIcinde(h, GV_CEM); if (!L.length) return ''; const y = ie.yad ? yaratikBul(ie.yad) : null, t = String((y || {}).tur || '');
  return L.some(r => (r.n >= 1 && r.n <= 5 ? [GV_TUR[r.n - 1]] : GV_TUR).some(z => z[1].test(t))) ? GV_CEM : '';
}
/* kişi hangi küre ya da çemberin içinde: haritada alana, alan yoksa etki kaydına bakılır → [{ n, z | e }] */
function gvIcinde(h, ad) {
  const Z = dmHaritali() ? alanListe().filter(z => z.ad === ad) : [], R = [], e = koE(etkiSahip(h), ad);
  if (Z.length) { const J = hrDmJetonlar(), j = J.find(t => t.ad === h.ad); if (j && !j.bekle) Z.forEach(z => { if (alanIcinde(z, j, J)) R.push({ n: z.gv || (ad === GV_KURE ? 5 : 6), z }); }); }
  if (e && !Z.some(z => z.sahip === e.kimden)) R.push({ n: +e.n || (ad === GV_KURE ? 5 : 6), e }); return R;
}
/* kim adlı kişinin büyüsü ya da saldırısı h'ye işlemiyorsa nedeni */
function gvEngel(h, kim, buyu) {
  if (!h || !(h.k || h.x) || kim === h.ad) return ''; if (((h.k ? kDurum(h.k).durumlar : h.x.durumlar) || []).includes(GV_DUZLEM)) return GV_DUZLEM;
  const b = buyu && BUYU_BUL[buyu]; if (!b) return ''; const L = gvIcinde(h, GV_KURE).filter(r => b.seviye <= r.n); if (!L.length) return '';
  const k = kim ? hedefAdla(kim) : null, K = k && (k.k || k.x) ? gvIcinde(k, GV_KURE) : [];
  return L.some(r => !K.some(q => (r.z ? q.z === r.z : q.e && q.e.kimden === r.e.kimden)) && !(r.e && r.e.kimden === kim)) ? GV_KURE : '';
}
const gvEngelYaz = (h, neden, buyu) => kayitEkle({ kim: h.ad, ne: `🛡 ${neden}: ${buyu || 'saldırı'} işlemedi`, detay: neden === GV_KURE ? 'büyü kürenin dışından yapıldı' : 'hedef burada değil', toplam: '🛡', oyuncu: true });
/* engellenenleri kayda yazıp listeden çıkarır */
const gvSuz = (hedefler, kim, buyu) => hedefler.filter(h => { const e = gvEngel(h, kim, buyu); if (e) gvEngelYaz(h, e, buyu); return !e; });

if (KR_DM) {
  const yaz = (kim, ne, detay, toplam) => kayitEkle({ kim, ne, detay: detay || '', toplam: toplam ?? '✨', oyuncu: true });
  const isle = h => { if (h.k) hesaplaK(h.k); else etkiYaratikIsle(h.x); ES.cizBekle = true; };

  /* --- görünmez oyuncu varken, onu görebilen yaratıklar listede işaretlenir */
  { const _ig = esIniGorunum; esIniGorunum = function () {
    const r = _ig.apply(this, arguments), G = z => ((z.kid && kBul(z.kid) ? kDurum(kBul(z.kid)).durumlar : []) || []).includes('Görünmez'); if (!r || !dm.ini.liste.some(G)) return r;
    dm.ini.liste.forEach((x, i) => { if (x.kid || !r.liste[i]) return; const D = gvDuyu({ x }), n = Math.max(D.g, D.k); if (D.s || n) r.liste[i].durumlar = [...r.liste[i].durumlar, GV_ETIKET + (D.s ? '' : ` (${n} ft)`)]; }); return r;
  }; }
  /* Mirror Image: yanılsamanın ardını gören oyuncu kopyalara aldanmaz (etkiler.js) */
  window.gvAldanmaz = (esId, h, yakin) => { const k = esId && esDmKarakter(esId); return !!k && gvHayalGor(gvDuyu({ k }), dmUzaklik(k.ch.ad, h.ad), yakin); };

  /* --- işlemeyen büyü ve saldırılar */
  { const _ks = koSiginak; koSiginak = function (kim, h) { if (h && kim && gvEngel(h, kim.ad, '') === GV_DUZLEM) { gvEngelYaz(h, GV_DUZLEM, ''); return true; } return _ks.apply(this, arguments); }; }
  const ayir = (hedefler, kim, buyu) => { const E = {}; hedefler.forEach(ad => { const h = hedefAdla(ad), e = h && gvEngel(h, kim, buyu); if (e) { E[ad] = e; gvEngelYaz(h, e, buyu); } }); return E; };
  { const _ih = esIsabetHesapla; esIsabetHesapla = function (hedefler, sd, esId) {
    const k = esId && esDmKarakter(esId), E = ayir(hedefler, k ? k.ch.ad : '', sd.sald === 'buyu' ? tpBuyuAdBul(ES._atisAd) : ''); if (!Object.keys(E).length) return _ih.apply(this, arguments);
    const L = hedefler.filter(a => !E[a]), S = L.length ? _ih.call(this, L, sd, esId) : []; return S.concat(Object.keys(E).map(ad => ({ ad, zs: '—', vurdu: false, kritik: false, yariIska: false, gvE: 1 })));
  }; }
  { const _ka = esKurtarmaAt; esKurtarmaAt = function (hedefler, yet) {
    const B = ES._kurBaglam || {}, E = ayir(hedefler, B.kim, BUYU_BUL[B.buyu] ? B.buyu : ''); if (!Object.keys(E).length) return _ka.apply(this, arguments);
    const A = [...arguments]; A[0] = hedefler.filter(a => !E[a]); return (A[0].length ? _ka.apply(this, A) : []).concat(Object.keys(E).map(ad => ({ ad, yet, toplam: 0, basari: true, yari: false, kurtarma: true, vurdu: false, detay: E[ad], oto: E[ad], gvE: 1 })));
  }; }
  { const _ke = tpKurtarmaEtki; tpKurtarmaEtki = function (buyu, kur) { const A = [...arguments]; A[1] = kur.filter(s => !s.gvE); return _ke.apply(this, A); }; }
  { const _hv = hasarVer; hasarVer = function (h, mk, b) {
    const e = mk > 0 && b && b.kim ? gvEngel(h, b.kim, b.buyuAd) : ''; return e ? { mk: 0, not: ` · 🛡 ${e}: işlemedi`, kalan: tpDmHedefHP(h) } : _hv.apply(this, arguments);
  }; }
  { const _eu = krEsikUygula; krEsikUygula = function (ad, sv, hedefler, v) { const L = gvSuz(hedefler, v.kim, ad); return L.length || !hedefler.length ? _eu.call(this, ad, sv, L, v) : undefined; }; }
  { const _dv = krDurumVer; krDurumVer = function (h, D, m, esId, kim) { return gvEngel(h, kim, tpBuyuAdBul(String(m.ad || ''))) ? undefined : _dv.apply(this, arguments); }; }
  const iletiSuz = (b, m, ad) => { const k = esDmKarakter(b.esId), H = Array.isArray(m.hedef) ? m.hedef.map(String) : []; if (!k || !H.length) return m; const E = ayir(H.slice(0, 30), k.ch.ad, BUYU_BUL[ad] ? ad : tpBuyuAdBul(String(m.ad || ''))); if (!Object.keys(E).length) return m; const L = H.filter(a => !E[a]); ES.cizBekle = true; return L.length ? Object.assign({}, m, { hedef: L }) : null; };
  { const _dt = tpDmDotVer; tpDmDotVer = function (b, m) { const y = iletiSuz(b, m, String(m.kons || '')); return y ? _dt.call(this, b, y) : undefined; }; }
  { const _ev = tpDmEtkiVer; tpDmEtkiVer = function (b, m) {
    if (m.tur === 'gvKac') { const k = esDmKarakter(b.esId); if (!k) return undefined; etkiSil(k.ch, GV_MAZE); konsBit({ kaynakEsId: String(m.kaynak || ''), kimden: String(m.kimden || '') }); ES.cizBekle = true; return yaz(k.ch.ad, `🌀 ${GV_MAZE}: labirentten kaçtı`, 'büyü bitti', '✓'); }
    const y = iletiSuz(b, m, String(m.buyu || '')); return y ? _ev.call(this, b, y) : undefined;
  }; }
  { const _al = alanTetik; alanTetik = function (z, ad) { const h = hedefAdla(ad); return h && z.sahip && gvEngel(h, z.sahip, z.ad) ? undefined : _al.apply(this, arguments); }; }

  /* --- küre ve çember haritada: küre yapıldığı yerde kalır, büyücüyü izlemez */
  { const _ae = alanEkle; alanEkle = function (v, sahip) {
    if (v && v.ad === GV_KURE && v.takip) { const H = alanHucre({ takip: v.takip, ft: +v.ft || 10 }, hrDmJetonlar()); v = Object.assign({}, v, { hucreler: H.length ? H : v.hucreler, takip: null }); }
    const A = [...arguments]; A[0] = v; const z = _ae.apply(this, A); if (z && v.gv) z.gv = Math.max(1, Math.min(9, parseInt(v.gv) || 5)); return z;
  }; }
  /* alan elle kaldırılınca verdiği etki de kalkar */
  { const _as = alanSil; alanSil = function (id) {
    const z = alanListe().find(a => a.id === id), r = _as.apply(this, arguments); if (!z || (z.ad !== GV_KURE && z.ad !== GV_CEM)) return r;
    herkes().forEach(({ h, o }) => { if ((o.etkiler || []).some(e => e.etki && e.ad === z.ad && e.kimden === z.sahip)) { o.etkiler = o.etkiler.filter(e => !(e.etki && e.ad === z.ad && e.kimden === z.sahip)); isle(h); } }); return r;
  }; }
  const herkes = () => [...dm.karakterler.map(k => ({ h: { k, ad: k.ch.ad }, o: koOyun(k.ch) })), ...dm.ini.liste.filter(x => !x.kid).map(x => ({ h: { x, ad: x.ad }, o: x }))];

  /* --- Maze'i yapanın konsantrasyonu da biter */
  function konsBit(e) {
    if (e.kaynakEsId && e.kaynakEsId !== 'dm') { const k = esDmKarakter(e.kaynakEsId); if (k && koOyun(k.ch).kons === GV_MAZE) { k.ch.oyun.kons = ''; k.kons = false; } return; }
    const x = dm.ini.liste.find(z => z.ad === e.kimden && !z.kid); if (x && x.kons === GV_MAZE) x.kons = '';
  }
  /* --- turlar: yaratığın ve bağlı olmayan oyuncunun Blink'i, labirentten kaçış */
  const sahip = ie => { if (!ie) return null; const k = ie.kid && kBul(ie.kid); return k ? (tpBaglanti(k) ? null : { k, ad: k.ch.ad }) : ie.kid ? null : { x: ie, ad: ie.ad }; };
  const labirent = h => {
    const o = etkiSahip(h), e = koE(o, GV_MAZE), k24 = SURUM24.k24; if (!e) return; const hp = tpDmHedefHP(h); if (hp != null && hp <= 0) return; let b, y = null;
    if (h.k) { const s = hesaplaK(h.k); b = k24 ? (s.beceri.investigation || {}).bonus || 0 : s.mod.INT; } else { y = h.x.yad ? yaratikBul(h.x.yad) : null; const m = k24 && /Araştırma\s*\+(\d+)/.exec(String((y || {}).beceri || '')); b = m ? +m[1] : y ? yMod(y.puan[3]) : 0; }
    const oto = !k24 && y && /minota?u?r|goristro/i.test(`${y.ad} ${y.en || ''}`), z = ozZar(20), ol = oto || z + b >= 20;
    if (ol) { o.etkiler = o.etkiler.filter(q => q !== e); konsBit(e); isle(h); } yaz(h.ad, `🌀 ${GV_MAZE}: ${ol ? 'labirentten kaçtı, ayrıldığı yere döndü' : 'yolu bulamadı, eylemini harcadı'}`, oto ? 'minotorlar ve goristrolar kendiliğinden kaçar' : `d20[${z}] ${isaret(b)} = ${z + b} (KZ 20 ${k24 ? 'ZEK, Araştırma' : 'ZEK'})`, ol ? '✓' : '✗');
  };
  { const _il = iniIlerle; iniIlerle = function () {
    try { const h = sahip(dm.ini.liste[dm.ini.sira]), e = h && koE(etkiSahip(h), GV_BLINK); if (e && e.n !== 1) { const z = gvBlinkZar(e); isle(h); yaz(h.ad, `🌀 ${GV_BLINK}: ${z.git ? 'Ethereal düzleme geçti' : 'yerinde kaldı'}`, z.detay + (z.git ? ' · sıradaki turunun başına dek hedef alınamaz' : ''), '🌀'); } } catch (e) { console.warn(e); }
    const r = _il.apply(this, arguments);
    try { const h = sahip(dm.ini.liste[dm.ini.sira]); if (h) { const e = koE(etkiSahip(h), GV_BLINK); if (e && e.n === 1) { e.n = 0; isle(h); yaz(h.ad, `🌀 ${GV_BLINK}: geri döndü`, 'ayrıldığı yerin 10 ft yakınında boş bir noktada belirir', '🌀'); } labirent(h); } } catch (e) { console.warn(e); } return r;
  }; }
}
