/* =====================================================================
   Ölçüm ve alan araçları, alandan hasar, jetonda durum simgeleri,
   jetona bağlı ışık kaynakları (DM ve oyuncu sayfası ortak)
   ===================================================================== */

/* ---------- sol çubuktaki "📏 Ölç" grubunun alt menüsü */
const OLC_SEKIL = [['daire', '⚪', 'Küre / daire', 'yarıçap'], ['kup', '⬛', 'Küp', 'kenar'], ['koni', '🔺', 'Koni', 'uzunluk'], ['cizgi', '➖', 'Çizgi', 'uzunluk']];
function olcAltHTML(k, dmMi) {
  const ft = k._olcFt || 20;
  return `<button type="button" data-hxs="1" data-hx="mod" data-mod="olc" class="${k._mod === 'olc' ? 'aktif' : ''}">📏 <em>Cetvel (sürükle)</em></button>
    <div class="hx-alt-sat olc-ft">Alan boyu <input type="number" min="5" max="120" step="5" value="${ft}" data-olc-ft aria-label="Alan boyu (ft)"> ft</div>
    <div class="hx-alt-sat olc-sekil">${OLC_SEKIL.map(([s, ik, ad, ol]) => `<button type="button" data-olc-sablon="${s}" title="${ad}: ${ft} ft ${ol}. Koni ve çizgi ${dmMi ? 'sıradaki yaratıktan' : 'jetonunuzdan'} başlar.">${ik}<small>${ad.split(' ')[0]}</small></button>`).join('')}</div>
    <small class="hx-alt-not">${dmMi ? 'Şablonu koyunca alandakilere tek tıkla kurtarma zarı ve hasar uygulayabilirsiniz.' : 'Şablon, alana kimlerin girdiğini gösterir.'}</small>`;
}

function hxPanelYaz(k, tur, html) { const p = k.querySelector(".hx-panel"); if (!p) return; p.dataset.tur = tur; p.innerHTML = html; p.hidden = false; }
/* ---------- cetvel: kare merkezinden kare merkezine, 5 ft / kare */
function olcMesafe(dx, dy) {
  const a = Math.abs(dx), b = Math.abs(dy); const cap = Math.min(a, b), duz = Math.max(a, b) - cap;
  return { ft: Math.max(a, b) * 5, ft5105: (duz + cap + Math.floor(cap / 2)) * 5, kare: Math.max(a, b) };
}
function olcSvg(k) {
  let sv = k.querySelector('.hr-olcer');
  if (!sv) { const j = k.querySelector('.hr-jetonlar'); if (!j) return null; j.insertAdjacentHTML('afterend', '<svg class="hr-olcer" xmlns="http://www.w3.org/2000/svg"></svg>'); sv = k.querySelector('.hr-olcer'); }
  const d = k._d; if (d && typeof hrSahneBoyut === 'function') { const [W, H] = hrSahneBoyut(d); sv.setAttribute('width', W); sv.setAttribute('height', H); sv.setAttribute('viewBox', `0 0 ${W} ${H}`); }
  return sv;
}
function olcTemizle(k) { const sv = k && k.querySelector('.hr-olcer'); if (sv) sv.innerHTML = ''; }
if (typeof hxBas === 'function') {
  const _bo = hxBas;
  hxBas = function (k, e) {
    if (k._mod !== 'olc' || !k._g || !k._d || (typeof HR !== 'undefined' && HR.sablon)) return _bo.apply(this, arguments);
    if (e.target.closest && e.target.closest('.hx-arac, .hx-panel, .hv-rozet, .hr-zoom, .hr-esya-arac')) return _bo.apply(this, arguments);
    if (e.pointerType === 'mouse' && e.button !== 0) return _bo.apply(this, arguments);
    e.preventDefault();
    const d = k._d, h = Math.max(10, +d.hucre || 50), ox = +d.ox || 0, oy = +d.oy || 0;
    const hucre = ev => { const [px, py] = hrSahneNokta(k, ev); return [Math.floor((px - ox) / h), Math.floor((py - oy) / h)]; };
    const [x0, y0] = hucre(e); let x1 = x0, y1 = y0;
    const sv = olcSvg(k); if (!sv) return true;
    const ciz = () => {
      const m = olcMesafe(x1 - x0, y1 - y0);
      const ax = ox + (x0 + .5) * h, ay = oy + (y0 + .5) * h, bx = ox + (x1 + .5) * h, by = oy + (y1 + .5) * h;
      const yaz = `${m.ft} ft · ${m.kare} kare`;
      const fs = Math.max(12, Math.min(28, h * 0.42));
      sv.innerHTML = `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}"/><circle cx="${ax}" cy="${ay}" r="${h * .14}"/><circle cx="${bx}" cy="${by}" r="${h * .14}"/>
        <g transform="translate(${bx + h * .35},${by - h * .35})"><rect x="-4" y="${-fs}" width="${yaz.length * fs * .58 + 8}" height="${fs * 1.35}" rx="6"/><text x="2" y="${fs * .1}" font-size="${fs}">${yaz}</text></g>`;
      const o = k.querySelector('.hr-olcu'); if (o) { o.hidden = false; o.classList.remove('asim'); o.style.left = '8px'; o.style.top = '8px'; o.textContent = `📏 ${m.ft} ft (${m.kare} kare)${m.ft5105 !== m.ft ? ` · 5-10-5 kuralıyla ${m.ft5105} ft` : ''}`; }
    };
    ciz();
    const hareket = ev => { const [a, b] = hucre(ev); if (a !== x1 || b !== y1) { x1 = a; y1 = b; ciz(); } };
    const son = () => { window.removeEventListener('pointermove', hareket); window.removeEventListener('pointerup', son); window.removeEventListener('pointercancel', son); };
    window.addEventListener('pointermove', hareket); window.addEventListener('pointerup', son); window.addEventListener('pointercancel', son);
    return true;
  };
}
/* araç değişince cetvel çizgisi ve ölçü yazısı kalkar */
if (typeof hxCiz === 'function') {
  const _co = hxCiz;
  hxCiz = function (k) {
    const r = _co.apply(this, arguments);
    try {
      k.classList.toggle('olc-boya', k._mod === 'olc');
      if (k._mod !== 'olc' && k._olcVardi) { olcTemizle(k); const o = k.querySelector('.hr-olcu'); if (o && !(typeof HR !== 'undefined' && HR.sablon)) o.hidden = true; }
      k._olcVardi = k._mod === 'olc';
    } catch (e) { /* yok */ }
    return r;
  };
}

/* ---------- alan şablonu */
function olcKaynak(k, dmMi) {
  const J = (k._d && k._d.jetonlar) || [];
  if (dmMi) { const x = dm.ini.liste[dm.ini.sira]; if (x && J.some(j => j.ad === x.ad)) return x.ad; const s = dm.ini.sonHedef; return null; }
  const ben = J.find(j => j.ben); return ben ? ben.ad : null;
}
document.addEventListener('input', e => { const t = e.target; if (!t.matches || !t.matches('[data-olc-ft]')) return; const k = t.closest('.hr-alan'); if (k) k._olcFt = Math.max(5, Math.min(120, Math.round((+t.value || 20) / 5) * 5)); });
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-olc-sablon]'); if (!b) return;
  const k = b.closest('.hr-alan'); if (!k || !k._d) return;
  const dmMi = hxDmMi(k); const sekil = b.dataset.olcSablon; const ft = k._olcFt || 20;
  const kaynak = olcKaynak(k, dmMi);
  if ((sekil === 'koni' || sekil === 'cizgi') && !kaynak) { alert(dmMi ? 'Koni ve çizgi sıradaki yaratığın jetonundan başlar. İnisiyatifte sıradaki yaratığı haritaya koyun (ya da küre / küp kullanın).' : 'Koni ve çizgi jetonunuzdan başlar; jetonunuz haritada görünmüyor.'); return; }
  const adS = (OLC_SEKIL.find(x => x[0] === sekil) || [])[2] || 'Alan';
  k._alt = ''; k._mod = ''; hxPanelKapat(k); hxCiz(k);
  hrSablonBaslat(k, {
    sekil, ft, gen: 5, ad: `${adS} ${ft} ft`, kaynak: sekil === 'koni' || sekil === 'cizgi' ? kaynak : null,
    bitir: (adlar, r) => {
      if (dmMi) olcHasarAc(k, adlar, r, `${adS} ${ft} ft`);
      else { const o = k.querySelector('.hr-olcu'); if (o) { o.hidden = false; o.textContent = `📐 ${adS} ${ft} ft: ${adlar.length ? adlar.join(', ') : 'alanda kimse yok'}`; clearTimeout(k._olcZ); k._olcZ = setTimeout(() => { o.hidden = true; }, 6000); } }
    }
  });
});

/* ---------- DM: alandakilere kurtarma zarı ve hasar */
function olcHasarHTML(S) {
  const yet = ['', 'STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
  return `<div class="hx-p-bas"><b>💥 ${esc(S.ad)}</b><button type="button" data-hx="kapat" title="Kapat">×</button></div>
    ${S.adlar.length ? `<div class="olc-hedef">${S.adlar.map(a => `<label><input type="checkbox" data-olch-ad="${esc(a)}" checked> ${esc(a)}</label>`).join('')}</div>` : '<p class="hx-p-not">Alanda jeton yok. Yine de alanı haritada gösterebilirsiniz.</p>'}
    <div class="hx-p-sat"><label>Hasar <input type="text" data-olch="zar" value="${esc(S.zar || '8d6')}" size="7" placeholder="8d6"></label><label>Tür <input type="text" data-olch="tur" value="${esc(S.tur || '')}" size="8" placeholder="ateş"></label></div>
    <div class="hx-p-sat"><label>Kurtarma <select data-olch="yet">${yet.map(y => `<option value="${y}"${y === (S.yet ?? 'DEX') ? ' selected' : ''}>${y ? YETENEK_KISA[y] : 'yok (hepsi vurulur)'}</option>`).join('')}</select></label><label>ZS <input type="number" data-olch="kz" value="${S.kz || 15}" min="1" max="30" style="width:56px"></label></div>
    <label class="hx-p-sat"><input type="checkbox" data-olch="yari"${S.yari !== false ? ' checked' : ''}> Başaranlar yarım hasar alır</label>
    <label class="hx-p-sat"><input type="checkbox" data-olch="goster"${S.goster !== false ? ' checked' : ''}> Alanı haritada göster (tur sonunda silinir)</label>
    <div class="hx-p-sat"><button type="button" class="dugme ana" data-olch-uygula>🎲 Zarları at ve uygula</button><button type="button" class="dugme" data-hx="kapat">Vazgeç</button></div>
    <p class="hx-p-not">Hasar bir kez atılır. Canavarların kurtarması otomatik atılır; çevrimiçi oyuncular kendi ekranlarında atar, çevrimdışı oyuncular için otomatik atılır.</p>`;
}
function olcHasarAc(k, adlar, r, ad) {
  const son = dm.olcSon || {};
  k._olcS = Object.assign({}, son, { ad, adlar, r });
  hxPanelYaz(k, 'olch', olcHasarHTML(k._olcS));
}
function olcOyuncuKurtarma(kk, yet, kz) {
  const s = hesaplaK(kk); const bonus = ((s.kurtarma && s.kurtarma[yet]) || 0) + yorgunCeza(kk.ch);
  const e = typeof durumEtkisi === 'function' ? durumEtkisi(typeof kDurum === 'function' ? Object.assign({}, kDurum(kk), { k24: K24(kk.ch), zirhDez: zirhDezAl(kk.ch) }) : { durumlar: [], yorgunluk: 0 }, 'kurtarma', yet) : { av: [], dez: [], oto: '' };
  const mod = e.av.length && !e.dez.length ? 'avantaj' : e.dez.length && !e.av.length ? 'dezavantaj' : 'normal';
  const a = zarAt(20), c = zarAt(20); const nat = mod === 'avantaj' ? Math.max(a, c) : mod === 'dezavantaj' ? Math.min(a, c) : a;
  const toplam = nat + bonus;
  return { toplam, basari: !e.oto && toplam >= kz, detay: e.oto ? `(${e.oto}: otomatik başarısız)` : `d20[${mod === 'normal' ? a : a + ',' + c}]${bonus >= 0 ? '+' : ''}${bonus}${mod !== 'normal' ? ' (' + mod + ')' : ''}` };
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-olch-uygula]'); if (!b || typeof dm === 'undefined') return;
  const k = b.closest('.hr-alan'); const S = k && k._olcS; if (!S) return;
  const p = k.querySelector('.hx-panel'); const v = n => { const el = p.querySelector(`[data-olch="${n}"]`); return el ? (el.type === 'checkbox' ? el.checked : el.value.trim()) : ''; };
  const zar = v('zar'), tur = v('tur'), yet = v('yet'), kz = Math.max(1, +v('kz') || 10), yari = v('yari'), goster = v('goster');
  const secili = [...p.querySelectorAll('[data-olch-ad]')].filter(x => x.checked).map(x => x.dataset.olchAd);
  let R = null;
  if (zar) { R = ifadeAt(zar); if (!R) { alert('Hasar ifadesi anlaşılamadı. Örnek: 8d6, 3d10+4, 12'); return; } }
  dm.olcSon = { zar, tur, yet, kz, yari, goster };
  const tam = R ? Math.max(0, R.toplam) : 0;
  if (R) kayitEkle({ kim: 'DM', ne: `💥 ${S.ad}${tur ? ' (' + tur + ')' : ''} hasarı`, detay: `${R.detay}${yet ? ` · KZ ${kz} ${YETENEK_KISA[yet]} kurtarması` : ''}`, toplam: tam });
  secili.forEach(ad => {
    const h = hedefAdla(ad); if (!h) return;
    if (yet && h.k && typeof tpTehdit === 'function' && tpTehdit(h, { tur: 'kurtarma', kim: 'DM', ne: S.ad, yet, kz, hasar: tam, hasarDetay: R ? R.detay : '', tip: tur, parca: [[tam, tur]], yari: !!yari, durumlar: [] })) return; // çevrimiçi oyuncu kendisi atar
    let mk = tam, not = '';
    if (yet) {
      const K = h.k ? olcOyuncuKurtarma(h.k, yet, kz) : canavarKurtarma(h.x, yet, kz, false);
      mk = K.basari ? (yari ? Math.floor(tam / 2) : 0) : tam;
      not = `${YETENEK_KISA[yet]} kurtarması ${K.toplam} ${K.basari ? '✓ başarılı' : '✗ başarısız'} (${K.detay})`;
    }
    const dv = mk > 0 ? hasarVer(h, mk, { parca: [[mk, tur]], buyu: true }) : null; const kalan = dv ? dv.kalan : null; if (dv) { mk = dv.mk; if (dv.not) not += dv.not; }
    kayitEkle({ kim: h.ad, ne: `💥 ${S.ad}: ${mk} hasar${tur ? ' ' + tur : ''}`, detay: [not, kalan != null ? `kalan CP ${kalan}` : ''].filter(Boolean).join(' · '), toplam: mk, oyuncu: !!h.k });
  });
  if (goster && S.r && S.r.hucreler && S.r.hucreler.length && typeof alanEkle === 'function') alanEkle({ ad: S.ad, hucreler: S.r.hucreler, ft: S.r.ft, anlik: true, turYazi: tur }, 'DM');
  hxPanelKapat(k); k._olcS = null; dmKaydet(); ciz();
});

/* ---------- jetonda durum simgeleri */
const DURUM_IKON = { 'Kör': '🙈', 'Büyülenmiş': '💘', 'Sağır': '🙉', 'Korkmuş': '😱', 'Yakalanmış': '🤝', 'Etkisiz': '💫', 'Görünmez': '👻', 'Felçli': '⚡', 'Taşlaşmış': '🗿', 'Zehirlenmiş': '🤢', 'Yerde': '⤵', 'Kısıtlanmış': '⛓', 'Sersemlemiş': '😵', 'Bilinçsiz': '💤' };
const ISIK_TUR = [['', 'Işık yok', 0], ['mum', '🕯 Mum (5 ft)', 2], ['mesale', '🔥 Meşale (40 ft)', 8], ['fener', '🏮 Fener (60 ft)', 12]];
if (typeof hrJetonCiz === 'function') {
  const _jc = hrJetonCiz;
  hrJetonCiz = function (k) {
    const r = _jc.apply(this, arguments);
    try {
      const J = (k._d && k._d.jetonlar) || [];
      k.querySelectorAll('.hr-jetonlar .hr-jeton').forEach(el => {
        const j = J[+el.dataset.i]; if (!j) return;
        const ik = (j.durumlar || []).map(d => DURUM_IKON[d] || '•');
        if (j.kons) ik.unshift('🔮');
        const isk = (ISIK_TUR.find(t => t[0] === j.isik) || [])[1];
        if (isk) ik.push(isk.split(' ')[0]);
        if (!ik.length) return;
        const g = ik.slice(0, 4).join('') + (ik.length > 4 ? `<b>+${ik.length - 4}</b>` : '');
        el.insertAdjacentHTML('beforeend', `<span class="hr-durumlar" title="${esc([j.kons ? 'Konsantrasyon' : '', ...(j.durumlar || []), isk || ''].filter(Boolean).join(', '))}">${g}</span>`);
      });
    } catch (e) { /* yok */ }
    return r;
  };
}
/* jeton verisine konsantrasyon ve ışık bilgisi */
if (typeof hrDmJetonlar === 'function') {
  const _dj = hrDmJetonlar;
  hrDmJetonlar = function () {
    const L = _dj.apply(this, arguments);
    try {
      const I = hrDm().jetonIsik || {};
      L.forEach(j => {
        if (j.oyuncu) { const kk = dm.karakterler.find(z => z.ch && z.ch.ad === j.ad); if (kk && (kk.kons || (kk.ch.oyun && kk.ch.oyun.kons))) j.kons = true; }
        if (I[j.ad]) j.isik = I[j.ad];
      });
    } catch (e) { /* yok */ }
    return L;
  };
}
if (typeof haritaGorunum === 'function') {
  const _hg = haritaGorunum;
  haritaGorunum = function () {
    const r = _hg.apply(this, arguments);
    if (r && Array.isArray(r.jetonlar)) {
      const ek = typeof shYayinIle === 'function' ? shYayinIle(() => hrDmJetonlar()) : hrDmJetonlar();
      r.jetonlar.forEach(j => { const e = ek.find(x => x.ad === j.ad); if (e) { if (e.kons) j.kons = true; if (e.isik) j.isik = e.isik; } });
    }
    return r;
  };
}

/* ---------- jetona bağlı ışık: DM jeton listesinde 🔦 düğmesi */
function hsJetonIsiklar(H) {
  const I = H.jetonIsik || {}; if (!Object.keys(I).length) return [];
  return hrDmJetonlar().filter(j => I[j.ad] && !j.dustu).map(j => { const t = ISIK_TUR.find(x => x[0] === I[j.ad]); const b = j.boy || 1; return t ? { t: 'j' + t[0], x: j.x + Math.floor(b / 2), y: j.y + Math.floor(b / 2), r: t[2] } : null; }).filter(Boolean);
}
if (typeof hxGorselDugme === 'function') {
  const _gd = hxGorselDugme;
  hxGorselDugme = function (j) {
    const h = _gd.apply(this, arguments);
    if (typeof dm === 'undefined') return h;
    const I = hrDm().jetonIsik || {}; const t = ISIK_TUR.find(x => x[0] === (I[j.ad] || '')) || ISIK_TUR[0];
    return h + `<button type="button" class="dugme kucuk${t[0] ? ' gr-var' : ''}" data-jt-isik="${esc(j.ad)}" title="Taşıdığı ışık: ${t[1]}. Tıkla: sıradaki (mum → meşale → fener → yok). Savaş sisinde jetonla birlikte yürür.">${t[0] ? t[1].split(' ')[0] : '🔦'}</button>`;
  };
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-jt-isik]'); if (!b || typeof dm === 'undefined') return;
  const H = hrDm(); H.jetonIsik = H.jetonIsik || {}; const ad = b.dataset.jtIsik;
  const i = ISIK_TUR.findIndex(x => x[0] === (H.jetonIsik[ad] || '')); const y = ISIK_TUR[(i + 1) % ISIK_TUR.length];
  if (y[0]) H.jetonIsik[ad] = y[0]; else delete H.jetonIsik[ad];
  if (H.jetonIsikA) delete H.jetonIsikA[ad];
  if (typeof HS !== 'undefined') HS.gorA = '';
  kayitEkle({ kim: ad, ne: y[0] ? `${y[1]} taşıyor` : 'Işığı söndü', detay: '', toplam: y[0] ? y[1].split(' ')[0] : '🌑' });
  dmKaydet(); ciz();
});
