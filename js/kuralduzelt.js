/* Kural düzeltmeleri (2014 ve 5.5): ırk/sınıf avantajları, öfke sınırları, etki bitiş anları, eşikli ve çok seçenekli büyüler.
   index.html ve dm.html ortak kullanır; bütün sarmalayıcılardan sonra yüklenir. */
'use strict';

const KR_DM = typeof dm !== 'undefined';
const krAgir = s => !!(s && s.zirh && s.zirh.tur === 'heavy');
const KR_ETKISIZ = ['Etkisiz', 'Felçli', 'Sersemlemiş', 'Bilinçsiz', 'Taşlaşmış'];
const krEtkisiz = L => (L || []).find(d => KR_ETKISIZ.includes(d)) || '';
const krBuyuMu = ad => !!(ad && (BUYU_BUL[ad] || BUYU_BUL[tpBuyuAdBul(ad)]));
const krAcikTepki = s => `Hedef ${s.k24 ? 'sıradaki turunun başına' : 'senin bir sonraki turunun sonuna'} kadar tepki kullanamaz`;
const krEtkiN = (ad, sv) => ad === 'Aid' ? 5 * Math.max(1, (parseInt(sv) || 2) - 1) : ad === 'Heroism' ? (() => { const c = tpBaglam(); if (!c) return '…'; const s = hesapla(c.ch), b = (s.tumBuyu || []).find(x => (x.seviyeli || []).some(z => z.ad === ad)) || s.buyu || {}; return Math.max(1, s.mod[b.yetenek] || 0); })() : ad === "Heroes' Feast" ? '2d10' : '';
function krGucluCantrip(c, ad) { const b = BUYU_BUL[tpBuyuAdBul(ad)]; return !!b && b.seviye === 0 && !!c && tpOzellik(hesapla(c.ch), 'Güçlü Cantrip'); }
const krKacinma = (ch, s) => (tpOzellik(s, 'Kaçınma') || (s.k24 && (tpOzellik(s, 'Birlikte Kaçınma') || etkiVar(ch, 'Birlikte Kaçınma')))) && !(K24(ch) && krEtkisiz(ozDurumlar(ch).durumlar));

/* ======================= d20: hangi beceri / yetenek ======================= */
function krBec(tur, yet, ad) {
  if (BECERILER[yet]) return { tur, k: yet, y: BECERILER[yet].y };
  if (YETENEK_AD[yet]) return { tur, k: '', y: yet };
  ad = String(ad || ''); if (tur !== 'kontrol' || !ad) return { tur, k: '', y: '' };
  const b = Object.keys(BECERILER).filter(k => ad.endsWith(BECERILER[k].ad)).sort((p, q) => BECERILER[q].ad.length - BECERILER[p].ad.length)[0];
  return b ? { tur, k: b, y: BECERILER[b].y } : { tur, k: '', y: Object.keys(YETENEK_AD).find(k => ad.endsWith(YETENEK_AD[k] + ' kontrolü')) || '' };
}
{ const _od = ozDurumlar; ozDurumlar = function (ch) { const r = _od.apply(this, arguments); if (r && ch) Object.defineProperty(r, 'ch', { value: ch, configurable: true }); return r; }; }
/* Öfke, Büyütme/Küçültme, 5.5 Üstün Atlet */
{ const _de = durumEtkisi; durumEtkisi = function (dz, tur, yet) {
  const r = _de.apply(this, arguments); if (!dz || (tur !== 'kontrol' && tur !== 'kurtarma')) return r;
  const A = OZ._zirhAt && OZ._zirhAt.tur === tur ? OZ._zirhAt : null, B = krBec(tur, yet || '', A ? A.ad : ''), c = dz.ch;
  if (B.y === 'STR') {
    if (c && (c.oyun || {}).ofkeli && !krAgir(hesapla(c))) r.av.push('Öfke');
    const e = (dz.etkiler || []).find(z => z && z.etki && z.ad === 'Enlarge/Reduce'); if (e) (e.n === 2 ? r.dez : r.av).push(e.n === 2 ? 'Küçültme' : 'Büyütme');
  }
  if (c && B.k === 'athletics' && tur === 'kontrol' && K24(c) && tpOzellik(hesapla(c), 'Üstün Atlet')) r.av.push('Üstün Atlet');
  /* 5.5: koşulsuz kurtarma avantajları karakter kâğıdından atınca da sayılır */
  if (c && tur === 'kurtarma' && K24(c)) { const s = hesapla(c); if (yet === 'DEX' && TP_SV(s, 'barbarian') >= 2 && !krEtkisiz(dz.durumlar)) r.av.push('Tehlike Sezgisi'); if (['INT', 'WIS', 'CHA'].includes(yet) && tpOzellik(s, 'Gnom Kurnazlığı')) r.av.push('Gnom Kurnazlığı'); }
  return r;
}; }
/* Otto's Irresistible Dance, 2014 Staggering Smite; 2014 Feeblemind: ZEK ve KAR 1 */
const KR_DANS = 'Dans ediyor (Otto)', krE = (L, ad) => (Array.isArray(L) ? L : []).some(e => e && e.etki && e.ad === ad), OTTO = "Otto's Irresistible Dance";
/* Slow, Confusion ve 2014 Staggering Smite altındayken tepki yok */
function krTepkiYok(c) { const L = ((c && c.ch && c.ch.oyun) || {}).etkiler; return ['Slow', 'Confusion', 'Staggering Smite'].find(ad => krE(L, ad)) || ''; }
{ const _ei = ekoIzin; ekoIzin = function (c, tur, ne) { const n = tur === 't' ? krTepkiYok(c) : ''; return n ? ekoUyar(`⛓ ${n} etkisindesin: tepki kullanamazsın.`) : _ei.apply(this, arguments); }; }
{ const _de = durumEtkisi; durumEtkisi = function (dz, tur, yet) {
  const r = _de.apply(this, arguments), L = dz && dz.etkiler; if (!L || !L.length) return r;
  if ((tur === 'saldiri' || (tur === 'kurtarma' && yet === 'DEX')) && krE(L, OTTO)) r.dez.push('dans ediyor');
  if ((tur === 'saldiri' || tur === 'kontrol') && krE(L, 'Staggering Smite')) r.dez.push('Staggering Smite'); return r;
}; }
{ const _h = hesapla; hesapla = function (ch) {
  const s = _h.apply(this, arguments); if (!s || !krZihin(((ch || {}).oyun || {}).etkiler)) return s;
  ['INT', 'CHA'].forEach(y => { const f = -5 - s.mod[y]; if (!f) return; s.puan = Object.assign({}, s.puan, { [y]: 1 }); s.mod = Object.assign({}, s.mod, { [y]: -5 }); s.kurtarma[y] += f; Object.keys(s.beceri || {}).forEach(b => { if ((BECERILER[b] || {}).y === y) s.beceri[b].bonus += f; }); });
  return s;
}; }
{ const _ek = etkiKur; etkiKur = function (ch, E) { const r = _ek.apply(this, arguments), o = ch.oyun || {}; if (E && E.ad === 'Protection from Poison' && (o.durumlar || []).includes('Zehirlenmiş')) o.durumlar = o.durumlar.filter(d => d !== 'Zehirlenmiş'); return r; }; }
/* Güvenilir Yetenek: yeterli beceride 10 altı 10 sayılır. Yıkılmaz Güç / Boyun Eğmez Kudret: GÜÇ sonucu en az GÜÇ değeri */
function krAltSinir(ch, s, B, d) {
  if (!B || !s) return d;
  if (B.tur === 'kontrol' && B.k && d.nat < 10 && ((s.beceri || {})[B.k] || {}).uzman && tpOzellik(s, 'Güvenilir Yetenek')) { d.toplam += 10 - d.nat; d.detay += ` · Güvenilir Yetenek: ${d.nat} yerine 10`; }
  if (B.y === 'STR' && d.toplam < s.puan.STR && ((B.tur === 'kontrol' && tpOzellik(s, 'Yıkılmaz Güç')) || (K24(ch) && tpOzellik(s, 'Boyun Eğmez Kudret')))) { d.toplam = s.puan.STR; d.detay += ` · en az GÜÇ değerin: ${s.puan.STR}`; }
  return d;
}
{ const _d20 = ozD20; ozD20 = function (bonus, mod, tur) {
  const B = OZ._krBec; OZ._krBec = null; const d = _d20.apply(this, arguments), c = B && B.tur === (tur || 'kontrol') && OZ.baglam && OZ.baglam();
  return c ? krAltSinir(c.ch, hesapla(c.ch), B, d) : d;
}; }
{ const _km = kontrolModu; kontrolModu = function (c, beceri) { const r = _km.apply(this, arguments); const B = OZ._krBec = krBec('kontrol', beceri, ''); setTimeout(() => { if (OZ._krBec === B) OZ._krBec = null; }, 0); return r; }; }

/* ======================= kurtarma avantajları ======================= */
/* v: { yet, buyu, durumlar, tekrarD, tip, ne } → avantaj nedeni ('' = yok) */
function krIrkAv(ch, s, v) {
  const D = [...(v.durumlar || []), ...(v.tekrarD || [])], buyu = !!v.buyu || /^🔁/.test(v.ne || ''), var_ = ad => tpOzellik(s, ad);
  const zehir = D.includes('Zehirlenmiş') || /zehir/i.test(v.tip || '');
  if (zehir && (var_('Cüce Dayanıklılığı') || var_('Gürbüz Direnci'))) return 'zehre dayanıklı';
  if (zehir && etkiVar(ch, 'Protection from Poison')) return 'Protection from Poison';
  if (D.includes('Büyülenmiş') && var_('Peri Soyu')) return 'Peri Soyu';
  if (D.includes('Korkmuş') && var_('Cesur')) return 'Cesur';
  if (['INT', 'WIS', 'CHA'].includes(v.yet) && var_('Gnom Kurnazlığı') && (buyu || K24(ch))) return 'Gnom Kurnazlığı';
  if (D.includes('Yakalanmış') && var_('Güçlü Yapı')) return 'Güçlü Yapı';
  if (buyu && var_('Büyü Direnci')) return 'Büyü Direnci';
  if (D.some(d => d === 'Büyülenmiş' || d === 'Korkmuş') && (var_('Psişik Savunma') || (K24(ch) && var_('Kandıran Dönüş')))) return var_('Psişik Savunma') ? 'Psişik Savunma' : 'Kandıran Dönüş';
  return '';
}
/* oyuncunun kurtarmasına etki eden her şey: { av, dez, oto, neden } */
function krKartEtki(ch, s, v) {
  const e = durumEtkisi(ozDurumlar(ch), 'kurtarma', v.yet), D = ozDurumlar(ch).durumlar;
  if (v.yet === 'DEX' && TP_SV(s, 'barbarian') >= 2 && !s.k24 && !krEtkisiz(D) && !D.some(d => d === 'Kör' || d === 'Sağır')) e.av.push('Tehlike Sezgisi');
  const a = krIrkAv(ch, s, v); if (a && !e.av.includes(a)) e.av.push(a);
  return Object.assign(e, { neden: [...e.av, ...e.dez].join(', ') });
}

/* ======================= inisiyatif, saldırı, silah ekleri ======================= */
{ const _ie = iniEtki24; iniEtki24 = function (ch) {
  const r = _ie.apply(this, arguments), s = ch && hesapla(ch); if (!s) return r; const av = r.av.slice();
  if (tpOzellik(s, 'Yabani İçgüdü')) av.push('Yabani İçgüdü'); if (K24(ch) && tpOzellik(s, 'Üstün Atlet')) av.push('Üstün Atlet');
  return { av, dez: r.dez };
}; }
/* Yakalanmaz (2014) / Ele Geçmez (5.5): etkisiz değilken ona saldırılar avantajlı olamaz */
{ const _sd = saldiriDurumModu; saldiriDurumModu = function (a, b, yakin, ie, hedefAd) {
  const r = _sd.apply(this, arguments), h = KR_DM && hedefAd ? hedefAdla(hedefAd) : null; if (!h || !h.k || !r.av.length || krEtkisiz(b)) return r;
  const s = hesaplaK(h.k); if (tpOzellik(s, 'Yakalanmaz') || tpOzellik(s, 'Ele Geçmez')) r.av = []; return r;
}; }
{ const _sd = saldiriDurumModu; saldiriDurumModu = function (a, b, yakin, ie, hedefAd) {
  const r = _sd.apply(this, arguments), h = KR_DM && hedefAd ? hedefAdla(hedefAd) : null, o = h && etkiSahip(h);
  if ((b || []).includes(KR_DANS) || (o && krE(o.etkiler, OTTO))) { const s = h && h.k && !krEtkisiz(b) ? hesaplaK(h.k) : null; if (!s || !(tpOzellik(s, 'Yakalanmaz') || tpOzellik(s, 'Ele Geçmez'))) r.av.push('hedef dans ediyor'); }
  if (ie && krE(ie.etkiler, OTTO)) r.dez.push('saldıran dans ediyor'); if (ie && krE(ie.etkiler, 'Staggering Smite')) r.dez.push('Staggering Smite'); return r;
}; }
{ const _es = ozEkSecenek; ozEkSecenek = function () { const r = _es.apply(this, arguments); if (r && r.ofke && krAgir(r.s)) r.ofke = 0; return r; }; }
{ const _se = ozSurekliEkler; ozSurekliEkler = function (sec, sald) {
  const L = _se.apply(this, arguments), c = (sald === 'melee' || sald === 'ranged') && OZ.baglam && OZ.baglam(), e = c && etkiVar(c.ch, 'Enlarge/Reduce');
  if (e) L.push(e.n === 2 ? { ad: 'Küçültme', sabit: -ozZar(4) } : { ad: 'Büyütme', zar: '1d4', tur: '' }); return L;
}; }

/* ======================= büyü yapma engelleri: öfke, hayvan biçimi ======================= */
let krIzinOk = '';
function krBuyuEngel(c, ad) {
  const o = c.ch.oyun || {}, z = krZihin(o.etkiler, true); if (z) return `${z} etkisindesin: büyü yapamazsın.`; if (o.ofkeli) return 'Öfkeliyken büyü yapamazsın.';
  if (!o.form) return ''; const s = hesapla(c.ch); if (tpOzellik(s, 'Hayvan Büyüleri')) return '';
  if (s.k24 && s.altVar && s.altVar('druid', 'moon') && ['Cure Wounds', 'Moonbeam', 'Starry Wisp', 'Conjure Animals', 'Fount of Moonlight', 'Mass Cure Wounds'].includes(ad)) return '';
  return 'Hayvan biçimindeyken büyü yapamazsın.';
}
{ const _ki = ksBuyuIzin; ksBuyuIzin = function (c, ad) {
  if (!_ki.apply(this, arguments)) return false; if (!c) return true;
  const n = krBuyuEngel(c, ad); if (!n) { if (!(c.ch.oyun || {}).ofkeli && !(c.ch.oyun || {}).form) krIzinOk = ''; return true; }
  const anah = n + (c.ch.esId || c.ch.ad || ''); if (krIzinOk === anah) return true;
  if (!confirm(`${n}\n\nDM izin verdiyse Tamam'a bas.`)) return false; krIzinOk = anah; return true;
}; }

/* ======================= oyuncu sayfası ======================= */
if (!KR_DM) {
  { const _at = ozAt; ozAt = function (el) {
    const d = (el && el.dataset) || {}, c = tpBaglam(), b = c && (d.rSald === 'buyu' || d.rKz) ? BUYU_BUL[tpBuyuAdBul(d.rAd)] : null;
    if (b && b.seviye === 0 && !ksBuyuIzin(c, tpBuyuAdBul(d.rAd))) return;
    OZ._krBec = d.rTur === 'kontrol' || d.rTur === 'kurtarma' ? krBec(d.rTur, d.rYet || '', d.rAd || '') : null;
    try { return _at.apply(this, arguments); } finally { OZ._krBec = null; }
  }; }
  /* 5.5 Güçlü Cantrip: ıskalayınca da yarı hasar. Ray of Sickness: isabet edince zehirler */
  { const _ii = ozIsabetIsle; ozIsabetIsle = function (gid, L) {
    const r = _ii.apply(this, arguments), g = OZ.gecmis.find(x => x.gid === gid); if (!g || !Array.isArray(L)) return r;
    if (g.saldiri && g.saldiri.yariIska && /DM aksini söylemedikçe hasar yok/.test(g.detay || '')) { g.detay = g.detay.replace('ıskaladı — DM aksini söylemedikçe hasar yok', 'ıskaladı — Güçlü Cantrip: hasarı yine de at, yarısı işlenir'); ozPanel(); }
    const vuran = L.filter(s => s.vurdu && !s.kurtarma).map(s => s.ad);
    if (vuran.length && !g.krRay && /^⚡ Ray of Sickness/.test(g.ad || '')) { g.krRay = 1; krRay(vuran); }
    return r;
  }; }
  /* büyünün yuva seviyesi kurtarmayla birlikte DM'e gider (süreli hasarın zarı için) */
  { const _by = ozBuyuYap; ozBuyuYap = function (ad, yol, sv) { const e = OZ._krSv; OZ._krSv = { ad, sv: Math.max(+sv || 0, (BUYU_BUL[ad] || {}).seviye || 0) }; try { return _by.apply(this, arguments); } finally { OZ._krSv = e; } }; }
  { const _oe = ozEkle; ozEkle = function (g) { const K = g && g.kurtarma, S = OZ._krSv; if (K && S && K.buyu === S.ad && !K.sv) K.sv = S.sv; return _oe.apply(this, arguments); }; }

  { const _yk = ykTik; ykTik = function (v) {
    const c = tpBaglam(); if (!c) return _yk.apply(this, arguments); const s = hesapla(c.ch), o = c.ch.oyun = c.ch.oyun || {}, r = (s.kaynaklar || []).find(x => 'kullan:' + x.id === v);
    if (v === 'ofke:ofke') {
      if (krAgir(s) && s.k24) { alert('Ağır zırhla öfkelenemezsin.'); return; }
      const once = !!o.ofkeli, kons = o.kons, z = _yk.apply(this, arguments); if (once || !o.ofkeli) return z; const ek = [];
      if (kons) { o.kons = ''; if (c.buyuYapildi) c.buyuYapildi(false); ek.push(`${kons} konsantrasyonu bitti (öfkeliyken konsantre olunmaz)`); }
      if (krAgir(s)) ek.push('Ağır zırh giydiğin için avantaj, hasar bonusu ve direnç işlemez');
      if (ek.length && OZ.gecmis[0]) { OZ.gecmis[0].detay = (OZ.gecmis[0].detay || '') + `<br><small>${esc(ek.join(' · '))}</small>`; c.kaydet(); c.yenile(); ozPanel(); } return z;
    }
    if (v === 'kullan:ustad' && r) {
      if (ykKalan(c, r) < 1) return _yk.apply(this, arguments); if (!(o.pakt > 0)) { alert('Harcanmış pakt yuvan yok; hakkın duruyor.'); return; }
      const n = o.pakt; o.pakt = 0; ykHarca(c, r); return ykBitir(c, { ad: '🌑 Kadim Ustalık', toplam: '+' + n, sinif: 'buyu', detay: esc(`1 dakika yakardın: ${n} pakt yuvası geri geldi · uzun dinlenmede yenilenir`) });
    }
    if (v === 'kullan:dogal' && r) {
      if (ykKalan(c, r) < 1) return _yk.apply(this, arguments); let kalan = Math.ceil(TP_SV(s, 'druid') / 2); const geri = [];
      ozYuvalar(c.ch, s, 1).filter(z => /^oyun\.yuva\.\d$/.test(z.yol) && z.seviye <= 5 && z.kul > 0).sort((a, b) => b.seviye - a.seviye).forEach(z => { const n = Math.min(z.kul, Math.floor(kalan / z.seviye)); if (n > 0) { geri.push([z.seviye, n]); kalan -= n * z.seviye; } });
      if (!geri.length) { alert('Geri alınacak harcanmış büyü yuvan yok; hakkın duruyor.'); return; }
      geri.forEach(([sv, n]) => { o.yuva[sv] = Math.max(0, (+o.yuva[sv] || 0) - n); }); ykHarca(c, r);
      return ykBitir(c, { ad: '🌿 Doğal Toparlanma', toplam: '🌿', sinif: 'buyu', detay: esc('Geri gelen yuvalar: ' + geri.map(([sv, n]) => `${sv}. seviye ×${n}`).join(', ') + ' · kısa dinlenmede, uzun dinlenmede yenilenir') });
    }
    const im = /^kullan:imza(\d)$/.exec(v);
    if (im && r) {
      const ad = (s.imzaBuyu || [])[+im[1]]; if (!ad) { alert('Gözde büyü seçilmemiş: karakter oluşturucuda Büyüler bölümünden seç.'); return; }
      if (ykKalan(c, r) < 1) return _yk.apply(this, arguments);
      return buyuHakla(ad, 3, () => { ykHarca(c, r, 1); c.kaydet(); c.yenile(); ozPanel(); });
    }
    return _yk.apply(this, arguments);
  }; }

  /* 2014 Dinlenme Şarkısı: kısa dinlenmede can zarı harcayan bir kez fazladan iyileşir */
  const krSarkiZar = lv => (lv >= 17 ? 12 : lv >= 13 ? 10 : lv >= 9 ? 8 : lv >= 2 ? 6 : 0);
  { const _sy = scYap; scYap = function (c, s, id) {
    if (id !== 'canZari' || s.k24) return _sy.apply(this, arguments);
    const o = c.ch.oyun = c.ch.oyun || {}, g0 = OZ.gecmis[0], r = _sy.apply(this, arguments), g = OZ.gecmis[0], y = krSarkiZar(TP_SV(s, 'bard')) || +OZ.krOzan || 0;
    if (g === g0 || !y || o.krSarki) return r;
    o.krSarki = 1; const z = ozIfade('1d' + y); o.hp = Math.min(s.hp, (+o.hp || 0) + z.toplam);
    g.toplam = '+' + ((parseInt(g.toplam) || 0) + z.toplam); g.detay = (g.detay || '') + `<br><small>🎶 Dinlenme Şarkısı: +${z.toplam} (${esc(z.detay)}) · CP ${o.hp}/${s.hp}</small>`; c.kaydet(); c.yenile(); ozPanel(); return r;
  }; }
  if (typeof kisaDinlenmePencere === 'function') { const _kp = kisaDinlenmePencere; kisaDinlenmePencere = function () {
    const r = _kp.apply(this, arguments), s = hesapla(ch), y = document.querySelector('#modal .kd-dugme'); if (!y || s.k24 || TP_SV(s, 'bard') >= 2 || (ch.oyun || {}).krSarki) return r;
    y.insertAdjacentHTML('beforebegin', `<label class="kd-not">🎶 Grupta ozan varsa Dinlenme Şarkısı zarı: <select data-kr-ozan>${[[0, 'ozan yok'], [6, '2–8. seviye: d6'], [8, '9–12: d8'], [10, '13–16: d10'], [12, '17+: d12']].map(([v, t]) => `<option value="${v}"${+OZ.krOzan === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`);
    y.parentNode.querySelector('[data-kr-ozan]').onchange = e => { OZ.krOzan = +e.target.value; }; return r;
  }; }

  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-kr-t]'); if (!b) return; const [id, i] = b.dataset.krT.split(':'), K = (OZ.krT || {})[id], c = tpBaglam(); if (!K || !c) return;
    const D = K.dugme[+i]; if (!D) return; if (D.hedef && !OZ.hedefler.length && typeof ES !== 'undefined' && ES.durum === 'acik') { alert('Önce etkilenen hedefleri seç (inisiyatif listesi ya da harita).'); return; }
    if (D.is(c) === false) return; if (K.tek) { delete OZ.krT[id]; const g = OZ.gecmis.find(x => x.gid === id); if (g) g.detay = String(g.detay).replace(/<span class="zp-ekler">[^]*$/, '<span class="zp-kullanildi">kullanıldı ↑</span>'); ozPanel(); }
  });
}
{ const _ky = kaynakYenile; kaynakYenile = function (ch, s, tur) {
  const o = ch.oyun = ch.oyun || {}, r = (s.kaynaklar || []).find(x => x.id === 'buyuPuani'), once = r ? ykKalan({ ch }, r) : 0, z = _ky.apply(this, arguments); delete o.krSarki;
  if (tur === 'kisa' && r && !K24(ch) && TP_SV(s, 'sorcerer') >= 20) { const n = Math.min(r.max, once + 4); if (r.sayi) o.kalan.buyuPuani = n; else o.kaynak.buyuPuani = r.max - n; } // Büyücülük Onarımı
  return z;
}; }

/* ======================= büyü etkisi düzeltmeleri ======================= */
const KR_DARBE14 = { // 2014: yapınca değil, sıradaki silah isabetinde
  'Thunderous Smite': { zar: () => '2d6 gök gürültüsü', yet: 'STR', d: ['Yerde'], biter: true, not: 'başaramayan 10 ft itilir ve yere düşer' },
  'Searing Smite': { zar: n => `${1 + n}d6 ateş`, dot: true },
  'Wrathful Smite': { zar: () => '1d6 psişik', yet: 'WIS', d: ['Korkmuş'], not: 'başaramayan senden korkar; eylemle KZ\'ne karşı BİL kontrolüyle kurtulur' },
  'Blinding Smite': { zar: () => '3d8 ışıma', yet: 'CON', d: ['Kör'], tekrar: true, not: 'başaramayan kör olur' },
  'Staggering Smite': { zar: () => '4d6 psişik', yet: 'WIS', d: [], biter: true, not: 'başaramayan sıradaki turunun sonuna dek saldırı ve kontrollerde dezavantajlı, tepki kullanamaz' },
  'Ensnaring Strike': { zar: () => '', yet: 'STR', d: ['Kısıtlanmış'], not: 'Büyük ve iri hedef avantajlı atar; başaramayan kısıtlanır, her turunun başında delme hasarı alır' },
};
function krBuyuDuzelt(ad, sv, R) {
  const k = SURUM24.k24, fark = Math.max(0, (sv || 0) - ((BUYU_BUL[ad] || {}).seviye || 0)), bos = { yet: '', zar: '', durumlar: [], tekrar: false, yari: false }, Y = v => Object.assign(R, v);
  if (!k && KR_DARBE14[ad]) return !KR_DM ? Y(bos) : ad === 'Ensnaring Strike' ? Y({ yet: 'STR', durumlar: ['Kısıtlanmış'] }) : R;
  switch (ad) {
    case 'Guardian of Faith': return Y({ yet: 'DEX', zar: '20 ışıma', yari: true, durumlar: [], tekrar: false });
    case 'Flame Strike': return k ? R : Y({ zar: `4d6 ateş & ${4 + fark}d6 ışıma` });
    case "Bigby's Hand": return k ? R : Y({ yet: '', zar: `${4 + 2 * fark}d8 güç` });
    case 'Entangle': case 'Web': return Y({ durumlar: ['Kısıtlanmış'], zar: '', tekrar: false });
    case "Evard's Black Tentacles": return Y({ durumlar: ['Kısıtlanmış'], yari: false, tekrar: false });
    case 'Heat Metal': return KR_DM ? Y({ yet: '', durumlar: [] }) : Y({ yet: '', zarKesin: R.zar, durumlar: [] });
    case 'Feeblemind': return KR_DM ? Y({ kesin: true, tekrar: false }) : Y({ zar: '', zarKesin: '4d6 psişik', tekrar: false });
    case 'Glyph of Warding': return Y({ yari: true });
    case 'Ray of Sickness': case 'Enlarge/Reduce': return Y({ yet: '', durumlar: [], tekrar: false });
    case 'Storm of Vengeance': return Y({ yari: false });
    case 'Hunger of Hadar': return Y({ yet: '', durumlar: [], zar: `${2 + (k ? fark : 0)}d6 soğuk`, yari: false, tekrar: false });
    case 'Earthquake': return Y({ yet: 'DEX', zar: '', durumlar: ['Yerde'], yari: false, tekrar: false });
    case 'Prismatic Wall': return Y({ yet: 'CON', zar: '', durumlar: ['Kör'], yari: false, tekrar: false });
    case 'Prismatic Spray': case 'Symbol': case 'Contact Other Plane': case 'Power Word Kill': case 'Power Word Stun': case 'Power Word Heal': case 'Mass Heal': return Y(bos);
    case 'Sleep': case 'Color Spray': return k ? R : Y(bos);
    case "Otto's Irresistible Dance": return k ? Y({ yet: 'WIS', zar: '', durumlar: ['Büyülenmiş'], yari: false, tekrar: false }) : Y(bos);
    case 'Crown of Madness': return Y({ yet: 'WIS', durumlar: ['Büyülenmiş'], tekrar: true, zar: '' });
    case 'Slow': case 'Confusion': return Y({ yet: 'WIS', durumlar: [], tekrar: false, zar: '', yari: false }); // etki kaydı: KR_TEKRAR
    case 'Phantasmal Killer': return k ? Y({ tekrar: false, durumlar: [] }) : Y({ yet: 'WIS', zar: '', durumlar: ['Korkmuş'], tekrar: false, yari: false });
    case 'Weird': return k ? Y({ tekrar: false, durumlar: ['Korkmuş'] }) : Y({ yet: 'WIS', zar: '', durumlar: ['Korkmuş'], tekrar: false, yari: false });
    case 'Ensnaring Strike': return Y({ durumlar: ['Kısıtlanmış'], tekrar: false });
  }
  return R;
}
{ const _be = ozBuyuEtki; ozBuyuEtki = function (ad, sv) {
  const R = krBuyuDuzelt(ad, sv, _be.apply(this, arguments));
  if (!KR_DM && R && R.yet && R.zar && !R.yari && (BUYU_BUL[ad] || {}).seviye === 0 && krGucluCantrip(tpBaglam(), ad)) R.yari = true; // Güçlü Cantrip
  return R;
}; }

/* ---------- oyuncu: yapılınca özel işleyen büyüler */
const krKZ = c => hesapla(c.ch).buyuDC || 10;
/* kurtarmalı etki kaydı; zar varsa hasarı da hemen atar (tek kayıt, tek ileti) */
function krGiris(c, v) {
  const gid = 'g' + (++OZ.sayac), hdf = (v.hdf || OZ.hedefler).slice(), kz = v.kz || krKZ(c), D = v.durumlar || [], r = v.zar ? ozHasarHesapla(c, v.zar, '', false, !!v.kritik, gid) : null;
  const yz = [r ? r.detay : '', v.yet ? `KZ ${kz} <b>${YETENEK_KISA[v.yet]}</b> kurtarması${v.yari ? ' · başarılıysa yarı hasar' : r && !v.kesin ? ' · başarılıysa hasar yok' : ''}${D.length ? ` · kurtaramayan <b>${D.join(', ')}</b>` : ''}${v.tekrar ? ' (her turunun sonunda yeniden dener)' : ''}${hdf.length ? ' — DM atıyor…' : ''}` : '', v.not ? `<small>${esc(v.not)}</small>` : ''];
  const g = { ad: v.ad + (hdf.length ? ' → ' + hdf.join(', ') : ''), gid, detay: yz.filter(Boolean).join('<br>'), sinif: v.kritik ? 'nat20' : 'buyu', hedef: hdf, kurtarma: v.yet && hdf.length ? { yet: v.yet, kz, yari: !!v.yari, buyu: v.buyu, durumlar: D, tekrar: !!v.tekrar, kons: !!v.kons, sv: v.sv, n: v.n } : null };
  if (r) { g.toplam = r.toplam; g.hasar = r.toplam; } if (v.durumVer && hdf.length) g.durumVer = v.durumVer;
  ozEkle(g); if (c.kayit) c.kayit(g.ad, g); return g;
}
/* sonradan tetiklenen etkiler: düğmeli kayıt */
function krHazir(c, ad, not, dugme, tek) {
  const gid = 'kr' + (++OZ.sayac); OZ.krT = OZ.krT || {}; OZ.gecmis.forEach(g => { if (g.ad === ad) delete OZ.krT[g.gid]; }); OZ.krT[gid] = { dugme, tek: !!tek };
  ozEkle({ ad, gid, sinif: 'buyu', detay: `<small>${esc(not)}</small><br><span class="zp-ekler">${dugme.map((d, i) => `<button type="button" class="zp-at${tek ? ' ana' : ''}" data-kr-t="${gid}:${i}">${esc(d.yazi)}</button>`).join(' ')}</span>` });
}
function krRay(hdf) {
  const c = tpBaglam(); if (!c) return;
  if (K24(c.ch)) krGiris(c, { ad: '🤢 Ray of Sickness: zehirlendi', hdf, durumVer: ['Zehirlenmiş'], not: 'Senin sıradaki turunun sonuna dek Zehirlenmiş (kurtarma yok).' });
  else krGiris(c, { ad: '🤢 Ray of Sickness', hdf, yet: 'CON', durumlar: ['Zehirlenmiş'], buyu: 'Ray of Sickness', not: 'Senin bir sonraki turunun sonuna dek.' });
}
const KR_RENK = [['Kırmızı', 'ateş'], ['Turuncu', 'asit'], ['Sarı', 'yıldırım'], ['Yeşil', 'zehir'], ['Mavi', 'soğuk'], ['Çivit', ''], ['Mor', '']];
function krRenk(c, ad, i, hdf) {
  const [renk, tur] = KR_RENK[i], n = SURUM24.k24 ? 12 : 10, v = { ad: `🌈 ${ad}: ${renk}`, hdf, yet: 'DEX', buyu: ad };
  if (tur) return krGiris(c, Object.assign(v, { zar: `${n}d6 ${tur}`, yari: true }));
  return krGiris(c, Object.assign(v, i === 5 ? { durumlar: ['Kısıtlanmış'], not: 'Kısıtlanan her turunun sonunda DAY kurtarması atar: üç başarıda kurtulur, üç başarısızlıkta taşlaşır (DM sayar).' } : { durumlar: ['Kör'], not: 'Senin sıradaki turunun başında BİL kurtarması: başaran kurtulur, başaramayan başka bir düzleme gider (DM işler).' }));
}
function krKons(c) { const o = c.ch.oyun || {}; o.kons = ''; if (c.buyuYapildi) c.buyuYapildi(false); }
/* kurtarmayı başaramayanlara hasar: yalnızca CP'si etkilenen büyücünün kendisi */
function krKendiHasar(c, n) { const s = hesapla(c.ch), o = c.ch.oyun = c.ch.oyun || {}, g = parseInt(o.gecici) || 0, em = Math.min(g, n), once = o.hp === '' || o.hp == null ? s.hp : +o.hp; if (em) o.gecici = g - em || ''; o.hp = Math.max(0, once - (n - em)); bilincsizEsitle(o); return `CP ${once} → ${o.hp}`; }
function krIyilestir(c, ad, havuz, temizle, sec) {
  const s = hesapla(c.ch), o = c.ch.oyun = c.ch.oyun || {}, benAd = c.ch.ad || 'Ben', yz = []; let kalan = havuz || Infinity;
  if (sec.includes(benAd)) { const once = o.hp === '' || o.hp == null ? s.hp : +o.hp, n = Math.min(kalan, Math.max(0, s.hp - once)); o.hp = once + n; kalan -= n; if (o.hp > 0) { o.olumB = 0; o.olumF = 0; } o.durumlar = (o.durumlar || []).filter(d => !temizle.includes(d)); bilincsizEsitle(o); yz.push(`${benAd}: CP ${once} → ${o.hp}`); }
  const diger = sec.filter(a => a !== benAd);
  if (diger.length) { const acik = typeof ES !== 'undefined' && ES.durum === 'acik' && ES.conn; if (acik) esGonder(ES.conn, { t: 'etkiVer', tur: 'krTam', havuz: havuz ? kalan : 0, hedef: diger, temizle, ad }); yz.push(`${diger.join(', ')}: ${havuz ? `kalan ${kalan} CP paylaşılır` : 'CP\'si dolar'}${acik ? ' (DM\'e gitti)' : ' (elle işleyin)'}`); }
  ykBitir(c, { ad: `💚 ${ad} → ${sec.join(', ')}`, toplam: '💚', sinif: 'buyu', detay: esc(yz.join(' · ') + ` · ${temizle.join(', ')} kalkar`) });
}
/* true: büyü burada işlendi */
function krBuyuSon(c, ad, sv, hdf) {
  const s = hesapla(c.ch), k = s.k24, o = c.ch.oyun = c.ch.oyun || {}, fark = Math.max(0, sv - ((BUYU_BUL[ad] || {}).seviye || 0)), B = !k && KR_DARBE14[ad];
  if (B) {
    krHazir(c, `⚡ ${ad} hazır`, `Sıradaki ${ad === 'Ensnaring Strike' || B.menzilli ? '' : 'yakın dövüş '}silah isabetinde ${B.zar(fark) ? 'ek ' + B.zar(fark) + ' hasarı; ' : ''}${B.not || 'hedef tutuşur'}.`, [{ yazi: '🎯 Vuruş isabet etti', is: c2 => {
      const o2 = c2.ch.oyun || {}; if (o2.kons !== ad) { alert(`${ad} konsantrasyonu bitmiş.`); return; }
      const son = OZ.gecmis.find(x => x.saldiri), vur = son && son.isabetSonuc ? son.isabetSonuc.filter(z => z.vurdu).map(z => z.ad) : null; if (vur && !vur.length) { alert('Son saldırın ıskaladı; büyü bir sonraki isabeti bekliyor.'); return false; }
      const L = (vur || (son && son.hedef) || OZ.hedefler).slice(0, 1), krt = !!son && son.sinif === 'nat20', zar = B.zar(fark);
      if (zar) krGiris(c2, { ad: `⚡ ${ad} hasarı`, hdf: L, zar, kritik: krt, buyu: ad });
      if (B.yet) krGiris(c2, { ad: `⚡ ${ad}`, hdf: L, yet: B.yet, durumlar: B.d, tekrar: B.tekrar, kons: !B.biter, buyu: ad, not: B.not, sv });
      if (B.dot) { const n = tpDotGonder(L, { ad: '🔥 Searing Smite', zar: '1d6', tur: 'ateş', zaman: 'bas', kalan: 0, yet: 'CON', kz: krKZ(c2), mod: '', kons: 'Searing Smite' }); if (OZ.gecmis[0]) OZ.gecmis[0].detay += `<br><small>⏱ Hedefin tur başında 1d6 ateş (DAY kurtarırsa söner)${n ? '; DM\'in listesine eklendi' : ''}</small>`; }
      if (B.yan) yanVer(c2, L, B.yan, { kons: true });
      if (B.biter) krKons(c2); c2.kaydet(); c2.yenile(); ozPanel();
    } }], true); return true;
  }
  switch (ad) {
    case 'Prismatic Spray': {
      const at = c2 => { const G = {}, yz = []; (OZ.hedefler.length ? OZ.hedefler : ['']).forEach(a => { const z = ozZar(8), R = z === 8 ? [ozZar(7), ozZar(7)] : [z]; if (z === 8) while (R[0] === R[1]) R[1] = ozZar(7); yz.push(`${a || 'Hedef'}: d8[${z}] ${R.map(x => KR_RENK[x - 1][0]).join(' + ')}`); R.forEach(x => (G[x] = G[x] || []).push(a)); });
        Object.keys(G).forEach(x => krRenk(c2, ad, x - 1, G[x].filter(Boolean))); ozEkle({ ad: '🌈 Prismatic Spray: renkler', toplam: '🌈', sinif: 'buyu', detay: esc(yz.join(' · ')) }); };
      if (hdf.length) { const once = OZ.hedefler; OZ.hedefler = hdf; try { at(c); } finally { OZ.hedefler = once; } } else krHazir(c, '🌈 Prismatic Spray', 'Konideki hedefleri seç, sonra her biri için rengi at.', [{ yazi: '🎲 Renkleri at', hedef: true, is: at }], true);
      return true;
    }
    case 'Prismatic Wall': krHazir(c, '🌈 Duvardan geçen', 'Duvara giren her katman için ÇEV kurtarması atar: geçeni hedef seç, katmana bas.', KR_RENK.map((r, i) => ({ yazi: r[0], hedef: true, is: c2 => { krRenk(c2, ad, i); } }))); return true;
    case 'Symbol': {
      const L = k ? [['Ölüm', 'CON', 0], ['Uyumsuzluk', 'WIS', ''], ['Korku', 'WIS', 'Korkmuş'], ['Acı', 'CON', 'Etkisiz'], ['Uyku', 'WIS', 'Bilinçsiz'], ['Sersemletme', 'WIS', 'Sersemlemiş']]
        : [['Ölüm', 'CON', 0], ['Uyumsuzluk', 'CON', ''], ['Korku', 'WIS', 'Korkmuş'], ['Umutsuzluk', 'CHA', ''], ['Delilik', 'INT', ''], ['Acı', 'CON', 'Etkisiz'], ['Uyku', 'WIS', 'Bilinçsiz'], ['Sersemletme', 'WIS', 'Sersemlemiş']];
      krHazir(c, '⚡ Symbol çizildi', 'Tetiklenince 60 ft içindekileri hedef seç ve çizdiğin sembolün türüne bas.', L.map(([a, yet, d]) => ({ yazi: a, hedef: true, is: c2 => { krGiris(c2, { ad: `⚡ Symbol: ${a}`, yet, buyu: ad, zar: d === 0 ? '10d10 nekrotik' : '', yari: d === 0, durumlar: d ? [d] : [], not: d === '' ? 'Etkiyi DM işler (büyü açıklamasına bakın).' : '' }); } }))); return true;
    }
    case 'Earthquake': krHazir(c, '⚡ Earthquake: çöken yapı', 'Yapı çökerse yanındakileri hedef seç.', [{ yazi: `🏚 Çöküş ${k ? 12 : 5}d6`, hedef: true, is: c2 => { krGiris(c2, { ad: '🏚 Çöken yapı', yet: 'DEX', zar: `${k ? 12 : 5}d6 ezme`, yari: true, buyu: ad }); } }]); return true;
    case 'Contact Other Plane': {
      const e = krKartEtki(c.ch, s, { yet: 'INT', buyu: ad }), zm = zarModuBirlestir('normal', e), d = ozD20(s.kurtarma.INT, zm, 'kurtarma'), tamam = OZ._s2Hami || (!e.oto && d.toplam >= 15); let yz = `KZ 15 ZEK kurtarması: ${d.detay} = ${d.toplam} → `;
      if (tamam) yz += 'başardın: tek kelimeyle yanıtlanan beş soru sorabilirsin'; else { const z = ozIfade('6d6'); yz += `başaramadın: ${z.toplam} psişik (${z.detay}) · ${krKendiHasar(c, z.toplam)} · uzun dinlenmeye dek ${k ? 'Etkisiz' : 'delirirsin (eylem yapamaz, anlaşılır konuşamazsın)'}; Greater Restoration bitirir`; if (k && !(o.durumlar = o.durumlar || []).includes('Etkisiz')) { o.durumlar.push('Etkisiz'); o.copEtk = 1; } }
      ykBitir(c, { ad: '⚡ Contact Other Plane', toplam: d.toplam, sinif: 'buyu', detay: esc(yz) }); return true;
    }
    case "Otto's Irresistible Dance": if (!k) ozEkle({ ad: '💃 ' + ad, toplam: '💃', sinif: 'buyu', detay: 'Hedef kurtarma atmadan dans eder: hareketi biter, saldırı ve ÇEV kurtarmaları dezavantajlı, ona saldırılar avantajlı. Eylemiyle BİL kurtarması atıp kurtulabilir.' }); if (!k && hdf.length && typeof ES !== 'undefined' && ES.durum === 'acik' && ES.conn) esGonder(ES.conn, { t: 'esikBuyu', buyu: ad, sv, hedef: hdf, havuz: 0, kz: krKZ(c) }); return !k;
    case 'Power Word Heal': case 'Mass Heal': {
      const kit = ad === 'Mass Heal', T = kit ? (k ? ['Kör', 'Sağır', 'Zehirlenmiş'] : ['Kör', 'Sağır']) : ['Büyülenmiş', 'Korkmuş', 'Felçli', 'Sersemlemiş'].concat(k ? ['Zehirlenmiş'] : []);
      tpKisiSec({ baslik: `💚 ${ad} kime?`, aciklama: `${kit ? 'Toplam 700 CP paylaşılır' : 'Bütün CP\'si dolar'}; ${T.join(', ')} durumları kalkar.`, benDahil: true, coklu: kit, max: kit ? 30 : 1, secili: hdf }, sec => krIyilestir(c, ad, kit ? 700 : 0, T, sec)); return true;
    }
    case 'Sleep': case 'Color Spray': case 'Power Word Kill': case 'Power Word Stun': {
      const hv = /^Power/.test(ad) ? null : ozIfade(ad === 'Sleep' ? `${5 + 2 * fark}d8` : `${6 + 2 * fark}d10`); if (k && hv) return false;
      const acik = typeof ES !== 'undefined' && ES.durum === 'acik' && ES.conn, not = hv ? `${hv.detay}: toplamı bu kadar CP olan hedefler, en az CP'liden başlayarak ${ad === 'Sleep' ? 'uykuya dalar' : 'kör olur'}` : ad === 'Power Word Kill' ? `100 ya da az CP'si olan ölür${k ? '; fazlaysa 12d12 psişik' : '; fazlaysa etkisi yok'}` : `150 ya da az CP'si olan Sersemlemiş${k ? '; fazlaysa sıradaki turunun başına dek hızı 0' : '; fazlaysa etkisi yok'}`;
      ozEkle({ ad: `⚡ ${ad}${hdf.length ? ' → ' + hdf.join(', ') : ''}`, toplam: hv ? hv.toplam : '✨', sinif: 'buyu', detay: esc(not) + (acik && hdf.length ? ' — DM işliyor…' : hdf.length ? '' : ' (hedef seçilmedi: DM uygular)') });
      if (acik && hdf.length) esGonder(ES.conn, { t: 'esikBuyu', buyu: ad, sv, hedef: hdf, havuz: hv ? hv.toplam : 0, kz: krKZ(c) }); return true;
    }
  }
  return false;
}
/* Enlarge/Reduce yaratığa: istekli değilse DAY kurtarması */
function krIstemsiz(ad, L, n, kons) {
  const c = tpBaglam(); if (!c) return;
  if (confirm(`${L.join(', ')} büyüyü istiyor mu?\n\nTamam: istekli. İptal: istemiyor, DAY kurtarması atar.`)) { esGonder(ES.conn, { t: 'etkiVer', buyu: ad, hedef: L, n, kons }); return; }
  krGiris(c, { ad: `⚡ ${ad}`, hdf: L, yet: 'CON', buyu: ad, n, kons, not: n === 2 ? 'başaramayan küçülür' : 'başaramayan büyür' });
}

/* zihni çökmüş: 2014 ZEK ve KAR 1 (Feeblemind), 5.5 yalnızca büyü yasağı (Befuddlement) */
function krZihin(L, buyu) { const e = (Array.isArray(L) ? L : []).find(z => z && z.etki && (z.ad === 'Feeblemind' || (buyu && z.ad === 'Befuddlement'))); return e ? e.ad : ''; }

/* ======================= DM masası ======================= */
const KR_BITIS = [[/^Sersemletici Darbe/, k => (k ? 'bas' : 'son')], [/^(Korkutma|Korkutan)/, () => 'son'], [/^(Ray of Sickness|Color Spray|Peri Heybeti|Göz Korkutan Duruş)/, () => 'son'], [/^(Telekinesis|Staggering Smite)/, k => (k ? 'son' : '')], [/^Körlet/, () => 'hson']];
const krBitisTur = ad => { const b = KR_BITIS.find(x => x[0].test(String(ad || ''))); return b ? b[1](SURUM24.k24) : ''; };
/* başaramayana durum dışında etki ya da süreli hasar bırakan büyüler */
const KR_TEKRAR = {
  'Slow': { etki: true, yet: 'WIS' }, 'Confusion': { etki: true, yet: 'WIS' }, 'Enlarge/Reduce': { etki: true },
  "Otto's Irresistible Dance": { etki: true, k24: true }, 'Staggering Smite': { etki: true, k24: false, kons: false, bit: 'hson' },
  'Feeblemind': { etki: true, kons: false }, 'Befuddlement': { etki: true, kons: false },
  'Phantasmal Killer': { dot: (f, k) => ({ zar: `${4 + f}d10`, tur: 'psişik', zaman: 'son', yet: 'WIS', durum: k ? '' : 'Korkmuş', durumBitir: true }) },
  'Weird': { dot: (f, k) => ({ zar: k ? '5d10' : '4d10', tur: 'psişik', zaman: 'son', yet: 'WIS', durum: 'Korkmuş', durumBitir: true }) },
  'Ensnaring Strike': { dot: f => ({ zar: `${1 + f}d6`, tur: 'delme', zaman: 'bas', yet: '', durum: 'Kısıtlanmış' }) },
};
/* etkiyi yazar; bit: 'bas' büyücünün sıradaki turunun başı, 'hson' hedefin sıradaki turunun sonu */
function krEtkiVer(h, ad, esId, kim, ek, kons, bit) {
  if (ad === "Otto's Irresistible Dance" && etkiBagisik(h, 'Büyülenmiş')) return false; // büyülenemeyen dans etmez
  const E = Object.assign({ id: tpId(), etki: true, ad, n: 0, zar: '', turler: [], tek: false, kons: kons && esId !== 'dm', dmKons: kons && esId === 'dm', kimden: kim, kaynakEsId: esId }, ek);
  if (bit) {
    const L = dm.ini.liste, kAd = z => { const k = z.kid && kBul(z.kid); return k ? k.ch.ad : z.ad; }, hd = L.find(z => (h.k ? z.kid === h.k.id : z === h.x)), by = L.find(z => kAd(z) === kim), T = bit === 'bas' ? by || hd : hd;
    if (T) E.krBit = { tip: bit === 'bas' && by ? 'bas' : 'son', ad: T.ad, n: !(bit === 'bas' && by) && L[dm.ini.sira] === T ? 2 : 1 };
  }
  etkiKurH(h, E); return true;
}
/* kurtarmayı başarana da kısa etkisi olan büyüler (5.5 Otto's Irresistible Dance: sıradaki turunun sonuna dek dans) */
function krBasariEtki(h, ad, esId, kim) {
  if (ad === 'Ray of Enfeeblement' && SURUM24.k24 && h && krEtkiVer(h, ad, esId, kim, { n: 1 }, false, 'bas')) kayitEkle({ kim: h.ad, ne: '▼ ' + ad + ': sıradaki saldırısı dezavantajlı', detay: 'kurtardı: büyücünün sıradaki turunun başına dek', toplam: '▼', oyuncu: true });
  if (ad !== "Otto's Irresistible Dance" || !SURUM24.k24 || !h || !krEtkiVer(h, ad, esId, kim, {}, false, 'hson')) return;
  kayitEkle({ kim: h.ad, ne: '💃 ' + ad + ': yine de dans ediyor', detay: 'kurtardı: yalnızca sıradaki turunun sonuna dek', toplam: '💃', oyuncu: true });
}
/* yapanın konsantrasyon bilgisi etkiden birkaç saniye geç gelebilir; görülmeden bitmiş sayılmaz */
const KR_KONS = new Map();
function krKonsSurer(e, var_) {
  const z = KR_KONS.get(e.id) || { ilk: Date.now(), gor: false }; KR_KONS.set(e.id, z); if (var_) z.gor = true;
  return var_ || (!z.gor && Date.now() - z.ilk < 6000);
}
/* oturuma bağlı olmayan oyuncu: masada attığı sonuç sorulur, boşsa site atar; etki kendiliğinden işlenir */
function krBagsiz(h, ad, sv, etk, kz, kim, r) {
  const T = Object.prototype.hasOwnProperty.call(KR_TEKRAR, ad) ? KR_TEKRAR[ad] : null; if (!h.k || !T || (T.k24 != null && T.k24 !== SURUM24.k24)) return false;
  const y = prompt(`${h.ad} oturuma bağlı değil.\n${ad}: KZ ${kz} ${YETENEK_AD[etk.yet]} kurtarması.\n\nMasada attığı sonucu yaz (bonusuyla). Boş bırakırsan site atar.`, ''); if (y === null) return false;
  const n = parseInt(y), z = isNaN(n) ? krDmKurtarma(h.k, etk.yet, kz, { buyu: ad, durumlar: etk.durumlar }) : { toplam: n, basari: n >= kz, detay: 'masada atıldı' };
  const mk0 = r ? (z.basari && !etk.kesin ? (etk.yari && !dsHalka(h) ? Math.floor(r.toplam / 2) : 0) : r.toplam) : 0, dv = mk0 ? hasarVer(h, mk0, { parca: r.parca || [[r.toplam, r.tip]], buyu: true, buyuAd: ad }) : null, ver = z.basari ? [] : etk.durumlar.filter(d => !etkiBagisik(h, d));
  ver.forEach(d => hedefDurum(h, d, true)); tpOyTekrarIsle({ buyu: ad, seviye: sv, yet: etk.yet, kz, kim }, h, z.basari, ver);
  if (!z.basari && krTekrarEtki(h, ad, kz, 'dm', kim, sv)) ver.push(ad); if (z.basari) krBasariEtki(h, ad, 'dm', kim);
  kayitEkle({ kim: h.ad, ne: `${ad}: ${YETENEK_KISA[etk.yet]} kurtarması (KZ ${kz}) → ${z.basari ? 'kurtardı' : 'kurtaramadı'}${dv ? ` · ${dv.mk} hasar` : ''}${ver.length ? ' · ' + ver.join(', ') : ''}`, detay: `${z.detay}${dv ? `${dv.not} · kalan CP ${dv.kalan ?? '?'}` : ''}`, toplam: z.toplam, oyuncu: true });
  return true;
}
function krTekrarEtki(h, ad, kz, esId, kim, sv) {
  const T = Object.prototype.hasOwnProperty.call(KR_TEKRAR, ad) ? KR_TEKRAR[ad] : null; if (!T || !h || (T.k24 != null && T.k24 !== SURUM24.k24)) return false;
  const B = ES._kurBaglam || {}; sv = +sv || (esId === 'dm' ? +((dm.ini.spB || {}).sv) : +B.sv) || 0; kz = Math.max(1, Math.min(40, +kz || 13));
  if (T.yan) return yanKur(h, T.yan === true ? ad : T.yan, { kim, esId, kons: T.kons, n: +B.n || 0, bit: T.bit, ek: T.yet ? { krYet: T.yet, krKz: kz } : null });
  if (T.etki) return krEtkiVer(h, ad, esId, kim, { n: esId === 'dm' && KO_SOR[ad] ? KO_SECIM[ad] || 1 : +B.n || 0, krYet: T.yet || '', krKz: kz }, typeof T.kons === 'function' ? T.kons(sv) : T.kons !== false, T.bit);
  const v = T.dot(Math.max(0, sv - ((BUYU_BUL[ad] || {}).seviye || 0)), SURUM24.k24), hedef = h.k ? 'k:' + h.k.id : 'm:' + h.ad;
  if (v.durum && !((h.k ? kDurum(h.k).durumlar : h.x.durumlar) || []).includes(v.durum)) return false; // bağışık
  dm.ini.dotlar = (dm.ini.dotlar || []).filter(d => !(d.ad === ad && d.hedef === hedef));
  dm.ini.dotlar.push(Object.assign({ hedef, hedefAd: h.ad, ad, kalan: 0, kz: v.yet ? kz : 0, mod: '', kons: { esId, buyu: ad, kim }, bitir: '' }, v)); return true;
}
/* büyünün verdiği durumları kaldır */
function krDurumBitir(h, buyu) {
  if (h.x) { const L = (h.x.buyuDurum || []).filter(z => z.buyu === buyu); if (L.length) buyuDurumKaldir(h.x, L, `${buyu} etkisinden kurtuldu`); return; }
  const ie = dm.ini.liste.find(z => z.kid === h.k.id); if (!ie) return;
  (ie.oyTekrar || []).filter(z => z.buyu === buyu).forEach(z => z.durumlar.forEach(d => hedefDurum(h, d, false))); ie.oyTekrar = (ie.oyTekrar || []).filter(z => z.buyu !== buyu);
}
/* oyuncunun yerine DM'in attığı kurtarma: durumlar, ırk ve sınıf avantajları, aura, Bless/Bane */
function krDmKurtarma(k, yet, kz, v) {
  const s = hesaplaK(k), ch = k.ch, e = krKartEtki(ch, s, Object.assign({}, v, { yet })), m = zarModuBirlestir('normal', e), z = () => 1 + Math.floor(Math.random() * 20);
  const at = () => { const a = z(), b = z(); return { nat: m === 'avantaj' ? Math.max(a, b) : m === 'dezavantaj' ? Math.min(a, b) : a, yz: m === 'normal' ? a : a + ',' + b }; };
  let r = at(), sans = ''; if (r.nat === 1 && ['halfling', 'y_halfling'].includes(ch.irk)) { sans = '🍀 '; r = at(); }
  const au = Math.max(0, (tpAura({ k, ad: ch.ad }) || 0) - (s.auraKoruma || 0)), bonus = ((s.kurtarma || {})[yet] || 0) + yorgunCeza(ch), ek = tpCanavarEk({ etkiler: ((ch.oyun || {}).etkiler || []).filter(x => !x.tek) }, 'kurtarma');
  const d = krAltSinir(ch, s, { tur: 'kurtarma', k: '', y: yet }, { nat: r.nat, toplam: r.nat + bonus + au + (ek ? ek.toplam : 0), detay: `${sans}d20[${r.yz}]${bonus >= 0 ? '+' : ''}${bonus}${au ? ` +${au} aura` : ''}${ek ? ek.detay : ''}${m !== 'normal' ? ` (${m}: ${e.neden})` : ''}` });
  return { toplam: d.toplam, basari: !e.oto && d.toplam >= kz, detay: e.oto ? `(${e.oto}: otomatik başarısız)` : d.detay, oto: e.oto || '', nat: d.nat, bonus: d.toplam - d.nat };
}
/* "Herkese" düğmesi: oyuncunun yerine kontrol ya da kurtarma */
function krGrupAt(x, sx, v) {
  const kur = v.startsWith('kurtarma:'), y = kur ? v.split(':')[1] : v, e = kur ? krKartEtki(x.ch, sx, { yet: y }) : durumEtkisi(ozDurumlar(x.ch), 'kontrol', y), bonus = (kur ? sx.kurtarma[y] : sx.beceri[y].bonus) + yorgunCeza(x.ch);
  const top = d20At(bonus, x.ch.ad, (kur ? YETENEK_AD[y] + ' kurtarması' : BECERILER[y].ad), zarModuBirlestir(dm.zarModu, e)), g = dm.kayit[0], d = krAltSinir(x.ch, sx, krBec(kur ? 'kurtarma' : 'kontrol', y, ''), { nat: g.nat || top - bonus, toplam: top, detay: g.detay || '' });
  g.toplam = d.toplam; g.detay = d.detay + (e.av.length || e.dez.length ? ` · ${[...e.av.map(n => n + ': avantaj'), ...e.dez.map(n => n + ': dezavantaj')].join(', ')}` : '') + (e.oto ? ` · otomatik başarısız (${e.oto})` : '');
}
/* sırası gelen yaratık bir şey yapabilir mi */
function krYapabilir(ie) { const d = ie && !ie.kid ? krEtkisiz(ie.durumlar) : ''; return !d || confirm(`${ie.ad} ${d}: eylem yapamaz.\n\nYine de yapsın mı?`); }

/* durumun hangi turda biteceğini kaydeder */
function krBitisEkle(ie, d, buyu, kim) {
  const tip = krBitisTur(buyu); if (!tip || !ie) return; const kAd = z => { const k = z && z.kid && kBul(z.kid); return k ? k.ch.ad : z ? z.ad : ''; };
  const kaynak = tip === 'hson' ? ie : dm.ini.liste.find(z => kAd(z) === kim || z.ad === kim), cur = dm.ini.liste[dm.ini.sira], T = kaynak || ie, t = kaynak ? tip : 'hson';
  ie.krBit = (ie.krBit || []).filter(z => !(z.d === d && z.buyu === buyu)).concat([{ d, buyu, tip: t === 'bas' ? 'bas' : 'son', ad: T.ad, n: t !== 'bas' && cur === T ? 2 : 1 }]);
}

if (KR_DM) {
  /* yaratığın durum bağışıklığı */
  { const _eb = etkiBagisik; etkiBagisik = function (h, d) {
    const r = _eb.apply(this, arguments); if (r || !h || !h.x) return r; const y = h.x.yad ? yaratikBul(h.x.yad) : null, L = y ? trKucuk(Array.isArray(y.durumBagisik) ? y.durumBagisik.join(', ') : y.durumBagisik || '') : '';
    return L && L.includes(trKucuk(d)) ? 'Durum bağışıklığı' : '';
  }; }
  { const _bv = buyuDurumVer; buyuDurumVer = function (ie, durumlar, bilgi) {
    durumlar.forEach(d => { const b = etkiBagisik({ x: ie, ad: ie.ad }, d); if (b === 'Durum bağışıklığı') kayitEkle({ kim: ie.ad, ne: `🛡 ${d} olmadı`, detay: 'bu duruma bağışık', toplam: '🛡' }); });
    const V = _bv.apply(this, arguments); if (krBitisTur(bilgi.buyu)) V.forEach(d => { const z = ie.buyuDurum.find(x => x.d === d && x.buyu === bilgi.buyu); if (z) z.kalanTur = 999; krBitisEkle(ie, d, bilgi.buyu, bilgi.kim); });
    return V;
  }; }
  { const _ot = tpOyTekrarIsle; tpOyTekrarIsle = function (P, h, basari, verilen) {
    const r = _ot.apply(this, arguments); if (!h || !h.k) return r;
    if (P.oyTekrar && P.oyTekrar.krEtki && basari) etkiSil(h.k.ch, P.oyTekrar.krEtki);
    if (!P.oyTekrar && !basari && P.buyu && krBitisTur(P.buyu)) { const ie = dm.ini.liste.find(z => z.kid === h.k.id); verilen.forEach(d => krBitisEkle(ie, d, P.buyu, P.kim)); }
    return r;
  }; }
  /* Slow, Confusion: etkilenen her turunun sonunda yeniden dener */
  function krTurSonu(ie) {
    if (!ie) return; const k = ie.kid && kBul(ie.kid), o = k ? k.ch.oyun || {} : ie, L = (o.etkiler || []).filter(e => e.etki && e.krYet);
    L.forEach(e => {
      const bit = () => { if (k) etkiSil(k.ch, e.ad); else { ie.etkiler = ie.etkiler.filter(z => z !== e); etkiYaratikIsle(ie); } };
      if (k && tpTehdit({ k, ad: k.ch.ad, zs: hesaplaK(k).zs }, { kim: e.kimden, ne: `🔁 ${e.ad}`, buyu: '', seviye: 0, tur: 'kurtarma', yet: e.krYet, kz: e.krKz, hasar: 0, durumlar: [], oyTekrar: { buyu: e.ad, durumlar: [], krEtki: e.ad } })) return;
      const r = k ? krDmKurtarma(k, e.krYet, e.krKz, { buyu: e.ad }) : canavarKurtarma(ie, e.krYet, e.krKz, true);
      kayitEkle({ kim: k ? k.ch.ad : ie.ad, ne: `${e.ad}: tur sonu ${YETENEK_KISA[e.krYet]} kurtarması → ${r.basari ? 'kurtuldu' : 'sürüyor'}`, detay: `${r.detay}${r.oto ? '' : ' = ' + r.toplam} (KZ ${e.krKz})`, toplam: r.basari ? '✓' : '✗', oyuncu: true }); if (r.basari) bit();
    });
  }
  /* belli bir anda biten etkiler */
  function krEtkiBit(tip, ie) {
    const isle = (o, ad, sonra) => {
      if (!(o.etkiler || []).some(e => e.krBit)) return;
      const G = o.etkiler.filter(e => { const b = e.krBit; return b && b.tip === tip && b.ad === ie.ad && --b.n <= 0; }); if (!G.length) return;
      o.etkiler = o.etkiler.filter(e => !G.includes(e)); sonra(); G.forEach(e => kayitEkle({ kim: ad, ne: `⏱ ${e.ad} sona erdi`, detay: 'süresi doldu', toplam: '⏱', oyuncu: true }));
    };
    dm.karakterler.forEach(k => isle(k.ch.oyun || {}, k.ch.ad, () => hesaplaK(k))); dm.ini.liste.filter(x => !x.kid).forEach(x => isle(x, x.ad, () => etkiYaratikIsle(x)));
  }
  function krTurOlay(tip, ie) {
    if (!ie) return; krEtkiBit(tip, ie);
    dm.ini.liste.forEach(h => {
      if (!(h.krBit || []).length) return; const k = h.kid && kBul(h.kid);
      h.krBit = h.krBit.filter(z => {
        if (z.tip !== tip || z.ad !== ie.ad) return true; if (--z.n > 0) return true;
        const D = k ? kDurum(k).durumlar : h.durumlar || []; if (!D.includes(z.d)) return false;
        if (k) { hedefDurum({ k, ad: k.ch.ad }, z.d, false); h.oyTekrar = (h.oyTekrar || []).filter(x => x.buyu !== z.buyu); kayitEkle({ kim: k.ch.ad, ne: `Artık ${z.d} değil`, detay: `${z.buyu} sona erdi`, toplam: '⏱', oyuncu: true }); }
        else buyuDurumKaldir(h, (h.buyuDurum || []).filter(x => x.d === z.d && x.buyu === z.buyu), `${z.buyu} sona erdi`);
        return false;
      });
      if (!h.krBit.length) delete h.krBit;
    });
  }
  { const _il = iniIlerle; iniIlerle = function () {
    const once = dm.ini.liste[dm.ini.sira]; try { krTurSonu(once); } catch (e) { console.warn(e); } const r = _il.apply(this, arguments);
    try {
      krTurOlay('son', once); krTurOlay('bas', dm.ini.liste[dm.ini.sira]);
      if ((dm.ini.dotlar || []).some(d => d.kons && d.kons.esId === 'dm')) dm.ini.dotlar = dm.ini.dotlar.filter(d => { if (!d.kons || d.kons.esId !== 'dm') return true; const x = dm.ini.liste.find(z => z.ad === d.kons.kim); return !x || x.kid || x.kons === d.kons.buyu; });
    } catch (e) { console.warn(e); } return r;
  }; }
  /* dans eden hedef oyuncuların listesinde de görünür: saldırıları kendiliğinden avantajlı */
  { const _ig = esIniGorunum; esIniGorunum = function () { const r = _ig.apply(this, arguments); if (r) dm.ini.liste.forEach((x, i) => { const k = x.kid && kBul(x.kid); if (r.liste[i] && krE(((k ? k.ch.oyun : x) || {}).etkiler, OTTO)) r.liste[i].durumlar = [...r.liste[i].durumlar, KR_DANS]; }); return r; }; }
  { const _kh = etkiKurH; etkiKurH = function (h, E) { const r = _kh.apply(this, arguments); if (E && E.ad === 'Protection from Poison' && !h.k) { const o = etkiSahip(h); o.durumlar = (o.durumlar || []).filter(d => d !== 'Zehirlenmiş'); if (o.buyuDurum) o.buyuDurum = o.buyuDurum.filter(z => z.d !== 'Zehirlenmiş'); } return r; }; }
  /* Stoneskin, Protection from Poison */
  const FIZ3 = HT_FIZ;
  { const _od = oyuncuDirencleri; oyuncuDirencleri = function (k) {
    const L = _od.apply(this, arguments); if (etkiVar(k.ch, 'Stoneskin')) L.push(Object.assign({ t: FIZ3, ad: 'Stoneskin' }, SURUM24.k24 ? null : { buyusuz: true })); if (etkiVar(k.ch, 'Protection from Poison')) L.push({ t: ['zehir'], ad: 'Protection from Poison' }); return L;
  }; }
  { const _dh = direncHesapla; direncHesapla = function (h, mk, b) {
    const r = _dh.apply(this, arguments); if (!h || !h.x || h.k || !(r.mk > 0) || r.not || dm.direncOto === false) return r;
    const tas = etkiO(h.x, 'Stoneskin') && (SURUM24.k24 || !(b.buyu || b.buyulu)), zeh = etkiO(h.x, 'Protection from Poison'); if (!tas && !zeh) return r;
    const P = (b.parca || []).filter(p => p && +p[0] > 0), top = P.reduce((t, p) => t + +p[0], 0); if (!top) return r;
    const uy = P.reduce((t, [n, tr]) => { const T = hasarTurleri(tr); return t + (T.length === 1 && ((tas && FIZ3.includes(T[0])) || (zeh && T[0] === 'zehir')) ? +n : 0); }, 0) * (mk / top); if (!uy) return r;
    return { mk: Math.max(0, r.mk - Math.ceil(uy / 2)), not: ` · ${tas ? 'Stoneskin' : 'Protection from Poison'}: dirençli, yarı` };
  }; }
  /* büyülü uyku hasarla biter */
  { const _hh = hedefHasar; hedefHasar = function (h, n) {
    const r = _hh.apply(this, arguments); if (!(n > 0) || !h) return r;
    if (h.x && (h.x.buyuDurum || []).some(z => z.buyu === 'Sleep')) buyuDurumKaldir(h.x, h.x.buyuDurum.filter(z => z.buyu === 'Sleep'), 'hasar aldı, uyandı');
    else if (h.k && mevcutHP(h.k, hesaplaK(h.k)) > 0) { const ie = dm.ini.liste.find(z => z.kid === h.k.id); if (ie && (ie.oyTekrar || []).some(z => z.buyu === 'Sleep')) { krDurumBitir(h, 'Sleep'); kayitEkle({ kim: h.k.ch.ad, ne: 'Uyandı', detay: 'Sleep: hasar aldı', toplam: '✓', oyuncu: true }); } }
    return r;
  }; }
  /* Misilleme (berserker): 5 ft içindeki biri hasar verince tepkiyle saldırı. Ray of Sickness: vurulan oyuncu zehirlenir */
  { const _sb = tpSaldiriBildir; tpSaldiriBildir = function (h, v) {
    const r = _sb.apply(this, arguments); if (!h || !h.k || !v || !v.isabet) return r;
    if (v.hasar > 0 && tpOzellik(hesaplaK(h.k), 'Misilleme') && !krEtkisiz(kDurum(h.k).durumlar)) {
      const ft = typeof dmUzaklik === 'function' ? dmUzaklik(v.kim, h.k.ch.ad) : null;
      if (ft == null ? !v.buyu : ft <= 5) { const bg = tpBaglanti(h.k); if (bg) esGonder(bg.conn, { t: 'tpFirsat', id: tpId(), kim: v.kim, neden: `Misilleme: ${v.kim} sana hasar verdi` }); kayitEkle({ kim: h.k.ch.ad, ne: `⚔ Misilleme → ${v.kim}`, detay: 'tepkiyle bir yakın dövüş saldırısı yapabilir', toplam: '⚔', oyuncu: true }); }
    }
    if (v.buyu === 'Ray of Sickness') {
      if (!SURUM24.k24) tpTehdit(h, { kim: v.kim, ne: 'Ray of Sickness', buyu: 'Ray of Sickness', seviye: 1, tur: 'kurtarma', yet: 'CON', kz: +(dm.ini.spB || {}).kz || 13, hasar: 0, durumlar: ['Zehirlenmiş'] });
      else if (!etkiBagisik(h, 'Zehirlenmiş')) { hedefDurum(h, 'Zehirlenmiş', true); krBitisEkle(dm.ini.liste.find(z => z.kid === h.k.id), 'Zehirlenmiş', 'Ray of Sickness', v.kim); }
    }
    return r;
  }; }
  { const _db = tpDmBuyu; tpDmBuyu = function () { const x = dm.ini.liste[dm.ini.sira]; if (!krYapabilir(x)) return; const z = x && !x.kid && krZihin(x.etkiler, true); if (z && !confirm(`${x.ad} ${z} etkisinde: büyü yapamaz.\n\nYine de yapsın mı?`)) return; return _db.apply(this, arguments); }; }
  { const _ev = tpDmEtkiVer; tpDmEtkiVer = function (b, m) {
    if (m.tur !== 'krTam') return _ev.apply(this, arguments); const kay = esDmKarakter(b.esId); if (!kay) return; ES.cizBekle = true;
    krIyiles((Array.isArray(m.hedef) ? m.hedef : []).slice(0, 30).map(a => hedefAdla(String(a))).filter(Boolean), String(m.ad || 'İyileştirme').slice(0, 40), m.havuz ? Math.min(700, Math.max(0, +m.havuz || 0)) : 0, (Array.isArray(m.temizle) ? m.temizle : []).filter(d => DURUMLAR.includes(d)), kay.ch.ad);
  }; }
}
/* Power Word Heal / Mass Heal: CP doldur, durumları kaldır (havuz 0 = sınırsız) */
function krIyiles(L, ad, havuz, temizle, kim) {
  let kalan = havuz || Infinity;
  L.forEach(h => {
    const hp = h.k ? mevcutHP(h.k, hesaplaK(h.k)) : h.x.hp, mx = h.k ? hesaplaK(h.k).hp : h.x.maxhp, n = Math.min(kalan, Math.max(0, (mx || 0) - (hp || 0))); if (n) { hedefIyiles(h, n); kalan -= n; }
    if (h.k) bilincsizEsitle(h.k.ch.oyun); const D = (h.k ? kDurum(h.k).durumlar : h.x.durumlar) || [], g = temizle.filter(d => D.includes(d)); g.forEach(d => hedefDurum(h, d, false)); if (h.x) h.x.buyuDurum = (h.x.buyuDurum || []).filter(z => !g.includes(z.d));
    kayitEkle({ kim, ne: `💚 ${ad} → ${h.ad}: +${n} CP`, detay: g.length ? g.join(', ') + ' kalktı' : '', toplam: '+' + n, oyuncu: true });
  });
}
/* CP eşikli büyüler; hedefler [{k|x, ad}] · v: { kim, esId, kz, havuz } */
function krEsikUygula(ad, sv, hedefler, v) {
  const k = SURUM24.k24, kim = v.kim, fark = Math.max(0, sv - ((BUYU_BUL[ad] || {}).seviye || 1)), hpOku = h => tpDmHedefHP(h), yaz = (h, ne, detay, toplam) => kayitEkle({ kim: h.ad, ne, detay, toplam, oyuncu: true });
  const ver = (h, d, tekrar) => {
    const b = etkiBagisik(h, d); if (b) { yaz(h, `${ad}: ${d} olmadı`, b, '🛡'); return false; }
    if (h.x) buyuDurumVer(h.x, [d], { buyu: ad, esId: v.esId, kim, yet: 'CON', kz: v.kz, tekrar: !!tekrar, kons: false });
    else { hedefDurum(h, d, true); const ie = dm.ini.liste.find(z => z.kid === h.k.id); if (ie) { ie.oyTekrar = (ie.oyTekrar || []).filter(z => z.buyu !== ad).concat([{ buyu: ad, yet: 'CON', kz: v.kz, durumlar: [d], kim, tekrar: !!tekrar, kons: false }]); krBitisEkle(ie, d, ad, kim); } }
    return true;
  };
  if (ad === 'Power Word Heal') return krIyiles(hedefler.slice(0, 1), ad, 0, ['Büyülenmiş', 'Korkmuş', 'Felçli', 'Sersemlemiş'].concat(k ? ['Zehirlenmiş'] : []), kim);
  if (ad === 'Mass Heal') return krIyiles(hedefler, ad, 700, k ? ['Kör', 'Sağır', 'Zehirlenmiş'] : ['Kör', 'Sağır'], kim);
  if (ad === "Otto's Irresistible Dance") return hedefler.slice(0, 1).forEach(h => (krEtkiVer(h, ad, v.esId, kim, {}, true) ? yaz(h, '💃 Dans etmeye başladı', 'kurtarma yok; eylemiyle BİL kurtarması (KZ ' + v.kz + ') atıp kurtulabilir', '💃') : yaz(h, ad + ': etkilenmedi', 'büyülenemez', '🛡')));
  if (ad === 'Power Word Kill') return hedefler.slice(0, 1).forEach(h => {
    const hp = hpOku(h);
    if (hp <= 100) { if (h.k) { const o = h.k.ch.oyun = h.k.ch.oyun || {}; o.hp = 0; o.olumB = 0; o.olumF = 3; bilincsizEsitle(o); } else h.x.hp = 0; return yaz(h, '☠ Power Word Kill: öldü', `CP ${hp} ≤ 100`, '☠'); }
    if (!k) return yaz(h, `${ad}: etkisiz (CP 100'den fazla)`, '', '✗');
    const z = tpZarAt('12d12 psişik', false), dv = hasarVer(h, z.toplam, { parca: z.parca, buyu: true, buyuAd: ad }); yaz(h, `${ad}: ${dv.mk} psişik hasar`, `${z.detay}${dv.not} · CP 100'den fazlaydı · kalan CP ${dv.kalan ?? '?'}`, dv.mk);
  });
  if (ad === 'Power Word Stun') return hedefler.slice(0, 1).forEach(h => {
    if (hpOku(h) > 150 && k) krEtkiVer(h, ad, v.esId, kim, {}, false, 'bas');
    if (hpOku(h) > 150) return yaz(h, `${ad}: ${k ? 'hızı 0 (büyücünün sıradaki turunun başına dek)' : 'etkisiz'}`, 'CP 150\'den fazla', k ? '⛓' : '✗');
    if (ver(h, 'Sersemlemiş', true)) yaz(h, `${ad}: Sersemlemiş`, `her turunun sonunda DAY kurtarması (KZ ${v.kz})`, '💫');
  });
  const sl = ad === 'Sleep', durum = sl ? 'Bilinçsiz' : 'Kör', z = v.havuz ? { toplam: v.havuz, detay: 'oyuncunun zarı' } : ifadeAt(sl ? `${5 + 2 * fark}d8` : `${6 + 2 * fark}d10`), etk = [], notlar = []; let havuz = z.toplam;
  hedefler.map(h => ({ h, hp: hpOku(h) })).sort((a, b) => a.hp - b.hp).forEach(({ h, hp }) => {
    const D = (h.k ? kDurum(h.k).durumlar : h.x.durumlar) || [], y = h.x && h.x.yad ? yaratikBul(h.x.yad) : null; if (hp <= 0 || D.includes('Bilinçsiz') || (!sl && D.includes('Kör'))) return;
    if (sl && ((y && /ölümsüz/i.test(y.tur || '')) || (h.x && etkiBagisik(h, 'Büyülenmiş')) || (h.k && tpOzellik(hesaplaK(h.k), 'Peri Soyu')))) { notlar.push(`${h.ad} uyutulamaz`); return; }
    if (hp > havuz) { havuz = -1; return; } if (havuz < 0) return;
    havuz -= hp; if (ver(h, durum, false)) { etk.push(h.ad); if (sl) hedefDurum(h, 'Yerde', true); }
  });
  kayitEkle({ kim, ne: `${ad}: ${etk.length ? etk.join(', ') + ' → ' + durum : 'kimse etkilenmedi'}`, detay: `havuz ${z.toplam} (${z.detay}), en düşük CP'den başlayarak${notlar.length ? ' · ' + notlar.join(', ') : ''}${sl ? ' · hasar alan ya da eylemle sarsılan uyanır' : ' · büyücünün bir sonraki turunun sonuna dek'}`, toplam: z.toplam, oyuncu: true });
}
function krEsikMesaj(b, m) {
  const k = esDmKarakter(b.esId), ad = String(m.buyu || ''); if (!k || !['Power Word Kill', 'Power Word Stun', 'Sleep', 'Color Spray', "Otto's Irresistible Dance"].includes(ad)) return; if (/^(Sleep|Color|Otto)/.test(ad) && SURUM24.k24) return;
  const L = (Array.isArray(m.hedef) ? m.hedef : []).slice(0, 30).map(a => hedefAdla(String(a))).filter(Boolean);
  krEsikUygula(ad, Math.max(1, Math.min(9, +m.sv || 1)), L, { kim: k.ch.ad || 'Oyuncu', esId: b.esId, kz: Math.min(40, Math.max(1, +m.kz || 13)), havuz: Math.min(400, Math.max(0, Math.floor(+m.havuz) || 0)) });
}
/* oyuncunun kurtarmasız verdiği durum: süresi bilinen büyüler kendiliğinden kalkar */
function krDurumVer(h, D, m, esId, kim) { const ad = tpBuyuAdBul(String(m.ad || '')); if (h.x && krBitisTur(ad)) buyuDurumVer(h.x, D, { buyu: ad, esId, kim, yet: '', kz: 0, tekrar: false, kons: false }); else D.forEach(d => { if (!etkiBagisik(h, d)) hedefDurum(h, d, true); }); }
