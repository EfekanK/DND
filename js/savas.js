/* ================= SAVAŞ GÖRÜNÜMÜ =================
   Oyun sayfasında (önizleme) geniş ekranlar için oyun tarzı düzen:
   ortada karakter sayfası, altta eylem çubuğu, sağda zar kaydı.
   Eylem çubuğundaki düğmeler sayfadaki düğmelerin veri özelliklerini (data-r-*, data-buyu-yap,
   data-yk, data-eko, data-sarf) aynen taşır; tıklayınca mevcut zar/otomasyon kodu çalışır. */
const SV = { anahtar: 'dnd_savas', bekle: 0 };

function svAcik() { return document.body.classList.contains('savas'); }
function svOzellikKopya(el) {
  return [...el.attributes].filter(a => a.name.startsWith('data-')).map(a => ` ${a.name}="${esc(a.value)}"`).join('');
}
function svSaldirilar(sayfa) {
  return [...sayfa.querySelectorAll('tr.zarli[data-r-ad][data-r-hasar]')]
    .filter(tr => !/: /.test(tr.dataset.rAd))
    .map(tr => {
      const td = tr.querySelectorAll('td');
      const isabet = td[1] ? td[1].textContent.trim() : '', hasar = td[2] ? td[2].textContent.trim() : '';
      const ikon = tr.dataset.rSald === 'ranged' ? '🏹' : tr.dataset.rSald === 'melee' ? '⚔' : '✨';
      return `<button type="button" class="sv-d"${svOzellikKopya(tr)} title="${esc(tr.dataset.rAd + ' · isabet ' + isabet + ' · ' + hasar + (td[3] ? ' · ' + td[3].textContent.trim() : ''))}"><span class="sv-ikon">${ikon}</span><span class="sv-ad">${esc(tr.dataset.rAd)}</span><small>${esc(isabet)} · ${esc(hasar)}</small></button>`;
    });
}
function svBuyuler(sayfa) {
  const gruplar = {};
  const gorulen = new Set();
  sayfa.querySelectorAll('[data-buyu-yap]').forEach(b => {
    const ad = b.dataset.buyuYap; if (gorulen.has(ad)) return;
    const li = b.closest('li'); const n = li && li.querySelector('.s-nokta');
    if (n && !n.classList.contains('dolu')) return; // hazırlanmamış
    gorulen.add(ad);
    const bb = (typeof BUYU_BUL !== 'undefined' && BUYU_BUL[ad]) || {};
    const sv = bb.seviye || 1;
    (gruplar[sv] = gruplar[sv] || []).push(`<button type="button" class="sv-d sv-buyu${b.classList.contains('kons') ? ' aktif' : ''}" data-buyu-yap="${esc(ad)}" title="${esc(ad + ' · ' + sv + '. seviye' + (bb.kons ? ' · konsantrasyon' : '') + ' · tıkla: yuva seç ve yap')}"><span class="sv-ikon">✨</span><span class="sv-ad">${esc(ad)}</span><small>${sv}. sv${bb.kons ? ' · K' : ''}</small></button>`);
  });
  return gruplar;
}
function svYuvalar(c, s) {
  if (typeof ozYuvalar !== 'function') return '';
  const L = ozYuvalar(c.ch, s, 1);
  return L.map(y => `<span class="sv-yuva" title="${esc(y.ad)}: ${y.max - y.kul}/${y.max} kaldı"><b>${esc(/Pakt/.test(y.ad) ? 'P' : /Arkanum/.test(y.ad) ? 'A' : String(y.seviye))}</b>${Array.from({ length: y.max }, (_, i) => `<i class="${i < y.max - y.kul ? 'dolu' : ''}"></i>`).join('')}</span>`).join('');
}
function svSinif() {
  if (typeof ykPanelHTML !== 'function') return '';
  const t = document.createElement('template'); t.innerHTML = ykPanelHTML();
  const d = t.content.querySelector('.zp-durumlar'); if (!d) return '';
  d.querySelectorAll('.zp-yk-bos').forEach(x => x.remove());
  return d.innerHTML;
}
function svEsyalar(sayfa) {
  return [...sayfa.querySelectorAll('[data-sarf]')].map(b => {
    const ad = ((b.closest('li') || {}).querySelector ? b.closest('li').querySelector('.s-esya-ad') : null);
    const yazi = ad ? ad.textContent.trim() : 'Eşya';
    return `<button type="button" class="sv-d"${svOzellikKopya(b)} title="${esc(yazi + ' · ' + (b.title || 'kullan'))}"><span class="sv-ikon">${/İç/.test(b.textContent) ? '🧪' : '🎒'}</span><span class="sv-ad">${esc(yazi)}</span></button>`;
  });
}
const SV_EYLEM = [
  ['kacin', '🛡', 'Kaçın', 'Kaçınma (Dodge): sıradaki turuna kadar sana yapılan saldırılar dezavantajlı (görebildiğin saldıranlar), ÇEV kurtarmalarında avantaj'],
  ['geri', '↩', 'Geri çekil', 'Geri Çekilme (Disengage): bu tur hareketin fırsat saldırısına yol açmaz'],
  ['yardim', '🤝', 'Yardım', 'Yardım (Help): bir müttefikin sıradaki kontrolüne ya da 5 ft içindeki bir hedefe ilk saldırısına avantaj'],
  ['saklan', '👁', 'Saklan', 'Saklanma (Hide): Gizlilik kontrolü atılır'],
];
function svEylemTik(id) {
  const c = typeof tpBaglam === 'function' && tpBaglam(); if (!c) return;
  const E = SV_EYLEM.find(x => x[0] === id); if (!E) return;
  if (typeof ekoIzin === 'function' && !ekoIzin(c, 'e', E[2])) { ozPanel(); return; }
  const g = { ad: `${E[1]} ${E[2]}`, toplam: E[1], detay: esc(E[3].split(': ').slice(1).join(': ')) };
  if (id === 'saklan') {
    const s = hesapla(c.ch); const b = (s.beceri && s.beceri.stealth && s.beceri.stealth.bonus) || 0;
    const d = ozD20(b, OZ.mod, 'kontrol'); g.toplam = d.toplam; g.detay = esc(d.detay) + ' · Gizlilik (DM, görenlerin Pasif Algısıyla karşılaştırır)';
    g.sinif = d.nat === 20 ? 'nat20' : d.nat === 1 ? 'nat1' : '';
  }
  if (typeof ekoHarca === 'function') ekoHarca(c, 'e', E[2]);
  ozEkle(g);
  if (c.kayit) c.kayit(g.ad, g);
}

function svCiz() {
  SV.bekle = 0;
  let bar = document.getElementById('savas-bar');
  if (!svAcik() || !document.body.classList.contains('onizleme')) { if (bar) bar.innerHTML = ''; return; }
  const c = typeof tpBaglam === 'function' && tpBaglam(); const sayfa = document.getElementById('sayfa');
  if (!c || !sayfa) return;
  if (!bar) { bar = document.createElement('div'); bar.id = 'savas-bar'; document.body.appendChild(bar); }
  const s = hesapla(c.ch);
  const o = c.ch.oyun || {};
  const hpMax = s.hp || 0; const hp = o.hp === '' || o.hp == null ? hpMax : +o.hp;
  const grup = (baslik, icerik, ek = '') => icerik ? `<section class="sv-grup"><div class="sv-baslik">${baslik}${ek}</div><div class="sv-dugmeler">${icerik}</div></section>` : '';
  const sald = svSaldirilar(sayfa).join('');
  const eylem = SV_EYLEM.map(([id, ikon, ad, t]) => `<button type="button" class="sv-d" data-sv-eylem="${id}" title="${esc(t)}"><span class="sv-ikon">${ikon}</span><span class="sv-ad">${esc(ad)}</span></button>`).join('');
  const bg = svBuyuler(sayfa);
  const buyu = Object.keys(bg).sort((a, b) => a - b).map(sv => bg[sv].join('')).join('');
  const sinif = svSinif();
  const esya = svEsyalar(sayfa).join('');
  const kaydir = bar.querySelector('.sv-gruplar'); const sx = kaydir ? kaydir.scrollLeft : 0;
  bar.innerHTML = `<div class="sv-ust">
      <div class="sv-kim"><b>${esc(c.ch.ad || 'Karakter')}</b><span class="sv-cp${hp <= hpMax / 4 ? ' kritik' : hp <= hpMax / 2 ? ' yarim' : ''}" title="Can puanı"><i style="width:${hpMax ? Math.max(0, Math.min(100, hp / hpMax * 100)) : 0}%"></i><span>CP ${hp}/${hpMax}${+o.gecici ? ` +${+o.gecici}` : ''}</span></span><small>ZS ${s.zs ?? s.ac ?? '?'} · Hız ${s.hiz || 0} ft</small></div>
      ${typeof ekoPanelHTML === 'function' ? ekoPanelHTML() : ''}
    </div>
    <div class="sv-gruplar">
      ${grup('⚔ Saldırılar', sald)}
      ${grup('🎯 Eylemler', eylem)}
      ${grup('✨ Büyüler', buyu, `<span class="sv-yuvalar">${svYuvalar(c, s)}</span>`)}
      ${grup('⚡ Sınıf', sinif)}
      ${grup('🎒 Eşyalar', esya)}
    </div>`;
  const yeni = bar.querySelector('.sv-gruplar'); if (yeni) yeni.scrollLeft = sx;
  document.documentElement.style.setProperty('--sv-bar-h', bar.offsetHeight + 'px');
}
function svPlanla() { if (!svAcik() || SV.bekle) return; SV.bekle = requestAnimationFrame(svCiz); }
function svAyarla(acik) {
  document.body.classList.toggle('savas', acik);
  try { localStorage.setItem(SV.anahtar, acik ? '1' : '0'); } catch (e) { /* yok */ }
  const d = document.getElementById('savas-dugme'); if (d) { d.textContent = acik ? '📄 Sayfa görünümü' : '⚔ Savaş görünümü'; d.classList.toggle('ana', !acik); }
  if (acik) svCiz(); else { const b = document.getElementById('savas-bar'); if (b) b.innerHTML = ''; }
}

{ const _op = ozPanel; ozPanel = function () { const p = _op.apply(this, arguments); svPlanla(); return p; }; }

document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-sv-eylem]'); if (!t) return;
  e.stopPropagation(); svEylemTik(t.dataset.svEylem);
}, true);
// eylem çubuğunda fare tekerleği yatay kaydırır
document.addEventListener('wheel', e => {
  const g = e.target.closest && e.target.closest('#savas-bar .sv-gruplar');
  if (!g || g.scrollWidth <= g.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  e.preventDefault(); g.scrollLeft += e.deltaY;
}, { passive: false });
window.addEventListener('resize', () => { if (svAcik()) { const b = document.getElementById('savas-bar'); if (b) document.documentElement.style.setProperty('--sv-bar-h', b.offsetHeight + 'px'); } });

(function svKur() {
  const arac = document.getElementById('onizleme-araclar'); if (!arac) return;
  const d = document.createElement('button');
  d.type = 'button'; d.className = 'dugme'; d.id = 'savas-dugme';
  d.title = 'Geniş ekranda oyun düzeni: altta eylem çubuğu, sağda zar kaydı';
  d.addEventListener('click', () => svAyarla(!svAcik()));
  arac.insertBefore(d, arac.children[1] || null);
  let acik = false; try { acik = localStorage.getItem(SV.anahtar) === '1'; } catch (e) { /* yok */ }
  svAyarla(acik);
})();
