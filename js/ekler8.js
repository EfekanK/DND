/* Ekler 8: yoldaş jetonları, jeton kolaylıkları (ok tuşları, kopyala / yapıştır, kilit), merdivenle bağlı katlar, kısayol listesi.
   Kişiye özel sis harita3.js içindedir. İki sayfada da (DM ve oyuncu) yüklenir. */
'use strict';

const E8_DM = typeof dm !== 'undefined';
function e8Modal(html) { if (E8_DM && typeof modalAc === 'function') { modalAc(html); return; } document.getElementById('modal-icerik').innerHTML = html; document.getElementById('modal').hidden = false; }
function e8Yazida(t) { return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); }
function e8Bilgi(m) { if (E8_DM && HR.dmKok && HR.dmKok.isConnected && typeof gaBilgi === 'function') gaBilgi(m); else if (typeof esBildirimGoster === 'function') esBildirimGoster(m); }
const e8Harita = () => (E8_DM ? HR.dmKok : HR.oyKok);

/* ======================= 1) yoldaş jetonları ======================= */
/* Yoldaş, karakterin kendi verisindedir (ch.yoldaslar[i]); harita: true ise haritada jetonu olur ve karakterle birlikte iki yana eşitlenir. */
const YJ = { bellek: new WeakMap(), kim: '', yi: -1 };
const yjUygun = y => !!y && y.tur !== 'bicim' && !!y.yad;
function yjBilgi(c) {
  const an = JSON.stringify([c.yoldaslar, c.xp, c.seviye, c.sinif, c.altsinif, c.ekSiniflar, c.kural]); const h = YJ.bellek.get(c); if (h && h.an === an) return h.L;
  const s = hesapla(Object.assign(yeniKarakter(), c)); const L = (c.yoldaslar || []).map(y => (yjUygun(y) ? yoldasHesapla(c, s, y) : null)); YJ.bellek.set(c, { an, L }); return L;
}
if (E8_DM) {
  /* yoldaş hedef olarak yaratık gibi davranır: can, durum ve direnç doğrudan karakterin yoldaş kaydına işler */
  window.yjHedef = function (ad) {
    const j = hrDmJetonlar().find(z => z.yoldas && z.ad === ad); const k = j && dm.karakterler.find(z => z.ch && (z.ch.esId || 'ad:' + z.ch.ad) === j.sahip); const y = k && k.ch.yoldaslar[j.yi], b = y && yjBilgi(k.ch)[j.yi]; if (!b) return null;
    const x = { ad, yad: j.yad, zs: b.zs, maxhp: b.hpMax, yoldas: true }; Object.defineProperty(x, '_y', { value: y }); Object.defineProperty(x, 'gecici', { get: () => y.gecici, set: v => { y.gecici = v; } }); ['durumlar', 'buyuDurum', 'etkiler'].forEach(a => Object.defineProperty(x, a, { get: () => (y[a] = Array.isArray(y[a]) ? y[a] : []), set: v => { y[a] = v; } }));
    Object.defineProperty(x, 'hp', { get: () => (y.hp == null || y.hp === '' ? b.hpMax : Math.max(0, Math.min(b.hpMax, +y.hp || 0))), set: v => { y.hp = v; } }); return { x, ad, zs: b.zs };
  };
  { const _ih = iniHedefler; iniHedefler = function () { const h = _ih.apply(this, arguments); hrDmJetonlar().forEach(j => { if (j.yoldas) h.push({ v: 'm:' + j.ad, ad: '🐾 ' + j.ad }); }); return h; }; }
  { const _hc = hedefCoz; hedefCoz = function (v) { return _hc.apply(this, arguments) || (String(v || '').startsWith('m:') ? yjHedef(v.slice(2)) : null); }; }
  { const _ha = hedefAdla; hedefAdla = function (ad) { return _ha.apply(this, arguments) || yjHedef(ad); }; }
  { const _mv = masaHedefV; masaHedefV = function (ad) { return _mv.apply(this, arguments) || (yjHedef(ad) ? 'm:' + ad : ''); }; }
  /* yoldaşa verilen büyü durumu: konsantrasyon bitince kalkar, sahibinin turu sonunda kurtarma yinelenir */
  const yjTum = () => hrDmJetonlar().filter(j => j.yoldas).map(j => Object.assign({ sahip: j.sahip }, yjHedef(j.ad))).filter(h => h.x && h.x.buyuDurum.length);
  { const _kk = buyuDurumKonsKontrol; buyuDurumKonsKontrol = function () { const L = dm.ini.liste, Y = dm.karakterler.some(k => k.ch && (k.ch.yoldaslar || []).some(y => y && (y.buyuDurum || []).length)) ? yjTum() : []; if (!Y.length) return _kk.apply(this, arguments); dm.ini.liste = L.concat(Y.map(h => h.x)); try { return _kk.apply(this, arguments); } finally { dm.ini.liste = L; } }; }
  { const _ts = buyuDurumTurSonu; buyuDurumTurSonu = function (ie) { const r = _ts.apply(this, arguments); const k = ie && ie.kid && kBul(ie.kid); if (k) yjTum().filter(h => h.sahip === (k.ch.esId || 'ad:' + k.ch.ad)).forEach(h => _ts(h.x)); return r; }; }
  /* savaşta jetona tıklamak hedef seçer; kartı Hedef satırındaki düğme açar */
  { const _sp = siradakiPanel; siradakiPanel = function () { const h = _sp.apply(this, arguments), v = dm.ini.sonHedef || ''; const j = v.startsWith('m:') && !dm.ini.liste.some(x => x.ad === v.slice(2)) && hrDmJetonlar().find(z => z.yoldas && z.ad === v.slice(2)); return j ? h.replace(/(<select id="sp-hedef">[\s\S]*?<\/select>)/, m => `${m} <button type="button" class="dugme kucuk" data-yj="dmAc" data-kim="${esc(j.sahip)}" data-yi="${j.yi}">🐾 Yoldaş kartı</button>`) : h; }; }
  /* hrDmJetonlar içinden çağrılır */
  window.yjEkle = function (L) {
    dm.karakterler.forEach(k => {
      const c = k.ch; if (!c || !Array.isArray(c.yoldaslar) || !c.yoldaslar.some(y => y && y.harita) || !L.some(j => j.oyuncu && j.ad === c.ad)) return;
      const B = yjBilgi(c);
      c.yoldaslar.forEach((y, i) => {
        const h = y.harita && B[i]; if (!h) return; const varMi = a => L.some(j => j.ad === a);
        const kok = String(y.ad || '').trim().slice(0, 40) || `${h.y.ad} (${c.ad})`; let ad = kok; if (varMi(ad)) ad = `${kok} (${c.ad})`; for (let n = 2; varMi(ad); n++) ad = `${kok} ${n}`;
        L.push({ ad, yad: h.y.ad, resim: hxDmResim({ ad: h.y.ad, yad: h.y.ad }, null), oyuncu: false, yoldas: true, sahip: c.esId || 'ad:' + c.ad, yi: i, esId: null, boy: hrYaratikBoy(h.y.ad), can: [h.hp, h.hpMax], dustu: h.hp <= 0, durumlar: Array.isArray(y.durumlar) ? y.durumlar : [] });
      });
    });
  };
  /* ilk konum: sahibinin yanındaki boş kare */
  window.yjYer = function (H, L, j, bos) {
    const s = L.find(z => z.oyuncu && hsKimlik(z) === j.sahip); const p = s && H.konum[s.ad]; if (!p) return null;
    return katBosYer(H, p, s.boy || 1, j.boy || 1, bos);
  };
  if (typeof hxGorselDugme === 'function') {
    const _g8 = hxGorselDugme;
    hxGorselDugme = function (j) {
      if (!j) return _g8.apply(this, arguments);
      const kilit = `<button type="button" class="dugme kucuk${j.kilit ? ' ana' : ''}" data-jk="kilit" data-ad="${esc(j.ad)}" aria-pressed="${!!j.kilit}" title="${j.kilit ? 'Kilidi aç' : 'Kilitle: siz de oyuncu da yanlışlıkla oynatamaz'}">🔒</button>`;
      if (j.yoldas) return `${kilit}<button type="button" class="dugme kucuk" data-yj="dmKaldir" data-kim="${esc(j.sahip)}" data-yi="${j.yi}" title="Yoldaşı haritadan kaldır (karakterde kalır)">✕</button>`;
      return _g8.apply(this, arguments) + kilit + (j.oyuncu ? '' : `<button type="button" class="dugme kucuk" data-jk="cogalt" data-ad="${esc(j.ad)}" title="Çoğalt: aynısından bir tane daha koyar">⧉</button>`);
    };
  }
  if (typeof haritaDmMesaj === 'function') { const _hm8 = haritaDmMesaj; haritaDmMesaj = function (b) { return kisiIle(b && b.esId, () => _hm8.apply(this, arguments)); }; }
  if (typeof tpFirsatKontrol === 'function') {
    const _fk8 = tpFirsatKontrol;
    tpFirsatKontrol = function (J, ad, eski) {
      const j = J.find(z => z.ad === ad); if (!j || !j.yoldas) return _fk8.call(this, J.filter(z => !z.yoldas), ad, eski);
      if (!eski || !dm.ini.liste.length || j.dustu) return; const yr = yaratikBul(j.yad); if (yr && (yr.ozellikler || []).some(o => /fırsat saldırısı (almaz|tetiklemez)/.test(o[1]))) return; const once = Object.assign({}, j, { x: eski[0], y: eski[1] });
      J.filter(z => !z.oyuncu && !z.yoldas && !z.bekle && !z.npc && !z.dustu && dm.ini.liste.some(x => x.ad === z.ad) && tpYakin(once, z) && !tpYakin(j, z))
        .forEach(z => { kayitEkle({ kim: z.ad, ne: `⚡ Fırsat saldırısı fırsatı: ${ad} yanından ayrıldı`, detay: 'Geri Çekilme (Disengage) yaptıysa yok sayın', toplam: '⚡', firsat: { y: z.ad, h: ad } }); ES.cizBekle = true; });
      kayitCiz();
    };
  }
}
function yjBul() {
  if (!E8_DM) return { c: ch, k: null };
  const k = dm.karakterler.find(z => z.ch && (z.ch.esId || 'ad:' + z.ch.ad) === YJ.kim); return k ? { c: k.ch, k } : null;
}
function yjSatir(c, i, h, dmMi) {
  const y = c.yoldaslar[i]; const zincir = c.sinif === 'warlock' || (c.ekSiniflar || []).some(e => e && e.sinif === 'warlock'); const oran = Math.max(0, Math.min(100, h.hp / Math.max(1, h.hpMax) * 100));
  const dz = Array.isArray(y.durumlar) ? y.durumlar : [];
  return `<div class="yj-kart" data-yi="${i}"><div class="yj-ad"><b>${esc(h.ad)}</b> <small>${h.ad !== h.y.ad ? esc(h.y.ad) + ' · ' : ''}ZS ${h.zs} · hız ${esc(h.hiz)}</small></div>
    <div class="yj-can"><i style="width:${oran}%"></i><span>${h.hp} / ${h.hpMax} CP${parseInt(y.gecici) ? ` +${parseInt(y.gecici)}` : ''}</span></div>${(y.etkiler || []).length ? `<div class="hx-p-sat">${y.etkiler.map(e => `<b class="yj-durum" title="${esc(e.etki ? etkiYazi(e) : '')}">✨ ${esc(e.ad)}</b>`).join('')}</div>` : ''}${dz.length ? `<div class="hx-p-sat">${dz.map(d => (dmMi ? `<button type="button" class="dugme kucuk" data-yj="durum" data-d="${esc(d)}" title="Durumu kaldır">${esc(d)} ✕</button>` : `<b class="yj-durum">${esc(d)}</b>`)).join('')}</div>` : ''}
    <div class="hx-p-sat"><input type="number" min="1" max="999" value="${YJ.n || 1}" data-yj-n aria-label="Miktar"><button type="button" class="dugme kucuk" data-yj="hasar">− Hasar</button><button type="button" class="dugme kucuk" data-yj="iyi">＋ İyileştir</button>
      ${dmMi ? `<button type="button" class="dugme kucuk" data-eylem="yGoster" data-yad="${esc(h.y.ad)}" data-kim="${esc(h.ad)}">📖 Kartı aç</button>` : ''}</div>
    ${!dmMi && (y.tur !== 'familiar' || zincir) && h.saldirilar.some(a => a.atak !== null) ? `<div class="hx-p-sat">${h.saldirilar.map((a, n) => (a.atak === null ? '' : `<button type="button" class="dugme kucuk" data-yj="at" data-n="${n}" title="${esc(a.metin)}">🎲 ${esc(a.ad)} <small>${isaret(a.atak)}${a.hasar ? ' · ' + esc(a.hasar) : ''}</small></button>`)).join('')}</div>` : ''}
    ${y.tur === 'familiar' ? `<p class="hx-p-not">Familiar ${zincir ? 'yalnızca Pact of the Chain ile saldırabilir' : 'saldıramaz'}; Yardım eylemi yapabilir, dokunma büyülerini onun üzerinden yapabilirsin. 0 CP'de kaybolur.</p>` : ''}
    <div class="hx-p-sat"><button type="button" class="dugme kucuk${y.harita ? '' : ' ana'}" data-yj="${dmMi ? 'dmKaldir' : 'harita'}"${dmMi ? ` data-kim="${esc(YJ.kim)}" data-yi="${i}"` : ''}>${y.harita ? '✕ Haritadan kaldır' : '🗺 Haritaya koy'}</button></div></div>`;
}
function yjPanel() {
  const V = yjBul(); if (!V) return ''; const c = V.c, B = yjBilgi(c); const L = (c.yoldaslar || []).map((y, i) => [i, B[i]]).filter(z => z[1] && (!E8_DM || z[0] === YJ.yi));
  const bas = `<div class="hx-p-bas"><b>🐾 ${E8_DM ? esc((c.ad || 'Oyuncu') + ' · yoldaşı') : 'Yoldaşlarım'}</b><button type="button" data-hx="kapat" title="Kapat">×</button></div>`;
  const kart = L.map(([i, h]) => yjSatir(c, i, h, E8_DM)).join('');
  if (E8_DM) return bas + kart;
  const T = YJ.tur || 'familiar'; const s = hesapla(c);
  const uygun = YARATIKLAR.filter(y => yoldasUygun(T, y, s)).sort((a, b) => kdSayi(a.kd) - kdSayi(b.kd) || a.ad.localeCompare(b.ad, 'tr'));
  return `${bas}${kart || '<p class="hx-p-not">Henüz yoldaşın yok. Familiar, hayvan yoldaş, binek ya da çağırdığın bir yaratığı aşağıdan ekle; jetonunu haritada sen oynatırsın.</p>'}
    <details class="yj-ekle"${L.length ? '' : ' open'}><summary>＋ Yoldaş ekle</summary><div class="hx-p-sat"><select data-yj-tur aria-label="Tür">${Object.entries(YOLDAS_TUR).filter(([k]) => k !== 'bicim').map(([k, a]) => `<option value="${k}"${k === T ? ' selected' : ''}>${esc(a)}</option>`).join('')}</select></div>
    <div class="hx-p-sat"><select data-yj-yad aria-label="Yaratık">${uygun.map(y => `<option value="${esc(y.ad)}">${esc(y.ad)} (KD ${esc(y.kd)})</option>`).join('')}</select><input type="text" data-yj-ad maxlength="40" placeholder="Adı (isteğe bağlı)"></div>
    <div class="hx-p-sat"><button type="button" class="dugme kucuk ana" data-yj="ekle">＋ Ekle ve haritaya koy</button></div></details>`;
}
function yjPanelAc(k) { if (!k) return; const h = yjPanel(); if (h) { hxPanelYaz(k, 'yj', h); YJ.html = h; } }
function yjTazele() { const k = e8Harita(); const p = k && k.querySelector('.hx-panel'); if (!p || p.hidden || p.dataset.tur !== 'yj' || (p.contains(document.activeElement) && e8Yazida(document.activeElement))) return; const h = yjPanel(); if (!h) p.hidden = true; else if (h !== YJ.html) yjPanelAc(k); }
function yjKaydet() { if (E8_DM) { dmKaydet(); hrDmYenile(); } else { kaydet(); if (typeof esOyuncuTik === 'function') esOyuncuTik(); ciz(true); } yjPanelAc(e8Harita()); }
function yjAt(h, a) {
  /* zar paneliyle aynı akış: hedef, isabet, hasar düğmesi. Oyuncunun eylemi, menzili ve durumları karışmaz */
  const mt = a.metin || '', J = OZ.hedefler.map(x => mzJeton(x)), bn = mzJeton(h.ad), uz = bn && J.length && J.every(Boolean) ? Math.max(...J.map(j => mzMesafe(bn, j))) : 0;
  const karma = /yakın/i.test(mt) && /menzilli|fırlatma \d/i.test(mt), uzak = karma ? uz > (+(/(\d+)\s*ft/.exec(mt) || [])[1] || 5) : /menzilli/i.test(mt); // fırlatılabilen: hedef erimin dışındaysa fırlatılır
  const el = document.createElement('button'); Object.assign(el.dataset, { r: a.atak, rAd: `🐾 ${h.ad}: ${a.ad}`, rTur: 'saldiri', rSald: uzak ? 'ranged' : 'melee' }); if (a.hasar) el.dataset.rHasar = a.hasar;
  YJ.atis = h.ad; OZ._ekoSus = true; try { ozAt(el); } finally { OZ._ekoSus = false; YJ.atis = false; }
}
if (typeof ozDurumlar === 'function') { const _od8 = ozDurumlar; ozDurumlar = function (c) { const r = _od8.apply(this, arguments); return YJ.atis ? Object.assign({}, r, { durumlar: [], etkiler: [], yorgunluk: 0 }) : r; }; }
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-yj]'); if (!b) return; const is = b.dataset.yj;
  if (is === 'ac') { const k = e8Harita(), p = k.querySelector('.hx-panel'); if (!p.hidden && p.dataset.tur === 'yj') p.hidden = true; else { k._alt = ''; yjPanelAc(k); } return; }
  if (is === 'dmAc') { YJ.kim = b.dataset.kim; YJ.yi = +b.dataset.yi; yjPanelAc(HR.dmKok); return; }
  if (is === 'dmKaldir') { YJ.kim = b.dataset.kim; const V = yjBul(); const y = V && V.c.yoldaslar[+b.dataset.yi]; if (y) { y.harita = false; dmKaydet(); hrDmYenile(); ciz(); } const p = HR.dmKok && HR.dmKok.querySelector('.hx-panel'); if (p && p.dataset.tur === 'yj') p.hidden = true; return; }
  if (is === 'ekle') {
    const p = b.closest('.yj-ekle'); const yad = p.querySelector('[data-yj-yad]').value; if (!yad) return;
    ch.yoldaslar = ch.yoldaslar || []; ch.yoldaslar.push({ tur: p.querySelector('[data-yj-tur]').value, yad, ad: p.querySelector('[data-yj-ad]').value.trim(), harita: true }); yjKaydet(); return;
  }
  const V = yjBul(); if (!V) return; const kart = b.closest('.yj-kart'); const i = +(kart || b).dataset.yi; const y = (V.c.yoldaslar || [])[i]; if (!y) return; const h = yjBilgi(V.c)[i]; if (!h) return;
  if (is === 'harita') { y.harita = !y.harita; yjKaydet(); if (y.harita && !ES.harita) esBildirimGoster('🐾 Yoldaşın, DM haritayı açtığında haritada görünecek.'); return; }
  if (is === 'durum') { y.durumlar = (y.durumlar || []).filter(d => d !== b.dataset.d); yjKaydet(); return; }
  if (is === 'at') { yjAt(h, h.saldirilar[+b.dataset.n]); return; }
  const n = Math.max(1, Math.min(999, parseInt(kart.querySelector('[data-yj-n]').value) || 1)); YJ.n = n;
  y.hp = is === 'hasar' ? Math.max(0, h.hp - n) : Math.min(h.hpMax, h.hp + n); yjKaydet();
});
document.addEventListener('change', e => { const t = e.target; if (t.matches && t.matches('[data-yj-tur]')) { YJ.tur = t.value; t.blur(); yjPanelAc(HR.oyKok); const d = HR.oyKok.querySelector('.yj-ekle'); if (d) d.open = true; } });
if (typeof hxCiz === 'function') { const _c8 = hxCiz; hxCiz = function () { const r = _c8.apply(this, arguments); try { yjTazele(); } catch (e) { console.error(e); } return r; }; }
if (!E8_DM) {
  if (typeof hxAracHTML === 'function') { const _a8 = hxAracHTML; hxAracHTML = function () { return _a8.apply(this, arguments) + '<button type="button" class="hx-g" data-yj="ac" title="Familiar, hayvan yoldaş, binek ya da çağırdığın yaratık: haritaya koy, canını izle, saldırt"><span>🐾</span><small>Yoldaş</small></button>'; }; }
  /* yoldaşın yürüyüşü oyuncunun hareketinden düşmez */
  { const _mf8 = hrOySec.maxFt; hrOySec.maxFt = function (j) { return j.benim ? null : _mf8 ? _mf8.apply(this, arguments) : null; }; }
  if (typeof yoldasBolumu === 'function') { const _yb8 = yoldasBolumu; yoldasBolumu = function () { let n = 0; return _yb8.apply(this, arguments).replace(/<div class="be-satir">[\s\S]*?<div class="izgara">/g, m => { const i = n++; const y = (ch.yoldaslar || [])[i]; return yjUygun(y) ? m + `<label class="kutu"><input type="checkbox" data-k="yoldaslar.${i}.harita"${y.harita ? ' checked' : ''}> 🗺 Haritada jetonu olsun</label>` : m; }); }; }
}

/* ======================= 2) jeton kolaylıkları ======================= */
const JK = { L: [], fare: null };
/* kilit rozeti ve ok tuşuyla oynatılacak jetonun çerçevesi */
function jkBoya(k) {
  const J = (k._d && k._d.jetonlar) || []; const ok = jkSecili(k);
  k.querySelectorAll('.hr-jetonlar .hr-jeton').forEach(el => { const j = J[+el.dataset.i]; el.classList.toggle('ok-sec', !!j && HR.odak === k && ok.includes(j)); if (j && j.kilit && !el.querySelector('.jk-kilit')) el.insertAdjacentHTML('beforeend', '<span class="jk-kilit">🔒</span>'); });
}
if (typeof hrJetonCiz === 'function') { const _jc8 = hrJetonCiz; hrJetonCiz = function (k) { const r = _jc8.apply(this, arguments); try { jkBoya(k); } catch (e) { /* yok */ } return r; }; }
/* seçili jetonlar: Shift ile seçilenler, yoksa son tıklanan; oyuncuda kendi jetonu */
function jkSecili(k) {
  const J = (k._d && k._d.jetonlar) || [];
  if (!E8_DM) { const a = J.find(j => j.ad === k._ok && (j.ben || j.benim)) || J.find(j => j.ben); return a ? [a] : []; }
  if (k._cs && k._cs.size) return J.filter(j => k._cs.has(j.ad)); const a = k._ok && J.find(j => j.ad === k._ok); return a ? [a] : [];
}
document.addEventListener('pointerdown', e => {
  const k = e.target.closest && e.target.closest('.hr-alan'); const once = HR.odak; HR.odak = k || null;
  if (once && once !== k) try { jkBoya(once); } catch (er) { /* yok */ }
  if (!k || !k._d) return; const el = e.target.closest('.hr-jetonlar .hr-jeton');
  if (el) { const j = k._d.jetonlar[+el.dataset.i]; if (j && !e.shiftKey && (E8_DM || j.ben || j.benim)) k._ok = j.ad; }
  else if (!e.target.closest('button, .hx-panel, .hx-arac, .hx-alt, .hr-zoom, .hv-rozet, .cs-serit')) k._ok = '';
  jkBoya(k);
}, true);
document.addEventListener('pointermove', e => { if (E8_DM && HR.dmKok && HR.dmKok._g && e.target.closest && e.target.closest('.hr-alan') === HR.dmKok) JK.fare = [e.clientX, e.clientY]; }, { passive: true });
if (!E8_DM && typeof hrOyAc === 'function') { const _oa8 = hrOyAc; hrOyAc = function () { const r = _oa8.apply(this, arguments); HR.odak = HR.oyKok; return r; }; }
function jkHazir(e) {
  const k = HR.odak; if (!k || !k.isConnected || !k._d || !k._g || !k.offsetWidth || k !== e8Harita() || e8Yazida(e.target) || k._suruk || HR.sablon) return null;
  const m = document.getElementById('modal'); return m && !m.hidden ? null : k;
}
function jkSinir(d) { const h = Math.max(10, +d.hucre || 50); const [W, H] = hrSahneBoyut(d); return [Math.floor((W - (+d.ox || 0)) / h), Math.floor((H - (+d.oy || 0)) / h)]; }
function jkGit(k, dx, dy) {
  const S = jkSecili(k); if (!S.length) return false; const G = S.filter(j => !j.kilit); if (!G.length) { e8Bilgi('🔒 Bu jeton kilitli.'); return true; }
  const [mx, my] = jkSinir(k._d); if (G.some(j => j.x + dx < 0 || j.y + dy < 0 || j.x + dx + (j.boy || 1) > mx || j.y + dy + (j.boy || 1) > my)) return true;
  if (!E8_DM) { const j = G[0]; const en = hrOySec.maxFt ? hrOySec.maxFt(j) : null; if (en != null && en < 5) { if (hrOySec.fazla) hrOySec.fazla(5, en); return true; } hrOySec.birak(j, j.x + dx, j.y + dy); hrOyYenile(); return true; }
  if (G.length === 1) { hrDmSec.birak(G[0], G[0].x + dx, G[0].y + dy); hrDmYenile(); return true; }
  const H = hrDm(); G.forEach(j => { H.konum[j.ad] = [j.x + dx, j.y + dy]; }); dmKaydet(); hrDmYenile(); return true;
}
function jkVeri(ad) {
  const H = hrDm(); const p = H.konum[ad] || [0, 0]; const o = { ad, x: p[0], y: p[1], boy: H.boyEk[ad], isik: (H.jetonIsik || {})[ad], gizli: !!H.gizli[ad] };
  const a = dm.ini.liste.find(x => x.ad === ad && !x.kid); if (a) return Object.assign(o, { t: 'ini', v: JSON.parse(JSON.stringify(a)) });
  const b = (H.bekleyen || []).find(x => x.ad === ad); if (b) return Object.assign(o, { t: 'bek', v: JSON.parse(JSON.stringify(b)) });
  const n = (H.npcJeton || []).find(x => x.ad === ad); return n ? Object.assign(o, { t: 'npc', v: { ad } }) : null;
}
function jkKopyala(adlar) { const L = adlar.map(jkVeri).filter(Boolean); if (L.length) JK.L = L; return L.length; }
function jkYeniAd(ad) { const kok = hxKok(ad) || ad; for (let n = 2; n < 999; n++) { const a = `${kok} ${n}`; if (adAyir(a) === a && !hrDmJetonlar().some(j => j.ad === a)) return a; } return ad + '*'; }
function jkYapistir(hucre) {
  if (!JK.L.length) { e8Bilgi('Önce bir jetonu tıklayıp Ctrl+C ile kopyalayın.'); return; }
  const H = hrDm(); H.bekleyen = H.bekleyen || []; H.npcJeton = H.npcJeton || []; H.jetonIsik = H.jetonIsik || {}; const mx0 = Math.min(...JK.L.map(z => z.x)), my0 = Math.min(...JK.L.map(z => z.y)); const [MX, MY] = jkSinir(H); const yeni = [];
  JK.L.forEach(z => {
    const ad = jkYeniAd(z.ad); const boy = z.boy || hrYaratikBoy(z.v.yad); const hedef = hucre ? [hucre[0] + z.x - mx0, hucre[1] + z.y - my0] : [z.x + boy, z.y];
    if (z.t === 'npc') H.npcJeton.push({ ad });
    else {
      const x = Object.assign(JSON.parse(JSON.stringify(z.v)), { ad, durumlar: [] }); if (x.maxhp) x.hp = x.maxhp; ['sasir', 'efsE', 'efsD', 'kat'].forEach(a => delete x[a]);
      const I = dm.ini; const yer = z.t === 'ini' && I.liste.length ? Math.max(I.liste.findIndex(q => q.ad === z.ad), I.liste.findIndex(q => q.ad === (yeni[yeni.length - 1] || '')) ) : -1;
      if (z.t === 'ini' && I.liste.length) { const i = yer < 0 ? I.liste.length : yer + 1; I.liste.splice(i, 0, x); if (i <= I.sira) I.sira++; } else H.bekleyen.push(x);
    }
    H.konum[ad] = [Math.max(0, Math.min(MX - boy, hedef[0])), Math.max(0, Math.min(MY - boy, hedef[1]))]; if (z.boy) H.boyEk[ad] = z.boy; if (z.isik) H.jetonIsik[ad] = z.isik; if (z.gizli) H.gizli[ad] = true; yeni.push(ad);
  });
  const k = HR.dmKok; if (k) { csSet(k).clear(); if (yeni.length > 1) yeni.forEach(a => csSet(k).add(a)); else k._ok = yeni[0]; }
  dmKaydet(); ciz(); hrDmYenile(); if (k) csBoya(k); e8Bilgi(`⧉ ${yeni.length === 1 ? yeni[0] : yeni.length + ' jeton'} eklendi`);
}
function jkKilit(adlar, v) { const H = hrDm(); H.kilit = H.kilit || {}; adlar.forEach(a => { if (v) H.kilit[a] = true; else delete H.kilit[a]; }); dmKaydet(); ciz(); hrDmYenile(); }
document.addEventListener('keydown', e => {
  const k = jkHazir(e); if (!k) return; const ct = e.ctrlKey || e.metaKey;
  const ok = !ct && !e.altKey && !e.shiftKey && { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
  if (ok) { if (jkGit(k, ...ok)) e.preventDefault(); return; }
  if (!E8_DM || e.altKey || e.shiftKey) return; const h = String(e.key).toLowerCase();
  if (ct && h === 'c') { if (String(getSelection())) return; const S = jkSecili(k); if (!S.length) return; e.preventDefault(); const n = jkKopyala(S.map(j => j.ad)); e8Bilgi(n ? `📋 ${n === 1 ? S.find(j => !j.oyuncu && !j.yoldas).ad : n + ' jeton'} kopyalandı · Ctrl+V: farenin olduğu yere koyar` : 'Oyuncu jetonları ve yoldaşlar kopyalanamaz.'); }
  else if (ct && h === 'v') { e.preventDefault(); let c = null; if (JK.fare) { const d = k._d, g = Math.max(10, +d.hucre || 50); const [px, py] = hrSahneNokta(k, { clientX: JK.fare[0], clientY: JK.fare[1] }); c = [Math.floor((px - (+d.ox || 0)) / g), Math.floor((py - (+d.oy || 0)) / g)]; } jkYapistir(c); }
  else if (!ct && h === 'l') { const S = jkSecili(k); if (!S.length) return; e.preventDefault(); const v = !S.every(j => j.kilit); jkKilit(S.map(j => j.ad), v); e8Bilgi(v ? '🔒 Kilitlendi' : 'Kilit açıldı'); }
});
if (E8_DM && typeof csSerit === 'function') {
  const _cs8 = csSerit;
  csSerit = function (k) {
    _cs8.apply(this, arguments); const s = k.querySelector('.cs-serit'); if (!s || !hxDmMi(k)) return; const S = jkSecili(k); if (!S.length) return; const hep = S.every(j => j.kilit);
    s.querySelector('button[data-cs]').insertAdjacentHTML('beforebegin', `${S.some(j => !j.oyuncu && !j.yoldas) ? '<button type="button" class="cs-d" data-jk="cogaltSec">⧉ Çoğalt</button>' : ''}<button type="button" class="cs-d" data-jk="kilitSec">🔒 ${hep ? 'Kilidi aç' : 'Kilitle'}</button>`);
  };
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-jk]'); if (!b || !E8_DM) return; const is = b.dataset.jk, ad = b.dataset.ad;
  if (is === 'kilit') jkKilit([ad], !(hrDm().kilit || {})[ad]);
  else if (is === 'cogalt') { if (jkKopyala([ad])) jkYapistir(null); }
  else { const S = jkSecili(HR.dmKok); if (is === 'kilitSec') { jkKilit(S.map(j => j.ad), !S.every(j => j.kilit)); csBoya(HR.dmKok); } else if (jkKopyala(S.map(j => j.ad))) { const L = JK.L; const x = Math.min(...L.map(z => z.x)), sag = Math.max(...L.map(z => z.x + (z.boy || hrYaratikBoy(z.v.yad)))), y = Math.min(...L.map(z => z.y)); jkYapistir([sag, y, x]); } }
});

/* ======================= 3) katlar: merdivenle bağlı sahneler ======================= */
/* İğne: n.git = { s: sahne kimliği, i: karşı iğne }. Grup ayrılırsa dm.kisiSahne[kim] = kişinin bulunduğu sahne.
   Savaştaki yaratıkta x.kat = bulunduğu sahne (yoksa her sahnede görünür). */
function katBosYer(H, p, pb, b, bos) {
  const ok = (x, y) => x >= 0 && y >= 0 && bos(x, y, b) && !(typeof dvYolEngel === 'function' && dvYolEngel(H, p, [x, y], b));
  for (let r = 1; r <= 6; r++) for (let y = p[1] - r - b + 1; y <= p[1] + pb - 1 + r; y++) for (let x = p[0] - r - b + 1; x <= p[0] + pb - 1 + r; x++) if (Math.max(p[0] - (x + b - 1), x - (p[0] + pb - 1), p[1] - (y + b - 1), y - (p[1] + pb - 1)) === r && ok(x, y)) return [x, y];
  return null;
}
if (E8_DM) {
  /* hrDmJetonlar içinden: başka katta olanlar listeden çıkar */
  window.katSuz = function (L) {
    const K = dm.kisiSahne || {}, ayri = Object.keys(K).length > 0, bu = shBu(); const kat = dm.ini.liste.some(x => x.kat);
    /* grup bağlı bir başka kattaysa DM'in baktığı katta oyuncu jetonu görünmez */
    const uzak = !ayri && dm.sahneYayin && bu !== dm.sahneYayin && katBagli(bu, dm.sahneYayin); if (!ayri && !kat && !uzak) return;
    const varS = new Set(shListe().map(s => s.id));
    for (let i = L.length - 1; i >= 0; i--) {
      const j = L[i]; let s = ''; if (j.oyuncu || j.yoldas) s = uzak ? dm.sahneYayin : shKisiId(hsKimlik(j)); else if (!j.bekle && !j.npc) { const x = dm.ini.liste.find(z => z.ad === j.ad); s = (x && x.kat) || ''; }
      if (s && s !== bu && varS.has(s)) L.splice(i, 1);
    }
  };
  const katKomsu = id => { const s = shListe().find(x => x.id === id); const h = id === dm.sahneAktif && !SH.icinde ? dm.harita : s && s.h; return ignListe(h || {}).map(n => n.git && n.git.s).filter(Boolean); };
  window.katBagli = function (a, b) { const g = new Set([a]), L = [a]; while (L.length) { const x = L.pop(); if (x === b) return true; katKomsu(x).forEach(y => { if (!g.has(y)) { g.add(y); L.push(y); } }); } return false; };
  const katIsaretle = id => dm.ini.liste.forEach(x => { if (!x.kid && !x.kat) x.kat = id; });
  const _gec8 = shGec; shGec = function (s) { const e = dm.sahneAktif; if (s && e && s.id !== e && katBagli(e, s.id)) katIsaretle(e); return _gec8.apply(this, arguments); };
  /* iğneyi bir sahneye bağla; karşı uca eş merdiven konur */
  window.katBagla = function (n, hedefId) {
    const A = shAktif() || shYeni('1. kat'); if (n.git) { const E = shListe().find(s => s.id === n.git.s), i = n.git.i; if (E) shSahneIle(E, () => { const H = hrDm(); H.igneler = ignListe(H).filter(z => z.id !== i); }); delete n.git; }
    if (!hedefId) { dmKaydet(); return null; }
    let S = shListe().find(s => s.id === hedefId); const H = hrDm();
    if (hedefId === '+') {
      let m = shListe().length + 1; while (shListe().some(s => s.ad === `${m}. kat`)) m++;
      S = { id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ad: `${m}. kat`, guncel: Date.now(), g: '', h: { resimId: '', gen: 0, yuk: 0, hucre: H.hucre || 50, ox: 0, oy: 0, izgara: true, paylas: true, konum: {}, gizli: {}, isaretler: [], boyEk: {}, igneler: [] } };
      ['sis', 'sisKisi', 'gorusModu', 'isikFt', 'sisOto', 'zaman', 'hava', 'isikEtki'].forEach(a => { if (H[a] !== undefined) S.h[a] = JSON.parse(JSON.stringify(H[a])); });
      const L = shListe(); L.splice(L.indexOf(A) + 1, 0, S);
    }
    if (!S || S.id === A.id) return null;
    const pid = 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); if (!n.ad) n.ad = 'Merdiven'; Object.assign(n, { ikon: '🪜', gizli: false, git: { s: S.id, i: pid } });
    shSahneIle(S, () => { const T = hrDm(); const [mx, my] = jkSinir(T); T.igneler = ignListe(T); T.igneler.push({ id: pid, x: Math.min(n.x, mx - 0.5), y: Math.min(n.y, my - 0.5), ad: n.ad, not: '', acik: '', ikon: '🪜', renk: n.renk, gizli: false, df: '', git: { s: A.id, i: n.id } }); });
    dmKaydet(); return S;
  };
  /* kimler: oyuncu kimlikleri; yaratiklar: jeton adları. from ve to sahne kimliği, git: { s, i } */
  window.katTasi = function (kimler, yaratiklar, from, git) {
    const A = shListe().find(s => s.id === from), S = shListe().find(s => s.id === git.s); if (!A || !S || A === S) return [];
    const kim = new Set(kimler), yar = new Set(yaratiklar || []); let giden = [], bek = [], npc = [];
    shSahneIle(A, () => {
      const H = hrDm(); const J = hrDmJetonlar(); giden = J.filter(j => (j.oyuncu || j.yoldas ? kim.has(hsKimlik(j)) : yar.has(j.ad))).map(j => ({ ad: j.ad, boy: H.boyEk[j.ad] || 0, isik: (H.jetonIsik || {})[j.ad], b: j.boy || 1 })); const g = new Set(giden.map(j => j.ad));
      bek = (H.bekleyen || []).filter(x => g.has(x.ad)); npc = (H.npcJeton || []).filter(x => g.has(x.ad)); if (bek.length) H.bekleyen = H.bekleyen.filter(x => !g.has(x.ad)); if (npc.length) H.npcJeton = H.npcJeton.filter(x => !g.has(x.ad));
      g.forEach(a => { delete H.konum[a]; });
    });
    const gor = shGosterilenId(); dm.kisiSahne = dm.kisiSahne || {};
    dm.karakterler.forEach(k => { const id = k.ch && (k.ch.esId || 'ad:' + k.ch.ad); if (id && !shKisiId(id)) dm.kisiSahne[id] = gor || from; });
    kim.forEach(id => { dm.kisiSahne[id] = S.id; }); katIsaretle(from); dm.ini.liste.forEach(x => { if (yar.has(x.ad) && !x.kid) x.kat = S.id; });
    shSahneIle(S, () => {
      const H = hrDm(); H.bekleyen = (H.bekleyen || []).concat(bek); H.npcJeton = (H.npcJeton || []).concat(npc); const n = ignListe(H).find(z => z.id === git.i); const p = n ? [Math.floor(n.x), Math.floor(n.y)] : [1, 1];
      const g = new Set(giden.map(j => j.ad)); const [mx, my] = jkSinir(H); const D = hrDmJetonlar().filter(j => !g.has(j.ad)).map(j => [j.x, j.y, j.boy || 1]);
      const bos = (x, y, b) => x + b <= mx && y + b <= my && !D.some(d => x < d[0] + d[2] && d[0] < x + b && y < d[1] + d[2] && d[1] < y + b);
      giden.forEach(j => { const y = katBosYer(H, p, 1, j.b, bos) || p.slice(); H.konum[j.ad] = y; D.push([y[0], y[1], j.b]); if (j.boy) H.boyEk[j.ad] = j.boy; if (j.isik) { H.jetonIsik = H.jetonIsik || {}; H.jetonIsik[j.ad] = j.isik; } });
    });
    katDuzelt(); HS.sonKonum = ''; HS.gorA = ''; ES.son._harita = null; dmKaydet(); return giden.map(j => j.ad);
  };
  /* herkes yine aynı kattaysa ayrı görünüm biter */
  window.katDuzelt = function () { const V = Object.keys(dm.kisiSahne || {}).filter(k => dm.karakterler.some(x => x.ch && (x.ch.esId || 'ad:' + x.ch.ad) === k)).map(k => dm.kisiSahne[k]); const T = new Set(V); if (T.size > 1) return; dm.kisiSahne = {}; if (T.size === 1) { const id = [...T][0]; dm.sahneYayin = id === dm.sahneAktif ? '' : id; } };
  const katBildir = (kimler, ad) => ES.baglantilar.forEach(b => { if (b.esId && kimler.includes(b.esId)) esGonder(b.conn, { t: 'bildirim', metin: `🪜 ${ad}: yeni kata geçtin.` }); });
  const _ip8 = ignPanel;
  ignPanel = function (n) {
    const L = shListe().filter(s => s.id !== dm.sahneAktif); const g = n.git && shListe().find(s => s.id === n.git.s);
    const J = hrDmJetonlar().filter(j => j.oyuncu); const S = jkSecili(HR.dmKok).filter(j => !j.oyuncu && !j.yoldas); const cs = HR.dmKok._cs && HR.dmKok._cs.size ? S : [];
    const merdiven = n.ikon === '🪜' || !!n.git;
    const sor = merdiven && !g ? `<p><b>Bu merdiven nereye çıksın?</b></p><div class="hx-p-sat"><button type="button" class="dugme kucuk ana" data-kat-bag="+">＋ Yeni kat (boş harita)</button>${L.slice(0, 8).map(s => `<button type="button" class="dugme kucuk" data-kat-bag="${s.id}">🗺 ${esc(s.ad)}</button>`).join('')}</div>` : '';
    const k = `<div class="kat-kutu">${sor}<label class="ign-et"${sor && L.length <= 8 ? ' hidden' : ''}>${merdiven ? 'Gittiği yer' : '🪜 Bu iğne bir merdiven olsun, şuraya götürsün'} <select data-kat-git><option value="">— geçit değil —</option>${L.map(s => `<option value="${s.id}"${g === s ? ' selected' : ''}>${esc(s.ad)}</option>`).join('')}<option value="+">＋ Yeni kat (boş harita)</option></select></label>
      ${n.git && !g ? '<p class="hx-p-not">⚠ Bağlı olduğu sahne silinmiş.</p>' : ''}
      ${g ? `<div class="kat-kim">${J.map(j => `<label><input type="checkbox" data-kat-kim="${esc(hsKimlik(j))}" checked> ${esc(j.ad)}</label>`).join('') || '<small>Bu katta oyuncu jetonu yok.</small>'}</div>
      ${cs.length ? `<p class="hx-p-not">Seçili ${cs.length} yaratık da geçer: ${esc(cs.map(j => j.ad).join(', '))}</p>` : ''}
      <div class="hx-p-sat"><button type="button" class="dugme kucuk ana" data-kat="gec">🪜 Geçir: ${esc(g.ad)}</button><button type="button" class="dugme kucuk" data-kat="bak">👁 Yalnızca ben gideyim</button></div>
      <label class="kat-serbest"><input type="checkbox" data-kat-serbest${n.serbest === false ? '' : ' checked'}> Oyuncular merdivenin yanındayken kendileri geçebilsin</label>` : ''}</div>`;
    const h = _ip8.apply(this, arguments); if (!merdiven) return h.replace('<label class="ign-et">📖 Defter kaydı', k + '<label class="ign-et">📖 Defter kaydı');
    /* merdivende önce geçiş, not ayarları altta */
    const i = h.indexOf('<div class="hx-p-sat ign-ikon">'), s = h.lastIndexOf('<div class="hx-p-sat">'); if (i < 0 || s < i) return h + k;
    return h.slice(0, i).replace('Not iğnesi</b>', 'Merdiven</b>') + k + `<details class="kat-not"${n.not || n.acik || n.df ? ' open' : ''}><summary>Not ve görünüm</summary>${h.slice(i, s)}</details>` + h.slice(s).replace('İğneyi sil', 'Merdiveni sil');
  };
  const katIgne = () => ignBul(HR.dmKok && HR.dmKok._ign);
  const katBagYap = v => { const n = katIgne(); if (!n) return; const id = n.id; const S = katBagla(n, v); grKaydet(); ciz(); hrDmYenile(); const n2 = ignBul(id); if (n2) ignAc(HR.dmKok, n2); if (S) e8Bilgi(`🪜 "${S.ad}" bağlandı; orada da bir merdiven var, yerini sürükleyip düzeltin`); };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-kat-bag]'); if (b) katBagYap(b.dataset.katBag); });
  document.addEventListener('change', e => {
    const t = e.target; if (!t.matches) return;
    if (t.matches('[data-kat-git]')) katBagYap(t.value);
    else if (t.matches('[data-kat-serbest]')) { const n = katIgne(); if (n) { n.serbest = t.checked; dmKaydet(); } }
  });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-kat]'); if (!b) return; const n = katIgne(); const S = n && n.git && shListe().find(s => s.id === n.git.s); if (!S) return; const from = dm.sahneAktif;
    if (b.dataset.kat === 'gec') {
      const p = b.closest('.hx-panel'); const kim = [...p.querySelectorAll('[data-kat-kim]:checked')].map(x => x.dataset.katKim); const yar = HR.dmKok._cs && HR.dmKok._cs.size ? jkSecili(HR.dmKok).filter(j => !j.oyuncu && !j.yoldas).map(j => j.ad) : [];
      if (!kim.length && !yar.length) { alert('Geçecek kimse seçili değil.'); return; }
      const G = katTasi(kim, yar, from, n.git); kayitEkle({ kim: 'DM', ne: `🪜 ${S.ad}: ${G.length} jeton geçti`, detay: G.join(', '), toplam: '🪜' }); katBildir(kim, S.ad); csSet(HR.dmKok).clear();
    }
    hxPanelKapat(HR.dmKok); shGec(S);
  });
  /* oyuncu kendisi geçmek istedi */
  const _dm8 = esDmMesaj;
  esDmMesaj = function (conn, m) {
    if (!m || m.t !== 'kat') return _dm8.apply(this, arguments);
    const b = ES.baglantilar.get(conn.peer); if (!b || !b.esId) return; const red = t => esGonder(conn, { t: 'bildirim', metin: t }); let git = null, from = '';
    const neden = kisiIle(b.esId, () => shYayinIle(() => {
      const H = hrDm(), n = ignListe(H).find(z => z.id === String(m.id || '')); if (!n || n.gizli || !n.git || n.serbest === false) return 'Bu geçit kapalı.';
      const j = hrDmJetonlar().find(z => z.oyuncu && z.esId === b.esId); if (!j) return 'Jetonun bu haritada değil.'; if (j.kilit) return '🔒 DM jetonunu kilitledi.';
      const gx = Math.max(0, Math.floor(n.x) - (j.x + (j.boy || 1) - 1), j.x - Math.floor(n.x)), gy = Math.max(0, Math.floor(n.y) - (j.y + (j.boy || 1) - 1), j.y - Math.floor(n.y)); if (Math.max(gx, gy) > 1) return '🪜 Önce merdivenin yanına git (en fazla 5 ft).';
      const I = dm.ini, x = I.liste[I.sira]; if (I.liste.some(z => z.kid && (kBul(z.kid) || { ch: {} }).ch.esId === b.esId) && !(x && x.kid && kBul(x.kid) && kBul(x.kid).ch.esId === b.esId)) return '⏳ Savaşta yalnızca kendi sıranda geçebilirsin.';
      git = n.git; from = shBu(); return '';
    }));
    if (neden) { red(neden); return; }
    const G = katTasi([b.esId], [], from, git); if (!G.length) { red('Bu geçidin bağlı olduğu yer artık yok.'); return; }
    kayitEkle({ kim: G[0], ne: `🪜 Merdivenden geçti: ${shSahneAd(git.s)}`, detay: G.slice(1).join(', '), toplam: '🪜', oyuncu: true }); katBildir([b.esId], shSahneAd(git.s)); ES.cizBekle = true; hrDmYenile();
  };
  /* sahne sekmelerinde: grup ayrıldıysa hangi katta kaç kişi var */
  if (typeof shSekmeHTML === 'function') { const _sk8 = shSekmeHTML; shSekmeHTML = function () { let h = _sk8.apply(this, arguments); const S = {}; Object.keys(dm.kisiSahne || {}).forEach(k => { const c = dm.karakterler.find(x => x.ch && (x.ch.esId || 'ad:' + x.ch.ad) === k); if (c) (S[dm.kisiSahne[k]] = S[dm.kisiSahne[k]] || []).push(c.ch.ad); }); Object.entries(S).forEach(([id, L]) => { h = h.replace(new RegExp(`(data-shs="${id}"[^>]*>\\s*<span class="sh-kucuk">)`), `$1<i class="sh-kisi" title="Bu katta: ${esc(L.join(', '))}">🧑${L.length}</i>`); }); return h; }; }
  document.addEventListener('DOMContentLoaded', () => { const _t8 = hrDmSec.tikla; hrDmSec.tikla = function (j) { if (j && j.yoldas) { if (dm.sekme === 'masa' && dm.ini.liste.length) return _t8 && _t8.apply(this, arguments); YJ.kim = j.sahip; YJ.yi = j.yi; yjPanelAc(HR.dmKok); return; } return _t8 && _t8.apply(this, arguments); }; });
} else {
  const _io8 = ignOyPanel;
  ignOyPanel = function (n) { const h = _io8.apply(this, arguments); return n.git ? h.replace('<small>DM bu yer için not yazmamış.</small>', '') + `<div class="hx-p-sat"><button type="button" class="dugme ana" data-kat-oy="${esc(n.id)}">🪜 Buradan geç</button></div>` : h; };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-kat-oy]'); if (!b) return; esGonder(ES.conn, { t: 'kat', id: b.dataset.katOy }); hxPanelKapat(HR.oyKok); });
}

/* ======================= 4) kısayol listesi ======================= */
const KISAYOL = [
  ['Jetonlar', [['Tıkla', 'Hedef seç (tekrar tıkla: kaldır)', 'd'], ['Tıkla', 'Hedef seç; kendi yoldaşında kartını aç', 'o'], ['Sürükle', 'Taşı; mesafe ft olarak yazar'], ['← ↑ → ↓', 'Son tıkladığın jetonu bir kare yürüt', 'd'], ['← ↑ → ↓', 'Jetonunu bir kare yürüt (yoldaşına tıkladıysan onu)', 'o'], ['Shift + tık', 'Birden çok jeton seç', 'd'], ['Shift + sürükle', 'Kutu içindeki jetonları seç', 'd'], ['Ctrl + C / Ctrl + V', 'Yaratık ya da NPC jetonunu kopyala, farenin yerine yapıştır', 'd'], ['L', 'Seçili jetonu kilitle ya da kilidini aç', 'd']]],
  ['Harita', [['Boş yeri sürükle', 'Haritayı kaydır'], ['Fare tekerleği', 'Yakınlaştır, uzaklaştır'], ['İki parmak', 'Dokunmatik ekranda yakınlaştır ve kaydır'], ['Basılı tut', 'Herkese o yeri işaret et'], ['Alt + ← →', 'Önceki ya da sonraki sahneye geç', 'd'], ['Ctrl + Z', 'Haritadaki son değişikliği geri al', 'd'], ['Delete', 'Seçili harita eşyasını sil', 'd'], ['Alt (duvar çizerken)', 'Izgaraya yapışmadan çiz', 'd']]],
  ['Genel', [['Esc', 'Açık pencereyi, aracı ya da seçimi kapat'], ['?', 'Bu listeyi aç']]],
];
function kisayolHTML() { const p = E8_DM ? 'o' : 'd'; return KISAYOL.map(([b, L]) => `<h4>${b}</h4><dl class="ks-liste">${L.filter(x => x[2] !== p).map(([t, a]) => `<dt><kbd>${esc(t)}</kbd></dt><dd>${esc(a)}</dd>`).join('')}</dl>`).join(''); }
function kisayolAc() { e8Modal(`<h3>⌨ Kısayollar</h3><p class="modal-alt">Klavye kısayolları haritaya bir kez tıkladıktan sonra çalışır.</p>${kisayolHTML()}`); }
document.addEventListener('keydown', e => { if (e.key !== '?' || e.ctrlKey || e.metaKey || e8Yazida(e.target)) return; const m = document.getElementById('modal'); if (m && !m.hidden) return; e.preventDefault(); kisayolAc(); });
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-kisayol]')) kisayolAc(); });
if (E8_DM && typeof masaYardimHTML === 'function') { const _my8 = masaYardimHTML; masaYardimHTML = function () { return _my8.apply(this, arguments) + '<p class="masa-yardim-alt"><button type="button" class="dugme kucuk" data-kisayol>⌨ Kısayollar</button></p>'; }; }
if (!E8_DM && typeof hrOyAc === 'function') { const _ok8 = hrOyAc; hrOyAc = function () { const r = _ok8.apply(this, arguments); const u = document.querySelector('#hr-oy .hr-oy-bilgi'); if (u && !document.querySelector('#hr-oy [data-kisayol]')) u.insertAdjacentHTML('afterend', '<button type="button" class="dugme kucuk ks-d" data-kisayol title="Kısayollar">⌨ <span>Kısayollar</span></button>'); return r; }; }

/* Savaş sürerken seyrek kullanılan düğmeler tek satırda toplanır: saldırı düğmeleri yukarıda kalır */
if (E8_DM && typeof masaHTML === 'function') {
  const _md8 = masaHTML;
  masaHTML = function () {
    let h = _md8.apply(this, arguments); if (!dm.ini.liste.length) return h;
    const al = re => { const m = re.exec(h); return m ? m[0] : ''; }, bk = al(/<div class="bk-sat">[\s\S]*?<\/div>/), alt = al(/<div class="masa-alt">[\s\S]*?<\/div>/); if (!alt) return h;
    const B = []; if (bk) { let y = bk.replace(/<button[^>]*data-bk="(?:gorunmeyenBeklet|hepsiBeklet)"[\s\S]*?<\/button>/g, m => { B.push(m.replace('⏸ Hepsi<', '⏸ Hepsini beklet<')); return ''; }); if (!/<button/.test(y)) y = ''; h = h.replace(bk, () => y); }
    /* 📋 Karşılaşma haritanın üstünde zaten var; oyuncular sıraya girmediyse inisiyatif düğmesi açıkta kalır */
    let ic = alt.slice(alt.indexOf('>') + 1, -6).replace(/<button[^>]*data-masa-pop="hazir"[\s\S]*?<\/button>/, ''), on = '';
    if (dm.karakterler.length && !dm.ini.liste.some(x => x.kid)) ic = ic.replace(/<button[^>]*data-eylem="grupIni"[\s\S]*?<\/button>/, m => { on = m; return ''; });
    return h.replace(alt, () => `${on ? `<div class="masa-alt">${on}</div>` : ''}<details class="masa-diger" data-katlanir="savasDiger"${(dm.katlar || {}).savasDiger ? ' open' : ''}><summary>⚙ Savaş seçenekleri</summary><div class="masa-alt">${ic}${B.join('')}</div></details>`);
  };
}
