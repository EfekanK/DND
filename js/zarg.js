/* =====================================================================
   Görsel zar atışı: atılan zarlar ekranda yuvarlanıp sonuçta durur.
   Kendi atışınız büyük, masadaki diğerlerinin atışları küçük kartla görünür.
   Zarlar "NdY[a,b,...]" ya da "d20[a,b]" biçimindeki kayıt metninden okunur.
   ===================================================================== */

const ZG_ANAHTAR = 'dnd5e-zarg-v1';
const ZG = { ayar: { kapali: false, uzakKapali: false }, bekleyen: [], zaman: 0, uzak: false };
try { Object.assign(ZG.ayar, JSON.parse(localStorage.getItem(ZG_ANAHTAR) || '{}')); } catch (e) { /* yok */ }
function zgAyarKaydet() { try { localStorage.setItem(ZG_ANAHTAR, JSON.stringify(ZG.ayar)); } catch (e) { /* yok */ } }

const ZG_SEKIL = {
  4: '<polygon points="32,5 60,56 4,56"/>',
  6: '<rect x="6" y="6" width="52" height="52" rx="9"/>',
  8: '<polygon points="32,2 62,32 32,62 2,32"/><polyline class="ic" points="2,32 62,32"/>',
  10: '<polygon points="32,2 61,27 32,62 3,27"/><polyline class="ic" points="3,27 32,36 61,27"/><line class="ic" x1="32" y1="36" x2="32" y2="62"/>',
  12: '<polygon points="32,2 61,23 50,59 14,59 3,23"/><polygon class="ic" points="32,14 47,26 41,45 23,45 17,26"/>',
  20: '<polygon points="32,2 60,17 60,47 32,62 4,47 4,17"/><polygon class="ic" points="32,15 50,44 14,44"/><polyline class="ic" points="32,2 32,15 4,17 14,44 4,47 14,44 32,62 50,44 60,47 50,44 60,17 32,15"/>',
};
function zgSvg(y, n, sinif) {
  const sek = ZG_SEKIL[y] || '<circle cx="32" cy="32" r="29"/>';
  const ty = y === 4 ? 44 : y === 10 ? 33 : 35; const fs = String(n).length > 2 ? 17 : y === 4 ? 19 : 22;
  return `<span class="zg-zar d${y}${sinif ? ' ' + sinif : ''}"><svg viewBox="0 0 64 64" aria-hidden="true">${sek}<text x="32" y="${ty}" font-size="${fs}">${n}</text></svg><small>d${y}</small></span>`;
}
/* metinden zarları çıkar */
function zgCoz(metin, ne, nat) {
  const t = String(metin || '').replace(/<[^>]*>/g, ' ');
  const L = []; let m; const re = /(\d*)d(\d+)\s*\[([\d,\s]+)\]/g;
  while ((m = re.exec(t)) && L.length < 30) {
    const y = +m[2]; const v = m[3].split(',').map(s => parseInt(s)).filter(n => n >= 1 && n <= y);
    if (!v.length || y < 2 || y > 100) continue;
    let dus = -1;
    if (y === 20 && v.length === 2 && !m[1]) { const dez = /dezavantaj/i.test(t), av = !dez && /avantaj/i.test(t); if (av) dus = v[0] >= v[1] ? 1 : 0; else if (dez) dus = v[0] <= v[1] ? 1 : 0;
      /* DM kaydında mod adın sonunda yazar; o da yoksa seçilen zar (nat) */
      if (dus < 0) { const s = /\((dez)?avantaj\)/i.exec(String(ne || '')); if (s) dus = (s[1] ? v[0] <= v[1] : v[0] >= v[1]) ? 1 : 0; else if (v.includes(+nat)) dus = v[0] === +nat ? 1 : 0; } }
    v.forEach((n, i) => L.push({ y, n, dus: i === dus }));
  }
  return L;
}
function zgYakala(x, uzak) {
  if (ZG.ayar.kapali || (uzak && ZG.ayar.uzakKapali) || !x) return;
  const zarlar = zgCoz(x.detay, x.ne || x.ad, x.nat); if (!zarlar.length) return;
  ZG.bekleyen.push({ kim: String(x.kim || ''), ne: String(x.ne || x.ad || '').replace(/<[^>]*>/g, ''), zarlar, renk: uzak ? x.zr : ZG.ayar.renk, toplam: x.toplam, nat: x.nat || (x.sinif === 'nat20' ? 20 : x.sinif === 'nat1' ? 1 : null), uzak });
  clearTimeout(ZG.zaman); ZG.zaman = setTimeout(zgGoster, 60);
}
/* değer dökümü: 6 + 1 + 4 … + 3 = 61 ve ifade (18d6 + 3) */
function zgDokum(g, top) {
  const kal = g.zarlar.filter(z => !z.dus);
  const top_ = kal.reduce((a, z) => a + z.n, 0); const T = parseInt(top); const mod = Number.isFinite(T) ? T - top_ : 0;
  if (kal.length < 2 && !g.zarlar.some(z => z.dus) && !mod) return '';
  const say = {}; kal.forEach(z => { say[z.y] = (say[z.y] || 0) + 1; });
  const ifade = Object.entries(say).sort((a, b) => b[0] - a[0]).map(([y, n]) => n + 'd' + y).join(' + ') + (mod ? (mod > 0 ? ' + ' : ' − ') + Math.abs(mod) : '');
  const dus = g.zarlar.filter(z => z.dus).map(z => `<s title="Atılan (avantaj/dezavantaj)">${z.n}</s>`).join(' ');
  const dok = kal.map(z => `<i class="${z.n === z.y ? 'en' : z.n === 1 ? 'bir' : ''}">${z.n}</i>`).join('<u>+</u>') + (mod ? `<u>${mod > 0 ? '+' : '−'}</u><i class="mod">${Math.abs(mod)}</i>` : '');
  return `<div class="zg-dokum"><div class="zg-d-sat">${dus ? dus + ' ' : ''}${dok}${Number.isFinite(T) ? `<u>=</u><b>${T}</b>` : ''}</div><small>${ifade}</small></div>`;
}
function zgKap() {
  let d = document.getElementById('zg-tepsi');
  if (!d) {
    d = document.createElement('div'); d.id = 'zg-tepsi'; d.setAttribute('aria-live', 'polite'); document.body.appendChild(d);
    d.addEventListener('click', e => {
      const a = e.target.closest('[data-zg]');
      if (a && a.dataset.zg === 'kapat') { d.innerHTML = ''; return; }
      if (a && a.dataset.zg === 'sustur') { ZG.ayar.kapali = true; zgAyarKaydet(); d.innerHTML = ''; zgAyarDugmeleri(); alert('Zar animasyonu kapatıldı. Zar kaydının / zar panelinin üstündeki 🎲 düğmesiyle yeniden açabilirsiniz.'); return; }
      const k = e.target.closest('.zg-kart'); if (k) k.remove();
    });
  }
  return d;
}
/* o an basılması gereken yerler: zar kartları bunların üstüne gelmesin */
const ZG_ONEMLI = '#zar-panel .zp-satir.yeni button, [data-eko="bitir"], [data-es="siraBitti"], #dn-kart, .tp-kart, #modal:not([hidden]) button, #modal:not([hidden]) input, #es-panel:not([hidden]) :is(button, textarea, input), .es-kapat, #sayfa [data-sarf], .ok-sec, #dn-isaret:not([hidden]), [data-eylem="iniSonraki"], #savas-bar, .sv-menu:not([hidden])';
function zgOrtme(d) {
  const K = [...d.querySelectorAll('.zg-kart, .zg-arac button')].map(e => e.getBoundingClientRect()).filter(r => r.width); if (!K.length) return 0;
  const ust = Math.min(...K.map(r => r.top)), alt = Math.max(...K.map(r => r.bottom)); let puan = ust < 0 || alt > innerHeight ? .5 : 0;
  document.querySelectorAll(ZG_ONEMLI).forEach(e => {
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight || (e.checkVisibility && !e.checkVisibility({ visibilityProperty: true }))) return;
    let al = 0; K.forEach(k => { al += Math.max(0, Math.min(r.right, k.right) - Math.max(r.left, k.left)) * Math.max(0, Math.min(r.bottom, k.bottom) - Math.max(r.top, k.top)); });
    puan += Math.min(1, al / (r.width * r.height));
  });
  return puan;
}
function zgYer(d) {
  const alt = d.dataset.alt || '', o = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--olcek')) || 1, H = innerHeight / o;
  const koy = ([l, t, tr]) => { d.style.left = l; d.style.right = 'auto'; d.style.top = t; d.style.bottom = t ? 'auto' : alt; d.style.transform = tr; };
  const orta = 'translateX(-50%)', Y = [['50%', '', orta], ['50%', Math.round(H * .32) + 'px', orta], ['50%', '60px', orta], ['10px', '', 'none'], ['10px', Math.round(H * .3) + 'px', 'none'], ['10px', '60px', 'none']];
  let en = null; for (const y of Y) { koy(y); const p = zgOrtme(d); if (!en || p < en.p - .05) en = { p, y }; if (p < .02) break; } koy(en.y);
}
/* yeni zar dönerken bir önceki atışınızın sonucu ekranda kalmasın */
function zgEskiyiKaldir() {
  const d = document.getElementById('zg-tepsi'); if (!d) return; d.querySelectorAll('.zg-kendiler').forEach(x => x.remove());
  if (!d.querySelector('.zg-kart')) { d.classList.remove('gorunur'); d.innerHTML = ''; }
}
function zgGoster() {
  const G = ZG.bekleyen.splice(0); if (!G.length) return;
  /* zarlar önce ekranda yuvarlanır, sonuç yazısı durunca çıkar */
  let ms = 0; try { if (typeof zar3dAt === 'function') ms = zar3dAt(G); } catch (e) { console.error(e); }
  if (!ms) { zgKartlar(G, false); return; }
  /* peş peşe atışlarda kartlar atış sırasıyla çıkar */
  const simdi = performance.now(); ms = Math.max(ms, (ZG.sonDurus || 0) - simdi); ZG.sonDurus = simdi + ms;
  /* kendi sonucun, zar durana kadar yan listede de gizli kalır */
  if (G.some(g => !g.uzak)) { zgEskiyiKaldir(); document.body.classList.add('zar-donuyor'); clearTimeout(ZG.gizSaat); ZG.gizSaat = setTimeout(() => document.body.classList.remove('zar-donuyor'), ms); }
  setTimeout(() => zgKartlar(G, true), ms);
}
function zgKartlar(G, uc) {
  const d = zgKap();
  const kendi = G.filter(g => !g.uzak), uzak = G.filter(g => g.uzak);
  const kart = (g, buyuk) => {
    const say = g.zarlar.length; const goster = g.zarlar.slice(0, buyuk ? 14 : 8);
    const krit = g.nat === 20 ? ' k20' : g.nat === 1 ? ' k1' : '';
    const top = g.toplam !== undefined && g.toplam !== '' && g.toplam !== null ? String(g.toplam).replace(/<[^>]*>/g, '') : '';
    return `<div class="zg-kart${uc ? ' uc' : ''}${buyuk ? ' buyuk' : ''}${g.uzak ? ' uzak' : ''}${krit}"${typeof zrStil === 'function' ? zrStil(g.renk) : ''}>
      <div class="zg-bas"><b>${esc(g.kim)}</b><span>${esc(g.ne.slice(0, 70))}</span></div>
      ${uc && g.zarlar.length <= 14 ? '' : `<div class="zg-zarlar">${goster.map((z, i) => zgSvg(z.y, z.n, z.dus ? 'dus' : '').replace('<span class="zg-zar', `<span style="--i:${i}" data-son="${z.n}" class="zg-zar`)).join('')}${say > goster.length ? `<span class="zg-fazla">+${say - goster.length}</span>` : ''}</div>`}
      ${zgDokum(g, top)}
      ${top ? `<div class="zg-toplam">${krit === ' k20' ? '<em>KRİTİK!</em>' : krit === ' k1' ? '<em>Doğal 1</em>' : ''}<b>${esc(top)}</b></div>` : ''}
    </div>`;
  };
  const eski = [...d.querySelectorAll('.zg-kart.uzak')].slice(-2).map(x => x.outerHTML).join('');
  const tekBuyuk = kendi.length === 1;
  const html = (kendi.length ? `<div class="zg-kendiler">${kendi.slice(-3).map(g => kart(g, tekBuyuk)).join('')}</div>` : '')
    + `<div class="zg-uzaklar">${eski}${uzak.slice(-3).map(g => kart(g, false)).join('')}</div>`
    + '<div class="zg-arac"><button type="button" data-zg="sustur" title="Zar animasyonunu kapat">🔕</button><button type="button" data-zg="kapat" title="Kapat">×</button></div>';
  d.innerHTML = html; d.classList.add('gorunur');
  /* oyun sayfasında alttaki saldırı/büyü çubuğunun üstünde durur, düğmeleri örtmez */
  const sb = document.getElementById('savas-bar'), q = sb && !document.querySelector('#hr-oy:not([hidden]):not(.mini)') && getComputedStyle(sb).position === 'fixed' ? sb.getBoundingClientRect() : null, o = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--olcek')) || 1, bos = q && q.height ? (innerHeight - q.top) / o : 0; d.dataset.alt = bos > 0 && bos < innerHeight / o * .55 ? Math.round(bos + 8) + 'px' : '';
  zgYer(d); clearInterval(ZG.yerSaat); ZG.yerSaat = setInterval(() => { if (!d.classList.contains('gorunur')) { clearInterval(ZG.yerSaat); return; } if (zgOrtme(d) > .15) zgYer(d); }, 350);
  /* yuvarlanırken sayılar değişsin, sonra gerçek sonuçta dursun; 3B zar zaten durduysa ya da animasyon kapalıysa toplam hemen göründüğü için sayı da hemen doğru olsun */
  if (!uc && !matchMedia('(prefers-reduced-motion: reduce)').matches) d.querySelectorAll('.zg-kart:not(.eski) .zg-zar').forEach((z, i) => {
    const y = +(z.className.match(/\bd(\d+)/) || [0, 20])[1]; const t = z.querySelector('text'); const son = z.dataset.son;
    let n = 0; const dur = 9 + (i % 5);
    const iv = setInterval(() => { n++; if (n >= dur) { clearInterval(iv); t.textContent = son; z.classList.add('durdu'); return; } t.textContent = 1 + Math.floor(Math.random() * y); }, 55);
  });
  d.querySelectorAll('.zg-uzaklar .zg-kart').forEach((x, i, a) => { if (i < a.length - 3) x.remove(); else x.classList.add('eski'); });
  clearTimeout(ZG.kapat); ZG.kapat = setTimeout(() => { d.classList.remove('gorunur'); setTimeout(() => { if (!d.classList.contains('gorunur')) d.innerHTML = ''; }, 400); }, kendi.length ? 3800 : 5200);
}

/* ---------- ayar düğmesi (DM zar kaydı başlığı, oyuncu zar paneli) */
function zgAyarDugme() { return `<button type="button" class="dugme kucuk zg-ayar${ZG.ayar.kapali ? '' : ' ana'}" data-zg-ayar title="Zar animasyonu: ${ZG.ayar.kapali ? 'kapalı' : 'açık'}${ZG.ayar.uzakKapali ? ' (yalnızca kendi atışlarım)' : ''}. Tıkla: değiştir">🎲${ZG.ayar.kapali ? '✕' : ''}</button>`; }
function zgAyarDugmeleri() {
  const t = document.querySelector('[data-eylem="kayitTemizle"]'); if (t && !t.parentNode.querySelector('.zg-ayar')) t.insertAdjacentHTML('beforebegin', zgAyarDugme());
  const p = document.querySelector('#zar-panel .zp-mod'); if (p && !p.querySelector('.zg-ayar')) p.insertAdjacentHTML('beforeend', zgAyarDugme());
  document.querySelectorAll('.zg-ayar').forEach(b => { const y = document.createElement('div'); y.innerHTML = zgAyarDugme(); b.replaceWith(y.firstChild); });
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-zg-ayar]'); if (!b) return;
  e.preventDefault(); e.stopPropagation();
  // açık (herkes) → açık (yalnızca kendim) → kapalı → açık
  if (ZG.ayar.kapali) { ZG.ayar.kapali = false; ZG.ayar.uzakKapali = false; }
  else if (!ZG.ayar.uzakKapali) ZG.ayar.uzakKapali = true;
  else ZG.ayar.kapali = true;
  zgAyarKaydet(); zgAyarDugmeleri();
  const d = zgKap(); d.innerHTML = `<div class="zg-kart uzak eski"><div class="zg-bas"><b>🎲 Zar animasyonu</b><span>${ZG.ayar.kapali ? 'kapalı' : ZG.ayar.uzakKapali ? 'yalnızca kendi atışlarım' : 'açık: herkesin atışları'}</span></div></div>`; d.classList.add('gorunur');
  clearTimeout(ZG.kapat); ZG.kapat = setTimeout(() => d.classList.remove('gorunur'), 1800);
}, true);

/* ---------- kancalar */
if (typeof kayitEkle === 'function' && typeof dm !== 'undefined') {
  const _ke = kayitEkle;
  kayitEkle = function (x) { if (x && !ZG.uzak && ZG.ayar.renk && /d\d+\s*\[/.test(String(x.detay || ''))) x.zr = ZG.ayar.renk; const r = _ke.apply(this, arguments); try { zgYakala(x, ZG.uzak); } catch (e) { /* yok */ } return r; };
}
if (typeof esDmMesaj === 'function') {
  const _dm = esDmMesaj;
  esDmMesaj = function (conn, m) { const u = ZG.uzak; ZG.uzak = !!(m && m.t === 'zar'); try { return _dm.apply(this, arguments); } finally { ZG.uzak = u; } };
}
if (typeof ozEkle === 'function' && typeof dm === 'undefined') {
  const _oe = ozEkle;
  ozEkle = function (g) { const r = _oe.apply(this, arguments); try { zgYakala({ kim: (typeof ch !== 'undefined' && ch.ad) || 'Siz', ne: g.ad, detay: g.detay, toplam: g.toplam, sinif: g.sinif }, false); zgAyarDugmeleri(); } catch (e) { /* yok */ } return r; };
}
if (typeof esOyuncuMesaj === 'function') {
  const _om = esOyuncuMesaj;
  esOyuncuMesaj = function (m) { const r = _om.apply(this, arguments); try { if (m && m.t === 'zar' && m.x) zgYakala(m.x, true); } catch (e) { /* yok */ } return r; };
}
if (typeof ciz === 'function' && typeof dm !== 'undefined') { const _c = ciz; ciz = function () { const r = _c.apply(this, arguments); try { zgAyarDugmeleri(); } catch (e) { /* yok */ } return r; }; }
if (typeof ozPanel === 'function') { const _op = ozPanel; ozPanel = function () { const r = _op.apply(this, arguments); try { zgAyarDugmeleri(); } catch (e) { /* yok */ } return r; }; }
