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
  'Stoneskin': { hedef: 1, yazi: () => (SURUM24.k24 ? 'ezme, delme, kesme direnci' : 'büyüsüz ezme, delme, kesme direnci') },
  'Protection from Poison': { hedef: 1, yazi: () => 'zehirlenme kalkar; zehir direnci, zehirlenme kurtarması avantajlı' },
  'Enlarge/Reduce': { hedef: 1, istemsiz: true, deger: () => (confirm('Büyütme mi yapıyorsun?\n\nTamam: büyüt. İptal: küçült.') ? 1 : 2), yazi: e => (e.n === 2 ? 'küçüldü: GÜÇ kontrol ve kurtarması dezavantajlı, silah hasarı −1d4' : e.n === 1 ? 'büyüdü: GÜÇ kontrol ve kurtarması avantajlı, silah hasarı +1d4' : 'bir boy büyür ya da küçülür') },
  "Heroes' Feast": { hedef: 12, deger: () => ozIfade('2d10').toplam, hp: true, yazi: e => `CP ve üst sınırı +${e.n}, korkmaz` + (SURUM24.k24 ? '' : ', BİL kurtarma avantajlı') },
  'Heroism': { hedef: 1, cok: true, deger: (s, sv, m) => Math.max(1, m), yazi: e => `tur başında ${e.n} geçici CP, korkmaz` },
  'Armor of Agathys': { kendi: true, deger: (s, sv) => 5 * sv, gecici: true, yazi: e => `geçici CP ${e.n}; o bitmeden yakından vurana ${e.n} soğuk hasarı` },
  'Blur': { kendi: true, yazi: () => 'sana saldırılar dezavantajlı' },
  'Mirror Image': { kendi: true, deger: () => 3, yazi: e => `${e.n} kopya`, is: 'saldırı geldi', isNot: 'Sana saldırı isabet edince (2014: saldırı gelince) bas: kopyaya mı gittiğine zar karar verir. Kör ya da gerçek görüşle saldırana işlemez' },
};
/* 5.5 sınıf ve tür yetenekleri (yalnızca kullanana) */
const YETENEK_ETKI = {
  'Slow': { zs: -2, yazi: () => 'ZS ve ÇEV kurtarması −2, hız yarı, tepki yok; turunda ya eylem ya bonus eylem' },
  'Confusion': { yazi: () => 'tepki yok; tur başında 1d10: 1 rastgele yürür, 2–6 bir şey yapmaz, 7–8 rastgele birine saldırır, 9–10 serbest' },
  "Otto's Irresistible Dance": { hiz0: true, yazi: () => 'dans ediyor: hızı 0, saldırıları ve ÇEV kurtarması dezavantajlı, ona saldırılar avantajlı; eylemiyle BİL kurtarmasını başarırsa × ile kaldırın' },
  'Staggering Smite': { yazi: () => 'sıradaki turunun sonuna dek saldırı ve kontrolleri dezavantajlı, tepki yok' },
  'Power Word Stun': { hiz0: true, yazi: () => 'hızı 0, büyücünün sıradaki turunun başına dek' },
  'Feeblemind': { yazi: () => 'ZEK ve KAR 1; büyü yapamaz, büyülü eşya kullanamaz, konuşamaz; 30 günde bir ZEK kurtarması' },
  'Befuddlement': { yazi: () => 'büyü yapamaz, Büyü eylemi kullanamaz; 30 günde bir ZEK kurtarması' },
  'Doğuştan Efsun': { sure: 10, yazi: () => 'efsuncu büyü KZ +1, büyü saldırıları avantajlı' },
  'Göksel Açılış': { sure: 10, ucma: (s, e) => (e.n === 1 ? s.hiz : 0), yazi: e => ['kanatlar: uçma', 'ışıma: tur sonunda 10 ft içindekilere hasar', 'nekrotik kefen'][e.n - 1] + '; turda bir kez ek hasar' },
  'İri Biçim': { sure: 100, hiz: 10, yazi: () => 'hız +10 ft, GÜÇ kontrolleri avantajlı' },
  'Ejder Kanatları': { sure: 600, ucma: () => 60, yazi: () => 'uçma 60 ft' },
  'Ejder Uçuşu': { sure: 100, ucma: s => s.hiz, yazi: () => 'uçma (yürüme hızın kadar)' },
  'Tanrıların Öfkesi': { sure: 10, ucma: s => s.hiz, yazi: () => 'uçma; nekrotik, psişik, ışıltı direnci' },
  'Haste yorgunluğu': { yazi: () => 'sonraki turunun sonuna dek hareket ve eylem yok' },
  'Psi Sıçrayışı': { sure: 1, turSonu: true, ucma: s => 2 * s.hiz, yazi: () => 'tur sonuna dek iki kat hızla uçma' },
};
const etkiT = e => (e && e.etki && (BUYU_ETKI[e.ad] || YETENEK_ETKI[e.ad])) || null;
const etkiL = ch => { const L = ((ch && ch.oyun) || {}).etkiler; return Array.isArray(L) ? L.filter(etkiT) : []; };
const etkiVar = (ch, ad) => etkiL(ch).find(e => e.ad === ad) || null;
function etkiYazi(e) { const T = etkiT(e); return T ? T.yazi(e) : ''; }

/* ---- oyuncu (ch.oyun), yaratık (inisiyatif kaydı) ve yoldaş (ch.yoldaslar[i]) aynı alanları kullanır */
const ETKI_BAGISIK = { 'Korkmuş': ['Heroism', "Heroes' Feast"], 'Zehirlenmiş': ["Heroes' Feast"] }, HASTE_SON = 'Haste yorgunluğu', BLUR_ETIKET = 'Bulanık (Blur)';
const etkiSahip = h => (!h ? null : h.k ? (h.k.ch.oyun = h.k.ch.oyun || {}) : h.x ? h.x._y || h.x : null);
const etkiO = (o, ad) => etkiVar({ oyun: o }, ad);
function etkiBagisik(h, d) { const o = etkiSahip(h), e = o && (ETKI_BAGISIK[d] || []).map(ad => etkiO(o, ad)).find(Boolean); return e ? e.ad : ''; }
/* sahibi şu an savaş listesinde mi */
function etkiSavasta(o) {
  if (typeof dm !== 'undefined') return ((dm.ini || {}).liste || []).some(x => { if (x === o) return true; const k = x.kid && kBul(x.kid); return !!k && (k.ch.oyun === o || (k.ch.yoldaslar || []).includes(o)); });
  return typeof ES !== 'undefined' && !!ES.ini && (ES.ini.liste || []).some(x => x.esId ? x.esId === ch.esId : x.ad === ch.ad) && (ch.oyun === o || (ch.yoldaslar || []).includes(o));
}
/* etkilerin durumlara ve geçici CP'ye işlenişi */
function etkiOrtak(o, k24) {
  if (!Array.isArray(o.etkiler)) o.etkiler = [];
  const sil = ad => { o.etkiler = o.etkiler.filter(e => !(e.etki && e.ad === ad)); };
  const durum = (bayrak, d, var_, kalsin) => {
    if (var_ && !o[bayrak]) { if (!(o.durumlar || []).includes(d)) { o[bayrak] = 1; o.durumlar = [...(Array.isArray(o.durumlar) ? o.durumlar : []), d]; } }
    else if (!var_ && o[bayrak]) { delete o[bayrak]; if (!kalsin) o.durumlar = (o.durumlar || []).filter(z => z !== d); }
  };
  // Armor of Agathys geçici CP bitince biter; Heroism (2014) bitince verdiği geçici CP de gider
  if (!(parseInt(o.gecici) > 0) && etkiO(o, 'Armor of Agathys')) sil('Armor of Agathys');
  if (o.etkiKah && !etkiO(o, 'Heroism')) { if (!k24 && (parseInt(o.gecici) || 0) <= o.etkiKah) o.gecici = ''; delete o.etkiKah; }
  // Haste bitince: sonraki turunun sonuna dek hareket ve eylem yok (5.5: Etkisiz)
  if (etkiO(o, 'Haste')) o.etkiHaste = 1;
  else if (o.etkiHaste) { delete o.etkiHaste; if (etkiSavasta(o)) o.etkiler = o.etkiler.filter(e => e.ad !== HASTE_SON).concat([{ id: tpId(), etki: true, ad: HASTE_SON, n: 0, zar: '', turler: [], kons: false, kimden: 'Haste' }]); }
  if (etkiO(o, HASTE_SON) && !etkiSavasta(o)) sil(HASTE_SON);
  durum('etkiBitkin', 'Etkisiz', k24 && !!etkiO(o, HASTE_SON));
  durum('etkiGor', 'Görünmez', etkiL({ oyun: o }).some(e => etkiT(e).gorunmez), o.gorunmez || o.saklandi || o.bosBeden || (o.buyuDurum || []).some(z => z.d === 'Görünmez'));
  Object.keys(ETKI_BAGISIK).forEach(d => { if ((o.durumlar || []).includes(d) && ETKI_BAGISIK[d].some(ad => etkiO(o, ad))) o.durumlar = o.durumlar.filter(z => z !== d); });
}
/* yaratığın ZS'si: giydiği zırh varsa Mage Armor işlemez */
function etkiYaratikZs(zs, y, L) {
  const v = ad => L.some(e => e.ad === ad), nt = String((y || {}).zsNot || '');
  if (v('Mage Armor') && y && (/doğal/i.test(nt) || !/zırh|deri|zincir|pullu|plaka|göğüslük/i.test(nt))) zs = Math.max(zs, 13 + Math.floor((y.puan[1] - 10) / 2));
  L.forEach(e => { zs += etkiT(e).zs || 0; });
  return v('Barkskin') ? Math.max(zs, SURUM24.k24 ? 17 : 16) : zs;
}
/* Freedom of Movement: büyü hızı düşüremez */
const etkiHiz0 = (e, L) => !!(etkiT(e) || {}).hiz0 && !(e.ad === 'Power Word Stun' && L.some(z => z.ad === DS_OZGUR));
const etkiHiz = (h, L) => L.some(e => e.ad === HASTE_SON || etkiHiz0(e, L)) ? 0 : Math.max(0, h + L.reduce((t, e) => t + ((etkiT(e) || {}).hiz || 0), 0)) * (L.some(e => e.ad === 'Haste') ? 2 : 1) * (L.some(e => e.ad === 'Slow') && !L.some(e => e.ad === DS_OZGUR) ? 0.5 : 1);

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
  if ((o.etkiler || []).length || o.etkiHaste || o.etkiGor || o.etkiBitkin || o.etkiKah || o.dsKah || o.gvD) etkiOrtak(o, s.k24);
  const L = etkiL(ch); let kat = 1, hp = 0; s.ucma = s.formUcma || 0;
  const zsYaz = (ad, n) => { s.zs += n; s.zsAciklama = (s.zsAciklama || '') + `, ${ad} ${n < 0 ? '−' + -n : '+' + n}`; };
  L.forEach(e => { const T = etkiT(e); if (T.zs) zsYaz(e.ad, T.zs); if (T.hiz) s.hiz += T.hiz; if (e.ad === 'Haste') kat *= 2; if (e.ad === 'Slow') { if (!L.some(z => z.ad === DS_OZGUR)) kat /= 2; s.kurtarma.DEX -= 2; } if (T.hp) hp += +e.n || 0; });
  if (L.some(e => e.ad === 'Barkskin')) { const en = s.k24 ? 17 : 16; if (s.zs < en) { s.zs = en; s.zsAciklama = 'Barkskin'; } }
  s.hiz = Math.floor(s.hiz * kat); L.forEach(e => { const T = etkiT(e); if (T.ucma) s.ucma = Math.max(s.ucma, T.ucma(s, e)); });
  if (L.some(e => e.ad === 'Doğuştan Efsun')) { const ana = s.buyuDC; (s.tumBuyu || []).forEach(b => { if (/Efsuncu/i.test(b.sinifAd || '')) { const eski = b.dc; b.dc += 1; if (ana === eski) s.buyuDC = ana + 1; } }); }
  s.hp += hp;
  if (s.asiriYuk) { s.hiz = Math.min(s.hiz, 5); s.ucma = Math.min(s.ucma, 5); }
  if (typeof o.hp === 'number' && (+o.etkiHp || 0) > hp) o.hp = Math.min(o.hp, s.hp); // artış kalktı
  if (hp) o.etkiHp = hp; else delete o.etkiHp;
  return s;
}; }
if (typeof hizEngeli === 'function') { const _he = hizEngeli; hizEngeli = function (ch) { return _he.apply(this, arguments) || (etkiVar(ch, HASTE_SON) ? HASTE_SON : (etkiL(ch).find((e, i, L) => etkiHiz0(e, L)) || {}).ad || ''); }; }
/* uçan, yürüme hızı yerine uçma hızını kullanabilir */
if (typeof hareketHizi === 'function') { const _hh = hareketHizi; hareketHizi = function (ch, s) { const h = _hh.apply(this, arguments); return h > 0 ? Math.max(h, (s || hesapla(ch)).ucma || 0) : h; }; }
{ const _de = durumEtkisi; durumEtkisi = function (dz, tur, yet) {
  const r = _de.apply(this, arguments), L = ((dz && dz.etkiler) || []).filter(etkiT).map(e => e.ad);
  if (tur === 'kurtarma' && yet === 'DEX' && L.includes('Haste')) r.av.push('Haste');
  if (tur === 'kurtarma' && yet === 'WIS' && !dz.k24 && L.includes("Heroes' Feast")) r.av.push("Heroes' Feast");
  return r;
}; }
/* yeterliliksiz zırh, gürültülü zırh, ağır silah ve ağır yük dezavantajları (engine.js: zirhCeza, gizliDez, dez, agirYuk) */
function zirhDezAl(ch) { const s = ch && hesapla(ch); return s ? { ceza: s.zirhCeza ? s.zirhCeza + ': yeterlilik yok' : '', giz: s.gizliDez ? s.gizliDez + ' (ses çıkarır)' : '', yuk: s.agirYuk ? 'Ağır yük' : '', sald: s.saldirilar } : null; }
function zirhDezListe(Z, tur, yet, ad, sald) {
  const L = []; if (!Z) return L; let y = yet, giz = yet === 'stealth';
  if (tur === 'saldiri') {
    if (sald !== 'melee' && sald !== 'ranged') return L; const a = (Z.sald || []).find(x => ad.endsWith(x.ad)); if (a && a.dez) L.push(a.dez); y = 'STR';
  } else if (BECERILER[yet]) y = BECERILER[yet].y;
  else if (tur === 'kontrol' && !YETENEK_AD[yet]) {
    const b = Object.keys(BECERILER).filter(k => ad.endsWith(BECERILER[k].ad)).sort((p, q) => BECERILER[q].ad.length - BECERILER[p].ad.length)[0];
    if (b) { y = BECERILER[b].y; giz = b === 'stealth'; } else y = ad.endsWith('İnisiyatif') ? 'DEX' : Object.keys(YETENEK_AD).find(k => ad.endsWith(YETENEK_AD[k] + ' kontrolü')) || '';
  }
  if (Z.ceza && (y === 'STR' || y === 'DEX')) L.push(Z.ceza); if (Z.yuk && ['STR', 'DEX', 'CON'].includes(y)) L.push(Z.yuk); if (Z.giz && giz) L.push(Z.giz); return L;
}
{ const _od = ozDurumlar; ozDurumlar = function (ch) { const r = _od.apply(this, arguments); if (!ch || (typeof YJ !== 'undefined' && YJ.atis)) return r; let Z; return Object.defineProperty(Object.assign({}, r), 'zirhDez', { get: () => (Z === undefined ? (Z = zirhDezAl(ch)) : Z) }); }; }
{ const _de = durumEtkisi; durumEtkisi = function (dz, tur, yet) {
  const r = _de.apply(this, arguments), A = OZ._zirhAt && OZ._zirhAt.tur === tur ? OZ._zirhAt : null; if (!dz || (!yet && !A)) return r;
  zirhDezListe(dz.zirhDez, tur, yet || '', A ? A.ad : '', A ? A.sald : '').forEach(n => r.dez.push(n)); return r;
}; }
/* düğmeyle atılan beceri kontrolleri (Saklan, Kalkanla itme) */
function kontrolModu(c, beceri) { const e = durumEtkisi(ozDurumlar(c.ch), 'kontrol', beceri), mod = zarModuBirlestir(OZ.mod, e); return { mod, not: e.av.length || e.dez.length ? ` (${[...e.av.map(x => x + ': avantaj'), ...e.dez.map(x => x + ': dezavantaj')].join(', ')})` : '' }; }

/* Blur yapmış olana saldırı: DM kaydından, oyuncu savaş listesindeki etiketten bilir */
{ const _sd = saldiriDurumModu; saldiriDurumModu = function (a, b, yakin, ie, hedefAd) {
  const r = _sd.apply(this, arguments), h = hedefAd && typeof dm !== 'undefined' ? hedefAdla(hedefAd) : null; if ((b || []).includes(BLUR_ETIKET) || (h && etkiO(etkiSahip(h), 'Blur'))) r.dez.push('Blur'); return r;
}; }
/* DM: etkiden gelen hasar dirençleri */
if (typeof dm !== 'undefined' && typeof oyuncuDirencleri === 'function') { const _od = oyuncuDirencleri; oyuncuDirencleri = function (k) {
  const L = _od.apply(this, arguments); if (etkiVar(k.ch, 'Tanrıların Öfkesi')) L.push({ t: ['nekrotik', 'psişik', 'ışıyan'], ad: 'Tanrıların Öfkesi' });
  if (K24(k.ch) && etkiVar(k.ch, "Heroes' Feast")) L.push({ t: ['zehir'], ad: "Heroes' Feast" }); return L;
}; }
/* uzun dinlenmede hepsi, kısa dinlenmede (1 saat) süresi en çok 1 saat olanlar biter */
{ const _ky = kaynakYenile; kaynakYenile = function (ch, s, tur) {
  const r = _ky.apply(this, arguments), o = ch.oyun || {}, uzun = ['Mage Armor', 'Aid', "Heroes' Feast", 'Death Ward', 'Foresight', 'Mind Blank', DS_DIRILIS, GV_MEYVE];
  /* Mind Blank ve Goodberry 24 saat sürer: ilk uzun dinlenmeyi atlatır; diriliş bitkinliği her uzun dinlenmede 1 azalır */
  const kalir = e => (e.ad === 'Mind Blank' || e.ad === GV_MEYVE ? !e.gece && !!(e.gece = 1) : e.ad === DS_DIRILIS && --e.n > 0);
  delete o.etkiHaste; if (Array.isArray(o.etkiler)) { o.etkiler = o.etkiler.filter(e => !e.etki || (tur !== 'uzun' ? e.kons || uzun.includes(e.ad) : kalir(e))); hesapla(ch); }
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
  const _ts = gorunmezTurSonu; gorunmezTurSonu = function (c) { const r = _ts.apply(this, arguments); etkiL(c.ch).filter(e => etkiT(e).turSonu || (e.ad === HASTE_SON && e.basladi)).forEach(e => { etkiSil(c.ch, e.ad); c.kaydet(); }); return r; };
  const _es = ekoSifirla; ekoSifirla = function (c, yeniTur) {
    const r = _es.apply(this, arguments); if (!c) return r; const E = ekoAl(c); delete E.haste;
    const y = yeniTur && etkiVar(c.ch, HASTE_SON); if (y) y.basladi = 1;
    const h = yeniTur && etkiVar(c.ch, 'Heroism'); if (h) { const o = c.ch.oyun, v = parseInt(o.gecici) || 0; if ((+h.n || 0) > v) { o.gecici = +h.n; o.etkiKah = +h.n; } }
    return r;
  };
  { const _iz = ekoIzin; ekoIzin = function (c, tur, ne) { return ekoZorunlu() && c && etkiVar(c.ch, HASTE_SON) && (tur !== 't' || K24(c.ch)) ? ekoUyar('💤 Haste bitti: sonraki turunun sonuna kadar hareket edemez, eylem yapamazsın.') : _iz.apply(this, arguments); }; }
  /* Doğuştan Efsun: büyü saldırıları; İri Biçim: GÜÇ ve Atletizm kontrolleri avantajlı */
  const _at = ozAt; ozAt = function (el) {
    const d = (el && el.dataset) || {}, c = tpBaglam(); let ad = ''; const once = OZ._zirhAt; OZ._zirhAt = d.rTur ? { tur: d.rTur, ad: d.rAd || '', sald: d.rSald || '' } : null;
    try { return zirhliAt.apply(this, arguments); } finally { OZ._zirhAt = once; }
  };
  const zirhliAt = function (el) {
    const d = (el && el.dataset) || {}, c = tpBaglam(); let ad = '';
    if (c && d.rTur === 'saldiri' && d.rSald !== 'buyu' && !ksIkiEl(c, d.rAd)) return;
    if (c && d.rTur === 'saldiri' && d.rSald === 'buyu' && etkiVar(c.ch, 'Doğuştan Efsun')) ad = 'Doğuştan Efsun';
    if (c && d.rTur === 'kontrol' && etkiVar(c.ch, 'İri Biçim') && [YETENEK_AD.STR + ' kontrolü', BECERILER.athletics.ad].includes(d.rAd)) ad = 'İri Biçim';
    if (!ad) return _at.apply(this, arguments);
    const m0 = OZ.mod, g0 = OZ.gecmis[0]; OZ.mod = m0 === 'dezavantaj' ? 'normal' : 'avantaj';
    try { return _at.apply(this, arguments); } finally { OZ.mod = m0; const g = OZ.gecmis[0]; if (g && g !== g0) { g.detay = (g.detay || '') + `<br><small>✨ ${ad}: avantaj</small>`; ozPanel(); } }
  };
  /* etki düğmeleri: Haste ek saldırısı, Expeditious Retreat Atılması, Mirror Image kopyası */
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('[data-tp-etki-is]'); if (!b) return; ev.stopPropagation();
    const c = tpBaglam(); if (!c) return; const e = etkiVar(c.ch, b.dataset.tpEtkiIs), s = hesapla(c.ch), E = ekoAl(c); if (!e) return; if (DS_IS[e.ad]) return DS_IS[e.ad](c, e, s, E);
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
  { const _ba = ozBuyuAc; ozBuyuAc = function (ad) { return ksBuyuIzin(tpBaglam(), ad) ? _ba.apply(this, arguments) : undefined; }; }
  { const _bz = ozBuyuYap; ozBuyuYap = function (ad) { return ksBuyuIzin(tpBaglam(), ad) ? _bz.apply(this, arguments) : undefined; }; }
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


/* ======================= yaratık, NPC ve yoldaş üzerindeki etkiler ======================= */
/* oyuncu: "kime?" listesine savaştaki yaratıklar ve haritadaki yoldaşlar */
function etkiDisi() {
  if (typeof ES === 'undefined' || ES.durum !== 'acik') return []; const L = [];
  const ekle = (ad, not) => { if (ad && !L.some(x => x.ad === ad)) L.push({ ad, not }); };
  (((ES.harita || {}).jetonlar) || []).filter(j => j.yoldas).forEach(j => ekle(j.ad, 'yoldaş'));
  (((ES.ini || {}).liste) || []).filter(x => !x.oyuncu).forEach(x => ekle(x.ad, 'yaratık / NPC'));
  return L;
}
/* yoldaşın ZS, CP ve hızı iki sayfada da buradan geçer */
if (typeof yoldasHesapla === 'function') { const _yh = yoldasHesapla; yoldasHesapla = function (c, s, kayit) {
  const h = _yh.apply(this, arguments); if (!h || !kayit || !(Array.isArray(kayit.etkiler) || kayit.etkiHaste || kayit.etkiGor || kayit.etkiBitkin || kayit.gvD)) return h;
  etkiOrtak(kayit, s ? s.k24 : SURUM24.k24); const L = etkiL({ oyun: kayit }); if (!L.length) return h;
  h.zs = etkiYaratikZs(h.zs, h.y, L); h.hiz = String(h.hiz).replace(/(\d+)(\s*ft)/g, (_, n, f) => etkiHiz(+n, L) + f) + (L.some(e => e.ad === 'Fly') ? ', uçma 60 ft' : '');
  const ek = L.reduce((t, e) => t + (etkiT(e).hp ? +e.n || 0 : 0), 0); if (ek) { h.hpMax += ek; if (kayit.hp == null || kayit.hp === '') h.hp = h.hpMax; }
  return h;
}; }

if (typeof dm !== 'undefined') {
  window.etkiYoldaslar = () => dm.karakterler.flatMap(k => ((k.ch && k.ch.yoldaslar) || []).filter(y => y && (y.etkiler || []).length));
  /* yaratık kaydına işle: ZS ve en yüksek CP farkı saklanır, etki kalkınca geri alınır */
  window.etkiYaratikIsle = function (x) {
    if (!x || x.kid || x.yoldas || !((x.etkiler || []).length || x.etkiZs || x.etkiHp || x.etkiGor || x.etkiBitkin || x.etkiHaste || x.etkiKah || x.dsKah || x.gvD)) return;
    etkiOrtak(x, SURUM24.k24); const L = etkiL({ oyun: x }), y = x.yad ? yaratikBul(x.yad) : null;
    const taban = (parseInt(x.zs) || 0) - (x.etkiZs || 0), zs = x.zs == null || x.zs === '' ? null : etkiYaratikZs(taban, y, L);
    if (zs != null) { x.zs = zs; if (zs !== taban) x.etkiZs = zs - taban; else delete x.etkiZs; }
    const hp = L.reduce((t, e) => t + (etkiT(e).hp ? +e.n || 0 : 0), 0), once = x.etkiHp || 0;
    if (hp !== once && x.maxhp != null) { x.maxhp += hp - once; if (x.hp != null && hp < once) x.hp = Math.min(x.hp, x.maxhp); }
    if (hp) x.etkiHp = hp; else delete x.etkiHp;
  };
  window.etkiKurH = function (h, E) {
    if (h.k) return etkiKur(h.k.ch, E);
    const o = etkiSahip(h), T = etkiT(E), eski = etkiO(o, E.ad), fark = T.hp ? Math.max(0, E.n - (eski ? +eski.n || 0 : 0)) : 0;
    if (fark && h.x.hp != null) h.x.hp = h.x.hp + fark;
    o.etkiler = (Array.isArray(o.etkiler) ? o.etkiler : []).filter(e => e.ad !== E.ad).concat([E]);
    if (T.gecici) o.gecici = Math.max(parseInt(o.gecici) || 0, E.n);
    etkiYaratikIsle(o === h.x ? o : null);
  };
  /* yaratığın yaptığı büyü */
  window.etkiNpc = function (h, ad, kim, sv) {
    const T = Object.prototype.hasOwnProperty.call(BUYU_ETKI, ad) ? BUYU_ETKI[ad] : null; if (!T) return false;
    const x = dm.ini.liste.find(z => z.ad === kim && !z.kid), y = x && x.yad ? yaratikBul(x.yad) : null, bb = BUYU_BUL[ad] || {};
    const E = { id: tpId(), etki: true, ad, n: T.deger ? T.deger({}, Math.max(+sv || 0, bb.seviye || 1), y ? Math.max(...y.puan.slice(3).map(yMod)) : 3) : 0, zar: '', turler: [], tek: false, kons: false, dmKons: !!bb.kons, kimden: kim, kaynakEsId: 'dm' };
    etkiKurH(h, E); kayitEkle({ kim: h.ad, ne: `✨ ${ad}`, detay: etkiYazi(E) + (bb.kons ? ' · konsantrasyon sürdükçe' : ''), toplam: '▲', oyuncu: !!h.k }); ES.cizBekle = true; return true;
  };
  /* yaratığın konsantrasyonuna bağlı etkiler; sonra bütün yaratıklar güncellenir */
  window.etkiDuzen = function () {
    let degisti = false;
    [...dm.karakterler.map(k => ({ ad: k.ch.ad, o: k.ch.oyun || {}, k })), ...dm.ini.liste.filter(x => !x.kid).concat(etkiYoldaslar()).map(x => ({ ad: x.ad || x.yad, o: x }))].forEach(({ ad, o, k }) => {
      if (!(o.etkiler || []).some(e => e.dmKons)) return;
      const giden = o.etkiler.filter(e => { if (!e.dmKons) return false; const x = dm.ini.liste.find(z => z.ad === e.kimden && !z.kid); if (x && x.kons === e.ad && !(x.hp <= 0 && x.hp != null)) { e.goruldu = true; return false; } return !!e.goruldu; });
      if (!giden.length) return; o.etkiler = o.etkiler.filter(e => !giden.includes(e)); degisti = true; if (k) hesaplaK(k);
      kayitEkle({ kim: ad, ne: `${giden.map(e => e.ad).join(', ')} sona erdi`, detay: `${giden[0].kimden}: konsantrasyon bitti`, toplam: '✓', oyuncu: true });
    });
    dm.ini.liste.forEach(etkiYaratikIsle); return degisti;
  };
  { const _k = tpEtkiKonsKontrol; tpEtkiKonsKontrol = function () { const a = _k.apply(this, arguments), b = etkiDuzen(); return a || b; }; }
  { const _c = ciz; ciz = function () { try { etkiDuzen(); } catch (e) { console.warn('etki', e); } return _c.apply(this, arguments); }; }

  /* Invisibility: saldıran ya da büyü yapan yaratık görünür olur */
  window.etkiSaldirdi = function (x) {
    const e = x && !x.kid && etkiO(x, 'Invisibility'); if (!e) return;
    x.etkiler = x.etkiler.filter(z => z !== e); if (e.dmKons && e.kimden === x.ad && x.kons === e.ad) x.kons = '';
    etkiYaratikIsle(x); kayitEkle({ kim: x.ad, ne: '👁 Invisibility bitti', detay: 'saldırdı ya da büyü yaptı', toplam: '👁', oyuncu: true });
  };
  /* korkmaz, zehirlenmez */
  { const _hd = hedefDurum; hedefDurum = function (h, d, ekle) {
    const b = ekle && etkiBagisik(h, d); if (b) { kayitEkle({ kim: h.ad, ne: `✨ ${b}: ${d} olmadı`, detay: 'etki sürdükçe bağışık', toplam: '🛡' }); return; } return _hd.apply(this, arguments);
  }; }
  { const _bv = buyuDurumVer; buyuDurumVer = function (ie, durumlar, bilgi) { return _bv.call(this, ie, durumlar.filter(d => !etkiBagisik({ x: ie }, d)), bilgi); }; }

  /* Armor of Agathys: yakından vuran soğuk hasarı alır. etkiKarsi hasardan önce, etkiKarsiVur sonra çağrılır */
  const KARSI = new WeakMap(), kAnah = h => (h.k ? h.k.ch.oyun : etkiSahip(h)) || h;
  window.etkiKarsi = function (h) { const o = etkiSahip(h), e = o && parseInt(o.gecici) > 0 && etkiO(o, 'Armor of Agathys'); return e ? Object.assign({}, e) : null; };
  window.etkiKarsiVur = function (e, h, v) {
    const dv = hasarVer(v, e.n, { parca: [[e.n, 'soğuk']], buyu: true, buyuAd: e.ad }); KARSI.set(kAnah(h), { e, v, mk: dv.mk });
    kayitEkle({ kim: h.ad, ne: `❄ Armor of Agathys → ${v.ad}: ${dv.mk} soğuk hasarı`, detay: `yakından vurdu${dv.not} · kalan CP ${dv.kalan ?? '?'}`, toplam: dv.mk, oyuncu: true });
  };
  /* vuruşun hasarı geri alınırsa kalkan sürer; vuruş ıskaya dönerse soğuk hasarı da geri alınır */
  { const _hg = hedefGeri; hedefGeri = function (h) { const r = _hg.apply(this, arguments), K = h && KARSI.get(kAnah(h)), o = K && etkiSahip(h); if (o && parseInt(o.gecici) > 0 && !etkiO(o, K.e.ad)) o.etkiler = (o.etkiler || []).concat([K.e]); return r; }; }
  { const _yg = yEtkiGeri; yEtkiGeri = function (P, h) {
    const r = _yg.apply(this, arguments), K = P && h && KARSI.get(kAnah(h)); if (!K || K.v.ad !== P.kim) return r; KARSI.delete(kAnah(h));
    if (K.mk) { hedefGeri(K.v, K.mk); kayitEkle({ kim: h.ad, ne: `↩ Armor of Agathys: ${K.v.ad} ${K.mk} CP geri aldı`, detay: 'saldırı ıskaladı', toplam: '↩', oyuncu: true }); } return r;
  }; }

  /* oyuncunun saldırısı: Mirror Image kopyaları ve Armor of Agathys */
  { const _ih = esIsabetHesapla; esIsabetHesapla = function (hedefler, sd, esId) {
    const L = _ih.apply(this, arguments);
    L.forEach(s => {
      const h = hedefAdla(s.ad), o = h && etkiSahip(h); if (!o) return; const m = h.x && etkiO(o, 'Mirror Image');
      if (m && (s.vurdu || !SURUM24.k24) && !gvAldanmaz(esId, h, Array.isArray(sd.yakin) ? sd.yakin.includes(s.ad) : sd.sald === 'melee')) {
        const z = SURUM24.k24 ? Array.from({ length: m.n }, () => ozZar(6)) : [ozZar(20)], tut = SURUM24.k24 ? z.some(n => n >= 3) : z[0] >= [11, 8, 6][m.n - 1], y = h.x.yad ? yaratikBul(h.x.yad) : null;
        if (tut) {
          const yok = SURUM24.k24 || +sd.nat === 20 || (+sd.nat !== 1 && +sd.toplam >= 10 + (y ? yMod(y.puan[1]) : 0)); s.vurdu = false; s.kritik = false; if (yok) m.n--; if (m.n < 1) o.etkiler = o.etkiler.filter(e => e !== m);
          kayitEkle({ kim: s.ad, ne: `🪞 Mirror Image: saldırı kopyaya gitti`, detay: `${SURUM24.k24 ? z.length + 'd6' : 'd20'}[${z.join(', ')}] · ${yok ? 'kopya yok oldu, kalan ' + m.n : 'kopya duruyor'}`, toplam: '🪞', oyuncu: true });
        }
      }
      const vuran = esId && esDmKarakter(esId), yakin = Array.isArray(sd.yakin) ? sd.yakin.includes(s.ad) : sd.sald === 'melee', kars = s.vurdu && yakin && vuran && !(h.k && h.k === vuran) ? etkiKarsi(h) : null;
      if (kars) etkiKarsiVur(kars, h, { k: vuran, ad: vuran.ch.ad });
    });
    return L;
  }; }
  { const _ig = esIniGorunum; esIniGorunum = function () {
    const r = _ig.apply(this, arguments); if (r) dm.ini.liste.forEach((x, i) => { const k = x.kid && kBul(x.kid); if (r.liste[i] && etkiO((k ? k.ch.oyun : x) || {}, 'Blur')) r.liste[i].durumlar = [...r.liste[i].durumlar, BLUR_ETIKET]; }); return r;
  }; }

  /* İçsel Işıma: turunun sonunda 10 ft içindeki herkese yeterlilik bonusu kadar ışıltı hasarı */
  window.etkiIsima = function (k) {
    const pb = hesaplaK(k).pb, J = hrDmJetonlar(), ben = J.find(j => j.ad === k.ch.ad), H = hrDm();
    const L = ben && H.konum[ben.ad] ? J.filter(j => j !== ben && !j.bekle && !j.npc && H.konum[j.ad] && mzMesafe(ben, j) <= 10).map(j => hedefAdla(j.ad)).filter(h => h && (h.k ? mevcutHP(h.k, hesaplaK(h.k)) > 0 : !(h.x.hp != null && h.x.hp <= 0))) : null;
    const haritali = typeof dmHaritali === 'function' ? dmHaritali() : true;
    if (L && haritali && !L.length) return;
    const satir = { kim: k.ch.ad, hid: tpHid(), hasar: pb, parca: [[pb, 'ışıyan']], uyg: {}, kalan: {}, oran: {}, toplam: pb, oyuncu: true, ne: '☀ İçsel Işıma: 10 ft içindekilere ' + pb + ' ışıltı hasarı', detay: 'tur sonu' };
    if (L && haritali) { satir.hedef = L.map(h => h.ad); L.forEach(h => { const dv = hasarVer(h, pb, { parca: [[pb, 'ışıyan']] }); satir.uyg[h.ad] = dv.mk; satir.kalan[h.ad] = dv.kalan; satir.oran[h.ad] = dv.mk / pb; if (dv.not) satir.detay += ` · ${h.ad}${dv.not.replace(' · ', ' ')}`; }); }
    else { satir.hedef = dm.ini.liste.filter(x => !x.kid && !(x.hp != null && x.hp <= 0)).map(x => x.ad); satir.detay = 'harita yok: 10 ft içindekilere aşağıdan uygula'; }
    kayitEkle(satir);
  };
  { const _ii = iniIlerle; iniIlerle = function () {
    const bul = x => { const k = x && x.kid && kBul(x.kid); return !x ? [] : k ? [{ o: k.ch.oyun = k.ch.oyun || {}, k, ad: k.ch.ad }, ...(k.ch.yoldaslar || []).filter(y => y && y.etkiler).map(y => ({ o: y, ad: y.ad || y.yad }))] : [{ o: x, ad: x.ad, x }]; };
    const cikan = dm.ini.liste[dm.ini.sira];
    bul(cikan).forEach(({ o, k, ad }) => {
      const g = k && etkiO(o, 'Göksel Açılış'); if (g && g.n === 2) try { etkiIsima(k); } catch (e) { console.warn('ışıma', e); }
      const y = etkiO(o, HASTE_SON); if (y && y.basladi) { o.etkiler = o.etkiler.filter(e => e !== y); if (k) hesaplaK(k); else if (o === cikan) etkiYaratikIsle(o); else etkiOrtak(o, SURUM24.k24); kayitEkle({ kim: ad, ne: `💤 ${HASTE_SON} geçti`, detay: '', toplam: '✔', oyuncu: true }); }
    });
    const r = _ii.apply(this, arguments);
    bul(dm.ini.liste[dm.ini.sira]).forEach(({ o, k }) => {
      const y = etkiO(o, HASTE_SON); if (y) y.basladi = 1;
      const h = !(k && tpBaglanti(k)) && etkiO(o, 'Heroism'); if (h && (+h.n || 0) > (parseInt(o.gecici) || 0)) { o.gecici = +h.n; o.etkiKah = +h.n; } // bağlı oyuncu kendi sayfasında alır
    });
    dm.ini.liste.forEach(etkiYaratikIsle); return r;
  }; }
  { const _sp = siradakiPanel; siradakiPanel = function () { const x = dm.ini.liste[dm.ini.sira], k = x && x.kid && kBul(x.kid); return (x && etkiO((k ? k.ch.oyun : x) || {}, HASTE_SON) ? `<div class="sp-satir srp-uyari">💤 <b>${esc(x.ad)}: Haste bitti.</b> Bu tur hareket edemez, eylem yapamaz.</div>` : '') + _sp.apply(this, arguments); }; }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-etki-kaldir]'); if (!b) return; e.stopPropagation(); const h = hedefAdla(b.dataset.kim), o = etkiSahip(h); if (!o) return;
    o.etkiler = (o.etkiler || []).filter(z => z.ad !== b.dataset.etkiKaldir); if (h.k) hesaplaK(h.k); else etkiYaratikIsle(h.x); dmKaydet(); ES.cizBekle = true; ciz();
  }, true);
}
