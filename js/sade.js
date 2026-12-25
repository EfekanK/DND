/* Sadelik: ilk girişte karşılama, davet bağlantısı (?oda=KOD), eksik seçimleri doldurma, telefonda küçülen zar paneli ve bölüm düğmeleri,
   DM panelinde "üç adımda başlayın". Diğer dosyalardan sonra yüklenir. */
'use strict';

const SADE = { oda: '', kural: '', once: null, zp: false, ilk: false };
const sadeOyuncu = () => typeof hizliAc === 'function' && typeof olaylariBagla === 'function';
const sadeOku = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const sadeYaz = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* gizli pencere */ } };
/* hiç dokunulmamış karakter (site ilk açıldığında kendiliğinden oluşan) */
const sadeBosMu = c => !c || (!String(c.ad || '').trim() && Object.values(c.puanlar || {}).every(p => +p === 8) && !((c.beceri || {}).sinif || []).filter(Boolean).length && !(c.silahlar || []).length);
const sadeEk = v => (v === '2024' ? '5.5 (2024)' : '2014');

/* ------------------------------------------------------------ DAVET BAĞLANTISI */
/* panel bilgisayardan açıldıysa oyuncular o adrese ulaşamaz: sitenin adresi verilir */
function davetBaglantisi() {
  const web = /^https?:$/.test(location.protocol) && !/^(localhost|127\.|\[::1\]|192\.168\.|10\.)/.test(location.hostname);
  return (web ? new URL('./', location.href).href : 'https://efekank.github.io/DND/') + '?oda=' + encodeURIComponent(dm.esOda) + (dmKural() === '2024' ? '&k=2024' : '');
}
/* katılma penceresi: hangi karakterle girileceği */
function sadeKatilHTML() {
  const L = kutuphaneOku().liste.filter(g => !sadeBosMu(g.ch));
  if (sadeBosMu(ch) && !L.length) return '<div class="sd-uyari">Önce bir karakterin olmalı. Sınıfını seçmen yeterli, gerisi hazır gelir.<br><button type="button" class="dugme ana" data-es="karakterYap">✚ Karakter oluştur</button></div>';
  const bos = sadeBosMu(ch);
  return `<label class="sd-kim">Hangi karakterle? <select data-sd-kim>${bos ? '<option value="">— seç —</option>' : ''}${L.map(g => `<option value="${esc(g.id)}"${g.id === aktifId ? ' selected' : ''}>${esc(g.ch.ad || 'Adsız')} · ${esc(((sinifTablo(g.ch) || {})[g.ch.sinif] || {}).ad || '')} ${+g.ch.seviye || 1} · ${sadeEk(g.ch.kural)}</option>`).join('')}</select></label>`;
}

/* ------------------------------------------------------------ KARŞILAMA */
function sadeModal(html) { document.getElementById('modal-icerik').innerHTML = html; document.getElementById('modal').hidden = false; }
const sadeSec = (is, ikon, ad, acik, ana) => `<button type="button" class="sd-sec${ana ? ' ana' : ''}" data-sd="${is}"><span aria-hidden="true">${ikon}</span><b>${ad}</b><small>${acik}</small></button>`;
function sadeKarsila() {
  sadeModal(`<h3>👋 Hoş geldin!</h3>
    ${SADE.oda ? `<p class="sd-davet">🌐 <b>${esc(SADE.oda)}</b> odasına davet edildin. Önce karakterini seç, sonra oyuna katılırsın.</p>` : '<p class="modal-alt">Ne yapmak istiyorsun?</p>'}
    <div class="sd-secimler">
      ${sadeSec('hizli', '⚡', 'Hemen oynamak istiyorum', 'Sınıfını seç; karakterin bir dakikada hazır. Yeni başlayanlar için en kolayı.', true)}
      ${sadeSec('form', '✍', 'Karakterimi kendim yapacağım', 'Adım adım form. Takıldığın yerde eksikleri senin için doldurabilir.')}
      ${sadeSec('yukle', '📂', 'Karakter dosyam var', 'Başka cihazda kaydettiğin karakteri aç.')}
      ${SADE.oda ? '' : sadeSec('dm', '🛡', 'Oyunu ben yönetiyorum (DM)', 'Harita, yaratıklar ve oyuncular için DM paneli.')}
    </div>`);
}
/* yeni karakter oluşturulunca sıradaki adım sorulur */
function sadeHazir() {
  const bagli = ES.durum === 'acik';
  sadeModal(`<h3>🎉 ${esc(ch.ad)} hazır!</h3><p class="modal-alt">Karakterin kaydedildi. "📚 Karakterlerim" içinde bulabilirsin.</p>
    <div class="sd-secimler">
      ${bagli ? '' : sadeSec('katil', '🌐', 'Oyuna katıl', SADE.oda ? `${esc(SADE.oda)} odasına bağlan.` : 'DM\'in verdiği oda koduyla bağlan.', !!SADE.oda)}
      ${sadeSec('oyna', '🎲', 'Oyun sayfasını aç', 'Zar at, canını ve büyülerini takip et.', !SADE.oda)}
      ${sadeSec('duzenle', '✏', 'Karakteri değiştir', 'Adını, eşyalarını, büyülerini düzenle.')}
    </div>`);
}
function sadeIs(is) {
  const kapat = () => { document.getElementById('modal').hidden = true; };
  if (is === 'dm') { sadeYaz('dnd_hosgeldin', ''); location.href = 'dm.html'; return; }
  sadeYaz('dnd_hosgeldin', '1');
  if (is === 'hizli') { hizliAc(); if (SADE.oda && SADE.kural) { HZ.kural = SADE.kural; hizliYenile('[data-hz-olustur]'); } return; }
  kapat();
  if (is === 'form' || is === 'duzenle') { document.body.classList.remove('onizleme'); if (is === 'form' && SADE.kural && (ch.kural || '2014') !== SADE.kural) kuralDegistir(ch, SADE.kural); ciz(true); const a = document.querySelector('#form [data-k="ad"]'); if (a && is === 'form') a.focus(); }
  if (is === 'yukle') document.getElementById('dosya').click();
  if (is === 'katil') { ES.panelDefter = false; if (SADE.oda) { ES.katiliyor = true; esOyuncuKatil(SADE.oda); } esPanelAc(); }
  if (is === 'oyna') { document.body.classList.add('onizleme'); window.scrollTo(0, 0); }
}

/* ------------------------------------------------------------ EKSİKLERİ DOLDUR */
/* yapılmış seçimlere dokunmaz; yalnızca boş kalanları sınıfa uygun önerilerle tamamlar */
function sadeDoldur(c) {
  const k24 = K24(c), C = HZ_SINIF[c.sinif], Y = C.y.split(' '), T = sinifTablo(c)[c.sinif], zihin = Y.find(y => ['INT', 'WIS', 'CHA'].includes(y)), sv = +c.seviye || 1;
  const irk = IRKLAR[c.irk] || {}, ap = ARKAPLANLAR[c.arkaplan] || {};
  if (!String(c.ad || '').trim()) c.ad = hizliAd(c.irk);
  if (sv >= T.altSinifSeviye && !T.altsiniflar[c.altsinif]) { const o = k24 ? C.alt24 : C.alt14; c.altsinif = T.altsiniflar[o] ? o : Object.keys(T.altsiniflar)[0]; }
  if (Object.values(c.puanlar).every(p => +p === 8)) { c.yontem = 'standard'; Y.forEach((y, i) => { c.puanlar[y] = STANDART_DIZI[i]; }); }
  else if ((c.yontem || 'pointbuy') === 'pointbuy') { // kalan puanlar sınıfın önem sırasıyla; 14 ve 15 ikişer puan tutar
    let kalan = 27 - (hesapla(c).pointBuyHarcanan || 0);
    for (let i = 0; i < 60 && kalan > 0; i++) { const y = Y.find((q, j) => { const p = +c.puanlar[q], bedel = p >= 13 ? 2 : 1; return p < (j < 2 ? 15 : j < 4 ? 14 : 15) && bedel <= kalan; }) || Y.find(q => +c.puanlar[q] < 13); if (!y) break; kalan -= +c.puanlar[y] >= 13 ? 2 : 1; c.puanlar[y] = +c.puanlar[y] + 1; }
  }
  if (ap.yetenekler && !apBonusHesapla(c, ap).tamam) { const L = Y.filter(y => ap.yetenekler.includes(y)); c.apBonus = { tur: '21', iki: L[0], bir: L[1] }; }
  if (irk.yetenekSecim && !c.turYetenek) c.turYetenek = zihin;
  if (irk.ejderSoyu && !c.ejder) c.ejder = C.ejder || 'Red';
  const A = altirkGetir(c), sb = A.serbestBonus || irk.serbestBonus;
  if (sb) { const V = [...new Set((c.serbestBonus || []).filter(Boolean))]; c.serbestBonus = [...V, ...Y.filter(y => !(sb.haric || []).includes(y) && !V.includes(y))].slice(0, sb.adet); }
  if (A.feat && !String(c.irkHuner || '').trim()) c.irkHuner = (k24 ? ['Alert 2024', 'Tough'] : ['Tough']).find(f => f.toLowerCase() !== ap.feat);
  for (let i = 0; i < 40; i++) { const s = hesapla(c); if (s.asiToplam >= s.asiButce) break; const y = Y.find(q => s.puan[q] < 20 && s.puan[q] % 2) || Y.find(q => s.puan[q] < 20); if (!y) break; c.asi[y] = (+c.asi[y] || 0) + 1; }
  c.hunerSecim = c.hunerSecim || {}; c.secimler = c.secimler || {};
  hzAltSecimler(c, C, k24, zihin);
  if (!bsDurum(c).alindi && !(c.silahlar || []).length && !String(c.ekipman || '').trim()) hzEkipman(c, C, k24);
  hzUstalik(c, C);
}
/* eksik satırının ait olduğu bölüm */
function sadeBolum(m) {
  const r = /karakter adı/i.test(m) ? /Temel/ : /^Irk becerileri|ek dil|beceri |becerisi|^Uzmanlık|Bilginin|^Geçmiş/i.test(m) ? /Arka Plan|Geçmiş/ : /^Irk|Ejder soy/i.test(m) ? /Irk|Tür/ : /^Yetenek puan/i.test(m) ? /Yetenek/ : /ustalığı/.test(m) ? /Ekipman/ : /büyü|cantrip/i.test(m) ? /Büyü/ : /Sınıf/;
  const L = [...document.querySelectorAll('#adimlar [data-adim]')]; return L.find(a => r.test(a.textContent)) || L.find(a => /Sınıf/.test(a.textContent));
}
if (sadeOyuncu()) {
  const _oz = ozetOlustur;
  // eslint-disable-next-line no-global-assign
  ozetOlustur = function (s) {
    let h = _oz.call(this, s);
    h = h.replace(/(<div class="eksikler">)([\s\S]*?)(<\/div>)/, (m, a, ic, z) => a + ic.replace(/<li>([\s\S]*?)<\/li>/g, '<li><button type="button" class="sd-git" data-sd-git title="İlgili bölüme git">$1</button></li>') + '<button type="button" class="dugme kucuk ana" data-sd="doldur" title="Yaptığın seçimlere dokunmaz; boş kalanları sınıfına uygun önerilerle tamamlar">✨ Eksikleri benim için doldur</button>' + z);
    if (SADE.once && SADE.once.id === aktifId) h += '<div class="sd-geri">✨ Eksikler dolduruldu. <button type="button" class="dugme kucuk" data-sd="geriAl">↶ Geri al</button></div>';
    return h;
  };
}

/* ------------------------------------------------------------ TELEFONDA ZAR PANELİ VE BÖLÜM DÜĞMELERİ */
if (typeof ozPanel === 'function' && sadeOyuncu()) {
  const _op = ozPanel;
  // eslint-disable-next-line no-global-assign
  ozPanel = function () {
    const p = _op.apply(this, arguments) || document.getElementById('zar-panel'); if (!p) return p;
    if (!p.querySelector('.zp-bas')) p.insertAdjacentHTML('afterbegin', `<button type="button" class="zp-bas" data-sd="zp" aria-expanded="${SADE.zp}">🎲 Zarlar ve yetenekler <span>${SADE.zp ? '▾ küçült' : '▴ aç'}</span></button>`);
    p.querySelectorAll(':scope > .oz-hedefler').forEach(x => x.remove()); p.querySelector('.zp-bas').insertAdjacentHTML('afterend', ozHedefSec());
    p.classList.toggle('kucuk', !SADE.zp);
    return p;
  };
}
const SADE_GIT = [['❤ Can', /Mevcut Can/], ['⚔ Saldırı', /^Saldırılar/], ['🎯 Beceri', /^Beceriler/], ['🎒 Eşya', /^Ekipman/], ['📜 Özellik', /^Özellikler ve/], ['✨ Büyü', null]];
function sadeGitCubugu() {
  const s = document.getElementById('sayfa'); if (!s || document.getElementById('sayfa-git')) return;
  s.insertAdjacentHTML('beforebegin', `<div id="sayfa-ust"><nav id="sayfa-git" aria-label="Sayfanın bölümleri">${SADE_GIT.map(([a], i) => `<button type="button" data-sd-bolum="${i}">${a}</button>`).join('')}</nav></div>`);
  new MutationObserver(sadeSerit).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', sadeSerit);
}
/* telefonda oturum şeridi sayfanın üstünü örtmesin: bölüm düğmelerinin üstüne yerleşir */
function sadeSerit() {
  const s = document.getElementById('es-serit'), u = document.getElementById('sayfa-ust'); if (!s || !u) return;
  const h = document.body.classList.contains('onizleme') && matchMedia('(max-width: 820px)').matches ? u : document.body;
  if (s.parentNode !== h) h.insertBefore(s, h === u ? u.firstChild : null);
}
if (typeof esOyuncuSerit === 'function') {
  const _es = esOyuncuSerit;
  // eslint-disable-next-line no-global-assign
  esOyuncuSerit = function () { const r = _es.apply(this, arguments); sadeSerit(); return r; };
}
function sadeBolumEl(i) {
  if (!SADE_GIT[i][1]) { const b = document.querySelector('#sayfa .s-bizgara'); return b && b.closest('.sayfa'); }
  const k = [...document.querySelectorAll('#sayfa .s-kutu-ad')].find(x => SADE_GIT[i][1].test(x.textContent.trim())); return k && k.closest('.s-kutu');
}

/* ------------------------------------------------------------ DM: ÜÇ ADIMDA BAŞLAYIN */
function sadeDmBasla() {
  const acik = ES.durum === 'acik';
  return `<section class="dm-bos sd-basla"><h3>👋 Üç adımda başlayın</h3><ol>
    <li class="${acik ? 'tamam' : 'sira'}"><b>Oyuncuları çağırın</b>${acik ? `<p>Oda açık. Bağlantıyı oyunculara gönderin; kartları buraya kendiliğinden gelir.</p><button type="button" class="dugme ana" data-es="davet">🔗 Davet bağlantısını kopyala</button> <span class="sd-kod">Oda kodu: <b>${esc(dm.esOda)}</b></span>` : `<p>Çevrimiçi oturumu başlatın, çıkan bağlantıyı oyunculara gönderin.</p><button type="button" class="dugme ana" data-es="panel">🌐 Çevrimiçi oturum aç</button>`}</li>
    <li><b>Masayı hazırlayın</b><p>Haritayı yükleyin ya da rastgele zindan üretin, yaratıkları yerleştirin.</p><button type="button" class="dugme" data-sd="masa">⚔ Savaş Masası'na git</button></li>
    <li><b>Oynayın</b><p>Oyuncular katılınca canlarını, zarlarını ve durumlarını bu ekrandan izlersiniz.</p></li></ol>
    <p class="sd-diger">Tek başınıza denemek için: <button type="button" class="dugme kucuk" data-sd="ornekDm">🧪 Örnek karakter ekle</button></p>
    <p class="sd-diger">İnternetsiz oynuyorsanız: <button type="button" class="dugme kucuk" data-eylem="ice">📂 Dosyadan karakter ekle</button> <button type="button" class="dugme kucuk" data-eylem="ktListe">📚 Bu tarayıcıdaki karakterler</button></p></section>`;
}
/* oyuncu katılınca pencere kapanır, oyun sayfası açılır */
if (!ES.dmMi) {
  const _ea = esArayuz;
  // eslint-disable-next-line no-global-assign
  esArayuz = function () {
    const r = _ea.apply(this, arguments);
    if (ES.katiliyor && ES.durum === 'acik') {
      ES.katiliyor = false;
      setTimeout(() => { // DM kural sürümü yüzünden geri çevirebilir; önce yanıtı beklenir
        if (ES.durum !== 'acik' || ES.kuralHata) return;
        SADE.oda = ''; const p = document.getElementById('es-panel'); if (p) p.hidden = true;
        document.getElementById('modal').hidden = true; if (!document.body.classList.contains('onizleme')) { document.body.classList.add('onizleme'); window.scrollTo(0, 0); }
        esBildirimGoster('🌐 Oyuna katıldın. Bu senin oyun sayfan.');
      }, 900);
    }
    return r;
  };
}
if (ES.dmMi) {
  const _ea = esArayuz;
  // eslint-disable-next-line no-global-assign
  esArayuz = function () {
    const r = _ea.apply(this, arguments);
    const b = document.querySelector('.sd-basla'), im = ES.durum + dm.esOda; if (b && b.dataset.im !== im) { b.outerHTML = sadeDmBasla(); const y = document.querySelector('.sd-basla'); if (y) y.dataset.im = im; }
    return r;
  };
}

/* ------------------------------------------------------------ OLAYLAR */
document.addEventListener('click', e => {
  const t = e.target.closest ? e.target : null; if (!t) return;
  document.querySelectorAll('details.acilir[open]').forEach(d => { if (!d.contains(t) || t.closest('.acilir-ic button')) d.open = false; });
  const g = t.closest('[data-sd-git]');
  if (g) { const a = sadeBolum(g.textContent); if (a) a.click(); return; }
  const b = t.closest('[data-sd-bolum]');
  if (b) { const h = sadeBolumEl(+b.dataset.sdBolum); if (h) window.scrollTo({ top: h.getBoundingClientRect().top + window.scrollY - document.getElementById('sayfa-ust').offsetHeight - 8, behavior: 'smooth' }); return; }
  if (t.closest('[data-hz-bos]')) { document.getElementById('modal').hidden = true; if (!sadeBosMu(ch)) { const k = yeniKarakter(); if (HZ.kural === '2024') kuralDegistir(k, '2024'); yeniKayit(k); } else if ((ch.kural || '2014') !== HZ.kural) kuralDegistir(ch, HZ.kural); sadeIs('form'); window.scrollTo(0, 0); return; }
  const d = t.closest('[data-sd]'); if (!d) return;
  const is = d.dataset.sd;
  if (is === 'doldur') { SADE.once = { id: aktifId, ch: JSON.stringify(ch) }; sadeDoldur(ch); ciz(true); return; }
  if (is === 'geriAl') { const o = SADE.once; SADE.once = null; if (o && o.id === aktifId) { ch = Object.assign(yeniKarakter(), JSON.parse(o.ch)); ciz(true); } return; }
  if (is === 'zp') { SADE.zp = !SADE.zp; ozPanel(); return; }
  if (is === 'masa') { document.querySelector('#sekmeler [data-sekme="masa"]').click(); return; }
  if (is === 'ornekDm') { const c = ornekKarakter(); if (dmKural() === '2024') { kuralDegistir(c, '2024'); const L = (ARKAPLANLAR[c.arkaplan] || {}).yetenekler || [], iki = L.includes('INT') ? 'INT' : L[0]; c.apBonus = { tur: '21', iki, bir: L.find(y => y !== iki) }; } dm.karakterler.push({ id: yeniId(), ch: c, durumlar: [], kons: false, dmNot: '' }); dmKaydet(); ciz(); return; }
  sadeIs(is);
});
document.addEventListener('change', e => {
  if (!e.target.matches || !e.target.matches('[data-sd-kim]') || !e.target.value) return;
  const kod = (document.getElementById('es-kod') || {}).value || ''; if (kod) SADE.oda = esKodTemiz(kod);
  ES.kuralHata = null; ES.hata = ''; kutuphaneEylem('ac', e.target.value); esPanelAc();
});
/* telefonda üst menü: seyrek kullanılan düğmeler ☰ ile açılır, birine basınca kapanır */
document.addEventListener('click', e => {
  const t = e.target.closest ? e.target : null; if (!t) return; const m = t.closest('[data-tel-menu]');
  document.querySelectorAll('[data-tel-menu]').forEach(b => { const kap = b.parentElement, ac = b === m ? !kap.classList.contains('tel-acik') : kap.classList.contains('tel-acik') && kap.contains(t) && (!t.closest('button:not(.tema-dugme), a') || !!t.closest('.oy-boyut')); kap.classList.toggle('tel-acik', ac); b.setAttribute('aria-expanded', ac); });
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('details.acilir[open]').forEach(d => { d.open = false; }); });

if (sadeOyuncu()) {
  const p = new URLSearchParams(location.search);
  if (p.has('oda')) {
    const kod = esKodTemiz(p.get('oda')); if (kod.length === 6) { SADE.oda = kod; SADE.kural = p.get('k') === '2024' ? '2024' : '2014'; }
    /* yenileyince davet yeniden açılmasın */
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* file:// */ }
  }
  window.addEventListener('DOMContentLoaded', () => { // window: karakter ui.js'te aynı olayda yüklenir, ondan sonra çalışmalı
    sadeGitCubugu();
    if (p.has('ornek') || p.has('onizle')) return;
    const L = kutuphaneOku().liste, yeni = !L.some(g => !sadeBosMu(g.ch)), a = esAyarOku();
    if (yeni && (SADE.oda || !sadeOku('dnd_hosgeldin'))) sadeKarsila();
    else if (SADE.oda && !(a.aktif && a.kod === SADE.oda)) esPanelAc();
  });
}

/* ------------------------------------------------------------ DM: HARİTA PENCERESİ (önce harita seç, ayrıntılar kapalı) */
if (typeof haritaDmHTML === 'function') {
  const _hs = haritaDmHTML;
  // eslint-disable-next-line no-global-assign
  haritaDmHTML = function () {
    const h = _hs.apply(this, arguments), i = h.indexOf('<div class="hr-duzen">'); if (i < 0) return h;
    const t = document.createElement('template'); t.innerHTML = h.slice(0, i);
    const a = t.content.querySelector('.hr-arac'), isaret = t.content.querySelector('.hr-isaret-arac'); if (!a) return h;
    const al = sec => { const e = a.querySelector(sec); return e ? e.closest('label') || e : null; };
    const kat = (k, ad, L, acik) => { const e = document.createElement('details'); e.className = 'ks-kat'; e.dataset.katlanir = k; if (acik || (dm.katlar || {})[k]) e.setAttribute('open', ''); e.innerHTML = `<summary>${ad}</summary><div class="sd-hr-sat"></div>`; e.lastChild.append(...L.filter(Boolean)); return e; };
    const secim = document.createElement('div'); secim.className = 'sd-hr-sec';
    secim.append(...['[data-hr="resim"]', '[data-zn-ac]', '[data-sh-ac]'].map(al).filter(Boolean));
    const gor = document.createElement('div'); gor.className = 'sd-hr-sat'; gor.append(...['[data-hr-ayar="paylas"]', '[data-es-ayar="canGoster"]'].map(al).filter(Boolean));
    const izgara = kat('izgara', '📐 Izgara (kareler resme oturmuyorsa)', ['[data-izo]', '[data-hr-ayar="izgara"]', '[data-hr-ayar="hucre"]', '[data-hr-ayar="ox"]', '[data-hr-ayar="oy"]'].map(al));
    const diger = kat('haritaDiger', '⚙ Diğer', [...a.children]);
    a.append(secim, gor, izgara); if (diger.lastChild.children.length) a.append(diger);
    if (isaret) { const e = kat('isaret', '🔥 Yer işaretleri (alev, su, tuzak…)', [], !!HR.arac); isaret.before(e); e.lastChild.replaceWith(isaret); a.append(e); }
    return t.innerHTML + h.slice(i);
  };
}

/* ------------------------------------------------------------ OYUN SAYFASI: açılınca savaş düzeni hemen çizilir, sayfa yenilenince geri gelir */
if (sadeOyuncu()) {
  let onceki = document.body.classList.contains('onizleme');
  new MutationObserver(() => {
    const a = document.body.classList.contains('onizleme'); if (a === onceki) return; onceki = a;
    try { sessionStorage.setItem('dnd_oyunsayfasi', a ? '1' : ''); } catch (h) { /* yok */ }
    if (typeof svCiz === 'function') svCiz();
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('DOMContentLoaded', () => {
    try { if (sessionStorage.getItem('dnd_oyunsayfasi') === '1' && !kayitKapali) document.body.classList.add('onizleme'); } catch (h) { /* yok */ }
  });
}

/* ------------------------------------------------------------ DM: Savaş Masası'nın yan paneli kapanabilir */
if (typeof dm !== 'undefined' && typeof kayitCiz === 'function') window.addEventListener('DOMContentLoaded', () => {
  const b = document.createElement('button'); b.id = 'sag-kapat'; b.type = 'button';
  const uygula = () => { document.body.classList.toggle('sag-kapali', !!dm.sagKapali); b.textContent = dm.sagKapali ? '‹' : '›'; b.title = dm.sagKapali ? 'Zar kaydını aç' : 'Zar kaydını kapat'; b.setAttribute('aria-label', b.title); };
  b.onclick = () => { dm.sagKapali = !dm.sagKapali; dmKaydet(); uygula(); window.dispatchEvent(new Event('resize')); };
  document.body.appendChild(b); uygula();
});

/* öğretici kartı (DM ve oyuncu): basılacak yerlerin üstüne gelmez. Boş köşe varsa oraya geçer, yoksa kısalır
   (hikâye 📖 ile açılır), o da yetmezse işaretlerin arasındaki boşluğa oturur. Yeri uygunsa kıpırdamaz. */
function kartYerlestir(e, H, key) {
  if (!e) return; const m = 8, R = H.filter(z => z && z.isConnected).map(z => z.getBoundingClientRect()).filter(q => q.width && q.bottom > 0 && q.top < innerHeight);
  const yeni = e._yer !== key, ort = (u, b) => { const k = e.getBoundingClientRect(); return R.reduce((n, q) => n + Math.max(0, Math.min(q.right, k.right) + m - Math.max(q.left, k.left)) * Math.max(0, Math.min(q.bottom, b) + m - Math.max(q.top, u)), 0); };
  const simdi = () => { const k = e.getBoundingClientRect(); return ort(k.top, k.bottom); };
  if (yeni) { e._yer = key; e._oku = false; } if (!yeni && !simdi()) return;
  const koy = (ust, y) => { e.classList.toggle('dn-ustte', ust); e.style.top = y == null ? '' : y + 'px'; e.style.bottom = y == null ? '' : 'auto'; };
  const eski = e.classList.contains('dn-ustte'), dene = () => { for (const u of [eski, !eski]) { koy(u); if (!simdi()) return true; } return false; };
  if (!e._oku) e.classList.remove('dn-kisa'); if (dene() || e._oku) return;
  e.classList.add('dn-kisa'); if (dene()) return;
  const k = e.getBoundingClientRect(), o = k.width / e.offsetWidth || 1, h = k.height; let iyi = null;
  [m, innerHeight - h - m, ...R.flatMap(q => [q.top - h - m - 2, q.bottom + m + 2])].filter(y => y >= 0 && y + h <= innerHeight).forEach(y => { const n = ort(y, y + h); if (!iyi || n < iyi[0]) iyi = [n, y]; });
  if (iyi) koy(false, iyi[1] / o);
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.dn-ac'); if (!b) return; const k = b.closest('#dn-kart'); k._oku = true; k.classList.remove('dn-kisa'); });
