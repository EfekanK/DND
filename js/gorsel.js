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
  if (typeof DP !== 'undefined' && DP.var) { dpGorselEsitle(GR.depo).catch(e => { console.error(e); alert('Görsel kaydedilemedi: ' + e.message); }); return true; }
  try { localStorage.setItem(GR_ANAHTAR, JSON.stringify(GR.depo)); return true; }
  catch (e) { alert('Görsel tarayıcı belleğine sığmadı. Bu oturumda görünür ama sayfa yenilenince kaybolabilir. Kullanmadığınız görselleri kaldırmayı deneyin.'); return false; }
}
/* sahne haritaları büyük olabilir: geniş depo (IndexedDB) varsa sınır yüksek */
function grHaritaGecerli(v) { return typeof v === 'string' && v.length < (typeof DP !== 'undefined' && DP.var ? 20000000 : 600000) && /^data:image\/(jpeg|png|webp);base64,/.test(v); }
function grEkle(v, harita) { if (!(harita ? grHaritaGecerli(v) : grGecerli(v))) return ''; const id = grId(v); GR.depo[id] = v; grKaydet(); return id; }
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
    inp.addEventListener('change', () => { const f = inp.files && inp.files[0]; inp.remove(); if (!f) { ok(null); return; } (kare ? grKirp(f, boyut) : grKucult(f, boyut, kare)).then(ok, () => { alert('Bu dosya resim olarak okunamadı.'); ok(null); }); });
    document.body.appendChild(inp); inp.click();
  });
}
/* jeton düzenleyici: yuvarlak önizleme; sürükleyerek kaydır, tekerlek / kaydırıcıyla yakınlaştır */
function grKirp(dosya, boyut) {
  return new Promise((ok, red) => {
    if (!dosya || !/^image\//.test(dosya.type)) { red(new Error('resim değil')); return; }
    const r = new FileReader(); r.onerror = () => red(r.error);
    r.onload = () => {
      const img = new Image(); img.onerror = () => red(new Error('okunamadı'));
      img.onload = () => {
        const S = 300; const taban = S / Math.min(img.width, img.height);
        const d = { z: 1, x: 0, y: 0 }; // x,y: görüntü merkezinin kayması (ekran px)
        const kutu = document.createElement('div'); kutu.className = 'gr-kirp';
        kutu.innerHTML = `<div class="gr-kirp-kutu" role="dialog" aria-label="Jeton görseli ayarla"><h3>🖼 Jeton görselini ayarla</h3>
          <p>Sürükleyerek kaydırın, fare tekerleği ya da kaydırıcıyla yakınlaştırın. Daire içindeki kısım jetonda görünür.</p>
          <div class="gr-kirp-alan"><canvas width="${S}" height="${S}"></canvas><div class="gr-kirp-maske"></div></div>
          <div class="gr-kirp-sat"><button type="button" class="dugme kucuk" data-k="-" title="Uzaklaştır">−</button><input type="range" min="1" max="5" step="0.01" value="1" aria-label="Yakınlaştırma"><button type="button" class="dugme kucuk" data-k="+" title="Yakınlaştır">+</button><button type="button" class="dugme kucuk" data-k="0" title="Ortala">⟲</button></div>
          <div class="gr-kirp-sat"><span class="gr-kirp-onizle"><canvas width="64" height="64"></canvas><small>Jeton</small></span><span class="gr-bosluk"></span><button type="button" class="dugme" data-k="iptal">İptal</button><button type="button" class="dugme ana" data-k="tamam">✔ Kaydet</button></div></div>`;
        document.body.appendChild(kutu);
        const cv = kutu.querySelector('.gr-kirp-alan canvas'); const g = cv.getContext('2d');
        const on = kutu.querySelector('.gr-kirp-onizle canvas'); const og = on.getContext('2d');
        const rng = kutu.querySelector('input[type=range]');
        const sinirla = () => { const o = taban * d.z; const mx = Math.max(0, (img.width * o - S) / 2), my = Math.max(0, (img.height * o - S) / 2); d.x = Math.max(-mx, Math.min(mx, d.x)); d.y = Math.max(-my, Math.min(my, d.y)); };
        const ciz_ = (hedef, n) => { const o = taban * d.z * n / S; const w = img.width * o, h = img.height * o; hedef.fillStyle = '#fff'; hedef.fillRect(0, 0, n, n); hedef.drawImage(img, n / 2 - w / 2 + d.x * n / S, n / 2 - h / 2 + d.y * n / S, w, h); };
        const yenile = () => { sinirla(); ciz_(g, S); og.save(); og.clearRect(0, 0, 64, 64); og.beginPath(); og.arc(32, 32, 32, 0, Math.PI * 2); og.clip(); ciz_(og, 64); og.restore(); rng.value = d.z; };
        const zoom = z => { const eski = d.z; d.z = Math.max(1, Math.min(5, z)); d.x *= d.z / eski; d.y *= d.z / eski; yenile(); };
        yenile();
        let bas = null;
        cv.addEventListener('pointerdown', e => { bas = { x: e.clientX, y: e.clientY, dx: d.x, dy: d.y }; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* yok */ } e.preventDefault(); });
        cv.addEventListener('pointermove', e => { if (!bas) return; const o = cv.getBoundingClientRect().width / S || 1; d.x = bas.dx + (e.clientX - bas.x) / o; d.y = bas.dy + (e.clientY - bas.y) / o; yenile(); });
        const birak = () => { bas = null; }; cv.addEventListener('pointerup', birak); cv.addEventListener('pointercancel', birak);
        cv.addEventListener('wheel', e => { e.preventDefault(); zoom(d.z * (e.deltaY < 0 ? 1.1 : 1 / 1.1)); }, { passive: false });
        rng.addEventListener('input', () => zoom(+rng.value));
        const bitir = v => { document.removeEventListener('keydown', tus, true); kutu.remove(); ok(v); };
        const tus = e => { if (e.key === 'Escape') { e.stopPropagation(); bitir(null); } else if (e.key === 'Enter') { e.preventDefault(); kutu.querySelector('[data-k=tamam]').click(); } };
        document.addEventListener('keydown', tus, true);
        kutu.addEventListener('click', e => {
          const b = e.target.closest('[data-k]'); if (!b) { if (e.target === kutu) bitir(null); return; }
          const k = b.dataset.k;
          if (k === '+') zoom(d.z * 1.2); else if (k === '-') zoom(d.z / 1.2); else if (k === '0') { d.z = 1; d.x = 0; d.y = 0; yenile(); }
          else if (k === 'iptal') bitir(null);
          else if (k === 'tamam') { const n = Math.min(boyut || 256, Math.round(Math.min(img.width, img.height) * d.z ** 0) ); const c = document.createElement('canvas'); c.width = c.height = Math.max(64, Math.min(boyut || 256, n)); ciz_(c.getContext('2d'), c.width); bitir(c.toDataURL('image/jpeg', 0.86)); }
        });
        setTimeout(() => kutu.querySelector('[data-k=tamam]').focus(), 0);
      };
      img.src = r.result;
    };
    r.readAsDataURL(dosya);
  });
}
/* oyuncu: eksik görseli DM'den iste */
function grIste(id) {
  if (!id || GR.depo[id] || typeof ES === 'undefined' || !ES.conn || ES.dmMi) return;
  const n = GR.istenen[id]; if (n && (Date.now() - n.z < 12000 || n.n >= 6)) return;
  GR.istenen[id] = { z: Date.now(), n: n ? n.n + 1 : 1 }; esGonder(ES.conn, { t: 'gorselIste', id });
  setTimeout(() => { if (!GR.depo[id] && typeof hrOyYenile === 'function') hrOyYenile(); }, 12200); // gelmediyse yeniden iste
}
/* DM: yaratık / oyuncu jeton görselleri { anahtar: görsel kimliği }. Bütün sahnelerde ortaktır; eskiden her haritanın
   içinde ayrı durduğu için yeni sahnede kayboluyordu, eski kayıtlar burada birleştirilir. */
function jgDepo() {
  const D = dm.jetonGorsel = dm.jetonGorsel || {};
  [dm.harita, ...(dm.sahneler || []).map(s => s && s.h)].forEach(h => { if (h && h.jetonGorsel) { Object.entries(h.jetonGorsel).forEach(([a, id]) => { if (!D[a]) D[a] = id; }); delete h.jetonGorsel; } });
  return D;
}
/* DM: kayıtlarda kullanılmayan görselleri sil */
function grTemizle() {
  if (typeof dm === 'undefined') return;
  if (typeof DP !== 'undefined' && DP.var && !GR.hazir) { DP.yuklendi.then(() => grTemizle()); return; }
  const kul = new Set();
  Object.values(jgDepo()).forEach(id => kul.add(id));
  (dm.sahneler || []).forEach(s => { if (s && s.g) kul.add(s.g); });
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
