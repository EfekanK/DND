/* =====================================================================
   DM: elle ganimet dağıtma (para + eşya, seçilen oyunculara) ve
   oturum özeti (bu oturumda olanlar → Kampanya defterine not)
   ===================================================================== */

/* ---------- ganimet dağıtma */
const GN = { para: {}, esyalar: [], pay: null, kaynak: '' };
const GN_PARA = ['pp', 'gp', 'ep', 'sp', 'cp'];
function gnMetindenAyir(metin) {
  const para = {}; let kalan = String(metin || '');
  kalan = kalan.replace(/(\d[\d.]*)\s*(pp|gp|ep|sp|cp|po|ap|gm)\b/gi, (m, n, b) => { const k = { po: 'gp', ap: 'sp', gm: 'cp' }[b.toLowerCase()] || b.toLowerCase(); para[k] = (para[k] || 0) + (parseInt(String(n).replace(/\./g, '')) || 0); return ''; });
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
      if (!x.hazine && !/hazine|\d+\s*(gp|sp|cp|pp|ep)\b/i.test(x.metin || '')) return;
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
  sat.push('Grup: ' + (dm.karakterler.map(k => `[[${k.ch.ad || 'Karakter'}]] (${(SINIFLAR[k.ch.sinif] && SINIFLAR[k.ch.sinif].ad) || k.ch.sinif || ''} ${(() => { try { return hesaplaK(k).toplamSeviye; } catch (e) { return ''; } })()}. sv)`).join(', ') || '—'));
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
