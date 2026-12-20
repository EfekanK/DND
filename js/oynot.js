/* =====================================================================
   Oyuncu not defteri: oyuncunun kendi kampanya notları (bu tarayıcıda saklanır).
   "DM ile paylaş" işaretli notlar çevrimiçi oturumda DM'e gider; DM yalnızca okur.
   ===================================================================== */

const ON_ANAHTAR = 'dnd5e-oynot-v1';
const ON = { liste: [], sec: '', ara: '', filtre: '' };
const ON_ETIKET = { '': '📝 Not', kisi: '🧑 Kişi', yer: '🏰 Yer', gorev: '📜 Görev', ipucu: '🔎 İpucu', esya: '💎 Eşya' };
try { const v = JSON.parse(localStorage.getItem(ON_ANAHTAR) || '{}'); if (Array.isArray(v.liste)) ON.liste = v.liste; } catch (e) { /* yok */ }
function onKaydet() { try { localStorage.setItem(ON_ANAHTAR, JSON.stringify({ liste: ON.liste })); } catch (e) { alert('Not kaydedilemedi: tarayıcı depolama alanı dolu olabilir.'); } }
const onId = () => 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function onBul(id) { return ON.liste.find(x => x.id === id); }

/* ---------- oyuncu arayüzü */
function onListeHTML() {
  const ara = ON.ara.toLocaleLowerCase('tr-TR').trim();
  const L = ON.liste.filter(x => (!ON.filtre || (ON.filtre === 'paylas' ? x.paylas : (x.tur || '') === ON.filtre)) && (!ara || (x.baslik + ' ' + x.metin).toLocaleLowerCase('tr-TR').includes(ara)))
    .sort((a, b) => (b.sabit ? 1 : 0) - (a.sabit ? 1 : 0) || b.guncel - a.guncel);
  if (!L.length) return `<p class="es-not">${ON.liste.length ? 'Bu filtreye uyan not yok.' : 'Henüz not yok. "＋ Yeni not" ile başlayın: NPC adları, ipuçları, yapılacaklar…'}</p>`;
  return L.map(x => `<button type="button" class="on-kart${ON.sec === x.id ? ' secili' : ''}" data-on-ac="${x.id}">
      <span class="on-kb">${x.sabit ? '📌 ' : ''}${esc(x.baslik || 'Adsız not')}</span>
      <small>${ON_ETIKET[x.tur || ''].split(' ')[0]} ${new Date(x.guncel).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' })}${x.paylas ? ' · 👁 DM görüyor' : ''}</small>
      <span class="on-ozet">${esc((x.metin || '').slice(0, 90))}</span></button>`).join('');
}
function onDuzenHTML(x) {
  return `<div class="on-duzen">
    <div class="on-satir"><input type="text" data-on="baslik" value="${esc(x.baslik)}" placeholder="Başlık (ör. Muhtar Faruk)" maxlength="120">
      <select data-on="tur" aria-label="Tür">${Object.entries(ON_ETIKET).map(([k, v]) => `<option value="${k}"${(x.tur || '') === k ? ' selected' : ''}>${v}</option>`).join('')}</select></div>
    <textarea data-on="metin" rows="9" placeholder="Notunuz… (ne öğrendiniz, kimden duydunuz, ne yapacaksınız?)" maxlength="8000">${esc(x.metin)}</textarea>
    <div class="on-satir on-alt">
      <label title="İşaretlerseniz bu not çevrimiçi oturumda DM'e gider. DM okur, değiştiremez."><input type="checkbox" data-on="paylas"${x.paylas ? ' checked' : ''}> 👁 DM ile paylaş</label>
      <label><input type="checkbox" data-on="sabit"${x.sabit ? ' checked' : ''}> 📌 Üste sabitle</label>
      <button type="button" class="dugme kucuk tehlike" data-on-eylem="sil">🗑 Sil</button>
    </div></div>`;
}
function onHTML() {
  const x = onBul(ON.sec);
  const say = k => k === 'paylas' ? ON.liste.filter(y => y.paylas).length : ON.liste.filter(y => (y.tur || '') === k).length;
  const cip = (k, ad) => (!k || say(k)) ? `<button type="button" class="es-df-cip${ON.filtre === k ? ' secili' : ''}" data-on-f="${k}">${ad}${k ? ` <small>${say(k)}</small>` : ''}</button>` : '';
  return `<h3>📝 Notlarım</h3>
    <p class="es-not">Yalnızca bu tarayıcıda saklanır. "👁 DM ile paylaş" işaretli notlar çevrimiçi oturumda DM'e gider${ES.durum === 'acik' ? ' (şu an bağlısınız)' : ''}.</p>
    <div class="on-ust"><input type="search" data-on-ara value="${esc(ON.ara)}" placeholder="🔍 Notlarda ara…" aria-label="Notlarda ara"><button type="button" class="dugme kucuk ana" data-on-eylem="yeni">＋ Yeni not</button></div>
    ${ON.liste.length ? `<div class="es-df-cipler">${cip('', 'Hepsi')}${cip('paylas', '👁 Paylaşılan')}${Object.entries(ON_ETIKET).filter(([k]) => k).map(([k, v]) => cip(k, v)).join('')}</div>` : ''}
    <div class="on-govde${x ? ' acik' : ''}"><div class="on-liste">${onListeHTML()}</div>${x ? `<div class="on-sag"><button type="button" class="dugme kucuk on-geri" data-on-eylem="kapat">← Notlar</button>${onDuzenHTML(x)}</div>` : ''}</div>
    <div class="on-alt2"><button type="button" class="dugme kucuk" data-on-eylem="indir">⬇ .txt indir</button></div>`;
}
function onAc() {
  if (typeof esPanelAc !== 'function') return;
  esPanelAc(); ES.panelDefter = false; ES.panelNot = true;
  const p = document.getElementById('es-panel'); p.classList.add('on-panel'); p.querySelector('.es-ic').innerHTML = onHTML();
}
function onYenile(tam) {
  const p = document.getElementById('es-panel'); if (!p || p.hidden || !ES.panelNot) return;
  if (tam) { p.querySelector('.es-ic').innerHTML = onHTML(); return; }
  const l = p.querySelector('.on-liste'); if (l) l.innerHTML = onListeHTML();
}
/* paneli başka bir şey açınca not modundan çık */
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-es]'); if (b && b.dataset.es !== 'notlar') { ES.panelNot = false; const p = document.getElementById('es-panel'); if (p) p.classList.remove('on-panel'); } }, true);
document.addEventListener('click', e => {
  if (!e.target.closest) return;
  if (e.target.closest('[data-es="notlar"]')) { onAc(); return; }
  const a = e.target.closest('[data-on-ac]'); if (a) { ON.sec = a.dataset.onAc; onYenile(true); return; }
  const f = e.target.closest('[data-on-f]'); if (f) { ON.filtre = f.dataset.onF; onYenile(true); return; }
  const b = e.target.closest('[data-on-eylem]'); if (!b) return;
  const ey = b.dataset.onEylem;
  if (ey === 'yeni') { const x = { id: onId(), baslik: '', metin: '', tur: ON.filtre && ON.filtre !== 'paylas' ? ON.filtre : '', paylas: false, sabit: false, guncel: Date.now() }; ON.liste.unshift(x); ON.sec = x.id; onKaydet(); onYenile(true); const i = document.querySelector('[data-on="baslik"]'); if (i) i.focus(); return; }
  if (ey === 'kapat') { ON.sec = ''; onYenile(true); return; }
  if (ey === 'sil') { const x = onBul(ON.sec); if (!x || !confirm(`"${x.baslik || 'Adsız not'}" silinsin mi? Geri alınamaz.`)) return; ON.liste = ON.liste.filter(y => y !== x); ON.sec = ''; onKaydet(); onPaylasGonder(); onYenile(true); return; }
  if (ey === 'indir') {
    const metin = ON.liste.map(x => `## ${x.baslik || 'Adsız not'} (${ON_ETIKET[x.tur || '']}, ${new Date(x.guncel).toLocaleString('tr-TR')})\n${x.metin}\n`).join('\n');
    const u = document.createElement('a'); u.href = URL.createObjectURL(new Blob([metin], { type: 'text/plain;charset=utf-8' })); u.download = 'notlarim.txt'; u.click(); setTimeout(() => URL.revokeObjectURL(u.href), 1000);
  }
});
document.addEventListener('input', e => {
  const t = e.target; if (!t.matches) return;
  if (t.matches('[data-on-ara]')) { ON.ara = t.value; onYenile(false); return; }
  if (!t.matches('[data-on]')) return;
  const x = onBul(ON.sec); if (!x) return;
  const k = t.dataset.on; x[k] = t.type === 'checkbox' ? t.checked : t.value; x.guncel = Date.now();
  clearTimeout(onKaydet._z); onKaydet._z = setTimeout(() => { onKaydet(); onYenile(false); if (x.paylas || k === 'paylas') onPaylasGonder(); }, k === 'metin' || k === 'baslik' ? 500 : 0);
});
document.addEventListener('change', e => { const t = e.target; if (t.matches && t.matches('[data-on]')) t.dispatchEvent(new Event('input', { bubbles: true })); });

/* ---------- paylaşılan notları DM'e gönder */
function onPaylasGonder() {
  if (typeof ES === 'undefined' || ES.dmMi || ES.durum !== 'acik' || !ES.conn) return;
  const liste = ON.liste.filter(x => x.paylas).slice(0, 100).map(x => ({ id: x.id, baslik: String(x.baslik || '').slice(0, 120), metin: String(x.metin || '').slice(0, 8000), tur: x.tur || '', guncel: +x.guncel || 0 }));
  const j = JSON.stringify(liste); if (ES._onSon === j) return; ES._onSon = j;
  esGonder(ES.conn, { t: 'oyNot', liste });
}
if (typeof esArayuz === 'function') {
  const _ea = esArayuz;
  esArayuz = function () {
    const r = _ea.apply(this, arguments);
    try {
      if (!ES.dmMi) {
        /* araç çubuğuna "📝 Notlarım" (bağlı olmasa da çalışır) */
        ['#araclar', '#onizleme-araclar'].forEach(sec => { const kap = document.querySelector(sec); if (!kap || kap.querySelector('.on-dugme')) return; const d = document.createElement('button'); d.type = 'button'; d.className = 'dugme on-dugme'; d.dataset.es = 'notlar'; d.textContent = '📝 Notlarım'; kap.appendChild(d); });
        if (ES.durum === 'acik') { if (!ES._onBagli) { ES._onBagli = true; ES._onSon = ''; setTimeout(onPaylasGonder, 800); } } else ES._onBagli = false;
      }
    } catch (e) { /* yok */ }
    return r;
  };
}
if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => { try { if (typeof ES !== 'undefined' && !ES.dmMi && typeof esArayuz === 'function') esArayuz(); } catch (e) { /* yok */ } });

/* ---------- DM: oyuncuların paylaştığı notları al ve göster */
if (typeof esDmMesaj === 'function') {
  const _dm = esDmMesaj;
  esDmMesaj = function (conn, m) {
    if (m && m.t === 'oyNot' && Array.isArray(m.liste) && typeof dm !== 'undefined') {
      const b = ES.baglantilar.get(conn.peer); if (!b || !b.esId) return;
      const k = esDmKarakter(b.esId);
      dm.oyNotlar = dm.oyNotlar || {};
      const once = (dm.oyNotlar[b.esId] && dm.oyNotlar[b.esId].liste.length) || 0;
      dm.oyNotlar[b.esId] = { ad: k ? k.ch.ad : 'Oyuncu', guncel: Date.now(), liste: m.liste.slice(0, 100).map(x => ({ id: String(x.id || '').slice(0, 30), baslik: String(x.baslik || '').slice(0, 120), metin: String(x.metin || '').slice(0, 8000), tur: String(x.tur || '').slice(0, 10), guncel: +x.guncel || 0 })) };
      if (dm.oyNotlar[b.esId].liste.length > once) kayitEkle({ kim: dm.oyNotlar[b.esId].ad, ne: '📝 Bir notunu sizinle paylaştı', detay: 'Kampanya defteri → Oyuncu notları', toplam: '📝' });
      dmKaydet(); if (dm.sekme === 'defter') ES.cizBekle = true;
      return;
    }
    return _dm.apply(this, arguments);
  };
}
if (typeof defterHTML === 'function') {
  const _dh = defterHTML;
  defterHTML = function () {
    const h = _dh.apply(this, arguments);
    const O = Object.entries(dm.oyNotlar || {}).filter(([, v]) => v.liste && v.liste.length);
    if (!O.length) return h;
    const n = O.reduce((s, [, v]) => s + v.liste.length, 0);
    const blok = `<details class="df-oynot"${dm.oyNotAcik ? ' open' : ''}><summary>📝 Oyuncuların paylaştığı notlar <small>(${n})</small></summary>
      ${O.map(([id, v]) => `<div class="df-oynot-k"><h4>${esc(v.ad)} <small>${new Date(v.guncel).toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></h4>
        ${v.liste.map((x, i) => `<div class="df-oynot-n"><b>${esc(ON_ETIKET[x.tur] ? ON_ETIKET[x.tur].split(' ')[0] : '📝')} ${esc(x.baslik || 'Adsız not')}</b><div>${esc(x.metin).replace(/\n/g, '<br>')}</div>
          <button type="button" class="dugme kucuk" data-oynot-kopya="${esc(id)}" data-i="${i}" title="Bu notu kendi defterinize (gizli DM notu olarak) kopyalar">📖 Deftere kopyala</button></div>`).join('')}</div>`).join('')}
      <p class="es-not">Oyuncular bu notları kendi ekranlarında yazar; siz yalnızca okursunuz. Oyuncu paylaşmayı kaldırırsa burada da kalkar.</p></details>`;
    const i = h.indexOf('<div class="df-izgara">');
    return i < 0 ? h + blok : h.slice(0, i) + blok + h.slice(i);
  };
}
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('df-oynot')) dm.oyNotAcik = e.target.open; }, true);
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-oynot-kopya]'); if (!b || typeof dfYeni !== 'function') return;
  const v = (dm.oyNotlar || {})[b.dataset.oynotKopya]; const x = v && v.liste[+b.dataset.i]; if (!x) return;
  const tur = { kisi: 'npc', yer: 'yer', gorev: 'gorev', esya: 'esya' }[x.tur] || 'not';
  const y = dfYeni(tur, x.baslik || `${v.ad} notu`, `(${v.ad} notundan)\n${x.metin}`);
  dm.defterGorunum = dm.defterGorunum || { tur: '', ara: '', sec: '' }; dm.defterGorunum.sec = y.id; dmKaydet(); ciz();
});
