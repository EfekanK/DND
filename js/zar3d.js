/* =====================================================================
   Ekrana düşen üç boyutlu zarlar. Yuvarlanma önceden hesaplanır (yerçekimi,
   sekme, zarların birbirine çarpması), hangi yüzün üstte kalacağı bulunur ve
   gerçek sonuç o yüze yazılır; böylece zar hep kayıttaki sayıda durur.
   ===================================================================== */
'use strict';
const Z3 = { zar: [], sekil: {}, tuval: null, kare: 0, solma: 0 };
const v3 = {
  top: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], cik: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], kat: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  ic: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], dis: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  boy: a => Math.hypot(a[0], a[1], a[2]), bir: a => { const n = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / n, a[1] / n, a[2] / n]; },
};
/* dördey: [w, x, y, z] */
const z3Carp = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
const z3Birim = q => { const n = Math.hypot(...q) || 1; return q.map(x => x / n); };
const z3Don = (q, v) => { const u = [q[1], q[2], q[3]], t = v3.kat(v3.dis(u, v), 2); return v3.top(v3.top(v, v3.kat(t, q[0])), v3.dis(u, t)); };
const z3Eksen = (e, a) => { const s = Math.sin(a / 2), b = v3.bir(e); return [Math.cos(a / 2), b[0] * s, b[1] * s, b[2] * s]; };

/* köşelerden dışbükey cisim: aynı düzlemdeki köşeler bir yüzdür */
function z3Cisim(K) {
  const Y = [], n = K.length;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) {
    let N = v3.dis(v3.cik(K[b], K[a]), v3.cik(K[c], K[a])); if (v3.boy(N) < 1e-6) continue; N = v3.bir(N); let d = v3.ic(N, K[a]); if (d < 0) { N = v3.kat(N, -1); d = -d; }
    if (K.some(k => v3.ic(N, k) > d + .004) || Y.some(y => v3.ic(y.n, N) > .999)) continue;
    const ks = K.map((k, i) => i).filter(i => v3.ic(N, K[i]) > d - .004), m = v3.kat(ks.reduce((t, i) => v3.top(t, K[i]), [0, 0, 0]), 1 / ks.length), x = v3.bir(v3.cik(K[ks[0]], m)), y = v3.dis(N, x);
    ks.sort((i, j) => Math.atan2(v3.ic(v3.cik(K[i], m), y), v3.ic(v3.cik(K[i], m), x)) - Math.atan2(v3.ic(v3.cik(K[j], m), y), v3.ic(v3.cik(K[j], m), x)));
    Y.push({ n: N, m, ks, d });
  }
  return { K, Y };
}
function z3Sekil(y) {
  if (Z3.sekil[y]) return Z3.sekil[y]; const f = (1 + Math.sqrt(5)) / 2, S = [-1, 1]; let K = [];
  if (y === 4) K = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
  else if (y === 8) S.forEach(s => K.push([s, 0, 0], [0, s, 0], [0, 0, s]));
  else if (y === 10) { for (let i = 0; i < 10; i++) K.push([Math.cos(i * Math.PI / 5), Math.sin(i * Math.PI / 5), i % 2 ? .1056 : -.1056]); K.push([0, 0, 1], [0, 0, -1]); }
  else if (y === 12) { S.forEach(a => S.forEach(b => { S.forEach(c => K.push([a, b, c])); K.push([0, a / f, b * f], [a / f, b * f, 0], [a * f, 0, b / f]); })); }
  else if (y === 20) S.forEach(a => S.forEach(b => K.push([0, a, b * f], [a, b * f, 0], [b * f, 0, a])));
  else S.forEach(a => S.forEach(b => S.forEach(c => K.push([a, b, c]))));
  const r = Math.max(...K.map(v3.boy)), c = z3Cisim(K.map(k => v3.kat(k, 1 / r))); c.yazi = { 4: .42, 6: .72, 8: .52, 10: .42, 12: .46, 20: .4 }[y] || .72;
  /* yazının dik duracağı yön: çok köşelide köşe, küpte kenar ortası, d10'da uç */
  c.Y.forEach(F => { const p = i => v3.cik(c.K[F.ks[i % F.ks.length]], F.m); F.ust = y === 10 ? [v3.bir(p(F.ks.findIndex(i => i > 9)))] : F.ks.map((_, i) => v3.bir(F.ks.length === 4 ? v3.top(p(i), p(i + 1)) : p(i))); });
  return (Z3.sekil[y] = c);
}

/* zarların düşeceği alan: yan panelin ve alt çubuğun dışı */
function z3Alan() {
  const W = innerWidth, H = innerHeight, A = { x0: W * .06, x1: W * .94, y0: H * .14, y1: Math.min(H * .84, H - 180) }, g = q => { const e = document.querySelector(q), r = e && e.getBoundingClientRect(); return r && r.width > 4 && r.height > 4 && (!e.checkVisibility || e.checkVisibility({ visibilityProperty: true })) ? r : null; };
  ['#zar-panel', '#zar-kaydi', '#dn-kart'].forEach(q => { const r = g(q); if (!r) return; if (r.width < W * .5 && r.left > W * .5) A.x1 = Math.min(A.x1, r.left - 10); else if (r.width >= W * .5 && r.top > H * .42) A.y1 = Math.min(A.y1, r.top - 6); });
  const sb = document.querySelector('#hr-oy:not([hidden]):not(.mini)') ? null : g('#savas-bar'); if (sb && sb.top > H * .4) A.y1 = Math.min(A.y1, sb.top - 110);
  if (A.x1 - A.x0 < 260) { A.x0 = W * .05; A.x1 = W * .95; } if (A.y1 - A.y0 < 200) { A.y0 = H * .08; A.y1 = Math.max(A.y1, A.y0 + 240); } return A;
}

/* bir atışın bütün yolunu hesaplar */
function z3Yuvarla(L, A, uzak) {
  const dt = 1 / 120, G = 3300, eski = Z3.zar.filter(z => z.son).map(z => ({ p: z.yol[z.yol.length - 1].p, r: z.r })), n = L.length, yon = uzak ? -1 : 1;
  L.forEach((z, i) => {
    const sag = Math.random() < .5 ? -1 : 1, x = (A.x0 + A.x1) / 2 - sag * (A.x1 - A.x0) * (.3 + Math.random() * .12), y = yon > 0 ? A.y1 - z.r * (1 + Math.random()) : A.y0 + z.r * (1 + Math.random());
    z.p = [Math.max(A.x0 + z.r, Math.min(A.x1 - z.r, x + (i - n / 2) * z.r * .9)), y, 170 + Math.random() * 130 + i * 14];
    const hx = (A.x0 + A.x1) / 2 + (Math.random() - .5) * (A.x1 - A.x0) * .5, hy = A.y0 + (A.y1 - A.y0) * (.35 + Math.random() * .3); z.v = [(hx - z.p[0]) * 1.5, (hy - z.p[1]) * 1.7, 120 + Math.random() * 160];
    z.w = [0, 0, 0].map(() => (Math.random() - .5) * 34); z.q = z3Birim([0, 0, 0, 0].map(() => Math.random() - .5)); z.yol = []; z.dur = 0;
  });
  const enCok = 300; let t = 0;
  for (; t < enCok; t++) {
    let hepsi = true; const sur = t > 130 ? Math.max(.9, 1 - (t - 130) * .0012) : 1;
    L.forEach(z => {
      z.v[2] -= G * dt; z.p = v3.top(z.p, v3.kat(z.v, dt)); const h = v3.boy(z.w); if (h > 1e-4) z.q = z3Birim(z3Carp(z3Eksen(z.w, h * dt), z.q));
      const I = .4 * z.r * z.r, K = z.c.K.map(k => v3.kat(z3Don(z.q, k), z.r)); let bat = 0;
      for (let tur = 0; tur < 3; tur++) K.forEach(r => {
        const d = z.p[2] + r[2]; if (d > .5) return; bat = Math.max(bat, -d); const u = v3.top(z.v, v3.dis(z.w, r)); if (u[2] >= 0) return;
        const rn = v3.dis(r, [0, 0, 1]), J = -(1 + (u[2] < -140 ? .42 : 0)) * u[2] / (1 + v3.ic(rn, rn) / I), th = Math.hypot(u[0], u[1]); let F = [0, 0, J];
        if (th > 1) { const e = [u[0] / th, u[1] / th, 0], rt = v3.dis(r, e), Jt = Math.min(.42 * J, th / (1 + v3.ic(rt, rt) / I)); F = [-e[0] * Jt, -e[1] * Jt, J]; }
        z.v = v3.top(z.v, F); z.w = v3.top(z.w, v3.kat(v3.dis(r, F), 1 / I));
      });
      z.p[2] += bat * .7; z.w = v3.kat(z.w, .996 * sur); if (t > 130) { z.v[0] *= sur; z.v[1] *= sur; }
      if (z.p[0] < A.x0 + z.r && z.v[0] < 0) z.v[0] *= -.55; if (z.p[0] > A.x1 - z.r && z.v[0] > 0) z.v[0] *= -.55; if (z.p[1] < A.y0 + z.r && z.v[1] < 0) z.v[1] *= -.55; if (z.p[1] > A.y1 - z.r && z.v[1] > 0) z.v[1] *= -.55;
    });
    const it = (a, b, ob) => { const f = v3.cik(a.p, b.p), u = v3.boy(f), m = (a.r + b.r) * .9; if (u >= m || !u) return; const e = v3.kat(f, 1 / u), g = v3.ic(ob ? v3.cik(a.v, b.v) : a.v, e), iz = v3.kat(e, (m - u) * (ob ? .5 : 1)); a.p = v3.top(a.p, iz); if (ob) b.p = v3.cik(b.p, iz); if (g < 0) { const j = v3.kat(e, -g * (ob ? .7 : 1.4)); a.v = v3.top(a.v, j); if (ob) b.v = v3.cik(b.v, j); } };
    for (let i = 0; i < n; i++) { for (let j = i + 1; j < n; j++) it(L[i], L[j], true); eski.forEach(b => it(L[i], b, false)); }
    L.forEach(z => { if (t % 2 === 0) z.yol.push({ p: z.p.slice(), q: z.q.slice() }); z.dur = v3.boy(z.v) < 55 && v3.boy(z.w) < 1.4 ? z.dur + 1 : 0; if (z.dur < 8) hepsi = false; }); if (hepsi && t > 60) break;
  }
  L.forEach(z => {
    /* son hâl: en üstteki yüz (d4'te köşe) tam yatay oturur */
    const son = z.yol[z.yol.length - 1], c = z.c, y4 = z.y === 4, yonler = y4 ? c.K.map(v3.bir) : c.Y.map(F => F.n); let ust = 0, en = -2; yonler.forEach((u, i) => { const h = z3Don(son.q, u)[2]; if (h > en) { en = h; ust = i; } });
    const u = z3Don(son.q, yonler[ust]), a = Math.acos(Math.max(-1, Math.min(1, u[2]))), oturan = a > 1e-3 ? z3Birim(z3Carp(z3Eksen(v3.dis(u, [0, 0, 1]), a), son.q)) : son.q;
    const alt = Math.min(...c.K.map(k => z3Don(oturan, k)[2])) * z.r;
    for (let i = 1; i <= 14; i++) { const s = i / 14, e = s * s * (3 - 2 * s), qq = a > 1e-3 ? z3Birim(z3Carp(z3Eksen(v3.dis(u, [0, 0, 1]), a * e), son.q)) : son.q; z.yol.push({ p: [son.p[0], son.p[1], son.p[2] + (-alt - son.p[2]) * e], q: qq }); }
    /* sayılar: gerçek sonuç üst yüze */
    const bas = z.y === 10 && z.on ? i => i * 10 : z.y === 10 && z.on === 0 ? i => i : i => i + 1; z.et = yonler.map((_, i) => bas(i)); if (![4, 6, 8, 10, 12, 20].includes(z.y)) z.et = yonler.map(() => 1 + Math.floor(Math.random() * z.y));
    const j = z.et.indexOf(z.n); if (j >= 0) z.et[j] = z.et[ust]; z.et[ust] = z.n; z.et = z.et.map(x => (z.on && x === 0 ? '00' : String(x))); z.ust = ust;
    /* duran sayı okunur dursun: bütün yol boyunca azar azar dönülür */
    const yu = y4 ? null : c.Y[ust].ust; let don = 0;
    if (yu) { let e2 = 9; yu.forEach((b, i) => { const g = z3Don(oturan, b), h = Math.atan2(-g[0], -g[1]), s = Math.abs(h); if (s < e2) { e2 = s; don = h; z.dik = i; } }); don += (Math.random() - .5) * .36; }
    const M = z.yol.length; if (don) z.yol.forEach((k, i) => { const s = Math.min(1, i / (M * .8)); k.q = z3Birim(z3Carp(z3Eksen([0, 0, 1], don * s), k.q)); });
  });
  return Math.max(...L.map(z => z.yol.length)) / 60 * 1000;
}

function z3Renk(h, k) { const m = /^#?([0-9a-f]{6})$/i.exec(h) || [0, '8e1c1c'], n = parseInt(m[1], 16), f = c => Math.max(0, Math.min(255, Math.round(k <= 1 ? c * k : c + (255 - c) * (k - 1)))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; }
function z3Ciz(simdi) {
  const T = Z3.tuval, W = innerWidth, H = innerHeight, dp = Math.min(2, devicePixelRatio || 1); if (T.width !== Math.round(W * dp) || T.height !== Math.round(H * dp)) { T.width = Math.round(W * dp); T.height = Math.round(H * dp); }
  const o = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--olcek')) || 1; T.style.width = W / o + 'px'; T.style.height = H / o + 'px';
  const x = T.getContext('2d'); x.setTransform(dp, 0, 0, dp, 0, 0); x.clearRect(0, 0, W, H); const C = 1500, isik = v3.bir([-.45, -.6, 1]);
  const px = p => { const k = C / Math.max(200, C - p[2]); return [W / 2 + (p[0] - W / 2) * k, H / 2 + (p[1] - H / 2) * k]; };
  Z3.zar = Z3.zar.filter(z => !z.biter || simdi < z.biter + 420); const D = Z3.zar.filter(z => simdi >= z.bas).map(z => { const i = Math.min(z.yol.length - 1, (simdi - z.bas) / 1000 * 60), a = z.yol[Math.floor(i)]; z.son = i >= z.yol.length - 1; return { z, a }; });
  const sac = z => (z.biter && simdi > z.biter ? Math.max(0, 1 - (simdi - z.biter) / 420) : 1) * (z.dus && z.son ? .38 : 1);
  D.forEach(({ z, a }) => { const h = Math.max(0, a.p[2] - z.r * .7), r = z.r * (1.12 + h / 260), g = [a.p[0] + 6 + h * .28, a.p[1] + 9 + h * .4]; x.globalAlpha = sac(z) * .5 / (1 + h / 110); const R = x.createRadialGradient(g[0], g[1], r * .3, g[0], g[1], r); R.addColorStop(0, '#000'); R.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = R; x.beginPath(); x.arc(g[0], g[1], r, 0, 7); x.fill(); });
  D.sort((a, b) => a.a.p[2] - b.a.p[2]).forEach(({ z, a }) => {
    x.globalAlpha = sac(z); const c = z.c, K = c.K.map(k => v3.top(a.p, v3.kat(z3Don(a.q, k), z.r))), E = K.map(px), goz = [W / 2, H / 2, C];
    if (z.son && z.krit) { const p = px(a.p), r = z.r * 1.75, R = x.createRadialGradient(p[0], p[1], z.r * .6, p[0], p[1], r); R.addColorStop(0, z.krit === 20 ? 'rgba(120,255,140,.75)' : 'rgba(255,70,60,.75)'); R.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = R; x.beginPath(); x.arc(p[0], p[1], r, 0, 7); x.fill(); }
    c.Y.forEach((F, fi) => {
      const n = z3Don(a.q, F.n), m = v3.top(a.p, v3.kat(z3Don(a.q, F.m), z.r)); if (v3.ic(n, v3.cik(goz, m)) <= 0) return; const l = Math.max(0, v3.ic(n, isik)), par = Math.pow(l, 14) * .3;
      x.beginPath(); F.ks.forEach((k, i) => (i ? x.lineTo(...E[k]) : x.moveTo(...E[k]))); x.closePath(); x.fillStyle = z3Renk(z.renk, .42 + .62 * l + par); x.fill(); x.lineJoin = 'round'; x.lineWidth = Math.max(1.2, z.r * .045); x.strokeStyle = z.kenar; x.stroke();
      const yaz = (s, mer, ust, b) => { const p0 = px(mer), sg = v3.dis(n, ust), pu = px(v3.top(mer, v3.kat(ust, b))), ps = px(v3.top(mer, v3.kat(sg, b))); x.save(); x.transform((ps[0] - p0[0]) / 20, (ps[1] - p0[1]) / 20, -(pu[0] - p0[0]) / 20, -(pu[1] - p0[1]) / 20, p0[0], p0[1]); x.fillStyle = z.yazi; x.font = '800 20px "Segoe UI", Roboto, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 0, 1); if (/^[69]$/.test(s) && z.y > 6) x.fillRect(-5, 10, 10, 1.8); x.restore(); };
      if (z.y === 4) F.ks.forEach(k => { const yn = v3.cik(c.K[k], F.m); yaz(z.et[k], v3.top(m, v3.kat(z3Don(a.q, yn), z.r * .5)), z3Don(a.q, v3.bir(yn)), z.r * c.yazi); });
      else { const b = F.ust[fi === z.ust ? z.dik || 0 : 0], ust = z3Don(a.q, b); yaz(z.et[fi], z.y === 10 ? v3.top(m, v3.kat(ust, -z.r * .06)) : m, ust, z.r * c.yazi * (z.et[fi].length > 1 && z.y !== 12 ? .86 : 1)); }
    });
  });
  x.globalAlpha = 1; if (Z3.zar.length) Z3.kare = requestAnimationFrame(z3Ciz); else { Z3.kare = 0; T.hidden = true; x.clearRect(0, 0, W, H); }
}
/* G: zarg.js'in atış kümeleri. Zarların durmasına kalan süreyi (ms) verir; çizilemiyorsa 0 */
function zar3dAt(G) {
  if (document.hidden) return 0; // Windows'ta animasyonları kapatanlar da aynı zarı görür; istemeyen 🎲 düğmesiyle kapatır
  if (!Z3.tuval) { const t = Z3.tuval = document.createElement('canvas'); t.id = 'zar3d'; t.setAttribute('aria-hidden', 'true'); document.body.appendChild(t); if (!t.getContext('2d')) return 0; }
  const A = z3Alan(), simdi = performance.now(), dar = Math.min(innerWidth, 1600), taban = Math.max(27, Math.min(46, dar * .02 + 19)); let en = 0; Z3.zar.forEach(z => { if (!z.biter || z.biter > simdi + 500) z.biter = Math.max(simdi + 500, z.bitis || 0); });
  G.forEach((g, gi) => {
    const st = typeof zrStil === 'function' ? zrStil(g.renk) : '', al = (k, v) => (new RegExp('--' + k + ':(#[0-9a-f]{6})', 'i').exec(st) || [0, v])[1], renk = al('zr', g.uzak ? '#1e4a6e' : '#8e1c1c'), yazi = al('zy', '#fff6e2'), kenar = al('zk', g.uzak ? '#9fd3ff' : '#f1c76b');
    const Z = []; g.zarlar.slice(0, 14).forEach(z => { const e = { y: z.y, n: z.n, dus: z.dus, krit: !z.dus && z.y === 20 && (z.n === 20 || z.n === 1) ? z.n : 0 }; if (z.y === 100) Z.push(Object.assign({}, e, { y: 10, on: 1, n: Math.floor(z.n % 100 / 10) * 10 }), Object.assign({}, e, { y: 10, on: 0, n: z.n % 10 })); else Z.push(e); });
    const r = taban * (Z.length > 9 ? .72 : Z.length > 5 ? .84 : 1) * (g.uzak ? .85 : 1), L = Z.map(z => Object.assign(z, { c: z3Sekil(z.y), r: r * (z.y === 4 ? 1.1 : z.y === 20 ? 1.08 : 1), renk, yazi, kenar }));
    const sure = z3Yuvarla(L, A, g.uzak); L.forEach(z => { z.bas = simdi + gi * 90; z.bitis = z.bas + sure; z.biter = z.bitis + 2300; Z3.zar.push(z); }); en = Math.max(en, sure + gi * 90);
  });
  Z3.tuval.hidden = false; if (!Z3.kare) Z3.kare = requestAnimationFrame(z3Ciz); return en;
}
