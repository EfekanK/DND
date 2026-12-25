/* Büyük veri deposu (IndexedDB): görseller ve harita resmi.
   localStorage yaklaşık 5 MB ile sınırlı; resimler burada çok daha geniş bir alanda durur.
   Eski verilerdeki 'dnd5e-gorseller-v1' ve 'dnd5e-harita-resim-v1' anahtarları ilk açılışta buraya taşınır.
   IndexedDB kullanılamazsa (ör. bazı gizli pencereler) eski localStorage davranışı sürer. */
'use strict';

const DP = { db: null, var: false, hazir: null, yazili: new Set() };
const DP_ESKI_GORSEL = 'dnd5e-gorseller-v1', DP_ESKI_HARITA = 'dnd5e-harita-resim-v1';
DP.hazir = new Promise(ok => {
  try {
    if (!window.indexedDB) { ok(false); return; }
    const r = indexedDB.open('dnd5e-depo', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('kv'); };
    r.onsuccess = () => { DP.db = r.result; DP.var = true; ok(true); };
    r.onerror = () => ok(false);
    r.onblocked = () => ok(false);
  } catch (e) { ok(false); }
});
function dpIslem(tur, f) {
  return new Promise((ok, red) => {
    try { const t = DP.db.transaction('kv', tur); const s = t.objectStore('kv'); const sonuc = f(s); t.oncomplete = () => ok(sonuc && 'result' in sonuc ? sonuc.result : undefined); t.onerror = () => red(t.error); t.onabort = () => red(t.error); }
    catch (e) { red(e); }
  });
}
function dpYaz(a, v) { return DP.var ? dpIslem('readwrite', s => s.put(v, a)) : Promise.resolve(); }
function dpSil(a) { return DP.var ? dpIslem('readwrite', s => s.delete(a)) : Promise.resolve(); }
function dpOku(a) { return DP.var ? dpIslem('readonly', s => s.get(a)) : Promise.resolve(undefined); }
function dpHepsi() {
  if (!DP.var) return Promise.resolve({});
  return new Promise((ok, red) => {
    const o = {}; const t = DP.db.transaction('kv', 'readonly'); const c = t.objectStore('kv').openCursor();
    c.onsuccess = () => { const k = c.result; if (k) { o[k.key] = k.value; k.continue(); } };
    t.oncomplete = () => ok(o); t.onerror = () => red(t.error);
  });
}
/* görseller: GR.depo bellekte durur, değişiklikler buraya yazılır */
function dpGorselEsitle(depo) {
  if (!DP.var) return Promise.resolve(false);
  const ekle = Object.keys(depo).filter(id => !DP.yazili.has(id));
  const sil = [...DP.yazili].filter(id => !depo[id]);
  if (!ekle.length && !sil.length) return Promise.resolve(true);
  /* liste hemen güncellenir: silinip ardından yeniden eklenen aynı resim atlanmasın */
  ekle.forEach(id => DP.yazili.add(id)); sil.forEach(id => DP.yazili.delete(id));
  return dpIslem('readwrite', s => { ekle.forEach(id => s.put(depo[id], 'g:' + id)); sil.forEach(id => s.delete('g:' + id)); })
    .then(() => true, e => { ekle.forEach(id => DP.yazili.delete(id)); sil.forEach(id => DP.yazili.add(id)); throw e; });
}
/* harita resmi (DM) */
function hrResimSakla(id, veri) {
  if (DP.var) { dpYaz('harita-resim', { id, veri }).catch(e => { console.error(e); alert('Harita resmi kaydedilemedi: ' + e.message); }); try { localStorage.removeItem(DP_ESKI_HARITA); } catch (e) { /* yok */ } return true; }
  localStorage.setItem(DP_ESKI_HARITA, JSON.stringify({ id, veri })); return true;
}
function hrResimSilDepo() { try { localStorage.removeItem(DP_ESKI_HARITA); } catch (e) { /* yok */ } dpSil('harita-resim').catch(() => {}); }

/* açılış: eski localStorage verisini taşı, depodakileri belleğe al */
DP.yuklendi = DP.hazir.then(async var_ => {
  if (!var_) return false;
  const eskiG = localStorage.getItem(DP_ESKI_GORSEL); const eskiH = localStorage.getItem(DP_ESKI_HARITA);
  try {
    if (eskiG) { const o = JSON.parse(eskiG) || {}; await dpIslem('readwrite', s => { Object.entries(o).forEach(([id, v]) => { if (typeof v === 'string') s.put(v, 'g:' + id); }); }); localStorage.removeItem(DP_ESKI_GORSEL); }
    if (eskiH) { const o = JSON.parse(eskiH); if (o && o.veri) await dpYaz('harita-resim', o); localStorage.removeItem(DP_ESKI_HARITA); }
  } catch (e) { console.error('Depo taşıma', e); }
  /* depo, kalan betiklerden (GR, HR) ve DM verisinden önce yanıt verebilir: hepsi yüklensin */
  if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', () => setTimeout(r, 0), { once: true }));
  if (typeof dm === 'undefined' || typeof GR === 'undefined') return true;
  const hepsi = await dpHepsi();
  Object.entries(hepsi).forEach(([k, v]) => { if (k.startsWith('g:') && typeof v === 'string') { const id = k.slice(2); DP.yazili.add(id); if (!GR.depo[id]) GR.depo[id] = v; } });
  const h = hepsi['harita-resim'];
  if (h && h.veri && typeof HR !== 'undefined' && (!HR.resim || HR.resimId !== h.id)) { HR.resim = h.veri; HR.resimId = h.id; }
  GR.hazir = true;
  try { if (typeof ciz === 'function') ciz(); } catch (e) { console.error(e); }
  return true;
}).catch(e => { console.error(e); if (typeof GR !== 'undefined') GR.hazir = true; return false; });

/* tam yedek: depodaki görseller ve harita resmi eski anahtar adlarıyla yedeğe girer (yedek biçimi değişmez) */
async function dpYedekVeri() {
  const o = {};
  if (!DP.var) return o;
  await DP.yuklendi;
  const hepsi = await dpHepsi(); const g = {};
  Object.entries(hepsi).forEach(([k, v]) => { if (k.startsWith('g:')) g[k.slice(2)] = v; });
  if (Object.keys(g).length) o[DP_ESKI_GORSEL] = JSON.stringify(g);
  if (hepsi['harita-resim']) o[DP_ESKI_HARITA] = JSON.stringify(hepsi['harita-resim']);
  return o;
}
/* yedekten geri yükleme: büyük anahtarları depoya yazar (öncekileri siler) */
async function dpYedektenYaz(veriler) {
  await DP.hazir;
  if (!DP.var) return false;
  await dpIslem('readwrite', s => {
    s.clear();
    try { const g = JSON.parse(veriler[DP_ESKI_GORSEL] || '{}') || {}; Object.entries(g).forEach(([id, v]) => { if (typeof v === 'string') s.put(v, 'g:' + id); }); } catch (e) { /* bozuk */ }
    try { const h = JSON.parse(veriler[DP_ESKI_HARITA] || 'null'); if (h && h.veri) s.put(h, 'harita-resim'); } catch (e) { /* bozuk */ }
  });
  return true;
}
