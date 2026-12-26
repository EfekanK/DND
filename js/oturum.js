/* =====================================================================
   DM: elle ganimet dağıtma (para + eşya, seçilen oyunculara) ve
   oturum özeti (bu oturumda olanlar → Kampanya defterine not)
   ===================================================================== */

/* ---------- ganimet dağıtma */
const GN = { para: {}, esyalar: [], pay: null, kaynak: '' };
const GN_PARA = ['pp', 'gp', 'ep', 'sp', 'cp'];
function gnMetindenAyir(metin) {
  const para = {}; let kalan = String(metin || '');
  kalan = kalan.replace(/(\d[\d.]*)\s*(pp|gp|ep|sp|cp|po|ap|bp|gm)\b/gi, (m, n, b) => { const k = { po: 'gp', ap: 'gp', bp: 'cp', gm: 'cp' }[b.toLowerCase()] || b.toLowerCase(); para[k] = (para[k] || 0) + (parseInt(String(n).replace(/\./g, '')) || 0); return ''; });
  kalan = kalan.replace(/\([^)]*\)/g, '').replace(/^\s*(hazine|zindanın sahibi)[^:]*:/i, '');
  const esyalar = kalan.split(/,|;|\bve\b|\n/).map(x => x.replace(/^[\s:.-]+|[\s:.-]+$/g, '')).filter(x => x.length > 2 && !/^hazine$/i.test(x)).map(ad => ({ ad, kime: '' }));
  return { para, esyalar };
}
function gnAc(on) {
  on = on || {};
  GN.para = Object.assign({}, on.para || {}); GN.esyalar = (on.esyalar || []).map(x => ({ ad: x.ad, kime: x.kime || '', katalog: x.katalog || '' }));
  GN.pay = new Set(dm.karakterler.map(k => k.id)); GN.kaynak = on.kaynak || ''; GN.zo = on.zo;
  modalAc(gnHTML()); const k = document.querySelector('#modal .modal-kutu'); if (k) k.classList.add('gn-modal');
}
function gnEsyaListeHTML() {
  const sec = (v, i) => `<select data-gn-kime="${i}"><option value="">— kime? —</option>${dm.karakterler.map(k => `<option value="${k.id}"${v === k.id ? ' selected' : ''}>${esc(k.ch.ad || 'Karakter')}</option>`).join('')}</select>`;
  return GN.esyalar.length ? GN.esyalar.map((x, i) => `<li><input type="text" data-gn-esya="${i}" value="${esc(x.ad)}" aria-label="Eşya adı">${sec(x.kime, i)}<button type="button" class="sp-sil" data-gn-sil="${i}" title="Kaldır">✕</button></li>`).join('') : '<li class="bos"><small>Eşya yok. Aşağıdan ekleyin.</small></li>';
}
function gnHTML() {
  const n = dm.karakterler.length;
  return `<div class="gn-kutu"><h2>💰 Ganimet dağıt${GN.kaynak ? ` <small>${esc(GN.kaynak)}</small>` : ''}</h2>
    ${n ? '' : '<p class="bilgi">Grupta karakter yok. Önce Grup sekmesinden karakter ekleyin.</p>'}
    <h3>Para</h3>
    <div class="gn-para">${GN_PARA.map(k => `<label>${PARA_AD[k]}<input type="number" min="0" step="1" data-gn-para="${k}" value="${GN.para[k] || ''}" placeholder="0"></label>`).join('')}</div>
    <div class="gn-pay"><span>Parayı paylaşacaklar:</span>${dm.karakterler.map(k => `<label><input type="checkbox" data-gn-pay="${k.id}"${GN.pay.has(k.id) ? ' checked' : ''}> ${esc(k.ch.ad || 'Karakter')}</label>`).join('')}</div>
    <p class="bilgi" data-gn-onizle>${gnOnizle()}</p>
    <h3>Eşyalar</h3>
    <ul class="gn-esya">${gnEsyaListeHTML()}</ul>
    <div class="ar-satir"><input type="text" data-gn-yeni placeholder="Eşya adı (ör. Gümüş kama, İyileşme iksiri)" style="flex:1"><button type="button" class="dugme" data-gn="ekle">＋ Ekle</button></div>
    <div class="ar-satir gn-son"><button type="button" class="dugme ana" data-gn="uygula"${n ? '' : ' disabled'}>✓ Dağıt</button><button type="button" class="dugme" data-gn="kapat">Vazgeç</button></div>
    <p class="bilgi">Para seçilenlere eşit bölünür (bölünmeyen artan sırayla ilk karakterlere verilir). Eşyalar seçtiğiniz kişinin ekipmanına eklenir. Çevrimiçi oyunculara ne aldıkları bildirilir.</p></div>`;
}
function gnBol() {
  const L = dm.karakterler.filter(k => GN.pay.has(k.id)); const R = new Map(L.map(k => [k.id, {}]));
  if (!L.length) return R;
  GN_PARA.forEach(b => { const v = Math.max(0, parseInt(GN.para[b]) || 0); if (!v) return; const pay = Math.floor(v / L.length); let art = v - pay * L.length; L.forEach(k => { const x = pay + (art > 0 ? 1 : 0); if (art > 0) art--; if (x) R.get(k.id)[b] = x; }); });
  return R;
}
function gnOnizle() {
  const top = GN_PARA.some(b => +GN.para[b] > 0); if (!top) return 'Para girilmedi.';
  if (!GN.pay.size) return '⚠ Parayı paylaşacak kimse seçili değil.';
  const R = gnBol(); return [...R].map(([id, p]) => `${esc((kBul(id) || { ch: {} }).ch.ad || '?')}: ${esc(paraYazi(p))}`).join(' · ');
}
document.addEventListener('input', e => {
  const t = e.target; if (!t.closest || !t.closest('.gn-kutu')) return;
  if (t.dataset.gnPara) GN.para[t.dataset.gnPara] = Math.max(0, parseInt(t.value) || 0);
  if (t.dataset.gnEsya != null && GN.esyalar[+t.dataset.gnEsya]) GN.esyalar[+t.dataset.gnEsya].ad = t.value;
  const o = document.querySelector('[data-gn-onizle]'); if (o) o.innerHTML = gnOnizle();
});
document.addEventListener('change', e => {
  const t = e.target; if (!t.closest || !t.closest('.gn-kutu')) return;
  if (t.dataset.gnPay) { if (t.checked) GN.pay.add(t.dataset.gnPay); else GN.pay.delete(t.dataset.gnPay); }
  if (t.dataset.gnKime != null && GN.esyalar[+t.dataset.gnKime]) GN.esyalar[+t.dataset.gnKime].kime = t.value;
  const o = document.querySelector('[data-gn-onizle]'); if (o) o.innerHTML = gnOnizle();
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-gn-yeni]')) { e.preventDefault(); document.querySelector('[data-gn="ekle"]').click(); } });
document.addEventListener('click', e => {
  const s = e.target.closest && e.target.closest('[data-gn-sil]');
  if (s) { GN.esyalar.splice(+s.dataset.gnSil, 1); document.querySelector('.gn-esya').innerHTML = gnEsyaListeHTML(); return; }
  const b = e.target.closest && e.target.closest('[data-gn]'); if (!b) return;
  const a = b.dataset.gn;
  if (a === 'kapat') { document.getElementById('modal').hidden = true; return; }
  if (a === 'ekle') { const y = document.querySelector('[data-gn-yeni]'); const v = (y.value || '').trim(); if (!v) { y.focus(); return; } GN.esyalar.push({ ad: v, kime: '' }); y.value = ''; document.querySelector('.gn-esya').innerHTML = gnEsyaListeHTML(); y.focus(); return; }
  if (a !== 'uygula') return;
  const esya = GN.esyalar.filter(x => x.ad.trim());
  const sahipsiz = esya.filter(x => !x.kime);
  const paraVar = GN_PARA.some(k => +GN.para[k] > 0);
  if (paraVar && !GN.pay.size) { alert('Parayı paylaşacak en az bir karakter seçin.'); return; }
  if (!paraVar && !esya.length) { alert('Dağıtılacak para ya da eşya yok.'); return; }
  if (sahipsiz.length && !confirm(`${sahipsiz.length} eşyanın sahibi seçilmedi; bunlar dağıtılmayacak. Devam edilsin mi?`)) return;
  const alan = new Map(); // id → metin parçaları
  if (paraVar) {
    gnBol().forEach((p, id) => { const k = kBul(id); if (!k) return; k.ch.para = k.ch.para || {}; Object.entries(p).forEach(([b, v]) => { k.ch.para[b] = (parseInt(k.ch.para[b]) || 0) + v; }); if (Object.keys(p).length) (alan.get(id) || alan.set(id, []).get(id)).push('💰 ' + paraYazi(p)); });
    kayitEkle({ kim: 'Grup', ne: 'Ganimet paylaşıldı', detay: paraYazi(GN.para) + (GN.kaynak ? ' · ' + GN.kaynak : ''), toplam: '💰', oyuncu: true });
  }
  esya.filter(x => x.kime).forEach(x => {
    const k = kBul(x.kime); if (!k) return;
    if (x.katalog) { k.ch.buyuluEsyalar = k.ch.buyuluEsyalar || []; k.ch.buyuluEsyalar.push({ id: x.katalog, hedef: '', bag: false, ad: '', not: '' }); }
    else k.ch.ekipman = ((k.ch.ekipman || '').trim() ? k.ch.ekipman.trim() + '\n' : '') + x.ad.trim();
    kayitEkle({ kim: k.ch.ad, ne: 'Eşya aldı', detay: x.ad.trim(), toplam: '💎' });
    (alan.get(k.id) || alan.set(k.id, []).get(k.id)).push('💎 ' + x.ad.trim());
  });
  if (typeof esBildir === 'function') alan.forEach((p, id) => esBildir(kBul(id), `Ganimetten payınız: ${p.join(', ')}`));
  if (GN.zo != null) { const Z = hrDm().zindan; const x = Z && Z.icerik && Z.icerik[GN.zo]; if (x) x.dagitildi = true; }
  if (typeof gunlukEkle === 'function') gunlukEkle(`Ganimet${GN.kaynak ? ' (' + GN.kaynak + ')' : ''}: ` + [...alan].map(([id, p]) => `${(kBul(id) || { ch: {} }).ch.ad}: ${p.join(', ')}`).join('; '), 'ganimet');
  document.getElementById('modal').hidden = true; dmKaydet(); ciz();
  if (typeof zoPanel === 'function' && HR.dmKok) { const p = HR.dmKok.querySelector('.hx-panel'); if (p && !p.hidden && p.dataset.tur === 'zo') p.innerHTML = zoPanel(); }
});

/* Araçlar sekmesi: elle ganimet + üretilen ganimeti bu pencereyle dağıt + oturum özeti */
if (typeof araclarHTML === 'function') {
  const _ah = araclarHTML;
  araclarHTML = function () {
    let h = _ah.apply(this, arguments);
    h = h.replace('<button class="dugme ana" data-arac="ganimet">🎲 Üret</button>', '<button class="dugme ana" data-arac="ganimet">🎲 Üret</button><button class="dugme" data-gn-ac="elle" title="Kendi belirlediğiniz para ve eşyaları seçtiğiniz oyunculara dağıtın">✍ Elle dağıt</button>');
    const g = dm.araclar && dm.araclar.ganimet;
    if (g && !g.bolundu) h = h.replace('<button class="dugme kucuk" data-arac="ganimetGunluk">', '<button class="dugme kucuk ana" data-gn-ac="uretilen" title="Parayı seçtiğiniz kişilere bölün, eşyaları kişilere atayın">💰 Dağıt…</button> <button class="dugme kucuk" data-arac="ganimetGunluk">');
    h = h.replace('<button class="dugme" data-arac="gunlukIndir">', '<button class="dugme ana" data-oz="defter" title="Bu oturumda olanları (savaşlar, düşenler, ganimet, kritikler, notlar) Kampanya defterine yeni bir not olarak yazar">📖 Oturum özetini deftere yaz</button><button class="dugme" data-arac="gunlukIndir">');
    return h;
  };
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-gn-ac]'); if (!b) return;
  if (b.dataset.gnAc === 'elle') { gnAc({}); return; }
  const g = dm.araclar && dm.araclar.ganimet; if (!g) return;
  gnAc({ para: g.para, esyalar: g.esyalar.filter(x => !x.verildi).map(x => ({ ad: x.ad, katalog: x.katalog })), kaynak: 'üretilen ganimet' });
  GN.uretilen = g;
}, true);
/* üretilen ganimet dağıtılınca orada da "bölündü" görünsün */
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-gn="uygula"]'); if (b && GN.uretilen) { setTimeout(() => { if (document.getElementById('modal').hidden && GN.uretilen) { GN.uretilen.bolundu = true; GN.uretilen.esyalar.forEach(x => { x.verildi = x.verildi || 'dağıtıldı'; }); GN.uretilen = null; dmKaydet(); ciz(); } }, 0); } });

/* Zindan odaları panelinde hazineli odaya 💰 düğmesi */
if (typeof zoPanel === 'function') {
  const _zp = zoPanel;
  zoPanel = function () {
    let h = _zp.apply(this, arguments);
    const Z = hrDm().zindan; const L = (Z && Z.icerik) || [];
    L.forEach((x, i) => {
      if (!x.hazine && !/hazine|\d+\s*(ap|bp|gp|sp|cp|pp|ep)\b/i.test(x.metin || '')) return;
      const d = `<button type="button" class="dugme kucuk${x.dagitildi ? '' : ' ana'}" data-zo-gn="${i}" title="Bu odanın hazinesini oyunculara dağıt">💰${x.dagitildi ? ' ✓' : ''}</button>`;
      h = h.replace(`data-zo-not="${i}"`, `data-zo-not="${i}" data-zo-gnyer="${i}"`);
      const isaret = `data-zo-gnyer="${i}"`; const a = h.indexOf(isaret); if (a < 0) return;
      const s = h.indexOf('<span class="zo-d">', a); if (s < 0) return; const s2 = s + '<span class="zo-d">'.length;
      h = h.slice(0, s2) + d + h.slice(s2);
    });
    return h;
  };
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-zo-gn]'); if (!b) return;
  const i = +b.dataset.zoGn; const x = hrDm().zindan.icerik[i]; if (!x) return;
  const p = gnMetindenAyir(x.hazine || x.metin);
  gnAc(Object.assign(p, { kaynak: i ? 'Oda ' + i : 'Giriş odası', zo: i }));
});

/* ---------- oturum özeti */
function ozVeri() {
  dm.oturumOz = dm.oturumOz || { no: dm.oturum || 1, bas: Date.now(), olay: [], dusen: [], hasar: {}, sahne: [], tur: 0 };
  if (dm.oturumOz.no !== (dm.oturum || 1)) dm.oturumOz = { no: dm.oturum || 1, bas: Date.now(), olay: [], dusen: [], hasar: {}, sahne: [], tur: 0 };
  return dm.oturumOz;
}
{
  const _ke = kayitEkle;
  kayitEkle = function (x) {
    const r = _ke.apply(this, arguments);
    try {
      const O = ozVeri(); const ne = String(x.ne || '');
      if (x.nat === 20 || x.nat === 1 || /Ganimet|Eşya aldı|sona erdi|düştü|öldü|seviye|Oyunculara gösteri|uygulandı|kurtarma|Savaş|inisiyatif/i.test(ne)) {
        O.olay.push({ s: Date.now(), kim: String(x.kim || '').slice(0, 40), ne: ne.slice(0, 120), detay: String(x.detay || '').slice(0, 140), nat: x.nat });
        if (O.olay.length > 400) O.olay.splice(0, O.olay.length - 400);
      }
      if (/Oyunculara gösteri/.test(ne)) { const ad = String(x.detay || '').trim(); if (ad && !O.sahne.includes(ad)) O.sahne.push(ad); }
    } catch (e) { /* yok */ }
    return r;
  };
}
{
  const _hh = hedefHasar;
  hedefHasar = function (h, miktar) {
    const once = h && (h.k ? mevcutHP(h.k, hesaplaK(h.k)) : h.x && h.x.hp);
    const r = _hh.apply(this, arguments);
    try {
      const O = ozVeri(); const ad = h.ad || (h.k ? h.k.ch.ad : h.x && h.x.ad) || '?';
      const m = Math.max(0, Math.min(+miktar || 0, once == null ? +miktar || 0 : once));
      O.hasar[ad] = (O.hasar[ad] || 0) + m;
      if (once > 0 && r === 0) O.dusen.push({ ad, oyuncu: !!h.k, s: Date.now() });
    } catch (e) { /* yok */ }
    return r;
  };
}
function ozMetin() {
  const O = ozVeri(); const sat = [];
  const tarih = new Date(O.bas).toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' });
  const sa = t => new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  sat.push(`Oturum ${O.no} · ${tarih} · ${sa(O.bas)}–${sa(Date.now())}`);
  sat.push('Grup: ' + (dm.karakterler.map(k => `[[${k.ch.ad || 'Karakter'}]] (${(sinifTablo(k.ch)[k.ch.sinif] && SINIFLAR[k.ch.sinif].ad) || k.ch.sinif || ''} ${(() => { try { return hesaplaK(k).toplamSeviye; } catch (e) { return ''; } })()}. sv)`).join(', ') || '—'));
  if (O.sahne.length) sat.push('\nGidilen yerler: ' + O.sahne.join(' → '));
  const dc = O.dusen.filter(x => !x.oyuncu), do_ = O.dusen.filter(x => x.oyuncu);
  if (dc.length) { const say = {}; dc.forEach(x => { const t = x.ad.replace(/\s+\d+$/, ''); say[t] = (say[t] || 0) + 1; }); sat.push('\nYenilen düşmanlar: ' + Object.entries(say).map(([a, n]) => n > 1 ? `${n}× ${a}` : a).join(', ')); }
  if (do_.length) sat.push('Yere düşen kahramanlar: ' + do_.map(x => x.ad).join(', '));
  const hk = dm.karakterler.map(k => [k.ch.ad, O.hasar[k.ch.ad] || 0]).filter(x => x[1]);
  if (hk.length) sat.push('Kahramanların aldığı hasar: ' + hk.map(([a, n]) => `${a} ${n}`).join(', '));
  const gan = O.olay.filter(x => /Ganimet|Eşya aldı/.test(x.ne));
  if (gan.length) sat.push('\nGanimet:\n' + gan.map(x => `• ${x.kim}: ${x.ne === 'Eşya aldı' ? x.detay : x.detay || x.ne}`).join('\n'));
  const kr = O.olay.filter(x => x.nat === 20 || x.nat === 1).slice(-12);
  if (kr.length) sat.push('\nAkılda kalan zarlar:\n' + kr.map(x => `• ${x.kim}: ${x.ne}${x.nat === 20 ? ' (doğal 20!)' : ' (doğal 1)'}`).join('\n'));
  const gn = (dm.gunluk || []).filter(x => x.oturum === O.no && x.tur !== 'oturum' && x.tur !== 'ganimet').reverse();
  if (gn.length) sat.push('\nNotlar:\n' + gn.map(x => '• ' + x.metin.replace(/\n/g, ' ')).join('\n'));
  const gor = (dm.defter || []).filter(x => x.tur === 'gorev' && x.durum === 'aktif').map(x => `[[${x.ad}]]`);
  if (gor.length) sat.push('\nAçık görevler: ' + gor.join(', '));
  return sat.join('\n');
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-oz="defter"]'); if (!b || typeof dfYeni !== 'function') return;
  const O = ozVeri(); const ad = `Oturum ${O.no} özeti`;
  const var_ = (dm.defter || []).find(x => x.ad === ad && x.tur === 'not');
  if (var_ && !confirm(`"${ad}" defterde zaten var. Yeni özetle güncellensin mi?`)) return;
  const x = var_ || dfYeni('not', ad, ''); x.metin = ozMetin(); x.guncel = Date.now();
  x.acik = x.acik || '';
  kayitEkle({ kim: 'DM', ne: '📖 Oturum özeti deftere yazıldı', detay: ad, toplam: '📖' });
  dmKaydet(); ciz();
  if (confirm(`"${ad}" Kampanya defterine yazıldı. Şimdi açıp düzenlemek ister misiniz?`)) { dm.defterGorunum = dm.defterGorunum || { tur: '', ara: '', sec: '' }; dm.defterGorunum.sec = x.id; dm.sekme = 'defter'; ciz(); }
});
/* yeni oturuma geçerken özet önerisi */
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-arac="oturumYeni"]'); if (!b) return;
  const O = ozVeri(); if (!O.olay.length && !O.dusen.length) return;
  const ad = `Oturum ${O.no} özeti`;
  if ((dm.defter || []).some(x => x.ad === ad)) return;
  if (confirm(`Oturum ${O.no} kapanıyor. Önce bu oturumun özeti Kampanya defterine yazılsın mı?`)) { const x = dfYeni('not', ad, ozMetin()); x.guncel = Date.now(); }
}, true);

/* ---------- oyunculara not / görsel göster (el notu) */
const EL = { baslik: '', metin: '', v: '', kime: '' };
function elCevrimici() { return typeof ES !== 'undefined' && ES.dmMi && ES.durum === 'acik' && ES.baglantilar && [...ES.baglantilar.values()].some(b => b.conn && b.conn.open); }
function elGonder(x) {
  if (!elCevrimici()) { alert('Çevrimiçi oturum açık değil ya da bağlı oyuncu yok. Önce "🌐 Çevrimiçi oturum" ile oyuncuları bağlayın.'); return false; }
  let g = '';
  if (x.v) g = hxPaylas(x.v); else if (x.gid && grAl(x.gid)) { g = x.gid; hxPaylas(grAl(x.gid)); }
  const m = { t: 'elden', id: x.id || 'e' + Date.now().toString(36), baslik: x.baslik || '', metin: x.metin || '', g };
  let n = 0; ES.baglantilar.forEach(b => { if (!x.kime || b.esId === x.kime) { esGonder(b.conn, m); n++; } });
  const kime = x.kime ? ((dm.karakterler.find(k => k.ch.esId === x.kime) || { ch: {} }).ch.ad || 'oyuncu') : 'herkes';
  kayitEkle({ kim: 'DM', ne: `📺 Oyunculara gösterdi: ${x.baslik || (g ? 'görsel' : 'not')}`, detay: `${kime}${g ? ' · görselli' : ''}`, toplam: '📺' });
  dmKaydet(); ciz(); return n;
}
function elKutuHTML() {
  const sec = dm.karakterler.filter(k => k.ch.esId);
  return `<section class="ar-kutu el-dm">
    <h2>📺 Oyunculara göster</h2>
    <p class="bilgi">Mektup, harita parçası, NPC portresi, bulmaca… Oyuncuların ekranında büyük bir pencerede açılır ve "Bildiklerimiz"e eklenir.</p>
    <input type="text" data-el="baslik" value="${esc(EL.baslik)}" placeholder="Başlık (ör. Mühürlü mektup)" style="width:100%">
    <textarea data-el="metin" rows="4" placeholder="Oyuncuların okuyacağı metin (isteğe bağlı)" style="width:100%;margin-top:6px">${esc(EL.metin)}</textarea>
    <div class="ar-satir el-gorsel">${EL.v ? `<img src="${EL.v}" alt=""><button type="button" class="dugme kucuk" data-el-eylem="gorselSil">Görseli kaldır</button>` : '<button type="button" class="dugme" data-el-eylem="gorsel">🖼 Görsel seç</button>'}</div>
    <div class="ar-satir"><label>Kime: <select data-el="kime"><option value="">Herkes</option>${sec.map(k => `<option value="${esc(k.ch.esId)}"${EL.kime === k.ch.esId ? ' selected' : ''}>${esc(k.ch.ad)}</option>`).join('')}</select></label>
      <button type="button" class="dugme ana" data-el-eylem="gonder">📺 Göster</button><button type="button" class="dugme" data-el-eylem="temizle">Temizle</button></div>
    ${elCevrimici() ? '' : '<p class="bilgi">⚠ Göstermek için çevrimiçi oturumun açık ve oyuncuların bağlı olması gerekir.</p>'}
  </section>`;
}
if (typeof araclarHTML === 'function') {
  const _ah2 = araclarHTML;
  araclarHTML = function () { const h = _ah2.apply(this, arguments); const i = h.indexOf('<section class="ar-kutu ar-gunluk">'); return i < 0 ? h + elKutuHTML() : h.slice(0, i) + elKutuHTML() + h.slice(i); };
}
document.addEventListener('input', e => { const t = e.target; if (t.matches && t.matches('[data-el]')) EL[t.dataset.el] = t.value; });
document.addEventListener('change', e => { const t = e.target; if (t.matches && t.matches('[data-el]')) EL[t.dataset.el] = t.value; });
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-el-eylem]'); if (!b) return;
  const a = b.dataset.elEylem;
  if (a === 'gorsel') { grSec(1100, false).then(v => { if (v) { EL.v = v; ciz(); } }); return; }
  if (a === 'gorselSil') { EL.v = ''; ciz(); return; }
  if (a === 'temizle') { EL.baslik = ''; EL.metin = ''; EL.v = ''; ciz(); return; }
  if (a === 'gonder') { if (!EL.baslik.trim() && !EL.metin.trim() && !EL.v) { alert('Başlık, metin ya da görselden en az birini girin.'); return; } elGonder({ baslik: EL.baslik.trim(), metin: EL.metin.trim(), v: EL.v, kime: EL.kime }); }
});
/* Kampanya defteri kaydından tek tıkla göster */
if (typeof defterHTML === 'function') {
  const _dh = defterHTML;
  defterHTML = function () {
    const h = _dh.apply(this, arguments);
    const sec = dfBul((dm.defterGorunum || {}).sec); if (!sec) return h;
    const isaret = '<label class="df-etiket">DM notu (gizli)</label>';
    return h.replace(isaret, `<div class="df-el"><button type="button" class="dugme kucuk" data-el-df="${sec.id}" title="Bu kaydın görselini ve oyuncuların bildiği metni oyuncuların ekranında açar">📺 Oyunculara göster</button><small>Görsel ve "oyuncuların bildiği" metin gösterilir (DM notu gösterilmez).</small></div>` + isaret);
  };
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-el-df]'); if (!b) return;
  const x = dfBul(b.dataset.elDf); if (!x) return;
  if (!x.gorsel && !(x.acik || '').trim() && !confirm('Bu kaydın görseli ve "oyuncuların bildiği" metni yok; oyuncular yalnızca başlığı görecek. Gösterilsin mi?')) return;
  elGonder({ id: 'df' + x.id, baslik: x.ad, metin: (x.acik || '').trim(), gid: x.gorsel || '' });
});

/* ---------- savaş dışı NPC jetonları: defterden, NPC üreticiden ya da Jetonlar penceresinden haritaya koy */
function npcJetonKoy(ad) {
  ad = String(ad || '').trim().slice(0, 60); if (!ad) return false;
  const H = hrDm(); H.npcJeton = H.npcJeton || [];
  if (hrDmJetonlar().some(j => j.ad === ad)) { alert(`"${ad}" adlı bir jeton zaten haritada.`); return false; }
  H.npcJeton.push({ ad });
  kayitEkle({ kim: 'DM', ne: `🧍 ${ad} haritaya kondu`, detay: 'NPC jetonu (savaşa girmez)', toplam: '🧍' });
  hrDmJetonlar(); dmKaydet(); ciz(); if (typeof hrDmYenile === 'function') hrDmYenile();
  return true;
}
function npcJetonKaldir(ad) {
  const H = hrDm(); H.npcJeton = (H.npcJeton || []).filter(n => n.ad !== ad); delete H.konum[ad]; if (H.gizli) delete H.gizli[ad];
  dmKaydet(); ciz(); if (typeof hrDmYenile === 'function') hrDmYenile();
}
/* NPC inisiyatife girince ikinci jeton çıkmasın: listeden düşür */
{
  const _dk = dmKaydet;
  dmKaydet = function () { try { const H = dm.harita; if (H && H.npcJeton && H.npcJeton.length && dm.ini && dm.ini.liste.length) H.npcJeton = H.npcJeton.filter(n => !dm.ini.liste.some(x => x.ad === n.ad)); } catch (e) { /* yok */ } return _dk.apply(this, arguments); };
}
if (typeof hxGorselDugme === 'function') {
  const _gd2 = hxGorselDugme;
  hxGorselDugme = function (j) { const h = _gd2.apply(this, arguments); return j && j.npc ? h + `<button type="button" class="dugme kucuk" data-npcj-sil="${esc(j.ad)}" title="NPC jetonunu haritadan kaldır">✕</button>` : h; };
}
document.addEventListener('click', e => {
  const s = e.target.closest && e.target.closest('[data-npcj-sil]'); if (s) { npcJetonKaldir(s.dataset.npcjSil); return; }
  const b = e.target.closest && e.target.closest('[data-npcj]'); if (!b) return;
  if (b.dataset.npcj === 'yeni') { const i = document.querySelector('[data-npcj-ad]'); const v = i && i.value.trim(); if (!v) { if (i) i.focus(); return; } if (npcJetonKoy(v)) i.value = ''; return; }
  if (b.dataset.npcj === 'df') { const x = dfBul(b.dataset.id); if (x) npcJetonKoy(x.ad); return; }
  if (b.dataset.npcj === 'uretici') { const n = dm.araclar && dm.araclar.npc; if (!n) return; if (typeof dfYeni === 'function' && !dfAdBul(n.ad)) { const x = dfYeni('npc', n.ad, `${n.yas} ${n.irk} ${n.cins}, ${n.meslek}.\nGörünüş: ${n.gorunus}\nKişilik: ${n.kisilik}; ${n.konusma}\nİsteği: ${n.istek}\nSırrı: ${n.sir}\nTavrı: ${n.tavir}`); x.acik = `${n.yas} ${n.irk} ${n.meslek}`; } npcJetonKoy(n.ad); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-npcj-ad]')) { e.preventDefault(); const b = document.querySelector('[data-npcj="yeni"]'); if (b) b.click(); } });
/* düğmeler: defter NPC kaydı, NPC üretici, Jetonlar penceresi */
if (typeof defterHTML === 'function') {
  const _dh2 = defterHTML;
  defterHTML = function () {
    const h = _dh2.apply(this, arguments); const sec = dfBul((dm.defterGorunum || {}).sec); if (!sec || sec.tur !== 'npc') return h;
    const var_ = hrDmJetonlar().some(j => j.ad === sec.ad);
    return h.replace('<div class="df-el">', `<div class="df-el"><button type="button" class="dugme kucuk${var_ ? '' : ' ana'}" data-npcj="df" data-id="${sec.id}"${var_ ? ' disabled' : ''} title="Bu NPC'yi savaş haritasına jeton olarak koyar (görseli jetonda görünür)">🧍 ${var_ ? 'Haritada' : 'Haritaya koy'}</button>`);
  };
}
if (typeof araclarHTML === 'function') {
  const _ah3 = araclarHTML;
  araclarHTML = function () { return _ah3.apply(this, arguments).replace('<button class="dugme kucuk" data-arac="npcDefter">', '<button class="dugme kucuk" data-npcj="uretici" title="NPC\'yi deftere kaydeder ve savaş haritasına jeton olarak koyar">🧍 Haritaya koy</button> <button class="dugme kucuk" data-arac="npcDefter">'); };
}
if (typeof haritaDmHTML === 'function') {
  const _hh2 = haritaDmHTML;
  haritaDmHTML = function () {
    const h = _hh2.apply(this, arguments);
    const npcler = (dm.defter || []).filter(x => x.tur === 'npc');
    const kutu = `<div class="npcj-ekle"><b>🧍 NPC jetonu koy</b> <small>(savaşa girmez; inisiyatife eklerseniz savaş jetonu olur)</small><div class="ar-satir"><input type="text" data-npcj-ad list="npcj-liste" placeholder="NPC adı (ör. Muhtar Faruk)"><datalist id="npcj-liste">${npcler.map(x => `<option value="${esc(x.ad)}">`).join('')}</datalist><button type="button" class="dugme kucuk ana" data-npcj="yeni">＋ Koy</button></div></div>`;
    return h.replace('<p class="es-not">Jetonu sürükleyin', kutu + '<p class="es-not">Jetonu sürükleyin');
  };
}

/* ---------- haritada geri al (Ctrl+Z) */
const GA_ALAN = ['konum', 'cizimler', 'esyalar', 'duvarlar', 'isaretler', 'gizli', 'sisA', 'boyEk', 'jetonIsik', 'npcJeton', 'alanlar', 'odaEtiket', 'jetonIsikA', 'igneler', 'duvarEngel', 'kilit', 'sisK'];
const GA = { yigin: [], son: null, sahne: undefined, zaman: 0, geri: false };
function gaAnlik() { const H = dm.harita || {}; return JSON.stringify(GA_ALAN.map(k => H[k] === undefined ? null : H[k])); }
{
  const _dk2 = dmKaydet;
  dmKaydet = function () {
    try {
      if (DM_OKUNDU && !(typeof SH !== 'undefined' && SH.icinde)) {
        const simdi = gaAnlik();
        if (GA.sahne !== dm.sahneAktif || GA.son === null) { if (GA.sahne !== dm.sahneAktif) GA.yigin = []; GA.sahne = dm.sahneAktif; }
        else if (simdi !== GA.son && !GA.geri) { if (Date.now() - GA.zaman > 700 || !GA.yigin.length) { GA.yigin.push(GA.son); if (GA.yigin.length > 40) GA.yigin.shift(); } GA.zaman = Date.now(); }
        GA.son = simdi;
      }
    } catch (e) { /* yok */ }
    return _dk2.apply(this, arguments);
  };
}
function gaGeriAl() {
  if (!GA.yigin.length || GA.sahne !== dm.sahneAktif) { gaBilgi('Geri alınacak harita değişikliği yok.'); return; }
  const s = JSON.parse(GA.yigin.pop()); const H = hrDm();
  GA_ALAN.forEach((k, i) => { if (s[i] === null) delete H[k]; else H[k] = s[i]; });
  hrDm(); H.duvarSurum = (H.duvarSurum || 0) + 1; if (typeof HS !== 'undefined') HS.gorA = '';
  GA.geri = true; try { dmKaydet(); } finally { GA.geri = false; }
  GA.son = gaAnlik(); GA.zaman = 0; ciz(); if (typeof hrDmYenile === 'function') hrDmYenile();
  gaBilgi(`↶ Geri alındı${GA.yigin.length ? ` (${GA.yigin.length} adım daha var)` : ''}`);
}
function gaBilgi(m) {
  const k = HR.dmKok; const o = k && k.querySelector('.hr-olcu'); if (!o) return;
  o.hidden = false; o.classList.remove('asim'); o.style.left = '8px'; o.style.top = '8px'; o.textContent = m;
  clearTimeout(gaBilgi.z); gaBilgi.z = setTimeout(() => { o.hidden = true; }, 2200);
}
document.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || (e.key !== 'z' && e.key !== 'Z')) return;
  if (dm.sekme !== 'masa' && dm.sekme !== 'harita') return;
  const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  if (!document.getElementById('modal').hidden) return;
  e.preventDefault(); gaGeriAl();
});
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-ga]')) gaGeriAl(); });
if (typeof masaOrtaHTML === 'function') {
  const _mo = masaOrtaHTML;
  masaOrtaHTML = function () { return _mo.apply(this, arguments).replace('<span class="masa-cbos"></span>', '<span class="masa-cbos"></span><button type="button" class="masa-cd" data-ga title="Geri al (Ctrl+Z): haritadaki son değişiklik — jeton taşıma, çizim, eşya, duvar, sis…" aria-label="Geri al">↶</button>'); };
}

/* ---------- çoklu jeton seçimi: Shift+tık ya da Shift+sürükle (kutu), sonra birini sürükleyince hepsi birlikte gider */
function csSet(k) { return (k._cs = k._cs || new Set()); }
function csBoya(k) { const S = csSet(k); const J = (k._d && k._d.jetonlar) || []; k.querySelectorAll('.hr-jetonlar .hr-jeton').forEach(el => { const j = J[+el.dataset.i]; el.classList.toggle('cs-secili', !!(j && S.has(j.ad))); }); csSerit(k); }
function csSerit(k) {
  const S = csSet(k); let s = k.querySelector('.cs-serit');
  if (!S.size) { if (s) s.remove(); return; }
  if (!s) { k.insertAdjacentHTML('beforeend', '<div class="cs-serit"></div>'); s = k.querySelector('.cs-serit'); }
  s.innerHTML = `<b>${S.size}</b> jeton seçili · birini sürükleyin, hepsi birlikte taşınır <button type="button" data-cs="bitir" title="Seçimi kaldır (Esc)">✕</button>`;
}
if (typeof hrJetonCiz === 'function') { const _jc2 = hrJetonCiz; hrJetonCiz = function (k) { const r = _jc2.apply(this, arguments); try { if (k._cs && k._cs.size) csBoya(k); } catch (e) { /* yok */ } return r; }; }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-cs="bitir"]'); if (!b) return; const k = b.closest('.hr-alan'); if (k) { csSet(k).clear(); csBoya(k); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && HR.dmKok && HR.dmKok._cs && HR.dmKok._cs.size) { HR.dmKok._cs.clear(); csBoya(HR.dmKok); } });
if (typeof hxBas === 'function') {
  const _bs = hxBas;
  hxBas = function (k, e) {
    if (!hxDmMi(k) || (k._mod || '') !== '' || (typeof HR !== 'undefined' && (HR.sablon || HR.arac)) || !k._d || !k._g || (e.pointerType === 'mouse' && e.button !== 0)) return _bs.apply(this, arguments);
    if (e.target.closest && e.target.closest('.hx-arac, .hx-panel, .hv-rozet, .hr-zoom, .hr-esya-arac, .cs-serit')) return _bs.apply(this, arguments);
    const S = csSet(k); const d = k._d; const el = e.target.closest && e.target.closest('.hr-jetonlar .hr-jeton'); const j = el && d.jetonlar[+el.dataset.i];
    const h = Math.max(10, +d.hucre || 50), ox = +d.ox || 0, oy = +d.oy || 0;
    if (e.shiftKey && j) { e.preventDefault(); if (S.has(j.ad)) S.delete(j.ad); else S.add(j.ad); csBoya(k); return true; }
    if (e.shiftKey && !j) {
      e.preventDefault();
      const [ax, ay] = hrSahneNokta(k, e); const on = document.createElement('div'); on.className = 'cs-kutu'; k.querySelector('.hr-jetonlar').appendChild(on);
      let bx = ax, by = ay;
      const ciz = () => Object.assign(on.style, { left: Math.min(ax, bx) + 'px', top: Math.min(ay, by) + 'px', width: Math.abs(bx - ax) + 'px', height: Math.abs(by - ay) + 'px' });
      ciz();
      const hr = ev => { [bx, by] = hrSahneNokta(k, ev); ciz(); };
      const son = () => {
        window.removeEventListener('pointermove', hr); window.removeEventListener('pointerup', son); window.removeEventListener('pointercancel', son); on.remove();
        const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), y0 = Math.min(ay, by), y1 = Math.max(ay, by);
        d.jetonlar.forEach(t => { const b = t.boy || 1; const cx = ox + (t.x + b / 2) * h, cy = oy + (t.y + b / 2) * h; if (cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1) S.add(t.ad); });
        csBoya(k);
      };
      window.addEventListener('pointermove', hr); window.addEventListener('pointerup', son); window.addEventListener('pointercancel', son);
      return true;
    }
    if (!j || S.size < 2 || !S.has(j.ad)) { if (!j && S.size && !e.shiftKey) { S.clear(); csBoya(k); } return _bs.apply(this, arguments); }
    /* grup taşıma */
    e.preventDefault();
    const grup = d.jetonlar.filter(t => S.has(t.ad) && !t.kilit); if (!grup.length) { gaBilgi('🔒 Seçili jetonlar kilitli.'); return true; } const els = new Map();
    k.querySelectorAll('.hr-jetonlar .hr-jeton').forEach(x => { const t = d.jetonlar[+x.dataset.i]; if (t && grup.includes(t)) els.set(t.ad, x); });
    const [sx, sy] = hrSahneNokta(k, e); const [W, Hh] = hrSahneBoyut(d);
    const maxX = Math.floor((W - ox) / h), maxY = Math.floor((Hh - oy) / h);
    let dx = 0, dy = 0, oynadi = false; const bas = [e.clientX, e.clientY];
    const hr = ev => {
      if (!oynadi && Math.hypot(ev.clientX - bas[0], ev.clientY - bas[1]) < 4) return; oynadi = true; k._suruk = true;
      const [px, py] = hrSahneNokta(k, ev); dx = Math.round((px - sx) / h); dy = Math.round((py - sy) / h);
      dx = Math.max(dx, -Math.min(...grup.map(t => t.x))); dy = Math.max(dy, -Math.min(...grup.map(t => t.y)));
      dx = Math.min(dx, Math.min(...grup.map(t => maxX - (t.boy || 1) - t.x))); dy = Math.min(dy, Math.min(...grup.map(t => maxY - (t.boy || 1) - t.y)));
      grup.forEach(t => { const x = els.get(t.ad); if (x) { x.classList.add('suruk'); x.style.left = (ox + (t.x + dx) * h) + 'px'; x.style.top = (oy + (t.y + dy) * h) + 'px'; } });
      const o = k.querySelector('.hr-olcu'); if (o) { const r = hrRect(k); o.hidden = false; o.classList.remove('asim'); o.textContent = `${grup.length} jeton · ${Math.max(Math.abs(dx), Math.abs(dy)) * 5} ft`; o.style.left = ((ev.clientX - r.left) / r.o + 16) + 'px'; o.style.top = ((ev.clientY - r.top) / r.o + 12) + 'px'; }
    };
    const son = ev => {
      window.removeEventListener('pointermove', hr); window.removeEventListener('pointerup', son); window.removeEventListener('pointercancel', son);
      k._suruk = false; const o = k.querySelector('.hr-olcu'); if (o) o.hidden = true;
      if (ev.type === 'pointercancel') { hrJetonCiz(k); return; }
      if (!oynadi) { S.delete(j.ad); csBoya(k); return; }
      if (dx || dy) { const H = hrDm(); grup.forEach(t => { H.konum[t.ad] = [t.x + dx, t.y + dy]; t.x += dx; t.y += dy; }); dmKaydet(); if (typeof hrDmYenile === 'function') hrDmYenile(); }
      hrJetonCiz(k);
    };
    window.addEventListener('pointermove', hr); window.addEventListener('pointerup', son); window.addEventListener('pointercancel', son);
    return true;
  };
}

/* ---------- gizli kapı / tuzak / diğer işaretlere ✋ ile tıklayınca: bulundu (oyunculara aç) ya da kaldır */
function isHucre(k, e) { const d = k._d, h = Math.max(10, +d.hucre || 50); const [px, py] = hrSahneNokta(k, e); return [Math.floor((px - (+d.ox || 0)) / h), Math.floor((py - (+d.oy || 0)) / h)]; }
function isPanelHTML(m) {
  const T = HR_ISARET[m.t] || { ad: 'İşaret', ikon: '📍' };
  const gk = m.t === 'gkapi', tz = m.t === 'tuzak';
  return `<div class="hx-p-bas"><b>${T.ikon} ${esc(T.ad.replace(/ \(.*\)/, ''))}</b><button type="button" data-hx="kapat" title="Kapat">×</button></div>
    ${m.not ? `<p class="hx-p-not">${esc(m.not)}</p>` : ''}
    <p class="hx-p-not">${m.gizli ? '🔒 Şu an yalnızca siz görüyorsunuz.' : '👁 Oyuncular da görüyor.'}${gk && m.gizli ? ' Gizli kapı bulunana kadar görüşü keser; oyuncular arkasını göremez.' : ''}</p>
    <div class="hx-p-sat">${m.gizli
      ? `<button type="button" class="dugme ana" data-is-eylem="bul" data-id="${esc(m.id)}">🔍 ${gk ? 'Bulundu: kapıyı aç' : tz ? 'Fark edildi: oyunculara göster' : 'Oyunculara göster'}</button>`
      : `<button type="button" class="dugme" data-is-eylem="gizle" data-id="${esc(m.id)}">🔒 Yeniden gizle</button>`}
      <button type="button" class="dugme" data-is-eylem="sil" data-id="${esc(m.id)}">🗑 ${tz ? 'Tuzağı kaldır (etkisiz)' : 'Kaldır'}</button></div>`;
}
if (typeof hxBas === 'function') {
  const _bi = hxBas;
  hxBas = function (k, e) {
    try {
      if (hxDmMi(k) && k._d && k._g && !(k._mod || '') && !HR.arac && !HR.sablon && !e.shiftKey && !(e.pointerType === 'mouse' && e.button !== 0)
        && !(e.target.closest && e.target.closest('.hr-jeton, .hr-esya, .hx-arac, .hx-panel, .hv-rozet, .hr-zoom, .hr-esya-arac, .cs-serit'))) {
        const [cx, cy] = isHucre(k, e); const bas = [e.clientX, e.clientY];
        const L = (hrDm().isaretler || []).filter(m => HR_ISARET[m.t] && cx >= m.x && cx < m.x + (m.w || 1) && cy >= m.y && cy < m.y + (m.h || 1));
        const m = L.find(x => x.t === 'gkapi') || L.find(x => x.t === 'tuzak') || (L.length === 1 && (L[0].w || 1) * (L[0].h || 1) <= 4 ? L[0] : null);
        if (m) {
          const bit = ev => { window.removeEventListener('pointerup', bit); if (Math.hypot(ev.clientX - bas[0], ev.clientY - bas[1]) > 5) return; k._isId = m.id; hxPanelYaz(k, 'is', isPanelHTML(m)); };
          window.addEventListener('pointerup', bit);
        }
      }
    } catch (er) { /* yok */ }
    return _bi.apply(this, arguments);
  };
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-is-eylem]'); if (!b) return;
  const H = hrDm(); const m = H.isaretler.find(x => x.id === b.dataset.id); if (!m) return;
  const T = HR_ISARET[m.t] || { ad: 'İşaret' }; const ad = T.ad.replace(/ \(.*\)/, '');
  const a = b.dataset.isEylem;
  if (a === 'bul') { m.gizli = false; kayitEkle({ kim: 'DM', ne: m.t === 'gkapi' ? '🚪 Gizli kapı bulundu' : `🔍 ${ad} fark edildi`, detay: 'oyunculara gösterildi', toplam: m.t === 'gkapi' ? '🚪' : '🔍', oyuncu: true }); }
  else if (a === 'gizle') m.gizli = true;
  else if (a === 'sil') { if (!confirm(`${ad} haritadan kaldırılsın mı? (Ctrl+Z ile geri alabilirsiniz.)`)) return; H.isaretler = H.isaretler.filter(x => x !== m); }
  H.duvarSurum = (H.duvarSurum || 0) + 1; if (typeof HS !== 'undefined') HS.gorA = '';
  const k = b.closest('.hr-alan'); if (k) hxPanelKapat(k);
  dmKaydet(); ciz(); if (typeof hrDmYenile === 'function') hrDmYenile();
});

/* ---------- ızgara oturtma: resimde kare olan haritada birkaç kareyi kutuya al, kare sayısını yaz */
const IZ = { kutu: null };
if (typeof haritaDmHTML === 'function') {
  const _hz = haritaDmHTML;
  haritaDmHTML = function () {
    return _hz.apply(this, arguments).replace(/(<label>Kare \(px\))/, '<button type="button" class="dugme ana" data-izo="basla" title="Resimdeki kareleri kullanarak ızgarayı otomatik oturtun">📐 Izgarayı oturt</button> $1');
  };
}
function izBasla() {
  dm.masaPop = ''; if (dm.sekme !== 'masa' && dm.sekme !== 'harita') dm.sekme = 'masa'; ciz();
  const k = HR.dmKok; if (!k) return;
  const H = hrDm(); if (!H.resimId) { alert('Önce bir harita resmi yükleyin.'); return; }
  H.izgara = true; dmKaydet(); hrDmYenile();
  k._izOt = true; k._mod = ''; k._alt = ''; hxCiz(k); k.classList.add('iz-boya'); k.classList.remove('iz-dar');
  hxPanelYaz(k, 'izo', izPanelHTML(null));
}
function izPanelHTML(b) {
  const H = hrDm();
  return `<div class="hx-p-bas"><b>📐 Izgarayı oturt</b><button type="button" data-izo="bitir" title="Kapat">×</button></div>
    ${b ? `<p class="hx-p-not">Kutunun içinde kaç kare var?</p>
      <div class="hx-p-sat"><label>Yatay <input type="number" min="1" max="60" value="${b.nx}" data-izo-n="x" style="width:60px"></label><label>Dikey <input type="number" min="1" max="60" value="${b.ny}" data-izo-n="y" style="width:60px"></label><button type="button" class="dugme ana" data-izo="uygula">✓ Uygula</button></div>`
    : `<ol class="hx-p-not iz-adim"><li>Haritayı yakınlaştırın (tekerlek ya da +).</li><li>Resimdeki <b>bir karenin köşesinden</b> başlayıp birkaç kare ötedeki (ör. 3×3 ya da 5×5) <b>karşı köşeye</b> sürükleyin. Ne kadar çok kare alırsanız o kadar hassas olur.</li><li>Kutudaki kare sayısını yazıp Uygula'ya basın.</li></ol><div class="hx-p-sat"><button type="button" class="dugme ana" data-izo="gizle" title="Pencereyi küçültür; kutuyu çizince geri gelir">🗺 Haritayı göster</button></div>`}
    <div class="hx-p-sat iz-ince"><span>İnce ayar:</span>
      <button type="button" class="dugme kucuk" data-izo-k="ox:-1" title="Izgarayı 1 px sola">←</button><button type="button" class="dugme kucuk" data-izo-k="ox:1" title="1 px sağa">→</button>
      <button type="button" class="dugme kucuk" data-izo-k="oy:-1" title="1 px yukarı">↑</button><button type="button" class="dugme kucuk" data-izo-k="oy:1" title="1 px aşağı">↓</button>
      <button type="button" class="dugme kucuk" data-izo-k="hucre:-0.25" title="Kareyi küçült">−</button><button type="button" class="dugme kucuk" data-izo-k="hucre:0.25" title="Kareyi büyüt">＋</button>
      <small data-izo-bilgi>Kare ${(+H.hucre || 50).toFixed(2)} px · X ${(+H.ox || 0).toFixed(1)} · Y ${(+H.oy || 0).toFixed(1)}</small></div>
    <div class="hx-p-sat"><button type="button" class="dugme" data-izo="bitir">Bitti</button></div>`;
}
function izUygula(b) {
  const H = hrDm();
  const hx = b.w / b.nx, hy = b.h / b.ny; const h = Math.max(10, Math.round(((hx + hy) / 2) * 100) / 100);
  const md = (v, m) => ((v % m) + m) % m;
  H.hucre = h; H.ox = Math.round(md(b.x, h) * 100) / 100; H.oy = Math.round(md(b.y, h) * 100) / 100; H.izgara = true;
  if (H.ox > h / 2) H.ox -= h; if (H.oy > h / 2) H.oy -= h;
  kayitEkle({ kim: 'DM', ne: '📐 Izgara oturtuldu', detay: `kare ${h} px`, toplam: '📐' });
  dmKaydet(); hrDmYenile();
}
if (typeof hxBas === 'function') {
  const _bz = hxBas;
  hxBas = function (k, e) {
    if (!k._izOt || !k._d || !k._g || (e.pointerType === 'mouse' && e.button !== 0) || (e.target.closest && e.target.closest('.hx-arac, .hx-panel, .hr-zoom'))) return _bz.apply(this, arguments);
    e.preventDefault();
    const [ax, ay] = hrSahneNokta(k, e); let bx = ax, by = ay;
    const on = document.createElement('div'); on.className = 'iz-kutu'; k.querySelector('.hr-jetonlar').appendChild(on);
    const ciz = () => Object.assign(on.style, { left: Math.min(ax, bx) + 'px', top: Math.min(ay, by) + 'px', width: Math.abs(bx - ax) + 'px', height: Math.abs(by - ay) + 'px' });
    ciz();
    const hr = ev => { [bx, by] = hrSahneNokta(k, ev); ciz(); };
    const son = ev => {
      window.removeEventListener('pointermove', hr); window.removeEventListener('pointerup', son); window.removeEventListener('pointercancel', son);
      const w = Math.abs(bx - ax), h = Math.abs(by - ay);
      if (w < 8 || h < 8 || ev.type === 'pointercancel') { on.remove(); return; }
      const g = +hrDm().hucre || 50;
      IZ.kutu = { x: Math.min(ax, bx), y: Math.min(ay, by), w, h, nx: Math.max(1, Math.round(w / g)), ny: Math.max(1, Math.round(h / g)) };
      setTimeout(() => on.remove(), 1200);
      k.classList.remove('iz-dar'); hxPanelYaz(k, 'izo', izPanelHTML(IZ.kutu));
      const i = k.querySelector('[data-izo-n="x"]'); if (i) { i.focus(); i.select(); }
    };
    window.addEventListener('pointermove', hr); window.addEventListener('pointerup', son); window.addEventListener('pointercancel', son);
    return true;
  };
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-izo], [data-izo-k]'); if (!b) return;
  const k = HR.dmKok; const H = hrDm();
  if (b.dataset.izoK) {
    const [a, v] = b.dataset.izoK.split(':'); H[a] = Math.round(((+H[a] || (a === 'hucre' ? 50 : 0)) + +v) * 100) / 100; if (a === 'hucre') H.hucre = Math.max(10, H.hucre);
    dmKaydet(); hrDmYenile(); const s = k && k.querySelector('[data-izo-bilgi]'); if (s) s.textContent = `Kare ${(+H.hucre).toFixed(2)} px · X ${(+H.ox || 0).toFixed(1)} · Y ${(+H.oy || 0).toFixed(1)}`; return;
  }
  const a = b.dataset.izo;
  if (a === 'basla') { izBasla(); return; }
  if (!k) return;
  if (a === 'uygula' && IZ.kutu) {
    IZ.kutu.nx = Math.max(1, +k.querySelector('[data-izo-n="x"]').value || 1); IZ.kutu.ny = Math.max(1, +k.querySelector('[data-izo-n="y"]').value || 1);
    izUygula(IZ.kutu); IZ.kutu = null; hxPanelYaz(k, 'izo', izPanelHTML(null)); return;
  }
  if (a === 'gizle') { k.classList.add('iz-dar'); return; } // yalnızca başlık kalır, ızgara modu sürer
  if (a === 'bitir') { k._izOt = false; k.classList.remove('iz-boya', 'iz-dar'); IZ.kutu = null; hxPanelKapat(k); ciz(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-izo-n]')) { e.preventDefault(); const b = document.querySelector('[data-izo="uygula"]'); if (b) b.click(); } });

/* ---------- beklemedeki yaratıklar: haritada durur, savaş sırasına girmez; DM seçtiklerini savaşa sokar */
function bkListe() { const H = hrDm(); H.bekleyen = Array.isArray(H.bekleyen) ? H.bekleyen : []; return H.bekleyen; }
function bkAt(b) { return 1 + Math.floor(Math.random() * 20) + (b || 0); }
/* inisiyatifteki canavarları beklemeye al (oyuncular listede kalır) */
function bkBeklet(adlar) {
  const I = dm.ini; const B = bkListe(); const sirada = I.liste[I.sira]; const alinan = [];
  adlar.forEach(ad => { const i = I.liste.findIndex(x => x.ad === ad && !x.kid && !x.esId); if (i < 0) return; const [x] = I.liste.splice(i, 1); delete x.deger; B.push(x); alinan.push(ad); });
  if (!alinan.length) return 0;
  if (I.liste.length && !I.liste.some(x => !x.kid && !x.esId) && I.liste.every(x => x.kid || x.esId)) { /* yalnızca oyuncular kaldı */ }
  const yeni = I.liste.indexOf(sirada); I.sira = yeni >= 0 ? yeni : Math.min(I.sira, Math.max(0, I.liste.length - 1));
  kayitEkle({ kim: 'DM', ne: `⏸ ${alinan.length} yaratık beklemeye alındı`, detay: alinan.join(', '), toplam: '⏸' });
  dmKaydet(); ciz(); if (typeof hrDmYenile === 'function') hrDmYenile(); return alinan.length;
}
/* bekleyenleri savaşa sok: sessizce inisiyatif atılır, sıra korunur */
function bkSok(adlar) {
  const I = dm.ini; const B = bkListe(); const sirada = I.liste[I.sira]; const giren = [];
  const bos = !I.liste.length;
  if (bos) dm.karakterler.forEach(k => { const s = hesaplaK(k); I.liste.push({ ad: k.ch.ad || 'Oyuncu', deger: bkAt(s.inisiyatif), bonus: s.inisiyatif, kid: k.id }); });
  adlar.forEach(ad => { const i = B.findIndex(x => x.ad === ad); if (i < 0) return; const [x] = B.splice(i, 1); const y = x.yad && yaratikBul(x.yad); const b = x.bonus ?? (y ? yIni(y) : 0); x.bonus = b; x.deger = bkAt(b); x.durumlar = x.durumlar || []; I.liste.push(x); giren.push(`${ad} (${x.deger})`); });
  if (!giren.length) return 0;
  iniSirala(); if (sirada && !bos) I.sira = Math.max(0, I.liste.indexOf(sirada)); else { I.sira = 0; I.tur = I.tur || 1; }
  kayitEkle({ kim: 'DM', ne: `⚔ ${giren.length} yaratık savaşa girdi`, detay: giren.join(', '), toplam: '⚔' });
  dmKaydet(); ciz(); if (typeof hrDmYenile === 'function') hrDmYenile(); return giren.length;
}
/* oyuncuların şu an gördüğü jeton adları (sis açıksa) */
function bkGorunen() { const H = hrDm(); if (!H.sis) return null; const g = haritaGorunum(); return new Set(((g && g.jetonlar) || []).map(j => j.ad)); }
/* sis kapalıyken bekleyenler oyunculara gönderilmez; açıkken sisin gösterdiği kadarı görünür */
{
  const _hg3 = haritaGorunum;
  haritaGorunum = function () {
    const r = _hg3.apply(this, arguments);
    try { const H = (typeof shYayinda === 'function' && (shYayinda() || {}).h) || hrDm(); if (r && Array.isArray(r.jetonlar) && !H.sis && (H.bekleyen || []).length) { const B = new Set(H.bekleyen.map(x => x.ad)); r.jetonlar = r.jetonlar.filter(j => !B.has(j.ad)); } } catch (e) { /* yok */ }
    return r;
  };
}
/* görünüm: bekleyen jeton soluk ve ⏸ rozetli */
if (typeof hrJetonCiz === 'function') { const _jb = hrJetonCiz; hrJetonCiz = function (k) { const r = _jb.apply(this, arguments); try { if (hxDmMi(k)) { const J = (k._d && k._d.jetonlar) || []; k.querySelectorAll('.hr-jetonlar .hr-jeton').forEach(el => { const j = J[+el.dataset.i]; const b = !!(j && j.bekle); el.classList.toggle('bk-bekle', b); if (b && !el.querySelector('.bk-rozet')) el.insertAdjacentHTML('beforeend', '<span class="bk-rozet" title="Beklemede: savaş sırasında değil">⏸</span>'); }); } } catch (e) { /* yok */ } return r; }; }
/* Jetonlar listesinde tek tek: ⏸ beklet / ⚔ savaşa sok */
if (typeof hxGorselDugme === 'function') {
  const _gd3 = hxGorselDugme;
  hxGorselDugme = function (j) {
    const h = _gd3.apply(this, arguments); if (!j || j.oyuncu || j.npc || typeof dm === 'undefined') return h;
    return h + (j.bekle ? `<button type="button" class="dugme kucuk ana" data-bk-sok="${esc(j.ad)}" title="Savaşa sok: inisiyatif atılır, sıraya girer">⚔</button>` : `<button type="button" class="dugme kucuk" data-bk-beklet="${esc(j.ad)}" title="Beklet: haritada kalır, savaş sırasından çıkar">⏸</button>`);
  };
}
/* çoklu seçim şeridine düğmeler */
if (typeof csSerit === 'function') {
  const _cs = csSerit;
  csSerit = function (k) {
    _cs.apply(this, arguments);
    const s = k.querySelector('.cs-serit'); if (!s || !hxDmMi(k)) return;
    const S = [...csSet(k)]; const B = new Set(bkListe().map(x => x.ad));
    const bek = S.filter(a => B.has(a)).length, sav = S.filter(a => dm.ini.liste.some(x => x.ad === a && !x.kid && !x.esId)).length;
    s.querySelector('button[data-cs]').insertAdjacentHTML('beforebegin', `${bek ? `<button type="button" class="cs-d ana" data-bk-sec="sok">⚔ Savaşa sok (${bek})</button>` : ''}${sav ? `<button type="button" class="cs-d" data-bk-sec="beklet">⏸ Beklet (${sav})</button>` : ''}`);
  };
}
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-bk-sok], [data-bk-beklet], [data-bk-sec], [data-bk]'); if (!t) return;
  if (t.dataset.bkSok) { bkSok([t.dataset.bkSok]); return; }
  if (t.dataset.bkBeklet) { bkBeklet([t.dataset.bkBeklet]); return; }
  if (t.dataset.bkSec) { const k = t.closest('.hr-alan'); const S = [...csSet(k)]; if (t.dataset.bkSec === 'sok') bkSok(S); else bkBeklet(S); csSet(k).clear(); csBoya(k); return; }
  const a = t.dataset.bk;
  if (a === 'gorunenSok') { const G = bkGorunen(); if (!G) { alert('Bunun için savaş sisinin açık olması gerekir (🌫 Görüş). Sis kapalıyken Shift ile jetonları seçip "⚔ Savaşa sok" deyin.'); return; } const L = bkListe().filter(x => G.has(x.ad)).map(x => x.ad); if (!L.length) { alert('Oyuncuların gördüğü bekleyen yaratık yok.'); return; } bkSok(L); return; }
  if (a === 'gorunmeyenBeklet') { const G = bkGorunen(); if (!G) { alert('Bunun için savaş sisinin açık olması gerekir. Sis kapalıyken Shift ile jetonları seçip "⏸ Beklet" deyin.'); return; } const L = dm.ini.liste.filter(x => !x.kid && !x.esId && !G.has(x.ad)).map(x => x.ad); if (!L.length) { alert('Görünmeyen savaştaki yaratık yok.'); return; } if (confirm(`${L.length} yaratık (oyuncuların göremedikleri) beklemeye alınsın mı?\n${L.join(', ')}`)) bkBeklet(L); return; }
  if (a === 'hepsiBeklet') { const L = dm.ini.liste.filter(x => !x.kid && !x.esId).map(x => x.ad); if (L.length && confirm(`Savaştaki ${L.length} yaratığın hepsi beklemeye alınsın mı? (Haritada kalırlar.)`)) bkBeklet(L); }
});
/* Savaş Masası inisiyatif kutusunda özet satırı */
if (typeof masaHTML === 'function') {
  const _mh = masaHTML;
  masaHTML = function () {
    const h = _mh.apply(this, arguments);
    const B = bkListe(); const sav = dm.ini.liste.filter(x => !x.kid && !x.esId).length; if (!B.length && !sav) return h;
    const sis = !!hrDm().sis;
    const sat = `<div class="bk-sat"><span title="Haritada duran ama savaş sırasında olmayan yaratıklar">⏸ Beklemede: <b>${B.length}</b></span>
      ${B.length ? `<button type="button" class="dugme kucuk ana" data-bk="gorunenSok" title="${sis ? 'Oyuncuların şu an gördüğü bekleyen yaratıklara inisiyatif atar ve sıraya sokar' : 'Savaş sisi kapalı: Shift ile jetonları seçip Savaşa sok deyin'}">⚔ Görünenleri savaşa sok</button>` : ''}
      ${sav ? `<button type="button" class="dugme kucuk" data-bk="gorunmeyenBeklet" title="Savaştaki yaratıklardan oyuncuların göremediklerini beklemeye alır">⏸ Görünmeyenleri beklet</button><button type="button" class="dugme kucuk" data-bk="hepsiBeklet" title="Savaştaki tüm yaratıkları beklemeye al (oyuncular listede kalır)">⏸ Hepsi</button>` : ''}</div>`;
    return h.replace(/(<div class="masa-ust">[\s\S]*?<\/span><\/div>)/, '$1' + sat);
  };
}
/* yaratık o odada mı; odasına sığmayıp koridora taşanlar da kendi odasından sayılır */
function bkOdada(H, x, i, S) { const p = H.konum[x.ad]; if (!p) return false; const n = p[1] * 1000 + p[0]; return S.has(n) || (x.oda === i && !(H.zindan.oda || []).some(o => o.includes(n))); }
/* Zindan odaları: odadaki bekleyenleri savaşa sok */
if (typeof zoPanel === 'function') {
  const _zp2 = zoPanel;
  zoPanel = function () {
    let h = _zp2.apply(this, arguments);
    const H = hrDm(); const Z = H.zindan; const B = bkListe(); if (!Z || !B.length) return h;
    (Z.oda || []).forEach((hucre, i) => {
      const S = new Set(hucre); const L = B.filter(x => bkOdada(H, x, i, S));
      if (!L.length) return;
      const isaret = `data-zo-not="${i}"`; const a = h.indexOf(isaret); if (a < 0) return;
      const s = h.indexOf('<span class="zo-d">', a); if (s < 0) return; const s2 = s + '<span class="zo-d">'.length;
      h = h.slice(0, s2) + `<button type="button" class="dugme kucuk ana" data-bk-oda="${i}" title="Bu odada bekleyen ${L.length} yaratığı savaşa sok: ${esc(L.map(x => x.ad).join(', '))}">⚔ ${L.length}</button>` + h.slice(s2);
    });
    return h;
  };
}
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-bk-oda]'); if (!t) return;
  const H = hrDm(); const S = new Set((H.zindan.oda || [])[+t.dataset.bkOda] || []);
  const L = bkListe().filter(x => bkOdada(H, x, +t.dataset.bkOda, S)).map(x => x.ad);
  if (L.length) bkSok(L);
  const p = HR.dmKok && HR.dmKok.querySelector('.hx-panel'); if (p && !p.hidden && p.dataset.tur === 'zo') p.innerHTML = zoPanel();
});
