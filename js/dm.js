/* DM Paneli: oyuncu karakterlerini (JSON) yükle, CP/yuva/durum takibi, zar ve inisiyatif. */
'use strict';

const DM_ANAHTAR = 'dnd5e-dm-v1';
const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let dm = { karsilasma: { liste: [], kisi: 4, seviye: 1 }, ozelYaratiklar: [], secYaratik: 'Kurt', yaratikAra: '', yaratikKaynak: '', karakterler: [], sekme: 'grup', ini: { liste: [], sira: 0, tur: 1 }, kayit: [], zarModu: 'normal', sonId: 0 };
let acikSayfa = null;

/* kayıtlı veri okunmadan önce kaydetme: açılışta erken bir çizim boş veriyle eski kaydı ezmesin */
let DM_OKUNDU = false;
function dmKaydet() { if (!DM_OKUNDU) return; try { localStorage.setItem(DM_ANAHTAR, JSON.stringify(dm)); kayitDurum(true); } catch (e) { kayitDurum(false); } }
function dmYukle() { DM_OKUNDU = true; try { const v = localStorage.getItem(DM_ANAHTAR); if (v) dm = Object.assign(dm, JSON.parse(v)); } catch (e) { /* yoksay */ } dm.karsilasma = dm.karsilasma || { liste: [], kisi: 4, seviye: 1 }; dm.ozelYaratiklar = dm.ozelYaratiklar || []; }
/* durumlar ve yorgunluk karakterin oyun verisinde (ch.oyun) tutulur; böylece JSON ve çevrimiçi oturumla birlikte gider */
function kDurum(k) {
  const o = k.ch.oyun = k.ch.oyun || {};
  if (!Array.isArray(o.durumlar)) o.durumlar = Array.isArray(k.durumlar) ? k.durumlar.slice() : [];
  if (o.yorgunluk === undefined && k.yorgunluk) o.yorgunluk = k.yorgunluk;
  delete k.durumlar; delete k.yorgunluk;
  return o;
}
/* ---- oturumun kural sürümü: 2014 ya da 5.5 (2024). Seçilmemişse paneldeki karakterlere bakılır. */
const KURAL_AD = { 2014: '2014', 2024: '5.5 (2024)' };
const kuralAdi = v => KURAL_AD[v === '2024' ? '2024' : '2014'];
function dmKural() { if (dm.kural === '2014' || dm.kural === '2024') return dm.kural; const L = dm.karakterler || []; return L.length && L.every(k => k.ch && K24(k.ch)) ? '2024' : '2014'; }
const dm24 = () => dmKural() === '2024';
const kuralUyar = c => (K24(c) ? '2024' : '2014') === dmKural();
const kuralHataMetni = (c, kural) => `Bu oturum ${kuralAdi(kural)} kurallarıyla oynanıyor; ${c.ad ? '"' + c.ad + '"' : 'karakter'} ise ${kuralAdi(K24(c) ? '2024' : '2014')} karakteri.`;
function dmKuralUygula() { surum24(dm24()); document.querySelectorAll('[data-dm-kural]').forEach(b => { const v = b.dataset.dmKural === dmKural(); b.classList.toggle('aktif', v); b.setAttribute('aria-pressed', v); }); }
function dmKuralSec(v) {
  if (v !== '2014' && v !== '2024') return; if (v === dmKural()) { dm.kural = v; dmKaydet(); return; }
  const uymaz = (dm.karakterler || []).filter(k => k.ch && (K24(k.ch) ? '2024' : '2014') !== v).map(k => k.ch.ad || 'Adsız');
  if (uymaz.length && !confirm(`Oturum ${kuralAdi(v)} kurallarına geçsin mi?\n\nBu sürümde olmayanlar: ${uymaz.join(', ')}.\nKartları silinmez; bağlı olanlar oturumdan çıkarılır ve karakterlerini ${kuralAdi(v)} sürümüne çevirmeden giremez.`)) return;
  dm.kural = v; kayitEkle({ kim: 'DM', ne: `Oturum kuralları: ${kuralAdi(v)}`, detay: '', toplam: '📜' });
  if (typeof esKuralDenetle === 'function') esKuralDenetle();
  ciz(); if (typeof esArayuz === 'function') esArayuz();
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-dm-kural]'); if (b) dmKuralSec(b.dataset.dmKural); });
const yeniId = () => 'k' + (++dm.sonId) + '_' + Date.now().toString(36);
const kBul = id => dm.karakterler.find(k => k.id === id);
function yolAyarla(obj, yol, deger) { const p = yol.split('.'); let o = obj; for (let i = 0; i < p.length - 1; i++) { if (o[p[i]] == null || typeof o[p[i]] !== 'object') o[p[i]] = {}; o = o[p[i]]; } o[p[p.length - 1]] = deger; }
function yolOku(obj, yol) { return yol.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj); }
function hesaplaK(k) { return hesapla(Object.assign(yeniKarakter(), k.ch)); }
function mevcutHP(k, s) { const o = k.ch.oyun || {}; return o.hp === undefined || o.hp === '' ? s.hp : +o.hp; }

/* ------------------------------------------------------------ ZAR */
function zarAt(n) { return 1 + Math.floor(Math.random() * n); }
function ifadeAt(ifade) {
  const temiz = String(ifade).replace(/\s+/g, '').toLowerCase().replace(/^d/, '1d');
  if (!/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/.test(temiz)) return null;
  let toplam = 0; const parca = [];
  temiz.replace(/([+-]?)(\d*)d(\d+)|([+-]?)(\d+)/g, (m, i1, adet, yuz, i2, sabit) => {
    if (yuz) {
      const a = parseInt(adet || '1'), y = parseInt(yuz), isr = i1 === '-' ? -1 : 1;
      const zarlar = Array.from({ length: Math.min(a, 100) }, () => zarAt(y));
      toplam += isr * zarlar.reduce((x, z) => x + z, 0);
      parca.push(`${i1 || ''}${a}d${y}[${zarlar.join(',')}]`);
    } else if (sabit) { const v = parseInt(sabit) * (i2 === '-' ? -1 : 1); toplam += v; parca.push((v >= 0 && parca.length ? '+' : '') + v); }
    return m;
  });
  return { toplam, detay: parca.join(' ') };
}
function d20At(bonus, kim, ne, mod = dm.zarModu) {
  const a = zarAt(20), b = zarAt(20);
  const secilen = mod === 'avantaj' ? Math.max(a, b) : mod === 'dezavantaj' ? Math.min(a, b) : a;
  const toplam = secilen + bonus;
  kayitEkle({ kim, ne: ne + (mod !== 'normal' ? ` (${mod})` : ''), detay: `d20[${mod === 'normal' ? a : a + ',' + b}] ${isaret(bonus)}`, toplam, nat: secilen });
  return toplam;
}
function kayitEkle(x) { dm.kayit.unshift(Object.assign({ zaman: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) }, x)); dm.kayit = dm.kayit.slice(0, 80); }

/* ------------------------------------------------------------ GRUP */
function kartHTML(k) {
  const ch = Object.assign(yeniKarakter(), k.ch); k.ch = ch;
  const s = hesapla(ch); const o = ch.oyun || {};
  const hp = mevcutHP(k, s), gec = parseInt(o.gecici) || 0;
  const oran = Math.max(0, Math.min(100, Math.round(hp / s.hp * 100)));
  const renk = hp === 0 ? '#555' : oran > 50 ? '#3c8d3c' : oran > 25 ? '#d79b22' : '#c0392b';
  const durumlar = kDurum(k).durumlar;
  const b = (() => { const tb = (s.tumBuyu || []).filter(x => !x.sadeceIrk); return tb.length ? Object.assign({}, tb[0], { yuvalar: (tb.find(x => x.yuvalar && x.yuvalar.length) || { yuvalar: [] }).yuvalar, pakt: (tb.find(x => x.pakt) || {}).pakt || null, arkanum: (tb.find(x => x.pakt) || {}).arkanum || [] }) : s.buyu; })();
  let yuvalar = '';
  if (b && !b.sadeceIrk) {
    const yk = o.yuva || {};
    const daire = (anahtar, n, kullanilan) => Array.from({ length: n }, (_, i) => `<span class="dm-daire${i < (kullanilan || 0) ? ' dolu' : ''}" data-eylem="yuva" data-id="${k.id}" data-anahtar="${anahtar}" data-i="${i}" title="Kullanıldı / geri al"></span>`).join('');
    if (b.pakt) yuvalar += `<div class="dm-yuva"><span>Pakt (${b.pakt.seviye}. sv)</span>${daire('pakt', b.pakt.adet, o.pakt)}</div>`;
    (b.arkanum || []).forEach(l => (yuvalar += `<div class="dm-yuva"><span>Arkanum ${l}</span>${daire('yuva.ark' + l, 1, yk['ark' + l])}</div>`));
    (b.yuvalar || []).forEach((n, i) => (yuvalar += `<div class="dm-yuva"><span>${i + 1}. sv</span>${daire('yuva.' + (i + 1), n, yk[i + 1])}</div>`));
  }
  const kul = o.kaynak || {}, kal = o.kalan || {};
  const kaynakH = (s.kaynaklar || []).map(r => r.sayi
    ? `<div class="dm-yuva"><span title="${esc(r.not)}">${esc(r.ad)}</span><input type="number" class="dm-kalan" data-kalan="${k.id}" data-r="${r.id}" value="${kal[r.id] ?? r.max}" min="0" max="${r.max}"> / ${r.max}<small>${r.yenilenme === 'kisa' ? '☕' : r.kisa1 ? '☕1 🌙' : '🌙'}</small></div>`
    : `<div class="dm-yuva"><span title="${esc(r.not)}">${esc(r.ad)}</span>${Array.from({ length: r.max }, (_, i) => `<span class="dm-daire${i < (kul[r.id] || 0) ? ' dolu' : ''}" data-eylem="yuva" data-id="${k.id}" data-anahtar="kaynak.${r.id}" data-i="${i}"></span>`).join('')}<small>${r.yenilenme === 'kisa' ? '☕' : r.kisa1 ? '☕1 🌙' : '🌙'}${r.not ? ' ' + esc(r.not) : ''}</small></div>`).join('');
  const xp = parseInt(ch.xp) || 0;
  const kurtarma = YETENEKLER.map(y => `<button class="dm-zar" data-eylem="zarKurtarma" data-id="${k.id}" data-y="${y}" title="${YETENEK_AD[y]} kurtarması">${YETENEK_KISA[y]} <b>${isaret(s.kurtarma[y])}</b>${s.kurtarmaP.has(y) ? '•' : ''}</button>`).join('');
  const yetenek = YETENEKLER.map(y => `<button class="dm-zar" data-eylem="zarYetenek" data-id="${k.id}" data-y="${y}" title="${YETENEK_AD[y]} kontrolü">${YETENEK_KISA[y]} ${s.puan[y]} <b>${isaret(s.mod[y])}</b></button>`).join('');
  const beceri = TUM_BECERILER.slice().sort((a, c) => BECERILER[a].ad.localeCompare(BECERILER[c].ad, 'tr')).map(bk => `<button class="dm-zar${s.beceri[bk].uzman ? ' uzman' : ''}" data-eylem="zarBeceri" data-id="${k.id}" data-b="${bk}">${BECERILER[bk].ad} <b>${isaret(s.beceri[bk].bonus)}</b></button>`).join('');
  const saldiri = s.saldirilar.map((a, i) => `<button class="dm-zar" data-eylem="zarSaldiri" data-id="${k.id}" data-i="${i}" title="${esc(a.not)}">${esc(a.ad)} <b>${a.atak !== null && a.atak !== undefined ? isaret(a.atak) : esc(a.kz)}</b> · ${esc(a.hasar)}</button>`).join('');
  const kat = a => (dm.katlar || {})[a] ? ' open' : '', dugme = d => `<button class="dm-durum${durumlar.includes(d) ? ' aktif' : ''}" data-eylem="durum" data-id="${k.id}" data-d="${d}" title="${esc(((K24(k.ch) ? DURUM_ACIKLAMA24 : YARATIK_SURUM.metin14)[d]) || DURUM_ACIKLAMA[d])}">${d}</button>`;
  return `<article class="dm-kart${hp === 0 ? ' dusmus' : ''}">
    <header class="dm-kart-ust">
      ${typeof portreHTML === 'function' ? portreHTML(ch) : ''}<div class="dm-kart-ad"><h3>${esc(ch.ad || 'İsimsiz')}</h3><div class="dm-alt">${esc(s.alt.ad || s.irk.ad)} ${esc(sinifYazi(s))}${ch.oyuncu ? ' · <i>' + esc(ch.oyuncu) + '</i>' : ''}${kuralUyar(ch) ? '' : ` <span class="dm-rozet uymaz" title="${esc(kuralHataMetni(ch, dmKural()))}">⚠ ${kuralAdi(K24(ch) ? '2024' : '2014')} karakteri</span>`}</div></div>
      <div class="dm-kart-dugmeler">
        <button class="dugme kucuk" data-eylem="sayfa" data-id="${k.id}" title="Karakter sayfasını aç">📄</button>
        <button class="dugme kucuk" data-eylem="indir" data-id="${k.id}" title="Karakterin güncel hâlini dosya olarak indir">💾</button>
        <button class="dugme kucuk" data-eylem="kisaK" data-id="${k.id}" title="Kısa dinlenme">☕</button>
        <button class="dugme kucuk" data-eylem="uzunK" data-id="${k.id}" title="Uzun dinlenme">🌙</button>
        <button class="dugme kucuk" data-eylem="kaldir" data-id="${k.id}" title="Panelden kaldır">✕</button>
      </div>
    </header>
    <div class="dm-tp">TP <b>${xp}</b>${s.sonrakiTP ? ` / ${s.sonrakiTP}` : ''}${s.seviyeAtlayabilir ? ' <span class="dm-rozet" title="Oyuncu Karakter Oluşturucu\'da \'Seviye atla\' ile yükseltir, çevrimiçiyse yeni hâli kendiliğinden gelir.">⬆ Seviye atlayabilir</span>' : ''}</div>
    <div class="dm-istat">
      <div class="dm-kutu zs"><small>ZS</small><b>${s.zs}</b></div>
      <div class="dm-kutu"><small>İnisiyatif</small><b>${isaret(s.inisiyatif)}</b></div>
      <div class="dm-kutu"><small>Hız</small><b>${s.hiz}${s.ucma ? ` · 🪽${s.ucma}` : ''}</b></div>
      <button class="dm-kutu dm-ilham${o.ilham ? ' var' : ''}" data-eylem="ilham" data-id="${k.id}" title="${o.ilham ? 'İlhamı var: oyuncu bir d20 atışını yeniden atabilir. Tıkla: ilhamı geri al' : 'Tıkla: bu oyuncuya ilham ver (iyi rol yapma, akıllıca hamle...)'}"><small>İlham</small><b>${o.ilham ? '★' : '☆'}</b></button>
      <div class="dm-kutu"><small>Pasif Algı</small><b>${s.pasifAlgi}</b></div>
      <div class="dm-kutu"><small>P. Sezgi</small><b>${s.pasifSezgi}</b></div>
      <div class="dm-kutu"><small>P. Araştırma</small><b>${s.pasifAras}</b></div>
    </div>
    <div class="dm-hp">
      <div class="dm-hp-bar"><div style="width:${oran}%;background:${renk}"></div><span>CP ${hp} / ${s.hp}${gec ? ` · +${gec} geçici` : ''}</span></div>
      <div class="dm-hp-kontrol"><input type="number" min="0" data-miktar="${k.id}" placeholder="miktar">
        <button class="dugme kucuk kirmizi" data-eylem="hasar" data-id="${k.id}">− Hasar</button>
        <button class="dugme kucuk yesil" data-eylem="iyiles" data-id="${k.id}">+ İyileş</button>
        <button class="dugme kucuk" data-eylem="gecici" data-id="${k.id}">Geçici CP</button></div>
      ${hp === 0 ? `<div class="dm-olum">Ölüm kurtarmaları — Başarı: ${[0, 1, 2].map(i => `<span class="dm-daire yesil${i < (o.olumB || 0) ? ' dolu' : ''}" data-eylem="olum" data-id="${k.id}" data-t="olumB" data-i="${i}"></span>`).join('')}
        Başarısızlık: ${[0, 1, 2].map(i => `<span class="dm-daire kirmizi${i < (o.olumF || 0) ? ' dolu' : ''}" data-eylem="olum" data-id="${k.id}" data-t="olumF" data-i="${i}"></span>`).join('')}
        <button class="dugme kucuk" data-eylem="zarOlum" data-id="${k.id}">🎲 Ölüm kurtarması</button></div>` : ''}
    </div>
    <div class="dm-durumlar">${DURUMLAR.filter(d => durumlar.includes(d)).map(dugme).join('')}
      <details class="dm-durum-ek" data-katlanir="gd${k.id}"${kat('gd' + k.id)}><summary>＋ Durum</summary><div>${DURUMLAR.filter(d => !durumlar.includes(d)).map(dugme).join('')}</div></details>
      <label class="dm-durum-sec">Yorgunluk <select data-yorgunluk="${k.id}">${[0, 1, 2, 3, 4, 5, 6].map(n => `<option${(kDurum(k).yorgunluk || 0) === n ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      ${b ? `<button class="dm-durum kons${k.kons ? ' aktif' : ''}" data-eylem="kons" data-id="${k.id}" title="Konsantrasyon gerektiren bir büyü sürdürüyor">◎ Konsantrasyon</button>` : ''}</div>
    ${b ? `<div class="dm-buyu"><div>Büyü KZ <b>${b.dc}</b> · Saldırı <b>${isaret(b.atak)}</b>${k.kons ? ` · <button class="dm-zar" data-eylem="zarKons" data-id="${k.id}">🎲 Konsantrasyon (DAY ${isaret(s.kurtarma.CON)})</button>` : ''}</div>${yuvalar}</div>` : ''}
    ${kaynakH ? `<div class="dm-buyu dm-kaynaklar"><div><b>Sınıf kaynakları</b> <small>(☕ kısa, 🌙 uzun dinlenmede yenilenir)</small></div>${kaynakH}</div>` : ''}
    <details class="dm-zarlar" data-katlanir="gz${k.id}"${kat('gz' + k.id)}><summary>Zarlar</summary>
      <div class="dm-grup"><span>Kurtarma</span>${kurtarma}</div>
      <div class="dm-grup"><span>Yetenek</span>${yetenek}</div>
      <div class="dm-grup"><span>Saldırı</span>${saldiri}</div>
    </details>
    <details class="dm-zarlar" data-katlanir="gb${k.id}"${kat('gb' + k.id)}><summary>Beceriler</summary><div class="dm-grup">${beceri}</div></details>
    <textarea class="dm-not" data-not="${k.id}" rows="2" placeholder="DM notu (yalnızca bu panelde)">${esc(k.dmNot || '')}</textarea>
  </article>`;
}

function grupHTML() {
  if (!dm.karakterler.length && typeof sadeDmBasla === 'function') return sadeDmBasla();
  const kartlar = dm.karakterler.map(kartHTML).join('');
  return `<section class="dm-arac">
      <button class="dugme" data-eylem="ice" title="Oyuncunun 'Dosyaya kaydet' ile verdiği dosyalar">📂 Dosyadan karakter ekle</button>
      <button class="dugme" data-eylem="ktListe" title="Bu tarayıcıda Karakter Oluşturucu'da kayıtlı karakterler">📚 Kayıtlı karakterlerden ekle</button>
      <button class="dugme" data-eylem="grupIni">⚔ Grup inisiyatifi at</button>
      <span class="dm-arac-grup">Herkese: <select id="grup-beceri">${TUM_BECERILER.map(b => `<option value="${b}"${b === 'perception' ? ' selected' : ''}>${BECERILER[b].ad}</option>`).join('')}${YETENEKLER.map(y => `<option value="kurtarma:${y}">${YETENEK_AD[y]} kurtarması</option>`).join('')}</select>
        <button class="dugme" data-eylem="grupZar" title="Zarları oyuncuların yerine siz atarsınız">🎲 At</button></span>
      <button class="dugme" data-zi="ac" title="Oyuncunun ekranına zar isteği gönder; zarı kendisi atar, sonucu size gelir">📨 Oyuncudan zar iste</button>
      <button class="dugme" data-eylem="grupKisa">☕ Herkese kısa dinlenme</button>
      <button class="dugme" data-eylem="grupUzun">🌙 Herkese uzun dinlenme</button>
      <button class="dugme" data-eylem="hepsiniIndir">💾 Tümünü indir</button>
    </section>
    ${dm.karakterler.length ? `<div class="dm-kartlar">${kartlar}</div>` : `<div class="dm-bos"><h3>Henüz oyuncu yok</h3><p>Oyuncularınızdan Karakter Oluşturucu'daki <b>"Dosyaya kaydet"</b> dosyalarını isteyin ve <b>"Dosyadan karakter ekle"</b> ile ekleyin (birden çok dosya seçebilir ya da bu sayfaya sürükleyip bırakabilirsiniz).</p>
      <p>Oyun sonunda her kartın 💾 düğmesiyle güncel hâli (CP, harcanan yuvalar, eşyalar) indirilip oyuncuya geri verilebilir.</p></div>`}`;
}

/* ------------------------------------------------------------ İNİSİYATİF */
/* --- hedef / süreli durum yardımcıları */
function iniHedefler() {
  const h = dm.karakterler.map(k => ({ v: 'k:' + k.id, ad: k.ch.ad || 'Karakter' }));
  dm.ini.liste.forEach(x => { if (!x.kid) h.push({ v: 'm:' + x.ad, ad: x.ad }); });
  return h;
}
function hedefCoz(v) {
  if (!v) return null;
  if (v.startsWith('k:')) { const k = kBul(v.slice(2)); return k ? { k, ad: k.ch.ad, zs: hesaplaK(k).zs } : null; }
  const x = dm.ini.liste.find(z => !z.kid && z.ad === v.slice(2));
  return x ? { x, ad: x.ad, zs: x.zs } : null;
}
/* inisiyatifteki adla hedef (canavar ya da oyuncu karakteri) */
function hedefAdla(ad) {
  const n = x => String(x || '').trim().toLocaleLowerCase('tr-TR'); const an = n(ad);
  const ie = dm.ini.liste.find(z => z.ad === ad) || dm.ini.liste.find(z => n(z.ad) === an);
  const kk = (ie && ie.kid && kBul(ie.kid)) || dm.karakterler.find(z => z.ch && n(z.ch.ad) === an) || (ie && ie.esId && typeof esDmKarakter === 'function' && esDmKarakter(ie.esId)) || null;
  return kk ? { k: kk, ad: kk.ch.ad } : ie ? { x: ie, ad: ie.ad } : null;
}
/* ---- büyüyle verilen durumlar (oyuncunun Hold Person'ı vb.) */
/* canavar kurtarması: yaratığın kurtarma bonusu, durumları, Büyü Direnci */
function canavarKurtarma(ie, yet, kz, buyuya, durumlar) {
  const y = ie.yad ? yaratikBul(ie.yad) : null;
  let bonus = (y ? yKurtarma(y, yet) : 0) - (yet === 'DEX' && (ie.etkiler || []).some(z => z.ad === 'Slow') ? 2 : 0);
  if (y && krZihin(ie.etkiler) && (yet === 'INT' || yet === 'CHA')) bonus -= yMod(y.puan[yet === 'INT' ? 3 : 5] || 10) + 5;
  const e = durumEtkisi({ durumlar: ie.durumlar || [], etkiler: ie.etkiler || [], yorgunluk: 0, k24: SURUM24.k24 }, 'kurtarma', yet);
  const av = [...e.av], dez = [...e.dez];
  if (buyuya && y && (y.ozellikler || []).some(o => /Büyü Direnci/.test(o[0]))) av.push('büyü direnci');
  { const a = dsYarAv(ie, !!buyuya, durumlar); if (a) av.push(a); }
  const mod = av.length && !dez.length ? 'avantaj' : dez.length && !av.length ? 'dezavantaj' : 'normal';
  const a = 1 + Math.floor(Math.random() * 20), c = 1 + Math.floor(Math.random() * 20);
  const nat = mod === 'avantaj' ? Math.max(a, c) : mod === 'dezavantaj' ? Math.min(a, c) : a;
  const ekK = typeof tpCanavarEk === 'function' ? tpCanavarEk(ie, 'kurtarma') : null; // Bane / Bless
  const toplam = nat + bonus + (ekK ? ekK.toplam : 0);
  const basari = !e.oto && toplam >= kz;
  const detay = e.oto ? `(${e.oto}: otomatik başarısız)` : `d20[${mod === 'normal' ? a : a + ',' + c}]${bonus >= 0 ? '+' : ''}${bonus}${mod !== 'normal' ? ' (' + mod + ')' : ''}`;
  return { toplam, basari, detay: detay + (ekK ? ekK.detay : ''), oto: !!e.oto, nat };
}
function buyuDurumVer(ie, durumlar, bilgi) {
  ie.durumlar = ie.durumlar || []; ie.buyuDurum = ie.buyuDurum || [];
  const verilen = [];
  durumlar.forEach(d => {
    if (!ie.durumlar.includes(d)) { ie.durumlar.push(d); verilen.push(d); }
    else if (ie.buyuDurum.some(z => z.d === d)) verilen.push(d);
    else return; // DM'in elle verdiği durum: dokunma
    ie.buyuDurum = ie.buyuDurum.filter(z => !(z.d === d && z.buyu === bilgi.buyu && z.esId === bilgi.esId));
    ie.buyuDurum.push(Object.assign({ d, t: Date.now() }, bilgi));
  });
  return verilen;
}
function buyuDurumKaldir(ie, kayitlar, neden) {
  ie.buyuDurum = (ie.buyuDurum || []).filter(z => !kayitlar.includes(z));
  const giden = [...new Set(kayitlar.map(z => z.d))].filter(d => !ie.buyuDurum.some(z => z.d === d));
  ie.durumlar = (ie.durumlar || []).filter(d => !giden.includes(d));
  if (giden.length) kayitEkle({ kim: ie.ad, ne: `Artık ${giden.join(', ')} değil`, detay: neden, toplam: '✓', oyuncu: true });
}
/* canavarın sırası bitince: "her turunun sonunda" kurtarmayı tekrarla */
function buyuDurumTurSonu(ie) {
  if (ie && ie.kiskirt && --ie.kiskirt.kalan <= 0) { kayitEkle({ kim: ie.ad, ne: 'Kışkırtma sona erdi', detay: `${ie.kiskirt.kim} dışındakilere saldırılar artık normal`, toplam: '⏱', oyuncu: true }); delete ie.kiskirt; }
  if (!ie || !(ie.buyuDurum || []).length) return;
  ie.buyuDurum = ie.buyuDurum.filter(z => (ie.durumlar || []).includes(z.d)); // DM elle kaldırdıysa
  const gruplar = {};
  ie.buyuDurum.filter(z => z.tekrar).forEach(z => { const k = z.buyu + '|' + z.esId; (gruplar[k] = gruplar[k] || []).push(z); });
  Object.values(gruplar).forEach(L => {
    const z = L[0]; const r = canavarKurtarma(ie, z.yet, z.kz, true, L.map(v => v.d));
    kayitEkle({ kim: ie.ad, ne: `${z.buyu}: tur sonu ${YETENEK_KISA[z.yet]} kurtarması`, detay: `${r.detay}${r.oto ? '' : ' = ' + r.toplam} (KZ ${z.kz}) → ${r.basari ? 'başarılı' : 'başarısız'}`, toplam: r.oto ? '✗' : r.toplam, oyuncu: true });
    if (r.basari) buyuDurumKaldir(ie, L, `${z.buyu} etkisinden kurtuldu`);
  });
}
/* büyücünün konsantrasyonu bitince o büyünün durumlarını kaldır; değişiklik olduysa true */
function buyuDurumKonsKontrol() {
  let degisti = false;
  (dm.ini.liste || []).forEach(ie => {
    if (ie.buyuDurum) ie.buyuDurum = ie.buyuDurum.filter(z => (ie.durumlar || []).includes(z.d));
    const L = (ie.buyuDurum || []).filter(z => z.kons);
    const bitti = L.filter(z => {
      if (z.esId === 'dm') { // büyüyü bir yaratık yaptı: onun konsantrasyonuna bak
        const y = z.kim && dm.ini.liste.find(v => !v.kid && v.ad === z.kim);
        if (!z.kim) return false;
        if (y && y.kons === z.buyu && !(typeof y.hp === 'number' && y.hp <= 0)) { z.goruldu = true; return false; }
        return !!z.goruldu; // görülmüş konsantrasyon bitti ya da büyücü listeden çıktı
      }
      const k = dm.karakterler.find(x => x.ch && x.ch.esId === z.esId);
      const kons = k ? ((k.ch.oyun || {}).kons || '') : '';
      if (kons === z.buyu) { z.goruldu = true; return false; }
      return z.goruldu || Date.now() - (z.t || 0) > 8000;
    });
    if (bitti.length) { buyuDurumKaldir(ie, bitti, `${bitti[0].kim || 'Büyücü'}: ${bitti[0].buyu} konsantrasyonu bitti`); degisti = true; }
  });
  return degisti;
}
function hedefIyiles(h, miktar) {
  if (miktar <= 0) return;
  if (h.k) { const o = h.k.ch.oyun = h.k.ch.oyun || {}; const s = hesaplaK(h.k); o.hp = Math.min(s.hp, mevcutHP(h.k, s) + miktar); o.olumB = 0; o.olumF = 0; return; }
  if (h.x.hp != null) h.x.hp = Math.min(h.x.maxhp ?? Infinity, h.x.hp + miktar);
}
function hedefHasar(h, miktar) {
  if (h.k) { hpDegistir(h.k, miktar, 'hasar'); return mevcutHP(h.k, hesaplaK(h.k)); }
  if (h.x.hp != null) h.x.hp = Math.max(0, h.x.hp - miktar);
  return h.x.hp;
}
/* elle uygulanan hasar: oyuncuda kalıcı direnç düşülür, yaratıkta yazan tutar olduğu gibi gider */
function elleHasar(h, mk, b) { if (h.k && b.parca) { const dv = hasarVer(h, mk, b); return Object.assign(dv, { oran: mk ? dv.mk / mk : 1 }); } return { mk, not: '', oran: 1, kalan: hedefHasar(h, mk) }; }
function hedefDurum(h, d, ekle) {
  const hedef = h.k ? kDurum(h.k) : h.x; hedef.durumlar = hedef.durumlar || [];
  if (ekle) { if (!hedef.durumlar.includes(d)) hedef.durumlar.push(d); }
  else hedef.durumlar = hedef.durumlar.filter(z => z !== d);
}
function hasarAt(ifade, kritik) {
  const m = /^(\d*)d(\d+)(.*)$/.exec(ifade);
  if (kritik && m) { const r = ifadeAt(`${(parseInt(m[1]) || 1) * 2}d${m[2]}${m[3]}`); if (r) return r; }
  return ifadeAt(ifade);
}
function sureKontrol() {
  const sirada = dm.ini.liste[dm.ini.sira];
  dm.ini.sureler = (dm.ini.sureler || []).filter(su => {
    const bitti = dm.ini.tur > su.bitisTur || (dm.ini.tur === su.bitisTur && sirada && sirada.ad === su.sahip);
    if (!bitti) return true;
    const h = hedefCoz(su.hedef); if (h) hedefDurum(h, su.durum, false);
    kayitEkle({ kim: su.hedefAd, ne: su.durum + ' sona erdi', detay: `${su.sure} tur doldu`, toplam: '⏱' });
    return false;
  });
}
function iniIlerle() {
  if (!dm.ini.liste.length) return;
  dotTetikle('son', dm.ini.liste[dm.ini.sira]);
  if (typeof alanTurSonu === 'function') alanTurSonu(dm.ini.liste[dm.ini.sira]);
  buyuDurumTurSonu(dm.ini.liste[dm.ini.sira]);
  dm.ini.sira++; if (dm.ini.sira >= dm.ini.liste.length) { dm.ini.sira = 0; dm.ini.tur++; }
  dm.ini.sonHasar = null; sureKontrol();
  dotTetikle('bas', dm.ini.liste[dm.ini.sira]);
  if (typeof alanTurBasi === 'function') alanTurBasi(dm.ini.liste[dm.ini.sira]);
}
function siradakiPanel() {
  const x = dm.ini.liste[dm.ini.sira];
  const hedefler = iniHedefler();
  const hSecim = (id, sec) => `<select id="${id}"><option value="">— hedef —</option>${hedefler.map(h => `<option value="${esc(h.v)}"${h.v === sec ? ' selected' : ''}>${esc(h.ad)}</option>`).join('')}</select>`;
  let eylem = '';
  const y = x && x.yad ? yaratikBul(x.yad) : null;
  if (y && (y.eylemler || []).length) {
    const sh = dm.ini.sonHasar;
    eylem = `<div class="sp-eylem"><div class="sp-baslik"><b>Sıradaki: ${esc(x.ad)}</b> — eylem seç, hedefe saldır</div>
      <div class="sp-satir">Hedef: ${hSecim('sp-hedef', dm.ini.sonHedef)}</div>
      <div class="sp-satir">${y.eylemler.map((a, i) => `<button class="dugme kucuk" data-eylem="sirEylem" data-e="${i}" title="${esc(a[1] || '')}">🎲 ${esc(a[0])}${a[2] !== null && a[2] !== undefined ? ' ' + isaret(a[2]) : ''}${a[3] ? ' · ' + esc(a[3]) : ''}</button>`).join('')}</div>
      ${sh ? `<div class="sp-satir sp-son">Son hasar: <b>${sh.miktar}</b> <small>(${esc(sh.ne)})</small>
        <button class="dugme kucuk" data-eylem="sonHasarUygula" data-k="1">Hedefe uygula</button>
        <button class="dugme kucuk" data-eylem="sonHasarUygula" data-k="0.5" title="Kurtarmayı başardıysa">Yarısını uygula</button></div>` : ''}
      ${typeof tpDmBuyuHTML === 'function' ? tpDmBuyuHTML(x, y) : ''}
      </div>`;
  }
  const sureler = (dm.ini.sureler || []).map((su, i) => {
    const kalan = su.bitisTur - dm.ini.tur;
    return `<span class="sp-sure">${esc(su.hedefAd)}: <b>${esc(su.durum)}</b> <small>(${kalan > 0 ? kalan + ' tur' : 'bu tur'}, ${esc(su.sahip)} sırasında biter)</small> <button class="sp-sil" data-eylem="sureSil" data-i="${i}" title="Kaldır">✕</button></span>`;
  }).join('');
  const geriV = x && x.geriCekil === `${dm.ini.tur}:${dm.ini.sira}`;
  const kalkD = x && !x.kid ? `<div class="sp-satir">${(x.durumlar || []).includes('Yerde') ? `<b>${esc(x.ad)} yerde.</b> <button class="dugme kucuk" data-eylem="iniKalk">🧍 Ayağa kalk</button> <small>hızının yarısı kadar hareket harcar</small> · ` : ''}<button class="dugme kucuk${geriV ? ' ana' : ''}" data-eylem="iniGeri" title="Geri Çekilme (Disengage): bu tur hareketi fırsat saldırısı tetiklemez (Nöbetçi hariç)">↩ Geri çekil${geriV ? ' ✓' : ''}</button></div>` : '';
  const surVar = sureler || (dm.ini.dotlar || []).length;
  return `${kalkD}${eylem}<details class="ks-kat" data-katlanir="sureli"${(dm.katlar || {}).sureli || surVar ? ' open' : ''}><summary>⏱ Süreli durum ve hasar</summary><div class="sp-durum"><b>Süreli durum:</b> ${hSecim('sd-hedef', '')}
      <select id="sd-durum">${DURUMLAR.map(d => `<option>${d}</option>`).join('')}</select>
      <input id="sd-tur" type="number" min="1" max="100" value="1" title="Kaç tur"> tur
      <button class="dugme kucuk" data-eylem="sureEkle">Ekle</button>
      <small>Sıradaki yaratığın (${x ? esc(x.ad) : '—'}) turunda başlar, o kadar tur sonra aynı sırada otomatik kalkar.</small>
      ${sureler ? `<div class="sp-sureler">${sureler}</div>` : ''}</div>${dotPanelHTML(hSecim, x)}</details>`;
}
/* ---- süreli hasar (zehir, yanma, Searing Smite...): sahibinin turunun başında ya da sonunda otomatik */
const DOT_HAZIR = {
  zehir: ['Zehir', '1d6', 'zehir', 'bas', 0, 'CON'],
  yanma: ['Yanma', '1d4', 'ateş', 'bas', 0, ''],
  kanama: ['Kanama', '1d4', 'kesme', 'bas', 0, 'CON'],
  searing: ['Searing Smite', '1d6', 'ateş', 'bas', 0, 'CON'],
  asit: ["Melf's Acid Arrow", '2d4', 'asit', 'son', 1, ''],
};
function dotPanelHTML(hSecim, x) {
  const L = (dm.ini.dotlar || []).map((d, i) => `<span class="sp-sure">${esc(d.hedefAd)}: <b>${esc(d.ad)} ${esc(d.zar)} ${esc(d.tur)}</b> <small>(${d.zaman === 'bas' ? 'tur başında' : 'tur sonunda'}${d.kalan > 0 ? ', ' + d.kalan + ' kez daha' : ''}${d.yet ? `, KZ ${d.kz} ${YETENEK_KISA[d.yet]} ${d.mod === 'yari' ? 'kurtarırsa yarı hasar' : 'kurtarırsa biter'}` : ''}${d.kons ? ', konsantrasyon sürdükçe; alandan çıkarsa ✕' : ''}${d.bitir ? ', ' + esc(d.bitir) + ' → ✕' : ''})</small> <button class="sp-sil" data-eylem="dotSil" data-i="${i}" title="Kaldır">✕</button></span>`).join('');
  return `<div class="sp-durum"><b>Süreli hasar:</b> ${hSecim('dot-hedef', '')}
      <select id="dot-hazir"><option value="">— hazır —</option>${Object.entries(DOT_HAZIR).map(([k, v]) => `<option value="${k}">${esc(v[0])}</option>`).join('')}</select>
      <input id="dot-ad" type="text" placeholder="ad" value="Zehir" style="width:7em">
      <input id="dot-zar" type="text" value="1d6" style="width:4.5em" title="Hasar zarı">
      <input id="dot-tur" type="text" value="zehir" style="width:5.5em" title="Hasar türü">
      <select id="dot-zaman"><option value="bas">tur başında</option><option value="son">tur sonunda</option></select>
      <input id="dot-n" type="number" min="0" max="100" value="0" style="width:3.5em" title="Kaç kez (0 = kurtarana ya da kaldırılana dek)"> kez
      <select id="dot-yet"><option value="">kurtarma yok</option>${YETENEKLER.map(y => `<option value="${y}"${y === 'CON' ? ' selected' : ''}>${YETENEK_KISA[y]}</option>`).join('')}</select>
      KZ <input id="dot-kz" type="number" min="1" max="30" value="13" style="width:3.5em">
      <button class="dugme kucuk" data-eylem="dotEkle">Ekle</button>
      <small>Hedefin her turunun başında ya da sonunda kendiliğinden işler. Kurtarma seçiliyse önce kurtarma atılır: başarırsa etki biter, hasar almaz. 0 kez = kurtarana ya da ✕ ile kaldırılana dek.</small>
      ${L ? `<div class="sp-sureler">${L}</div>` : ''}</div>`;
}
document.addEventListener('change', e => {
  if (!e.target || e.target.id !== 'dot-hazir') return; const v = DOT_HAZIR[e.target.value]; if (!v) return;
  const f = id => document.getElementById(id);
  f('dot-ad').value = v[0]; f('dot-zar').value = v[1]; f('dot-tur').value = v[2]; f('dot-zaman').value = v[3]; f('dot-n').value = v[4]; f('dot-yet').value = v[5];
});
/* sırası başlayan / biten yaratığın süreli hasarlarını işler */
function dotTetikle(zaman, ie) {
  if (!ie || !(dm.ini.dotlar || []).length) return;
  dm.ini.dotlar = dm.ini.dotlar.filter(d => {
    if (d.kons) { const kk = dm.karakterler.find(k => k.ch && k.ch.esId === d.kons.esId); if (kk && ((kk.ch.oyun || {}).kons || '') !== d.kons.buyu) { kayitEkle({ kim: d.hedefAd, ne: `${d.ad} sona erdi`, detay: `${kk.ch.ad} konsantrasyonu bitti`, toplam: '⏱', oyuncu: true }); return false; } }
    if (d.zaman !== zaman) return true;
    const h = hedefCoz(d.hedef); if (!h || (h.x && h.x.maxhp && h.x.hp === 0)) return false;
    if (h.ad !== ie.ad) return true;
    if (d.durum && !((h.k ? kDurum(h.k).durumlar : h.x.durumlar) || []).includes(d.durum)) return false; // durum kalktıysa hasar da biter
    let yari = false;
    if (d.yet && d.kz) {
      let r;
      if (h.x) r = canavarKurtarma(h.x, d.yet, d.kz, false);
      else r = krDmKurtarma(h.k, d.yet, d.kz, { buyu: true, tip: d.tur, durumlar: d.durumBitir ? [d.durum] : [] });
      if (r.basari && d.mod === 'yari' && dsHalka(h)) { kayitEkle({ kim: h.ad, ne: `${d.ad}: ${YETENEK_KISA[d.yet]} kurtarması başarılı → hasar yok (${DS_HALKA})`, detay: `${r.detay} = ${r.toplam} (KZ ${d.kz})`, toplam: '✓', oyuncu: true }); return !(d.kalan > 0 && --d.kalan === 0); }
      if (r.basari && d.mod === 'yari') { yari = true; kayitEkle({ kim: h.ad, ne: `${d.ad}: ${YETENEK_KISA[d.yet]} kurtarması başarılı → yarı hasar`, detay: `${r.detay} = ${r.toplam} (KZ ${d.kz})`, toplam: '½', oyuncu: true }); }
      else if (r.basari) { kayitEkle({ kim: h.ad, ne: `${d.ad}: ${YETENEK_KISA[d.yet]} kurtarması başarılı → etki bitti`, detay: `${r.detay} = ${r.toplam} (KZ ${d.kz})`, toplam: '✓', oyuncu: true }); if (d.durumBitir) krDurumBitir(h, d.kons ? d.kons.buyu : d.ad); return false; }
      else
      kayitEkle({ kim: h.ad, ne: `${d.ad}: ${YETENEK_KISA[d.yet]} kurtarması başarısız`, detay: `${r.detay}${r.oto ? '' : ' = ' + r.toplam} (KZ ${d.kz})`, toplam: '✗', oyuncu: true });
    }
    const z = ifadeAt(d.zar); const mk0 = Math.max(0, z ? (yari ? Math.floor(z.toplam / 2) : z.toplam) : 0); const dv = hasarVer(h, mk0, { parca: [[mk0, d.tur]], buyu: true }); const mk = dv.mk, kalan = dv.kalan;
    kayitEkle({ kim: h.ad, ne: `⏱ ${d.ad}: ${mk} ${d.tur} hasarı (${zaman === 'bas' ? 'tur başı' : 'tur sonu'})`, detay: `${z ? z.detay : ''}${dv.not} · kalan CP ${kalan ?? '?'}`, toplam: mk, oyuncu: true });
    if (d.kalan > 0) { d.kalan--; if (d.kalan === 0) { kayitEkle({ kim: h.ad, ne: `${d.ad} sona erdi`, detay: '', toplam: '⏱', oyuncu: true }); return false; } }
    return true;
  });
  if (typeof ES !== 'undefined') ES.cizBekle = true;
}
function iniSirala() { dm.ini.liste.sort((a, b) => b.deger - a.deger || (b.bonus || 0) - (a.bonus || 0)); }
function iniHTML() {
  const L = dm.ini.liste;
  const satirlar = L.map((x, i) => {
    let hpH = '', zs = x.zs ?? '';
    if (x.kid) {
      const k = kBul(x.kid);
      if (k) { const s = hesaplaK(k); hpH = `${mevcutHP(k, s)} / ${s.hp}`; zs = s.zs; }
    } else hpH = `<input type="number" class="ini-hp" data-ini-hp="${i}" value="${x.hp ?? ''}"> / ${x.maxhp ?? '—'}${parseInt(x.gecici) ? ` <small title="geçici CP">+${parseInt(x.gecici)}</small>` : ''}`;
    return `<tr class="${i === dm.ini.sira ? 'sirada' : ''}${x.kid ? ' oyuncu' : ''}${x.hp === 0 && !x.kid ? ' olu' : ''}">
      <td class="ini-ok">${i === dm.ini.sira ? '▶' : ''}</td>
      <td><input type="number" class="ini-deger" data-ini-deger="${i}" value="${x.deger}"></td>
      <td class="ini-ad">${x.yad && yaratikBul(x.yad) ? `<button class="y-link" data-eylem="yGoster" data-yad="${esc(x.yad)}" data-kim="${esc(x.ad)}" title="İstatistik bloğunu aç">${esc(x.ad)}</button>` : esc(x.ad)}${x.kid ? ' <small>oyuncu</small>' : ''}${(() => { const kk = x.kid && kBul(x.kid); const dz = [...(x.sasir ? ['Sürprize uğradı'] : []), ...(kk ? kDurum(kk).durumlar : (x.durumlar || []))]; return dz.length ? ' ' + dz.map(d => `<span class="ini-durum" title="${esc(DURUM_ACIKLAMA[d] || '')}">${esc(d)}</span>`).join('') : ''; })()}${typeof tpEtkiEtiket === 'function' ? tpEtkiEtiket(x) : ''}</td>
      <td>${zs}</td><td>${hpH}</td>
      <td>${x.kid ? '' : `<input type="number" class="ini-miktar" data-ini-miktar="${i}" placeholder="hasar"><button class="dugme kucuk" data-eylem="iniHasar" data-i="${i}">−</button>`}</td>
      <td><input type="text" class="ini-not" data-ini-not="${i}" value="${esc(x.not || '')}" placeholder="not / durum"></td>
      <td><button class="dugme kucuk" data-eylem="iniSil" data-i="${i}">✕</button></td></tr>`;
  }).join('');
  const oyuncuYok = dm.karakterler.length && !L.some(x => x.kid), T = savasListesi(), r = karsilasmaHesapla(T), n = dm.karakterler.length;
  const npc = `<details class="ks-kat" data-katlanir="npc"${(dm.katlar || {}).npc ? ' open' : ''}><summary>＋ Savaşa sonradan biri katılsın</summary>
      <div class="ks-npc"><label>Ad <input id="m-ad" placeholder="Ad (ör. Goblin)"></label> <label>CP <input id="m-hp" placeholder="7 veya 2d6"></label> <label title="Zırh Sınıfı">ZS <input id="m-zs" type="number"></label> <label title="İnisiyatif bonusu">İnis. <input id="m-bonus" type="number" value="0"></label> <label>Adet <input id="m-adet" type="number" value="1" min="1" max="20"></label>
      <button class="dugme ana" data-eylem="canavarEkle">Ekle</button></div>
      <p class="bilgi">Yaratık seçerseniz değerler dolar. Listede olmayan biri için adını ve CP'sini kendiniz yazın.</p></details>`;
  if (!L.length) return `<div class="ks-bos"><p><b>Savaşta kimse yok.</b></p><p>Önce yaratıkları hazırlayın, sonra <b>⚔ Savaşa sok</b> deyin.</p>
      <p><button type="button" class="dugme ana" data-kars-sekme="hazirla">📋 Yaratık hazırla</button> ${n ? '<button class="dugme" data-eylem="grupIni">⚔ Yalnızca oyuncuların inisiyatifini at</button>' : ''}</p></div>${npc}`;
  return `<div class="ks-tur"><button class="dugme" data-eylem="iniOnceki" title="Önceki sıra">◀</button> <span class="dm-tur">Tur <b>${dm.ini.tur}</b> · Sıra: <b>${L[dm.ini.sira] ? esc(L[dm.ini.sira].ad) : '—'}</b></span> <button class="dugme ana" data-eylem="iniSonraki">Sıradaki ▶</button></div>
    ${oyuncuYok ? '<div class="ks-uyari">Oyuncular henüz listede değil. <button class="dugme ana kucuk" data-eylem="grupIni">⚔ Oyuncuların inisiyatifini at</button></div>' : ''}
    ${!dm._spGizle ? `<section class="dm-arac sp">${siradakiPanel()}</section>` : ''}
    <div class="ks-tablo"><table class="ini-tablo"><thead><tr><th></th><th>İnis.</th><th>Ad</th><th>ZS</th><th>CP</th><th>Hasar</th><th>Not</th><th></th></tr></thead><tbody>${satirlar}</tbody></table></div>
    ${npc}
    <div class="ks-son">${L.some(x => !x.kid) ? '<button type="button" class="dugme" data-svs="ac" title="Özet, TP dağıtma ve ganimet">🏁 Savaşı bitir</button> <small>Özet, TP ve ganimet açılır.</small>' : '<button class="dugme" data-eylem="iniTemizle">Listeyi boşalt</button>'}</div>
    <details class="ks-kat" data-katlanir="savasAyar"${(dm.katlar || {}).savasAyar ? ' open' : ''}><summary>⚙ Diğer</summary>
      <p><label class="es-sec" title="Çevrimiçi oyuncular: sırası gelmeden, eylemi/bonusu/hareketi bitince saldırı, büyü ve yürüme engellenir"><input type="checkbox" data-es-ayar="turKurali"${dm.turKurali !== false ? ' checked' : ''}> Tur kuralları (sırası gelmeyen oyuncu saldıramaz, yürüyemez)</label></p>
      ${n ? '<p><button class="dugme kucuk" data-eylem="grupIni">⚔ Oyuncuların inisiyatifini yeniden at</button></p>' : ''}
      ${elleTpHTML()}
      ${r.ham ? `<p class="bilgi">Bu savaşın zorluğu: <b>${r.zorluk}</b> · ${T.map(x => x.adet + '× ' + esc(x.yad)).join(', ')}</p>` : ''}</details>`;
}

/* ------------------------------------------------------------ ZAR SEKMESİ */
/* taşınabilir zar penceresi: her sekmede açık kalır, sayfa yeniden çizilse de silinmez */
function zarModHTML() { return ['normal', 'avantaj', 'dezavantaj'].map(m => `<button class="dm-mod-d${dm.zarModu === m ? ' aktif' : ''}" data-eylem="mod" data-m="${m}">${m[0].toUpperCase() + m.slice(1)}</button>`).join(''); }
function zarPopAc(ac) {
  let p = document.getElementById('zar-pop');
  if (!p) {
    p = document.createElement('section'); p.id = 'zar-pop'; p.hidden = true; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Zar at');
    p.innerHTML = `<header><b>🎲 Zar at</b><button type="button" class="masa-pop-x" data-zar-pop title="Kapat (Esc)" aria-label="Kapat">✕</button></header>
      <div class="zar-pop-ic"><div class="dm-mod" title="Yalnızca d20 atışlarında geçerlidir"></div>
      <div class="zar-pop-dg">${[4, 6, 8, 10, 12, 20, 100].map(n => `<button class="dugme zar-dugme" data-eylem="hizliZar" data-n="${n}">${typeof zarSekil === 'function' ? zarSekil(n) : ''}<span>d${n}</span></button>`).join('')}</div>
      <div class="zar-pop-if"><input id="zar-ifade" placeholder="ör. 2d6+3, 4d6" value="1d20" aria-label="Zar ifadesi"><button class="dugme ana" data-eylem="ifadeAt">At</button></div></div>`;
    document.body.appendChild(p);
  }
  p.hidden = ac === undefined ? !p.hidden : !ac;
  zarPopCiz();
}
function zarPopCiz() {
  const p = document.getElementById('zar-pop'), acik = !!p && !p.hidden;
  if (p) p.querySelector('.dm-mod').innerHTML = zarModHTML();
  document.querySelectorAll('[data-zar-pop]:not(.masa-pop-x)').forEach(b => { b.classList.toggle('aktif', acik); b.setAttribute('aria-pressed', acik); });
}
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-zar-pop]')) zarPopAc(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && e.target.closest && e.target.closest('#zar-pop')) { e.stopPropagation(); zarPopAc(false); } }, true);

/* ------------------------------------------------------------ YARATIKLAR */
const yMod = p => Math.floor((p - 10) / 2);
const tumYaratiklar = () => [...YARATIKLAR, ...(dm.ozelYaratiklar || [])];
const yaratikBul = ad => (dm.ozelYaratiklar || []).find(y => y.ad === ad) || YARATIK_BUL[ad];
const KD_SAYI = kd => (kd.includes('/') ? 1 / +kd.split('/')[1] : +kd);
function yKurtarma(y, k) {
  const i = YETENEKLER.indexOf(k);
  const m = new RegExp(YETENEK_KISA[k] + '\\s*([+−-]\\d+)').exec(y.kurtarma || '');
  return m ? parseInt(m[1].replace('−', '-')) : yMod(y.puan[i]);
}
function yaratikZar(y, tip, k, kim) {
  if (!y) return;
  if (tip === 'yetenek') d20At(yMod(y.puan[YETENEKLER.indexOf(k)]), kim, YETENEK_AD[k] + ' kontrolü');
  else if (tip === 'kurtarma') d20At(yKurtarma(y, k), kim, YETENEK_AD[k] + ' kurtarması');
  else if (tip === 'saldiri') {
    const a = y.eylemler[+k];
    if (a[2] !== null && a[2] !== undefined) d20At(a[2], kim, a[0]);
    const hm = a[3] && /^(\d*d\d+(?:[+-]\d+)?|\d+)/.exec(a[3]);
    if (hm) { const r = yHasarAt(a[3]); if (r) kayitEkle({ kim, ne: a[0] + ' hasarı', detay: r.detay + ' ' + r.son, toplam: Math.max(0, r.toplam) }); }
  }
}
function statBlokHTML(y, kim) {
  const ad = kim || y.ad;
  const ozn = (et, v) => (v ? `<div><b>${et}</b> ${esc(v)}</div>` : '');
  const buyuLink = t => esc(t).replace(new RegExp('\\b(' + (y.buyuler || ['@@']).map(b => b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b', 'g'), m => `<button class="buyu-ad" data-detay="${m}">${m}</button>`);
  return `<div class="stat-blok">
    <h3>${esc(ad)}${kim && kim !== y.ad ? ` <small>(${esc(y.ad)})</small>` : ''} <small>${esc(y.en || '')}</small></h3>
    <div class="sb-tur">${esc(y.tur)} · <span class="sb-kaynak ${y.kaynak}">${y.k24 ? (y.not ? 'SRD 5.1' : 'SRD 5.2') : y.kaynak === 'PHB' ? 'PHB Ek D' : y.kaynak}</span></div>${y.not ? `<div class="sb-tur">${esc(y.not)}</div>` : ''}
    <div class="sb-cizgi"></div>
    <div><b>Zırh Sınıfı</b> ${y.zs}${y.zsNot ? ' (' + esc(y.zsNot) + ')' : ''}</div>
    <div><b>Can Puanı</b> ${y.hp}${y.hpZar ? ' (' + esc(y.hpZar) + ')' : ''}</div>
    <div><b>Hız</b> ${esc(y.hiz)}</div>${y.k24 ? `<div><b>İnisiyatif</b> ${isaret(yIni(y))}</div>` : ''}
    <div class="sb-cizgi"></div>
    <div class="sb-puanlar">${YETENEKLER.map((k, i) => `<div><small>${YETENEK_KISA[k]}</small><b>${y.puan[i]}</b>
      <button class="dm-zar" data-eylem="yZar" data-yad="${esc(y.ad)}" data-kim="${esc(ad)}" data-tip="yetenek" data-k="${k}" title="${YETENEK_AD[k]} kontrolü">${isaret(yMod(y.puan[i]))}</button>
      <button class="dm-zar kurt" data-eylem="yZar" data-yad="${esc(y.ad)}" data-kim="${esc(ad)}" data-tip="kurtarma" data-k="${k}" title="${YETENEK_AD[k]} kurtarması">K ${isaret(yKurtarma(y, k))}</button></div>`).join('')}</div>
    <div class="sb-cizgi"></div>
    ${ozn('Kurtarma', y.kurtarma)}${ozn('Beceriler', y.beceri)}${ozn('Zayıflık', y.zayif)}${ozn('Direnç', y.direnc)}${ozn('Hasar bağışıklığı', y.bagisik)}${ozn('Durum bağışıklığı', y.durumBagisik)}${ozn('Duyular', y.duyu)}${ozn('Diller', y.dil || '—')}
    <div><b>Zorluk</b> ${esc(y.kd)} (${y.xp} TP)</div>
    ${(y.ozellikler || []).length ? '<div class="sb-cizgi"></div>' + y.ozellikler.map(o => `<p><b><i>${esc(o[0])}.</i></b> ${buyuLink(o[1])}</p>`).join('') : ''}
    ${typeof tpYaratikBuyuHTML === 'function' ? tpYaratikBuyuHTML(y, kim) : ''}
    ${(y.eylemler || []).length ? '<h4>Eylemler</h4>' + y.eylemler.map((a, i) => `<p><b><i>${esc(a[0])}.</i></b> ${a[2] !== null && a[2] !== undefined ? `<span class="sb-atak">${isaret(a[2])} isabet</span> ` : ''}${esc(a[1])}${a[3] ? ` <span class="sb-hasar">Hasar: ${esc(a[3])}</span>` : ''}
      ${a[2] !== null && a[2] !== undefined || a[3] ? `<button class="dm-zar" data-eylem="yZar" data-yad="${esc(y.ad)}" data-kim="${esc(ad)}" data-tip="saldiri" data-k="${i}">🎲 At</button>` : ''}</p>`).join('') : ''}
  </div>`;
}
function yaratikListeHTML() {
  const ara = (dm.yaratikAra || '').toLocaleLowerCase('tr');
  const L = tumYaratiklar().filter(y => (!dm.yaratikKaynak || y.kaynak === dm.yaratikKaynak) && (!ara || (y.ad + ' ' + (y.en || '') + ' ' + y.tur).toLocaleLowerCase('tr').includes(ara)))
    .sort((a, b) => KD_SAYI(a.kd) - KD_SAYI(b.kd) || a.ad.localeCompare(b.ad, 'tr'));
  return L.map(y => `<button class="y-satir${y.ad === dm.secYaratik ? ' aktif' : ''}" data-eylem="ySec" data-yad="${esc(y.ad)}"><span>${esc(y.ad)} <small>${esc(y.en || '')}</small></span><span class="y-kd">Zorluk ${esc(y.kd)}</span></button>`).join('') || '<p class="dm-bos-hucre">Sonuç yok.</p>';
}
function ozelYaratikOku() {
  const v = id => (document.getElementById(id) || {}).value?.trim() || '';
  const ad = v('o-ad'); if (!ad) { alert('Ad gerekli.'); return null; }
  if (YARATIKLAR.some(z => z.ad === ad)) { alert('Bu ad hazır bir yaratıkta kullanılıyor; farklı bir ad verin.'); return null; }
  const puan = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'].map(k => parseInt(v('o-' + k)) || 10);
  const satirlar = id => v(id).split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  const eylemler = satirlar('o-eylem').map(l => { const p = l.split('|').map(x => x.trim()); const at = p[1] ? parseInt(p[1].replace('−', '-')) : NaN; return [p[0] || 'Saldırı', p[3] || '', isNaN(at) ? null : at, p[2] || null]; });
  const ozellikler = satirlar('o-ozellik').map(l => { const i = l.indexOf(':'); return i > 0 ? [l.slice(0, i).trim(), l.slice(i + 1).trim()] : [l, '']; });
  const hpZar = v('o-hpzar');
  const hp = parseInt(v('o-hp')) || (hpZar ? Math.round(ifadeOrtalama(hpZar)) : 1);
  const kd = v('o-kd') || '0';
  return { ad, en: '', kaynak: 'Özel', tur: v('o-tur') || 'Yaratık', zs: parseInt(v('o-zs')) || 10, zsNot: '', hp, hpZar, hiz: v('o-hiz') || '30 ft', puan, kd, xp: KD_XP[kd] ?? 0,
    beceri: v('o-beceri'), duyu: v('o-duyu'), dil: v('o-dil'), ozellikler, eylemler };
}
function ifadeOrtalama(ifade) {
  let t = 0; String(ifade).replace(/\s+/g, '').replace(/([+-]?)(\d*)d(\d+)|([+-]?)(\d+)/g, (m, i1, a, y, i2, s) => { if (y) t += (i1 === '-' ? -1 : 1) * (+(a || 1)) * (+y + 1) / 2; else if (s) t += (i2 === '-' ? -1 : 1) * +s; return m; });
  return t;
}
function yaratikHTML() {
  const y = yaratikBul(dm.secYaratik) || YARATIKLAR[0];
  dm.secYaratik = y.ad;
  const oz = y.kaynak === 'Özel';
  return `<div class="y-duzen">
    <section class="y-sol">
      <input id="y-ara" type="search" placeholder="Ara (ör. kurt, goblin, wolf)" value="${esc(dm.yaratikAra || '')}">
      <select id="y-kaynak"><option value="">Tümü (${tumYaratiklar().length})</option><option value="PHB"${dm.yaratikKaynak === 'PHB' ? ' selected' : ''}>PHB Ek D (familiar, binek, Wild Shape)</option><option value="SRD"${dm.yaratikKaynak === 'SRD' ? ' selected' : ''}>Temel canavarlar</option><option value="Özel"${dm.yaratikKaynak === 'Özel' ? ' selected' : ''}>Kendi yaratıklarım</option></select>
      <div id="y-liste" class="y-liste">${yaratikListeHTML()}</div>
    </section>
    <section class="y-sag">
      <div class="dm-arac">
        <b>İnisiyatife ekle:</b> <input id="y-adet" type="number" min="1" max="20" value="1" title="Adet"> adet
        <select id="y-hpmod"><option value="ort">CP: ortalama (${y.hp})</option><option value="zar"${y.hpZar ? '' : ' disabled'}>CP: zarla (${esc(y.hpZar || '—')})</option></select>
        <button class="dugme ana" data-eylem="yIniEkle">⚔ Ekle ve inisiyatif at</button>
        ${oz ? '<button class="dugme" data-eylem="yOzelSil">Bu yaratığı sil</button>' : ''}
      </div>
      ${statBlokHTML(y)}
      <details class="y-ozel"${oz ? ' open' : ''}><summary>➕ Kendi yaratığını ekle${oz ? ' / düzenle' : ''}</summary>
        <div class="y-form">
          <label>Ad<input id="o-ad" value="${oz ? esc(y.ad) : ''}"></label>
          <label>Tür<input id="o-tur" placeholder="Orta insansı" value="${oz ? esc(y.tur) : ''}"></label>
          <label>ZS<input id="o-zs" type="number" value="${oz ? y.zs : ''}"></label>
          <label>CP<input id="o-hp" type="number" value="${oz ? y.hp : ''}"></label>
          <label>CP zarı<input id="o-hpzar" placeholder="3d8+3" value="${oz ? esc(y.hpZar) : ''}"></label>
          <label>Hız<input id="o-hiz" placeholder="30 ft" value="${oz ? esc(y.hiz) : ''}"></label>
          <label>Zorluk (KZ)<input id="o-kd" placeholder="1/2" value="${oz ? esc(y.kd) : ''}"></label>
          ${YETENEKLER.map((k, i) => `<label>${YETENEK_KISA[k]}<input id="o-${k}" type="number" value="${oz ? y.puan[i] : 10}"></label>`).join('')}
          <label class="genis">Beceriler<input id="o-beceri" placeholder="Algı +3, Gizlilik +4" value="${oz ? esc(y.beceri) : ''}"></label>
          <label class="genis">Duyular<input id="o-duyu" placeholder="karanlık görüş 60 ft, pasif Algı 12" value="${oz ? esc(y.duyu) : ''}"></label>
          <label class="genis">Diller<input id="o-dil" value="${oz ? esc(y.dil) : ''}"></label>
          <label class="tam">Özellikler (her satır: Ad: açıklama)<textarea id="o-ozellik" rows="3">${oz ? esc(y.ozellikler.map(o => o[0] + ': ' + o[1]).join('\n')) : ''}</textarea></label>
          <label class="tam">Eylemler (her satır: Ad | isabet | hasar | açıklama) — ör. <code>Pala | +4 | 1d6+2 kesici | Yakın dövüş, 5 ft.</code><textarea id="o-eylem" rows="3">${oz ? esc(y.eylemler.map(a => [a[0], a[2] === null ? '' : isaret(a[2]), a[3] || '', a[1]].join(' | ')).join('\n')) : ''}</textarea></label>
        </div>
        <button class="dugme ana" data-eylem="yOzelKaydet">Kaydet</button>
      </details>
      <p class="bilgi">Ek D yaratıkları familiar (Find Familiar), binek (Find Steed), Druid Wild Shape, Beast Master yoldaşı ve Animate Dead için kullanılır. Değerler SRD ${dm24() ? '5.2' : '5.1'} (CC BY 4.0) ile uyumludur; metinler kısa özettir.</p>
    </section></div>`;
}

/* ------------------------------------------------------------ KARŞILAŞMA */
// DMG: karakter seviyesine göre TP eşikleri [kolay, orta, zor, ölümcül]
const ESIK = [[25, 50, 75, 100], [50, 100, 150, 200], [75, 150, 225, 400], [125, 250, 375, 500], [250, 500, 750, 1100], [300, 600, 900, 1400], [350, 750, 1100, 1700], [450, 900, 1400, 2100], [550, 1100, 1600, 2400], [600, 1200, 1900, 2800],
  [800, 1600, 2400, 3600], [1000, 2000, 3000, 4500], [1100, 2200, 3400, 5100], [1250, 2500, 3800, 5700], [1400, 2800, 4300, 6400], [1600, 3200, 4800, 7200], [2000, 3900, 5900, 8800], [2100, 4200, 6300, 9500], [2400, 4900, 7300, 10900], [2800, 5700, 8500, 12700]];
const CARPANLAR = [0.5, 1, 1.5, 2, 2.5, 3, 4];
/* savaştaki tanınan yaratıklar: süren savaşın zorluğu bunlardan */
function savasListesi() {
  const say = {}; const say1 = yad => { say[yad] = (say[yad] || 0) + 1; };
  dm.ini.liste.filter(x => !x.kid && !x.esId).forEach(x => { const yad = x.yad && yaratikBul(x.yad) ? x.yad : (yaratikBul(String(x.ad).replace(/\s+\d+$/, '')) || {}).ad; if (yad) say1(yad); });
  return Object.entries(say).map(([yad, adet]) => ({ yad, adet }));
}
const elleTpHTML = () => `<p class="ks-tp">Elle TP ver: <input type="number" id="tp-miktar" placeholder="miktar"> <select id="tp-tur"><option value="herkese">her oyuncuya</option><option value="bolustur">gruba bölüştür</option></select> <button class="dugme kucuk" data-eylem="tpElle"${dm.karakterler.length ? '' : ' disabled'}>Ver</button></p>`;
function karsilasmaHesapla(liste) {
  const K = dm.karsilasma; liste = liste || K.liste;
  const seviyeler = dm.karakterler.length ? dm.karakterler.map(k => hesaplaK(k).toplamSeviye) : Array(Math.max(1, +K.kisi || 1)).fill(Math.min(20, Math.max(1, +K.seviye || 1)));
  const k24 = dm24();
  const esik = (k24 ? [0, 1, 2] : [0, 1, 2, 3]).map(i => seviyeler.reduce((t, l) => t + (k24 ? ESIK24 : ESIK)[l - 1][i], 0));
  let ham = 0, adet = 0;
  liste.forEach(x => { const y = yaratikBul(x.yad); if (y) { ham += y.xp * x.adet; adet += x.adet; } });
  let idx = adet <= 1 ? 1 : adet === 2 ? 2 : adet <= 6 ? 3 : adet <= 10 ? 4 : adet <= 14 ? 5 : 6;
  if (seviyeler.length < 3) idx++; else if (seviyeler.length >= 6) idx--;
  const carpan = k24 ? 1 : CARPANLAR[Math.max(0, Math.min(6, idx))];
  const duz = Math.round(ham * carpan);
  if (k24) { // bütçe: o zorlukta harcanabilecek en çok TP
    const i = !duz ? -1 : duz <= esik[0] ? 0 : duz <= esik[1] ? 1 : duz <= esik[2] ? 2 : 3;
    return { k24, seviyeler, esik, ham, adet, carpan, duz, zorluk: i < 0 ? '—' : ['Düşük', 'Orta', 'Yüksek', 'Yüksek üstü'][i], sinif: i < 0 ? '—' : ['Kolay', 'Orta', 'Zor', 'Ölümcül'][i] };
  }
  const zorluk = duz >= esik[3] ? 'Ölümcül' : duz >= esik[2] ? 'Zor' : duz >= esik[1] ? 'Orta' : duz >= esik[0] ? 'Kolay' : duz ? 'Çok kolay' : '—';
  return { seviyeler, esik, ham, adet, carpan, duz, zorluk, sinif: zorluk.replace(/\s/g, '') };
}
function tpVer(miktar, tur, neden) {
  const L = dm.karakterler; if (!L.length) { alert('Panelde oyuncu yok.'); return; }
  const kisi = tur === 'bolustur' ? Math.floor(miktar / L.length) : miktar;
  if (!confirm(`${neden}\nHer oyuncuya ${kisi} TP eklensin mi? (${L.length} oyuncu)`)) return false;
  const atlayan = [];
  L.forEach(k => {
    const once = hesaplaK(k).seviyeAtlayabilir;
    k.ch.xp = String((parseInt(k.ch.xp) || 0) + kisi);
    if (!once && hesaplaK(k).seviyeAtlayabilir) atlayan.push(k.ch.ad);
  });
  kayitEkle({ kim: 'Grup', ne: `+${kisi} TP her oyuncuya`, detay: neden, toplam: '🏆' });
  if (atlayan.length) kayitEkle({ kim: atlayan.join(', '), ne: 'Seviye atlayabilir!', detay: 'Oyuncu Karakter Oluşturucu\'da "Seviye atla" ile yükseltir.', toplam: '⬆' });
  return true;
}
/* ---- otomatik karşılaşma */
const OTO_TURLER = {
  karisik: ['Karışık', null],
  goblinoid: ['Goblinoidler', ['Goblin', 'Hobgoblin', 'Bugbear', 'Kurt', 'Kobold', 'Worg']],
  haydut: ['Haydutlar / insanlar', ['Haydut', 'Haydut Reisi', 'Kabadayı', 'Tarikatçı', 'Rahip Yamağı', 'Gazi Asker', 'Mastif', 'Şövalye', 'Gladyatör', 'Büyücü (Mage)', 'Suikastçı (Assassin)', 'Başbüyücü (Archmage)']],
  olumsuz: ['Ölümsüzler', ['İskelet', 'Zombi', 'Gulyabani', 'Gölge', 'Hortlak (Specter)', 'Gulyabani Kralı (Ghast)', 'Wight', 'Mumya', 'Hayalet', 'Hayalet Ruh (Wraith)', 'Vampir', 'Mumya Lordu']],
  hayvan: ['Vahşi hayvanlar', ['Kurt', 'Dev Kurt', 'Kara Ayı', 'Boz Ayı', 'Yaban Domuzu', 'Aslan', 'Kaplan', 'Panter', 'Dev Örümcek', 'Timsah', 'Boğucu Yılan', 'Dev Zehirli Yılan', 'Dev Kırkayak', 'Dev Sıçan', 'Dev Porsuk', 'Baykuşayı']],
  ork: ['Ork ve gnoll', ['Ork', 'Gnoll', 'Ogre', 'Kurt', 'Dev Kurt', 'Worg']],
  canavar: ['Canavarlar', ['Harpi', 'Worg', 'Baykuşayı', 'Minotor', 'Mantikor', 'Bulette', 'Medusa', 'Kimera', 'Hidra', 'Behir', 'Gargoyl']],
  dev: ['Devler ve troller', ['Ogre', 'Çok Başlı Dev (Ettin)', 'Trol', 'Tepe Devi', 'Oni', 'Taş Devi', 'Buz Devi', 'Ateş Devi', 'Fırtına Devi']],
  ejder: ['Ejderhalar', ['Yalancı Ejder', 'Wyvern', 'Genç Kara Ejderha', 'Genç Yeşil Ejderha', 'Genç Mavi Ejderha', 'Genç Kızıl Ejderha', 'Yetişkin Beyaz Ejderha', 'Yetişkin Kara Ejderha', 'Yetişkin Yeşil Ejderha', 'Kobold']],
  buyulu: ['İblis, element ve yapılar', ['İmp', 'Kuazit', 'Cehennem Tazısı', 'Gargoyl', 'Toprak Elementali', 'Ateş Elementali', 'Taş Golem', 'Ağaç Adam (Treant)']],
  ozel: ['Kendi yaratıklarım', 'ozel'],
};
const ZORLUK_AD14 = ['Kolay', 'Orta', 'Zor', 'Ölümcül'];
const zorlukAd = () => dm24() ? ['Düşük', 'Orta', 'Yüksek'] : ZORLUK_AD14;
function otoAdaylar(tur) {
  const t = OTO_TURLER[tur] || OTO_TURLER.karisik;
  if (t[1] === 'ozel') return (dm.ozelYaratiklar || []).filter(y => y.xp > 0);
  const adlar = t[1] ? t[1].concat(dm24() ? OTO_EK24[tur] || [] : []) : [...new Set([...Object.values(OTO_TURLER).flatMap(x => Array.isArray(x[1]) ? x[1] : []), ...(dm24() ? Object.values(OTO_EK24).flat() : [])])];
  return adlar.map(yaratikBul).filter(y => y && y.xp > 0);
}
function grupDurumu() {
  const L = dm.karakterler;
  if (!L.length) return null;
  let hpT = 0, dusen = 0, yT = 0, yK = 0, kT = 0, kK = 0;
  L.forEach(k => {
    const s = hesaplaK(k), o = k.ch.oyun || {};
    const hp = mevcutHP(k, s); hpT += Math.max(0, Math.min(1, hp / s.hp)); if (hp <= 0) dusen++;
    const b = (() => { const tb = (s.tumBuyu || []).filter(x => !x.sadeceIrk); return tb.length ? Object.assign({}, tb[0], { yuvalar: (tb.find(x => x.yuvalar && x.yuvalar.length) || { yuvalar: [] }).yuvalar, pakt: (tb.find(x => x.pakt) || {}).pakt || null, arkanum: (tb.find(x => x.pakt) || {}).arkanum || [] }) : s.buyu; })();
    if (b && !b.sadeceIrk) {
      (b.yuvalar || []).forEach((n, i) => { yT += n * (i + 1); yK += Math.max(0, n - ((o.yuva || {})[i + 1] || 0)) * (i + 1); });
      if (b.pakt) { yT += b.pakt.adet * b.pakt.seviye; yK += Math.max(0, b.pakt.adet - (o.pakt || 0)) * b.pakt.seviye; }
    }
    (s.kaynaklar || []).forEach(r => { kT += r.max; kK += r.sayi ? Math.max(0, Math.min(r.max, (o.kalan || {})[r.id] ?? r.max)) : Math.max(0, r.max - ((o.kaynak || {})[r.id] || 0)); });
  });
  const hpOran = hpT / L.length, yOran = yT ? yK / yT : null, kOran = kT ? kK / kT : null;
  const parcalar = [[hpOran, 0.6], [yOran, 0.25], [kOran, 0.15]].filter(p => p[0] !== null);
  const agirlik = parcalar.reduce((t, p) => t + p[1], 0);
  const zinde = parcalar.reduce((t, p) => t + p[0] * p[1], 0) / agirlik;
  return { hpOran, yOran, kOran, dusen, zinde, kisi: L.length };
}
function otoKarsilasma() {
  const K = dm.karsilasma;
  let hedef = +K.otoZorluk; if (isNaN(hedef)) hedef = 1; if (dm24()) hedef = Math.min(2, hedef);
  const notlar = [];
  if (K.otoDurum !== false) {
    const g = grupDurumu();
    if (g) {
      const yuz = x => Math.round(x * 100) + '%';
      const durum = `CP ort. ${yuz(g.hpOran)}${g.yOran !== null ? ', büyü yuvaları ' + yuz(g.yOran) : ''}${g.kOran !== null ? ', kaynaklar ' + yuz(g.kOran) : ''}${g.dusen ? `, ${g.dusen} oyuncu yerde` : ''}`;
      let dus = g.zinde < 0.35 ? 2 : g.zinde < 0.6 ? 1 : 0;
      if (g.dusen && g.dusen >= g.kisi / 2) dus = Math.max(dus, 2);
      const yeni = Math.max(0, hedef - dus);
      if (yeni !== hedef) notlar.push(`Grubun durumu: ${durum} → ${zorlukAd()[hedef]} yerine <b>${zorlukAd()[yeni]}</b>.`);
      else notlar.push(`Grubun durumu: ${durum} → zinde, zorluk değişmedi.`);
      hedef = yeni;
    }
  }
  const adaylar = otoAdaylar(K.otoTur || 'karisik');
  if (!adaylar.length) { alert('Bu türde TP\'si olan yaratık yok.' + (K.otoTur === 'ozel' ? ' Önce Yaratıklar sekmesinden kendi yaratığınızı ekleyin.' : '')); return; }
  const onceki = K.liste; K.liste = [];
  const r0 = karsilasmaHesapla(); K.liste = onceki;
  const esik = r0.esik, k24 = r0.k24, alt = k24 ? (hedef ? esik[hedef - 1] + 1 : 1) : esik[hedef], ust = k24 ? esik[hedef] + 1 : hedef < 3 ? esik[hedef + 1] : esik[3] * 1.6;
  const hedefTP = k24 ? alt + (ust - alt) * (0.6 + Math.random() * 0.38) : hedef < 3 ? alt + (ust - alt) * (0.25 + Math.random() * 0.4) : alt * (1.05 + Math.random() * 0.3);
  const kisi = r0.seviyeler.length;
  const carpan = n => { if (k24) return 1; let i = n <= 1 ? 1 : n === 2 ? 2 : n <= 6 ? 3 : n <= 10 ? 4 : n <= 14 ? 5 : 6; if (kisi < 3) i++; else if (kisi >= 6) i--; return CARPANLAR[Math.max(0, Math.min(6, i))]; };
  const rnd = n => Math.floor(Math.random() * n);
  let enIyi = null;
  for (let d = 0; d < 1500; d++) {
    const havuz = adaylar.filter(y => y.xp * carpan(1) <= ust * 1.05);
    if (!havuz.length) break;
    const turSay = 1 + rnd(Math.min(3, havuz.length));
    const secim = [...havuz].sort(() => Math.random() - 0.5).slice(0, turSay).sort((a, b) => b.xp - a.xp);
    const liste = secim.map((y, i) => ({ yad: y.ad, adet: i === 0 && turSay > 1 ? 1 + rnd(Math.random() < 0.6 ? 2 : 4) : 1 + rnd(Math.random() < 0.6 ? 5 : 9) }));
    const ham = liste.reduce((t, x) => t + yaratikBul(x.yad).xp * x.adet, 0), adet = liste.reduce((t, x) => t + x.adet, 0);
    if (adet > 12) continue;
    const duz = ham * carpan(adet);
    const bantta = duz >= alt && duz < ust;
    const puan = Math.abs(duz - hedefTP) / hedefTP + (bantta ? 0 : 1) + (adet > 8 ? 0.15 : 0) + (turSay === 1 && adet > 6 ? 0.1 : 0);
    if (!enIyi || puan < enIyi.puan) enIyi = { liste, puan, bantta, duz };
  }
  if (!enIyi) { alert('Uygun grup bulunamadı.'); return; }
  if (!enIyi.bantta && enIyi.duz < alt) { // liste zayıf kalıyorsa: en güçlü yaratıktan yeterince
    const guclu = [...adaylar].sort((a, b) => b.xp - a.xp)[0];
    for (let n = 1; n <= 12; n++) {
      const duz = guclu.xp * n * carpan(n);
      if (Math.abs(duz - hedefTP) < Math.abs(enIyi.duz - hedefTP)) enIyi = { liste: [{ yad: guclu.ad, adet: n }], duz, bantta: duz >= alt && duz < ust };
    }
  }
  K.liste = enIyi.liste;
  if (!enIyi.bantta) notlar.push(enIyi.duz < alt ? 'Uyarı: bu türdeki hazır yaratıklar bu seviyedeki grup için yeterince güçlü değil; başka bir tür seçin ya da daha güçlü canavarları "Kendi yaratığını ekle" ile girebilirsiniz.' : 'Uyarı: hedef zorluğa tam uyan bir grup bulunamadı; en yakını seçildi.');
  K.otoNot = `Hedef: <b>${zorlukAd()[hedef]}</b> · Tür: ${OTO_TURLER[K.otoTur || 'karisik'][0]}` + (notlar.length ? '<br>' + notlar.join('<br>') : '');
}

/* Karşılaşma penceresi: 1 Hazırla (yaratık seç, zorluğu gör) · 2 Savaş (sıra, CP, bitiş) */
function savasHTML() {
  const a = dm.karsSekme || (dm.ini.liste.length ? 'savas' : 'hazirla'), n = dm.karsilasma.liste.reduce((t, x) => t + x.adet, 0), s = dm.ini.liste.length;
  const dug = (k, ad, say) => `<button type="button" role="tab" aria-selected="${a === k}" class="${a === k ? 'aktif' : ''}" data-kars-sekme="${k}">${ad}${say ? ` <i>${say}</i>` : ''}</button>`;
  return `<div class="ks-sekme" role="tablist">${dug('hazirla', '1 · Hazırla', n)}${dug('savas', '2 · Savaş', s)}</div><div class="ks-ic ks-${a}">${a === 'savas' ? iniHTML() : karsilasmaHTML()}</div>`;
}
function karsilasmaHTML() {
  const K = dm.karsilasma, r = karsilasmaHesapla(), etiket = zorlukAd(), n = dm.karakterler.length;
  const satir = K.liste.map((x, i) => { const y = yaratikBul(x.yad); return y ? `<li><button class="y-link" data-eylem="yGoster" data-yad="${esc(y.ad)}" title="Özelliklerini göster">${esc(y.ad)}</button><small>zorluk ${y.kd} · ${y.xp} TP</small>
    <span class="ks-adet"><button type="button" class="dugme kucuk" data-eylem="kAz" data-i="${i}" aria-label="Bir azalt">−</button><input type="number" data-k-adet="${i}" value="${x.adet}" min="1" max="30" aria-label="Adet"><button type="button" class="dugme kucuk" data-eylem="kCok" data-i="${i}" aria-label="Bir artır">+</button></span>
    <button class="dugme kucuk" data-eylem="kSil" data-i="${i}" title="Listeden çıkar">✕</button></li>` : ''; }).join('');
  const maks = Math.max(r.esik[r.esik.length - 1] * 1.25, r.duz, 1);
  const bar = `<div class="k-bar"><div class="k-dolu z-${r.sinif}" style="width:${Math.min(100, r.duz / maks * 100)}%"></div>${r.esik.map((e, i) => `<span class="k-cizgi" style="left:${e / maks * 100}%"><small>${etiket[i]}<br>${e}</small></span>`).join('')}</div>`;
  const grup = n ? `${n} oyuncuya göre` : `<label><input type="number" id="k-kisi" min="1" max="10" value="${K.kisi}"> oyuncu</label>, seviyeleri <label><input type="number" id="k-seviye" min="1" max="20" value="${K.seviye}"></label>`;
  return `<div class="ks-ara"><span class="k-secici"><input type="text" id="k-ara" class="k-ara" placeholder="🔍 Yaratık ara ve seç (ör. gob, ejder)" autocomplete="off" spellcheck="false" aria-label="Yaratık ara"><div class="k-oneri" id="k-oneri" hidden></div></span></div>
    <div class="ks-oto"><span>ya da</span> <button class="dugme" data-eylem="kOto">🎲 ${K.otoNot ? 'Başkasını seç' : 'Benim için seç'}</button>
      <select id="k-oto-zorluk" title="Zorluk" aria-label="Zorluk">${etiket.map((z, i) => `<option value="${i}"${(+K.otoZorluk || (K.otoZorluk === undefined ? 1 : 0)) === i || (dm24() && i === 2 && +K.otoZorluk === 3) ? ' selected' : ''}>${z}</option>`).join('')}</select>
      <select id="k-oto-tur" title="Tür" aria-label="Tür">${Object.entries(OTO_TURLER).map(([k, v]) => `<option value="${k}"${(K.otoTur || 'karisik') === k ? ' selected' : ''}>${v[0]}</option>`).join('')}</select>
      ${n ? `<label title="Oyuncuların kalan CP'si, büyü yuvaları ve sınıf kaynaklarına göre zorluğu düşürür"><input type="checkbox" id="k-oto-durum"${K.otoDurum !== false ? ' checked' : ''}> Grup yorgunsa kolaylaştır</label>` : ''}</div>
    ${K.otoNot ? `<div class="k-oto-not">${K.otoNot}</div>` : ''}
    ${satir ? `<ul class="ks-liste">${satir}</ul>` : '<p class="ks-bos">Henüz yaratık seçmediniz.</p>'}
    <div class="ks-alt"><span class="ks-zor">${K.liste.length ? `<span class="k-zorluk z-${r.sinif}">${r.zorluk}</span> ` : ''}<small>${grup}</small></span>
      ${K.liste.length ? '<button class="dugme" data-eylem="kTemizle">Listeyi boşalt</button>' : ''}<button class="dugme ana" data-eylem="kIniyeEkle"${K.liste.length ? '' : ' disabled'} title="Yaratıkların inisiyatifini atar ve savaşa ekler">⚔ Savaşa sok</button></div>
    ${K.liste.length ? `<details class="ks-kat" data-katlanir="zorluk"${(dm.katlar || {}).zorluk ? ' open' : ''}><summary>Zorluk nasıl hesaplandı?</summary>
      <p class="bilgi">${r.k24 ? `${r.adet} yaratığın toplamı <b>${r.ham} TP</b>. Çizgiler, grubunuz için o zorlukta harcanabilecek en çok TP'yi gösterir.` : `${r.adet} yaratığın toplamı <b>${r.ham} TP</b>, kalabalık çarpanı <b>×${r.carpan}</b>, sonuç <b>${r.duz}</b>. Çizgiler grubunuzun eşikleridir. Oyunculara verilen TP çarpansız toplamdır.`}</p>${bar}</details>` : ''}`;
}

/* ------------------------------------------------------------ ÇİZİM */
function ciz() {
  dmKuralUygula();
  if (dm.sekme === 'karsilasma') dm.sekme = 'inisiyatif'; // eski kayıtlar: iki sekme birleşti
  if (dm.sekme === 'harita' || dm.sekme === 'inisiyatif') dm.sekme = 'masa'; // Harita ve Savaş sekmeleri Savaş Masası'na taşındı
  if (dm.sekme === 'zar') dm.sekme = 'masa'; // Zar sekmesi taşınabilir pencere oldu
  document.querySelectorAll('[data-sekme]').forEach(b => b.classList.toggle('aktif', b.dataset.sekme === dm.sekme));
  const ic = document.getElementById('icerik');
  ic.innerHTML = dm.sekme === 'masa' && typeof masaHTML === 'function' ? masaHTML() : dm.sekme === 'grup' ? grupHTML() : dm.sekme === 'inisiyatif' ? savasHTML() : dm.sekme === 'harita' && typeof haritaDmHTML === 'function' ? haritaDmHTML() : dm.sekme === 'yaratik' ? yaratikHTML() : dm.sekme === 'karsilasma' ? karsilasmaHTML() : dm.sekme === 'araclar' ? araclarHTML() : dm.sekme === 'defter' ? defterHTML() : grupHTML();
  kayitCiz();
  dmKaydet();
  if ((dm.sekme === 'harita' || dm.sekme === 'masa') && typeof haritaDmSonra === 'function') haritaDmSonra();
}
function kayitCiz() {
  document.getElementById('zar-kaydi').innerHTML = `<button type="button" class="zar-pop-d" data-zar-pop title="Taşınabilir zar penceresini açar, kapatır">🎲 Zar at</button><div class="dm-mod">${zarModHTML()}</div>
    <h3>Zar kaydı <button class="dugme kucuk" data-eylem="kayitTemizle">Temizle</button></h3>
    <ul class="dm-kayit">${dm.kayit.map(x => `<li class="${x.nat === 20 ? 'nat20' : x.nat === 1 ? 'nat1' : ''}"><div><b>${esc(x.kim)}</b> · ${typeof kaLinkle === 'function' ? kaLinkle(x.ne, x.kim) : esc(x.ne)}</div><div class="dm-kayit-alt"><span>${esc(x.detay)}</span><strong>${x.toplam}</strong></div>${x.hid ? `<div class="dm-kayit-hasar">${x.hedef.map(a => { const u = (x.uyg || {})[a]; return u != null ? `<small>✓ ${esc(a)} −${u}${(x.kalan || {})[a] != null ? ` (kalan ${x.kalan[a]})` : ''}</small>${u > Math.floor(x.hasar / 2) ? `<button class="dugme kucuk" data-eylem="kayitHasarGeri" data-h="${x.hid}" data-ad="${esc(a)}" data-mod="yari" title="Yarıya indir (kurtarmayı başardıysa)">½</button>` : ''}<button class="dugme kucuk" data-eylem="kayitHasarGeri" data-h="${x.hid}" data-ad="${esc(a)}" data-mod="geri" title="Uygulanan hasarı geri al">↶</button>` : `<button class="dugme kucuk" data-eylem="kayitHasar" data-h="${x.hid}" data-ad="${esc(a)}" data-k="1" title="Hasarı uygula">−${x.hasar} ${esc(a)}</button><button class="dugme kucuk" data-eylem="kayitHasar" data-h="${x.hid}" data-ad="${esc(a)}" data-k="0.5" title="Yarı hasar (kurtarmayı başardıysa)">½</button>`; }).join(' ')}</div>` : ''}${x.firsat && !x.firsat.yapildi ? `<div class="dm-kayit-hasar"><button class="dugme kucuk ana" data-eylem="firsatSaldir" data-i="${dm.kayit.indexOf(x)}">⚔ Fırsat saldırısı yap</button></div>` : ''}<small>${x.zaman}</small></li>`).join('') || '<li class="dm-bos-hucre">Henüz zar atılmadı.</li>'}</ul>`;
  zarPopCiz();
}

/* ------------------------------------------------------------ İŞLEMLER */
function hpDegistir(k, miktar, tur) {
  const s = hesaplaK(k); const o = k.ch.oyun = k.ch.oyun || {};
  let hp = mevcutHP(k, s), gec = parseInt(o.gecici) || 0;
  if (tur === 'hasar') {
    const em = Math.min(gec, miktar); gec -= em; const kalan = miktar - em;
    const oldu = olumHasar(o, hp, kalan, s.hp); if (oldu) kayitEkle({ kim: k.ch.ad, ne: oldu, detay: '', toplam: '☠' });
    hp = Math.max(0, hp - kalan);
    if (k.kons && kalan > 0) kayitEkle({ kim: k.ch.ad, ne: `Konsantrasyon kontrolü gerekli (KZ ${Math.max(10, Math.floor(kalan / 2))})`, detay: '', toplam: '!' });
  } else if (tur === 'iyiles') { hp = Math.min(s.hp, hp + miktar); o.olumB = 0; o.olumF = 0; }
  else if (tur === 'gecici') gec = Math.max(gec, miktar);
  o.hp = hp; o.gecici = gec || '';
}
function uzunDinlenmeK(k) {
  { const od = kDurum(k); if (od.yorgunluk) od.yorgunluk--; }
  const s = hesaplaK(k); const o = k.ch.oyun = k.ch.oyun || {};
  o.hp = s.hp; o.gecici = ''; o.olumB = 0; o.olumF = 0; o.yuva = {}; o.pakt = 0; o.kons = '';
  o.canZari = K24(k.ch) ? s.toplamSeviye : Math.min(s.toplamSeviye, (o.canZari ?? s.toplamSeviye) + Math.max(1, Math.floor(s.toplamSeviye / 2)));
  k.kons = false;
  { const od = kDurum(k); od.durumlar = (od.durumlar || []).filter(d => d !== 'Yerde' && d !== 'Bilinçsiz'); delete od.bilincsizOto; delete od.zsEk; }
  kaynakYenile(k.ch, s, 'uzun');
}
function kisaDinlenmeK(k) {
  const s = hesaplaK(k); const o = k.ch.oyun = k.ch.oyun || {};
  o.pakt = 0; kaynakYenile(k.ch, s, 'kisa');
}
function indir(ad, veri) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(veri, null, 2)], { type: 'application/json' }));
  a.download = (ad || 'karakter').replace(/[^\wçğıöşüÇĞİÖŞÜ -]/g, '').trim().replace(/\s+/g, '_') + '.json';
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function karakterEkleDM(ch) {
  if (!kuralUyar(ch)) { alert(kuralHataMetni(ch, dmKural()) + '\n\nEklemek için Karakter Oluşturucu\'da üstteki düğmeyle karakteri ' + kuralAdi(dmKural()) + ' sürümüne çevirin ya da DM panelinin üstünden oturum kurallarını değiştirin.'); return; }
  const var_ = dm.karakterler.find(k => k.ch.ad && k.ch.ad === ch.ad && ((ch.esId && k.ch.esId === ch.esId) || adAyniKisi(k.ch, ch)));
  if (!var_ && ch.ad) { const y = adAyir(ch.ad, null); if (y !== ch.ad) { alert(`Panelde "${ch.ad}" adında başka bir karakter ya da yaratık var. Karışmasın diye bu karakter "${y}" adıyla eklendi.`); ch.ad = y; } }
  if (var_ && confirm(`"${ch.ad}" zaten panelde. Yenisiyle değiştirilsin mi?`)) var_.ch = ch;
  else if (!var_) dm.karakterler.push({ id: yeniId(), ch, durumlar: [], kons: false, dmNot: '' });
  ciz();
}
function ktListeAc() {
  const L = kutuphaneOku().liste;
  modalAc(`<h3>📚 Kayıtlı karakterler</h3><p class="modal-alt">Bu tarayıcıda Karakter Oluşturucu'da kaydedilmiş karakterler. Eklenen karakter panele kopyalanır.</p>
    <ul class="kt-liste">${L.map(g => { let o = ''; try { const s = hesapla(Object.assign(yeniKarakter(), g.ch)); o = sinifYazi(s, true); } catch (e) { o = ''; } const var_ = dm.karakterler.some(k => k.ch.ad && k.ch.ad === g.ch.ad);
      return `<li class="kt-satir"><div><b>${esc(g.ch.ad || 'Adsız')}</b><small>${K24(g.ch) ? '5.5' : '2014'}${kuralUyar(g.ch) ? '' : ' ⚠ oturum kuralına uymuyor'} · ${esc(o)}${var_ ? ' · panelde var' : ''}</small></div><button class="dugme ana" data-eylem="ktEkle" data-id="${g.id}">${var_ ? 'Güncelle' : 'Ekle'}</button></li>`; }).join('') || '<li class="kt-satir">Kayıtlı karakter yok.</li>'}</ul>
    <div class="kt-yedek"><b>Tam yedek</b><p>Tüm karakterleri ve DM paneli verilerini (grup, inisiyatif, karşılaşma, kendi yaratıklarınız) tek dosyaya kaydeder ya da geri yükler.</p>
      <button class="dugme" data-eylem="yedekAl">💾 Tüm verileri yedekle</button><button class="dugme" data-eylem="yedekYukle">📂 Yedekten geri yükle</button></div>`);
}
function dosyalariOku(dosyalar) {
  [...dosyalar].forEach(f => {
    const r = new FileReader();
    r.onload = () => {
      try {
        const veri = JSON.parse(r.result);
        if (tamYedekMi(veri)) { if (tamYedekYukle(veri)) location.reload(); return; }
        if (!veri || !veri.sinif || !veri.irk) throw new Error('Bu bir karakter dosyası değil.');
        karakterEkleDM(Object.assign(yeniKarakter(), veri));
      } catch (e) { alert(`${f.name} okunamadı: ${e.message}`); }
    };
    r.readAsText(f);
  });
}
function grupIni() {
  dm.ini.liste = dm.ini.liste.filter(x => !x.kid);
  dm.karakterler.forEach(k => {
    const s = hesaplaK(k);
    const deger = d20At(s.inisiyatif + yorgunCeza(k.ch), k.ch.ad, 'İnisiyatif', iniMod24(k.ch));
    dm.ini.liste.push({ ad: k.ch.ad || 'Oyuncu', deger, bonus: s.inisiyatif, kid: k.id });
  });
  iniSirala(); dm.ini.sira = 0; dm.ini.tur = 1;
}
function buyuDetayGoster(ad) {
  // açık karakter sayfasındaki büyü o karakterin sürümüyle, geri kalanı (yaratıklar) 2014 metniyle gösterilir
  const k0 = acikSayfa && dm.karakterler.find(k => k.id === acikSayfa); const sf = document.getElementById('sayfa');
  surum24(!!(k0 && K24(k0.ch) && sf && sf.offsetParent !== null) || (dm24() && !(sf && sf.offsetParent !== null))); try { buyuDetayAc(ad); } finally { surum24(dm24()); }
}
function buyuDetayAc(ad) {
  const bb = BUYU_BUL[ad], d = BUYU_DETAY[ad];
  if (!bb) return;
  modalAc(`<h3>${esc(ad)}</h3><p class="modal-alt">${bb.seviye === 0 ? 'Cantrip' : bb.seviye + '. seviye'} · ${OKUL_AD[bb.okul]}${bb.ritual ? ' · ritüel' : ''}${bb.kons ? ' · konsantrasyon' : ''}</p>
    ${d ? `<dl class="modal-dl"><dt>Yapılış</dt><dd>${esc(d[0])}</dd><dt>Menzil</dt><dd>${esc(d[1])}</dd><dt>Bileşenler</dt><dd>${esc(d[2])}</dd><dt>Süre</dt><dd>${esc(d[3])}</dd></dl><p class="modal-metin">${esc(d[4])}</p>` : ''}`);
}
function modalAc(html) { const kt = document.querySelector('#modal .modal-kutu'); if (kt) kt.classList.remove('zn-modal', 'sh-modal', 'gn-modal'); document.getElementById('modal-icerik').innerHTML = html; document.getElementById('modal').hidden = false; }
function sayfaGoster(k) {
  acikSayfa = k.id;
  k.ch = Object.assign(yeniKarakter(), k.ch);
  document.getElementById('sayfa').innerHTML = sayfaOlustur(k.ch, hesapla(k.ch));
  document.getElementById('sayfa-baslik').textContent = (k.ch.ad || '') + ' — sarı alanlar düzenlenebilir, değişiklikler panele kaydedilir';
  document.getElementById('sayfa-goster').hidden = false;
  document.body.classList.add('onizleme');
  window.scrollTo(0, 0);
}

/* ------------------------------------------------------------ OLAYLAR */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-eylem],[data-sekme],[data-detay],[data-esya]');
  const m = document.getElementById('modal');
  if (!m.hidden && (e.target === m || e.target.closest('.modal-kapat'))) { m.hidden = true; return; }
  if (!t) return;
  if (t.dataset.sekme) { dm.sekme = t.dataset.sekme; ciz(); return; }
  if (t.dataset.detay) { buyuDetayGoster(t.dataset.detay); return; }
  if (t.dataset.esya !== undefined && !t.dataset.eylem) { modalAc(esyaDetayHTML(t.dataset.esya)); return; }
  const ey = t.dataset.eylem, k = t.dataset.id ? kBul(t.dataset.id) : null;
  const s = k ? hesaplaK(k) : null;
  const miktar = () => parseInt((document.querySelector(`[data-miktar="${t.dataset.id}"]`) || {}).value) || 0;
  switch (ey) {
    case 'ice': document.getElementById('dosya').click(); return;
    case 'ktListe': ktListeAc(); return;
    case 'ktEkle': { const g = kutuphaneOku().liste.find(x => x.id === t.dataset.id); if (g) { karakterEkleDM(Object.assign(yeniKarakter(), JSON.parse(JSON.stringify(g.ch)))); document.getElementById('modal').hidden = true; } break; }
    case 'yedekAl': dmKaydet(); tamYedekAl(); return;
    case 'yedekYukle': tamYedekDosyaSec(); return;
    case 'kAz': case 'kCok': { const x = dm.karsilasma.liste[+t.dataset.i]; if (x) x.adet = Math.max(1, Math.min(30, x.adet + (t.dataset.eylem === 'kAz' ? -1 : 1))); break; }
    case 'kSil': dm.karsilasma.liste.splice(+t.dataset.i, 1); break;
    case 'kTemizle': dm.karsilasma.liste = []; dm.karsilasma.otoNot = ''; break;
    case 'kOto': if (dm.karsilasma.liste.length && !dm.karsilasma.otoNot && !confirm('Seçtiğiniz yaratıkların yerine yenileri konsun mu?')) return; otoKarsilasma(); break;
    case 'kIniyeEkle': {
      const sirada = dm.ini.liste[dm.ini.sira];
      dm.karsilasma.liste.forEach(x => {
        const y = yaratikBul(x.yad); if (!y) return;
        const ayni = dm.ini.liste.filter(z => z.yad === y.ad).length + (hrDm().bekleyen || []).filter(z => z.yad === y.ad).length, bonus = yIni(y);
        for (let n = 1; n <= x.adet; n++) {
          const isim = x.adet > 1 || ayni ? `${y.ad} ${ayni + n}` : y.ad;
          dm.ini.liste.push({ ad: isim, deger: d20At(bonus, isim, 'İnisiyatif', 'normal'), bonus, hp: y.hp, maxhp: y.hp, zs: y.zs, not: '', yad: y.ad });
        }
      });
      iniSirala(); if (sirada) dm.ini.sira = dm.ini.liste.indexOf(sirada);
      dm.karsilasma.liste = []; dm.karsilasma.otoNot = ''; dm.karsSekme = 'savas'; // listede kalırsa ikinci basışta iki kez girerlerdi
      if (dm.sekme !== 'masa') dm.sekme = 'inisiyatif';
      break;
    }
    case 'tpElle': {
      const m = parseInt(document.getElementById('tp-miktar').value) || 0;
      if (m) tpVer(m, document.getElementById('tp-tur').value, 'Elle verilen TP');
      break;
    }
    case 'ySec': dm.secYaratik = t.dataset.yad; break;
    case 'yGoster': { const y = yaratikBul(t.dataset.yad); if (y) modalAc(statBlokHTML(y, t.dataset.kim)); return; }
    case 'yZar': yaratikZar(yaratikBul(t.dataset.yad), t.dataset.tip, t.dataset.k, t.dataset.kim || t.dataset.yad); kayitCiz(); dmKaydet(); return;
    case 'yIniEkle': {
      const y = yaratikBul(dm.secYaratik); if (!y) return;
      const adet = Math.max(1, Math.min(20, parseInt(document.getElementById('y-adet').value) || 1));
      const zarla = document.getElementById('y-hpmod').value === 'zar';
      const ayni = dm.ini.liste.filter(x => x.yad === y.ad).length + (hrDm().bekleyen || []).filter(z => z.yad === y.ad).length;
      const bonus = yIni(y);
      const sirada = dm.ini.liste[dm.ini.sira];
      for (let n = 1; n <= adet; n++) {
        const r = zarla && y.hpZar ? ifadeAt(y.hpZar) : null;
        const hp = r ? Math.max(1, r.toplam) : y.hp;
        const isim = adet > 1 || ayni ? `${y.ad} ${ayni + n}` : y.ad;
        const deger = d20At(bonus, isim, 'İnisiyatif', 'normal');
        dm.ini.liste.push({ ad: isim, deger, bonus, hp, maxhp: hp, zs: y.zs, not: '', yad: y.ad });
      }
      iniSirala(); if (sirada) dm.ini.sira = dm.ini.liste.indexOf(sirada);
      kayitEkle({ kim: 'DM', ne: `${adet} × ${y.ad} inisiyatife eklendi`, detay: zarla ? 'CP zarla atıldı' : 'ortalama CP', toplam: '✓' });
      break;
    }
    case 'yOzelKaydet': {
      const y = ozelYaratikOku(); if (!y) return;
      dm.ozelYaratiklar = dm.ozelYaratiklar.filter(x => x.ad !== y.ad); dm.ozelYaratiklar.push(y); dm.secYaratik = y.ad; break;
    }
    case 'yOzelSil': if (confirm(dm.secYaratik + ' silinsin mi?')) { dm.ozelYaratiklar = dm.ozelYaratiklar.filter(x => x.ad !== dm.secYaratik); dm.secYaratik = 'Kurt'; } break;
    case 'hasar': case 'iyiles': case 'gecici': if (miktar()) hpDegistir(k, miktar(), ey); break;
    case 'yuva': {
      const o = k.ch.oyun = k.ch.oyun || {};
      if (!o.yuva || Array.isArray(o.yuva)) o.yuva = Object.assign({}, o.yuva || {});
      const yol = 'oyun.' + t.dataset.anahtar, i = +t.dataset.i, mevcut = yolOku(k.ch, yol) || 0;
      yolAyarla(k.ch, yol, i < mevcut ? i : i + 1); break;
    }
    case 'ilham': { const o = k.ch.oyun = k.ch.oyun || {}; o.ilham = o.ilham ? 0 : 1; kayitEkle({ kim: k.ch.ad, ne: o.ilham ? 'İlham verildi' : 'İlham geri alındı', detay: o.ilham ? 'bir d20 atışını yeniden atabilir' : '', toplam: o.ilham ? '★' : '☆', oyuncu: true }); break; }
    case 'olum': { const o = k.ch.oyun = k.ch.oyun || {}; const i = +t.dataset.i; o[t.dataset.t] = i < (o[t.dataset.t] || 0) ? i : i + 1; break; }
    case 'zarOlum': {
      const o = k.ch.oyun = k.ch.oyun || {}; const av = koOlumAv(k.ch), z1 = zarAt(20), z2 = av ? zarAt(20) : 0, z = Math.max(z1, z2);
      let sonuc;
      if (z === 20) { o.hp = 1; o.olumB = 0; o.olumF = 0; sonuc = 'Doğal 20: 1 CP ile ayağa kalkar!'; }
      else if (z === 1) { o.olumF = Math.min(3, (o.olumF || 0) + 2); sonuc = 'Doğal 1: iki başarısızlık'; }
      else if (z + yorgunCeza(k.ch) >= 10) { o.olumB = Math.min(3, (o.olumB || 0) + 1); sonuc = 'Başarı'; }
      else { o.olumF = Math.min(3, (o.olumF || 0) + 1); sonuc = 'Başarısızlık'; }
      if (o.olumB >= 3) sonuc += ' — dengelendi'; if (o.olumF >= 3) sonuc += ' — öldü';
      kayitEkle({ kim: k.ch.ad, ne: 'Ölüm kurtarması: ' + sonuc, detay: `d20[${av ? z1 + ',' + z2 : z}]${av ? ` (avantaj: ${av})` : ''}${yorgunCeza(k.ch) ? ` ${yorgunCeza(k.ch)} (${yorgunAd(k.ch)})` : ''}`, toplam: z + yorgunCeza(k.ch), nat: z }); break;
    }
    case 'durum': { const od = kDurum(k); const d = t.dataset.d; od.durumlar = od.durumlar.includes(d) ? od.durumlar.filter(x => x !== d) : [...od.durumlar, d]; break; }
    case 'kons': k.kons = !k.kons; break;
    case 'zarKons': d20At(s.kurtarma.CON + yorgunCeza(k.ch), k.ch.ad, 'Konsantrasyon (DAY kurtarması)'); break;
    case 'zarKurtarma': d20At(s.kurtarma[t.dataset.y] + yorgunCeza(k.ch), k.ch.ad, YETENEK_AD[t.dataset.y] + ' kurtarması'); break;
    case 'zarYetenek': d20At(s.mod[t.dataset.y] + yorgunCeza(k.ch), k.ch.ad, YETENEK_AD[t.dataset.y] + ' kontrolü'); break;
    case 'zarBeceri': d20At(s.beceri[t.dataset.b].bonus + yorgunCeza(k.ch), k.ch.ad, BECERILER[t.dataset.b].ad); break;
    case 'zarSaldiri': {
      const a = s.saldirilar[+t.dataset.i];
      if (a.atak !== null && a.atak !== undefined) d20At(a.atak + yorgunCeza(k.ch), k.ch.ad, a.ad + ' saldırısı');
      const hm = /^(\d+×)?(\d*d\d+(?:[+−-]\d+)?|\d+)/.exec(a.hasar.replace('−', '-'));
      if (hm) {
        const carp = hm[1] ? parseInt(hm[1]) : 1;
        for (let n = 0; n < carp; n++) { const r = ifadeAt(hm[2]); if (r) kayitEkle({ kim: k.ch.ad, ne: `${a.ad} hasarı${a.kz ? ' (' + a.kz + ')' : ''}`, detay: r.detay + ' ' + a.hasar.replace(/^\S+\s*/, ''), toplam: Math.max(0, r.toplam) }); }
      }
      break;
    }
    case 'sayfa': sayfaGoster(k); return;
    case 'sayfaKapat': document.getElementById('sayfa-goster').hidden = true; document.body.classList.remove('onizleme'); acikSayfa = null; break;
    case 'indir': indir(k.ch.ad, k.ch); return;
    case 'hepsiniIndir': dm.karakterler.forEach((x, i) => setTimeout(() => indir(x.ch.ad, x.ch), i * 300)); return;
    case 'uzunK': uzunDinlenmeK(k); break;
    case 'kisaK': kisaDinlenmeK(k); kayitEkle({ kim: k.ch.ad, ne: 'Kısa dinlenme', detay: 'kısa dinlenme kaynakları ve pakt yuvaları yenilendi', toplam: '☕' }); break;
    case 'grupKisa': dm.karakterler.forEach(kisaDinlenmeK); kayitEkle({ kim: 'Grup', ne: 'Kısa dinlenme', detay: '', toplam: '☕' }); break;
    case 'grupUzun': if (confirm('Tüm grup uzun dinlenme yapsın mı?')) dm.karakterler.forEach(uzunDinlenmeK); break;
    case 'kaldir': if (confirm(`${k.ch.ad || 'Karakter'} panelden kaldırılsın mı? (Önce 💾 ile indirmeniz önerilir.)`)) { dm.karakterler = dm.karakterler.filter(x => x !== k); dm.ini.liste = dm.ini.liste.filter(x => x.kid !== k.id); } break;
    case 'grupZar': {
      const v = document.getElementById('grup-beceri').value;
      dm.karakterler.forEach(x => {
        const sx = hesaplaK(x);
        krGrupAt(x, sx, v);
      });
      break;
    }
    case 'grupIni': grupIni(); if (dm.sekme !== 'inisiyatif' && dm.sekme !== 'masa') dm.sekme = 'inisiyatif'; break;
    case 'canavarEkle': {
      const ad = document.getElementById('m-ad').value.trim() || 'Canavar';
      const bonus = parseInt(document.getElementById('m-bonus').value) || 0;
      const hpIf = document.getElementById('m-hp').value.trim();
      const zs = document.getElementById('m-zs').value;
      const adet = Math.max(1, Math.min(20, parseInt(document.getElementById('m-adet').value) || 1));
      const yy = yaratikBul(ad); const ayni = yy ? dm.ini.liste.filter(z => z.yad === yy.ad).length + (hrDm().bekleyen || []).filter(z => z.yad === yy.ad).length : 0;
      for (let n = 1; n <= adet; n++) {
        const hpR = hpIf ? ifadeAt(hpIf) : null;
        const hp = hpR ? Math.max(1, hpR.toplam) : null;
        const isim = adet > 1 || ayni ? `${ad} ${ayni + n}` : ad;
        const deger = d20At(bonus, isim, 'İnisiyatif', 'normal');
        dm.ini.liste.push(Object.assign({ ad: isim, deger, bonus, hp, maxhp: hp, zs: zs === '' ? '' : +zs, not: '' }, yy ? { yad: yy.ad } : {}));
      }
      const sirada = dm.ini.liste[dm.ini.sira];
      iniSirala(); if (sirada) dm.ini.sira = dm.ini.liste.indexOf(sirada);
      break;
    }
    case 'iniHasar': {
      const i = +t.dataset.i, x = dm.ini.liste[i];
      const mk = parseInt((document.querySelector(`[data-ini-miktar="${i}"]`) || {}).value) || 0;
      if (x.hp != null) x.hp = Math.max(0, x.hp - xGecici(x, mk));
      break;
    }
    case 'iniSil': { const i = +t.dataset.i; dm.ini.liste.splice(i, 1); if (dm.ini.sira >= dm.ini.liste.length) dm.ini.sira = 0; break; }
    case 'iniSonraki': iniIlerle(); break;
    case 'firsatSaldir': { const x = dm.kayit[+t.dataset.i]; if (x && x.firsat && typeof tpDmFirsat === 'function') tpDmFirsat(x.firsat.y, x.firsat.h, x); break; }
    case 'yBuyuSec': if (typeof tpYBuyuSec === 'function') tpYBuyuSec(t); break;
    case 'yYuva': if (typeof tpYYuva === 'function') tpYYuva(t); break;
    case 'spBuyu': if (typeof tpDmBuyu === 'function') tpDmBuyu(); if (dm.ini.spB) { dm.ini.spB.alan = []; } break;
    case 'spAlan': if (typeof tpDmAlan === 'function') tpDmAlan(); return;
    case 'spAlanSil': if (dm.ini.spB) dm.ini.spB.alan = []; break;
    case 'sirEylem': {
      const x = dm.ini.liste[dm.ini.sira]; const y = x && yaratikBul(x.yad); if (!y || !krYapabilir(x)) return;
      const a = y.eylemler[+t.dataset.e]; const hv = (document.getElementById('sp-hedef') || {}).value || '';
      dm.ini.sonHedef = hv; const h = hedefCoz(hv);
      const hm = a[3] && /^(\d*d\d+(?:[+-]\d+)?|\d+)/.exec(a[3]);
      const tip = yTip(a[3]);
      if (a[2] !== null && a[2] !== undefined) {
        if (h && koSiginak({ x, ad: x.ad }, h, a[0])) break;
        const karma = /yakın/i.test(a[1] || '') && /menzilli|fırlatma \d/i.test(a[1] || ''), uz = karma && h && typeof dmUzaklik === 'function' ? dmUzaklik(x.ad, h.ad) : null;
        const yakin = karma ? !(uz > (+(/(\d+)\s*ft/.exec(a[1]) || [])[1] || 5)) : !/menzilli/i.test(a[1] || ''); // fırlatılabilen silah: hedef erimin dışındaysa fırlatılır
        const hDz = h ? (h.k ? kDurum(h.k).durumlar : (h.x.durumlar || [])) : [];
        const de = saldiriDurumModu(x.durumlar || [], hDz, h && typeof dmYakin === 'function' ? dmYakin(x.ad, h.ad, yakin) : yakin, x, h ? h.ad : '', a);
        if (!yakin && typeof dmTehdit === 'function') { const t5 = dmTehdit(x); if (t5) de.dez.push(t5); }
        const zm = zarModuBirlestir(dm.zarModu, de);
        const top0 = d20At(a[2], x.ad, a[0] + (h ? ' → ' + h.ad : '') + (de.av.length || de.dez.length ? ` [${[...de.av.map(z => z + ': avantaj'), ...de.dez.map(z => z + ': dezavantaj')].join(', ')}]` : ''), zm); let nat = dm.kayit[0].nat; const sRow = dm.kayit[0];
        const top = top0 + (typeof tpSatirEk === 'function' ? tpSatirEk(x, sRow, 'saldiri', h, a) : 0);
        etkiSaldirdi(x);
        const neden = [...de.av.map(z => z + ': avantaj'), ...de.dez.map(z => z + ': dezavantaj')].join(', ');
        const otoKritik = h && de.kritik && nat !== 1 && top >= (parseInt(h.zs) || 0);
        if (!h) { if (hm) { const r = yHasarAt(a[3]); if (r) { kayitEkle({ kim: x.ad, ne: a[0] + ' hasarı', detay: r.detay + ' ' + r.son, toplam: Math.max(0, r.toplam) }); dm.ini.sonHasar = { miktar: Math.max(0, r.toplam), ne: a[0], parca: r.parca || [[r.toplam, r.son]], silah: true }; } } break; }
        const isabet = nat === 20 || (nat !== 1 && top >= (parseInt(h.zs) || 0));
        sRow.ne += ` · ZS ${h.zs} → ${isabet ? (nat === 20 || otoKritik ? 'KRİTİK' : 'İSABET') : 'ISKA'}`;
        const tpB = { kim: x.ad, ne: a[0], toplam: top, nat, detay: sRow.detay, zs: h.zs, neden };
        if (typeof tpNobetciKontrol === 'function') tpNobetciKontrol(x.ad, h.ad);
        const kzR = /KZ\s*(\d+)\s*(GÜÇ|ÇEV|DAY|ZEK|BİL|KAR)/.exec(a[1] || '');
        if (!isabet && typeof tpSaldiriBildir === 'function') tpSaldiriBildir(h, Object.assign(tpB, { isabet: false }));
        if (!isabet) { kayitEkle({ kim: x.ad, ne: `${a[0]} ıskaladı → ${h.ad}`, detay: `${top} < ZS ${h.zs}${nat === 1 ? ' (doğal 1)' : ''}`, toplam: '✗' }); dm.ini.sonHasar = null; break; }
        if (!hm) { kayitEkle({ kim: x.ad, ne: `${a[0]} isabet → ${h.ad}`, detay: 'hasar yok / özel etki', toplam: '✓' }); if (typeof tpSaldiriBildir === 'function') { tpSaldiriBildir(h, Object.assign(tpB, { isabet: true, hasar: 0 })); if (kzR) tpTehdit(h, { tur: 'kurtarma', kim: x.ad, ne: a[0], yet: KISA_YET[kzR[2]], kz: +kzR[1], hasar: 0, durumlar: tpDurumBul(a[1]) }); } break; }
        const krt = nat === 20 || otoKritik; const r = yHasarAt(a[3], krt); let mk = Math.max(0, r ? r.toplam : 0);
        const hzu = typeof tpHzuAzalt === 'function' ? tpHzuAzalt(x, h, mk, tip, a, r) : null; if (hzu) { mk = hzu.mk; if (r) r.detay += hzu.not; }
        const kars = yakin ? etkiKarsi(h) : null, dv = hasarVer(h, mk, yaratikSilahi(x.ad, r, mk, tip)); mk = dv.mk; const kalan = dv.kalan;
        kayitEkle({ kim: x.ad, ne: `${krt ? 'KRİTİK! ' : ''}${a[0]} → ${h.ad}: ${mk} hasar${otoKritik && nat !== 20 ? ' (' + de.kritik + ' hedefe yakından)' : ''}`, detay: `${r ? r.detay : ''} ${r ? r.son : tip}${dv.not} · kalan CP ${kalan ?? '?'}`, toplam: mk });
        if (kars) etkiKarsiVur(kars, h, { x, ad: x.ad });
        tpB.verilen = yEtkiVer(x, h, a);
        dm.ini.sonHasar = null;
        if (typeof tpSaldiriBildir === 'function') { tpSaldiriBildir(h, Object.assign(tpB, { isabet: true, kritik: krt, hasar: mk, hasarDetay: r ? r.detay : '', tip, kalan, parca: r ? r.parca : null })); if (kzR && tpDurumBul(a[1]).length) tpTehdit(h, { tur: 'kurtarma', kim: x.ad, ne: a[0], yet: KISA_YET[kzR[2]], kz: +kzR[1], hasar: 0, durumlar: tpDurumBul(a[1]) }); }
      } else if (hm) {
        etkiSaldirdi(x);
        const kzS = /KZ\s*(\d+)\s*(GÜÇ|ÇEV|DAY|ZEK|BİL|KAR)/.exec(a[1] || '');
        if (h && h.k && kzS && typeof tpTehdit === 'function') {
          const z = tpZarAt(a[3], false);
          if (tpTehdit(h, { tur: 'kurtarma', kim: x.ad, ne: a[0], yet: KISA_YET[kzS[2]], kz: +kzS[1], hasar: z.toplam, hasarDetay: z.detay, tip: z.tip, parca: z.parca, yari: /yarı/i.test(a[1] || ''), durumlar: tpDurumBul(a[1]) })) break;
        }
        const r = yHasarAt(a[3]); const mk = Math.max(0, r ? r.toplam : 0);
        kayitEkle({ kim: x.ad, ne: a[0] + ' hasarı', detay: (r ? r.detay : '') + ' ' + (r ? r.son : tip) + ' — hedefe uygulamak için düğmeyi kullanın', toplam: mk });
        dm.ini.sonHasar = { miktar: mk, ne: a[0], parca: r && r.parca || [[mk, r ? r.son : tip]] };
      } else {
        const kzT = y.k24 && h && h.k && /KZ\s*(\d+)\s*(GÜÇ|ÇEV|DAY|ZEK|BİL|KAR) kurtarması/.exec(a[1] || ''); // hasarsız kurtarmalı eylem (kükreme, ağ…): bağlı oyuncu kendisi atar
        if (kzT && tpDurumBul(a[1]).length && tpTehdit(h, { tur: 'kurtarma', kim: x.ad, ne: a[0], yet: KISA_YET[kzT[2]], kz: +kzT[1], hasar: 0, durumlar: tpDurumBul(a[1]) })) break;
        kayitEkle({ kim: x.ad, ne: a[0], detay: (a[1] || '').slice(0, y.k24 ? 300 : 120), toplam: '•' });
      }
      break;
    }
    case 'kayitHasar': {
      const r = dm.kayit.find(z => z.hid === t.dataset.h); const ad = t.dataset.ad; if (!r) return;
      const h = hedefAdla(ad);
      if (!h) { alert(ad + ' inisiyatif listesinde bulunamadı.'); return; }
      const dv = elleHasar(h, Math.floor(r.hasar * +t.dataset.k), r), mk = dv.mk, kalan = dv.kalan; r.oran = Object.assign(r.oran || {}, { [ad]: dv.oran });
      r.uyg = Object.assign(r.uyg || {}, { [ad]: mk }); r.kalan = Object.assign(r.kalan || {}, { [ad]: kalan });
      break;
    }
    case 'kayitHasarGeri': {
      const r = dm.kayit.find(z => z.hid === t.dataset.h); const ad = t.dataset.ad; if (!r || !r.uyg || r.uyg[ad] == null) return;
      const h = hedefAdla(ad); if (!h) { alert(ad + ' inisiyatif listesinde bulunamadı.'); return; }
      const yeni = t.dataset.mod === 'yari' ? Math.floor(r.hasar / 2 * ((r.oran || {})[ad] ?? 1)) : 0;
      hedefGeri(h, r.uyg[ad] - yeni);
      if (yeni) r.uyg[ad] = yeni; else delete r.uyg[ad];
      r.kalan = Object.assign(r.kalan || {}, { [ad]: h.k ? mevcutHP(h.k, hesaplaK(h.k)) : h.x.hp });
      break;
    }
    case 'sonHasarUygula': {
      const sh = dm.ini.sonHasar; const hv = (document.getElementById('sp-hedef') || {}).value || ''; const h = hedefCoz(hv);
      if (!sh) return; if (!h) { alert('Önce bir hedef seçin.'); return; }
      dm.ini.sonHedef = hv; const dv = elleHasar(h, Math.floor(sh.miktar * +t.dataset.k), sh), mk = dv.mk, kalan = dv.kalan;
      kayitEkle({ kim: h.ad, ne: `${sh.ne}: ${mk} hasar aldı${+t.dataset.k < 1 ? ' (yarı)' : ''}`, detay: `kalan CP ${kalan ?? '?'}${dv.not}`, toplam: mk });
      break;
    }
    case 'sureEkle': {
      const hv = document.getElementById('sd-hedef').value; const h = hedefCoz(hv); if (!h) { alert('Önce bir hedef seçin.'); return; }
      const d = document.getElementById('sd-durum').value; const n = Math.max(1, parseInt(document.getElementById('sd-tur').value) || 1);
      const sahip = (dm.ini.liste[dm.ini.sira] || {}).ad || '';
      hedefDurum(h, d, true);
      dm.ini.sureler = dm.ini.sureler || [];
      dm.ini.sureler.push({ hedef: hv, hedefAd: h.ad, durum: d, sure: n, bitisTur: dm.ini.tur + n, sahip });
      kayitEkle({ kim: h.ad, ne: d + ` (${n} tur)`, detay: `${sahip} sırasında başladı`, toplam: '⏱' });
      break;
    }
    case 'dotEkle': {
      const hv = document.getElementById('dot-hedef').value; const h = hedefCoz(hv); if (!h) { alert('Önce bir hedef seçin.'); return; }
      const f = id => document.getElementById(id).value;
      const zar = String(f('dot-zar')).trim(); if (!ifadeAt(zar)) { alert('Hasar zarını 1d6 ya da 2d4+1 gibi yazın.'); return; }
      dm.ini.dotlar = dm.ini.dotlar || [];
      const d = { hedef: hv, hedefAd: h.ad, ad: String(f('dot-ad') || 'Süreli hasar').slice(0, 40), zar, tur: String(f('dot-tur')).slice(0, 20), zaman: f('dot-zaman') === 'son' ? 'son' : 'bas', kalan: Math.max(0, parseInt(f('dot-n')) || 0), yet: f('dot-yet'), kz: Math.max(1, parseInt(f('dot-kz')) || 10) };
      dm.ini.dotlar.push(d);
      kayitEkle({ kim: h.ad, ne: `⏱ ${d.ad}: ${d.zar} ${d.tur} (${d.zaman === 'bas' ? 'her tur başında' : 'her tur sonunda'})`, detay: d.yet ? `KZ ${d.kz} ${YETENEK_KISA[d.yet]} kurtarırsa biter` : (d.kalan ? d.kalan + ' kez' : 'kaldırılana dek'), toplam: '⏱' });
      break;
    }
    case 'iniGeri': { const x = dm.ini.liste[dm.ini.sira]; if (!x) return; x.geriCekil = `${dm.ini.tur}:${dm.ini.sira}`; kayitEkle({ kim: x.ad, ne: '↩ Geri Çekilme', detay: 'bu tur hareketi fırsat saldırısı tetiklemez (Nöbetçi hariç)', toplam: '↩' }); break; }
    case 'iniKalk': { const x = dm.ini.liste[dm.ini.sira]; if (!x) return; x.durumlar = (x.durumlar || []).filter(d => d !== 'Yerde'); kayitEkle({ kim: x.ad, ne: '🧍 Ayağa kalktı', detay: 'hızının yarısı kadar hareket harcandı', toplam: '🧍' }); break; }
    case 'dotSil': { (dm.ini.dotlar || []).splice(+t.dataset.i, 1); break; }
    case 'sureSil': { const su = (dm.ini.sureler || [])[+t.dataset.i]; if (!su) return; const h = hedefCoz(su.hedef); if (h) hedefDurum(h, su.durum, false); dm.ini.sureler.splice(+t.dataset.i, 1); break; }
    case 'iniOnceki': if (dm.ini.liste.length) { dm.ini.sira--; if (dm.ini.sira < 0) { dm.ini.sira = dm.ini.liste.length - 1; dm.ini.tur = Math.max(1, dm.ini.tur - 1); } } break;
    case 'iniTemizle': { const oz = typeof savasOzeti === 'function' ? savasOzeti() : ''; if (confirm('İnisiyatif listesi temizlensin mi?' + (oz ? ' (Savaş özeti gösterilecek)' : ''))) { dm.ini = { liste: [], sira: 0, tur: 1, sureler: [] }; dm.karsSekme = ''; if (oz) setTimeout(() => modalAc(oz), 60); } break; }
    case 'ifadeAt': { const v = document.getElementById('zar-ifade').value; const r = ifadeAt(v); if (!r) { alert('Geçersiz zar ifadesi. Örnek: 2d6+3'); return; } kayitEkle({ kim: 'DM', ne: v, detay: r.detay, toplam: r.toplam, nat: /^1?d20$/i.test(v.trim()) ? r.toplam : null }); kayitCiz(); dmKaydet(); return; }
    case 'hizliZar': { const n = +t.dataset.n; if (n === 20) { d20At(0, 'DM', 'd20'); kayitCiz(); dmKaydet(); return; } const z = zarAt(n); kayitEkle({ kim: 'DM', ne: 'd' + n, detay: `d${n}[${z}]`, toplam: z, nat: n === 20 ? z : null }); kayitCiz(); dmKaydet(); return; }
    case 'mod': dm.zarModu = t.dataset.m; kayitCiz(); dmKaydet(); return;
    case 'kayitTemizle': dm.kayit = []; kayitCiz(); dmKaydet(); return;
    default: return;
  }
  if (acikSayfa) { const kk = kBul(acikSayfa); if (kk) document.getElementById('sayfa').innerHTML = sayfaOlustur(kk.ch, hesapla(kk.ch)); }
  ciz();
});

document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'y-ara') { dm.yaratikAra = t.value; document.getElementById('y-liste').innerHTML = yaratikListeHTML(); return; }
  if (t.dataset.kalan) { const k = kBul(t.dataset.kalan); const o = k.ch.oyun = k.ch.oyun || {}; o.kalan = o.kalan || {}; o.kalan[t.dataset.r] = t.value === '' ? '' : (parseInt(t.value) || 0); dmKaydet(); return; }
  if (t.dataset.not) { const k = kBul(t.dataset.not); if (k) { k.dmNot = t.value; dmKaydet(); } }
  if (t.dataset.iniNot !== undefined) { dm.ini.liste[+t.dataset.iniNot].not = t.value; dmKaydet(); }
  if (t.dataset.sk && acikSayfa) {
    const k = kBul(acikSayfa); let v = t.value;
    if (/^(oyun\.(hp|gecici|canZari|kalan\.)|para\.)/.test(t.dataset.sk)) v = v === '' ? '' : (parseInt(v) || 0);
    yolAyarla(k.ch, t.dataset.sk, v); dmKaydet();
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.kAdet !== undefined) { dm.karsilasma.liste[+t.dataset.kAdet].adet = Math.max(1, Math.min(30, parseInt(t.value) || 1)); ciz(); return; }
  if (t.id === 'k-oto-zorluk') { dm.karsilasma.otoZorluk = +t.value; dmKaydet(); return; }
  if (t.id === 'k-oto-tur') { dm.karsilasma.otoTur = t.value; dmKaydet(); return; }
  if (t.id === 'k-oto-durum') { dm.karsilasma.otoDurum = t.checked; dmKaydet(); return; }
  if (t.id === 'k-kisi' || t.id === 'k-seviye') { dm.karsilasma[t.id === 'k-kisi' ? 'kisi' : 'seviye'] = parseInt(t.value) || 1; ciz(); return; }
  if (t.id === 'y-kaynak') { dm.yaratikKaynak = t.value; document.getElementById('y-liste').innerHTML = yaratikListeHTML(); return; }
  if (t.dataset.yorgunluk) { const k = kBul(t.dataset.yorgunluk); if (yorgunlukSor(k.ch, +t.value)) { kDurum(k).yorgunluk = +t.value; if (+t.value >= 6) kayitEkle({ kim: k.ch.ad, ne: '☠ 6. seviye yorgunluktan öldü', detay: '', toplam: '☠' }); } ciz(); }
  if (t.dataset.iniDeger !== undefined) { const x = dm.ini.liste[+t.dataset.iniDeger]; const sirada = dm.ini.liste[dm.ini.sira]; x.deger = +t.value; iniSirala(); dm.ini.sira = dm.ini.liste.indexOf(sirada); ciz(); }
  if (t.dataset.iniHp !== undefined) { dm.ini.liste[+t.dataset.iniHp].hp = t.value === '' ? null : +t.value; ciz(); }
});
document.addEventListener('toggle', e => { if (e.target.dataset && e.target.dataset.katlanir) { (dm.katlar = dm.katlar || {})[e.target.dataset.katlanir] = e.target.open; dmKaydet(); } }, true);
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-kars-sekme]'); if (b) { dm.karsSekme = b.dataset.karsSekme; ciz(); const p = document.querySelector('.masa-pop:not([hidden]) .masa-pop-ic'); if (p) p.scrollTop = 0; } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') document.getElementById('modal').hidden = true;
  if (e.key === 'Enter' && e.target.id === 'zar-ifade') document.querySelector('[data-eylem="ifadeAt"]').click();
  if (e.key === 'Enter' && e.target.dataset.miktar) document.querySelector(`[data-eylem="hasar"][data-id="${e.target.dataset.miktar}"]`).click();
});
/* sayfa görünümündeki daireler (yuva, ölüm, ilham) ve eşya ekle/sil */
document.getElementById('sayfa').addEventListener('click', e => {
  const k = acikSayfa && kBul(acikSayfa); if (!k) return;
  const o = k.ch.oyun = k.ch.oyun || {};
  if (!o.yuva || Array.isArray(o.yuva)) o.yuva = Object.assign({}, o.yuva || {});
  const say = e.target.closest('[data-sayac]');
  if (say) {
    const tur = say.dataset.sayac;
    if (tur === 'ilham') o.ilham = !o.ilham;
    else { const yol = 'oyun.' + tur, mevcut = yolOku(k.ch, yol) || 0; const i = [...say.parentNode.querySelectorAll(`[data-sayac="${tur}"]`)].indexOf(say); yolAyarla(k.ch, yol, i < mevcut ? i : i + 1); }
  } else if (e.target.closest('[data-ks-kusan], [data-ks-cikar]')) { if (!ksTik(k.ch, e.target)) return;
  } else if (e.target.closest('[data-esya-sil]')) {
    const satir = (k.ch.ekipman || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    satir.splice(+e.target.closest('[data-esya-sil]').dataset.esyaSil, 1); k.ch.ekipman = satir.join('\n');
  } else if (e.target.closest('[data-esya-ekle]')) {
    const g = document.querySelector('#sayfa [data-yeni-esya]');
    if (g && g.value.trim()) k.ch.ekipman = ((k.ch.ekipman || '').trim() ? k.ch.ekipman.trim() + '\n' : '') + g.value.trim();
  } else if (e.target.closest('[data-oyun]')) {
    const mk = parseInt((document.querySelector('#sayfa [data-hp-miktar]') || {}).value) || 0;
    if (mk) { hpDegistir(k, mk, e.target.closest('[data-oyun]').dataset.oyun); if (e.target.closest('[data-oyun]').dataset.oyun === 'hasar') ozKonsHasar(k.ch, hesapla(k.ch), mk); }
  } else return;
  document.getElementById('sayfa').innerHTML = sayfaOlustur(k.ch, hesapla(k.ch));
  dmKaydet();
});
document.getElementById('dosya').addEventListener('change', e => { dosyalariOku(e.target.files); e.target.value = ''; });
document.addEventListener('dragover', e => e.preventDefault());
document.addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length) dosyalariOku(e.dataTransfer.files); });

window.addEventListener('DOMContentLoaded', () => {
  dmYukle();
  if (new URLSearchParams(location.search).has('ornek') && !dm.karakterler.length) dm.karakterler.push({ id: yeniId(), ch: ornekKarakter(), durumlar: [], kons: false, dmNot: '' });
  ciz();
  if (dm.karakterler.length || dm.kayit.length) { kaliciIste(); yedekHatirlat(14, 'Oyun verileriniz yalnızca bu tarayıcıda duruyor ve bir süredir yedek alınmadı. Yedek dosyası bir dakikanızı almaz.'); }
});

/* sayfa görünümünde tıkla-zar at ve büyü yapma */
ozBagla(() => {
  const k = acikSayfa && kBul(acikSayfa); if (!k) return null;
  return {
    ch: k.ch,
    kaydet: dmKaydet,
    yenile: () => { document.getElementById('sayfa').innerHTML = sayfaOlustur(k.ch, hesapla(k.ch)); },
    kayit: (ne, r) => kayitEkle({ kim: k.ch.ad, ne, detay: String(r.detay || '').replace(/<[^>]+>/g, ''), toplam: r.toplam ?? '' }),
    buyuYapildi: kons => { k.kons = kons; },
  };
});

/* ------------------------------------------------------------ SAVAŞ MASASI: harita + inisiyatif + sıradaki tek ekranda */
function masaHTML() {
  const L = dm.ini.liste; const sec = dm.ini.sonHedef || '';
  const hr = typeof haritaDmHTML === 'function' ? haritaDmHTML() : '<p class="bilgi">Harita yüklenemedi.</p>';
  const i = hr.indexOf('<div class="hr-duzen">');
  const araclar = i > 0 ? hr.slice(0, i) : ''; let harita = i > 0 ? hr.slice(i) : hr;
  const a0 = harita.indexOf('<aside class="hr-yan">'), a1 = harita.lastIndexOf('</aside>'); let yan = '';
  if (a0 >= 0 && a1 > a0) { yan = harita.slice(a0 + '<aside class="hr-yan">'.length, a1); harita = harita.slice(0, a0) + harita.slice(a1 + '</aside>'.length); }
  const satir = L.map((x, j) => {
    let cp = 0, mx = 0;
    if (x.kid) { const k = kBul(x.kid); if (k) { const s = hesaplaK(k); cp = mevcutHP(k, s); mx = s.hp; } }
    else { cp = +x.hp || 0; mx = +x.maxhp || 0; }
    const yuzde = mx ? Math.max(0, Math.min(100, cp / mx * 100)) : 0;
    const v = x.kid ? 'k:' + x.kid : 'm:' + x.ad;
    return `<li class="masa-ini-s${j === dm.ini.sira ? ' sirada' : ''}${x.kid ? ' oyuncu' : ' canavar'}${!x.kid && x.hp === 0 ? ' olu' : ''}${v === sec ? ' hedef' : ''}" data-masa-hedef="${esc(v)}" title="${esc(x.ad)} · tıkla: hedef olarak seç">
      <span class="masa-ini-d">${x.deger ?? ''}</span>
      <span class="masa-ini-ad"><span>${j === dm.ini.sira ? '▶ ' : ''}${x.sasir ? '<i title="Sürprize uğradı">😲</i> ' : ''}${esc(x.ad)}</span><i class="masa-cp"><b style="width:${yuzde}%"></b></i></span>
      <small>${mx ? `${cp}/${mx}` : ''}</small></li>`;
  }).join('');
  return `<div class="masa">
    <aside class="masa-sol">
      <section class="masa-kutu">
        <div class="masa-ust"><b>⚔ Tur ${dm.ini.tur || 1}</b><span><button class="dugme kucuk" data-eylem="iniOnceki" title="Önceki sıra">◀</button> <button class="dugme ana kucuk" data-eylem="iniSonraki">Sıradaki ▶</button></span></div>
        ${L.length ? `<ol class="masa-ini">${satir}</ol>` : `<p class="bilgi">${(hrDm().bekleyen || []).length ? 'Savaş başlamadı. Yaratıklar haritada bekliyor; oyuncular onları görünce <b>⚔ Görünenleri savaşa sok</b>, ardından <b>⚔ Oyuncu inisiyatifi</b> deyin.' : 'Savaş başlamadı. Haritanın üstündeki <b>📋 Karşılaşma</b> düğmesinden yaratık seçin.'}</p>`}
        <div class="masa-alt"><button class="dugme kucuk" data-eylem="grupIni">⚔ Oyuncu inisiyatifi</button> <button class="dugme kucuk" data-masa-pop="hazir" title="Yaratık hazırla, savaş listesini düzenle, TP paylaştır">📋 Karşılaşma</button></div>
      </section>
      ${L.length ? `<section class="dm-arac sp masa-sp">${siradakiPanel()}</section>` : ''}
    </aside>
    ${masaOrtaHTML(harita, yan, araclar)}
  </div>`;
}
document.addEventListener('click', e => {
  const h = e.target.closest && e.target.closest('[data-masa-hedef]');
  if (h) { const v = h.dataset.masaHedef; dm.ini.sonHedef = dm.ini.sonHedef === v ? '' : v; ciz(); return; }
  const g = e.target.closest && e.target.closest('[data-sekme-git]');
  if (g) { dm.sekme = g.dataset.sekmeGit; ciz(); }
});
/* kalabalık savaşta sıra listesi kendi içinde kayar; sıra değişince sıradaki satır görünür kalır */
{ const _c = ciz; let son = ''; ciz = function () {
  const e = document.querySelector('.masa-ini'), st = e ? e.scrollTop : 0, r = _c.apply(this, arguments), l = document.querySelector('.masa-ini'); if (!l) { son = ''; return r; }
  const a = dm.ini.tur + ':' + dm.ini.sira; l.scrollTop = st;
  if (a !== son) { son = a; const s = l.querySelector('.sirada'); if (s && l.scrollHeight > l.clientHeight) { const y = s.getBoundingClientRect(), k = l.getBoundingClientRect(); if (y.top < k.top || y.bottom > k.bottom) l.scrollTop += (y.top - k.top) / (k.height / l.offsetHeight || 1) - 50; } }
  return r;
}; }
/* Savaş Masası: harita önde; panel ve araçlar üstteki düğmelerden açılan pencerelerde */
const MASA_POP = {
  hazir: ['📋', 'Karşılaşma', 'Yaratık seç, zorluğu gör, savaşı başlat ve bitir'],
  jeton: ['👥', 'Jetonlar', 'Jeton boyutu, gizleme, görsel ve kalıcı alanlar'],
  harita: ['🗺', 'Harita', 'Harita resmi, ızgara, işaretler, sahneler, rastgele zindan'],
  yardim: ['❓', 'Yardım', 'Adım adım tur, konular ve öğretici']
};
function masaYardimHTML() {
  return `<ol class="masa-adim">
    <li><b>Karşılaşmayı hazırlayın.</b> <button type="button" class="dugme kucuk" data-masa-pop="hazir">📋 Karşılaşma</button> penceresinde yaratık arayıp seçin ya da <b>🎲 Benim için seç</b> deyin, sonra <b>⚔ Savaşa sok</b>.</li>
    <li><b>Haritayı kurun.</b> <button type="button" class="dugme kucuk" data-masa-pop="harita">🗺 Harita</button> ile resim yükleyin, ızgarayı ayarlayın ya da rastgele zindan üretin. Jetonları haritada sürükleyin.</li>
    <li><b>Oynayın.</b> Soldaki listede <b>Sıradaki ▶</b> ile tur ilerletin; jetona ya da listedeki ada tıklayınca hedef seçilir. Haritanın solundaki dikey çubukta çizim, ölçü, sis ve duvar araçları vardır (üzerine gelince adı yazar).</li>
    <li><b>Oyuncuları bağlayın.</b> Üstteki <b>🌐 Çevrimiçi oturum</b> ile oda açın; oyuncular haritayı kendi ekranlarında görür.</li>
  </ol><p class="es-not">Ayrıntılı anlatım için sağ üstteki <b>❓ Kılavuz</b>.</p>`;
}
function masaOrtaHTML(harita, yan, araclar) {
  const ak = dm.masaPop || '';
  const ic = { hazir: () => { dm._spGizle = true; try { return savasHTML(); } finally { dm._spGizle = false; } }, jeton: () => `<div class="hr-yan masa-yan">${yan}</div>`, harita: () => araclar, yardim: masaYardimHTML };
  const dug = Object.entries(MASA_POP).map(([k, [ik, ad, ac]]) => `<button type="button" class="masa-cd${k === ak ? ' aktif' : ''}${k === 'yardim' ? ' yardim' : ''}" data-masa-pop="${k}" title="${esc(ac)}" aria-pressed="${k === ak}"><span>${ik}</span><b>${ad}</b></button>`);
  dug.splice(3, 0, '<span class="masa-cbos"></span><button type="button" class="masa-cd zar-cd" data-zar-pop title="Zar at"><span>🎲</span><b>Zar at</b></button>');
  let serit = ''; araclar = araclar.replace(/<div class="sh-serit">[\s\S]*?<\/div>/, m => { serit = m; return ''; });
  const ipucu = dm.masaIpucuKapali || serit || dm.deneme ? '' : `<div class="masa-ipucu"><span>👋 <b>İlk kez mi?</b> Neyin nerede olduğunu düğmeleri tek tek göstererek anlatalım.</span><button type="button" class="dugme kucuk ana" data-tur="${+dm.turAdim || 0}">🎓 ${dm.turAdim ? 'Tura devam et' : 'Adım adım göster'}</button><button type="button" class="dugme kucuk" data-masa-ipucu>Anladım ✕</button></div>`;
  const pencere = Object.entries(MASA_POP).map(([k, [ik, ad]]) => `<section class="masa-pop masa-pop-${k}" data-pop="${k}"${k === ak ? '' : ' hidden'} role="dialog" aria-label="${esc(ad)}"><header><b>${ik} ${ad}</b><button type="button" class="masa-pop-x" data-masa-pop="" title="Kapat (Esc)">✕</button></header><div class="masa-pop-ic">${ic[k]()}</div></section>`).join('');
  return `<div class="masa-orta"><div class="masa-cubuk" role="toolbar" aria-label="Savaş Masası araçları">${dug.join('')}</div>${typeof shSekmeHTML === 'function' ? shSekmeHTML() : ''}${serit}${ipucu}<div class="masa-harita-kap">${harita}${pencere}</div></div>`;
}
function masaPopAc(k) {
  dm.masaPop = k && dm.masaPop !== k ? k : '';
  document.querySelectorAll('.masa-pop').forEach(p => { p.hidden = p.dataset.pop !== dm.masaPop; p.classList.toggle('yeni', !p.hidden); });
  document.querySelectorAll('.masa-cd').forEach(b => { const a = b.dataset.masaPop === dm.masaPop; b.classList.toggle('aktif', a); b.setAttribute('aria-pressed', a); });
  dmKaydet();
  const p = dm.masaPop && document.querySelector(`.masa-pop[data-pop="${dm.masaPop}"]`);
  if (p) { const r = p.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight - 80) p.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-masa-pop]');
  if (b) { const k = b.dataset.masaPop; if (b.closest('.masa-pop') && k && k !== 'yardim') { dm.masaPop = ''; } masaPopAc(k); return; }
  if (e.target.closest && e.target.closest('[data-masa-ipucu]')) { dm.masaIpucuKapali = true; dmKaydet(); const i = document.querySelector('.masa-ipucu'); if (i) i.remove(); }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !dm.masaPop || dm.sekme !== 'masa') return;
  const m = document.getElementById('modal'); if (m && !m.hidden) return;
  if (document.querySelector('.gr-kirp, .k-oneri:not([hidden])')) return;
  masaPopAc('');
});
/* yeniden çizimde açık pencerenin kaydırma yeri korunur */
{ const _c = ciz; ciz = function () { const p = document.querySelector('.masa-pop:not([hidden]) .masa-pop-ic'); const st = p ? p.scrollTop : 0; const r = _c.apply(this, arguments); if (st) { const q = document.querySelector('.masa-pop:not([hidden]) .masa-pop-ic'); if (q) q.scrollTop = st; } return r; }; }
/* masada haritadaki jetona tıklayınca hedef seçilir (tekrar tıklayınca kaldırılır) */
function masaHedefV(ad) {
  const x = dm.ini.liste.find(z => z.ad === ad);
  if (x) return x.kid ? 'k:' + x.kid : 'm:' + x.ad;
  const k = dm.karakterler.find(z => z.ch && z.ch.ad === ad); return k ? 'k:' + k.id : '';
}
document.addEventListener('DOMContentLoaded', () => {
  if (typeof hrDmSec !== 'undefined') hrDmSec.tikla = j => {
    if (dm.sekme !== 'masa') return; const v = masaHedefV(j.ad); if (!v) return;
    dm.ini.sonHedef = dm.ini.sonHedef === v ? '' : v; ciz();
  };
  if (typeof hrDmVeri === 'function') { const _hdv = hrDmVeri; hrDmVeri = function () {
    const r = _hdv.apply(this, arguments);
    if (dm.sekme === 'masa' && dm.ini.sonHedef && r && Array.isArray(r.jetonlar)) r.jetonlar = r.jetonlar.map(j => masaHedefV(j.ad) === dm.ini.sonHedef ? Object.assign({}, j, { hedef: true }) : j);
    return r;
  }; }
});
/* tek kutuda yaratık arama + seçim (yazdıkça açılan öneri listesi)
   k-ara: seçince karşılaşma listesine girer · m-ad: canavar/NPC ekle (seçince inisiyatif, CP, ZS dolar; serbest ad da yazılabilir) */
const KS = { i: 0, L: [], kutu: null };
const KS_KUTU = { 'k-ara': 1, 'm-ad': 1, 'y-ara': 1 };
function ksKucuk(t) { return String(t || '').toLocaleLowerCase('tr-TR'); }
function ksListe(q, g) {
  const k = ksKucuk(q.trim()); const out = []; const kaynak = g && g.id === 'y-ara' ? dm.yaratikKaynak : '';
  [['PHB', 'PHB Ek D'], ['SRD', 'Temel canavarlar'], ['Özel', 'Kendi yaratıklarım']].forEach(([kk, grup]) => {
    if (kaynak && kaynak !== kk) return;
    tumYaratiklar().filter(y => y.kaynak === kk && (!k || ksKucuk(y.ad + ' ' + (y.en || '')).includes(k)))
      .sort((a, b) => KD_SAYI(a.kd) - KD_SAYI(b.kd) || a.ad.localeCompare(b.ad, 'tr'))
      .forEach(y => out.push({ ad: y.ad, bilgi: `${y.en && ksKucuk(y.en).includes(k) && !ksKucuk(y.ad).includes(k) ? y.en + ' · ' : ''}zorluk ${y.kd}, ${y.xp} TP`, grup }));
  });
  return out.slice(0, 80);
}
function ksOneriKutusu(g) {
  let d = g.parentElement.querySelector(':scope > .k-oneri');
  if (!d) { d = document.createElement('div'); d.className = 'k-oneri'; d.hidden = true; g.after(d); }
  if (!g.parentElement.classList.contains('k-secici')) { const s = document.createElement('span'); s.className = 'k-secici'; g.before(s); s.append(g, d); }
  return d;
}
function ksSecili(g) { return g.id === 'k-ara' || g.id === 'y-ara' ? undefined : g.dataset.ksSecili; }
function ksAc(g) {
  g = g || KS.kutu; if (!g) return; KS.kutu = g; const d = ksOneriKutusu(g);
  const q = g.value === ksSecili(g) ? '' : g.value; KS.L = ksListe(q, g); KS.i = Math.min(KS.i, Math.max(0, KS.L.length - 1));
  const vurgu = t => { const k = ksKucuk(q.trim()); const i = k ? ksKucuk(t).indexOf(k) : -1; return i < 0 ? esc(t) : esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + k.length)) + '</mark>' + esc(t.slice(i + k.length)); };
  let grup = '';
  d.innerHTML = KS.L.length ? KS.L.map((x, i) => { const gb = x.grup !== grup ? `<div class="k-oneri-grup">${esc(grup = x.grup)}</div>` : ''; return `${gb}<div class="k-oneri-s${i === KS.i ? ' aktif' : ''}" data-ks="${i}"><b>${vurgu(x.ad)}</b><small>${esc(x.bilgi)}</small></div>`; }).join('')
    : (g.id === 'm-ad' ? '<div class="k-oneri-bos">Listede yok; bu adla serbest canavar/NPC eklenir.</div>' : '<div class="k-oneri-bos">Sonuç yok</div>');
  d.hidden = false;
  const a = d.querySelector('.aktif'); if (a) a.scrollIntoView({ block: 'nearest' });
}
function ksKapat(g) { g = g || KS.kutu; const d = g && g.parentElement.querySelector(':scope > .k-oneri'); if (d) d.hidden = true; }
function ksSec(i) {
  const x = KS.L[i], g = KS.kutu; if (!x || !g) return false;
  if (g.id === 'y-ara') { ksKapat(g); dm.secYaratik = x.ad; dm.yaratikAra = ''; g.blur(); ciz(); const a = document.querySelector('#y-liste .y-satir.aktif'); if (a) a.scrollIntoView({ block: 'center' }); return true; }
  if (g.id === 'k-ara') { const L = dm.karsilasma.liste, v = L.find(z => z.yad === x.ad); if (v) v.adet = Math.min(30, v.adet + 1); else L.push({ yad: x.ad, adet: 1 }); dm.karsilasma.otoNot = ''; ksKapat(g); g.value = ''; KS.i = 0; ciz(); return true; }
  g.value = x.ad;
  {
    g.dataset.ksSecili = x.ad; const y = yaratikBul(x.ad);
    if (y) {
      const set = (id, v) => { const e = document.getElementById(id); if (e) e.value = v; };
      set('m-bonus', yIni(y)); set('m-hp', y.hp); set('m-zs', y.zs);
    }
  }
  ksKapat(g); return true;
}
document.addEventListener('focusin', e => { const g = e.target; if (g && KS_KUTU[g.id]) { if (g.value && g.id !== 'y-ara') g.select(); KS.i = 0; ksAc(g); } });
document.addEventListener('focusout', e => { const g = e.target; if (g && KS_KUTU[g.id]) setTimeout(() => ksKapat(g), 120); });
document.addEventListener('input', e => { const g = e.target; if (g && KS_KUTU[g.id]) { if (g.id === 'm-ad') delete g.dataset.ksSecili; KS.i = 0; ksAc(g); } });
document.addEventListener('mousedown', e => {
  const r = e.target.closest && e.target.closest('[data-ks]'); if (!r) return;
  e.preventDefault(); ksSec(+r.dataset.ks);
});
document.addEventListener('keydown', e => {
  const g = e.target; if (!g || !KS_KUTU[g.id]) return; KS.kutu = g;
  const d = g.parentElement.querySelector(':scope > .k-oneri'); const acik = d && !d.hidden;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!acik) { ksAc(g); return; } KS.i = Math.max(0, Math.min(KS.L.length - 1, KS.i + (e.key === 'ArrowDown' ? 1 : -1))); ksAc(g); return; }
  if (e.key === 'Escape') { ksKapat(g); return; }
  if (e.key === 'Enter') {
    e.preventDefault();
    if (g.id === 'k-ara' && !g.value.trim() && !KS.i) return; // boş kutuda Enter ilk yaratığı eklemesin
    if (acik && KS.L.length && g.value !== ksSecili(g)) { ksSec(KS.i); return; }
    ksKapat(g); if (g.id === 'y-ara') { if (KS.L.length) ksSec(KS.i); return; }
    if (g.id === 'k-ara') return;
    const b = document.querySelector('[data-eylem="canavarEkle"]'); if (b) b.click();
  }
});
{ const _cizK = ciz; ciz = function () {
  const a = document.activeElement; const odak = a && KS_KUTU[a.id] ? a.id : null;
  const r = _cizK.apply(this, arguments);
  const ya = document.getElementById('y-ara'); if (ya) { ya.setAttribute('autocomplete', 'off'); ya.placeholder = '🔍 Ara ve seç (ör. kurt, goblin, wolf)'; ksOneriKutusu(ya); }
  const m = document.getElementById('m-ad'); if (m) { m.setAttribute('autocomplete', 'off'); m.placeholder = '🔍 Ad yaz ya da yaratık ara (ör. gob)'; ksOneriKutusu(m); }
  if (odak) { const g = document.getElementById(odak); if (g) { g.focus(); ksKapat(g); } }
  return r;
}; }

/* 0 CP = Bilinçsiz (oyunzar.js bilincsizEsitle); 0 CP'deyken kritik isabet iki ölüm kurtarması başarısızlığı sayılır */
{ const _kDurumB = kDurum; kDurum = function (k) { const o = _kDurumB.apply(this, arguments); return bilincsizEsitle(o); }; }
let HASAR_KRITIK_ZAMAN = 0;
{ const _hasarAtB = hasarAt; hasarAt = function (ifade, kritik) { HASAR_KRITIK_ZAMAN = kritik ? Date.now() : 0; return _hasarAtB.apply(this, arguments); }; }
{ const _hpDegistirB = hpDegistir; hpDegistir = function (k, miktar, tur) {
  const o = k.ch.oyun = k.ch.oyun || {}; const once = mevcutHP(k, hesaplaK(k)); const fOnce = o.olumF || 0;
  const r = _hpDegistirB.apply(this, arguments);
  if (tur === 'hasar' && once === 0 && miktar > 0 && HASAR_KRITIK_ZAMAN && Date.now() - HASAR_KRITIK_ZAMAN < 3000 && (o.olumF || 0) > fOnce) o.olumF = Math.min(3, (o.olumF || 0) + 1);
  if (tur === 'hasar' && once === 0 && miktar > 0) kayitEkle({ kim: k.ch.ad, ne: (o.olumF || 0) >= 3 ? '☠ 0 CP\'deyken hasar aldı — öldü (3 başarısızlık)' : `0 CP'deyken hasar aldı: ölüm kurtarması başarısızlığı (${o.olumF || 0}/3)`, detay: '', toplam: '☠' });
  HASAR_KRITIK_ZAMAN = 0; bilincsizEsitle(o);
  return r;
}; }
