/* Oyun sayfasında tıkla-zar at, büyü yapma (yuva harcama) ve konsantrasyon takibi.
   index.html ve dm.html ortak kullanır. Sayfa, ozBagla(() => ({ ch, kaydet, yenile, kayit, buyuYapildi })) ile bağlanır. */
'use strict';

const OZ = { mod: 'normal', gecmis: [], baglam: null, ek: {}, sayac: 0, bekleyen: {}, hedefler: [], hedefBilgi: null, serbestIfade: '' };

/* ---------- durumlar (2014) ve zarlara etkileri — DM paneli ile ortak */
const DURUMLAR = ['Kör', 'Büyülenmiş', 'Sağır', 'Korkmuş', 'Yakalanmış', 'Etkisiz', 'Görünmez', 'Felçli', 'Taşlaşmış', 'Zehirlenmiş', 'Yerde', 'Kısıtlanmış', 'Sersemlemiş', 'Bilinçsiz'];
const DURUM_ACIKLAMA = {
  'Kör': 'Göremez; görmeye dayalı kontrolleri otomatik başarısız. Saldırıları dezavantajlı, ona yapılan saldırılar avantajlı.',
  'Büyülenmiş': 'Büyüleyene saldıramaz ve onu zararlı etkilerle hedefleyemez; büyüleyen, onunla sosyal kontrollerde avantajlı.',
  'Sağır': 'Duyamaz; işitmeye dayalı kontrolleri otomatik başarısız.',
  'Korkmuş': 'Korku kaynağı görüş alanındayken kontrol ve saldırılarda dezavantaj; kaynağa isteyerek yaklaşamaz.',
  'Yakalanmış': 'Hızı 0 olur; hızına bonus alamaz.',
  'Etkisiz': 'Eylem ve tepki kullanamaz.',
  'Görünmez': 'Görülemez; saldırıları avantajlı, ona yapılan saldırılar dezavantajlı.',
  'Felçli': 'Etkisiz; hareket edemez, konuşamaz. GÜÇ/ÇEV kurtarmaları başarısız; ona saldırılar avantajlı, 5 ft içinden vuruşlar kritik.',
  'Taşlaşmış': 'Taşa dönüşür; etkisiz, tüm hasara dirençli, zehir ve hastalığa bağışık.',
  'Zehirlenmiş': 'Saldırı ve yetenek kontrollerinde dezavantaj.',
  'Yerde': 'Sürünerek hareket eder; saldırıları dezavantajlı. 5 ft içinden saldırılar avantajlı, uzaktan dezavantajlı.',
  'Kısıtlanmış': 'Hızı 0; saldırıları ve ÇEV kurtarmaları dezavantajlı, ona yapılan saldırılar avantajlı.',
  'Sersemlemiş': 'Etkisiz, hareket edemez, güçlükle konuşur. GÜÇ/ÇEV kurtarmaları başarısız; ona saldırılar avantajlı.',
  'Bilinçsiz': 'Etkisiz, yere düşer, çevresinden habersiz. GÜÇ/ÇEV kurtarmaları başarısız; ona saldırılar avantajlı, 5 ft içinden vuruşlar kritik.',
  'Kaçınıyor': 'Kaçınma (Dodge) eylemi: sıradaki turuna kadar ona yapılan saldırılar dezavantajlı, ÇEV kurtarmaları avantajlı (etkisiz kalırsa geçersiz).',
};
const DURUM_ZAR = {
  'Zehirlenmiş': { saldiri: -1, kontrol: -1 },
  'Kör': { saldiri: -1 },
  'Korkmuş': { saldiri: -1, kontrol: -1 },
  'Yerde': { saldiri: -1 },
  'Kısıtlanmış': { saldiri: -1, kurtarma: { DEX: -1 } },
  'Görünmez': { saldiri: 1 },
  'Kaçınıyor': { kurtarma: { DEX: 1 } },
  'Felçli': { oto: ['STR', 'DEX'] },
  'Sersemlemiş': { oto: ['STR', 'DEX'] },
  'Taşlaşmış': { oto: ['STR', 'DEX'] },
  'Bilinçsiz': { oto: ['STR', 'DEX'] },
};
function ozDurumlar(ch) { const o = (ch && ch.oyun) || {}; return { durumlar: Array.isArray(o.durumlar) ? o.durumlar : [], etkiler: Array.isArray(o.etkiler) ? o.etkiler : [], yorgunluk: +o.yorgunluk || 0, k24: !!ch && K24(ch) }; }
/* tur: saldiri | kontrol | kurtarma ; yet: kurtarmada yetenek */
function durumEtkisi(dz, tur, yet) {
  const av = [], dez = []; let oto = '';
  dz.durumlar.forEach(d => {
    const e = DURUM_ZAR[d]; if (!e) return;
    const v = tur === 'saldiri' ? e.saldiri : tur === 'kontrol' ? e.kontrol : tur === 'kurtarma' ? (e.kurtarma || {})[yet] : 0;
    if (v > 0) av.push(d); else if (v < 0) dez.push(d);
    if (tur === 'kurtarma' && e.oto && e.oto.includes(yet)) oto = d;
  });
  const y = dz.k24 ? 0 : dz.yorgunluk; // 5.5: her seviye −2 (yorgunCeza)
  if (y >= 1 && tur === 'kontrol') dez.push('Yorgunluk ' + y);
  if (y >= 3 && (tur === 'saldiri' || tur === 'kurtarma')) dez.push('Yorgunluk ' + y);
  return { av, dez, oto };
}
function zarModuBirlestir(elle, etki) {
  const av = elle === 'avantaj' || etki.av.length > 0, dez = elle === 'dezavantaj' || etki.dez.length > 0;
  return av && dez ? 'normal' : av ? 'avantaj' : dez ? 'dezavantaj' : 'normal';
}
/* saldıranın ve hedefin durumlarına göre avantaj/dezavantaj; yakından felçli/bilinçsiz hedefe isabet kritiktir */
function saldiriDurumModu(saldiran, hedef, yakin) {
  const av = [], dez = []; let kritik = '';
  (saldiran || []).forEach(d => { if (['Zehirlenmiş', 'Kör', 'Korkmuş', 'Yerde', 'Kısıtlanmış'].includes(d)) dez.push('saldıran ' + d.toLowerCase()); if (d === 'Görünmez') av.push('saldıran görünmez'); });
  (hedef || []).forEach(d => {
    if (['Kör', 'Felçli', 'Sersemlemiş', 'Bilinçsiz', 'Kısıtlanmış', 'Taşlaşmış'].includes(d)) av.push('hedef ' + d.toLowerCase());
    if (d === 'Görünmez') dez.push('hedef görünmez');
    if (d === 'Yerde') (yakin ? av : dez).push('hedef yerde');
    if (yakin && (d === 'Felçli' || d === 'Bilinçsiz')) kritik = d;
  });
  return { av, dez, kritik };
}

/* ---------- sarf malzemeleri: iksir, cephane, parşömen, erzak... */
const SARF_RE = /iksir|potion|parşömen|scroll|\bok\b|oklar|arbalet oku|cıvata|iğne|mermi|kurşun|erzak|meşale|\bmum\b|yağ|ration|torch|arrow|bolt|bullet|needle|dart|cirit|javelin|panzehir|antitoxin|asit|acid|kutsal su|holy water|ateş şişesi|alchemist/i;
const trKucuk = t => String(t).toLocaleLowerCase('tr-TR');
const IKSIR_ZAR = ad => (ad = trKucuk(ad), /destansı|supreme/i.test(ad) ? '10d4+20' : /üstün|superior/i.test(ad) ? '8d4+8' : /büyük|greater/i.test(ad) ? '4d4+4' : '2d4+2');
const iyilesmeIksiri = ad => /iksir|potion/i.test(trKucuk(ad)) && /iyileşme|şifa|healing/i.test(trKucuk(ad));
/* fırlatılan eşyalar: h14/h24 hasar (2014 saldırı zarı, 5.5 ÇEV kurtarması) */
const ESYA_FIRLAT = [
  [/asit|acid/, { h14: '2d6 asit', h24: '2d6 asit', not14: 'doğaçlama menzilli saldırı (ÇEV)', not24: 'kurtaramayan 2d6 asit alır' }],
  [/kutsal su|holy water/, { h14: '2d6 ışıma', h24: '2d8 ışıma', not14: 'yalnızca iblis ya da ölümsüz hasar alır; başkasıysa hasar atma', not24: 'yalnızca iblis ya da ölümsüz hasar alır; başkasıysa hasar atma' }],
  [/simya ateşi|alchemist/, { h24: '1d4 ateş', dot: { ad: 'Simya ateşi', zar: '1d4', tur: 'ateş', bitir14: 'eylemle KZ 10 ÇEV kontrolü söndürür', bitir24: 'eylemle yere yatıp yuvarlanan söndürür' }, not14: 'isabette hedef tutuşur: her turunun başında 1d4 ateş alır; eylemle KZ 10 ÇEV kontrolü söndürür', not24: 'kurtaramayan 1d4 ateş alır ve yanar: her turunun başında 1d4 ateş; eylemle yere yatıp yuvarlanan söndürür' }],
  [/(^|şişe )yağ( şişesi)?$|^oil\b/, { not14: 'isabette hedef yağlanır: 1 dakika içinde ateş hasarı alırsa 5 ateş daha', not24: 'kurtaramayan 1 dakika yağlı kalır: ateş hasarı alırsa 5 ateş daha', sor: 'Yağ şişesini hedefe fırlatıyor musun?\n\nTamam: fırlat. İptal: yakıt olarak kullan (yalnızca adedi düşer).' }],
  [/^(ağ|net)$/, { menzil: 15, kisa: 5, savas: true, durum: ['Kısıtlanmış'], not14: 'isabette Büyük ya da daha küçük hedef Kısıtlanmış olur (DM işaretler); KZ 10 GÜÇ kontrolü ya da 5 kesme hasarı kurtarır', not24: 'kurtaramayan Kısıtlanmış olur; KZ 10 GÜÇ (Atletizm) kurtarır' }],
];
function ozFirlatEsya(ad) { const a = trKucuk(ad); if (/iksir|potion|parşömen|scroll/.test(a)) return null; const x = ESYA_FIRLAT.find(z => z[0].test(a)); return x ? x[1] : null; }
function ozSarfTur(satir) {
  if (/^✨/.test(satir)) return '';
  const a = satirAdet(satir);
  if (iyilesmeIksiri(a.ad)) return 'iksir';
  if (!/^✨/.test(satir) && (ozFirlatEsya(a.ad) || SILAHLAR.some(w => (w.ozl || []).includes('thrown') && trKucuk(w.ad) === trKucuk(a.ad)))) return 'firlat';
  return SARF_RE.test(trKucuk(a.ad)) || a.adet > 1 ? 'sarf' : '';
}
function ozEkipmanSatirlari(ch) { return (ch.ekipman || '').split('\n').map(x => x.trim()).filter(Boolean); }
/* bir satırın adedini bir azaltır (biterse satırı siler); kalan adedi döndürür */
function ozSatirAzalt(ch, i) {
  const L = ozEkipmanSatirlari(ch); const x = L[i]; if (x === undefined) return -1;
  const a = satirAdet(x); let kalan = a.adet - 1;
  if (kalan <= 0) { L.splice(i, 1); kalan = 0; }
  else if (/^\d+/.test(x)) L[i] = x.replace(/^\d+/, String(kalan));
  else L[i] = x.replace(/(\d+)(\s*\)?\s*)$/, (m, n, son) => kalan + son);
  ch.ekipman = L.join('\n');
  return kalan;
}
function ozSarfKullan(i) {
  const c = OZ.baglam && OZ.baglam(); if (!c) return;
  const L = ozEkipmanSatirlari(c.ch); const x = L[i]; if (x === undefined) return;
  const a = satirAdet(x);
  const g = { ad: '', detay: '' };
  if (iyilesmeIksiri(a.ad)) {
    const s = hesapla(c.ch); const o = c.ch.oyun = c.ch.oyun || {};
    const once = o.hp === undefined || o.hp === '' ? s.hp : +o.hp;
    const r = koSifa(c.ch, ozIfade(IKSIR_ZAR(a.ad)), IKSIR_ZAR(a.ad));
    const sonra = Math.min(s.hp, once + r.toplam);
    o.hp = sonra; if (once === 0 && sonra > 0) { o.olumB = 0; o.olumF = 0; }
    g.ad = '🧪 ' + a.ad; g.toplam = r.toplam; g.detay = esc(r.detay) + ` · CP ${once} → ${sonra}`;
  } else { g.ad = 'Kullanıldı: ' + a.ad; }
  const kalan = ozSatirAzalt(c.ch, i);
  g.detay += (g.detay ? ' · ' : '') + (kalan > 0 ? 'kalan ' + kalan : 'bitti');
  ozEkle(g);
  if (c.kayit) c.kayit(g.ad, g);
  c.kaydet(); c.yenile();
}
/* menzilli silahla saldırınca uygun cephaneyi bir azaltır */
const CEPHANE = [[/tüfek|tabanca|musket|pistol/i, /kurşun/i, 'kurşun'], [/arbalet|crossbow/i, /^(?!.*kılıf).*(arbalet ok|cıvata|bolt)/i, 'arbalet oku'], [/yay|bow/i, /^(?!.*(arbalet|kılıf)).*(\bok\b|oklar|arrow)/i, 'ok'], [/sapan|sling/i, /mermi|bullet/i, 'mermi'], [/üfleme|blowgun/i, /iğne|needle/i, 'iğne']];
function ozCephane(c, silahAd) {
  const t = CEPHANE.find(x => x[0].test(trKucuk(silahAd))); if (!t) return '';
  const L = ozEkipmanSatirlari(c.ch); const i = L.findIndex(x => t[1].test(trKucuk(x))); if (i < 0) return '';
  const satirAd = satirAdet(L[i]).ad;
  const kalan = ozSatirAzalt(c.ch, i);
  const o = c.ch.oyun = c.ch.oyun || {}; o.cephaneSavas = o.cephaneSavas || {};
  const S = o.cephaneSavas[t[2]] = o.cephaneSavas[t[2]] || { n: 0, ad: satirAd }; S.n++;
  return `1 ${t[2]} harcandı (kalan ${kalan})`;
}

/* ---------- ek hasarlar (Sinsi Saldırı, İlahi Darbe, Hex, Hunter's Mark, Öfke) */
function ozEkSecenek(ch) {
  const s = hesapla(ch);
  const sv = id => (s.sinifSv ? s.sinifSv(id) : (ch.sinif === id ? s.seviye : 0));
  const bilinen = ad => (s.tumBuyu || []).some(b => b && [...(b.cantripler || []), ...(b.seviyeli || [])].some(x => x.ad === ad));
  const r = sv('rogue'), p = sv('paladin'), b = sv('barbarian');
  return {
    s,
    sinsi: r ? Math.max(0, Math.ceil(r / 2) - (s.k24 ? +(((ch.oyun || {}).eko || {}).sinsiDus) || 0 : 0)) : 0,
    smite: p >= 2,
    iyiSmite: p >= 11,
    hex: bilinen('Hex'),
    mark: bilinen("Hunter's Mark"),
    ofke: b ? (b >= 16 ? 4 : b >= 9 ? 3 : 2) : 0,
    kolos: !!(s.secim && s.secim('avciAv', 'kolos')),
    can: s.secim && s.secim('cagri', 'lifedrinker') ? Math.max(1, s.mod.CHA) : 0,
    k24: !!s.k24,
    ilahi: s.k24 ? ilahi24(s) : (() => { const cl = sv('cleric'); if (cl < 8 || !s.altVar) return null; const T = { life: 'ışıma', nature: 'soğuk/ateş/yıldırım', tempest: 'gök gürültüsü', trickery: 'zehir', war: '' }; const k = Object.keys(T).find(x => s.altVar('cleric', x)); return k ? { zar: (cl >= 14 ? 2 : 1) + 'd8', tur: T[k] } : null; })(),
  };
}
/* sürekli ekler (açık/kapalı): saldırı türüne uyanları döndürür */
function ozSurekliEkler(sec, sald) {
  const L = [];
  if (sec.hex && OZ.ek.hex && sald) L.push({ ad: 'Hex', zar: '1d6', tur: 'nekrotik' });
  if (sec.mark && OZ.ek.mark && sald && (sec.k24 || sald !== 'buyu')) L.push({ ad: "Hunter's Mark", zar: sec.k24 && sec.s.sinifSv('ranger') >= 20 ? '1d10' : '1d6', tur: sec.k24 ? 'güç' : '' });
  if (sec.iyiSmite && (sald === 'melee' || OZ._firlat)) L.push({ ad: 'Gelişmiş İlahi Darbe', zar: '1d8', tur: 'ışıma' });
  if (sec.ofke && OZ.ek.ofke && (sald === 'melee' || (OZ._firlat && sec.k24))) L.push({ ad: 'Öfke', sabit: sec.ofke });
  return L;
}
function ozEkAt(el) {
  const c = OZ.baglam && OZ.baglam(); if (!c) return;
  const sec = ozEkSecenek(c.ch); const kritik = el.dataset.ozKritik === '1';
  let g = null;
  if (el.dataset.ozEk === 'sinsi') {
    if (typeof sinsiKontrol === 'function' && !sinsiKontrol(c, el)) return;
    const h = ozIfade(sec.sinsi + 'd6', kritik);
    g = { ad: 'Sinsi Saldırı' + (kritik ? ' (kritik)' : ''), toplam: h.toplam, detay: `${esc(h.detay)} · tur başına bir kez` };
  } else if (el.dataset.ozEk === 'can') {
    if (sec.k24) { const h = ozIfade('1d6', kritik); g = { ad: 'Can İçici', toplam: h.toplam, detay: `${esc(h.detay)} nekrotik/psişik/ışıma · tur başına bir kez, pakt silahıyla` }; }
    else g = { ad: 'Can İçici', toplam: sec.can, detay: `+${sec.can} nekrotik (KAR) · pakt silahıyla isabet` };
  } else if (el.dataset.ozEk === 'ilahi' && sec.ilahi) {
    const h = ozIfade(sec.ilahi.zar, kritik);
    g = { ad: 'İlahi Vuruş' + (kritik ? ' (kritik)' : ''), toplam: h.toplam, detay: `${esc(h.detay)} ${esc(sec.ilahi.tur || 'silah türünde')} · tur başına bir kez` };
  } else if (el.dataset.ozEk === 'kolos') {
    const h = ozIfade('1d8', kritik);
    g = { ad: 'Kolos Avcısı' + (kritik ? ' (kritik)' : ''), toplam: h.toplam, detay: `${esc(h.detay)} · hedefin CP'si maksimumun altındaysa, tur başına bir kez` };
  } else if (el.dataset.ozEk === 'ek24') {
    g = ek24At(c, sec.s, el.dataset.ozSv, kritik); if (!g) return;
  } else if (el.dataset.ozEk === 'smite') {
    const sv = +el.dataset.ozSv || 1;
    if (sec.k24 && !ekoIzin(c, 'b', 'İlahi Darbe')) return;
    const bedava = el.dataset.ozSv === '0' ? (sec.s.kaynaklar || []).find(x => x.id === 'smite24') : null;
    if (bedava && !ykHarca(c, bedava)) { alert('Yuvasız İlahi Darbe uzun dinlenmede yenilenir.'); return; }
    const y = bedava ? { yol: '', kul: 0, max: 1, ad: 'Yuvasız hak' } : ozYuvalar(c.ch, sec.s, sv).filter(x => x.seviye === sv && x.kul < x.max).sort((a, b) => (a.yol === 'oyun.pakt') - (b.yol === 'oyun.pakt'))[0];
    if (!y) { alert('Bu seviyede boş yuva kalmadı.'); return; }
    if (y.yol) yolAyarla(c.ch, y.yol, y.kul + 1);
    if (sec.k24) ekoHarca(c, 'b', 'İlahi Darbe');
    const n = (sec.k24 ? 1 + sv : Math.min(5, 1 + sv)) + (OZ.ek.smiteEk ? 1 : 0);
    const h = ozIfade(n + 'd8', kritik);
    g = { ad: `İlahi Darbe (${sv}. sv)` + (kritik ? ' (kritik)' : ''), toplam: h.toplam, detay: `${esc(h.detay)} ışıma${OZ.ek.smiteEk ? ' · ölümsüz/iblis +1d8' : ''} · ${esc(y.ad)} harcandı (kalan ${y.max - y.kul - 1}/${y.max})` };
  }
  if (!g) return;
  g.hasar = g.toplam; { const src = OZ.gecmis.find(x => x.gid === el.dataset.ozG); g.kaynak = (src && src.kaynak) || ''; }
  if (OZ.hedefler.length) { g.hedef = OZ.hedefler.slice(); g.ad += ' → ' + g.hedef.join(', '); }
  // aynı saldırının ek düğmelerini kaldır
  const id = el.dataset.ozG;
  // aynı isabete birden çok ek eklenebilir (iki kural), yalnızca kullanılan düğme kalkar
  OZ.gecmis.forEach(x => { if (x.gid === id && x.detay) x.detay = x.detay.replace(/<button type="button" class="zp-at" data-oz-ek="([a-z0-9]+)"(?: data-oz-sv="([a-z0-9]+)")?[^]*?<\/button>/g, (m, a, b) => (a === el.dataset.ozEk && (a !== 'ek24' || b === el.dataset.ozSv) ? '<small>✓ eklendi</small>' : m)); });
  ozEkle(g);
  if (c.kayit) c.kayit(g.ad, g);
  c.kaydet(); c.yenile();
}
function ozEkPanelHTML(c) {
  const sec = ozEkSecenek(c.ch); const dz = ozDurumlar(c.ch);
  const chip = (id, ad, t) => `<button type="button" class="zp-chip${OZ.ek[id] ? ' aktif' : ''}" data-oz-ek-ac="${id}" title="${esc(t)}">${esc(ad)}</button>`;
  const ekler = [
    sec.ofke ? chip('ofke', `Öfkeli (+${sec.ofke})`, 'Yakın dövüş GÜÇ saldırılarında hasara eklenir') : '',
    sec.hex ? chip('hex', 'Hex 1d6', 'Hex konduğu hedefe her isabette +1d6 nekrotik') : '',
    sec.mark ? chip('mark', "Hunter's Mark 1d6", 'İşaretli hedefe silah isabetlerinde +1d6') : '',
    sec.smite ? chip('smiteEk', 'Hedef ölümsüz/iblis', 'İlahi Darbe +1d8') : '',
  ].filter(Boolean).join('');
  const etkiler = [];
  ['saldiri', 'kontrol'].forEach(tur => { const e = durumEtkisi(dz, tur, ''); if (e.dez.length && !e.av.length) etkiler.push((tur === 'saldiri' ? 'saldırı' : 'kontrol') + ': dezavantaj'); else if (e.av.length && !e.dez.length) etkiler.push((tur === 'saldiri' ? 'saldırı' : 'kontrol') + ': avantaj'); });
  if (dz.durumlar.some(d => (DURUM_ZAR[d] || {}).oto)) etkiler.push('GÜÇ/ÇEV kurtarması: otomatik başarısız');
  if (dz.durumlar.includes('Kısıtlanmış')) etkiler.push('ÇEV kurtarması: dezavantaj');
  if (dz.k24 && dz.yorgunluk) etkiler.push(`d20 atışları −${dz.yorgunluk * 2}, hız −${dz.yorgunluk * 5} ft${dz.yorgunluk >= 6 ? ' · 6. seviye: ölüm' : ''}`);
  if (!dz.k24 && dz.yorgunluk >= 3) etkiler.push('kurtarma: dezavantaj');
  if (!dz.k24 && dz.yorgunluk >= 2) etkiler.push(dz.yorgunluk >= 5 ? 'hız 0' : 'hız yarıya iner');
  if (!dz.k24 && dz.yorgunluk >= 4) etkiler.push(dz.yorgunluk >= 6 ? '6. seviye: ölüm' : 'CP üst sınırı yarıya iner');
  return `<details class="zp-ek"${OZ.ekAcik ? ' open' : ''}><summary data-oz-ek-ozet>Durum${dz.durumlar.length || dz.yorgunluk ? ` (${dz.durumlar.length + (dz.yorgunluk ? 1 : 0)})` : ''}${ekler ? ' · ek hasar' : ''}</summary>
    <div class="zp-durumlar">${dz.durumlar.map(d => `<span class="zp-chip aktif" title="${esc(DURUM_ACIKLAMA[d] || '')}">${esc(d)} <b data-oz-durum-sil="${esc(d)}" title="Kaldır">×</b></span>`).join('')}
      <select data-oz-durum-ekle><option value="">+ durum</option>${DURUMLAR.filter(d => !dz.durumlar.includes(d)).map(d => `<option>${d}</option>`).join('')}</select>
      <label>Yorgunluk <select data-oz-yorgunluk>${[0, 1, 2, 3, 4, 5, 6].map(n => `<option${dz.yorgunluk === n ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
    ${etkiler.length ? `<div class="zp-etki">Zarlara etkisi: ${esc(etkiler.join(' · '))}</div>` : ''}
    ${ekler ? `<div class="zp-durumlar">${ekler}</div>` : ''}
  </details>`;
}
OZ.mod = 'normal'; try { localStorage.removeItem('dnd5e-zarmodu'); } catch (e) { /* yok */ }

function ozZar(y) { return 1 + Math.floor(Math.random() * y); }
/* "2d6+3", "1d8-1", "4" → { toplam, detay, zarSayisi } ; kritikte zar sayısı ikiye katlanır */
function ozIfade(ifade, kritik) {
  const m = String(ifade).match(/(\d*)d(\d+)\s*([+\-−]\s*\d+)?/);
  if (!m) { const n = parseInt(ifade); return isNaN(n) ? null : { toplam: Math.max(0, n), detay: String(n) }; }
  const adet = (parseInt(m[1]) || 1) * (kritik ? 2 : 1), yuz = +m[2];
  const bonus = m[3] ? parseInt(m[3].replace(/\s/g, '').replace('−', '-')) : 0;
  const zarlar = Array.from({ length: Math.min(adet, 60) }, () => { const z = ozZar(yuz); return OZ._gwf && z < 3 ? (OZ._gwf === '24' ? 3 : ozZar(yuz)) : z; }); // Büyük Silah Dövüşü
  const toplam = Math.max(0, zarlar.reduce((a, b) => a + b, 0) + bonus);
  return { toplam, detay: `${adet}d${yuz}[${zarlar.join(',')}]${bonus ? (bonus > 0 ? ' +' : ' ') + bonus : ''}` };
}
function ozD20(bonus, mod = OZ.mod, tur = '') {
  const a = ozZar(20), b = ozZar(20);
  const nat = mod === 'avantaj' ? Math.max(a, b) : mod === 'dezavantaj' ? Math.min(a, b) : a;
  const d = { nat, toplam: nat + bonus, detay: `d20[${mod === 'normal' ? a : a + ',' + b}] ${isaret(bonus)}` };
  // Bless, Ozan İlhamı gibi zar etkileri (tepki.js)
  const ek = typeof tpD20Ek === 'function' ? tpD20Ek(tur) : null;
  if (ek) { d.toplam += ek.toplam; d.detay += ek.detay; }
  return d;
}

/* ---------- panel */
function ozPanel() {
  let p = document.getElementById('zar-panel');
  if (!p) {
    p = document.createElement('div');
    p.id = 'zar-panel';
    document.body.appendChild(p);
  }
  p.innerHTML = `${typeof tpEtkiHTML === 'function' ? tpEtkiHTML() : ''}${typeof ekoPanelHTML === 'function' ? ekoPanelHTML() : ''}${typeof ykPanelHTML === 'function' ? ykPanelHTML() : ''}<div class="zp-mod">${['normal', 'avantaj', 'dezavantaj'].map(m => `<button type="button" data-oz-mod="${m}" class="${OZ.mod === m ? 'aktif' : ''}" title="Yalnızca sıradaki d20 atışı; sonra Normal'e döner">${m === 'normal' ? 'Normal' : m === 'avantaj' ? 'Avantaj' : 'Dezavantaj'}</button>`).join('')}<button type="button" data-oz-kapat title="Zar geçmişini temizle" aria-label="Zar geçmişini temizle">🧹</button></div>
    ${(() => { const c = OZ.baglam && OZ.baglam(); return c ? ozEkPanelHTML(c) : ''; })()}
    ${ozSerbestHTML()}
    <div class="zp-liste">${OZ.gecmis.length ? OZ.gecmis.map((g, i) => `<div class="zp-satir${i === 0 ? ' yeni' : ''}${g.sinif ? ' ' + g.sinif : ''}"><div class="zp-ust"><b>${typeof kaLinkle === 'function' ? kaLinkle(g.ad) : esc(g.ad)}</b>${g.toplam !== undefined ? `<span class="zp-toplam">${esc(g.toplam)}</span>` : ''}</div>${g.detay ? `<div class="zp-detay">${g.detay}</div>` : ''}</div>`).join('') : '<div class="zp-ipucu">Yetenek, kurtarma, beceri, inisiyatif veya saldırı satırına tıklayın. Büyülerin yanındaki ⚡ ile büyü yapılır.</div>'}</div>`;
  return p;
}
function ozSerbestHTML() {
  return `<div class="zp-serbest">${['d4', 'd6', 'd8', 'd10', 'd12', 'd20', 'd100'].map(d => `<button type="button" data-oz-serbest="${d}">${d}</button>`).join('')}<input id="zp-ifade" placeholder="2d6+3" value="${esc(OZ.serbestIfade || '')}" aria-label="Zar ifadesi"><button type="button" data-oz-serbest="ifade" title="Yazılan ifadeyi at">At</button></div>${OZ.hedefler.length ? `<div class="zp-hedef">🎯 Hedef: <b>${OZ.hedefler.map(esc).join(', ')}</b> <button type="button" data-oz-hedef-temizle title="Hedefi kaldır">×</button></div>` : ''}`;
}
function ozEkle(g) {
  OZ.gecmis.unshift(g); OZ.gecmis = OZ.gecmis.filter((x, i) => i < 5 || (i < 14 && (OZ.krT || {})[x.gid])); ozPanel();
  /* seçilen avantaj/dezavantaj tek atışlıktır; aynı büyünün bütün ışınları tek atış sayılır */
  if (OZ.mod !== 'normal' && !OZ.modSaat && /d20\[/.test(String(g.detay || ''))) OZ.modSaat = setTimeout(() => { OZ.modSaat = 0; if (OZ.mod !== 'normal') { OZ.mod = 'normal'; ozPanel(); } }, 0);
}

/* ---------- hasar zarı (saldırıdan sonra ya da kurtarmalı etkilerde) */
function ozHasarHesapla(c, ifade, sald, finesse, kritik, gid) {
  // çok parçalı hasar: "2d8 ezme & 4d6 soğuk"
  if (String(ifade).includes('&')) {
    const P = String(ifade).split('&').map(p => p.trim()).filter(Boolean).map(p => ({ r: ozIfade(p, kritik), tur: p.replace(/^\s*\d*d?\d+(\s*[+\-−]\s*\d+)?\s*/, '').trim() })).filter(p => p.r);
    const toplam = P.reduce((a, p) => a + p.r.toplam, 0);
    return { toplam, detay: `Hasar${kritik ? ' (kritik)' : ''}: <b>${toplam}</b> <small>${P.map(p => `${esc(p.r.detay)} ${esc(p.tur)}`).join(' + ')}</small>`, parca: P.map(p => [p.r.toplam, p.tur]) };
  }
  { const a = sald === 'melee' && OZ._hasarAd ? (hesapla(c.ch).saldirilar || []).find(x => x.gwf && String(OZ._hasarAd).endsWith(x.ad)) : null; OZ._gwf = a ? (K24(c.ch) ? '24' : '14') : ''; }
  let h; try { h = ozIfade(ifade, kritik); if (OZ._gwf && h) h.detay += ' (1-2 ' + (OZ._gwf === '24' ? '→ 3)' : 'yeniden)'); } finally { OZ._gwf = ''; }
  if (typeof elementUsta === 'function') elementUsta(c, ifade, h);
  const tur = String(ifade).replace(/^\s*(\d+\s*×\s*)?\d*d?\d+(\s*[+\-−]\s*\d+)?\s*/, '').trim();
  const sec = sald ? ozEkSecenek(c.ch) : null;
  const surekli = sec ? ozSurekliEkler(sec, sald).map(x => { const r = x.sabit ? { toplam: x.sabit, detay: (x.sabit < 0 ? '−' + -x.sabit : '+' + x.sabit) } : ozIfade(x.zar, kritik); return { ad: x.ad, tur: x.tur, toplam: r.toplam, detay: r.detay }; }) : [];
  if (sald && typeof kritikEkler === 'function') surekli.push(...kritikEkler(c, ifade, sald, kritik));
  const toplam = Math.max(0, (h ? h.toplam : 0) + surekli.reduce((a, x) => a + x.toplam, 0));
  let detay = h ? `Hasar${kritik ? ' (kritik)' : ''}: <b>${toplam}</b> ${esc(tur)} <small>${esc(h.detay)}${surekli.map(x => ` + ${esc(x.ad)} ${esc(x.detay)}${x.tur ? ' ' + esc(x.tur) : ''}`).join('')}</small>` : '';
  if (sec) {
    const dg = [];
    if (sec.sinsi && ((sald === 'ranged' && !OZ._firlat) || finesse)) dg.push(`<button type="button" class="zp-at" data-oz-ek="sinsi" data-oz-g="${gid}" data-oz-kritik="${kritik ? 1 : 0}">+ Sinsi Saldırı ${sec.sinsi}d6</button>`);
    if (sec.can && (sald === 'melee' || OZ._firlat)) dg.push(`<button type="button" class="zp-at" data-oz-ek="can" data-oz-g="${gid}">+ Can İçici ${sec.k24 ? '1d6' : sec.can + ' nekrotik'}</button>`);
    if (sec.ilahi && (sald === 'melee' || sald === 'ranged')) dg.push(`<button type="button" class="zp-at" data-oz-ek="ilahi" data-oz-g="${gid}" data-oz-kritik="${kritik ? 1 : 0}">+ İlahi Vuruş ${sec.ilahi.zar}${sec.ilahi.tur ? ' ' + esc(sec.ilahi.tur) : ''}</button>`);
    if (sec.kolos && sald && sald !== 'buyu') dg.push(`<button type="button" class="zp-at" data-oz-ek="kolos" data-oz-g="${gid}" data-oz-kritik="${kritik ? 1 : 0}">+ Kolos Avcısı 1d8</button>`);
    if (sec.smite && (sald === 'melee' || (OZ._firlat && sec.k24))) {
      const sv = [...new Set(ozYuvalar(c.ch, sec.s, 1).filter(y => y.kul < y.max && !String(y.yol).includes('ark')).map(y => y.seviye))].sort((a, b) => a - b);
      sv.forEach(l => dg.push(`<button type="button" class="zp-at" data-oz-ek="smite" data-oz-sv="${l}" data-oz-g="${gid}" data-oz-kritik="${kritik ? 1 : 0}">+ İlahi Darbe ${l}. sv (${(sec.k24 ? 1 + l : Math.min(5, 1 + l)) + (OZ.ek.smiteEk ? 1 : 0)}d8)</button>`));
      const sb = (sec.s.kaynaklar || []).find(x => x.id === 'smite24'); if (sb && ykKalan(c, sb) > 0) dg.push(`<button type="button" class="zp-at" data-oz-ek="smite" data-oz-sv="0" data-oz-g="${gid}" data-oz-kritik="${kritik ? 1 : 0}">+ İlahi Darbe (yuvasız, 2d8)</button>`);
    }
    if (sec.k24 && sald) ek24Liste(c, sec.s, sald, finesse).forEach(x => dg.push(`<button type="button" class="zp-at" data-oz-ek="ek24" data-oz-sv="${x.id}" data-oz-g="${gid}" data-oz-kritik="${kritik ? 1 : 0}" title="${esc(x.not || '')}">+ ${esc(x.ad)} ${esc(x.zar)}</button>`));
    if (dg.length) detay += `<br><span class="zp-ekler">İsterseniz ekleyin: ${dg.join(' ')}</span><!--ek-->`;
  }
  return { toplam, detay, parca: [[h ? h.toplam : 0, tur], ...surekli.map(x => [x.toplam, x.tur || tur])] };
}
function ozHasarAt(gid) {
  const c = OZ.baglam && OZ.baglam(); const b = OZ.bekleyen[gid]; if (!c || !b) return;
  const gi = document.querySelector(`[data-oz-hasar-ifade="${gid}"]`);
  if (gi && /\d*d\d+/.test(gi.value)) b.hasar = gi.value.trim().slice(0, 60);
  delete OZ.bekleyen[gid];
  OZ.gecmis.forEach(x => { if (x.gid === gid && x.detay) x.detay = x.detay.replace(/<span class="zp-hasar-bekle"[^]*?<\/span><!--hs-->/, '<span class="zp-kullanildi">hasar atıldı ↓</span>'); });
  const yeni = 'g' + (++OZ.sayac);
  OZ._firlat = !!b.firlat; let r; try { r = ozHasarHesapla(c, b.hasar, b.sald, b.finesse, b.kritik, yeni); } finally { OZ._firlat = false; }
  const g = { ad: b.ad + ' hasarı' + (b.hedef.length ? ' → ' + b.hedef.join(', ') : ''), gid: yeni, toplam: r.toplam, detay: r.detay, hasar: r.toplam, hedef: b.hedef, kaynak: gid, sinif: b.kritik ? 'nat20' : '' };
  ozEkle(g);
  if (c.kayit) c.kayit(g.ad, g);
}
/* DM'den gelen isabet sonucu (oturumda hedefli saldırı) */
function ozIsabetIsle(gid, sonuclar) {
  const g = OZ.gecmis.find(x => x.gid === gid && !x.hassas) || OZ.gecmis.find(x => x.gid === gid); if (!g || !Array.isArray(sonuclar)) return;
  const b = OZ.bekleyen[gid];
  /* aynı saldırıya ikinci sonuç (ör. Hassas Saldırı ile toplam arttı): eski sonucu sil */
  if (g.isabetYazi) { g.detay = g.detay.replace('<br>' + g.isabetYazi, '').replace('<small>ıskaladı — DM aksini söylemedikçe hasar yok</small>', '<small>isabet ettiyse</small>'); }
  g.isabetSonuc = sonuclar.map(s => ({ ad: s.ad, vurdu: !!s.vurdu, kurtarma: !!s.kurtarma }));
  const yazi = sonuclar.map(s => s.kurtarma ? `🎯 ${esc(s.ad)}${s.toplam != null ? ` <small>(${s.yet ? esc(YETENEK_KISA[s.yet] || s.yet) + ' ' : ''}🎲 ${s.toplam})</small>` : s.oto ? ` <small>(${esc(s.oto)})</small>` : ''}: ${s.basari ? `<b class="zp-iska">kurtardı${s.yari ? ' (yarı hasar)' : ''}</b>` : `<b class="zp-vurdu">kurtaramadı${(s.durumlar || []).length ? ' → ' + s.durumlar.map(esc).join(', ') : ''}</b>`}` : `🎯 ${esc(s.ad)}: ${s.vurdu ? `<b class="zp-vurdu">İSABET${s.kritik ? ' — KRİTİK' : ''}</b>` : '<b class="zp-iska">ISKA</b>'}`).join(' · ');
  g.detay = g.detay.replace(' — DM atıyor…', '');
  if (b && sonuclar.some(s => s.kritik)) { b.kritik = true; g.detay = g.detay.replace('🎲 Hasar at</button>', '🎲 Hasar at (kritik)</button>'); }
  if (b && sonuclar.length && sonuclar.every(s => !s.vurdu && !s.kurtarma)) g.detay = g.detay.replace('<small>isabet ettiyse</small>', '<small>ıskaladı — DM aksini söylemedikçe hasar yok</small>');
  g.detay = g.detay.replace(/<br><span class="zp-hasar-bekle">/, `<br>${yazi}<br><span class="zp-hasar-bekle">`);
  if (!g.detay.includes(yazi)) g.detay += '<br>' + yazi;
  g.isabetYazi = yazi;
  OZ.gecmis.forEach(x => { if (x !== g && x.gid === gid && x.hassas) x.isabetSonuc = g.isabetSonuc, x.detay = (x.detay || '').replace(/<br>🎯 [^]*$/, '') + '<br>' + yazi; });
  ozPanel();
}
/* büyü açıklamasından: hangi kurtarma, hasar zarı (yüksek seviyeyle), başarılıysa yarısı mı */
const KISA_YET = { 'GÜÇ': 'STR', 'ÇEV': 'DEX', 'DAY': 'CON', 'ZEK': 'INT', 'BİL': 'WIS', 'KAR': 'CHA' };
function ozBuyuEtki(ad, sv) { const r = ozBuyuEtkiOku(ad, sv); return typeof buyuEtki24 === 'function' ? buyuEtki24(ad, sv, r) : r; }
function ozBuyuEtkiOku(ad, sv) {
  const d = (typeof BUYU_DETAY !== 'undefined' && BUYU_DETAY[ad]) ? String(BUYU_DETAY[ad][4] || '') : '';
  const bb = BUYU_BUL[ad] || {};
  const k = /(GÜÇ|ÇEV|DAY|ZEK|BİL|KAR) kurtarması/.exec(d);
  const ana = d.split(/Yüksek seviye/)[0];
  // "8d6 ateş hasarı", "2d8 gök gürültüsü hasarı", "2d8 ezme ve 4d6 soğuk hasar"
  const h = /(\d+)d(\d+)(\s*\+\s*\d+)?\s+((?:[a-zçğıöşü]+\s+){0,2})(?:ve\s+(\d+d\d+)\s+((?:[a-zçğıöşü]+\s+){0,2}))?hasar/i.exec(ana);
  let zar = '';
  if (h) {
    let adet = +h[1];
    const ys = /Yüksek seviye[^]*?\+(\d+)d(\d+)/.exec(d);
    if (ys && ys[2] === h[2] && sv > (bb.seviye || 0) && bb.seviye > 0) adet += +ys[1] * (sv - bb.seviye);
    zar = `${adet}d${h[2]}${h[3] ? h[3].replace(/\s/g, '') : ''}${h[4] ? ' ' + h[4].trim() : ''}`;
    if (h[5]) zar += ` & ${h[5]}${h[6] ? ' ' + h[6].trim() : ''}`;
  }
  if (BUYU_ZAR_EK[ad]) { // açıklamadan okunamayan hasarlar (yüksek seviye artışı korunur)
    const [n0, y, tur, ek2] = BUYU_ZAR_EK[ad]; let n = n0;
    const ys = /Yüksek seviye[^]*?\+(\d+)d(\d+)/.exec(d);
    if (ys && +ys[2] === y && sv > (bb.seviye || 0) && bb.seviye > 0) n += +ys[1] * (sv - bb.seviye);
    zar = `${n}d${y} ${tur}${ek2 ? ' & ' + ek2 : ''}`;
  }
  // kurtaramayana verilen durum ("başarısızsa felç olur", "yere düşer, etkisiz hale gelir")
  const durumlar = [];
  if (k && !BUYU_DURUM_HARIC.includes(ad)) {
    const t = trKucuk(d);
    const i = t.search(/başarısız|geçemez/);
    if (i >= 0) {
      const cumle = t.slice(i).split(/başarılı|\.\s/)[0];
      BUYU_DURUM_RE.forEach(([re, dz]) => { if (re.test(cumle) && !durumlar.includes(dz)) durumlar.push(dz); });
      if (/ veya /.test(cumle) && durumlar.length > 1) durumlar.length = 1; // "kör veya sağır": büyücü seçer, ilki verilir
    }
  }
  return { yet: k ? KISA_YET[k[1]] : '', zar, yari: /yarısı|yarı hasar/.test(trKucuk(d)), durumlar: durumlar.slice(0, 2), tekrar: /her turunun sonunda/.test(trKucuk(d)), kons: !!bb.kons };
}
const BUYU_ZAR_EK = { 'Destructive Wave': [5, 6, 'gök gürültüsü', '5d6 ışıma'], 'Fire Shield': [2, 8, 'ateş'], 'Forbiddance': [5, 10, 'ışıma'], 'Spirit Guardians': [3, 8, 'ışıma'] };
const BUYU_DURUM_RE = [[/felç/, 'Felçli'], [/kork/, 'Korkmuş'], [/büyülen/, 'Büyülenmiş'], [/yere düş/, 'Yerde'], [/etkisiz/, 'Etkisiz'], [/\bkör\b|kör (olur|kalır)/, 'Kör'], [/sağır/, 'Sağır'], [/sersem/, 'Sersemlemiş'], [/bilinçsiz/, 'Bilinçsiz'], [/zehirlen/, 'Zehirlenmiş'], [/kısıtlan|bağlı \(restrained\)/, 'Kısıtlanmış']];
// birden çok seçenekli ya da karmaşık etkili büyüler: durumu DM verir
const BUYU_DURUM_HARIC = ['Calm Emotions', 'Eyebite', 'Divine Word', 'Prismatic Spray', 'Prismatic Wall', 'Symbol', 'Dispel Evil and Good', 'Contagion', 'Holy Aura', 'Dream'];
/* serbest zar: d4…d100 ya da "2d6+3" */
function ozSerbest(ifade) {
  ifade = String(ifade || '').trim().replace(/\s+/g, '').replace(/^d/i, '1d').toLowerCase();
  if (!/^(\d{1,2}d\d{1,3}([+\-−]\d{1,3})?|\d{1,3})$/.test(ifade)) { alert('Örnek: d20, 2d6+3, 8d6, 1d4-1'); return; }
  let r;
  if (ifade === '1d20') { const d = ozD20(0); r = { toplam: d.nat, detay: esc(d.detay.replace(/\s*\+0$/, '')) + (OZ.mod !== 'normal' ? ` <i>(${OZ.mod})</i>` : ''), nat: d.nat }; }
  else { const x = ozIfade(ifade); if (!x) return; r = { toplam: x.toplam, detay: esc(x.detay) }; }
  const g = { ad: '🎲 ' + ifade, gid: 'g' + (++OZ.sayac), toplam: r.toplam, detay: r.detay, sinif: r.nat === 20 ? 'nat20' : r.nat === 1 ? 'nat1' : '' };
  // hedef seçiliyse ve d20/d100 değilse hasar sayılır (ör. Fireball 8d6)
  if (OZ.hedefler.length && !/^1d(20|100)$/.test(ifade)) { g.hedef = OZ.hedefler.slice(); g.hasar = r.toplam; g.ad += ' → ' + g.hedef.join(', '); }
  OZ.serbestIfade = ifade;
  ozEkle(g);
  const c = OZ.baglam && OZ.baglam(); if (c && c.kayit) c.kayit(g.ad, g);
}

/* ---------- atış */
function ozAt(el) {
  const c = OZ.baglam && OZ.baglam(); if (!c) return;
  const ad = el.dataset.rAd || 'Atış';
  const sonuc = { ad, gid: 'g' + (++OZ.sayac) }; if (OZ._dot) sonuc.dot = OZ._dot;
  const rTur = el.dataset.rTur || '';
  let etki = rTur ? durumEtkisi(ozDurumlar(c.ch), rTur, el.dataset.rYet || '') : { av: [], dez: [], oto: '' };
  // hedefin durumları (oturumda inisiyatiften seçilen tek hedef): Kör / Yerde / Felçli... hedefe avantaj vb.
  if (rTur === 'saldiri' && OZ.hedefler.length === 1 && OZ.hedefBilgi) {
    const hb = OZ.hedefBilgi().find(x => x.ad === OZ.hedefler[0]);
    if (hb && (hb.durumlar || []).length) { const de = saldiriDurumModu([], hb.durumlar, typeof yakin5 === 'function' ? yakin5(c, el, hb.ad) : el.dataset.rSald === 'melee'); etki = Object.assign({}, etki, { av: [...etki.av, ...de.av], dez: [...etki.dez, ...de.dez] }); }
  }
  { const o = c.ch.oyun || {}; if (rTur === 'saldiri' && K24(c.ch) && o.yakalayan && (o.durumlar || []).includes('Yakalanmış') && OZ.hedefler.length && !OZ.hedefler.includes(o.yakalayan)) etki = Object.assign({}, etki, { dez: [...etki.dez, 'Yakalanmış'] }); }
  if (rTur === 'saldiri' && typeof yakinTehdit === 'function') { const y = yakinTehdit(c, el); if (y) etki = Object.assign({}, etki, { dez: [...etki.dez, y] }); }
  if (ad === 'İnisiyatif') { const e = iniEtki24(c.ch); etki = Object.assign({}, etki, { av: [...etki.av, ...e.av], dez: [...etki.dez, ...e.dez] }); }
  const zmod = zarModuBirlestir(OZ.mod, etki);
  let kritik = false, iskaKesin = false;
  if (el.dataset.r !== undefined && el.dataset.r !== '') {
    const d = ozD20(+el.dataset.r, zmod, rTur || 'kontrol');
    const kEsik = rTur === 'saldiri' && typeof kritikEsik === 'function' ? kritikEsik(c, el) : 20;
    kritik = d.nat >= kEsik && el.dataset.rHasar !== undefined; iskaKesin = d.nat === 1;
    sonuc.kritikNat = rTur === 'saldiri' && d.nat >= kEsik && d.nat < 20 ? d.nat : 0;
    sonuc.toplam = d.toplam;
    sonuc.detay = esc(d.detay) + (zmod !== 'normal' ? ` <i>(${zmod})</i>` : '') + (etki.av.length || etki.dez.length ? ` <i class="zp-neden">${esc([...etki.av.map(x => x + ': avantaj'), ...etki.dez.map(x => x + ': dezavantaj')].join(', '))}</i>` : '') + (etki.oto ? ` <b class="zp-nat1">otomatik başarısız (${esc(etki.oto)})</b>` : '') + (d.nat === 20 ? ' <b class="zp-nat20">doğal 20!</b>' : d.nat === 1 ? ' <b class="zp-nat1">doğal 1</b>' : '');
    sonuc.sinif = d.nat === 20 || sonuc.kritikNat ? 'nat20' : d.nat === 1 ? 'nat1' : '';
    if (sonuc.kritikNat) sonuc.detay += ` <b>kritik (${kEsik}–20)</b>`;
    const hedef = el.dataset.rHedef ? +el.dataset.rHedef : null;
    if (hedef !== null) {
      const basari = !etki.oto && d.toplam >= hedef;
      sonuc.detay += ` → ${basari ? '<b>başarılı</b>' : '<b>başarısız</b>'} (KZ ${hedef})`;
      if (el.dataset.rKons !== undefined && !basari) { const o = c.ch.oyun || {}; sonuc.detay += ` · ${esc(o.kons || 'büyü')} konsantrasyonu bozuldu`; o.kons = ''; c.buyuYapildi && c.buyuYapildi(false); }
    }
    if (el.dataset.rOlum !== undefined) {
      const o = c.ch.oyun = c.ch.oyun || {};
      if (s1Olum20(c.ch, d.nat) === 20) { o.hp = 1; o.olumB = 0; o.olumF = 0; sonuc.detay += ' → 1 CP ile bilinci yerine geldi (hâlâ yerde)!'; }
      else if (d.nat === 1) { o.olumF = Math.min(3, (o.olumF || 0) + 2); sonuc.detay += ' → iki başarısızlık'; }
      else if (d.nat + yorgunCeza(c.ch) >= 10) { o.olumB = Math.min(3, (o.olumB || 0) + 1); sonuc.detay += ' → başarı' + (o.olumB >= 3 ? ' (dengede, bilinçsiz)' : ''); }
      else { o.olumF = Math.min(3, (o.olumF || 0) + 1); sonuc.detay += ' → başarısızlık' + (o.olumF >= 3 ? ' (öldü)' : ''); }
      sonuc.toplam = d.nat;
    }
  }
  if (el.dataset.rKz) sonuc.detay = (sonuc.detay ? sonuc.detay + '<br>' : '') + esc(el.dataset.rKz);
  const saldiriZari = el.dataset.r !== undefined && el.dataset.r !== '';
  if (saldiriZari && el.dataset.rTur === 'saldiri' && OZ.hedefler.length) {
    sonuc.hedef = OZ.hedefler.slice(); sonuc.ad += ' → ' + sonuc.hedef.join(', ');
    sonuc.saldiri = { toplam: sonuc.toplam, nat: sonuc.sinif === 'nat20' && !sonuc.kritikNat ? 20 : sonuc.sinif === 'nat1' ? 1 : 0, sald: el.dataset.rSald || '', kritik: !!sonuc.kritikNat, yariIska: (K24(c.ch) && !!el.dataset.rHasar && krGucluCantrip(c, ad)) || b1YariIska(ad) };
    if (typeof yakin5 === 'function') sonuc.saldiri.yakin = sonuc.hedef.filter(h => yakin5(c, el, h)); // 5 ft içindekiler: felçli/bilinçsizse isabet kritik
  }
  if (el.dataset.rHasar) {
    if (iskaKesin && !b1YariIska(ad) && !(K24(c.ch) && krGucluCantrip(c, ad))) sonuc.detay += '<br>Iska (doğal 1).';
    else if (saldiriZari) {
      // iki adım: önce isabet, isabet ettiyse hasar zarı
      OZ.bekleyen[sonuc.gid] = { ad, hasar: el.dataset.rHasar, sald: el.dataset.rSald || '', finesse: el.dataset.rFinesse !== undefined, kritik, hedef: sonuc.hedef || [], firlat: !!el.dataset.rAtilan };
      if (!OZ.hedefler.length && OZ.hedefBilgi && OZ.hedefBilgi().length) sonuc.detay += '<br><small class="zp-iska">🎯 Hedef seçilmedi: DM hasarı elle uygulamalı. Önce inisiyatif sırasından hedefinizi seçin.</small>';
      sonuc.detay += `<br><span class="zp-hasar-bekle"><button type="button" class="zp-at ana" data-oz-hasar="${sonuc.gid}">🎲 Hasar at${kritik ? ' (kritik)' : ''}</button> <small>isabet ettiyse</small></span><!--hs-->`;
    } else {
      // kurtarma zarlı etkiler (ör. Sacred Flame): hasar hemen atılır
      const r = ozHasarHesapla(c, el.dataset.rHasar, '', false, false, sonuc.gid);
      sonuc.detay = (sonuc.detay ? sonuc.detay + '<br>' : '') + r.detay;
      sonuc.hasar = r.toplam;
      if (OZ.hedefler.length) { sonuc.hedef = OZ.hedefler.slice(); sonuc.ad += ' → ' + sonuc.hedef.join(', '); const kk = /(GÜÇ|ÇEV|DAY|ZEK|BİL|KAR) KZ (\d+)/.exec(el.dataset.rKz || ''); if (kk) sonuc.kurtarma = { yet: KISA_YET[kk[1]], kz: +kk[2], yari: krGucluCantrip(c, ad), buyu: tpBuyuAdBul(ad) }; }
    }
  }
  const cep = el.dataset.rSald === 'ranged' ? ozCephane(c, ad) || (typeof ozAtilan === 'function' ? ozAtilan(c, ad) : '') : '';
  if (cep) sonuc.detay = (sonuc.detay || '') + `<br><small>${esc(cep)}</small>`;
  ozEkle(sonuc);
  if (c.kayit) c.kayit(ad, sonuc);
  if (cep || el.dataset.rOlum !== undefined || el.dataset.rKons !== undefined) { c.kaydet(); c.yenile(); }
}

/* ---------- büyü yapma */
function ozYuvalar(ch, s, seviye) {
  const o = ch.oyun || {}, yk = o.yuva || {}, L = [];
  (s.tumBuyu || [s.buyu]).filter(b => b && !b.sadeceIrk).forEach(b => {
    (b.yuvalar || []).forEach((n, i) => { if (n && i + 1 >= seviye) L.push({ yol: 'oyun.yuva.' + (i + 1), seviye: i + 1, max: n, kul: yk[i + 1] || 0, ad: (i + 1) + '. seviye yuva' }); });
    if (b.pakt && b.pakt.seviye >= seviye) L.push({ yol: 'oyun.pakt', seviye: b.pakt.seviye, max: b.pakt.adet, kul: o.pakt || 0, ad: 'Pakt yuvası (' + b.pakt.seviye + '. sv)' });
    if (b.arkanum && b.arkanum.includes(seviye)) L.push({ yol: 'oyun.yuva.ark' + seviye, seviye, max: 1, kul: yk['ark' + seviye] || 0, ad: 'Gizemli Arkanum' });
  });
  return L;
}
/* hedef düğmeleri: büyü penceresinde ve telefonda zar panelinde */
function ozHedefSec() {
  const L = OZ.hedefBilgi ? OZ.hedefBilgi() : []; if (!L.length) return '';
  const ben = OZ.baglam && OZ.baglam() ? OZ.baglam().ch.esId : '', I = typeof ES !== 'undefined' && ES.ini ? ES.ini.sira : -1;
  return `<div class="oz-hedefler" role="group" aria-label="Hedef"><small>🎯 Hedef:</small>${L.map((x, i) => { const s = OZ.hedefler.includes(x.ad); return `<button type="button" class="${s ? 'secili' : ''}${x.oyuncu ? ' oyuncu' : ''}" data-es="hedef" data-ad="${esc(x.ad)}" aria-pressed="${s}">${i === I ? '▶ ' : ''}${ben && x.esId === ben ? 'Sen' : esc(x.ad)}${x.saglik && x.saglik !== 'sağlam' ? ` <i>${esc(x.saglik)}</i>` : ''}</button>`; }).join('')}</div>`;
}
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#modal .oz-hedefler button')) setTimeout(() => { const k = document.querySelector('#modal .oz-hedefler'); if (k) k.outerHTML = ozHedefSec(); }, 0); });
function ozBuyuAc(ad) {
  const c = OZ.baglam && OZ.baglam(); if (!c) return;
  const bb = BUYU_BUL[ad]; if (!bb) return;
  const s = hesapla(c.ch);
  const yuvalar = ozYuvalar(c.ch, s, bb.seviye);
  const bos = yuvalar.filter(y => y.kul < y.max);
  const secenek = bos.map(y => `<button type="button" class="dugme" data-oz-yuva="${y.yol}" data-oz-sv="${y.seviye}" data-oz-buyu="${esc(ad)}">${esc(y.ad)} <small>(${y.max - y.kul}/${y.max} kaldı)</small></button>`);
  if (bb.ritual) secenek.push(`<button type="button" class="dugme" data-oz-yuva="ritual" data-oz-sv="${bb.seviye}" data-oz-buyu="${esc(ad)}">Ritüel olarak (+10 dakika, yuva harcamaz)</button>`);
  secenek.push(`<button type="button" class="dugme" data-oz-yuva="serbest" data-oz-sv="${bb.seviye}" data-oz-buyu="${esc(ad)}" title="Irk büyüsü, eşya veya özellikle yapılan büyüler için">Yuva harcamadan (özellik / eşya)</button>`);
  const o = c.ch.oyun || {};
  document.getElementById('modal-icerik').innerHTML = `<h3>⚡ ${esc(ad)}</h3><p class="modal-alt">${bb.seviye}. seviye · ${OKUL_AD[bb.okul]}${bb.kons ? ' · konsantrasyon' : ''}${bb.ritual ? ' · ritüel' : ''}</p>
    ${bb.kons && o.kons ? `<p class="oz-uyari">Şu an <b>${esc(o.kons)}</b> için konsantre oluyorsunuz; bu büyü onu bitirir.</p>` : ''}
    ${bos.length ? '' : '<p class="oz-uyari">Bu büyü için boş yuva kalmadı.</p>'}
    ${ozHedefSec()}
    <p>Hangi yuvayla yapılsın? Yüksek seviyeli yuva büyüyü güçlendirebilir (açıklamadaki "yüksek seviyede" kısmına bakın).</p>
    <div class="oz-secenek">${secenek.join('')}</div>`;
  document.getElementById('modal').hidden = false;
}
function ozBuyuYap(ad, yol, sv) {
  const c = OZ.baglam && OZ.baglam(); if (!c) return;
  const bb = BUYU_BUL[ad];
  const o = c.ch.oyun = c.ch.oyun || {};
  if (!o.yuva || Array.isArray(o.yuva)) o.yuva = Object.assign({}, o.yuva || {});
  let not = '';
  if (yol === 'ritual') not = 'ritüel olarak (yuva harcanmadı)';
  else if (yol === 'serbest') not = 'yuva harcanmadı';
  else {
    const s = hesapla(c.ch), y = ozYuvalar(c.ch, s, +sv).find(x => x.yol === yol);
    if (!y || y.kul >= y.max) { alert('Bu yuva kalmadı.'); return; }
    yolAyarla(c.ch, yol, y.kul + 1);
    not = `${y.ad} harcandı · kalan ${y.max - y.kul - 1}/${y.max}`;
  }
  const konsuz = OZ._buyuEk && OZ._buyuEk.ad === ad && OZ._buyuEk.konsuz; if (konsuz) not += ' · konsantrasyon istemez' + (ad === 'Bestow Curse' ? '' : ', 1 dk');
  if (bb && bb.kons && !konsuz) {
    if (o.kons && o.kons !== ad) not += ` · ${o.kons} konsantrasyonu bitti`;
    o.kons = ad; not += ' · konsantrasyon başladı';
    c.buyuYapildi && c.buyuYapildi(true);
  }
  document.getElementById('modal').hidden = true;
  const hdf = OZ.hedefler.slice();
  const esv = OZ._buyuEk && OZ._buyuEk.ad === ad && OZ._buyuEk.sv; // değnek: şarja göre yükselen seviye
  const etk = b1YapEtk(ad, ozBuyuEtki(ad, esv || (yol === 'ritual' || yol === 'serbest' ? (bb ? bb.seviye : 0) : +sv)));
  const gid = 'g' + (++OZ.sayac);
  const kz = etk.yet ? hesapla(c.ch).buyuDC : null;
  let detay = esc(not);
  if (etk.yet) detay += `<br>Hedefler <b>${YETENEK_KISA[etk.yet]} kurtarması</b> yapar (KZ ${kz})${etk.zar ? (etk.yari ? ' · başarılıysa yarı hasar' : ' · başarılıysa hasar yok') : ''}${etk.durumlar.length ? ` · kurtaramayan <b>${etk.durumlar.join(', ')}</b> olur${etk.tekrar ? ' (her turunun sonunda kurtarmayı tekrarlar)' : ''}` : ''}${hdf.length ? ' — DM atıyor…' : ''}`;
  if (etk.zar && etk.yet) {
    OZ.bekleyen[gid] = { ad: '⚡ ' + ad, hasar: etk.zar, sald: '', finesse: false, kritik: false, hedef: hdf };
    detay += `<br><span class="zp-hasar-bekle"><input class="zp-hasar-ifade" data-oz-hasar-ifade="${gid}" value="${esc(etk.zar)}" title="Gerekirse düzeltin (ör. 10d6 ateş)"> <button type="button" class="zp-at ana" data-oz-hasar="${gid}">🎲 Hasar at</button></span><!--hs-->`;
  }
  ozEkle({ ad: '⚡ ' + ad + (yol !== 'ritual' && yol !== 'serbest' && +sv > bb.seviye ? ` (${sv}. sv)` : '') + (hdf.length ? ' → ' + hdf.join(', ') : ''), gid, detay, sinif: 'buyu', hedef: hdf, kurtarma: etk.yet && hdf.length ? { yet: etk.yet, kz, yari: etk.yari && !!etk.zar, buyu: ad, durumlar: etk.durumlar, tekrar: etk.tekrar, kons: etk.kons } : null });
  if (c.kayit) c.kayit('⚡ ' + ad + (hdf.length ? ' → ' + hdf.join(', ') : ''), { detay: not });
  c.kaydet(); c.yenile();
  // kurtarmasız hasar büyüleri: saldırı zarlı (Guiding Bolt, Scorching Ray…) ya da otomatik isabet (Magic Missile)
  const svE = esv || (yol === 'ritual' || yol === 'serbest' ? (bb ? bb.seviye : 0) : +sv);
  if (krBuyuSon(c, ad, svE, hdf, gid)) return;
  if (typeof tpBuyuIyiles === 'function' && typeof TP_SIFA !== 'undefined' && TP_SIFA[ad]) { tpBuyuIyiles(c, ad, svE); return; }
  if (!etk.yet || !etk.zar || etk.zarOnce || etk.ekSaldiri) ozBuyuHasar(c, ad, svE, etk, hdf);
}

// Hasarı başka yerde işlenen ya da yapılınca hasar vermeyen büyüler (ek hasar düğmeleri, kaza hasarı…)
const OZ_HASAR_ATLA = ['Hex', "Hunter's Mark", 'Dimension Door', 'Teleport', 'Wish', 'Alter Self', 'Enlarge/Reduce'];
function ozBuyuHasar(c, ad, sv, etk, hdf) {
  const d = String((typeof BUYU_DETAY !== 'undefined' && BUYU_DETAY[ad] || [])[4] || '');
  const ana = d.split(/Yüksek seviye/)[0];
  const bb = BUYU_BUL[ad] || {};
  if (OZ_HASAR_ATLA.includes(ad)) return;
  if (ad === 'Magic Missile') { ozFuzeAc(c, sv, hdf); return; }
  const s = hesapla(c.ch);
  const blok = (s.tumBuyu || []).find(b => !b.sadeceIrk) || s.buyu || {};
  let zar = etk.zarKesin || etk.zarOnce || etk.ekSaldiri || etk.zar;
  if (SURUM24.k24 && BUYU_MOD24[ad]) { const m = s.mod[blok.yetenek] || 0; zar = zar.replace(/^(\d+d\d+)/, `$1${m ? (m > 0 ? '+' : '') + m : ''}`); }
  if (ad === 'Spiritual Weapon') { const m = s.mod[blok.yetenek] || 0; zar = `${1 + (SURUM24.k24 ? Math.max(0, sv - 2) : Math.floor(Math.max(0, sv - 2) / 2))}d8${m ? (m > 0 ? '+' : '') + m : ''} güç`; }
  if (/büyü saldırısı/i.test(ana)) {
    const atak = blok.atak || 0;
    const isin = ad === 'Scorching Ray' ? 3 + Math.max(0, sv - (bb.seviye || 2)) : 1;
    const once = OZ.hedefler; OZ.hedefler = hdf.slice();
    try {
      for (let i = 1; i <= isin; i++) {
        const el = document.createElement('button');
        Object.assign(el.dataset, { r: atak, rAd: `⚡ ${ad}${isin > 1 ? ` (ışın ${i}/${isin})` : ''}`, rTur: 'saldiri', rSald: /yakın dövüş büyü saldırısı/i.test(ana) ? 'melee' : 'buyu' });
        if (zar) el.dataset.rHasar = zar;
        ozAt(el);
      }
    } finally { OZ.hedefler = once; }
    return;
  }
  if (!zar || (etk.yet && !etk.zarKesin && !etk.zarOnce)) return;
  // Divine Favor, Branding Smite, Cloud of Daggers… hasar büyü yapılınca değil, etki tetiklenince gelir:
  // düğmeyi hazır bırak, oyuncu uygun anda basar
  const gid = 'g' + (++OZ.sayac);
  OZ.bekleyen[gid] = { ad: '⚡ ' + ad, hasar: zar, sald: '', finesse: false, kritik: false, hedef: hdf.slice() };
  ozEkle({ ad: `⚡ ${ad}: hasar zarı hazır`, gid, sinif: 'buyu',
    detay: `<small>${esc(ana.length > 160 ? ana.slice(0, 160) + '…' : ana)}</small><br><span class="zp-hasar-bekle"><input class="zp-hasar-ifade" data-oz-hasar-ifade="${gid}" value="${esc(zar)}"> <button type="button" class="zp-at ana" data-oz-hasar="${gid}">🎲 Hasar at</button> <small>etki tetiklenince (isabette / alana girince)</small></span><!--hs-->` });
}

/* Magic Missile: 3 dart (+1 / yükseltilen seviye); dartlar hedeflere dağıtılır, her dart 1d4+1 güç */
function ozFuzeAc(c, sv, hdf) {
  const dart = 2 + Math.max(1, sv || 1);
  const benAd = c.ch.ad || 'Ben';
  const liste = (OZ.hedefBilgi ? OZ.hedefBilgi() : []).map(x => x.ad).filter(a => a && a !== benAd);
  hdf.forEach(a => { if (!liste.includes(a)) liste.push(a); });
  const pay = {}; hdf.forEach((a, i) => { pay[a] = 0; }); for (let i = 0; i < dart && hdf.length; i++) pay[hdf[i % hdf.length]]++;
  if (!hdf.length && liste.length === 1) pay[liste[0]] = dart;
  const satir = a => `<label class="fz-satir"><span>${esc(a)}</span><input type="number" min="0" max="${dart}" value="${pay[a] || 0}" data-fz-ad="${esc(a)}"></label>`;
  document.getElementById('modal-icerik').innerHTML = `<h3>⚡ Magic Missile — ${dart} mermi</h3>
    <p class="modal-alt">Her mermi kendiliğinden isabet eder ve 1d4 + 1 güç hasarı verir. Mermileri hedeflere dağıt (hepsi tek hedefe de gidebilir).</p>
    ${liste.length ? `<div class="fz-liste">${liste.map(satir).join('')}</div>` : '<p class="modal-not">Seçilebilecek hedef yok (oturum dışı). Mermiler hedefsiz atılır; hasarı DM\'e söyleyin.</p>'}
    <div class="fz-elle"><input type="text" data-fz-elle placeholder="Listede olmayan hedef (ad)"> <input type="number" min="0" max="${dart}" value="0" data-fz-elle-n style="width:60px"></div>
    <p class="fz-kalan" data-fz-kalan></p>
    <div class="oz-secenek"><button type="button" class="dugme ana" data-fz-at="${dart}">🎲 Mermileri at</button></div>`;
  document.getElementById('modal').hidden = false;
  ozFuzeSay();
}
function ozFuzeSay() {
  const k = document.querySelector('[data-fz-kalan]'), b = document.querySelector('[data-fz-at]'); if (!k || !b) return;
  const dart = +b.dataset.fzAt;
  const top = [...document.querySelectorAll('[data-fz-ad], [data-fz-elle-n]')].reduce((t, i) => t + (parseInt(i.value) || 0), 0);
  const hedefYok = !document.querySelector('[data-fz-ad]') && !document.querySelector('[data-fz-elle]').value.trim();
  k.textContent = hedefYok ? `${dart} mermi hedefsiz atılacak.` : top === dart ? `${dart} merminin hepsi dağıtıldı.` : top < dart ? `${dart - top} mermi dağıtılmadı (hedefsiz atılır).` : `Fazla: en çok ${dart} mermi var.`;
  k.className = 'fz-kalan' + (top > dart ? ' oz-uyari' : '');
  b.disabled = top > dart;
}
function ozFuzeAt(dart) {
  const c = OZ.baglam && OZ.baglam(); if (!c) return;
  const pay = [...document.querySelectorAll('[data-fz-ad]')].map(i => [i.dataset.fzAd, parseInt(i.value) || 0]);
  const elle = (document.querySelector('[data-fz-elle]') || {}).value || '';
  if (elle.trim()) pay.push([elle.trim().slice(0, 60), parseInt(document.querySelector('[data-fz-elle-n]').value) || 0]);
  const dagitilan = pay.reduce((t, p) => t + p[1], 0);
  if (dagitilan > dart) return;
  if (dagitilan < dart) pay.push(['', dart - dagitilan]);
  document.getElementById('modal').hidden = true;
  pay.filter(p => p[1] > 0).forEach(([hedef, n]) => {
    const L = Array.from({ length: n }, () => ozIfade('1d4+1', false));
    const toplam = L.reduce((t, z) => t + z.toplam, 0);
    const g = { ad: `⚡ Magic Missile${hedef ? ' → ' + hedef : ''} (${n} mermi)`, gid: 'g' + (++OZ.sayac), toplam, detay: esc(`${n} mermi: ${L.map(z => z.toplam).join(' + ')} = ${toplam} güç hasarı`) + (hedef ? '' : '<br><small>Hedef seçilmedi: DM hasarı elle uygular.</small>'), sinif: 'buyu' };
    if (hedef) { g.hedef = [hedef]; g.hasar = toplam; }
    ozEkle(g); if (c.kayit) c.kayit(g.ad, g);
  });
}
document.addEventListener('input', e => { if (e.target.closest && e.target.closest('#modal-icerik [data-fz-ad], #modal-icerik [data-fz-elle-n], #modal-icerik [data-fz-elle]')) ozFuzeSay(); });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-fz-at]'); if (b) { e.preventDefault(); e.stopPropagation(); ozFuzeAt(+b.dataset.fzAt); } }, true);
/* Hasar sonrası konsantrasyon hatırlatması (sayfalar çağırır) */
function ozKonsHasar(ch, s, hasar) {
  const o = ch.oyun || {};
  if (!o.kons || hasar <= 0) return;
  if ((o.hp ?? s.hp) <= 0) { ozEkle({ ad: 'Konsantrasyon bitti', detay: esc(o.kons) + ' — CP 0\'a düştü.', sinif: 'nat1' }); o.kons = ''; return; }
  const kz = Math.max(10, Math.floor(hasar / 2));
  ozEkle({ ad: 'Konsantrasyon kurtarması gerekli', detay: `${esc(o.kons)} · KZ ${kz} <button type="button" class="zp-at" data-r="${s.kurtarma.CON}" data-r-ad="Konsantrasyon kurtarması" data-r-hedef="${kz}" data-r-kons data-r-tur="kurtarma" data-r-yet="CON">🎲 DAY kurtarması at (${isaret(s.kurtarma.CON)})</button>`, sinif: 'buyu' });
}

/* ---------- oyun içinde hazırlanan büyüleri değiştirme (uzun dinlenmeden sonra) */
function ozHazirBlok(s, yol) { return yol === 'buyuler' ? s.buyu : (s.ekBuyu || []).find(x => x.ekYol === yol); }
function ozHazirAc(yol) {
  const c = OZ.baglam && OZ.baglam(); if (!c) return;
  const s = hesapla(c.ch), b = ozHazirBlok(s, yol); if (!b) return;
  const harita = yolOku(c.ch, yol) || {};
  const herZaman = new Set((b.herZaman || []).map(x => x.ad));
  const kitap = b.hazirlik === 'spellbook';
  const aday = kitap ? Object.keys(harita).filter(a => harita[a] && harita[a].s && BUYU_BUL[a] && BUYU_BUL[a].seviye > 0)
    : BUYULER.filter(x => x.seviye > 0 && x.seviye <= b.maxSeviye && (x.siniflar.includes(b.liste) || (b.ekHarf && [...b.ekHarf].some(q => x.siniflar.includes(q))) || (harita[x.ad] && harita[x.ad].s))).map(x => x.ad);
  const secili = a => kitap ? !!(harita[a] && harita[a].h) : !!(harita[a] && harita[a].s);
  const say = aday.filter(a => !herZaman.has(a) && secili(a)).length;
  const gruplar = {};
  aday.filter(a => !herZaman.has(a)).forEach(a => { const l = BUYU_BUL[a].seviye; (gruplar[l] = gruplar[l] || []).push(a); });
  document.getElementById('modal-icerik').innerHTML = `<h3>📖 Hazırlanan büyüler — ${esc(b.sinifAd || '')}</h3>
    <p class="modal-alt">Uzun dinlenmeden sonra hazırladığın büyüleri değiştirebilirsin. ${kitap ? 'Büyü kitabındaki büyülerden seç.' : 'Sınıf listesinin tamamından seç.'}${herZaman.size ? ' Alan/yemin büyüleri her zaman hazırdır ve sayılmaz.' : ''}</p>
    <p class="oz-sayac ${say > b.hazirSayisi ? 'hata' : ''}">Hazırlanan: <b>${say} / ${b.hazirSayisi}</b></p>
    <div class="oz-hazir">${Object.keys(gruplar).sort((x, y) => x - y).map(l => `<div><b>${l}. seviye</b>${gruplar[l].sort((x, y) => x.localeCompare(y)).map(a => `<label><input type="checkbox" data-hd-yol="${esc(yol)}" data-hd="${esc(a)}"${secili(a) ? ' checked' : ''}> <span data-detay="${esc(a)}" class="oz-bad">${esc(a)}</span>${BUYU_BUL[a].ritual ? ' <small>R</small>' : ''}${BUYU_BUL[a].kons ? ' <small>K</small>' : ''}</label>`).join('')}</div>`).join('') || '<p>Liste boş.</p>'}</div>
    <div class="sa-dugmeler"><button type="button" class="dugme ana" data-eylem="kapat">Tamam</button></div>`;
  document.getElementById('modal').hidden = false;
}
function ozHazirDegistir(el) {
  const c = OZ.baglam && OZ.baglam(); if (!c) return;
  const yol = el.dataset.hdYol, ad = el.dataset.hd;
  if (!yolOku(c.ch, yol)) yolAyarla(c.ch, yol, {});
  const harita = yolOku(c.ch, yol);
  const s = hesapla(c.ch), b = ozHazirBlok(s, yol);
  harita[ad] = harita[ad] || {};
  if (b && b.hazirlik === 'spellbook') harita[ad].h = el.checked;
  else { harita[ad].s = el.checked; if (!el.checked) delete harita[ad]; }
  c.kaydet(); c.yenile();
  const sc = document.querySelector('#modal-icerik .modal-alt'); const y = window.scrollY;
  ozHazirAc(yol); window.scrollTo(0, y); void sc;
}

function ozBagla(baglam) {
  document.addEventListener('change', e => {
    if (e.target.matches && e.target.matches('[data-hd]')) ozHazirDegistir(e.target);
    const de = e.target.closest && e.target.closest('[data-oz-durum-ekle], [data-oz-yorgunluk]');
    if (de) {
      const c = OZ.baglam && OZ.baglam(); if (!c) return;
      const o = c.ch.oyun = c.ch.oyun || {};
      if (de.dataset.ozDurumEkle !== undefined) { if (de.value) o.durumlar = [...new Set([...(o.durumlar || []), de.value])]; }
      else { if (yorgunlukSor(c.ch, +de.value)) o.yorgunluk = +de.value; }
      OZ.ekAcik = true; c.kaydet(); c.yenile(); ozPanel();
    }
  });
  OZ.baglam = function () { const c = baglam.apply(this, arguments); if (c && c.ch) surum24(K24(c.ch)); return c; };
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'zp-ifade') { e.preventDefault(); ozSerbest(e.target.value); } });
  document.addEventListener('input', e => { if (e.target.id === 'zp-ifade') OZ.serbestIfade = e.target.value; });
  document.addEventListener('click', e => {
    if (!document.body.classList.contains('onizleme')) return;
    const t = e.target;
    const m = t.closest('[data-oz-mod]');
    if (m) { OZ.mod = m.dataset.ozMod; ozPanel(); return; }
    if (t.closest('[data-oz-kapat]')) { OZ.gecmis = []; ozPanel(); return; }
    const ekA = t.closest('[data-oz-ek-ac]');
    if (ekA) { OZ.ek[ekA.dataset.ozEkAc] = !OZ.ek[ekA.dataset.ozEkAc]; if (ekA.dataset.ozEkAc === 'ofke') { const c = baglam(); if (c) { (c.ch.oyun = c.ch.oyun || {}).ofkeli = OZ.ek.ofke; c.kaydet(); } } ozPanel(); return; }
    const sf = t.closest('[data-sarf]');
    if (sf) { e.stopPropagation(); ozSarfKullan(+sf.dataset.sarf); return; }
    const hs = t.closest('[data-oz-hasar]');
    if (hs) { ozHasarAt(hs.dataset.ozHasar); return; }
    const sb = t.closest('[data-oz-serbest]');
    if (sb) { ozSerbest(sb.dataset.ozSerbest === 'ifade' ? (document.getElementById('zp-ifade') || {}).value : sb.dataset.ozSerbest); return; }
    if (t.closest('[data-oz-hedef-temizle]')) { OZ.hedefler = []; ozPanel(); if (typeof esOyuncuSerit === 'function') esOyuncuSerit(); return; }
    const ekT = t.closest('[data-oz-ek]');
    if (ekT) { ozEkAt(ekT); return; }
    const dSil = t.closest('[data-oz-durum-sil]');
    if (dSil) { const c = baglam(); if (c) { const o = c.ch.oyun = c.ch.oyun || {}; o.durumlar = (o.durumlar || []).filter(x => x !== dSil.dataset.ozDurumSil); c.kaydet(); c.yenile(); ozPanel(); } return; }
    if (t.closest('[data-oz-ek-ozet]')) { setTimeout(() => { const d = document.querySelector('#zar-panel .zp-ek'); OZ.ekAcik = !!(d && d.open); }, 0); return; }
    const yv = t.closest('[data-oz-yuva]');
    if (yv) { ozBuyuYap(yv.dataset.ozBuyu, yv.dataset.ozYuva, yv.dataset.ozSv); return; }
    const hd = t.closest('[data-hazir-degis]');
    if (hd) { ozHazirAc(hd.dataset.hazirDegis); return; }
    const by = t.closest('[data-buyu-yap]');
    if (by) { e.stopPropagation(); ozBuyuAc(by.dataset.buyuYap); return; }
    if (t.closest('[data-kons-bitir]')) { const c = baglam(); if (c) { (c.ch.oyun || {}).kons = ''; c.buyuYapildi && c.buyuYapildi(false); c.kaydet(); c.yenile(); } return; }
    if (t.closest('input, textarea, select, [data-detay], [data-esya], [data-sayac]')) return;
    const r = t.closest('[data-r-ad]');
    if (r) ozAt(r);
  }, true);
  ozPanel();
}

/* 0 CP = Bilinçsiz (kural): GÜÇ/ÇEV kurtarmaları otomatik başarısız, saldırılar avantajlı, 5 ft'ten isabet kritik.
   0 CP'ye düşünce Bilinçsiz + Yerde kendiliğinden eklenir; iyileşince (CP > 0) yalnızca otomatik eklenen Bilinçsiz kalkar
   (Yerde kalır: kalkmak için hareketin yarısı harcanır). */
/* 0 CP kuralları: once = vuruştan önceki CP, kalan = CP'ye geçen hasar, maks = azami CP. Dönen metin: karakter anında öldüyse nedeni */
function olumHasar(o, once, kalan, maks) {
  if (!(kalan > 0)) return '';
  if (kalan - once >= maks) { o.olumB = 0; o.olumF = 3; return `☠ Çok ağır hasar: ${once > 0 ? `0 CP'den sonra artan ${kalan - once}` : `0 CP'deyken alınan ${kalan}`} hasar azami CP'ye (${maks}) ulaştı — anında öldü`; }
  if (once <= 0) { if (o.olumB >= 3) o.olumB = 0; o.olumF = Math.min(3, (o.olumF || 0) + 1); }
  return '';
}
function bilincsizEsitle(o) {
  if (!o) return o;
  if (!Array.isArray(o.durumlar)) o.durumlar = [];
  const sifir = o.hp !== undefined && o.hp !== null && o.hp !== '' && +o.hp <= 0;
  if (sifir) {
    if (!o.durumlar.includes('Bilinçsiz')) { o.durumlar.push('Bilinçsiz'); o.bilincsizOto = 1; if (!o.durumlar.includes('Yerde')) o.durumlar.push('Yerde'); }
  } else if (o.bilincsizOto) {
    o.durumlar = o.durumlar.filter(d => d !== 'Bilinçsiz'); delete o.bilincsizOto;
  }
  return o;
}
{ const _ozDurumlarB = ozDurumlar; ozDurumlar = function (ch) { if (ch && ch.oyun) bilincsizEsitle(ch.oyun); return _ozDurumlarB.apply(this, arguments); }; }

/* geçici ZS bonusları (ör. Shield +5, oyuncunun bir sonraki sırasına kadar): ch.oyun.zsEk = [{ ad, ek, sira }] */
{ const _hesaplaZ = hesapla; hesapla = function (ch) {
  const s = _hesaplaZ.apply(this, arguments);
  const L = ch && ch.oyun && Array.isArray(ch.oyun.zsEk) ? ch.oyun.zsEk : [];
  L.forEach(e => { if (+e.ek) { s.zs += +e.ek; s.zsAciklama = (s.zsAciklama || '') + `, ${e.ad} +${e.ek}`; } });
  return s;
}; }
