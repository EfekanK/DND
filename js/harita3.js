/* Harita ekleri 2 (harita2.js'in üstüne):
   - savaş sisi: oyuncular yalnızca DM'in açtığı yerleri görür (fırçayla alan aç/kapat, odaya tıkla, oyuncu
     jetonları girdikleri odayı / çevresini kendiliğinden açar). Sisin içindeki yaratık, eşya ve işaretler
     oyunculara hiç gönderilmez.
   - oda numaraları (rastgele zindan): resme çizilmez, ayrı katmandır; DM her zaman görür, oyuncular yalnızca
     DM izin verirse (ve oda açıksa) görür.
   Veri: dm.harita.sis (açık mı), sisA (açılan kareler: y*1000+x), sisOto, zindan {resimId,W,H,g,oda}, odaEtiket [[x,y,yazı]], odaNoGoster */
'use strict';

const HS = { arr: null, set: null, odaKaynak: null, odaHar: null, sonKonum: '', gor: null, gorA: '' };
const HS_ISIK = { ates: 6, fener: 6, mum: 2 }; // eşya ışık yarıçapı (kare)

/* gizli (bulunmamış) gizli kapılar ve zindan duvarları görüşü keser */
function hsGizliKapilar(H) { const S = new Set(); (H.isaretler || []).forEach(m => { if (m.t === 'gkapi' && m.gizli) for (let a = 0; a < (m.w || 1); a++) for (let b = 0; b < (m.h || 1); b++) S.add((m.y + b) * 1000 + m.x + a); }); return S; }
function hsOpak(H) {
  const Z = H.zindan; const gk = hsGizliKapilar(H);
  if (!Z) return n => gk.has(n);
  return n => { const x = n % 1000, y = (n - x) / 1000; return x >= Z.W || y >= Z.H || Z.g[y * Z.W + x] === '0' || gk.has(n); };
}
function hsHat(H) { return H.gorusModu === 'hat'; }
/* DM'in çizdiği duvarlar ve kapalı kapılar (kare köşesi koordinatlarında doğru parçaları) */
function hsKesisir(p1x, p1y, p2x, p2y, q1x, q1y, q2x, q2y) {
  const o = (ax, ay, bx, by, cx, cy) => Math.sign((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
  const a = o(p1x, p1y, p2x, p2y, q1x, q1y), b = o(p1x, p1y, p2x, p2y, q2x, q2y), c = o(q1x, q1y, q2x, q2y, p1x, p1y), d = o(q1x, q1y, q2x, q2y, p2x, p2y);
  if (a === 0 && b === 0) return false;
  return a !== b && c !== d;
}
function hsKesici(H, x0, y0, R) {
  const L = (H.duvarlar || []).filter(d => !(d.k && d.a) && d.t !== 'gorunmez' && Math.max(d.x1, d.x2) >= x0 - R && Math.min(d.x1, d.x2) <= x0 + R + 1 && Math.max(d.y1, d.y2) >= y0 - R && Math.min(d.y1, d.y2) <= y0 + R + 1);
  if (!L.length) return null;
  /* tam üstünde durulan duvar kör etmesin; duvarın üstünden geçtiği kare iki yandan da görünsün */
  { const cx = x0 + 0.5, cy = y0 + 0.5; for (let i = L.length - 1; i >= 0; i--) if (dvUzaklik(cx, cy, L[i]) < 0.02) L.splice(i, 1); }
  const kisa = f => (ax, ay, bx, by) => f(ax, ay, ax + (bx - ax) * 0.985, ay + (by - ay) * 0.985);
  if (!L.some(d => d.t === 'pencere' || d.t === 'agac')) return kisa((ax, ay, bx, by) => L.some(d => hsKesisir(ax, ay, bx, by, d.x1, d.y1, d.x2, d.y2)));
  /* pencere: ötesinde yalnızca 10 ft görünür · ağaçlık: ilk çizginin arkası görünür, ikincisinin görünmez */
  return kisa((ax, ay, bx, by) => {
    const uz = Math.max(Math.abs(bx - ax), Math.abs(by - ay)); const agac = [];
    for (const d of L) {
      if (!hsKesisir(ax, ay, bx, by, d.x1, d.y1, d.x2, d.y2)) continue;
      if (d.t !== 'pencere' && d.t !== 'agac') return true;
      const ex = d.x2 - d.x1, ey = d.y2 - d.y1; const pay = (bx - ax) * ey - (by - ay) * ex; if (!pay) continue;
      const t = ((d.x1 - ax) * ey - (d.y1 - ay) * ex) / pay;
      if (d.t === 'pencere') { if ((1 - t) * uz > 2) return true; continue; }
      if (!agac.some(z => Math.abs(z - t) < 1e-6)) agac.push(t);
      if (agac.length > 1) return true;
    }
    return false;
  });
}
function hsLOS(x0, y0, R, opak, out, kes) {
  const R2 = R * R + R;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    if (dx * dx + dy * dy > R2) continue;
    const X = x0 + dx, Y = y0 + dy; if (X < 0 || Y < 0) continue;
    const n = Math.max(Math.abs(dx), Math.abs(dy)) * 3; let ok = true;
    for (let i = 1; i < n; i++) {
      const t = i / n; const cx = Math.floor(x0 + 0.5 + dx * t), cy = Math.floor(y0 + 0.5 + dy * t);
      if (cx === X && cy === Y) break; if (cx === x0 && cy === y0) continue;
      if (opak(cy * 1000 + cx)) { ok = false; break; }
    }
    if (ok && kes && kes(x0 + 0.5, y0 + 0.5, X + 0.5, Y + 0.5)) ok = false;
    if (ok) out.add(Y * 1000 + X);
  }
  return out;
}
function hsKaranlikGorus(c) {
  try {
    const irk = IRKLAR[c.irk]; if (!irk) return 0; const alt = irk.altirklar && (irk.altirklar[c.altirk] || null);
    let en = 0; [irk, alt].forEach(o => (o && o.ozellikler || []).forEach(([ad, m]) => { if (/Karanlık Görüş/i.test(ad)) { const f = /(\d+)\s*ft/.exec(m); en = Math.max(en, f ? +f[1] : 60); } }));
    return en;
  } catch (e) { return 0; }
}
function hsYaricap(H, j) {
  const gunduz = !H.zindan && typeof hvEvre === 'function' && ['Gündüz', 'Şafak'].includes(hvEvre(hvZaman(H.zaman).dk).ad);
  if (gunduz) return 24;
  const k = (dm.karakterler || []).find(k => k.ch && k.ch.ad === j.ad);
  const yr = !k && j.yoldas && typeof yaratikBul === 'function' ? yaratikBul(j.yad) : null; const kg = yr && /karanlık görüş\s*(\d+)/i.exec(yr.duyu || '');
  const dv = k ? hsKaranlikGorus(k.ch) : kg ? +kg[1] : 0;
  const isik = H.isikFt == null ? 40 : Math.max(0, +H.isikFt || 0);
  return Math.max(1, Math.min(24, Math.round(Math.max(dv, isik, 5) / 5)));
}
/* oyuncu jetonlarının şu an gördüğü kareler (görüş hattı + ışık kaynakları) */
/* bir görünüm hazırlanırken jetonlar değişmez: görüş her jeton için yeniden hesaplanmasın */
function hsDonuk(H, f) { const once = HS.don; HS.don = { H, M: new Map() }; try { return f(); } finally { HS.don = once; } }
function hsGorusHesap(H) {
  const D = HS.don && HS.don.H === H ? HS.don.M : null, kd = D && hsKisi(H); if (D && D.has(kd)) return D.get(kd);
  const V = hsGorusBul(H); if (D) D.set(kd, V); return V;
}
function hsGorusBul(H) {
  const J = hsBakan(H);
  const isiklar = typeof isListe === 'function' ? isListe(H) : (H.esyalar || []).filter(x => HS_ISIK[x.t]).map(x => ({ t: x.t, x: x.x, y: x.y, r: HS_ISIK[x.t] })).concat(typeof hsJetonIsiklar === 'function' ? hsJetonIsiklar(H) : []);
  const gk = (H.isaretler || []).filter(m => m.t === 'gkapi' && m.gizli).map(m => m.x + ',' + m.y).join(';');
  const anahtar = [H.resimId, H.isikFt, H.duvarSurum || 0, H.zaman && H.zaman.dk, J.map(j => j.ad + ':' + j.x + ',' + j.y).join(';'), isiklar.map(x => x.t + x.r + ':' + x.x + ',' + x.y + (x.aci < 360 ? 'a' + x.aci + 'y' + x.yon : '')).join(';'), gk].join('|');
  if (HS.gorA === '' || !HS.gorM) { HS.gorM = new Map(); HS.gorA = 'v'; }
  const kim = hsKisi(H), hazir = HS.gorM.get(kim); if (hazir && hazir.a === anahtar) return hazir.V;
  const opak = hsOpak(H); const V = new Set();
  const isikli = new Set(); isiklar.forEach(x => {
    if (!(x.aci < 360)) { hsLOS(x.x, x.y, x.r, opak, isikli, hsKesici(H, x.x, x.y, x.r)); return; }
    hsLOS(x.x, x.y, x.r, opak, new Set(), hsKesici(H, x.x, x.y, x.r)).forEach(n => { const a = n % 1000, b = (n - a) / 1000; if (isKoniIcinde(x, a - x.x, b - x.y)) isikli.add(n); });
  });
  J.forEach(j => {
    const b = j.boy || 1;
    for (let a = 0; a < b; a++) for (let c = 0; c < b; c++) {
      const R0 = hsYaricap(H, j);
      hsLOS(j.x + a, j.y + c, R0, opak, V, hsKesici(H, j.x + a, j.y + c, R0));
      if (isikli.size) { const uzak = hsLOS(j.x + a, j.y + c, 24, opak, new Set(), hsKesici(H, j.x + a, j.y + c, 24)); uzak.forEach(n => { if (isikli.has(n)) V.add(n); }); }
    }
  });
  HS.gorM.set(kim, { a: anahtar, V }); return V;
}
/* ---- kişiye özel sis (H.sisKisi): her oyuncu yalnızca kendi jetonunun ve yoldaşının gördüğünü, kendi keşfettiğini görür.
   H.sisA ortak alan (DM'in açtığı), H.sisK[oyuncu] kişinin keşfettiği (sıkıştırılmış aralıklar) */
function hsKimlik(j) { return j.oyuncu ? j.esId || 'ad:' + j.ad : j.yoldas ? j.sahip : ''; }
function hsKisi(H) { return H.sisKisi && typeof KISI !== 'undefined' ? KISI.id : ''; }
function hsBakan(H) { const kim = hsKisi(H); return hrDmJetonlar().filter(j => (j.oyuncu || (j.yoldas && !j.dustu)) && (!kim || hsKimlik(j) === kim)); }
function hsSar(S) { const L = [...S].sort((a, b) => a - b); const o = []; for (let i = 0; i < L.length;) { let n = 1; while (L[i + n] === L[i] + n) n++; o.push(L[i].toString(36) + (n > 1 ? '.' + n.toString(36) : '')); i += n; } return o.join(','); }
function hsCoz(t) { const S = new Set(); if (typeof t === 'string' && t) t.split(',').forEach(p => { const [a, n] = p.split('.'); const b = parseInt(a, 36), u = n ? parseInt(n, 36) : 1; if (Number.isFinite(b) && u < 1000) for (let i = 0; i < u; i++) S.add(b + i); }); return S; }
/* bakılan kişiye (DM'e: herkese) açılmış kareler */
function hsGorSet(H) {
  const S = hsSet(H); if (!H.sisKisi) return S; const K = H.sisK || {}, kim = hsKisi(H);
  const t = (kim ? [K[kim] || ''] : Object.values(K)).join(';'); const M = HS.gs = HS.gs || new Map(); const h = M.get(kim);
  if (h && h.S === S && h.n === HS.yaz && h.t === t) return h.V;
  const V = new Set(S); (kim ? [K[kim]] : Object.values(K)).forEach(p => hsCoz(p).forEach(n => V.add(n))); M.set(kim, { S, n: HS.yaz, t, V }); return V;
}
function hsOtoKisi(H) {
  const hat = hsHat(H); if (!hat && H.sisOto === false) return; H.sisK = H.sisK || {};
  if (HS.sonKonum === '') { HS.sonK = {}; HS.sonKonum = 'kisi'; } HS.sonK = HS.sonK || {}; let d = false; const once = KISI.id;
  try {
    [...new Set(hrDmJetonlar().map(hsKimlik).filter(Boolean))].forEach(kim => {
      KISI.id = kim; let V;
      if (hat) V = hsGorusHesap(H);
      else { const J = hsBakan(H), a = H.resimId + '|' + J.map(j => j.ad + ':' + j.x + ',' + j.y).join(';'); if (HS.sonK[kim] === a) return; HS.sonK[kim] = a; V = new Set(); J.forEach(j => { const b = j.boy || 1; for (let p = 0; p < b; p++) for (let q = 0; q < b; q++) hsGorunen(H, j.x + p, j.y + q).forEach(n => V.add(n)); }); }
      const G = hsGorSet(H); let yeni = null; V.forEach(n => { if (!G.has(n)) (yeni = yeni || hsCoz(H.sisK[kim])).add(n); }); if (yeni) { H.sisK[kim] = hsSar(yeni); d = true; }
    });
  } finally { KISI.id = once; }
  if (d) dmKaydet();
}
/* açınca grubun bildiği ortak kalır; kapatınca herkesin keşfettiği birleşir */
function hsKisiDegis(H, ac) { if (ac) { H.sisKisi = true; H.sisK = {}; } else { const S = hsSet(H); Object.values(H.sisK || {}).forEach(p => hsCoz(p).forEach(n => S.add(n))); hsYaz(H, S); delete H.sisKisi; delete H.sisK; HS.goz = ''; } HS.gs = null; HS.gorA = ''; HS.sonKonum = ''; }

function hsDm() {
  const H = hxDm();
  H.sisA = Array.isArray(H.sisA) ? H.sisA : [];
  if (H.zindan && H.zindan.resimId !== H.resimId) { delete H.zindan; H.odaEtiket = []; }
  H.odaEtiket = Array.isArray(H.odaEtiket) ? H.odaEtiket : [];
  return H;
}
function hsSet(H) { if (HS.arr !== H.sisA) { HS.arr = H.sisA; HS.set = new Set(H.sisA); } return HS.set; }
function hsYaz(H, S) { HS.yaz = (HS.yaz || 0) + 1; H.sisA = [...S]; HS.arr = H.sisA; HS.set = S; }
function hsBoyut(H) { const h = Math.max(10, +H.hucre || 50); const [W, Hh] = hrSahneBoyut(H); return [Math.max(1, Math.ceil((W - (+H.ox || 0)) / h)), Math.max(1, Math.ceil((Hh - (+H.oy || 0)) / h))]; }
function hsOdaHar(Z) {
  if (HS.odaKaynak !== Z) { HS.odaKaynak = Z; HS.odaHar = new Map(); (Z.oda || []).forEach((L, i) => L.forEach(n => HS.odaHar.set(n, i))); }
  return HS.odaHar;
}
/* iki komşu kare arasında kapalı bir kapı var mı (oda bazlı görüşte koridor taraması kapıda durur) */
function hsKapiArada(H, x, y, X, Y) {
  const L = H.duvarlar; if (!L || !L.length) return false;
  return L.some(d => d.k && !d.a && hsKesisir(x + 0.5, y + 0.5, X + 0.5, Y + 0.5, d.x1, d.y1, d.x2, d.y2));
}
/* (x,y) karesinde durana görünen yerler: zindanda oda (+ duvarları) ya da koridor çevresi; resimli haritada 30 ft */
function hsGorunen(H, x, y) {
  const C = new Set(); const Z = H.zindan;
  const sinir = L => { L.forEach(n => { const cx = n % 1000, cy = Math.floor(n / 1000); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (cx + a >= 0 && cy + b >= 0) C.add((cy + b) * 1000 + cx + a); }); };
  if (Z && x >= 0 && y >= 0 && x < Z.W && y < Z.H) {
    const har = hsOdaHar(Z); const n0 = y * 1000 + x; const oi = har.get(n0);
    if (oi !== undefined) { sinir(Z.oda[oi]); return C; }
    const gk = hsGizliKapilar(H);
    const zemin = (a, b) => a >= 0 && b >= 0 && a < Z.W && b < Z.H && Z.g[b * Z.W + a] !== '0' && !gk.has(b * 1000 + a);
    if (!zemin(x, y)) { sinir([n0]); return C; }
    const L = [n0]; const gor = new Set([n0]); let sinirdaki = [n0];
    for (let d = 0; d < 5 && sinirdaki.length; d++) {
      const yeni = [];
      sinirdaki.forEach(n => { const cx = n % 1000, cy = Math.floor(n / 1000); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const X = cx + a, Y = cy + b, m = Y * 1000 + X; if (gor.has(m) || !zemin(X, Y) || hsKapiArada(H, cx, cy, X, Y)) return; gor.add(m); L.push(m); if (!har.has(m)) yeni.push(m); }); });
      sinirdaki = yeni;
    }
    sinir(L); return C;
  }
  return hsLOS(x, y, 6, hsOpak(H), C, hsKesici(H, x, y, 6));
}
function hsAc(H, C) { const S = hsSet(H); let d = false; C.forEach(n => { if (!S.has(n)) { S.add(n); d = true; } }); if (d) hsYaz(H, S); return d; }
function hsKapat(H, C) { const S = hsSet(H); let d = false; C.forEach(n => { if (S.delete(n)) d = true; }); if (H.sisK) Object.keys(H.sisK).forEach(k => { const T = hsCoz(H.sisK[k]); let e = false; C.forEach(n => { if (T.delete(n)) e = true; }); if (e) { H.sisK[k] = hsSar(T); d = true; } }); if (d) hsYaz(H, S); return d; }
/* oyuncu jetonları bulundukları yeri açar */
function hsOto(H) {
  if (!H.sis) return;
  if (H.sisKisi) { hsOtoKisi(H); return; }
  if (hsHat(H)) { if (hsAc(H, hsGorusHesap(H))) dmKaydet(); return; }
  if (H.sisOto === false) return;
  const J = hsBakan(H);
  const anahtar = H.resimId + '|' + J.map(j => j.ad + ':' + j.x + ',' + j.y).join(';');
  if (anahtar === HS.sonKonum) return; HS.sonKonum = anahtar;
  let d = false;
  J.forEach(j => { const b = j.boy || 1; for (let a = 0; a < b; a++) for (let c = 0; c < b; c++) if (hsAc(H, hsGorunen(H, j.x + a, j.y + c))) d = true; });
  if (d) dmKaydet();
}
function hsBit(H) {
  const [c, r] = hsBoyut(H); const S = hsGorSet(H); let b = '';
  const V = hsHat(H) ? hsGorusHesap(H) : null;
  for (let y = 0; y < r; y++) for (let x = 0; x < c; x++) { const n = y * 1000 + x; b += V ? (V.has(n) ? '2' : S.has(n) ? '1' : '0') : (S.has(n) ? '1' : '0'); }
  return V ? { c, r, b, hat: true } : { c, r, b };
}
function hsGorunurMu(H, j) {
  if (!H.sis) return true;
  if (!hsHat(H)) return hsAcikMi(H, j.x, j.y, j.boy);
  const V = hsGorusHesap(H); const b = j.boy || 1;
  for (let a = 0; a < b; a++) for (let c = 0; c < b; c++) if (V.has((j.y + c) * 1000 + j.x + a)) return true;
  return false;
}
function hsAcikMi(H, x, y, boy) { const S = hsGorSet(H); const b = boy || 1; for (let a = 0; a < b; a++) for (let c = 0; c < b; c++) if (S.has((y + c) * 1000 + x + a)) return true; return false; }
function hsAlanAcik(H, x, y, w, h) { const S = hsGorSet(H); for (let a = 0; a < w; a++) for (let c = 0; c < h; c++) if (S.has((y + c) * 1000 + x + a)) return true; return false; }

if (typeof hrDmVeri === 'function') {
  const _v = hrDmVeri;
  hrDmVeri = function () {
    const H = hsDm(); hsOto(H);
    const d = _v.apply(this, arguments);
    if (HS.goz && !d.jetonlar.some(j => hsKimlik(j) === HS.goz)) HS.goz = '';
    return Object.assign(d, { sis: H.sis ? kisiIle(H.sisKisi ? HS.goz : '', () => hsBit(H)) : null, odaEtiket: H.odaEtiket, odaNoGoster: !!H.odaNoGoster });
  };
}
if (typeof haritaGorunum === 'function') {
  const _g = haritaGorunum;
  haritaGorunum = function () {
    const H = hsDm(); hsOto(H);
    const d = _g.apply(this, arguments); if (!d) return d;
    if (H.sis) {
      const kim = hsKisi(H); d.jetonlar = hsDonuk(H, () => d.jetonlar.filter(j => ((j.oyuncu || j.yoldas) && (!kim || hsKimlik(j) === kim)) || hsGorunurMu(H, j)));
      d.esyalar = (d.esyalar || []).filter(x => hsAlanAcik(H, x.x, x.y, x.w || 1, x.h || 1));
      d.isaretler = (d.isaretler || []).filter(m => hsAlanAcik(H, m.x, m.y, m.w || 1, m.h || 1));
      d.alanlar = (d.alanlar || []).map(z => Object.assign({}, z, { hucreler: (z.hucreler || []).filter(c => hsAcikMi(H, c[0], c[1], 1)) })).filter(z => z.hucreler.length);
      d.sis = hsBit(H);
    } else d.sis = null;
    d.odaEtiket = H.odaNoGoster ? H.odaEtiket.filter(e => !H.sis || hsAcikMi(H, e[0], e[1], 1)) : [];
    d.odaNoGoster = !!H.odaNoGoster;
    return d;
  };
}

/* ---------- katmanlar ---------- */
if (typeof hrKokOlustur === 'function') {
  const _k = hrKokOlustur;
  hrKokOlustur = function () {
    const k = _k.apply(this, arguments);
    k.querySelector('.hr-jetonlar').insertAdjacentHTML('beforebegin', '<canvas class="hr-sis" hidden></canvas><div class="hr-odano"></div>');
    k.addEventListener('change', e => hsDegisim(k, e));
    return k;
  };
}
if (typeof hrGuncelle === 'function') {
  const _u = hrGuncelle;
  hrGuncelle = function (k) { const r = _u.apply(this, arguments); try { hsCiz(k); } catch (er) { console.error(er); } return r; };
}
function hsCiz(k) {
  const d = k._d; if (!d) return;
  const h = Math.max(10, +d.hucre || 50), ox = +d.ox || 0, oy = +d.oy || 0;
  const dmMi = hxDmMi(k);
  const cv = k.querySelector('.hr-sis');
  const s = d.sis && typeof d.sis.b === 'string' && d.sis.c > 0 && d.sis.r > 0 && d.sis.b.length === d.sis.c * d.sis.r ? d.sis : null;
  if (!s) { cv.hidden = true; cv._a = ''; }
  else {
    const anahtar = s.c + 'x' + s.r + ':' + s.b + (dmMi ? 'd' : 'o') + (s.hat ? 'h' : '');
    if (cv._a !== anahtar) {
      cv._a = anahtar; cv.width = s.c; cv.height = s.r;
      const g = cv.getContext('2d'); const im = g.createImageData(s.c, s.r); const A = dmMi ? 150 : 255, Y = dmMi ? 60 : 150;
      for (let i = 0; i < s.b.length; i++) { const o = i * 4; const ch = s.b.charCodeAt(i); im.data[o] = 10; im.data[o + 1] = 9; im.data[o + 2] = 14; im.data[o + 3] = s.hat ? (ch === 50 ? 0 : ch === 49 ? Y : A) : (ch === 49 ? 0 : A); }
      g.putImageData(im, 0, 0);
    }
    Object.assign(cv.style, { left: ox + 'px', top: oy + 'px', width: s.c * h + 'px', height: s.r * h + 'px' });
    cv.hidden = false;
  }
  const et = (dmMi || d.odaNoGoster) ? (d.odaEtiket || []) : [];
  const html = et.map(([x, y, t]) => `<span class="${t === 'G' ? 'giris' : ''}${dmMi && !d.odaNoGoster ? ' dm-ozel' : ''}" style="left:${ox + (x + 0.5) * h}px;top:${oy + (y + 0.5) * h}px;width:${h * 0.72}px;height:${h * 0.72}px;font-size:${h * 0.36}px" title="${t === 'G' ? 'Giriş' : 'Oda ' + esc(t)}${dmMi && !d.odaNoGoster ? ' (oyuncular görmüyor)' : ''}">${esc(t)}</span>`).join('');
  const ol = k.querySelector('.hr-odano'); if (ol._h !== html) { ol._h = html; ol.innerHTML = html; }
  k.classList.toggle('hs-boya', !!(k._mod && k._mod.startsWith('sis')));
  const p = k.querySelector('.hx-panel');
  if (dmMi && !p.hidden && p.dataset.tur === 'sis') { const yeni = hsPanel(k); if (p._h !== yeni) { p._h = yeni; p.innerHTML = yeni; } }
}

/* ---------- DM araç çubuğu ve panel ---------- */
if (typeof hxAracHTML === 'function') {
  const _a = hxAracHTML;
  hxAracHTML = function (k, dmMi) {
    const h = _a.apply(this, arguments); if (!dmMi) return h;
    const b = `<button type="button" class="${k._mod && k._mod.startsWith('sis') ? 'aktif' : ''}" data-hs="panel" title="Savaş sisi ve oda numaraları">🌫</button>`;
    return h.replace('<button type="button" data-hx="temizle"', b + '<button type="button" data-hx="temizle"');
  };
}
function hsPanel(k) {
  const H = hsDm(); const m = k._mod;
  const mod = (v, a, t) => `<button type="button" class="dugme kucuk${m === v ? ' ana' : ''}" data-hs-mod="${v}" title="${t}">${a}</button>`;
  const sec = !H.sis ? 'yok' : H.sisKisi ? 'kisi' : 'grup';
  const sis = (v, ad, ac) => `<label class="hs-sec${sec === v ? ' secili' : ''}"><input type="radio" name="hs-sis" data-hs-ayar="sisSec" value="${v}"${sec === v ? ' checked' : ''}><span><b>${ad}</b><small>${ac}</small></span></label>`;
  return `<div class="hx-p-bas"><b>🌫 Savaş sisi</b><button type="button" data-hx="kapat" title="Kapat">×</button></div>
    <div class="hs-secler" role="radiogroup" aria-label="Oyuncular ne görsün">${sis('yok', 'Sis yok', 'Oyuncular haritanın tamamını görür.')}${sis('grup', 'Grup birlikte görür', 'Birinin gördüğünü herkes görür.')}${sis('kisi', 'Herkes kendi gördüğünü görür', 'Ayrılan oyuncu diğerlerinin gördüğünü görmez.')}</div>
    ${H.sis ? `${H.sisKisi ? `<div class="hx-p-sat"><label>Kimin gözünden bakayım: <select data-hs-goz><option value="">Herkes birlikte</option>${hrDmJetonlar().filter(j => j.oyuncu).map(j => `<option value="${esc(hsKimlik(j))}"${HS.goz === hsKimlik(j) ? ' selected' : ''}>${esc(j.ad)}</option>`).join('')}</select></label></div>` : ''}
    <b class="hs-bas">Elle aç, kapat</b>
    <div class="hx-p-sat">${mod('sisAc', '👁 Alan aç', 'Sürükleyerek dikdörtgen alanı aç')}${mod('sisKapat', '🌑 Alan kapat', 'Sürükleyerek alanı yeniden sisle')}${mod('sisOda', H.zindan ? '🚪 Oda aç / kapat' : '🔦 Çevreyi aç', H.zindan ? 'Odaya tıklayın: tüm odayı açar (açıksa kapatır)' : 'Tıkladığınız yerin 30 ft çevresini açar')}</div>
    <div class="hx-p-sat"><button type="button" class="dugme kucuk" data-hs="hepsiAc">Tümünü aç</button><button type="button" class="dugme kucuk" data-hs="hepsiKapat">Tümünü kapat</button></div>
    <p class="hx-p-not">Siz sisi yarı saydam görürsünüz; oyuncular için tamamen kapalıdır.</p>` : ''}
    ${H.sis || H.odaEtiket.length ? `<details class="hs-gel"${HS.gel ? ' open' : ''}><summary data-hs="gel">Gelişmiş ayarlar</summary>
    ${H.sis ? `<div class="hx-p-sat"><label>Görüş: <select data-hs-sec="gorusModu"><option value="oda"${hsHat(H) ? '' : ' selected'}>${H.zindan ? 'Oda bazlı' : 'Çevre (30 ft)'}</option><option value="hat"${hsHat(H) ? ' selected' : ''}>Görüş hattı (duvarlar keser)</option></select></label>
      ${hsHat(H) ? `<label>Grubun ışığı: <select data-hs-sec="isikFt">${[[0, 'Yok'], [10, 'Mum (10 ft)'], [40, 'Meşale (40 ft)'], [60, 'Fener (60 ft)']].map(([v, a]) => `<option value="${v}"${(H.isikFt == null ? 40 : +H.isikFt) === v ? ' selected' : ''}>${a}</option>`).join('')}</select></label>` : ''}</div>
    ${hsHat(H) ? `<p class="hx-p-not">Oyuncular jetonlarının gördüğü yeri açık, daha önce gördükleri yeri loş görür; loş yerdeki yaratıklar görünmez. Görüş: grubun ışığı ya da karanlık görüş (ırktan otomatik), hangisi uzunsa${H.zindan ? '' : '; gündüz 120 ft'}. 🔥 kamp ateşi, 🏮 fener, 🕯 mum ve 💡 ışık kaynağı çevresini aydınlatır (eşyaya tıklayıp 💡 ile ayarlayın). Bulunmamış gizli kapılar görüşü keser.</p>` : `<label class="hx-p-sat"><input type="checkbox" data-hs-ayar="sisOto"${H.sisOto !== false ? ' checked' : ''}> Oyuncu jetonları bulundukları ${H.zindan ? 'odayı ve koridoru' : 'yerin 30 ft çevresini'} kendiliğinden açsın</label>`}` : ''}
    ${H.odaEtiket.length ? `<label class="hx-p-sat"><input type="checkbox" data-hs-ayar="odaNoGoster"${H.odaNoGoster ? ' checked' : ''}> Oda numaralarını oyunculara göster${H.sis ? ' <small>(yalnızca açık odalarda)</small>' : ''}</label>` : ''}</details>` : ''}`;
}
if (typeof hxTik === 'function') {
  const _t = hxTik;
  hxTik = function (k, e) {
    const t = e.target.closest('[data-hs],[data-hs-mod]');
    if (!t || !hxDmMi(k)) return _t.apply(this, arguments);
    const H = hsDm(); const p = k.querySelector('.hx-panel');
    if (t.dataset.hsMod) { k._mod = k._mod === t.dataset.hsMod ? '' : t.dataset.hsMod; HX.secEsya = null; if (HR.arac) { HR.arac = null; } }
    else if (t.dataset.hs === 'panel') { if (!p.hidden && p.dataset.tur === 'sis') { p.hidden = true; if (k._mod.startsWith('sis')) k._mod = ''; } else { p.dataset.tur = 'sis'; p.hidden = false; p._h = ''; } }
    else if (t.dataset.hs === 'gel') { e.preventDefault(); HS.gel = !HS.gel; }
    else if (t.dataset.hs === 'hepsiAc') { const [c, r] = hsBoyut(H); const S = new Set(); for (let y = 0; y < r; y++) for (let x = 0; x < c; x++) S.add(y * 1000 + x); hsYaz(H, S); dmKaydet(); }
    else if (t.dataset.hs === 'hepsiKapat') { if (confirm('Haritanın tamamı yeniden sisle kaplansın mı? (Oyuncuların bulunduğu yer, otomatik açma açıksa hemen yeniden açılır.)')) { if (H.sisK) H.sisK = {}; hsYaz(H, new Set()); HS.sonKonum = ''; dmKaydet(); } }
    if (p.dataset.tur === 'sis' && !p.hidden) { p._h = hsPanel(k); p.innerHTML = p._h; }
    hrDmYenile();
  };
}
function hsDegisim(k, e) {
  if (e.target.matches && e.target.matches('[data-hs-goz]') && hxDmMi(k)) { HS.goz = e.target.value; hrDmYenile(); return; }
  const t = e.target; if (!t.dataset || !(t.dataset.hsAyar || t.dataset.hsSec) || !hxDmMi(k)) return;
  const H = hsDm();
  if (t.dataset.hsAyar === 'sisSec') { H.sis = t.value !== 'yok'; if (H.sis && (t.value === 'kisi') !== !!H.sisKisi) hsKisiDegis(H, t.value === 'kisi'); HS.sonKonum = ''; HS.goz = ''; if (!H.sis && k._mod.startsWith('sis')) k._mod = ''; }
  else if (t.dataset.hsSec) H[t.dataset.hsSec] = t.dataset.hsSec === 'isikFt' ? +t.value : t.value; else H[t.dataset.hsAyar] = t.checked;
  HS.gorA = '';
  if (t.dataset.hsAyar === 'sisOto') HS.sonKonum = '';
  dmKaydet(); const p = k.querySelector('.hx-panel'); p._h = hsPanel(k); p.innerHTML = p._h; hrDmYenile();
}

/* ---------- fırça: alan aç / kapat, oda aç ---------- */
if (typeof hxBas === 'function') {
  const _b = hxBas;
  hxBas = function (k, e) {
    if (!hxDmMi(k) || !k._mod || !k._mod.startsWith('sis') || !k._g || !k._d) return _b.apply(this, arguments);
    if (e.target.closest('.hx-arac, .hx-panel, .hv-rozet, .hr-zoom')) return true;
    if (e.pointerType === 'mouse' && e.button !== 0) return false;
    e.preventDefault();
    const H = hsDm(); const d = k._d, h = Math.max(10, +d.hucre || 50), ox = +d.ox || 0, oy = +d.oy || 0;
    const hucre = ev => { const [px, py] = hrSahneNokta(k, ev); return [Math.max(0, Math.floor((px - ox) / h)), Math.max(0, Math.floor((py - oy) / h))]; };
    const [x0, y0] = hucre(e);
    if (k._mod === 'sisOda') { hrBirakinca(e, () => {
      const C = hsGorunen(H, x0, y0);
      const oi = H.zindan ? hsOdaHar(H.zindan).get(y0 * 1000 + x0) : undefined;
      const ic = oi !== undefined ? H.zindan.oda[oi] : null;
      const S = hsGorSet(H);
      if (ic && ic.every(n => S.has(n))) hsKapat(H, new Set(ic)); else hsAc(H, C);
      dmKaydet(); hrDmYenile(); }); return true;
    }
    let x1 = x0, y1 = y0;
    const on = document.createElement('div'); on.className = 'hs-on' + (k._mod === 'sisKapat' ? ' kapat' : ''); k.querySelector('.hr-odano').appendChild(on);
    const kutu = () => { const x = Math.min(x0, x1), y = Math.min(y0, y1), w = Math.abs(x1 - x0) + 1, hh = Math.abs(y1 - y0) + 1; Object.assign(on.style, { left: ox + x * h + 'px', top: oy + y * h + 'px', width: w * h + 'px', height: hh * h + 'px' }); return { x, y, w, h: hh }; };
    kutu();
    const hareket = ev => { [x1, y1] = hucre(ev); kutu(); };
    const son = ev => {
      window.removeEventListener('pointermove', hareket); window.removeEventListener('pointerup', son); window.removeEventListener('pointercancel', son);
      const r = kutu(); on.remove(); if (ev.type === 'pointercancel') return; const C = new Set();
      for (let a = 0; a < Math.min(r.w, 300); a++) for (let b = 0; b < Math.min(r.h, 300); b++) C.add((r.y + b) * 1000 + r.x + a);
      if (k._mod === 'sisKapat') { hsKapat(H, C); HS.sonKonum = 'elle'; } else hsAc(H, C);
      dmKaydet(); hrDmYenile();
    };
    window.addEventListener('pointermove', hareket); window.addEventListener('pointerup', son); window.addEventListener('pointercancel', son);
    return true;
  };
}
