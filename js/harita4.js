/* Harita ekleri 3:
   - sahneler: birden çok harita (resim, jetonlar, sis, eşyalar...) kaydedip tek tıkla geçiş (DM)
   - gizli kapı işareti ve "göster / gizle" aracı (gizli işaretleri açığa çıkarma)
   - zindan odaları paneli: oda içeriği, odadaki yaratıkları inisiyatife ekleme
   - inisiyatif: gizli ya da sis altındaki yaratıklar oyunculara gönderilmez
   - ortam sesi (Web Audio ile üretilir, dosya yok): yağmur, fırtına, rüzgâr, kar, kamp ateşi, zindan, meyhane, orman */
'use strict';

if (typeof HR_ISARET !== 'undefined') HR_ISARET.gkapi = { ad: 'Gizli kapı', ikon: '🚪', renk: 'rgba(150,95,30,.55)', not: 'Gizli kapı: aktif aramada Bilgelik (Algı) ya da Zekâ (Araştırma) ile bulunur.' };

/* ======================= sahneler ======================= */
const SH = {};
function shListe() { dm.sahneler = Array.isArray(dm.sahneler) ? dm.sahneler : []; return dm.sahneler; }
function shKopya(o) { return JSON.parse(JSON.stringify(o || {})); }
function shAktif() { return shListe().find(s => s.id === dm.sahneAktif) || null; }
function shSahneAd(id) { const s = shListe().find(x => x.id === id); return s ? s.ad : ''; }
function shUyar(t) { if (typeof esBildirimGoster === 'function') esBildirimGoster(t); }
function shKaydet(s) {
  const H = hrDm(); s.h = shKopya(H); s.guncel = Date.now();
  s.g = HR.resim && HR.resimId === H.resimId ? grEkle(HR.resim, true) : '';
  if (s.g && !GR.depo[s.g]) s.g = '';
  if (!s.g && HR.resim && HR.resimId === H.resimId) shUyar(`⚠ "${s.ad}" sahnesinin harita resmi bu tarayıcıya sığmadı: sahne resimsiz kaydedildi. Resim dosyasını saklayın.`);
}
function shYeni(ad) { const s = { id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ad: String(ad || 'Sahne').slice(0, 60) }; shKaydet(s); shListe().push(s); dm.sahneAktif = s.id; return s; }
function shYukle(s) {
  const h = shKopya(s.h);
  dm.harita = Object.keys(h).length ? h : null; const H = hrDm();
  const v = s.g && GR.depo[s.g];
  if (v) { HR.resim = v; HR.resimId = H.resimId || ('s' + s.g); H.resimId = HR.resimId; try { hrResimSakla(HR.resimId, v); } catch (e) { /* sığmadı: oturumda kalır */ } }
  else { if (H.resimId) shUyar(`⚠ "${s.ad}" sahnesinin resmi kayıtlı değil: 🖼 ile yeniden yükleyin. Jetonlar ve duvarlar duruyor.`); HR.resim = ''; HR.resimId = ''; Object.assign(H, { resimId: '', gen: 0, yuk: 0 }); try { hrResimSilDepo(); } catch (e) { /* yok */ } }
  dm.sahneAktif = s.id;
  if (HR.dmKok) HR.dmKok._g = null;
  if (typeof HX !== 'undefined') HX.secEsya = null;
  if (typeof HS !== 'undefined') { HS.sonKonum = ''; HS.gorA = ''; HS.arr = null; }
}
/* oyunculara gösterilen sahne: dm.sahneYayin (boşsa DM'in açık haritası) */
function shKisiId(kim) { const id = kim && (dm.kisiSahne || {})[kim]; return id && shListe().some(s => s.id === id) ? id : ''; }
function shBu() { return SH.icinde ? SH.icindeId : dm.sahneAktif || ''; }
function shYayinda() {
  const ki = typeof KISI !== 'undefined' ? shKisiId(KISI.id) : ''; // grup katlara ayrıldıysa kişinin bulunduğu sahne
  if (ki) { if (ki === dm.sahneAktif) return null; const s = shListe().find(x => x.id === ki); if (s.h && Object.keys(s.h).length) return s; }
  const id = dm.sahneYayin; if (!id || id === dm.sahneAktif) return null;
  const s = shListe().find(x => x.id === id); return s && s.h && Object.keys(s.h).length ? s : null;
}
function shGosterilenId() { return shYayinda() ? dm.sahneYayin : (dm.sahneAktif || ''); }
function shGosterilenAd() { const Y = shYayinda(); if (Y) return Y.ad; const A = shAktif(); return A ? A.ad : 'şu an açık olan (kaydedilmemiş)'; }
/* DM başka sahneye geçerken, takip kapalıysa oyuncular şu anki sahnede kalsın */
function shSabitle() { if (dm.sahneTakip) { dm.sahneYayin = ''; return; } if (!dm.sahneYayin && dm.sahneAktif) dm.sahneYayin = dm.sahneAktif; }
function shGoster(id) {
  const once = shGosterilenId();
  dm.sahneYayin = id && id !== dm.sahneAktif ? id : ''; dm.kisiSahne = {};
  dmKaydet();
  const ad = shGosterilenAd();
  if (shGosterilenId() !== once) {
    kayitEkle({ kim: 'DM', ne: '📺 Oyunculara gösterilen harita değişti', detay: ad, toplam: '📺' });
    if (typeof ES !== 'undefined' && ES.dmMi && ES.baglantilar) ES.baglantilar.forEach(b => { if (b.esId) esGonder(b.conn, { t: 'bildirim', metin: `🗺 DM yeni bir harita gösteriyor: ${ad}` }); });
  }
}
/* bir işlemi oyunculara gösterilen sahnenin verisiyle çalıştır (DM'in açık haritası geçici olarak yer değiştirir) */
function shYayinIle(f) {
  if (typeof dm === 'undefined' || SH.icinde) return f();
  const s = shYayinda(); return s ? shSahneIle(s, f) : f();
}
/* verilen sahnenin verisiyle çalıştır (iç içe de olabilir) */
function shSahneIle(s, f) {
  if (s.id === shBu()) return f();
  const eH = dm.harita, eR = HR.resim, eI = HR.resimId, eIc = SH.icinde, eId = SH.icindeId;
  if (!eIc) SH.ana = { h: eH, r: eR, i: eI };
  if (s.id === dm.sahneAktif) { dm.harita = SH.ana.h; HR.resim = SH.ana.r; HR.resimId = SH.ana.i; }
  else { const v = s.g && GR.depo[s.g]; dm.harita = s.h = s.h || {}; HR.resim = v || ''; HR.resimId = v ? (s.h.resimId || '') : ''; }
  SH.icinde = true; SH.icindeId = s.id;
  try { return f(); }
  finally {
    dm.harita = eH; HR.resim = eR; HR.resimId = eI; SH.icinde = eIc; SH.icindeId = eId;
    if (typeof HS !== 'undefined') { HS.arr = null; HS.gorA = ''; }
    if (!SH.icinde && SH.kaydet) { SH.kaydet = false; dmKaydet(); }
    if (!SH.icinde && SH.yenile) { SH.yenile = false; hrDmYenile(); }
  }
}
function shGec(s) {
  if (!s || s.id === dm.sahneAktif) return;
  if (!shGecmedenKaydet()) return;
  shSabitle(); shYukle(s); dmKaydet();
  kayitEkle({ kim: 'DM', ne: '🗺 Sahne değişti', detay: s.ad + (shAyriYazi() ? ' (grup ayrı)' : shYayinda() ? ' (oyuncular eski haritada)' : ''), toplam: '▶' });
  ciz();
}
/* sahne sekmeleri: haritanın üstünde yan yana, küçük resimli; tıkla = aç, + = yeni boş sahne */
function shResim(s) {
  if (s && s.id === dm.sahneAktif) return HR.resim || '';
  return (s && s.g && GR.depo[s.g]) || '';
}
function shSekmeHTML() {
  const L = shListe(); const A = shAktif(); const yid = shGosterilenId();
  const sekme = (s, j) => {
    const r = shResim(s); const ak = s.id === dm.sahneAktif; const yy = s.id === yid;
    return `<button type="button" class="sh-sekme${ak ? ' aktif' : ''}" data-shs="${s.id}" title="${esc(s.ad)}${ak ? ' (açık)' : ' · tıkla: aç'}${yy ? ' · oyuncular bunu görüyor' : ''} · çift tıkla: yeniden adlandır" aria-pressed="${ak}">
      <span class="sh-kucuk">${r ? `<img src="${r}" alt="" loading="lazy">` : '🗺'}${yy ? '<i class="sh-tv" title="Oyuncular bunu görüyor">📺</i>' : ''}</span>
      <span class="sh-sad">${esc(s.ad)}</span></button>`;
  };
  const kayitsiz = !A ? `<button type="button" class="sh-sekme aktif kayitsiz" title="Bu harita henüz sahne değil. + ile yeni sahne açınca otomatik kaydedilir." aria-pressed="true"><span class="sh-kucuk">${HR.resim ? `<img src="${HR.resim}" alt="">` : '🗺'}${!shYayinda() ? '<i class="sh-tv">📺</i>' : ''}</span><span class="sh-sad">Kaydedilmemiş</span></button>` : '';
  return `<div class="sh-sekmeler" role="tablist" aria-label="Sahneler">${L.map(sekme).join('')}${kayitsiz}
    <button type="button" class="sh-sekme sh-arti" data-shs-yeni title="Yeni boş sahne (şu anki harita otomatik kaydedilir)"><span class="sh-kucuk">＋</span><span class="sh-sad">Yeni sahne</span></button>
    <button type="button" class="sh-yonet" data-sh-ac title="Sahneleri yönet: sırala, yeniden adlandır, sil, oyunculara göster">⚙</button></div>`;
}
function shYeniBos() {
  const L = shListe(); let n = L.length + 1; while (L.some(s => s.ad === `Sahne ${n}`)) n++;
  const A = shAktif();
  if (A) shKaydet(A);
  else if (!shBos()) { shYeni(`Sahne ${n}`); n++; while (L.some(s => s.ad === `Sahne ${n}`)) n++; }
  else { shYeni(`Sahne ${n}`); grKaydet(); dmKaydet(); kayitEkle({ kim: 'DM', ne: '🗺 Yeni sahne', detay: `Sahne ${n}`, toplam: '＋' }); ciz(); return; }
  shSabitle();
  dm.harita = null; dm.sahneAktif = ''; HR.resim = ''; HR.resimId = '';
  try { hrResimSilDepo(); } catch (er) { /* yok */ }
  if (HR.dmKok) HR.dmKok._g = null; if (typeof HS !== 'undefined') { HS.sonKonum = ''; HS.gorA = ''; }
  hrDm(); shYeni(`Sahne ${n}`); grKaydet(); dmKaydet();
  kayitEkle({ kim: 'DM', ne: '🗺 Yeni sahne', detay: `Sahne ${n}` + (shYayinda() ? ' (oyuncular eski haritada)' : ''), toplam: '＋' });
  ciz();
}
function shKaydir(n) {
  const L = shListe(); if (!L.length) return;
  const i = L.findIndex(s => s.id === dm.sahneAktif);
  const j = i < 0 ? (n > 0 ? 0 : L.length - 1) : i + n;
  if (j >= 0 && j < L.length) shGec(L[j]);
}
document.addEventListener('click', e => {
  if (typeof dm === 'undefined' || !e.target.closest) return;
  if (e.target.closest('[data-shs-yeni]')) { shYeniBos(); return; }
  const b = e.target.closest('[data-shs]'); if (!b) return;
  const s = shListe().find(x => x.id === b.dataset.shs); if (s) shGec(s);
});
document.addEventListener('dblclick', e => {
  const b = typeof dm !== 'undefined' && e.target.closest && e.target.closest('[data-shs]'); if (!b) return;
  const s = shListe().find(x => x.id === b.dataset.shs); if (!s) return;
  const ad = prompt('Sahnenin yeni adı:', s.ad); if (ad && ad.trim()) { s.ad = ad.trim().slice(0, 60); dmKaydet(); ciz(); }
});
document.addEventListener('keydown', e => {
  if (typeof dm === 'undefined' || dm.sekme !== 'masa' || !e.altKey || !/^Arrow(Up|Down|Left|Right)$/.test(e.key)) return;
  const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  const m = document.getElementById('modal'); if (m && !m.hidden) return;
  e.preventDefault(); shKaydir(/Up|Left/.test(e.key) ? -1 : 1);
});
function shBos() {
  const H = hrDm();
  return !H.resimId && !(H.esyalar || []).length && !(H.cizimler || []).length && !(H.isaretler || []).length;
}
function shPanelHTML() {
  const L = shListe(); const A = shAktif();
  const boyut = s => { const v = s.g && GR.depo[s.g]; return v ? Math.round(v.length * 0.75 / 1024) + ' KB' : 'resimsiz'; };
  return `<h3>🗺 Sahneler (kayıtlı haritalar)</h3>
    <p class="bilgi">Her sahne kendi harita resmini, jeton konumlarını, savaş sisini, eşyalarını, çizimlerini, saatini ve havasını saklar. Başka sahne açınca şu anki harita ${A ? `<b>${esc(A.ad)}</b> sahnesine otomatik kaydedilir` : 'kaydedilmemişse kaybolur (önce kaydedin)'}.</p>
    <div class="sh-yayin-bilgi"><span>📺 Oyuncular şu an <b>${esc(shGosterilenAd())}</b> haritasını görüyor.</span>
      <label><input type="checkbox" data-sh-takip${dm.sahneTakip ? ' checked' : ''}> Bir sahneyi açınca oyunculara da hemen göster</label>
      <small>İşaret kaldırılırsa sahneyi arka planda açıp hazırlarsınız; oyuncular, siz <b>📺 Oyunculara göster</b> diyene kadar eski haritada kalır.</small></div>
    <div class="sh-yeni"><input type="text" id="sh-ad" maxlength="60" placeholder="Sahne adı (ör. Köy meydanı)" value="${A ? '' : esc(hrDm().zindan ? 'Zindan' : '')}"><button type="button" class="dugme ana" data-sh="kaydetYeni">💾 Şu anki haritayı yeni sahne olarak kaydet</button><button type="button" class="dugme" data-sh="bos">➕ Boş harita</button></div>
    ${L.length ? `<ul class="sh-liste">${L.map((s, i) => `<li class="${s.id === dm.sahneAktif ? 'aktif' : ''}">
      ${s.g && GR.depo[s.g] ? `<img src="${GR.depo[s.g]}" alt="">` : '<span class="sh-bos">🗺</span>'}
      <div class="sh-bilgi"><b>${i + 1}. ${esc(s.ad)}</b>${s.id === dm.sahneAktif ? ' <small class="sh-etiket">sizde açık</small>' : ''}<small>${boyut(s)} · ${new Date(s.guncel || 0).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</small></div>
      <div class="sh-dugme">${s.id === dm.sahneAktif ? `<button type="button" class="dugme kucuk" data-sh="guncelle" data-id="${s.id}" title="Şu anki haritayı bu sahneye kaydet">💾 Kaydet</button>` : `<button type="button" class="dugme kucuk ana" data-sh="gec" data-id="${s.id}" title="Bu sahneyi açıp düzenleyin${dm.sahneTakip ? ' (oyuncular da geçer)' : ' (oyuncular şu anki haritada kalır)'}">▶ Aç</button>`}${shGosterilenId() === s.id ? '<span class="sh-yayinda" title="Oyuncular bu haritayı görüyor">📺 Oyuncularda</span>' : `<button type="button" class="dugme kucuk" data-sh="goster" data-id="${s.id}" title="Oyuncuları bu haritaya geçir (siz hangi sahnedeyseniz orada kalırsınız)">📺 Oyunculara göster</button>`}
        <button type="button" class="dugme kucuk" data-sh="yukari" data-id="${s.id}" title="Yukarı taşı"${i ? '' : ' disabled'}>↑</button><button type="button" class="dugme kucuk" data-sh="asagi" data-id="${s.id}" title="Aşağı taşı"${i < L.length - 1 ? '' : ' disabled'}>↓</button><button type="button" class="dugme kucuk" data-sh="ad" data-id="${s.id}" title="Yeniden adlandır">✎</button><button type="button" class="dugme kucuk" data-sh="sil" data-id="${s.id}" title="Sahneyi sil">🗑</button></div></li>`).join('')}</ul>` : '<p><small>Henüz kayıtlı sahne yok.</small></p>'}
    <p class="es-not">Sahneler tarayıcı belleğinde durur; çok sayıda büyük resim belleği doldurabilir. Tam yedek alırken sahneler de yedeğe girer.</p>`;
}
function shAc() { modalAc(shPanelHTML()); const k = document.querySelector('#modal .modal-kutu'); if (k) k.classList.add('sh-modal'); }
function shYenile() { const ic = document.getElementById('modal-icerik'); if (ic && ic.querySelector('.sh-liste, .sh-yeni')) ic.innerHTML = shPanelHTML(); }
function shGecmedenKaydet() {
  const A = shAktif(); if (A) { shKaydet(A); return true; }
  if (shBos()) return true;
  return confirm('Şu anki harita bir sahneye kaydedilmedi; değiştirirseniz kaybolur. Devam edilsin mi?');
}
document.addEventListener('click', e => {
  if (typeof dm === 'undefined') return;
  if (e.target.closest('[data-sh-ac]')) { shAc(); return; }
  const t = e.target.closest('[data-sh]'); if (!t) return;
  const L = shListe(); const s = L.find(x => x.id === t.dataset.id); const a = t.dataset.sh;
  if (a === 'kaydetYeni') { const inp = document.getElementById('sh-ad'); const ad = (inp && inp.value.trim()) || `Sahne ${L.length + 1}`; shYeni(ad); grKaydet(); dmKaydet(); kayitEkle({ kim: 'DM', ne: '🗺 Sahne kaydedildi', detay: ad, toplam: '💾' }); shYenile(); ciz(); }
  else if (a === 'buGoster') { shGoster(dm.sahneAktif || ''); ciz(); }
  else if (a === 'guncelle' && s) { shKaydet(s); dmKaydet(); shYenile(); }
  else if (a === 'gec' && s) { shGec(s); document.getElementById('modal').hidden = true; }
  else if (a === 'goster' && s) { shGoster(s.id); shYenile(); ciz(); }
  else if (a === 'bos') { if (!shGecmedenKaydet()) return; shSabitle(); dm.harita = null; dm.sahneAktif = ''; HR.resim = ''; HR.resimId = ''; try { hrResimSilDepo(); } catch (er) { /* yok */ } if (HR.dmKok) HR.dmKok._g = null; if (typeof HS !== 'undefined') { HS.sonKonum = ''; HS.gorA = ''; } hrDm(); dmKaydet(); document.getElementById('modal').hidden = true; ciz(); }
  else if ((a === 'yukari' || a === 'asagi') && s) { const i = L.indexOf(s), j = i + (a === 'yukari' ? -1 : 1); if (j >= 0 && j < L.length) { [L[i], L[j]] = [L[j], L[i]]; dmKaydet(); shYenile(); ciz(); } }
  else if (a === 'ad' && s) { const ad = prompt('Sahnenin yeni adı:', s.ad); if (ad && ad.trim()) { s.ad = ad.trim().slice(0, 60); dmKaydet(); shYenile(); ciz(); } }
  else if (a === 'sil' && s) { if (confirm(`"${s.ad}" sahnesi silinsin mi? (Şu an açık haritaya dokunulmaz.)`)) { dm.sahneler = L.filter(x => x !== s); if (dm.sahneAktif === s.id) dm.sahneAktif = ''; if (dm.sahneYayin === s.id) dm.sahneYayin = ''; dmKaydet(); if (typeof grTemizle === 'function') grTemizle(); shYenile(); ciz(); } }
});
/* ======================= araç çubuğu eklemeleri (DM) ======================= */
if (typeof haritaDmHTML === 'function') {
  const _h = haritaDmHTML;
  haritaDmHTML = function () {
    let h = _h.apply(this, arguments);
    const A = shAktif();
    const Y = shYayinda();
    const ayri = shAyriYazi();
    if (ayri) h = `<div class="sh-serit"><span>🪜 Grup ayrı katlarda — ${ayri}. Herkes kendi katını görür.</span><button type="button" class="dugme kucuk" data-sh="buGoster" title="Ayrılığı bitirir: bütün oyuncular açık olan bu haritaya geçer">📺 Herkesi bu haritaya getir</button></div>` + h;
    else if (Y) h = `<div class="sh-serit"><span>📺 Oyuncular <b>${esc(Y.ad)}</b> haritasını görüyor; siz <b>${esc(A ? A.ad : 'kaydedilmemiş bir harita')}</b> üzerinde çalışıyorsunuz (oyuncular bunu görmez).</span><button type="button" class="dugme ana kucuk" data-sh="buGoster">📺 Bu haritayı oyunculara göster</button></div>` + h;
    h = h.replace('<div class="hr-arac">', `<div class="hr-arac"><button type="button" class="dugme ana" data-sh-ac title="Birden çok harita kaydedin, aralarında geçiş yapın">🗺 Sahneler${A ? `: <b>${esc(A.ad)}</b>` : ''}</button>`);
    h = h.replace('🧽 Sil</button>', `🧽 Sil</button>
      <button type="button" class="dugme kucuk${HR.arac === 'goster' ? ' ana' : ''}" data-hr="arac" data-arac="goster" title="Sürüklediğiniz alandaki gizli işaretleri (tuzak, gizli kapı...) oyunculara gösterir; görünürse yeniden gizler">👁 Göster / gizle</button>`);
    if (HR.arac === 'goster') h = h.replace('Haritada kareleri sürükleyerek boyayın.', 'Gizli işaretin (tuzak, gizli kapı) üstünü sürükleyin: oyuncular bulduğunda görünür olur.');
    return h;
  };
}
if (typeof hrDmSec !== 'undefined') {
  const _bb = hrDmSec.boyaBitir;
  hrDmSec.boyaBitir = function (r) {
    if (HR.arac !== 'goster') return _bb.apply(this, arguments);
    const H = hrDm(); const ic = m => !(m.x + m.w <= r.x || r.x + r.w <= m.x || m.y + m.h <= r.y || r.y + r.h <= m.y);
    const L = H.isaretler.filter(ic); if (!L.length) return;
    const gizliVar = L.some(m => m.gizli);
    L.forEach(m => { m.gizli = !gizliVar; });
    const ad = [...new Set(L.map(m => (HR_ISARET[m.t] || {}).ad || m.t))].join(', ');
    kayitEkle({ kim: 'DM', ne: gizliVar ? '👁 Bulundu: ' + ad : '🚫 Yeniden gizlendi: ' + ad, detay: '', toplam: gizliVar ? '👁' : '🚫' });
    if (typeof HS !== 'undefined') HS.gorA = '';
    dmKaydet(); hrDmYenile();
  };
}

/* ======================= zindan odaları paneli ======================= */
if (typeof hxAracHTML === 'function') {
  const _a = hxAracHTML;
  hxAracHTML = function (k, dmMi) {
    const h = _a.apply(this, arguments);
    if (!dmMi || typeof dm === 'undefined' || !(hrDm().zindan && (hrDm().zindan.icerik || []).length)) return h;
    return h.replace('<button type="button" data-hx="temizle"', `<button type="button" data-zo="panel" title="Zindan odaları: içerik, yaratıkları ekle">🏰</button><button type="button" data-hx="temizle"`);
  };
}
function zoPanel() {
  const H = hrDm(); const Z = H.zindan; const L = (Z && Z.icerik) || [];
  const S = typeof hsSet === 'function' ? hsSet(H) : new Set();
  return `<div class="hx-p-bas"><b>🏰 Zindan odaları</b><button type="button" data-hx="kapat" title="Kapat">×</button></div>
    <ol class="zo-liste">${L.map((x, i) => {
      const acik = (Z.oda[i] || []).some(n => S.has(n));
      return `<li class="${x.eklendi ? 'eklendi' : ''}"><b>${i ? i : 'G'}</b><span><textarea data-zo-not="${i}" rows="1" maxlength="600" placeholder="Not yazın…" aria-label="${i ? 'Oda ' + i : 'Giriş'} notu">${esc(x.metin || '')}</textarea></span><span class="zo-d">
        ${H.sis ? `<button type="button" class="dugme kucuk" data-zo="ac" data-i="${i}" title="${acik ? 'Odayı sisle' : 'Odayı oyunculara aç'}">${acik ? '🌑' : '👁'}</button>` : ''}
        ${x.yaratik && x.yaratik.length ? `<button type="button" class="dugme kucuk${x.eklendi ? '' : ' ana'}" data-zo="ekle" data-i="${i}" title="Bu odanın yaratıklarını inisiyatife ekle ve odaya yerleştir">⚔${x.eklendi ? ' ✓' : ' Ekle'}</button>` : ''}</span></li>`;
    }).join('')}</ol>
    <p class="hx-p-not">Yaratıklar inisiyatife sessizce (zar kaydına düşmeden) atılan inisiyatifle eklenir ve odaya yerleşir. Sis açıksa oyuncular onları ancak görünce fark eder.</p>`;
}
function zoEkle(i) {
  const H = hrDm(); const Z = H.zindan; const x = Z && Z.icerik[i]; if (!x || !x.yaratik) return;
  if (x.eklendi && !confirm('Bu odanın yaratıkları zaten eklendi. Yeniden eklensin mi?')) return;
  const I = dm.ini; const sirada = I.liste[I.sira];
  const at = b => 1 + Math.floor(Math.random() * 20) + (b || 0);
  if (!I.liste.length) dm.karakterler.forEach(k => { const s = hesaplaK(k); I.liste.push({ ad: k.ch.ad || 'Oyuncu', deger: (() => { const b = s.inisiyatif + yorgunCeza(k.ch), m = iniMod24(k.ch), p = at(b), q = m === 'normal' ? p : at(b); return m === 'avantaj' ? Math.max(p, q) : Math.min(p, q); })(), bonus: s.inisiyatif, kid: k.id }); });
  const dolu = new Set(); hrDmJetonlar().forEach(j => { for (let a = 0; a < (j.boy || 1); a++) for (let c = 0; c < (j.boy || 1); c++) dolu.add((j.x + a) + ',' + (j.y + c)); });
  const hucre = (Z.oda[i] || []).map(n => [n % 1000, Math.floor(n / 1000)]);
  const yeni = [];
  x.yaratik.forEach(({ yad, adet }) => {
    const y = yaratikBul(yad); if (!y) return;
    const ayni = I.liste.filter(z => z.yad === y.ad).length + (H.bekleyen || []).filter(z => z.yad === y.ad).length; const bonus = yIni(y);
    for (let n = 1; n <= adet; n++) {
      const isim = `${y.ad} ${ayni + n}`;
      I.liste.push({ ad: isim, deger: at(bonus), bonus, hp: y.hp, maxhp: y.hp, zs: y.zs, not: `Oda ${i}`, yad: y.ad, durumlar: [] }); if (x.tur === 'son' && typeof efsBilgi === 'function' && efsBilgi(I.liste[I.liste.length - 1])) I.liste[I.liste.length - 1].inde = true;
      yeni.push(isim);
      const b = hrYaratikBoy(y.ad);
      const yer = hucre.find(([cx, cy]) => { for (let a = 0; a < b; a++) for (let c = 0; c < b; c++) if (dolu.has((cx + a) + ',' + (cy + c)) || !hucre.some(([p, q]) => p === cx + a && q === cy + c)) return false; return true; }) || hucre[0];
      if (yer) { H.konum[isim] = [yer[0], yer[1]]; for (let a = 0; a < b; a++) for (let c = 0; c < b; c++) dolu.add((yer[0] + a) + ',' + (yer[1] + c)); }
    }
  });
  iniSirala(); if (sirada) I.sira = Math.max(0, I.liste.indexOf(sirada)); else { I.sira = 0; I.tur = I.tur || 1; }
  x.eklendi = true;
  kayitEkle({ kim: 'DM', ne: `⚔ Oda ${i}: yaratıklar inisiyatife eklendi`, detay: yeni.join(', '), toplam: '⚔' });
  dmKaydet();
}
document.addEventListener('click', e => {
  if (typeof dm === 'undefined' || !HR.dmKok || !HR.dmKok.contains(e.target)) return;
  const t = e.target.closest('[data-zo]'); if (!t) return;
  const k = HR.dmKok; const p = k.querySelector('.hx-panel'); const H = hrDm();
  if (t.dataset.zo === 'panel') { if (!p.hidden && p.dataset.tur === 'zo') { p.hidden = true; return; } p.dataset.tur = 'zo'; p.innerHTML = zoPanel(); p.hidden = false; return; }
  const i = +t.dataset.i;
  if (t.dataset.zo === 'ekle') { zoEkle(i); ciz(); }
  else if (t.dataset.zo === 'ac' && H.zindan) {
    const L = new Set(H.zindan.oda[i] || []); const S = hsSet(H);
    if ([...L].some(n => S.has(n))) hsKapat(H, L); else hsAc(H, hsGorunen(H, (H.zindan.oda[i][0] || 0) % 1000, Math.floor((H.zindan.oda[i][0] || 0) / 1000)));
    HS.sonKonum = 'elle'; dmKaydet(); hrDmYenile();
  }
  const p2 = HR.dmKok && HR.dmKok.querySelector('.hx-panel'); if (p2 && !p2.hidden && p2.dataset.tur === 'zo') p2.innerHTML = zoPanel();
});

/* ======================= inisiyatif: gizli yaratıklar oyunculara gitmez ======================= */
if (typeof esIniGorunum === 'function') {
  const _i = esIniGorunum;
  esIniGorunum = function () {
    const v = _i.apply(this, arguments); if (!v || typeof dm === 'undefined') return v;
    const H = hrDm(); const I = dm.ini;
    let J = null; try { J = hrDmJetonlar(); } catch (e) { return v; }
    const gizli = new Set(hsDonuk(H, () => J.filter(j => !j.oyuncu && (j.gizli || (H.paylas !== false && typeof hsGorunurMu === 'function' && H.sis && !hsGorunurMu(H, j))))).map(j => j.ad));
    I.liste.forEach(x => { if (!x.kid && x.kat && x.kat !== shBu() && shListe().some(s => s.id === x.kat)) gizli.add(x.ad); }); // başka kattaki yaratık
    if (!gizli.size) return v;
    const yeni = []; let sira = -1;
    v.liste.forEach((x, i) => {
      if (!gizli.has(x.ad)) { if (i === I.sira) sira = yeni.length; yeni.push(x); }
      else if (i === I.sira) { sira = yeni.length; yeni.push({ ad: '❓ Bilinmeyen', deger: null, oyuncu: false, esId: null, saglik: '', can: null, durumlar: [] }); }
    });
    return Object.assign({}, v, { liste: yeni, sira: Math.max(0, sira) });
  };
}

/* ======================= işaret notu (tuzak açıklaması) DM'e görünsün ======================= */
if (typeof hrIsaretCiz === 'function') {
  const _c = hrIsaretCiz;
  hrIsaretCiz = function (k) {
    const r = _c.apply(this, arguments);
    const d = k._d; if (!d || !hxDmMi(k)) return r;
    const els = k.querySelectorAll('.hr-isaretler .hr-isaret');
    (d.isaretler || []).filter(m => HR_ISARET[m.t]).forEach((m, i) => { const el = els[i]; if (el && m.not) el.title += '\n' + m.not; });
    return r;
  };
}

/* ======================= ortam sesi ======================= */
const OS_TUR = {
  kapali: { ad: 'Kapalı', ikon: '🔇' }, oto: { ad: 'Havaya göre', ikon: '🌦' },
  yagmur: { ad: 'Yağmur', ikon: '🌧' }, firtina: { ad: 'Fırtına', ikon: '⛈' }, ruzgar: { ad: 'Rüzgâr', ikon: '💨' }, kar: { ad: 'Kar / tipi', ikon: '❄' },
  ates: { ad: 'Kamp ateşi', ikon: '🔥' }, dere: { ad: 'Dere / şelale', ikon: '🌊' }, demirci: { ad: 'Demirci', ikon: '⚒' }, zindan: { ad: 'Zindan / mağara', ikon: '🕳' }, meyhane: { ad: 'Meyhane', ikon: '🍺' }, orman: { ad: 'Orman', ikon: '🌲' },
};
const OS_ANAHTAR = 'dnd5e-ses-v1';
const OS = { ctx: null, ana: null, tur: '', dugum: [], zaman: [], ayar: { acik: false, seviye: 0.6 } };
try { Object.assign(OS.ayar, JSON.parse(localStorage.getItem(OS_ANAHTAR) || '{}')); } catch (e) { /* yok */ }
window._OS = OS;
OS.ayar.acik = false; // tarayıcı, sesi ancak kullanıcı tıklayınca başlatır
function osAyarKaydet() { try { localStorage.setItem(OS_ANAHTAR, JSON.stringify({ seviye: OS.ayar.seviye })); } catch (e) { /* yok */ } }
function osCoz(t, hava, zindanMi) {
  if (t !== 'oto') return OS_TUR[t] ? t : 'kapali';
  return { yagmur: 'yagmur', firtina: 'firtina', kar: 'kar', tipi: 'kar', ruzgar: 'ruzgar', sis: 'ruzgar' }[hava] || (zindanMi ? 'zindan' : 'kapali');
}
function osIstenen() {
  if (typeof dm !== 'undefined') { const H = hrDm(); return osCoz(H.ses || 'kapali', H.hava, !!H.zindan); }
  const h = typeof ES !== 'undefined' && ES.harita; return h && OS_TUR[h.ses] ? h.ses : 'kapali';
}
function osGurultu(ctx, tur) {
  const n = ctx.sampleRate * 3; const b = ctx.createBuffer(1, n, ctx.sampleRate); const d = b.getChannelData(0);
  let s = 0, b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    if (tur === 'kahve') { s = (s + 0.02 * w) / 1.02; d[i] = s * 3.5; }
    else if (tur === 'pembe') { b0 = 0.997 * b0 + w * 0.029591; b1 = 0.985 * b1 + w * 0.032534; b2 = 0.950 * b2 + w * 0.048056; d[i] = (b0 + b1 + b2 + w * 0.05) * 0.9; }
    else d[i] = w;
  }
  const src = ctx.createBufferSource(); src.buffer = b; src.loop = true; return src;
}
/* yankı: üretilmiş dürtü tepkisiyle konvolüsyon (sn, sönüm, ıslak) */
function osYanki(c, sn, sonum, islak) {
  const n = Math.floor(c.sampleRate * sn); const b = c.createBuffer(2, n, c.sampleRate);
  for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, sonum); }
  const v = c.createConvolver(); v.buffer = b; const g = c.createGain(); g.gain.value = islak; v.connect(g);
  const giris = c.createGain(); giris.connect(v); giris._cikis = g; giris.connect = (h) => g.connect(h); giris.disconnect = () => { try { g.disconnect(); v.disconnect(); } catch (e) { /* yok */ } };
  return giris;
}
function osPan(c, x) { if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, x)); return p; } return c.createGain(); }
function osDurdur(OS = window._OS) {
  OS.zaman.forEach(clearTimeout); OS.zaman = [];
  OS.dugum.forEach(n => { try { n.stop && n.stop(); } catch (e) { /* zaten */ } try { n.disconnect(); } catch (e) { /* yok */ } });
  OS.dugum = []; OS.tur = '';
}
function osBaslat(tur) { osMotor(tur, OS); }
/* aynı sesler hem ortam hem harita noktaları için: OS = { ctx, ana, tur, dugum, zaman } */
function osMotor(tur, OS) {
  osDurdur(OS); if (!OS.ctx || tur === 'kapali') return;
  const c = OS.ctx; const ana = OS.ana; const D = OS.dugum; OS.tur = tur;
  const kaynak = (renk, filtreler, kazanc) => { const s = osGurultu(c, renk); let son = s; D.push(s); filtreler.forEach(([t, f, q]) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; if (q) b.Q.value = q; son.connect(b); son = b; D.push(b); }); const g = c.createGain(); g.gain.value = kazanc; son.connect(g); g.connect(ana); D.push(g); s.start(); return g; };
  const lfo = (hedef, hiz, derinlik) => { const o = c.createOscillator(); o.frequency.value = hiz; const g = c.createGain(); g.gain.value = derinlik; o.connect(g); g.connect(hedef); o.start(); D.push(o, g); };
  const tekrar = (f, min, max) => { const t = () => { if (OS.tur !== tur) return; f(); OS.zaman.push(setTimeout(t, min + Math.random() * (max - min))); }; OS.zaman.push(setTimeout(t, min * Math.random())); };
  const tik = (frek, sure, kaz, tipi = 'highpass') => { const s = osGurultu(c, 'beyaz'); const b = c.createBiquadFilter(); b.type = tipi; b.frequency.value = frek; const g = c.createGain(); const t0 = c.currentTime; g.gain.setValueAtTime(kaz, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + sure); s.connect(b); b.connect(g); g.connect(ana); s.start(t0, Math.random() * 2); s.stop(t0 + sure + 0.05); };
  const ton = (f1, f2, sure, kaz, tip = 'sine') => { const o = c.createOscillator(); o.type = tip; const g = c.createGain(); const t0 = c.currentTime; o.frequency.setValueAtTime(f1, t0); o.frequency.exponentialRampToValueAtTime(f2, t0 + sure); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(kaz, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + sure); o.connect(g); g.connect(ana); o.start(t0); o.stop(t0 + sure + 0.05); };
  const gok = () => { const s = osGurultu(c, 'kahve'); const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 160; const g = c.createGain(); const t0 = c.currentTime; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(1.4, t0 + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.5 + Math.random() * 2); s.connect(b); b.connect(g); g.connect(ana); s.start(t0); s.stop(t0 + 6); };
  if (tur === 'yagmur' || tur === 'firtina') {
    kaynak('beyaz', [['highpass', 500], ['lowpass', 5000]], tur === 'firtina' ? 0.28 : 0.18);
    kaynak('pembe', [['lowpass', 900]], 0.25);
    tekrar(() => tik(2500 + Math.random() * 3000, 0.04, 0.08), 30, 160);
    if (tur === 'firtina') { const g = kaynak('pembe', [['bandpass', 400, 0.6]], 0.15); lfo(g.gain, 0.08, 0.12); tekrar(gok, 7000, 20000); }
  } else if (tur === 'ruzgar' || tur === 'kar') {
    const g = kaynak('pembe', [['bandpass', tur === 'kar' ? 500 : 700, 0.8]], tur === 'kar' ? 0.25 : 0.4);
    lfo(g.gain, 0.07, tur === 'kar' ? 0.15 : 0.3);
    const g2 = kaynak('beyaz', [['bandpass', 1600, 3]], 0.04); lfo(g2.gain, 0.13, 0.04);
  } else if (tur === 'ates') {
    kaynak('kahve', [['lowpass', 300]], 0.5);
    kaynak('beyaz', [['bandpass', 900, 0.5]], 0.015);
    tekrar(() => tik(1500 + Math.random() * 4000, 0.02 + Math.random() * 0.05, 0.25 + Math.random() * 0.3), 40, 400);
  } else if (tur === 'zindan') {
    /* mağara: uzun yankı, derin uğultu, tünel rüzgârı, yankılı damlalar, uzak zincir / taş / hırıltı */
    const yk = osYanki(c, 3.6, 2.4, 0.55); yk.connect(ana); D.push(yk);
    const ug = kaynak('kahve', [['lowpass', 110]], 0.42); lfo(ug.gain, 0.04, 0.12);
    const rz = kaynak('pembe', [['bandpass', 260, 2.2]], 0.05); lfo(rz.gain, 0.06, 0.045);
    const rz2 = kaynak('pembe', [['bandpass', 520, 5]], 0.018); lfo(rz2.gain, 0.09, 0.016);
    const damla = (gec) => {
      const t0 = c.currentTime + (gec || 0); const f = 1100 + Math.random() * 1500;
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f * 0.55, t0); o.frequency.exponentialRampToValueAtTime(f, t0 + 0.035);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
      const p = osPan(c, Math.random() * 1.6 - 0.8); o.connect(g); g.connect(p); p.connect(ana); p.connect(yk); o.start(t0); o.stop(t0 + 0.2);
    };
    tekrar(() => { damla(); if (Math.random() < 0.35) damla(0.4 + Math.random() * 0.5); }, 1400, 5200);
    tekrar(() => { // uzak zincir
      const t0 = c.currentTime; const p = osPan(c, Math.random() * 1.4 - 0.7); const n = 2 + Math.floor(Math.random() * 4);
      for (let k = 0; k < n; k++) [523, 1187, 1789, 2471, 3320].forEach((f, i) => { const o = c.createOscillator(); o.frequency.value = f * (0.97 + Math.random() * 0.06); const g = c.createGain(); const t = t0 + k * (0.09 + Math.random() * 0.12); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.018 / (i + 1), t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); o.connect(g); g.connect(p); o.start(t); o.stop(t + 0.4); });
      p.connect(yk); p.connect(ana);
    }, 16000, 42000);
    tekrar(() => { // düşen çakıl
      const t0 = c.currentTime; const p = osPan(c, Math.random() * 1.6 - 0.8); p.connect(yk);
      for (let k = 0; k < 3 + Math.floor(Math.random() * 4); k++) { const s = osGurultu(c, 'beyaz'); const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 600 + Math.random() * 1400; b.Q.value = 3; const g = c.createGain(); const t = t0 + k * (0.06 + Math.random() * 0.18); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12 / (k + 1), t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07); s.connect(b); b.connect(g); g.connect(p); s.start(t, Math.random() * 2); s.stop(t + 0.1); }
    }, 14000, 38000);
    tekrar(() => { // çok uzaktan bir hırıltı
      const t0 = c.currentTime; const o = c.createOscillator(); o.type = 'sawtooth'; const f = 55 + Math.random() * 25; o.frequency.setValueAtTime(f, t0); o.frequency.linearRampToValueAtTime(f * 1.25, t0 + 0.9); o.frequency.linearRampToValueAtTime(f * 0.8, t0 + 2.6);
      const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = 260; const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.8);
      const p = osPan(c, Math.random() < 0.5 ? -0.7 : 0.7); o.connect(b); b.connect(g); g.connect(p); p.connect(yk); o.start(t0); o.stop(t0 + 3);
    }, 45000, 110000);
  } else if (tur === 'meyhane') {
    /* meyhane: oda yankısı, konuşma uğultusu (sesli harf biçimli sesler), kadeh, kahkaha, şömine ve lavta ezgisi */
    const yk = osYanki(c, 1.3, 3, 0.35); yk.connect(ana); D.push(yk);
    kaynak('pembe', [['lowpass', 700]], 0.1);
    kaynak('kahve', [['lowpass', 250]], 0.22);
    const SESLI = [[730, 1090], [270, 2290], [300, 870], [530, 1840], [660, 1720], [490, 1350], [400, 2000]];
    const ses = (i) => {
      const o = c.createOscillator(); o.type = 'sawtooth'; const taban = i % 3 === 0 ? 210 + Math.random() * 40 : 105 + Math.random() * 35; o.frequency.value = taban;
      const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 7; const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 9;
      const g1 = c.createGain(), g2 = c.createGain(); g1.gain.value = 1; g2.gain.value = 0.45; const ag = c.createGain(); ag.gain.value = 0.0001;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
      const p = osPan(c, Math.random() * 1.8 - 0.9); const uz = 0.25 + Math.random() * 0.5;
      o.connect(f1); o.connect(f2); f1.connect(g1); f2.connect(g2); g1.connect(ag); g2.connect(ag); ag.connect(lp); lp.connect(p); p.connect(ana); p.connect(yk); o.start();
      D.push(o, f1, f2, g1, g2, ag, lp, p);
      const cumle = () => {
        if (OS.tur !== tur) return; let t = c.currentTime + 0.05; const hece = 3 + Math.floor(Math.random() * 9);
        for (let h = 0; h < hece; h++) {
          const v = SESLI[Math.floor(Math.random() * SESLI.length)]; const d = 0.09 + Math.random() * 0.16;
          f1.frequency.setTargetAtTime(v[0], t, 0.02); f2.frequency.setTargetAtTime(v[1], t, 0.02);
          o.frequency.setTargetAtTime(taban * (0.9 + Math.random() * 0.3) * (h === hece - 1 ? 0.85 : 1), t, 0.04);
          ag.gain.setTargetAtTime(0.05 * uz * (0.6 + Math.random() * 0.6), t, 0.015); ag.gain.setTargetAtTime(0.0001, t + d * 0.8, 0.02);
          t += d + (Math.random() < 0.2 ? 0.12 : 0.02);
        }
        OS.zaman.push(setTimeout(cumle, (t - c.currentTime) * 1000 + 300 + Math.random() * 2600));
      };
      OS.zaman.push(setTimeout(cumle, Math.random() * 1500));
    };
    for (let i = 0; i < 7; i++) ses(i);
    const kadeh = (gec) => { const t0 = c.currentTime + (gec || 0); const p = osPan(c, Math.random() * 1.6 - 0.8); p.connect(ana); p.connect(yk); [2637, 4123, 5310, 6810].forEach((f, i) => { const o = c.createOscillator(); o.frequency.value = f * (0.98 + Math.random() * 0.04); const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.035 / (i + 1), t0 + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.4 - i * 0.06); o.connect(g); g.connect(p); o.start(t0); o.stop(t0 + 0.45); }); };
    tekrar(() => { kadeh(); if (Math.random() < 0.5) kadeh(0.08 + Math.random() * 0.1); }, 2500, 9000);
    tekrar(() => { // kahkaha
      const t0 = c.currentTime; const o = c.createOscillator(); o.type = 'sawtooth'; const f = 180 + Math.random() * 90; const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 750; f1.Q.value = 5; const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1250; f2.Q.value = 6;
      const g = c.createGain(); g.gain.value = 0.0001; const p = osPan(c, Math.random() * 1.6 - 0.8); o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g); g.connect(p); p.connect(ana); p.connect(yk);
      const n = 4 + Math.floor(Math.random() * 4); for (let h = 0; h < n; h++) { const t = t0 + h * 0.16; o.frequency.setValueAtTime(f * (1.15 - h * 0.04), t); g.gain.setTargetAtTime(0.03 * (1 - h / (n + 2)), t, 0.01); g.gain.setTargetAtTime(0.0001, t + 0.08, 0.02); }
      o.start(t0); o.stop(t0 + n * 0.16 + 0.3);
    }, 9000, 26000);
    tekrar(() => tik(1800 + Math.random() * 3000, 0.02 + Math.random() * 0.04, 0.08 + Math.random() * 0.08), 200, 1400); // şömine
    tekrar(() => tik(180, 0.18, 0.18, 'lowpass'), 6000, 16000); // masaya konan kupa / tahta
    /* lavta ezgisi: D dorian, tel çekme sesi */
    const muz = c.createGain(); muz.gain.value = 1.1; muz.connect(ana); muz.connect(yk); D.push(muz);
    const tel = (f, t, uzun, kaz) => { const o = c.createOscillator(), o2 = c.createOscillator(); o.type = 'triangle'; o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * 1.003; const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.setValueAtTime(f * 6, t); b.frequency.exponentialRampToValueAtTime(f * 1.5, t + uzun); const g = c.createGain(); const g2 = c.createGain(); g2.gain.value = 0.25; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(kaz, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + uzun); o.connect(b); o2.connect(g2); g2.connect(b); b.connect(g); g.connect(muz); o.start(t); o2.start(t); o.stop(t + uzun + 0.05); o2.stop(t + uzun + 0.05); };
    const DIZI = [293.66, 329.63, 349.23, 392, 440, 493.88, 523.25, 587.33, 659.25];
    const sekiz = 0.27; let sonra = c.currentTime + 0.5, der = 4, olcu = 0;
    const KALIP = [[1, 1, 1, 1, 1, 1, 1, 1], [2, 0, 1, 1, 2, 0, 1, 1], [1, 1, 2, 0, 1, 1, 2, 0], [3, 0, 0, 1, 2, 0, 1, 1]];
    const bar = () => {
      if (OS.tur !== tur) return;
      while (sonra < c.currentTime + 1.5) {
        const sus = olcu % 24 >= 20; // ara sıra çalgıcı soluklanır
        if (!sus) {
          const k = KALIP[Math.floor(Math.random() * KALIP.length)];
          k.forEach((s, i) => { if (!s) return; der = Math.max(0, Math.min(DIZI.length - 1, der + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)])); if (olcu % 4 === 3 && i >= 6) der = 0; tel(DIZI[der], sonra + i * sekiz, s * sekiz + 0.5, 0.05); });
          tel(olcu % 2 ? 110 : 146.83, sonra, sekiz * 4 + 0.4, 0.05); tel(olcu % 2 ? 146.83 : 110, sonra + sekiz * 4, sekiz * 4 + 0.4, 0.04);
        }
        sonra += sekiz * 8; olcu++;
      }
      OS.zaman.push(setTimeout(bar, 500));
    };
    bar();
  } else if (tur === 'dere') {
    kaynak('pembe', [['bandpass', 650, 0.6]], 0.42); const g = kaynak('beyaz', [['bandpass', 2400, 0.7]], 0.07); lfo(g.gain, 0.23, 0.025); const g2 = kaynak('pembe', [['bandpass', 1200, 2]], 0.12); lfo(g2.gain, 0.41, 0.06);
    tekrar(() => { const f = 350 + Math.random() * 700; ton(f, f * (1.4 + Math.random() * 0.8), 0.06 + Math.random() * 0.05, 0.05); }, 60, 320);
  } else if (tur === 'demirci') {
    kaynak('kahve', [['lowpass', 260]], 0.3);
    tekrar(() => tik(1500 + Math.random() * 3000, 0.03, 0.1), 120, 700);
    tekrar(() => { const n = 3 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) OS.zaman.push(setTimeout(() => { const f = 1650 + Math.random() * 120; ton(f, f * 0.995, 0.5, 0.12, 'triangle'); ton(f * 2.72, f * 2.7, 0.3, 0.05); tik(2500, 0.03, 0.2); }, i * 620)); }, 3500, 7000);
  } else if (tur === 'orman') {
    const g = kaynak('pembe', [['bandpass', 800, 0.7]], 0.12); lfo(g.gain, 0.06, 0.08);
    tekrar(() => { const f = 2500 + Math.random() * 2500; const n = 1 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) OS.zaman.push(setTimeout(() => ton(f, f * (0.7 + Math.random() * 0.6), 0.12, 0.06), i * 160)); }, 1200, 5000);
  }
}
function osSeviye() { if (OS.ana) OS.ana.gain.value = Math.max(0, Math.min(1, OS.ayar.seviye)) * 0.9; }
function osAc() {
  try {
    if (!OS.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { alert('Bu tarayıcı ortam sesini desteklemiyor.'); return; } OS.ctx = new AC(); OS.ana = OS.ctx.createGain(); OS.ana.connect(OS.ctx.destination); }
    OS.ctx.resume(); OS.ayar.acik = true; osSeviye(); OS.tur = ''; osDenetle();
  } catch (e) { console.error(e); }
}
function osKapat() { OS.ayar.acik = false; osDurdur(); if (OS.ctx) OS.ctx.suspend(); }
function osDenetle() {
  const t = OS.ayar.acik ? osIstenen() : 'kapali';
  if (t !== (OS.tur || 'kapali')) osBaslat(t);
  document.querySelectorAll('.os-d').forEach(b => { const ist = osIstenen(); const nk = typeof osNoktaListe === 'function' && osNoktaListe().length > 0; const yok = ist === 'kapali' && !nk; const adi = ist === 'kapali' ? 'haritadaki sesler' : OS_TUR[ist].ad; b.textContent = OS.ayar.acik && !yok ? '🔊' : '🔇'; b.classList.toggle('bekliyor', !OS.ayar.acik && !yok); b.title = yok ? 'Ortam sesi: DM kapattı' : OS.ayar.acik ? `Ortam sesi: ${adi} (tıkla: ses ayarı)` : `Ortam sesi: ${adi} (tıkla: aç)`; b.hidden = yok && !OS.ayar.acik && typeof dm === 'undefined'; });
}
setInterval(() => { try { osDenetle(); } catch (e) { /* yok */ } }, 1000);
/* oyunculara giden haritaya ses türü */
if (typeof haritaGorunum === 'function') {
  const _g = haritaGorunum;
  haritaGorunum = function () { const d = _g.apply(this, arguments); if (d) { const H = hrDm(); d.ses = osCoz(H.ses || 'kapali', H.hava, !!H.zindan); } return d; };
}
/* rozet yanında ses düğmesi; DM zaman panelinde ses seçimi */
if (typeof hxCiz === 'function') {
  const _x = hxCiz;
  hxCiz = function (k) {
    const r = _x.apply(this, arguments);
    const rz = k.querySelector('.hv-rozet');
    if (rz && !rz.querySelector('.os-d')) { rz.insertAdjacentHTML('beforeend', '<button type="button" class="os-d" data-os="ac">🔇</button>'); }
    if (rz && rz.querySelector('.os-d') && rz.lastElementChild && !rz.lastElementChild.classList.contains('os-d')) rz.appendChild(rz.querySelector('.os-d'));
    osDenetle();
    return r;
  };
}
if (typeof hxZamanPanel === 'function') {
  const _z = hxZamanPanel;
  hxZamanPanel = function () {
    const H = hrDm(); const s = H.ses || 'kapali';
    return _z.apply(this, arguments).replace('<label class="hx-p-sat"><input type="checkbox" data-hv="isik"',
      `<div class="hx-p-et">🔊 Ortam sesi <small>(herkesin tarayıcısında çalar; her oyuncu kendi düğmesiyle açar)</small></div>
      <div class="hx-p-hava">${Object.entries(OS_TUR).map(([k, T]) => `<button type="button" class="dugme kucuk${s === k ? ' ana' : ''}" data-os-tur="${k}">${T.ikon} ${esc(T.ad)}</button>`).join('')}</div>
      <label class="hx-p-sat">Ses seviyesi (bu cihaz) <input type="range" min="0" max="1" step="0.05" value="${OS.ayar.seviye}" data-os-seviye></label>
      <label class="hx-p-sat"><input type="checkbox" data-hv="isik"`);
  };
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-os],[data-os-tur]'); if (!b) return;
  if (b.dataset.os === 'ac') { e.stopPropagation(); if (!OS.ayar.acik) osAc(); osDenetle(); osPopAc(b); return; }
  if (b.dataset.os === 'kapat') { e.stopPropagation(); osKapat(); osDenetle(); osPopKapat(); return; }
  if (b.dataset.osTur && typeof dm !== 'undefined') {
    const H = hrDm(); H.ses = b.dataset.osTur; dmKaydet(); if (H.ses !== 'kapali' && !OS.ayar.acik) osAc(); osDenetle(); hrDmYenile();
    const p = HR.dmKok && HR.dmKok.querySelector('.hx-panel'); if (p && !p.hidden && p.dataset.tur === 'zaman') p.innerHTML = hxZamanPanel();
  }
}, true);
document.addEventListener('input', e => { if (e.target.matches && e.target.matches('[data-os-seviye]')) { OS.ayar.seviye = +e.target.value; osSeviye(); osAyarKaydet(); document.querySelectorAll('[data-os-seviye]').forEach(i => { if (i !== e.target) i.value = OS.ayar.seviye; }); const y = document.querySelector('#os-pop .os-yuzde'); if (y) y.textContent = Math.round(OS.ayar.seviye * 100) + '%'; } });
/* ses düğmesinin açılır ayarı: seviye kaydırıcısı ve kapat */
function osPopKapat() { const p = document.getElementById('os-pop'); if (p) p.remove(); }
/* küçük pencereyi düğmenin yanına koyar: altta yer yoksa üstüne, hep ekranın içinde; ekran büyütmesi hesaba katılır */
function popYerles(p, b, orta) {
  const r = b.getBoundingClientRect(), q = p.getBoundingClientRect(), o = q.width / (p.offsetWidth || 1) || 1;
  const x = Math.max(6, Math.min(innerWidth - q.width - 6, orta ? r.left + r.width / 2 - q.width / 2 : r.left));
  const y = r.bottom + 6 + q.height <= innerHeight - 6 ? r.bottom + 6 : Math.max(6, r.top - q.height - 6);
  p.style.left = x / o + 'px'; p.style.top = Math.max(6, Math.min(innerHeight - q.height - 6, y)) / o + 'px';
}
function osPopAc(b) {
  osPopKapat(); const p = document.createElement('div'); p.id = 'os-pop';
  const ist = osIstenen();
  p.innerHTML = `<div class="os-p-bas">🔊 Ortam sesi<small>${ist === 'kapali' ? (typeof osNoktaListe === 'function' && osNoktaListe().length ? 'Haritadaki sesler: yaklaştıkça artar' : 'DM şu an ses seçmedi') : esc(OS_TUR[ist].ad)}</small></div>`
    + `<label class="os-p-sat"><span>🔈</span><input type="range" min="0" max="1" step="0.05" value="${OS.ayar.seviye}" data-os-seviye aria-label="Ses seviyesi"><span>🔊</span><b class="os-yuzde">${Math.round(OS.ayar.seviye * 100)}%</b></label>`
    + '<button type="button" class="dugme kucuk" data-os="kapat">🔇 Sesi kapat</button><small class="os-p-not">Bu ayar yalnızca bu cihazda geçerli.</small>';
  document.body.appendChild(p);
  popYerles(p, b, true);
}
document.addEventListener('pointerdown', e => { const p = document.getElementById('os-pop'); if (p && !p.contains(e.target) && !(e.target.closest && e.target.closest('.os-d'))) osPopKapat(); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') osPopKapat(); });
addEventListener('scroll', () => osPopKapat(), true);

/* oyuncu: harita (ve resmi) ilk açıldığında kendi jetonuna odaklan (sis açıkken ve telefonda) */
if (typeof hrGuncelle === 'function') {
  const _u4 = hrGuncelle;
  hrGuncelle = function (k, d, resim) {
    const r = _u4.apply(this, arguments);
    try {
      if (k === HR.oyKok && d && (d.sis || innerWidth <= 820) && k._g && (!d.resimId || resim)) {
        const anahtar = (d.resimId || '-') + (resim ? '+' : '');
        const benJ = (d.jetonlar || []).find(j => j.ben), yer = benJ ? benJ.x + ',' + benJ.y : '';
        if (k._odak !== anahtar) k._serbest = false;
        /* küçük harita kendi jetonunu izler */
        const p = document.getElementById('hr-oy'); if (p && p.classList.contains('mini') && k._benYer !== yer && !k._suruk) k._odak = '';
        k._benYer = yer;
        if (k._odak !== anahtar || (k._g !== k._odakG && !k._serbest)) {
          const ben = benJ; const R = hrRect(k);
          if (ben && R.width > 50) {
            const hc = Math.max(10, +d.hucre || 50); const z = Math.max(k._g.z, Math.min(1.2, 0.9 * Math.min(R.width, R.height) / (hc * 14)));
            k._g.z = z; k._g.x = R.width / 2 - ((+d.ox || 0) + (ben.x + 0.5) * hc) * z; k._g.y = R.height / 2 - ((+d.oy || 0) + (ben.y + 0.5) * hc) * z;
            /* jeton kenardaysa ekranın yarısı boş kalmasın: harita görünen alanı doldurur (araç çubuğuna pay) */
            const [W, H] = hrSahneBoyut(d), pay = p && p.classList.contains('mini') ? 0 : 76;
            const sinir = (v, boy, alan, a, b) => boy + a + b <= alan ? (alan - boy) / 2 : Math.min(a, Math.max(alan - boy - b, v));
            k._g.x = sinir(k._g.x, W * z, R.width, pay, pay); k._g.y = sinir(k._g.y, H * z, R.height, pay, pay);
            k._odak = anahtar; k._odakG = k._g; hrUygula(k);
          }
        }
      }
    } catch (e) { console.error(e); }
    return r;
  };
  document.addEventListener('click', e => { if (HR.oyKok && e.target.closest && e.target.closest('[data-hrz="0"]') && HR.oyKok.contains(e.target)) HR.oyKok._serbest = true; }, true);
}

/* ======================= duvar ve kapı çizme (DM) =======================
   H.duvarlar = [{ id, x1, y1, x2, y2, k: kapı mı, a: açık mı, t: tür }] — kare köşesi koordinatlarında (t yoksa düz duvar).
   Oyunculara gönderilmez; yalnızca görüş hattı ve sis hesabında kullanılır. */
const DV_TUR = {
  pencere: ['🪟', 'Pencere', 'Ötesinde yalnızca 10 ft görünür; içinden geçilemez'],
  gorunmez: ['🫧', 'Görünmez duvar', 'Ötesi görünür ama içinden geçilemez (güç alanı, camdan duvar)'],
  sahte: ['👻', 'Sahte duvar', 'Görüşü keser ama içinden yürünebilir (yanılsama)'],
  agac: ['🌲', 'Ağaçlık', 'İlk çizginin arkası görünür, ikincisinin görünmez; içinden yürünebilir']
};
const DV_MOD = { dvPencere: 'pencere', dvGorunmez: 'gorunmez', dvSahte: 'sahte', dvAgac: 'agac' };
/* çizim şekli: düz · serbest el · kutu · daire ; yapis: uçlar kare köşesine yapışsın (Alt basılıyken tersi) */
const DVC = { sekil: 'duz', yapis: true, tur: 'dvDuvar' };
const DVC_SEKIL = { duz: ['📏', 'Düz', 'Basıp sürükleyin'], serbest: ['✏', 'Serbest', 'Elle çizer gibi sürükleyin: mağara, kaya, kıvrımlı duvar'], kutu: ['⬜', 'Kutu', 'Köşeden köşeye sürükleyin: dört duvar birden'], daire: ['⚪', 'Daire', 'Ortasından dışa sürükleyin: kule, kuyu, sütun'] };
const dvYuv = n => Math.max(0, Math.round(n * 100) / 100);
/* kare köşesine ya da (serbestken) yakındaki duvar ucuna yapıştır: arada boşluk kalmasın */
function dvYapis(H, x, y, kare) {
  if (kare) return [Math.max(0, Math.round(x)), Math.max(0, Math.round(y))];
  let en = null, ed = 0.25; H.duvarlar.forEach(d => [[d.x1, d.y1], [d.x2, d.y2]].forEach(q => { const u = Math.hypot(q[0] - x, q[1] - y); if (u < ed) { ed = u; en = q; } }));
  return en ? [en[0], en[1]] : [dvYuv(x), dvYuv(y)];
}
function dvDaire([x, y], r) { if (r < 0.15) return [[x, y]]; const n = Math.max(16, Math.min(48, Math.round(r * 10))); const P = []; for (let i = 0; i < n; i++) { const a = 2 * Math.PI * (i + 0.5) / n; P.push([dvYuv(x + r * Math.cos(a)), dvYuv(y + r * Math.sin(a))]); } P.push(P[0]); return P; }
/* elle çizilen çizgiyi az sayıda düz parçaya indir (Douglas-Peucker) */
function dvSadelestir(P, pay) {
  const tut = new Uint8Array(P.length); tut[0] = tut[P.length - 1] = 1; const Y = [[0, P.length - 1]];
  while (Y.length) { const [a, b] = Y.pop(); let en = pay, ei = -1; const d = { x1: P[a][0], y1: P[a][1], x2: P[b][0], y2: P[b][1] }; for (let i = a + 1; i < b; i++) { const u = dvUzaklik(P[i][0], P[i][1], d); if (u > en) { en = u; ei = i; } } if (ei > 0) { tut[ei] = 1; Y.push([a, ei], [ei, b]); } }
  return P.filter((q, i) => tut[i]);
}
function dvDm() { const H = hrDm(); H.duvarlar = Array.isArray(H.duvarlar) ? H.duvarlar : []; return H; }
function dvDegisti(H) { H.duvarSurum = (H.duvarSurum || 0) + 1; if (typeof HS !== 'undefined') HS.gorA = ''; dmKaydet(); hrDmYenile(); }
function dvUzaklik(px, py, d) {
  const dx = d.x2 - d.x1, dy = d.y2 - d.y1; const L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((px - d.x1) * dx + (py - d.y1) * dy) / L)) : 0;
  return Math.hypot(px - (d.x1 + t * dx), py - (d.y1 + t * dy));
}
function dvYakin(H, px, py, sinir, sadeceKapi) {
  let en = null, ed = sinir;
  H.duvarlar.forEach(d => { if (sadeceKapi && !d.k) return; const u = dvUzaklik(px, py, d); if (u < ed) { ed = u; en = d; } });
  return en;
}
if (typeof hrKokOlustur === 'function') {
  const _k4 = hrKokOlustur;
  hrKokOlustur = function () {
    const k = _k4.apply(this, arguments);
    k.querySelector('.hr-jetonlar').insertAdjacentHTML('beforebegin', '<svg class="hr-duvar" xmlns="http://www.w3.org/2000/svg"></svg>');
    return k;
  };
}
function dvCiz(k) {
  const sv = k.querySelector('.hr-duvar'); if (!sv) return;
  const dmMi = hxDmMi(k);
  const d = k._d; if (!dmMi || !d) { if (sv._h) { sv._h = ''; sv.innerHTML = ''; } return; }
  const H = dvDm(); const h = Math.max(10, +d.hucre || 50), ox = +d.ox || 0, oy = +d.oy || 0;
  const [W, Hh] = hrSahneBoyut(d);
  const arac = !!(k._mod && k._mod.startsWith('dv'));
  const html = H.duvarlar.map(s => {
    const x1 = ox + s.x1 * h, y1 = oy + s.y1 * h, x2 = ox + s.x2 * h, y2 = oy + s.y2 * h;
    const T = !s.k && DV_TUR[s.t]; const sinif = s.k ? (s.a ? 'kapi acik' : 'kapi') : T ? 'duvar dv-' + s.t : 'duvar';
    return `<line class="${sinif}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><title>${s.k ? (s.a ? 'Açık kapı (✋ ile tıkla: kapat)' : 'Kapalı kapı (✋ ile tıkla: aç)') : T ? T[1] + ': ' + T[2] : 'Duvar'}</title></line>`;
  }).join('') + (arac ? H.duvarlar.filter(s => !s.g).flatMap(s => [[s.x1, s.y1], [s.x2, s.y2]]).map(([x, y]) => `<circle cx="${ox + x * h}" cy="${oy + y * h}" r="${Math.max(3, h * 0.08)}"/>`).join('') : '');
  const anahtar = W + 'x' + Hh + h + ':' + html + (arac ? 'a' : '');
  if (sv._h !== anahtar) { sv._h = anahtar; sv.setAttribute('width', W); sv.setAttribute('height', Hh); sv.setAttribute('viewBox', `0 0 ${W} ${Hh}`); sv.innerHTML = html; }
  sv.classList.toggle('arac', arac);
  sv.style.setProperty('--dvk', Math.max(3, h * 0.12) + 'px');
  k.classList.toggle('dv-boya', arac);
}
if (typeof hxCiz === 'function') {
  const _x5 = hxCiz;
  hxCiz = function (k) { const r = _x5.apply(this, arguments); try { dvCiz(k); const p = k.querySelector('.hx-panel'); if (hxDmMi(k) && !p.hidden && p.dataset.tur === 'dv') { const y = dvPanel(k); if (p._h !== y) { p._h = y; p.innerHTML = y; } } } catch (e) { console.error(e); } return r; };
}
if (typeof hxAracHTML === 'function') {
  const _a5 = hxAracHTML;
  hxAracHTML = function (k, dmMi) {
    const h = _a5.apply(this, arguments); if (!dmMi) return h;
    return h.replace('<button type="button" data-hx="temizle"', `<button type="button" class="${k._mod && k._mod.startsWith('dv') ? 'aktif' : ''}" data-dv="panel" title="Duvar ve kapı çiz (görüş hattı bunlara uyar)">🧱</button><button type="button" data-hx="temizle"`);
  };
}
function dvPanel(k) {
  const H = dvDm(); const m = k._mod;
  const mod = (v, a, t) => `<button type="button" class="dugme kucuk${m === v ? ' ana' : ''}" data-dv-mod="${v}" title="${t}">${a}</button>`;
  const kapi = H.duvarlar.filter(d => d.k).length;
  return `<div class="hx-p-bas"><b>🧱 Duvar ve kapı</b><button type="button" data-hx="kapat" title="Kapat">×</button></div>
    <div class="hx-p-sat">${mod('dvDuvar', '🧱 Duvar çiz', 'Düz duvar: görüşü ve geçişi keser')}${mod('dvKapi', '🚪 Kapı çiz', 'Kapı parçası çizin; ✋ modunda tıklayınca açılıp kapanır')}${mod('dvSil', '✂ Sil', 'Tıkladığınız duvarı siler; serbest çizim, kutu ve daire bütün olarak silinir (Shift: yalnızca o parça)')}</div>
    <div class="hx-p-sat dv-turler">${Object.entries(DV_MOD).map(([v, t]) => mod(v, `<i class="dv-renk ${t}"></i>${DV_TUR[t][0]} ${DV_TUR[t][1]}`, DV_TUR[t][2])).join('')}</div>
    ${m === 'dvSil' || m === 'dvKapi' ? '' : `<div class="hx-p-sat dv-sekil"><small>Şekil:</small>${Object.entries(DVC_SEKIL).map(([v, [i, a, t]]) => `<button type="button" class="dugme kucuk${DVC.sekil === v ? ' ana' : ''}" data-dv-sekil="${v}" title="${t}">${i} ${a}</button>`).join('')}</div><p class="hx-p-not">${DVC_SEKIL[DVC.sekil][2]}.</p>`}
    ${m === 'dvSil' || (m !== 'dvKapi' && DVC.sekil === 'serbest') ? '' : `<label class="hx-p-sat" title="Kapalıyken uçlar istediğiniz yere konur, yakındaki duvar ucuna yapışır"><input type="checkbox" data-dv-yapis${DVC.yapis ? ' checked' : ''}> Uçlar kare köşesine yapışsın <small>(Alt basılıyken tersi)</small></label>`}
    ${DV_MOD[m] ? `<p class="hx-p-not"><b>${DV_TUR[DV_MOD[m]][0]} ${DV_TUR[DV_MOD[m]][1]}:</b> ${DV_TUR[DV_MOD[m]][2]}.</p>` : ''}
    <div class="hx-p-sat"><small>${new Set(H.duvarlar.filter(d => !d.k).map(d => d.g || d.id)).size} duvar · ${kapi} kapı</small>${H.duvarlar.length ? '<button type="button" class="dugme kucuk" data-dv="temizle">Tümünü sil</button>' : ''}</div>
    <label class="hx-p-sat" title="Siz jetonları her zaman istediğiniz yere taşıyabilirsiniz"><input type="checkbox" data-dv-engel${H.duvarEngel === false ? '' : ' checked'}> Oyuncular duvardan ve kapalı kapıdan geçemesin</label>
    <p class="hx-p-not">Duvarı haritadaki duvar çizgisinin üstünden geçerek çizin; mağara gibi düzensiz yerlerde ✏ Serbest'i seçin. Görüş hattı (🌫 panelinde) çizdiğiniz duvarların arkasını göstermez. Kapalı kapı görüşü keser; ✋ modunda kapıya tıklayınca açılır ya da kapanır. Duvarları yalnızca siz görürsünüz.</p>
    ${H.gorusModu === 'hat' && H.sis ? '' : '<p class="hx-p-not"><b>Not:</b> Duvarların işe yaraması için 🌫 panelinde savaş sisini açıp Görüş: "Görüş hattı" seçin.</p>'}`;
}
document.addEventListener('click', e => {
  if (typeof dm === 'undefined' || !HR.dmKok || !HR.dmKok.contains(e.target)) return;
  const t = e.target.closest('[data-dv],[data-dv-mod],[data-dv-sekil]'); if (!t) return;
  const k = HR.dmKok; const p = k.querySelector('.hx-panel'); const H = dvDm();
  if (t.dataset.dvSekil) { DVC.sekil = t.dataset.dvSekil; if (!/^dv/.test(k._mod || '')) k._mod = DVC.tur; }
  else if (t.dataset.dvMod) { k._mod = k._mod === t.dataset.dvMod ? '' : t.dataset.dvMod; if (k._mod && k._mod !== 'dvSil' && k._mod !== 'dvKapi') DVC.tur = k._mod; if (HR.arac) HR.arac = null; if (typeof HX !== 'undefined') HX.secEsya = null; }
  else if (t.dataset.dv === 'panel') { if (!p.hidden && p.dataset.tur === 'dv') { p.hidden = true; if (k._mod && k._mod.startsWith('dv')) k._mod = ''; } else { p.dataset.tur = 'dv'; p.hidden = false; if (!(k._mod && k._mod.startsWith('dv'))) k._mod = 'dvDuvar'; } }
  else if (t.dataset.dv === 'temizle') { if (confirm(`Tüm duvar ve kapılar (${H.duvarlar.length}) silinsin mi?`)) { H.duvarlar = []; dvDegisti(H); } }
  p._h = ''; if (!p.hidden && p.dataset.tur === 'dv') { p._h = dvPanel(k); p.innerHTML = p._h; }
  hxCiz(k);
});
if (typeof hxBas === 'function') {
  const _b5 = hxBas;
  hxBas = function (k, e) {
    if (!hxDmMi(k) || !k._g || !k._d) return _b5.apply(this, arguments);
    const m = k._mod || '';
    if (e.target.closest && e.target.closest('.hx-arac, .hx-panel, .hv-rozet, .hr-zoom, .hr-esya-arac')) return _b5.apply(this, arguments);
    const d = k._d, h = Math.max(10, +d.hucre || 50), ox = +d.ox || 0, oy = +d.oy || 0;
    const nokta = ev => { const [px, py] = hrSahneNokta(k, ev); return [(px - ox) / h, (py - oy) / h]; };
    const H = dvDm();
    if (!m) {
      if (e.target.closest && e.target.closest('.hr-jeton, .hr-esya')) return _b5.apply(this, arguments);
      if (HR.arac) return _b5.apply(this, arguments);
      const [gx, gy] = nokta(e); const kp = dvYakin(H, gx, gy, 0.3, true);
      if (kp) { e.preventDefault(); hrBirakinca(e, ev => { if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) > 14) return; kp.a = !kp.a; kayitEkle({ kim: 'DM', ne: kp.a ? '🚪 Kapı açıldı' : '🚪 Kapı kapandı', detay: '', toplam: '🚪' }); dvDegisti(H); }); return true; }
      return _b5.apply(this, arguments);
    }
    if (!m.startsWith('dv')) return _b5.apply(this, arguments);
    if (e.pointerType === 'mouse' && e.button !== 0) return true;
    e.preventDefault();
    if (m === 'dvSil') { hrBirakinca(e, () => { const [gx, gy] = nokta(e); const s = dvYakin(H, gx, gy, 0.4, false); if (s) { H.duvarlar = H.duvarlar.filter(x => x !== s && (e.shiftKey || !s.g || x.g !== s.g)); dvDegisti(H); } }); return true; }
    const kapi = m === 'dvKapi'; const S = kapi ? 'duz' : DVC.sekil; const [b0, b1] = nokta(e);
    const nk = ev => { const [x, y] = nokta(ev); return dvYapis(H, x, y, S !== 'serbest' && DVC.yapis !== !!ev.altKey); };
    const bas = S === 'serbest' ? dvYapis(H, b0, b1, false) : nk(e); let P = [bas];
    const on = document.createElementNS('http://www.w3.org/2000/svg', 'g'); const sinif = 'on ' + (kapi ? 'kapi' : DV_MOD[m] ? 'duvar dv-' + DV_MOD[m] : 'duvar');
    k.querySelector('.hr-duvar').appendChild(on);
    const guncelle = () => { on.innerHTML = P.slice(1).map((q, i) => `<line class="${sinif}" x1="${ox + P[i][0] * h}" y1="${oy + P[i][1] * h}" x2="${ox + q[0] * h}" y2="${oy + q[1] * h}"/>`).join(''); };
    const hareket = ev => {
      if (S === 'serbest') { const [x, y] = nokta(ev); const s = P[P.length - 1]; if (P.length > 3000 || Math.hypot(x - s[0], y - s[1]) < 0.06) return; P.push([dvYuv(x), dvYuv(y)]); }
      else { const q = nk(ev); P = S === 'kutu' ? [bas, [q[0], bas[1]], q, [bas[0], q[1]], bas] : S === 'daire' ? dvDaire(bas, Math.hypot(q[0] - bas[0], q[1] - bas[1])) : [bas, q]; }
      guncelle();
    };
    const son = ev => {
      window.removeEventListener('pointermove', hareket); window.removeEventListener('pointerup', son); window.removeEventListener('pointercancel', son);
      on.remove(); if (ev.type === 'pointercancel') return;
      if (S === 'serbest' && P.length > 1) { const s = P[P.length - 1]; const kapanir = P.length > 8 && Math.hypot(s[0] - bas[0], s[1] - bas[1]) < 0.4; P[P.length - 1] = kapanir ? bas : dvYapis(H, s[0], s[1], false); P = dvSadelestir(P, 0.07); }
      const L = []; for (let i = 1; i < P.length; i++) if (P[i - 1][0] !== P[i][0] || P[i - 1][1] !== P[i][1]) L.push([P[i - 1], P[i]]);
      if (!L.length) return;
      if (H.duvarlar.length + L.length > 4000) { alert('En fazla 4000 duvar parçası çizilebilir.'); return; }
      const kok = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      L.forEach(([p, q], i) => { const yd = { id: kok + (i ? '-' + i : ''), x1: p[0], y1: p[1], x2: q[0], y2: q[1], k: kapi, a: false }; if (DV_MOD[m]) yd.t = DV_MOD[m]; if (L.length > 1) yd.g = kok; H.duvarlar.push(yd); });
      dvDegisti(H);
    };
    window.addEventListener('pointermove', hareket); window.addEventListener('pointerup', son); window.addEventListener('pointercancel', son);
    return true;
  };
}

/* oyuncu: haritadan kendi jeton görselini seç */
if (typeof hxAracHTML === 'function') {
  const _a6 = hxAracHTML;
  hxAracHTML = function (k, dmMi) {
    const h = _a6.apply(this, arguments); if (dmMi || typeof ch === 'undefined') return h;
    return h.replace('<button type="button" data-hx="temizle"', `<button type="button" data-jg-oy title="Jeton görselimi seç / ayarla">🖼</button><button type="button" data-hx="temizle"`);
  };
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-jg-oy]'); if (!b || typeof ch === 'undefined' || typeof dm !== 'undefined') return;
  if (ch.gorsel && !confirm('Jeton görselinizi değiştirmek için Tamam\'a basın. (Kaldırmak için karakter formundaki Kişilik bölümünü kullanın.)')) return;
  grSec(256, true).then(v => { if (!v) return; ch.gorsel = v; kaydet(); try { ciz(); } catch (er) { /* yok */ } hrOyYenile(); });
});

/* ======================= oyunculara gösterilen sahne (outermost sarmalayıcılar) ======================= */
if (typeof dmKaydet === 'function') {
  const _dk = dmKaydet;
  dmKaydet = function () { if (SH.icinde) { SH.kaydet = true; return; } return _dk.apply(this, arguments); };
}
if (typeof hrDmYenile === 'function') {
  const _y = hrDmYenile;
  hrDmYenile = function () { if (SH.icinde) { SH.yenile = true; return; } return _y.apply(this, arguments); };
}
if (typeof haritaGorunum === 'function') {
  const _g7 = haritaGorunum;
  haritaGorunum = function () { const a = arguments, t = this; return shYayinIle(() => _g7.apply(t, a)); };
}
if (typeof haritaDmMesaj === 'function') {
  const _m7 = haritaDmMesaj;
  haritaDmMesaj = function () { const a = arguments, t = this; const r = shYayinIle(() => _m7.apply(t, a)); if (shYayinda()) dmKaydet(); return r; };
}
if (typeof esIniGorunum === 'function') {
  const _i7 = esIniGorunum;
  esIniGorunum = function () { const a = arguments, t = this; return shYayinIle(() => _i7.apply(t, a)); };
}
document.addEventListener('change', e => { if (typeof dm !== 'undefined' && e.target.matches && e.target.matches('[data-sh-takip]')) { dm.sahneTakip = e.target.checked; if (dm.sahneTakip) shGoster(dm.sahneAktif || ''); dmKaydet(); shYenile(); ciz(); } });

/* ======================= sol araç çubuğu: 4 yazılı grup + yanda açılan alt menü ======================= */
const HXG = {
  tasi: ['✋', 'Taşı', 'Jetonları sürükleyin, boş yeri sürükleyerek haritayı kaydırın.'],
  ciz: ['✏', 'Çiz', 'Haritaya serbest çizin; oyuncular da çizebilir.'],
  olc: ['📏', 'Ölç', 'Mesafe ölçün ya da büyü alanı şablonu koyun.'],
  koy: ['📦', 'Yerleştir', 'Eşya, not iğnesi, merdiven ve işaret koyun.'],
  gor: ['👁', 'Görüş', 'Savaş sisi, duvar ve kapılar. Ayarları yalnızca siz görürsünüz.']
};
/* araç menüsü haritanın altından taşıyorsa yukarı kayar; sığmıyorsa kendi içinde kayar */
function hxAltSigdir(k) {
  const m = k.querySelector('.hx-alt'), a = k.getBoundingClientRect(); if (!m || !a.height) return;
  m.style.marginTop = m.style.maxHeight = m.style.overflowY = ''; const r = m.getBoundingClientRect(), o = r.height / (m.offsetHeight || 1) || 1;
  const ust = Math.max(a.top, 0) + 6, alt = Math.min(a.bottom, innerHeight) - 6; if (r.bottom <= alt || alt - ust < 120) return;
  if (r.height > alt - ust) { m.style.maxHeight = (alt - ust) / o + 'px'; m.style.overflowY = 'auto'; }
  m.style.marginTop = (Math.max(ust, alt - r.height) - r.top) / o + 'px';
}
if (typeof hxCiz === 'function') { const _c = hxCiz; hxCiz = function (k) { const r = _c.apply(this, arguments); if (k && k._alt) hxAltSigdir(k); return r; }; }
function hxGrupAktif(k) { const m = k._mod || ''; return m === 'olc' || (typeof HR !== 'undefined' && HR.sablon && HR.sablon.kok === k) ? 'olc' : m === 'kalem' || m === 'silgi' ? 'ciz' : m === 'esya' || m === 'igne' ? 'koy' : /^(sis|dv)/.test(m) ? 'gor' : 'tasi'; }
if (typeof hxAracHTML === 'function') {
  const _a7 = hxAracHTML;
  hxAracHTML = function (k, dmMi) {
    const tmp = document.createElement('div'); tmp.innerHTML = _a7.apply(this, arguments);
    const al = s => { const b = tmp.querySelector(s); return b ? b.outerHTML : ''; };
    const ak = hxGrupAktif(k); const acik = k._alt || '';
    const tasi = tmp.querySelector('[data-mod=""]'); if (tasi) { tasi.classList.add('hx-g'); tasi.innerHTML = '<span>✋</span><small>Taşı</small>'; tasi.classList.toggle('aktif', ak === 'tasi'); tasi.title = HXG.tasi[2]; }
    const g = (key, ic) => !ic ? '' : `<div class="hx-gk"><button type="button" class="hx-g${ak === key ? ' aktif' : ''}${acik === key ? ' acik' : ''}" data-hxg="${key}" title="${esc(HXG[key][2])}" aria-expanded="${acik === key}"><span>${HXG[key][0]}</span><small>${HXG[key][1]}</small></button>${acik === key ? `<div class="hx-alt" role="menu"><b>${HXG[key][0]} ${HXG[key][1]}</b><small class="hx-alt-not">${esc(HXG[key][2])}</small>${ic}</div>` : ''}</div>`;
    const sat = (html, ad) => html ? html.replace('</button>', ` <em>${ad}</em></button>`).replace('<button ', '<button data-hxs="1" ') : '';
    const renk = HV_RENKLER.map(r => `<button type="button" class="hx-alt-renk${r === k._renk ? ' aktif' : ''}" data-hx-renk="${r}" style="background:${r}" title="Renk ${r}"></button>`).join('');
    const kalin = HV_KALIN.map(n => `<button type="button" class="hx-alt-kalin${n === k._kalin ? ' aktif' : ''}" data-hx-kalin="${n}" title="${n}px"><i style="width:${n + 2}px;height:${n + 2}px"></i></button>`).join('');
    const ciz = sat(al('[data-mod="kalem"]'), 'Kalem') + sat(al('[data-mod="silgi"]'), 'Silgi') + `<div class="hx-alt-sat">${renk}</div><div class="hx-alt-sat">Kalınlık ${kalin}</div>` + sat(al('[data-hx="temizle"]'), dmMi ? 'Tüm çizimleri sil' : 'Çizimlerimi sil');
    const koy = dmMi ? sat(al('[data-mod="esya"]'), 'Eşya (sandık, çadır…)') + '<button type="button" data-hxs="1" data-ign="koy">📌 <em>Not iğnesi</em></button><button type="button" data-hxs="1" data-ign="merdiven">🪜 <em>Merdiven (başka kata geçiş)</em></button>' + (typeof masaPopAc === 'function' ? '<button type="button" data-hxs="1" data-masa-pop="harita">📍 <em>İşaretler (Harita penceresi)</em></button>' : '') : '';
    const gor = dmMi ? sat(al('[data-hs="panel"]'), 'Savaş sisi') + sat(al('[data-dv="panel"]'), 'Duvar ve kapı') + sat(al('[data-zo="panel"]'), 'Zindan odaları') : '';
    return `${tasi ? tasi.outerHTML : ''}${g('ciz', ciz)}${g('olc', typeof olcAltHTML === 'function' ? olcAltHTML(k, dmMi) : '')}${g('koy', koy)}${g('gor', gor)}${al('[data-jg-oy]').replace('>🖼<', ' class="hx-g"><span>🖼</span><small>Görselim</small><')}`;
  };
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-hxg], .hx-arac [data-mod=""], .hx-alt [data-hs], .hx-alt [data-dv], .hx-alt [data-zo], .hx-alt [data-mod="esya"], .hx-alt [data-masa-pop], .hx-alt [data-ign]');
  if (!b) return; const k = b.closest('.hr-alan'); if (!k) return;
  const key = b.dataset.hxg;
  if (key) {
    k._alt = k._alt === key ? '' : key;
    if (key === 'olc' && k._alt && k._mod !== 'olc') { k._mod = 'olc'; if (typeof HR !== 'undefined' && HR.arac) HR.arac = null; hxPanelKapat(k); }
    if (key === 'ciz' && k._alt && !/^(kalem|silgi)$/.test(k._mod || '')) { k._mod = 'kalem'; if (typeof HR !== 'undefined' && HR.arac) { HR.arac = null; if (hxDmMi(k) && typeof ciz === 'function') ciz(); } hxPanelKapat(k); }
    hxCiz(k); return;
  }
  k._alt = ''; setTimeout(() => hxCiz(k), 0); // bir araç seçildi: alt menü kapanır, panel açılır
}, true);

/* grup merdivenle ayrıldıysa kimin nerede olduğu */
function shAyriYazi() {
  const S = {}; Object.keys(dm.kisiSahne || {}).forEach(k => { const c = dm.karakterler.find(x => x.ch && (x.ch.esId || 'ad:' + x.ch.ad) === k), ad = shSahneAd(dm.kisiSahne[k]); if (c && ad) (S[ad] = S[ad] || []).push(c.ch.ad); });
  return Object.keys(S).length > 1 ? Object.entries(S).map(([a, L]) => `<b>${esc(a)}</b>: ${esc(L.join(', '))}`).join(' · ') : '';
}
