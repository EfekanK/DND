/* Hesaplama motoru: karakter seçimlerinden (ch) türetilen tüm değerleri (s) hesaplar. */
'use strict';

// Konsantrasyon bilgisini büyü açıklamasındaki süreden al (spells.js'teki liste bazı büyülerde hatalı)
if (typeof BUYULER !== 'undefined' && typeof BUYU_DETAY !== 'undefined') BUYULER.forEach(b => { const d = BUYU_DETAY[b.ad]; if (d && d[3]) b.kons = /konsantrasyon/i.test(d[3]); });

const modu = p => Math.floor((p - 10) / 2);
const isaret = n => (n >= 0 ? '+' : '−') + Math.abs(n);
const sinirla = (n, a, b) => Math.max(a, Math.min(b, n));

const POINT_BUY_MALIYET = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
const STANDART_DIZI = [15, 14, 13, 12, 10, 8];

const CANTRIP_SALDIRI = {
  'Fire Bolt': { tip: 'atak', zar: 'd10', tur: 'ateş', menzil: '120 ft' },
  'Ray of Frost': { tip: 'atak', zar: 'd8', tur: 'soğuk', menzil: '60 ft' },
  'Shocking Grasp': { tip: 'atak', zar: 'd8', tur: 'yıldırım', menzil: 'dokunma' },
  'Chill Touch': { tip: 'atak', zar: 'd8', tur: 'nekrotik', menzil: '120 ft' },
  'Eldritch Blast': { tip: 'atak', zar: 'd10', tur: 'güç', menzil: '120 ft', isin: true },
  'Produce Flame': { tip: 'atak', zar: 'd8', tur: 'ateş', menzil: '30 ft' },
  'Thorn Whip': { tip: 'atak', zar: 'd6', tur: 'delme', menzil: '30 ft' },
  'Sacred Flame': { tip: 'DEX', zar: 'd8', tur: 'ışıma', menzil: '60 ft' },
  'Acid Splash': { tip: 'DEX', zar: 'd6', tur: 'asit', menzil: '60 ft' },
  'Poison Spray': { tip: 'CON', zar: 'd12', tur: 'zehir', menzil: '10 ft' },
  'Vicious Mockery': { tip: 'WIS', zar: 'd4', tur: 'psişik', menzil: '60 ft' },
};

function yeniKarakter() {
  return {
    surum: 1, kural: '2014', apBonus: { tur: '21', iki: '', bir: '' }, ustalik: [], turBoy: '', turYetenek: '',
    ad: '', oyuncu: '', hizalanim: 'Tarafsız İyi', xp: '', seviye: 1,
    irk: 'human', altirk: 'standard', sinif: 'fighter', altsinif: '', arkaplan: 'soldier',
    yontem: 'pointbuy', puanlar: { STR: 8, DEX: 8, CON: 8, INT: 8, WIS: 8, CHA: 8 }, zarlar: [],
    serbestBonus: [], asi: { STR: 0, DEX: 0, CON: 0, INT: 0, WIS: 0, CHA: 0 }, hunerler: '', hunerSecim: {}, irkHuner: '',
    beceri: { sinif: [], irk: [], yedek: [], uzmanlik: [], bilgi: [], ekAlt: [], ozelArkaplan: [] },
    stil: '', stil2: '', ejder: '', ejderAtasi: '', arazi: '', manevralar: [], secimler: {},
    zirh: 'none', kalkan: false, silahlar: [], ekipman: '', para: { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0 },
    buyuler: {}, irkCantrip: '', druidCantrip: '', digerListeler: false,
    araclar: '', diller: '', ozelArkaplanOzellik: '',
    kisilik: '', idealler: '', baglar: '', kusurlar: '', gorunum: '', hikaye: '', notlar: '',
    yas: '', boy: '', kilo: '', gozler: '', ten: '', sac: '',
    hpYontem: 'ortalama', hpManuel: '',
    ekSiniflar: [], buyuluEsyalar: [], yukVaryant: false,
  };
}

function altirkGetir(ch) {
  const irk = IRKLAR[ch.irk] || IRKLAR.human;
  return irk.altirklar[ch.altirk] || Object.values(irk.altirklar)[0];
}

/* Büyü kaynağını (sınıf veya alt sınıf) döndürür */
function buyuKaynagi(ch, sv) {
  const sinif = sinifTablo(ch)[ch.sinif];
  if (sinif.buyu) return sinif.buyu;
  const alt = sinif.altsiniflar[ch.altsinif];
  if (alt && alt.buyu && sv >= sinif.altSinifSeviye) return alt.buyu;
  return null;
}

/* eski kayıtlardaki "cıvata" adı arbalet okuna çevrilir */
function arbaletOkuAdi(ch) {
  const c = t => t.replace(/arbalet cıvatası|cıvata(?![a-zçğıöşü])/gi, m => (/^[AC]/.test(m) ? 'Arbalet oku' : 'arbalet oku'));
  if (/cıvata/i.test(ch.ekipman || '')) ch.ekipman = c(ch.ekipman);
  if (/döven/i.test(ch.ekipman || '')) ch.ekipman = ch.ekipman.replace(/(^|[^a-zçğıöşü])döven(?![a-zçğıöşü])/gim, '$1Zincirli topuz');
  const S = (ch.oyun || {}).cephaneSavas; if (S && S['cıvata']) { const v = S['cıvata'], y = S['arbalet oku']; S['arbalet oku'] = { n: v.n + (y ? y.n : 0), ad: c(v.ad || 'arbalet oku') }; delete S['cıvata']; }
}
function hesapla(ch) {
  arbaletOkuAdi(ch); const s = { uyarilar: [], k24: K24(ch) };
  const sv = sinirla(parseInt(ch.seviye) || 1, 1, 20);
  s.seviye = sv; // ana sınıfın seviyesi
  const irk = IRKLAR[ch.irk] || IRKLAR.human;
  const alt = altirkGetir(ch);
  const sinif = sinifTablo(ch)[ch.sinif];
  const altS = sv >= sinif.altSinifSeviye ? sinif.altsiniflar[ch.altsinif] || null : null;
  const ap = ARKAPLANLAR[ch.arkaplan] || ARKAPLANLAR.soldier;
  s.irk = irk; s.alt = alt; s.sinif = sinif; s.altS = altS; s.ap = ap;
  if (sv >= sinif.altSinifSeviye && !altS) s.uyarilar.push(`${sinif.altSinifAd} seçilmedi.`);
  /* ---- çok sınıf */
  const gorulen = new Set([ch.sinif]);
  const ekS = (ch.ekSiniflar || []).filter(e => e && sinifTablo(ch)[e.sinif] && !gorulen.has(e.sinif) && gorulen.add(e.sinif)).map(e => {
    const si = sinifTablo(ch)[e.sinif], l = sinirla(parseInt(e.seviye) || 1, 1, 19);
    const a = l >= si.altSinifSeviye ? si.altsiniflar[e.altsinif] || null : null;
    if (l >= si.altSinifSeviye && !a) s.uyarilar.push(`${si.ad}: ${si.altSinifAd} seçilmedi.`);
    return { id: e.sinif, sinif: si, sv: l, altS: a, altKey: a ? e.altsinif : '', kayit: e };
  });
  s.ekSiniflar = ekS;
  s.siniflar = [{ id: ch.sinif, sinif, sv, altS, altKey: altS ? ch.altsinif : '', ana: true }, ...ekS];
  const svT = s.siniflar.reduce((t, x) => t + x.sv, 0);
  if (svT > 20) s.uyarilar.push(`Toplam seviye ${svT}; en fazla 20 olabilir.`);
  s.toplamSeviye = Math.min(20, svT);
  s.pb = PROF_BONUS(s.toplamSeviye);
  const L = id => s.siniflar.filter(x => x.id === id).reduce((t, x) => t + x.sv, 0);
  const altVar = (id, a) => s.siniflar.some(x => x.id === id && x.altKey === a);
  s.sinifSv = L; s.altVar = altVar;
  /* ---- hünerler ve büyülü eşyalar */
  const hunerSatir = (ch.hunerler || '').split('\n').map(x => x.trim()).filter(Boolean);
  if (alt.feat && ch.irkHuner && ch.irkHuner.trim()) hunerSatir.unshift(ch.irkHuner.trim());
  if (ap.feat) hunerSatir.unshift(k24FeatAd(ap.feat));
  s.hunerler = hunerSatir.map(hunerCoz);
  const huner = k => s.hunerler.some(h => h.anahtar === k); const epikY = s.k24 ? s.hunerler.filter(h => h.h && h.h.epik && h.yet).map(h => h.yet) : [];
  s.huner = huner;
  s.buyuluEsyalar = (ch.buyuluEsyalar || []).map(buyuluEtki);
  const etkin = s.buyuluEsyalar.filter(e => !e.bagGerek || e.bag);
  const bagli = s.buyuluEsyalar.filter(e => e.bagGerek && e.bag).length;
  if (bagli > 3) s.uyarilar.push(`${bagli} eşyaya bağlanılmış; en fazla 3 eşyaya bağlanılabilir.`);

  /* ---- yetenek puanları */
  s.temel = {};
  YETENEKLER.forEach(y => (s.temel[y] = parseInt(ch.puanlar[y]) || 8));
  if (ch.yontem === 'pointbuy') {
    let harcanan = 0;
    YETENEKLER.forEach(y => { harcanan += POINT_BUY_MALIYET[s.temel[y]] ?? 99; });
    s.pointBuyHarcanan = harcanan;
    if (harcanan > 27) s.uyarilar.push(`Puan satın alma: ${harcanan}/27 puan harcandı (fazla).`);
  } else if (ch.yontem === 'standard' || ch.yontem === 'roll') {
    const havuz = (ch.yontem === 'standard' ? STANDART_DIZI : (ch.zarlar || [])).slice();
    const kullanilan = YETENEKLER.map(y => s.temel[y]);
    const kopya = havuz.slice();
    let gecerli = kopya.length === 6;
    kullanilan.forEach(v => { const i = kopya.indexOf(v); if (i >= 0) kopya.splice(i, 1); else gecerli = false; });
    if (!gecerli) s.uyarilar.push(ch.yontem === 'standard' ? 'Standart dizinin (15,14,13,12,10,8) her değeri bir kez kullanılmalı.' : 'Zarla atılan değerlerin her biri bir kez kullanılmalı.');
  }
  s.irkBonus = { STR: 0, DEX: 0, CON: 0, INT: 0, WIS: 0, CHA: 0 };
  const ekle = b => b && Object.entries(b).forEach(([y, v]) => (s.irkBonus[y] += v));
  if (!alt.bonusYok) ekle(irk.bonus);
  ekle(alt.bonus);
  const serbest = alt.serbestBonus || irk.serbestBonus;
  s.serbestBonusAyar = serbest || null;
  if (serbest) {
    const secim = (ch.serbestBonus || []).slice(0, serbest.adet).filter(y => y && !(serbest.haric || []).includes(y));
    const benzersiz = [...new Set(secim)];
    benzersiz.forEach(y => (s.irkBonus[y] += serbest.miktar));
    if (benzersiz.length < serbest.adet) s.uyarilar.push(`Irk: ${serbest.adet} farklı yetenek için +${serbest.miktar} seçilmeli.`);
  }
  if (ap.yetenekler) { const a = apBonusHesapla(ch, ap); ekle(a.b); if (!a.tamam) s.uyarilar.push('Geçmiş: +2 ve +1 alacak yetenekleri seçin.'); }
  /* yetenek puanı artışları */
  s.asiSayisi = s.siniflar.reduce((t, x) => t + x.sinif.asi.filter(l => l <= x.sv).length, 0);
  s.hunerBonus = { STR: 0, DEX: 0, CON: 0, INT: 0, WIS: 0, CHA: 0 };
  s.hunerler.forEach(h => {
    if (!h.h) return;
    if (h.h.artis) { if (h.yet) { if (!(s.k24 && h.h.epik)) s.hunerBonus[h.yet] += 1; } else s.uyarilar.push(`${h.ad}: +1 için yetenek seçin, ör. "${h.ad} (${h.h.artis.map(y => YETENEK_KISA[y]).join('/')})".`); }
  });
  const hunerSayisi = (ch.hunerler || '').split('\n').map(x => x.trim()).filter(Boolean).length;
  s.hunerSayisi = hunerSayisi;
  s.asiButce = Math.max(0, 2 * (s.asiSayisi - hunerSayisi));
  const asiToplam = YETENEKLER.reduce((t, y) => t + (parseInt(ch.asi[y]) || 0), 0);
  s.asiToplam = asiToplam;
  if (asiToplam > s.asiButce) s.uyarilar.push(`Yetenek Puanı Artışı: ${asiToplam} puan dağıtıldı, izin verilen ${s.asiButce}.`);
  if (hunerSayisi > s.asiSayisi) s.uyarilar.push('Hüner sayısı, mevcut Yetenek Puanı Artışı sayısından fazla.');

  s.puan = {}; s.mod = {};
  YETENEKLER.forEach(y => {
    let p = s.temel[y] + s.irkBonus[y] + (parseInt(ch.asi[y]) || 0) + s.hunerBonus[y];
    let ust = 20;
    if (L('barbarian') >= 20 && (y === 'STR' || y === 'CON')) { p += 4; ust = s.k24 ? 25 : 24; }
    if (s.k24 && L('monk') >= 20 && (y === 'DEX' || y === 'WIS')) { p += 4; ust = 25; }
    if (p > ust) { s.uyarilar.push(`${YETENEK_AD[y]} ${ust} sınırını aşıyor; ${ust} olarak alındı.`); p = ust; }
    p = Math.min(30, p + epikY.filter(x => x === y).length); // epik nimet 20 sınırını aşabilir
    etkin.forEach(e => { if (e.yetenek && e.yetenek[y] && e.yetenek[y] > p) p = e.yetenek[y]; });
    s.puan[y] = p; s.mod[y] = modu(p);
  });
  ekS.forEach(e => { if (!mcOnKosulTamam(e.id, s.puan) || !mcOnKosulTamam(ch.sinif, s.puan)) s.uyarilar.push(`Çok sınıf ön koşulu: ${sinif.ad} için ${mcOnKosulMetin(ch.sinif)}, ${e.sinif.ad} için ${mcOnKosulMetin(e.id)} gerekir.`); });

  /* ---- uzmanlıklar (zırh/silah/araç/dil) */
  const zirhP = new Set([...(sinif.zirhlar || []), ...(alt.zirhlar || []), ...((altS && altS.zirhlar) || [])]);
  const silahP = new Set([...(sinif.silahlar || []), ...(irk.silahlar || []), ...(alt.silahlar || []), ...((altS && altS.silahlar) || [])]);
  ekS.forEach(e => { const m = mcYeterlilik(ch, e.id); (m.zirh || []).forEach(z => zirhP.add(z)); (m.silah || []).forEach(w => silahP.add(w)); (e.altS && e.altS.zirhlar || []).forEach(z => zirhP.add(z)); });
  s.hunerler.forEach(h => (h.h && h.h.zirh || []).forEach(z => zirhP.add(z)));
  { const hs = (ch.hunerSecim || {})['weapon master']; if (huner('weapon master') && !s.k24 && hs) (hs.silah || []).filter(Boolean).slice(0, 4).forEach(w => silahP.add(w)); }
  if (s.k24) {
    if (huner('martial weapon training')) silahP.add('martial');
    const sc = (g, k) => ((ch.secimler || {})[g] || [])[0] === k;
    if (L('cleric') && sc('ilahiDuzen', 'koruyucu')) { zirhP.add('heavy'); silahP.add('martial'); }
    if (L('druid') && sc('ilkelDuzen', 'bekci')) { zirhP.add('medium'); silahP.add('martial'); }
    ekS.forEach(e => (e.altS && e.altS.silahlar || []).forEach(w => silahP.add(w)));
  }
  s.zirhP = zirhP; s.silahP = silahP;
  s.araclar = [...(sinif.araclar || []), ...(alt.araclar || []), ...(ap.araclar || []), ...((altS && altS.araclar) || [])];
  if (irk.araclarSecim) s.araclar.push(irk.araclarSecim);
  ekS.forEach(e => { const m = mcYeterlilik(ch, e.id); if (m.arac && !s.araclar.includes(m.arac)) s.araclar.push(m.arac); });
  if (ch.araclar && ch.araclar.trim()) s.araclar.push(ch.araclar.trim());
  s.dillerSabit = [...irk.diller, ...(sinif.ekDilSabit || []), ...((altS && altS.ekDilSabit) || [])];
  s.ekDilSayisi = (irk.ekDil || 0) + (alt.ekDil || 0) + (ap.ekDil || 0) + ((altS && altS.ekDil) || 0) + (sinif.ekDil || 0) + (s.k24 && L('ranger') >= 2 ? 2 : 0) + (huner('linguist') ? 3 : 0);
  s.diller = [...new Set(s.dillerSabit)];
  if (ch.diller && ch.diller.trim()) s.diller.push(...ch.diller.split(',').map(x => x.trim()).filter(Boolean));

  /* ---- kurtarma zarları */
  s.kurtarmaP = new Set(sinif.kurtarma);
  if (L('monk') >= 14) YETENEKLER.forEach(y => s.kurtarmaP.add(y));
  if (L('rogue') >= 15) { s.kurtarmaP.add('WIS'); if (s.k24) s.kurtarmaP.add('CHA'); }
  if (altVar('ranger', 'gloomstalker') && L('ranger') >= 7) s.kurtarmaP.add(s.kurtarmaP.has('WIS') ? (s.kurtarmaP.has('INT') ? 'CHA' : 'INT') : 'WIS');
  s.hunerler.forEach(h => { if (h.anahtar === 'resilient' && h.yet) s.kurtarmaP.add(h.yet); });
  const esyaKurtarma = etkin.reduce((t, e) => t + (e.kurtarma || 0), 0);
  s.kurtarma = {};
  YETENEKLER.forEach(y => (s.kurtarma[y] = s.mod[y] + (s.kurtarmaP.has(y) ? s.pb : 0) + esyaKurtarma));

  /* ---- beceriler */
  const kaynak = {}; // beceri -> [kaynak adları]
  const ekleB = (b, k) => { if (!b || !BECERILER[b]) return; (kaynak[b] = kaynak[b] || []).push(k); };
  const sabit = [];
  (irk.beceriler || []).forEach(b => sabit.push([b, 'Irk']));
  const apBeceri = ap.ozel ? (ch.beceri.ozelArkaplan || []).slice(0, 2) : ap.beceriler;
  apBeceri.forEach(b => sabit.push([b, 'Arka plan']));
  s.siniflar.forEach(c => ((c.altS && c.altS.beceriler) || []).forEach(b => sabit.push([b, 'Alt sınıf'])));
  sabit.forEach(([b, k]) => ekleB(b, k));
  s.sabitBeceriler = sabit.map(x => x[0]).filter(Boolean);
  // çakışan sabit beceriler için yedek seçim hakkı
  const sayac = {};
  s.sabitBeceriler.forEach(b => (sayac[b] = (sayac[b] || 0) + 1));
  s.yedekSayisi = Object.values(sayac).reduce((t, n) => t + (n - 1), 0);
  s.sinifBeceriSayisi = sinif.beceriSayisi;
  s.irkBeceriSayisi = alt.serbestBeceri || irk.serbestBeceri || 0;
  s.irkBeceriListe = irk.serbestBeceriListe || TUM_BECERILER;
  s.ekAltBeceri = null;
  if (altS && altS.ekBeceri) s.ekAltBeceri = { sayi: altS.ekBeceri.filter(x => x[0] <= sv).reduce((t, x) => t + x[1], 0), liste: TUM_BECERILER };
  if (altS && altS.ekBeceriListe) s.ekAltBeceri = { sayi: 1, liste: altS.ekBeceriListe };
  if (sinif.ekBeceri) { const n = sinif.ekBeceri.filter(x => x[0] <= sv).reduce((t, x) => t + x[1], 0); if (n) s.ekAltBeceri = { sayi: n, liste: sinif.beceriListesi }; }
  s.bilgiSayisi = (altS && altS.bilgiUzmanlik) || 0;
  ekS.forEach(({ altS: a, sv: l }) => { if (!a) return; if (!s.ekAltBeceri && a.ekBeceri) s.ekAltBeceri = { sayi: a.ekBeceri.filter(x => x[0] <= l).reduce((t, x) => t + x[1], 0), liste: TUM_BECERILER }; if (!s.ekAltBeceri && a.ekBeceriListe) s.ekAltBeceri = { sayi: 1, liste: a.ekBeceriListe }; if (!s.bilgiSayisi) s.bilgiSayisi = a.bilgiUzmanlik || 0; }); // ikinci sınıfın alt sınıfı
  (ch.beceri.sinif || []).slice(0, s.sinifBeceriSayisi).forEach(b => ekleB(b, 'Sınıf'));
  (ch.beceri.irk || []).slice(0, s.irkBeceriSayisi).forEach(b => ekleB(b, 'Irk'));
  (ch.beceri.yedek || []).slice(0, s.yedekSayisi).forEach(b => ekleB(b, 'Yedek'));
  if (s.ekAltBeceri) (ch.beceri.ekAlt || []).slice(0, s.ekAltBeceri.sayi).forEach(b => ekleB(b, 'Alt sınıf'));
  s.mcBeceriSayisi = ekS.reduce((t, e) => t + ((mcYeterlilik(ch, e.id)).beceri || 0), 0);
  s.mcBeceriListe = [...new Set(ekS.filter(e => (mcYeterlilik(ch, e.id)).beceri).flatMap(e => e.sinif.beceriListesi))];
  (ch.beceri.mc || []).slice(0, s.mcBeceriSayisi).forEach(b => ekleB(b, 'Çok sınıf'));
  const bilgi = (ch.beceri.bilgi || []).slice(0, s.bilgiSayisi).filter(Boolean);
  bilgi.forEach(b => ekleB(b, 'Alan'));
  { const hs = (ch.hunerSecim || {}).skilled; if (huner('skilled') && hs) (hs.beceri || []).filter(Boolean).slice(0, 3).forEach(b => ekleB(b, 'Hüner')); }
  if (!s.k24 && L('warlock') >= 2 && ((ch.secimler || {}).cagri || []).includes('beguiling')) ['deception', 'persuasion'].forEach(b => { if (!kaynak[b]) ekleB(b, 'Çağrı'); }); // Kandırıcı Etki
  const uzm24 = s.k24 ? hunerBeceri24(ch, s, kaynak) : null;
  s.beceriKaynak = kaynak;
  Object.entries(kaynak).forEach(([b, k]) => { if (k.length > 1 && sayac[b] !== k.length) s.uyarilar.push(`${BECERILER[b].ad} becerisi birden fazla kaynaktan seçildi (${k.join(', ')}); farklı bir beceri seçin.`); });

  s.uzmanlikSayisi = s.siniflar.reduce((t0, c) => t0 + (c.sinif.uzmanlik || []).filter(x => x[0] <= c.sv).reduce((t, x) => t + x[1], 0), 0);
  const uzm = new Set((ch.beceri.uzmanlik || []).slice(0, s.uzmanlikSayisi).filter(Boolean));
  bilgi.forEach(b => uzm.add(b));
  if (uzm24) uzm24.forEach(b => uzm.add(b));
  s.uzmanlik = uzm;
  uzm.forEach(b => { if (b !== 'thieves' && !kaynak[b]) s.uyarilar.push(`Uzmanlık seçilen ${BECERILER[b] ? BECERILER[b].ad : b} becerisinde yeterlilik yok.`); });

  const hepsininUstasi = L('bard') >= 2;
  const atlet = !s.k24 && altVar('fighter', 'champion') && L('fighter') >= 7;
  s.yarimPB = Math.floor(s.pb / 2);
  s.beceri = {};
  TUM_BECERILER.forEach(b => {
    const y = BECERILER[b].y;
    let bonus = s.mod[y];
    const uzman = !!kaynak[b];
    let not = '';
    if (uzman) bonus += s.pb;
    if (uzman && uzm.has(b)) { bonus += s.pb; not = 'U'; }
    if (!uzman && hepsininUstasi) bonus += s.yarimPB;
    else if (!uzman && atlet && ['STR', 'DEX', 'CON'].includes(y)) bonus += Math.ceil(s.pb / 2);
    if (s.k24) {
      const sc = (g, k) => ((ch.secimler || {})[g] || [])[0] === k; const bil = Math.max(1, s.mod.WIS);
      if (L('cleric') && sc('ilahiDuzen', 'mucize') && (b === 'arcana' || b === 'religion')) bonus += bil;
      if (L('druid') && sc('ilkelDuzen', 'bilge') && (b === 'arcana' || b === 'nature')) bonus += bil;
      if (altVar('ranger', 'feywanderer') && y === 'CHA') bonus += bil;
    }
    s.beceri[b] = { bonus, uzman, uzmanlik: uzm.has(b) && uzman };
  });
  s.pasifAlgi = 10 + s.beceri.perception.bonus;
  s.pasifSezgi = 10 + s.beceri.insight.bonus;
  s.pasifAras = 10 + s.beceri.investigation.bonus;
  if (huner('observant') && !s.k24) { s.pasifAlgi += 5; s.pasifAras += 5; }

  /* ---- savaş stili */
  const stilSinif = s.siniflar.find(c => c.sinif.savasStili && c.sv >= c.sinif.savasStili.seviye);
  s.stilListe = stilSinif ? stilSinif.sinif.savasStili.liste : null;
  s.stil = stilSinif ? SAVAS_STILLERI[ch.stil] || null : null;
  // ikinci stil: Şampiyon ya da stil veren ikinci sınıf
  const stilSinif2 = s.siniflar.find(c => c !== stilSinif && c.sinif.savasStili && c.sv >= c.sinif.savasStili.seviye);
  s.stil2Liste = altVar('fighter', 'champion') && L('fighter') >= (s.k24 ? 7 : 10) ? Object.keys(SAVAS_STILLERI) : stilSinif2 ? stilSinif2.sinif.savasStili.liste : null;
  s.stil2 = s.stil2Liste && s.stil2Liste.includes(ch.stil2) ? SAVAS_STILLERI[ch.stil2] || null : null;
  const stilVar = k => (s.stil && SAVAS_STILLERI[k] === s.stil) || (s.stil2 && SAVAS_STILLERI[k] === s.stil2);

  /* ---- ejder */
  s.ejder = irk.ejderSoyu ? EJDER_SOYLARI[ch.ejder] || null : null;
  if (s.ejder && irk.kural) s.ejder = Object.assign({}, s.ejder, { nefes: '15 ft koni ya da 30 ft çizgi (ÇEV kurtarma)' });
  s.nefesDC = 8 + s.mod.CON + s.pb;
  s.nefesZar = (svT >= 16 ? 5 : svT >= 11 ? 4 : svT >= 6 ? 3 : 2) + 'd6';
  if (irk.kural) s.nefesZar = (svT >= 17 ? 4 : svT >= 11 ? 3 : svT >= 5 ? 2 : 1) + 'd10';
  s.ejderAtasi = s.siniflar.some(c => c.altS && c.altS.ejderAtasi) ? EJDER_SOYLARI[ch.ejderAtasi] || null : null;

  /* ---- zırh sınıfı */
  const zirh = ZIRHLAR.find(z => z.id === ch.zirh) || ZIRHLAR[0];
  s.zirh = zirh;
  const kalkan = !!ch.kalkan;
  let zs;
  if (zirh.tur === 'none') {
    const secenek = [10 + s.mod.DEX];
    let aciklama = 'Zırhsız';
    const drakonik = s.siniflar.some(c => c.altS && c.altS.unarmored === 'draconic');
    if (L('barbarian')) { secenek.push(10 + s.mod.DEX + s.mod.CON); }
    if (L('monk') && !kalkan) { secenek.push(10 + s.mod.DEX + s.mod.WIS); }
    if (drakonik) { secenek.push(13 + s.mod.DEX); }
    const buyuZirh = ((ch.oyun || {}).etkiler || []).some(e => e && e.etki && e.ad === 'Mage Armor'); if (buyuZirh) secenek.push(13 + s.mod.DEX);
    const zb24 = s.siniflar.find(c => c.altS && (c.altS.unarmored === 'draconic24' || (c.altS.unarmored === 'dance' && !kalkan)));
    if (zb24) secenek.push(10 + s.mod.DEX + s.mod.CHA);
    zs = Math.max(...secenek);
    s.zsAciklama = zs > 10 + s.mod.DEX ? 'Zırhsız Savunma' : aciklama;
    if (buyuZirh && zs === 13 + s.mod.DEX) s.zsAciklama = 'Mage Armor';
    if (drakonik && zs === 13 + s.mod.DEX) s.zsAciklama = 'Ejder Dayanıklılığı';
    if (zb24 && zb24.altS.unarmored === 'draconic24' && zs === 10 + s.mod.DEX + s.mod.CHA && s.mod.CHA > 0) s.zsAciklama = 'Ejder Dayanıklılığı';
    if (!kalkan) etkin.forEach(e => { if (e.zsZirhsiz) { zs += e.zsZirhsiz; s.zsAciklama += ', ' + e.ad.replace(/ \(.*\)/, ''); } });
  } else {
    let sinir = zirh.cevSinir;
    if (zirh.tur === 'medium' && huner('medium armor master')) sinir = 3;
    const cev = sinir === null ? s.mod.DEX : Math.min(s.mod.DEX, sinir);
    zs = zirh.zs + cev;
    s.zsAciklama = zirh.ad;
    const zb = Math.max(0, ...etkin.filter(e => e.tur === 'zirh').map(e => e.bonus));
    if (zb) { zs += zb; s.zsAciklama = `+${zb} ${zirh.ad}`; }
    if (zirh.gizlilikDez && !(zirh.tur === 'medium' && !s.k24 && huner('medium armor master'))) s.gizliDez = zirh.ad;
    if (!zirhP.has(zirh.tur)) s.zirhCeza = zirh.ad, s.uyarilar.push(`${zirh.ad} için yeterlilik yok (saldırı, GÜÇ/ÇEV kontrol ve kurtarmalarında dezavantaj, büyü yapamaz).`);
    if (stilVar('defense')) { zs += 1; s.zsAciklama += ', Savunma stili'; }
  }
  if (kalkan) {
    const kb = Math.max(0, ...etkin.filter(e => e.tur === 'kalkan').map(e => e.bonus));
    /* yeterliliksiz kalkan: 5.5'te ZS vermez, 2014'te zırh gibi ceza verir */
    const kYet = zirhP.has('shield');
    if (kYet || !s.k24) { zs += 2 + kb; s.zsAciklama += kb ? ` + ${'+' + kb} kalkan` : ' + kalkan'; }
    if (!kYet && !s.k24) s.zirhCeza = s.zirhCeza || 'Kalkan';
    if (!kYet) s.uyarilar.push(s.k24 ? 'Kalkan için yeterlilik yok: ZS vermez.' : 'Kalkan için yeterlilik yok (saldırı, GÜÇ/ÇEV kontrol ve kurtarmalarında dezavantaj, büyü yapamaz).');
  }
  etkin.forEach(e => { if (e.zs) { zs += e.zs; s.zsAciklama += ', ' + e.ad.replace(/ \(.*\)/, ''); } });
  // Çift Silahlı: kalkansız, iki ayrı tek elli yakın dövüş silahı varsa ZS +1
  if (huner('dual wielder') && !s.k24 && !kalkan && ch.ciftSilah !== false && (ch.silahlar || []).map(id => SILAHLAR.find(x => x.id === id)).filter(w => w && w.tur === 'melee' && !w.ozl.includes('two-handed')).length >= 2) { zs += 1; s.zsAciklama += ', Çift Silahlı'; }
  s.zs = zs;

  /* ---- hız ve yük */
  s.boyut = irk.boySecim && ch.turBoy === 'Küçük' ? 'Küçük' : irk.boyut;
  let hiz = alt.hiz || irk.hiz;
  if (zirh.tur === 'heavy' && zirh.guc > s.puan.STR && ch.irk !== 'dwarf') { hiz -= 10; s.uyarilar.push(`${zirh.ad} için GÜÇ ${zirh.guc} gerekli: hız 10 ft azalır.`); }
  if (L('monk') >= 2 && zirh.tur === 'none' && !kalkan) hiz += cizelge([0,10,10,10,10,15,15,15,15,20,20,20,20,25,25,25,25,30,30,30], L('monk'));
  if (L('barbarian') >= 5 && zirh.tur !== 'heavy') hiz += 10;
  if (s.k24 && L('ranger') >= 6 && zirh.tur !== 'heavy') hiz += 10;
  if (altVar('paladin', 'glory') && L('paladin') >= 7) hiz += 10;
  if (huner('mobile') || huner('speedy')) hiz += 10;
  if (huner('boon of speed')) hiz += 30;
  s.yuk = yukHesapla(ch, s);
  if (s.yuk.toplam > s.yuk.kapasite) s.uyarilar.push(`Yük ${s.yuk.toplam} lb, taşıma kapasitesi ${s.yuk.kapasite} lb: aşırı yüklü (hız 5 ft'e düşer).`), s.asiriYuk = true, hiz = Math.min(hiz, 5), s.yukDurum = 'Aşırı yüklü: hız 5 ft.';
  else if (ch.yukVaryant && s.yuk.toplam > s.yuk.agir) { hiz -= 20; s.agirYuk = true; s.yukDurum = 'Ağır yüklü: hız −20 ft; GÜÇ/ÇEV/DAY kontrol, saldırı ve kurtarmalarında dezavantaj.'; }
  else if (ch.yukVaryant && s.yuk.toplam > s.yuk.yuklu) { hiz -= 10; s.yukDurum = 'Yüklü: hız −10 ft.'; }
  s.hiz = Math.max(0, hiz);

  /* ---- inisiyatif */
  s.inisiyatif = s.mod.DEX + (altVar('ranger', 'gloomstalker') ? s.mod.WIS : 0) + (hepsininUstasi && !s.k24 ? s.yarimPB : atlet ? Math.ceil(s.pb / 2) : 0) + (huner('alert') ? 5 : 0) + (huner('alert 2024') ? s.pb : 0);

  /* ---- can puanı */
  const ort = sinif.zar / 2 + 1;
  let hp = sinif.zar + s.mod.CON + (sv - 1) * (ort + s.mod.CON);
  ekS.forEach(e => { hp += e.sv * (e.sinif.zar / 2 + 1 + s.mod.CON); });
  hp = Math.max(hp, svT);
  hp += (alt.hpSeviyeBasi || 0) * svT;
  s.siniflar.forEach(c => { if (c.altS && c.altS.hpSeviyeBasi) hp += c.altS.hpSeviyeBasi * c.sv; });
  if (huner('tough')) hp += 2 * svT;
  if (huner('boon of fortitude')) hp += 40;
  s.hpOrtalama = hp;
  s.hp = ch.hpYontem === 'manuel' && parseInt(ch.hpManuel) > 0 ? parseInt(ch.hpManuel) : hp;
  const zarlar = {};
  s.siniflar.forEach(c => { zarlar[c.sinif.zar] = (zarlar[c.sinif.zar] || 0) + c.sv; });
  s.canZari = Object.entries(zarlar).sort((a, b) => b[0] - a[0]).map(([z, n]) => `${n}d${z}`).join(' + ');

  /* ---- saldırılar */
  s.saldirilar = [];
  ustalikHesapla(ch, s);
  if (s.k24 && huner('weapon master')) HS24(ch, 'weapon master', 'ustalik').forEach(id => { if (!s.ustalik.includes(id)) s.ustalik.push(id); });
  const ustalikSatir = [];
  const monkSilahi = w => (s.k24 && w.tur === 'melee' && (w.kat === 'simple' || w.ozl.includes('light'))) || w.id === 'Shortsword' || (w.kat === 'simple' && w.tur === 'melee' && !w.ozl.includes('two-handed') && !w.ozl.includes('heavy'));
  const monkSv = zirh.tur === 'none' && !kalkan ? L('monk') : 0; // Dövüş Sanatları zırhla ya da kalkanla çalışmaz
  if (L('monk') && !monkSv) s.uyarilar.push('Zırh giyerken ya da kalkan tutarken Dövüş Sanatları çalışmaz.');
  const dovusZari = (monkSv >= 17 ? 10 : monkSv >= 11 ? 8 : monkSv >= 5 ? 6 : 4) + (s.k24 ? 2 : 0);
  const zarMax = z => { const m = /(\d+)d(\d+)/.exec(z); return m ? +m[1] * +m[2] : parseInt(z) || 1; };
  (ch.silahlar || []).forEach(id => {
    const w = silahKural(SILAHLAR.find(x => x.id === id), ch);
    if (!w) return;
    const uzman = silahP.has(w.kat) || silahP.has(w.id);
    let yet = w.tur === 'ranged' ? 'DEX' : 'STR';
    if (w.ozl.includes('finesse')) yet = s.mod.DEX > s.mod.STR ? 'DEX' : 'STR';
    let zar = w.zar;
    const monk = monkSv > 0 && monkSilahi(w);
    if (monk) {
      if (s.mod.DEX > s.mod[yet]) yet = 'DEX';
      if (zarMax('1d' + dovusZari) > zarMax(zar)) zar = '1d' + dovusZari;
    }
    let atak = s.mod[yet] + (uzman ? s.pb : 0);
    if (w.tur === 'ranged' && stilVar('archery')) atak += 2;
    let hasarBonus = s.mod[yet];
    const notlar = [];
    if (w.tur === 'melee' && !w.ozl.includes('two-handed') && stilVar('dueling')) { hasarBonus += 2; notlar.push('Düello +2 (öteki elinde silah yokken)'); }
    const ozl = w.ozl.map(o => {
      if (o.startsWith('versatile')) return `çok yönlü (${o.split(':')[1]})`;
      return OZELLIK_AD[o] || o;
    });
    if (w.menzil) ozl.push('menzil ' + w.menzil + ' ft');
    if (!uzman) notlar.push('yeterlilik yok');
    if (kalkan && w.ozl.includes('two-handed')) notlar.push('iki el ister: önce kalkanı çıkar');
    const bb = Math.max(0, ...etkin.filter(e => e.tur === 'silah' && e.hedef === w.id).map(e => e.bonus));
    if (bb) { atak += bb; hasarBonus += bb; notlar.push('büyülü'); }
    if (s.k24 && huner('great weapon master') && w.ozl.includes('heavy')) { hasarBonus += s.pb; notlar.push(`Büyük Silah Ustası +${s.pb} (Saldırı eyleminde)`); }
    if (!s.k24 && huner('great weapon master') && w.tur === 'melee' && w.ozl.includes('heavy')) notlar.push('BSU: −5 isabet/+10 hasar');
    if (!s.k24 && huner('sharpshooter') && w.tur === 'ranged') notlar.push('KN: −5 isabet/+10 hasar');
    const ustK = s.ustalik.includes(w.id) ? SILAH_USTALIK[w.id] : '';
    if (ustK) { const U = USTALIK[ustK]; notlar.push('Ustalık: ' + U.ad); ustalikSatir.push({ ad: `${w.ad}: ${U.ad} (${k24FeatAd(ustK)})`, aciklama: U.aciklama(s, s.mod[yet]) }); }
    if (K24(ch) && w.ozl.includes('heavy') && s.puan[w.tur === 'ranged' ? 'DEX' : 'STR'] < 13) notlar.push(`ağır: ${w.tur === 'ranged' ? 'ÇEV' : 'GÜÇ'} 13 altı, dezavantaj`);
    if (!s.k24 && w.ozl.includes('heavy') && s.boyut === 'Küçük') notlar.push('ağır: Küçük boydasın, dezavantaj');
    const agirDez = w.ozl.includes('heavy') && (s.k24 ? s.puan[w.tur === 'ranged' ? 'DEX' : 'STR'] < 13 && `ağır silah, ${w.tur === 'ranged' ? 'ÇEV' : 'GÜÇ'} 13 altı` : s.boyut === 'Küçük' && 'ağır silah, Küçük boy') || '';
    const guc = s.k24 ? '' : huner('great weapon master') && w.tur === 'melee' && w.ozl.includes('heavy') ? 'bsu' : huner('sharpshooter') && w.tur === 'ranged' ? 'kn' : '';
    /* fırlatma: 5.5 Fırlatma stili menzilli atışta hasara +2 */
    const firlar = w.ozl.includes('thrown'), frEk = firlar && stilVar('thrown') ? 2 : 0; if (frEk) notlar.push('Fırlatma stili: atınca +2 hasar');
    if (frEk && w.tur === 'ranged') hasarBonus += 2;
    const frHasar = hasarBonus + (w.tur === 'ranged' ? 0 : frEk);
    s.saldirilar.push({ firlat: firlar ? { menzil: w.menzil, hasar: `${zar}${frHasar ? isaret(frHasar) : ''} ${w.hasarTuru}` } : null, guc, ustalik: ustK, tip: w.tur === 'ranged' ? 'ranged' : 'melee', finesse: w.ozl.includes('finesse'), ad: (bb ? `+${bb} ` : '') + w.ad, en: w.id, atak, hasar: `${zar}${hasarBonus ? isaret(hasarBonus) : ''} ${w.hasarTuru}`, not: [...ozl, ...notlar].join(', '), dez: agirDez, gwf: w.tur === 'melee' && w.ozl.includes('two-handed') && stilVar('gwf') });
    /* çok yönlü silah iki elle: kalkan yokken ayrı satır */
    const cy = (w.ozl.find(o => o.startsWith('versatile')) || '').split(':')[1];
    if (cy && !kalkan) {
      const iz = monk && zarMax('1d' + dovusZari) > zarMax(cy) ? '1d' + dovusZari : cy, ib = hasarBonus - (stilVar('dueling') ? 2 : 0), a = s.saldirilar[s.saldirilar.length - 1];
      if (iz !== zar) s.saldirilar.push(Object.assign({}, a, { ad: a.ad + ' (iki elle)', hasar: `${iz}${ib ? isaret(ib) : ''} ${w.hasarTuru}`, firlat: null, gwf: stilVar('gwf'), not: ['iki elle', ...notlar.filter(n => !/^Düello|^Fırlatma stili/.test(n))].join(', ') }));
    }
  });
  // Arbalet Uzmanı: el arbaletiyle bonus saldırı
  if (huner('crossbow expert')) { const ea = s.saldirilar.find(a => a.en === 'Hand crossbow'); if (ea) s.saldirilar.push(Object.assign({}, ea, { ad: `${ea.ad.replace(/^\+\d+ /, '')} (bonus)`, not: s.k24 ? 'Arbalet Uzmanı · hafif silahla saldırdıysan bonus eylem' : 'Arbalet Uzmanı · bonus eylem', guc: ea.guc })); }
  // Uzun Saplı Silah Ustası: sap ucu (bonus eylem, 1d4 ezme)
  if (huner('polearm master')) {
    const sa = s.saldirilar.find(a => ['Glaive', 'Halberd', 'Quarterstaff', 'Spear', ...(s.k24 ? ['Pike', 'Lance'] : [])].includes(a.en));
    if (sa) { let b = (/[+\-]\d+/.exec(sa.hasar.split(' ')[0]) || ['+0'])[0]; if (s.k24 && huner('great weapon master') && SILAHLAR.find(w => w.id === sa.en).ozl.includes('heavy')) b = isaret(+b - s.pb).replace('−', '-'); // Büyük Silah Ustası yalnızca Saldırı eyleminde
      s.saldirilar.push({ tip: 'melee', ad: `${sa.ad.replace(/^\+\d+ /, '')}: sap ucu (bonus)`, en: sa.en, dez: sa.dez, gwf: sa.gwf, atak: sa.atak, hasar: `1d4${+b ? b : ''} ezme`, not: 'Uzun Saplı Silah Ustası · bonus eylem', guc: sa.guc }); }
  }
  if (altVar('rogue', 'soulknife')) {
    const y = s.mod.DEX > s.mod.STR ? 'DEX' : 'STR';
    [['Psişik Bıçak', 6, 'çevik, fırlatılır 60/120 ft · Ustalık: Bunaltma'], ['Psişik Bıçak (bonus)', 4, 'bonus eylemle ikinci bıçak']].forEach(([ad, z, not]) => s.saldirilar.push({ firlat: { menzil: s.k24 ? '60/120' : '60/60', hasar: `1d${z}${s.mod[y] ? isaret(s.mod[y]) : ''} psişik` }, tip: 'melee', finesse: true, ad, en: 'Psychic Blade', atak: s.mod[y] + s.pb, hasar: `1d${z}${s.mod[y] ? isaret(s.mod[y]) : ''} psişik`, not }));
  }
  // silahsız vuruş
  const dansSv = altVar('bard', 'dance') && zirh.tur === 'none' && !kalkan ? L('bard') : 0;
  if (dansSv && !monkSv) {
    s.saldirilar.push({ tip: 'melee', ad: 'Silahsız vuruş', en: 'Unarmed', atak: s.mod.DEX + s.pb, hasar: `1d${dansSv >= 15 ? 12 : dansSv >= 10 ? 10 : dansSv >= 5 ? 8 : 6}${isaret(s.mod.DEX)} ezme`, not: 'Göz Kamaştıran Adımlar' });
  } else if (stilVar('unarmed') && !monkSv) {
    const bos = !kalkan && !(ch.silahlar || []).length;
    s.saldirilar.push({ tip: 'melee', ad: 'Silahsız vuruş', en: 'Unarmed', atak: s.mod.STR + s.pb, hasar: `1d${bos ? 8 : 6}${isaret(s.mod.STR)} ezme`, not: 'Silahsız Dövüş stili (eller boşsa d8)' });
  } else if ((huner('tavern brawler') || huner('tavern brawler 2024')) && !monkSv) {
    s.saldirilar.push({ tip: 'melee', ad: 'Silahsız vuruş', en: 'Unarmed', atak: s.mod.STR + s.pb, hasar: `1d4${isaret(s.mod.STR)} ezme`, not: 'Meyhane Kavgacısı' });
  } else if (monkSv) {
    const y = s.mod.DEX > s.mod.STR ? 'DEX' : 'STR';
    s.saldirilar.push({ tip: 'melee', ad: 'Silahsız vuruş', en: 'Unarmed', atak: s.mod[y] + s.pb, hasar: `1d${dovusZari}${isaret(s.mod[y])} ezme`, not: 'Dövüş Sanatları' });
  } else {
    s.saldirilar.push({ tip: 'melee', ad: 'Silahsız vuruş', en: 'Unarmed', atak: s.mod.STR + s.pb, hasar: `${Math.max(0, 1 + s.mod.STR)} ezme`, not: '' });
  }

  /* ---- büyü */
  s.buyu = buyuHesapla(ch, s, sv);
  s.ekBuyu = [];
  ekS.forEach((e, i) => {
    const sahte = Object.assign({}, ch, { sinif: e.id, altsinif: e.altKey, buyuler: e.kayit.buyuler || {}, arazi: e.kayit.arazi || '', druidCantrip: e.kayit.druidCantrip || '', _ekSinif: true });
    const sAlt = Object.assign({}, s, { altS: e.altS, uyarilar: [] });
    const b2 = buyuHesapla(sahte, sAlt, e.sv);
    if (b2) { b2.ekIndeks = i; b2.ekYol = `ekSiniflar.${ch.ekSiniflar.indexOf(e.kayit)}.buyuler`; b2.sinifAd = e.sinif.ad; s.ekBuyu.push(b2); sAlt.uyarilar.forEach(u => s.uyarilar.push(`${e.sinif.ad}: ${u}`)); }
  });
  if (s.buyu) s.buyu.sinifAd = s.buyu.sadeceIrk ? (s.buyu.irkBuyuleri.length || s.buyu.cantripler.some(c => c.etiket === 'Irk') ? 'Irk büyüleri' : `${sinif.ad} (${altS.ad})`) : (altS && altS.buyu ? `${sinif.ad} (${altS.ad})` : sinif.ad);
  s.tumBuyu = [s.buyu, ...s.ekBuyu].filter(Boolean);
  /* ---- büyü seçimleri (Gizemli Arkanum, Kitap Paktı, Büyü Ustalığı, Gözde Büyüler, Büyülü Sırlar) */
  s.buyuSecim = {};
  if (typeof SECIMLER !== 'undefined') {
    const cs = ch.secimler || {};
    SECIMLER.filter(g => g.tur === 'buyu').map(g => secGrup(g.id, s.k24)).forEach(g => {
      const n = g.sayi(s, ch); if (!n) return;
      const blok = s.tumBuyu.find(b => !b.sadeceIrk && g.blok(b)); if (!blok) return;
      const aday = new Set(g.aday(blok, ch));
      let L = [...new Set((cs[g.id] || []).filter(a => aday.has(a)))];
      if (!L.length && !cs[g.id] && g.eski) L = g.eski(blok, ch).filter(a => aday.has(a));
      L = L.slice(0, n); s.buyuSecim[g.id] = { L, n, blok };
      L.forEach(ad => {
        const bb = BUYU_BUL[ad]; if (!bb) return;
        if (bb.seviye === 0) { blok.cantripler = blok.cantripler.filter(x => x.ad !== ad); blok.cantripler.push({ ad, etiket: g.etiket }); }
        else { blok.seviyeli = blok.seviyeli.filter(x => x.ad !== ad); blok.seviyeli.push({ ad, hazir: true, etiket: g.etiket }); }
      });
      if (g.sayilir && blok.bilinenSayisi != null) {
        blok.bilinenSayisi = Math.max(0, blok.bilinenSayisi - L.length);
        if (blok.secimSay && blok.secimSay.bilinen > blok.bilinenSayisi) s.uyarilar.push(`Bilinen büyü: ${blok.secimSay.bilinen} seçildi, Büyülü Sırlar düşülünce izin verilen ${blok.bilinenSayisi}.`);
      }
    });
    /* çağrılarla gelen büyüler */
    const kb = s.tumBuyu.find(b => b.tur === 'pact');
    if (kb && typeof CAGRI_BUYU !== 'undefined') (cs.cagri || []).forEach(k => { const ad = CAGRI_BUYU[k]; if (ad && BUYU_BUL[ad] && !kb.seviyeli.some(x => x.ad === ad)) kb.seviyeli.push({ ad, hazir: true, etiket: 'Çağrı' }); });
  }
  /* ---- hünerden gelen büyüler (Magic Initiate, Ritual Caster) */
  { const HS = ch.hunerSecim || {}; const huB = [];
    const ekBlok = (anahtar, etiket, listeH, cantrip, buyular, not, yetH) => {
      if (!huner(anahtar) || !listeH) return; const sl = HUNER_SINIF_LISTE.find(x => x[0] === listeH); if (!sl) return; const yet = K24(ch) && ['INT', 'WIS', 'CHA'].includes(yetH) ? yetH : sl[2]; const kay = { ad: 'Hüner', yetenek: yet };
      const ib = buyular.filter(a => BUYU_BUL[a]).map(a => ({ ad: a, not, kaynak: kay }));
      const b = { irkBuyuleri: ib, cantripler: cantrip.filter(a => BUYU_BUL[a]).map(a => ({ ad: a, kaynak: kay, etiket: 'Hüner' })), seviyeli: ib.map(x => ({ ad: x.ad, hazir: true, etiket: 'Hüner', not })), yuvalar: [], pakt: null, sadeceIrk: true, yetenek: yet, mod: s.mod[yet], sinifAd: `${etiket} (${sl[1]})` };
      b.dc = 8 + s.pb + b.mod; b.atak = s.pb + b.mod; if (ib.length || b.cantripler.length) huB.push(b);
    };
    if (typeof HUNER_SINIF_LISTE !== 'undefined') {
      const mi = HS['magic initiate'] || {}; ekBlok('magic initiate', 'Büyü Çırağı', ap.featListe || mi.liste, (mi.cantrip || []).slice(0, 2), [mi.buyu].filter(Boolean), 'uzun dinlenmede 1 kez yuvasız', mi.yet);
      const rc = HS['ritual caster'] || {}; if (!s.k24) ekBlok('ritual caster', 'Ritüel Büyücüsü', rc.liste, [], (rc.buyu || []).slice(0, 2), 'yalnızca ritüel olarak');
    }
    if (s.k24) hunerBuyu24(ch, s, huB);
    huB.forEach(b => s.tumBuyu.push(b)); }
  s.ustalikBuyu = [...((s.buyuSecim.ustalik1 || {}).L || []), ...((s.buyuSecim.ustalik2 || {}).L || [])];
  s.imzaBuyu = (s.buyuSecim.imza || {}).L || [];
  // birden çok yuvalı büyücü sınıfı: ortak yuva havuzu (çok sınıflı büyücü tablosu)
  const yuvali = s.tumBuyu.filter(b => !b.sadeceIrk && ['full', 'half', 'third'].includes(b.tur));
  if (yuvali.length >= 2) {
    const bs = yuvali.reduce((t, b) => t + (b.tur === 'full' ? b.sinifSv : b.tur === 'half' ? (s.k24 ? Math.ceil(b.sinifSv / 2) : Math.floor(b.sinifSv / 2)) : Math.floor(b.sinifSv / 3)), 0);
    yuvali.forEach(b => (b.yuvalar = []));
    yuvali[0].yuvalar = bs ? TAM_YUVA[bs - 1].slice() : [];
    yuvali[0].ortakYuva = bs;
  }
  const esyaBuyuAtak = etkin.reduce((t, e) => t + (e.buyuAtak || 0), 0);
  s.tumBuyu.forEach(b => { b.atak += esyaBuyuAtak; });
  s.buyuDC = s.buyu && !(s.buyu.sadeceIrk && s.ekBuyu.length) ? s.buyu.dc : s.ekBuyu.length ? (s.ekBuyu.find(b => !b.sadeceIrk) || s.buyu || s.ekBuyu[0]).dc : 8 + s.pb + s.mod.WIS;
  s.tumBuyu.forEach(blok => {
    // cantrip saldırıları
    const cZar = svT >= 17 ? 4 : svT >= 11 ? 3 : svT >= 5 ? 2 : 1;
    blok.cantripler.forEach(c => {
      const t = CANTRIP_SALDIRI[c.ad];
      if (!t || s.saldirilar.some(x => x.en === c.ad)) return;
      const kaynakB = c.kaynak && c.kaynak.yetenek ? c.kaynak : blok;
      const dc = 8 + s.pb + s.mod[kaynakB.yetenek];
      const atakB = s.pb + s.mod[kaynakB.yetenek] + esyaBuyuAtak;
      const agon = c.ad === 'Eldritch Blast' && ((ch.secimler || {}).cagri || []).includes('agonizing') ? s.mod.CHA : 0;
      const hasar = t.isin ? `${cZar}×1d10${agon ? (agon > 0 ? '+' : '−') + Math.abs(agon) : ''} ${t.tur}` : `${cZar}${t.zar} ${t.tur}`;
      s.saldirilar.push({ tip: 'buyu', ad: c.ad, en: c.ad, atak: t.tip === 'atak' ? atakB : null, kz: t.tip === 'atak' ? null : `${YETENEK_KISA[t.tip]} KZ ${dc}`, hasar, not: `cantrip, ${t.menzil}${t.isin ? `, ${cZar} ışın` : ''}` });
    });
  });

  if (s.k24) { saldiri24(ch, s); hunerDenetle24(ch, s); } else hunerDenetle14(s);
  /* ---- özellikler */
  s.ozellikler = ozellikleriTopla(ch, s, sv);
  if (s.ustalikSayi) s.ozellikler.push({ baslik: `Silah Ustalığı (${s.ustalik.length}/${s.ustalikSayi})`, liste: ustalikSatir.length ? ustalikSatir : [{ ad: s.ustalik.length ? 'Kuşanılan ustalık silahı yok' : 'Henüz seçilmedi', aciklama: 'Karakter oluşturucuda Ekipman bölümünden silah ustalıklarını seçin; etkisi, silahı kuşanınca görünür. Uzun dinlenmede değiştirilebilir.' }] });
  s.kaynaklar = typeof kaynaklarHesapla === 'function' ? kaynaklarHesapla(ch, s) : [];
  if (s.k24) hunerKaynak24(ch, s);
  (s.imzaBuyu || []).forEach((ad, i) => s.kaynaklar.push({ id: 'imza' + i, ad: 'Gözde Büyü: ' + ad, max: 1, yenilenme: 'kisa', not: ad, buyu: ad }));
  /* ---- Savaş Ustası manevraları */
  if (typeof MANEVRALAR !== 'undefined') {
    const bm = s.altVar && s.altVar('fighter', 'battlemaster') ? s.sinifSv('fighter') : 0;
    const adept = (s.hunerler || []).some(h => h.anahtar === 'martial adept');
    s.manevraSayi = (bm >= 3 ? (bm >= 15 ? 9 : bm >= 10 ? 7 : bm >= 7 ? 5 : 3) : 0) + (adept ? 2 : 0);
    s.manevraKZ = 8 + s.pb + Math.max(s.mod.STR, s.mod.DEX);
    s.manevralar = s.manevraSayi ? (ch.manevralar || []).filter(id => MANEVRALAR[id] && (s.k24 || !MANEVRALAR[id].kural)).slice(0, s.manevraSayi) : [];
    if (s.manevraSayi) {
      const zr = (s.kaynaklar.find(r => r.id === 'ustunluk' || r.id === 'ustunlukH') || {}).not || 'd8';
      s.ozellikler.push({ baslik: `Savaş Manevraları (${s.manevralar.length}/${s.manevraSayi} manevra seçili · KZ ${s.manevraKZ} · üstünlük zarı ${zr})`, liste: s.manevralar.length ? s.manevralar.map(id => ({ ad: MANEVRALAR[id].ad, aciklama: MANEVRALAR[id].aciklama })) : [{ ad: 'Henüz seçilmedi', aciklama: `Karakter oluşturucuda Sınıf bölümünden ${s.manevraSayi} manevra seçin.` }] });
    }
  }
  /* ---- sınıf / alt sınıf seçimleri (totem, çağrılar, metabüyü…) */
  s.secimGruplari = [];
  if (typeof SECIMLER !== 'undefined') {
    const cs = ch.secimler || {};
    SECIMLER.filter(g => g.tur !== 'buyu').map(g => secGrup(g.id, s.k24)).forEach(g => {
      const n = g.sayi(s, ch); if (!n) return;
      const secili = (cs[g.id] || []).filter(k => g.secenekler[k] && !secimOnKosul(g.secenekler[k].on, s, ch)).slice(0, n);
      s.secimGruplari.push({ id: g.id, ad: g.ad, sayi: n, secili });
      s.ozellikler.push({ baslik: `${g.ad} (${secili.length}/${n})`, liste: secili.length ? secili.map(k => ({ ad: g.secenekler[k].ad, aciklama: g.secenekler[k].aciklama })) : [{ ad: 'Henüz seçilmedi', aciklama: `Karakter oluşturucuda Sınıf bölümünden ${n} seçim yapın.` }] });
    });
  }
  /* ---- Vahşi Biçim (oyunda) ve Arkana Kalkanı */
  { const o = ch.oyun || {};
    if (o.form && typeof YARATIK_BUL !== 'undefined' && YARATIK_BUL[o.form.yad]) { const y = YARATIK_BUL[o.form.yad]; const fz = s.k24 && altVar('druid', 'moon') ? Math.max(y.zs, 13 + s.mod.WIS) : y.zs; s.form = { ad: o.form.ad, y, hp: o.form.hp, max: o.form.max, zs: fz }; s.zsAsil = s.zs; s.zs = fz; { const hz = String(y.hiz || ''), m = /^\s*(\d+)/.exec(hz), u = /uçma (\d+)/.exec(hz); if (m) { s.hizAsil = s.hiz; s.hiz = Math.max(0, +m[1] + (typeof yorgunHiz === 'function' ? yorgunHiz(ch) : 0)); s.formUcma = u ? +u[1] : 0; } } }
    if (s.altVar && s.altVar('wizard', 'abjuration') && s.sinifSv('wizard') >= (s.k24 ? 3 : 2)) s.kalkanMax = 2 * s.sinifSv('wizard') + s.mod.INT; }
  { const hs = (ch.hunerSecim || {})['elemental adept']; const g = s.ozellikler.find(x => x.baslik === 'Hünerler (Feats)'); if (hs && hs.tur && g) g.liste.forEach(o => { if (/^Element Ustası/.test(o.ad)) o.aciklama += ` Seçilen tür: ${hs.tur}.`; }); }
  { const hs = ch.hunerSecim || {}; const g = s.ozellikler.find(x => x.baslik === 'Hünerler (Feats)'); if (g) g.liste.forEach(o => {
      if (/^Yetenekli/.test(o.ad) && hs.skilled) o.aciklama += ' Seçilenler: ' + (hs.skilled.beceri || []).filter(Boolean).map(b => (BECERILER[b] || {}).ad || b).join(', ') + '.';
      if (/^Silah Ustası/.test(o.ad) && !s.k24 && hs['weapon master']) o.aciklama += ' Seçilenler: ' + (hs['weapon master'].silah || []).filter(Boolean).map(w => (SILAHLAR.find(x => x.id === w) || {}).ad || w).join(', ') + '.'; }); }
  /* ---- Paladin Koruma Aurası: kendi kurtarmalarına +KAR */
  if (s.sinifSv && s.sinifSv('paladin') >= 6) { s.auraKoruma = Math.max(1, s.mod.CHA); Object.keys(s.kurtarma).forEach(y => { s.kurtarma[y] += s.auraKoruma; }); }
  s.secim = (gid, k) => !!(s.secimGruplari || []).find(g => g.id === gid && g.secili.includes(k));
  if (typeof TP_ESIK !== 'undefined') {
    s.sonrakiTP = svT < 20 ? TP_ESIK[svT] : null;
    s.seviyeAtlayabilir = svT < 20 && (parseInt(ch.xp) || 0) >= TP_ESIK[svT];
  }
  return s;
}

function irkBuyuleriTopla(ch, s, sv) {
  const alt = altirkGetir(ch);
  const irk = IRKLAR[ch.irk] || IRKLAR.human;
  const liste = [];
  const ib = alt.irkBuyuleri || irk.irkBuyuleri;
  const yet = irk.yetenekSecim && ['INT', 'WIS', 'CHA'].includes(ch.turYetenek) ? ch.turYetenek : alt.irkBuyuYetenek || irk.irkBuyuYetenek;
  if (ib) ib.forEach(([l, ad, not]) => { if (sv >= l) liste.push({ ad, not, kaynak: { ad: 'Irk', yetenek: yet } }); });
  if (alt.irkCantrip && ch.irkCantrip) liste.push({ ad: ch.irkCantrip, not: 'cantrip', kaynak: { ad: 'Irk', yetenek: alt.irkCantrip.yetenek } });
  return liste;
}

function buyuHesapla(ch, s, sv) {
  const k = buyuKaynagi(ch, sv);
  const irkB = ch._ekSinif ? [] : irkBuyuleriTopla(ch, s, s.toplamSeviye || sv);
  /* büyü yapmayan sınıfın alt sınıfı cantrip veriyorsa (Gölge keşişi: Minor Illusion) */
  const altC = !k && s.altS && s.altS.bonusCantrip ? { ad: s.altS.bonusCantrip, kaynak: { ad: 'Alt sınıf', yetenek: 'WIS' }, etiket: 'Alt sınıf' } : null;
  if (!k && !irkB.length && !altC) return null;
  const b = { irkBuyuleri: irkB, cantripler: [], seviyeli: [], yuvalar: [], pakt: null, sinifSv: sv };
  irkB.filter(x => BUYU_BUL[x.ad] && BUYU_BUL[x.ad].seviye === 0).forEach(x => b.cantripler.push({ ad: x.ad, kaynak: x.kaynak, etiket: 'Irk' }));
  if (!k) {
    if (altC && !b.cantripler.some(x => x.ad === altC.ad)) b.cantripler.push(altC);
    b.yetenek = (irkB[0] || altC).kaynak.yetenek;
    b.mod = s.mod[b.yetenek]; b.dc = 8 + s.pb + b.mod; b.atak = s.pb + b.mod;
    b.sadeceIrk = true;
    return b;
  }
  Object.assign(b, { tur: k.tur, yetenek: k.yetenek, liste: k.liste, hazirlik: k.hazirlik, not: k.not || '', odak: k.odak || '' });
  b.mod = s.mod[k.yetenek];
  b.dc = 8 + s.pb + b.mod;
  b.atak = s.pb + b.mod;
  // yuvalar
  if (k.tur === 'full') b.yuvalar = TAM_YUVA[sv - 1].slice();
  else if (k.tur === 'half') b.yuvalar = sv >= (s.k24 ? 1 : 2) ? TAM_YUVA[Math.ceil(sv / 2) - 1].slice() : [];
  else if (k.tur === 'third') b.yuvalar = sv >= 3 ? TAM_YUVA[Math.ceil(sv / 3) - 1].slice() : [];
  else if (k.tur === 'pact') {
    b.pakt = { adet: cizelge([1,2,2,2,2,2,2,2,2,2,3,3,3,3,3,3,4,4,4,4], sv), seviye: Math.min(5, Math.ceil(sv / 2)) };
    b.arkanum = [[11, 6], [13, 7], [15, 8], [17, 9]].filter(x => sv >= x[0]).map(x => x[1]);
  }
  b.maxSeviye = k.tur === 'pact' ? Math.max(b.pakt.seviye, ...(b.arkanum.length ? b.arkanum : [0])) : b.yuvalar.length;
  b.cantripSayisi = k.cantrip ? k.cantrip[sv - 1] : 0;
  if (!s.k24 && ch.sinif === 'druid' && ch.altsinif === 'land' && sv >= 2) b.cantripSayisi += 1;
  if (s.k24 && ((ch.sinif === 'cleric' && ((ch.secimler || {}).ilahiDuzen || [])[0] === 'mucize') || (ch.sinif === 'druid' && ((ch.secimler || {}).ilkelDuzen || [])[0] === 'bilge'))) b.cantripSayisi += 1;
  b.ekHarf = k.ekHarf && sv >= k.ekHarf[0] ? k.ekHarf[1] : '';
  b.bilinenSayisi = k.bilinen ? k.bilinen[sv - 1] : null;
  if (k.hazirlik === 'prepared' || k.hazirlik === 'spellbook') {
    b.hazirSayisi = Math.max(1, b.mod + (k.tur === 'half' ? Math.floor(sv / 2) : sv));
  }
  if (k.hazir) b.hazirSayisi = k.hazir[sv - 1];
  if (!b.maxSeviye) b.hazirSayisi = 0; // 2014 paladin 1. seviyede büyü yapamaz
  if (k.hazirlik === 'spellbook') b.kitapSayisi = 6 + 2 * (sv - 1) + (s.altS && s.altS.bilgin ? b.maxSeviye : 0);
  // her zaman hazır (alan / yemin / arazi büyüleri)
  b.herZaman = [];
  const altS = s.altS;
  if (altS && altS.buyuler) {
    const esik = ch.sinif === 'paladin' ? [3, 5, 9, 13, 17] : [1, 3, 5, 7, 9];
    altS.buyuler.forEach((ad, i) => { if (sv >= esik[Math.floor(i / 2)]) b.herZaman.push({ ad, etiket: ch.sinif === 'paladin' ? 'Yemin' : 'Alan' }); });
  }
  if (s.k24) herZaman24(ch, altS, sv).forEach(h => { if (BUYU_BUL[h.ad].seviye) b.herZaman.push(h); else b.cantripler.push(h); });
  else if (ch.sinif === 'druid' && ch.altsinif === 'land' && ARAZI_BUYULERI[ch.arazi]) {
    ARAZI_BUYULERI[ch.arazi].b.forEach((ad, i) => { if (sv >= [3, 5, 7, 9][Math.floor(i / 2)]) b.herZaman.push({ ad, etiket: 'Çember' }); });
  }
  if (altS && altS.bonusCantrip) b.cantripler.push({ ad: altS.bonusCantrip, etiket: ch.sinif === 'cleric' ? 'Alan' : 'Alt sınıf' });
  if (altS && altS.druidCantrip && ch.druidCantrip) b.cantripler.push({ ad: ch.druidCantrip, etiket: 'Alan' });
  if (k.sabitCantrip) b.cantripler.push({ ad: k.sabitCantrip, etiket: 'Sınıf', sayilir: true });
  b.genisListe = (altS && altS.genisListe) || [];
  // seçilen büyüler
  const secilen = ch.buyuler || {};
  let cSay = 0, bSay = 0, hSay = 0;
  Object.entries(secilen).forEach(([ad, d]) => {
    const bb = BUYU_BUL[ad];
    if (!bb || !d) return;
    if (bb.seviye === 0) {
      // İllüzyoncu Minor Illusion'ı zaten seçmişse o seçim sayılmaz: yerine başka bir cantrip alır
      if (d.s && k.hazirlik === 'spellbook' && altS && altS.bonusCantrip === ad) return;
      if (d.s) { b.cantripler.push({ ad, etiket: '' }); cSay++; }
      return;
    }
    if (bb.seviye > b.maxSeviye) return;
    if (k.tur === 'pact' && bb.seviye > b.pakt.seviye) return; // Gizemli Arkanum ayrı seçilir
    if (k.hazirlik === 'spellbook') {
      if (d.s) { bSay++; b.seviyeli.push({ ad, hazir: !!d.h, kitap: true }); if (d.h) hSay++; }
    } else if (k.hazirlik === 'prepared') {
      if (d.s) { hSay++; b.seviyeli.push({ ad, hazir: true }); }
    } else if (d.s) { bSay++; b.seviyeli.push({ ad, hazir: true }); }
  });
  if (k.sabitCantrip) cSay++;
  b.secimSay = { cantrip: cSay, bilinen: bSay, hazir: hSay };
  b.herZaman.forEach(h => { if (!b.seviyeli.find(x => x.ad === h.ad) && BUYU_BUL[h.ad] && BUYU_BUL[h.ad].seviye <= b.maxSeviye) b.seviyeli.push({ ad: h.ad, hazir: true, etiket: h.etiket }); });
  irkB.filter(x => BUYU_BUL[x.ad] && BUYU_BUL[x.ad].seviye > 0).forEach(x => b.seviyeli.push({ ad: x.ad, hazir: true, etiket: 'Irk', not: x.not }));
  if (cSay > b.cantripSayisi) s.uyarilar.push(`Cantrip: ${cSay} seçildi, izin verilen ${b.cantripSayisi}.`);
  if (b.bilinenSayisi !== null && bSay > b.bilinenSayisi) s.uyarilar.push(`Bilinen büyü: ${bSay} seçildi, izin verilen ${b.bilinenSayisi}.`);
  if (b.kitapSayisi && bSay > b.kitapSayisi) s.uyarilar.push(`Büyü kitabı: ${bSay} büyü, başlangıçta ${b.kitapSayisi} (bulunan/satın alınan büyüler eklenebilir).`);
  if (b.hazirSayisi && hSay > b.hazirSayisi) s.uyarilar.push(`Hazırlanan büyü: ${hSay} seçildi, izin verilen ${b.hazirSayisi}.`);
  return b;
}

function aciklamaCoz(a, s) { return typeof a === 'function' ? a(s) : a; }

function ozellikleriTopla(ch, s, sv) {
  const grup = [];
  const irkOz = [...s.irk.ozellikler, ...s.alt.ozellikler].map(([ad, a]) => ({ ad, aciklama: aciklamaCoz(a, s) }));
  irkOz.unshift({ ad: 'Boyut ve Hız', aciklama: `${s.boyut}; yürüme hızı ${s.alt.hiz || s.irk.hiz} ft.` });
  if (ch.irkHuner && s.alt.feat) { const h = hunerCoz(ch.irkHuner); irkOz.push({ ad: 'Hüner: ' + (h.h ? `${h.h.ad} (${h.metin})` : ch.irkHuner), aciklama: h.h ? h.h.aciklama : 'Başlangıç hüneri.' }); }
  grup.push({ baslik: `${s.irk.kural ? 'Tür' : 'Irk'}: ${s.alt.ad || s.irk.ad}`, liste: irkOz });

  const sinifOz = s.sinif.ozellikler.filter(o => o[0] <= sv).map(([l, ad, a]) => ({ ad, seviye: l, aciklama: aciklamaCoz(a, s) }));
  const asiL = s.sinif.asi.filter(l => l <= sv);
  if (asiL.length) sinifOz.push({ ad: 'Yetenek Puanı Artışı', seviye: asiL[0], aciklama: `Seviye ${asiL.join(', ')}: her birinde +2 puan veya bir hüner.${s.k24 && asiL.includes(19) ? ' (19: Epik Nimet)' : ''}` });
  sinifOz.sort((a, b) => a.seviye - b.seviye);
  grup.push({ baslik: `Sınıf: ${s.sinif.ad}`, liste: sinifOz });

  if (s.altS) {
    grup.push({ baslik: `${s.sinif.altSinifAd}: ${s.altS.ad}`, liste: s.altS.ozellikler.filter(o => o[0] <= sv).map(([l, ad, a]) => ({ ad, seviye: l, aciklama: aciklamaCoz(a, s) })) });
  }
  (s.ekSiniflar || []).forEach(e => {
    const sE = Object.assign({}, s, { seviye: e.sv, sinif: e.sinif, altS: e.altS });
    // çok sınıfta 1. seviye başlangıç özelliklerinden yalnızca oyun içi olanlar alınır; liste aynen gösterilir
    const oz = e.sinif.ozellikler.filter(o => o[0] <= e.sv).map(([l, ad, a]) => ({ ad, seviye: l, aciklama: aciklamaCoz(a, sE) }));
    const asiE = e.sinif.asi.filter(l => l <= e.sv);
    if (asiE.length) oz.push({ ad: 'Yetenek Puanı Artışı', seviye: asiE[0], aciklama: `${e.sinif.ad} seviye ${asiE.join(', ')}: her birinde +2 puan veya bir hüner.` });
    grup.push({ baslik: `Çok sınıf: ${e.sinif.ad} ${e.sv}`, liste: oz.sort((a, b) => a.seviye - b.seviye) });
    if (e.altS) grup.push({ baslik: `${e.sinif.altSinifAd}: ${e.altS.ad}`, liste: e.altS.ozellikler.filter(o => o[0] <= e.sv).map(([l, ad, a]) => ({ ad, seviye: l, aciklama: aciklamaCoz(a, sE) })) });
  });
  const apOz = s.ap.ozel ? [ch.ozelArkaplanOzellik || s.ap.ozellik[0], s.ap.ozel ? 'Oyun yöneticisiyle belirlenen arka plan özelliği.' : ''] : s.ap.ozellik;
  grup.push({ baslik: `Arka Plan: ${s.ap.ad}`, liste: [{ ad: apOz[0], aciklama: apOz[1] }] });
  const hunerler = (s.hunerler || []).filter((h, i) => !(s.ap.feat && i === 0) && !(ch.irkHuner && h.metin === ch.irkHuner.trim() && s.alt.feat));
  if (hunerler.length) grup.push({ baslik: 'Hünerler (Feats)', liste: hunerler.map(h => ({ ad: h.h ? `${h.h.ad} (${h.metin})` : h.metin, aciklama: h.h ? h.h.aciklama : '' })) });
  return grup;
}

{ const _hs24 = hesapla; hesapla = function (ch) {
  const once = SURUM24.k24; surum24(K24(ch));
  try { return _hs24.apply(this, arguments); } finally { if (typeof dm !== 'undefined') surum24(once); }
}; }
/* Örnek karakter: Seviye 3 Yüksek Elf Büyücü */
function ornekKarakter() {
  const ch = yeniKarakter();
  Object.assign(ch, {
    ad: 'Aelar Galanodel', oyuncu: 'Örnek Oyuncu', hizalanim: 'Kaotik İyi', xp: '900', seviye: 3,
    irk: 'elf', altirk: 'high', sinif: 'wizard', altsinif: 'evocation', arkaplan: 'sage',
    yontem: 'standard', puanlar: { STR: 8, DEX: 14, CON: 13, INT: 15, WIS: 12, CHA: 10 },
    irkCantrip: 'Minor Illusion',
    zirh: 'none', kalkan: false, silahlar: ['Quarterstaff', 'Dagger', 'Light crossbow'],
    ekipman: 'Büyü kitabı\nArkana odağı (kristal)\nAkademisyen çantası (kitap, mürekkep, tüy kalem, parşömen)\n20 arbalet oku\nMürekkep şişesi, tüy kalem, küçük bıçak\nBir meslektaşın mektubu\nGünlük kıyafet',
    para: { pp: 0, gp: 10, ep: 0, sp: 0, cp: 0 },
    diller: 'Ejder dili, Cüce dili, Gnom dili',
    buyuler: {
      'Fire Bolt': { s: true }, 'Mage Hand': { s: true }, 'Light': { s: true },
      'Magic Missile': { s: true, h: true }, 'Shield': { s: true, h: true }, 'Mage Armor': { s: true, h: true },
      'Detect Magic': { s: true, h: true }, 'Burning Hands': { s: true }, 'Find Familiar': { s: true },
      'Sleep': { s: true }, 'Thunderwave': { s: true }, 'Misty Step': { s: true, h: true }, 'Scorching Ray': { s: true, h: true },
    },
    kisilik: 'Her soruya bir kitaptan alıntıyla cevap verir. Yeni bir büyü gördüğünde heyecanını gizleyemez.',
    idealler: 'Bilgi: Gerçeği anlamak, güçten daha değerlidir.',
    baglar: 'Yanan kütüphanesinden kurtardığı tek kitabın sırrını çözmek istiyor.',
    kusurlar: 'Tehlikeyi küçümser; ilginç bir gizem karşısında temkini unutur.',
    gorunum: 'İnce yapılı, gümüş saçlı, kehribar gözlü; mürekkep lekeli lacivert cüppe giyer.',
    hikaye: 'Kıyı kenti Lethvar\'daki Yıldızlar Kütüphanesi\'nde yetişti. Kütüphane gizemli bir yangında yok olunca, kurtarabildiği tek eserin izini sürmek üzere yola çıktı.',
    yas: '112', boy: '1,75 m', kilo: '58 kg', gozler: 'Kehribar', ten: 'Açık', sac: 'Gümüş',
  });
  ch.beceri.sinif = ['investigation', 'insight'];
  return ch;
}

/* "Büyücü 3 (Yıkım Okulu) / Savaşçı 2" */
function sinifYazi(s, altsiz) {
  return (s.siniflar || [{ sinif: s.sinif, sv: s.seviye, altS: s.altS }]).map(c => `${c.sinif.ad} ${c.sv}${!altsiz && c.altS ? ' (' + c.altS.ad + ')' : ''}`).join(' / ');
}
