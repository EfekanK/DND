/* Kural tamamlamaları: 6-9. seviye büyüler. kural_yan.js ve kural_buyu2.js yardımcılarını kullanır. */
'use strict';

const B3_DBF = 'Delayed Blast Fireball', B3_CIVIT = 'Prismatic Spray: çivit', B3_MOR = 'Prismatic Spray: mor', B3_TAS = 'Flesh to Stone', B3_ETER = 'Etherealness', B3_RUZGAR = 'Wind Walk';
const b3Bos = { yet: '', zar: '', durumlar: [], tekrar: false, yari: false };
/* DM: o an yapılan büyü { ad, sv, x } */
let B3_YAP = null;
/* yaratığın büyü yeteneği: en yüksek zihinsel puan (oyuncuysa büyüyü yapan sınıfınki) */
function b3Zihin(x, ad) { const k = x && x.kid && kBul(x.kid); if (k) return Math.max(0, b2Mod(hesaplaK(k), ad)); return x ? Math.max(0, b1DmMod(x)) : 3; }

/* ======================= büyü tanımı düzeltmeleri ======================= */
{ const _bd = krBuyuDuzelt; krBuyuDuzelt = function (ad, sv) {
  const R = _bd.apply(this, arguments), k = SURUM24.k24, Y = v => Object.assign(R, v); if (!R) return R;
  switch (ad) {
    case 'Forcecage': case B3_DBF: case 'Antipathy/Sympathy': return Y(b3Bos); // kurtarma sonradan: süren büyü düğmeleri
    case 'True Polymorph': return KR_DM ? Y({ yet: 'WIS', zar: '', durumlar: [], tekrar: false, yari: false }) : Y(b3Bos);
    case 'Magic Jar': return Y(b3Bos);
    case 'Plane Shift': return k ? R : Y({ yet: '', durumlar: [] }); // önce saldırı, isabet ederse KAR
    case 'Blade Barrier': return k ? Y({ zar: String(R.zar).replace(/kesme/, 'güç') }) : R;
    case 'Imprisonment': case 'Eyebite': return Y({ yet: 'WIS', zar: '', durumlar: [], tekrar: false, yari: false });
    case 'Harm': return Y({ durumlar: [] });
  }
  return R;
}; }
/* DM büyüsünde de hasara yetenek eklenir */
if (KR_DM) { const _be = ozBuyuEtki; ozBuyuEtki = function (ad, sv) {
  const R = _be.apply(this, arguments); if (B3_YAP && B3_YAP.ad === ad && SURUM24.k24 && BUYU_MOD24[ad] && R && /^\d+d\d+(?!\s*[+-])/.test(R.zar || '')) { const m = b3Zihin(B3_YAP.x, ad); if (m) R.zar = R.zar.replace(/^(\d+d\d+)/, `$1+${m}`); } return R;
}; }
KR_BITIS.push([/^Sunbeam/, () => 'bas'], [/^Conjure Fey/, () => 'bas']);

/* ======================= seçimli büyüler ======================= */
const B3_HAPIS = ['Gömülme', 'Zincirlenme', 'Korunaklı Hücre', 'Minyatür Hapis', 'Uyku'];
Object.assign(KO_SOR, {
  'Eyebite': () => ({ soru: 'Kurtaramayan hangi etkiye uğrasın?', L: ['Uyku: Bilinçsiz, hasar alınca uyanır', 'Panik: Korkmuş, senden kaçar', SURUM24.k24 ? 'Hastalık: Zehirlenmiş' : 'Hastalık: saldırı ve kontrolleri dezavantajlı'] }),
  'Imprisonment': () => ({ soru: 'Nasıl hapsedeceksin?', L: ['Gömülme: yerin altında bir kürede', 'Zincirlenme: Kısıtlanmış', 'Korunaklı Hücre: kapalı bir düzlemde', 'Minyatür Hapis: taşın içinde', 'Uyku: Bilinçsiz'] }),
});
B2_SECIMLI.add('Eyebite'); B2_SECIMLI.add('Imprisonment');
yanTanim('Eyebite', { atDez: true, konDez: {}, yazi: () => 'hasta: saldırı ve yetenek kontrolleri dezavantajlı' });
yanTanim('Imprisonment', { yazi: e => `hapis: ${B3_HAPIS[(e.n || 1) - 1] || ''}; yaşlanmaz, acıkmaz, kehanetle bulunmaz` });
yanTanim(B3_TAS, { bit: 'bas', hiz0: true, yazi: () => 'kurtardı ama hızı 0 (büyücünün sıradaki turunun başına dek)' });
yanTanim('Regenerate', { yazi: () => 'her turunun başında 1 CP kazanır; kopan uzuvları 2 dakikada yeniden çıkar' });
yanTanim('Symbol: Uyumsuzluk', { atDez: true, konDez: {}, yazi: () => 'tartışır, anlaşılır konuşamaz: saldırı ve kontrolleri dezavantajlı' });
yanTanim('Symbol: Umutsuzluk', { yazi: () => 'kimseye saldıramaz, zararlı büyü ve yetenekle hedef alamaz' });
yanTanim('Symbol: Delilik', { yazi: () => 'eylem yapamaz, konuşulanı anlamaz ve okuyamaz; hareketini DM yönetir' });

/* ======================= süren büyülerin düğmeleri (oyuncu ve DM) ======================= */
/* B3_SUR[büyü] = { sure: konsantrasyonsuzsa tur, L: (k24, fark, m, n) => [...] } ; m: yetenek değiştiricisi, n: yapandan beri biten kendi turları
   düğme: { yazi, eko, not, yet, zar, yari, durumlar, buyu, n, tekrar | sald: hasar | sifa: zar | dusme | derin ; bitir: konsantrasyonu da bitirir ; alan: haritada yeniden yerleştir } */
const b3Yari = 'ÇEV yarı';
const B3_SUR = {
  'Sunbeam': { L: () => [{ yazi: '☀ Yeni ışın', eko: 'e', alan: true, yet: 'CON', zar: '6d8 ışıma', yari: true, durumlar: ['Kör'], not: '60 ft çizgi: 6d8 ışıma, DAY yarı; başaramayan senin sıradaki turunun başına dek Kör' }] },
  'Eyebite': { L: () => ['Uyku', 'Panik', 'Hastalık'].map((a, i) => ({ yazi: `👁 ${a}`, eko: 'e', yet: 'WIS', n: i + 1, not: '60 ft içindeki biri; bu büyüden kurtulmuş olan seçilemez' })) },
  [B3_DBF]: { L: (k, f, m, n) => [{ yazi: `💥 Patlat ${12 + f + n}d6`, yet: 'DEX', zar: `${12 + f + n}d6 ateş`, yari: true, bitir: true, not: `20 ft yarıçap, ${b3Yari}. Her turunun sonunda +1d6; konsantrasyonun biterse kendiliğinden patlar` }] },
  'Forcecage': { sure: 600, L: () => [{ yazi: '✨ Işınlanıp çıkmayı dener', yet: 'CHA', not: 'Başaran çıkar; başaramayanın büyüsü boşa gider' }] },
  'Conjure Fey': { L: (k, f, m) => (k ? [{ yazi: '🧚 Ruh saldırsın', eko: 'b', sald: `${3 + f}d12${m ? '+' + m : ''} psişik`, not: 'Ruhu 30 ft ışınla ve 5 ft yakınındakine saldırt; isabette Korkmuş' }] : []) },
  "Mordenkainen's Sword": { L: (k, f, m) => [{ yazi: '⚔ Kılıç vursun', eko: 'b', sald: k ? `4d12${m ? '+' + m : ''} güç` : '3d10 güç', not: `Kılıcı ${k ? 30 : 20} ft oynat ve saldır` }] },
  'Conjure Celestial': { L: (k, f, m) => (k ? [{ yazi: `💚 Şifa ${4 + f}d12+${m}`, sifa: `${4 + f}d12${m ? '+' + m : ''}`, not: 'Sütundaki dostların; her yaratığa turda bir kez ya şifa ya hasar' }, { yazi: `☀ Yak ${6 + f}d12`, yet: 'DEX', zar: `${6 + f}d12 ışıma`, yari: true, not: `Sütuna giren ya da turunu orada bitiren; ${b3Yari}` }] : []) },
  'Blade Barrier': { L: k => [{ yazi: '🗡 Duvara giren', yet: 'DEX', zar: `6d10 ${k ? 'güç' : 'kesme'}`, yari: true, not: `Duvara giren ya da turunu orada ${k ? 'bitiren' : 'başlatan'}; ${b3Yari}` }] },
  'Wall of Thorns': { L: (k, f) => [{ yazi: `🌵 Dikene giren ${7 + f}d8`, yet: 'DEX', zar: `${7 + f}d8 kesme`, yari: true, not: `Duvara giren ya da turunu orada bitiren; ${b3Yari}` }] },
  'Wall of Ice': { L: (k, f) => [{ yazi: `❄ Soğuk havaya giren ${5 + f}d6`, yet: 'CON', zar: `${5 + f}d6 soğuk`, yari: true, not: 'Kırılan panelin (ZS 12, 30 CP) yerinden geçen; DAY yarı' }] },
  'Storm of Vengeance': { L: k => [{ yazi: `🌧 2. tur: asit ${k ? 4 : 1}d6`, zar: `${k ? 4 : 1}d6 asit`, not: 'Bulutun altındaki herkes, kurtarma yok' }, { yazi: '⚡ 3. tur: yıldırım 10d6', yet: 'DEX', zar: '10d6 yıldırım', yari: true, not: `En çok altı hedef; ${b3Yari}` }, { yazi: '🧊 4. tur: dolu 2d6', zar: '2d6 ezme', not: 'Bulutun altındaki herkes' }, { yazi: '💨 5–10. tur: soğuk 1d6', zar: '1d6 soğuk', not: 'Bulutun altındaki herkes; menzilli silah saldırısı yapılamaz' }] },
  'Earthquake': { L: k => [{ yazi: '🌋 Sarsıntı', yet: 'DEX', durumlar: ['Yerde'], not: `Her turunun sonunda, yerdekiler: başaramayan düşer${k ? ', konsantrasyonu bozulur' : ''}` }].concat(k ? [] : [{ yazi: '🧠 Konsantrasyon', yet: 'CON', buyu: 'Earthquake: konsantrasyon', not: 'Alanda konsantre olanlar: başaramayanınki bozulur' }], [{ yazi: '🕳 Yarığa düşen', yet: 'DEX', derin: true, not: 'Yarık 1d10 × 10 ft derin; başaramayan düşer' }, { yazi: `🏚 Çöküş ${k ? 12 : 5}d6`, yet: 'DEX', zar: `${k ? 12 : 5}d6 ezme`, yari: true, buyu: 'Earthquake: çöküş', not: `Çöken yapının yanındakiler; ${b3Yari}` }]) },
  'Tsunami': { L: (k, f, m, n) => { const z = Math.max(1, 6 - Math.max(1, n)); return [{ yazi: `🌊 Dalga ${z}d10`, yet: 'STR', zar: `${z}d10 ezme`, not: 'Duvar tur başında 50 ft ilerler; yakaladıkları, turda bir kez. Hasar her tur 1d10 azalır' }]; } },
  'Reverse Gravity': { L: () => [{ yazi: '⬆ Düşme hasarı', dusme: true, not: 'Tavana çarpan ya da büyü bitince yere düşen: 10 ft başına 1d6, en çok 20d6' }] },
  'Prismatic Wall': { sure: 100, yalnizDm: true, L: () => KR_RENK.map((r, i) => ({ yazi: `🌈 ${r[0]}`, renk: i, not: 'Duvardan geçen, her katman için ayrı kurtarma' })) },
  'Symbol': { sure: 99999, L: k => b3Glif(k) },
  'Antipathy/Sympathy': { sure: 99999, L: k => [{ yazi: '😨 Antipati: yaklaşan', yet: 'WIS', durumlar: ['Korkmuş'], buyu: 'Antipathy/Sympathy', not: `${k ? 120 : 60} ft yaklaşan seçili türden yaratık; kurtulan 1 dakika bağışık` }, { yazi: '🧲 Sempati: yaklaşan', yet: 'WIS', durumlar: k ? ['Büyülenmiş'] : [], buyu: 'Antipathy/Sympathy', not: 'Başaramayan hedefe yaklaşır ve 5 ft yakınından ayrılmaz; kurtulan 1 dakika bağışık' }] },
};
/* Symbol: [ad, kurtarma, durum, tur] */
const B3_GLIF = k => [['Ölüm', 'CON'], ['Uyumsuzluk', k ? 'WIS' : 'CON'], ['Korku', 'WIS', 'Korkmuş', 10]].concat(k ? [] : [['Umutsuzluk', 'CHA'], ['Delilik', 'INT']], [['Acı', 'CON', 'Etkisiz', 10], ['Uyku', 'WIS', 'Bilinçsiz', 100], ['Sersemletme', 'WIS', 'Sersemlemiş', 10]]);
function b3Glif(k) { return B3_GLIF(k).map(([a, yet, d]) => ({ yazi: `⚡ ${a}`, yet, zar: a === 'Ölüm' ? '10d10 nekrotik' : '', yari: a === 'Ölüm', durumlar: d ? [d] : [], buyu: `Symbol: ${a}`, not: 'Glif tetiklenince 60 ft içindekiler; turda bir kez kurtarma' })); }

/* ======================= oyuncu sayfası ======================= */
const b3Kons = c => koOyun(c.ch).kons || '';
if (!KR_DM) {
  const nOku = (c, ad) => { const z = koOyun(c.ch).b3N; return z && z.ad === ad ? +z.n || 0 : 0; };
  const kur = (c, ad, sv, it) => {
    const bas = `⚡ ${ad}: ${it.yazi.replace(/^\S+ /, '')}`, kz = b2KZ(c, ad);
    if (it.sald) { yanBuyuSaldiri(c, `⚡ ${ad}`, it.sald, { buyu: ad }); return true; }
    if (it.renk != null) { krRenk(c, ad, it.renk); return true; }
    if (it.sifa) { sifa(c, ad, it.sifa); return true; }
    let zar = it.zar, not = it.not;
    if (it.dusme) { const ft = parseInt(prompt('Kaç ft düştü?', '100')) || 0; if (ft < 10) return false; zar = `${Math.min(20, Math.floor(ft / 10))}d6 ezme`; not = `${ft} ft düşme`; }
    if (it.derin) { const d = ozZar(10); zar = `${d}d6 ezme`; not = `Yarık ${d * 10} ft derin; başaramayan düşer ve Yerde kalır.`; }
    krGiris(c, { ad: bas, yet: it.yet, kz, zar, yari: it.yari, durumlar: it.derin ? ['Yerde'] : it.durumlar, buyu: it.buyu || ad, n: it.n, tekrar: it.tekrar, kons: !!(BUYU_BUL[ad] || {}).kons && (it.durumlar || it.n || []).length !== 0 && !it.derin, sv, not });
    if (it.bitir) { if (b3Kons(c) === ad) krKons(c); delete koOyun(c.ch).b3N; } return true;
  };
  /* 5.5 Conjure Celestial şifası: zar bir kez, seçilen herkese */
  const sifa = (c, ad, ifade) => tpKisiSec({ baslik: `💚 ${ad} kime?`, aciklama: `Sütundaki dostların ${ifade} CP kazanır.`, benDahil: true, disi: true, coklu: true, max: 30 }, sec => {
    const c2 = tpBaglam() || c, z = ozIfade(ifade, false), ben = c2.ch.ad || 'Ben', s = hesapla(c2.ch), o = c2.ch.oyun = c2.ch.oyun || {};
    sec.forEach(a => { if (a !== ben) { if (b2Acik()) esGonder(ES.conn, { t: 'etkiVer', tur: 'iyiles', miktar: z.toplam, hedef: [a], ad: `💚 ${ad}` }); return; } const once = o.hp === '' || o.hp == null ? s.hp : +o.hp; o.hp = Math.min(s.hp, once + z.toplam); o.olumB = 0; o.olumF = 0; bilincsizEsitle(o); });
    ykBitir(c2, { ad: `💚 ${ad} → ${sec.join(', ')}`, toplam: '+' + z.toplam, sinif: 'buyu', detay: esc(z.detay) });
  });
  const hedefsiz = () => !OZ.hedefler.length && OZ.hedefBilgi && OZ.hedefBilgi().length;
  Object.keys(B3_SUR).forEach(ad => {
    const T = B3_SUR[ad]; if (T.yalnizDm) return;
    YAN_SUREN[ad] = Object.assign(T.sure ? { sure: T.sure } : {}, { L: (c, s, sv, m) => T.L(s.k24, b2Fark(ad, sv), m, nOku(c, ad)).map(it => ({ yazi: it.yazi, eko: it.alan ? '' : it.eko || '', not: (it.alan ? 'Eylem. ' : '') + (it.not || ''), hedef: !it.alan && !it.sifa, is: c2 => {
      if (!it.alan) return kur(c2, ad, sv, it);
      const yap = () => { const c3 = tpBaglam() || c2; if (!ekoIzin(c3, it.eko, ad)) return; const sus = OZ._ekoSus; OZ._ekoSus = true; try { kur(c3, ad, sv, it); } finally { OZ._ekoSus = sus; OZ._alanSon = null; } ekoHarca(c3, it.eko, ad); c3.kaydet(); ozPanel(); };
      if (alanSor(c2, ad, yap)) return false; if (hedefsiz()) { alert('Önce hedef seç.'); return false; } yap(); return false;
    } })) });
  });
  /* uzun süren büyüler dinlenmede düşmez */
  { const _ky = kaynakYenile; kaynakYenile = function (ch, s, tur) {
    const o = ch.oyun || {}, S = o.suren || {}, kal = ['Symbol', 'Antipathy/Sympathy'].filter(ad => S[ad]).map(ad => [ad, S[ad]]), E = tur !== 'uzun' ? (o.etkiler || []).filter(e => [B3_ETER, B3_RUZGAR].includes(e.ad) || (e.ad === 'Animal Shapes' && !e.kons)) : [];
    const hrm = !SURUM24.k24 && tur !== 'uzun' ? +o.b3Harm || 0 : 0; delete o.b3Harm; if (hrm) o.azamiEksi = Math.max(0, (+o.azamiEksi || 0) - hrm); // 2014 Harm: 1 saat
    const bic = E.some(e => e.ad === 'Animal Shapes') && o.form && o.form.buyu === 'Animal Shapes' ? o.form : null, r = _ky.apply(this, arguments), o2 = ch.oyun; if (bic && o2) o2.form = bic; if (o2 && kal.length) o2.suren = Object.assign(o2.suren || {}, Object.fromEntries(kal));
    if (E.length) { E.forEach(e => { if (!(o2.etkiler || []).includes(e) && (e.kalanTur == null || (e.kalanTur -= 600) > 0)) o2.etkiler = (o2.etkiler || []).concat([e]); }); hesapla(ch); } return r;
  }; }
  /* kendi turunun sonu: boncuğun ve dalganın sayacı */
  { const _ts = gorunmezTurSonu; gorunmezTurSonu = function (c) { const r = _ts.apply(this, arguments), z = c && koOyun(c.ch).b3N; if (z && koOyun(c.ch).kons === z.ad) { z.n = Math.min(60, (+z.n || 0) + 1); c.kaydet(); } return r; }; }

  const B3_AY = [['Kalıcı çember ya da oraya ait eşya', 0, 0, 0], ['Çok iyi bildiğin yer', 5, 13, 24], ['Arada gördüğün yer', 33, 43, 53], ['Bir kez gördüğün ya da anlatılan yer', 43, 53, 73], ['Artık var olmayan yer', 50, 100, 100]];
  const isinla = (c, i) => {
    const [yer, kaza, benzer, sapma] = B3_AY[i], yz = [], P = []; let son = '';
    for (let j = 0; j < 20 && !son; j++) { const z = ozZar(100); if (z > sapma) son = 'tam hedefe vardınız'; else if (z > benzer) son = `hedeften saptınız: gidilen yolun %${ozZar(10) + ozZar(10)}’i kadar uzakta, yön ${ozZar(8)}/8`; else if (z > kaza) son = 'benzer başka bir yere vardınız'; else { const h = ozIfade('3d10'); P.push(h.toplam); yz.push(`d100[${z}] kaza: herkese ${h.toplam} güç (${h.detay})`); continue; } yz.push(`d100[${z}]`); }
    const top = P.reduce((a, b) => a + b, 0), g = { ad: '🌀 Teleport', toplam: top || '✨', sinif: 'buyu', detay: esc(`${yer}: ${yz.join(' · ')} → ${son || 'sürekli kaza'}${top ? ' · kaza hasarını ışınlanan herkes alır' : ''}`) };
    if (top && OZ.hedefler.length) { g.hedef = OZ.hedefler.slice(); g.hasar = top; g.gid = 'g' + (++OZ.sayac); g.ad += ` → ${g.hedef.join(', ')}`; } ykBitir(c, g);
  };
  /* kısa notlar: işleyişi DM'de kalan büyüler */
  const B3_NOT = {
    'Incendiary Cloud': () => 'Bulut her turunun başında senden 10 ft uzağa sürüklenir: alanı DM kaydırır.',
    'Antimagic Field': () => '10 ft içinde büyü yapılamaz, süren büyüler ve sihirli eşyalar bastırılır; dışarıdan gelen büyü de işlemez. DM uygular.',
    'Simulacrum': () => 'Kopyanın azami CP\'si aslının yarısıdır, harcadığı yuvalar geri gelmez. DM yaratık olarak ekler.',
    'Create Undead': () => 'Çağrılanları "Yoldaş ekle → Çağrılan" ile ekle.',
    'Conjure Fey': k => (k ? '' : 'Periyi "Yoldaş ekle → Çağrılan" ile ekle; konsantrasyonun bozulursa kalır ve düşmanlaşır.'),
    'Conjure Celestial': k => (k ? '' : 'Gökseli "Yoldaş ekle → Çağrılan" ile ekle; konsantrasyon bitince kaybolur.'),
    'Wish': () => 'Büyü kopyalamak dışında kullanırsan: uzun dinlenmeye dek her büyünde seviye başına 1d10 nekrotik, GÜÇ 3\'e iner ve %33 olasılıkla bir daha Wish yapamazsın. DM uygular.',
    'Fire Storm': () => 'Birbirine bitişik on adet 10 ft küp: içindeki yaratıkları sen seç.',
  };
  { const _bs = krBuyuSon; krBuyuSon = function (c, ad, sv, hdf) {
    const k = SURUM24.k24, o = c.ch.oyun = c.ch.oyun || {}, f = b2Fark(ad, sv), nt = B3_NOT[ad] && B3_NOT[ad](k);
    if (['Tsunami', B3_DBF].includes(ad)) o.b3N = { ad, n: 0 };
    if (nt && OZ.gecmis[0]) { OZ.gecmis[0].detay = `${OZ.gecmis[0].detay || ''}<br><small>${esc(nt)}</small>`; ozPanel(); }
    if (B3_BICIM[ad]) { b3BicimBasla(c, ad, sv, hdf); return true; }
    switch (ad) {
      case B3_DBF: krHazir(c, `🔥 ${ad}: boncuk bekliyor`, `${12 + f}d6 ateş; her turunun sonunda +1d6. Konsantrasyonun bozulursa boncuk hemen patlar: alandakileri hedef seç ve bas.`, [{ yazi: '💥 Patlat', hedef: true, is: c2 => { if (!koOyun(c2.ch).b3N) { alert('Boncuk zaten patladı.'); return; } kur(c2, ad, sv, B3_SUR[ad].L(k, f, 0, nOku(c2, ad))[0]); c2.kaydet(); ozPanel(); } }], true); return true;
      case 'Forcecage': ozEkle({ ad: '⛓ Forcecage kuruldu', toplam: '⛓', sinif: 'buyu', detay: 'İçeridekiler kurtarma atmaz. Işınlanarak çıkmak isteyen KAR kurtarması yapar: düğmesi panelde.' }); return true;
      case 'Antipathy/Sympathy': ozEkle({ ad: '🧲 Antipathy/Sympathy hazır', toplam: '✨', sinif: 'buyu', detay: 'Kurtarma, seçtiğin türden bir yaratık yaklaşınca atılır: düğmeler panelde.' }); return true;
      case 'Symbol': ozEkle({ ad: '⚡ Symbol çizildi', toplam: '✨', sinif: 'buyu', detay: 'Glif tetiklenince 60 ft içindekileri hedef seç ve panelde çizdiğin glife bas.' }); return true;
      case 'Earthquake': return true; // düğmeler panelde
      case 'Magic Jar': krHazir(c, '💎 Magic Jar', 'Ruhun kapta: bedenin tepkisiz yatar. Eylemle 100 ft içindeki bir insansıyı ele geçirmeyi dene; beden değişimini DM işler.', [{ yazi: '👤 Ele geçir: KAR', hedef: true, is: c2 => { krGiris(c2, { ad: '⚡ Magic Jar: ele geçir', yet: 'CHA', kz: b2KZ(c2, ad), buyu: ad, not: 'Başaramayanın ruhu kaba girer, bedenini sen yönetirsin; kurtulan 24 saat denenemez.' }); } }]); return true;
      case 'Teleport': krHazir(c, '🌀 Teleport', 'Varacağın yeri ne kadar tanıyorsun? Kaza olursa hasar alacakları önce hedef seç.', B3_AY.map(([a], i) => ({ yazi: a, is: c2 => isinla(c2, i) })), true); return true;
      case 'Time Stop': { const z = ozIfade('1d4+1'); o.b3Zaman = z.toplam; ozEkle({ ad: '⏳ Time Stop', toplam: z.toplam, sinif: 'buyu', detay: esc(`${z.detay}: arka arkaya ${z.toplam} tur oynarsın (panelde "Ek tur"). Başkasını etkileyince ya da 1000 ft uzaklaşınca biter.`) }); c.kaydet(); return true; }
      case 'Summon Fiend': { const r = _bs.apply(this, arguments); krHazir(c, '💥 Zebani patlaması', 'Yalnız Zebani (Demon) biçimi: 0 CP\'ye düşünce ya da büyü bitince 10 ft içindekiler.', [{ yazi: `💥 2d10+${sv} ateş`, hedef: true, is: c2 => { krGiris(c2, { ad: '⚡ Summon Fiend: patlama', yet: 'DEX', kz: b2KZ(c2, ad), zar: `2d10+${sv} ateş`, yari: true, buyu: ad }); } }], true); return r; }
    }
    return _bs.apply(this, arguments);
  }; }

  /* Heal: kendi durumlarını da kaldırır */
  { const _bi = tpBuyuIyiles; tpBuyuIyiles = function (c, ad) {
    if (ad !== 'Heal' && ad !== 'Regenerate') return _bi.apply(this, arguments); const _ks = tpKisiSec;
    tpKisiSec = function (v, cb) { return _ks.call(this, v, sec => { cb(sec); const c2 = tpBaglam() || c; if (!sec.includes(c2.ch.ad || 'Ben')) return; const o = koOyun(c2.ch); if (ad === 'Heal') { const D = b3HealD(); o.durumlar = (o.durumlar || []).filter(d => !D.includes(d)); B3_ZIHIN.forEach(z => etkiSil(c2.ch, z)); if (b2Acik()) esGonder(ES.conn, { t: 'etkiVer', tur: 'b3Heal', hedef: [c2.ch.ad || 'Ben'] }); } else { etkiKendim(c2, 'Regenerate', 0); koE(o, 'Regenerate').kalanTur = 600; } bilincsizEsitle(o); hesapla(c2.ch); c2.kaydet(); c2.yenile(); }); };
    try { return _bi.apply(this, arguments); } finally { tpKisiSec = _ks; }
  }; }

  /* 2014 Plane Shift: isabetten sonra KAR */
  YAN_ISABET.push((c, s, R) => { if (s.k24 || !/Plane Shift/.test(R.ad) || !R.vur.length) return; krGiris(c, { ad: '⚡ Plane Shift: sürgün', hdf: R.vur, yet: 'CHA', kz: b2KZ(c, 'Plane Shift'), buyu: 'Plane Shift', not: 'Başaramayan seçtiğin düzleme gider (DM işler).' }); });

  /* 5.5 Power Word Fortify: 120 geçici CP dilediğin gibi */
  { const _by = ozBuyuYap; ozBuyuYap = function (ad) {
    if (ad !== 'Power Word Fortify') return _by.apply(this, arguments); const _ks = tpKisiSec;
    tpKisiSec = function (v, cb) { return _ks.call(this, Object.assign({}, v, { aciklama: '120 geçici CP seçtiklerine dilediğin gibi bölünür.' }), sec => {
      const esit = Math.floor(120 / Math.max(1, sec.length)), y = sec.length > 1 ? prompt(`120 geçici CP nasıl bölünsün?\n${sec.join(', ')} (sırayla, virgülle)`, sec.map(() => esit).join(', ')) : null; if (y == null) { cb(sec); return; }
      let kalan = 120; const P = y.split(/[,\s]+/).filter(Boolean).map(z => { const n = Math.min(kalan, Math.max(0, parseInt(z) || 0)); kalan -= n; return n; }), c = tpBaglam(), o = c.ch.oyun = c.ch.oyun || {};
      sec.forEach((a, i) => { const n = P[i] || 0; if (!n) return; if (a === (c.ch.ad || 'Ben')) o.gecici = Math.max(parseInt(o.gecici) || 0, n); else if (b2Acik()) esGonder(ES.conn, { t: 'etkiVer', tur: 'gecici', miktar: n, hedef: [a], ad }); });
      ykBitir(c, { ad: `🛡 ${ad}`, toplam: 120 - kalan, detay: esc(sec.map((a, i) => `${a}: ${P[i] || 0}`).join(' · ') + ' geçici CP') });
    }); };
    try { return _by.apply(this, arguments); } finally { tpKisiSec = _ks; }
  }; }

  /* Otto'dan kurtulma ve Time Stop turları */
  { const _ep = ozEkPanelHTML; ozEkPanelHTML = function (c) {
    let h = _ep.apply(this, arguments); const o = koOyun(c.ch), e = koE(o, OTTO), fb = o.form && B3_BICIM[o.form.buyu] ? o.form.buyu : ''; if (fb) h = h.replace(`(${B2_BICIM}) · CP`, `(${fb}) · CP`);
    if (e && e.krKz) h += `<div class="zp-suren"><button type="button" class="zp-chip" data-b3="otto" title="Eylem. BİL kurtarması, KZ ${e.krKz}">💃 Danstan kurtulmayı dene (BİL ${e.krKz})</button></div>`;
    if (o.b3Zaman > 0) h += `<div class="zp-suren"><span class="zp-yk-grup">⏳ Time Stop: ${o.b3Zaman} tur</span><button type="button" class="zp-chip" data-b3="zaman" title="Sıradaki ek turuna başla: eylemin ve hareketin yenilenir">⏭ Ek tur</button><button type="button" class="eko-mini" data-b3="zamanBit" title="Bitir">×</button></div>`; return h;
  }; }
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('[data-b3]'), c = b && tpBaglam(); if (!c) return; ev.stopPropagation(); const o = koOyun(c.ch), s = hesapla(c.ch);
    if (b.dataset.b3 === 'zamanBit') delete o.b3Zaman;
    else if (b.dataset.b3 === 'zaman') { if (--o.b3Zaman <= 0) delete o.b3Zaman; ekoSifirla(c, true); ekoKaydet(c); ozEkle({ ad: '⏳ Time Stop: ek tur', toplam: '⏭', sinif: 'buyu', detay: o.b3Zaman ? `${o.b3Zaman} ek tur kaldı` : 'son ek turun' }); }
    else if (b.dataset.b3 === 'otto') {
      const e = koE(o, OTTO); if (!e || !ekoIzin(c, 'e', 'kurtulma')) return; ekoHarca(c, 'e', 'Danstan kurtulma'); const z = krKartEtki(c.ch, s, { yet: 'WIS', buyu: OTTO }), d = ozD20(s.kurtarma.WIS + yorgunCeza(c.ch), zarModuBirlestir(OZ.mod, z), 'kurtarma'), tamam = !z.oto && d.toplam >= e.krKz;
      if (tamam) { etkiSil(c.ch, OTTO); o.durumlar = (o.durumlar || []).filter(x => x !== 'Büyülenmiş' || !SURUM24.k24); if (b2Acik()) esGonder(ES.conn, { t: 'etkiVer', tur: 'b3Otto', toplam: d.toplam, hedef: [] }); }
      ozEkle({ ad: '💃 Danstan kurtulma', toplam: d.toplam, detay: esc(`${d.detay} BİL kurtarması, KZ ${e.krKz} → ${tamam ? 'kurtuldun' : 'dans sürüyor'}`) });
    }
    c.kaydet(); c.yenile(); ozPanel();
  }, true);
  /* Time Stop: başkasını etkileyince biter; Wind Walk: saldırı ve büyü yok */
  { const _oe = ozEkle; ozEkle = function (g) { const c = tpBaglam(), o = c && koOyun(c.ch); if (o && o.b3Zaman > 0 && g && Array.isArray(g.hedef) && g.hedef.some(a => a !== (c.ch.ad || 'Ben'))) { delete o.b3Zaman; g.detay = `${g.detay || ''}<br><small>⏳ Time Stop bitti: başkasını etkiledin.</small>`; } return _oe.apply(this, arguments); }; }
  { const _oa = ozAt; ozAt = function (el) { const c = tpBaglam(); if (c && el && el.dataset && el.dataset.rTur === 'saldiri' && etkiVar(c.ch, B3_RUZGAR)) { ekoUyar('☁ Bulut biçimindesin: yalnız Atılma ya da biçimine dönme eylemi yapabilirsin.'); return undefined; } return _oa.apply(this, arguments); }; }
  /* birden çok parçalı alan: Meteor Swarm dört küre */
  { const _as = alanSor; alanSor = function (c, ad, devam) {
    if (ad !== 'Meteor Swarm' || OZ._alanGec) return _as.apply(this, arguments); let n = 0; const H = new Set(), K = new Map();
    const topla = () => {
      n++; OZ.hedefler.forEach(a => H.add(a)); ((OZ._alanSon || {}).hucreler || []).forEach(z => K.set(z.join(), z));
      if (n < 4 && confirm(`${n}. küre yerleşti. Sıradakini yerleştir (en çok dört)?\n\nİptal: bu kadar yeter.`)) { const bd = OZ._alanBedel, ek = OZ._alanEk; setTimeout(() => { OZ._alanGec = false; if (_as.call(this, c, ad, topla)) { OZ._alanBedel = bd; OZ._alanEk = ek; } }, 80); return; }
      OZ.hedefler = [...H].slice(0, 30); if (OZ._alanSon) OZ._alanSon.hucreler = [...K.values()]; devam();
    }; return _as.call(this, c, ad, topla);
  }; }
}
KO_DOST.push(B3_ETER, 'Glibness', B3_RUZGAR, 'Animal Shapes', 'Shapechange', 'Time Stop', 'Simulacrum', 'Magic Jar');
/* on bitişik küp tek kare şablona sığmaz: hedefler elle seçilir */
{ const _ab = alanBilgi; alanBilgi = function (ad) { return ad === 'Fire Storm' ? null : _ab.apply(this, arguments); }; }
/* 5.5 Conjure Celestial: sütuna giren ya da turunu orada bitiren düşman */
ALAN_HASAR['Conjure Celestial'] = { zaman: 'son', yet: 'DEX', mod: 'yari', secici: true };

/* ======================= kalıcı etkiler ======================= */
Object.assign(BUYU_ETKI, {
  /* 7. seviye yalnız kendin; 8. seviyeden sonra seviye başına üç kişi */
  [B3_ETER]: { get kendi() { return b3EterSv() < 8; }, get hedef() { return b3EterSv() < 8 ? 1 : 3 * (b3EterSv() - 7); }, yazi: () => 'Eterik Düzlem\'de: maddi düzlemdekileri etkileyemez, onlardan etkilenmez; uçar gibi hareket eder' },
  'Glibness': { kendi: true, hedef: 1, yazi: () => 'KAR kontrollerinde zar 15\'ten azsa 15 sayılır; yalanı büyüyle anlaşılmaz' },
  [B3_RUZGAR]: { hedef: 11, ucma: () => 300, yazi: () => `bulut biçimi: 300 ft uçar, ${SURUM24.k24 ? '' : 'büyüsüz '}ezme, delme ve kesme hasarına dirençli; yalnız Atılma ya da dönme eylemi`, is: 'dön', isNot: 'Eylemle dönmeye başlar: 1 dakika sürer, bu sırada hiçbir şey yapamazsın' },
});
function b3EterSv() { return KR_DM ? (B3_YAP && B3_YAP.ad === B3_ETER ? B3_YAP.sv : 9) : OZ._yanSv && OZ._yanSv.ad === B3_ETER ? +OZ._yanSv.sv || 7 : 7; }
DS_IS[B3_RUZGAR] = (c, e) => {
  if (!ekoIzin(c, 'e', B3_RUZGAR)) return; const o = c.ch.oyun, d = SURUM24.k24 ? 'Sersemlemiş' : 'Etkisiz', sav = typeof ES !== 'undefined' && ES.ini && (ES.ini.liste || []).length; ekoHarca(c, 'e', B3_RUZGAR); etkiSil(c.ch, B3_RUZGAR);
  if (sav && !(o.durumlar || []).includes(d)) { o.durumlar = (o.durumlar || []).concat(d); o.b3Don = 10; } ykBitir(c, { ad: `☁ ${B3_RUZGAR}: dönüyorsun`, toplam: '10 tur', detay: esc(`1 dakika sürer, bu sırada ${d}${sav ? '; 10 turun sonunda kendiliğinden kalkar' : ''}`) });
};
if (!KR_DM) { const _es = ekoSifirla; ekoSifirla = function (c, yeni) { const r = _es.apply(this, arguments), o = c && yeni && c.ch.oyun; if (o && o.b3Don && --o.b3Don <= 0) { delete o.b3Don; const d = SURUM24.k24 ? 'Sersemlemiş' : 'Etkisiz'; o.durumlar = (o.durumlar || []).filter(z => z !== d); setTimeout(() => { c.kaydet(); c.yenile(); }, 0); } return r; }; }
{ const _be = krBuyuEngel; krBuyuEngel = function (c, ad) {
  if (etkiVar(c.ch, B3_RUZGAR)) return 'Bulut biçimindeyken büyü yapamazsın.'; const o = koOyun(c.ch), f = o.form; if (f && ['Animal Shapes', 'True Polymorph'].includes(f.buyu)) return `${f.yad} biçimindeyken büyü yapamazsın.`;
  if (!f || f.buyu !== 'Shapechange') return _be.apply(this, arguments);
  o.form = null; try { return _be.apply(this, arguments); } finally { o.form = f; } // Shapechange büyü yapmayı korur
}; }
/* Etherealness: gorus.js'teki "Başka düzlemde" durumu; o.b3D bu dosyanın eklediği */
{ const _eo = etkiOrtak; etkiOrtak = function (o) {
  const r = _eo.apply(this, arguments), var_ = !!koE(o, B3_ETER), D = Array.isArray(o.durumlar) ? o.durumlar : [];
  if (var_ && !D.includes(GV_DUZLEM)) { o.durumlar = D.concat(GV_DUZLEM); o.b3D = 1; } else if (!var_ && o.b3D) { delete o.b3D; if (!(o.gvD || []).includes(GV_DUZLEM)) o.durumlar = D.filter(d => d !== GV_DUZLEM); } return r;
}; }
{ const _h = hesapla; hesapla = function (ch) { const o = ch && ch.oyun; if (o && o.b3D && !koE(o, B3_ETER)) etkiOrtak(o, K24(ch)); return _h.apply(this, arguments); }; }
if (KR_DM) { const _yi = etkiYaratikIsle; etkiYaratikIsle = function (x) { if (x && x.b3D && !koE(x, B3_ETER)) etkiOrtak(x, SURUM24.k24); return _yi.apply(this, arguments); }; }
{ const _eb = etkiBagisik; etkiBagisik = function (h, d) { return _eb.apply(this, arguments) || (d === 'Yerde' && SURUM24.k24 && koE(etkiSahip(h), B3_RUZGAR) ? B3_RUZGAR : ''); }; }
{ const _dd = dsDirencler; dsDirencler = function (h) { const L = _dd.apply(this, arguments); if (h && h.x && koE(etkiSahip(h), B3_RUZGAR)) L.push(Object.assign({ t: HT_FIZ, ad: B3_RUZGAR }, SURUM24.k24 ? null : { buyusuz: true })); return L; }; }
/* Glibness: KAR kontrolünde zar en az 15 */
{ const _as = krAltSinir; krAltSinir = function (ch, s, B, d) {
  const r = _as.apply(this, arguments), y = B && B.tur === 'kontrol' ? (BECERILER[B.k] || {}).y || B.y : ''; if (y !== 'CHA' || !etkiVar(ch, 'Glibness')) return r;
  const nat = /yerine 10/.test(d.detay) ? 10 : d.nat; if (nat < 15) { r.toplam += 15 - nat; r.detay += ` · Glibness: ${d.nat} yerine 15`; } return r;
}; }
/* Glibness, 2014 Counterspell kontrolünde de geçer (KAR ile büyü yapıyorsa) */
function b3KarsiGlib(ch, s, yet, d) { if (yet === 'CHA' && etkiVar(ch, 'Glibness') && d.nat < 15) { d.toplam += 15 - d.nat; d.detay += ` · Glibness: ${d.nat} yerine 15`; } }
/* Dominate: savaştığı hedef avantajlı atar */
let B3_HASAR = false;
const B3_HUKUM = /^Dominate (Person|Beast|Monster)$/;
{ const _ia = krIrkAv; krIrkAv = function (ch, s, v) { const r = _ia.apply(this, arguments); if (r || !B3_HUKUM.test(v.buyu || '') || B3_HASAR) return r; const L = KR_DM ? dm.ini.liste : ((typeof ES !== 'undefined' && ES.ini) || {}).liste || []; return L.length ? 'savaşıyorsunuz' : r; }; }
HASAR_SON['Dominate Monster'] = { kim: 'herkes', ne: 'tekrar' }; // Person ve Beast: kural_buyu2.js
YAN_KURMOD.push((ie, yet, K, av, dez) => {
  if (B3_HUKUM.test(K.buyu) && !B3_HASAR && dm.ini.liste.includes(ie) && !av.includes('savaşıyor')) av.push('savaşıyor');
  if (!SURUM24.k24 && /^(Sunbeam|Sunburst)$/.test(K.buyu) && /ölümsüz|balçık/i.test((yaratikBul(ie.yad) || {}).tur || '')) dez.push('ölümsüz ya da balçık');
});

/* ======================= Heal ve benzerleri ======================= */
const B3_ZIHIN = ['Feeblemind', 'Befuddlement'];
const b3HealD = () => (SURUM24.k24 ? ['Kör', 'Sağır', 'Zehirlenmiş'] : ['Kör', 'Sağır']);

/* ======================= kurtaramayana işlenenler (DM) ======================= */
/* B3_ETKI[büyü] = (h, v) => etki yazıldı mı ; v: { kz, esId, kim, sv, n } */
const B3_ETKI = {};
if (KR_DM) {
  const yaz = (kim, ne, detay, toplam) => kayitEkle({ kim, ne, detay: detay || '', toplam: toplam ?? '✨', oyuncu: true });
  const adi = z => { const k = z && z.kid && kBul(z.kid); return k ? k.ch.ad : (z || {}).ad; };
  const satirIe = h => dm.ini.liste.find(z => (h.k ? z.kid === h.k.id : z === h.x));
  const durumlari = h => (h.k ? kDurum(h.k).durumlar : h.x.durumlar) || [];
  const turu = h => String((h.x && h.x.yad && (yaratikBul(h.x.yad) || {}).tur) || '');
  /* durum yaz: n verilirse büyücünün n. sıradaki turunun başında kalkar */
  function b3Ver(h, D, buyu, v) {
    const L = D.filter(d => { const b = etkiBagisik(h, d); if (b) yaz(h.ad, `🛡 ${buyu}: ${d} olmadı`, b, '🛡'); return !b; }); if (!L.length) return false; const kons = !!(v.kons && (BUYU_BUL[buyu] || {}).kons), ie = satirIe(h);
    if (h.x) buyuDurumVer(h.x, L, { buyu, esId: v.esId, kim: v.kim, yet: v.yet || '', kz: v.kz || 0, tekrar: !!v.tekrar, kons }); else { L.forEach(d => hedefDurum(h, d, true)); if (ie) ie.oyTekrar = (ie.oyTekrar || []).filter(z => z.buyu !== buyu).concat([{ buyu, yet: v.yet || '', kz: v.kz || 0, durumlar: L, kim: v.kim, tekrar: !!v.tekrar, kons }]); }
    if (v.n) L.forEach(d => sureYaz(h, d, buyu, v.kim, typeof v.n === 'object' ? v.n[d] : v.n)); ES.cizBekle = true; return true;
  }
  const sureYaz = (h, d, buyu, kim, n) => { const ie = satirIe(h); if (!ie || !n) return; const by = dm.ini.liste.find(z => adi(z) === kim || z.ad === kim) || ie; ie.krBit = (ie.krBit || []).filter(z => !(z.d === d && z.buyu === buyu)).concat([{ d, buyu, tip: 'bas', ad: by.ad, n }]); };
  window.b3DurumVer = b3Ver;
  const oldur = (h, ne, detay) => { if (h.k) { const o = koOyun(h.k.ch); h.k.ch.oyun = o; o.form = null; o.hp = 0; o.olumB = 0; o.olumF = 3; bilincsizEsitle(o); hesaplaK(h.k); } else h.x.hp = 0; yaz(h.ad, ne, detay, '☠'); ES.cizBekle = true; };
  const konsBoz = (h, neden) => { const ad = h.k ? koOyun(h.k.ch).kons : h.x.kons; if (!ad) return false; b2KonsBitir(h.k ? h.k.ch.esId : 'dm', h.ad, ad); yaz(h.ad, `🧠 ${ad}: konsantrasyon bozuldu`, neden, '✗'); return true; };
  /* Heal, Regenerate */
  const kaldir = (h, D, E, kim, ad) => {
    const g = D.filter(d => durumlari(h).includes(d)); g.forEach(d => hedefDurum(h, d, false)); if (h.x) h.x.buyuDurum = (h.x.buyuDurum || []).filter(z => !g.includes(z.d)); const ie = satirIe(h); if (ie && ie.oyTekrar) { ie.oyTekrar.forEach(z => { z.durumlar = z.durumlar.filter(d => !g.includes(d)); }); ie.oyTekrar = ie.oyTekrar.filter(z => z.durumlar.length); }
    const o = etkiSahip(h), z = (o.etkiler || []).filter(e => E.includes(e.ad)); if (z.length) { o.etkiler = o.etkiler.filter(e => !z.includes(e)); g.push(...z.map(e => e.ad)); } if (h.k) hesaplaK(h.k); else etkiYaratikIsle(h.x); if (g.length) yaz(kim, `💚 ${ad} → ${h.ad}: ${g.join(', ')} kalktı`, '', '✓'); ES.cizBekle = true;
  };
  const cansiz = h => !SURUM24.k24 && /ölümsüz|yapı/i.test(turu(h));
  const yenilen = (h, kim, esId) => yanKur(h, 'Regenerate', { kim, esId, ek: { kalanTur: 600 } });
  { const _ii = krIyiles; krIyiles = function (L, ad, havuz, temizle, kim) { const S = ['Power Word Heal', 'Mass Heal'].includes(ad) ? L.filter(h => { if (!cansiz(h)) return true; yaz(h.ad, `${ad}: etkisiz`, 'ölümsüz ve yapılara işlemez', '—'); return false; }) : L; return _ii.call(this, S, ad, havuz, temizle, kim); }; }
  { const _ev = tpDmEtkiVer; tpDmEtkiVer = function (b, m) {
    const k = esDmKarakter(b.esId), ad = String(m.ad || ''), hd = () => hedefAdla(String((Array.isArray(m.hedef) ? m.hedef : [])[0] || ''));
    if (m.tur === 'iyiles' && /^💚 (Heal|Regenerate)$/.test(ad) && k) { const h = hd(), hl = ad === '💚 Heal'; if (!h) return undefined; if (hl && cansiz(h)) { yaz(h.ad, 'Heal: etkisiz', 'ölümsüz ve yapılara işlemez', '—'); return undefined; } const r = _ev.apply(this, arguments); if (hl) kaldir(h, b3HealD(), B3_ZIHIN, k.ch.ad, 'Heal'); else yenilen(h, k.ch.ad, b.esId); return r; }
    if (m.tur === 'b3Heal') { if (k) kaldir({ k, ad: k.ch.ad }, b3HealD(), B3_ZIHIN, k.ch.ad, 'Heal'); return undefined; }
    if (m.tur === 'b3Otto') { const e = k && koE(koOyun(k.ch), OTTO); if (e && e.krKz && Math.floor(+m.toplam) >= e.krKz) ottoBitir({ k, ad: k.ch.ad }, `BİL kurtarması ${Math.floor(+m.toplam)} (KZ ${e.krKz})`); return undefined; }
    if (m.tur === 'b3Bicim') { b3BicimMesaj(b, m, k); return undefined; }
    return _ev.apply(this, arguments);
  }; }
  /* tur başı: Regenerate */
  { const _il = iniIlerle; iniIlerle = function () {
    const eski = dm.ini.liste[dm.ini.sira], son = dm.ini.liste[(dm.ini.sira + 1) % Math.max(1, dm.ini.liste.length)];
    /* Flesh to Stone: konsantrasyon süresi dolarsa taşlaşma kalıcı */
    if (son) dm.ini.liste.forEach(x => { const Z = (x.buyuDurum || []).filter(z => z.buyu === B3_TAS && z.d === 'Taşlaşmış' && z.kalanTur != null && z.kalanTur <= 1 && z.kim === adi(son)); if (Z.length) { x.buyuDurum = x.buyuDurum.filter(z => !Z.includes(z)); yaz(x.ad, '🗿 Taşlaşma kalıcı oldu', 'konsantrasyon süresinin sonuna dek sürdü', '🗿'); } });
    (eski && !eski.kid && eski.b3 || []).forEach(e => { e.n = (e.n || 0) + 1; if (!e.kons) e.kalan--; });
    const r = _il.apply(this, arguments);
    try {
      const x = dm.ini.liste[dm.ini.sira], k = x && x.kid && kBul(x.kid), h = x && (k ? { k, ad: k.ch.ad } : { x, ad: x.ad }), o = h && etkiSahip(h);
      if (o && koE(o, 'Regenerate') && !(o.olumF >= 3)) { const hp = tpDmHedefHP(h), mx = k ? hesaplaK(k).hp : x.maxhp; if (hp < mx) { hedefIyiles(h, 1); if (k) { bilincsizEsitle(o); hesaplaK(k); } yaz(h.ad, '🌿 Regenerate: +1 CP', '', '+1'); ES.cizBekle = true; } }
      if (x) morBak(x);
    } catch (e) { console.warn(e); } return r;
  }; }

  { const _ky = krYapabilir; krYapabilir = function (ie) { if (ie && !ie.kid && koE(ie, B3_RUZGAR) && !confirm(`${ie.ad} bulut biçiminde: saldıramaz ve büyü yapamaz.\n\nYine de yapsın mı?`)) return false; return _ky.apply(this, arguments); }; }

  /* ---- başaramayana ek etkiler */
  Object.assign(B3_ETKI, {
    /* şu anki CP'ye göre: 20 ölür; 30, 40, 50 */
    'Divine Word': (h, v) => {
      const hp = tpDmHedefHP(h); if (hp <= 20) { oldur(h, '☠ Divine Word: öldü', `CP ${hp} ≤ 20`); return true; }
      const D = hp <= 30 ? ['Kör', 'Sağır', 'Sersemlemiş'] : hp <= 40 ? ['Kör', 'Sağır'] : hp <= 50 ? ['Sağır'] : [], n = hp <= 30 ? 600 : hp <= 40 ? 100 : 10; if (D.length) b3Ver(h, D, 'Divine Word', Object.assign({}, v, { n, yet: '' }));
      yaz(h.ad, `Divine Word: ${D.length ? D.join(', ') : 'CP\'si 50\'den fazla, durum yok'}`, `${D.length ? `CP ${hp} · ${n === 600 ? '1 saat' : n === 100 ? '10 dakika' : '1 dakika'}` : `CP ${hp}`}${/göksel|elemental|peri|fey|iblis/i.test(turu(h)) ? ' · kendi düzlemine sürülür, 24 saat dönemez (Wish dışında)' : ''}`, D.length ? '💫' : '—'); return D.length > 0;
    },
    'Harm': (h, v) => { const z = HARM.get(h.ad); HARM.delete(h.ad); if (z && z.mk && Date.now() - z.t < 4000) harmDus(h, z.mk); else HARM.set(h.ad, { bekle: true, t: Date.now() }); return false; },
    'Eyebite': (h, v) => {
      if (v.n === 3 && !SURUM24.k24) return krEtkiVer(h, 'Eyebite', v.esId, v.kim, { krYet: 'WIS', krKz: v.kz }, true); // her turunun sonunda yeniden dener
      return b3Ver(h, [v.n === 1 ? 'Bilinçsiz' : v.n === 2 ? 'Korkmuş' : 'Zehirlenmiş'], 'Eyebite', Object.assign({}, v, { kons: true, n: 0 }));
    },
    'Imprisonment': (h, v) => { if (v.n === 2 || v.n === 5) b3Ver(h, [v.n === 2 ? 'Kısıtlanmış' : 'Bilinçsiz'], 'Imprisonment', Object.assign({}, v, { n: 0 })); return yanKur(h, 'Imprisonment', { kim: v.kim, esId: v.esId, n: v.n }); },
    'Earthquake': h => (SURUM24.k24 ? konsBoz(h, 'deprem') : false),
    'Earthquake: konsantrasyon': h => konsBoz(h, 'deprem'),
    [B3_CIVIT]: (h, v) => b3Ver(h, ['Kısıtlanmış'], B3_CIVIT, Object.assign({}, v, { yet: 'CON', tekrar: true, n: 0 })),
    [B3_MOR]: (h, v) => { const ie = satirIe(h); if (!b3Ver(h, ['Kör'], B3_MOR, Object.assign({}, v, { n: 0 }))) return false; if (ie) ie.b3Mor = { kim: v.kim, kz: v.kz }; return true; },
    'Plane Shift': (h, v) => { yaz(h.ad, '🌀 Plane Shift: başka düzleme gitti', 'yerini DM belirler; listeden çıkarın', '🌀'); return true; },
  });
  [false, true].forEach(k => B3_GLIF(k).forEach(([a, , d, n]) => { const buyu = `Symbol: ${a}`; if (d) B3_ETKI[buyu] = h => { sureYaz(h, d, buyu, h.ad, n); if (h.x || !satirIe(h)) return false; const ie = satirIe(h); if (durumlari(h).includes(d) && !(ie.oyTekrar || []).some(z => z.buyu === buyu)) ie.oyTekrar = (ie.oyTekrar || []).concat([{ buyu, yet: '', kz: 0, durumlar: [d], kim: '', tekrar: false, kons: false }]); return false; }; else if (YAN[buyu]) B3_ETKI[buyu] = (h, v) => yanKur(h, buyu, { kim: v.kim, esId: v.esId, ek: { kalanTur: 10 } }); }));
  Object.keys(B3_ETKI).forEach(ad => { if (!KR_TEKRAR[ad]) KR_TEKRAR[ad] = { b3: true }; });
  { const _kt = krTekrarEtki; krTekrarEtki = function (h, ad, kz, esId, kim, sv) {
    const f = Object.prototype.hasOwnProperty.call(B3_ETKI, ad) ? B3_ETKI[ad] : null; if (!f) return _kt.apply(this, arguments); if (!h) return false; const B = ES._kurBaglam || {};
    return !!f(h, { kz: Math.max(1, Math.min(40, +kz || 13)), esId, kim, sv: +sv || 0, n: esId === 'dm' ? KO_SECIM[ad] || 1 : Math.max(1, +B.n || 1) });
  }; }
  { const _be = krBasariEtki; krBasariEtki = function (h, ad, esId, kim) {
    const r = _be.apply(this, arguments); if (!h) return r; if (ad === B3_TAS && SURUM24.k24 && !/yapı/i.test(turu(h)) && yanKur(h, B3_TAS, { kim, esId })) yaz(h.ad, `⛓ ${B3_TAS}: hızı 0`, 'kurtardı; büyücünün sıradaki turunun başına dek', '⛓');
    if (ad === 'Harm') { const z = HARM.get(h.ad); if (z && z.mk && Date.now() - z.t < 4000) HARM.delete(h.ad); else HARM.set(h.ad, { gec: true, t: Date.now() }); } if (ad === 'Eyebite') yaz(h.ad, '👁 Eyebite: kurtuldu', 'bu yapılışından bir daha etkilenmez', '✓'); return r;
  }; }
  { const _ck = canavarKurtarma; canavarKurtarma = function (ie) { const r = _ck.apply(this, arguments); if (!r.basari && (YAN_KB || {}).buyu === B3_TAS && /yapı/i.test(turu({ x: ie }))) { r.basari = true; r.detay += ' · yapı: etkilenmez'; } return r; }; }

  /* ---- hasarla ilgili: Harm, Disintegrate, uyku, Conjure Fey korkusu */
  const HARM = new Map();
  const harmDus = (h, mk) => { azamiDus(h, mk); if (h.k && !SURUM24.k24) { const o = koOyun(h.k.ch); o.b3Harm = (+o.b3Harm || 0) + mk; } yaz(h.ad, `▼ Harm: en yüksek CP −${mk}`, SURUM24.k24 ? 'uzun dinlenmede döner' : '1 saat (kısa dinlenmede döner)', '−' + mk); };
  const B3_UYKU = ['Eyebite', 'Symbol: Uyku'];
  { const _hv = hasarVer; hasarVer = function (h, mk, b) {
    const ad = (b && b.buyuAd) || (B3_YAP && b && b.buyu ? B3_YAP.ad : ''); if (!h || !(h.k || h.x) || !(mk > 0)) return _hv.apply(this, arguments);
    if (ad === 'Harm' && !SURUM24.k24) { const g = h.k ? parseInt(koOyun(h.k.ch).gecici) || 0 : 0, hp = tpDmHedefHP(h), f = h.k ? (koOyun(h.k.ch).form || {}).hp || 0 : 0; if (Number.isFinite(hp) && mk > hp - 1 + g + f) mk = Math.max(0, hp - 1 + g + f); }
    const once = B3_HASAR; B3_HASAR = true; let r; try { r = _hv.call(this, h, mk, b); } finally { B3_HASAR = once; } if (!r || !(r.mk > 0)) return r;
    if (ad === 'Harm') { const z = HARM.get(h.ad); HARM.delete(h.ad); if (z && z.bekle && Date.now() - z.t < 300000) harmDus(h, r.mk); else if (!(z && z.gec && Date.now() - z.t < 300000)) HARM.set(h.ad, { mk: r.mk, t: Date.now() }); }
    if (ad === 'Disintegrate' && tpDmHedefHP(h) <= 0) oldur(h, '☠ Disintegrate: toza dönüştü', 'yalnız True Resurrection ya da Wish geri getirir');
    if (ad === 'Conjure Fey' && SURUM24.k24 && tpDmHedefHP(h) > 0) { const v = { esId: 'dm', kim: b.kim || '', yet: '', n: 1 }; b3Ver(h, ['Korkmuş'], 'Conjure Fey', v); }
    B3_UYKU.forEach(u => { if (h.x) { const L = (h.x.buyuDurum || []).filter(z => z.buyu === u && z.d === 'Bilinçsiz'); if (L.length) buyuDurumKaldir(h.x, L, 'hasar aldı, uyandı'); } else { const ie = satirIe(h); if (ie && (ie.oyTekrar || []).some(z => z.buyu === u && z.durumlar.includes('Bilinçsiz')) && tpDmHedefHP(h) > 0) { krDurumBitir(h, u); yaz(h.ad, 'Uyandı', `${u}: hasar aldı`, '✓'); } } });
    return r;
  }; }

  /* ======================= üç başarı / üç başarısızlık ======================= */
  /* B3_UC[büyü] = { d: sayılan durum, son: üç başarısızlıkta gelen durum, yet, kayip: kayıt yazısı } */
  const B3_UC = window.B3_UC = {
    [B3_TAS]: { d: 'Kısıtlanmış', son: 'Taşlaşmış', kayip: 'taşa döndü' }, [B3_CIVIT]: { d: 'Kısıtlanmış', son: 'Taşlaşmış', yet: 'CON', kayip: 'taşa döndü (Greater Restoration gibi bir büyüyle döner)' },
  };
  const say = (z, basari) => { const u = z.uc = z.uc || { b: 0, f: 0 }; if (basari) u.b++; else u.f++; return u.b >= 3 ? 'kurtuldu' : u.f >= 3 ? 'kayip' : ''; };
  const ucYaz = (ad, z, son, detay) => yaz(ad, `${z.buyu}: ${z.uc.b}/3 başarı, ${z.uc.f}/3 başarısızlık${son === 'kurtuldu' ? ' → kurtuldu' : son ? ` → ${B3_UC[z.buyu].kayip}` : ''}`, detay, son === 'kurtuldu' ? '✓' : son ? '🗿' : `${z.uc.b}-${z.uc.f}`);
  { const _ts = buyuDurumTurSonu; buyuDurumTurSonu = function (ie) {
    const L = ((ie && ie.buyuDurum) || []).filter(z => z.tekrar && B3_UC[z.buyu]); L.forEach(z => { z.tekrar = false; }); let r; try { r = _ts.apply(this, arguments); } finally { L.forEach(z => { z.tekrar = true; }); }
    L.filter(z => (ie.buyuDurum || []).includes(z)).forEach(z => {
      const T = B3_UC[z.buyu], c = canavarKurtarma(ie, T.yet || z.yet, z.kz, true, [z.d]), son = say(z, c.basari); ucYaz(ie.ad, z, son, `tur sonu ${YETENEK_KISA[T.yet || z.yet]} ${c.detay}${c.oto ? '' : ' = ' + c.toplam} (KZ ${z.kz})`);
      if (son === 'kurtuldu') buyuDurumKaldir(ie, [z], `${z.buyu} etkisinden kurtuldu`); else if (son) { z.tekrar = false; if (T.son) { const k = Object.assign({}, z); delete k.d; delete k.t; delete k.uc; buyuDurumKaldir(ie, [z], T.kayip); buyuDurumVer(ie, [T.son], Object.assign(k, { tekrar: false })); } }
    }); return r;
  }; }
  { const _ot = tpOyTekrarIsle; tpOyTekrarIsle = function (P, h, basari) {
    const T = P && P.oyTekrar && B3_UC[P.oyTekrar.buyu], ie = T && h && h.k && satirIe(h), z = ie && (ie.oyTekrar || []).find(q => q.buyu === P.oyTekrar.buyu); if (!z) return _ot.apply(this, arguments);
    const son = say(z, basari); ucYaz(h.ad, z, son, ''); if (son === 'kurtuldu') return _ot.apply(this, arguments); if (son) { z.tekrar = false; if (T.son) { hedefDurum(h, T.d, false); hedefDurum(h, T.son, true); z.durumlar = [T.son]; } } return undefined;
  }; }
  /* bağlı olmayan oyuncu: sayaç için zarı site atar */
  { const _il = iniIlerle; iniIlerle = function () {
    const ie = dm.ini.liste[dm.ini.sira], k = ie && ie.kid && kBul(ie.kid), L = k && !tpBaglanti(k) ? (ie.oyTekrar || []).filter(z => z.tekrar && B3_UC[z.buyu]) : []; L.forEach(z => { z.tekrar = false; });
    try { return _il.apply(this, arguments); } finally { L.forEach(z => { z.tekrar = true; const h = { k, ad: k.ch.ad }, r = krDmKurtarma(k, B3_UC[z.buyu].yet || z.yet, z.kz, { buyu: z.buyu, durumlar: z.durumlar }); tpOyTekrarIsle({ oyTekrar: z }, h, r.basari, []); }); }
  }; }
  /* mor ışın: büyücünün tur başında BİL */
  const morBak = x => dm.ini.liste.forEach(ie => {
    const z = ie.b3Mor; if (!z || (z.kim !== adi(x) && z.kim !== x.ad)) return; delete ie.b3Mor; const k = ie.kid && kBul(ie.kid), h = k ? { k, ad: k.ch.ad } : { x: ie, ad: ie.ad }; if (!durumlari(h).includes('Kör')) return;
    const r = k ? krDmKurtarma(k, 'WIS', z.kz, { buyu: 'Prismatic Spray' }) : canavarKurtarma(ie, 'WIS', z.kz, true); krDurumBitir(h, B3_MOR); yaz(h.ad, `🌈 Mor ışın: BİL kurtarması → ${r.basari ? 'kurtuldu' : 'başka düzleme gitti'}`, `${r.detay}${r.oto ? '' : ' = ' + r.toplam} (KZ ${z.kz})${r.basari ? ' · körlük bitti' : ' · listeden çıkarın, yerini siz belirleyin'}`, r.basari ? '✓' : '🌀'); ES.cizBekle = true;
  });

  /* ======================= Otto: eylemle kurtulma ======================= */
  const ottoBitir = (h, detay) => { const o = etkiSahip(h); o.etkiler = (o.etkiler || []).filter(e => e.ad !== OTTO); krDurumBitir(h, OTTO); if (h.k) hesaplaK(h.k); else etkiYaratikIsle(h.x); yaz(h.ad, '💃 Danstan kurtuldu', detay, '✓'); ES.cizBekle = true; };
  { const _eu = krEsikUygula; krEsikUygula = function (ad, sv, L, v) { const r = _eu.apply(this, arguments); if (ad === OTTO) L.slice(0, 1).forEach(h => { const e = koE(etkiSahip(h), OTTO); if (e) e.krKz = v.kz; }); return r; }; }

  /* ======================= DM: sıradaki yaratığın süren büyüleri ======================= */
  const hedefler = ad => { const B = dm.ini.spB || {}; if ((B.alan || []).length && B.alanAd === ad) return B.alan.map(hedefAdla).filter(Boolean); if (B.hepsi) return dm.karakterler.filter(k => tpBaglanti(k)).map(k => ({ k, ad: k.ch.ad })); const hv = (document.getElementById('sp-hedef') || {}).value || '', h = hv ? hedefCoz(hv) : null; if (hv) dm.ini.sonHedef = hv; return h ? [h] : []; };
  /* kurtarmalı etki: v { kim, ad (kayıt), buyu, sv, yet, kz, zar, yari, durumlar, tekrar, kons } */
  function b3Uygula(L, v) {
    const r = v.zar ? tpZarAt(v.zar, false) : null, D = v.durumlar || [], parca = r ? r.parca || [[r.toplam, r.tip]] : [];
    gvSuz(L, v.kim, BUYU_BUL[v.buyu] ? v.buyu : '').forEach(h => {
      if (v.yet && tpTehdit(h, { kim: v.kim, ne: v.ad, buyu: v.buyu, seviye: v.sv, tur: 'kurtarma', yet: v.yet, kz: v.kz, hasar: r ? r.toplam : 0, hasarDetay: r ? r.detay : '', tip: r ? r.tip : '', parca: r ? parca : null, durumlar: D, yari: !!v.yari })) return;
      const kb = YAN_KB; YAN_KB = { buyu: v.buyu, kim: v.kim }; try {
        const c = !v.yet ? { basari: false, detay: '', toplam: '' } : h.k ? krDmKurtarma(h.k, v.yet, v.kz, { buyu: v.buyu, durumlar: D }) : canavarKurtarma(h.x, v.yet, v.kz, true, D), mk = r ? (c.basari ? (v.yari && !dsHalka(h) ? Math.floor(r.toplam / 2) : 0) : r.toplam) : 0;
        const dv = mk ? hasarVer(h, mk, { parca, buyu: true, buyuAd: v.buyuAd || v.buyu, kim: v.kim }) : null; let ver = [];
        if (!c.basari && D.length) { if (h.x) ver = buyuDurumVer(h.x, D.filter(d => !etkiBagisik(h, d)), { buyu: v.buyu, esId: 'dm', kim: v.kim, yet: v.yet || '', kz: v.kz, tekrar: !!v.tekrar, kons: !!v.kons }); else { ver = D.filter(d => !etkiBagisik(h, d)); ver.forEach(d => hedefDurum(h, d, true)); } }
        if (v.yet) { if (!c.basari) { if (krTekrarEtki(h, v.buyu, v.kz, 'dm', v.kim, v.sv)) ver.push('etkilendi'); } else krBasariEtki(h, v.buyu, 'dm', v.kim); }
        yaz(h.ad, `${v.ad}: ${[v.yet ? `${tpYet(v.yet)} kurtarması (KZ ${v.kz}) → ${c.basari ? 'kurtardı' : 'kurtaramadı'}` : '', dv ? `${dv.mk} hasar` : '', ...ver].filter(Boolean).join(' · ')}`, `${c.detay}${r ? `${c.detay ? ' · ' : ''}${r.detay}${dv ? `${dv.not} · kalan CP ${dv.kalan ?? '?'}` : ''}` : ''}`, v.yet ? c.toplam : dv ? dv.mk : '✨');
      } finally { YAN_KB = kb; }
    }); ES.cizBekle = true;
  }
  const saldir = (x, e, L, zar) => L.forEach(h => {
    h.zs = h.k ? hesaplaK(h.k).zs : h.x.zs; const kim = x.ad;
    if (tpTehdit(h, { kim, ne: e.ad, buyu: e.ad, seviye: e.sv, zar, durumlar: [], tur: 'saldiri', atak: e.atak, hasar: 0, saldiranDurum: x.durumlar || [] })) return;
    const de = dmBuyuMod(kim, x.durumlar || [], h, e.ad), t0 = d20At(e.atak, kim, `✨ ${e.ad} → ${h.ad}${de.neden ? ` [${de.neden}]` : ''}`, zarModuBirlestir(dm.zarModu, de)), s = dm.kayit[0], top = t0 + tpSatirEk(x, s, 'saldiri', h), is = s.nat === 20 || (s.nat !== 1 && top >= (parseInt(h.zs) || 0)), kr = is && (s.nat === 20 || !!de.kritik); s.ne += ` · ZS ${h.zs} → ${is ? (kr ? 'KRİTİK' : 'İSABET') : 'ISKA'}`;
    if (is) { const z = tpZarAt(zar, kr), dv = hasarVer(h, z.toplam, { parca: z.parca, buyu: true, buyuAd: e.ad, kim }); yaz(kim, `✨ ${e.ad} → ${h.ad}: ${dv.mk} hasar`, `${z.detay}${dv.not} · kalan CP ${dv.kalan ?? '?'}`, dv.mk); }
  });
  /* ışın rengi: krRenk'in DM karşılığı */
  const renkVer = (x, ad, sv, kz, i, L) => { const [renk, tur] = KR_RENK[i], kim = x ? x.ad : 'DM', o = { kim, ad: `🌈 ${ad}: ${renk}`, sv, yet: 'DEX', kz }; b3Uygula(L, tur ? Object.assign(o, { buyu: ad, zar: `${SURUM24.k24 ? 12 : 10}d6 ${tur}`, yari: true }) : Object.assign(o, { buyu: i === 5 ? B3_CIVIT : B3_MOR, durumlar: [] })); };
  const surenler = x => (x && !x.kid && x.b3 ? (x.b3 = x.b3.filter(e => e.ad === B3_DBF || ((e.kons ? x.kons === e.ad : e.kalan > 0) && !(x.hp === 0)))) : []);
  const ogeler = (x, e) => (B3_SUR[e.ad] ? B3_SUR[e.ad].L(SURUM24.k24, b2Fark(e.ad, e.sv), b3Zihin(x, e.ad), e.n || 0) : []);
  { const _sp = siradakiPanel; siradakiPanel = function () {
    let r = _sp.apply(this, arguments); const x = dm.ini.liste[dm.ini.sira]; if (!x || x.kid) return r;
    const S = surenler(x).map((e, i) => { const L = ogeler(x, e); return L.length ? `<div class="sp-satir"><b>✨ ${esc(e.ad)} sürüyor:</b> ${L.map((it, j) => `<button type="button" class="dugme kucuk" data-b3-dm="${i}:${j}" title="${esc(it.not || '')}">${esc(it.yazi)}</button>`).join(' ')} <button type="button" class="dugme kucuk" data-b3-dm="${i}:x" title="Listeden kaldır">✕</button> <small>hedef: yukarıdaki seçim</small></div>` : ''; }).join('');
    const e = koE(x, OTTO); return r + S + (e && e.krKz ? `<div class="sp-satir"><b>💃 ${esc(x.ad)} dans ediyor.</b> <button type="button" class="dugme kucuk" data-b3-dm="otto">Kurtulmayı dene (BİL ${e.krKz})</button> <small>eylem harcar</small></div>` : '');
  }; }
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('[data-b3-dm]'); if (!b) return; ev.stopPropagation(); const x = dm.ini.liste[dm.ini.sira]; if (!x) return;
    if (b.dataset.b3Dm === 'otto') { const e = koE(x, OTTO); if (!e) return; const r = canavarKurtarma(x, 'WIS', e.krKz, true), d = `${r.detay}${r.oto ? '' : ' = ' + r.toplam} (KZ ${e.krKz})`; if (r.basari) ottoBitir({ x, ad: x.ad }, d); else yaz(x.ad, '💃 Dans sürüyor', d, '✗'); }
    else { const [i, j] = b.dataset.b3Dm.split(':'), e = surenler(x)[+i]; if (!e) return; if (j === 'x') { x.b3 = x.b3.filter(z => z !== e); } else b3DmBas(x, e, ogeler(x, e)[+j]); }
    dmKaydet(); ciz();
  }, true);
  window.b3DmBas = function (x, e, it) {
    if (!it || !krYapabilir(x)) return; const L = hedefler(e.ad); if (!L.length) { alert('Önce hedef seçin.'); return; } const kim = x.ad;
    if (it.sald) { saldir(x, e, L, it.sald); return; }
    if (it.renk != null) { renkVer(x, 'Prismatic Wall', e.sv, e.kz, it.renk, L); return; }
    if (it.sifa) { const z = tpZarAt(it.sifa, false); L.forEach(h => { hedefIyiles(h, z.toplam); if (h.k) bilincsizEsitle(koOyun(h.k.ch)); yaz(kim, `💚 ${e.ad} → ${h.ad}: +${z.toplam} CP`, z.detay, '+' + z.toplam); }); return; }
    let zar = it.zar; if (it.dusme) { const ft = parseInt(prompt('Kaç ft düştü?', '100')) || 0; if (ft < 10) return; zar = `${Math.min(20, Math.floor(ft / 10))}d6 ezme`; } if (it.derin) zar = `${1 + Math.floor(Math.random() * 10)}d6 ezme`;
    if (it.n) KO_SECIM[e.ad] = it.n; b3Uygula(L, { kim, ad: `✨ ${e.ad}: ${it.yazi.replace(/^\S+ /, '')}`, buyu: it.derin ? 'Earthquake: çöküş' : it.buyu || e.ad, buyuAd: e.ad, sv: e.sv, yet: it.yet, kz: e.kz, zar, yari: it.yari, durumlar: it.derin ? ['Yerde'] : it.durumlar, tekrar: it.tekrar, kons: e.kons }); if (it.bitir) { if (x.kons === e.ad) x.kons = ''; x.b3 = x.b3.filter(z => z !== e); }
  };
  { const _db = tpDmBuyu; tpDmBuyu = function () {
    const x = dm.ini.liste[dm.ini.sira], B = Object.assign({}, dm.ini.spB || {}), ad = String(B.ad || '').trim(), bb = BUYU_BUL[ad]; if (!bb || B3_YAP) return _db.apply(this, arguments);
    if (B3_BICIM[ad] && !B3_BICIM._hazir) return b3BicimDm(x, ad, B);
    const sv = Math.max(bb.seviye, +B.sv || 0), L = hedefler(ad), n0 = dm.kayit[0], kb = YAN_KB; B3_YAP = { ad, sv, x }; YAN_KB = { buyu: ad, kim: x ? x.ad : 'DM' }; let r;
    try { r = _db.apply(this, arguments); } finally { B3_YAP = null; YAN_KB = kb; } if (dm.kayit[0] === n0) return r;
    const kz = +B.kz || 13, kim = x ? x.ad : 'DM';
    if (ad === 'Heal') L.slice(0, 1).forEach(h => kaldir(h, b3HealD(), B3_ZIHIN, kim, ad)); if (ad === 'Regenerate') L.slice(0, 1).forEach(h => yenilen(h, kim, 'dm'));
    if (ad === 'Prismatic Spray') { const G = {}, d8 = n => 1 + Math.floor(Math.random() * n), yz = L.map(h => { const z = d8(8), R = z === 8 ? [d8(7), d8(7)] : [z]; if (z === 8) while (R[0] === R[1]) R[1] = d8(7); R.forEach(q => (G[q] = G[q] || []).push(h)); return `${h.ad}: d8[${z}] ${R.map(q => KR_RENK[q - 1][0]).join(' + ')}`; }); yaz(kim, '🌈 Prismatic Spray: renkler', yz.join(' · '), '🌈'); Object.keys(G).forEach(q => renkVer(x, ad, sv, kz, q - 1, G[q])); }
    if (ad === 'Power Word Fortify') { const n = Math.floor(120 / Math.min(6, L.length)); L.slice(0, 6).forEach(h => { const o = etkiSahip(h); if (h.k) o.gecici = Math.max(parseInt(o.gecici) || 0, n); else if (h.x.hp != null) h.x.hp += n; yaz(kim, `🛡 ${ad} → ${h.ad}: ${n} geçici CP`, h.k ? '' : 'yaratığın CP\'sine eklendi', '+' + n); }); }
    if (ad === 'Plane Shift' && !SURUM24.k24) { const i = dm.kayit.indexOf(n0), H = dm.kayit.slice(0, i < 0 ? 8 : i); L.filter(h => h.x && H.some(q => q.ne.includes(`→ ${h.ad}`) && /İSABET|KRİTİK/.test(q.ne))).forEach(h => b3Uygula([h], { kim, ad: '✨ Plane Shift: sürgün', buyu: ad, sv, yet: 'CHA', kz })); }
    if (ad === 'Time Stop') { const z = ifadeAt('1d4+1'); yaz(kim, `⏳ Time Stop: arka arkaya ${z.toplam} tur`, 'başkasını etkileyince ya da 1000 ft uzaklaşınca biter; sırayı ilerletmeden oynatın', z.toplam); }
    if (x && !x.kid && B3_SUR[ad]) x.b3 = surenler(x).filter(e => e.ad !== ad).concat([{ ad, sv, kz, atak: B.atak === '' || B.atak == null ? 5 : +B.atak, n: 0, kons: !!bb.kons, kalan: B3_SUR[ad].sure || 0 }]).slice(-6);
    dmKaydet(); if (typeof ciz === 'function') ciz(); return r;
  }; }
  /* 2014 Plane Shift: isabet eden saldırıdan sonra KAR */
  { const _sb = tpSaldiriBildir; tpSaldiriBildir = function (h, v) { const r = _sb.apply(this, arguments); if (h && h.k && v && v.isabet && v.buyu === 'Plane Shift' && !SURUM24.k24) b3Uygula([h], { kim: v.kim, ad: '✨ Plane Shift: sürgün', buyu: 'Plane Shift', sv: 7, yet: 'CHA', kz: +(dm.ini.spB || {}).kz || 13 }); return r; }; }
  { const _da = tpDmAlan; tpDmAlan = function () { const B = dm.ini.spB || {}; if (String(B.ad || '').trim() === 'Meteor Swarm' && B.alanAd === 'Meteor Swarm' && (B.alan || []).length) KURE = { alan: B.alan.slice(), huc: ((B.alanHucre || {}).hucreler || []).slice() }; else KURE = null; return _da.apply(this, arguments); }; }
  /* Meteor Swarm: alan düğmesine her basış yeni küreyi öncekilere ekler */
  let KURE = null;
  { const _hs = hrSablonBaslat; hrSablonBaslat = function (kok, S) { const q = KURE; KURE = null; if (q && S && S.ad === 'Meteor Swarm') { const _b = S.bitir; S.bitir = (adlar, r) => _b([...new Set(q.alan.concat(adlar))], r && r.hucreler ? Object.assign({}, r, { hucreler: [...new Map(q.huc.concat(r.hucreler).map(z => [z.join(), z])).values()] }) : r); } return _hs.apply(this, arguments); }; }
  { const _bh = tpDmBuyuHTML; tpDmBuyuHTML = function () { const h = _bh.apply(this, arguments), B = dm.ini.spB || {}; return B.ad === 'Meteor Swarm' && B.alanAd === B.ad && (B.alan || []).length ? h.replace('📐 Alanla hedefle', '📐 Bir küre daha (en çok dört)') : h; }; }
  /* Wind Walk: 2014'te yalnız büyüsüz silahlara direnç */
  { const _od = oyuncuDirencleri; oyuncuDirencleri = function (k) { const L = _od.apply(this, arguments); if (etkiVar(k.ch, B3_RUZGAR)) L.push(Object.assign({ t: HT_FIZ, ad: B3_RUZGAR }, SURUM24.k24 ? null : { buyusuz: true })); return L; }; }
}
/* ışın renkleri: çivitin üçlü sayacı, morun ikinci kurtarması */
{ const _kr = krRenk; krRenk = function (c, ad, i, hdf) {
  if (i < 5) return _kr.apply(this, arguments);
  return krGiris(c, { ad: `🌈 ${ad}: ${KR_RENK[i][0]}`, hdf, yet: 'DEX', buyu: i === 5 ? B3_CIVIT : B3_MOR, not: i === 5 ? 'Başaramayan Kısıtlanır ve her turunun sonunda DAY atar: üç başarıda kurtulur, üç başarısızlıkta taşlaşır.' : 'Başaramayan Kör olur; senin sıradaki turunun başında BİL atar: başaran kurtulur, başaramayan başka düzleme gider.' });
}; }
KR_TEKRAR[B3_CIVIT] = KR_TEKRAR[B3_CIVIT] || { b3: true }; KR_TEKRAR[B3_MOR] = KR_TEKRAR[B3_MOR] || { b3: true };

/* ======================= biçim değiştiren büyüler ======================= */
const B3_BICIM = {
  'Animal Shapes': { soru: 'KD en çok 4, Büyük ya da daha küçük bir hayvan.', uy: y => yaratikHayvan(y) && kdSayi(y.kd) <= 4 && !/^(Devasa|Muazzam|Çok Büyük)/.test(y.tur) },
  'Shapechange': { kendi: true, soru: 'KD\'si seviyeni geçmeyen, gördüğün bir yaratık (yapı ve ölümsüz olmaz). Büyü yapabilirsin.', uy: (y, kd) => kdSayi(y.kd) <= kd && !/yapı|ölümsüz/i.test(y.tur) },
  'True Polymorph': { soru: 'KD\'si hedefin KD\'sini ya da seviyesini geçmeyen herhangi bir yaratık.', uy: (y, kd) => kdSayi(y.kd) <= kd },
};
Object.defineProperty(B3_BICIM, '_hazir', { value: false, writable: true, enumerable: false });
Object.keys(B3_BICIM).forEach(ad => yanTanim(ad, { yazi: e => `${e.yad || 'yaratık'} biçiminde${ad === 'Shapechange' ? '; zihin puanları ve büyüleri kendinin' : ': büyü yapamaz'}` }));
if (KR_DM) KR_TEKRAR['True Polymorph'] = { b3: true };
const b3Biciml = (ad, kd) => (KR_DM ? (dm.ozelYaratiklar || []).concat(YARATIKLAR) : YARATIKLAR).filter(y => B3_BICIM[ad].uy(y, kd)).sort((a, b) => kdSayi(b.kd) - kdSayi(a.kd) || a.ad.localeCompare(b.ad, 'tr'));
const b3BicimSec = (ad, kime, kd, cb) => b2Sec(`🐾 ${ad}: ${kime}`, B3_BICIM[ad].soru, b3Biciml(ad, kd).map(y => [y.ad, y.ad, b2YaratikNot(y)]), cb);
/* v: { esId, kim, sv } ; eski: aynı büyünün önceki biçimi (Shapechange'te CP artmaz) */
const b3Form = (ad, y, v, eski) => { const k = SURUM24.k24, hp = eski ? Math.min(eski.hp, k ? eski.hp : y.hp) : y.hp; return Object.assign({ ad: y.ad, yad: y.ad, hp, max: eski && k ? eski.max : y.hp, buyu: ad }, k ? { k24: true } : null, ad === 'True Polymorph' ? { tam: true } : null, v); };
const b3BicimEtki = (ad, y, v) => ({ id: tpId(), etki: true, ad, yad: y.ad, n: 0, zar: '', turler: [], tek: false, kons: !!BUYU_BUL[ad].kons && v.esId !== 'dm', dmKons: !!BUYU_BUL[ad].kons && v.esId === 'dm', kimden: v.kim, kaynakEsId: v.esId, sv: v.sv });
/* etki ile biçim birlikte biter ; tek hedefli büyüde konsantrasyon da */
function b3BicimDenetle(o) {
  if (!o) return null; const f = o.form && B3_BICIM[o.form.buyu] ? o.form : null, E = (o.etkiler || []).filter(e => B3_BICIM[e.ad]), e = f && E.find(z => z.ad === f.buyu); let bit = null;
  if (f && (!e || (!f.k24 && !(f.hp > 0)))) { bit = f; if (o.asil && KR_DM) b2FormGeri(o); o.form = null; }
  const giden = E.filter(z => !o.form || z.ad !== o.form.buyu); if (giden.length) { o.etkiler = o.etkiler.filter(z => !giden.includes(z)); if (!bit) bit = { buyu: giden[0].ad, esId: giden[0].kaynakEsId, kim: giden[0].kimden, ad: giden[0].yad }; } return bit;
}
{ const _h = hesapla; hesapla = function (ch) {
  const o = ch && ch.oyun, f = o && (o.form || (o.etkiler || []).some(e => e && B3_BICIM[e.ad])) ? b3BicimDenetle(o) : null;
  if (f && f.buyu !== 'Animal Shapes' && BUYU_BUL[f.buyu].kons) { if (KR_DM) b2KonsBitir(f.esId, f.kim, f.buyu); else if (o.kons === f.buyu && (f.esId === 'ben' || f.esId === ch.esId)) o.kons = ''; } return _h.apply(this, arguments);
}; }
if (!KR_DM) {
  const kendime = (c, ad, yad, sv, eski) => { const o = c.ch.oyun = c.ch.oyun || {}, y = YARATIK_BUL[yad], v = { esId: c.ch.esId || 'ben', kim: c.ch.ad || 'Ben', sv }; o.form = b3Form(ad, y, v, eski); etkiKur(c.ch, b3BicimEtki(ad, y, v)); hesapla(c.ch); };
  const bitir = (c, ad, a, yad, not) => { const y = YARATIK_BUL[yad]; ykBitir(c, { ad: `🐾 ${ad} → ${a}: ${yad}`, toplam: '🐾', sinif: 'buyu', detay: esc(`${b2YaratikNot(y)} · ${SURUM24.k24 ? `${y.hp} geçici CP` : 'biçimin CP\'si 0 olunca döner, artan hasar kendi CP\'sine geçer'}${not || ''} · etkiyi × ile bitirebilirsin`) }); };
  window.b3BicimBasla = function (c, ad, sv, hdf) {
    const ben = c.ch.ad || 'Ben', s = hesapla(c.ch), git = (A, istekli) => {
      const kd = A[0] === ben ? s.toplamSeviye : istekli ? 20 : 99;
      b3BicimSec(ad, A.join(', '), kd, yad => {
        const c2 = tpBaglam() || c, dis = A.filter(a => a !== ben); if (A.includes(ben)) kendime(c2, ad, yad, sv); if (dis.length && b2Acik()) esGonder(ES.conn, { t: 'etkiVer', tur: 'b3Bicim', ad, yad, sv, hedef: dis, istekli });
        if (istekli) bitir(c2, ad, A.join(', '), yad); else krGiris(c2, { ad: `⚡ ${ad} (${yad})`, hdf: dis, yet: 'WIS', kz: b2KZ(c2, ad), buyu: ad, kons: true, sv, not: `Başaramayan ${yad} olur. 1 saat boyunca konsantre kalırsan dağıtılana dek sürer.` });
      });
    };
    if (B3_BICIM[ad].kendi) return git([ben], true); const dost = a => a === ben || tpOturumdaMi(a) || !((ES.ini || {}).liste || []).some(x => x.ad === a && !x.oyuncu);
    if (ad === 'Animal Shapes') { tpKisiSec({ baslik: `🐾 ${ad} kimlere?`, aciklama: 'Gönüllü dostların; hepsi aynı biçime girer, eylemle değiştirirsin.', benDahil: true, disi: true, coklu: true, max: 30, secili: (hdf || []).filter(dost) }, sec => sec.length && git(sec, true)); return undefined; }
    if ((hdf || []).length === 1) return git(hdf, dost(hdf[0])); tpKisiSec({ baslik: `🐾 ${ad} kime?`, aciklama: 'İstemeyen hedef BİL kurtarması atar.', benDahil: true, disi: true, coklu: false }, sec => git(sec, dost(sec[0]))); return undefined;
  };
  YAN_SUREN['Shapechange'] = { L: () => [{ yazi: '🐾 Biçim değiştir', eko: '', not: 'Eylem', is: c => { b3BicimSec('Shapechange', c.ch.ad || 'Ben', hesapla(c.ch).toplamSeviye, yad => { const c2 = tpBaglam() || c, o = koOyun(c2.ch); if (!ekoIzin(c2, 'e', 'Shapechange')) return; ekoHarca(c2, 'e', 'Shapechange'); kendime(c2, 'Shapechange', yad, +o.konsSv || 9, o.form); bitir(c2, 'Shapechange', c2.ch.ad || 'Ben', yad); }); } }] };
  YAN_SUREN['Animal Shapes'] = { sure: 14400, L: () => [{ yazi: '🐾 Biçimleri değiştir', eko: 'e', not: 'Dönüşenlerden seçtiklerine yeni biçim', is: c => { b3BicimBasla(c, 'Animal Shapes', 8, []); return true; } }] };
} else {
  const yaz = (kim, ne, detay, toplam) => kayitEkle({ kim, ne, detay: detay || '', toplam: toplam ?? '🐾', oyuncu: true }), SEC = {};
  const sinir = h => { if (h.k) return hesaplaK(h.k).toplamSeviye; const y = h.x.yad && yaratikBul((h.x.asil || h.x).yad); return y ? kdSayi(y.kd) : 99; };
  window.b3BicimVer = function (h, ad, yad, v) {
    const y = yaratikBul(yad); if (!y) return false; if (!B3_BICIM[ad].uy(y, sinir(h))) { yaz(h.ad, `✗ ${ad}: ${yad} olamaz`, `KD ${y.kd}; bu hedefe uygun değil`, '✗'); return false; }
    const o = etkiSahip(h); if (h.x) { if (h.x.asil) b2FormGeri(h.x); h.x.asil = { yad: h.x.yad, zs: h.x.zs }; h.x.yad = y.ad; h.x.zs = y.zs; } o.form = b3Form(ad, y, v); etkiKurH(h, b3BicimEtki(ad, y, v)); if (h.k) hesaplaK(h.k); yaz(h.ad, `🐾 ${y.ad} oldu (${ad})`, b2YaratikNot(y)); ES.cizBekle = true; return true;
  };
  B3_ETKI['True Polymorph'] = (h, v) => { const yad = SEC[v.esId]; return !!yad && b3BicimVer(h, 'True Polymorph', yad, { esId: v.esId, kim: v.kim, sv: 9 }); };
  window.b3BicimMesaj = (b, m, k) => {
    const ad = String(m.ad || ''), y = yaratikBul(String(m.yad || '')); if (!k || !y || !Object.prototype.hasOwnProperty.call(B3_BICIM, ad) || B3_BICIM[ad].kendi) return; SEC[b.esId] = y.ad; if (!m.istekli) return;
    (Array.isArray(m.hedef) ? m.hedef : []).slice(0, 30).map(a => hedefAdla(String(a))).filter(Boolean).forEach(h => b3BicimVer(h, ad, y.ad, { esId: b.esId, kim: k.ch.ad || 'Oyuncu', sv: Math.min(9, Math.max(8, +m.sv || 8)) }));
  };
  window.b3BicimDm = (x, ad, B) => {
    const hv = (document.getElementById('sp-hedef') || {}).value || '', T = B3_BICIM[ad]; let L = T.kendi ? [x && (x.kid ? { k: kBul(x.kid), ad: kBul(x.kid).ch.ad } : { x, ad: x.ad })] : B.hepsi && ad === 'Animal Shapes' ? dm.karakterler.filter(k => tpBaglanti(k)).map(k => ({ k, ad: k.ch.ad })) : [hv ? hedefCoz(hv) : null]; L = L.filter(Boolean); if (!L.length) { alert('Önce hedef seçin.'); return undefined; }
    b3BicimSec(ad, L.map(h => h.ad).join(', '), sinir(L[0]), yad => {
      SEC.dm = yad; const s0 = document.getElementById('sp-hedef'); if (s0) s0.value = hv; const kim = x ? x.ad : 'DM', sv = BUYU_BUL[ad].seviye;
      if (ad !== 'True Polymorph' || confirm(`${L[0].ad} dönüşmek istiyor mu?\n\nTamam: istekli. İptal: BİL kurtarması atar.`)) { if (!krYapabilir(x)) return; if (x && !x.kid) etkiSaldirdi(x, true); yaz(kim, `✨ ${ad} → ${L.map(h => h.ad).join(', ')}`, tpYaratikYuvaHarca(x, ad, sv) || ''); if (x && !x.kid && BUYU_BUL[ad].kons) { x.kons = ad; x.konsSv = sv; } L.forEach(h => b3BicimVer(h, ad, yad, { esId: 'dm', kim, sv })); }
      else { B3_BICIM._hazir = true; try { tpDmBuyu(); } finally { B3_BICIM._hazir = false; } } dmKaydet(); ciz();
    }); return undefined;
  };
  /* yaratık biçimdeyken hasar önce biçime gider */
  const benim = h => (h && h.x && h.x.form && B3_BICIM[h.x.form.buyu] ? h.x.form : null);
  { const _hh = hedefHasar; hedefHasar = function (h, n) {
    const f = benim(h); if (!f || !(n > 0) || !(f.hp > 0)) return _hh.apply(this, arguments); const em = Math.min(f.hp, n); f.hp -= em; f.son = em;
    if (f.hp <= 0 && !f.k24) { yaz(h.ad, `🐾 ${f.ad} biçimi bozuldu`, n > em ? `${n - em} hasar kendi CP'sine geçti` : ''); bosalt(h.x); } else yaz(h.ad, `🐾 ${f.ad}: ${f.k24 ? 'geçici CP' : 'biçim'} ${em} hasar emdi`, `${f.hp}/${f.max}`); if (n > em) { const r = _hh.call(this, h, n - em); if (h.x.hp <= 0 && benim(h)) { h.x.etkiler = (h.x.etkiler || []).filter(e => e.ad !== f.buyu); bosalt(h.x); } return r; } return h.x.hp;
  }; }
  const bosalt = x => { const f = b3BicimDenetle(x); if (f && f.buyu !== 'Animal Shapes') b2KonsBitir(f.esId, f.kim, f.buyu); return f; };
  { const _yi = etkiYaratikIsle; etkiYaratikIsle = function (x) { if (x && !x.kid && x.form && B3_BICIM[x.form.buyu]) { const a = x.form.ad; if (bosalt(x)) yaz(x.ad, `🐾 ${a} biçiminden döndü`); } return _yi.apply(this, arguments); }; }
  /* yaratık büyücünün konsantrasyonu bitince de dön */
  { const _k = tpEtkiKonsKontrol; tpEtkiKonsKontrol = function () {
    const r = _k.apply(this, arguments); let d = false; b2Herkes().forEach(h => { const o = etkiSahip(h), e = o && (o.etkiler || []).find(z => B3_BICIM[z.ad]); if (e && e.dmKons) { const y = dm.ini.liste.find(z => !z.kid && z.ad === e.kimden); if (!y || y.kons !== e.ad || y.hp === 0) { o.etkiler = o.etkiler.filter(z => z !== e); d = true; } } if ((o || {}).form && B3_BICIM[o.form.buyu] && !koE(o, o.form.buyu)) { if (h.k) hesaplaK(h.k); else etkiYaratikIsle(h.x); d = true; } }); return r || d;
  }; }
}
