/* Fırlatma: fırlatılabilir silahlar (🤾 Fırlat düğmesi, menzil, yerde kalanlar) ve atılan eşyalar
   (asit, kutsal su, simya ateşi, yağ, ağ). Yalnızca oyuncu sayfasında çalışır. */
'use strict';

const frAyni = (a, b) => trKucuk(a) === trKucuk(b);
/* silahın kaç tanesi var: ekipmanda "4 Cirit" satırı varsa o kadar, yoksa 1 */
function frAdet(c, a) {
  const w = SILAHLAR.find(x => x.id === a.en); if (!w) return Infinity; // Psişik Bıçak: her seferinde yenisi belirir
  const x = ozEkipmanSatirlari(c.ch).map(satirAdet).filter(z => frAyni(z.ad, w.ad)).reduce((n, z) => n + z.adet, 0); return x || 1;
}
const frYerde = c => { const o = c.ch.oyun = c.ch.oyun || {}; return o.atilan && typeof o.atilan === 'object' ? o.atilan : (o.atilan = {}); };
const frSilah = (c, ad) => (hesapla(c.ch).saldirilar || []).find(x => x.firlat && x.ad === ad);
function frVar(c, a) {
  const n = frAdet(c, a), y = +frYerde(c)[a.en] || 0; if (y < n) return true;
  return confirm(`Kâğıdına göre elinde ${a.ad} kalmadı: ${y} tanesini fırlattın.\nYanına gidip aldıysan zar panelindeki "Topla" düğmesine bas.\n\nYine de fırlatılsın mı?`);
}
/* oyunzar.js ozAt buradan sorar: fırlatılanı yerde say */
function ozAtilan(c, ad) {
  const a = frSilah(c, ad); if (!a) return ''; const n = frAdet(c, a); if (n === Infinity) return '🤾 fırlatıldı';
  const Y = frYerde(c); Y[a.en] = (+Y[a.en] || 0) + 1; return `🤾 fırlatıldı · elde kalan ${Math.max(0, n - Y[a.en])}`;
}
function frYerdeHTML(c) {
  const L = Object.entries(frYerde(c)).filter(([, n]) => n > 0); if (!L.length) return '';
  return `<div class="eko-cephane">🤾 Yerde: ${L.map(([id, n]) => `${n} ${esc((SILAHLAR.find(w => w.id === id) || { ad: id }).ad)}`).join(', ')} <button type="button" class="eko-mini" data-eko="yerdeTopla" title="Fırlattığın silahları geri aldın">Topla</button><button type="button" class="eko-mini" data-eko="yerdeSil" title="Geri alamadım: kaybolanları ekipmandan düş">✕</button></div>`;
}
/* yakın dövüş satırının fırlatılan hâli: menzilli saldırı sayılır */
function frEl(satir) {
  const el = document.createElement('span'); Object.assign(el.dataset, satir.dataset);
  Object.assign(el.dataset, { rSald: 'ranged', rHasar: satir.dataset.rFirlat, rAtilan: '1' }); delete el.dataset.rGuc; return el;
}
function ozFirlat(ad) {
  const tr = [...document.querySelectorAll('tr[data-r-firlat], tr[data-r-sald="ranged"]')].find(x => x.dataset.rAd === ad); if (!tr) return;
  ozAt(tr.dataset.rFirlat ? frEl(tr) : tr);
}

/* saldırıların en dış katı: menzil, fırlatma ve uzun menzil dezavantajı tek yerde */
{ const _oaF = ozAt; ozAt = function (el) {
  const ds = el && el.dataset, c = tpBaglam();
  if (!c || !ds || ds.rTur !== 'saldiri' || ds.r === undefined || ds.r === '' || OZ._ekoSus) return _oaF.apply(this, arguments);
  OZ.mzNot = ''; const mz = mzSaldiri(c, el); if (!mz) return;
  if (/^firlat/.test(mz)) el = frEl(el);
  const a = el.dataset.rSald === 'ranged' ? frSilah(c, el.dataset.rAd) : null; if (a && !frVar(c, a)) return;
  const dez = /dez$/i.test(mz), eski = OZ.mod, g0 = OZ.gecmis[0]; if (dez) OZ.mod = eski === 'avantaj' ? 'normal' : 'dezavantaj'; OZ._mzDez = dez;
  try { return _oaF.call(this, el); } finally {
    OZ._mzDez = false; const g = OZ.gecmis[0], atildi = g !== g0; if (dez) OZ.mod = atildi ? 'normal' : eski;
    if (atildi && g && OZ.mzNot) g.detay = (g.detay || '') + `<br><small>📏 ${esc(OZ.mzNot)}</small>`;
    if (dez || (atildi && OZ.mzNot)) ozPanel(); OZ.mzNot = '';
  }
}; }

/* atılan eşyalar */
function frEsyaAt(c, i, F, ad) {
  const s = hesapla(c.ch), k24 = !!s.k24, hdf = OZ.hedefler.slice(), menzil = F.menzil || 20;
  const U = mzAktif() && hdf.length ? mzUzaklik(c, hdf) : [], uzak = U.length ? Math.max(...U.map(x => x.ft)) : 0;
  if (uzak > menzil) { ekoUyar(`📏 Menzil dışı: ${U.find(x => x.ft === uzak).ad} ${uzak} ft uzakta, ${ad} en fazla ${menzil} ft'e atılır.`); return; }
  const iz = ekoIzin(c, k24 ? 'saldiri' : 'e', ad); if (!iz) return;
  const g0 = OZ.gecmis[0], not = k24 ? F.not24 : F.not14, hasar = k24 ? F.h24 : F.h14, dot = F.dot ? { ad: F.dot.ad, zar: F.dot.zar, tur: F.dot.tur, bitir: k24 ? F.dot.bitir24 : F.dot.bitir14 } : null, once = ozEkipmanSatirlari(c.ch)[i];
  if (k24) { // 5.5: hedef ÇEV kurtarması yapar
    const kz = 8 + s.mod.DEX + s.pb, gid = 'g' + (++OZ.sayac); let detay = `Hedef <b>ÇEV kurtarması</b> yapar (KZ ${kz})${hdf.length ? ' — DM atıyor…' : ''}<br><small>${esc(not)}</small>`;
    if (hasar) { OZ.bekleyen[gid] = { ad, hasar, sald: '', finesse: false, kritik: false, hedef: hdf }; detay += `<br><span class="zp-hasar-bekle"><button type="button" class="zp-at ana" data-oz-hasar="${gid}">🎲 Hasar at</button> <small>kurtaramadıysa</small></span><!--hs-->`; }
    const g = { ad: '🤾 ' + ad + (hdf.length ? ' → ' + hdf.join(', ') : ''), gid, detay, hedef: hdf, dot, kurtarma: hdf.length ? { yet: 'DEX', kz, yari: false, buyu: ad, durumlar: F.durum || [] } : null };
    ozEkle(g); if (c.kayit) c.kayit(g.ad, g);
  } else { // 2014: doğaçlama menzilli saldırı (ÇEV)
    const hn = tpHunerVar(s, 'tavern brawler'), uz = F.savas ? s.silahP && s.silahP.has('martial') : hn;
    const el = document.createElement('span'); Object.assign(el.dataset, { r: String(s.mod.DEX + (uz ? s.pb : 0)), rAd: '🤾 ' + ad, rTur: 'saldiri', rSald: 'buyu' }); if (hasar) el.dataset.rHasar = hasar; // 'buyu': silah ekleri karışmaz
    const m0 = OZ.mod, dez = F.kisa && uzak > F.kisa; if (dez) OZ.mod = m0 === 'avantaj' ? 'normal' : 'dezavantaj';
    OZ._ekoSus = true; OZ._dot = dot; OZ._mzDez = !!dez; try { ozAt(el); } finally { OZ._ekoSus = false; OZ._dot = null; OZ._mzDez = false; if (dez) OZ.mod = 'normal'; }
    if (OZ.gecmis[0] !== g0) OZ.gecmis[0].detay = (OZ.gecmis[0].detay || '') + `<br><small>${esc((dez ? 'uzun menzil: dezavantaj · ' : '') + not)}</small>`;
  }
  if (OZ.gecmis[0] === g0) return;
  if (k24) { if (iz !== 'bonus') ekoSaldiri(c); } else ekoHarca(c, 'e', ad);
  const L = ozEkipmanSatirlari(c.ch), j = L[i] === once ? i : L.indexOf(once); if (j >= 0) { const kalan = ozSatirAzalt(c.ch, j); OZ.gecmis[0].detay += ` <small>· kalan ${kalan}</small>`; }
  c.kaydet(); c.yenile(); ozPanel();
}
{ const _skF = ozSarfKullan; ozSarfKullan = function (i) {
  const c = tpBaglam(), x = c && ozEkipmanSatirlari(c.ch)[i]; if (!x) return _skF.apply(this, arguments); const ad = satirAdet(x).ad;
  const w = SILAHLAR.find(z => (z.ozl || []).includes('thrown') && frAyni(z.ad, ad)), a = w && hesapla(c.ch).saldirilar.find(z => z.en === w.id && z.firlat); if (a) { ozFirlat(a.ad); return; }
  const F = ozFirlatEsya(ad); if (!F || (F.sor && !confirm(F.sor))) return _skF.apply(this, arguments);
  frEsyaAt(c, i, F, ad);
}; }
document.addEventListener('click', e => {
  if (!document.body.classList.contains('onizleme') || !e.target.closest) return;
  const b = e.target.closest('[data-firlat]'); if (b) { e.stopImmediatePropagation(); e.preventDefault(); ozFirlat(b.dataset.firlat); return; }
  const y = e.target.closest('[data-eko="yerdeTopla"], [data-eko="yerdeSil"]'); if (!y) return; e.stopImmediatePropagation(); const c = tpBaglam(); if (!c) return;
  if (y.dataset.eko === 'yerdeSil') Object.entries(frYerde(c)).forEach(([id, n]) => { const w = SILAHLAR.find(z => z.id === id); for (; w && n > 0; n--) { const i = ozEkipmanSatirlari(c.ch).findIndex(s => frAyni(satirAdet(s).ad, w.ad)); if (i < 0) break; ozSatirAzalt(c.ch, i); } });
  c.ch.oyun.atilan = {}; c.kaydet(); c.yenile(); ozPanel();
}, true);
