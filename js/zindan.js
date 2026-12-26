/* Rastgele zindan üretici (DM): odalar, koridorlar ve kapılar üretir, harita resmi olarak çizer ve
   Savaş Masası haritasına uygular (oyuncular girişe, yaratıklar diğer odalara yerleşir). */
'use strict';

const ZN_SECENEK = {
  boyut: { ad: 'Boyut', s: [['kucuk', 'Küçük'], ['orta', 'Orta'], ['buyuk', 'Büyük']] },
  oda: { ad: 'Oda sayısı', s: [['az', 'Az'], ['biraz', 'Biraz'], ['cok', 'Çok'], ['pekcok', 'Pek çok']] },
  odaBoy: { ad: 'Oda boyutu', s: [['dar', 'Dar'], ['standart', 'Standart'], ['genis', 'Geniş']] },
  koridor: { ad: 'Koridor uzunluğu', s: [['kisa', 'Kısa'], ['normal', 'Normal'], ['uzun', 'Uzun']] },
  koridorGen: { ad: 'Koridor genişliği', s: [['1', 'Dar (5 ft)'], ['2', 'Geniş (10 ft)']] },
  duzen: { ad: 'Düzen', s: [['duz', 'Düz'], ['catal', 'Çatallı'], ['denge', 'Dengeli'], ['kivrim', 'Kıvrımlı']] },
  kapi: { ad: 'Kapı yoğunluğu', s: [['yok', 'Yok'], ['az', 'Az'], ['biraz', 'Biraz'], ['cok', 'Çok']] },
  sekil: { ad: 'Oda şekli (birden çok seçilebilir)', coklu: true, s: [['kare', 'Kare'], ['duzensiz', 'Düzensiz'], ['yuvarlak', 'Yuvarlak']] },
  puruz: { ad: 'Pürüzlülük', s: [['yok', 'Yok'], ['hafif', 'Hafif'], ['orta', 'Orta'], ['agir', 'Ağır']] },
  icerik: { ad: 'Oda içeriği (yaratık, hazine, tuzak...)', s: [['yok', 'Yok'], ['az', 'Az'], ['normal', 'Normal'], ['bol', 'Bol']] },
  isik: { ad: 'Işık', s: [['yok', 'Zifiri karanlık'], ['az', 'Tek tük meşale'], ['cok', 'Aydınlık']] },
  gizli: { ad: 'Gizli kapı ve koridor tuzağı', s: [['yok', 'Yok'], ['az', 'Az'], ['biraz', 'Biraz'], ['cok', 'Çok']] },
};
const ZN_VARSAYILAN = { boyut: 'orta', oda: 'biraz', odaBoy: 'standart', koridor: 'normal', koridorGen: '2', duzen: 'denge', kapi: 'biraz', sekil: ['kare', 'duzensiz'], puruz: 'yok', icerik: 'normal', isik: 'az', gizli: 'az' };
const ZN = { son: null };
const ZN_ANA = ['boyut', 'oda', 'icerik', 'isik']; // öbürleri "Daha fazla ayar"da

function znRastgele(tohum) { let a = tohum >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function znSecenek() { const s = Object.assign({}, ZN_VARSAYILAN, dm.zindanSecenek || {}); if (!Array.isArray(s.sekil) || !s.sekil.length) s.sekil = ['kare']; return s; }

/* 0 duvar · 1 oda · 2 koridor · 3 kapı */
function znUret(S, tohum) {
  const R = znRastgele(tohum); const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const [W, H] = { kucuk: [32, 24], orta: [46, 32], buyuk: [62, 44] }[S.boyut] || [46, 32];
  const olcek = (W * H) / (46 * 32);
  const hedef = Math.max(3, Math.round(({ az: 5, biraz: 8, cok: 12, pekcok: 17 }[S.oda] || 8) * olcek));
  const [omin, omax] = { dar: [3, 5], standart: [4, 8], genis: [6, 11] }[S.odaBoy] || [4, 8];
  const ara = { kisa: 1, normal: 3, uzun: 6 }[S.koridor] ?? 3;
  const kg = S.koridorGen === '1' ? 1 : 2;
  const G = Array.from({ length: H }, () => new Uint8Array(W));
  const odaNo = Array.from({ length: H }, () => new Int16Array(W).fill(-1));
  const odalar = [];
  for (let deneme = 0; deneme < 600 && odalar.length < hedef; deneme++) {
    const w = ri(omin, omax), h = ri(omin, omax);
    const x = ri(1, W - w - 2), y = ri(1, H - h - 2); if (x < 1 || y < 1) continue;
    if (odalar.some(o => x < o.x + o.w + ara && o.x < x + w + ara && y < o.y + o.h + ara && o.y < y + h + ara)) continue;
    const sekil = S.sekil[Math.floor(R() * S.sekil.length)];
    const o = { x, y, w, h, sekil, hucre: [] };
    const icinde = (i, j) => {
      if (sekil === 'yuvarlak' && w >= 4 && h >= 4) { const dx = (i + 0.5 - w / 2) / (w / 2), dy = (j + 0.5 - h / 2) / (h / 2); return dx * dx + dy * dy <= 1.05; }
      return true;
    };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (icinde(i, j)) o.hucre.push([x + i, y + j]);
    if (sekil === 'duzensiz' && w >= 4 && h >= 4) {
      const kes = [];
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([kx, ky]) => { if (R() < 0.65) { const cw = ri(1, Math.max(1, Math.floor(w / 3))), chh = ri(1, Math.max(1, Math.floor(h / 3))); kes.push([kx ? x + w - cw : x, ky ? y + h - chh : y, cw, chh]); } });
      o.hucre = o.hucre.filter(([a, b]) => !kes.some(([kx, ky, cw, chh]) => a >= kx && a < kx + cw && b >= ky && b < ky + chh));
    }
    if (o.hucre.length < 6) continue;
    o.hucre.forEach(([a, b]) => { G[b][a] = 1; odaNo[b][a] = odalar.length; });
    const mx = x + w / 2, my = y + h / 2;
    o.merkez = o.hucre.reduce((e, c) => Math.hypot(c[0] + 0.5 - mx, c[1] + 0.5 - my) < Math.hypot(e[0] + 0.5 - mx, e[1] + 0.5 - my) ? c : e, o.hucre[0]);
    odalar.push(o);
  }
  if (!odalar.length) return null;
  /* bağlantılar */
  const uz = (a, b) => Math.hypot(a.merkez[0] - b.merkez[0], a.merkez[1] - b.merkez[1]);
  const kenar = [];
  if (S.duzen === 'duz') {
    const kalan = odalar.map((_, i) => i); let su = kalan.reduce((e, i) => odalar[i].merkez[0] < odalar[e].merkez[0] ? i : e, 0);
    kalan.splice(kalan.indexOf(su), 1);
    while (kalan.length) { const n = kalan.reduce((e, i) => uz(odalar[su], odalar[i]) < uz(odalar[su], odalar[e]) ? i : e, kalan[0]); kenar.push([su, n]); kalan.splice(kalan.indexOf(n), 1); su = n; }
  } else {
    const ag = new Set([0]);
    while (ag.size < odalar.length) {
      let en = null;
      ag.forEach(i => odalar.forEach((_, j) => { if (!ag.has(j) && (!en || uz(odalar[i], odalar[j]) < en[2])) en = [i, j, uz(odalar[i], odalar[j])]; }));
      kenar.push([en[0], en[1]]); ag.add(en[1]);
    }
    if (S.duzen === 'denge' || S.duzen === 'kivrim') {
      const ort = kenar.reduce((s, [a, b]) => s + uz(odalar[a], odalar[b]), 0) / Math.max(1, kenar.length);
      const aday = [];
      odalar.forEach((_, i) => odalar.forEach((__, j) => { if (i < j && !kenar.some(([a, b]) => (a === i && b === j) || (a === j && b === i)) && uz(odalar[i], odalar[j]) < ort * 1.6) aday.push([i, j]); }));
      const ek = Math.max(1, Math.round(odalar.length * (S.duzen === 'denge' ? 0.25 : 0.12)));
      for (let n = 0; n < ek && aday.length; n++) kenar.push(aday.splice(Math.floor(R() * aday.length), 1)[0]);
    }
  }
  const kaz = (x, y) => { for (let a = 0; a < kg; a++) for (let b = 0; b < kg; b++) { const X = x + a, Y = y + b; if (X > 0 && Y > 0 && X < W - 1 && Y < H - 1 && G[Y][X] === 0) G[Y][X] = 2; } };
  const cizgi = (A, B) => {
    let [x, y] = A; const [x2, y2] = B; const yatayOnce = R() < 0.5;
    const yurut = (yatay) => { if (yatay) { while (x !== x2) { kaz(x, y); x += Math.sign(x2 - x); } } else { while (y !== y2) { kaz(x, y); y += Math.sign(y2 - y); } } };
    yurut(yatayOnce); yurut(!yatayOnce); kaz(x, y);
  };
  kenar.forEach(([a, b]) => {
    const A = odalar[a].merkez, B = odalar[b].merkez;
    if (S.duzen === 'kivrim') {
      const n = 1 + Math.floor(R() * 2); let su = A;
      for (let i = 1; i <= n; i++) {
        const t = i / (n + 1); const d = uz(odalar[a], odalar[b]);
        const ara2 = [Math.round(A[0] + (B[0] - A[0]) * t + (R() - 0.5) * d * 0.7), Math.round(A[1] + (B[1] - A[1]) * t + (R() - 0.5) * d * 0.7)];
        ara2[0] = Math.max(1, Math.min(W - 2 - kg, ara2[0])); ara2[1] = Math.max(1, Math.min(H - 2 - kg, ara2[1]));
        cizgi(su, ara2); su = ara2;
      }
      cizgi(su, B);
    } else cizgi(A, B);
  });
  /* pürüzlülük: oda kenarlarında çıkıntı / girinti */
  const p = { yok: 0, hafif: 0.12, orta: 0.24, agir: 0.4 }[S.puruz] || 0;
  const kom = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let tur = 0; tur < (S.puruz === 'agir' ? 2 : 1) && p; tur++) {
    const ekle = [], sil = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const k = kom.map(([dx, dy]) => G[y + dy][x + dx]);
      if (G[y][x] === 0 && k.includes(1) && !k.includes(2) && R() < p) ekle.push([x, y, kom.map(([dx, dy]) => odaNo[y + dy][x + dx]).find(n => n >= 0)]);
      else if (G[y][x] === 1 && k.filter(v => v === 0).length >= 2 && !k.includes(2) && R() < p / 2) sil.push([x, y]);
    }
    ekle.forEach(([x, y, n]) => { G[y][x] = 1; odaNo[y][x] = n; });
    sil.forEach(([x, y]) => { G[y][x] = 0; odaNo[y][x] = -1; });
  }
  /* kapılar: koridorun odaya girdiği yer */
  const kp = { yok: 0, az: 0.3, biraz: 0.6, cok: 1 }[S.kapi] ?? 0.6;
  const kapilar = [];
  if (kp) {
    const gor = new Set();
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (G[y][x] !== 2 || gor.has(x + ',' + y)) continue;
      const yon = kom.find(([dx, dy]) => G[y + dy][x + dx] === 1); if (!yon) continue;
      const grup = [[x, y]]; gor.add(x + ',' + y);
      const yan = yon[0] ? [0, 1] : [1, 0];
      for (let s = 1; s < 3; s++) { const X = x + yan[0] * s, Y = y + yan[1] * s; if (G[Y] && G[Y][X] === 2 && G[Y + yon[1]] && G[Y + yon[1]][X + yon[0]] === 1 && !gor.has(X + ',' + Y)) { grup.push([X, Y]); gor.add(X + ',' + Y); } else break; }
      if (grup.length > kg || R() >= kp) continue;
      grup.forEach(([a, b]) => { G[b][a] = 3; kapilar.push([a, b, yon[0], yon[1]]); });
    }
  }
  /* son odaların hücreleri (pürüzden sonra) */
  odalar.forEach(o => { o.hucre = []; });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (G[y][x] === 1 && odaNo[y][x] >= 0) odalar[odaNo[y][x]].hucre.push([x, y]);
  const Z = { W, H, G, odalar: odalar.filter(o => o.hucre.length), kapilar, tohum, gizliKapi: [], tuzaklar: [] };
  /* gizli kapılar: bazı kapılar resimde duvar gibi çizilir (giriş odasının kapıları hariç) */
  const gp = { yok: 0, az: 0.12, biraz: 0.25, cok: 0.4 }[S.gizli] || 0;
  if (gp) {
    const odaNoSon = {}; Z.odalar.forEach((o, i) => o.hucre.forEach(([x, y]) => { odaNoSon[y * 1000 + x] = i; }));
    const sec = new Set();
    kapilar.forEach(([x, y, dx, dy], i) => {
      if (sec.has(i) || R() >= gp) return;
      if (odaNoSon[(y + dy) * 1000 + x + dx] === 0) return;
      kapilar.forEach(([a, b, ex, ey], j) => { if (ex === dx && ey === dy && Math.abs(a - x) + Math.abs(b - y) <= 1) sec.add(j); });
      sec.add(i);
    });
    Z.gizliKapi = [...sec].map(i => [kapilar[i][0], kapilar[i][1]]);
    Z.kapilar = kapilar.filter((k, i) => !sec.has(i));
  }
  /* koridor tuzakları */
  const tp = { yok: 0, az: 0.25, biraz: 0.5, cok: 0.9 }[S.gizli] || 0;
  if (tp) {
    const kor = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (G[y][x] === 2 && !kom.some(([dx, dy]) => G[y + dy][x + dx] === 3)) kor.push([x, y]);
    const n = Math.min(kor.length, Math.round(Z.odalar.length * tp));
    for (let i = 0; i < n; i++) { const c = kor.splice(Math.floor(R() * kor.length), 1)[0]; if (c) Z.tuzaklar.push({ x: c[0], y: c[1] }); }
  }
  return Z;
}

/* ---------- oda içeriği (kendi kısa metinlerimiz) ---------- */
const ZN_OZELLIK = [
  ['Eski bir sunak; üzerinde kurumuş lekeler var. Bilgelik (Din) KZ 12: hangi tanrıya adandığı anlaşılır.', 'heykel'],
  ['Taş bir çeşme; suyu berrak. İçen 1d4 can kazanır (günde bir kez).', 'cesme'],
  ['Çürümüş kitaplıklar. Zekâ (Araştırma) KZ 12: zindanla ilgili işe yarar bir not.', 'kitap'],
  ['Duvarda silik bir yazıt. Zekâ (Tarih) KZ 13: zindanın eski sahibi anlaşılır.', 'parsomen'],
  ['Kapağı aralık bir tabut; içinden soğuk bir esinti geliyor.', 'tabut'],
  ['Kemik yığınları; burada bir şey beslenmiş. Bilgelik (Hayatta Kalma) KZ 12: ne olduğu anlaşılır.', 'kemik'],
  ['Söndürülmüş bir kamp ateşi; külleri hâlâ ılık. Birileri yakın zamanda buradaydı.', 'ates'],
  ['Büyük bir heykel; gözleri iki kırmızı taş (her biri 25 ap).', 'heykel'],
  ['Kırık fıçılar ve sandıklar; eski bir erzak deposu. Aranırsa 1d4 günlük erzak çıkar.', 'fici'],
  ['Derin bir çukur; dibinden su sesi geliyor (düşen 2d6 ezici hasar alır).', 'cukur'],
  ['Duvarlarda zincirler ve paslı kelepçeler; eski bir zindan hücresi.', 'kemik'],
  ['Mantar kaplı nemli bir oda; loş, mavimsi bir ışık yayıyorlar.', 'calı'],
];
const ZN_TUZAK = [
  (zk, h) => `Basınç plakası ve duvardan ok: Algı KZ ${zk} ile fark edilir; tetikleyene +${zk - 6} ile saldırı, ${h} delici.`,
  (zk, h) => `Çöken zemin: Algı KZ ${zk}; üzerine basan ÇEV KZ ${zk} ya da 10 ft aşağı düşer (1d6 ezici).`,
  (zk, h) => `Alev püskürtücü: Algı KZ ${zk}; 10 ft içindekiler ÇEV KZ ${zk}, başarısızsa ${h} ateş (başarılıysa yarısı).`,
  (zk, h) => `Zehir gazı: Algı KZ ${zk}; odadakiler DAY KZ ${zk}, başarısızsa ${h} zehir ve 1 dakika zehirlenmiş.`,
  (zk, h) => `Tavandan düşen taşlar: Algı KZ ${zk}; ÇEV KZ ${zk}, başarısızsa ${h} ezici (başarılıysa yarısı).`,
  (zk, h) => `Gizli ağ / kapan: Algı KZ ${zk}; ÇEV KZ ${zk} ya da kısıtlanır (GÜÇ KZ ${zk} ile kurtulur).`,
  (zk, h) => `Zehirli iğne (kapı kolunda): Araştırma KZ ${zk}; hırsız aletleriyle KZ ${zk} etkisiz kalır, yoksa DAY KZ ${zk - 2} ya da ${h} zehir.`,
];
const ZN_HAZINE_EK = ['bir iyileşme iksiri', 'iki iyileşme iksiri', 'gümüş bir kolye (25 altın)', 'mücevherli bir hançer (75 altın)', '1. seviye bir büyü parşömeni', 'işlemeli bir kadeh (25 altın)', 'bir harita parçası', 'altın bir yüzük (50 altın)', 'küçük bir yakut (100 altın)', 'bir şişe kaliteli şarap (10 altın)'];
function znGrupSeviye() {
  const L = (dm.karakterler || []).map(k => { try { return hesaplaK(k).toplamSeviye; } catch (e) { return 0; } }).filter(n => n > 0);
  if (L.length) return L;
  const K = dm.karsilasma || {}; return Array(Math.max(1, +K.kisi || 4)).fill(Math.min(20, Math.max(1, +K.seviye || 1)));
}
const ZN_SIVIL = ['Priest Acolyte', 'Commoner', 'Noble', 'Acolyte', 'Guard'];
function znYaratikSec(R, butce, patron) {
  const tum = (typeof YARATIKLAR !== 'undefined' ? YARATIKLAR : []).filter(y => y.xp > 0 && y.xp <= butce && !ZN_SIVIL.includes(y.en));
  const srd = tum.filter(y => y.kaynak === 'SRD' && y.xp >= butce / (patron ? 2.5 : 12));
  const L = srd.length ? srd : tum; if (!L.length) return null;
  const y = L[Math.floor(R() * L.length)];
  const carp = n => dm24() || n === 1 ? 1 : n === 2 ? 1.5 : n <= 6 ? 2 : 2.5;
  let n = 1; while (n < 8 && y.xp * (n + 1) * carp(n + 1) <= butce) n++;
  return { yad: y.ad, adet: n };
}
function znIcerik(Z, S) {
  Z.icerik = []; if (!S.icerik || S.icerik === 'yok') return;
  const R = znRastgele(Z.tohum ^ 0x51ed);
  const sev = znGrupSeviye(); const ort = sev.reduce((a, b) => a + b, 0) / sev.length;
  const orta = sev.reduce((t, l) => t + ((dm24() ? ESIK24 : ESIK)[Math.min(19, Math.max(0, l - 1))] || [0, 100])[1], 0);
  const zk = 11 + Math.ceil(ort / 4) * 2; const hz = ort <= 4 ? '2d10' : ort <= 10 ? '4d10' : '10d10';
  const W = { az: [['bos', 45], ['yaratik', 25], ['hazine', 10], ['tuzak', 8], ['ozellik', 12]], normal: [['bos', 20], ['yaratik', 35], ['ikisi', 10], ['hazine', 12], ['tuzak', 10], ['ozellik', 13]], bol: [['bos', 5], ['yaratik', 40], ['ikisi', 20], ['hazine', 12], ['tuzak', 10], ['ozellik', 13]] }[S.icerik] || [];
  const top = W.reduce((t, w) => t + w[1], 0);
  const cek = () => { let r = R() * top; for (const [k, w] of W) { r -= w; if (r < 0) return k; } return 'bos'; };
  const altin = () => { const z = n => Array.from({ length: n }, () => 1 + Math.floor(R() * 6)).reduce((a, b) => a + b, 0); return ort <= 4 ? z(2) * 10 : ort <= 10 ? z(4) * 10 : z(4) * 100; };
  const hazine = () => `${altin()} ap${R() < 0.6 ? ' ve ' + ZN_HAZINE_EK[Math.floor(R() * ZN_HAZINE_EK.length)] : ''}`;
  const g0 = Z.odalar[0].merkez || Z.odalar[0].hucre[0];
  let uzak = 1, ud = -1; Z.odalar.forEach((o, i) => { if (!i) return; const c = o.hucre[0]; const d = Math.hypot(c[0] - g0[0], c[1] - g0[1]); if (d > ud) { ud = d; uzak = i; } });
  Z.odalar.forEach((o, i) => {
    if (i === 0) { Z.icerik.push({ tur: 'giris', metin: 'Giriş. Sessiz; ileriden belli belirsiz sesler geliyor.' }); return; }
    const t = i === uzak && Z.odalar.length > 2 ? 'son' : cek();
    const x = { tur: t, metin: '' };
    if (t === 'yaratik' || t === 'ikisi' || t === 'son') {
      const y = znYaratikSec(R, orta * (t === 'son' ? 1.6 : 0.6 + R() * 0.6), t === 'son');
      if (y) { x.yaratik = [y]; x.metin = `${y.adet > 1 ? y.adet + '× ' : ''}${y.yad}`; } else x.tur = 'bos';
      if (t === 'ikisi' || t === 'son') { x.hazine = hazine(); x.metin += (x.metin ? '; ' : '') + 'hazine: ' + x.hazine; }
      if (t === 'son') x.metin = 'Zindanın sahibi: ' + x.metin;
    }
    if (t === 'hazine') { x.hazine = hazine(); x.metin = 'Hazine: ' + x.hazine + (R() < 0.4 ? ' (kilitli sandık: hırsız aletleri KZ ' + zk + ')' : ''); }
    if (t === 'tuzak') { x.tuzak = ZN_TUZAK[Math.floor(R() * ZN_TUZAK.length)](zk, hz); x.metin = 'Tuzaklı oda. ' + x.tuzak; }
    if (t === 'ozellik') { const f = ZN_OZELLIK[Math.floor(R() * ZN_OZELLIK.length)]; x.metin = f[0]; x.esya = f[1]; }
    if (x.tur === 'bos') x.metin = ['Boş; toz ve örümcek ağı.', 'Boş; yerde eski ayak izleri.', 'Boş; duvardan su sızıyor.', 'Boş; kırık mobilyalar.'][Math.floor(R() * 4)];
    if (x.hazine) x.esya = 'hazine';
    Z.icerik.push(x);
  });
  Z.tuzaklar.forEach(t => { t.metin = ZN_TUZAK[Math.floor(R() * ZN_TUZAK.length)](zk, hz); });
  Z.gizliZk = zk;
}

function znCiz(Z, etiket = true) {
  const P = Math.max(20, Math.min(50, Math.floor(2000 / Math.max(Z.W, Z.H))));
  const c = document.createElement('canvas'); c.width = Z.W * P; c.height = Z.H * P; const g = c.getContext('2d');
  const R = znRastgele(Z.tohum ^ 0x9e37);
  const gizli = new Set((Z.gizliKapi || []).map(([x, y]) => y * 1000 + x));
  const zemin = (x, y) => x >= 0 && y >= 0 && x < Z.W && y < Z.H && Z.G[y][x] > 0 && !gizli.has(y * 1000 + x);
  g.fillStyle = '#211b15'; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1;
  for (let i = -c.height; i < c.width; i += 9) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + c.height, c.height); g.stroke(); }
  for (let y = 0; y < Z.H; y++) for (let x = 0; x < Z.W; x++) {
    if (zemin(x, y)) continue;
    if (zemin(x + 1, y) || zemin(x - 1, y) || zemin(x, y + 1) || zemin(x, y - 1) || zemin(x + 1, y + 1) || zemin(x - 1, y - 1) || zemin(x + 1, y - 1) || zemin(x - 1, y + 1)) { g.fillStyle = '#3a3027'; g.fillRect(x * P, y * P, P, P); for (let n = 0; n < 3; n++) { g.fillStyle = `rgba(0,0,0,${0.15 + R() * 0.2})`; g.beginPath(); g.arc(x * P + R() * P, y * P + R() * P, 1 + R() * P * 0.12, 0, Math.PI * 2); g.fill(); } }
  }
  for (let y = 0; y < Z.H; y++) for (let x = 0; x < Z.W; x++) {
    const v = Z.G[y][x]; if (!v || !zemin(x, y)) continue;
    g.fillStyle = v === 2 ? '#ded1b3' : '#ebe1c9'; g.fillRect(x * P, y * P, P, P);
    if (R() < 0.08) { g.fillStyle = 'rgba(90,70,40,.12)'; g.beginPath(); g.arc(x * P + R() * P, y * P + R() * P, P * (0.1 + R() * 0.2), 0, Math.PI * 2); g.fill(); }
  }
  g.strokeStyle = 'rgba(60,45,25,.22)'; g.lineWidth = 1;
  for (let y = 0; y < Z.H; y++) for (let x = 0; x < Z.W; x++) if (zemin(x, y)) { g.strokeRect(x * P + 0.5, y * P + 0.5, P, P); }
  g.strokeStyle = '#17110c'; g.lineWidth = Math.max(3, Math.round(P * 0.14)); g.lineCap = 'square'; g.beginPath();
  for (let y = 0; y < Z.H; y++) for (let x = 0; x < Z.W; x++) {
    if (!zemin(x, y)) continue; const X = x * P, Y = y * P;
    if (!zemin(x, y - 1)) { g.moveTo(X, Y); g.lineTo(X + P, Y); }
    if (!zemin(x, y + 1)) { g.moveTo(X, Y + P); g.lineTo(X + P, Y + P); }
    if (!zemin(x - 1, y)) { g.moveTo(X, Y); g.lineTo(X, Y + P); }
    if (!zemin(x + 1, y)) { g.moveTo(X + P, Y); g.lineTo(X + P, Y + P); }
  }
  g.stroke();
  Z.kapilar.forEach(([x, y, dx, dy]) => {
    const cx = (x + 0.5 + dx * 0.5) * P, cy = (y + 0.5 + dy * 0.5) * P;
    const uzun = P * 0.82, ince = Math.max(5, P * 0.26);
    const [w, h] = dx ? [ince, uzun] : [uzun, ince];
    g.fillStyle = '#8a5a2b'; g.strokeStyle = '#2b1a0b'; g.lineWidth = 2;
    g.fillRect(cx - w / 2, cy - h / 2, w, h); g.strokeRect(cx - w / 2, cy - h / 2, w, h);
  });
  g.textAlign = 'center'; g.textBaseline = 'middle';
  Z.odalar.forEach((o, i) => {
    const [x, y] = o.hucre.reduce((e, c) => { const mx = o.hucre.reduce((s, z) => s + z[0], 0) / o.hucre.length, my = o.hucre.reduce((s, z) => s + z[1], 0) / o.hucre.length; return Math.hypot(c[0] - mx, c[1] - my) < Math.hypot(e[0] - mx, e[1] - my) ? c : e; }, o.hucre[0]);
    o.etiket = [x, y]; if (!etiket) return;
    const cx = (x + 0.5) * P, cy = (y + 0.5) * P, r = P * 0.36;
    g.fillStyle = i === 0 ? '#2f6b2f' : '#8b1e1e'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff6e2'; g.font = `bold ${Math.round(P * (i === 0 ? 0.34 : 0.4))}px Georgia, serif`; g.fillText(i === 0 ? 'G' : String(i), cx, cy + 1);
  });
  if (etiket) {
    g.font = `${Math.round(P * 0.6)}px sans-serif`;
    (Z.gizliKapi || []).forEach(([x, y]) => { g.strokeStyle = '#ffd23f'; g.setLineDash([4, 3]); g.lineWidth = 2; g.strokeRect(x * P + 2, y * P + 2, P - 4, P - 4); g.setLineDash([]); });
    (Z.tuzaklar || []).forEach(t => { g.fillStyle = 'rgba(200,0,0,.35)'; g.fillRect(t.x * P, t.y * P, P, P); g.fillStyle = '#7a0000'; g.font = `bold ${Math.round(P * 0.62)}px Georgia, serif`; g.fillText('!', (t.x + 0.5) * P, (t.y + 0.55) * P); });
  }
  return { veri: c.toDataURL('image/jpeg', 0.86), P, gen: c.width, yuk: c.height };
}

function znPanelHTML() {
  const S = znSecenek();
  const grup = (k, T) => `<div class="zn-grup"><div class="zn-et">${T.ad}</div><div class="zn-sec">${T.s.map(([v, a]) => { const ac = T.coklu ? S[k].includes(v) : S[k] === v; return `<button type="button" class="${ac ? 'aktif' : ''}" data-zn="${k}" data-v="${v}">${a}</button>`; }).join('')}</div></div>`;
  const Z = ZN.son;
  return `<h3>🏰 Rastgele zindan üretici</h3>
    <div class="zn-duzen"><div class="zn-secenekler">${ZN_ANA.map(k => grup(k, ZN_SECENEK[k])).join('')}
      <div class="zn-dugmeler"><button type="button" class="dugme" data-zn-eylem="uret">🎲 Başka bir tane</button><button type="button" class="dugme ana" data-zn-eylem="uygula"${Z ? '' : ' disabled'}>✔ Haritaya koy</button></div>
      <details class="ks-kat" data-katlanir="zindan"${(dm.katlar || {}).zindan ? ' open' : ''}><summary>⚙ Daha fazla ayar</summary>${Object.entries(ZN_SECENEK).filter(([k]) => !ZN_ANA.includes(k)).map(([k, T]) => grup(k, T)).join('')}
      <label class="zn-k"><input type="checkbox" data-zn-yer${dm.zindanYerlestir !== false ? ' checked' : ''}> Oyuncuları girişe (G), inisiyatifteki yaratıkları diğer odalara yerleştir</label>
      <label class="zn-k"><input type="checkbox" data-zn-ayar="zindanBekle"${dm.zindanBekle !== false ? ' checked' : ''}> Üretilen yaratıkları odalarına ⏸ beklemede koy (siz sokana kadar savaşa girmezler)</label>
      <label class="zn-k"><input type="checkbox" data-zn-ayar="zindanSes"${dm.zindanSes !== false ? ' checked' : ''}> Çeşme ve çukura yaklaşınca su sesi duyulsun</label>
      <label class="zn-k"><input type="checkbox" data-zn-defter${dm.zindanNot !== false ? ' checked' : ''}> Oda içeriğini Kampanya defterine not olarak yaz</label>
      <label class="zn-k"><input type="checkbox" data-zn-sis${dm.zindanSis !== false ? ' checked' : ''}> Savaş sisiyle başla (oyuncular yalnızca gördükleri yerleri bilir)</label>
      <label class="zn-k"><input type="checkbox" data-zn-ayar="zindanHat"${dm.zindanHat !== false ? ' checked' : ''}> Sisliyken duvarlar ve kapalı kapılar görüşü kessin (kapalıysa girilen oda tümüyle açılır)</label></details></div>
      <div class="zn-onizleme">${Z ? `<img src="${Z.cizim.veri}" alt="Zindan önizlemesi"><small>${Z.odalar.length} oda · ${Z.kapilar.length} kapı · ${Z.W}×${Z.H} kare (${Z.W * 5}×${Z.H * 5} ft) · tohum ${Z.tohum}. <b>G</b> giriş odası, sayılar oda numarası (haritada yalnızca DM görür; isterseniz oyunculara açabilirsiniz).${Z.gizliKapi.length || Z.tuzaklar.length ? ` Sarı kesikli kare: gizli kapı (${Z.gizliKapi.length}), ⚠: koridor tuzağı (${Z.tuzaklar.length}); oyunculara görünmezler.` : ''}</small><p class="zn-not-ipucu">✎ Oda notlarına tıklayıp kendi notunuzu yazabilir ya da değiştirebilirsiniz; haritaya uygulayınca bunlar kullanılır.</p><ol class="zn-icerik">${Z.odalar.map((o, i) => { const x = (Z.icerik || [])[i]; return `<li><b>${i ? i : 'G'}</b><textarea data-zn-not="${i}" rows="1" maxlength="600" placeholder="${i ? 'Oda ' + i : 'Giriş'} için not yazın…" aria-label="${i ? 'Oda ' + i : 'Giriş'} notu">${esc((x && x.metin) || '')}</textarea></li>`; }).join('')}</ol>` : '<p class="bilgi">Seçenekleri ayarlayıp <b>Zindan üret</b> düğmesine basın. Beğenmezseniz yeniden üretin; beğendiğinizi haritaya uygulayın.</p>'}</div></div>`;
}
function znAc() { if (!ZN.son) znUretVeCiz(); modalAc(znPanelHTML()); const k = document.querySelector('#modal .modal-kutu'); if (k) k.classList.add('zn-modal'); }
function znYenile() { const ic = document.getElementById('modal-icerik'); if (ic && document.querySelector('.zn-duzen')) ic.innerHTML = znPanelHTML(); }
function znUretVeCiz() {
  const tohum = (Math.random() * 1e9) >>> 0;
  const Z = znUret(znSecenek(), tohum); if (!Z) { alert('Bu seçeneklerle oda yerleştirilemedi; oda boyutunu küçültün ya da zindanı büyütün.'); return; }
  znIcerik(Z, znSecenek()); Z.cizim = znCiz(Z, true); ZN.son = Z; znYenile();
}
/* eşyadan gelen ses (yaklaştıkça artar) */
const ZN_SES = { cesme: { t: 'dere', r: 40, v: 70 }, cukur: { t: 'dere', r: 25, v: 40 } };
/* üretilen yaratıkları odalarına beklemede yerleştirir; konan sayıyı verir */
function znBeklet(Z, H, dolu, R) {
  const adlar = new Set([...dm.ini.liste, ...H.bekleyen, ...(H.npcJeton || [])].map(x => x && x.ad).concat(dm.karakterler.map(k => k.ch.ad))); let say = 0;
  /* odaya sığmayanlar için: giriş dışındaki bütün zemin */
  const giris = new Set(Z.odalar[0].hucre.map(c => c.join())); const zemin = []; for (let q = 0; q < Z.H; q++) for (let p = 0; p < Z.W; p++) if (Z.G[q][p] > 0 && !giris.has(p + ',' + q)) zemin.push([p, q]); const ZS = new Set(zemin.map(c => c.join())); (Z.gizliKapi || []).forEach(c => ZS.delete(c[0] + ',' + c[1]));
  (Z.icerik || []).forEach((x, i) => {
    const o = Z.odalar[i]; if (!o || !x.yaratik || !x.yaratik.length) return;
    const m = o.hucre[Math.floor(R() * o.hucre.length)]; const L = o.hucre.slice().sort((a, b) => Math.hypot(a[0] - m[0], a[1] - m[1]) - Math.hypot(b[0] - m[0], b[1] - m[1])); const S = new Set(o.hucre.map(c => c.join()));
    x.yaratik.forEach(({ yad, adet }) => {
      const y = yaratikBul(yad); if (!y) return; const b = hrYaratikBoy(y.ad);
      const uyar = ([cx, cy], bos, T = S) => { for (let a = 0; a < b; a++) for (let c = 0; c < b; c++) { const h = (cx + a) + ',' + (cy + c); if (!T.has(h) || (bos && dolu.has(h))) return false; } return true; };
      for (let n = 1, k = 0; k < adet; n++) {
        const ad = `${y.ad} ${n}`; if (adlar.has(ad)) continue; k++; adlar.add(ad); say++;
        const z = { ad, bonus: yIni(y), hp: y.hp, maxhp: y.hp, zs: y.zs, not: `Oda ${i}`, yad: y.ad, durumlar: [], oda: i }; if (x.tur === 'son' && typeof efsBilgi === 'function' && efsBilgi(z)) z.inde = true;
        H.bekleyen.push(z); if (H.gizli) delete H.gizli[ad];
        const c = L.find(h => uyar(h, true)) || zemin.filter(h => uyar(h, true, ZS)).sort((p, q) => Math.hypot(p[0] - m[0], p[1] - m[1]) - Math.hypot(q[0] - m[0], q[1] - m[1]))[0] || L.find(h => uyar(h, false)) || L[0]; H.konum[ad] = [c[0], c[1]]; for (let a = 0; a < b; a++) for (let d = 0; d < b; d++) dolu.add((c[0] + a) + ',' + (c[1] + d));
        x.eklendi = true;
      }
    });
  });
  return say;
}
function znUygula() {
  const Z = ZN.son; if (!Z) return;
  const H = hxDm();
  const B0 = (H.bekleyen || []).length;
  if ((H.resimId || H.esyalar.length || H.cizimler.length || H.isaretler.length || (H.igneler || []).length || (H.duvarlar || []).length || B0) && !confirm(`Mevcut haritanın resmi, duvarları, eşyaları, çizimleri, işaretleri ve iğneleri${B0 ? ` ile beklemedeki ${B0} yaratık` : ''} silinip yerine bu zindan konsun mu? (Saklamak için önce sahne olarak kaydedin.)`)) return;
  const id = 'z' + Date.now().toString(36);
  const yalin = znCiz(Z, false); // oda numaraları resme değil ayrı katmana
  HR.resim = yalin.veri; HR.resimId = id;
  Object.assign(H, { resimId: id, gen: yalin.gen, yuk: yalin.yuk, hucre: yalin.P, ox: 0, oy: 0, izgara: false, esyalar: [], cizimler: [], isaretler: [], igneler: [], alanlar: [], bekleyen: [] });
  H.zindan = { resimId: id, W: Z.W, H: Z.H, g: Array.from(Z.G, r => Array.from(r).join('')).join(''), oda: Z.odalar.map(o => o.hucre.map(([x, y]) => y * 1000 + x)), icerik: Z.icerik || [] };
  /* resimdeki kapılar: kapalı başlayan, ✋ ile açılıp kapanan kapı parçaları (görüş bunlara uyar) */
  H.duvarlar = (Z.kapilar || []).map(([x, y, dx, dy], i) => { const id = 'zk' + Date.now().toString(36) + i; return dx ? { id, x1: x + (dx > 0 ? 1 : 0), y1: y, x2: x + (dx > 0 ? 1 : 0), y2: y + 1, k: true, a: false, z: 1 } : { id, x1: x, y1: y + (dy > 0 ? 1 : 0), x2: x + 1, y2: y + (dy > 0 ? 1 : 0), k: true, a: false, z: 1 }; });
  H.duvarSurum = (H.duvarSurum || 0) + 1;
  H.odaEtiket = Z.odalar.map((o, i) => [o.etiket[0], o.etiket[1], i === 0 ? 'G' : String(i)]);
  const iid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const zk = Z.gizliZk || 13;
  (Z.gizliKapi || []).forEach(([x, y]) => H.isaretler.push({ id: iid(), t: 'gkapi', x, y, w: 1, h: 1, gizli: true, not: `Bilgelik (Algı) KZ ${zk} ile fark edilir (aktif aramada otomatik).` }));
  (Z.tuzaklar || []).forEach(t => H.isaretler.push({ id: iid(), t: 'tuzak', x: t.x, y: t.y, w: 1, h: 1, gizli: true, not: t.metin || '' }));
  const R2 = znRastgele(Z.tohum ^ 0x77); const dolu = new Set();
  const esyaKoy = (t, c, ek) => { H.esyalar.push(Object.assign({ id: iid(), t, x: c[0], y: c[1], w: 1, h: 1, r: 0 }, ek)); dolu.add(c[0] + ',' + c[1]); };
  (Z.icerik || []).forEach((x, i) => {
    const o = Z.odalar[i]; if (!o || !o.hucre.length) return;
    const yer = () => { const L = o.hucre.filter(c => !dolu.has(c[0] + ',' + c[1])); return (L.length ? L : o.hucre)[Math.floor(R2() * (L.length || o.hucre.length))]; };
    if (x.tuzak) { const c = yer(); H.isaretler.push({ id: iid(), t: 'tuzak', x: c[0], y: c[1], w: 1, h: 1, gizli: true, not: x.tuzak }); }
    if (x.esya && HE_ESYA[x.esya]) {
      const c = yer(), ek = {}; const ses = dm.zindanSes !== false && ZN_SES[x.esya]; if (ses) ek.ses = Object.assign({}, ses);
      if (x.esya === 'calı') ek.isik = { r: 5, l: 15, c: '#5aa9ff', s: 'nabiz' }; if (x.esya === 'tabut') ek.isik = { r: 0, l: 10, c: '#6bdc5a', s: 'nabiz' };
      if (x.esya === 'ates') ek.isik = { r: 0, l: 10, c: '#ff6a2c', s: 'titreme' }; // sönmüş ateşin közü
      esyaKoy(x.esya, c, ek);
    }
  });
  /* meşaleler: odanın duvar dibine; simgesini yalnızca DM görür, ışığını herkes */
  const isik = znSecenek().isik; const duvarDibi = ([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !(Z.G[y + b] && Z.G[y + b][x + a]));
  if (isik !== 'yok') Z.odalar.forEach((o, i) => {
    let n = isik === 'cok' ? Math.min(3, 1 + Math.floor(o.hucre.length / 30)) : i === 0 || R2() < 0.35 ? 1 : 0;
    const L = o.hucre.filter(c => duvarDibi(c) && !dolu.has(c[0] + ',' + c[1])); const kon = [];
    while (n-- > 0 && L.length && H.esyalar.length < 75) {
      const aday = Array.from({ length: 6 }, () => L[Math.floor(R2() * L.length)]); const uz = c => Math.min(99, ...kon.map(k => Math.hypot(k[0] - c[0], k[1] - c[1])));
      const c = aday.sort((a, b) => uz(b) - uz(a))[0]; kon.push(c); L.splice(L.indexOf(c), 1); esyaKoy('isik', c, { isik: { r: 20, l: 20, c: '#ff9a3c', s: 'titreme' } });
    }
  });
  /* odaların yaratıkları: savaşa girmeden kendi odasında bekler */
  const bekSay = dm.zindanBekle !== false ? znBeklet(Z, H, dolu, R2) : 0;
  if (dm.zindanNot !== false && Z.icerik && Z.icerik.length && typeof dfYeni === 'function') {
    const satir = Z.icerik.map((x, i) => `${i ? 'Oda ' + i : 'G (giriş)'}: ${x.metin}`);
    const tz = (Z.tuzaklar || []).map(t => '• ' + t.metin);
    const df = dfYeni('yer', `Zindan #${Z.tohum % 10000}`, satir.join('\n') + (Z.gizliKapi.length ? `\n\nGizli kapı: ${Z.gizliKapi.length} (haritada sarı kesikli; yalnızca DM görür).` : '') + (tz.length ? '\n\nKoridor tuzakları:\n' + tz.join('\n') : ''));
    H.zindan.defter = df.id;
  }
  H.sisA = []; H.sis = dm.zindanSis !== false; H.gorusModu = dm.zindanHat !== false ? 'hat' : 'oda';
  if (typeof HS !== 'undefined') { HS.sonKonum = ''; HS.gorA = ''; HS.arr = null; }
  try { hrResimSakla(id, yalin.veri); } catch (e) { alert('Zindan resmi tarayıcı belleğine sığmadı: bu oturumda kullanılabilir ama sayfa yenilenince yeniden üretmeniz gerekir.'); }
  if (dm.zindanYerlestir !== false) {
    const bk = new Set(H.bekleyen.map(x => x.ad)); const J = hrDmJetonlar().filter(j => !bk.has(j.ad)); J.forEach(j => { delete H.konum[j.ad]; });
    const yerles = (j, odalar) => {
      const b = j.boy || 1;
      for (const o of odalar) for (const [x, y] of o.hucre) {
        let uy = true;
        for (let a = 0; a < b && uy; a++) for (let c = 0; c < b; c++) { const X = x + a, Y = y + c; if (!(Z.G[Y] && Z.G[Y][X] === 1) || dolu.has(X + ',' + Y)) { uy = false; break; } }
        if (uy) { for (let a = 0; a < b; a++) for (let c = 0; c < b; c++) dolu.add((x + a) + ',' + (y + c)); H.konum[j.ad] = [x, y]; return; }
      }
    };
    const diger = Z.odalar.slice(1);
    J.filter(j => j.oyuncu).forEach(j => yerles(j, [Z.odalar[0], ...diger]));
    J.filter(j => !j.oyuncu).forEach((j, i) => { const s = diger.length ? (i * 7 + 3) % diger.length : 0; yerles(j, diger.length ? [...diger.slice(s), ...diger.slice(0, s)] : Z.odalar); });
  }
  if (HR.dmKok) HR.dmKok._g = null;
  dm.masaPop = ''; // yeni harita pencerenin altında kalmasın
  document.getElementById('modal').hidden = true;
  kayitEkle({ kim: 'DM', ne: '🏰 Rastgele zindan haritaya uygulandı', detay: `${Z.odalar.length} oda, ${Z.kapilar.length} kapı${bekSay ? `, ${bekSay} yaratık odalarında bekliyor` : ''}`, toplam: '🗺' });
  dmKaydet(); if (dm.sekme !== 'masa' && dm.sekme !== 'harita') dm.sekme = 'masa'; ciz();
}
document.addEventListener('click', e => {
  if (typeof dm === 'undefined') return;
  if (e.target.closest('[data-zn-ac]')) { znAc(); return; }
  const s = e.target.closest('[data-zn]');
  if (s) {
    const S = znSecenek(); const k = s.dataset.zn, v = s.dataset.v;
    if (ZN_SECENEK[k].coklu) { const L = S[k].includes(v) ? S[k].filter(x => x !== v) : [...S[k], v]; S[k] = L.length ? L : [v]; } else S[k] = v;
    dm.zindanSecenek = S; dmKaydet(); if (k !== 'isik' && !(ZN.son && ZN.son.elle)) znUretVeCiz(); else znYenile(); return; // notları elle yazılmış zindan korunur
  }
  const a = e.target.closest('[data-zn-eylem]');
  if (a) { if (a.dataset.znEylem === 'uret') znUretVeCiz(); else znUygula(); }
});
document.addEventListener('change', e => { if (typeof dm === 'undefined' || !e.target.matches) return; if (e.target.matches('[data-zn-yer]')) { dm.zindanYerlestir = e.target.checked; dmKaydet(); } if (e.target.matches('[data-zn-ayar]')) { dm[e.target.dataset.znAyar] = e.target.checked; dmKaydet(); } if (e.target.matches('[data-zn-sis]')) { dm.zindanSis = e.target.checked; dmKaydet(); } if (e.target.matches('[data-zn-defter]')) { dm.zindanNot = e.target.checked; dmKaydet(); } });

/* DM oda notlarını düzenler: üretici önizlemesi (henüz uygulanmamış) ve haritadaki Zindan odaları paneli */
function znNotBoy(t) { t.style.height = 'auto'; t.style.height = Math.min(160, t.scrollHeight + 2) + 'px'; }
document.addEventListener('input', e => {
  const t = e.target; if (!t.matches) return;
  if (t.matches('[data-zn-not]')) {
    const Z = ZN.son; if (!Z) return; const i = +t.dataset.znNot; Z.icerik = Z.icerik || [];
    while (Z.icerik.length <= i) Z.icerik.push({ tur: Z.icerik.length ? 'bos' : 'giris', metin: '' });
    Z.icerik[i].metin = t.value; Z.elle = true; znNotBoy(t);
  } else if (t.matches('[data-zo-not]') && typeof dm !== 'undefined') {
    const H = hrDm(); const x = H.zindan && H.zindan.icerik && H.zindan.icerik[+t.dataset.zoNot]; if (!x) return;
    x.metin = t.value; znNotBoy(t); clearTimeout(znNotBoy._z); znNotBoy._z = setTimeout(dmKaydet, 400);
  }
});
document.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('[data-zn-not], [data-zo-not]')) znNotBoy(e.target); });
new MutationObserver(() => document.querySelectorAll('[data-zn-not], [data-zo-not]').forEach(t => { if (!t._boy) { t._boy = 1; znNotBoy(t); } })).observe(document.body, { childList: true, subtree: true });
