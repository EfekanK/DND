/* Karakter kütüphanesi (birden çok karakter) ve tüm verilerin tek dosyaya yedeklenmesi.
   index.html ve dm.html ortak kullanır. Veriler tarayıcının localStorage'ında durur. */
'use strict';

const KUTUPHANE_ANAHTAR = 'dnd5e-kutuphane-v1';
const ESKI_KARAKTER_ANAHTAR = 'dnd5e-karakter-v1';

/* { aktif: id, liste: [{ id, ch, guncel }] } */
function kutuphaneOku() {
  let k = null;
  try { k = JSON.parse(localStorage.getItem(KUTUPHANE_ANAHTAR) || 'null'); } catch (e) { k = null; }
  if (!k || !Array.isArray(k.liste)) {
    k = { aktif: null, liste: [] };
    try { // eski tek karakterlik kaydı taşı
      const eski = localStorage.getItem(ESKI_KARAKTER_ANAHTAR);
      if (eski) { const id = kutuphaneId(); k.liste.push({ id, ch: JSON.parse(eski), guncel: Date.now() }); k.aktif = id; }
    } catch (e) { /* yoksay */ }
  }
  return k;
}
function kutuphaneYaz(k) { try { localStorage.setItem(KUTUPHANE_ANAHTAR, JSON.stringify(k)); kayitDurum(true); return true; } catch (e) { kayitDurum(false); return false; } }

/* ---------- kayıt uyarısı ve yedek hatırlatması */
/* tarayıcı belleği dolunca kayıt sessizce kaybolmasın: sorun sürdükçe üstte uyarı durur */
function serit(id, metin, dugmeler) {
  let d = document.getElementById(id); if (d) return d;
  d = document.createElement('div'); d.id = id; d.className = 'kayit-serit'; d.setAttribute('role', 'status');
  const s = document.createElement('span'); s.textContent = metin; d.appendChild(s);
  dugmeler.forEach(([ad, f]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'dugme kucuk'; b.textContent = ad; b.addEventListener('click', f); d.appendChild(b); });
  document.body.appendChild(d); return d;
}
function kayitDurum(iyi) {
  const d = document.getElementById('kayit-uyari');
  if (iyi) { if (d) d.remove(); return; }
  if (!d && document.body) { const u = serit('kayit-uyari', '⚠ Son değişiklikler kaydedilemedi: tarayıcı belleği dolu. Sayfayı kapatmadan yedek alın, sonra kullanmadığınız karakter ya da kayıtları silin.', [['💾 Yedek al', () => tamYedekAl()]]); u.classList.add('hata'); }
}
/* tarayıcı yer açmak için verileri silmesin (Chrome sormadan karar verir; Firefox sorduğu için yalnızca yedek alınırken istenir) */
function kaliciIste(elle) { try { if (navigator.storage && navigator.storage.persist && (elle || !/firefox/i.test(navigator.userAgent))) navigator.storage.persist().catch(() => {}); } catch (e) { /* yok */ } }
const YEDEK_ZAMAN = 'dnd-yedek-zaman'; // { yedek, sor }: yedek dosyasına girmez
function yedekZaman(v) { try { const e = JSON.parse(localStorage.getItem(YEDEK_ZAMAN) || '{}') || {}; if (!v) return e; localStorage.setItem(YEDEK_ZAMAN, JSON.stringify(Object.assign(e, v))); } catch (e) { /* yok */ } return {}; }
function yedekHatirlat(gun, metin) {
  const G = 86400000, z = yedekZaman(), simdi = Date.now();
  if (!z.yedek && !z.sor) { yedekZaman({ sor: simdi + 3 * G }); return; } // ilk günlerde rahatsız etme
  if (simdi < (z.sor || 0) || simdi - (z.yedek || 0) < gun * G) return;
  const kapat = n => { yedekZaman({ sor: Date.now() + n * G }); const d = document.getElementById('yedek-hatirlat'); if (d) d.remove(); };
  serit('yedek-hatirlat', metin, [['💾 Yedek al', () => { kapat(1); tamYedekAl(); }], ['Sonra', () => kapat(7)]]);
}
function kutuphaneId() { return 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

/* ---------- tam yedek */
async function tamYedekAl() {
  const veriler = typeof dpYedekVeri === 'function' ? await dpYedekVeri().catch(() => ({})) : {};
  for (let i = 0; i < localStorage.length; i++) {
    const a = localStorage.key(i);
    if (a && a.startsWith('dnd5e-') && !(a in veriler)) veriler[a] = localStorage.getItem(a);
  }
  if (!veriler[KUTUPHANE_ANAHTAR]) veriler[KUTUPHANE_ANAHTAR] = JSON.stringify(kutuphaneOku());
  const k = JSON.parse(veriler[KUTUPHANE_ANAHTAR]);
  const yedek = { tur: 'dnd5e-tam-yedek', surum: 1, tarih: new Date().toISOString(), ozet: { karakter: (k.liste || []).length, dm: !!veriler['dnd5e-dm-v1'] }, veriler };
  const blob = new Blob([JSON.stringify(yedek, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'dnd_yedek_' + new Date().toISOString().slice(0, 10) + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  yedekZaman({ yedek: Date.now() }); kaliciIste(true);
}
function tamYedekMi(obj) { return obj && obj.tur === 'dnd5e-tam-yedek' && obj.veriler && typeof obj.veriler === 'object'; }
function tamYedekYukle(obj) {
  if (!tamYedekMi(obj)) { alert('Bu dosya bir tam yedek değil.'); return false; }
  const o = obj.ozet || {};
  if (!confirm(`Yedek (${(obj.tarih || '').slice(0, 10)}): ${o.karakter ?? '?'} karakter${o.dm ? ' + DM paneli verileri' : ''}.\nBu tarayıcıdaki mevcut karakterler ve DM verileri bu yedekle DEĞİŞTİRİLECEK. Devam edilsin mi?`)) return false;
  const buyuk = ['dnd5e-gorseller-v1', 'dnd5e-harita-resim-v1'];
  const depoVar = typeof DP !== 'undefined' && DP.var;
  Object.keys(localStorage).filter(a => a.startsWith('dnd5e-') && a !== 'dnd5e-zarmodu').forEach(a => localStorage.removeItem(a));
  try {
    Object.entries(obj.veriler).forEach(([a, v]) => { if (a.startsWith('dnd5e-') && typeof v === 'string' && !(depoVar && buyuk.includes(a))) localStorage.setItem(a, v); });
  } catch (e) { alert('Yedeğin bir kısmı tarayıcı belleğine sığmadı: ' + e.message); }
  if (depoVar) { dpYedektenYaz(obj.veriler).then(() => location.reload(), e => { alert('Görseller geri yüklenemedi: ' + e.message); location.reload(); }); return false; }
  return true;
}
/* Dosya seçtirip tam yedeği yükler; başarılıysa sayfayı yeniler */
function tamYedekDosyaSec() {
  const g = document.createElement('input');
  g.type = 'file'; g.accept = '.json,application/json';
  g.onchange = () => {
    const f = g.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      let obj; try { obj = JSON.parse(r.result); } catch (e) { alert('Dosya okunamadı: ' + e.message); return; }
      if (tamYedekYukle(obj)) location.reload();
    };
    r.readAsText(f);
  };
  g.click();
}
