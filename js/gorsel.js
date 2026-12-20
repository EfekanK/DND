/* Görseller: karakter portresi, NPC / yaratık / yer görselleri.
   Resimler küçültülüp JPEG veri adresi (data:) olarak saklanır. DM tarafındaki görseller ayrı bir anahtarda
   ('dnd5e-gorseller-v1') durur; kayıtlarda yalnızca kısa kimlikleri tutulur. Çevrimiçi oturumda oyuncu,
   eksik görseli kimliğiyle DM'den ister. */
'use strict';

const GR_ANAHTAR = 'dnd5e-gorseller-v1';
const GR = { depo: {}, kimlik: new Map(), istenen: {} };
if (typeof dm !== 'undefined') {
  try { const v = JSON.parse(localStorage.getItem(GR_ANAHTAR) || 'null'); if (v && typeof v === 'object') GR.depo = v; } catch (e) { /* yok */ }
}
function grGecerli(v) { return typeof v === 'string' && v.length < 600000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v); }
/* aynı resim her iki tarafta aynı kimliği alır */
function grId(v) {
  if (!v) return '';
  let id = GR.kimlik.get(v); if (id) return id;
  let h1 = 5381, h2 = 52711;
  for (let i = 0; i < v.length; i++) { const c = v.charCodeAt(i); h1 = (h1 * 33) ^ c; h2 = (h2 * 31) ^ c; h1 |= 0; h2 |= 0; }
  id = 'g' + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36) + v.length.toString(36);
  if (GR.kimlik.size > 300) GR.kimlik.clear();
  GR.kimlik.set(v, id); return id;
}
function grAl(id) { return (id && GR.depo[id]) || ''; }
function grKaydet() {
  if (typeof dm === 'undefined') return true;
  try { localStorage.setItem(GR_ANAHTAR, JSON.stringify(GR.depo)); return true; }
  catch (e) { alert('Görsel tarayıcı belleğine sığmadı. Bu oturumda görünür ama sayfa yenilenince kaybolabilir. Kullanmadığınız görselleri kaldırmayı deneyin.'); return false; }
}
function grEkle(v) { if (!grGecerli(v)) return ''; const id = grId(v); GR.depo[id] = v; grKaydet(); return id; }
/* dosyayı küçültür: kare=true ise ortadan kare kırpar (jeton/portre), değilse en uzun kenar <= boyut */
function grKucult(dosya, boyut, kare) {
  return new Promise((ok, red) => {
    if (!dosya || !/^image\//.test(dosya.type)) { red(new Error('resim değil')); return; }
    const r = new FileReader();
    r.onerror = () => red(r.error);
    r.onload = () => {
      const img = new Image();
      img.onerror = () => red(new Error('okunamadı'));
      img.onload = () => {
        const c = document.createElement('canvas'); const g = c.getContext('2d');
        if (kare) {
          const s = Math.min(img.width, img.height); c.width = c.height = Math.min(boyut, s);
          g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
          g.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, c.width, c.height);
        } else {
          const o = Math.min(1, boyut / Math.max(img.width, img.height)); c.width = Math.round(img.width * o); c.height = Math.round(img.height * o);
          g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        }
        ok(c.toDataURL('image/jpeg', 0.84));
      };
      img.src = r.result;
    };
    r.readAsDataURL(dosya);
  });
}
/* dosya seçtirir (kullanıcı tıklamasının içinden çağrılmalı) */
function grSec(boyut = 256, kare = true) {
  return new Promise(ok => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.hidden = true;
    inp.addEventListener('change', () => { const f = inp.files && inp.files[0]; inp.remove(); if (!f) { ok(null); return; } grKucult(f, boyut, kare).then(ok, () => { alert('Bu dosya resim olarak okunamadı.'); ok(null); }); });
    document.body.appendChild(inp); inp.click();
  });
}
/* oyuncu: eksik görseli DM'den iste */
function grIste(id) {
  if (!id || GR.depo[id] || typeof ES === 'undefined' || !ES.conn || ES.dmMi) return;
  if (GR.istenen[id] && Date.now() - GR.istenen[id] < 15000) return;
  GR.istenen[id] = Date.now(); esGonder(ES.conn, { t: 'gorselIste', id });
}
/* DM: kayıtlarda kullanılmayan görselleri sil */
function grTemizle() {
  if (typeof dm === 'undefined') return;
  const kul = new Set();
  const H = dm.harita || {};
  Object.values(H.jetonGorsel || {}).forEach(id => kul.add(id));
  (dm.defter || []).forEach(x => { if (x.gorsel) kul.add(x.gorsel); });
  let degisti = false;
  Object.keys(GR.depo).forEach(id => { if (!kul.has(id)) { delete GR.depo[id]; degisti = true; } });
  if (degisti) grKaydet();
}

/* ---------- karakter oluşturucu: portre alanı ---------- */
function gorselAlaniHTML() {
  const v = typeof ch !== 'undefined' && grGecerli(ch.gorsel) ? ch.gorsel : '';
  return `<div class="gr-alan">
    <div class="gr-kutu">${v ? `<img src="${v}" alt="Karakter görseli">` : '<span>🖼</span>'}</div>
    <div class="gr-bilgi"><b>Karakter görseli</b><small>Kare olarak kırpılır. Haritadaki jetonunuzda, DM panelinde ve Karakterlerim listesinde görünür.</small>
      <div><button type="button" class="dugme kucuk" data-gorsel-ch="sec">🖼 ${v ? 'Değiştir' : 'Görsel yükle'}</button>${v ? ' <button type="button" class="dugme kucuk" data-gorsel-ch="kaldir">Kaldır</button>' : ''}</div></div>
  </div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-gorsel-ch]'); if (!b || typeof ch === 'undefined' || typeof ciz !== 'function') return;
  if (b.dataset.gorselCh === 'kaldir') { if (confirm('Karakter görseli kaldırılsın mı?')) { delete ch.gorsel; ciz(); } return; }
  grSec(256, true).then(v => { if (v) { ch.gorsel = v; ciz(); } });
});
