/* =====================================================================
   1) 📍 haritada işaret etme   2) ✉ DM ile oyuncu arasında gizli mesaj
   3) 👑 efsanevi eylem / direnç sayacı ve in eylemi   4) 🏁 savaş sonu
   5) 👥 aynı türe tek inisiyatif   6) 🧭 yolculuk ve rastgele karşılaşma
   7) 🎲 oyuncunun kendi zar düğmeleri
   DM ve oyuncu sayfası ortak; ekler6.js'ten sonra yüklenir.
   ===================================================================== */
'use strict';
/* modalAc yalnızca DM sayfasında var */
function e7Modal(html) { document.getElementById('modal-icerik').innerHTML = html; document.getElementById('modal').hidden = false; }

/* ======================= 1) haritada işaret etme ======================= */
const ISR = { son: 0, renk: ['#e53935', '#1e88e5', '#2db84b', '#f5a623', '#8e5bd6', '#e91e8c', '#00acc1', '#c0ca33'] };
function isrRenk(ad) { let h = 0; for (const c of String(ad || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return ISR.renk[h % ISR.renk.length]; }
function isrKok() { const k = E5_DM ? HR.dmKok : HR.oyKok; return k && k.isConnected && k.offsetParent && k._d ? k : null; }
/* x, y kare birimi (ondalıklı) */
function isrGoster(x, y, ad, renk) {
  const k = isrKok(); if (!k) return false; const s = k.querySelector('.hr-sahne'), d = k._d; const h = Math.max(10, +d.hucre || 50);
  const el = document.createElement('div'); el.className = 'hr-isr'; const z = (k._g && k._g.z) || 1; const b = Math.max(h * 1.3, 46 / z);
  el.style.cssText = `left:${(+d.ox || 0) + x * h}px;top:${(+d.oy || 0) + y * h}px;--ib:${b}px;--ir:${e5Renk(renk, '#f5a623')};--iz:${1 / z}`;
  el.innerHTML = `<i></i><i></i><b></b><small>${esc(ad)}</small>`; s.appendChild(el); setTimeout(() => el.remove(), 4200); return true;
}
function isrGonder(x, y) {
  x = Math.round(x * 100) / 100; y = Math.round(y * 100) / 100;
  const acik = typeof ES !== 'undefined' && ES.durum === 'acik';
  if (E5_DM) {
    isrGoster(x, y, 'DM', '#f5a623'); if (!acik || hrDm().paylas === false) return;
    if (shYayinda()) { esBildirimGoster('📍 Oyuncular başka bir haritayı görüyor; işaretiniz onlara gitmedi.'); return; }
    ES.baglantilar.forEach(b => { if (b.esId) esGonder(b.conn, { t: 'isaret', x, y, ad: 'DM', renk: '#f5a623' }); });
  } else { const ad = ch.ad || 'Oyuncu'; isrGoster(x, y, ad, isrRenk(ad)); if (acik) esGonder(ES.conn, { t: 'isaret', x, y }); }
}
/* boş yere ya da taşıyamadığınız bir jetona basılı tutunca işaret bırakılır */
document.addEventListener('pointerdown', e => {
  const k = e.target.closest && e.target.closest('.hr-alan'); if (ISR.iptal) ISR.iptal(); if (!k) return; k._isrOldu = false;
  if (e.button !== 0 || !k._g || !k._d || !k._sec || k._mod || (HR.sablon && HR.sablon.kok === k) || (k._sec.boya && k._sec.boya())) return;
  if (e.target.closest('button, input, select, textarea, label, .hr-zoom, .hx-panel, .hx-arac, .es-ini-yan') || k.matches('.ign-koy, .iz-boya')) return;
  const jt = e.target.closest('.hr-jeton'); if (jt) { const j = k._d.jetonlar[+jt.dataset.i]; if (j && k._sec.tasinabilir && k._sec.tasinabilir(j)) return; }
  const x0 = e.clientX, y0 = e.clientY; const ev = { clientX: x0, clientY: y0 };
  const bit = () => { clearTimeout(z); window.removeEventListener('pointermove', oyn, true); window.removeEventListener('pointerup', bit, true); window.removeEventListener('pointercancel', bit, true); ISR.iptal = null; };
  const oyn = m => { if (Math.hypot(m.clientX - x0, m.clientY - y0) > 7) bit(); };
  const z = setTimeout(() => {
    bit(); const [px, py] = hrSahneNokta(k, ev); const d = k._d, h = Math.max(10, +d.hucre || 50); k._isrOldu = true; ISR.son = Date.now();
    isrGonder((px - (+d.ox || 0)) / h, (py - (+d.oy || 0)) / h); if (navigator.vibrate) try { navigator.vibrate(20); } catch (er) { /* yok */ }
  }, 550);
  window.addEventListener('pointermove', oyn, true); window.addEventListener('pointerup', bit, true); window.addEventListener('pointercancel', bit, true); ISR.iptal = bit;
}, true);
document.addEventListener('contextmenu', e => { if (Date.now() - ISR.son < 1500 && e.target.closest && e.target.closest('.hr-alan')) e.preventDefault(); }, true);

/* ======================= 2) gizli mesaj ======================= */
const OZM = { kim: '', EN: 500 };
const ozmTemiz = m => String(m == null ? '' : m).replace(/\s+$/g, '').slice(0, OZM.EN);
const ozmSaat = () => new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
function ozmKutu(id) { dm.ozm = dm.ozm || {}; return dm.ozm[id] = dm.ozm[id] || { L: [], yeni: 0 }; }
function ozmEkle(T, x) { T.L.push(x); if (T.L.length > 100) T.L.splice(0, T.L.length - 100); }
function ozmBagli(id) { return [...ES.baglantilar.values()].find(b => b.esId === id && b.conn && b.conn.open); }
/* b: 1 = DM yazdı */
function ozmListeHTML(L) {
  return L.length ? L.map(x => `<li class="${!!x.b === E5_DM ? 'ben' : 'o'}"><div>${esc(x.m).replace(/\n/g, '<br>')}</div><small>${esc(x.z || '')}${x.y && E5_DM ? ' · bağlanınca iletilecek' : ''}</small></li>`).join('')
    : `<li class="bos">${E5_DM ? 'Henüz mesaj yok. Yazdıklarınızı yalnızca bu oyuncu görür.' : 'Henüz mesaj yok. Yazdıklarını yalnızca DM görür.'}</li>`;
}
function ozmCiz() {
  const y = document.getElementById('ozm-metin'); const m = document.getElementById('modal'); const yazi = y && !m.hidden ? y.value : '';
  let L = [], bas = '';
  if (E5_DM) {
    const K = dm.karakterler.filter(k => k.ch && k.ch.esId);
    if (!K.length) { e7Modal('<h3>✉ Gizli mesaj</h3><p class="bilgi">Mesajlaşmak için oyuncuların en az bir kez çevrimiçi oturuma katılmış olması gerekir.</p>'); return; }
    if (!K.some(k => k.ch.esId === OZM.kim)) OZM.kim = (K.find(k => ozmKutu(k.ch.esId).yeni) || K[0]).ch.esId;
    const T = ozmKutu(OZM.kim); T.yeni = 0; L = T.L;
    bas = `<div class="ozm-kisi">${K.map(k => { const n = ozmKutu(k.ch.esId).yeni; return `<button type="button" class="dugme kucuk${k.ch.esId === OZM.kim ? ' ana' : ''}" data-ozm-kim="${esc(k.ch.esId)}">${ozmBagli(k.ch.esId) ? '🟢' : '⚪'} ${esc(k.ch.ad || 'Adsız')}${n ? ` <b class="ozm-n">${n}</b>` : ''}</button>`; }).join('')}</div>`;
    dmKaydet();
  } else { const T = ES.ozm = ES.ozm || { L: [], yeni: 0 }; T.yeni = 0; L = T.L; }
  e7Modal(`<div class="ozm"><h3>✉ ${E5_DM ? 'Gizli mesaj' : 'DM ile gizli mesaj'}</h3>${bas}<ul class="ozm-l">${ozmListeHTML(L)}</ul>
    <div class="ozm-yaz"><textarea id="ozm-metin" rows="2" maxlength="${OZM.EN}" placeholder="${E5_DM ? 'ör. Yalnızca sen, duvarın arkasından gelen fısıltıyı duydun…' : 'ör. Kimse bakmazken anahtarı cebime atıyorum.'}" aria-label="Mesaj"></textarea><button type="button" class="dugme ana" data-ozm="gonder">Gönder</button></div></div>`);
  const u = document.querySelector('.ozm-l'); u.scrollTop = u.scrollHeight; const t = document.getElementById('ozm-metin'); t.value = yazi; if (innerWidth > 700) t.focus(); ozmRozet();
}
const ozmAcik = () => !document.getElementById('modal').hidden && !!document.querySelector('#modal .ozm');
function ozmRozet() { if (E5_DM) kayitCiz(); else esOyuncuSerit(); }
function ozmGonder() {
  const t = document.getElementById('ozm-metin'); const m = ozmTemiz(t && t.value); if (!m.trim()) return;
  if (E5_DM) {
    const b = ozmBagli(OZM.kim); const x = { b: 1, m, z: ozmSaat() }; if (!b) x.y = 1; ozmEkle(ozmKutu(OZM.kim), x); if (b) esGonder(b.conn, { t: 'ozel', m, z: x.z }); dmKaydet();
  } else {
    if (ES.durum !== 'acik' || !ES.conn) { alert('Mesaj gönderilemedi: oturum bağlantısı yok.'); return; }
    const x = { b: 0, m, z: ozmSaat() }; ozmEkle(ES.ozm = ES.ozm || { L: [], yeni: 0 }, x); esGonder(ES.conn, { t: 'ozel', m });
  }
  t.value = ''; ozmCiz();
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-ozm],[data-ozm-kim]'); if (!b) return;
  if (b.dataset.ozmKim) { OZM.kim = b.dataset.ozmKim; const t = document.getElementById('ozm-metin'); if (t && ozmAcik()) t.value = ''; ozmCiz(); return; }
  if (b.dataset.ozm === 'ac') { if (E5_DM) OZM.kim = ''; ozmCiz(); } else if (b.dataset.ozm === 'gonder') ozmGonder();
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.id === 'ozm-metin') { e.preventDefault(); ozmGonder(); } });

if (E5_DM) {
  const _dm7 = esDmMesaj;
  esDmMesaj = function (conn, m) {
    if (m && (m.t === 'isaret' || m.t === 'ozel')) {
      const b = ES.baglantilar.get(conn.peer); if (conn._kuralRed || !b || !b.esId) return; const k = esDmKarakter(b.esId); if (!k) return; const ad = k.ch.ad || 'Oyuncu'; const simdi = Date.now();
      if (m.t === 'isaret') {
        const x = +m.x, y = +m.y; if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 2000 || Math.abs(y) > 2000 || simdi - (b.isrSon || 0) < 300) return; b.isrSon = simdi;
        if (shYayinda() || !isrGoster(x, y, ad, isrRenk(ad))) esBildirimGoster(`📍 ${ad} haritada bir yeri işaret etti`);
        ES.baglantilar.forEach(o => { if (o.conn !== conn && o.esId) esGonder(o.conn, { t: 'isaret', x, y, ad, renk: isrRenk(ad) }); }); return;
      }
      const t = ozmTemiz(m.m); if (!t.trim() || simdi - (b.ozmSon || 0) < 150) return; b.ozmSon = simdi;
      const T = ozmKutu(b.esId); ozmEkle(T, { b: 0, m: t, z: ozmSaat() }); T.yeni++; dmKaydet();
      if (ozmAcik()) ozmCiz(); else ozmRozet();
      if (!(ozmAcik() && OZM.kim === b.esId)) esBildirimGoster(`✉ ${ad}: ${t.slice(0, 160)}`); return;
    }
    const r = _dm7.apply(this, arguments);
    if (m && m.t === 'katil') { const b = ES.baglantilar.get(conn.peer); if (b && b.esId && !conn._kuralRed) { const T = ozmKutu(b.esId); const yeni = T.L.filter(x => x.y).length; T.L.forEach(x => { delete x.y; }); esGonder(conn, { t: 'ozelGecmis', L: T.L.slice(-100), yeni }); dmKaydet(); if (ozmAcik()) ozmCiz(); } }
    return r;
  };
  const _kc7 = kayitCiz;
  kayitCiz = function () {
    const r = _kc7.apply(this, arguments); const g = document.querySelector('#zar-kaydi .gz-d'); const n = Object.values(dm.ozm || {}).reduce((t, x) => t + (x.yeni || 0), 0);
    if (g) g.insertAdjacentHTML('afterend', `<button type="button" class="gz-d ozm-d${n ? ' yeni' : ''}" data-ozm="ac" title="Bir oyuncuya yalnızca onun göreceği mesaj yazın">✉ Gizli mesaj${n ? ` <b class="ozm-n">${n}</b>` : ''}</button>`); return r;
  };
} else {
  const _om7 = esOyuncuMesaj;
  esOyuncuMesaj = function (m) {
    if (m && m.t === 'isaret') { const ad = String(m.ad || 'DM').slice(0, 60); if (Number.isFinite(+m.x) && Number.isFinite(+m.y) && !isrGoster(+m.x, +m.y, ad, m.renk)) esBildirimGoster(`📍 ${ad} haritada bir yeri işaret etti`); return; }
    if (m && m.t === 'ozel') { const t = ozmTemiz(m.m); if (!t.trim()) return; const T = ES.ozm = ES.ozm || { L: [], yeni: 0 }; ozmEkle(T, { b: 1, m: t, z: String(m.z || '').slice(0, 8) }); if (ozmAcik()) ozmCiz(); else { T.yeni++; ozmRozet(); esBildirimGoster('✉ DM yalnızca sana yazdı: ' + t.slice(0, 160)); } return; }
    if (m && m.t === 'ozelGecmis') { const n = Math.max(0, Math.min(100, +m.yeni || 0)); ES.ozm = { L: (Array.isArray(m.L) ? m.L : []).slice(-100).map(x => ({ b: x && x.b ? 1 : 0, m: ozmTemiz(x && x.m), z: String((x && x.z) || '').slice(0, 8) })), yeni: n }; if (ozmAcik()) ozmCiz(); else ozmRozet(); if (n) esBildirimGoster(`✉ Sen yokken DM'den ${n} gizli mesaj geldi`); return; }
    return _om7.apply(this, arguments);
  };
  const _os7 = esOyuncuSerit;
  esOyuncuSerit = function () {
    const r = _os7.apply(this, arguments); const s = document.getElementById('es-serit'); const b = s && ES.durum === 'acik' && s.querySelector('[data-es="masa"]'); const n = (ES.ozm || {}).yeni || 0;
    if (b) b.insertAdjacentHTML('beforebegin', `<button type="button" class="dugme kucuk${n ? ' ana' : ''}" data-ozm="ac" title="Yalnızca DM'in göreceği mesaj yaz">✉ DM'e yaz${n ? ` (${n} yeni)` : ''}</button>`); return r;
  };
}

/* ======================= 3) efsanevi eylemler, direnç ve in ======================= */
function efsBilgi(x) {
  const y = x && !x.kid && x.yad && yaratikBul(x.yad); if (!y) return null; let e = 0, d = 0, metin = '';
  (y.ozellikler || []).forEach(o => { let m = /Efsanevi Eylem\S*\s*\(\s*(\d+)/i.exec(o[0]); if (m) { e = +m[1]; metin = o[1]; } m = /Efsanevi Diren\S*\s*\([^)\d]*(\d+)/i.exec(o[0]); if (m) d = +m[1]; });
  if (!e && !d) return null; const in24 = x.inde && dm24() ? 1 : 0; if (e) e += in24; if (d) d += in24;
  return { e, d, metin, ek: Math.max(0, e - (x.efsE || 0)), dk: Math.max(0, d - (x.efsD || 0)) };
}
const efsNokta = (n, k) => `<span class="efs-n" aria-label="${k}/${n} kaldı">${'●'.repeat(k)}${'○'.repeat(Math.max(0, n - k))}</span>`;
/* 2014: in eylemi inisiyatif 20'de (eşitlikte sonra) */
function efsInSirasi() {
  const I = dm.ini; if (dm24() || !I.liste.some(x => x.inde && x.hp !== 0)) return false; const i = I.liste.findIndex(x => (+x.deger || 0) < 20); return i >= 0 ? i === I.sira : I.sira === 0 && I.tur > 1;
}
function efsHTML() {
  const L = dm.ini.liste.map((x, i) => [x, i, x.hp === 0 ? null : efsBilgi(x)]).filter(z => z[2]); if (!L.length) return '';
  return `<div class="efs">${efsInSirasi() ? '<div class="efs-in">🏰 <b>İn eylemi zamanı</b> (inisiyatif 20): ini olan yaratık şimdi bir in eylemi yapabilir.</div>' : ''}${L.map(([x, i, B]) => `<div class="efs-s"><b>👑 ${esc(x.ad)}</b>
      ${B.e ? `<span title="${esc(B.metin)}">Efsanevi eylem ${efsNokta(B.e, B.ek)} <button type="button" class="dugme kucuk" data-efs="e" data-i="${i}"${B.ek ? '' : ' disabled'} title="Başka bir yaratığın turu bitince bir eylem harca">Harca</button></span>` : ''}
      ${B.d ? `<span>Direnç ${efsNokta(B.d, B.dk)} <button type="button" class="dugme kucuk" data-efs="d" data-i="${i}"${B.dk ? '' : ' disabled'} title="Başarısız kurtarmayı başarılı say">Harca</button></span><label title="Başarısız kurtarma atınca direnç kendiliğinden harcanır ve kurtarma başarılı sayılır"><input type="checkbox" data-efs-c="efsOto" data-i="${i}"${x.efsOto ? ' checked' : ''}> kendiliğinden</label>` : ''}
      <label title="${dm24() ? 'İnindeyken bir efsanevi eylem ve bir direnç fazladan' : 'İnisiyatif 20\'de in eylemi hatırlatılır'}"><input type="checkbox" data-efs-c="inde" data-i="${i}"${x.inde ? ' checked' : ''}> ininde</label>
      <button type="button" class="dugme kucuk" data-efs="geri" data-i="${i}" title="Sayaçları doldur">↺</button>
      ${B.metin ? `<details${x.efsAc ? ' open' : ''}><summary data-efs-ozet="${i}">Seçenekler</summary><p>${esc(B.metin)}</p></details>` : ''}</div>`).join('')}</div>`;
}
if (E5_DM) {
  const _sp8 = siradakiPanel; siradakiPanel = function () { return efsHTML() + _sp8.apply(this, arguments); };
  document.addEventListener('click', e => {
    const o = e.target.closest && e.target.closest('[data-efs-ozet]'); if (o) { const x = dm.ini.liste[+o.dataset.efsOzet]; if (x) x.efsAc = !o.parentNode.open; return; }
    const b = e.target.closest && e.target.closest('[data-efs]'); if (!b) return; const x = dm.ini.liste[+b.dataset.i]; const B = efsBilgi(x); if (!B) return;
    if (b.dataset.efs === 'geri') { delete x.efsE; delete x.efsD; }
    else if (b.dataset.efs === 'e' && B.ek) { x.efsE = (x.efsE || 0) + 1; kayitEkle({ kim: x.ad, ne: '👑 Efsanevi eylem kullandı', detay: `kalan ${B.ek - 1}/${B.e}`, toplam: '👑', dmOzel: true }); }
    else if (b.dataset.efs === 'd' && B.dk) { x.efsD = (x.efsD || 0) + 1; kayitEkle({ kim: x.ad, ne: '👑 Efsanevi direnç kullandı', detay: `kalan ${B.dk - 1}/${B.d}`, toplam: '👑', dmOzel: true }); }
    dmKaydet(); ciz();
  });
  document.addEventListener('change', e => { const t = e.target; if (!t.dataset || !t.dataset.efsC) return; const x = dm.ini.liste[+t.dataset.i]; if (!x) return; if (t.checked) x[t.dataset.efsC] = true; else delete x[t.dataset.efsC]; dmKaydet(); ciz(); });
  /* efsanevi eylemler yaratığın kendi turunun başında yenilenir */
  const _ii7 = iniIlerle; iniIlerle = function () { const r = _ii7.apply(this, arguments); const x = dm.ini.liste[dm.ini.sira]; if (x && x.efsE) delete x.efsE; return r; };
  const _ck7 = canavarKurtarma;
  canavarKurtarma = function (ie) {
    const r = _ck7.apply(this, arguments); if (!r || r.basari) return r; const B = efsBilgi(ie); if (!B || !B.dk) return r;
    if (ie.efsOto) { ie.efsD = (ie.efsD || 0) + 1; r.basari = true; r.detay = `${r.detay || ''} · 👑 efsanevi direnç`; kayitEkle({ kim: ie.ad, ne: '👑 Efsanevi direnç kendiliğinden kullanıldı', detay: `kalan ${B.dk - 1}/${B.d}`, toplam: '👑', dmOzel: true }); }
    return r;
  };
}

/* ======================= 4) savaş sonu ======================= */
const SVS = { L: [], verildi: false, tip: 'bireysel' };
function svsToplam() { return SVS.L.reduce((t, z) => t + (z.say ? z.xp : 0), 0); }
function svsTpYazi() { const n = dm.karakterler.length, t = svsToplam(); return n ? `toplam <b>${t} TP</b>, kişi başı <b>${Math.floor(t / n)} TP</b> (${n} oyuncu)` : `toplam <b>${t} TP</b> (panelde oyuncu yok)`; }
function svsBolum() {
  return `<h4>Tecrübe puanı</h4>${SVS.L.length ? `<p class="bilgi">Yenilenler işaretli. Kaçan ya da teslim olanı da sayabilirsiniz.</p><ul class="svs-l">${SVS.L.map((z, i) => `<li><label><input type="checkbox" data-svs-c="${i}"${z.say ? ' checked' : ''}> ${esc(z.ad)}</label><small>${z.olu ? 'yenildi' : 'ayakta'} · ${z.xp} TP</small></li>`).join('')}</ul><p id="svs-tp">${svsTpYazi()}</p>` : ''}
    <div class="svs-alt"><button type="button" class="dugme ana" data-svs="tp"${SVS.verildi || !dm.karakterler.length ? ' disabled' : ''}>${SVS.verildi ? '✓ TP verildi' : "⭐ TP'yi dağıt"}</button>
      <span><select data-svs-tip aria-label="Ganimet türü"><option value="bireysel"${SVS.tip === 'bireysel' ? ' selected' : ''}>Üstlerinden çıkan</option><option value="istif"${SVS.tip === 'istif' ? ' selected' : ''}>Hazine istifi</option></select> <button type="button" class="dugme" data-svs="ganimet">💰 Ganimet üret ve dağıt</button></span>
      ${dm.ini.liste.length ? '<button type="button" class="dugme" data-svs="kapat">🧹 Savaşı kapat</button>' : ''}</div>`;
}
if (E5_DM) {
  const _so7 = savasOzeti;
  savasOzeti = function () {
    const h = _so7.apply(this, arguments); if (!h) return h;
    SVS.L = dm.ini.liste.filter(x => !x.kid).map(x => { const y = x.yad && yaratikBul(x.yad); const olu = !!x.maxhp && (x.hp ?? x.maxhp) <= 0; return { ad: x.ad, xp: (y && +y.xp) || 0, kd: y ? KD_SAYI(String(y.kd)) : 0, tur: y ? String(y.tur) : '', olu, say: olu }; });
    SVS.verildi = !!dm.ini.tpVerildi; const i = h.indexOf('<h4>Tecrübe puanı</h4>'); return (i < 0 ? h : h.slice(0, i)) + `<div class="svs">${svsBolum()}</div>`;
  };
  const yaz = () => { const el = document.querySelector('#modal .svs'); if (el) el.innerHTML = svsBolum(); };
  document.addEventListener('change', e => { const t = e.target; if (!t.dataset) return; if (t.dataset.svsC !== undefined) { SVS.L[+t.dataset.svsC].say = t.checked; const p = document.getElementById('svs-tp'); if (p) p.innerHTML = svsTpYazi(); } else if (t.dataset.svsTip !== undefined) SVS.tip = t.value; });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-svs]'); if (!b) return; const a = b.dataset.svs;
    if (a === 'ac') { const h = savasOzeti(); if (h) e7Modal(h); else alert('İnisiyatif listesinde yaratık yok.'); return; }
    if (a === 'tp') {
      const t = svsToplam(); if (!t) { alert('TP verecek işaretli yaratık yok.'); return; } const n = dm.kayit[0];
      tpVer(t, 'bolustur', 'Savaş: ' + SVS.L.filter(z => z.say).map(z => z.ad).join(', ')); if (dm.kayit[0] === n) return;
      SVS.verildi = true; if (dm.ini.liste.length) dm.ini.tpVerildi = true; dmKaydet(); ciz(); yaz(); return;
    }
    if (a === 'ganimet') {
      const S = SVS.L.filter(z => z.say); if (!S.length) { alert('Ganimet için en az bir yaratığı işaretleyin.'); return; } const bant = kd => kd >= 17 ? 3 : kd >= 11 ? 2 : kd >= 5 ? 1 : 0; const para = {}; let esyalar = [];
      const topla = g => { Object.entries(g.para).forEach(([p, v]) => { para[p] = (para[p] || 0) + v; }); esyalar = esyalar.concat(g.esyalar.map(x => ({ ad: x.ad, katalog: x.katalog }))); };
      if (SVS.tip === 'istif') topla(ganimetUret(bant(Math.max(...S.map(z => z.kd))), 'istif'));
      else { const I = S.filter(z => !/(^|\s)(canavar|hayvan)$/.test(z.tur.split('(')[0].trim())); if (!I.length) { alert('İşaretli yaratıklar vahşi hayvan; üstlerinden ganimet çıkmaz. İsterseniz "Hazine istifi" seçin.'); return; } I.slice(0, 40).forEach(z => topla(ganimetUret(bant(z.kd), 'bireysel'))); }
      gnAc({ para, esyalar, kaynak: 'savaş ganimeti' }); return;
    }
    if (a === 'kapat') { if (!SVS.verildi && svsToplam() && dm.karakterler.length && !confirm('TP henüz dağıtılmadı. Savaş yine de kapatılsın mı?')) return; dm.ini = { liste: [], sira: 0, tur: 1, sureler: [] }; dm.karsSekme = ''; document.getElementById('modal').hidden = true; dmKaydet(); ciz(); }
  });

  /* ======================= 5) aynı türe tek inisiyatif ======================= */
  const giTur = x => x.kid || x.esId ? '' : x.yad || String(x.ad || '').replace(/\s+\d+$/, '');
  const _is7 = iniSirala;
  iniSirala = function () {
    if (!dm.tekIni) return _is7.apply(this, arguments); const G = new Map();
    dm.ini.liste.forEach(x => { const t = giTur(x); if (t) { if (!G.has(t)) G.set(t, []); G.get(t).push(x); } else delete x.gi; });
    /* elle değiştirilen değer gruba yayılır; yeni gelen grubun değerini alır */
    G.forEach(L => { const d = L.find(x => x.gi !== undefined && x.gi !== x.deger) || L.find(x => x.gi !== undefined) || L[0]; const v = d.deger; L.forEach(x => { x.deger = v; x.gi = v; }); });
    const no = x => +(/(\d+)$/.exec(x.ad) || [0, 0])[1];
    dm.ini.liste.sort((a, b) => b.deger - a.deger || (b.bonus || 0) - (a.bonus || 0) || giTur(a).localeCompare(giTur(b), 'tr') || (giTur(a) ? no(a) - no(b) : 0));
  };
  const giGrupla = ol => {
    const d = document.createElement('div'); d.innerHTML = ol; const L = dm.ini.liste, li = [...d.querySelectorAll('.masa-ini-s')]; if (li.length !== L.length) return ol;
    for (let i = 0; i < L.length;) {
      const t = giTur(L[i]); let j = i + 1; while (t && j < L.length && giTur(L[j]) === t) j++;
      if (j - i > 1) {
        const S = L.slice(i, j), sirada = dm.ini.sira >= i && dm.ini.sira < j; const ay = S.filter(x => x.hp !== 0).length;
        li[i].outerHTML = `<li class="masa-ini-s canavar gi${sirada ? ' sirada' : ''}"><span class="masa-ini-d">${esc(S[0].deger ?? '')}</span><span class="masa-ini-ad"><span>${sirada ? '▶ ' : ''}${esc(t)} ×${S.length}</span><span class="gi-u">${S.map((x, n) => { const v = 'm:' + x.ad, o = x.maxhp ? Math.max(0, Math.min(1, (x.hp ?? x.maxhp) / x.maxhp)) : 1; return `<button type="button" class="gi-c${dm.ini.sira === i + n ? ' simdi' : ''}${x.hp === 0 ? ' olu' : ''}${dm.ini.sonHedef === v ? ' hedef' : ''}" data-masa-hedef="${esc(v)}" style="--o:${Math.round(o * 100)}%" title="${esc(x.ad)}${x.maxhp ? ` · ${x.hp ?? x.maxhp}/${x.maxhp} CP` : ''} · tıkla: hedef olarak seç">${esc((/(\d+)$/.exec(x.ad) || [])[1] || x.ad.slice(0, 3))}</button>`; }).join('')}</span></span><small>${ay}/${S.length} ayakta${sirada && dm.ini.sira < j - 1 ? '<br><button type="button" class="dugme kucuk" data-gi="gec" title="Bu gruptan kalanların turunu geçip sıradakine ilerler">Grubu bitir ▶</button>' : ''}</small></li>`;
        for (let n = i + 1; n < j; n++) li[n].remove();
      }
      i = j;
    }
    return d.innerHTML;
  };
  const _mh7 = masaHTML;
  masaHTML = function () {
    let h = _mh7.apply(this, arguments); if (!dm.ini.liste.length) return h;
    if (dm.tekIni) h = h.replace(/<ol class="masa-ini">[\s\S]*?<\/ol>/, m => giGrupla(m));
    const son = dm.ini.liste.some(x => !x.kid) ? '<button type="button" class="dugme kucuk" data-svs="ac" title="Özet, TP dağıtma ve ganimet">🏁 Savaşı bitir</button> ' : '';
    return h.replace('<div class="masa-alt">', `<div class="masa-alt">${son}<label class="gi-sec" title="Aynı türden yaratıklar tek inisiyatifte, art arda oynar ve listede tek satır olur"><input type="checkbox" data-gi-c${dm.tekIni ? ' checked' : ''}> Aynı türe tek inisiyatif</label> `);
  };
  document.addEventListener('change', e => { if (!e.target.dataset || e.target.dataset.giC === undefined) return; dm.tekIni = e.target.checked; const s = dm.ini.liste[dm.ini.sira]; dm.ini.liste.forEach(x => { delete x.gi; }); iniSirala(); if (s) dm.ini.sira = Math.max(0, dm.ini.liste.indexOf(s)); dmKaydet(); ciz(); });
  document.addEventListener('click', e => { if (!e.target.closest || !e.target.closest('[data-gi="gec"]')) return; const t = giTur(dm.ini.liste[dm.ini.sira] || {}), tur = dm.ini.tur; for (let n = dm.ini.liste.length; n > 0; n--) { iniIlerle(); if (giTur(dm.ini.liste[dm.ini.sira] || {}) !== t || dm.ini.tur !== tur) break; } dmKaydet(); ciz(); });
}

/* ======================= 6) yolculuk ve rastgele karşılaşma ======================= */
const YOL_ARAZI = {
  yol: { ad: '🛤 Yol / yerleşim yakını', hava: ['acik', 'acik', 'bulut', 'yagmur', 'ruzgar'], y: ['Haydut', 'Haydut Reisi', 'Kabadayı', 'Tarikatçı', 'Goblin', 'Hobgoblin', 'Kurt', 'Ogre', 'Gazi Asker', 'Kurtadam', 'Şövalye', 'Suikastçı (Assassin)'],
    o: ['Tekerleği kırılmış bir tüccar arabası; sahibi yardım istiyor.', 'Yol kenarında yeni kazılmış, isimsiz bir mezar.', 'Devriye atan muhafızlar yolcuları sorguluyor.', 'Terk edilmiş bir kontrol noktası; masada yarım kalmış bir mektup var.', 'Gezgin bir ozan, varacağınız yerle ilgili bir söylenti anlatıyor.'] },
  ova: { ad: '🌾 Ova / çayır', hava: ['acik', 'acik', 'bulut', 'yagmur', 'ruzgar', 'firtina'], y: ['Kurt', 'Worg', 'Gnoll', 'Ork', 'Hobgoblin', 'Aslan', 'Yaban Domuzu', 'Ogre', 'Mantikor', 'Bulette', 'Grifon', 'Wyvern', 'Kimera'],
    o: ['Uzakta bir at sürüsü; aralarından biri eyerli.', 'Eski bir savaş alanı: paslı miğferler ve kırık mızraklar.', 'Tek başına duran ulu bir ağaç, gövdesinde kazılı işaretler.', 'Ufukta duman yükseliyor.', 'Göçebe bir aile ateşlerinin başına davet ediyor.'] },
  orman: { ad: '🌲 Orman', zor: true, hava: ['acik', 'bulut', 'yagmur', 'sis', 'firtina'], y: ['Kurt', 'Dev Kurt', 'Kara Ayı', 'Boz Ayı', 'Dev Örümcek', 'Goblin', 'Bugbear', 'Gnoll', 'Baykuşayı', 'Haydut', 'Kurtadam', 'Yeşil Cadı', 'Trol', 'Ağaç Adam (Treant)', 'Genç Yeşil Ejderha'],
    o: ['Mantarlardan kusursuz bir halka; içinde çimen büyümüyor.', 'Ağaç tepesinde boş bir gözcü yuvası.', 'Avcı kulübesi: ocak hâlâ ılık, içeride kimse yok.', 'Yaralı bir geyik; sırtındaki ok yerel yapım değil.', 'Yosun tutmuş bir sunak, üstünde taze meyveler.'] },
  dag: { ad: '⛰ Dağ / tepe', zor: true, hava: ['acik', 'bulut', 'ruzgar', 'ruzgar', 'kar', 'sis'], y: ['Ork', 'Kobold', 'Harpi', 'Ogre', 'Grifon', 'Mantikor', 'Çok Başlı Dev (Ettin)', 'Tepe Devi', 'Trol', 'Wyvern', 'Taş Devi', 'Kimera', 'Genç Kızıl Ejderha'],
    o: ['Yol heyelanla kapanmış: aşmak ya da dolanmak gerekiyor.', 'Kayaya oyulmuş küçük bir mezar odası, kapısı aralık.', 'Rüzgârın getirdiği çan sesi; kaynağı görünmüyor.', 'Terk edilmiş bir maden girişi.', 'Halat köprü duruyor ama tahtalarının yarısı eksik.'] },
  bataklik: { ad: '🐊 Bataklık', zor: true, hava: ['sis', 'sis', 'bulut', 'yagmur', 'yagmur'], y: ['Timsah', 'Dev Zehirli Yılan', 'Boğucu Yılan', 'Zombi', 'Gulyabani', 'Stirge', 'Dev Kırkayak', 'Yeşil Cadı', 'Trol', 'Hidra', 'Genç Kara Ejderha'],
    o: ['Suyun üstünde gezinen soluk ışıklar.', 'Yarı batmış bir kayık, içinde kilitli bir sandık.', 'Kazıklar üstünde bir kulübe; bacası tütüyor.', 'Zemin kayıyor: biri dizine kadar çamura battı.', 'Kurbağa sesleri bir anda kesiliyor.'] },
  col: { ad: '🏜 Çöl', zor: true, hava: ['acik', 'acik', 'acik', 'ruzgar', 'ruzgar'], y: ['Haydut', 'Gnoll', 'Aslan', 'Dev Zehirli Yılan', 'Dev Örümcek', 'Mumya', 'Harpi', 'Ogre', 'Mantikor', 'Medusa', 'Genç Mavi Ejderha'],
    o: ['Kumdan çıkan bir sütun başı; altında daha fazlası var.', 'Vaha göründü ama suyu acı kokuyor.', 'Bir kervanın eşyaları kuma saçılmış, iz yok.', 'Serap: ufukta bir kent beliriyor ve kayboluyor.', 'Kum fırtınası yaklaşıyor; sığınak aramak gerekiyor.'] },
  kar: { ad: '❄ Kar / tundra', zor: true, hava: ['kar', 'kar', 'bulut', 'tipi', 'acik'], y: ['Kurt', 'Dev Kurt', 'Boz Ayı', 'Ork', 'Baykuşayı', 'Ogre', 'Trol', 'Buz Devi', 'Yetişkin Beyaz Ejderha'],
    o: ['Kara saplanmış bir kızak, köpekleri kayıp.', 'Donmuş gölün altında bir siluet.', 'Buzdan yapılmış, yeni terk edilmiş bir sığınak.', 'Dev ayak izleri yolunuzu kesiyor.', 'Gökte dans eden ışıklar; biri onlara bakıp dalıyor.'] },
  kiyi: { ad: '🏖 Kıyı', hava: ['acik', 'bulut', 'ruzgar', 'yagmur', 'sis', 'firtina'], y: ['Haydut', 'Korsan', 'Korsan Kaptan', 'Harpi', 'Kabadayı', 'Zombi', 'Stirge', 'Ogre', 'Su Elementali', 'Fırtına Devi'],
    o: ['Kıyıya vurmuş bir sandık, üstünde bilinmeyen bir arma.', 'Karaya oturmuş gemi enkazı.', 'Sular çekilince görünen bir mağara ağzı.', 'Bir balıkçı ağında tuhaf bir şey bulmuş.', 'Sönük bir deniz feneri; bekçisi günlerdir görülmemiş.'] },
  yeralti: { ad: '🕳 Yeraltı', kapali: true, hava: [], y: ['Dev Örümcek', 'Dev Kırkayak', 'Dev Sıçan', 'Goblin', 'Kobold', 'İskelet', 'Gulyabani', 'Jelatin Küp', 'Pas Canavarı', 'Mimik', 'Basilisk', 'Minotor', 'Gargoyl', 'Trol', 'Behir'],
    o: ['Tünel üçe ayrılıyor; birinden sıcak hava geliyor.', 'Duvarda eski bir gezginin bıraktığı uyarı çizimleri.', 'Işıldayan mantarlarla kaplı geniş bir oyuk.', 'Yeraltı nehri: karşıya geçmek için bir yol bulmak gerek.', 'Uzaktan ritmik çekiç sesleri geliyor.'] },
};
const YOL_TEMPO = { yavas: ['Yavaş (gizlice ilerleyebilir)', 2], normal: ['Normal', 3], hizli: ['Hızlı (dikkat azalır)', 4] };
const YOL_SANS = { yok: ['Yok', 99], az: ['Az', 20], orta: ['Orta', 18], cok: ['Çok', 15] };
const yolRast = L => L[Math.floor(Math.random() * L.length)];
if (E5_DM) {
  Object.entries(YOL_ARAZI).forEach(([k, a]) => { OTO_TURLER['a_' + k] = [a.ad, a.y]; });
  const durum = () => Object.assign({ arazi: 'yol', tempo: 'normal', saat: 8, sans: 'orta', zor: false, hava: true, kayit: [] }, dm.yol || {});
  /* karşılaşma üretici DM'in hazırladığı listeye dokunmadan kullanılır */
  const karsilasmaUret = arazi => {
    const K = dm.karsilasma, once = Object.assign({}, K); K.otoTur = 'a_' + arazi; const r = Math.random(); K.otoZorluk = r < 0.4 ? 0 : r < 0.82 ? 1 : 2; K.liste = []; K.otoNot = '';
    otoKarsilasma(); const L = K.liste.map(x => ({ yad: x.yad, adet: x.adet })); ['liste', 'otoTur', 'otoZorluk', 'otoNot'].forEach(a => { if (once[a] === undefined) delete K[a]; else K[a] = once[a]; }); return L;
  };
  const olay = arazi => { if (Math.random() < 0.6) { const L = karsilasmaUret(arazi); if (L.length) return { t: 'k', L, m: L.map(x => `${x.adet}× ${x.yad}`).join(', ') }; } return { t: 'o', m: yolRast(YOL_ARAZI[arazi].o) }; };
  const sahneler = f => { const Y = shYayinda(); if (Y) f(Y.h); hxZamanDegis(f); };
  const ilerlet = (H, dk) => { const z = hvZaman(H.zaman), t = z.dk + dk; H.zaman = { gun: z.gun + Math.floor(t / 1440), dk: t % 1440 }; };
  const git = (Y, saat, devam) => {
    const A = YOL_ARAZI[Y.arazi], hiz = YOL_TEMPO[Y.tempo][1] * (Y.zor ? 0.5 : 1); let gecen = 0, dur = null, hava = null; Y.kayit = [];
    const z0 = hvZaman(hrDm().zaman); const an = s => { const t = z0.dk + s * 60; return `Gün ${z0.gun + Math.floor(t / 1440)}, ${hvSaat(t % 1440)}`; };
    while (gecen < saat && !dur) {
      const n = Math.min(4, saat - gecen); gecen += n;
      if (Y.hava && !A.kapali && Math.random() < 0.4) { const h = yolRast(A.hava); if (h !== (hava || hrDm().hava || 'acik')) { hava = h; Y.kayit.push({ z: an(gecen), t: 'h', m: `${HV_HAVA[h].ikon} Hava değişti: ${HV_HAVA[h].ad}. ${HV_HAVA[h].not}` }); } }
      if (zarAt(20) >= YOL_SANS[Y.sans][1]) { const o = olay(Y.arazi); o.z = an(gecen); Y.kayit.push(o); if (o.t === 'k') dur = o; }
    }
    const mil = Math.round(hiz * gecen * 10) / 10; Y.kalan = Math.max(0, saat - gecen); Y.ozet = `${gecen} saat, ${mil} mil (≈${Math.round(mil * 1.6)} km)`; Y.bitis = an(gecen);
    Y.yurunen = (devam ? +Y.yurunen || 0 : 0) + gecen; Y.uyari = Y.yurunen > 8 ? `Günde 8 saatten uzun yürüyüş: her ek saat için DAY kurtarması (KZ 10 + ek saat sayısı), başaramayan 1 yorgunluk alır.` : '';
    sahneler(H => { ilerlet(H, gecen * 60); if (hava) H.hava = hava; });
    kayitEkle({ kim: 'Grup', ne: '🧭 Yolculuk', detay: `${A.ad.replace(/^\S+\s/, '')} · ${Y.ozet} · ${Y.bitis}`, toplam: '🧭', oyuncu: true });
    if (dur) kayitEkle({ kim: 'DM', ne: '⚔ Yolda karşılaşma', detay: dur.m, toplam: '⚔', dmOzel: true });
  };
  const kutu = () => {
    const Y = durum(); const sec = (id, O, v) => `<select data-yol="${id}">${Object.entries(O).map(([k, a]) => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(a.ad || a[0])}</option>`).join('')}</select>`;
    return `<section class="ar-kutu yol-kutu"><h2>🧭 Yolculuk ve rastgele karşılaşma</h2>
      <div class="ar-satir"><label>Arazi ${sec('arazi', YOL_ARAZI, Y.arazi)}</label><label>Tempo ${sec('tempo', YOL_TEMPO, Y.tempo)}</label><label>Süre <input type="number" data-yol="saat" min="1" max="72" value="${Y.saat}"> saat</label><label>Karşılaşma ${sec('sans', YOL_SANS, Y.sans)}</label></div>
      <div class="ar-satir"><label><input type="checkbox" data-yol="zor"${Y.zor ? ' checked' : ''}> Zorlu arazi (yarı hız)</label><label><input type="checkbox" data-yol="hava"${Y.hava ? ' checked' : ''}> Hava değişebilsin</label></div>
      <div class="ar-satir"><button type="button" class="dugme ana" data-yol-is="git">🧭 Yola çık</button><button type="button" class="dugme" data-yol-is="olay">🎲 Şimdi bir olay at</button></div>
      ${Y.ozet || Y.kayit.length ? `<div class="ar-sonuc">${Y.ozet ? `<p><b>${esc(Y.ozet)}</b> · ${esc(Y.bitis || '')}</p>` : ''}${Y.kayit.length ? `<ul class="yol-l">${Y.kayit.map((o, i) => `<li class="yol-${o.t}">${o.z ? `<small>${esc(o.z)}</small> ` : ''}${o.t === 'k' ? `⚔ <b>Karşılaşma:</b> ${esc(o.m)} <button type="button" class="dugme kucuk ana" data-yol-is="al" data-i="${i}" title="Karşılaşma penceresine koyar; oradan savaşa eklersiniz">📋 Karşılaşmaya al</button>` : o.t === 'o' ? `❖ ${esc(o.m)}` : esc(o.m)}</li>`).join('')}</ul>` : '<p>Olaysız geçti.</p>'}
        ${Y.uyari ? `<p class="bilgi">⚠ ${esc(Y.uyari)}</p>` : ''}${Y.kalan ? `<button type="button" class="dugme" data-yol-is="devam">▶ Kalan ${Y.kalan} saate devam et</button> ` : ''}<button type="button" class="dugme kucuk" data-yol-is="gunluk">📜 Günlüğe ekle</button></div>` : ''}
      <p class="bilgi">Haritanın saati ve havası da ilerler. Her 4 saatte bir karşılaşma zarı atılır; savaş çıkarsa yolculuk orada durur. Olayları yalnızca siz görürsünüz.</p></section>`;
  };
  const _ah7 = araclarHTML; araclarHTML = function () { return _ah7.apply(this, arguments).replace('<section class="ar-kutu ar-gunluk">', kutu() + '<section class="ar-kutu ar-gunluk">'); };
  document.addEventListener('change', e => {
    const t = e.target; if (!t.dataset || !t.dataset.yol) return; const Y = dm.yol = durum(); const a = t.dataset.yol;
    if (t.type === 'checkbox') Y[a] = t.checked; else if (a === 'saat') Y.saat = e5Say(t.value, 1, 72, 8); else Y[a] = t.value;
    if (a === 'arazi') { Y.zor = !!YOL_ARAZI[Y.arazi].zor; ciz(); } dmKaydet();
  });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-yol-is]'); if (!b) return; const Y = dm.yol = durum(); const a = b.dataset.yolIs;
    if (a === 'git') git(Y, Math.round(Y.saat)); else if (a === 'devam') git(Y, Y.kalan, true);
    else if (a === 'olay') { Y.kayit = [olay(Y.arazi)]; Y.ozet = Y.bitis = Y.uyari = ''; Y.kalan = 0; }
    else if (a === 'gunluk') { gunlukEkle(`Yolculuk (${YOL_ARAZI[Y.arazi].ad.replace(/^\S+\s/, '')})${Y.ozet ? ': ' + Y.ozet : ''}\n` + Y.kayit.map(o => `${o.z ? o.z + ' — ' : ''}${o.t === 'k' ? 'Karşılaşma: ' : ''}${o.m}`).join('\n'), 'not'); }
    else if (a === 'al') {
      const o = Y.kayit[+b.dataset.i]; if (!o || !o.L) return; if (dm.karsilasma.liste.length && !confirm('Karşılaşma penceresindeki liste bununla değiştirilsin mi?')) return;
      dm.karsilasma.liste = o.L.map(x => ({ yad: x.yad, adet: x.adet })); dm.karsilasma.otoNot = ''; dm.karsSekme = 'hazirla'; dm.sekme = 'masa'; dm.masaPop = 'hazir';
    }
    dmKaydet(); ciz();
  });
}

/* ======================= 7) oyuncunun kendi zar düğmeleri ======================= */
const ZD_TUR = { saldiri: '⚔ Saldırı (d20 + isabet, sonra hasar)', kontrol: '🎯 Kontrol (d20 + bonus)', zar: '🎲 Yalnızca zar' };
/* "1d6+4 delici & 2d6 zehir" → parçalar; geçersizse null */
function zdZar(v) {
  const P = String(v || '').replace(/−/g, '-').split(/&|\n/).map(p => p.trim()).filter(Boolean); if (!P.length || P.length > 6) return null; const S = [];
  for (const p of P) { const m = /^(\d{0,2})d(\d{1,3})\s*(?:([+-])\s*(\d{1,3}))?\s*([a-zçğıöşüâ .'/-]{0,30})$/i.exec(p); if (!m || !+m[2] || m[1] === '0' || m[1] === '00') return null; S.push(`${m[1] || 1}d${m[2]}${m[3] ? m[3] + m[4] : ''}${m[5].trim() ? ' ' + m[5].trim() : ''}`); }
  return S.join(' & ');
}
if (!E5_DM && typeof ozSerbestHTML === 'function') {
  const cAl = () => OZ.baglam && OZ.baglam(); const liste = c => (Array.isArray(c.ch.zarDugme) ? c.ch.zarDugme : []).slice(0, 24);
  const _sh7 = ozSerbestHTML;
  ozSerbestHTML = function () {
    const h = _sh7.apply(this, arguments); const c = cAl(); if (!c) return h;
    return h + `<div class="zd">${liste(c).map((z, i) => { const b = e5Say(z.b, -20, 30, 0), t = ZD_TUR[z.t] ? z.t : 'zar', zr = zdZar(z.z) || ''; return `<button type="button" class="zp-chip" ${t === 'zar' ? `data-zd-at="${i}"` : `data-r="${b}" data-r-ad="${esc(z.ad)}" data-r-tur="${t}"${t === 'saldiri' ? ` data-r-sald="${z.m ? 'ranged' : 'melee'}"${zr ? ` data-r-hasar="${esc(zr)}"` : ''}` : ''}`} title="${esc(`${t === 'zar' ? '' : 'd20 ' + isaret(b)}${zr && t !== 'kontrol' ? (t === 'zar' ? '' : ' · ') + zr : ''}`)}">${{ saldiri: '⚔', kontrol: '🎯', zar: '🎲' }[t]} ${esc(z.ad)}</button>`; }).join('')}<button type="button" class="zp-chip zd-ek" data-zd="ac" title="Sık attığınız zarları düğme yapın">${liste(c).length ? '✎ Düzenle' : '＋ Kendi zar düğmem'}</button></div>`;
  };
  const pencere = d => {
    const c = cAl(); if (!c) return; const L = liste(c); const z = d != null ? L[d] : null;
    e7Modal(`<div class="zd-p"><h3>🎲 Kendi zar düğmelerim</h3><p class="modal-alt">Sık attığınız zarları kaydedin; zar panelinde tek tıkla atılır. Bu karaktere özeldir.</p>
      ${L.length ? `<ul class="zd-l">${L.map((x, i) => `<li><span><b>${esc(x.ad)}</b> <small>${esc((x.t === 'zar' ? '' : 'd20 ' + isaret(+x.b || 0) + ' ') + (x.t === 'kontrol' ? '' : x.z || ''))}</small></span><button type="button" class="dugme kucuk" data-zd="yukari" data-i="${i}"${i ? '' : ' disabled'} title="Yukarı taşı">↑</button><button type="button" class="dugme kucuk" data-zd="duzenle" data-i="${i}" title="Düzenle">✎</button><button type="button" class="dugme kucuk" data-zd="sil" data-i="${i}" title="Sil">🗑</button></li>`).join('')}</ul>` : ''}
      <h4>${z ? 'Düğmeyi düzenle' : 'Yeni düğme'}</h4><div class="zd-f"><label>Ad<input type="text" id="zd-ad" maxlength="40" placeholder="ör. Zehirli hançer" value="${esc(z ? z.ad : '')}"></label>
      <label>Tür<select id="zd-t">${Object.entries(ZD_TUR).map(([k, a]) => `<option value="${k}"${(z ? z.t : 'saldiri') === k ? ' selected' : ''}>${a}</option>`).join('')}</select></label>
      <label data-zd-b>d20 bonusu<input id="zd-b" type="number" min="-20" max="30" value="${z ? +z.b || 0 : 5}"></label>
      <label data-zd-z>Zar<input type="text" id="zd-z" maxlength="120" placeholder="1d4+3 delici & 1d6 zehir" value="${esc(z ? z.z || '' : '')}"><small>Birden çok zarı & ile ayırın.</small></label>
      <label class="zd-m" data-zd-m><input id="zd-m" type="checkbox"${z && z.m ? ' checked' : ''}> Menzilli saldırı</label></div>
      <p id="zd-hata" class="oz-uyari" hidden></p><button type="button" class="dugme ana" data-zd="kaydet"${z ? ` data-i="${d}"` : ''}>${z ? 'Değişikliği kaydet' : 'Düğmeyi ekle'}</button>${z ? ' <button type="button" class="dugme" data-zd="ac">Vazgeç</button>' : ''}</div>`); alan();
  };
  const alan = () => { const t = (document.getElementById('zd-t') || {}).value; const g = (s, v) => { const e = document.querySelector(`[${s}]`); if (e) e.hidden = !v; }; g('data-zd-b', t !== 'zar'); g('data-zd-z', t !== 'kontrol'); g('data-zd-m', t === 'saldiri'); };
  document.addEventListener('change', e => { if (e.target.id === 'zd-t') alan(); });
  document.addEventListener('click', e => {
    const at = e.target.closest && e.target.closest('[data-zd-at]');
    if (at) {
      const c = cAl(); const z = c && liste(c)[+at.dataset.zdAt]; const v = z && zdZar(z.z); if (!v) return;
      const r = ozHasarHesapla(c, v, '', false, false, 'x'); const g = { ad: '🎲 ' + z.ad, gid: 'g' + (++OZ.sayac), toplam: r.toplam, detay: r.detay.replace(/^Hasar: /, ''), sinif: '' };
      if (OZ.hedefler.length && !/^1d(20|100)([+-]|$)/.test(v)) { g.hedef = OZ.hedefler.slice(); g.hasar = r.toplam; g.parca = r.parca; g.ad += ' → ' + g.hedef.join(', '); }
      ozEkle(g); if (c.kayit) c.kayit(g.ad, g); return;
    }
    const b = e.target.closest && e.target.closest('[data-zd]'); if (!b) return; const c = cAl(); if (!c) return; const a = b.dataset.zd, i = b.dataset.i != null ? +b.dataset.i : null; const L = c.ch.zarDugme = liste(c);
    if (a === 'ac') { pencere(); return; } if (a === 'duzenle') { pencere(i); return; }
    if (a === 'sil') { if (!confirm(`"${L[i].ad}" düğmesi silinsin mi?`)) return; L.splice(i, 1); }
    else if (a === 'yukari') { const [x] = L.splice(i, 1); L.splice(i - 1, 0, x); }
    else if (a === 'kaydet') {
      const v = id => document.getElementById(id); const hata = m => { const p = v('zd-hata'); p.textContent = m; p.hidden = false; };
      const t = v('zd-t').value, ad = v('zd-ad').value.trim(), zr = t === 'kontrol' ? '' : zdZar(v('zd-z').value);
      if (!ad) return hata('Düğmeye bir ad verin.'); if (t !== 'kontrol' && !zr && (t === 'zar' || v('zd-z').value.trim())) return hata('Zarı 2d6+3 ya da 1d4+3 delici & 1d6 zehir biçiminde yazın.');
      if (i == null && L.length >= 24) return hata('En çok 24 düğme eklenebilir.');
      const x = { ad, t, b: e5Say(v('zd-b').value, -20, 30, 0), z: zr || '', m: t === 'saldiri' && v('zd-m').checked }; if (i == null) L.push(x); else L[i] = x;
    }
    c.kaydet(); ozPanel(); pencere();
  });
}
