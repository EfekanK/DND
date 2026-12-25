/* Arayüz: form oluşturma, olay yönetimi, kaydetme/yükleme */
'use strict';

const DEPO_ANAHTAR = 'dnd5e-karakter-v1';
let ch = null;

const esc = t => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const secenekler = (liste, secili, bos) => (bos !== undefined ? `<option value="">${esc(bos)}</option>` : '') +
  liste.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(secili) ? ' selected' : ''}>${esc(t)}</option>`).join('');
const beceriAd = b => BECERILER[b] ? `${BECERILER[b].ad} (${YETENEK_KISA[BECERILER[b].y]})` : b;

function yolAyarla(obj, yol, deger) {
  const p = yol.split('.');
  let o = obj;
  for (let i = 0; i < p.length - 1; i++) {
    const anahtar = p[i];
    if (o[anahtar] === undefined || o[anahtar] === null) o[anahtar] = /^\d+$/.test(p[i + 1]) ? [] : {};
    o = o[anahtar];
  }
  o[p[p.length - 1]] = deger;
}
function yolOku(obj, yol) { return yol.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj); }

let kayitKapali = false;
let aktifId = null;
function kaydet() {
  if (kayitKapali) return;
  const k = kutuphaneOku();
  if (!aktifId) aktifId = kutuphaneId();
  const g = k.liste.find(x => x.id === aktifId);
  if (g) { g.ch = ch; g.guncel = Date.now(); } else k.liste.push({ id: aktifId, ch, guncel: Date.now() });
  k.aktif = aktifId;
  kutuphaneYaz(k);
}
function yukle() {
  const k = kutuphaneOku();
  const g = k.liste.find(x => x.id === k.aktif) || k.liste[0];
  if (!g) return null;
  aktifId = g.id;
  if (!localStorage.getItem(KUTUPHANE_ANAHTAR)) kutuphaneYaz(k);
  return Object.assign(yeniKarakter(), g.ch);
}
/* ---------- karakter kütüphanesi penceresi */
/* üst çubukta seçili sürüm yeni karaktere de uygulanır */
function surumlu(k) { if (K24(ch) && !K24(k)) { kuralDegistir(k, '2024'); const ap = ARKAPLANLAR[k.arkaplan]; if (k.ad && ap.yetenekler) k.apBonus = { tur: '21', iki: ap.yetenekler.includes('INT') ? 'INT' : ap.yetenekler[0], bir: ap.yetenekler.find(y => y !== (ap.yetenekler.includes('INT') ? 'INT' : ap.yetenekler[0])) }; } return k; }
function kuralCiz() { document.querySelectorAll('[data-kural-sec]').forEach(b => { const v = b.dataset.kuralSec === (ch.kural || '2014'); b.classList.toggle('aktif', v); b.setAttribute('aria-pressed', v); }); }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-kural-sec]'); if (!b || b.dataset.kuralSec === (ch.kural || '2014')) return; if (typeof ES !== 'undefined' && !ES.dmMi && ES.durum === 'acik') { alert('Bir oturuma bağlısın: DM bu oturumu ' + ((ch.kural || '2014') === '2024' ? '5.5 (2024)' : '2014') + ' kurallarıyla oynatıyor. Sürümü değiştirmek için önce oturumdan ayrıl.'); return; } kuralDegistir(ch, b.dataset.kuralSec); ciz(true); });
function yeniKayit(yeniCh) { kayitKapali = false; aktifId = null; ch = yeniCh; ciz(true); }
function kutuphaneHTML() {
  const k = kutuphaneOku();
  const satir = g => {
    let ozet = '';
    try { const c = Object.assign(yeniKarakter(), g.ch), s = hesapla(c); ozet = `${s.alt.ad || s.irk.ad} ${sinifYazi(s)}`; } catch (e) { ozet = '?'; }
    const aktif = g.id === aktifId && !kayitKapali;
    return `<li class="kt-satir${aktif ? ' aktif' : ''}">${typeof portreHTML === 'function' ? portreHTML(g.ch) : ''}<div class="kt-bilgi"><b>${esc(g.ch.ad || 'Adsız karakter')}</b><small>${esc(ozet)}${g.guncel ? ' · ' + new Date(g.guncel).toLocaleDateString('tr-TR') : ''}</small></div>
      <div class="kt-dugmeler">${aktif ? '<span class="kt-acik">açık</span>' : `<button type="button" class="dugme ana" data-kt="ac" data-id="${g.id}">Aç</button>`}<button type="button" class="dugme" data-kt="kopya" data-id="${g.id}" title="Kopyasını oluştur">Kopyala</button><button type="button" class="dugme tehlike" data-kt="sil" data-id="${g.id}">Sil</button></div></li>`;
  };
  return `<h3>📚 Karakterlerim</h3><p class="modal-alt">${k.liste.length} karakter bu tarayıcıda kayıtlı. Her değişiklik otomatik kaydedilir.${kayitKapali ? ' <b>Örnek modundasınız: şu an açık karakter kaydedilmiyor.</b>' : ''}</p>
    <ul class="kt-liste">${k.liste.slice().sort((a, b) => (b.guncel || 0) - (a.guncel || 0)).map(satir).join('') || '<li class="kt-satir">Henüz karakter yok.</li>'}</ul>
    <div class="kt-alt"><button type="button" class="dugme ana" data-kt="ornek">✚ Yeni karakter</button><button type="button" class="dugme" data-kt="ice">📂 Dosyadan yükle</button></div>
    <div class="kt-yedek"><b>Tam yedek</b><p>Tüm karakterleri ve DM paneli verilerini tek dosyaya kaydeder; başka bilgisayara taşımak ya da tarayıcı verisi silinmeden önce saklamak için kullanın.</p>
      <button type="button" class="dugme" data-kt="yedekAl">💾 Tüm verileri yedekle</button><button type="button" class="dugme" data-kt="yedekYukle">📂 Yedekten geri yükle</button></div>`;
}
function kutuphaneAc() { document.getElementById('modal-icerik').innerHTML = kutuphaneHTML(); document.getElementById('modal').hidden = false; }
function kutuphaneEylem(eylem, id) {
  const k = kutuphaneOku();
  const g = k.liste.find(x => x.id === id);
  if (eylem === 'ac' && g) { kayitKapali = false; aktifId = id; ch = Object.assign(yeniKarakter(), g.ch); document.getElementById('modal').hidden = true; ciz(true); return; }
  if (eylem === 'kopya' && g) { k.liste.push({ id: kutuphaneId(), ch: Object.assign(JSON.parse(JSON.stringify(g.ch)), { ad: (g.ch.ad || 'Adsız') + ' (kopya)' }), guncel: Date.now() }); kutuphaneYaz(k); }
  if (eylem === 'sil' && g) {
    if (!confirm(`"${g.ch.ad || 'Adsız karakter'}" silinsin mi? Bu geri alınamaz (önce "Dosyaya kaydet" ya da tam yedek alabilirsiniz).`)) return;
    k.liste = k.liste.filter(x => x.id !== id); kutuphaneYaz(k);
    if (id === aktifId) { const s0 = k.liste[0]; aktifId = s0 ? s0.id : null; ch = s0 ? Object.assign(yeniKarakter(), s0.ch) : yeniKarakter(); ciz(true); }
  }
  if (eylem === 'yeni') { document.getElementById('modal').hidden = true; yeniKayit(surumlu(yeniKarakter())); return; }
  if (eylem === 'ornek') { hizliAc(); return; }
  if (eylem === 'ice') { document.getElementById('modal').hidden = true; document.getElementById('dosya').click(); return; }
  if (eylem === 'yedekAl') { kaydet(); tamYedekAl(); return; }
  if (eylem === 'yedekYukle') { tamYedekDosyaSec(); return; }
  kutuphaneAc();
}

/* ------------------------------------------------------------ FORM */
function alan(etiket, icerik, ipucu) {
  return `<label class="alan"><span class="etiket">${etiket}</span>${icerik}${ipucu ? `<small>${ipucu}</small>` : ''}</label>`;
}
function sec(k, liste, bos) { return `<select data-k="${k}">${secenekler(liste, yolOku(ch, k) ?? '', bos)}</select>`; }
function metin(k, ph = '') { return `<input type="text" data-k="${k}" value="${esc(yolOku(ch, k))}" placeholder="${esc(ph)}">`; }
function sayi(k, min, max) { return `<input type="number" data-k="${k}" value="${esc(yolOku(ch, k))}" min="${min}" max="${max}">`; }
function uzunMetin(k, ph = '', satir = 3) { return `<textarea data-k="${k}" rows="${satir}" placeholder="${esc(ph)}">${esc(yolOku(ch, k))}</textarea>`; }

function beceriSecimleri(k, adet, liste, haric, baslik) {
  if (!adet) return '';
  let h = '';
  for (let i = 0; i < adet; i++) {
    const mevcut = (yolOku(ch, k) || [])[i] || '';
    const ops = liste.filter(b => b === mevcut || !haric.includes(b)).map(b => [b, beceriAd(b)]);
    h += `<select data-k="${k}.${i}">${secenekler(ops, mevcut, '— seç —')}</select>`;
  }
  return alan(baslik, `<div class="coklu">${h}</div>`);
}

function formOlustur(s) {
  const irk = s.irk, alt = s.alt, sinif = s.sinif;
  const h = [];

  /* 1. Temel */
  h.push(`<section class="kart"><h2><span>1</span> Temel Bilgiler</h2><div class="izgara">
    ${alan('Karakter adı', metin('ad', 'ör. Aelar Galanodel'))}
    ${alan('Oyuncu adı', metin('oyuncu'))}
    ${alan(s.ekSiniflar.length ? `Ana sınıf seviyesi (toplam ${s.toplamSeviye})` : 'Seviye', sec('seviye', Array.from({ length: 20 }, (_, i) => [i + 1, `${i + 1}. seviye`])))}
    ${alan('Hizalanım', sec('hizalanim', HIZALANIMLAR.map(x => [x, x])))}
    ${alan('Tecrübe puanı (TP)', metin('xp'))}
  </div></section>`);

  /* 2. Irk */
  let irkEk = '';
  if (s.serbestBonusAyar) {
    const sb = s.serbestBonusAyar;
    let x = '';
    for (let i = 0; i < sb.adet; i++) x += sec(`serbestBonus.${i}`, YETENEKLER.filter(y => !(sb.haric || []).includes(y)).map(y => [y, YETENEK_AD[y]]), '— seç —');
    irkEk += alan(`+${sb.miktar} yetenek artışı (${sb.adet} farklı yetenek)`, `<div class="coklu">${x}</div>`);
  }
  if (irk.ejderSoyu) irkEk += alan('Ejder soyu', sec('ejder', Object.entries(EJDER_SOYLARI).map(([k, v]) => [k, `${v.ad} — ${v.hasar}`]), '— seç —'));
  if (alt.irkCantrip) irkEk += alan('Irk cantrip\'i (Büyücü listesi)', sec('irkCantrip', BUYULER.filter(b => b.seviye === 0 && b.siniflar.includes(alt.irkCantrip.sinif)).map(b => [b.ad, b.ad]), '— seç —'));
  if (alt.feat) {
    const hc = hunerCoz(ch.irkHuner || ''); const anah = hc.h ? hc.anahtar : '';
    const ops = hunerListesi(ch, alt.kokenFeat).filter(([k]) => k !== s.ap.feat).sort((a, b) => a[1].ad.localeCompare(b[1].ad, 'tr')).map(([k, v]) => [k, `${v.ad} (${k.replace(/\b\w/g, c => c.toUpperCase())})${v.epik ? ' · epik, 19. seviye' : ''}`]);
    const elle = String(ch.irkHuner || '').trim() && !hc.h ? `<option value="" selected>${esc(ch.irkHuner)} (katalogda yok)</option>` : '';
    const artis = hc.h && hc.h.artis && hc.h.artis.length > 1 ? `<select data-irk-huner-yet>${secenekler(hc.h.artis.map(y => [y, YETENEK_AD[y]]), hc.yet || '', '— +1 yetenek seç —')}</select>` : '';
    irkEk += alan('Başlangıç hüneri (feat)', `<div class="coklu"><select data-irk-huner>${elle}${secenekler(ops, anah, elle ? undefined : '— hüner seç —')}</select>${artis}</div>${hc.h ? `<small class="huner-acik">${esc(hc.h.aciklama)}</small>${hunerSecimHTML(hc)}` : ''}`);
  }
  if (irk.boySecim) irkEk += alan('Boyut', sec('turBoy', [['', 'Orta'], ['Küçük', 'Küçük']]));
  if (irk.yetenekSecim && (alt.irkBuyuleri || irk.irkBuyuleri)) irkEk += alan('Tür büyülerinin yeteneği', sec('turYetenek', ['INT', 'WIS', 'CHA'].map(y => [y, YETENEK_AD[y]]), `Önerilen: ${YETENEK_AD[alt.irkBuyuYetenek || irk.irkBuyuYetenek]}`));
  const turAd = irk.kural ? 'Tür' : 'Irk';
  const bonusYazi = YETENEKLER.filter(y => s.irkBonus[y]).map(y => `${YETENEK_KISA[y]} ${isaret(s.irkBonus[y])}`).join(', ') || '—';
  h.push(`<section class="kart"><h2><span>2</span> ${turAd}</h2><div class="izgara">
    ${alan(turAd, sec('irk', Object.entries(IRKLAR).filter(([, v]) => (v.kural || '2014') === (ch.kural || '2014')).map(([k, v]) => [k, `${v.ad} (${v.en})`])))}
    ${Object.keys(irk.altirklar).length > 1 ? alan(irk.kural ? 'Soy' : 'Alt ırk', sec('altirk', Object.entries(irk.altirklar).map(([k, v]) => [k, `${v.ad} (${v.en})`]))) : ''}
    ${irkEk}
  </div><p class="bilgi">${irk.kural ? 'Yetenek artışı geçmişten gelir (5. bölüm)' : 'Irk yetenek bonusları'}: <b>${bonusYazi}</b> · Hız: <b>${alt.hiz || irk.hiz} ft</b> · Boyut: <b>${s.boyut}</b></p></section>`);

  /* 3. Sınıf */
  let sinifEk = '';
  const altSiniflar = Object.entries(sinif.altsiniflar).map(([k, v]) => [k, `${v.ad} (${v.en})`]);
  sinifEk += alan(`${sinif.altSinifAd} <em>(${sinif.altSinifSeviye}. seviyede)</em>`, sec('altsinif', altSiniflar, '— seç —'),
    s.seviye < sinif.altSinifSeviye ? `${sinif.altSinifSeviye}. seviyeye kadar etkin olmaz.` : '');
  if (s.stilListe) sinifEk += alan('Savaş stili', sec('stil', s.stilListe.map(k => [k, SAVAS_STILLERI[k].ad]), '— seç —'));
  if (s.stil2 !== undefined && s.altVar('fighter', 'champion') && s.sinifSv('fighter') >= (s.k24 ? 7 : 10)) sinifEk += alan('Ek savaş stili', sec('stil2', (s.k24 ? S24_STIL.map(k => [k, SAVAS_STILLERI[k]]) : Object.entries(SAVAS_STILLERI).filter(([, v]) => !v.kural)).filter(([k]) => k !== ch.stil).map(([k, v]) => [k, v.ad]), '— seç —'));
  if (s.manevraSayi && typeof MANEVRALAR !== 'undefined') {
    const sec2 = ch.manevralar || []; const dolu = sec2.filter(id => MANEVRALAR[id]).length >= s.manevraSayi;
    sinifEk += `<div class="alan manevra-sec"><span class="etiket">Savaş manevraları <em>(${sec2.filter(id => MANEVRALAR[id]).length}/${s.manevraSayi} seçildi · KZ ${s.manevraKZ})</em></span><div class="manevra-liste">${manevraListe(ch).map(([id, M]) => { const v = sec2.includes(id); return `<label class="kutu${!v && dolu ? ' soluk' : ''}" title="${esc(M.aciklama)}"><input type="checkbox" data-manevra="${id}"${v ? ' checked' : ''}${!v && dolu ? ' disabled' : ''}> <span class="ka-link" data-manevra-bilgi="${id}" title="Açıklamayı göster">${esc(M.ad)}</span></label>`; }).join('')}</div><small class="ipucu">Savaş Ustası 3. seviyede 3, 7./10./15. seviyede 2'şer manevra daha öğrenir (Martial Adept hüneri +2). Seçtikleriniz zar panelinde düğme olarak çıkar.</small></div>`;
  }
  (s.secimGruplari || []).forEach(G => {
    const g = secGrup(G.id, s.k24); const sec2 = ((ch.secimler || {})[G.id] || []); const dolu = G.secili.length >= G.sayi && G.sayi > 1;
    sinifEk += `<div class="alan manevra-sec secim-grup"><span class="etiket">${esc(G.ad)} <em>(${G.secili.length}/${G.sayi} seçildi${G.sayi === 1 ? ' · tek seçim' : ''})</em></span><div class="manevra-liste">${Object.entries(g.secenekler).map(([k, O]) => {
      const v = G.secili.includes(k); const neden = secimOnKosul(O.on, s, ch); const kapali = !v && (dolu || !!neden);
      return `<label class="kutu${kapali ? ' soluk' : ''}" title="${esc(neden ? neden + ' — ' : '')}${esc(O.aciklama)}"><input type="${G.sayi === 1 ? 'radio' : 'checkbox'}" name="secim-${G.id}" data-secim="${G.id}:${k}"${v ? ' checked' : ''}${kapali ? ' disabled' : ''}> <span class="ka-link" data-bilgi="${esc(O.ad)}" data-bilgi-alt="${esc(G.ad + (neden ? ' · ' + neden : ''))}" data-bilgi-metin="${esc(O.aciklama)}" title="Açıklamayı göster">${esc(O.ad)}</span>${neden && !v ? ` <small>(${esc(neden)})</small>` : ''}</label>`;
    }).join('')}</div></div>`;
    if (sec2.length > G.secili.length) sinifEk += `<small class="ipucu">⚠ ${esc(G.ad)}: bazı seçimler artık geçerli değil (seviye/ön koşul) ve sayılmıyor.</small>`;
  });
  Object.entries(s.buyuSecim || {}).forEach(([gid, B]) => {
    const g = secGrup(gid, s.k24); const aday = g.aday(B.blok, ch);
    const gruplu = {}; aday.forEach(a => { const l = (BUYU_BUL[a] || {}).seviye || 0; (gruplu[l] = gruplu[l] || []).push(a); });
    const ops = mevcut => `<option value="">— seç —</option>${Object.keys(gruplu).sort((x, y) => x - y).map(l => `<optgroup label="${+l ? l + '. seviye' : 'Cantrip'}">${gruplu[l].sort((x, y) => x.localeCompare(y)).map(a => `<option value="${esc(a)}"${a === mevcut ? ' selected' : ''}>${esc(a)}</option>`).join('')}</optgroup>`).join('')}`;
    const kayit = (ch.secimler || {})[gid] || B.L;
    let x = '';
    for (let i = 0; i < B.n; i++) { const v = B.L.includes(kayit[i]) ? kayit[i] : (B.L[i] && !kayit.length ? B.L[i] : ''); x += `<span class="secim-buyu"><select data-secim-buyu="${gid}:${i}">${ops(v)}</select>${v ? ` <button type="button" class="buyu-ad" data-detay="${esc(v)}" title="Açıklamayı göster">ⓘ</button>` : ''}</span>`; }
    sinifEk += `<div class="alan manevra-sec secim-grup"><span class="etiket">${esc(g.ad)} <em>(${B.L.length}/${B.n} seçildi)</em></span><div class="coklu">${x}</div><small class="ipucu">${esc(g.ipucu || '')}</small></div>`;
  });
  { const gr = (s.ozellikler || []).filter(g => /^(Sınıf:|Çok sınıf:)/.test(g.baslik) || (s.sinif && g.baslik.startsWith(s.sinif.altSinifAd + ':')) || Object.values(sinifTablo(ch)).some(k => k.altSinifAd && g.baslik.startsWith(k.altSinifAd + ':')));
    if (gr.length) sinifEk += `<div class="alan sinif-oz"><span class="etiket">Sınıf özellikleri <em>(adına tıklayın: açıklama)</em></span>${gr.map(g => `<div class="sinif-oz-grup"><b>${esc(g.baslik)}</b> ${g.liste.map(o => `<span class="ka-link oz-cip" data-bilgi="${esc(o.ad)}" data-bilgi-alt="${esc(g.baslik + (o.seviye ? ' · ' + o.seviye + '. seviye' : ''))}" data-bilgi-metin="${esc(o.aciklama || '')}">${o.seviye ? `<small>${o.seviye}</small> ` : ''}${esc(o.ad)}</span>`).join('')}</div>`).join('')}</div>`; }
  if (s.altS && s.altS.ejderAtasi) sinifEk += alan('Ejder atası', sec('ejderAtasi', Object.entries(EJDER_SOYLARI).map(([k, v]) => [k, `${v.ad} — ${v.hasar}`]), '— seç —'));
  if (s.altS && s.altS.araziSecimi) sinifEk += alan('Çember arazisi', sec('arazi', Object.entries(araziTablo(ch)).map(([k, v]) => [k, v.ad]), '— seç —'));
  if (s.altS && s.altS.druidCantrip) sinifEk += alan('Druid cantrip\'i', sec('druidCantrip', BUYULER.filter(b => b.seviye === 0 && b.siniflar.includes('D')).map(b => [b.ad, b.ad]), '— seç —'));
  sinifEk += alan('Can puanı yöntemi', sec('hpYontem', [['ortalama', 'Sabit (ortalama) artış'], ['manuel', 'Elle gir (zarla atılmış)']]));
  if (ch.hpYontem === 'manuel') sinifEk += alan('Maksimum CP', sayi('hpManuel', 1, 999), `Ortalama ile: ${s.hpOrtalama}`);
  h.push(`<section class="kart"><h2><span>3</span> Sınıf</h2><div class="izgara">
    ${alan(s.ekSiniflar.length ? 'Ana sınıf (ilk sınıf)' : 'Sınıf', sec('sinif', Object.entries(sinifTablo(ch)).map(([k, v]) => [k, `${v.ad} (${v.en})`])))}
    ${sinifEk}
  </div><p class="bilgi">Can zarı: <b>${s.canZari}</b> · Kurtarma zarları: <b>${sinif.kurtarma.map(y => YETENEK_AD[y]).join(', ')}</b> · Maks. CP: <b>${s.hp}</b>${s.ekSiniflar.length ? ` · Toplam seviye: <b>${s.toplamSeviye}</b>` : ''}</p>
  ${cokSinifBolumu(s)}</section>`);

  /* 4. Yetenek puanları */
  let girdiler = '';
  const yontem = ch.yontem;
  if (yontem === 'pointbuy') {
    girdiler = YETENEKLER.map(y => `<td>${sec('puanlar.' + y, [8, 9, 10, 11, 12, 13, 14, 15].map(v => [v, `${v} (${POINT_BUY_MALIYET[v]})`]))}</td>`).join('');
  } else if (yontem === 'standard' || yontem === 'roll') {
    const havuz = yontem === 'standard' ? STANDART_DIZI : (ch.zarlar || []);
    girdiler = YETENEKLER.map(y => `<td>${sec('puanlar.' + y, [...new Set(havuz)].sort((a, b) => b - a).map(v => [v, v]), '—')}</td>`).join('');
  } else {
    girdiler = YETENEKLER.map(y => `<td>${sayi('puanlar.' + y, 3, 20)}</td>`).join('');
  }
  let yontemBilgi = '';
  if (yontem === 'pointbuy') yontemBilgi = `<p class="bilgi ${s.pointBuyHarcanan > 27 ? 'hata' : ''}">Harcanan: <b>${s.pointBuyHarcanan} / 27</b> puan (kalan ${27 - s.pointBuyHarcanan}). Parantez içindeki değer maliyettir.</p>`;
  if (yontem === 'standard') yontemBilgi = '<p class="bilgi">15, 14, 13, 12, 10, 8 değerlerini yeteneklere birer kez dağıtın.</p>';
  if (yontem === 'roll') yontemBilgi = `<p class="bilgi"><button type="button" class="dugme kucuk" data-eylem="zar">🎲 4d6 at (en düşük atılır)</button> Atılan: <b>${(ch.zarlar || []).join(', ') || '—'}</b></p>`;
  const asiSatir = s.asiSayisi ? `<tr><th>Yetenek Puanı Artışı</th>${YETENEKLER.map(y => `<td>${sayi('asi.' + y, 0, 10)}</td>`).join('')}</tr>` : '';
  h.push(`<section class="kart"><h2><span>4</span> Yetenek Puanları</h2>
    ${alan('Yöntem', sec('yontem', [['pointbuy', 'Puan satın alma (27 puan)'], ['standard', 'Standart dizi'], ['roll', 'Zar atma (4d6)'], ['manual', 'Elle giriş']]))}
    ${yontemBilgi}
    <table class="yetenek-tablo"><tr><th></th>${YETENEKLER.map(y => `<th>${YETENEK_AD[y]}</th>`).join('')}</tr>
    <tr><th>Temel</th>${girdiler}</tr>
    <tr><th>${irk.kural ? 'Geçmiş' : 'Irk'}</th>${YETENEKLER.map(y => `<td>${s.irkBonus[y] ? isaret(s.irkBonus[y]) : '—'}</td>`).join('')}</tr>
    ${asiSatir}
    <tr class="toplam"><th>Toplam</th>${YETENEKLER.map(y => `<td><b>${s.puan[y]}</b> <span class="mod">(${isaret(s.mod[y])})</span></td>`).join('')}</tr></table>
    ${s.asiSayisi ? `<p class="bilgi">${s.asiSayisi} Yetenek Puanı Artışı hakkı var (${s.siniflar.filter(c => c.sinif.asi.some(l => l <= c.sv)).map(c => `${c.sinif.ad} seviye ${c.sinif.asi.filter(l => l <= c.sv).join(', ')}`).join('; ')}). Dağıtılan: <b>${s.asiToplam} / ${s.asiButce}</b>. Hüner alınan her hak için 2 puan düşülür.</p>` : ''}
    ${s.asiSayisi || (ch.hunerler || '').trim() ? hunerBolumu(s) : ''}
  </section>`);

  /* 5. Arka plan & beceriler */
  const ap = s.ap;
  let apEk = '';
  if (ap.ozel) {
    apEk += beceriSecimleri('beceri.ozelArkaplan', 2, TUM_BECERILER, [], 'Arka plan becerileri (2)');
    apEk += alan('Arka plan özelliği adı', metin('ozelArkaplanOzellik', 'ör. Gezgin Tüccar'));
  }
  if (ap.yetenekler) {
    const A = ch.apBonus || {}; const yo = haric => ap.yetenekler.filter(y => y !== haric).map(y => [y, YETENEK_AD[y]]);
    apEk += alan('Yetenek artışı', `<div class="coklu">${sec('apBonus.tur', [['21', '+2 ve +1'], ['111', 'Üçüne de +1']])}${A.tur === '111' ? '' : sec('apBonus.iki', yo(), '+2 — seç —') + sec('apBonus.bir', yo(A.iki), '+1 — seç —')}</div>`, ap.yetenekler.map(y => YETENEK_AD[y]).join(', '));
    const hc = hunerCoz(k24FeatAd(ap.feat));
    apEk += alan('Köken hüneri', `<b>${esc(hc.h.ad)}</b><small class="huner-acik">${esc(hc.h.aciklama)}</small>${hunerSecimHTML(hc)}`);
  }
  const sabit = s.sabitBeceriler;
  const secilmis = k => (ch.beceri[k] || []).filter(Boolean);
  const digerleri = haricK => [...sabit, ...['sinif', 'irk', 'yedek', 'ekAlt', 'bilgi'].filter(k => k !== haricK).flatMap(secilmis)];
  let becEk = '';
  becEk += beceriSecimleri('beceri.sinif', s.sinifBeceriSayisi, sinif.beceriListesi, digerleri('sinif'), `Sınıf becerileri (${s.sinifBeceriSayisi} adet)`);
  becEk += beceriSecimleri('beceri.irk', s.irkBeceriSayisi, s.irkBeceriListe, digerleri('irk'), `${irk.kural ? 'Tür' : 'Irk'} becerileri (${s.irkBeceriSayisi} adet${s.irkBeceriListe === TUM_BECERILER ? ', serbest' : ''})`);
  becEk += beceriSecimleri('beceri.yedek', s.yedekSayisi, TUM_BECERILER, digerleri('yedek'), 'Çakışan beceri yerine (serbest)');
  if (s.ekAltBeceri) becEk += beceriSecimleri('beceri.ekAlt', s.ekAltBeceri.sayi, s.ekAltBeceri.liste, digerleri('ekAlt'), `Alt sınıf becerileri (${s.ekAltBeceri.sayi})`);
  if (s.bilgiSayisi) becEk += beceriSecimleri('beceri.bilgi', s.bilgiSayisi, ['arcana', 'history', 'nature', 'religion'], digerleri('bilgi'), 'Bilginin Kutsaması (uzmanlık + çift bonus)');
  if (s.uzmanlikSayisi) {
    const yet = Object.keys(s.beceriKaynak);
    let x = '';
    for (let i = 0; i < s.uzmanlikSayisi; i++) {
      const mevcut = (ch.beceri.uzmanlik || [])[i] || '';
      const ops = yet.map(b => [b, beceriAd(b)]);
      if (sinif.hirsizAletiUzmanlik) ops.push(['thieves', 'Hırsız aletleri']);
      x += `<select data-k="beceri.uzmanlik.${i}">${secenekler(ops, mevcut, '— seç —')}</select>`;
    }
    becEk += alan(`Uzmanlık (Expertise) — ${s.uzmanlikSayisi} adet`, `<div class="coklu">${x}</div>`, 'Yalnızca yeterli olduğunuz beceriler listelenir.');
  }
  h.push(`<section class="kart"><h2><span>5</span> ${s.k24 ? 'Geçmiş' : 'Arka Plan'} ve Beceriler</h2><div class="izgara">
    ${alan(s.k24 ? 'Geçmiş' : 'Arka plan', sec('arkaplan', Object.entries(ARKAPLANLAR).filter(([, v]) => (v.kural || '2014') === (ch.kural || '2014')).map(([k, v]) => [k, v.ozel ? v.ad : `${v.ad} (${v.en})`])))}
    ${apEk}
  </div>
  <p class="bilgi">Sabit beceriler: <b>${sabit.map(beceriAd).join(', ') || '—'}</b>${ap.araclar.length ? ` · Araçlar: <b>${ap.araclar.join(', ')}</b>` : ''}</p>
  <div class="izgara">${becEk}</div></section>`);

  /* 6. Ekipman */
  let ustalikH = '';
  if (s.ustalikSayi) {
    const ad = id => { const w = SILAHLAR.find(x => x.id === id); return `${w.ad} — ${USTALIK[SILAH_USTALIK[id]].ad}`; };
    let x = ''; for (let i = 0; i < s.ustalikSayi; i++) { const v = (ch.ustalik || [])[i] || ''; x += `<select data-k="ustalik.${i}">${secenekler(s.ustalikAday.filter(id => id === v || !(ch.ustalik || []).includes(id)).map(id => [id, ad(id)]), v, '— silah seç —')}</select>`; }
    ustalikH = `<h3 class="bs-baslik">Silah ustalığı (Weapon Mastery)</h3>${alan(`Ustalaştığın silahlar (${s.ustalik.length}/${s.ustalikSayi})`, `<div class="coklu">${x}</div>`, 'Uzun dinlenmede değiştirilebilir. Etkisi, silahı aşağıdan kuşanınca saldırı notlarında ve Özellikler listesinde görünür.')}${s.ustalik.length ? `<ul class="ustalik-liste">${[...new Set(s.ustalik.map(id => SILAH_USTALIK[id]))].map(k => `<li><b>${USTALIK[k].ad}</b> (${k24FeatAd(k)}): ${esc(USTALIK[k].aciklama(s))}</li>`).join('')}</ul>` : ''}`;
  }
  const silahGrup = (kat, tur, baslik) => `<div class="silah-grup"><h4>${baslik}</h4>${SILAHLAR.filter(w => w.kat === kat && w.tur === tur && (!w.k24 || s.k24)).map(w => silahKural(w, ch)).map(w => {
    const uz = s.silahP.has(w.kat) || s.silahP.has(w.id);
    const oz = esyaOzet(w.ad);
    const etiket = w.ozl.map(o => o.split(':')[0]).map(o => OZELLIK_AD[o] || '').filter(Boolean).join(', ');
    return `<div class="silah-satir"><label class="kutu ${uz ? '' : 'soluk'}" title="${esc(oz ? oz.metin : '')}"><input type="checkbox" data-silah="${esc(w.id)}"${(ch.silahlar || []).includes(w.id) ? ' checked' : ''}> ${esc(w.ad)}${etiket ? ` <em class="silah-ozl">${esc(etiket)}</em>` : ''} <small>${w.zar}${w.menzil ? ' · ' + w.menzil : ''}</small></label><button type="button" class="bilgi-d" data-esya="${esc(w.ad)}" title="Açıklama">ⓘ</button></div>`;
  }).join('')}</div>`;
  h.push(`<section class="kart"><h2><span>6</span> Ekipman</h2>
  ${ekipmanBolumleri(s)}
  <h3 class="bs-baslik">Kuşanılanlar</h3><div class="izgara">
    ${alan('Zırh', sec('zirh', ZIRHLAR.map(z => [z.id, z.tur === 'none' ? z.ad : `${z.ad} — ZS ${z.zs}${z.cevSinir === null ? ' + ÇEV' : z.cevSinir ? ' + ÇEV (en çok 2)' : ''} (${ZIRH_TUR_AD[z.tur]})${s.zirhP.has(z.tur) ? '' : ' ⚠'}`])), s.zirh.tur !== 'none' ? `${esc(esyaOzet(s.zirh.ad)?.metin || '')} <button type="button" class="bilgi-d" data-esya="${esc(s.zirh.ad)}" title="Açıklama">ⓘ</button>` : 'Zırhsız ZS = 10 + ÇEV (sınıf özellikleri değiştirebilir).')}
    ${alan('Kalkan', `<label class="kutu"><input type="checkbox" data-k="kalkan"${ch.kalkan ? ' checked' : ''}> Kalkan (+2 ZS)${s.zirhP.has('shield') ? '' : ' ⚠ yeterlilik yok'}</label> <button type="button" class="bilgi-d" data-esya="Kalkan" title="Açıklama">ⓘ</button>`)}
  </div>
  ${ustalikH}
  <p class="bilgi">Silahlar (soluk olanlarda yeterliliğiniz yok). ⓘ düğmesi silahın açıklamasını açar; üzerine gelince kısa özet görünür.</p>
  <div class="silahlar">${silahGrup('simple', 'melee', 'Basit yakın dövüş')}${silahGrup('simple', 'ranged', 'Basit menzilli')}${silahGrup('martial', 'melee', 'Savaş yakın dövüş')}${silahGrup('martial', 'ranged', 'Savaş menzilli')}</div>
  ${buyuluEsyaBolumu(s)}
  ${yoldasBolumu(s)}
  <div class="izgara">
    <div>${alan('Diğer ekipman (her satıra bir eşya)', uzunMetin('ekipman', '', 6), 'Adet için başa sayı yazın: "20 ok", "3 iyileşme iksiri".')}
    ${yukBilgi(s)}
    <div class="esya-ekle"><input type="text" id="form-yeni-esya" list="esya-oneri" placeholder="Katalogdan eşya ekle (ör. Meşale)"><button type="button" class="dugme kucuk" data-eylem="formEsyaEkle">Ekle</button></div>
    <p class="bilgi">${(ch.ekipman || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean).map(x => `<button type="button" class="esya-cip" data-esya="${esc(x)}">${esc(x)}</button>`).join(' ') || 'Eşyaya tıklayınca özellikleri görünür.'}</p>
    <label class="kutu"><input type="checkbox" data-k="esyaAciklamaPdf"${ch.esyaAciklamaPdf !== false ? ' checked' : ''}> PDF'e ekipman açıklamaları sayfasını ekle</label></div>
    <div>${alan('Para', `<div class="para">${['pp', 'gp', 'ep', 'sp', 'cp'].map(p => `<span>${{ pp: 'PP', gp: 'AP', ep: 'EP', sp: 'GP', cp: 'BP' }[p]} ${sayi('para.' + p, 0, 99999)}</span>`).join('')}</div>`, 'PP platin · AP altın · EP elektrum · GP gümüş · BP bakır')}
    ${alan(`Ek diller (virgülle) — ${s.ekDilSayisi} seçim hakkı`, metin('diller', 'ör. Cüce dili, Ejder dili'), `Sabit: ${s.dillerSabit.join(', ')}`)}
    ${alan('Seçilen araç / müzik aleti / oyun takımı', metin('araclar', 'ör. Lavta, Zar takımı'), s.araclar.filter(a => a !== (ch.araclar || '').trim()).join(', ') || '')}</div>
  </div></section>`);

  /* 7. Büyüler */
  h.push(buyuBolumu(s));
  (s.ekBuyu || []).forEach(b2 => { if (!b2.sadeceIrk) h.push(buyuBolumu(s, b2)); });

  /* 8. Kişilik */
  h.push(`<section class="kart"><h2><span>${s.buyu && !s.buyu.sadeceIrk ? 8 : 7}</span> Kişilik ve Görünüm</h2><div class="izgara">
    </div>
    <p class="bilgi">${esc(s.ap.ad)} arka planına göre örnek tablolar: <b>🎲</b> ile zar atın ya da listeden bir maddeye tıklayın (kişilik özelliği için genelde 2, diğerleri için 1 seçilir). Metni dilediğiniz gibi düzenleyebilirsiniz.</p>
    ${typeof gorselAlaniHTML === 'function' ? gorselAlaniHTML() : ''}
    <div class="kisilik-izgara">${KISILIK_ALANLARI.map(a => kisilikAlani(a, s)).join('')}</div>
    <div class="izgara">
    ${alan('Yaş', metin('yas'))}${alan('Boy', metin('boy'))}${alan('Kilo', metin('kilo'))}
    ${alan('Gözler', metin('gozler'))}${alan('Ten', metin('ten'))}${alan('Saç', metin('sac'))}
    ${alan('Görünüm', uzunMetin('gorunum'))}${alan('Geçmiş / Hikâye', uzunMetin('hikaye', '', 4))}
    ${alan('Notlar', uzunMetin('notlar'))}
  </div></section>`);
  return h.join('');
}

/* ---------- çok sınıf */
function cokSinifBolumu(s) {
  const L = ch.ekSiniflar || [];
  const satirlar = L.map((e, i) => {
    const si = sinifTablo(ch)[e.sinif];
    const svE = parseInt(e.seviye) || 1;
    const altOps = si ? Object.entries(si.altsiniflar).map(([k, v]) => [k, `${v.ad} (${v.en})`]) : [];
    const tamam = si && mcOnKosulTamam(e.sinif, s.puan);
    return `<div class="mc-satir">
      ${alan('Sınıf', `<select data-k="ekSiniflar.${i}.sinif">${secenekler(Object.entries(sinifTablo(ch)).filter(([k]) => k !== ch.sinif).map(([k, v]) => [k, `${v.ad} (${v.en})`]), e.sinif, '— seç —')}</select>`, si ? `Ön koşul: ${mcOnKosulMetin(e.sinif)} ${tamam ? '✔' : '⚠'}` : '')}
      ${alan('Seviye', `<select data-k="ekSiniflar.${i}.seviye">${secenekler(Array.from({ length: 19 }, (_, j) => [j + 1, j + 1]), svE)}</select>`)}
      ${si ? alan(`${si.altSinifAd} <em>(${si.altSinifSeviye}. sv)</em>`, `<select data-k="ekSiniflar.${i}.altsinif">${secenekler(altOps, e.altsinif || '', '— seç —')}</select>`) : ''}
      <button type="button" class="dugme kucuk tehlike" data-eylem="mcSil" data-i="${i}" title="Bu sınıfı kaldır">✕</button>
    </div>`;
  }).join('');
  const mcBec = s.mcBeceriSayisi ? beceriSecimleri('beceri.mc', s.mcBeceriSayisi, s.mcBeceriListe, [...s.sabitBeceriler, ...['sinif', 'irk', 'yedek', 'ekAlt', 'bilgi'].flatMap(k => (ch.beceri[k] || []).filter(Boolean))], `Çok sınıf becerisi (${s.mcBeceriSayisi})`) : '';
  const kazanc = (s.ekSiniflar || []).map(e => { const m = mcYeterlilik(ch, e.id); const p = [...(m.zirh || []).map(z => ZIRH_TUR_AD[z] || z), ...(m.silah || []).map(w => w === 'simple' ? 'basit silahlar' : w === 'martial' ? 'savaş silahları' : w)]; if (m.beceri) p.push(m.beceri + ' beceri'); if (m.arac) p.push(m.arac); return `${e.sinif.ad}: ${p.join(', ') || 'yeterlilik yok'}`; }).join(' · ');
  return `<details class="mc"${L.length ? ' open' : ''}><summary>Çok sınıf (multiclass)${L.length ? ` — ${s.siniflar.map(c => `${c.sinif.ad} ${c.sv}`).join(' / ')}` : ''}</summary>
    <p class="bilgi">Başka bir sınıftan seviye almak için sınıf ekleyin. Ana sınıfın ve eklenen sınıfın ön koşul yeteneği en az 13 olmalı. Uzmanlık bonusu, CP, büyü yuvaları ve Yetenek Puanı Artışları toplam seviyeye göre hesaplanır; kurtarma zarı yeterlilikleri yalnızca ana sınıftan gelir.</p>
    ${satirlar}
    ${L.length < 3 ? '<button type="button" class="dugme kucuk" data-eylem="mcEkle">+ Sınıf ekle</button>' : ''}
    ${kazanc ? `<p class="bilgi">Çok sınıfla kazanılan yeterlilikler: ${esc(kazanc)}</p>` : ''}
    ${mcBec ? `<div class="izgara">${mcBec}</div>` : ''}
  </details>`;
}

/* ---------- hünerler */
function hunerBolumu(s) {
  const liste = (ch.hunerler || '').split('\n').map(x => x.trim()).filter(Boolean).map(hunerCoz);
  const sat = liste.map((h, i) => `<li><b>${esc(h.h ? h.h.ad : h.metin)}</b> <small>${esc(h.h ? h.metin : 'katalogda yok — etkisi elle hesaplanmalı')}</small>${h.h && h.h.artis && !h.yet ? ' <span class="hata">yetenek seçilmedi</span>' : ''}
    <button type="button" class="bilgi-d" data-eylem="hunerSil" data-i="${i}" title="Kaldır">✕</button>${h.h ? `<div class="huner-acik">${esc(h.h.aciklama)}</div>` : ''}${hunerSecimHTML(h)}</li>`).join('');
  const ops = hunerListesi(ch).sort((a, b) => a[1].ad.localeCompare(b[1].ad, 'tr')).map(([k, v]) => [k, `${v.ad} (${k.replace(/\b\w/g, c => c.toUpperCase())})${v.epik ? ' · epik, 19. seviye' : ''}`]);
  return `<div class="huner-alan"><span class="etiket">Hünerler (feats)</span>
    <ul class="huner-liste">${sat || '<li><small>Henüz hüner yok.</small></li>'}</ul>
    <div class="huner-ekle"><select id="huner-sec">${secenekler(ops, '', '— hüner seç —')}</select>
      <select id="huner-yet" aria-label="+1 alacak yetenek" hidden></select>
      <button type="button" class="dugme kucuk" data-eylem="hunerEkle">Ekle</button></div>
    <p class="bilgi" id="huner-bilgi" hidden></p>
    <small>Hünerin etkisi (inisiyatif, CP, hız, pasif algı, +1 yetenek, zırh yeterliliği, Şans puanı...) otomatik hesaplanır.</small>
    <details><summary>Elle düzenle</summary>${uzunMetin('hunerler', 'ör. Resilient (DAY)', 3)}</details></div>`;
}

/* ---------- büyülü eşyalar ve yük */
function yoldasBolumu(s) {
  const L = ch.yoldaslar || [];
  const tumY = typeof YARATIKLAR !== 'undefined' ? YARATIKLAR : [];
  const kdYaz = kd => (kd < 1 && kd > 0 ? '1/' + Math.round(1 / kd) : String(kd));
  const sat = L.map((k, i) => {
    const h = yoldasHesapla(ch, s, k);
    const uygun = tumY.filter(y => yoldasUygun(k.tur, y, s) || y.ad === k.yad).sort((a, b) => kdSayi(a.kd) - kdSayi(b.kd) || a.ad.localeCompare(b.ad, 'tr'));
    return `<div class="be-satir"><div class="be-ust">${alan('Tür', `<select data-k="yoldaslar.${i}.tur">${secenekler(Object.entries(YOLDAS_TUR), k.tur)}</select>`)}${alan('Yaratık', `<select data-k="yoldaslar.${i}.yad">${secenekler(uygun.map(y => [y.ad, `${y.ad} (KD ${y.kd})`]), k.yad, '— seç —')}</select>`)}<button type="button" class="dugme kucuk tehlike" data-eylem="yoSil" data-i="${i}">✕</button></div>
      <div class="izgara">${alan('İsim (isteğe bağlı)', `<input type="text" data-k="yoldaslar.${i}.ad" value="${esc(k.ad || '')}" placeholder="${esc(h ? h.y.ad : 'ör. Gölge')}">`)}${alan('Not', `<input type="text" data-k="yoldaslar.${i}.not" value="${esc(k.not || '')}" placeholder="ör. kuzgun biçiminde">`)}</div>
      ${h ? `<p class="bilgi">ZS ${h.zs} · CP ${h.hpMax} · Hız ${esc(h.hiz)}${h.saldirilar.length ? ' · ' + h.saldirilar.map(a => esc(a.ad)).join(', ') : ''}${h.notlar.length ? '<br>' + h.notlar.map(esc).join('<br>') : ''}</p>` : ''}</div>`;
  }).join('');
  const b = bicimSiniri(s);
  return `<details class="be"${L.length ? ' open' : ''}><summary>🐾 Yoldaşlar, familiar ve biçimler${L.length ? ` (${L.length})` : ''}</summary>
    <p class="bilgi">Find Familiar, Hayvan Terbiyecisi yoldaşı, druidin Vahşi Biçimleri, binekler ya da çağrılan yaratıklar. Oyun sayfasında ayrı bir sayfada CP'leri ve tıklanınca zar atan saldırılarıyla görünür. Liste türe göre uygun yaratıkları gösterir.${b ? ` Druid ${b.lv}. seviye: en fazla KD ${kdYaz(b.kd)}${b.yuzme ? '' : ', yüzen biçim yok'}${b.ucma ? '' : ', uçan biçim yok'}.` : ''}</p>
    ${sat}<button type="button" class="dugme kucuk" data-eylem="yoEkle">+ Yoldaş / biçim ekle</button></details>`;
}
function buyuluEsyaBolumu(s) {
  const L = ch.buyuluEsyalar || [];
  const silahOps = (ch.silahlar || []).map(id => [id, (SILAHLAR.find(w => w.id === id) || { ad: id }).ad]);
  const katOps = BUYULU_KATALOG.map(k => [k.id, k.ad]);
  const sat = L.map((e, i) => {
    const et = s.buyuluEsyalar[i];
    const k = BUYULU_BUL[e.id] || BUYULU_BUL.ozel;
    let ek = '';
    if (k.tur === 'silah') ek += alan('Hangi silah', `<select data-k="buyuluEsyalar.${i}.hedef">${secenekler(silahOps, e.hedef || '', '— silah seç —')}</select>`, silahOps.length ? '' : 'Önce yukarıdan silah işaretleyin.');
    if (k.id === 'ozel') {
      ek += alan('Ad', `<input type="text" data-k="buyuluEsyalar.${i}.ad" value="${esc(e.ad || '')}" placeholder="ör. Alev Dili">`);
      ek += alan('ZS +', `<input type="number" data-k="buyuluEsyalar.${i}.zs" value="${esc(e.zs ?? '')}" min="0" max="5">`);
      ek += alan('Kurtarma +', `<input type="number" data-k="buyuluEsyalar.${i}.kurtarma" value="${esc(e.kurtarma ?? '')}" min="0" max="5">`);
      ek += alan('Büyü saldırısı +', `<input type="number" data-k="buyuluEsyalar.${i}.buyuAtak" value="${esc(e.buyuAtak ?? '')}" min="0" max="5">`);
      ek += alan('Şarj', `<input type="number" data-k="buyuluEsyalar.${i}.sarj" value="${esc(e.sarj ?? '')}" min="0" max="50">`);
      ek += alan('Bağlanma gerekir', `<label class="kutu"><input type="checkbox" data-k="buyuluEsyalar.${i}.bagGerek"${e.bagGerek ? ' checked' : ''}> evet</label>`);
    }
    if (et.bagGerek) ek += alan('Bağlanma', `<label class="kutu"><input type="checkbox" data-k="buyuluEsyalar.${i}.bag"${e.bag ? ' checked' : ''}> Bağlı (attuned)</label>`, e.bag ? '' : 'Bağlanmadan etkisi işlemez.');
    ek += alan('Not', `<input type="text" data-k="buyuluEsyalar.${i}.not" value="${esc(e.not || '')}" placeholder="ör. ejderin hazinesinden">`);
    return `<div class="be-satir"><div class="be-ust">${alan('Büyülü eşya', `<select data-k="buyuluEsyalar.${i}.id">${secenekler(katOps, e.id)}</select>`)}<button type="button" class="dugme kucuk tehlike" data-eylem="beSil" data-i="${i}">✕</button></div>
      <div class="izgara">${ek}</div>${et.aciklama ? `<p class="bilgi">${esc(et.aciklama)}</p>` : ''}</div>`;
  }).join('');
  const bag = s.buyuluEsyalar.filter(e => e.bagGerek && e.bag).length;
  return `<details class="be"${L.length ? ' open' : ''}><summary>✨ Büyülü eşyalar${L.length ? ` (${L.length}, bağlı ${bag}/3)` : ''}</summary>
    <p class="bilgi">+1 silah/zırh/kalkan, koruma yüzüğü, değnekler... Etkileri (saldırı, hasar, ZS, kurtarma, yetenek puanı) hesaplara otomatik eklenir; şarjlar oyun sayfasında kaynak olarak görünür. Bir karakter en çok 3 eşyaya bağlanabilir.</p>
    ${sat}<button type="button" class="dugme kucuk" data-eylem="beEkle">+ Büyülü eşya ekle</button></details>`;
}
function yukBilgi(s) {
  const y = s.yuk;
  const oran = Math.min(100, Math.round(y.toplam / y.kapasite * 100));
  return `<div class="yuk"><div class="yuk-ust"><b>Yük: ${y.toplam.toLocaleString('tr-TR')} / ${y.kapasite} lb</b> <small>(${(y.toplam * 0.45).toFixed(1).replace('.', ',')} kg)</small></div>
    <div class="yuk-bar"><span style="width:${oran}%" class="${y.toplam > y.kapasite ? 'asiri' : ch.yukVaryant && y.toplam > y.yuklu ? 'yuklu' : ''}"></span></div>
    <small>Kapasite = GÜÇ × 15. ${ch.yukVaryant ? `Yüklü: ${y.yuklu} lb üstü (−10 ft), ağır yüklü: ${y.agir} lb üstü (−20 ft).` : ''}${s.yukDurum ? ' <b>' + esc(s.yukDurum) + '</b>' : ''}
    ${y.bilinmeyen.length ? `<br>Ağırlığı bilinmeyen (sayılmadı): ${esc(y.bilinmeyen.join(', '))}` : ''}</small>
    <label class="kutu"><input type="checkbox" data-k="yukVaryant"${ch.yukVaryant ? ' checked' : ''}> Ayrıntılı yük kuralı (isteğe bağlı kural)</label></div>`;
}

function kisilikAlani([tablo, k, baslik, zar], s) {
  const t = (KISILIK_TABLOLARI[ch.arkaplan] || KISILIK_TABLOLARI.custom)[tablo];
  const mevcut = (ch[k] || '');
  return `<div class="kisilik-alan">
    <div class="kisilik-baslik"><span class="etiket">${baslik}</span><button type="button" class="dugme kucuk" data-zar="${tablo}">🎲 d${zar} at</button></div>
    ${uzunMetin(k, '', 3)}
    <details><summary>Tablodan seç (d${zar})</summary><ol class="kisilik-liste">${t.map((m, i) => `<li><button type="button" class="secenek${mevcut.includes(m) ? ' secili' : ''}" data-kisilik="${tablo}" data-i="${i}"><b>${i + 1}.</b> ${esc(m)}</button></li>`).join('')}</ol></details>
  </div>`;
}

function kisilikEkle(tablo, i) {
  const alanBilgi = KISILIK_ALANLARI.find(a => a[0] === tablo);
  const k = alanBilgi[1];
  const madde = (KISILIK_TABLOLARI[ch.arkaplan] || KISILIK_TABLOLARI.custom)[tablo][i];
  const satirlar = (ch[k] || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  if (tablo === 'ozellik') {
    if (satirlar.includes(madde)) ch[k] = satirlar.filter(x => x !== madde).join(String.fromCharCode(10));
    else ch[k] = [...satirlar, madde].join(String.fromCharCode(10));
  } else ch[k] = ch[k] === madde ? '' : madde;
}

function buyuDetayGoster(ad) {
  const bb = BUYU_BUL[ad];
  const d = BUYU_DETAY[ad];
  if (!bb) return;
  const sinifAd = { B: 'Ozan', C: 'Ruhban', D: 'Druid', P: 'Paladin', R: 'Korucu', S: 'Efsuncu', K: 'Warlock', W: 'Büyücü' };
  document.getElementById('modal-icerik').innerHTML = `<h3>${esc(ad)}</h3>
    <p class="modal-alt">${bb.seviye === 0 ? 'Cantrip' : bb.seviye + '. seviye'} · ${OKUL_AD[bb.okul]}${bb.ritual ? ' · ritüel' : ''}${bb.kons ? ' · konsantrasyon' : ''}</p>
    ${d ? `<dl class="modal-dl"><dt>Yapılış</dt><dd>${esc(d[0])}</dd><dt>Menzil</dt><dd>${esc(d[1])}</dd><dt>Bileşenler</dt><dd>${esc(d[2])}</dd><dt>Süre</dt><dd>${esc(d[3])}</dd></dl>
    <p class="modal-metin">${esc(d[4])}</p>` : '<p>Bu büyü için açıklama bulunamadı.</p>'}
    <p class="modal-alt">Sınıflar: ${[...bb.siniflar].map(c => sinifAd[c]).join(', ')}</p>
    <p class="modal-not">Kısa özettir; tam kural metni için Oyuncu El Kitabı'na bakın.</p>`;
  document.getElementById('modal').hidden = false;
}

function buyuBolumu(s, bEk) {
  const b = bEk || s.buyu;
  if (!b || b.sadeceIrk) return '';
  const harf = b.liste;
  const kitapModu = b.hazirlik === 'spellbook';
  const secim = (bEk ? yolOku(ch, b.ekYol) : ch.buyuler) || {};
  const kok = bEk ? ` data-bkok="${b.ekYol}"` : '';
  const genis = new Set(b.genisListe);
  const herZamanAdlar = new Set(b.herZaman.map(x => x.ad));
  const buyuSatir = bb => {
    const d = secim[bb.ad] || {};
    const etiket = `<button type="button" class="buyu-ad" data-detay="${esc(bb.ad)}" title="Açıklamayı göster">${esc(bb.ad)}</button> <small>${OKUL_AD[bb.okul]}${bb.ritual ? ' · R' : ''}${bb.kons ? ' · K' : ''}${genis.has(bb.ad) ? ' · genişletilmiş' : ''}${bb.siniflar.includes(harf) ? '' : ' · diğer liste'}</small>`;
    if (herZamanAdlar.has(bb.ad)) return `<div class="buyu sabit">✔ ${etiket} <em>her zaman hazır</em></div>`;
    if (bb.seviye > 0 && kitapModu) {
      return `<div class="buyu"><label><input type="checkbox" data-buyu="${esc(bb.ad)}"${kok} data-bk="s"${d.s ? ' checked' : ''}> Kitap</label>
        <label><input type="checkbox" data-buyu="${esc(bb.ad)}"${kok} data-bk="h"${d.h ? ' checked' : ''}${d.s ? '' : ' disabled'}> Hazır</label> ${etiket}</div>`;
    }
    return `<div class="buyu"><label><input type="checkbox" data-buyu="${esc(bb.ad)}"${kok} data-bk="s"${d.s ? ' checked' : ''}></label> ${etiket}</div>`;
  };
  const uygun = bb => bb.siniflar.includes(harf) || (b.ekHarf && bb.seviye > 0 && [...b.ekHarf].some(x => bb.siniflar.includes(x))) || genis.has(bb.ad) || ch.digerListeler || (secim[bb.ad] && secim[bb.ad].s);
  let liste = '';
  for (let l = 0; l <= b.maxSeviye; l++) {
    const bs = BUYULER.filter(x => x.seviye === l && uygun(x));
    if (l > 0 && b.tur === 'pact' && l > b.pakt.seviye) continue; // Arkanum: Sınıf bölümünde seçilir
    if (l === 0 && !b.cantripSayisi) continue;
    if (!bs.length) continue;
    liste += `<details${l <= 1 || bs.some(x => secim[x.ad] && secim[x.ad].s) ? ' open' : ''}><summary>${l === 0 ? 'Cantrip\'ler (0. seviye)' : `${l}. seviye`}${b.tur === 'pact' && l > 5 ? ' — Gizemli Arkanum' : ''} <small>(${bs.length})</small></summary><div class="buyu-liste">${bs.map(buyuSatir).join('')}</div></details>`;
  }
  const say = b.secimSay;
  const sayac = [];
  if (b.cantripSayisi) sayac.push(`Cantrip: <b class="${say.cantrip > b.cantripSayisi ? 'hata' : ''}">${say.cantrip} / ${b.cantripSayisi}</b>`);
  if (b.bilinenSayisi !== null && b.bilinenSayisi !== undefined) sayac.push(`${s.k24 ? 'Hazırlanan büyü' : 'Bilinen büyü'}: <b class="${say.bilinen > b.bilinenSayisi ? 'hata' : ''}">${say.bilinen} / ${b.bilinenSayisi}</b>`);
  if (b.kitapSayisi) sayac.push(`Büyü kitabı: <b>${say.bilinen} / ${b.kitapSayisi}</b>`);
  if (b.hazirSayisi) sayac.push(`Hazırlanan: <b class="${say.hazir > b.hazirSayisi ? 'hata' : ''}">${say.hazir} / ${b.hazirSayisi}</b>`);
  const yuva = b.pakt ? `Pakt yuvası: ${b.pakt.adet} × ${b.pakt.seviye}. seviye` : b.yuvalar.length ? 'Yuvalar: ' + b.yuvalar.map((n, i) => `${i + 1}.sv ×${n}`).join(', ') : bEk ? `En yüksek büyü seviyesi: ${b.maxSeviye}` : 'Henüz büyü yuvası yok';
  const yuvaNot = b.ortakYuva ? ` (çok sınıflı büyücü seviyesi ${b.ortakYuva}, tüm sınıflar ortak kullanır)` : bEk && !b.pakt && !b.yuvalar.length ? ' — yuvalar ortak havuzdan' : '';
  return `<section class="kart"><h2><span>7</span> Büyüler${b.sinifAd && (bEk || (s.ekBuyu || []).length) ? ' — ' + esc(b.sinifAd) : ''}</h2>
    <p class="bilgi">Büyü yeteneği: <b>${YETENEK_AD[b.yetenek]}</b> · Kurtarma KZ: <b>${b.dc}</b> · Büyü saldırısı: <b>${isaret(b.atak)}</b> · ${yuva}${yuvaNot}</p>
    <p class="bilgi sayac">${sayac.join(' · ')}</p>
    ${b.not ? `<p class="bilgi">${esc(b.not)}</p>` : ''}
    ${b.hazirlik === 'prepared' ? '<p class="bilgi">Hazırlıklı büyücü: işaretledikleriniz bugünkü hazırlanmış büyülerinizdir (alan/yemin büyüleri sayılmaz).</p>' : ''}
    ${kitapModu ? '<p class="bilgi">Büyücü: "Kitap" büyü kitabınızdakileri, "Hazır" o gün hazırladıklarınızı belirtir.</p>' : ''}
    ${bEk ? '' : `<label class="kutu"><input type="checkbox" data-k="buyuAciklamaPdf"${ch.buyuAciklamaPdf !== false ? ' checked' : ''}> PDF'e büyü açıklamaları sayfasını ekle</label><br>
    <p class="bilgi">Büyü adına tıklayınca ne yaptığı görünür.</p>
    <label class="kutu"><input type="checkbox" data-k="digerListeler"${ch.digerListeler ? ' checked' : ''}> Diğer sınıfların büyülerini de göster (Büyülü Sırlar vb.)</label>`}
    ${liste}
  </section>`;
}

/* ------------------------------------------------------------ ÖZET PANELİ */
function ozetOlustur(s) {
  const b = s.buyu;
  let eksikL = []; try { eksikL = typeof eksikSecimler === 'function' ? eksikSecimler(ch, s) : []; } catch (e) { console.warn('eksikSecimler', e); }
  return `<div class="ozet-baslik">${ch.gorsel && typeof portreHTML === 'function' ? portreHTML(ch, 'ozet-portre') : ''}<div class="ozet-ad">${esc(ch.ad || 'İsimsiz kahraman')}</div>
    <div>${esc(s.alt.ad || s.irk.ad)} ${esc(sinifYazi(s))}</div></div>
    <div class="ozet-kutular">
      <div><small>ZS</small><b>${s.zs}</b></div><div><small>CP</small><b>${ch.oyun && ch.oyun.hp !== undefined && ch.oyun.hp !== '' ? ch.oyun.hp + '/' : ''}${s.hp}</b></div>
      <div><small>İnisiyatif</small><b>${isaret(s.inisiyatif)}</b></div><div><small>Hız</small><b>${s.hiz}</b></div>
      <div><small>Uzmanlık</small><b>${isaret(s.pb)}</b></div><div><small>Pasif Algı</small><b>${s.pasifAlgi}</b></div>
    </div>
    <div class="ozet-yetenek">${YETENEKLER.map(y => `<div><small>${YETENEK_KISA[y]}</small><b>${s.puan[y]}</b><span>${isaret(s.mod[y])}</span></div>`).join('')}</div>
    ${s.seviyeAtlayabilir ? `<div class="seviye-uyari"><span>🎉 TP yetti: ${s.toplamSeviye + 1}. seviyeye atlayabilirsin!</span><button type="button" class="dugme kucuk ana" data-eylem="seviyeAtla">⬆ Seviye atla</button></div>` : ''}
    ${s.kaynaklar.length ? `<p class="ozet-satir">Kaynaklar: ${s.kaynaklar.map(r => `${esc(r.ad.replace(/ \(.*\)/, ''))} ${r.max}`).join(' · ')}</p>` : ''}
    ${b ? `<p class="ozet-satir">Büyü KZ <b>${b.dc}</b> · Saldırı <b>${isaret(b.atak)}</b></p>` : ''}
    <p class="ozet-satir">Beceriler: ${TUM_BECERILER.filter(k => s.beceri[k].uzman).map(k => `${BECERILER[k].ad} ${isaret(s.beceri[k].bonus)}${s.beceri[k].uzmanlik ? '★' : ''}`).join(', ') || '—'}</p>
    ${eksikL.length ? `<div class="eksikler"><b>📝 Seçilmeyenler (${eksikL.length}):</b><ul>${eksikL.map(u => `<li>${esc(u)}</li>`).join('')}</ul></div>` : ''}
    ${s.uyarilar.length ? `<div class="uyarilar"><b>Kontrol edin:</b><ul>${s.uyarilar.map(u => `<li>${esc(u)}</li>`).join('')}</ul></div>` : eksikL.length ? '' : '<div class="tamam">✔ Tüm seçimler yapıldı, kurallara uygun görünüyor.</div>'}`;
}

/* ------------------------------------------------------------ SEVİYE ATLAMA */
let sa = null;
const HUNER_ONERI = ['Alert', 'Athlete', 'Actor', 'Charger', 'Crossbow Expert', 'Defensive Duelist', 'Dual Wielder', 'Dungeon Delver', 'Durable', 'Elemental Adept', 'Grappler', 'Great Weapon Master', 'Healer', 'Heavily Armored', 'Heavy Armor Master', 'Inspiring Leader', 'Keen Mind', 'Lightly Armored', 'Linguist', 'Lucky', 'Mage Slayer', 'Magic Initiate', 'Martial Adept', 'Medium Armor Master', 'Mobile', 'Moderately Armored', 'Mounted Combatant', 'Observant', 'Polearm Master', 'Resilient', 'Ritual Caster', 'Savage Attacker', 'Sentinel', 'Sharpshooter', 'Shield Master', 'Skilled', 'Skulker', 'Spell Sniper', 'Tavern Brawler', 'Tough', 'War Caster', 'Weapon Master'];
function seviyeAtlaAc() {
  const s = hesapla(ch);
  if (s.toplamSeviye >= 20) { alert('Karakter zaten 20. seviyede.'); return; }
  sa = { hedef: 'ana', hp: 'ort', zar: '', alt: '', asiTur: 'asi2', y1: '', y2: '', huner: '' };
  seviyeAtlaCiz();
  document.getElementById('modal').hidden = false;
}
/* sa.hedef: 'ana' | ekSiniflar indeksi ('0','1') | 'yeni:<sınıf>' */
function saYeniKarakter() {
  const k = JSON.parse(JSON.stringify(ch));
  k.ekSiniflar = k.ekSiniflar || [];
  let sinifId, yeniSv, mevcutAlt;
  if (sa.hedef === 'ana') {
    k.seviye = (parseInt(ch.seviye) || 1) + 1; sinifId = ch.sinif; yeniSv = k.seviye; mevcutAlt = ch.altsinif;
    if (sa.alt) k.altsinif = sa.alt;
  } else if (String(sa.hedef).startsWith('yeni:')) {
    sinifId = sa.hedef.slice(5); yeniSv = 1; mevcutAlt = '';
    k.ekSiniflar.push({ sinif: sinifId, seviye: 1, altsinif: sa.alt || '', buyuler: {} });
  } else {
    const e = k.ekSiniflar[+sa.hedef];
    e.seviye = (parseInt(e.seviye) || 1) + 1; sinifId = e.sinif; yeniSv = e.seviye; mevcutAlt = (ch.ekSiniflar[+sa.hedef] || {}).altsinif || '';
    if (sa.alt) e.altsinif = sa.alt;
  }
  const sinif = sinifTablo(ch)[sinifId];
  if (sinif.asi.includes(yeniSv)) {
    if (sa.asiTur === 'asi2' && sa.y1) k.asi[sa.y1] = (parseInt(k.asi[sa.y1]) || 0) + 2;
    if (sa.asiTur === 'asi11') { if (sa.y1) k.asi[sa.y1] = (parseInt(k.asi[sa.y1]) || 0) + 1; if (sa.y2) k.asi[sa.y2] = (parseInt(k.asi[sa.y2]) || 0) + 1; }
    if (sa.asiTur === 'huner' && sa.huner.trim()) k.hunerler = ((k.hunerler || '').trim() ? k.hunerler.trim() + '\n' : '') + sa.huner.trim();
  }
  sa.sinifId = sinifId; sa.yeniSv = yeniSv; sa.mevcutAlt = mevcutAlt;
  return k;
}
function saBlok(s, hedef) {
  if (hedef === 'ana') return s.buyu;
  const i = String(hedef).startsWith('yeni:') ? (ch.ekSiniflar || []).length : +hedef;
  return (s.ekBuyu || []).find(b => b.ekYol === `ekSiniflar.${i}.buyuler`) || null;
}
function seviyeAtlaCiz() {
  const s = hesapla(ch);
  const kYeni = saYeniKarakter(), sY = hesapla(kYeni);
  const sinif = sinifTablo(ch)[sa.sinifId], yeniSv = sa.yeniSv, yeni = s.toplamSeviye + 1;
  const sinifY = sY.siniflar.find(c => c.id === sa.sinifId) || { altS: null };
  const conDelta = sY.mod.CON - s.mod.CON;
  const seviyeBasi = (s.alt.hpSeviyeBasi || 0) + ((sinifY.altS && sinifY.altS.hpSeviyeBasi) || 0) + (sY.huner('tough') ? 2 : 0);
  const ort = sinif.zar / 2 + 1;
  const kazanc = Math.max(1, (sa.hp === 'zar' ? (parseInt(sa.zar) || 0) : ort) + sY.mod.CON) + seviyeBasi;
  sa.kazanc = kazanc; sa.conDelta = conDelta;
  const xp = parseInt(ch.xp) || 0, gerek = TP_ESIK[yeni - 1];
  const yeniOz = [...sinif.ozellikler.filter(o => o[0] === yeniSv).map(([l, ad, a]) => ({ ad, aciklama: aciklamaCoz(a, Object.assign({}, sY, { seviye: yeniSv, sinif, altS: sinifY.altS })), grup: sinif.ad })),
    ...(sinifY.altS ? sinifY.altS.ozellikler.filter(o => o[0] === yeniSv).map(([l, ad, a]) => ({ ad, aciklama: aciklamaCoz(a, Object.assign({}, sY, { seviye: yeniSv, sinif, altS: sinifY.altS })), grup: sinifY.altS.ad })) : [])];
  const altSec = yeniSv >= sinif.altSinifSeviye && !sa.mevcutAlt;
  const asiVar = sinif.asi.includes(yeniSv);
  const yetSec = (id, v) => `<select data-sa="${id}"><option value="">— yetenek —</option>${YETENEKLER.map(y => `<option value="${y}"${v === y ? ' selected' : ''}>${YETENEK_AD[y]} (${s.puan[y]})</option>`).join('')}</select>`;
  const b0 = saBlok(s, sa.hedef), b1 = saBlok(sY, sa.hedef);
  const buyuSatir = [];
  if (b1 && !b1.sadeceIrk) {
    const fark = (a, b) => (b || 0) - (a || 0);
    if (fark(b0 && b0.cantripSayisi, b1.cantripSayisi) > 0) buyuSatir.push(`+${fark(b0 && b0.cantripSayisi, b1.cantripSayisi)} cantrip seç`);
    if (b1.bilinenSayisi && fark(b0 && b0.bilinenSayisi, b1.bilinenSayisi) > 0) buyuSatir.push(`+${fark(b0 && b0.bilinenSayisi, b1.bilinenSayisi)} yeni ${sY.k24 ? 'hazır' : 'bilinen'} büyü seç (istersen bir eski büyüyü değiştirebilirsin)`);
    if (b1.kitapSayisi) buyuSatir.push('Büyü kitabına 2 yeni büyü ekle');
    if (b1.hazirSayisi && fark(b0 && b0.hazirSayisi, b1.hazirSayisi) > 0) buyuSatir.push(`Hazırlanabilen büyü: ${b1.hazirSayisi}`);
    if (b1.maxSeviye > ((b0 && b0.maxSeviye) || 0)) buyuSatir.push(`${sinif.ad} olarak artık ${b1.maxSeviye}. seviye büyü öğrenebilirsin`);
  }
  const yv = x => ((x.tumBuyu || []).find(b => b.yuvalar && b.yuvalar.length) || { yuvalar: [] }).yuvalar;
  if (yv(sY).join() !== yv(s).join() && yv(sY).length) buyuSatir.push('Yuvalar: ' + yv(sY).map((n, i) => `${i + 1}. sv ×${n}`).join(', '));
  const pk = x => ((x.tumBuyu || []).find(b => b.pakt) || {}).pakt;
  if (pk(sY) && JSON.stringify(pk(sY)) !== JSON.stringify(pk(s))) buyuSatir.push(`Pakt yuvaları: ${pk(sY).adet} × ${pk(sY).seviye}. sv`);
  const yeniKaynak = sY.kaynaklar.filter(r => { const e = s.kaynaklar.find(x => x.id === r.id); return !e || e.max !== r.max; });
  const asiUyari = asiVar && (sa.asiTur === 'asi2' ? (sa.y1 && s.puan[sa.y1] + 2 > 20) : sa.asiTur === 'asi11' ? ((sa.y1 && s.puan[sa.y1] + 1 > 20) || (sa.y2 && s.puan[sa.y2] + 1 > 20) || (sa.y1 && sa.y1 === sa.y2)) : false);
  // sınıf seçimi
  const hedefOps = [['ana', `${s.sinif.ad} ${s.seviye} → ${s.seviye + 1}`],
    ...(ch.ekSiniflar || []).map((e, i) => sinifTablo(ch)[e.sinif] ? [String(i), `${sinifTablo(ch)[e.sinif].ad} ${parseInt(e.seviye) || 1} → ${(parseInt(e.seviye) || 1) + 1}`] : null).filter(Boolean),
    ...((ch.ekSiniflar || []).length < 3 ? Object.entries(sinifTablo(ch)).filter(([k]) => k !== ch.sinif && !(ch.ekSiniflar || []).some(e => e.sinif === k)).map(([k, v]) => [`yeni:${k}`, `Yeni sınıf: ${v.ad} 1${mcOnKosulTamam(k, s.puan) && mcOnKosulTamam(ch.sinif, s.puan) ? '' : ' ⚠ ön koşul'}`]) : [])];
  const onKosul = String(sa.hedef).startsWith('yeni:') && !(mcOnKosulTamam(sa.sinifId, s.puan) && mcOnKosulTamam(ch.sinif, s.puan));
  const mcY = String(sa.hedef).startsWith('yeni:') ? mcYeterlilik(ch, sa.sinifId) : null;
  document.getElementById('modal-icerik').innerHTML = `<div class="sa">
    <h3>⬆ Seviye atla: toplam ${s.toplamSeviye} → <b>${yeni}</b></h3>
    <p class="modal-alt">TP: ${xp} / ${gerek}${xp < gerek ? ' — henüz yetmiyor; DM kilometre taşıyla (milestone) seviye veriyorsa yine de devam edebilirsin.' : ' ✓'}</p>
    <label class="sa-sec">Hangi sınıfta? <select data-sa="hedef">${secenekler(hedefOps, sa.hedef)}</select></label>
    ${onKosul ? `<p class="sa-uyari">⚠ Çok sınıf ön koşulu: ${esc(s.sinif.ad)} için ${mcOnKosulMetin(ch.sinif)}, ${esc(sinif.ad)} için ${mcOnKosulMetin(sa.sinifId)} gerekir (DM izin verirse yine de devam edebilirsin).</p>` : ''}
    ${mcY ? `<p class="sa-not">${esc(sinif.ad)} olarak kazanılan yeterlilikler: ${[...(mcY.zirh || []).map(z => ZIRH_TUR_AD[z] || z), ...(mcY.silah || []).map(w => w === 'simple' ? 'basit silahlar' : w === 'martial' ? 'savaş silahları' : w), mcY.beceri ? mcY.beceri + ' beceri (formdan seç)' : '', mcY.arac || ''].filter(Boolean).join(', ') || 'yok'}. Kurtarma zarı yeterliliği gelmez.</p>` : ''}

    <h4>1. Can puanı</h4>
    <label class="sa-sec"><input type="radio" name="sa-hp" data-sa="hp" value="ort"${sa.hp === 'ort' ? ' checked' : ''}> Ortalama: ${ort} + DAY ${isaret(sY.mod.CON)}${seviyeBasi ? ' + ' + seviyeBasi : ''}</label>
    <label class="sa-sec"><input type="radio" name="sa-hp" data-sa="hp" value="zar"${sa.hp === 'zar' ? ' checked' : ''}> Zar: d${sinif.zar} <button type="button" class="dugme kucuk" data-sa-eylem="zar">🎲 At</button>
      <input type="number" class="sa-zar" data-sa="zar" min="1" max="${sinif.zar}" value="${esc(sa.zar)}" placeholder="sonuç"> + DAY ${isaret(sY.mod.CON)}${seviyeBasi ? ' + ' + seviyeBasi : ''}</label>
    <p class="sa-ozet">Maksimum CP: ${s.hp} → <b>${s.hp + kazanc + (conDelta > 0 ? conDelta * yeni : 0)}</b> (+${kazanc}${conDelta > 0 ? `, DAY artışı +${conDelta * yeni}` : ''}) · Can zarı: ${sY.canZari}</p>

    ${altSec ? `<h4>2. ${esc(sinif.altSinifAd)} seç</h4><select data-sa="alt"><option value="">— seç —</option>${Object.entries(sinif.altsiniflar).map(([k, a]) => `<option value="${k}"${sa.alt === k ? ' selected' : ''}>${esc(a.ad)} (${esc(a.en)})</option>`).join('')}</select>` : ''}

    ${asiVar ? `<h4>${altSec ? 3 : 2}. Yetenek Puanı Artışı veya hüner</h4>
      <label class="sa-sec"><input type="radio" name="sa-asi" data-sa="asiTur" value="asi2"${sa.asiTur === 'asi2' ? ' checked' : ''}> Bir yeteneğe +2 ${sa.asiTur === 'asi2' ? yetSec('y1', sa.y1) : ''}</label>
      <label class="sa-sec"><input type="radio" name="sa-asi" data-sa="asiTur" value="asi11"${sa.asiTur === 'asi11' ? ' checked' : ''}> İki yeteneğe +1 ${sa.asiTur === 'asi11' ? yetSec('y1', sa.y1) + ' ' + yetSec('y2', sa.y2) : ''}</label>
      <label class="sa-sec"><input type="radio" name="sa-asi" data-sa="asiTur" value="huner"${sa.asiTur === 'huner' ? ' checked' : ''}> Hüner (feat) ${sa.asiTur === 'huner' ? `<input type="text" data-sa="huner" list="huner-oneri" value="${esc(sa.huner)}" placeholder="ör. War Caster veya Resilient (DAY)"><datalist id="huner-oneri">${(K24(ch) ? hunerListesi(ch).map(([k]) => k24FeatAd(k)).sort() : HUNER_ONERI).map(h => `<option value="${h}">`).join('')}</datalist>${(() => { const h = hunerCoz(sa.huner || ''); return h.h ? `<small class="sa-huner">${esc(h.h.ad)}: ${esc(h.h.aciklama)}${h.h.artis && !h.yet ? ' — +1 için yeteneği parantezle yaz, ör. (' + h.h.artis.map(y => YETENEK_KISA[y]).join('/') + ')' : ''}</small>` : ''; })()}` : ''}</label>
      ${asiUyari ? '<p class="sa-uyari">⚠ Yetenek puanı 20\'yi geçemez / aynı yetenek iki kez seçilemez.</p>' : ''}` : ''}

    <h4>Yeni özellikler (${esc(sinif.ad)} ${yeniSv})</h4>
    ${yeniOz.length ? `<ul class="sa-liste">${yeniOz.map(o => `<li><b>${esc(o.ad)}</b> <small>${esc(o.grup)}</small><br>${esc(o.aciklama)}</li>`).join('')}</ul>` : '<p class="bilgi">Bu seviyede yeni sınıf özelliği yok.</p>'}
    ${sY.pb > s.pb ? `<p class="sa-not">Uzmanlık bonusu ${isaret(s.pb)} → <b>${isaret(sY.pb)}</b> (saldırı, kurtarma, beceri ve büyü KZ'leri artar).</p>` : ''}
    ${yeniKaynak.length ? `<p class="sa-not">Kaynaklar: ${yeniKaynak.map(r => `${esc(r.ad)} ${r.max}`).join(', ')}</p>` : ''}
    ${sY.uzmanlikSayisi > s.uzmanlikSayisi ? `<p class="sa-not">+${sY.uzmanlikSayisi - s.uzmanlikSayisi} uzmanlık (expertise) seçimi — formdaki Beceriler bölümünde.</p>` : ''}
    ${buyuSatir.length ? `<h4>Büyüler</h4><ul class="sa-liste">${buyuSatir.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="bilgi">Seçimleri yükselttikten sonra formdaki Büyüler bölümünden yap.</p>` : ''}

    <div class="sa-dugmeler"><button type="button" class="dugme" data-eylem="kapat">Vazgeç</button>
      <button type="button" class="dugme ana" data-sa-eylem="uygula"${(altSec && !sa.alt) || asiUyari ? ' disabled title="Önce seçimleri tamamla"' : ''}>⬆ ${esc(sinif.ad)} ${yeniSv} (toplam ${yeni})</button></div>
  </div>`;
}
function seviyeAtlaUygula() {
  const s = hesapla(ch), yeni = s.toplamSeviye + 1;
  const kYeni = saYeniKarakter();
  // CP
  if (sa.hp === 'zar' || ch.hpYontem === 'manuel') {
    const once = ch.hpYontem === 'manuel' && parseInt(ch.hpManuel) > 0 ? parseInt(ch.hpManuel) : s.hp;
    kYeni.hpYontem = 'manuel';
    kYeni.hpManuel = once + sa.kazanc + (sa.conDelta > 0 ? sa.conDelta * yeni : 0);
  }
  const o = kYeni.oyun = kYeni.oyun || {};
  if (o.hp !== undefined && o.hp !== '') o.hp = (parseInt(o.hp) || 0) + sa.kazanc;
  if (o.canZari !== undefined && o.canZari !== '') o.canZari = (parseInt(o.canZari) || 0) + 1;
  Object.keys(ch).forEach(k => delete ch[k]);
  Object.assign(ch, kYeni);
  kaydet();
  ciz(true);
  const sY = hesapla(ch);
  document.getElementById('modal-icerik').innerHTML = `<div class="sa"><h3>🎉 ${esc(ch.ad || 'Karakter')} artık ${sY.toplamSeviye}. seviye!</h3>
    <p>${sY.siniflar.map(c => `${esc(c.sinif.ad)} ${c.sv}`).join(' / ')} · Maksimum CP <b>${sY.hp}</b> · Uzmanlık ${isaret(sY.pb)}${sY.buyu ? ` · Büyü KZ ${sY.buyu.dc}` : ''}</p>
    ${sY.uyarilar.length ? `<p><b>Formda tamamlanacaklar:</b></p><ul class="sa-liste">${sY.uyarilar.map(u => `<li>${esc(u)}</li>`).join('')}</ul>` : '<p class="tamam">✔ Her şey tamam görünüyor.</p>'}
    <p class="bilgi">Çevrimiçi oturumdaysan DM yeni hâlini kendiliğinden görür; değilsen "📁 Dosya → Dosyaya kaydet" ile verebilirsin.</p>
    <div class="sa-dugmeler"><button type="button" class="dugme ana" data-eylem="kapat">Tamam</button></div></div>`;
}

/* ------------------------------------------------------------ ÇİZİM */
function ciz(formuDaYenile = true) {
  const s = hesapla(ch);
  if (formuDaYenile) {
    const form = document.getElementById('form');
    const kaydirma = window.scrollY;
    const acik = new Set([...form.querySelectorAll('details')].filter(d => d.open).map(d => d.querySelector('summary').textContent));
    form.innerHTML = formOlustur(s);
    form.querySelectorAll('details').forEach(d => { if (acik.has(d.querySelector('summary').textContent)) d.open = true; });
    window.scrollTo(0, kaydirma);
  }
  kuralCiz();
  document.getElementById('ozet').innerHTML = ozetOlustur(s);
  document.getElementById('sayfa').innerHTML = sayfaOlustur(ch, s);
  document.title = (ch.ad ? ch.ad + ' — ' : '') + 'D&D 5e Karakter Oluşturucu';
  kaydet();
}

function sinifDegisti() {
  ch.altsinif = ''; ch.stil = ''; ch.stil2 = ''; ch.buyuler = {}; ch.arazi = ''; ch.ejderAtasi = ''; ch.druidCantrip = '';
  ch.beceri.sinif = []; ch.beceri.uzmanlik = []; ch.beceri.bilgi = []; ch.beceri.ekAlt = []; ch.asi = { STR: 0, DEX: 0, CON: 0, INT: 0, WIS: 0, CHA: 0 };
}

function olaylariBagla() {
  const form = document.getElementById('form');
  form.addEventListener('input', e => {
    const t = e.target;
    if (!t.dataset.k || !(t.tagName === 'TEXTAREA' || t.type === 'text')) return;
    yolAyarla(ch, t.dataset.k, t.value);
    ciz(false);
  });
  form.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.k) {
      if (t.tagName === 'TEXTAREA' || t.type === 'text') return;
      let v = t.type === 'checkbox' ? t.checked : t.value;
      if (t.type === 'number') v = t.value === '' ? 0 : Number(t.value);
      if (['seviye'].includes(t.dataset.k) || /^puanlar\./.test(t.dataset.k)) v = Number(v);
      const k = t.dataset.k;
      yolAyarla(ch, k, v);
      if (k === 'arkaplan') { ch.apBonus = { tur: '21', iki: '', bir: '' }; apFeatAyarla(ch); }
      if (k === 'sinif') sinifDegisti();
      if (k === 'irk') { ch.altirk = Object.keys(IRKLAR[v].altirklar)[0]; ch.serbestBonus = []; ch.beceri.irk = []; ch.irkCantrip = ''; ch.ejder = ''; }
      if (k === 'altirk') { ch.serbestBonus = []; ch.beceri.irk = []; ch.irkCantrip = ''; }
      if (k === 'altsinif') { ch.beceri.ekAlt = []; ch.beceri.bilgi = []; }
      if (/^ekSiniflar\.\d+\.sinif$/.test(k)) { const e2 = yolOku(ch, k.replace(/\.sinif$/, '')); e2.altsinif = ''; e2.buyuler = {}; ch.beceri.mc = []; }
      if (/^buyuluEsyalar\.\d+\.id$/.test(k)) { const e2 = yolOku(ch, k.replace(/\.id$/, '')); e2.bag = false; }
      if (k === 'yontem') {
        if (v === 'pointbuy') YETENEKLER.forEach(y => (ch.puanlar[y] = 8));
        if (v === 'standard') YETENEKLER.forEach((y, i) => (ch.puanlar[y] = STANDART_DIZI[i]));
        if (v === 'roll') { zarAt(); }
      }
    } else if (t.dataset.hs) {
      const [an, alanAd, i] = t.dataset.hs.split('|'); ch.hunerSecim = ch.hunerSecim || {}; const H = ch.hunerSecim[an] = ch.hunerSecim[an] || {};
      if (i === undefined || i === '') { H[alanAd] = t.value; if (alanAd === 'liste') { delete H.cantrip; delete H.buyu; } }
      else { const L = Array.isArray(H[alanAd]) ? H[alanAd] : []; while (L.length <= +i) L.push(''); L[+i] = t.value; H[alanAd] = L; }
    } else if (t.dataset.secimBuyu) {
      const [gid, i] = t.dataset.secimBuyu.split(':'); ch.secimler = ch.secimler || {};
      const B = (hesapla(ch).buyuSecim || {})[gid]; const L = (ch.secimler[gid] || (B ? B.L : [])).slice();
      while (L.length < +i) L.push('');
      L[+i] = t.value; ch.secimler[gid] = L.map(x => x || '');
    } else if (t.dataset.secim) {
      const [gid, k] = t.dataset.secim.split(':'); ch.secimler = ch.secimler || {};
      const G = (hesapla(ch).secimGruplari || []).find(x => x.id === gid);
      let L = (ch.secimler[gid] || []).filter(x => x !== k);
      if (G && G.sayi === 1) L = [];
      if (t.checked) L.push(k);
      ch.secimler[gid] = L;
    } else if (t.dataset.manevra) {
      const id = t.dataset.manevra;
      ch.manevralar = (ch.manevralar || []).filter(x => x !== id);
      if (t.checked) ch.manevralar.push(id);
    } else if (t.dataset.silah) {
      const id = t.dataset.silah;
      ch.silahlar = (ch.silahlar || []).filter(x => x !== id);
      if (t.checked) ch.silahlar.push(id);
    } else if (t.dataset.buyu) {
      const ad = t.dataset.buyu, alanK = t.dataset.bk;
      if (t.dataset.bkok && !yolOku(ch, t.dataset.bkok)) yolAyarla(ch, t.dataset.bkok, {});
      const harita = t.dataset.bkok ? yolOku(ch, t.dataset.bkok) : (ch.buyuler = ch.buyuler || {});
      harita[ad] = harita[ad] || {};
      harita[ad][alanK] = t.checked;
      if (alanK === 's' && !t.checked) harita[ad].h = false;
      if (!harita[ad].s) delete harita[ad];
    } else return;
    ciz(true);
  });
  form.addEventListener('click', e => {
    const eylem = e.target.dataset && e.target.dataset.eylem;
    if (eylem === 'zar') { zarAt(); ciz(true); }
    if (eylem === 'mcEkle') { ch.ekSiniflar = ch.ekSiniflar || []; const bos = Object.keys(sinifTablo(ch)).find(k => k !== ch.sinif && !ch.ekSiniflar.some(e => e.sinif === k)); ch.ekSiniflar.push({ sinif: bos, seviye: 1, altsinif: '', buyuler: {} }); ciz(true); }
    if (eylem === 'mcSil') { if (confirm('Bu sınıf ve seçtiğiniz büyüleri kaldırılsın mı?')) { ch.ekSiniflar.splice(+e.target.dataset.i, 1); ciz(true); } }
    if (eylem === 'hunerEkle') {
      const k = document.getElementById('huner-sec').value, y = document.getElementById('huner-yet').value;
      if (k) { const h = HUNERLER[k]; const ad = k.replace(/\b\w/g, c => c.toUpperCase()); const yet = h.artis && h.artis.length > 1 && y && h.artis.includes(y) ? ` (${YETENEK_KISA[y]})` : '';
        if (h.artis && h.artis.length > 1 && !yet) { alert(`${h.ad} için +1 alacak yeteneği seçin: ${h.artis.map(x => YETENEK_AD[x]).join(', ')}.`); return; }
        ch.hunerler = ((ch.hunerler || '').trim() ? ch.hunerler.trim() + '\n' : '') + ad + yet; ciz(true); }
    }
    if (eylem === 'hunerSil') { const l = (ch.hunerler || '').split('\n').map(x => x.trim()).filter(Boolean); l.splice(+e.target.dataset.i, 1); ch.hunerler = l.join('\n'); ciz(true); }
    if (eylem === 'beEkle') { ch.buyuluEsyalar = ch.buyuluEsyalar || []; ch.buyuluEsyalar.push({ id: 'silah1', hedef: (ch.silahlar || [])[0] || '', bag: false }); ciz(true); }
    if (eylem === 'yoEkle') {
      ch.yoldaslar = ch.yoldaslar || [];
      const sY = hesapla(ch);
      const tur = sY.sinifSv && sY.sinifSv('druid') ? 'bicim' : sY.altVar && sY.altVar('ranger', 'beastmaster') ? 'yoldas' : 'familiar';
      const ilk = YARATIKLAR.find(y => yoldasUygun(tur, y, sY));
      ch.yoldaslar.push({ tur, yad: ilk ? ilk.ad : 'Kedi', ad: '', not: '' }); ciz(true);
    }
    if (eylem === 'yoSil') { ch.yoldaslar.splice(+e.target.dataset.i, 1); ciz(true); }
    if (eylem === 'beSil') { ch.buyuluEsyalar.splice(+e.target.dataset.i, 1); ciz(true); }
    if (eylem === 'formEsyaEkle') {
      const g = document.getElementById('form-yeni-esya');
      if (g && g.value.trim()) { ch.ekipman = ((ch.ekipman || '').trim() ? ch.ekipman.trim() + '\n' : '') + g.value.trim(); ciz(true); }
    }
    if (eylem === 'ekipmanEkle') {
      const s = hesapla(ch);
      const ek = [s.sinif.ekipman, s.ap.ekipman].filter(Boolean).join(', ').split(/,\s*/).join('\n');
      ch.ekipman = (ch.ekipman ? ch.ekipman.trim() + '\n' : '') + ek;
      if (!ch.para.gp) ch.para.gp = s.ap.para;
      ciz(true);
    }
  });
  document.getElementById('araclar').addEventListener('click', e => {
    const eylem = e.target.closest('[data-eylem]') && e.target.closest('[data-eylem]').dataset.eylem;
    if (!eylem) return;
    if (eylem === 'onizle') { document.body.classList.add('onizleme'); window.scrollTo(0, 0); }
    if (eylem === 'pdf') pdfAl();
    if (eylem === 'kutuphane') kutuphaneAc();
    if (eylem === 'ornek') hizliAc();
    if (eylem === 'yeni') { if (confirm('Yeni boş karakter oluşturulsun mu? Mevcut karakteriniz "Karakterlerim" listesinde kalır.')) yeniKayit(surumlu(yeniKarakter())); }
    if (eylem === 'disa') disaAktar();
    if (eylem === 'ice') document.getElementById('dosya').click();
  });
  document.addEventListener('click', e => {
    const kt = e.target.closest('[data-kt]');
    if (kt) { kutuphaneEylem(kt.dataset.kt, kt.dataset.id); return; }
    const esyaEl = e.target.closest('[data-esya]');
    if (esyaEl) { e.preventDefault(); document.getElementById('modal-icerik').innerHTML = esyaDetayHTML(esyaEl.dataset.esya); document.getElementById('modal').hidden = false; return; }
    const detay = e.target.closest('[data-detay]');
    if (detay) { e.preventDefault(); buyuDetayGoster(detay.dataset.detay); return; }
    const m = document.getElementById('modal');
    if (!m.hidden && (e.target === m || e.target.closest('[data-eylem="kapat"]'))) { m.hidden = true; return; }
    const z = e.target.closest('[data-zar]');
    if (z) {
      const tablo = z.dataset.zar;
      const t = (KISILIK_TABLOLARI[ch.arkaplan] || KISILIK_TABLOLARI.custom)[tablo];
      const k = KISILIK_ALANLARI.find(a => a[0] === tablo)[1];
      const satirlar = (ch[k] || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
      let i, deneme = 0;
      do { i = Math.floor(Math.random() * t.length); deneme++; } while (tablo === 'ozellik' && satirlar.includes(t[i]) && deneme < 20);
      if (tablo !== 'ozellik') ch[k] = '';
      kisilikEkle(tablo, i);
      ciz(true);
      return;
    }
    const sk = e.target.closest('[data-kisilik]');
    if (sk) { kisilikEkle(sk.dataset.kisilik, +sk.dataset.i); ciz(true); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.getElementById('modal').hidden = true; });
  /* seviye atlama penceresi */
  document.addEventListener('click', e => {
    if (e.target.closest('[data-eylem="seviyeAtla"]')) { seviyeAtlaAc(); return; }
    const se = e.target.closest('[data-sa-eylem]');
    if (!se || !sa) return;
    if (se.dataset.saEylem === 'zar') { sa.zar = String(1 + Math.floor(Math.random() * sinifTablo(ch)[ch.sinif].zar)); sa.hp = 'zar'; seviyeAtlaCiz(); }
    if (se.dataset.saEylem === 'uygula') seviyeAtlaUygula();
  });
  document.getElementById('modal').addEventListener('change', e => {
    const t = e.target; if (!t.dataset.sa || !sa) return;
    sa[t.dataset.sa] = t.value;
    if (t.dataset.sa === 'asiTur') { sa.y1 = ''; sa.y2 = ''; }
    if (t.dataset.sa === 'hedef') { sa.alt = ''; sa.y1 = ''; sa.y2 = ''; sa.zar = ''; }
    if (t.dataset.sa === 'zar') sa.hp = 'zar';
    seviyeAtlaCiz();
  });
  document.getElementById('modal').addEventListener('input', e => {
    const t = e.target; if (!t.dataset.sa || !sa) return;
    sa[t.dataset.sa] = t.value;
  });
  document.getElementById('onizleme-araclar').addEventListener('click', e => {
    const eylem = e.target.dataset.eylem;
    if (eylem === 'geri') { document.body.classList.remove('onizleme'); ciz(true); }
    if (eylem === 'pdf') pdfAl();
    if (eylem === 'uzun') { if (confirm(`Uzun dinlenme: CP dolar, büyü yuvaları ve ölüm kurtarmaları sıfırlanır, yorgunluk 1 azalır, ${K24(ch) ? 'can zarlarının tümü' : 'harcanan can zarlarının yarısı'} geri gelir. Devam?`)) { uzunDinlenme(); ciz(false); } }
    if (eylem === 'kisa') { kisaDinlenme(); ciz(false); }
    if (eylem === 'disa') disaAktar();
  });
  const sayfaEl = document.getElementById('sayfa');
  sayfaEl.addEventListener('input', e => {
    const t = e.target;
    if (!t.dataset.sk) return;
    let v = t.value;
    if (/^(oyun\.(hp|gecici|canZari|kalan\.)|para\.)/.test(t.dataset.sk)) v = v === '' ? '' : (parseInt(v) || 0);
    yolAyarla(ch, t.dataset.sk, v);
    kaydet();
    document.getElementById('ozet').innerHTML = ozetOlustur(hesapla(ch));
  });
  sayfaEl.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    if (e.target.matches('[data-yeni-esya]')) { e.preventDefault(); sayfaEl.querySelector('[data-esya-ekle]').click(); }
    if (e.target.matches('[data-hp-miktar]')) { e.preventDefault(); sayfaEl.querySelector('[data-oyun="hasar"]').click(); }
  });
  sayfaEl.addEventListener('click', e => {
    const t = e.target;
    ch.oyun = ch.oyun || {};
    if (!ch.oyun.yuva || Array.isArray(ch.oyun.yuva)) ch.oyun.yuva = Object.assign({}, ch.oyun.yuva || {});
    const s = hesapla(ch);
    const say = t.closest('[data-sayac]');
    if (say) {
      const tur = say.dataset.sayac;
      if (tur === 'ilham') ch.oyun.ilham = !ch.oyun.ilham;
      else {
        const yol = tur === 'olumB' || tur === 'olumF' || tur === 'pakt' ? 'oyun.' + tur : 'oyun.' + tur; // yuva.1, yuva.ark6
        const mevcut = yolOku(ch, yol) || 0;
        const indeks = [...say.parentNode.querySelectorAll('[data-sayac="' + tur + '"]')].indexOf(say);
        yolAyarla(ch, yol, indeks < mevcut ? indeks : indeks + 1);
      }
      ciz(false); return;
    }
    const oyun = t.closest('[data-oyun]');
    if (oyun) {
      const miktar = parseInt((sayfaEl.querySelector('[data-hp-miktar]') || {}).value) || 0;
      if (!miktar) return;
      let hp = ch.oyun.hp ?? s.hp, gec = parseInt(ch.oyun.gecici) || 0;
      if (oyun.dataset.oyun === 'hasar') {
        let mk = miktar; if (typeof onHasarEmici === 'function') { const r = onHasarEmici(ch.oyun, mk); mk = r.kalan; if (r.not && typeof ozEkle === 'function') ozEkle({ ad: r.not, toplam: miktar, detay: '' }); }
        const emilen = Math.min(gec, mk); gec -= emilen;
        const onceHp = hp, olumOnce = ch.oyun.olumF || 0, oldu = olumHasar(ch.oyun, hp, mk - emilen, s.hp); hp = Math.max(0, hp - (mk - emilen));
        if (typeof ozEkle === 'function' && (oldu || (onceHp <= 0 && mk > emilen))) ozEkle({ ad: oldu || (ch.oyun.olumF >= 3 ? '☠ 0 CP\'deyken hasar aldın: üçüncü başarısızlık, karakter öldü' : `☠ 0 CP'deyken hasar aldın: ölüm kurtarması başarısızlığı (${ch.oyun.olumF}/3)`), toplam: '☠', detay: oldu || ch.oyun.olumF >= 3 || olumOnce >= 3 ? '' : 'Yakından kritik vuruşsa bir başarısızlık daha işaretle.' });
        if (typeof amansiz === 'function') { const once = ch.oyun.hp === '' || ch.oyun.hp == null ? s.hp : ch.oyun.hp; ch.oyun.hp = hp; const n = amansiz(ch, +once); if (n) { hp = 1; if (typeof ozEkle === 'function') ozEkle({ ad: n, toplam: '💪', detay: '' }); } }
      } else { hp = Math.min(s.hp, hp + miktar); if (hp > 0) { ch.oyun.olumB = 0; ch.oyun.olumF = 0; } }
      ch.oyun.hp = hp; ch.oyun.gecici = gec || '';
      if (oyun.dataset.oyun === 'hasar') ozKonsHasar(ch, s, miktar);
      ciz(false); return;
    }
    if (t.closest('[data-ks-kusan], [data-ks-cikar]')) { if (ksTik(ch, t)) ciz(false); return; }
    if (t.closest('[data-esya-sil]')) {
      const i = +t.closest('[data-esya-sil]').dataset.esyaSil;
      const satirlar = (ch.ekipman || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
      satirlar.splice(i, 1); ch.ekipman = satirlar.join('\n');
      ciz(false); return;
    }
    if (t.closest('[data-esya-ekle]')) {
      const g = sayfaEl.querySelector('[data-yeni-esya]');
      if (g && g.value.trim()) { ch.ekipman = ((ch.ekipman || '').trim() ? ch.ekipman.trim() + '\n' : '') + g.value.trim(); ciz(false); sayfaEl.querySelector('[data-yeni-esya]').focus(); }
    }
  });
  document.getElementById('dosya').addEventListener('change', e => {
    const f = e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const obj = JSON.parse(r.result);
        if (tamYedekMi(obj)) { if (tamYedekYukle(obj)) location.reload(); return; }
        if (!obj || typeof obj !== 'object' || !('sinif' in obj || 'irk' in obj)) throw new Error('karakter dosyası değil');
        yeniKayit(Object.assign(yeniKarakter(), obj));
      }
      catch (err) { alert('Dosya okunamadı: ' + err.message); }
    };
    r.readAsText(f);
    e.target.value = '';
  });
}

function uzunDinlenme() {
  const o = ch.oyun = ch.oyun || {}; if (+o.yorgunluk > 0) o.yorgunluk = +o.yorgunluk - 1; // CP, yeni yorgunluğa göre dolar
  const s = hesapla(ch);
  o.hp = s.hp; o.gecici = ''; o.olumB = 0; o.olumF = 0; o.yuva = {}; o.pakt = 0; o.kons = '';
  o.durumlar = (o.durumlar || []).filter(d => d !== 'Yerde' && d !== 'Bilinçsiz'); delete o.bilincsizOto; delete o.zsEk;
  const kalan = o.canZari ?? s.toplamSeviye;
  o.canZari = K24(ch) ? s.toplamSeviye : Math.min(s.toplamSeviye, kalan + Math.max(1, Math.floor(s.toplamSeviye / 2)));
  kaynakYenile(ch, s, 'uzun');
}
function kisaDinlenme() {
  const o = ch.oyun = ch.oyun || {};
  o.pakt = 0; // warlock pakt yuvaları kısa dinlenmede yenilenir
  const s = hesapla(ch);
  kaynakYenile(ch, s, 'kisa');
  const yenilenen = s.kaynaklar.filter(r => r.yenilenme === 'kisa' || r.kisa1).map(r => r.ad + (r.kisa1 ? ' (1 hak)' : ''));
  kisaDinlenmePencere([s.buyu && s.buyu.pakt ? 'Pakt yuvaları' : '', ...yenilenen].filter(Boolean));
}

/* kısa dinlenme penceresi: yenilenenler ve can zarı harcama tek yerde */
function kisaDinlenmePencere(L, not) {
  const s = hesapla(ch), o = ch.oyun || {}, kalan = o.canZari === '' || o.canZari == null ? s.toplamSeviye : +o.canZari, hp = o.hp === '' || o.hp == null ? s.hp : +o.hp, dolu = hp >= s.hp, y = Math.max(...(String(s.canZari || '').match(/d(\d+)/g) || ['d8']).map(z => +z.slice(1)));
  document.getElementById('modal-icerik').innerHTML = `<h3>☕ Kısa dinlenme</h3>
    <p>${L.length ? '<b>Yenilendi:</b> ' + esc(L.join(', ')) : 'Kısa dinlenmede yenilenen bir yeteneğin yok.'}</p>
    <div class="kd-can"><i style="width:${s.hp ? Math.max(0, Math.min(100, hp / s.hp * 100)) : 0}%"></i><span>CP ${hp} / ${s.hp}</span></div>
    <p class="kd-not" aria-live="polite">${not ? esc(not) : dolu ? 'Canın zaten dolu.' : `Can zarı harcayarak iyileşebilirsin. Her zar: 1d${y} ${isaret(s.mod.CON)}.`}</p>
    <div class="kd-dugme"><button type="button" class="dugme${dolu || kalan < 1 ? '' : ' ana'}" data-kd="zar"${dolu || kalan < 1 ? ' disabled' : ''}>🎲 Can zarı harca <small>${kalan}/${s.toplamSeviye}</small></button><button type="button" class="dugme${dolu || kalan < 1 ? ' ana' : ''}" data-eylem="kapat">Tamam</button></div>`;
  document.getElementById('modal').hidden = false;
  const b = document.querySelector('#modal [data-kd]'); if (b) b.onclick = () => { const once = OZ.gecmis[0]; ykTik('sc:canZari'); const g = OZ.gecmis[0]; kisaDinlenmePencere(L, g && g !== once ? `${g.toplam} CP iyileştin.` : ''); };
}

function zarAt() {
  const d6 = () => 1 + Math.floor(Math.random() * 6);
  ch.zarlar = Array.from({ length: 6 }, () => { const z = [d6(), d6(), d6(), d6()].sort((a, b) => a - b); return z[1] + z[2] + z[3]; });
  YETENEKLER.forEach((y, i) => (ch.puanlar[y] = ch.zarlar[i]));
}

function dosyaAdi() { return (ch.ad || 'karakter').replace(/[^\wçğıöşüÇĞİÖŞÜ -]/g, '').trim().replace(/\s+/g, '_') || 'karakter'; }

function disaAktar() {
  const blob = new Blob([JSON.stringify(ch, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = dosyaAdi() + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function pdfAl() {
  const eski = document.title;
  document.title = dosyaAdi() + '_karakter_sayfasi';
  window.print();
  setTimeout(() => (document.title = eski), 500);
}

window.addEventListener('DOMContentLoaded', () => {
  const p = new URLSearchParams(location.search);
  kayitKapali = p.has('ornek');
  ch = p.has('ornek') ? ornekKarakter() : (yukle() || yeniKarakter());
  olaylariBagla();
  ozBagla(() => ({ ch, kaydet, yenile: () => ciz(false) }));
  ciz(true);
  if (p.has('onizle')) document.body.classList.add('onizleme');
  if (!kayitKapali && aktifId) { kaliciIste(); yedekHatirlat(30, 'Karakterleriniz yalnızca bu tarayıcıda duruyor ve bir süredir yedek alınmadı.'); }
});

/* hüner seçenekleri (Skilled, Weapon Master, Elemental Adept, Magic Initiate, Ritual Caster) */
function hunerSecimHTML(h) {
  const T24 = h && K24(ch) && HUNER_SECIM24[h.anahtar];
  if (!h || !h.anahtar || typeof HUNER_SECIMLI === 'undefined' || !(T24 || HUNER_SECIMLI.includes(h.anahtar))) return '';
  const H = (ch.hunerSecim || {})[h.anahtar] || {}; const an = h.anahtar;
  const sl = (alanAd, i, ops, v, bos) => `<select data-hs="${an}|${alanAd}|${i === null ? '' : i}">${secenekler(ops, v || '', bos || '— seç —')}</select>`;
  const coklu = (alanAd, n, ops) => Array.from({ length: n }, (_, i) => sl(alanAd, i, ops, (H[alanAd] || [])[i])).join(' ');
  const bilgi = a => a ? ` <button type="button" class="buyu-ad" data-detay="${esc(a)}" title="Açıklama">ⓘ</button>` : '';
  let x = '';
  if (T24) { const s24 = hesapla(ch); x = T24.map(([a, n, et, ops]) => `${et}: ${coklu(a, n(s24), ops())}${/büyü/i.test(et) ? (H[a] || []).slice(0, n(s24)).map(bilgi).join('') : ''}`).join('<br>'); }
  else if (an === 'skilled') x = 'Beceriler: ' + coklu('beceri', 3, TUM_BECERILER.map(b => [b, BECERILER[b].ad]));
  else if (an === 'weapon master') x = 'Silahlar: ' + coklu('silah', 4, SILAHLAR.filter(w => !w.k24).map(w => [w.id, w.ad]));
  else if (an === 'elemental adept') x = 'Hasar türü: ' + sl('tur', null, ELEMENT_TURLERI.map(t => [t, t]), H.tur);
  else {
    const sabitL = an === 'magic initiate' && K24(ch) && (ARKAPLANLAR[ch.arkaplan] || {}).featListe; if (sabitL) H.liste = sabitL;
    x = 'Sınıf listesi: ' + sl('liste', null, HUNER_SINIF_LISTE.filter(([k]) => !(an === 'magic initiate' && K24(ch)) || (sabitL ? k === sabitL : K24_BUYU_CIRAGI.includes(k))).map(([k, ad, y]) => [k, `${ad} (${YETENEK_KISA[y]})`]), H.liste);
    if (H.liste) {
      const L = (sv, rit) => BUYULER.filter(b => b.seviye === sv && b.siniflar.includes(H.liste) && (!rit || b.ritual)).map(b => [b.ad, b.ad]);
      if (an === 'magic initiate') x += '<br>Cantrip: ' + coklu('cantrip', 2, L(0)) + bilgi((H.cantrip || [])[0]) + bilgi((H.cantrip || [])[1]) + '<br>1. seviye büyü: ' + sl('buyu', null, L(1), H.buyu) + bilgi(H.buyu) + (K24(ch) ? '<br>Büyü yeteneği: ' + sl('yet', null, ['INT', 'WIS', 'CHA'].map(y => [y, YETENEK_AD[y]]), H.yet, '— listenin yeteneği —') : '');
      else x += '<br>Ritüel büyüleri: ' + coklu('buyu', 2, L(1, true)) + (H.buyu || []).map(bilgi).join('');
    }
  }
  return `<div class="huner-secim">${x}</div>`;
}

/* hüner ekleme: +1 yetenek kutusu yalnızca seçim gerektiren hünerde ve yalnızca izin verilen yeteneklerle görünür */
document.addEventListener('change', e => {
  if (e.target.id !== 'huner-sec') return;
  const h = HUNERLER[e.target.value], yS = document.getElementById('huner-yet'), b = document.getElementById('huner-bilgi'), A = (h && h.artis) || [];
  yS.hidden = A.length < 2; yS.innerHTML = A.length < 2 ? '' : secenekler(A.map(y => [y, YETENEK_AD[y]]), '', '— +1 yetenek seç —');
  b.hidden = !h; b.textContent = h ? h.aciklama : '';
});

/* Varyant İnsan başlangıç hüneri: listeden seç */
document.addEventListener('change', e => {
  const t = e.target; if (!t.matches || !t.matches('[data-irk-huner], [data-irk-huner-yet]')) return;
  const kutu = t.closest('.coklu'); const k = kutu.querySelector('[data-irk-huner]').value; const yS = kutu.querySelector('[data-irk-huner-yet]');
  if (!k) { ch.irkHuner = ''; ciz(true); return; }
  const h = HUNERLER[k]; const ad = k.replace(/\b\w/g, c => c.toUpperCase());
  const y = t.matches('[data-irk-huner]') ? '' : (yS ? yS.value : '');
  ch.irkHuner = ad + (h.artis && h.artis.length > 1 && y && h.artis.includes(y) ? ` (${YETENEK_KISA[y]})` : h.artis && h.artis.length === 1 ? '' : '');
  ciz(true);
});
