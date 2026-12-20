/* ================= GÖRÜNÜM YARDIMCILARI =================
   Sınıfa göre portre rozeti, zar şekilleri (SVG) ve karakter oluşturucunun numaralı yan menüsü.
   Yalnızca görünüm; oyun verisine dokunmaz. */
const PORTRE_SINIF = {
  barbarian: ['🪓', '#8a2b1a'], bard: ['🎻', '#7a2f6b'], cleric: ['☀', '#9a7a1e'], druid: ['🌿', '#2f6b34'],
  fighter: ['⚔', '#6b3a1e'], monk: ['👊', '#2f5a6b'], paladin: ['🛡', '#8a6a1a'], ranger: ['🏹', '#3f5a24'],
  rogue: ['🗡', '#3a3a46'], sorcerer: ['🔥', '#9a3a12'], warlock: ['👁', '#4a2a6b'], wizard: ['🔮', '#2a3f7a'],
};
function portreHTML(ch, ek = '') {
  const s = PORTRE_SINIF[(ch && ch.sinif) || ''] || ['🎲', '#5a4329'];
  const harf = String((ch && ch.ad) || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toLocaleUpperCase('tr-TR');
  const g = ch && typeof grGecerli === 'function' && grGecerli(ch.gorsel) ? ch.gorsel : '';
  if (g) return `<span class="portre resimli${ek ? ' ' + ek : ''}" style="--portre-renk:${s[1]};background-image:url(${g})" title="${esc((ch && ch.ad) || '')}" aria-hidden="true"><span class="portre-harf">${s[0]}</span></span>`;
  return `<span class="portre${ek ? ' ' + ek : ''}" style="--portre-renk:${s[1]}" title="${esc((ch && ch.ad) || '')}" aria-hidden="true"><span class="portre-ikon">${s[0]}</span><span class="portre-harf">${esc(harf)}</span></span>`;
}

/* zar şekilleri: d4 üçgen, d6 kare, d8 eşkenar dörtgen, d10 uçurtma, d12 beşgen, d20 altıgen, d100 çift uçurtma */
function zarSekil(n) {
  const yol = {
    4: '<polygon points="24,4 44,42 4,42"/>',
    6: '<rect x="7" y="7" width="34" height="34" rx="5"/>',
    8: '<polygon points="24,3 45,24 24,45 3,24"/>',
    10: '<polygon points="24,3 44,20 24,45 4,20"/>',
    12: '<polygon points="24,3 45,18 37,43 11,43 3,18"/>',
    20: '<polygon points="24,2 44,13 44,35 24,46 4,35 4,13"/><polygon points="24,12 36,32 12,32" class="zs-ic"/>',
    100: '<polygon points="16,5 29,17 16,43 3,17"/><polygon points="32,5 45,17 32,43 19,17" class="zs-ic"/>',
  }[n] || '<circle cx="24" cy="24" r="20"/>';
  return `<svg class="zar-sekil" viewBox="0 0 48 48" aria-hidden="true">${yol}</svg>`;
}

/* karakter oluşturucu: soldaki numaralı adım menüsü (bölüm başlıklarından kurulur) */
function adimMenuKur() {
  const form = document.getElementById('form'); const duzen = document.querySelector('main.duzen');
  if (!form || !duzen) return;
  let nav = document.getElementById('adimlar');
  if (!nav) { nav = document.createElement('nav'); nav.id = 'adimlar'; nav.setAttribute('aria-label', 'Bölümler'); duzen.insertBefore(nav, duzen.firstChild); }
  const bolumler = [...form.querySelectorAll('.kart')].filter(k => k.querySelector('h2'));
  const imza = bolumler.map(k => k.querySelector('h2').textContent).join('|');
  if (nav.dataset.bolumler !== imza) {
    nav.dataset.bolumler = imza;
    nav.innerHTML = `<div class="adim-baslik">⚔ Karakter Oluştur</div><ol>${bolumler.map((k, i) => {
      const h = k.querySelector('h2'); const no = (h.querySelector('span') || {}).textContent || String(i + 1);
      const ad = h.textContent.replace(no, '').trim();
      if (!k.id) k.id = 'bolum-' + (i + 1);
      return `<li><a href="#${k.id}" data-adim="${k.id}"><span class="adim-no">${esc(no)}</span><span class="adim-ad">${esc(ad)}</span></a></li>`;
    }).join('')}</ol>`;
  }
  adimIsaretle();
}
function adimIsaretle() {
  const nav = document.getElementById('adimlar'); if (!nav) return;
  const L = [...nav.querySelectorAll('[data-adim]')]; let aktif = L[0];
  const sinir = 140;
  L.forEach(a => { const b = document.getElementById(a.dataset.adim); if (b && b.getBoundingClientRect().top - sinir <= 0) aktif = a; });
  L.forEach(a => a.classList.toggle('aktif', a === aktif));
}
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('#adimlar [data-adim]'); if (!a) return;
  e.preventDefault(); const b = document.getElementById(a.dataset.adim);
  if (b) { const y = b.getBoundingClientRect().top + window.scrollY - 80; window.scrollTo({ top: y, behavior: 'smooth' }); }
});
window.addEventListener('scroll', () => { if (!adimIsaretle.bekle) adimIsaretle.bekle = requestAnimationFrame(() => { adimIsaretle.bekle = 0; adimIsaretle(); }); }, { passive: true });
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('form'); if (!form) return;
  adimMenuKur();
  new MutationObserver(() => { clearTimeout(adimMenuKur.t); adimMenuKur.t = setTimeout(adimMenuKur, 50); }).observe(form, { childList: true, subtree: true });
});
