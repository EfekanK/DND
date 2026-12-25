/* Süren büyü ve yetenek etkileri: ch.oyun.etkiler içindeki { etki: true, ad, n, kons, kimden, kaynakEsId } kayıtlarını
   ZS, hız, CP ve zarlara işler. index.html ve dm.html ortak kullanır; kayıt kalkınca (konsantrasyon, süre, ×) etki de kalkar.
   hedef: kaç kişi · cok: üst seviye yuvada +1 hedef · kendi: yalnızca yapana · deger(s, sv, blokMod): etkinin sayısı */
'use strict';

const BUYU_ETKI = {
  'Mage Armor': { hedef: 1, yazi: () => 'zırhsız ZS 13 + ÇEV' }, // engine.js
  'Shield of Faith': { hedef: 1, zs: 2, yazi: () => 'ZS +2' },
  'Barkskin': { hedef: 1, yazi: () => 'ZS en az ' + (SURUM24.k24 ? 17 : 16) },
  'Haste': { hedef: 1, zs: 2, yazi: () => 'ZS +2, hız ×2, ÇEV kurtarma avantajlı', is: 'ek saldırı', isNot: 'Haste eylemi: turda bir kez tek silah saldırısı (Atılma, Geri Çekilme, Saklanma için de kullanabilirsin)' },
  'Longstrider': { hedef: 1, cok: true, hiz: 10, yazi: () => 'hız +10 ft' },
  'Expeditious Retreat': { kendi: true, yazi: () => 'her tur bonus eylemle Atılma', is: 'Atılma', isNot: 'Bonus eylem: bu tur hızın kadar ek hareket' },
  'Fly': { hedef: 1, cok: true, ucma: () => 60, yazi: () => 'uçma 60 ft' },
  'Invisibility': { hedef: 1, cok: true, gorunmez: true, yazi: () => 'Görünmez; saldırınca ya da büyü yapınca biter' },
  'Greater Invisibility': { hedef: 1, gorunmez: true, yazi: () => 'Görünmez; saldırınca bitmez' },
  'Aid': { hedef: 3, deger: (s, sv) => 5 * Math.max(1, sv - 1), hp: true, yazi: e => `CP ve üst sınırı +${e.n}` },
  "Heroes' Feast": { hedef: 12, deger: () => ozIfade('2d10').toplam, hp: true, yazi: e => `CP ve üst sınırı +${e.n}, korkmaz` + (SURUM24.k24 ? '' : ', BİL kurtarma avantajlı') },
  'Heroism': { hedef: 1, cok: true, deger: (s, sv, m) => Math.max(1, m), yazi: e => `tur başında ${e.n} geçici CP, korkmaz` },
  'Armor of Agathys': { kendi: true, deger: (s, sv) => 5 * sv, gecici: true, yazi: e => `geçici CP ${e.n}; o bitmeden yakından vurana ${e.n} soğuk hasarı` },
  'Blur': { kendi: true, yazi: () => 'sana saldırılar dezavantajlı' },
  'Mirror Image': { kendi: true, deger: () => 3, yazi: e => `${e.n} kopya`, is: 'saldırı geldi', isNot: 'Sana saldırı isabet edince (2014: saldırı gelince) bas: kopyaya mı gittiğine zar karar verir' },
};
/* 5.5 sınıf ve tür yetenekleri (yalnızca kullanana) */
const YETENEK_ETKI = {
  'Doğuştan Efsun': { sure: 10, yazi: () => 'efsuncu büyü KZ +1, büyü saldırıları avantajlı' },
  'Göksel Açılış': { sure: 10, ucma: (s, e) => (e.n === 1 ? s.hiz : 0), yazi: e => ['kanatlar: uçma', 'ışıma: tur sonunda 10 ft içindekilere hasar', 'nekrotik kefen'][e.n - 1] + '; turda bir kez ek hasar' },
  'İri Biçim': { sure: 100, hiz: 10, yazi: () => 'hız +10 ft, GÜÇ kontrolleri avantajlı' },
  'Ejder Kanatları': { sure: 600, ucma: () => 60, yazi: () => 'uçma 60 ft' },
  'Ejder Uçuşu': { sure: 100, ucma: s => s.hiz, yazi: () => 'uçma (yürüme hızın kadar)' },
  'Tanrıların Öfkesi': { sure: 10, ucma: s => s.hiz, yazi: () => 'uçma; nekrotik, psişik, ışıltı direnci' },
  'Psi Sıçrayışı': { sure: 1, turSonu: true, ucma: s => 2 * s.hiz, yazi: () => 'tur sonuna dek iki kat hızla uçma' },
};
const etkiT = e => (e && e.etki && (BUYU_ETKI[e.ad] || YETENEK_ETKI[e.ad])) || null;
const etkiL = ch => { const L = ((ch && ch.oyun) || {}).etkiler; return Array.isArray(L) ? L.filter(etkiT) : []; };
const etkiVar = (ch, ad) => etkiL(ch).find(e => e.ad === ad) || null;
function etkiYazi(e) { const T = etkiT(e); return T ? T.yazi(e) : ''; }

/* etkiyi karaktere yazar; aynı adlı eskisinin yerine geçer (CP artışı üst üste binmez) */
function etkiKur(ch, E) {
  const T = etkiT(E), o = ch.oyun = ch.oyun || {}; if (!T) return; const eski = etkiVar(ch, E.ad);
  o.etkiler = (Array.isArray(o.etkiler) ? o.etkiler : []).filter(x => x.ad !== E.ad).concat([E]);
  if (T.hp && typeof o.hp === 'number') o.hp += Math.max(0, E.n - (eski ? +eski.n || 0 : 0));
  if (T.gecici) o.gecici = Math.max(parseInt(o.gecici) || 0, E.n);
  hesapla(ch);
}
function etkiSil(ch, ad) { const o = ch.oyun || {}; if (Array.isArray(o.etkiler)) o.etkiler = o.etkiler.filter(e => !(e.etki && e.ad === ad)); hesapla(ch); }
/* kendi yeteneğin */
function etkiKendim(c, ad, n) { etkiKur(c.ch, { id: tpId(), etki: true, ad, n: n || 0, zar: '', turler: [], kons: false, kalanTur: (YETENEK_ETKI[ad] || {}).sure, kimden: c.ch.ad || 'Ben', kaynakEsId: c.ch.esId || 'ben' }); }

{ const _h = hesapla; hesapla = function (ch) {
  const s = _h.apply(this, arguments), o = ch && ch.oyun; if (!s || !o) return s;
  // Armor of Agathys geçici CP bitince biter; Heroism (2014) bitince verdiği geçici CP de gider
  if (!(parseInt(o.gecici) > 0) && etkiVar(ch, 'Armor of Agathys')) o.etkiler = o.etkiler.filter(e => !(e.etki && e.ad === 'Armor of Agathys'));
  if (o.etkiKah && !etkiVar(ch, 'Heroism')) { if (!s.k24 && (parseInt(o.gecici) || 0) <= o.etkiKah) o.gecici = ''; delete o.etkiKah; }
  const L = etkiL(ch); let kat = 1, hp = 0, gor = false; s.ucma = 0;
  const zsYaz = (ad, n) => { s.zs += n; s.zsAciklama = (s.zsAciklama || '') + `, ${ad} +${n}`; };
  L.forEach(e => { const T = etkiT(e); if (T.zs) zsYaz(e.ad, T.zs); if (T.hiz) s.hiz += T.hiz; if (e.ad === 'Haste') kat = 2; if (T.hp) hp += +e.n || 0; if (T.gorunmez) gor = true; });
  if (L.some(e => e.ad === 'Barkskin')) { const en = s.k24 ? 17 : 16; if (s.zs < en) { s.zs = en; s.zsAciklama = 'Barkskin'; } }
  s.hiz *= kat; L.forEach(e => { const T = etkiT(e); if (T.ucma) s.ucma = Math.max(s.ucma, T.ucma(s, e)); });
  if (L.some(e => e.ad === 'Doğuştan Efsun')) { const ana = s.buyuDC; (s.tumBuyu || []).forEach(b => { if (/Efsuncu/i.test(b.sinifAd || '')) { const eski = b.dc; b.dc += 1; if (ana === eski) s.buyuDC = ana + 1; } }); }
  s.hp += hp;
  if (typeof o.hp === 'number' && (+o.etkiHp || 0) > hp) o.hp = Math.min(o.hp, s.hp); // artış kalktı
  if (hp) o.etkiHp = hp; else delete o.etkiHp;
  if (gor && !o.etkiGor) { o.etkiGor = 1; o.durumlar = [...new Set([...(Array.isArray(o.durumlar) ? o.durumlar : []), 'Görünmez'])]; }
  else if (!gor && o.etkiGor) { delete o.etkiGor; if (!o.gorunmez && !o.saklandi && !o.bosBeden) o.durumlar = (o.durumlar || []).filter(d => d !== 'Görünmez'); }
  return s;
}; }
/* uçan, yürüme hızı yerine uçma hızını kullanabilir */
if (typeof hareketHizi === 'function') { const _hh = hareketHizi; hareketHizi = function (ch, s) { const h = _hh.apply(this, arguments); return h > 0 ? Math.max(h, (s || hesapla(ch)).ucma || 0) : h; }; }
{ const _de = durumEtkisi; durumEtkisi = function (dz, tur, yet) {
  const r = _de.apply(this, arguments), L = ((dz && dz.etkiler) || []).filter(etkiT).map(e => e.ad);
  if (tur === 'kurtarma' && yet === 'DEX' && L.includes('Haste')) r.av.push('Haste');
  if (tur === 'kurtarma' && yet === 'WIS' && !dz.k24 && L.includes("Heroes' Feast")) r.av.push("Heroes' Feast");
  return r;
}; }
/* DM: Blur yapmış oyuncuya saldırı */
if (typeof dm !== 'undefined') { const _sd = saldiriDurumModu; saldiriDurumModu = function (a, b, yakin, ie, hedefAd) {
  const r = _sd.apply(this, arguments), h = hedefAd ? hedefAdla(hedefAd) : null; if (h && h.k && etkiVar(h.k.ch, 'Blur')) r.dez.push('Blur'); return r;
}; }
/* DM: etkiden gelen hasar dirençleri */
if (typeof dm !== 'undefined' && typeof oyuncuDirencleri === 'function') { const _od = oyuncuDirencleri; oyuncuDirencleri = function (k) {
  const L = _od.apply(this, arguments); if (etkiVar(k.ch, 'Tanrıların Öfkesi')) L.push({ t: ['nekrotik', 'psişik', 'ışıyan'], ad: 'Tanrıların Öfkesi' });
  if (K24(k.ch) && etkiVar(k.ch, "Heroes' Feast")) L.push({ t: ['zehir'], ad: "Heroes' Feast" }); return L;
}; }
/* uzun dinlenmede hepsi, kısa dinlenmede (1 saat) süresi en çok 1 saat olanlar biter */
{ const _ky = kaynakYenile; kaynakYenile = function (ch, s, tur) {
  const r = _ky.apply(this, arguments), o = ch.oyun || {}, uzun = ['Mage Armor', 'Aid', "Heroes' Feast"];
  if (Array.isArray(o.etkiler)) { o.etkiler = o.etkiler.filter(e => !e.etki || (tur !== 'uzun' && (e.kons || uzun.includes(e.ad)))); hesapla(ch); }
  if (tur === 'uzun' && o.gorunmez) { delete o.gorunmez; o.durumlar = (o.durumlar || []).filter(d => d !== 'Görünmez'); }
  return r;
}; }

if (typeof dm === 'undefined') {
  /* Invisibility: saldırınca ya da başka büyü yapınca (oyun24.js, gorunmezTetik) */
  const _gt = gorunmezTetik; gorunmezTetik = function (c) {
    const r = _gt.apply(this, arguments), e = etkiVar(c.ch, 'Invisibility'), g = OZ.gecmis[0], o = c.ch.oyun;
    if (!e || (g && String(g.ad).includes('⚡ Invisibility'))) return r;
    if (e.kons && e.yalniz && o.kons === 'Invisibility' && e.kaynakEsId === (c.ch.esId || 'ben')) { o.kons = ''; c.buyuYapildi && c.buyuYapildi(false); }
    etkiSil(c.ch, 'Invisibility'); setTimeout(() => { ozEkle({ ad: '👁 Invisibility bitti', toplam: '👁', detay: 'Saldırdın ya da büyü yaptın.' }); c.kaydet(); c.yenile(); }, 0); return r;
  };
  /* tur sonu ve tur başı */
  const _ts = gorunmezTurSonu; gorunmezTurSonu = function (c) { const r = _ts.apply(this, arguments); etkiL(c.ch).filter(e => etkiT(e).turSonu).forEach(e => { etkiSil(c.ch, e.ad); c.kaydet(); }); return r; };
  const _es = ekoSifirla; ekoSifirla = function (c, yeniTur) {
    const r = _es.apply(this, arguments); if (!c) return r; const E = ekoAl(c); delete E.haste;
    const h = yeniTur && etkiVar(c.ch, 'Heroism'); if (h) { const o = c.ch.oyun, v = parseInt(o.gecici) || 0; if ((+h.n || 0) > v) { o.gecici = +h.n; o.etkiKah = +h.n; } }
    return r;
  };
  /* Doğuştan Efsun: büyü saldırıları; İri Biçim: GÜÇ ve Atletizm kontrolleri avantajlı */
  const _at = ozAt; ozAt = function (el) {
    const d = (el && el.dataset) || {}, c = tpBaglam(); let ad = '';
    if (c && d.rTur === 'saldiri' && d.rSald === 'buyu' && etkiVar(c.ch, 'Doğuştan Efsun')) ad = 'Doğuştan Efsun';
    if (c && d.rTur === 'kontrol' && etkiVar(c.ch, 'İri Biçim') && [YETENEK_AD.STR + ' kontrolü', BECERILER.athletics.ad].includes(d.rAd)) ad = 'İri Biçim';
    if (!ad) return _at.apply(this, arguments);
    const m0 = OZ.mod, g0 = OZ.gecmis[0]; OZ.mod = m0 === 'dezavantaj' ? 'normal' : 'avantaj';
    try { return _at.apply(this, arguments); } finally { OZ.mod = m0; const g = OZ.gecmis[0]; if (g && g !== g0) { g.detay = (g.detay || '') + `<br><small>✨ ${ad}: avantaj</small>`; ozPanel(); } }
  };
  /* etki düğmeleri: Haste ek saldırısı, Expeditious Retreat Atılması, Mirror Image kopyası */
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('[data-tp-etki-is]'); if (!b) return; ev.stopPropagation();
    const c = tpBaglam(); if (!c) return; const e = etkiVar(c.ch, b.dataset.tpEtkiIs), s = hesapla(c.ch), E = ekoAl(c); if (!e) return;
    if (e.ad === 'Haste') {
      if (E.haste) { alert('Haste eylemi bu tur kullanıldı.'); return; } E.haste = 1; E.serbest = (E.serbest || 0) + 1;
      return ykBitir(c, { ad: '⚡ Haste eylemi', toplam: '+1', detay: 'Sıradaki silah saldırın eylemini harcamaz.' });
    }
    if (e.ad === 'Expeditious Retreat') {
      if (!ekoIzin(c, 'b', 'Atılma')) return; OZ._ekoBekle = { tur: 'b' }; const h = hareketHizi(c.ch, s); E.ftEk = (E.ftEk || 0) + h;
      return ykBitir(c, { ad: '🏃 Expeditious Retreat: Atılma', toplam: `+${h} ft`, detay: '' });
    }
    let tut, z; if (s.k24) { z = Array.from({ length: e.n }, () => ozZar(6)); tut = z.some(x => x >= 3); } else { z = [ozZar(20)]; tut = z[0] >= [11, 8, 6][e.n - 1]; }
    const kzs = 10 + s.mod.DEX; const yok = tut && (s.k24 || confirm(`Saldırı bir kopyaya gitti. Saldırı zarı kopyanın ZS'sini (${kzs}) tutturdu mu?`));
    if (yok) e.n--; if (e.n < 1) etkiSil(c.ch, e.ad);
    ykBitir(c, { ad: '🪞 Mirror Image', toplam: tut ? 'kopya' : 'sen', detay: esc(`${s.k24 ? z.length + 'd6' : 'd20'}[${z.join(', ')}] · ${tut ? 'saldırı kopyaya gitti, sana isabet etmez' + (yok ? `; kopya yok oldu, kalan ${e.n}` : '; kopya duruyor') : 'saldırı sana geldi'}`) });
  }, true);
  /* 2014 False Life (5.5'i oyun24.js yapar) */
  const _by = ozBuyuYap; ozBuyuYap = function (ad, yol, sv) {
    const g0 = OZ.gecmis[0], r = _by.apply(this, arguments), c = tpBaglam(); if (ad !== 'False Life' || !c || K24(c.ch) || OZ.gecmis[0] === g0) return r;
    const o = c.ch.oyun, z = ozIfade(`1d4+${4 + 5 * Math.max(0, (+sv || 1) - 1)}`); o.gecici = Math.max(parseInt(o.gecici) || 0, z.toplam);
    ykBitir(c, { ad: '🛡 False Life', toplam: z.toplam, detay: esc(`${z.detay} · geçici CP ${o.gecici}`) }); return r;
  };
}
/* Göksel Açılış: üç biçimden biri */
function gokselSec(cb) {
  const m = document.getElementById('modal'), ic = document.getElementById('modal-icerik');
  ic.innerHTML = '<h3>Göksel Açılış</h3><p>Hangi biçim? Hepsi 1 dakika sürer ve turda bir kez hasarına yeterlilik bonusunu ekler.</p><div class="oz-secenek"><button type="button" class="dugme">🪽 Göksel Kanatlar: hızın kadar uçma</button><button type="button" class="dugme">☀ İçsel Işıma: tur sonunda 10 ft içindekilere ışıltı hasarı</button><button type="button" class="dugme">💀 Nekrotik Kefen: 10 ft içindekiler korkabilir</button></div>';
  ic.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => { m.hidden = true; cb(i + 1); })); m.hidden = false;
}
