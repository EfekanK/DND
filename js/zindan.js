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
};
const ZN_VARSAYILAN = { boyut: 'orta', oda: 'biraz', odaBoy: 'standart', koridor: 'normal', koridorGen: '2', duzen: 'denge', kapi: 'biraz', sekil: ['kare', 'duzensiz'], puruz: 'yok' };
const ZN = { son: null };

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
  return { W, H, G, odalar: odalar.filter(o => o.hucre.length), kapilar, tohum };
}

function znCiz(Z, etiket = true) {
  const P = Math.max(20, Math.min(50, Math.floor(2000 / Math.max(Z.W, Z.H))));
  const c = document.createElement('canvas'); c.width = Z.W * P; c.height = Z.H * P; const g = c.getContext('2d');
  const R = znRastgele(Z.tohum ^ 0x9e37);
  const zemin = (x, y) => x >= 0 && y >= 0 && x < Z.W && y < Z.H && Z.G[y][x] > 0;
  g.fillStyle = '#211b15'; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1;
  for (let i = -c.height; i < c.width; i += 9) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + c.height, c.height); g.stroke(); }
  for (let y = 0; y < Z.H; y++) for (let x = 0; x < Z.W; x++) {
    if (Z.G[y][x]) continue;
    if (zemin(x + 1, y) || zemin(x - 1, y) || zemin(x, y + 1) || zemin(x, y - 1) || zemin(x + 1, y + 1) || zemin(x - 1, y - 1) || zemin(x + 1, y - 1) || zemin(x - 1, y + 1)) { g.fillStyle = '#3a3027'; g.fillRect(x * P, y * P, P, P); for (let n = 0; n < 3; n++) { g.fillStyle = `rgba(0,0,0,${0.15 + R() * 0.2})`; g.beginPath(); g.arc(x * P + R() * P, y * P + R() * P, 1 + R() * P * 0.12, 0, Math.PI * 2); g.fill(); } }
  }
  for (let y = 0; y < Z.H; y++) for (let x = 0; x < Z.W; x++) {
    const v = Z.G[y][x]; if (!v) continue;
    g.fillStyle = v === 2 ? '#ded1b3' : '#ebe1c9'; g.fillRect(x * P, y * P, P, P);
    if (R() < 0.08) { g.fillStyle = 'rgba(90,70,40,.12)'; g.beginPath(); g.arc(x * P + R() * P, y * P + R() * P, P * (0.1 + R() * 0.2), 0, Math.PI * 2); g.fill(); }
  }
  g.strokeStyle = 'rgba(60,45,25,.22)'; g.lineWidth = 1;
  for (let y = 0; y < Z.H; y++) for (let x = 0; x < Z.W; x++) if (Z.G[y][x]) { g.strokeRect(x * P + 0.5, y * P + 0.5, P, P); }
  g.strokeStyle = '#17110c'; g.lineWidth = Math.max(3, Math.round(P * 0.14)); g.lineCap = 'square'; g.beginPath();
  for (let y = 0; y < Z.H; y++) for (let x = 0; x < Z.W; x++) {
    if (!Z.G[y][x]) continue; const X = x * P, Y = y * P;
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
  return { veri: c.toDataURL('image/jpeg', 0.86), P, gen: c.width, yuk: c.height };
}

function znPanelHTML() {
  const S = znSecenek();
  const grup = (k, T) => `<div class="zn-grup"><div class="zn-et">${T.ad}</div><div class="zn-sec">${T.s.map(([v, a]) => { const ac = T.coklu ? S[k].includes(v) : S[k] === v; return `<button type="button" class="${ac ? 'aktif' : ''}" data-zn="${k}" data-v="${v}">${a}</button>`; }).join('')}</div></div>`;
  const Z = ZN.son;
  return `<h3>🏰 Rastgele zindan üretici</h3>
    <div class="zn-duzen"><div class="zn-secenekler">${Object.entries(ZN_SECENEK).map(([k, T]) => grup(k, T)).join('')}
      <label class="zn-k"><input type="checkbox" data-zn-yer${dm.zindanYerlestir !== false ? ' checked' : ''}> Oyuncuları girişe (G), yaratıkları diğer odalara yerleştir</label>
      <label class="zn-k"><input type="checkbox" data-zn-sis${dm.zindanSis !== false ? ' checked' : ''}> Savaş sisiyle başla (oyuncular yalnızca girdikleri odaları görür)</label>
      <div class="zn-dugmeler"><button type="button" class="dugme" data-zn-eylem="uret">🎲 ${Z ? 'Yeniden üret' : 'Zindan üret'}</button><button type="button" class="dugme ana" data-zn-eylem="uygula"${Z ? '' : ' disabled'}>✔ Haritaya uygula</button></div></div>
      <div class="zn-onizleme">${Z ? `<img src="${Z.cizim.veri}" alt="Zindan önizlemesi"><small>${Z.odalar.length} oda · ${Z.kapilar.length} kapı · ${Z.W}×${Z.H} kare (${Z.W * 5}×${Z.H * 5} ft) · tohum ${Z.tohum}. <b>G</b> giriş odası, sayılar oda numarası (haritada yalnızca DM görür; isterseniz oyunculara açabilirsiniz).</small>` : '<p class="bilgi">Seçenekleri ayarlayıp <b>Zindan üret</b> düğmesine basın. Beğenmezseniz yeniden üretin; beğendiğinizi haritaya uygulayın.</p>'}</div></div>`;
}
function znAc() { modalAc(znPanelHTML()); const k = document.querySelector('#modal .modal-kutu'); if (k) k.classList.add('zn-modal'); }
function znYenile() { const ic = document.getElementById('modal-icerik'); if (ic && document.querySelector('.zn-duzen')) ic.innerHTML = znPanelHTML(); }
function znUretVeCiz() {
  const tohum = (Math.random() * 1e9) >>> 0;
  const Z = znUret(znSecenek(), tohum); if (!Z) { alert('Bu seçeneklerle oda yerleştirilemedi; oda boyutunu küçültün ya da zindanı büyütün.'); return; }
  Z.cizim = znCiz(Z, true); ZN.son = Z; znYenile();
}
function znUygula() {
  const Z = ZN.son; if (!Z) return;
  const H = hxDm();
  if ((H.resimId || H.esyalar.length || H.cizimler.length || H.isaretler.length) && !confirm('Mevcut harita resmi, eşyalar, çizimler ve yer işaretleri bu zindanla değiştirilsin mi?')) return;
  const id = 'z' + Date.now().toString(36);
  const yalin = znCiz(Z, false); // oda numaraları resme değil ayrı katmana
  HR.resim = yalin.veri; HR.resimId = id;
  Object.assign(H, { resimId: id, gen: yalin.gen, yuk: yalin.yuk, hucre: yalin.P, ox: 0, oy: 0, izgara: false, esyalar: [], cizimler: [], isaretler: [] });
  H.zindan = { resimId: id, W: Z.W, H: Z.H, g: Array.from(Z.G, r => Array.from(r).join('')).join(''), oda: Z.odalar.map(o => o.hucre.map(([x, y]) => y * 1000 + x)) };
  H.odaEtiket = Z.odalar.map((o, i) => [o.etiket[0], o.etiket[1], i === 0 ? 'G' : String(i)]);
  H.sisA = []; H.sis = dm.zindanSis !== false;
  try { localStorage.setItem(HR_RESIM_ANAHTAR, JSON.stringify({ id, veri: yalin.veri })); } catch (e) { alert('Zindan resmi tarayıcı belleğine sığmadı: bu oturumda kullanılabilir ama sayfa yenilenince yeniden üretmeniz gerekir.'); }
  if (dm.zindanYerlestir !== false) {
    H.konum = {}; const J = hrDmJetonlar(); H.konum = {};
    const dolu = new Set();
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
  document.getElementById('modal').hidden = true;
  kayitEkle({ kim: 'DM', ne: '🏰 Rastgele zindan haritaya uygulandı', detay: `${Z.odalar.length} oda, ${Z.kapilar.length} kapı`, toplam: '🗺' });
  dmKaydet(); if (dm.sekme !== 'masa' && dm.sekme !== 'harita') dm.sekme = 'masa'; ciz();
}
document.addEventListener('click', e => {
  if (typeof dm === 'undefined') return;
  if (e.target.closest('[data-zn-ac]')) { znAc(); return; }
  const s = e.target.closest('[data-zn]');
  if (s) {
    const S = znSecenek(); const k = s.dataset.zn, v = s.dataset.v;
    if (ZN_SECENEK[k].coklu) { const L = S[k].includes(v) ? S[k].filter(x => x !== v) : [...S[k], v]; S[k] = L.length ? L : [v]; } else S[k] = v;
    dm.zindanSecenek = S; dmKaydet(); znYenile(); return;
  }
  const a = e.target.closest('[data-zn-eylem]');
  if (a) { if (a.dataset.znEylem === 'uret') znUretVeCiz(); else znUygula(); }
});
document.addEventListener('change', e => { if (typeof dm === 'undefined' || !e.target.matches) return; if (e.target.matches('[data-zn-yer]')) { dm.zindanYerlestir = e.target.checked; dmKaydet(); } if (e.target.matches('[data-zn-sis]')) { dm.zindanSis = e.target.checked; dmKaydet(); } });
