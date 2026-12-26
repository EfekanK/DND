/* Harita ekleri (harita.js'in üstüne):
   - tarih / saat ve hava durumu (yağmur, kar, sis... canlı efekt; gece karartması)
   - eşya yerleştirme (sandık, çadır, kamp ateşi...; boyut, döndürme, gizleme) — DM
   - serbest çizim (kalem, silgi, renk, kalınlık) — DM ve oyuncular
   - jeton görselleri (oyuncu portresi, yaratık / NPC görseli)
   Veriler dm.harita içinde durur; oyunculara haritaGorunum() ile gider. */
'use strict';

const HV_HAVA = {
  acik: { ad: 'Açık', ikon: '☀', not: 'Normal görüş.' },
  bulut: { ad: 'Bulutlu', ikon: '☁', not: 'Kapalı gökyüzü; kurallara etkisi yok.' },
  yagmur: { ad: 'Yağmur', ikon: '🌧', not: 'Hafif yağmur: açık alevler zorlanır, kokuyla iz sürmek güçleşir.' },
  firtina: { ad: 'Sağanak / fırtına', ikon: '⛈', not: 'Yoğun yağış: görüş kısmen kapalı sayılır, görmeye dayalı Algı dezavantajlı; açık alevler söner.' },
  kar: { ad: 'Kar', ikon: '🌨', not: 'Yağan kar; biriken kar zorlu arazi olabilir.' },
  tipi: { ad: 'Tipi', ikon: '❄', not: 'Yoğun kar: görüş kısmen kapalı, görmeye dayalı Algı dezavantajlı, zemin zorlu arazi; dondurucu soğuk.' },
  sis: { ad: 'Sis', ikon: '🌫', not: 'Görüş kısmen kapalı (yoğun siste tümüyle): görmeye dayalı Algı dezavantajlı.' },
  ruzgar: { ad: 'Kuvvetli rüzgâr', ikon: '💨', not: 'Menzilli silah saldırıları ve işitmeye dayalı Algı dezavantajlı; açık alevler söner, sis dağılır.' },
};
const HV_RENKLER = ['#e91e8c', '#e53935', '#ef7d17', '#f5d90a', '#2db84b', '#1e88e5', '#7b3fe4', '#b9a67a', '#ffffff', '#9e9e9e', '#4a4a4a', '#000000'];
const HV_KALIN = [3, 6, 12];
const HE_ESYA = {
  kutu: { ad: 'Kutu', ikon: '📦' }, hazine: { ad: 'Hazine', ikon: '💰' }, fici: { ad: 'Fıçı', ikon: '🛢' },
  cadir: { ad: 'Çadır', ikon: '⛺', w: 2, h: 2 }, ates: { ad: 'Kamp ateşi', ikon: '🔥' }, odun: { ad: 'Kütük / odun', ikon: '🪵', w: 2, h: 1 },
  yatak: { ad: 'Yatak', ikon: '🛏', w: 1, h: 2 }, sandalye: { ad: 'Sandalye', ikon: '🪑' }, kapi: { ad: 'Kapı', ikon: '🚪' },
  ses: { ad: 'Ses noktası (simgesini yalnızca siz görürsünüz)', ikon: '🔊' }, merdiven: { ad: 'Merdiven', ikon: '🪜' }, testi: { ad: 'Testi', ikon: '🏺' }, tabut: { ad: 'Tabut', ikon: '⚰', w: 1, h: 2 },
  mum: { ad: 'Mum / ışık', ikon: '🕯' }, isik: { ad: 'Işık kaynağı (simgesini yalnızca siz görürsünüz)', ikon: '💡' }, fener: { ad: 'Fener', ikon: '🏮' }, heykel: { ad: 'Heykel', ikon: '🗿', w: 1, h: 1 },
  cesme: { ad: 'Çeşme', ikon: '⛲', w: 2, h: 2 }, agac: { ad: 'Ağaç', ikon: '🌳', w: 2, h: 2 }, cam: { ad: 'Çam', ikon: '🌲', w: 2, h: 2 },
  calı: { ad: 'Çalı', ikon: '🌿' }, kaya: { ad: 'Kaya', ikon: '🪨' }, araba: { ad: 'Araba', ikon: '🛒', w: 2, h: 2 },
  at: { ad: 'At', ikon: '🐴' }, kemik: { ad: 'Kemikler', ikon: '🦴' }, kafatasi: { ad: 'Kafatası', ikon: '💀' },
  kitap: { ad: 'Kitaplar', ikon: '📚' }, parsomen: { ad: 'Parşömen', ikon: '📜' }, yemek: { ad: 'Yemek', ikon: '🍖' }, cukur: { ad: 'Çukur', ikon: '🕳' },
};
const HX = { paylas: {}, cizimNo: 0 };

/* ---------- zaman ---------- */
function hvZaman(z) { const g = Math.max(1, Math.floor(+(z && z.gun) || 1)); const dk = z && z.dk != null && Number.isFinite(+z.dk) ? ((Math.floor(+z.dk) % 1440) + 1440) % 1440 : 600; return { gun: g, dk }; }
function hvSaat(dk) { return String(Math.floor(dk / 60)).padStart(2, '0') + ':' + String(dk % 60).padStart(2, '0'); }
function hvEvre(dk) {
  const s = dk / 60;
  if (s >= 5 && s < 7) return { ad: 'Şafak', ikon: '🌅', renk: 'rgba(255,150,90,.16)', not: 'Loş ışık.' };
  if (s >= 7 && s < 18) return { ad: 'Gündüz', ikon: '☀', renk: '', not: 'Parlak ışık (açık alanda).' };
  if (s >= 18 && s < 20) return { ad: 'Alacakaranlık', ikon: '🌇', renk: 'rgba(255,110,50,.22)', not: 'Loş ışık: görmeye dayalı Algı dezavantajlı.' };
  return { ad: 'Gece', ikon: '🌙', renk: 'rgba(8,16,48,.5)', not: 'Karanlık (ay ışığında loş): ışık kaynağı ya da karanlık görüş gerekir.' };
}

/* ---------- DM verisi ---------- */
function hxDm() {
  const H = hrDm();
  H.esyalar = Array.isArray(H.esyalar) ? H.esyalar : [];
  H.cizimler = Array.isArray(H.cizimler) ? H.cizimler : [];
  H.zaman = hvZaman(H.zaman); if (!HV_HAVA[H.hava]) H.hava = 'acik';
  return H;
}
function hxYeniId() { return Date.now().toString(36) + (HX.cizimNo++).toString(36) + Math.random().toString(36).slice(2, 5); }
function hxKok(ad) { return String(ad || '').replace(/\s*\d+$/, '').trim(); }
/* DM: jetonun görseli (oyuncu portresi; yaratık türü ya da defterdeki aynı adlı kişi) */
function hxDmResim(x, k) {
  const G = jgDepo();
  if (k) { if (grGecerli(k.ch.gorsel)) return k.ch.gorsel; const o = G['oy:' + (k.ch.ad || '')]; return (o && GR.depo[o]) || ''; }
  const id = G[x.yad || ''] || G[hxKok(x.ad)] || G[x.ad];
  if (id && GR.depo[id]) return GR.depo[id];
  if (typeof dfAdBul === 'function') { const d = dfAdBul(x.ad) || dfAdBul(hxKok(x.ad)); if (d && d.gorsel && GR.depo[d.gorsel]) return GR.depo[d.gorsel]; }
  return '';
}
function hxPaylas(v) { if (!v) return ''; const id = grId(v); HX.paylas[id] = v; return id; }

if (typeof hrDmVeri === 'function') {
  const _v = hrDmVeri;
  hrDmVeri = function () { const d = _v.apply(this, arguments); const H = hxDm(); return Object.assign(d, { esyalar: H.esyalar, cizimler: H.cizimler, zaman: H.zaman, hava: H.hava, isikEtki: H.isikEtki !== false, dm: true }); };
}
if (typeof haritaGorunum === 'function') {
  const _g = haritaGorunum;
  haritaGorunum = function () {
    const d = _g.apply(this, arguments); if (!d) return d;
    const H = hxDm(); const J = hrDmJetonlar();
    d.jetonlar.forEach(j => { const t = J.find(z => z.ad === j.ad); const id = t && t.resim ? hxPaylas(t.resim) : ''; if (id) j.g = id; else if (t && t.jr) j.jr = t.jr; });
    return Object.assign(d, {
      esyalar: H.esyalar.filter(x => !x.gizli && x.t !== 'isik' && x.t !== 'ses').map(({ t, x, y, w, h, r }) => ({ t, x, y, w, h, r })),
      cizimler: H.cizimler.map(c => ({ id: c.id, s: c.s, c: c.c, w: c.w, p: c.p })),
      zaman: H.zaman, hava: H.hava, isikEtki: H.isikEtki !== false,
    });
  };
}
if (typeof haritaDmMesaj === 'function') {
  const _m = haritaDmMesaj;
  haritaDmMesaj = function (b, m) {
    if (m.t === 'gorselIste') { const v = HX.paylas[m.id] || GR.depo[m.id]; if (v) esGonder(b.conn, { t: 'gorsel', id: m.id, veri: v }); return; }
    if (m.t === 'cizim') { if (b.esId) hxCizimEkle(m.c, b.esId); return; }
    if (m.t === 'cizimSil') { if (b.esId) hxCizimSil(Array.isArray(m.ids) ? m.ids.slice(0, 300).map(String) : [], b.esId); return; }
    return _m.apply(this, arguments);
  };
}
function hxCizimTemiz(c) {
  if (!c || typeof c !== 'object') return null;
  const renk = /^#[0-9a-f]{6}$/i.test(c.c || '') ? c.c.toLowerCase() : '#e53935';
  const w = Math.max(1, Math.min(30, Math.round(+c.w) || 4));
  const p = (Array.isArray(c.p) ? c.p : []).slice(0, 1600).map(n => Math.round(+n));
  if (p.length < 2 || p.length % 2 || p.some(n => !Number.isFinite(n) || n < -2000 || n > 12000)) return null;
  return { c: renk, w, p };
}
function hxCizimEkle(c, sahip) {
  const t = hxCizimTemiz(c); if (!t) return;
  const H = hxDm();
  if (sahip !== 'dm' && H.cizimler.filter(z => z.s === sahip).length >= 150) return;
  H.cizimler.push(Object.assign({ id: hxYeniId(), s: sahip }, t));
  if (H.cizimler.length > 400) H.cizimler = H.cizimler.slice(-400);
  dmKaydet(); hrDmYenile();
}
function hxCizimSil(ids, sahip) {
  const H = hxDm(); const S = new Set(ids); const once = H.cizimler.length;
  H.cizimler = H.cizimler.filter(c => !(S.has(c.id) && (sahip === 'dm' || c.s === sahip)));
  if (H.cizimler.length !== once) { dmKaydet(); hrDmYenile(); }
}

/* oyuncu: görsel mesajı */
if (typeof haritaOyMesaj === 'function') {
  const _o = haritaOyMesaj;
  haritaOyMesaj = function (m) {
    if (m.t === 'gorsel') {
      if (m.id && grGecerli(m.veri)) {
        GR.depo[String(m.id)] = m.veri; hrOyYenile(); if (ES.elAcik && ES.elAcik.g === String(m.id) && typeof esEldenGoster === 'function') esEldenGoster(ES.elAcik);
        if (typeof esDfListeYenile === 'function' && ES.panelDefter) esDfListeYenile();
      }
      return;
    }
    return _o.apply(this, arguments);
  };
}
/* oyuncu: jetonun görseli */
function hxOyResim(j) {
  if (j.esId && typeof ch !== 'undefined' && j.esId === ch.esId && grGecerli(ch.gorsel)) return ch.gorsel;
  if (!j.g) return '';
  if (typeof ch !== 'undefined' && ch.gorsel && grId(ch.gorsel) === j.g) return ch.gorsel;
  if (GR.depo[j.g]) return GR.depo[j.g];
  grIste(j.g); return '';
}

/* ---------- kök: katmanlar ve araç çubuğu ---------- */
if (typeof hrKokOlustur === 'function') {
  const _k = hrKokOlustur;
  hrKokOlustur = function () {
    const k = _k.apply(this, arguments);
    const jt = k.querySelector('.hr-jetonlar');
    jt.insertAdjacentHTML('beforebegin', '<div class="hr-esyalar"></div><svg class="hr-cizim" xmlns="http://www.w3.org/2000/svg"></svg>');
    k.insertAdjacentHTML('beforeend', '<div class="hv-gece"></div><div class="hv-bulut"></div><canvas class="hv-hava"></canvas><div class="hv-sis"></div><div class="hv-simsek"></div><div class="hv-rozet"></div><div class="hx-arac"></div><div class="hx-panel" hidden></div>');
    k._mod = ''; k._renk = '#e53935'; k._kalin = 6;
    k.addEventListener('click', e => hxTik(k, e));
    k.addEventListener('change', e => hxDegisim(k, e));
    return k;
  };
}
if (typeof hrGuncelle === 'function') {
  const _u = hrGuncelle;
  hrGuncelle = function (k) { const r = _u.apply(this, arguments); try { hxCiz(k); } catch (er) { console.error(er); } return r; };
}
if (typeof hrUygula === 'function') { const _a = hrUygula; hrUygula = function (k) { const r = _a.apply(this, arguments); if (k && k._g) k.style.setProperty('--hz', k._g.z); return r; }; }
function hxDmMi(k) { return typeof dm !== 'undefined' && k === HR.dmKok; }
function hxCiz(k) {
  const d = k._d; if (!d) return;
  const h = Math.max(10, +d.hucre || 50), ox = +d.ox || 0, oy = +d.oy || 0;
  const dmMi = hxDmMi(k); k.classList.toggle('hx-dm', dmMi);
  /* eşyalar */
  k.querySelector('.hr-esyalar').innerHTML = (d.esyalar || []).map((x, i) => {
    const T = HE_ESYA[x.t]; if (!T) return '';
    const w = Math.max(1, +x.w || 1), hh = Math.max(1, +x.h || 1), r = ((+x.r || 0) % 4 + 4) % 4;
    const W = w * h, Hh = hh * h; const yan = r % 2 ? [Hh, W] : [W, Hh];
    const sec = dmMi && HX.secEsya === x.id;
    return `<div class="hr-esya${x.gizli ? ' gizli' : ''}${sec ? ' secili' : ''}" data-hxe="${i}" style="left:${ox + x.x * h}px;top:${oy + x.y * h}px;width:${W}px;height:${Hh}px" title="${esc(T.ad)}${x.gizli ? ' (oyunculardan gizli)' : ''}">
      <span style="width:${yan[0]}px;height:${yan[1]}px;font-size:${Math.max(10, Math.min(yan[0], yan[1]) * 0.86)}px;transform:translate(-50%,-50%) rotate(${r * 90}deg)">${T.ikon}</span>
      ${sec ? `<div class="hr-esya-arac"><button type="button" data-ex="kucult" title="Küçült">−</button><button type="button" data-ex="buyut" title="Büyüt">+</button><button type="button" data-ex="dondur" title="90° döndür">⟳</button><button type="button" data-ex="isik" title="Işık: renk, yarıçap, açı, titreme">💡</button><button type="button" data-ex="ses" title="Bu eşyadan ses gelsin (yaklaştıkça artar)">🔊</button><button type="button" data-ex="gizle" title="Oyunculardan gizle / göster">${x.gizli ? '🚫' : '👁'}</button><button type="button" data-ex="sil" title="Sil (Delete)">🗑</button></div><i class="hr-esya-tut" title="Sürükleyerek boyutlandır"></i>` : ''}
    </div>`;
  }).join('');
  /* çizimler */
  if (!k._ciziyor) {
    const [W0, H0] = hrSahneBoyut(d); const sv = k.querySelector('.hr-cizim');
    sv.setAttribute('width', W0); sv.setAttribute('height', H0); sv.setAttribute('viewBox', `0 0 ${W0} ${H0}`);
    sv.innerHTML = (d.cizimler || []).map(c => `<path data-c="${esc(c.id)}" d="${hxYol(c.p)}" stroke="${/^#[0-9a-f]{6}$/i.test(c.c) ? c.c : '#e53935'}" stroke-width="${+c.w || 4}"/>`).join('');
  }
  /* zaman ve hava */
  const z = hvZaman(d.zaman); const ev = hvEvre(z.dk); const hv = HV_HAVA[d.hava] || HV_HAVA.acik;
  const gece = k.querySelector('.hv-gece'); gece.style.background = d.isikEtki !== false && ev.renk ? ev.renk : 'transparent';
  k.dataset.hava = d.hava || 'acik';
  const rz = k.querySelector('.hv-rozet');
  const rzHTML = `<button type="button" class="hv-rozet-d" data-hx="zaman" title="${esc(`${ev.ad}: ${ev.not}\n${hv.ad}: ${hv.not}`)}${dmMi ? '\nTıkla: tarih, saat ve havayı değiştir' : ''}">${ev.ikon} Gün ${z.gun} · ${hvSaat(z.dk)} · ${hv.ikon} ${esc(hv.ad)}</button>`;
  if (rz._h !== rzHTML) { rz._h = rzHTML; rz.innerHTML = rzHTML; }
  hvHavaBaslat(k);
  /* araç çubuğu */
  const ar = k.querySelector('.hx-arac');
  const arHTML = hxAracHTML(k, dmMi);
  if (ar._h !== arHTML) { ar._h = arHTML; ar.innerHTML = arHTML; }
  k.classList.toggle('hx-kalem', k._mod === 'kalem'); k.classList.toggle('hx-silgi', k._mod === 'silgi'); k.classList.toggle('hx-esya', k._mod === 'esya');
  const p = k.querySelector('.hx-panel');
  if (!p.hidden && p.dataset.tur === 'zaman' && dmMi) { const ae = document.activeElement; if (!(ae && p.contains(ae) && ae.tagName === 'INPUT')) p.innerHTML = hxZamanPanel(); }
}
function hxYol(p) { if (!Array.isArray(p) || p.length < 2) return ''; let s = `M${p[0]} ${p[1]}`; for (let i = 2; i < p.length; i += 2) s += `L${p[i]} ${p[i + 1]}`; if (p.length === 2) s += `L${p[0] + 0.1} ${p[1]}`; return s; }
function hxAracHTML(k, dmMi) {
  const m = k._mod;
  const d = (mod, ikon, ad) => `<button type="button" class="${m === mod ? 'aktif' : ''}" data-hx="mod" data-mod="${mod}" title="${ad}">${ikon}</button>`;
  return `${d('', '✋', 'Taşı / seç (çizimi bırak)')}${d('kalem', '✏', 'Serbest çizim')}${d('silgi', '🧽', 'Silgi: çizginin üstünden geçin')}
    <button type="button" class="hx-renk" data-hx="renkler" title="Renk" style="--r:${k._renk}"><i></i></button>
    <button type="button" data-hx="kalin" title="Kalınlık: ${k._kalin}px"><i class="hx-kalin" style="width:${Math.min(16, k._kalin + 2)}px;height:${Math.min(16, k._kalin + 2)}px"></i></button>
    ${dmMi ? d('esya', '📦', 'Eşya yerleştir') : ''}
    <button type="button" data-hx="temizle" title="${dmMi ? 'Tüm çizimleri sil' : 'Kendi çizimlerimi sil'}">🗑</button>`;
}
function hxPanelAc(k, tur, html) {
  const p = k.querySelector('.hx-panel');
  if (!p.hidden && p.dataset.tur === tur) { p.hidden = true; return; }
  p.dataset.tur = tur; p.innerHTML = html; p.hidden = false;
}
function hxPanelKapat(k) { const p = k.querySelector('.hx-panel'); if (p) p.hidden = true; }
function hxZamanPanel() {
  const H = hxDm(); const z = H.zaman; const ev = hvEvre(z.dk); const hv = HV_HAVA[H.hava];
  return `<div class="hx-p-bas"><b>🕰 Tarih, saat ve hava</b><button type="button" data-hx="kapat" title="Kapat">×</button></div>
    <div class="hx-p-sat"><label>Gün <input type="number" min="1" max="99999" data-hv="gun" value="${z.gun}"></label><label>Saat <input type="time" data-hv="saat" value="${hvSaat(z.dk)}"></label></div>
    <div class="hx-p-sat">${[['+10 dk', 10], ['+1 saat', 60], ['+8 saat', 480], ['+1 gün', 1440]].map(([a, n]) => `<button type="button" class="dugme kucuk" data-hv-ek="${n}">${a}</button>`).join('')}</div>
    <div class="hx-p-sat">${[['🌅 Şafak', 360], ['☀ Öğle', 720], ['🌇 Akşam', 1140], ['🌙 Gece', 1320]].map(([a, n]) => `<button type="button" class="dugme kucuk" data-hv-saat="${n}">${a}</button>`).join('')}</div>
    <div class="hx-p-hava">${Object.entries(HV_HAVA).map(([k, T]) => `<button type="button" class="dugme kucuk${H.hava === k ? ' ana' : ''}" data-hv-hava="${k}" title="${esc(T.not)}">${T.ikon} ${esc(T.ad)}</button>`).join('')}</div>
    <label class="hx-p-sat"><input type="checkbox" data-hv="isik"${H.isikEtki !== false ? ' checked' : ''}> Gece / alacakaranlıkta haritayı karart</label>
    <p class="hx-p-not"><b>${ev.ikon} ${ev.ad}:</b> ${esc(ev.not)}<br><b>${hv.ikon} ${esc(hv.ad)}:</b> ${esc(hv.not)}</p>
    <p class="hx-p-not">Oyuncular haritada aynı saati ve havayı görür.</p>`;
}
function hxEsyaPanel() {
  return `<div class="hx-p-bas"><b>📦 Eşya yerleştir</b><button type="button" data-hx="kapat" title="Kapat">×</button></div>
    <div class="hx-p-esya">${Object.entries(HE_ESYA).map(([k, T]) => `<button type="button" class="${HX.esyaTur === k ? 'aktif' : ''}" data-hx-esya="${k}" title="${esc(T.ad)}">${T.ikon}<small>${esc(T.ad)}</small></button>`).join('')}</div>
    <p class="hx-p-not">Seçip haritada kareye tıklayın (art arda koyabilirsiniz). Eşyaya tıklayınca boyut, döndürme, gizleme ve silme düğmeleri çıkar; köşesinden sürükleyerek de boyutlandırabilirsiniz.</p>`;
}
function hxZamanDegis(f) { const H = hxDm(); f(H); H.zaman = hvZaman(H.zaman); dmKaydet(); hrDmYenile(); const p = HR.dmKok && HR.dmKok.querySelector('.hx-panel'); if (p && !p.hidden && p.dataset.tur === 'zaman') p.innerHTML = hxZamanPanel(); }
function hxTik(k, e) {
  const t = e.target.closest('[data-hx],[data-hv-ek],[data-hv-saat],[data-hv-hava],[data-hx-esya],[data-hx-renk],[data-hx-kalin],[data-ex]'); if (!t) return;
  const dmMi = hxDmMi(k);
  if (t.dataset.hvEk && dmMi) { const n = +t.dataset.hvEk; hxZamanDegis(H => { const top = H.zaman.dk + n; H.zaman.gun += Math.floor(top / 1440); H.zaman.dk = top % 1440; }); return; }
  if (t.dataset.hvSaat && dmMi) { const n = +t.dataset.hvSaat; hxZamanDegis(H => { if (n < H.zaman.dk) H.zaman.gun += 1; H.zaman.dk = n; }); return; }
  if (t.dataset.hvHava && dmMi) { hxZamanDegis(H => { H.hava = t.dataset.hvHava; }); return; }
  if (t.dataset.hxEsya) { HX.esyaTur = t.dataset.hxEsya; k._mod = 'esya'; if (typeof HR !== 'undefined') HR.arac = null; k.querySelector('.hx-panel').innerHTML = hxEsyaPanel(); if (typeof matchMedia === 'function' && matchMedia('(max-width: 760px)').matches) { hxPanelKapat(k); if (typeof gaBilgi === 'function') gaBilgi(`${HE_ESYA[HX.esyaTur].ikon} Haritada bir kareye dokunun`); } hxCiz(k); return; }
  if (t.dataset.hxRenk) { k._renk = t.dataset.hxRenk; if (k._mod !== 'kalem') k._mod = 'kalem'; hxPanelKapat(k); hxCiz(k); return; }
  if (t.dataset.hxKalin) { k._kalin = +t.dataset.hxKalin; if (k._mod !== 'kalem') k._mod = 'kalem'; hxPanelKapat(k); hxCiz(k); return; }
  if (t.dataset.ex && dmMi) { hxEsyaIslem(t.dataset.ex); return; }
  const a = t.dataset.hx;
  if (a === 'zaman') { if (dmMi) hxPanelAc(k, 'zaman', hxZamanPanel()); return; }
  if (a === 'kapat') { hxPanelKapat(k); if (k._mod === 'esya') { k._mod = ''; hxCiz(k); } return; }
  if (a === 'mod') {
    const m = t.dataset.mod; k._mod = m; HX.secEsya = null;
    if (m && typeof HR !== 'undefined' && HR.arac) { HR.arac = null; if (dmMi && typeof ciz === 'function') ciz(); }
    if (m === 'esya') { if (!HX.esyaTur) HX.esyaTur = 'kutu'; hxPanelAc(k, 'esya', hxEsyaPanel()); k.querySelector('.hx-panel').hidden = false; } else hxPanelKapat(k);
    hxCiz(k); return;
  }
  if (a === 'renkler') { hxPanelAc(k, 'renk', `<div class="hx-p-renk">${HV_RENKLER.map(r => `<button type="button" data-hx-renk="${r}" style="background:${r}" class="${r === k._renk ? 'aktif' : ''}" title="${r}"></button>`).join('')}</div>`); return; }
  if (a === 'kalin') { hxPanelAc(k, 'kalin', `<div class="hx-p-kalin">${HV_KALIN.map(n => `<button type="button" data-hx-kalin="${n}" class="${n === k._kalin ? 'aktif' : ''}" title="${n}px"><i style="width:${n + 2}px;height:${n + 2}px;background:${k._renk}"></i></button>`).join('')}</div>`); return; }
  if (a === 'temizle') {
    if (dmMi) { const H = hxDm(); if (H.cizimler.length && confirm(`Haritadaki tüm çizimler (${H.cizimler.length}) silinsin mi? Oyuncuların çizimleri de silinir.`)) { H.cizimler = []; dmKaydet(); hrDmYenile(); } return; }
    const ben = (ES.harita && ES.harita.cizimler || []).filter(c => c.s === ch.esId).map(c => c.id);
    if (!ben.length) { alert('Haritada size ait çizim yok.'); return; }
    if (confirm(`Kendi çizimleriniz (${ben.length}) silinsin mi?`)) { esGonder(ES.conn, { t: 'cizimSil', ids: ben }); ES.harita.cizimler = ES.harita.cizimler.filter(c => c.s !== ch.esId); hrOyYenile(); }
  }
}
function hxDegisim(k, e) {
  const t = e.target; if (!t.dataset.hv || !hxDmMi(k)) return;
  if (t.dataset.hv === 'gun') hxZamanDegis(H => { H.zaman.gun = Math.max(1, parseInt(t.value) || 1); });
  else if (t.dataset.hv === 'saat') { const m = /^(\d\d):(\d\d)/.exec(t.value); if (m) hxZamanDegis(H => { H.zaman.dk = (+m[1]) * 60 + (+m[2]); }); }
  else if (t.dataset.hv === 'isik') hxZamanDegis(H => { H.isikEtki = t.checked; });
}
function hxEsyaIslem(ne) {
  const H = hxDm(); const i = H.esyalar.findIndex(x => x.id === HX.secEsya); if (i < 0) return;
  const x = H.esyalar[i];
  if (ne === 'sil') { H.esyalar.splice(i, 1); HX.secEsya = null; }
  else if (ne === 'buyut') { x.w = Math.min(20, (+x.w || 1) + 1); x.h = Math.min(20, (+x.h || 1) + 1); }
  else if (ne === 'kucult') { if ((+x.w || 1) > 1 && (+x.h || 1) > 1) { x.w -= 1; x.h -= 1; } else { x.w = 1; x.h = 1; } }
  else if (ne === 'dondur') { x.r = ((+x.r || 0) + 1) % 4; const w = x.w; x.w = x.h; x.h = w; }
  else if (ne === 'gizle') x.gizli = !x.gizli;
  dmKaydet(); hrDmYenile();
}
document.addEventListener('keydown', e => {
  if (typeof dm === 'undefined' || !HX.secEsya || !HR.dmKok || !HR.dmKok.isConnected) return;
  if ((e.key === 'Delete' || e.key === 'Backspace') && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) { e.preventDefault(); hxEsyaIslem('sil'); }
  if (e.key === 'Escape') { HX.secEsya = null; hrDmYenile(); }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  [HR.dmKok, HR.oyKok].forEach(k => { if (k && k._mod) { k._mod = ''; hxPanelKapat(k); hxCiz(k); } });
});

/* ---------- işaretçi: çizim, silgi, eşya ---------- */
if (typeof hrBas === 'function') {
  const _b = hrBas;
  hrBas = function (k, e) { if (hxBas(k, e)) return; return _b.apply(this, arguments); };
}
function hxBas(k, e) {
  if (e.target.closest('.hx-arac, .hx-panel, .hv-rozet, .hr-zoom, .hr-esya-arac')) return true;
  if (!k._g || !k._d) return false;
  if (typeof HR !== 'undefined' && HR.sablon) return false;
  if (k._sec && k._sec.boya && k._sec.boya()) return false;
  const dmMi = hxDmMi(k);
  const solTus = e.pointerType !== 'mouse' || e.button === 0;
  if (!solTus) return false;
  const d = k._d, h = Math.max(10, +d.hucre || 50), ox = +d.ox || 0, oy = +d.oy || 0;
  const dinle = (hareket, bit) => {
    const son = ev => { window.removeEventListener('pointermove', hareket); window.removeEventListener('pointerup', son); window.removeEventListener('pointercancel', son); bit(ev); };
    window.addEventListener('pointermove', hareket); window.addEventListener('pointerup', son); window.addEventListener('pointercancel', son);
  };
  if (k._mod === 'kalem') {
    if (!dmMi && (typeof ES === 'undefined' || !ES.conn)) return true;
    e.preventDefault();
    const sv = k.querySelector('.hr-cizim');
    const yol = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    yol.setAttribute('stroke', k._renk); yol.setAttribute('stroke-width', k._kalin); sv.appendChild(yol);
    const P = []; const esik = 2.5 / (k._g.z || 1);
    const ekle = ev => { const [x, y] = hrSahneNokta(k, ev); const n = P.length; if (n && Math.hypot(x - P[n - 2], y - P[n - 1]) < esik) return; if (n >= 1600) return; P.push(Math.round(x), Math.round(y)); yol.setAttribute('d', hxYol(P)); };
    k._ciziyor = true; ekle(e);
    dinle(ekle, ev => {
      k._ciziyor = false; if (ev.type === 'pointercancel') { yol.remove(); return; }
      const c = { c: k._renk, w: k._kalin, p: P };
      if (dmMi) { hxCizimEkle(c, 'dm'); return; }
      const t = hxCizimTemiz(c); if (!t) { yol.remove(); return; }
      if (ES.harita) { ES.harita.cizimler = (ES.harita.cizimler || []).concat([Object.assign({ id: 'yerel' + hxYeniId(), s: ch.esId }, t)]); }
      esGonder(ES.conn, { t: 'cizim', c: t });
    });
    return true;
  }
  if (k._mod === 'silgi') {
    e.preventDefault();
    const silinen = new Set();
    const yok = ev => {
      const [x, y] = hrSahneNokta(k, ev); const pay = 6 / (k._g.z || 1);
      (d.cizimler || []).forEach(c => {
        if (silinen.has(c.id) || (!dmMi && c.s !== ch.esId)) return;
        const p = c.p || []; const r = (+c.w || 4) / 2 + pay;
        for (let i = 0; i < p.length - 1; i += 2) {
          const ax = p[i], ay = p[i + 1], bx = p[i + 2] ?? ax, by = p[i + 3] ?? ay;
          const dx = bx - ax, dy = by - ay; const L = dx * dx + dy * dy; const u = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)) : 0;
          if (Math.hypot(x - (ax + u * dx), y - (ay + u * dy)) <= r) { silinen.add(c.id); const el = k.querySelector(`.hr-cizim path[data-c="${CSS.escape(c.id)}"]`); if (el) el.remove(); break; }
        }
      });
    };
    yok(e);
    dinle(yok, ev => {
      if (!silinen.size) return;
      if (ev.type === 'pointercancel') { if (dmMi) hrDmYenile(); else hrOyYenile(); return; }
      const ids = [...silinen];
      if (dmMi) { hxCizimSil(ids, 'dm'); return; }
      const yerel = ids.filter(i => i.startsWith('yerel')); const uzak = ids.filter(i => !i.startsWith('yerel'));
      if (ES.harita) ES.harita.cizimler = (ES.harita.cizimler || []).filter(c => !silinen.has(c.id));
      if (uzak.length) esGonder(ES.conn, { t: 'cizimSil', ids: uzak });
      if (yerel.length) hrOyYenile();
    });
    return true;
  }
  if (!dmMi) return false;
  if (k._mod === 'esya') {
    e.preventDefault();
    hrBirakinca(e, ev => {
    const [px, py] = hrSahneNokta(k, ev); const T = HE_ESYA[HX.esyaTur] || HE_ESYA.kutu;
    const x = Math.max(0, Math.floor((px - ox) / h)), y = Math.max(0, Math.floor((py - oy) / h));
    const H = hxDm(); const yeni = { id: hxYeniId(), t: HX.esyaTur || 'kutu', x, y, w: T.w || 1, h: T.h || 1, r: 0 };
    H.esyalar.push(yeni); if (H.esyalar.length > 300) H.esyalar = H.esyalar.slice(-300);
    dmKaydet(); hrDmYenile(); });
    return true;
  }
  /* eşyayı seç / taşı / boyutlandır */
  const el = e.target.closest('.hr-esya');
  if (el && !e.target.closest('.hr-jeton')) {
    const H = hxDm(); const x = H.esyalar[+el.dataset.hxe]; if (!x) return false;
    e.preventDefault();
    const tutamak = e.target.classList.contains('hr-esya-tut');
    const [sx, sy] = hrSahneNokta(k, e); const x0 = x.x, y0 = x.y, w0 = x.w || 1, h0 = x.h || 1;
    const bas = { x: e.clientX, y: e.clientY, oynadi: false };
    if (HX.secEsya !== x.id) { HX.secEsya = x.id; hrDmYenile(); }
    const el2 = () => k.querySelector(`.hr-esya[data-hxe="${H.esyalar.indexOf(x)}"]`);
    dinle(ev => {
      if (!bas.oynadi && Math.hypot(ev.clientX - bas.x, ev.clientY - bas.y) < 4) return;
      bas.oynadi = true;
      const [px, py] = hrSahneNokta(k, ev); const n = el2(); if (!n) return;
      if (tutamak) { x.w = Math.max(1, Math.min(20, w0 + Math.round((px - sx) / h))); x.h = Math.max(1, Math.min(20, h0 + Math.round((py - sy) / h))); n.style.width = x.w * h + 'px'; n.style.height = x.h * h + 'px'; }
      else { x.x = Math.max(0, x0 + Math.round((px - sx) / h)); x.y = Math.max(0, y0 + Math.round((py - sy) / h)); n.style.left = ox + x.x * h + 'px'; n.style.top = oy + x.y * h + 'px'; }
    }, ev => { if (ev.type === 'pointercancel') Object.assign(x, { x: x0, y: y0, w: w0, h: h0 }); if (bas.oynadi) { dmKaydet(); hrDmYenile(); } });
    return true;
  }
  if (HX.secEsya) { HX.secEsya = null; hrDmYenile(); }
  return false;
}

/* ---------- hava efekti (tuval) ---------- */
const HV_ANIM = { koklar: new Set(), calisiyor: false, az: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches };
function hvHavaBaslat(k) { HV_ANIM.koklar.add(k); if (!HV_ANIM.calisiyor) { HV_ANIM.calisiyor = true; requestAnimationFrame(hvKare); } }
function hvKare(t) {
  let aktif = false;
  HV_ANIM.koklar.forEach(k => {
    const tur = k.dataset.hava;
    const c = k.querySelector('.hv-hava');
    const gor = k.isConnected && k.offsetWidth > 0 && !document.hidden;
    const parcacik = tur === 'yagmur' || tur === 'firtina' || tur === 'kar' || tur === 'tipi' || tur === 'ruzgar';
    if (!k.isConnected) { HV_ANIM.koklar.delete(k); return; }
    if (!parcacik) { if (c._tur) { c._tur = ''; c.getContext('2d').clearRect(0, 0, c.width, c.height); } return; }
    aktif = true; if (!gor) return;
    const W = k.offsetWidth, Hh = k.offsetHeight;
    if (c.width !== W || c.height !== Hh) { c.width = W; c.height = Hh; c._p = null; }
    if (c._tur !== tur || !c._p) {
      c._tur = tur; const yog = { yagmur: 1 / 5000, firtina: 1 / 1700, kar: 1 / 6000, tipi: 1 / 1800, ruzgar: 1 / 14000 }[tur];
      const n = Math.min(900, Math.round(W * Hh * yog));
      c._p = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * Hh, v: Math.random(), s: Math.random() }));
    }
    const g = c.getContext('2d'); g.clearRect(0, 0, W, Hh);
    const dt = HV_ANIM.az ? 0 : 1;
    if (tur === 'yagmur' || tur === 'firtina') {
      const egim = tur === 'firtina' ? 0.35 : 0.15; g.strokeStyle = tur === 'firtina' ? 'rgba(200,215,240,.55)' : 'rgba(190,205,235,.45)'; g.lineWidth = 1.2; g.beginPath();
      c._p.forEach(p => { const hiz = (tur === 'firtina' ? 16 : 11) + p.v * 6; const L = 9 + p.v * 9; p.y += hiz * dt; p.x += hiz * egim * dt; if (p.y > Hh) { p.y = -L; p.x = Math.random() * (W + 200) - 100; } if (p.x > W + 20) p.x -= W + 40; g.moveTo(p.x, p.y); g.lineTo(p.x - L * egim, p.y - L); });
      g.stroke();
    } else if (tur === 'kar' || tur === 'tipi') {
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath();
      c._p.forEach(p => { const hiz = (tur === 'tipi' ? 2.6 : 0.9) + p.v * 1.2; p.y += hiz * dt; p.x += ((tur === 'tipi' ? 3.2 : 0) + Math.sin((t / 900) + p.s * 6) * 0.6) * dt; if (p.y > Hh + 4) { p.y = -4; p.x = Math.random() * W; } if (p.x > W + 4) p.x = -4; const r = 1 + p.s * (tur === 'tipi' ? 1.8 : 2.2); g.moveTo(p.x + r, p.y); g.arc(p.x, p.y, r, 0, Math.PI * 2); });
      g.fill();
    } else if (tur === 'ruzgar') {
      g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1.4; g.beginPath();
      c._p.forEach(p => { const hiz = 9 + p.v * 8; p.x += hiz * dt; if (p.x > W + 80) { p.x = -80; p.y = Math.random() * Hh; } const L = 30 + p.s * 50; g.moveTo(p.x, p.y); g.quadraticCurveTo(p.x - L / 2, p.y - 4, p.x - L, p.y); });
      g.stroke();
    }
    if (tur === 'firtina' && !HV_ANIM.az) {
      const s = k.querySelector('.hv-simsek');
      if (!k._simsek && Math.random() < 0.004) { k._simsek = t; }
      if (k._simsek) { const fark = t - k._simsek; const a = fark < 80 ? 0.55 : fark < 160 ? 0.1 : fark < 240 ? 0.4 : Math.max(0, 0.4 - (fark - 240) / 600); s.style.opacity = a; if (fark > 900) { k._simsek = 0; s.style.opacity = 0; } }
    }
  });
  if (aktif) requestAnimationFrame(hvKare); else HV_ANIM.calisiyor = false;
}

/* ---------- DM: jeton / NPC görseli ---------- */
function hxGorselDugme(j) {
  const G = jgDepo(); const anahtar = j.oyuncu ? 'oy:' + j.ad : (j.yad || hxKok(j.ad));
  if (j.oyuncu) { const k = dm.karakterler.find(z => z.ch && z.ch.ad === j.ad); if (k && grGecerli(k.ch.gorsel)) return '<button type="button" class="dugme kucuk gr-var" disabled title="Oyuncu kendi görselini yükledi (karakter formunda ya da haritadaki 🖼 ile değiştirir)">🖼</button>'; } const var_ = !!(G[anahtar] && GR.depo[G[anahtar]]);
  return `<button type="button" class="dugme kucuk${var_ ? ' gr-var' : ''}" data-hx-jg="${esc(anahtar)}" title="${var_ ? 'Görseli değiştir / kaldır' : 'Görsel ekle'} ${j.oyuncu ? '(oyuncu kendi görselini yüklemediyse bu kullanılır)' : `(hazır resmin yerine geçer; aynı türdeki tüm jetonlarda görünür: ${esc(anahtar)})`}">🖼</button>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-hx-jg]'); if (!b || typeof dm === 'undefined') return;
  const a = b.dataset.hxJg; const G = jgDepo();
  if (G[a] && GR.depo[G[a]] && confirm(`"${a}" görselini kaldırmak için Tamam'a, yenisini seçmek için İptal'e basın.`)) { delete G[a]; dmKaydet(); grTemizle(); ciz(); return; }
  grSec(256, true).then(v => { if (!v) return; const id = grEkle(v); if (id) { jgDepo()[a] = id; dmKaydet(); ciz(); } });
});
if (typeof dm !== 'undefined') setTimeout(() => { try { grTemizle(); } catch (e) { /* yok */ } }, 3000);
