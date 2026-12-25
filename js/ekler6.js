/* =====================================================================
   1) aynı adlı karakterleri ayırma   2) 🙈 gizli DM atışı
   3) 🎨 zar rengi   4) 👣 hareket ölçer   5) 😲 sürpriz kontrolü
   6) 🔊 haritada bir noktadan gelen ses   7) Foundry / Universal VTT haritası
   DM ve oyuncu sayfası ortak; ekler5.js'ten sonra yüklenir.
   ===================================================================== */
'use strict';

/* ======================= 1) aynı adlı karakterler ======================= */
/* Hedef, jeton ve inisiyatif ada göre bulunur: DM tarafında her ad tek olmalı. İkinci "Elara" → "Elara (2)" */
const adSade = a => String(a || '').trim().toLocaleLowerCase('tr-TR');
function adAyir(ad, haricK) {
  ad = String(ad || '').trim(); if (!ad) return ad; const H = hrDm();
  const dolu = new Set([
    ...dm.karakterler.filter(k => k !== haricK && k.ch).map(k => k.ch.ad),
    ...(dm.ini.liste || []).filter(x => !x.kid).map(x => x.ad),
    ...(H.bekleyen || []).map(x => x && x.ad), ...(H.npcJeton || []).map(x => x && x.ad),
  ].map(adSade));
  if (!dolu.has(adSade(ad))) return ad;
  const kok = ad.replace(/ \(\d+\)$/, ''); let n = 2; while (dolu.has(adSade(`${kok} (${n})`))) n++;
  return `${kok} (${n})`;
}
/* aynı oyuncu başka cihazdan mı geldi, yoksa aynı adlı başka bir karakter mi? */
function adAyniKisi(a, b) {
  const o1 = adSade(a.oyuncu), o2 = adSade(b.oyuncu);
  return a.sinif === b.sinif && a.irk === b.irk && (!o1 || !o2 || o1 === o2);
}
/* ad değişince inisiyatif satırı, jeton yeri, boyu ve ışığı yeni ada taşınır */
function adDegisti(k, eski, yeni) {
  if (!eski || eski === yeni) return;
  (dm.ini.liste || []).forEach(x => { if (x.kid === k.id) x.ad = yeni; });
  if (dm.karakterler.some(z => z !== k && z.ch && z.ch.ad === eski)) return; // eski ad başkasının: onun jetonuna dokunma
  [dm.harita, ...(Array.isArray(dm.sahneler) ? dm.sahneler.map(s => s.h) : [])].forEach(H => {
    if (H) ['konum', 'boyEk', 'jetonIsik', 'jetonIsikA'].forEach(a => { const o = H[a]; if (o && o[eski] !== undefined) { if (o[yeni] === undefined) o[yeni] = o[eski]; delete o[eski]; } });
  });
}

/* ======================= 2) gizli DM atışı ======================= */
if (E5_DM) {
  const _ke6 = kayitEkle;
  kayitEkle = function (x) {
    if (dm.gizliAt && x && !x.oyuncu && !ZG.uzak && /d\d+\s*\[/.test(String(x.detay || ''))) { x.gizliZar = true; x.ne = '🙈 ' + String(x.ne || ''); }
    return _ke6.apply(this, arguments);
  };
  const _ks6 = esKayitSatir;
  esKayitSatir = function (x) { return x.gizliZar ? { kim: 'DM', ne: '🙈 Gizli zar attı', detay: '', toplam: '?', nat: null, zaman: x.zaman } : _ks6.apply(this, arguments); };
  const _kc6 = kayitCiz;
  kayitCiz = function () {
    const r = _kc6.apply(this, arguments); const m = document.querySelector('#zar-kaydi .dm-mod');
    if (m) m.insertAdjacentHTML('afterend', `<button type="button" class="gz-d${dm.gizliAt ? ' acik' : ''}" data-gz aria-pressed="${!!dm.gizliAt}" title="Açıkken attığınız zarların ne olduğunu ve sonucunu oyuncular görmez; en fazla &quot;Gizli zar attı&quot; yazar. Oyuncuya isabet eden saldırının hasarı yine işler.">🙈 Gizli atış: <b>${dm.gizliAt ? 'AÇIK' : 'kapalı'}</b></button>`);
    try { zgAyarDugmeleri(); } catch (e) { /* yok */ }
    return r;
  };
  document.addEventListener('click', e => { if (!e.target.closest || !e.target.closest('[data-gz]')) return; dm.gizliAt = !dm.gizliAt; dmKaydet(); kayitCiz(); });
}

/* ======================= 3) zar rengi ======================= */
const ZR_RENK = ['#8e1c1c', '#c2410c', '#c9a227', '#2e7d32', '#0f766e', '#1e4a9e', '#6a3fb5', '#b03a7a', '#222222', '#f2ead8'];
const zrGecerli = v => /^#[0-9a-f]{6}$/i.test(v || '') ? v : '';
/* açık renkli zarda yazı koyu olsun */
function zrStil(v) {
  if (!zrGecerli(v)) return ''; const [r, g, b] = [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16)); const acik = r * 0.299 + g * 0.587 + b * 0.114 > 150;
  return ` style="--zr:${v};--zy:${acik ? '#2a1a0c' : '#fff6e2'};--zk:${acik ? '#7a5a22' : '#f1c76b'}"`;
}
function zrPopKapat() { const p = document.getElementById('zr-pop'); if (p) p.remove(); }
function zrPopAc(b) {
  zrPopKapat(); const p = document.createElement('div'); p.id = 'zr-pop'; const s = ZG.ayar.renk || '';
  p.innerHTML = `<b>🎨 Zar rengi</b><div class="zr-liste">${ZR_RENK.map(r => `<button type="button" data-zr="${r}" class="${r === s ? 'aktif' : ''}" style="background:${r}" title="${r}" aria-label="Renk ${r}"></button>`).join('')}<label title="Başka renk">＋<input type="color" data-zr-ozel value="${s || '#8e1c1c'}"></label></div>
    <div class="zr-ornek zg-kart"${zrStil(s)}>${zgSvg(20, 20)}${zgSvg(6, 6)}</div><button type="button" class="dugme kucuk" data-zr="">Varsayılan</button><small>Oturumdaki herkes zarlarınızı bu renkte görür.</small>`;
  document.body.appendChild(p);
  popYerles(p, b); p._b = b;
}
function zrSec(v) {
  ZG.ayar.renk = zrGecerli(v); zgAyarKaydet(); const p = document.getElementById('zr-pop'); if (!p) return;
  p.querySelectorAll('[data-zr]').forEach(b => b.classList.toggle('aktif', !!b.dataset.zr && b.dataset.zr === ZG.ayar.renk));
  const o = p.querySelector('.zr-ornek'); const y = document.createElement('div'); y.innerHTML = `<i${zrStil(ZG.ayar.renk)}></i>`; o.setAttribute('style', y.firstChild.getAttribute('style') || '');
}
{
  const _zd = zgAyarDugmeleri;
  zgAyarDugmeleri = function () { const r = _zd.apply(this, arguments); document.querySelectorAll('.zg-ayar').forEach(b => { if (!b.parentNode.querySelector('[data-zr-ac]')) b.insertAdjacentHTML('afterend', '<button type="button" class="dugme kucuk zr-ac" data-zr-ac title="Zar rengi">🎨</button>'); }); return r; };
}
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-zr-ac],[data-zr]');
  if (!t) { if (!(e.target.closest && e.target.closest('#zr-pop'))) zrPopKapat(); return; }
  e.preventDefault(); e.stopPropagation();
  if (t.dataset.zrAc !== undefined) { if (document.getElementById('zr-pop')) zrPopKapat(); else zrPopAc(t); } else zrSec(t.dataset.zr);
}, true);
document.addEventListener('input', e => { if (e.target.matches && e.target.matches('[data-zr-ozel]')) zrSec(e.target.value); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') zrPopKapat(); });

/* ======================= 4) hareket ölçer ======================= */
/* yaratığın en yüksek hızı (yürüme, uçma, yüzme…); kıpırdayamıyorsa 0 */
function yurHiz(x) {
  if ((x.durumlar || []).some(d => /Yakalanmış|Kısıtlanmış|Felçli|Taşlaşmış|Bilinçsiz|Etkisiz/.test(d))) return 0;
  const y = x.yad && yaratikBul(x.yad); const L = y ? [...String(y.hiz || '').matchAll(/(\d+)\s*ft/g)].map(m => +m[1]) : []; const E = etkiL({ oyun: x }); return etkiHiz(Math.max(L.length ? Math.max(...L) : 30, E.some(e => e.ad === 'Fly') ? 60 : 0), E);
}
/* sırası gelen jetonun bu turki hareketi: { ft, hiz, uzak: oyuncunun kendi sayacı } */
function yurBilgi() {
  const I = dm.ini; const x = I && I.liste[I.sira]; if (!x) return null;
  const Y = I.yur && I.yur.a === `${I.tur}:${x.ad}` ? I.yur : { ft: 0, ek: 0 }; const k = x.kid && kBul(x.kid);
  if (k) {
    const bagli = typeof ziBagli === 'function' && ziBagli().has(k.ch.esId); const h = hareketHizi(k.ch, hesaplaK(k)); const E = (k.ch.oyun || {}).eko || {};
    return bagli ? { ad: x.ad, ft: +E.ft || 0, hiz: h ? h + (+E.ftEk || 0) : 0, uzak: true } : { ad: x.ad, ft: Y.ft, hiz: h * (1 + Y.ek) };
  }
  return { ad: x.ad, ft: Y.ft, hiz: yurHiz(x) * (1 + Y.ek) };
}
function yurYaz(f) {
  const I = dm.ini; const x = I && I.liste[I.sira]; if (!x) return; const a = `${I.tur}:${x.ad}`;
  if (!I.yur || I.yur.a !== a) I.yur = { a, ft: 0, ek: 0 }; f(I.yur); dmKaydet(); hrDmYenile();
  const el = document.querySelectorAll('.yur-sat'); if (el.length) { const h = yurHTML(); el.forEach(z => { z.outerHTML = h; }); }
}
function yurHTML() {
  const B = yurBilgi(); if (!B) return ''; const as = B.ft > B.hiz;
  return `<div class="sp-satir yur-sat${as ? ' asim' : ''}">👣 Hareket: <b>${B.ft}</b> / ${B.hiz} ft${as ? ' <b>hız aşıldı</b>' : ''}${B.uzak ? ' <small>(oyuncunun kendi sayacı)</small>' : ` <button type="button" class="dugme kucuk" data-yur="atil" title="Atılma (Dash): bu tur hızı kadar daha yürüyebilir">🏃 Atıl</button>${B.ft ? '<button type="button" class="dugme kucuk" data-yur="sifir" title="Bu turun hareketini sıfırla (yanlış taşıdıysanız)">↺</button>' : ''}`}</div>`;
}
if (E5_DM) {
  const _sp6 = siradakiPanel;
  siradakiPanel = function () { return yurHTML() + _sp6.apply(this, arguments); };
  const _br6 = hrDmSec.birak;
  hrDmSec.birak = function (j, x, y) {
    const e = hrDm().konum[j.ad]; const ft = e ? Math.max(Math.abs(e[0] - x), Math.abs(e[1] - y)) * 5 : 0; const B = yurBilgi();
    const r = _br6.apply(this, arguments);
    if (ft && B && B.ad === j.ad && !B.uzak) yurYaz(Y => { Y.ft += ft; });
    return r;
  };
  hrDmSec.yur = j => { const B = yurBilgi(); return B && B.ad === j.ad ? B : null; };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-yur]'); if (!b) return; if (b.dataset.yur === 'atil') yurYaz(Y => { Y.ek += 1; }); else yurYaz(Y => { Y.ft = 0; Y.ek = 0; }); });
} else {
  hrOySec.yur = j => {
    if (!j.ben || typeof tpBaglam !== 'function') return null; const c = tpBaglam(); if (!c || !ekoSiram(c)) return null;
    const E = ekoAl(c), h = hareketHizi(c.ch); return { ad: j.ad, ft: E.ft || 0, hiz: h ? h + (E.ftEk || 0) : 0 };
  };
}
{
  const _jc6 = hrJetonCiz;
  hrJetonCiz = function (k) {
    const r = _jc6.apply(this, arguments);
    try {
      const J = (k._d && k._d.jetonlar) || [];
      k.querySelectorAll('.hr-jetonlar .hr-jeton').forEach(el => { const j = J[+el.dataset.i]; const B = j && k._sec && k._sec.yur && k._sec.yur(j); if (B && B.ft) el.insertAdjacentHTML('beforeend', `<span class="hr-yur${B.ft > B.hiz ? ' asim' : ''}" title="Bu tur yürüdüğü / hızı (ft)">${B.ft}/${B.hiz}</span>`); });
    } catch (e) { /* yok */ }
    return r;
  };
}

/* ======================= 5) sürpriz kontrolü ======================= */
const SRP = { taraf: 'c', S: null };
function srpGizlilik(x) {
  const k = x.kid && kBul(x.kid); if (k) return +hesaplaK(k).beceri.stealth.bonus || 0;
  const y = x.yad && yaratikBul(x.yad); if (!y) return 0; const m = /Gizlilik\s*([+−-]\s*\d+)/.exec(y.beceri || ''); return m ? parseInt(m[1].replace('−', '-').replace(/\s/g, '')) : yMod(y.puan[1]);
}
function srpPasif(x) {
  const k = x.kid && kBul(x.kid); if (k) return +hesaplaK(k).pasifAlgi || 10;
  const y = x.yad && yaratikBul(x.yad); if (!y) return 10; const m = /pasif Algı\s*(\d+)/i.exec(y.duyu || ''); return m ? +m[1] : 10 + yMod(y.puan[4]);
}
function srpAt() {
  const L = dm.ini.liste.filter(x => x.kid || x.hp !== 0); const cT = SRP.taraf === 'c'; const giz = L.filter(x => !!x.kid !== cT), goz = L.filter(x => !!x.kid === cT);
  SRP.S = { giz: giz.map(x => { const k = x.kid && kBul(x.kid), dz = !!k && durumEtkisi(ozDurumlar(k.ch), 'kontrol', 'stealth'), z1 = zarAt(20), z = dz && dz.dez.length && !dz.av.length ? Math.min(z1, zarAt(20)) : z1, b = srpGizlilik(x); return { ad: x.ad, z, b, t: z + b }; }), goz: goz.map(x => ({ ad: x.ad, p: srpPasif(x) })) };
  /* gizlenenlerden birini bile fark eden sürprize uğramaz */
  const en = Math.min(...SRP.S.giz.map(g => g.t)); SRP.S.goz.forEach(g => { g.s = SRP.S.giz.length > 0 && en > g.p; });
}
function srpCiz() {
  const S = SRP.S, k24 = dm24();
  modalAc(`<h3>😲 Sürpriz kontrolü</h3><p class="bilgi">Gizlenen tarafın Gizlilik zarı, karşı tarafın pasif Algı'sıyla karşılaştırılır. Gizlenenlerden birini bile fark eden sürprize uğramaz. Zarları yalnızca siz görürsünüz.</p>
    <div class="srp-taraf">${[['c', '👹 Yaratıklar pusuda'], ['o', '🧑 Oyuncular pusuda']].map(([v, a]) => `<button type="button" class="dugme${SRP.taraf === v ? ' ana' : ''}" data-srp-t="${v}">${a}</button>`).join('')} <button type="button" class="dugme" data-srp="at">🎲 Yeniden at</button></div>
    <div class="srp-iki"><section><h4>Gizlenenler (Gizlilik)</h4>${S.giz.length ? `<ul>${S.giz.map(g => `<li><span>${esc(g.ad)}</span><b>${g.t}</b><small>d20[${g.z}] ${isaret(g.b)}</small></li>`).join('')}</ul>` : '<p class="bilgi">Bu tarafta kimse yok.</p>'}</section>
    <section><h4>Fark etmeye çalışanlar</h4>${S.goz.length ? `<ul>${S.goz.map((g, i) => `<li><label><input type="checkbox" data-srp-g="${i}"${g.s ? ' checked' : ''}> <span>${esc(g.ad)}</span></label><small>pasif Algı ${g.p}</small></li>`).join('')}</ul><small>İşaretliler sürprize uğrar; elle değiştirebilirsiniz.</small>` : '<p class="bilgi">Bu tarafta kimse yok.</p>'}</section></div>
    <p class="bilgi">${k24 ? '<b>5.5:</b> sürprize uğrayan inisiyatifi dezavantajla atar. Uygulayınca bir zar daha atılır ve düşük olanı kalır.' : '<b>2014:</b> sürprize uğrayan ilk turunda hareket edemez, eylem yapamaz; o turu bitene kadar tepki de kullanamaz.'}</p>
    <p class="zi-alt"><button type="button" class="dugme ana" data-srp="uygula"${S.goz.length && S.giz.length ? '' : ' disabled'}>✔ Uygula</button> <button type="button" class="dugme" data-eylem="kapat">Vazgeç</button></p>`);
}
function srpAc() { if (!dm.ini.liste.some(x => x.kid) || !dm.ini.liste.some(x => !x.kid)) { alert('Sürpriz kontrolü için inisiyatif listesinde hem oyuncu hem yaratık olmalı.'); return; } srpAt(); srpCiz(); }
function srpUygula() {
  const I = dm.ini; const adlar = new Set(SRP.S.goz.filter(g => g.s).map(g => g.ad)); const k24 = dm24(); const not = [];
  I.liste.forEach(x => { delete x.sasir; });
  if (!k24 && (I.tur || 1) <= 1) I.liste.slice(0, I.sira).forEach(x => adlar.delete(x.ad)); // ilk turunu zaten oynamış
  I.liste.forEach(x => { if (!adlar.has(x.ad)) return; if (k24) { const y = zarAt(20) + (+x.bonus || 0), e = +x.deger || 0; x.deger = Math.min(e, y); not.push(`${x.ad} ${e}→${x.deger}`); } else { x.sasir = true; not.push(x.ad); } });
  if (k24) { const s = I.liste[I.sira]; iniSirala(); I.sira = (I.tur || 1) <= 1 ? 0 : Math.max(0, I.liste.indexOf(s)); }
  kayitEkle({ kim: 'DM', ne: '😲 Sürpriz kontrolü', detay: `Gizlilik: ${SRP.S.giz.map(g => `${g.ad} ${g.t}`).join(', ')}`, toplam: adlar.size, dmOzel: true });
  if (adlar.size) kayitEkle({ kim: 'DM', ne: k24 ? '😲 Sürpriz: inisiyatif dezavantajlı' : '😲 Sürprize uğradı', detay: not.join(', '), toplam: '😲', oyuncu: true });
  document.getElementById('modal').hidden = true; dmKaydet(); ciz();
}
const SRP_ETIKET = 'Sürprize uğradı';
if (E5_DM) {
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-srp],[data-srp-t]'); if (!b) return;
    if (b.dataset.srpT) { SRP.taraf = b.dataset.srpT; srpAt(); srpCiz(); return; }
    const a = b.dataset.srp; if (a === 'ac') srpAc(); else if (a === 'at') { srpAt(); srpCiz(); } else if (a === 'uygula') srpUygula();
  });
  document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.srpG !== undefined && SRP.S) SRP.S.goz[+e.target.dataset.srpG].s = e.target.checked; });
  const dug = '<button type="button" class="dugme kucuk" data-srp="ac" title="Gizlilik zarını pasif Algı ile karşılaştırır, fark etmeyenleri sürprize uğratır">😲 Sürpriz</button>';
  const _mh6 = masaHTML; masaHTML = function () { const h = _mh6.apply(this, arguments); return dm.ini.liste.length ? h.replace('<div class="masa-alt">', '<div class="masa-alt">' + dug + ' ') : h; };
  /* 2014: sürprize uğrayanın ilk turu bitince etki kalkar */
  const _ii6 = iniIlerle;
  iniIlerle = function () {
    const x = dm.ini.liste[dm.ini.sira]; const r = _ii6.apply(this, arguments);
    if (x && x.sasir) { delete x.sasir; kayitEkle({ kim: x.ad, ne: 'Sürpriz etkisi geçti', detay: '', toplam: '✔', oyuncu: true }); }
    return r;
  };
  const _ig6 = esIniGorunum;
  esIniGorunum = function () { const r = _ig6.apply(this, arguments); if (r) dm.ini.liste.forEach((x, i) => { if (x.sasir && r.liste[i]) { r.liste[i].sasir = true; r.liste[i].durumlar = [SRP_ETIKET, ...r.liste[i].durumlar]; } }); return r; };
  const _sp7 = siradakiPanel;
  siradakiPanel = function () { const x = dm.ini.liste[dm.ini.sira]; return (x && x.sasir ? `<div class="sp-satir srp-uyari">😲 <b>${esc(x.ad)} sürprize uğradı:</b> bu tur hareket edemez, eylem yapamaz.</div>` : '') + _sp7.apply(this, arguments); };
  const _fk6 = tpFirsatKontrol;
  tpFirsatKontrol = function (J, ad, eski) { const S = new Set(dm.ini.liste.filter(x => x.sasir && x.ad !== ad).map(x => x.ad)); return _fk6.call(this, J.filter(z => z.ad === ad || (!z.bekle && !S.has(z.ad))), ad, eski); }; // bekleyen yaratık savaşta değil
  /* gizli jetonun fırsat saldırısı satırı adını oyunculara belli etmesin */
  const _eh6 = esHerkese; esHerkese = function (x) { return x.firsat && hrDm().gizli[x.firsat.y] ? false : _eh6.apply(this, arguments); };
} else {
  const sasirdim = () => { const c = typeof tpBaglam === 'function' && tpBaglam(); return !!c && ekoZorunlu() && ES.ini.liste.some(x => x.sasir && (x.esId ? x.esId === c.ch.esId : x.ad === c.ch.ad)); };
  const _iz6 = ekoIzin; ekoIzin = function (c, tur, ne) { return sasirdim() ? ekoUyar('😲 Sürprize uğradın: ilk turun bitene kadar hareket edemez, eylem ve tepki kullanamazsın.') : _iz6.apply(this, arguments); };
  const _mf6 = hrOySec.maxFt; hrOySec.maxFt = function (j) { return j.ben && sasirdim() ? 0 : _mf6 ? _mf6.apply(this, arguments) : null; };
  const _om6 = esOyuncuMesaj;
  esOyuncuMesaj = function (m) { const once = sasirdim(); const r = _om6.apply(this, arguments); if (m && m.t === 'ini' && !once && sasirdim()) esBildirimGoster('😲 Sürprize uğradın! İlk turun bitene kadar hareket edemez, eylem ve tepki kullanamazsın.'); return r; };
}

/* ======================= 6) haritada bir noktadan gelen ses ======================= */
/* eşyada x.ses = { t: tür, r: duyulma ft, v: seviye %, kapali }. Jeton yaklaştıkça ses artar. */
const SN_VARS = { t: 'dere', r: 40, v: 80 }; const SN = { C: new Map(), id: null };
const SN_TUR = Object.keys(OS_TUR).filter(t => t !== 'kapali' && t !== 'oto');
function snTam(s) { s = s || {}; return { t: SN_TUR.includes(s.t) ? s.t : 'dere', r: e5Say(s.r, 5, 200, 40), v: e5Say(s.v, 5, 100, 80), kapali: !!s.kapali }; }
const snEsya = x => x.ses || x.t === 'ses' ? snTam(x.ses || SN_VARS) : null;
function osNoktaListe() {
  if (E5_DM) return (hrDm().esyalar || []).map(x => { const s = snEsya(x); return s && !s.kapali ? { id: x.id, x: x.x + (+x.w || 1) / 2, y: x.y + (+x.h || 1) / 2, t: s.t, r: s.r, v: s.v } : null; }).filter(Boolean);
  const h = ES.harita; return h && Array.isArray(h.sesNokta) ? h.sesNokta.slice(0, 40).map((n, i) => Object.assign(snTam(n), { id: String(n.id || i), x: +n.x || 0, y: +n.y || 0 })) : [];
}
/* kulak: oyuncuda kendi jetonu, DM'de oyuncu jetonlarının en yakını */
function snKulak() {
  const J = E5_DM ? hrDmJetonlar().filter(j => j.oyuncu) : ((ES.harita || {}).jetonlar || []).filter(j => j.esId && j.esId === ch.esId);
  return J.map(j => [j.x + (j.boy || 1) / 2, j.y + (j.boy || 1) / 2]);
}
function snDuzey(n, K) {
  if (!K.length) return E5_DM ? n.v / 100 * 0.5 : 0;
  const u = Math.min(...K.map(([x, y]) => Math.max(Math.abs(x - n.x), Math.abs(y - n.y)) * 5)); return u >= n.r ? 0 : n.v / 100 * Math.pow(1 - u / n.r, 1.4);
}
function snDenetle() {
  const ac = OS.ayar.acik && OS.ctx; let L = [];
  if (ac) { const N = osNoktaListe(); if (N.length) { const K = snKulak(); L = N.map(n => [n, snDuzey(n, K)]).filter(z => z[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4); } }
  const kal = new Set();
  L.forEach(([n, d]) => {
    const a = n.id + ':' + n.t; kal.add(a); let M = SN.C.get(a);
    if (!M) { M = { ctx: OS.ctx, ana: OS.ctx.createGain(), tur: '', dugum: [], zaman: [] }; M.ana.gain.value = 0.0001; M.ana.connect(OS.ana); SN.C.set(a, M); osMotor(n.t, M); }
    M.duzey = d; M.ana.gain.setTargetAtTime(d, OS.ctx.currentTime, 0.25);
  });
  SN.C.forEach((M, a) => { if (kal.has(a)) return; SN.C.delete(a); try { M.ana.gain.setTargetAtTime(0.0001, M.ctx.currentTime, 0.15); } catch (e) { /* yok */ } setTimeout(() => { osDurdur(M); try { M.ana.disconnect(); } catch (e) { /* yok */ } }, 700); });
}
setInterval(() => { try { snDenetle(); } catch (e) { console.error(e); } }, 400);
if (E5_DM) {
  const _hg6 = haritaGorunum;
  haritaGorunum = function () { const a = arguments, t = this; return shYayinIle(() => { const d = _hg6.apply(t, a); if (d) { const L = osNoktaListe(); if (L.length) d.sesNokta = L; } return d; }); };
  const snPanel = () => {
    const x = (hrDm().esyalar || []).find(z => z.id === SN.id); if (!x) return ''; const s = snEsya(x); const ad = (HE_ESYA[x.t] || { ad: 'Eşya' }).ad.replace(/ \(.*\)/, '');
    const kay = (key, et, en, cok, adim, bir) => `<label class="isk-sat"><span>${et}</span><input type="range" data-sn="${key}" min="${en}" max="${cok}" step="${adim}" value="${s[key]}"><b>${s[key]}${bir}</b></label>`;
    return `<div class="hx-p-bas"><b>🔊 Ses: ${esc(ad)}</b><button type="button" data-hx="kapat" title="Kapat">×</button></div>
      <div class="hx-p-hava">${SN_TUR.map(t => `<button type="button" class="dugme kucuk${s && s.t === t ? ' ana' : ''}" data-sn-tur="${t}">${OS_TUR[t].ikon} ${esc(OS_TUR[t].ad)}</button>`).join('')}</div>
      ${s ? `${kay('r', 'Duyulma uzaklığı', 5, 200, 5, ' ft')}${kay('v', 'Seviye', 5, 100, 5, '%')}
      <div class="hx-p-sat"><button type="button" class="dugme kucuk" data-sn-is="kapa">${s.kapali ? '🔊 Sesi aç' : '🔇 Sustur'}</button>${x.t === 'ses' ? '' : '<button type="button" class="dugme kucuk" data-sn-is="sil">✕ Sesi kaldır</button>'}</div>` : '<p class="hx-p-not">Bu eşyadan ses gelmiyor. Bir ses seçin.</p>'}
      <p class="hx-p-not">Her oyuncu sesi kendi jetonunun uzaklığına göre duyar: yaklaştıkça artar. Siz en yakındaki oyuncunun duyduğunu duyarsınız. Oyuncuların harita üstündeki 🔇 düğmesiyle sesi bir kez açması gerekir.</p>`;
  };
  const snYaz = (f, ciz6) => { const H = hrDm(); const x = (H.esyalar || []).find(z => z.id === SN.id); if (!x) return; f(x); hrDmYenile(); clearTimeout(SN.zaman); SN.zaman = setTimeout(dmKaydet, 250); if (ciz6) hxPanelYaz(HR.dmKok, 'sesn', snPanel()); };
  const _ei6 = hxEsyaIslem;
  hxEsyaIslem = function (ne) {
    if (ne === 'ses') { SN.id = HX.secEsya; const h = snPanel(); if (h) hxPanelYaz(HR.dmKok, 'sesn', h); return; }
    const r = _ei6.apply(this, arguments); if (ne === 'sil' && HR.dmKok) { const p = HR.dmKok.querySelector('.hx-panel'); if (!p.hidden && p.dataset.tur === 'sesn') p.hidden = true; } return r;
  };
  document.addEventListener('input', e => { const t = e.target; if (!t.dataset || !t.dataset.sn) return; snYaz(x => { x.ses = Object.assign(snEsya(x), { [t.dataset.sn]: +t.value }); }); const b = t.parentNode.querySelector('b'); if (b) b.textContent = t.value + (t.dataset.sn === 'r' ? ' ft' : '%'); });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-sn-tur],[data-sn-is]'); if (!b) return;
    if (b.dataset.snTur) { snYaz(x => { const s = snTam(x.ses || SN_VARS); s.t = b.dataset.snTur; delete s.kapali; x.ses = s; }, true); if (!OS.ayar.acik) osAc(); }
    else if (b.dataset.snIs === 'kapa') snYaz(x => { const s = snEsya(x); s.kapali = !s.kapali; if (!s.kapali) delete s.kapali; x.ses = s; }, true);
    else snYaz(x => { delete x.ses; }, true);
  });
}

/* ======================= 7) Foundry / Universal VTT haritası ======================= */
/* duvarlar kare birimine çevrilir; dönen: { ad, gen, yuk (kaynak px), hucre (kaynak px), ox, oy, duvarlar, isiklar, sesler, igneler, resim } */
const FV_SES = [[/water|river|stream|creek|fall|fountain|brook|ocean|sea|wave/i, 'dere'], [/thunder|storm/i, 'firtina'], [/rain/i, 'yagmur'], [/snow|blizzard/i, 'kar'], [/wind/i, 'ruzgar'], [/fire|torch|flame|camp|hearth/i, 'ates'], [/tavern|inn|crowd|pub/i, 'meyhane'], [/forge|smith|anvil/i, 'demirci'], [/cave|dungeon|drip|cavern/i, 'zindan'], [/forest|bird|jungle|wood/i, 'orman']];
const fvRenk = c => { if (typeof c === 'number' && c >= 0) return '#' + Math.round(c).toString(16).padStart(6, '0').slice(-6); const m = /^#?([0-9a-f]{6}|[0-9a-f]{8})$/i.exec(String(c || '')); return m ? '#' + m[1].slice(-6).toLowerCase() : '#ffd9a0'; };
function fvFoundry(o) {
  const G = o.grid && typeof o.grid === 'object' ? o.grid : { size: o.grid, distance: o.gridDistance, type: o.gridType }; const S = +G.size || 100; const W = +o.width, H = +o.height;
  if (!(W > 0) || !(H > 0) || S < 10) throw new Error('Sahne boyutu okunamadı.');
  if (G.type != null && +G.type > 1) throw new Error('Altıgen ızgaralı sahneler desteklenmiyor; yalnızca kare ızgara.');
  const pd = Number.isFinite(+o.padding) && o.padding !== null ? +o.padding : 0.25; const px = Math.ceil(pd * W / S) * S, py = Math.ceil(pd * H / S) * S; const kx = v => (v - px) / S, ky = v => (v - py) / S;
  const bg = o.background || {}; const sx = +(bg.offsetX ?? o.shiftX) || 0, sy = +(bg.offsetY ?? o.shiftY) || 0; const bir = 5 / (+G.distance || 5);
  const duvarlar = (o.walls || []).map(w => {
    if (!w || !Array.isArray(w.c) || w.c.length < 4) return null; const d = { x1: kx(w.c[0]), y1: ky(w.c[1]), x2: kx(w.c[2]), y2: ky(w.c[3]) };
    if (+w.door > 0) return Object.assign(d, { k: true, a: +w.ds === 1 });
    const eskiS = w.sight === undefined; const g = +(eskiS ? w.sense ?? 1 : w.sight), h = +(w.move ?? 1); // eski sürüm: 0 yok, 1 tam, 2 sınırlı · yeni: 0, 10 sınırlı, 20 tam, 30/40 uzaklığa bağlı
    if (!g && !h) return null;
    d.t = !g ? 'gorunmez' : (eskiS ? g === 2 : g === 10) ? 'agac' : !eskiS && g >= 30 ? 'pencere' : !h ? 'sahte' : ''; return d;
  });
  const isiklar = (o.lights || []).filter(l => l && !l.hidden).map(l => { const c = l.config || l; const p = (+c.bright || 0) * bir, t = Math.max(p, (+c.dim || 0) * bir); const an = String((c.animation || l.lightAnimation || {}).type || ''); return { x: kx(+l.x), y: ky(+l.y), r: p, l: t - p, c: fvRenk(c.color ?? l.tintColor), aci: +c.angle || 360, yon: (((+l.rotation || 0) + 90) % 360 + 360) % 360, s: /torch|flame|fire|flicker/i.test(an) ? 'titreme' : /pulse|wave|energy|ghost/i.test(an) ? 'nabiz' : '' }; });
  const sesler = (o.sounds || []).map(s => { const t = s && !s.hidden && FV_SES.find(([re]) => re.test(decodeURIComponent(String(s.path || '').replace(/%(?![0-9a-f]{2})/gi, '')).split('/').pop())); return t ? { x: kx(+s.x), y: ky(+s.y), t: t[1], r: (+s.radius || 8) * bir, v: Math.round((+s.volume || 0.5) * 100) } : null; });
  const igneler = (o.notes || []).filter(n => n && n.text).map(n => ({ x: kx(+n.x), y: ky(+n.y), ad: String(n.text).slice(0, 80) }));
  return { ad: o.name, gen: W, yuk: H, hucre: S, ox: sx, oy: sy, duvarlar, isiklar, sesler, igneler, resim: '', resimYol: decodeURIComponent(String(bg.src || o.img || '').replace(/%(?![0-9a-f]{2})/gi, '')).split('/').pop() };
}
function fvUvtt(o) {
  const R = o.resolution || {}, b = R.map_size || {}, u = R.map_origin || { x: 0, y: 0 }, S = +R.pixels_per_grid || 70; if (!(+b.x > 0) || !(+b.y > 0)) throw new Error('Harita boyutu okunamadı.');
  const kx = p => (+p.x || 0) - (+u.x || 0), ky = p => (+p.y || 0) - (+u.y || 0);
  const zincir = (L, t) => (L || []).flatMap(P => (Array.isArray(P) ? P : []).slice(1).map((q, i) => ({ x1: kx(P[i]), y1: ky(P[i]), x2: kx(q), y2: ky(q), t })));
  return { ad: '', gen: b.x * S, yuk: b.y * S, hucre: S, ox: 0, oy: 0,
    duvarlar: [...zincir(o.line_of_sight, ''), ...zincir(o.objects_line_of_sight, 'agac'), ...(o.portals || []).filter(p => p && Array.isArray(p.bounds) && p.bounds.length > 1).map(p => ({ x1: kx(p.bounds[0]), y1: ky(p.bounds[0]), x2: kx(p.bounds[1]), y2: ky(p.bounds[1]), k: true, a: p.closed === false }))],
    isiklar: (o.lights || []).filter(l => l && l.position).map(l => { const r = (+l.range || 4) * 5; return { x: kx(l.position), y: ky(l.position), r: r / 2, l: r / 2, c: fvRenk(l.color), aci: 360, yon: 0, s: '' }; }),
    sesler: [], igneler: [], resim: o.image ? `data:image/${/^UklGR/.test(o.image) ? 'webp' : /^\/9j/.test(o.image) ? 'jpeg' : 'png'};base64,${o.image}` : '' };
}
function fvCoz(o) {
  if (o && o.resolution && o.line_of_sight) return fvUvtt(o);
  if (o && Array.isArray(o.walls) && o.width) return fvFoundry(o);
  throw new Error('Bu dosya bir Foundry sahnesi ya da Universal VTT haritası değil. Foundry\'de sahneye sağ tıklayıp "Export Data" ile alınan .json dosyasını seçin.');
}
/* tarayıcıda resmi yükle, en çok 2000 piksele küçült */
function fvResim(url) {
  return new Promise((ok, red) => {
    const im = new Image(); im.onerror = () => red(new Error('Harita resmi açılamadı.'));
    im.onload = () => { const o = Math.min(1, 2000 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * o); c.height = Math.round(im.height * o); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); ok({ veri: c.toDataURL('image/jpeg', 0.82), gen: c.width, yuk: c.height }); };
    im.src = url;
  });
}
const fvOku = (f, metin) => new Promise((ok, red) => { const r = new FileReader(); r.onerror = () => red(new Error(f.name + ' okunamadı.')); r.onload = () => ok(r.result); if (metin) r.readAsText(f); else r.readAsDataURL(f); });
function fvUygula(M, R, sis) {
  shYeniBos(); const s = shAktif(); const H = hrDm(); const o = R.gen / M.gen; const id = Date.now().toString(36);
  if (s) s.ad = String(M.ad || 'Aktarılan harita').slice(0, 60);
  HR.resim = R.veri; HR.resimId = id; Object.assign(H, { resimId: id, gen: R.gen, yuk: R.yuk, hucre: Math.max(10, Math.round(M.hucre * o * 1000) / 1000), ox: Math.round(M.ox * o * 100) / 100, oy: Math.round(M.oy * o * 100) / 100 });
  const cx = M.gen / M.hucre, cy = M.yuk / M.hucre; const ic = (v, u) => Math.round(Math.max(0, Math.min(u, v)) * 100) / 100; const icte = p => p.x >= 0 && p.y >= 0 && p.x < cx && p.y < cy; let n = 0; const yid = t => t + id + (n++).toString(36);
  H.duvarlar = M.duvarlar.filter(d => d && [d.x1, d.y1, d.x2, d.y2].every(Number.isFinite) && Math.max(d.x1, d.x2) >= 0 && Math.max(d.y1, d.y2) >= 0 && Math.min(d.x1, d.x2) <= cx && Math.min(d.y1, d.y2) <= cy).slice(0, 4000)
    .map(d => { const y = { id: yid('f'), x1: ic(d.x1, cx), y1: ic(d.y1, cy), x2: ic(d.x2, cx), y2: ic(d.y2, cy), k: !!d.k, a: !!d.a }; if (d.t) y.t = d.t; return y; }).filter(d => d.x1 !== d.x2 || d.y1 !== d.y2);
  const esya = (p, t, ek) => Object.assign({ id: yid('e'), t, x: Math.floor(p.x), y: Math.floor(p.y), w: 1, h: 1, r: 0 }, ek);
  const I = M.isiklar.filter(l => icte(l) && l.r + l.l > 0).slice(0, 80), S = M.sesler.filter(z => z && icte(z)).slice(0, 40), N = M.igneler.filter(icte).slice(0, 200);
  H.esyalar = [...I.map(l => esya(l, 'isik', { isik: iskTam({ r: Math.round(l.r), l: Math.round(l.l), c: l.c, aci: l.aci, yon: l.yon, s: l.s }) })), ...S.map(z => esya(z, 'ses', { ses: snTam(z) }))];
  H.igneler = N.map(z => ({ id: yid('n'), x: Math.round(z.x * 100) / 100, y: Math.round(z.y * 100) / 100, ad: z.ad, not: '', acik: '', ikon: '📌', renk: '#d32f2f', gizli: true }));
  H.duvarSurum = (H.duvarSurum || 0) + 1; if (sis) { H.sis = true; H.gorusModu = 'hat'; }
  if (HR.dmKok) HR.dmKok._g = null; if (typeof HS !== 'undefined') { HS.sonKonum = ''; HS.gorA = ''; HS.arr = null; }
  try { hrResimSakla(id, R.veri); } catch (e) { alert('Resim tarayıcı belleğine sığmadı: sayfa yenilenince kaybolur. Eski sahneleri silip yeniden aktarın.'); }
  if (s) { shKaydet(s); grKaydet(); }
  dmKaydet(); ciz();
  return { duvar: H.duvarlar.filter(d => !d.k).length, kapi: H.duvarlar.filter(d => d.k).length, isik: I.length, ses: S.length, igne: N.length };
}
function fvAc() {
  modalAc(`<h3>📥 Foundry haritası aktar</h3>
    <p class="bilgi">Harita; duvarları, kapıları, ışıkları ve not iğneleriyle <b>yeni bir sahne</b> olarak açılır. Açık bir haritanız varsa kendi sahnesinde kalır ve oyuncular siz gösterene kadar onu görür.</p>
    <ol class="fv-adim"><li><b>Foundry:</b> Scenes sekmesinde sahneye sağ tıklayıp <b>Export Data</b> deyin, inen <b>.json</b> dosyasını seçin. Harita resmi bu dosyanın içinde olmaz: aynı anda <b>resim dosyasını da</b> seçin.</li>
    <li><b>Universal VTT</b> (Dungeondraft vb.: .dd2vtt, .uvtt, .df2vtt): yalnızca o dosyayı seçin, resim içindedir.</li></ol>
    <p><label class="dugme ana">📂 Dosyaları seç<input type="file" id="fv-dosya" multiple accept=".json,.dd2vtt,.uvtt,.df2vtt,image/*" hidden></label></p>
    <label class="fv-sis"><input type="checkbox" id="fv-sis" checked> Savaş sisini ve görüş hattını aç (duvarlar görüşü kessin)</label>
    <p id="fv-durum" class="bilgi" role="status"></p>`);
  fvAc.json = null; fvAc.resim = null;
}
async function fvSecildi(L) {
  const el = document.getElementById('fv-durum'); if (!el) return; const yaz = t => { el.textContent = t; };
  try {
    for (const f of L) { if (/^image\//.test(f.type)) fvAc.resim = f; else { yaz(f.name + ' okunuyor…'); let o; try { o = JSON.parse(await fvOku(f, true)); } catch (e) { throw new Error(f.name + ' geçerli bir harita dosyası değil.'); } fvAc.json = fvCoz(o); if (!fvAc.json.ad) fvAc.json.ad = f.name.replace(/\.[^.]+$/, ''); } }
    const M = fvAc.json; if (!M) { yaz('Resim alındı. Şimdi harita dosyasını (.json / .dd2vtt) seçin.'); return; }
    if (!M.resim && !fvAc.resim) { yaz(`Harita dosyası okundu (${M.duvarlar.filter(Boolean).length} duvar). Şimdi harita resmini seçin${M.resimYol ? ': ' + M.resimYol : ''}.`); return; }
    yaz('Resim hazırlanıyor…'); const R = await fvResim(fvAc.resim ? await fvOku(fvAc.resim) : M.resim);
    const oran = Math.abs((R.gen / R.yuk) / (M.gen / M.yuk) - 1); if (oran > 0.03 && !confirm('Resmin en-boy oranı haritaya uymuyor; duvarlar kayabilir. Doğru resim olduğundan emin misiniz?')) { fvAc.resim = null; yaz('Doğru harita resmini seçin.'); return; }
    const sis = (document.getElementById('fv-sis') || {}).checked; const S = fvUygula(M, R, sis);
    modalAc(`<h3>✔ Harita aktarıldı</h3><p><b>${esc(M.ad)}</b> yeni sahne olarak açıldı: ${S.duvar} duvar, ${S.kapi} kapı, ${S.isik} ışık${S.ses ? `, ${S.ses} ses` : ''}${S.igne ? `, ${S.igne} not iğnesi (gizli)` : ''}.</p><p class="bilgi">Kareler resme tam oturmuyorsa 🗺 Harita penceresinden ızgarayı ayarlayın. ${shYayinda() ? 'Hazır olunca 📺 ile oyunculara gösterin.' : 'Oyuncular bu haritayı şu an görüyor.'}</p>`);
  } catch (e) { console.error(e); yaz('⚠ ' + e.message); }
}
if (E5_DM) {
  const fd = '<button type="button" class="dugme" data-fv title="Foundry sahnesi ya da Dungeondraft (Universal VTT) haritasını duvarları ve ışıklarıyla alır">📥 Foundry haritası aktar</button>';
  const _hh6 = haritaDmHTML; haritaDmHTML = function () { return _hh6.apply(this, arguments).replace(/(<button[^>]*data-zn-ac)/, fd + ' $1'); };
  const _sh6 = shPanelHTML; shPanelHTML = function () { return _sh6.apply(this, arguments).replace(/(data-sh="bos">[^<]*<\/button>)/, '$1' + fd); };
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-fv]')) fvAc(); });
  document.addEventListener('change', e => { if (e.target.id === 'fv-dosya') { fvSecildi([...e.target.files]); e.target.value = ''; } });
}
