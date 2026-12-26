/* Savaş haritası ve jetonlar.
   DM bir harita resmi yükler (ya da boş ızgara kullanır); inisiyatifteki her kayıt bir jeton olur.
   Çevrimiçi oturumda harita oyunculara gider; oyuncu yalnızca kendi jetonunu taşır (DM onaylar ve herkese yayar). */
'use strict';

const HR_RESIM_ANAHTAR = 'dnd5e-harita-resim-v1';
const HR = { resim: '', resimId: '', dmKok: null, oyKok: null, istenen: '', istenZaman: 0 };
const HR_BOY = { Minik: 1, 'Küçük': 1, Orta: 1, 'Büyük': 2, Devasa: 3, Muazzam: 4 };
const HR_BOYLAR = [[0.5, 'Minik'], [1, 'Orta'], [2, 'Büyük'], [3, 'Devasa'], [4, 'Muazzam']];
/* yer işaretleri (DM boyar): renk, simge, kısa kural notu */
const HR_ISARET = {
  yag: { ad: 'Yağ (Grease)', ikon: '🛢', renk: 'rgba(150,110,20,.45)', not: 'Zorlu arazi; girince ya da turunu orada bitirince ÇEV kurtarması, başarısızsa yere düşer.' },
  alev: { ad: 'Alev', ikon: '🔥', renk: 'rgba(255,90,0,.45)', not: 'Yanan alan: girince ya da turunu orada bitirince ateş hasarı.' },
  buz: { ad: 'Buz', ikon: '🧊', renk: 'rgba(130,210,255,.5)', not: 'Kaygan zemin: zorlu arazi, ÇEV kurtarması ya da yere düşer.' },
  su: { ad: 'Su', ikon: '💧', renk: 'rgba(40,110,220,.35)', not: 'Su: yüzme (zorlu arazi) ya da derin su.' },
  zor: { ad: 'Zorlu arazi', ikon: '🪨', renk: 'rgba(120,80,40,.35)', not: 'Her 5 ft hareket 10 ft sayılır.' },
  karanlik: { ad: 'Karanlık', ikon: '🌑', renk: 'rgba(0,0,0,.6)', not: 'Görüş tümüyle kapalı: içeridekiler görülmez (kör sayılır).' },
  sis: { ad: 'Sis', ikon: '🌫', renk: 'rgba(210,210,210,.65)', not: 'Görüş tümüyle kapalı.' },
  isik: { ad: 'Işık', ikon: '💡', renk: 'rgba(255,240,120,.35)', not: 'Parlak ışık alanı.' },
  ag: { ad: 'Örümcek ağı', ikon: '🕸', renk: 'rgba(255,255,255,.6)', not: 'Zorlu arazi; girince ÇEV kurtarması ya da kısıtlanır.' },
  zehir: { ad: 'Zehirli bulut', ikon: '☠', renk: 'rgba(80,180,60,.45)', not: 'Girince ya da turunu orada bitirince DAY kurtarması / zehir hasarı.' },
  tuzak: { ad: 'Tuzak', ikon: '⚠', renk: 'rgba(200,0,0,.35)', not: 'Tuzak.' },
};

/* ---------- ortak çizim ---------- */
function hrEtiket(ad) {
  const m = String(ad || '?').trim().match(/^(.*?)\s*\(?(\d+)\)?$/);
  const govde = m ? m[1] : String(ad || '?'); const n = m ? m[2] : '';
  return (govde.split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, n ? 1 : 2) || '?').toLocaleUpperCase('tr-TR') + n;
}
function hrSahneBoyut(d) {
  const h = Math.max(10, +d.hucre || 50);
  return d.resimId && d.gen ? [d.gen, d.yuk] : [Math.round((+d.ox || 0) + h * 30), Math.round((+d.oy || 0) + h * 20)];
}
function hrKokOlustur() {
  const k = document.createElement('div'); k.className = 'hr-alan';
  k.innerHTML = `<div class="hr-sahne"><img class="hr-resim" alt="" draggable="false" hidden><div class="hr-izgara"></div><div class="hr-isaretler"></div><div class="hr-jetonlar"></div><svg class="hr-sablon" hidden></svg></div>
    <div class="hr-olcu" hidden></div>
    <div class="hr-zoom"><button type="button" data-hrz="+" title="Yakınlaştır">+</button><button type="button" data-hrz="-" title="Uzaklaştır">−</button><button type="button" data-hrz="0" title="Ekrana sığdır">⤢</button></div>`;
  k._g = null;
  k.addEventListener('wheel', e => { e.preventDefault(); hrZoom(k, e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); }, { passive: false });
  k.addEventListener('pointerdown', e => hrBas(k, e));
  k.addEventListener('pointermove', e => { if (HR.sablon && HR.sablon.kok === k && k._g) hrSablonCiz(k, hrSahneNokta(k, e)); });
  k.addEventListener('click', e => {
    const b = e.target.closest('[data-hrz]'); if (!b) return;
    const r = k.getBoundingClientRect();
    if (b.dataset.hrz === '0') { k._g = null; hrUygula(k); } else hrZoom(k, b.dataset.hrz === '+' ? 1.25 : 0.8, r.left + r.width / 2, r.top + r.height / 2);
  });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => hrBoyutDegisti(k)).observe(k);
  return k;
}
/* oyuncu haritası: soldaki inisiyatif paneli jetonları örtmesin diye sığdırırken bırakılan pay */
function hrSolPay(k, r) {
  if (k !== HR.oyKok) return 0; const p = document.getElementById('es-ini-yan'); if (!p) return 0;
  const q = p.getBoundingClientRect(); if (!q.width || !q.height || q.height < 90) return 0;
  const sag = (q.right - r.left) / r.o + 8; return q.left - r.left < 60 && sag > 0 && sag < r.width * 0.4 ? sag : 0;
}
/* DM masası (geniş ekran): haritanın üstünde yüzen panellerin payı [sol, üst, alt] */
function hrMasaPay(k, r) {
  const m = k.closest('.masa'), l = m && m.querySelector('.masa-sol'); if (!l || getComputedStyle(l).position !== 'absolute') return [0, 0, 0];
  const a = l.getBoundingClientRect(), c = m.querySelector('.masa-cubuk'), s = m.querySelector('.sh-sekmeler');
  const sol = a.width ? (a.right - r.left) / r.o + 8 : 0, ust = c ? (c.getBoundingClientRect().bottom - r.top) / r.o + 6 : 0, alt = s ? r.height - (s.getBoundingClientRect().top - r.top) / r.o + 6 : 0;
  return sol < r.width * .5 && ust + alt < r.height * .5 ? [sol, ust, alt] : [0, 0, 0];
}
function hrUygula(k) {
  const d = k._d; if (!d) return;
  const [W, H] = hrSahneBoyut(d);
  if (!k._g) {
    const r = hrRect(k); if (!r.width || !r.height) return;
    const [ms, ust, alt] = hrMasaPay(k, r); const sol = k._sol = ms || hrSolPay(k, r); const gen = r.width - sol, yuk = r.height - ust - alt;
    const z = Math.min(gen / W, yuk / H, 1.5) || 1; k._boyut = [k.offsetWidth, k.offsetHeight];
    k._g = { z, x: sol + (gen - W * z) / 2, y: ust + Math.max(0, (yuk - H * z) / 2) }; k._elle = false;
  }
  const s = k.querySelector('.hr-sahne');
  s.style.width = W + 'px'; s.style.height = H + 'px';
  s.style.transform = `translate(${k._g.x}px, ${k._g.y}px) scale(${k._g.z})`;
}
function hrZoom(k, f, cx, cy) {
  if (!k._g) return;
  const r = hrRect(k); const g = k._g;
  const nz = Math.min(6, Math.max(0.08, g.z * f));
  const px = (cx - r.left) / r.o, py = (cy - r.top) / r.o;
  g.x = px - (px - g.x) * nz / g.z; g.y = py - (py - g.y) * nz / g.z; g.z = nz;
  k._elle = true; hrUygula(k);
}
/* dokunmada iş parmak kalkınca yapılır (ikinci parmak gelirse vazgeçilir); farede hemen */
function hrBirakinca(e, f) {
  if (e.pointerType !== 'touch') { f(e); return; }
  const son = ev => { if (ev.pointerId !== e.pointerId) return; window.removeEventListener('pointerup', son); window.removeEventListener('pointercancel', son); if (ev.type === 'pointerup') f(ev); };
  window.addEventListener('pointerup', son); window.addEventListener('pointercancel', son);
}
/* iki parmak: yakınlaştır / uzaklaştır ve kaydır. İkinci parmak değince ilk parmağın başlattığı iş iptal edilir. */
const HR_PM = { k: null, P: new Map(), aktif: false, iptal: false };
window.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch') return; const M = HR_PM;
  const k = e.target.closest && e.target.closest('.hr-alan');
  if (e.isPrimary || M.k !== k) { if (M.aktif && !e.isPrimary) return; M.P.clear(); M.aktif = false; M.k = null; }
  if (!k || !k._g || e.target.closest('button, input, select, textarea, label, .hr-zoom, .hx-panel, .hx-arac, .es-ini-yan')) return;
  M.k = k; M.P.set(e.pointerId, [e.clientX, e.clientY]);
  if (M.P.size < 2) return;
  if (!M.aktif) {
    M.aktif = true; const ilk = [...M.P.keys()][0], n = M.P.get(ilk);
    M.iptal = true; try { window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: ilk, pointerType: 'touch', clientX: n[0], clientY: n[1] })); } finally { M.iptal = false; }
  }
  e.stopPropagation(); e.preventDefault();
}, { capture: true, passive: false });
window.addEventListener('pointermove', e => {
  const M = HR_PM; if (!M.P.has(e.pointerId)) return; const yeni = [e.clientX, e.clientY];
  if (!M.aktif) { M.P.set(e.pointerId, yeni); return; }
  const olc = () => { const [a, b] = [...M.P.values()]; return b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])] : [a[0], a[1], 0]; };
  const o = olc(); M.P.set(e.pointerId, yeni); const s = olc(); const k = M.k;
  e.stopImmediatePropagation(); if (!k || !k._g) return;
  const r = hrRect(k); k._g.x += (s[0] - o[0]) / r.o; k._g.y += (s[1] - o[1]) / r.o;
  hrZoom(k, o[2] > 10 && s[2] > 10 ? s[2] / o[2] : 1, s[0], s[1]);
}, true);
['pointerup', 'pointercancel'].forEach(t => window.addEventListener(t, e => {
  const M = HR_PM; if (M.iptal || !M.P.has(e.pointerId)) return;
  M.P.delete(e.pointerId); if (M.aktif) e.stopImmediatePropagation(); if (!M.P.size) { M.aktif = false; M.k = null; }
}, true));
/* pencere / panel boyutu değişince: elle kaydırılmadıysa yeniden sığdır, kaydırıldıysa ortayı koru */
function hrBoyutDegisti(k) {
  const w = k.offsetWidth, h = k.offsetHeight; if (!w || !h || !k._d) return;
  const e = k._boyut; k._boyut = [w, h]; if (!e || !k._g || (e[0] === w && e[1] === h) || k._suruk) return;
  if (k._elle) { k._g.x += (w - e[0]) / 2; k._g.y += (h - e[1]) / 2; hrUygula(k); return; }
  k._g = null; if (k === HR.oyKok) hrOyYenile(); else hrUygula(k);
}
/* d: { resimId, gen, yuk, hucre, ox, oy, izgara, jetonlar:[{ad,x,y,boy,oyuncu,sirada,ben,hedef,gizli,dustu,can:[hp,max],durumlar}] }
   sec: { tasinabilir(j), birak(j,x,y), tikla(j) } */
function hrGuncelle(k, d, resim, sec) {
  if (k._d && k._d.resimId !== d.resimId) k._g = null;
  k._d = d; k._sec = sec || {};
  const img = k.querySelector('.hr-resim');
  const kimlik = d.resimId && resim ? d.resimId : '';
  if (img._id !== kimlik) { img._id = kimlik; if (kimlik) img.src = resim; else img.removeAttribute('src'); img.hidden = !kimlik; }
  const h = Math.max(10, +d.hucre || 50); const iz = k.querySelector('.hr-izgara');
  iz.hidden = d.izgara === false;
  iz.style.backgroundSize = `${h}px ${h}px`; iz.style.backgroundPosition = `${+d.ox || 0}px ${+d.oy || 0}px`;
  hrIsaretCiz(k);
  if (!k._suruk) hrJetonCiz(k);
  k.classList.toggle('boyama', !!(k._sec.boya && k._sec.boya()));
  hrUygula(k);
}
function hrIsaretCiz(k) {
  const d = k._d, h = Math.max(10, +d.hucre || 50), ox = +d.ox || 0, oy = +d.oy || 0;
  k.querySelector('.hr-isaretler').innerHTML = (d.isaretler || []).map(m => { const T = HR_ISARET[m.t]; if (!T) return ''; const W = m.w * h, Hh = m.h * h; return `<div class="hr-isaret hr-i-${m.t}${m.gizli ? ' gizli' : ''}" style="left:${ox + m.x * h}px;top:${oy + m.y * h}px;width:${W}px;height:${Hh}px;background:${T.renk};font-size:${Math.max(10, Math.min(W, Hh) * 0.45)}px" title="${esc(T.ad + ': ' + T.not + (m.gizli ? ' (oyunculardan gizli)' : ''))}"><span>${T.ikon}</span></div>`; }).join('')
    + (d.alanlar || []).map(z => { const H = (z.hucreler || []).slice(0, 3000); if (!H.length) return ''; const mx = H.reduce((s, c) => s + c[0], 0) / H.length, my = H.reduce((s, c) => s + c[1], 0) / H.length; const orta = H.reduce((e, c) => Math.hypot(c[0] + 0.5 - mx - 0.5, c[1] + 0.5 - my - 0.5) < Math.hypot(e[0] - mx, e[1] - my) ? c : e, H[0]); const renk = /^rgba?\([\d.,\s]+\)$/.test(z.renk || '') ? z.renk : 'rgba(180,120,255,.3)';
      return H.map(c => `<div class="hr-alanetki" style="left:${ox + c[0] * h}px;top:${oy + c[1] * h}px;width:${h}px;height:${h}px;background:${renk};font-size:${Math.max(10, h * 0.5)}px" title="${esc(z.ad + (z.not ? ' · ' + z.not : ''))}">${c === orta ? `<span>${esc(z.ikon || '✨')}</span>` : ''}</div>`).join(''); }).join('');
}
function hrJetonCiz(k) {
  const d = k._d, h = Math.max(10, +d.hucre || 50), sec = k._sec || {};
  /* jeton öğeleri yeniden kullanılır: her güncellemede silinip baştan çizilirse görseller titrer, hareket atlar */
  const kap = k.querySelector('.hr-jetonlar'); const eski = k._jel && k._jelId === d.resimId ? k._jel : new Map(); const yeni = new Map(); let onceki = null;
  if (eski !== k._jel) kap.querySelectorAll('.hr-jeton').forEach(e => e.remove());
  (d.jetonlar || []).forEach((j, i) => {
    const s = (j.boy || 1) * h;
    const resim = typeof grGecerli === 'function' && grGecerli(j.resim) ? j.resim : typeof jrResim === 'function' ? jrResim(j.jr) : '';
    const no = resim && !j.oyuncu && !j.yoldas && /\s(\d{1,3})$/.exec(j.ad);
    const sinif = ['hr-jeton', j.oyuncu ? 'oyuncu' : j.yoldas ? 'yoldas' : 'canavar', j.kilit && 'kilitli', resim && 'resimli', j.sirada && 'sirada', j.ben && 'ben', j.gizli && 'gizli', j.dustu && 'dustu', j.hedef && 'hedef', sec.tasinabilir && sec.tasinabilir(j) && 'tasinir'].filter(Boolean).join(' ');
    const can = j.can ? `<span class="hr-can"><span style="width:${Math.max(0, Math.min(100, (+j.can[0] || 0) / (+j.can[1] || 1) * 100))}%"></span></span>` : '';
    const ipucu = `${j.ad}${j.can ? ` — ${j.can[0]}/${j.can[1]} CP` : ''}${(j.durumlar || []).length ? ' · ' + j.durumlar.join(', ') : ''}${j.gizli ? ' (oyunculardan gizli)' : ''}`;
    let anahtar = (j.oyuncu ? 'o:' : 'c:') + j.ad; while (yeni.has(anahtar)) anahtar += "'";
    const el = eski.get(anahtar) || document.createElement('div'); yeni.set(anahtar, el);
    el.className = sinif; el.dataset.i = i; el.title = ipucu;
    Object.assign(el.style, { left: (+d.ox || 0) + j.x * h + 'px', top: (+d.oy || 0) + j.y * h + 'px', width: s + 'px', height: s + 'px', fontSize: Math.max(9, Math.min(s * 0.34, 40)) + 'px' });
    if (el._resim !== resim) { el._resim = resim; el.style.backgroundImage = resim ? `url(${resim})` : ''; }
    el.innerHTML = `<span class="hr-harf">${esc(hrEtiket(j.ad))}</span>${no ? `<span class="hr-no">${no[1]}</span>` : ''}${can}${(j.durumlar || []).length ? '<span class="hr-durum">●</span>' : ''}<span class="hr-ad">${esc(j.ad)}</span>`;
    const yer = onceki ? onceki.nextSibling : kap.firstChild; if (yer !== el) kap.insertBefore(el, yer); onceki = el;
  });
  eski.forEach((el, a) => { if (yeni.get(a) !== el) el.remove(); });
  k._jel = yeni; k._jelId = d.resimId;
}
/* sayfa ölçeği (CSS zoom): görünür piksel → harita içindeki yerel piksel oranı */
function hrRect(k) { const r = k.getBoundingClientRect(); const o = (k.offsetWidth && r.width ? r.width / k.offsetWidth : 1) || 1; return { left: r.left, top: r.top, width: r.width / o, height: r.height / o, o }; }
function hrSahneNokta(k, e) { const r = hrRect(k); const g = k._g; return [((e.clientX - r.left) / r.o - g.x) / g.z, ((e.clientY - r.top) / r.o - g.y) / g.z]; }
function hrBas(k, e) {
  if (e.target.closest('.hr-zoom') || !k._g || !k._d) return;
  if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 1) return;
  e.preventDefault();
  if (HR.sablon && HR.sablon.kok === k && e.button === 0) {
    if (e.pointerType === 'touch') hrSablonCiz(k, hrSahneNokta(k, e)); // parmakla: sürükleyip nişan al, bırakınca yerleşir
    hrBirakinca(e, ev => { if (!HR.sablon || HR.sablon.kok !== k) return; const r = hrSablonCiz(k, hrSahneNokta(k, ev)); const S = HR.sablon; hrSablonKapat(); if (S.bitir) S.bitir(r ? r.adlar : [], r); }); return;
  }
  const bas = { x: e.clientX, y: e.clientY, oynadi: false };
  const dinle = (hareket0, bit) => {
    const hareket = ev => { if (ev.pointerId === e.pointerId) hareket0(ev); }; // ikinci parmak jetonu sıçratmasın
    const son = ev => { if (ev.pointerId !== e.pointerId) return; window.removeEventListener('pointermove', hareket); window.removeEventListener('pointerup', son); window.removeEventListener('pointercancel', son); bit(ev); };
    window.addEventListener('pointermove', hareket); window.addEventListener('pointerup', son); window.addEventListener('pointercancel', son);
  };
  if (e.button === 0 && k._sec.boya && k._sec.boya()) {
    const d = k._d, h = Math.max(10, +d.hucre || 50), ox = +d.ox || 0, oy = +d.oy || 0;
    const hucre = ev => { const [px, py] = hrSahneNokta(k, ev); return [Math.max(0, Math.floor((px - ox) / h)), Math.max(0, Math.floor((py - oy) / h))]; };
    const [x0, y0] = hucre(e); let x1 = x0, y1 = y0;
    const on = document.createElement('div'); on.className = 'hr-isaret-on'; k.querySelector('.hr-isaretler').appendChild(on);
    const kutu = () => { const x = Math.min(x0, x1), y = Math.min(y0, y1), w = Math.abs(x1 - x0) + 1, hh = Math.abs(y1 - y0) + 1; Object.assign(on.style, { left: ox + x * h + 'px', top: oy + y * h + 'px', width: w * h + 'px', height: hh * h + 'px' }); return { x, y, w, h: hh }; };
    kutu();
    dinle(ev => { [x1, y1] = hucre(ev); kutu(); }, ev => { const r = kutu(); on.remove(); if (ev.type !== 'pointercancel') k._sec.boyaBitir(r); });
    return;
  }
  const el = e.button === 0 && e.target.closest('.hr-jeton');
  if (el) {
    const d = k._d; const j = d.jetonlar[+el.dataset.i]; if (!j) return;
    const tas = !!(k._sec.tasinabilir && k._sec.tasinabilir(j));
    const h = Math.max(10, +d.hucre || 50); const ox = +d.ox || 0, oy = +d.oy || 0;
    const [sx, sy] = hrSahneNokta(k, e);
    const fx = sx - (ox + j.x * h), fy = sy - (oy + j.y * h);
    const [W, H] = hrSahneBoyut(d); const b = j.boy || 1;
    const maxX = Math.max(0, Math.floor((W - ox) / h) - b), maxY = Math.max(0, Math.floor((H - oy) / h) - b);
    let nx = j.x, ny = j.y;
    const maxFt = tas && k._sec.maxFt ? k._sec.maxFt(j) : null;
    const olcu = k.querySelector('.hr-olcu');
    dinle(ev => {
      if (!bas.oynadi && Math.hypot(ev.clientX - bas.x, ev.clientY - bas.y) < 4) return;
      bas.oynadi = true; if (!tas) return;
      k._suruk = true; el.classList.add('suruk');
      const [px, py] = hrSahneNokta(k, ev);
      el.style.left = (px - fx) + 'px'; el.style.top = (py - fy) + 'px';
      nx = Math.min(maxX, Math.max(0, Math.round((px - fx - ox) / h))); ny = Math.min(maxY, Math.max(0, Math.round((py - fy - oy) / h)));
      const ft = Math.max(Math.abs(nx - j.x), Math.abs(ny - j.y)) * 5; // 5e: her kare (çapraz dahil) 5 ft
      const r = hrRect(k);
      olcu.hidden = false; const yb = maxFt == null && k._sec.yur ? k._sec.yur(j) : null; // bu tur yürünen + sürüklenen / hız
      olcu.textContent = maxFt != null ? `${ft} ft · kalan ${Math.max(0, maxFt - ft)} ft` : yb ? `${ft} ft · bu tur ${yb.ft + ft} / ${yb.hiz} ft` : `${ft} ft`; const as = maxFt != null ? ft > maxFt : !!yb && yb.ft + ft > yb.hiz; olcu.classList.toggle('asim', as); el.classList.toggle('yur-asim', as);
      olcu.style.left = ((ev.clientX - r.left) / r.o + 16) + 'px'; olcu.style.top = ((ev.clientY - r.top) / r.o + 12) + 'px';
    }, ev => {
      olcu.hidden = true; olcu.classList.remove('asim'); el.classList.remove('yur-asim'); k._suruk = false;
      if (ev.type === 'pointercancel') { hrJetonCiz(k); return; } // iptal (ör. ikinci parmak): jeton yerine döner
      if (!bas.oynadi) { if (k._isrOldu) return; if (k._sec.tikla) k._sec.tikla(j); return; }
      const gitFt = Math.max(Math.abs(nx - j.x), Math.abs(ny - j.y)) * 5;
      if (tas && maxFt != null && gitFt > maxFt && (nx !== j.x || ny !== j.y)) { hrJetonCiz(k); if (k._sec.fazla) k._sec.fazla(gitFt, maxFt); return; }
      if (tas && (nx !== j.x || ny !== j.y) && k._sec.birak) { j.x = nx; j.y = ny; k._sec.birak(j, nx, ny); const g2 = k._d.jetonlar.find(z => z.ad === j.ad && !!z.oyuncu === !!j.oyuncu); if (g2) { g2.x = nx; g2.y = ny; } }
      hrJetonCiz(k);
    });
    return;
  }
  // boş alanı sürükleyince harita kayar
  const g = k._g; const gx = g.x, gy = g.y; const o = hrRect(k).o;
  k.classList.add('kayiyor');
  dinle(ev => { g.x = gx + (ev.clientX - bas.x) / o; g.y = gy + (ev.clientY - bas.y) / o; k._elle = true; hrUygula(k); }, () => k.classList.remove('kayiyor'));
}

/* ---------- DM tarafı ---------- */
if (typeof dm !== 'undefined') {
  try { const v = JSON.parse(localStorage.getItem(HR_RESIM_ANAHTAR) || 'null'); if (v && v.veri) { HR.resim = v.veri; HR.resimId = v.id; } } catch (e) { /* yok */ }
}
function hrDm() {
  if (!dm.harita) dm.harita = { resimId: '', gen: 0, yuk: 0, hucre: 50, ox: 0, oy: 0, izgara: true, paylas: true, konum: {}, gizli: {} };
  const H = dm.harita; H.konum = H.konum || {}; H.gizli = H.gizli || {}; H.isaretler = Array.isArray(H.isaretler) ? H.isaretler : []; H.boyEk = H.boyEk || {};
  return H;
}
function hrYaratikBoy(yad) {
  if (!yad) return 1;
  const y = yaratikBul(yad);
  return HR_BOY[y && String(y.tur || '').split(' ')[0]] || 1;
}
function hrDmJetonlar() {
  const H = hrDm(); const I = dm.ini || { liste: [], sira: 0 };
  const L = I.liste.length
    ? I.liste.map((x, i) => {
      const k = x.kid && kBul(x.kid);
      const hp = x.hp ?? x.maxhp;
      return { ad: x.ad, yad: x.yad || '', resim: typeof hxDmResim === 'function' ? hxDmResim(x, k) : '', oyuncu: !!k, esId: k ? k.ch.esId || null : null, sirada: i === I.sira, boy: k ? 1 : hrYaratikBoy(x.yad), can: !k && x.maxhp ? [hp, x.maxhp] : null, dustu: !k && x.maxhp && hp <= 0, durumlar: k ? kDurum(k).durumlar : (x.durumlar || []) };
    })
    : dm.karakterler.filter(k => k.ch && k.ch.ad).map(k => ({ ad: k.ch.ad, resim: typeof hxDmResim === 'function' ? hxDmResim({}, k) : '', oyuncu: true, esId: k.ch.esId || null, boy: 1, can: null, durumlar: kDurum(k).durumlar }));
  // savaş listesine henüz eklenmemiş ama oturuma bağlı oyuncuların jetonu da haritada kalsın
  if (I.liste.length && typeof ES !== 'undefined' && ES.dmMi && ES.baglantilar) { const bagli = new Set([...ES.baglantilar.values()].map(b => b.esId).filter(Boolean)); dm.karakterler.forEach(k => { if (k.ch && k.ch.ad && bagli.has(k.ch.esId) && !I.liste.some(x => x.kid === k.id) && !L.some(j => j.ad === k.ch.ad)) L.push({ ad: k.ch.ad, resim: typeof hxDmResim === 'function' ? hxDmResim({}, k) : '', oyuncu: true, esId: k.ch.esId, boy: 1, can: null, durumlar: kDurum(k).durumlar }); }); }
  // yerleşmemiş jetonları sol üstten boş karelere diz (büyük yaratıklar birden çok kare kaplar)
  const dolu = new Set(); const kapla = (x, y, b) => { for (let i = 0; i < b; i++) for (let j = 0; j < b; j++) dolu.add((x + i) + ',' + (y + j)); };
  const bos = (x, y, b) => { for (let i = 0; i < b; i++) for (let j = 0; j < b; j++) if (dolu.has((x + i) + ',' + (y + j))) return false; return true; };
  (H.bekleyen || []).forEach(x => { if (x && x.ad && !L.some(j => j.ad === x.ad)) { const hp = x.hp ?? x.maxhp; L.push({ ad: x.ad, yad: x.yad || '', resim: typeof hxDmResim === 'function' ? hxDmResim(x, null) : '', oyuncu: false, bekle: true, esId: null, boy: hrYaratikBoy(x.yad), can: x.maxhp ? [hp, x.maxhp] : null, dustu: hp === 0, durumlar: x.durumlar || [] }); } });
  (H.npcJeton || []).forEach(n => { if (n && n.ad && !L.some(j => j.ad === n.ad)) L.push({ ad: n.ad, yad: '', resim: typeof hxDmResim === 'function' ? hxDmResim({ ad: n.ad }, null) : '', oyuncu: false, npc: true, esId: null, boy: 1, can: null, durumlar: n.durumlar || [] }); });
  if (typeof yjEkle === 'function') yjEkle(L); // oyuncuların haritadaki yoldaşları
  if (typeof katSuz === 'function') katSuz(L); // başka kattaki jetonlar burada yok
  // görseli olmayan yaratığa türüne göre hazır resim
  if (typeof jrAnahtar === 'function') L.forEach(j => { if (!j.oyuncu && !j.npc && !j.resim) { const y = j.yad || hxKok(j.ad); j.jr = jrAnahtar(y, yaratikBul(y)); } });
  L.forEach(j => { if (H.boyEk[j.ad]) j.boy = H.boyEk[j.ad]; });
  L.forEach(j => { const p = H.konum[j.ad]; if (p) kapla(p[0], p[1], j.boy || 1); });
  const [W] = hrSahneBoyut(H); const sutun = Math.max(6, Math.floor((W - (+H.ox || 0)) / Math.max(10, +H.hucre || 50)));
  let yeni = false;
  L.forEach(j => {
    if (H.konum[j.ad]) return;
    if (j.yoldas && typeof yjYer === 'function') { const p = yjYer(H, L, j, bos); if (p) { H.konum[j.ad] = p; kapla(p[0], p[1], j.boy || 1); yeni = true; return; } }
    const b = j.boy || 1; let x = 1, y = j.oyuncu ? 1 : 4;
    while (!bos(x, y, b)) { x += 1; if (x + b > sutun - 1) { x = 1; y += 1; } }
    H.konum[j.ad] = [x, y]; kapla(x, y, b); yeni = true;
  });
  if (yeni) dmKaydet();
  L.forEach(j => { j.x = H.konum[j.ad][0]; j.y = H.konum[j.ad][1]; j.gizli = !j.oyuncu && !!H.gizli[j.ad]; if (H.kilit && H.kilit[j.ad]) j.kilit = true; });
  return L;
}
const hrDmSec = {
  tasinabilir: j => !j.kilit,
  boya: () => !!HR.arac,
  boyaBitir: r => {
    const H = hrDm();
    if (HR.arac === 'sil') H.isaretler = H.isaretler.filter(m => m.x + m.w <= r.x || r.x + r.w <= m.x || m.y + m.h <= r.y || r.y + r.h <= m.y);
    else if (HR_ISARET[HR.arac]) H.isaretler.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), t: HR.arac, x: r.x, y: r.y, w: Math.min(60, r.w), h: Math.min(60, r.h), gizli: !!HR.gizliBoya || HR.arac === 'tuzak' && HR.gizliBoya !== false });
    H.isaretler = H.isaretler.slice(-200); dmKaydet(); hrDmYenile();
  },
  birak: (j, x, y) => { const H = hrDm(); const eski = H.konum[j.ad]; H.konum[j.ad] = [x, y]; dmKaydet(); if (typeof tpFirsatKontrol === 'function') tpFirsatKontrol(hrDmJetonlar(), j.ad, eski); },
};
function hrDmVeri() { const H = hrDm(); const J = hrDmJetonlar(); return { resimId: H.resimId, gen: H.gen, yuk: H.yuk, hucre: H.hucre, ox: H.ox, oy: H.oy, izgara: H.izgara, isaretler: H.isaretler, jetonlar: J, alanlar: typeof alanGorunum === 'function' ? alanGorunum(J) : [] }; }
function hrDmYenile() { if (HR.dmKok && HR.dmKok.isConnected) hrGuncelle(HR.dmKok, hrDmVeri(), HR.resimId === hrDm().resimId ? HR.resim : '', hrDmSec); }
function haritaDmHTML() {
  const H = hrDm(); const J = hrDmJetonlar();
  const sayi = (k, et, min, max) => `<label>${et} <input type="number" data-hr-ayar="${k}" value="${+H[k] || 0}" min="${min}" max="${max}"></label>`;
  const bagli = typeof ES !== 'undefined' && ES.durum === 'acik';
  return `<div class="hr-arac">
      <label class="dugme ana">🖼 Harita resmi yükle<input type="file" accept="image/*" data-hr="resim" hidden></label>
      ${typeof znAc === 'function' ? '<button type="button" class="dugme ana" data-zn-ac title="Odalar, koridorlar ve kapılarla rastgele zindan haritası üretir">🏰 Rastgele zindan</button>' : ''}
      ${sayi('hucre', 'Kare (px)', 10, 400)} ${sayi('ox', 'Kaydır X', -400, 400)} ${sayi('oy', 'Y', -400, 400)}
      <label><input type="checkbox" data-hr-ayar="izgara"${H.izgara !== false ? ' checked' : ''}> Izgara</label>
      <label><input type="checkbox" data-hr-ayar="paylas"${H.paylas !== false ? ' checked' : ''}> Oyunculara göster</label>
      <label><input type="checkbox" data-es-ayar="canGoster"${dm.esCanGoster ? ' checked' : ''}> Canavar canını göster</label>
      <button type="button" class="dugme" data-hr="dagit" title="Tüm jetonları sol üste yeniden dizer">Jetonları dağıt</button>
      ${H.resimId ? '<button type="button" class="dugme" data-hr="kaldir">Resmi kaldır</button>' : ''}
    </div>
    <div class="hr-arac hr-isaret-arac"><b>Yer işareti:</b> ${Object.entries(HR_ISARET).map(([k, T]) => `<button type="button" class="dugme kucuk${HR.arac === k ? ' ana' : ''}" data-hr="arac" data-arac="${k}" title="${esc(T.not)}">${T.ikon} ${esc(T.ad.replace(/ \(.*\)/, ''))}</button>`).join('')}
      <button type="button" class="dugme kucuk${HR.arac === 'sil' ? ' ana' : ''}" data-hr="arac" data-arac="sil" title="Sürüklediğiniz alandaki işaretleri siler">🧽 Sil</button>
      ${HR.arac ? '<button type="button" class="dugme kucuk" data-hr="arac" data-arac="" title="Boyamayı bitir (jeton taşıma moduna dön)">✋ Bitti</button>' : ''}
      <label title="İşaret yalnızca DM'e görünür (tuzaklar varsayılan olarak gizlidir)"><input type="checkbox" data-hr="gizliBoya"${HR.gizliBoya ? ' checked' : ''}> gizli</label>
      ${H.isaretler.length ? `<button type="button" class="dugme kucuk" data-hr="isaretTemizle">Tüm işaretleri kaldır (${H.isaretler.length})</button>` : ''}
      ${HR.arac ? `<small>${HR.arac === 'sil' ? 'Silmek için alanı sürükleyin.' : 'Haritada kareleri sürükleyerek boyayın.'}</small>` : ''}</div>
    <div class="hr-duzen"><div class="hr-yer" id="hr-yer"></div>
      <aside class="hr-yan"><h4>Jetonlar</h4>${J.length ? `<ul>${J.map(j => `<li class="${j.sirada ? 'sirada' : ''}${j.dustu ? ' dustu' : ''}"><span class="hr-nokta ${j.oyuncu ? 'oyuncu' : j.yoldas ? 'yoldas' : 'canavar'}"></span><span class="hr-yan-ad">${esc(j.ad)}${j.can ? ` <small>${j.can[0]}/${j.can[1]}</small>` : ''}</span>${(() => { const i = HR_BOYLAR.findIndex(b => b[0] === (j.boy || 1)); return `<span class="hr-boy"><button type="button" class="dugme kucuk" data-hr="boy" data-ad="${esc(j.ad)}" data-yon="-1" title="Küçült (Reduce)"${i <= 0 ? ' disabled' : ''}>−</button><small>${esc((HR_BOYLAR[i] || [0, (j.boy || 1) + 'x'])[1])}</small><button type="button" class="dugme kucuk" data-hr="boy" data-ad="${esc(j.ad)}" data-yon="1" title="Büyüt (Enlarge)"${i >= HR_BOYLAR.length - 1 ? ' disabled' : ''}>+</button></span>`; })()}${typeof hxGorselDugme === 'function' ? hxGorselDugme(j) : ''}${j.oyuncu ? '' : `<button type="button" class="dugme kucuk" data-hr="gizle" data-ad="${esc(j.ad)}" title="Oyunculardan gizle / göster">${j.gizli ? '🚫' : '👁'}</button>`}</li>`).join('')}</ul>` : '<p><small>Gruba karakter ya da inisiyatife yaratık ekleyin; jetonları burada belirir.</small></p>'}
      <p class="es-not">Jetonu sürükleyin (mesafe ft olarak görünür). Boş alanı sürükleyince harita kayar, fare tekerleği yakınlaştırır.${bagli ? '' : ' Çevrimiçi oturum açıkken harita oyunculara da gider.'}</p></aside>
    </div>`;
}
function haritaDmSonra() {
  const yer = document.getElementById('hr-yer'); if (!yer) return;
  if (!HR.dmKok) HR.dmKok = hrKokOlustur();
  yer.appendChild(HR.dmKok);
  hrDmYenile();
}
function hrResimYukle(f) {
  if (!f || !/^image\//.test(f.type)) return;
  const r = new FileReader();
  r.onload = () => {
    const img = new Image();
    img.onload = () => {
      const o = Math.min(1, 2000 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * o); c.height = Math.round(img.height * o);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      const veri = c.toDataURL('image/jpeg', 0.82); const id = Date.now().toString(36);
      const H = hrDm();
      HR.resim = veri; HR.resimId = id; Object.assign(H, { resimId: id, gen: c.width, yuk: c.height, ox: 0, oy: 0 });
      try { hrResimSakla(id, veri); }
      catch (e) { alert('Resim tarayıcı belleğine sığmadı: bu oturumda kullanılabilir ama sayfa yenilenince yeniden yüklemeniz gerekir.'); }
      if (HR.dmKok) HR.dmKok._g = null;
      dmKaydet(); ciz();
    };
    img.src = r.result;
  };
  r.readAsDataURL(f);
}
/* oyunculara giden görünüm: gizli jetonlar çıkar; can yalnızca DM izin verirse */
function haritaGorunum() {
  if (typeof dm === 'undefined') return null;
  const H = hrDm(); if (H.paylas === false) return null;
  const J = hrDmJetonlar().filter(j => !j.gizli).map(j => ({ ad: j.ad, x: j.x, y: j.y, boy: j.boy, oyuncu: j.oyuncu, esId: j.esId, sirada: !!j.sirada, dustu: !!j.dustu, durumlar: j.durumlar, can: dm.esCanGoster || j.yoldas ? j.can : null, ...(j.yoldas ? { yoldas: true, sahip: j.sahip, yi: j.yi } : {}), ...(j.kilit ? { kilit: true } : {}) }));
  return { resimId: HR.resimId === H.resimId ? H.resimId : '', gen: H.gen, yuk: H.yuk, hucre: H.hucre, ox: H.ox, oy: H.oy, izgara: H.izgara, isaretler: H.isaretler.filter(m => !m.gizli).map(m => ({ t: m.t, x: m.x, y: m.y, w: m.w, h: m.h })), jetonlar: J, alanlar: typeof alanGorunum === 'function' ? alanGorunum(hrDmJetonlar()) : [] };
}
/* oyuncular farklı şeyler görebiliyorsa (kişiye özel sis, ayrı katlar) görünüm her bağlantı için ayrı hesaplanır */
const KISI = { id: '' };
function kisiIle(id, f) { const e = KISI.id; KISI.id = id || ''; try { return f(); } finally { KISI.id = e; } }
function kisiAyri() { if (Object.keys(dm.kisiSahne || {}).length) return true; const H = (typeof shYayinda === 'function' && (shYayinda() || {}).h) || dm.harita || {}; return !!(H.sis && H.sisKisi); }
function haritaGorunumKisi(b) { return kisiAyri() ? kisiIle(b.esId, haritaGorunum) : haritaGorunum(); }
function haritaDmTik() {
  if (kisiAyri()) {
    ES.son._harita = null;
    ES.baglantilar.forEach(b => { if (!b.esId) return; const j = JSON.stringify(haritaGorunumKisi(b)); if (b._harita !== j) { b._harita = j; esGonder(b.conn, { t: 'harita', h: JSON.parse(j) }); } });
    return;
  }
  ES.baglantilar.forEach(b => { b._harita = null; });
  const j = JSON.stringify(haritaGorunum());
  if (ES.son._harita !== j) { ES.son._harita = j; ES.baglantilar.forEach(b => { if (b.esId) esGonder(b.conn, { t: 'harita', h: JSON.parse(j) }); }); }
}
/* büyük harita resmi parça parça gider: araya jeton hareketleri girebilir, oyuncu yüzdesini görür */
const HR_PARCA = 48000;
function hrResimGonder(b, id, veri, parcali) {
  if (!parcali || veri.length < 150000) { esGonder(b.conn, { t: 'haritaResim', id, veri }); return; }
  if (b._hrGon && b._hrGon.id === id) return;
  const G = b._hrGon = { id, i: 0, n: Math.ceil(veri.length / HR_PARCA) };
  const tik = () => {
    if (b._hrGon !== G) return; if (!b.conn || !b.conn.open) { b._hrGon = null; return; }
    const dc = b.conn.dataChannel; let adet = document.hidden ? 60 : 4;
    while (G.i < G.n && adet-- > 0 && !(dc && dc.bufferedAmount > 400000)) { esGonder(b.conn, { t: 'haritaParca', id, i: G.i, n: G.n, v: veri.slice(G.i * HR_PARCA, (G.i + 1) * HR_PARCA) }); G.i++; }
    if (G.i < G.n) setTimeout(tik, 30); else b._hrGon = null;
  };
  tik();
}
function haritaDmMesaj(b, m) {
  if (m.t === 'haritaIste') {
    if (m.id && m.id === HR.resimId && HR.resim && hrDm().paylas !== false) hrResimGonder(b, HR.resimId, HR.resim, !!m.p);
    return;
  }
  if (m.t !== 'jeton' || !b.esId) return;
  const H = hrDm(); const J = hrDmJetonlar(); const j = J.find(z => z.ad === m.ad);
  const x = Math.round(+m.x), y = Math.round(+m.y);
  const benim = !!j && (j.esId === b.esId || (j.yoldas && j.sahip === b.esId));
  if (benim && j.kilit) { esGonder(b.conn, { t: 'jetonRed', ad: j.ad, x: H.konum[j.ad][0], y: H.konum[j.ad][1], k: 1 }); return; }
  const engel = benim && typeof dvYolEngel === 'function' && dvYolEngel(H, H.konum[j.ad], [x, y], j.boy || 1);
  if (engel) { esGonder(b.conn, { t: 'jetonRed', ad: j.ad, x: H.konum[j.ad][0], y: H.konum[j.ad][1] }); return; }
  if (benim && Number.isFinite(x) && Number.isFinite(y) && x >= 0 && y >= 0 && x < 500 && y < 500) {
    const eski = H.konum[j.ad]; H.konum[j.ad] = [x, y]; dmKaydet(); hrDmYenile();
    if (typeof tpFirsatKontrol === 'function') tpFirsatKontrol(hrDmJetonlar(), j.ad, eski);
  } else esGonder(b.conn, { t: 'harita', h: haritaGorunumKisi(b) }); // reddedildi: oyuncunun görünümünü düzelt
}
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.hr === 'resim') { hrResimYukle(t.files && t.files[0]); t.value = ''; return; }
  if (t.dataset.hrAyar && typeof dm !== 'undefined') {
    const H = hrDm();
    if (t.type === 'checkbox') H[t.dataset.hrAyar] = t.checked; else H[t.dataset.hrAyar] = parseInt(t.value) || 0;
    if (H.hucre < 10) H.hucre = 10;
    dmKaydet(); hrDmYenile();
  }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.hrAyar && t.type === 'number' && typeof dm !== 'undefined') { const v = parseInt(t.value); if (Number.isFinite(v)) { hrDm()[t.dataset.hrAyar] = t.dataset.hrAyar === 'hucre' ? Math.max(10, v) : v; hrDmYenile(); } }
});
document.addEventListener('click', e => {
  const t = e.target.closest('[data-hr]'); if (!t || typeof dm === 'undefined') return;
  const H = hrDm();
  if (t.dataset.hr === 'dagit') { if (confirm('Tüm jetonlar sol üste yeniden dizilsin mi?')) { H.konum = {}; dmKaydet(); ciz(); } }
  else if (t.dataset.hr === 'kaldir') { if (confirm('Harita resmi kaldırılsın mı? (Jetonlar ve ızgara kalır.)')) { Object.assign(H, { resimId: '', gen: 0, yuk: 0, ox: 0, oy: 0 }); HR.resim = ''; HR.resimId = ''; try { hrResimSilDepo(); } catch (er) { /* yok */ } if (HR.dmKok) HR.dmKok._g = null; dmKaydet(); ciz(); } }
  else if (t.dataset.hr === 'arac') { HR.arac = t.dataset.arac || null; ciz(); }
  else if (t.dataset.hr === 'gizliBoya') { HR.gizliBoya = t.checked; }
  else if (t.dataset.hr === 'isaretTemizle') { if (confirm('Haritadaki tüm yer işaretleri kaldırılsın mı?')) { H.isaretler = []; dmKaydet(); ciz(); } }
  else if (t.dataset.hr === 'boy') { const a = t.dataset.ad; const J = hrDmJetonlar(); const j = J.find(z => z.ad === a); if (j) { const i = Math.max(0, HR_BOYLAR.findIndex(b => b[0] === (j.boy || 1))); const n = HR_BOYLAR[Math.min(HR_BOYLAR.length - 1, Math.max(0, i + (+t.dataset.yon)))]; H.boyEk[a] = n[0]; dmKaydet(); ciz(); } }
  else if (t.dataset.hr === 'gizle') { const a = t.dataset.ad; if (H.gizli[a]) delete H.gizli[a]; else H.gizli[a] = true; dmKaydet(); ciz(); }
});

/* ---------- oyuncu tarafı ---------- */
/* bırakılan jeton, DM onaylayana kadar (en çok 2,5 sn) bırakıldığı yerde durur; yoldaki eski mesaj onu geri zıplatmaz */
HR.bekleyen = {};
/* oyuncunun oynatabildiği jeton: kendisi ya da yoldaşı */
function hrOyBenim(j) { return !!ch.esId && (j.esId === ch.esId || (!!j.yoldas && j.sahip === ch.esId)); }
function hrBekleUygula(h) {
  ((h && h.jetonlar) || []).forEach(j => { const b = HR.bekleyen[j.ad]; if (!b || !hrOyBenim(j)) return; if (j.x === b.x && j.y === b.y) { delete HR.bekleyen[j.ad]; return; } b.g = [j.x, j.y]; j.x = b.x; j.y = b.y; });
}
function hrBekleBitir(ad, b) {
  if (HR.bekleyen[ad] !== b) return; delete HR.bekleyen[ad];
  const j = b.g && ES.harita && ES.harita.jetonlar.find(z => z.ad === ad); if (j) { j.x = b.g[0]; j.y = b.g[1]; hrOyYenile(); }
}
function hrResimIste(id) {
  if (!id || id === HR.resimId) return;
  const eski = HR.onbellek.get(id); if (eski) { HR.resim = eski; HR.resimId = id; hrOyYenile(); return; }
  if (HR.istenen !== id || Date.now() - HR.istenZaman > 15000) { HR.istenen = id; HR.istenZaman = Date.now(); esGonder(ES.conn, { t: 'haritaIste', id, p: 1 }); }
  clearTimeout(HR.isteT); HR.isteT = setTimeout(() => { if (ES.harita && ES.harita.resimId === id) hrResimIste(id); }, 5000); // yarım kaldıysa yeniden iste
}
/* gösterilen son haritalar bellekte tutulur: DM sahneler arasında gidip gelince yeniden inmez */
HR.onbellek = new Map();
function hrOyResimGeldi(id, veri) {
  HR.resim = veri; HR.resimId = id; HR.parca = null;
  HR.onbellek.delete(id); HR.onbellek.set(id, veri); while (HR.onbellek.size > 5) HR.onbellek.delete(HR.onbellek.keys().next().value);
  hrOyYenile();
}
function hrYukYaz() {
  const k = HR.oyKok; if (!k) return; const h = ES.harita; const bekle = !!(h && h.resimId && HR.resimId !== h.resimId);
  let e = k.querySelector('.hr-yuk'); if (!bekle) { if (e) e.remove(); return; }
  if (!e) { e = document.createElement('div'); e.className = 'hr-yuk'; e.setAttribute('role', 'status'); e.innerHTML = '<span></span><i><b></b></i>'; k.appendChild(e); }
  const P = HR.parca && HR.parca.id === h.resimId ? HR.parca : null; const y = P ? Math.round(P.al / P.n * 100) : 0;
  e.firstChild.textContent = '🗺 Harita yükleniyor…' + (P ? ' %' + y : ''); e.querySelector('b').style.width = y + '%';
}
function haritaOyMesaj(m) {
  if (m.t === 'harita') {
    ES.harita = m.h && Array.isArray(m.h.jetonlar) ? m.h : null;
    hrBekleUygula(ES.harita); hrResimIste(ES.harita && ES.harita.resimId);
    if (!ES.harita) hrOyKapat();
    esOyuncuSerit();
  } else if (m.t === 'haritaResim' && typeof m.veri === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(m.veri)) {
    hrOyResimGeldi(String(m.id || ''), m.veri);
  } else if (m.t === 'haritaParca' && typeof m.v === 'string') {
    const id = String(m.id || ''), n = +m.n, i = +m.i;
    if (!id || !ES.harita || id !== ES.harita.resimId || id === HR.resimId || !Number.isInteger(n) || !Number.isInteger(i) || n < 1 || n > 600 || i < 0 || i >= n) return;
    let P = HR.parca; if (!P || P.id !== id || P.n !== n) P = HR.parca = { id, n, L: new Array(n), al: 0 };
    if (P.L[i] === undefined) { P.L[i] = m.v; P.al++; } HR.istenZaman = Date.now();
    if (P.al < n) { hrYukYaz(); return; }
    const veri = P.L.join(''); HR.parca = null;
    if (/^data:image\/(jpeg|png|webp);base64,/.test(veri)) hrOyResimGeldi(id, veri);
  }
}
const hrOySec = {
  tasinabilir: j => !!(j.ben || j.benim) && !j.kilit,
  birak: (j, x, y) => {
    const t = ES.harita && ES.harita.jetonlar.find(z => z.ad === j.ad);
    if (t && !j.benim && typeof ekoHareket === 'function') ekoHareket(Math.max(Math.abs(x - t.x), Math.abs(y - t.y)) * 5);
    const b = HR.bekleyen[j.ad] = { x, y, g: null }; setTimeout(() => hrBekleBitir(j.ad, b), 2500);
    if (t) { t.x = x; t.y = y; }
    esGonder(ES.conn, { t: 'jeton', ad: j.ad, x, y });
  },
  tikla: j => {
    if (j.yoldas) { if (j.benim && typeof yjPanelAc === 'function') yjPanelAc(HR.oyKok); return; }
    if (j.ben || typeof OZ === 'undefined') return;
    OZ.hedefler = OZ.hedefler.includes(j.ad) ? OZ.hedefler.filter(x => x !== j.ad) : [...OZ.hedefler, j.ad].slice(-30);
    esOyuncuSerit(); if (typeof ozPanel === 'function') ozPanel();
  },
};
function hrOyAc() {
  let p = document.getElementById('hr-oy');
  if (!p) {
    p = document.createElement('div'); p.id = 'hr-oy';
    p.innerHTML = '<div class="hr-oy-ust"><b>🗺 Harita</b> <span class="hr-oy-bilgi"></span><button type="button" class="dugme kucuk" data-hroy="kapat">Kapat ×</button></div><div class="hr-oy-yer"></div>';
    document.body.appendChild(p);
    p.addEventListener('click', e => { if (e.target.closest('[data-hroy="kapat"]')) hrOyKapat(); });
  }
  if (!HR.oyKok) HR.oyKok = hrKokOlustur();
  p.querySelector('.hr-oy-yer').appendChild(HR.oyKok);
  p.hidden = false;
  hrOyYenile();
}
function hrOyKapat() { const p = document.getElementById('hr-oy'); if (p) p.hidden = true; }
function hrOyYenile() {
  const p = document.getElementById('hr-oy'); if (!p || p.hidden || !HR.oyKok) return;
  const h = ES.harita; if (!h) { hrOyKapat(); return; }
  const I = ES.ini; const s = I && I.liste[I.sira];
  p.querySelector('.hr-oy-bilgi').innerHTML = s ? `· Tur ${+I.tur || 1} · Sıra: <b>${esc(s.ad)}</b>${s.esId && s.esId === ch.esId ? ' 🔔' : ''}` : '';
  const d = { ...h, jetonlar: h.jetonlar.map(j => ({ ...j, resim: typeof hxOyResim === 'function' ? hxOyResim(j) : '', ben: !!(j.esId && j.esId === ch.esId), benim: !!j.yoldas && hrOyBenim(j), hedef: typeof OZ !== 'undefined' && OZ.hedefler.includes(j.ad) })) };
  if (HR.oyKok._g && !HR.oyKok._elle && !HR.oyKok._suruk && Math.abs(hrSolPay(HR.oyKok, hrRect(HR.oyKok)) - (HR.oyKok._sol || 0)) > 20) HR.oyKok._g = null;
  hrGuncelle(HR.oyKok, d, HR.resimId === h.resimId ? HR.resim : '', hrOySec); hrYukYaz();
}
document.addEventListener('keydown', e => { if (e.key === 'Escape') hrOyKapat(); });

/* ======================= alan şablonu (Fireball, Burning Hands, Lightning Bolt...) ======================= */
/* HR.sablon = { kok, sekil:'daire'|'kup'|'koni'|'cizgi', ft, gen, kendi, kaynak:'jeton adı', ad, bitir(adlar) } */
function hrSablonBaslat(k, S) {
  HR.sablon = Object.assign({ kok: k }, S); k.classList.add('sablon');
  const ipucu = k.querySelector('.hr-olcu'); ipucu.hidden = false; ipucu.classList.remove('asim');
  const rz = k.querySelector('.hv-rozet'); ipucu.style.left = '8px'; ipucu.style.top = (rz && rz.offsetHeight ? rz.offsetTop + rz.offsetHeight + 8 : 8) + 'px'; // saat kutusunun altında
  ipucu.textContent = `📐 ${S.ad || 'Alan'}: ${S.ft} ft ${({ daire: 'yarıçap', kup: 'küp', koni: 'koni', cizgi: 'çizgi' })[S.sekil]}${S.sekil === 'daire' ? ` (çap ${2 * S.ft} ft = ${2 * S.ft / 5} kare)` : ` (${S.ft / 5} kare)`} · yerleştirmek için tıklayın (Esc: iptal)`;
}
function hrSablonKapat() {
  const S = HR.sablon; HR.sablon = null; if (!S) return;
  const k = S.kok; k.classList.remove('sablon'); const g = k.querySelector('.hr-sablon'); g.hidden = true; g.innerHTML = '';
  const o = k.querySelector('.hr-olcu'); o.hidden = true;
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && HR.sablon) { const S = HR.sablon; hrSablonKapat(); if (S.iptal) S.iptal(); } }, true);
/* şeklin içindeki jetonları bulur ve çizer; P sahne koordinatı (px) */
function hrSablonCiz(k, P) {
  const S = HR.sablon, d = k._d; if (!S || !d) return null;
  const h = Math.max(10, +d.hucre || 50), ox = +d.ox || 0, oy = +d.oy || 0, f = h / 5;
  const kay = (d.jetonlar || []).find(j => j.ad === S.kaynak);
  const kb = kay ? (kay.boy || 1) : 1;
  const C = kay ? [ox + (kay.x + kb / 2) * h, oy + (kay.y + kb / 2) * h] : P;
  const yari = kay ? kb * h / 2 : 0;
  let dx = P[0] - C[0], dy = P[1] - C[1]; const uz = Math.hypot(dx, dy) || 1; const u = [dx / uz, dy / uz];
  let ici, cizim, merkez = null;
  if (S.sekil === 'daire') {
    const M = S.kendi && kay ? C : [ox + Math.round((P[0] - ox) / h) * h, oy + Math.round((P[1] - oy) / h) * h];
    const R = S.ft * f + (S.kendi ? yari : 0);
    ici = Q => Math.hypot(Q[0] - M[0], Q[1] - M[1]) <= R + 0.01; merkez = M;
    cizim = `<circle cx="${M[0]}" cy="${M[1]}" r="${R}"/>`;
  } else if (S.sekil === 'kup') {
    const A = S.ft * f; let x0, y0;
    if (S.kendi && kay) { const sx = Math.abs(u[0]) > 0.38 ? Math.sign(u[0]) : 0, sy = Math.abs(u[1]) > 0.38 ? Math.sign(u[1]) : 0; const Mx = C[0] + sx * (yari + A / 2), My = C[1] + sy * (yari + A / 2); x0 = Mx - A / 2; y0 = My - A / 2; }
    else { x0 = ox + Math.round((P[0] - ox - A / 2) / h) * h; y0 = oy + Math.round((P[1] - oy - A / 2) / h) * h; }
    x0 = ox + Math.round((x0 - ox) / h) * h; y0 = oy + Math.round((y0 - oy) / h) * h;
    ici = Q => Q[0] > x0 && Q[0] < x0 + A && Q[1] > y0 && Q[1] < y0 + A; merkez = [x0 + A / 2, y0 + A / 2];
    cizim = `<rect x="${x0}" y="${y0}" width="${A}" height="${A}"/>`;
  } else {
    const L = S.ft * f + yari; const n = [-u[1], u[0]];
    const W = S.sekil === 'cizgi' ? (S.gen || 5) * f : 0;
    ici = Q => { const v = [Q[0] - C[0], Q[1] - C[1]]; const bo = v[0] * u[0] + v[1] * u[1]; const ya = Math.abs(v[0] * n[0] + v[1] * n[1]); return bo > 0 && bo <= L + 0.01 && (S.sekil === 'cizgi' ? ya <= W / 2 + 0.01 : ya <= Math.max(bo - yari, 0) / 2 + yari + 0.01); };
    const nok = S.sekil === 'cizgi'
      ? [[C[0] + n[0] * W / 2, C[1] + n[1] * W / 2], [C[0] + u[0] * L + n[0] * W / 2, C[1] + u[1] * L + n[1] * W / 2], [C[0] + u[0] * L - n[0] * W / 2, C[1] + u[1] * L - n[1] * W / 2], [C[0] - n[0] * W / 2, C[1] - n[1] * W / 2]]
      : [[C[0] + n[0] * yari, C[1] + n[1] * yari], [C[0] + u[0] * L + n[0] * (L - yari) / 2 + n[0] * yari, C[1] + u[1] * L + n[1] * (L - yari) / 2 + n[1] * yari], [C[0] + u[0] * L - n[0] * (L - yari) / 2 - n[0] * yari, C[1] + u[1] * L - n[1] * (L - yari) / 2 - n[1] * yari], [C[0] - n[0] * yari, C[1] - n[1] * yari]];
    cizim = `<polygon points="${nok.map(p => p.join(',')).join(' ')}"/>`;
  }
  const adlar = (d.jetonlar || []).filter(j => !(S.kendi && j.ad === S.kaynak) && !j.dustu).filter(j => {
    const b = j.boy || 1;
    for (let a = 0; a < b; a++) for (let c = 0; c < b; c++) if (ici([ox + (j.x + a + 0.5) * h, oy + (j.y + c + 0.5) * h])) return true;
    return false;
  }).map(j => j.ad);
  const [W0, H0] = hrSahneBoyut(d);
  const g = k.querySelector('.hr-sablon'); g.hidden = false;
  g.setAttribute('width', W0); g.setAttribute('height', H0); g.setAttribute('viewBox', `0 0 ${W0} ${H0}`);
  g.innerHTML = cizim;
  k.querySelectorAll('.hr-jeton').forEach(el => { const j = d.jetonlar[+el.dataset.i]; el.classList.toggle('alanda', !!j && adlar.includes(j.ad)); });
  const o = k.querySelector('.hr-olcu'); o.hidden = false;
  o.textContent = `📐 ${S.ad || 'Alan'} (${S.sekil === 'daire' ? `${S.ft} ft yarıçap, ${2 * S.ft / 5} kare çap` : `${S.ft} ft, ${S.ft / 5} kare`}): ${adlar.length ? adlar.join(', ') : 'kimse yok'} · tıkla: yerleştir · Esc: iptal`;
  const merkezFt = merkez && kay && !S.kendi ? Math.round(Math.max(0, Math.abs(merkez[0] - C[0]) - yari, Math.abs(merkez[1] - C[1]) - yari) / h) * 5 : 0;
  if (S.menzil && merkezFt > S.menzil) { o.textContent = `📏 ${S.ad}: menzil ${S.menzil} ft, burası ${merkezFt} ft uzakta · daha yakına tıklayın`; o.classList.add('asim'); } else o.classList.remove('asim');
  const hucreler = []; const kol = Math.ceil((W0 - ox) / h), sat = Math.ceil((H0 - oy) / h);
  for (let x = 0; x < kol && hucreler.length < 3000; x++) for (let y = 0; y < sat; y++) if (ici([ox + (x + 0.5) * h, oy + (y + 0.5) * h])) hucreler.push([x, y]);
  return { adlar, merkezFt, hucreler, takip: S.kendi && S.sekil === 'daire' && kay ? S.kaynak : null, ft: S.ft };
}
