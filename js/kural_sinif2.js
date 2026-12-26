/* Kural tamamlamaları: ozan, rahip, druid, efsuncu, cadıbaz (çağrılar dahil), büyücü; iki kural seti. kural_yan.js yardımcılarını kullanır.
   index.html ve dm.html ortak yükler; DM işleri KR_DM bloklarında. */
'use strict';

/* ======================= ortak ======================= */
const s2Alt = (s, cls, alt, sv = 1) => !!(s && s.altVar && s.altVar(cls, alt)) && TP_SV(s, cls) >= sv;
const s2Cagri = (s, k) => !!(s && s.secim && s.secim('cagri', k));
const s2KZ = (s, y) => 8 + s.pb + s.mod[y];
const s2Acik = () => typeof ES !== 'undefined' && ES.durum === 'acik' && !!ES.conn;
const s2Ben = c => c.ch.ad || 'Ben';
const s2Son = () => OZ.gecmis.find(x => x.saldiri && typeof x.saldiri.toplam === 'number');
const s2IlhamZar = s => '1' + (/d\d+/.exec((o24Kay(s, 'ilham') || {}).not || '') || ['d6'])[0];
const s2Yakin = s => (s ? { ad: s.ad, k24: !!s.k24 } : null);
/* tek seçimlik pencere: L = [[yazı, değer]] */
function s2Sec(baslik, not, L, cb) {
  const m = document.getElementById('modal'), ic = document.getElementById('modal-icerik'); if (!m || !ic) return;
  ic.innerHTML = `<h3>${esc(baslik)}</h3><p>${esc(not || '')}</p><div class="oz-secenek">${L.map((x, i) => `<button type="button" class="dugme" data-s2-sec="${i}">${esc(x[0])}</button>`).join('')}</div>`;
  ic.querySelectorAll('[data-s2-sec]').forEach(b => b.addEventListener('click', () => { m.hidden = true; cb(L[+b.dataset.s2Sec][1]); })); m.hidden = false;
}
/* bir havuzu kişilere dağıt: cb([[ad, n], …]) */
function s2Dagit(baslik, not, havuz, cb) {
  tpKisiSec({ baslik, aciklama: not, benDahil: true, disi: true, coklu: true, max: 12 }, adlar => {
    if (adlar.length === 1) return cb([[adlar[0], havuz]]);
    const m = document.getElementById('modal'), ic = document.getElementById('modal-icerik'), pay = Math.floor(havuz / adlar.length); if (!m || !ic) return;
    ic.innerHTML = `<h3>${esc(baslik)}</h3><p>Toplam en çok ${havuz} CP.</p>${adlar.map((a, i) => `<label class="fz-satir"><span>${esc(a)}</span><input type="number" min="0" max="${havuz}" value="${pay + (i < havuz % adlar.length ? 1 : 0)}" data-s2-pay="${i}"></label>`).join('')}<div class="oz-secenek"><button type="button" class="dugme ana" data-s2-tamam>Dağıt</button></div>`;
    ic.querySelector('[data-s2-tamam]').addEventListener('click', () => {
      const L = [...ic.querySelectorAll('[data-s2-pay]')].map(i => [adlar[+i.dataset.s2Pay], Math.max(0, Math.floor(+i.value) || 0)]).filter(x => x[1] > 0), top = L.reduce((t, x) => t + x[1], 0);
      if (!top) return; if (top > havuz) { alert(`Toplam ${top}: en çok ${havuz} dağıtabilirsin.`); return; } m.hidden = true; cb(L);
    }); m.hidden = false;
  });
}
/* iyileştir; yari: CP üst sınırının yarısını aşamaz */
function s2Iyi(c, ad, n, neden, yari) {
  if (ad !== s2Ben(c)) { if (s2Acik()) { esGonder(ES.conn, { t: 'etkiVer', tur: 's2iyi', miktar: n, yari: !!yari, hedef: [ad], ad: neden }); return `${ad}: ${yari ? 'en çok ' : ''}${n} CP`; } return `${ad}: ${n} CP (elle ekleyin)`; }
  const s = hesapla(c.ch), o = c.ch.oyun = c.ch.oyun || {}, once = o.hp === '' || o.hp == null ? s.hp : +o.hp, yeni = Math.max(once, Math.min(once + n, yari ? Math.floor(s.hp / 2) : s.hp));
  o.hp = yeni; if (yeni > 0) { o.olumB = 0; o.olumF = 0; bilincsizEsitle(o); } return `${ad}: CP ${once} → ${yeni}`;
}
function s2Gecici(c, ad, n, neden) {
  if (ad === s2Ben(c)) { const o = c.ch.oyun = c.ch.oyun || {}; o.gecici = Math.max(parseInt(o.gecici) || 0, n); return; }
  if (s2Acik()) esGonder(ES.conn, { t: 'etkiVer', tur: 'gecici', miktar: n, hedef: [ad], ad: neden });
}
function s2EkoAl(c, tur, ad) { if (!ekoIzin(c, tur, ad)) return false; OZ._ekoBekle = { tur, neden: ad }; return true; }
/* son saldırının toplamını değiştir: DM isabeti yeniden hesaplar (Hassas Saldırı ile aynı yol) */
function s2AtakEkle(c, n, ad, detay, son) {
  son = son || s2Son(); if (!son) { alert('Önce saldırı zarını at.'); return false; }
  const yeni = son.saldiri.toplam + n; son.saldiri.toplam = yeni;
  ykBitir(c, Object.assign({ ad, toplam: yeni, detay: esc(`${detay} · saldırı ${yeni - n} → ${yeni}`) }, son.hedef && son.hedef.length ? { hedef: son.hedef, gid: son.gid, hassas: true, saldiri: Object.assign({}, son.saldiri, { toplam: yeni, nat: son.saldiri.nat === 1 ? 1 : 0 }) } : {})); return true;
}

/* ---- süreli hâller */
yanTanim('Kırılmaz Haşmet', { sure: 10, yazi: () => 'turda sana ilk isabet eden KAR kurtarmasını yapamazsa ıskalar (saldırı kartında)' });
yanTanim('Haşmetle sarsıldı', { bit: 'son', kurDez: { ilk: true }, yazi: () => 'sıradaki kurtarması dezavantajlı' });
yanTanim('Düzen Transı', { sure: 10, yazi: () => 'sana saldırılar avantajlı olamaz; d20\'de 9 ve altı 10 sayılır' });
yanTanim('Işık Halesi', { sure: 10, yazi: () => '60 ft içindeki düşmanlar ateş ve ışıltı büyülerine karşı kurtarmada dezavantajlı' });
yanTanim('Yıldızlı Biçim', { sure: 100, ucma: (s, e) => (e.n === 3 && TP_SV(s, 'druid') >= 10 ? 20 : 0), yazi: e => (['Okçu', 'Kadeh', 'Ejder: ZEK ve BİL kontrolü ile konsantrasyonda 9 ve altı 10 sayılır'][e.n - 1] || '') });
yanTanim('Denizin Gazabı', { sure: 100, ucma: s => (TP_SV(s, 'druid') >= 10 ? s.hiz : 0), yazi: () => '5 ft serpinti (6. sv 10 ft, yüzme hızın kadar); 10. sv uçma ve soğuk, şimşek, gök gürültüsü direnci' });
yanTanim('Ay Işığı Adımı', { sure: 1, turSonu: true, atAv: 'ilk', yazi: () => 'bu tur sıradaki saldırın avantajlı' });
yanTanim('Yasanın Kalesi', { yazi: e => `${e.n}d8 koruma: hasar alınca zarlar harcanıp hasarı azaltır` });
yanTanim('Bedenin Açılması', { sure: 100, ucma: (s, e) => (e.n & 1 ? s.hiz : 0), yazi: e => [[1, 'uçma (hızın kadar, süzülme)'], [2, 'yüzme (iki kat hız), su altında nefes'], [4, '60 ft görünmezi görme'], [8, 'dar aralıktan geçme, 5 ft hareketle bağdan kurtulma']].filter(x => e.n & x[0]).map(x => x[1]).join(' · ') });
yanTanim('Zihin Bağı', { sure: 10, hedefAv: { kim: 'yapan' }, yazi: e => `${e.kimden} ona avantajlı saldırır, o ${e.kimden} için dezavantajlı` });
yanTanim('Karşı Ezgi', { bit: 'son', yazi: () => 'Büyülenme ve Korkma kurtarmaları avantajlı' });
yanTanim('Hilekârın Kutsaması', { yazi: () => 'Gizlilik kontrolleri avantajlı' });
yanTanim('İkizini Çağır', { sure: 10, yazi: () => 'kopyan sürüyor: ikiniz de düşmanın 5 ft yanındaysanız ona saldırın avantajlı' });
yanTanim('Ejder Direnci', { sure: 600, yazi: () => 'ejder atası türündeki hasara direnç' });
yanTanim('Açık Kanatlar', { ucma: s => s.hiz, yazi: () => 'uçma (yürüme hızın kadar)' });
const S2_ARAZI = Object.values(ARAZI_DIRENC);
const S2_TAS = [['Hız +10 ft (yüksüzken)', 1], ['DAY kurtarmasında yeterlilik', 2], ['Karanlık görüş 60 ft', 3], ['Direnç: asit', 4], ['Direnç: soğuk', 5], ['Direnç: ateş', 6], ['Direnç: şimşek', 7], ['Direnç: gök gürültüsü', 8]];
yanTanim('Dönüşüm Taşı', { yazi: e => (S2_TAS.find(x => x[1] === e.n) || [''])[0] });
yanTanim('Savaş Tanrısı', { yazi: () => 'sıradaki saldırı zarına +10' });
yanTanim('Doğanın Sığınağı', { bit: 'bas', sure: 10, zs: 2, yazi: e => `yarım siper (ZS ve ÇEV kurtarması +2)${S2_ARAZI[e.n - 1] ? `, ${S2_ARAZI[e.n - 1]} direnci` : ''}` });
yanTanim('Önder Kaçınış', { bit: 'bas', yazi: () => 'ÇEV kurtarmasında yarı hasar yerine: başarıda hiç, başarısızlıkta yarı' });
yanTanim('Şans +1d4', { bit: 'bas', kurZar: { zar: '1d4' }, yazi: () => 'sıradaki d20 zarına +1d4' });
yanTanim('Şans −1d4', { bit: 'bas', kurZar: { zar: '1d4', eksi: true }, yazi: () => 'sıradaki d20 zarına −1d4' });
yanTanim('Denge', { bit: 'bas', yazi: () => 'sıradaki d20 zarında avantaj ve dezavantaj yok sayılır' });
yanTanim('Peri alayı', { bit: 'bas', atDezBaska: true, yazi: e => `${e.kimden} dışındakilere saldırıları dezavantajlı` });

/* ======================= karakter hesabı ======================= */
/* Yaban Biçimi: GÜÇ, ÇEV, DAY (Polymorph'ta altısı: o.form.tam) yaratığın; yeterlilikte yüksek olan */
const S2_YET = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];
const s2M = p => Math.floor((p - 10) / 2), s2YKur = (y, k) => { const m = new RegExp(YETENEK_KISA[k] + '\\s*([+−-]\\d+)').exec(y.kurtarma || ''); return m ? parseInt(m[1].replace('−', '-')) : s2M(+y.puan[S2_YET.indexOf(k)] || 10); };
function s2FormPuan(s, o) {
  const y = s.form && s.form.y; if (!y || !Array.isArray(y.puan)) return; const tam = o.form && o.form.tam === true, L = S2_YET.slice(0, tam ? 6 : 3), kay = {};
  s.puan = Object.assign({}, s.puan); s.mod = Object.assign({}, s.mod); s.kurtarma = Object.assign({}, s.kurtarma);
  L.forEach(k => { const p = +y.puan[S2_YET.indexOf(k)] || 10, m = Math.floor((p - 10) / 2); kay[k] = m - s.mod[k]; s.puan[k] = p; s.mod[k] = m; s.kurtarma[k] = tam ? s2YKur(y, k) + (s.auraKoruma || 0) : s.kurtarma[k] + kay[k]; });
  if (!tam) S2_YET.forEach(k => { if (s2YKur(y, k) > s2M(+y.puan[S2_YET.indexOf(k)] || 10)) s.kurtarma[k] = Math.max(s.kurtarma[k], s2YKur(y, k)); });
  const yb = trKucuk(y.beceri || '').replace(/−/g, '-');
  Object.keys(s.beceri || {}).forEach(b => {
    const B = BECERILER[b], x = s.beceri[b] = Object.assign({}, s.beceri[b]), i = yb.indexOf(trKucuk(B.ad)), m = i >= 0 ? /^\s*([+-]\d+)/.exec(yb.slice(i + B.ad.length)) : null, d = s.mod[B.y];
    if (tam) x.bonus = m ? +m[1] : d; else { x.bonus += kay[B.y] || 0; if (m) x.bonus = Math.max(x.bonus, +m[1]); }
  });
  const fA = s.beceri.perception ? 10 + s.beceri.perception.bonus : 0; if (fA) s.pasifAlgi = fA + (!s.k24 && tpHunerVar(s, 'observant') ? 5 : 0);
  s.inisiyatif += kay.DEX || 0;
}
{ const _h = hesapla; hesapla = function (ch) {
  const s = _h.apply(this, arguments), o = ch && ch.oyun; if (!s || !o) return s;
  if (s.form) s2FormPuan(s, o);
  if (s.form && s.k24 && s2Alt(s, 'druid', 'moon', 6)) s.kurtarma = Object.assign({}, s.kurtarma, { CON: s.kurtarma.CON + Math.max(0, s.mod.WIS) }); // Gelişmiş Çember Biçimleri
  const L = Array.isArray(o.etkiler) ? o.etkiler : [], tas = L.find(e => e && e.etki && e.ad === 'Dönüşüm Taşı');
  if (L.some(e => e && e.etki && e.ad === 'Doğanın Sığınağı')) s.kurtarma = Object.assign({}, s.kurtarma, { DEX: s.kurtarma.DEX + 2 });
  if (tas && tas.n === 1) s.hiz += 10;
  if (tas && tas.n === 2 && !((s.sinif || {}).kurtarma || []).includes('CON') && !tpHunerVar(s, 'resilient')) s.kurtarma = Object.assign({}, s.kurtarma, { CON: s.kurtarma.CON + s.pb });
  if (!s.k24 && s2Alt(s, 'cleric', 'tempest', 17) && !s.zindan) s.ucma = Math.max(s.ucma || 0, s.hiz); // Fırtınadan Doğan
  return s;
}; }
/* Ölümsüz Köleler (ölüm büyücüsü 6, 2014): canlandırdıkların +büyücü seviyesi CP, silah hasarına +uzmanlık */
if (typeof yoldasHesapla === 'function') { const _yh = yoldasHesapla; yoldasHesapla = function (ch2, s, kayit) {
  const r = _yh.apply(this, arguments); if (!r || kayit.tur !== 'cagri' || s.k24 || !/ölümsüz/i.test(r.y.tur || '') || !s2Alt(s, 'wizard', 'necromancy', 6)) return r;
  const bos = kayit.hp === undefined || kayit.hp === ''; r.hpMax += TP_SV(s, 'wizard'); if (bos) r.hp = r.hpMax; r.saldirilar = r.saldirilar.map(a => (a.hasar ? Object.assign({}, a, { hasar: hasarArtir(a.hasar, s.pb) }) : a)); r.notlar.push(`Ölümsüz Köleler: CP +${TP_SV(s, 'wizard')}, silah hasarı +${s.pb}`); return r;
}; }
/* Zincir Efendisinin Yatırımı (5.5): hız, KZ, bonus eylem */
if (typeof yoldasHesapla === 'function') { const _yh = yoldasHesapla; yoldasHesapla = function (ch2, s, kayit) {
  const r = _yh.apply(this, arguments); if (!r || kayit.tur !== 'familiar' || !s.k24 || !s2Cagri(s, 'pactChain')) return r; r.notlar = r.notlar.map(n => n.replace('saldıramaz; ', ''));
  if (!s2Cagri(s, 'investment')) { r.notlar.push('Zincir Paktı: Saldırı eyleminde kendi saldırılarından biri yerine tepkisiyle saldırtırsın.'); return r; }
  const kz = ((s.tumBuyu || []).find(b => b.tur === 'pact') || {}).dc || s.buyuDC; r.hiz = `${r.hiz}, uçma ya da yüzme 40 ft`; r.saldirilar = r.saldirilar.map(a => Object.assign({}, a, { metin: String(a.metin || '').replace(/KZ \d+/g, 'KZ ' + kz) }));
  r.notlar.push(`Zincir Efendisi: bonus eylemle saldırtırsın; kurtarmaları KZ ${kz}; ezici, delici, kesici hasarı istersen nekrotik ya da ışıltı olur.`); return r;
}; }
/* Şeytan Görüşü */
if (typeof hsKaranlikGorus === 'function') { const _kg = hsKaranlikGorus; hsKaranlikGorus = function (c) { const n = _kg.apply(this, arguments), L = ((c && c.secimler) || {}).cagri || []; return Array.isArray(L) && L.includes('devilsight') ? Math.max(n, 120) : n; }; }
/* Gizemli Mızrak */
{ const _mz = mzBuyuMenzil; mzBuyuMenzil = function (ad) { const n = _mz.apply(this, arguments); if (ad !== 'Eldritch Blast' || !(n > 0)) return n; const c = tpBaglam(), s = c && hesapla(c.ch); return s && s2Cagri(s, 'spear') ? (s.k24 ? n + 30 * TP_SV(s, 'warlock') : 300) : n; }; }
/* Elemental Vahşi Şekil (ay çemberi 10, 2014): iki hak */
const S2_ELEM = ['Hava Elementali', 'Su Elementali', 'Ateş Elementali', 'Toprak Elementali'];
const s2Elem = y => !!y && (S2_ELEM.includes(y.ad) || /^(Air|Earth|Fire|Water) Elemental$/.test(y.en || ''));
{ const _vu = vahsiUygun; vahsiUygun = function (s) { const L = _vu.apply(this, arguments); return !s.k24 && s2Alt(s, 'druid', 'moon', 10) ? S2_ELEM.map(a => YARATIK_BUL[a]).filter(Boolean).concat(L.filter(y => !s2Elem(y))) : L; }; }
window.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-vahsi-sec]'), c = t && tpBaglam(); if (!c) return; const s = hesapla(c.ch), y = YARATIK_BUL[t.dataset.vahsiSec]; if (s.k24 || !s2Elem(y) || TP_SV(s, 'druid') >= 20) return;
  const r = o24Kay(s, 'vahsi'); if (!r || ykKalan(c, r) < 2) { e.preventDefault(); e.stopPropagation(); alert('Elemental biçimi iki Vahşi Biçim hakkı ister.'); return; }
  const o = c.ch.oyun = c.ch.oyun || {}, f = o.form; setTimeout(() => { if (o.form && o.form !== f && o.form.yad === y.ad) { ykHarca(c, r); c.kaydet(); ozPanel(); } }, 0);
}, true);

/* ======================= kaynaklar ve dinlenme ======================= */
/* 5.5 haklarına bağlı durumlar: düğme etkiyi de açar */
const S2_KAY = {
  kirilmaz: () => ({ etki: 'Kırılmaz Haşmet' }), duzentrans: () => ({ etki: 'Düzen Transı' }), isiktac: () => ({ etki: 'Işık Halesi' }), ayadim: () => ({ etki: 'Ay Işığı Adımı' }),
  cokus: () => ({ tur: 'güç', hasar: 'güç' }),
  kandiran: x => ({ kur: Object.assign({}, x.kur, { durumSec: true, tekrar: true }) }),
};
{ const _sk = sinifKaynaklari24; sinifKaynaklari24 = function (id, sv, alt, s, M, ekle, kademe) { return _sk.call(this, id, sv, alt, s, M, function (...a) { const f = S2_KAY[a[0]]; if (f) a[6] = Object.assign({}, a[6], f(a[6] || {})); return ekle(...a); }, kademe); }; }
{ const _ky = kaynakYenile; kaynakYenile = function (ch, s, tur) {
  const r = _ky.apply(this, arguments), o = ch.oyun = ch.oyun || {};
  if (tur === 'uzun') { delete o.s2Asiri; delete o.s2KitapKul; delete o.s2TasYok; if (o.s2Mud > 0) { o.s2Mud--; if (o.s2Mud > 0) { o.kaynak = o.kaynak || {}; o.kaynak.mudahale = 1; } } }
  delete o.s2Kul; delete o.s2Yari;
  if (s && s.k24 && s2Alt(s, 'warlock', 'celestial', 10)) o.gecici = Math.max(parseInt(o.gecici) || 0, TP_SV(s, 'warlock') + s.mod.CHA); // Göksel Dayanıklılık
  return r;
}; }
/* inisiyatifte dolanlar: Üstün İlham, Baş Druid */
function s2IniDol(c) {
  const s = hesapla(c.ch), y = [], dol = (id, n, ad) => { const r = o24Kay(s, id); if (r && ykKalan(c, r) < n) { o24Ver(c, r, n - ykKalan(c, r)); y.push(ad); } };
  if (TP_SV(s, 'bard') >= (s.k24 ? 18 : 20)) dol('ilham', s.k24 ? 2 : 1, 'Üstün İlham: ilham hakkın tamamlandı');
  if (s.k24 && TP_SV(s, 'druid') >= 20) dol('vahsi', 1, 'Baş Druid: 1 Vahşi Biçim hakkı');
  if (y.length) { c.kaydet(); ozEkle({ ad: '⚔ İnisiyatif', toplam: '✓', detay: esc(y.join(' · ')) }); }
}
if (!KR_DM) {
  { const _ei = ekoIniKontrol; ekoIniKontrol = function () { const r = _ei.apply(this, arguments), c = tpBaglam(), n = ES.ini && Array.isArray(ES.ini.liste) ? ES.ini.liste.length : 0; if (c && !n) OZ._s2Sav = 0; else if (c && !OZ._s2Sav) { OZ._s2Sav = 1; const E = ekoAl(c); if (!E.s2Ini) { E.s2Ini = 1; s2IniDol(c); } } if (c && !n) delete ekoAl(c).s2Ini; return r; }; }
  { const _oz = ozAt; ozAt = function (el) { const r = _oz.apply(this, arguments); if (el && el.dataset && el.dataset.rAd === 'İnisiyatif') { const c = tpBaglam(); if (c) s2IniDol(c); } return r; }; }
}

/* ======================= büyü yapma: metabüyü, bir kez eklenen hasarlar, yuva iadeleri ======================= */
/* OZ.s2M: sıradaki büyüye uygulanacaklar · OZ.s2A: son yapılan büyüde sürenler { ad, tur, max, ek } */
OZ.s2M = {}; OZ.s2A = {};
const S2_PSI = s => (s2Alt(s, 'sorcerer', 'aberrant', 6) && s.k24 ? Object.values((((SINIFLAR24.sorcerer || {}).altsiniflar || {}).aberrant || {}).buyuler24 || {}).flat() : []);
/* İkiz Büyü, Bölünmüş Büyüleme (büyüleyici 10, 2014), Yaratılış Sözleri: ikinci hedef. Aynı büyü ikinci hedefe bir kez daha işler; eylem, yuva ve konsantrasyon tektir */
const S2_TEKH = new Set(("Chill Touch|Fire Bolt|Poison Spray|Ray of Frost|Shocking Grasp|Vicious Mockery|True Strike|Guidance|Resistance|Animal Friendship|Charm Person|Chromatic Orb|Compelled Duel|Cure Wounds|Dissonant Whispers|Guiding Bolt|Healing Word|Heroism|Hex|Hunter's Mark|Inflict Wounds|Jump|Longstrider|Mage Armor|Protection from Evil and Good|Ray of Sickness|Sanctuary|Shield of Faith|Tasha's Hideous Laughter|Witch Bolt|" +
  "Barkskin|Blindness/Deafness|Crown of Madness|Darkvision|Enhance Ability|Enlarge/Reduce|Hold Person|Invisibility|Lesser Restoration|Levitate|Melf's Acid Arrow|Protection from Poison|Ray of Enfeeblement|Spider Climb|Suggestion|Bestow Curse|Fly|Gaseous Form|Haste|Protection from Energy|Remove Curse|Revivify|Banishment|Blight|Death Ward|Dominate Beast|Freedom of Movement|Greater Invisibility|Phantasmal Killer|Polymorph|Stoneskin|" +
  "Dominate Person|Geas|Greater Restoration|Hold Monster|Modify Memory|Disintegrate|Flesh to Stone|Harm|Heal|Otto's Irresistible Dance|True Seeing|Finger of Death|Regenerate|Dominate Monster|Feeblemind|Maze|Mind Blank|Power Word Stun|Foresight|Power Word Heal|Power Word Kill|True Polymorph").split('|'));
const s2HedefArtar = ad => /hedef daha|\+1 hedef/.test(String((BUYU_DETAY[ad] || [])[4] || '').split(/Yüksek seviye/)[1] || '');
const s2TekMi = (ad, n) => S2_TEKH.has(ad) && !(n > (BUYU_BUL[ad] || {}).seviye && s2HedefArtar(ad));
/* Arkana Yücelişi (efsuncu 20, 5.5): Doğuştan Efsun sürerken turda bir metabüyü puansız */
const s2Bedava = (c, s) => !!s.k24 && TP_SV(s, 'sorcerer') >= 20 && !!etkiVar(c.ch, 'Doğuştan Efsun') && yanTurVar(c, 'yucelis');
function s2Puan(c, s, r, n) { if (s2Bedava(c, s)) { yanTurHak(c, 'yucelis'); return true; } return ykHarca(c, r, n); }
{ const _oy = ozYuvalar; ozYuvalar = function (ch, s, sv) { const E = OZ._buyuEk; return _oy.call(this, ch, s, E && E.s2ust && +sv === E.sv ? sv - 1 : sv); }; }
{ const _tk = tpKisiSec; tpKisiSec = function (o, cb) { return _tk.call(this, OZ._s2Iki && o && !o.coklu && /^💚/.test(o.baslik || '') ? Object.assign({}, o, { coklu: true, max: 2, aciklama: `${o.aciklama || ''} ${OZ._s2Iki}` }) : o, cb); }; }
{ const _by = ozBuyuYap; ozBuyuYap = function (ad, yol, sv) {
  const c = tpBaglam(), ek0 = OZ._buyuEk && OZ._buyuEk.ad === ad ? OZ._buyuEk : null; if (!c || OZ._s2Ikiz || (ek0 && ek0.s2ust)) return _by.apply(this, arguments);
  const s = hesapla(c.ch), o = c.ch.oyun = c.ch.oyun || {}, bb = BUYU_BUL[ad] || {}, n = +sv || bb.seviye || 0, ist = !!OZ.s2M.ikiz, H = OZ.hedefler.slice(), sifa = !!TP_SIFA[ad] || ad === 'Power Word Heal';
  const soz = s.k24 && ad === 'Power Word Heal' && TP_SV(s, 'bard') >= 20, bol = !ist && !s.k24 && bb.okul === 'En' && bb.seviye > 0 && !sifa && H.length === 2 && s2Alt(s, 'wizard', 'enchantment', 10) && s2TekMi(ad, n);
  if (!ist && !bol && !soz) return _by.apply(this, arguments);
  const r = ist ? o24Kay(s, 'buyuPuani') : null, p = s.k24 ? 1 : Math.max(1, bb.seviye ? n : 1), g0 = OZ.gecmis[0], dolu = () => OZ.gecmis[0] !== g0;
  const bitir = yz => { const bed = ist && s2Bedava(c, s); if (ist) s2Puan(c, s, r, p); OZ.s2M.ikiz = false; if (OZ.meta === 'ikiz') OZ.meta = null; const g = OZ.gecmis[0]; if (g) g.detay = (g.detay || '') + `<br><small>${esc(yz + (ist ? ` · ${bed ? 'Arkana Yücelişi: puansız' : p + ' puan'}, kalan ${ykKalan(c, r)}/${r.max}` : ''))}</small>`; c.kaydet(); c.yenile(); ozPanel(); };
  if (ist && (!r || (ykKalan(c, r) < p && !s2Bedava(c, s)))) { alert(`İkiz Büyü ${p} puan ister; yeterli puanın yok.`); return undefined; }
  if (ist && s.k24) {
    if (!s2HedefArtar(ad)) { alert(`İkiz Büyü yalnız yüksek yuvayla hedefi artan büyülere uygulanır; ${ad} öyle değil. Vazgeçmek için düğmeye yeniden bas.`); return undefined; }
    const E = Object.assign({}, ek0, { sv: n + 1, s2ust: true }), yz = `✨ İkiz Büyü: ${n + 1}. seviye sayıldı, bir hedef daha`; OZ._kimeBekle = null; let x; buyuEkle(ad, E, () => { x = _by.call(this, ad, yol, n + 1); });
    if (dolu()) bitir(yz); else if (OZ._kimeBekle) Object.assign(OZ._kimeBekle, { ek: E, bedel: () => { bitir(yz); OZ.s2M = {}; } }); return x;
  }
  if (ist && !s2TekMi(ad, n)) { alert(`İkiz Büyü yalnız tek yaratığı hedefleyen, kendine yapılmayan büyülere uygulanır; ${ad}${s2HedefArtar(ad) ? ' bu seviyede birden çok hedef alıyor' : ' öyle değil'}. Vazgeçmek için düğmeye yeniden bas.`); return undefined; }
  if (sifa) { OZ._s2Iki = soz ? 'Yaratılış Sözleri: ilkinin 10 ft yakınındaki ikinci biri de.' : 'İkiz Büyü: iki kişi seç.'; let x; try { x = _by.apply(this, arguments); } finally { OZ._s2Iki = ''; } if (ist && dolu()) bitir('✨ İkiz Büyü'); return x; }
  if (H.length !== 2) { alert('İkiz Büyü: önce iki hedef seç, sonra büyüyü yap.'); return undefined; }
  let x; try {
    OZ.hedefler = [H[0]]; x = _by.apply(this, arguments); if (!dolu()) return x; const kS = o.konsSv;
    OZ.hedefler = [H[1]]; OZ._koTaze = typeof KO_SOR !== 'undefined' && KO_SOR[ad] ? ad : ''; OZ._s2Ikiz = 1;
    buyuEkle(ad, Object.assign({}, ek0, n ? { sv: n } : {}), () => _by.call(this, ad, 'serbest', n)); if (kS !== undefined) o.konsSv = kS;
  } finally { OZ.hedefler = H; OZ._s2Ikiz = 0; OZ._koTaze = ''; }
  bitir(ist ? `✨ İkiz Büyü: ${H.join(' ve ')}` : `🎭 Bölünmüş Büyüleme: ${H.join(' ve ')}`); return x;
}; }
{ const _by = ozBuyuYap; ozBuyuYap = function (ad, yol, sv) {
  const c = tpBaglam(); if (!c) return _by.apply(this, arguments); const once = OZ.gecmis[0], s = hesapla(c.ch), bb = BUYU_BUL[ad] || {}, M = OZ.s2M, A0 = OZ.s2A, yuva = /^oyun\./.test(String(yol)), n = +sv || bb.seviye || 0, mx = OZ._s2Max;
  const asiri = !!M.asiri && bb.seviye > 0 && n >= 1 && n <= 5 && (yuva || yol === 'serbest'); OZ.s2A = { ad, tur: M.tur || '', max: asiri, ek: {} };
  if (ad === 'False Life' && yol === 'serbest' && s.k24 && s2Cagri(s, 'fiendish')) OZ._s2Max = true; // Şeytani Dinçlik
  const kul = !!M.kul && ad === 'Summon Aberration';
  let r; try { if (kul) buyuEkle(ad, Object.assign({}, OZ._buyuEk, { konsuz: true }), () => { r = _by.apply(this, arguments); }); else r = _by.apply(this, arguments); } finally { OZ._s2Max = mx; }
  if (OZ.gecmis[0] === once) { OZ.s2A = A0; return r; }
  if (kul) c.ch.oyun.s2Kul = { sv: n, n: 10 };
  s2BuyuSonu(c, hesapla(c.ch), ad, bb, yuva, yol, n, asiri, M); return r;
}; }
function s2BuyuSonu(c, s, ad, bb, yuva, yol, n, asiri, M) {
  const o = c.ch.oyun = c.ch.oyun || {}, g = OZ.gecmis.find(x => String(x.ad || '').startsWith('⚡ ' + ad)) || OZ.gecmis[0], D = [], not = [];
  OZ.s2M = M.guclu ? { guclu: M.guclu } : {};
  if (bb.kons) { if (M.uzat) o.s2Uzat = ad; else delete o.s2Uzat; }
  if (asiri) {
    o.s2Asiri = (o.s2Asiri || 0) + 1; not.push('💥 Aşırı Yükleme: hasar en yüksek değerden');
    if (o.s2Asiri > 1) { const z = ozIfade(`${o.s2Asiri * n}d12`); not.push(`${z.toplam} nekrotik sana (${z.detay}; direnç azaltmaz) · ${krKendiHasar(c, z.toplam) || ''}`); }
  }
  /* Uzman Kâhin: 2+ yuvayla kehanet büyüsü → daha düşük (en çok 5) bir yuva geri */
  if (yuva && n >= 2 && bb.okul === 'Di' && s2Alt(s, 'wizard', 'divination', 6)) {
    const y = ozYuvalar(c.ch, s, 1).filter(x => x.kul > 0 && x.seviye < n && x.seviye <= 5 && /^oyun\.yuva\.\d$/.test(x.yol)).sort((a, b) => b.seviye - a.seviye)[0];
    if (y) { yolAyarla(c.ch, y.yol, y.kul - 1); not.push(`🔮 Uzman Kâhin: ${y.seviye}. seviye yuva geri geldi`); }
  }
  /* Vahşi Büyü Dalgası */
  if (yuva && n >= 1 && s2Alt(s, 'sorcerer', 'wildmagic') && (!s.k24 || yanTurVar(c, 'dalga'))) {
    const t = o24Kay(s, 'talih'), dolu = !t || ykKalan(c, t) > 0; if (s.k24) yanTurHak(c, 'dalga');
    D.push({ yazi: dolu ? '🌀 Vahşi Büyü Dalgası (d20)' : '🌀 Dalga: tablodan at, Talih geri gelir', not: s.k24 ? 'Turda bir kez: 20 gelirse tablodan at' : 'DM isterse at: 1 gelirse tablodan at', is: c2 => {
      const z = dolu ? ozZar(20) : 0, ol = !dolu || z === (s.k24 ? 20 : 1); if (!ol) { ozEkle({ ad: '🌀 Vahşi Büyü Dalgası', toplam: z, detay: 'Dalga yok.' }); return; }
      const iki = TP_SV(s, 'sorcerer') >= 14, a = ozZar(100), b = ozZar(100); if (t && !dolu) o24Ver(c2, t, 1);
      ykBitir(c2, { ad: '🌀 Vahşi Büyü Dalgası!', toplam: iki ? `${a} / ${b}` : a, detay: esc(`${dolu ? `d20[${z}] · ` : ''}d100: tablodaki satırı DM okur${iki ? ' (iki sonuçtan birini sen seçersin)' : ''}${dolu ? '' : ' · Talihin Akışı geri geldi'}`) });
    } });
  }
  /* Peri Adımları (cadıbaz, 5.5): Misty Step'in ek etkisi */
  if (ad === 'Misty Step' && s.k24 && s2Alt(s, 'warlock', 'archfey', 3)) {
    const kz = s2KZ(s, 'CHA'), tek = f => c2 => { if (OZ._s2Peri === g) { alert('Bu ışınlanmada bir etki seçildi.'); return true; } if (f(c2) === false) return false; OZ._s2Peri = g; };
    D.push({ yazi: '💚 1d10 geçici CP', not: 'Sen ya da 10 ft içindeki biri', is: tek(c2 => { tpKisiSec({ baslik: '💚 Peri Adımları: kime?', aciklama: '1d10 geçici CP', benDahil: true }, sec => { const z = ozIfade('1d10'); s2Gecici(c2, sec[0], z.toplam, 'Peri Adımları'); ykBitir(c2, { ad: `💚 Peri Adımları → ${sec[0]}`, toplam: z.toplam, detay: esc(z.detay + ' geçici CP') }); }); }) });
    const hed = f => tek(c2 => { if (!OZ.hedefler.length) { alert('Önce 5 ft çevredeki hedefleri seç.'); return false; } f(c2); });
    D.push({ yazi: `😈 Alay (KZ ${kz} BİL)`, not: 'Ayrıldığın yerin 5 ft çevresi: başaramayan senden başkasına dezavantajlı saldırır', is: hed(c2 => { krGiris(c2, { ad: '😈 Peri Adımları: alay', yet: 'WIS', kz, buyu: 'Peri alayı', not: 'Sıradaki turunun başına dek senden başkasına saldırıları dezavantajlı.' }); }) });
    if (TP_SV(s, 'warlock') >= 6) {
      D.push({ yazi: '👻 Görünmez ol', not: 'Sıradaki turunun başına ya da saldırana / büyü yapana dek', is: tek(c2 => { gorunmezOl(c2, 'Peri Adımları', { biter: 'saldiri', bas: true }); c2.kaydet(); c2.yenile(); }) });
      D.push({ yazi: `🌀 2d10 psişik (KZ ${kz} BİL)`, not: 'Ayrıldığın ya da vardığın yerin 5 ft çevresi', is: hed(c2 => { krGiris(c2, { ad: '🌀 Peri Adımları: ürküten', yet: 'WIS', kz, zar: '2d10 psişik', buyu: 'Peri Adımları' }); }) });
    }
  }
  /* Büyü Bozan (koruyucu 10, 5.5): başarısız Dispel Magic yuva harcamaz */
  if (yuva && ad === 'Dispel Magic' && s.k24 && s2Alt(s, 'wizard', 'abjuration', 10)) D.push({ yazi: '↩ Hiç büyü bitmedi: yuvayı geri al', not: 'Kontrolüne uzmanlık bonusunu da ekle', is: c2 => { const y = ozYuvalar(c2.ch, hesapla(c2.ch), 1).find(x => x.yol === yol); if (y && y.kul > 0) { yolAyarla(c2.ch, yol, y.kul - 1); c2.kaydet(); c2.yenile(); } } });
  /* çağrılanlar */
  if (!s.k24 && bb.okul === 'Co' && /^(Conjure (Animals|Celestial|Elemental|Fey|Minor|Woodland)|Find)/.test(ad) && s2Alt(s, 'wizard', 'conjuration', 14)) { if (/^Find/.test(ad)) (c.ch.yoldaslar || []).forEach(y => { if (y && y.tur === 'familiar') y.gecici = 30; }); not.push('Dayanıklı Çağrılar: çağırdığın her yaratık 30 geçici CP ile gelir'); }
  if (bb.kons) delete o.s2Yari; if (s.k24 && yol === 'serbest' && /^Summon (Beast|Fey)$/.test(ad) && s2Alt(s, 'wizard', 'illusion', 6)) { o.s2Yari = ad; not.push('Hayali Yaratıklar: yaratığın CP\'si yarıdır (panelde yarı yazılır)'); }
  if (o.s2Kul && ad === 'Summon Aberration' && o.kons !== ad) not.push('Kul Yaratma: 1 dk, konsantrasyon istemez');
  if (ad === 'Animate Dead' && !s.k24 && s2Alt(s, 'wizard', 'necromancy', 6)) D.push({ yazi: '💀 Ölümsüz Köleler: bir ceset daha', is: c2 => s2Sec('💀 Ölümsüz Köleler', 'Hangisi?', ['İskelet', 'Zombi'].map(a => [a, a]), yad => { (c2.ch.yoldaslar = c2.ch.yoldaslar || []).push({ tur: 'cagri', yad, ad: `${yad} +1`, harita: true }); ykBitir(c2, { ad: `💀 Ölümsüz Köleler: ${yad}`, toplam: '+1', detay: 'Yoldaşlarına eklendi.' }); }) });
  if (not.length) g.detay = (g.detay || '') + `<br><small>${esc(not.join(' · '))}</small>`; if (D.length) yanDugme(g, D); if (not.length || D.length) { c.kaydet(); c.yenile(); ozPanel(); }
}
/* çağrı düğmeleri: Hayali Yaratıklar yarı CP, Dayanıklı Çağrılar +30 geçici, Kul Yaratma konsantrasyonsuz Aberration */
{ const _gv = gvCagri; gvCagri = function (s, o) {
  let L = _gv.apply(this, arguments); const yaz = (x, f) => Object.assign({}, x, { grup: String(x.grup).replace(/CP ([^,)]*(?:\([^)]*\))?)/, f) });
  if (s.k24 && o.s2Yari && o.s2Yari === o.kons) L = L.map(x => yaz(x, (m, a) => `CP ${a.replace(/\d+/g, z => Math.floor(z / 2))} (hayali: yarı)`));
  if (!s.k24 && /^Conjure/.test(o.kons || '') && s2Alt(s, 'wizard', 'conjuration', 14)) L = L.map(x => yaz(x, (m, a) => `CP ${a} + 30 geçici`));
  if (s.k24 && o.s2Kul) L = L.concat(_gv.call(this, s, Object.assign({}, o, { kons: 'Summon Aberration', konsSv: o.s2Kul.sv })).map((x, i) => Object.assign(yaz(x, (m, a) => `CP ${a} + ${Math.max(0, TP_SV(s, 'warlock') + s.mod.CHA)} geçici, ${o.s2Kul.n} tur`), { id: 'cagri9' + i })));
  return L;
}; }
/* Dispel Magic (koruyucu 10) ve Minor Illusion (illüzyoncu 3) bonus eylem; Yiğitlik ozanı cantripi saldırılardan birinin yerine yapar */
{ const _bt = ekoBuyuTur; ekoBuyuTur = function (ad) {
  const t = _bt.apply(this, arguments); if (t !== 'e' || (ad !== 'Dispel Magic' && ad !== 'Minor Illusion')) return t; const c = tpBaglam(), s = c && hesapla(c.ch);
  return s && s.k24 && (ad === 'Dispel Magic' ? s2Alt(s, 'wizard', 'abjuration', 10) : s2Alt(s, 'wizard', 'illusion', 3)) ? 'b' : t;
}; }
const s2Yigit = (c, ad) => { const b = BUYU_BUL[ad]; if (!c || !b || b.seviye !== 0) return false; const s = hesapla(c.ch); return s.k24 && s2Alt(s, 'bard', 'valor', 6) && ekoBuyuTur(ad) === 'e'; };
{ const _ei = ekoIzin; ekoIzin = function (c, tur, ne) { if (OZ._s2Ikiz) return true; if (tur === 'e' && s2Yigit(c, ne)) { const E = ekoAl(c); if (E.sk > 0 && !E.s2Cant) return true; } return _ei.apply(this, arguments); }; }
{ const _eb = ekoBuyu; ekoBuyu = function (ad) {
  if (OZ._s2Ikiz) return undefined;
  const c = tpBaglam(); if (!s2Yigit(c, ad)) return _eb.apply(this, arguments); const E = ekoAl(c);
  if (E.sk > 0 && !E.s2Cant) { E.sk--; E.s2Cant = 1; } else { E.e = (E.e || 0) + 1; E.sk = ekoEkSaldiri(hesapla(c.ch), c.ch) - 1; E.s2Cant = 1; } E.son = ad; ekoKaydet(c);
}; }
{ const _es = ekoSifirla; ekoSifirla = function (c, yeni) { const r = _es.apply(this, arguments); if (c) { delete ekoAl(c).s2Cant; const K = yeni && (c.ch.oyun || {}).s2Kul; if (K && --K.n < 0) delete c.ch.oyun.s2Kul; } return r; }; }
/* Psionik Efsun: yuva yerine puan */
{ const _ac = ozBuyuAc; ozBuyuAc = function (ad) {
  const r = _ac.apply(this, arguments), c = tpBaglam(), s = c && hesapla(c.ch), b = BUYU_BUL[ad], k = s && o24Kay(s, 'buyuPuani'), ic = document.querySelector('#modal-icerik .oz-secenek');
  if (!s || !b || !(b.seviye > 0) || !k || !ic || !S2_PSI(s).includes(ad) || document.getElementById('modal').hidden) return r;
  const el = document.createElement('button'); el.type = 'button'; el.className = 'dugme'; el.textContent = `🧠 Psionik Efsun: ${b.seviye} puan (${ykKalan(c, k)} var)`; el.disabled = ykKalan(c, k) < b.seviye;
  el.addEventListener('click', () => { document.getElementById('modal').hidden = true; buyuHakla(ad, b.seviye, () => { ykHarca(c, k, b.seviye); c.kaydet(); c.yenile(); ozPanel(); }); }); ic.appendChild(el); return r;
}; }
/* zarlar: Aşırı Yükleme / Şeytani Dinçlik en yüksek, Güçlü Büyü en düşükleri yeniden atar */
{ const _if = ozIfade; ozIfade = function (ifade, kritik) {
  const r = _if.apply(this, arguments); if (!r || !(OZ._s2Max || OZ._s2G > 0 || OZ._s2Bom)) return r; const m = /^(\d+)d(\d+)\[([\d,]+)\](.*)$/.exec(r.detay); if (!m) return r;
  const y = +m[2], Z = m[3].split(',').map(Number), t0 = Z.reduce((a, b) => a + b, 0); let not = '';
  if (OZ._s2Max) Z.fill(y);
  else if (OZ._s2G > 0) { const S = Z.map((z, i) => [z, i]).filter(x => x[0] <= y / 2).sort((a, b) => a[0] - b[0]).slice(0, OZ._s2G); S.forEach(([z, i]) => { Z[i] = ozZar(y); not += ` ${z}→${Z[i]}`; }); OZ._s2G -= S.length; }
  let bom = 0; if (OZ._s2Bom && Z.includes(y)) { bom = ozZar(y); OZ._s2Bom = 0; const c = tpBaglam(); if (c) yanTurHak(c, 'bombard'); } // Büyü Bombardımanı
  return Object.assign({}, r, { toplam: r.toplam + Z.reduce((a, b) => a + b, 0) - t0 + bom, detay: `${m[1]}d${y}[${Z.join(',')}]${m[4]}${bom ? ` + Büyü Bombardımanı d${y}[${bom}]` : ''}${not ? ` (Güçlü Büyü:${not})` : OZ._s2Max ? ' (en yüksek)' : ''}` });
}; }
const S2_TUR = ['asit', 'soğuk', 'ateş', 'yıldırım', 'zehir', 'gök gürültüsü'], S2_TUR_RE = /asit|soğuk|ateş|yıldırım|şimşek|zehir|gök gürültüsü/;
{ const _hh = ozHasarHesapla; ozHasarHesapla = function (c, ifade, sald, finesse, kritik, gid) {
  const A = OZ.s2A || {}, ad = tpBuyuAdBul(OZ._hasarAd || (OZ.gecmis.find(x => x.gid === gid) || {}).ad || ''), bu = !!ad && !/^(melee|ranged)$/.test(sald || ''); if (!bu) return _hh.apply(this, arguments);
  const a = [...arguments], aktif = A.ad === ad; if (aktif && A.tur && a[1]) a[1] = String(a[1]).replace(S2_TUR_RE, A.tur);
  const g0 = OZ._s2G, m0 = OZ._s2Max; { const s = hesapla(c.ch); OZ._s2Bom = !s.k24 && s2Alt(s, 'sorcerer', 'wildmagic', 18) && yanTurVar(c, 'bombard') ? 1 : 0; } if (aktif && A.max) OZ._s2Max = true; if (OZ.s2M.guclu) { OZ._s2G = OZ.s2M.guclu; OZ.s2M.guclu = 0; }
  try { return _hh.apply(this, a); } finally { OZ._s2G = g0; OZ._s2Max = m0; OZ._s2Bom = 0; }
}; }
/* Elemental Yakınlık ve Güçlendirilmiş Yıkım çok ışınlı büyüde yalnız bir hasar zarına eklenir */
{ const _he = tpBuyuHasarEk; tpBuyuHasarEk = function (c, s, ad) {
  const L = _he.apply(this, arguments), A = OZ.s2A || {}; if (A.ad !== ad || !/\(ışın \d/.test(OZ._hasarAd || '')) return L; A.ek = A.ek || {};
  return L.filter(x => { if (!/Elemental Yakınlık|Güçlendirilmiş Yıkım/.test(x.ad)) return true; if (A.ek[x.ad]) return false; A.ek[x.ad] = 1; return true; });
}; }
/* İlahi / İlkel Vuruş (ve 5.5 Can İçici) turda bir kez; Can İçici: can zarıyla iyileşme; Gizemli Darbe: Yerde */
{ const _ea = ozEkAt; ozEkAt = function (el) {
  const c = tpBaglam(), ek = el && el.dataset ? el.dataset.ozEk : ''; if (!c) return _ea.apply(this, arguments); const s = hesapla(c.ch), bir = ek === 'ilahi' || (ek === 'can' && s.k24);
  if (bir && !yanTurVar(c, ek)) { alert('Bu ek hasar turda bir kez; bu tur kullanıldı.'); return; }
  const once = OZ.gecmis[0], r = _ea.apply(this, arguments), g = OZ.gecmis[0]; if (g === once) return r; if (bir) yanTurHak(c, ek);
  if (ek === 'can' && s.k24) yanDugme(g, [{ yazi: '💚 Can zarı harca, iyileş', not: `1d${o24CanZar(s)} + DAY`, is: c2 => {
    const o = c2.ch.oyun = c2.ch.oyun || {}, kl = o.canZari === '' || o.canZari == null ? s.toplamSeviye : +o.canZari; if (kl < 1) { alert('Can zarın kalmadı.'); return false; } o.canZari = kl - 1;
    const z = ozIfade(`1d${o24CanZar(s)}${o24Mod(s.mod.CON)}`), n = Math.max(1, z.toplam); ykBitir(c2, { ad: '💚 Can İçici', toplam: '+' + n, detay: esc(`${z.detay} · ${s2Iyi(c2, s2Ben(c2), n)} · kalan can zarı ${o.canZari}`) }); } }]);
  if (ek === 'ek24' && el.dataset.ozSv === 'gizemlidarbe') { const src = OZ.gecmis.find(x => x.gid === el.dataset.ozG), H = (src && src.isabetSonuc ? src.isabetSonuc.filter(x => x.vurdu).map(x => x.ad) : g.hedef || []); if (H.length) yanDugme(g, [{ yazi: '⬇ Yere düşür', not: 'Hedef Devasa ya da daha küçükse', is: () => { ozEkle({ ad: `⬇ Gizemli Darbe → ${H.join(', ')}`, toplam: '⬇', hedef: H, durumVer: ['Yerde'], detay: 'Kurtarma yok.' }); } }]); }
  return r;
}; }
/* yıldırım hasarı: Gök Gürültüsü Vuruşu (fırtına 6) */
{ const _oh = ozHasarAt; ozHasarAt = function (gid) {
  const b = OZ.bekleyen[gid], c = tpBaglam(), r = _oh.apply(this, arguments); if (!b || !c || !/yıldırım|şimşek/.test(b.hasar || '')) return r; const s = hesapla(c.ch), H = (b.hedef || []).slice(), g = OZ.gecmis.find(x => x.gid === gid) || OZ.gecmis[0];
  if (H.length && g && s2Alt(s, 'cleric', 'tempest', 6)) yanDugme(g, [{ yazi: '💨 Gök Gürültüsü Vuruşu: 10 ft it', not: 'Büyük ya da daha küçük hedef, istersen', is: () => { yanItGonder(H, 10, 'Gök Gürültüsü Vuruşu'); ozEkle({ ad: `💨 Gök Gürültüsü Vuruşu → ${H.join(', ')}`, toplam: '10 ft', detay: 'Büyük ya da daha küçükse 10 ft uzağa itilir.' }); } }]); return r;
}; }

/* ======================= isabet ve ıskadan sonra ======================= */
YAN_ISABET.push((c, s, R) => {
  const D = [], buyu = tpBuyuAdBul(R.ad), o = c.ch.oyun || {}, buyuS = R.sald === 'buyu' || (!!buyu && !R.a);
  if (R.vur.length && /Eldritch Blast/.test(R.ad) && s2Cagri(s, 'repelling')) D.push({ yazi: '💨 İten Patlama: 10 ft it', not: s.k24 ? 'Büyük ya da daha küçük hedef' : 'Her ışın ayrı iter', is: () => { yanItGonder(R.vur, 10, 'İten Patlama'); ozEkle({ ad: `💨 İten Patlama → ${R.vur.join(', ')}`, toplam: '10 ft', detay: 'Senden 10 ft uzağa itilir.' }); } });
  /* Savaş İlhamı: zar silah hasarına */
  const si = tpSavasIlham(c); if (R.vur.length && si && !buyuS) D.push({ yazi: `🎵 Savaş İlhamı: hasara ${si.zar}`, is: c2 => {
    const O = c2.ch.oyun || {}; if (!(O.etkiler || []).some(e => e.id === si.id)) return true; O.etkiler = O.etkiler.filter(e => e.id !== si.id); const z = ozIfade(/^d/.test(si.zar) ? '1' + si.zar : si.zar);
    ozEkle({ ad: `🎵 Savaş İlhamı → ${R.vur.join(', ')}`, toplam: z.toplam, hasar: z.toplam, hedef: R.vur.slice(), kaynak: R.gid, gid: 's2i' + Date.now().toString(36), detay: esc(`${z.detay} ${R.tur || 'silah türünde'} hasar`) }); c2.yenile(); } });
  if (R.vur.length && o.s2Kul && o.kons === 'Hex' && /Göz Işını|Psişik Çarpma|Pençe \(Balçık\)/.test(R.ad) && yanTurVar(c, 'kul')) D.push({ yazi: '🧠 Kul Yaratma: +1d6 psişik', not: 'Turda ilk isabet; hedef Hex\'inin altındaysa', is: c2 => { yanTurHak(c2, 'kul'); const z = ozIfade('1d6'); ozEkle({ ad: `🧠 Kul Yaratma → ${R.vur.join(', ')}`, toplam: z.toplam, hasar: z.toplam, hedef: R.vur.slice(), kaynak: R.gid, gid: 's2k' + Date.now().toString(36), detay: esc(z.detay + ' psişik hasar') }); } });
  if (!R.vur.length && R.iska.length) {
    const son = OZ.gecmis.find(x => x.gid === R.gid && x.saldiri);
    /* Rehber Vuruş 5.5: ıskaladıktan sonra */
    const ka = o24Kay(s, 'kanal'); if (s.k24 && s2Alt(s, 'cleric', 'war', 3) && ka && ykKalan(c, ka) > 0 && R.g.saldiri.nat !== 1) D.push({ yazi: '🎯 Rehber Vuruş (+10)', not: '1 İlahi Kanal hakkı', is: c2 => (ykHarca(c2, ka) ? s2AtakEkle(c2, 10, '🎯 Rehber Vuruş', '+10', son) : false) });
    /* Arayan Büyü */
    const p = o24Kay(s, 'buyuPuani'); if (s.k24 && buyuS && p && s.secim('metabuyu', 'arayan') && ykKalan(c, p) >= 1) D.push({ yazi: '✨ Arayan Büyü (1 puan): yeniden at', is: c2 => {
      if (!ykHarca(c2, p)) return false; const sus = OZ._ekoSus, h = OZ.hedefler, el = document.createElement('span'), bl = yanBlok(s, buyu) || {}; Object.assign(el.dataset, { r: String(bl.atak || (s.buyu || {}).atak || 0), rAd: R.ad + ' (Arayan)', rTur: 'saldiri', rSald: R.sald || 'buyu' }); if (R.b.hasar) el.dataset.rHasar = R.b.hasar;
      OZ.hedefler = R.iska.slice(); OZ._ekoSus = true; try { ozAt(el); } finally { OZ.hedefler = h; OZ._ekoSus = sus; } c2.kaydet(); } });
    if (s.k24 && s2Alt(s, 'bard', 'lore', 14)) { const r = o24Kay(s, 'ilham'); if (r && ykKalan(c, r) > 0) D.push({ yazi: '🎲 Eşsiz Beceri: ilham zarı ekle', not: 'Yine ıskalarsan hak harcanmaz', is: c2 => { ykHarca(c2, r); const z = ozIfade(s2IlhamZar(s)); OZ._s2Essiz = R.gid; return s2AtakEkle(c2, z.toplam, '🎲 Eşsiz Beceri', z.detay, son); } }); }
  }
  /* Eşsiz Beceri yetmediyse hak geri */
  if (OZ._s2Essiz === R.gid) { OZ._s2Essiz = ''; const r = o24Kay(s, 'ilham'); if (!R.vur.length && r) { o24Ver(c, r, 1); R.g.detay += '<br><small>🎲 Eşsiz Beceri yetmedi: ilham hakkın duruyor</small>'; } }
  return D;
});
/* Savaş Tanrısı (+10): sıradaki saldırıya, bir kez */
{ const _te = tpD20Ek; tpD20Ek = function (tur) {
  const r = _te.apply(this, arguments); if (tur !== 'saldiri') return r; const c = tpBaglam(), o = c && c.ch.oyun, e = o && (o.etkiler || []).find(z => z && z.etki && z.ad === 'Savaş Tanrısı'); if (!e) return r;
  o.etkiler = o.etkiler.filter(z => z !== e); c.kaydet(); return { toplam: (r ? r.toplam : 0) + 10, detay: (r ? r.detay : '') + ' +10 Savaş Tanrısı' };
}; }

/* ======================= d20: Kehanet zarı, Düzen Transı, Ejder biçimi, konsantrasyon ======================= */
{ const _te = tpD20Ek; tpD20Ek = function (tur) {
  const r = _te.apply(this, arguments), c = tpBaglam(), o = c && c.ch.oyun, L = o && (tur === 'saldiri' || tur === 'kontrol') ? (o.etkiler || []).filter(z => z && z.etki && /^Şans [+−]1d4$/.test(z.ad)) : []; if (!L.length) return r;
  o.etkiler = o.etkiler.filter(z => !L.includes(z)); c.kaydet(); return L.reduce((t, e) => { const z = ozZar(4), a = e.ad.includes('−'); return { toplam: t.toplam + (a ? -z : z), detay: `${t.detay} ${a ? '−' : '+'}🎲Şans 1d4[${z}]` }; }, { toplam: r ? r.toplam : 0, detay: r ? r.detay : '' });
}; }
{ const _d = ozD20; ozD20 = function (bonus, mod, tur) {
  const c = tpBaglam(), dg = c && tur && etkiVar(c.ch, 'Denge'); let d; if (dg) { etkiSil(c.ch, 'Denge'); d = _d.call(this, bonus, 'normal', tur); d.detay += ' · Denge'; } else d = _d.apply(this, arguments); if (!c) return d; const T = c.ch;
  if (OZ.s2Keh != null && tur) { const n = OZ.s2Keh; OZ.s2Keh = null; d.toplam += n - d.nat; d.detay += ` · 🔮 Kehanet: d20 yerine ${n}`; d.nat = n; }
  if (d.nat < 10 && tur && etkiVar(T, 'Düzen Transı')) { d.toplam += 10 - d.nat; d.detay += ` · Düzen Transı: ${d.nat} yerine 10`; d.nat = 10; }
  if (d.nat < 10 && OZ._s2Kons && (etkiVar(T, 'Yıldızlı Biçim') || {}).n === 3) { d.toplam += 10 - d.nat; d.detay += ` · Ejder biçimi: ${d.nat} yerine 10`; d.nat = 10; }
  return d;
}; }
{ const _as = krAltSinir; krAltSinir = function (ch, s, B, d) { const e = B && B.tur === 'kontrol' && (B.y === 'INT' || B.y === 'WIS') && d.nat < 10 && etkiVar(ch, 'Yıldızlı Biçim'); if (e && e.n === 3 && !/yerine 10/.test(d.detay)) { d.toplam += 10 - d.nat; d.detay += ` · Ejder biçimi: ${d.nat} yerine 10`; } return _as.call(this, ch, s, B, d); }; }
/* konsantrasyon avantajı: Efsunlu Zihin, Uzatılmış Büyü (5.5) */
function s2KonsAv(ch, s) { const o = ch.oyun || {}; return s2Cagri(s, 'eldritchmind') ? 'Efsunlu Zihin' : s.k24 && o.s2Uzat && o.s2Uzat === o.kons ? 'Uzatılmış Büyü' : ''; }
const s2KonsCo = (s, buyu) => s2Alt(s, 'wizard', 'conjuration', 10) && !s.k24 && (BUYU_BUL[buyu] || {}).okul === 'Co'; // Odaklı Çağırma
const s2KonsSar = f => function () { const k = OZ._s2Kons; OZ._s2Kons = 1; try { return f.apply(this, arguments); } finally { OZ._s2Kons = k; } };
tpKonsAt = s2KonsSar(tpKonsAt); tpKonsKartHTML = s2KonsSar(tpKonsKartHTML);
{ const _oz = ozAt, kon = s2KonsSar(ozAt); ozAt = function (el) { return (el && el.dataset && el.dataset.rKons !== undefined ? kon : _oz).apply(this, arguments); }; }
{ const _kh = ozKonsHasar; ozKonsHasar = function (ch, s, hasar) { const o = ch.oyun || {}; if (o.kons && (o.hp ?? s.hp) > 0 && s2KonsCo(s, o.kons)) return; return _kh.apply(this, arguments); }; }
if (!KR_DM) { const _om = esOyuncuMesaj; esOyuncuMesaj = function (m) { const r = _om.apply(this, arguments); if (m && m.t === 'ch' && TP.kartlar.some(k => k.tur === 'kons' && !k.bitti)) { const c = tpBaglam(), s = c && hesapla(c.ch); if (s && TP.kartlar.some(k => k.tur === 'kons' && !k.bitti && s2KonsCo(s, k.v.buyu))) { TP.kartlar = TP.kartlar.filter(k => !(k.tur === 'kons' && !k.bitti && s2KonsCo(s, k.v.buyu))); tpCiz(); } } return r; }; }
{ const _de = durumEtkisi; durumEtkisi = function (dz, tur, yet) {
  const r = _de.apply(this, arguments), c = dz && dz.ch; if (!c || !r) return r;
  if (tur === 'kurtarma' && yet === 'CON' && OZ._s2Kons) { const n = s2KonsAv(c, hesapla(c)); if (n) r.av.push(n); }
  if (tur === 'kontrol' && etkiVar(c, 'Hilekârın Kutsaması')) { const A = OZ._zirhAt && OZ._zirhAt.tur === tur ? OZ._zirhAt : null; if ((BECERILER[yet] ? yet : krBec(tur, '', A ? A.ad : '').k) === 'stealth') r.av.push('Hilekârın Kutsaması'); }
  return r;
}; }
{ const _ia = krIrkAv; krIrkAv = function (ch, s, v) { const n = _ia.apply(this, arguments); return n || ([...(v.durumlar || []), ...(v.tekrarD || [])].some(d => d === 'Büyülenmiş' || d === 'Korkmuş') && etkiVar(ch, 'Karşı Ezgi') ? 'Karşı Ezgi' : ''); }; }
/* Counterspell kontrolüne: Her İşin Ustası (yarım UB) ya da Gelişmiş Koruma (UB). tepki.js çağırır */
function s2KarsiEk(s) { return s2Alt(s, 'wizard', 'abjuration', 10) ? s.pb : TP_SV(s, 'bard') >= 2 ? s.yarimPB || Math.floor(s.pb / 2) : 0; }

/* ======================= kurtarmadan sonra: Karanlığın Şansı, Karşı Tılsım ======================= */
{ const _ks = tpKurtarSecenekler; tpKurtarSecenekler = function (c, K) {
  const L = _ks.apply(this, arguments); if (K.basari || K.kullanildi) return L; const s = hesapla(c.ch), r = o24Kay(s, 'iblisSans');
  if (r && !K.s2Sans && ykKalan(c, r) > 0) L.push(['s2sans', `😈 Karanlığın Şansı (${ykKalan(c, r)}): +1d10`]);
  if (s.k24 && TP_SV(s, 'bard') >= 7 && !(ekoAl(c).t > 0)) { let d = []; try { d = (ozBuyuEtki(K.buyu) || {}).durumlar || []; } catch (e) { /* büyü değil */ } if (d.includes('Büyülenmiş') || d.includes('Korkmuş') || /korku|büyüle/i.test(K.buyu)) L.push(['s2tilsim', '🎶 Karşı Tılsım (tepki): avantajla yeniden at']); }
  return L;
}; }
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-kyr]'); if (!b) return; const [id, a] = b.dataset.kyr.split('|'); if (a !== 's2sans' && a !== 's2tilsim') return; const K = OZ.kurtar[id], c = tpBaglam(); if (!K || !c || K.kullanildi) return;
  const s = hesapla(c.ch); let top, detay, neden;
  if (a === 's2sans') { const r = o24Kay(s, 'iblisSans'); if (!r || !ykHarca(c, r)) return; const z = ozIfade('1d10'); K.s2Sans = 1; top = K.toplam + z.toplam; detay = `😈 Karanlığın Şansı ${z.detay}: ${K.toplam} + ${z.toplam} = ${top}`; neden = '😈 Karanlığın Şansı'; }
  else { if (!ekoIzin(c, 't', 'Karşı Tılsım')) return; ekoHarca(c, 't', 'Karşı Tılsım'); const x = ozZar(20), y = ozZar(20); top = Math.max(x, y) + K.bonus; detay = `🎶 Karşı Tılsım (avantaj): d20[${x},${y}] ${isaret(K.bonus)} = ${top}`; neden = '🎶 Karşı Tılsım'; K.kullanildi = true; }
  K.toplam = top; K.basari = top >= K.kz; K.detay = detay; c.kaydet(); c.yenile(); if (s2Acik()) esGonder(ES.conn, { t: 'kurtarYeniden', id, toplam: top, detay, neden }); tpKurtarYaz(K);
});

/* ======================= sınıf düğmeleri (iki kural) ======================= */
/* alanlar eylem24 ile aynı; ozel: c => … işi kendisi yapar */
function s2Eylem(c, s) {
  const L = [], o = c.ch.oyun || {}, E = ekoAl(c), sv = k => TP_SV(s, k), ekle = (grup, x) => L.push(Object.assign({ grup, not: '' }, x)), k24 = s.k24, G = { b: '🎵 Ozan', c: '🙏 Rahip', d: '🌿 Druid', s: '✨ Efsuncu', k: '😈 Cadıbaz', w: '📘 Büyücü' };
  const kapat = (ad, y) => ({ ad: y, not: 'Bitirmek için bas', aktif: true, ozel: c2 => { etkiSil(c2.ch, ad); c2.kaydet(); c2.yenile(); ozPanel(); } });
  /* --- ozan */
  if (sv('bard') >= 5 && k24) ekle(G.b, { id: 'pinar', ad: '🎵 Yuva → ilham hakkı', not: 'Eylem istemez: bir büyü yuvası harca, 1 ilham hakkı kazan', ozel: c2 => {
    const r = o24Kay(s, 'ilham'); if (!r || ykKalan(c2, r) >= r.max) { alert('İlham hakların dolu.'); return; } const y = tpBosYuvalar(c2, s, 1).filter(x => !/ark/.test(x.yol)).sort((a, b) => a.seviye - b.seviye)[0]; if (!y) { alert('Boş yuva yok.'); return; }
    yolAyarla(c2.ch, y.yol, y.kul + 1); o24Ver(c2, r, 1); ykBitir(c2, { ad: '🎵 İlham Pınarı', toplam: '+1', detay: esc(`${y.ad} harcandı · ilham ${ykKalan(c2, r)}/${r.max}`) }); } });
  if (sv('bard') >= 6 && !k24) ekle(G.b, { id: 'ezgi', ad: '🎶 Karşı Ezgi', eko: 'e', not: 'Sıradaki turunun sonuna dek sen ve 30 ft içindeki dostlar Büyülenme ve Korkma kurtarmalarında avantajlı', ozel: c2 => tpKisiSec({ baslik: '🎶 Karşı Ezgi kimlere?', aciklama: '30 ft içinde seni duyanlar', benDahil: true, coklu: true, max: 12 }, sec => {
    if (!s2EkoAl(c2, 'e', 'Karşı Ezgi')) return; if (!yanVer(c2, sec, 'Karşı Ezgi') && sec.includes(s2Ben(c2))) etkiKendim(c2, 'Karşı Ezgi'); ykBitir(c2, { ad: `🎶 Karşı Ezgi → ${sec.join(', ')}`, toplam: '🎶', detay: 'Büyülenme ve Korkma kurtarmaları avantajlı.' }); }) });
  if (!k24 && s2Alt(s, 'bard', 'lore', 14)) ekle(G.b, { id: 'essiz14', ad: '🎲 Eşsiz Beceri', kay: 'ilham', zar: s2IlhamZar(s), not: 'Kendi yetenek kontrolüne ekle (sonuç açıklanmadan)' });
  if (s2Alt(s, 'bard', 'lore', 3)) ekle(G.b, { id: 'kesiciKontrol', ad: '🗣 Kesici Sözler: kontrole', eko: 't', kay: 'ilham', zar: s2IlhamZar(s), not: '60 ft içindeki yaratığın yetenek kontrolünden düş (saldırı ve hasar için kart kendiliğinden çıkar)' });
  if (s2Alt(s, 'bard', 'valor', 14)) ekle(G.b, { id: 'savasBuyuV', ad: `⚔ Savaş Büyüsü${E.buyuYapti ? ' (hazır)' : ''}`, aktif: !!E.buyuYapti, not: 'Eylemle büyü yaptığın turda bonus eylemle bir silah saldırısı', ozel: c2 => { if (!ekoAl(c2).buyuYapti && !confirm('Bu tur büyü yapılmış görünmüyor. Yine de bonus saldırı yapılsın mı?')) return; tpBonusSaldiri(c2, '⚔ Savaş Büyüsü', false); } });
  if (k24 && s2Alt(s, 'bard', 'dance', 14)) ekle(G.b, { id: 'onder', ad: '💃 Önder Kaçınış: paylaş', not: '5 ft yanında aynı ÇEV kurtarmasını atacaklar da yarı hasar yerine hiç / yarı alır', ozel: c2 => tpKisiSec({ baslik: '💃 Önder Kaçınış kimlerle?', aciklama: '5 ft yanındakiler; sıradaki turunun başına dek.', coklu: true, max: 8 }, sec => { yanVer(c2, sec, 'Önder Kaçınış'); ykBitir(c2, { ad: `💃 Önder Kaçınış → ${sec.join(', ')}`, toplam: '✓', detay: 'ÇEV kurtarmasında senin gibi kaçınırlar.' }); }) });
  /* --- rahip */
  if (s2Alt(s, 'cleric', 'trickery', k24 ? 3 : 1)) ekle(G.c, { id: 'hilekar', ad: '👣 Gizlilik kutsaması', eko: 'e', not: k24 ? 'Sen ya da 30 ft içindeki biri uzun dinlenmeye dek Gizlilikte avantajlı' : 'Dokunduğun başka biri 1 saat Gizlilikte avantajlı', ozel: c2 => tpKisiSec({ baslik: '👣 Gizlilik kutsaması kime?', benDahil: !!k24 }, sec => { if (!s2EkoAl(c2, 'e', 'Hilekârın Kutsaması')) return; if (sec[0] === s2Ben(c2)) etkiKendim(c2, 'Hilekârın Kutsaması'); else yanVer(c2, sec, 'Hilekârın Kutsaması'); ykBitir(c2, { ad: `👣 Hilekârın Kutsaması → ${sec[0]}`, toplam: '✓', detay: 'Gizlilik kontrolleri avantajlı.' }); }) });
  if (etkiVar(c.ch, 'İkizini Çağır')) ekle(G.c, { id: 'ikizav', ad: '🎭 İkiz: avantajla saldır', not: 'Sen ve kopyan hedefin 5 ft yanındaysanız: sıradaki saldırı avantajlı', ozel: () => { OZ.mod = 'avantaj'; ozPanel(); } });
  if (!k24 && s2Alt(s, 'cleric', 'light', 17)) { const v = etkiVar(c.ch, 'Işık Halesi'); ekle(G.c, Object.assign({ id: 'hale' }, v ? kapat('Işık Halesi', '☀ Işık Halesi · bitir') : { ad: '☀ Işık Halesi', eko: 'e', etki: 'Işık Halesi', not: '1 dk: 60 ft parlak ışık; içindeki düşmanlar ateş ve ışıltı büyülerine karşı dezavantajlı' })); }
  if (k24 && sv('cleric') >= 14 && s.secim('kutsalVurus', 'guclu')) ekle(G.c, { id: 'gucluGecici', ad: `💛 Güçlü Büyü: ${2 * Math.max(1, s.mod.WIS)} geçici CP`, not: 'Rahip cantripiyle hasar verince: sen ya da 60 ft içindeki biri', ozel: c2 => tpKisiSec({ baslik: '💛 Geçici CP kime?', benDahil: true }, sec => { const n = 2 * Math.max(1, s.mod.WIS); s2Gecici(c2, sec[0], n, 'Güçlü Büyü'); ykBitir(c2, { ad: `💛 Güçlü Büyü → ${sec[0]}`, toplam: n, detay: 'geçici CP' }); }) });
  /* --- druid */
  if (!k24 && s2Alt(s, 'druid', 'moon', 14)) ekle(G.d, { id: 'binbicim', ad: '🎭 Bin Biçim (Alter Self)', buyu: 'Alter Self', not: 'Yuvasız, istediğin kadar' });
  if (etkiVar(c.ch, 'Yıldızlı Biçim') && k24 && sv('druid') >= 10) ekle(G.d, { id: 'yildizdegis', ad: '✨ Takımyıldızı değiştir', not: 'Tur başında, eylem istemez', ozel: c2 => s2Yildiz(n => { const e = etkiVar(c2.ch, 'Yıldızlı Biçim'); if (e) e.n = n; c2.kaydet(); c2.yenile(); ozPanel(); }) });
  if (k24 && s2Alt(s, 'druid', 'sea', 14)) ekle(G.d, { id: 'okyanus', ad: '🌊 Okyanusun Armağanı', eko: 'b', kay: 'vahsi', not: 'Denizin Gazabı\'nı 60 ft içindeki bir gönüllüde aç (KZ ve zarlar senin); iki hak harcarsan sende de açılır', ozel: c2 => tpKisiSec({ baslik: '🌊 Denizin Gazabı kimde açılsın?' }, sec => { const r = o24Kay(s, 'vahsi'); if (ykKalan(c2, r) < 1 || !s2EkoAl(c2, 'b', 'Okyanusun Armağanı')) return; ykHarca(c2, r); yanVer(c2, sec, 'Denizin Gazabı'); ykBitir(c2, { ad: `🌊 Okyanusun Armağanı → ${sec[0]}`, toplam: '🌊', detay: 'Denizin Gazabı 10 dk onda sürer.' }); }) });
  /* --- efsuncu */
  const pu = o24Kay(s, 'buyuPuani');
  if (pu) {
    ekle(G.s, { id: 'yuvaYap', ad: '✨ Puan → yuva', eko: 'b', not: 'Bonus eylem: 1. sv 2, 2. sv 3, 3. sv 5, 4. sv 6, 5. sv 7 puan', ozel: s2YuvaYap });
    ekle(G.s, { id: 'yuvaBoz', ad: '✨ Yuva → puan', eko: k24 ? '' : 'b', not: `${k24 ? 'Eylem istemez' : 'Bonus eylem'}: yuvanın seviyesi kadar puan`, ozel: s2YuvaBoz });
  }
  if (!k24 && s2Alt(s, 'sorcerer', 'draconic', 6) && s.ejderAtasi) ekle(G.s, { id: 'ejderdirenc', ad: `🐲 ${String(s.ejderAtasi.hasar)} direnci (1 puan)`, kay: 'buyuPuani', etki: 'Ejder Direnci', not: 'Bu türden hasar veren büyü yapınca: 1 saat direnç' });
  if (!k24 && s2Alt(s, 'sorcerer', 'draconic', 14)) ekle(G.s, Object.assign({ id: 'kanat14' }, etkiVar(c.ch, 'Açık Kanatlar') ? kapat('Açık Kanatlar', '🪽 Kanatlar açık · kapat') : { ad: '🪽 Ejder Kanatları', eko: 'b', etki: 'Açık Kanatlar', not: 'Yürüme hızın kadar uçma; sen kapatana dek (zırh engel olabilir)' }));
  if (k24 && s2Alt(s, 'sorcerer', 'aberrant', 14)) ekle(G.s, { id: 'beden', ad: '🧠 Bedenin Açılması', eko: 'b', not: '10 dk, etki başına 1 puan', ozel: s2Beden });
  /* --- cadıbaz */
  if (!k24 && s2Cagri(s, 'oneshadows')) ekle(G.k, { id: 'golge', ad: '🌑 Gölgelerle Bir', eko: 'e', gorunmez: { biter: 'saldiri' }, not: 'Loş ışıkta ya da karanlıkta: hareket, eylem ya da tepkiye dek Görünmez' });
  if (k24 && s2Cagri(s, 'oneshadows')) ekle(G.k, { id: 'golge24', ad: '🌑 Gölgelerle Bir', buyu: 'Invisibility', not: 'Loş ışıkta ya da karanlıkta: kendine yuvasız Invisibility' });
  if (s2Alt(s, 'warlock', 'fiend', 10)) ekle(G.k, { id: 'iblisdirenc', ad: `😈 Direnç: ${o.s2Iblis || 'seç'}`, aktif: !!o.s2Iblis, not: `Kısa ya da uzun dinlenmede seçilir${k24 ? ' (güç dışında)' : '; büyülü ya da gümüş silah bu direnci aşar'}`, ozel: c2 => s2Sec('😈 İblis Dayanıklılığı', 'Hangi hasar türüne direnç?', S2_HT.filter(t => !k24 || t !== 'güç').map(t => [t, t]), t => { (c2.ch.oyun = c2.ch.oyun || {}).s2Iblis = t; c2.kaydet(); c2.yenile(); ozPanel(); }) });
  if (!k24 && s2Alt(s, 'warlock', 'greatoldone', 14)) ekle(G.k, { id: 'kole', ad: '🧠 Köle Yarat', eko: 'e', hedef: true, durumVer: ['Büyülenmiş'], not: 'Etkisiz bir insansıya dokun: kurtarma yok; Remove Curse ya da yeni köleye dek Büyülenmiş' });
  if (k24 && s2Alt(s, 'warlock', 'celestial', 10)) ekle(G.k, { id: 'gokselver', ad: '💛 Göksel Dayanıklılık: dostlara', not: 'Dinlenince ya da Büyülü Kurnazlıktan sonra: en çok 5 kişi (sana kendiliğinden eklenir)', ozel: c2 => tpKisiSec({ baslik: '💛 Göksel Dayanıklılık kimlere?', coklu: true, max: 5 }, sec => { const n = Math.floor(sv('warlock') / 2) + s.mod.CHA; sec.forEach(a => s2Gecici(c2, a, n, 'Göksel Dayanıklılık')); ykBitir(c2, { ad: `💛 Göksel Dayanıklılık → ${sec.join(', ')}`, toplam: n, detay: 'geçici CP' }); }) });
  if (k24 && s2Cagri(s, 'protectors')) ekle(G.k, { id: 'kitapad', ad: `📖 Koruyucuların Armağanı${o.s2KitapKul ? ' (kullanıldı)' : (o.s2Kitap || []).length ? ': ' + o.s2Kitap.join(', ') : ''}`, aktif: !!(o.s2Kitap || []).length && !o.s2KitapKul, not: 'Kitabına adı yazılı biri 0 CP yerine 1 CP\'de kalır (kendiliğinden; uzun dinlenmede bir kez). Adları seçmek için bas', ozel: c2 => tpKisiSec({ baslik: '📖 Kitaba kimlerin adı yazılı?', aciklama: '', benDahil: true, coklu: true, max: Math.max(1, s.mod.CHA), secili: o.s2Kitap || [] }, sec => { (c2.ch.oyun = c2.ch.oyun || {}).s2Kitap = sec.slice(0, 10); c2.kaydet(); c2.yenile(); ozPanel(); }) });
  if (k24 && s2Cagri(s, 'investment')) { const y = (c.ch.yoldaslar || []).find(z => z && z.tur === 'familiar' && z.s2Son > 0); if (y) ekle(G.k, { id: 'yardimcidirenc', ad: `🛡 ${y.ad || y.yad}: son ${y.s2Son} hasarı yarıla`, eko: 't', not: 'Zincir Efendisi: yardımcın hasar alınca direnç kazandırırsın', ozel: c2 => { const z = (c2.ch.yoldaslar || []).find(q => q && q.tur === 'familiar' && q.s2Son > 0); if (!z || !s2EkoAl(c2, 't', 'Zincir Efendisi')) return; const g = z.s2Son - Math.floor(z.s2Son / 2); z.hp = (+z.hp || 0) + g; delete z.s2Son; ykBitir(c2, { ad: `🛡 Zincir Efendisi → ${z.ad || z.yad}`, toplam: '+' + g, detay: esc(`hasar yarıya indi · CP ${z.hp}`) }); } }); }
  if (k24 && s2Alt(s, 'warlock', 'greatoldone', 14)) ekle(G.k, { id: 'kul', ad: '🧠 Kul Yaratma', aktif: !!OZ.s2M.kul, not: `Sıradaki Summon Aberration konsantrasyon istemez, 1 dk sürer; yaratık ${TP_SV(s, 'warlock') + s.mod.CHA} geçici CP alır`, ozel: () => { OZ.s2M.kul = !OZ.s2M.kul; ozPanel(); } });
  /* --- büyücü */
  if (!k24 && s2Alt(s, 'wizard', 'enchantment', 2)) ekle(G.w, { id: 'hipnoz', ad: '🌀 Hipnotik Bakış', eko: 'e', hedef: true, kur: { yet: 'WIS', kz: s2KZ(s, 'INT'), durum: ['Büyülenmiş', 'Etkisiz'] }, not: '5 ft içindeki biri: sıradaki turunun sonuna dek hızı 0, Etkisiz; her tur eylemle sürdür. Hasar alınca ya da sarsılınca biter' });
  if (s2Alt(s, 'wizard', 'evocation', 14)) ekle(G.w, { id: 'asiri', ad: `💥 Aşırı Yükleme${o.s2Asiri ? ` (${o.s2Asiri + 1}. kullanım: yuva sv × ${o.s2Asiri + 1}d12 nekrotik sana)` : ''}`, aktif: !!OZ.s2M.asiri, not: 'Sıradaki 1.–5. seviye büyünün hasarı en yüksek değerden sayılır; tekrar basınca iptal', ozel: () => { OZ.s2M.asiri = !OZ.s2M.asiri; ozPanel(); } });
  if (k24 && s2Alt(s, 'wizard', 'abjuration', 3) && o.kalkan) ekle(G.w, { id: 'kalkanonar', ad: `🛡 Kalkanı onar (${o.kalkan.hp}/${o.kalkan.max})`, eko: 'b', not: 'Bir yuva harca: kalkan yuva seviyesinin iki katı CP kazanır', ozel: c2 => s2YuvaSor(c2, s, '🛡 Kalkanı onar', y => { if (!s2EkoAl(c2, 'b', 'Kalkanı onar')) return; const K = c2.ch.oyun.kalkan, once = K.hp; yolAyarla(c2.ch, y.yol, y.kul + 1); K.hp = Math.min(K.max, K.hp + 2 * y.seviye); ykBitir(c2, { ad: '🛡 Arkana Kalkanı onarıldı', toplam: '+' + (K.hp - once), detay: esc(`${y.ad} harcandı · ${K.hp}/${K.max}`) }); }) });
  if (!k24 && s2Alt(s, 'wizard', 'necromancy', 14)) ekle(G.w, { id: 'hukmet', ad: '💀 Ölümsüze Hükmet', eko: 'e', hedef: true, kur: { yet: 'CHA', kz: s2KZ(s, 'INT') }, not: '60 ft içindeki bir ölümsüz: başaramazsa buyruğuna girer (ZEK 8+ avantajlı atar; ZEK 12+ her saat yeniden dener)' });
  if (!k24 && s2Alt(s, 'wizard', 'transmutation', 6)) { const e = etkiVar(c.ch, 'Dönüşüm Taşı'); if (!o.s2TasYok) ekle(G.w, { id: 'tas', ad: `💎 Dönüşüm Taşı${e ? ': ' + etkiYazi(e) : ''}`, aktif: !!e, not: 'Taşı taşıyana bir yarar; 1.+ seviye dönüşüm büyüsü yapınca değiştirebilirsin', ozel: c2 => s2Sec('💎 Dönüşüm Taşı', 'Taşın yararı', S2_TAS.concat([['Taş bende değil', 0]]), n => { etkiSil(c2.ch, 'Dönüşüm Taşı'); if (n) etkiKendim(c2, 'Dönüşüm Taşı', n); c2.kaydet(); c2.yenile(); ozPanel(); }) }); }
  if (!k24 && s2Alt(s, 'wizard', 'transmutation', 14) && !o.s2TasYok) ekle(G.w, { id: 'ustadon', ad: '💎 Usta Dönüştürücü', eko: 'e', not: 'Taşı harcar (uzun dinlenmede yenisi yapılır): iyileştir, ölü dirilt, gençleştir ya da nesne dönüştür', ozel: s2UstaDon });
  /* öteki hak yenilemeleri kural_sinif1.js'te (S1_YENILE); Cehenneme Fırlat kaynak değil, bayrak tutar */
  if (k24 && o.cehennemKul) ekle('♻ Hak yenile', { id: 'yeni_cehennem', ad: '♻ Cehenneme Fırlat: pakt yuvası', not: 'Eylem istemez: pakt yuvası harcayıp hakkı yenile', ozel: c2 => { const y = tpBosYuvalar(c2, s, 1).find(z => z.yol === 'oyun.pakt'); if (!y) { alert('Boş pakt yuvan yok.'); return; } yolAyarla(c2.ch, y.yol, y.kul + 1); delete c2.ch.oyun.cehennemKul; ykBitir(c2, { ad: '♻ Cehenneme Fırlat: hak yenilendi', toplam: '✓', detay: '' }); } });
  return L;
}
const S2_HT = ['asit', 'ateş', 'delici', 'ezici', 'gök gürültüsü', 'güç', 'ışıltı', 'kesici', 'nekrotik', 'psişik', 'soğuk', 'şimşek', 'zehir'];
const S2_YUVA = { 1: 2, 2: 3, 3: 5, 4: 6, 5: 7 }, S2_YUVA_SV = { 1: 2, 2: 3, 3: 5, 4: 7, 5: 9 };
function s2YuvaSor(c, s, baslik, cb, sinir) {
  const L = tpBosYuvalar(c, s, 1).filter(y => !/ark/.test(y.yol) && y.seviye <= (sinir || 9)); if (!L.length) { alert('Boş yuva yok.'); return; }
  s2Sec(baslik, 'Hangi yuva harcansın?', L.map(y => [`${y.ad} (${y.max - y.kul}/${y.max})`, y]), cb);
}
function s2YuvaYap(c) {
  const s = hesapla(c.ch), r = o24Kay(s, 'buyuPuani'), k = ykKalan(c, r), sv = TP_SV(s, 'sorcerer');
  const L = ozYuvalar(c.ch, s, 1).filter(y => /^oyun\.yuva\.[1-5]$/.test(y.yol) && y.kul > 0 && S2_YUVA[y.seviye] <= k && (!s.k24 || sv >= S2_YUVA_SV[y.seviye]));
  if (!L.length) { alert('Puanının yettiği harcanmış bir yuva yok (1. sv 2, 2. sv 3, 3. sv 5, 4. sv 6, 5. sv 7 puan).'); return; }
  s2Sec('✨ Puan → yuva', `Bonus eylem · ${k} puanın var.`, L.map(y => [`${y.seviye}. seviye yuva: ${S2_YUVA[y.seviye]} puan`, y]), y => { if (!s2EkoAl(c, 'b', 'Yuva yarat')) return; if (!ykHarca(c, r, S2_YUVA[y.seviye])) return; yolAyarla(c.ch, y.yol, y.kul - 1); ykBitir(c, { ad: `✨ ${y.seviye}. seviye yuva yaratıldı`, toplam: '−' + S2_YUVA[y.seviye], detay: esc(`kalan ${ykKalan(c, r)}/${r.max} puan`) }); });
}
function s2YuvaBoz(c) {
  const s = hesapla(c.ch), r = o24Kay(s, 'buyuPuani'); if (ykKalan(c, r) >= r.max) { alert('Puanların dolu.'); return; }
  s2YuvaSor(c, s, '✨ Yuva → puan', y => { if (!s.k24 && !s2EkoAl(c, 'b', 'Yuva → puan')) return; const once = ykKalan(c, r); yolAyarla(c.ch, y.yol, y.kul + 1); o24Ver(c, r, y.seviye); ykBitir(c, { ad: '✨ Yuva puana çevrildi', toplam: '+' + (ykKalan(c, r) - once), detay: esc(`${y.ad} harcandı · ${ykKalan(c, r)}/${r.max} puan`) }); });
}
function s2UstaDon(c) {
  const har = () => { if (!s2EkoAl(c, 'e', 'Usta Dönüştürücü')) return false; etkiSil(c.ch, 'Dönüşüm Taşı'); (c.ch.oyun = c.ch.oyun || {}).s2TasYok = 1; return true; };
  s2Sec('💎 Usta Dönüştürücü', 'Taş yok olur; uzun dinlenmede yeni taş yaparsın.', [['Şifa: CP dolar; lanet, hastalık, zehir kalkar', 1], ['Ölüyü dirilt (Raise Dead, yuvasız)', 2], ['Gençleştir (3d10 yıl)', 3], ['Büyük dönüşüm (5 ft küp nesne, 10 dk)', 4]], n => {
    if (n === 1) return tpKisiSec({ baslik: '💎 Şifa kime?', benDahil: true }, sec => { if (har()) { krIyilestir(c, 'Usta Dönüştürücü', 0, ['Zehirlenmiş'], sec); if (sec[0] === s2Ben(c)) ['Bestow Curse', 'Hex'].forEach(a => etkiSil(c.ch, a)); c.kaydet(); c.yenile(); ozPanel(); } });
    if (n === 2) return buyuHakla('Raise Dead', 5, () => { etkiSil(c.ch, 'Dönüşüm Taşı'); c.ch.oyun.s2TasYok = 1; c.kaydet(); c.yenile(); ozPanel(); }, { tur: 'e' });
    if (!har()) return undefined; const z = n === 3 ? ozIfade('3d10') : null; return ykBitir(c, { ad: n === 3 ? '💎 Usta Dönüştürücü: gençleştirme' : '💎 Usta Dönüştürücü: büyük dönüşüm', toplam: z ? z.toplam : '✓', detay: esc(z ? `${z.detay} yıl gençleşir (en az 13 yaş), ömrü uzamaz` : 'Nesne benzer boyda ve değeri aynı ya da az başka bir nesneye dönüşür.') });
  });
}
function s2Beden(c) {
  const s = hesapla(c.ch), r = o24Kay(s, 'buyuPuani'), e = etkiVar(c.ch, 'Bedenin Açılması'), n0 = e ? e.n : 0, L = [['Uçma (hızın kadar)', 1], ['Yüzme ve su altında nefes', 2], ['60 ft görünmezi görme', 4], ['Dar aralıktan geçme', 8]].filter(x => !(n0 & x[1])); if (!L.length) return;
  if (ykKalan(c, r) < 1) { alert('Büyücülük puanın kalmadı.'); return; }
  s2Sec('🧠 Bedenin Açılması', `10 dk · etki başına 1 puan (${ykKalan(c, r)} var)${n0 ? ' · açık olanlara eklenir' : ''}`, L.concat(ykKalan(c, r) >= L.length && L.length > 1 ? [[`Hepsi (${L.length} puan)`, L.reduce((t, x) => t | x[1], 0)]] : []), n => { const p = [1, 2, 4, 8].filter(b => n & b).length; if (!s2EkoAl(c, 'b', 'Bedenin Açılması') || !ykHarca(c, r, p)) return; etkiSil(c.ch, 'Bedenin Açılması'); etkiKendim(c, 'Bedenin Açılması', n0 | n); ykBitir(c, { ad: '🧠 Bedenin Açılması', toplam: p + ' p', detay: esc(etkiYazi(etkiVar(c.ch, 'Bedenin Açılması'))) }); });
}
const s2Yildiz = cb => s2Sec('✨ Yıldızlı Biçim', 'Hangi takımyıldızı?', [['🏹 Okçu: bonus eylemle ışıltı oku', 1], ['🏆 Kadeh: yuvayla iyileştirince bir şifa daha', 2], ['🐉 Ejder: ZEK/BİL kontrolü ve konsantrasyonda en az 10', 3]], cb);
{ const _p = scPanelHTML; scPanelHTML = function (c, s, d) {
  let grup = '', b = ''; s2Eylem(c, s).forEach(x => { if (x.grup !== grup) { grup = x.grup; b += `<span class="zp-yk-grup">${esc(grup)}</span>`; } const r = x.kay && o24Kay(s, x.kay); b += d('sc:s2:' + x.id, esc(x.ad), ({ e: 'Eylem: ', b: 'Bonus eylem: ', t: 'Tepki: ' }[x.eko] || '') + (x.kur ? `KZ ${x.kur.kz} ${YETENEK_KISA[x.kur.yet]} kurtarması. ` : '') + x.not, !!(x.kay && (!r || ykKalan(c, r) < 1)), !!x.aktif); });
  const bed = s2Bedava(c, s), d2 = (v, y, n, kapali, aktif) => (/^sc:meta:/.test(v) ? d(v, y, n, kapali && !bed, aktif || (v === 'sc:meta:ikiz' && !!OZ.s2M.ikiz)) : d(v, y, n, kapali, aktif));
  return _p.call(this, c, s, d2) + b;
}; }

/* ======================= var olan düğmelerin düzeltilmesi ======================= */
/* 5.5: Göz Alıcı pelerin, Yıldızlı Biçim, Denizin Gazabı, Yasanın Kalesi */
function s2K24Yap(c, s, id) {
  if (id === 'pelerin') { const r = o24Kay(s, 'ilham'); if (!r || ykKalan(c, r) < 1) { alert('İlham hakkın kalmadı.'); return true; }
    tpKisiSec({ baslik: '✨ İlham Pelerini kimlere?', aciklama: 'Bonus eylem · 60 ft; zarın iki katı geçici CP alır, tepkisiyle fırsat saldırısı almadan hareket eder.', coklu: true, max: Math.max(1, s.mod.CHA) }, sec => { if (!s2EkoAl(c, 'b', 'İlham Pelerini')) return; ykHarca(c, r); const z = ozIfade(s2IlhamZar(s)), n = 2 * z.toplam; sec.forEach(a => s2Gecici(c, a, n, 'İlham Pelerini')); ykBitir(c, { ad: `✨ İlham Pelerini → ${sec.join(', ')}`, toplam: n, detay: esc(`${z.detay} × 2 geçici CP · kalan ${ykKalan(c, r)}/${r.max}`) }); }); return true; }
  if (id === 'yildizli') { const r = o24Kay(s, 'vahsi'); if (!r || ykKalan(c, r) < 1) { alert('Vahşi Biçim hakkın kalmadı.'); return true; } s2Yildiz(n => { if (!s2EkoAl(c, 'b', 'Yıldızlı Biçim')) return; ykHarca(c, r); etkiKendim(c, 'Yıldızlı Biçim', n); ykBitir(c, { ad: '✨ Yıldızlı Biçim', toplam: '✨', detay: esc(`10 dk · ${etkiYazi(etkiVar(c.ch, 'Yıldızlı Biçim'))} · kalan ${ykKalan(c, r)}/${r.max}`) }); }); return true; }
  if (id === 'siginak') { const r = o24Kay(s, 'vahsi'), e = c.ch.sinif === 'druid' ? c.ch : (c.ch.ekSiniflar || []).find(z => z.sinif === 'druid') || {}, n = Object.keys(ARAZI_DIRENC).indexOf(e.arazi) + 1; if (!r || ykKalan(c, r) < 1) { alert('Vahşi Biçim hakkın kalmadı.'); return true; }
    tpKisiSec({ baslik: '🌳 Doğanın Sığınağı: içinde kimler var?', aciklama: `Eylem · 15 ft küp, 1 dk: yarım siper${n ? ` ve ${S2_ARAZI[n - 1]} direnci` : ''}.`, benDahil: true, coklu: true, max: 12 }, sec => { if (!s2EkoAl(c, 'e', 'Doğanın Sığınağı')) return; ykHarca(c, r); const D = sec.filter(a => a !== s2Ben(c)); if (D.length !== sec.length) etkiKendim(c, 'Doğanın Sığınağı', n); if (D.length) yanVer(c, D, 'Doğanın Sığınağı', { n }); ykBitir(c, { ad: `🌳 Doğanın Sığınağı → ${sec.join(', ')}`, toplam: '🌳', detay: esc(`${YAN['Doğanın Sığınağı'].yazi({ n })} · alandan çıkan etkiyi × ile kaldırır · kalan ${ykKalan(c, r)}/${r.max}`) }); }); return true; }
  if (id === 'kale') { const r = o24Kay(s, 'buyuPuani'), k = Math.min(5, r ? ykKalan(c, r) : 0); if (k < 1) { alert('Büyücülük puanın kalmadı.'); return true; }
    tpKisiSec({ baslik: '🛡 Yasanın Kalesi kime?', aciklama: 'Eylem · puan başına bir d8 koruma; hasar alınca zarlar harcanır.', benDahil: true, miktar: { etiket: 'Kaç puan', max: k, deger: k } }, (sec, n) => { if (!(n > 0) || !s2EkoAl(c, 'e', 'Yasanın Kalesi')) return; ykHarca(c, r, n); if (sec[0] === s2Ben(c)) etkiKendim(c, 'Yasanın Kalesi', n); else yanVer(c, sec, 'Yasanın Kalesi', { n }); ykBitir(c, { ad: `🛡 Yasanın Kalesi → ${sec[0]}`, toplam: n + 'd8', detay: esc(`kalan ${ykKalan(c, r)}/${r.max} puan`) }); }); return true; }
  return false;
}
{ const _sy = scYap; scYap = function (c, s, id, alt) {
  if (id === 's2') {
    const x = s2Eylem(c, s).find(z => z.id === alt); if (!x) return; if (x.ozel) return x.ozel(c);
    if (x.buyu) return buyuHakla(x.buyu, (BUYU_BUL[x.buyu] || {}).seviye || 1, () => { c.kaydet(); c.yenile(); ozPanel(); }, x.eko ? { tur: x.eko } : null);
    const r = x.kay && o24Kay(s, x.kay); return o24Uygula(c, s, x, r ? o24Harca(c, r, x.n || 1) : () => '');
  }
  if (id === 'k24' && s.k24) {
    if (s2K24Yap(c, s, alt)) return; const g0 = OZ.gecmis[0], r = _sy.apply(this, arguments);
    if (alt === 'gazap' && OZ.gecmis[0] !== g0) { etkiKendim(c, 'Denizin Gazabı'); c.kaydet(); c.yenile(); }
    if (alt === 'essiz' && OZ.gecmis[0] !== g0) yanDugme(OZ.gecmis[0], [{ yazi: '↩ Yine başarısız: hakkı geri al', is: c2 => { const k = o24Kay(s, 'ilham'); if (k) o24Ver(c2, k, 1); } }]); return r;
  }
  if (id === 'sansiBuk' && s2Acik()) return s2Sec('🎲 Şansı Bükme', 'Tepki. Sana ya da dosta isabet eden saldırıda düğme karttan da çıkar.', [['Birinin sıradaki zarına +1d4', 1], ['Birinin sıradaki zarına −1d4', 2], ['Atılmış bir zar için: 1d4 at, DM uygular', 3]], n => {
    if (n === 3) return _sy.call(this, c, s, id, alt); const r = o24Kay(s, 'buyuPuani'), p = s.k24 ? 1 : 2, E = n === 1 ? 'Şans +1d4' : 'Şans −1d4'; if (!r || ykKalan(c, r) < p) { alert(`${p} büyücülük puanı gerekir.`); return undefined; }
    return tpKisiSec({ baslik: `🎲 ${E}: kime?`, aciklama: 'Gördüğün biri; sıradaki saldırı, kontrol ya da kurtarması.', disi: true }, sec => { if (!s2EkoAl(c, 't', 'Şansı Bükme')) return; ykHarca(c, r, p); yanVer(c, sec, E); ykBitir(c, { ad: `🎲 Şansı Bükme → ${sec[0]}`, toplam: n === 1 ? '+1d4' : '−1d4', detay: esc(`sıradaki d20 zarına · kalan ${ykKalan(c, r)}/${r.max} puan`) }); });
  });
  if (id === 'meta') return s2Meta(this, _sy, c, s, id, alt);
  if (id === 'kanal') {
    const r = o24Kay(s, 'kanal'), K = kanalSecenek(s).find(x => x.id === alt), hak = () => { if (r && ykKalan(c, r) >= 1) return true; alert('İlahi Kanal hakkın kalmadı (dinlenince yenilenir).'); return false; }, kal = () => ` · kalan ${ykKalan(c, r)}/${r.max} İlahi Kanal`;
    if (alt === 'yasam' && K) { if (!hak()) return; const h = 5 * TP_SV(s, 'cleric');
      return s2Dagit(`💚 Yaşamı Koru (${h} CP)`, 'Eylem · 30 ft; her biri en çok CP\'sinin yarısına kadar iyileşir' + (s.k24 ? '.' : ' (ölümsüz ve yapılar hariç).'), h, L => { if (!s2EkoAl(c, 'e', 'Yaşamı Koru') || !hak()) return; ykHarca(c, r); const y = L.map(([a, n]) => s2Iyi(c, a, n, '💚 Yaşamı Koru', true)); ykBitir(c, { ad: `💚 Yaşamı Koru → ${L.map(x => x[0]).join(', ')}`, toplam: L.reduce((t, x) => t + x[1], 0), detay: esc(y.join(' · ') + kal()) }); }); }
    if (K && alt === 'savasTanri') { if (!hak()) return; return tpKisiSec({ baslik: '🛡 Savaş Tanrısının Lütfu kime?', aciklama: 'Tepki · 30 ft; saldırı zarına +10 (sonuç söylenmeden).' }, sec => s2TanriVer(c, r, sec, kal)); }
    if (K && alt === 'rehber' && s.k24) { if (!hak()) return; return s2Sec('🎯 Rehber Vuruş', 'Kendi ıskanda düğme saldırı kaydında da çıkar.', [['Son saldırıma +10', 1], ['Bir müttefike +10 (tepki)', 2]], n => (n === 1 ? (s2Son() ? (ykHarca(c, r), s2AtakEkle(c, 10, '🎯 Rehber Vuruş', '+10' + kal())) : alert('Önce saldırı zarını at.')) : tpKisiSec({ baslik: '🎯 Rehber Vuruş kime?', aciklama: 'Tepki · 30 ft' }, sec => s2TanriVer(c, r, sec, kal)))); }
    const g0 = OZ.gecmis[0], sn = _sy.apply(this, arguments); if (alt === 'ikiz' && OZ.gecmis[0] !== g0) { if (!s.k24) { const o = c.ch.oyun; o.kons = 'İkizini Çağır'; c.buyuYapildi && c.buyuYapildi(true); } etkiKendim(c, 'İkizini Çağır'); c.kaydet(); c.yenile(); } return sn;
  }
  return _sy.apply(this, arguments);
}; }
function s2TanriVer(c, r, sec, kal) { if (!s2EkoAl(c, 't', 'Savaş Tanrısı')) return; ykHarca(c, r); const ok = yanVer(c, sec, 'Savaş Tanrısı'); ykBitir(c, { ad: `🎯 +10 → ${sec[0]}`, toplam: '+10', detay: esc((ok ? 'Sıradaki saldırı zarına eklenir' : 'Oturum yok: zarına 10 eklesin') + kal()) }); }
/* metabüyü: büyü başına bir seçenek (Güçlü ve Arayan ayrıca), etkileri işler */
function s2Meta(t, _sy, c, s, id, alt) {
  const ayri = alt === 'guclu' || alt === 'arayan', cikis = OZ.meta === alt, M = OZ.s2M;
  if (alt === 'arayan') { alert('Arayan Büyü: büyü saldırın ıskalayınca kaydın altında "yeniden at" düğmesi çıkar (1 puan).'); return; }
  if (alt === 'ikiz' && M.ikiz) { M.ikiz = false; M.meta = Math.max(0, (M.meta || 0) - 1); if (OZ.meta === 'ikiz') OZ.meta = null; ozPanel(); return; }
  const cok = s.k24 && TP_SV(s, 'sorcerer') >= 7 && etkiVar(c.ch, 'Doğuştan Efsun') ? 2 : 1;
  if (!ayri && !cikis && (M.meta || 0) >= cok) { alert(`Bir büyüye en çok ${cok} metabüyü uygulanır (Güçlü Büyü ayrıca eklenebilir). Önce büyüyü yap.`); return; }
  const r = o24Kay(s, 'buyuPuani');
  if (alt === 'ikiz') { if (!r || (ykKalan(c, r) < 1 && !s2Bedava(c, s))) { alert('Büyücülük puanın kalmadı.'); return; } M.ikiz = true; M.meta = (M.meta || 0) + 1; ykBitir(c, { ad: '✨ İkiz Büyü', toplam: 'hazır', sinif: 'buyu', detay: esc(s.k24 ? 'Hedefi yuvayla artan sıradaki büyü bir seviye yüksek sayılır (1 puan, büyüyü yapınca düşer).' : 'İki hedef seç ve tek hedefli büyünü yap: ikisine de işler (büyü seviyesi kadar puan, büyüyü yapınca düşer).') }); return; }
  if (alt === 'donusturulmus') { if (!r || (ykKalan(c, r) < 1 && !s2Bedava(c, s))) { alert('Yeterli büyücülük puanı yok.'); return; } return s2Sec('✨ Dönüştürülmüş Büyü', 'Asit, soğuk, ateş, yıldırım, zehir ya da gök gürültüsü hasarı neye dönsün?', S2_TUR.map(x => [x, x]), x => { if (!s2Puan(c, s, r, 1)) return; OZ.s2M.tur = x; OZ.s2M.meta = (OZ.s2M.meta || 0) + 1; ykBitir(c, { ad: '✨ Dönüştürülmüş Büyü', toplam: '1 p', sinif: 'buyu', detay: esc(`Sıradaki büyünün hasarı ${x} olur · kalan ${ykKalan(c, r)}/${r.max} puan`) }); }); }
  const bed = !cikis && r && s2Bedava(c, s), k0 = r ? ykKalan(c, r) : 0; if (bed) o24Ver(c, r, r.max);
  const once = r ? ykKalan(c, r) : 0, sn = _sy.call(t, c, s, id, alt), oldu = r && ykKalan(c, r) < once;
  if (bed) { const k1 = ykKalan(c, r); if (k1 > k0) ykHarca(c, r, k1 - k0); else o24Ver(c, r, k0 - k1); if (oldu) { yanTurHak(c, 'yucelis'); const g = OZ.gecmis[0]; if (g) g.detay = String(g.detay).replace(/kalan \d+/, 'kalan ' + k0) + '<br><small>👑 Arkana Yücelişi: bu tur puansız</small>'; } c.kaydet(); ozPanel(); }
  if (cikis) M.meta = Math.max(0, (M.meta || 0) - 1);
  if (oldu) { if (!ayri) OZ.s2M.meta = (OZ.s2M.meta || 0) + 1; if (alt === 'uzatilmis') OZ.s2M.uzat = true; if (alt === 'guclu') { OZ.s2M.guclu = Math.max(1, s.mod.CHA); const g = OZ.gecmis[0]; if (g) { g.detay = (g.detay || '') + '<br><small>Sıradaki büyü hasarında en düşük zarların kendiliğinden yeniden atılır.</small>'; ozPanel(); } } }
  return sn;
}
/* hak düğmeleri: Kehanet, İlahi Müdahale, Yakan İntikam, Saat Süvarileri, Hamiyle Temas, Büyülü Kurnazlık, tepki hakları */
{ const _yt = ykTik; ykTik = function (v) {
  const [a, id] = String(v).split(':'), c = tpBaglam(); if (!c || (a !== 'kullan' && a !== 'mudahale')) return _yt.apply(this, arguments); const s = hesapla(c.ch), o = c.ch.oyun = c.ch.oyun || {}, r = o24Kay(s, id), g0 = OZ.gecmis[0];
  if (a === 'mudahale') { const x = _yt.apply(this, arguments), g = OZ.gecmis[0]; if (g !== g0 && g.toplam === '✓' && !s.k24) { o.s2Mud = 7; c.kaydet(); } return x; }
  const kartta = { parlama: 'Koruyucu Parlama', entropik: 'Entropik Koruma', benlik: 'Yanıltıcı Benlik', buyuleyen: 'Büyüleyen Savunma' }[id];
  if (kartta && s2Acik() && r && ykKalan(c, r) > 0 && !confirm(`${kartta} saldırı gelince çıkan karttan kullanılır. Yine de hakkı şimdi harcamak ister misin?`)) return;
  if (id === 'hamitemas') { const f = OZ._s2Hami; OZ._s2Hami = true; try { return _yt.apply(this, arguments); } finally { OZ._s2Hami = f; } }
  if (id === 'kehanet') { const n0 = (o.kehanet || []).slice(), x = _yt.apply(this, arguments), g = OZ.gecmis[0]; if (g !== g0 && /kullanıldı/.test(g.ad) && n0.length > (o.kehanet || []).length && confirm('Kendi sıradaki d20 zarının yerine mi konsun? (İptal: başkasının zarı için, DM uygular)')) { OZ.s2Keh = +g.toplam; g.detay += '<br><small>Sıradaki d20 zarına konacak.</small>'; ozPanel(); } return x; }
  if (id === 'denge' && r && s2Acik()) { if (ykKalan(c, r) < 1) { alert('Hakkın kalmadı.'); return; } return s2Sec('⚖ Dengeyi Kurma', 'Tepki. Sana avantajla isabet eden saldırıda düğme karttan da çıkar.', [['Birinin sıradaki zarı: avantaj/dezavantaj yok', 1], ['Atılmak üzere olan zar için: DM uygular', 2]], n => {
    if (n === 2) return _yt.call(this, v); return tpKisiSec({ baslik: '⚖ Dengeyi Kurma: kime?', aciklama: '60 ft; sıradaki d20 zarı.', benDahil: true, disi: true }, sec => { if (!s2EkoAl(c, 't', 'Dengeyi Kurma')) return; ykHarca(c, r); if (sec[0] === s2Ben(c)) etkiKendim(c, 'Denge'); else yanVer(c, sec, 'Denge'); ykBitir(c, { ad: `⚖ Dengeyi Kurma → ${sec[0]}`, toplam: '⚖', detay: esc(`sıradaki d20 zarı düz atılır · kalan ${ykKalan(c, r)}/${r.max}`) }); });
  }); }
  if (id === 'suvari' && r) { if (ykKalan(c, r) < 1) { alert('Hakkın kalmadı.'); return; } return s2Dagit('⚙ Saat Süvarileri (100 CP)', 'Eylem · 30 ft küp; ayrıca nesneleri onarır ve seçtiğin 6. seviyeye kadar büyüleri bitirir.', 100, L => { if (!s2EkoAl(c, 'e', 'Saat Süvarileri')) return; ykHarca(c, r); const y = L.map(([a2, n]) => s2Iyi(c, a2, n, '⚙ Saat Süvarileri')); ykBitir(c, { ad: `⚙ Saat Süvarileri → ${L.map(x => x[0]).join(', ')}`, toplam: L.reduce((t, x) => t + x[1], 0), detay: esc(y.join(' · ')) }); }); }
  if (id === 'yakan' && r) { if (ykKalan(c, r) < 1) { alert('Hakkın kalmadı.'); return; } const H = OZ.hedefler.slice(); return tpKisiSec({ baslik: '🔥 Yakan İntikam: kim kalkıyor?', aciklama: `Ölüm kurtarması atacak olan sen ya da 60 ft içindeki dost.${H.length ? '' : ' Hasar için önce düşmanları hedef seçebilirsin.'}`, benDahil: true }, sec => {
    ykHarca(c, r); const kim = sec[0], ben = kim === s2Ben(c); if (ben) { s2Iyi(c, kim, Math.floor(s.hp / 2), ''); o.durumlar = (o.durumlar || []).filter(d => d !== 'Yerde' && d !== 'Bilinçsiz'); } else if (s2Acik()) esGonder(ES.conn, { t: 'etkiVer', tur: 's2iyi', yarisi: true, hedef: [kim], ad: '🔥 Yakan İntikam' });
    const z = ozIfade(r.zar || '2d8'); ykBitir(c, Object.assign({ ad: `🔥 Yakan İntikam: ${kim} kalktı`, toplam: z.toplam, detay: esc(`CP'sinin yarısını kazandı · ${z.detay} ışıltı ve tur sonuna dek Kör (30 ft)`) }, H.length ? { hedef: H, hasar: z.toplam, gid: 's2y' + Date.now().toString(36), durumVer: ['Kör'] } : {})); }); }
  const x = _yt.apply(this, arguments);
  if (id === 'kurnazlik' && OZ.gecmis[0] !== g0 && s.k24 && s2Alt(s, 'warlock', 'celestial', 10)) { s2Gecici(c, s2Ben(c), TP_SV(s, 'warlock') + s.mod.CHA); c.kaydet(); c.yenile(); }
  return x;
}; }

/* ======================= tepki kartları ======================= */
const S2_ELEMAN = /asit|soğuk|ateş|yıldırım|şimşek|gök gürültüsü/i;
/* kendine gelen saldırı: [id, kaynak, tepki harcar mı] */
const S2_TEPKI = { s2parlama: 'parlama', s2entropik: 'entropik', s2benlik: 'benlik', s2buyuleyen: 'buyuleyen', s2kesici: 'ilham', s2element: '', s2cazibe: '', s2hasmet: '', s2buk: 'buyuPuani', s2denge: 'denge' };
const s2BukHak = (c, s) => { const r = s2Alt(s, 'sorcerer', 'wildmagic', 6) && s2Hak(c, s, 'buyuPuani'); return !!r && ykKalan(c, r) >= (s.k24 ? 1 : 2); };
const s2Hak = (c, s, id) => { const r = o24Kay(s, id); return r && ykKalan(c, r) > 0 ? r : null; };
{ const _se = tpSecenekler; tpSecenekler = function (k, c, s) {
  const L = _se.apply(this, arguments), v = k.v; if (k.tur !== 'saldiri' || k.bitti || k.gonderildi || !v.isabet || !v.hasar || k.asama < 1) return L; const X = [], tepki = !(ekoAl(c).t > 0);
  if (etkiVar(c.ch, 'Kırılmaz Haşmet') && k.s2h !== 1 && yanTurVar(c, 'hasmet')) X.push(['s2hasmet', `👑 Kırılmaz Haşmet: ${v.kim} KAR kurtarması atar, başaramazsa ıskalar`]);
  if (tepki) {
    if (s2Alt(s, 'cleric', 'light') && s2Hak(c, s, 'parlama')) X.push(['s2parlama', '✨ Koruyucu Parlama (tepki, 30 ft): saldırı dezavantajla yeniden']);
    if (!s.k24 && s2Hak(c, s, 'entropik')) X.push(['s2entropik', '🌀 Entropik Koruma (tepki): saldırı dezavantajla yeniden']);
    if (s2Hak(c, s, 'benlik')) X.push(['s2benlik', '👤 Yanıltıcı Benlik (tepki): saldırı ıskalar']);
    if (s2Hak(c, s, 'buyuleyen')) X.push(['s2buyuleyen', `🍃 Büyüleyen Savunma (tepki): hasar ${Math.floor(v.hasar / 2)} olur, ${v.kim} BİL kurtarması atar`]);
    if (!s.k24 && s2Alt(s, 'cleric', 'nature', 6) && S2_ELEMAN.test(`${v.tip || ''} ${v.hasarDetay || ''}`)) X.push(['s2element', `🌿 Elementleri Yumuşatma (tepki): hasar ${Math.floor(v.hasar / 2)} olur`]);
    if (!s.k24 && s2Alt(s, 'wizard', 'enchantment', 6)) X.push(['s2cazibe', `💫 İçgüdüsel Büyü (tepki, 30 ft): ${v.kim} BİL kurtarması atar, başaramazsa en yakın başkasına yönelir`]);
    if (s2BukHak(c, s)) X.push(['s2buk', `🎲 Şansı Bükme (tepki, ${s.k24 ? 1 : 2} puan): saldırıdan 1d4 düş`]);
    if (/avantaj/.test(String(v.neden || '').replace(/dezavantaj/g, '')) && s2Hak(c, s, 'denge')) X.push(['s2denge', '⚖ Dengeyi Kurma (tepki): avantajı kaldır']);
    if (s2Alt(s, 'bard', 'lore', 3) && s2Hak(c, s, 'ilham')) X.push(['s2kesici', `🗣 Kesici Sözler (tepki): hasardan ${s2IlhamZar(s)} düş`]);
  }
  const i = L.findIndex(x => x[0] === 'tamam'); L.splice(i < 0 ? L.length : i, 0, ...X); return L;
}; }
function s2TepkiIleti(c, s, id) {
  if (id === 's2buyuleyen') return { kz: s2KZ(s, 'CHA') }; if (id === 's2cazibe') return { kz: s2KZ(s, 'INT') }; if (id === 's2hasmet') return { kz: s2KZ(s, 'CHA') };
  if (id === 's2buk') { const z = ozIfade('1d4'); return { azalt: z.toplam, detay: z.detay }; }
  if (id === 's2kesici') { const z = ozIfade(s2IlhamZar(s)); return { azalt: z.toplam, detay: z.detay }; } return {};
}
{ const _tt = tpTik; tpTik = function (e) {
  const b = e.target.closest && e.target.closest('[data-tp-sec]'), a = b ? b.dataset.tpSec : '', kart = b && b.closest('[data-tp]'), k = kart && TP.kartlar.find(z => z.id === kart.dataset.tp);
  if (a === 'savasIlham' && k) { const c = tpBaglam(); if (c && !ekoIzin(c, 't', 'Savaş İlhamı')) return; if (c && tpSavasIlham(c)) ekoHarca(c, 't', 'Savaş İlhamı'); return _tt.apply(this, arguments); }
  if (!k || k.gonderildi || k.tur !== 'saldiri' || !Object.prototype.hasOwnProperty.call(S2_TEPKI, a)) return _tt.apply(this, arguments);
  const c = tpBaglam(); if (!c) return; const s = hesapla(c.ch), kay = S2_TEPKI[a], r = kay ? s2Hak(c, s, kay) : null; if (kay && !r) { alert('Bu yeteneğin hakkı kalmadı.'); return; }
  if (a !== 's2hasmet') { if (!ekoIzin(c, 't', a)) return; ekoHarca(c, 't', a); } else yanTurHak(c, 'hasmet');
  const m = Object.assign({ t: 'tpCevap', id: k.id, secim: a }, s2TepkiIleti(c, s, a)); if (r) { if (a === 's2buk' && !s.k24) tpKaynakHarca(c, r); m.yuva = tpKaynakHarca(c, r); }
  if (a === 's2parlama' && s.k24 && TP_SV(s, 'cleric') >= 6) { const z = ozIfade('2d6' + o24Mod(s.mod.WIS)); s2Gecici(c, s2Ben(c), z.toplam); }
  c.kaydet(); c.yenile(); esGonder(ES.conn, m); k.gonderildi = true; k.sonuc = b.textContent.slice(0, 80); tpCiz();
}; }
/* müttefike gelen saldırı */
{ const _mu = tpMuttefikUygun; tpMuttefikUygun = function (s, ch) {
  const L = _mu.apply(this, arguments), c = { ch }, o = ch.oyun || {};
  if (s2Alt(s, 'cleric', 'light', s.k24 ? 3 : 6) && s2Hak(c, s, 'parlama')) L.push('s2parlama');
  if (s2Alt(s, 'wizard', 'abjuration', 6) && o.kalkan && o.kalkan.hp > 0) L.push('s2kalkan');
  if (!s.k24 && s2Alt(s, 'cleric', 'nature', 6)) L.push('s2element');
  if (s2BukHak(c, s)) L.push('s2buk');
  if (s2Alt(s, 'bard', 'lore', 3) && s2Hak(c, s, 'ilham')) L.push('s2kesici'); return L;
}; }
{ const _mh = tpMuttefikHTML; tpMuttefikHTML = function (k, c, s) {
  const o = (c && c.ch.oyun) || {}, Y = { s2parlama: '✨ Koruyucu Parlama (tepki, 30 ft): dezavantajla yeniden atılır', s2kalkan: `🛡 Yansıtılan Kalkan (tepki, 30 ft): hasarı kalkanın karşılar (${(o.kalkan || {}).hp || 0} CP)`, s2element: '🌿 Elementleri Yumuşatma (tepki, 30 ft): asit, soğuk, ateş, şimşek ya da gök gürültüsüyse yarı', s2buk: '🎲 Şansı Bükme (tepki): saldırıdan 1d4 düş', s2kesici: `🗣 Kesici Sözler (tepki, 60 ft): hasardan ${s ? s2IlhamZar(s) : ''} düş` };
  return _mh.apply(this, arguments).replace(/(data-tp-sec="m(s2[a-z]+)">)[^<]*/g, (m, a, id) => a + esc(Y[id] || id));
}; }
{ const _mt = tpMuttefikTik; tpMuttefikTik = function (k, a) {
  if (!/^ms2(parlama|kalkan|element|kesici|buk)$/.test(a)) return _mt.apply(this, arguments); const c = tpBaglam(); if (!c || k.gonderildi) return; const s = hesapla(c.ch), id = a.slice(1), kay = { s2parlama: 'parlama', s2kesici: 'ilham', s2buk: 'buyuPuani' }[id], r = kay ? s2Hak(c, s, kay) : null;
  if (kay && !r) { alert('Bu yeteneğin hakkı kalmadı.'); return; } if (!ekoIzin(c, 't', id)) return; ekoHarca(c, 't', id); const m = Object.assign({ t: 'tpCevap', id: k.id, secim: id }, s2TepkiIleti(c, s, id)); if (r) { tpKaynakHarca(c, r); if (id === 's2buk' && !s.k24) tpKaynakHarca(c, r); }
  if (id === 's2parlama' && s.k24 && TP_SV(s, 'cleric') >= 6) s2Gecici(c, k.v.hedef, ozIfade('2d6' + o24Mod(s.mod.WIS)).toplam, 'Koruyucu Parlama');
  c.kaydet(); c.yenile(); esGonder(ES.conn, m); k.gonderildi = true; tpCiz();
}; }

/* ======================= dirençler, bağışıklıklar, kalkanlar (DM ve oyuncu) ======================= */
const S2_FIZ = ['ezici', 'delici', 'kesici'];
{ const _od = oyuncuDirencleri; oyuncuDirencleri = function (k) {
  const L = _od.apply(this, arguments), s = hesaplaK(k), ch = k.ch, o = ch.oyun || {}, ekle = (t, ad, ek) => { t = hasarTurleri(trKucuk([].concat(t).join(', '))); if (t.length) L.push(Object.assign({ t, ad }, ek)); }, y = etkiVar(ch, 'Yıldızlı Biçim');
  if (o.s2Iblis && s2Alt(s, 'warlock', 'fiend', 10)) ekle(o.s2Iblis, 'İblis Dayanıklılığı', !s.k24 && S2_FIZ.includes((hasarTurleri(trKucuk(o.s2Iblis)) || [])[0]) ? { buyusuz: true } : null);
  if (etkiVar(ch, 'Ejder Direnci') && s.ejderAtasi) ekle(String(s.ejderAtasi.hasar), 'Ejder Direnci');
  if (y && s.k24 && TP_SV(s, 'druid') >= 14) L.push({ t: HT_FIZ, ad: 'Yıldızlı Biçim' });
  if (etkiVar(ch, 'Denizin Gazabı') && TP_SV(s, 'druid') >= 10) ekle(['soğuk', 'şimşek', 'gök gürültüsü'], 'Denizin Gazabı');
  const tas = etkiVar(ch, 'Dönüşüm Taşı'); if (tas && tas.n >= 4) ekle(['asit', 'soğuk', 'ateş', 'şimşek', 'gök gürültüsü'][tas.n - 4], 'Dönüşüm Taşı');
  const sg = etkiVar(ch, 'Doğanın Sığınağı'); if (sg && S2_ARAZI[sg.n - 1]) ekle(S2_ARAZI[sg.n - 1], 'Doğanın Sığınağı');
  if (!s.k24 && s2Alt(s, 'druid', 'land', 10)) ekle('zehir', 'Doğanın Koruması', { bagisik: true }); return L;
}; }
{ const _eb = etkiBagisik; etkiBagisik = function (h, d) {
  const n = _eb.apply(this, arguments); if (n || !h || !h.k || (d !== 'Zehirlenmiş' && d !== 'Büyülenmiş')) return n; const s = hesaplaK(h.k);
  if (d === 'Zehirlenmiş' && s2Alt(s, 'druid', 'land', 10)) return 'Doğanın Koruması'; if (d === 'Büyülenmiş' && s2Alt(s, 'warlock', 'archfey', 10)) return 'Büyüleyici Savunmalar'; return n;
}; }
/* Yasanın Kalesi: hasar karşılanana dek zar harca */
{ const _em = onHasarEmici; onHasarEmici = function (o, miktar) {
  const e = o && (o.etkiler || []).find(z => z && z.etki && z.ad === 'Yasanın Kalesi' && z.n > 0); if (!e || !(+miktar > 0)) return _em.apply(this, arguments);
  let kal = +miktar; const Z = []; while (kal > 0 && e.n > 0) { const z = ozZar(8); Z.push(z); e.n--; kal = Math.max(0, kal - z); } if (e.n <= 0) o.etkiler = o.etkiler.filter(z => z !== e);
  const r = _em.call(this, o, kal); r.not = [`🛡 Yasanın Kalesi d8[${Z.join(',')}]: ${miktar} → ${kal} (kalan ${e.n}d8)`, r.not].filter(Boolean).join(' · '); return r;
}; }

/* Koruyucuların Armağanı (5.5): kitaba adı yazılı biri 0 CP yerine 1 CP */
{ const _am = amansiz; amansiz = function (ch, onceHp) {
  const n = _am.apply(this, arguments), o = ch.oyun = ch.oyun || {}; if (n || !(onceHp > 0) || +o.hp !== 0 || o.olumF >= 3) return n || ''; const ad = ch.ad || 'Ben';
  const w = (KR_DM ? dm.karakterler.map(k => k.ch) : [ch]).find(q => { const p = q && q.oyun; return p && Array.isArray(p.s2Kitap) && p.s2Kitap.includes(ad) && !p.s2KitapKul && K24(q) && (((q.secimler || {}).cagri) || []).includes('protectors'); }); if (!w) return '';
  w.oyun.s2KitapKul = 1; o.hp = 1; o.olumB = 0; o.olumF = 0; return `📖 Koruyucuların Armağanı${w === ch ? '' : ` (${w.ad})`}: 0 yerine 1 CP (uzun dinlenmeye dek bir kez)`;
}; }
/* Savaş Tanrısının Lütfu (5.5): konsantrasyonsuz Shield of Faith 1 dk */
{ const _ek = etkiKur; etkiKur = function (ch, E) { if (E && E.ad === 'Shield of Faith' && !E.kons && !E.dmKons && E.kalanTur == null && K24(ch)) E.kalanTur = 10; return _ek.apply(this, arguments); }; }
/* Gölgelerin Kitabı ritüelleri (5.5) */
SECIMLER.push({ id: 'kitapRituel', tur: 'buyu', ad: 'Gölgelerin Kitabı ritüelleri', etiket: 'Kitap', sayi: (s, ch) => (s.k24 && (((ch || {}).secimler || {}).cagri || []).includes('pactTome') ? 2 : 0), blok: b => b.tur === 'pact', aday: () => BUYULER.filter(b => b.seviye === 1 && b.ritual).map(b => b.ad), ipucu: 'Herhangi bir sınıfın listesinden 1. seviye iki ritüel büyüsü; her zaman hazır, sayıya girmez.' });

/* ======================= DM ======================= */
if (KR_DM) {
  const yaz = (kim, ne, detay, toplam) => kayitEkle({ kim, ne, detay: detay || '', toplam: toplam ?? '', oyuncu: true });
  const sinir = (v, a, b) => Math.min(b, Math.max(a, Math.round(+v) || 0));
  const saldiran = P => { const x = dm.ini.liste.find(z => z.ad === P.kim && !z.kid); return x ? { x, ad: x.ad } : null; };
  const turOf = ie => { const y = ie && ie.yad ? yaratikBul(ie.yad) : null; return y ? trKucuk(String(y.tur || '')) : ''; };
  /* büyü / yetenek yalnız belli yaratık türünü etkiler */
  const TUR_SUZ = { 'Ölümsüzleri Kovma': [/ölümsüz/, 'ölümsüz'], 'Ölümsüze Hükmet': [/ölümsüz/, 'ölümsüz'], 'Kutsal Olmayanı Kov': [/ölümsüz|iblis|şeytan/, 'iblis ya da ölümsüz'], 'İnançsızları Kov': [/peri|iblis|şeytan/, 'peri ya da iblis'], 'Hayvan ve Bitkileri Büyüle': [/canavar$|hayvan|bitki/, 'hayvan ya da bitki'] };
  { const _ka = esKurtarmaAt; esKurtarmaAt = function (hedefler, yet) {
    const T = TUR_SUZ[(ES._kurBaglam || {}).buyu]; if (!T) return _ka.apply(this, arguments);
    const dis = hedefler.filter(a => { const h = hedefAdla(a); if (!h) return false; if (h.k) return true; const t = turOf(h.x); return !!t && !T[0].test(t); }); if (!dis.length) return _ka.apply(this, arguments);
    const A = [...arguments]; A[0] = hedefler.filter(a => !dis.includes(a)); return (A[0].length ? _ka.apply(this, A) : []).concat(dis.map(ad => ({ ad, yet, toplam: 0, basari: true, yari: false, kurtarma: true, vurdu: false, detay: `${T[1]} değil, etkilenmez`, oto: `${T[1]} değil` })));
  }; }
  Object.keys(TUR_SUZ).forEach(b => { if (b !== 'Ölümsüze Hükmet') HASAR_SON[b] = { kim: 'herkes', ne: 'bit', get k24() { return ES._s2Kov ? 'atla' : null; } }; });
  HASAR_SON['Hipnotik Bakış'] = { kim: 'herkes', ne: 'bit' };
  { const _dm = esDmMesaj; esDmMesaj = function (conn, m) {
    const kur = m && m.t === 'zar' && m.kurtarma && TUR_SUZ[m.kurtarma.buyu]; if (m && m.t === 'zar' && /^🔥 Cehenneme Fırlat/.test(String(m.ad || '')) && Array.isArray(m.hedef)) { const h = hedefAdla(String(m.hedef[0] || '')); if (h && h.x && /iblis|şeytan/.test(turOf(h.x))) { m = Object.assign({}, m, { hasar: 0, detay: String(m.detay || '') + ' · hedef iblis: hasar yok' }); } }
    if (!kur) return _dm.call(this, conn, m); ES._s2Kov = 1; try { return _dm.call(this, conn, m); } finally { ES._s2Kov = 0; } // ilk ışıltı hasarı kovmayı bitirmez
  }; }
  { const _ke = tpKurtarmaEtki; tpKurtarmaEtki = function (buyu, kur, esId, kim, kz) {
    const r = _ke.apply(this, arguments), kalan = kur.filter(s => !s.basari), k = esId && esDmKarakter(esId);
    if (buyu === 'Ölümsüzleri Kovma' && !SURUM24.k24 && k) { // Ölümsüzleri Yok Etme
      const cl = TP_SV(hesaplaK(k), 'cleric'), esik = cl >= 17 ? 4 : cl >= 14 ? 3 : cl >= 11 ? 2 : cl >= 8 ? 1 : cl >= 5 ? .5 : -1;
      kalan.forEach(s => { const h = hedefAdla(s.ad), y = h && h.x && h.x.yad ? yaratikBul(h.x.yad) : null; if (!y || !(kdSayi(y.kd) <= esik)) return; hedefHasar(h, h.x.hp ?? h.x.maxhp ?? 999); yaz(kim, `☀ Ölümsüzleri Yok Etme → ${s.ad} yok oldu`, `KD ${y.kd}`, '☀'); (s.durumlar = s.durumlar || []).push('yok oldu'); });
    }
    const IT = { 'Denizin Gazabı': 15, 'Serpinti': 15 }, it = Object.keys(IT).find(a => String(buyu).startsWith(a)); if (it) kalan.forEach(s => { const h = hedefAdla(s.ad); if (h) yanIt(h, kim, IT[it]); });
    if (buyu === 'Durugörür Savaşçı') kalan.forEach(s => { const h = hedefAdla(s.ad); if (h && yanKur(h, 'Zihin Bağı', { kim, esId })) (s.durumlar = s.durumlar || []).push('Zihin Bağı'); });
    if (buyu === 'Peri alayı') kalan.forEach(s => { const h = hedefAdla(s.ad); if (h && yanKur(h, 'Peri alayı', { kim, esId })) (s.durumlar = s.durumlar || []).push('alaya kapıldı'); });
    return r;
  }; }
  /* saldırı avantajları: Zihin Bağı, Düzen Transı */
  { const _sd = saldiriDurumModu; saldiriDurumModu = function (a, b, yakin, ie, hedefAd) {
    const r = _sd.apply(this, arguments), h = hedefAd ? hedefAdla(hedefAd) : null; if (ie && hedefAd && yanL(ie).some(e => e.ad === 'Zihin Bağı' && e.kimden === hedefAd)) r.dez.push('Zihin Bağı');
    if (h && h.k && etkiVar(h.k.ch, 'Düzen Transı')) r.av = []; return r;
  }; }
  /* Işık Halesi: ateş ve ışıltı büyüleri; Ölümsüze Hükmet: ZEK 8+ avantaj */
  YAN_KURMOD.push((ie, yet, K, av, dez) => {
    if (K.buyu === 'Ölümsüze Hükmet') { const y = ie.yad && yaratikBul(ie.yad); if (y && +y.puan[3] >= 8) av.push('ZEK 8+'); }
    if (!K.buyuya) return; const d = BUYU_BUL[tpBuyuAdBul(K.buyu)] ? String((BUYU_DETAY[tpBuyuAdBul(K.buyu)] || [])[4] || '') : K.buyu; if (K.buyu === 'Web' || !(d === K.buyu ? /ateş|ışı/i : /\d+d\d+[^.;]{0,25}(ateş|ışı)/i).test(d)) return;
    dm.karakterler.forEach(k => { if (!k.ch || !etkiVar(k.ch, 'Işık Halesi')) return; const u = dmUzaklik(k.ch.ad, ie.ad); if (u == null || u <= 60) dez.push('Işık Halesi'); });
  });
  /* Gizemli Lanet (cadıbaz 10, 5.5): Hex'te seçilen yeteneğin kurtarmaları da dezavantajlı */
  YAN_KURMOD.push((ie, yet, K, av, dez) => { yanL(ie).forEach(e => { if (e.ad !== 'Hex' || !SURUM24.k24 || KO_YET[(+e.n || 1) - 1] !== yet) return; const k = esDmKarakter(e.kaynakEsId); if (k && s2Alt(hesaplaK(k), 'warlock', 'greatoldone', 10)) dez.push('Gizemli Lanet'); }); });
  /* Yaratılış Sözleri (ozan 20, 5.5): Power Word Kill ikinci hedef */
  { const _eu = krEsikUygula; krEsikUygula = function (ad, sv, H, v) { const k = ad === 'Power Word Kill' && SURUM24.k24 && H.length > 1 && v && esDmKarakter(v.esId); if (!k || TP_SV(hesaplaK(k), 'bard') < 20) return _eu.apply(this, arguments); _eu.call(this, ad, sv, [H[0]], v); return _eu.call(this, ad, sv, [H[1]], v); }; }
  /* sıradaki zar: Denge, Şans */
  { const _yh = yanHarca; yanHarca = function (o) { const B = _yh.apply(this, arguments), D = yanL(o).filter(e => e.ad === 'Denge'); if (D.length) o.etkiler = o.etkiler.filter(e => !D.includes(e)); return B.concat(D); }; }
  { const _ts = tpSatirEk; tpSatirEk = function (ie, satir, tur) {
    let n = _ts.apply(this, arguments); if (tur !== 'saldiri' || !ie || !satir) return n; const L = yanL(ie).filter(e => /^Şans [+−]1d4$/.test(e.ad)); if (!L.length) return n;
    L.forEach(e => { const a = e.ad.includes('−'), z = 1 + Math.floor(Math.random() * 4), d = a ? -z : z; n += d; satir.toplam = (+satir.toplam || 0) + d; satir.detay = `${satir.detay || ''} ${a ? '−' : '+'}🎲Şans 1d4[${z}]`; }); ie.etkiler = ie.etkiler.filter(e => !L.includes(e)); etkiYaratikIsle(ie); return n;
  }; }
  { const _ke = krKartEtki; krKartEtki = function (ch) { const e = _ke.apply(this, arguments); if (etkiVar(ch, 'Denge')) Object.assign(e, { av: [], dez: [], neden: 'Denge' }); return e; }; }
  const dengeSon = () => { // öteki dosyaların ekledikleri de silinsin diye en son bağlanır
    const _sd = saldiriDurumModu; saldiriDurumModu = function (a, b, yakin, ie) { const r = _sd.apply(this, arguments); if (ie && yanL(ie).some(e => e.ad === 'Denge')) { r.av = []; r.dez = []; } return r; };
    YAN_KURMOD.push((ie, yet, K, av, dez) => { if (yanL(ie).some(e => e.ad === 'Denge')) { av.length = 0; dez.length = 0; } });
  }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', dengeSon); else setTimeout(dengeSon, 0);
  /* on turluk etkiler: verenin turu başında sayılır */
  { const _ek = etkiKurH; etkiKurH = function (h, E) {
    const r = _ek.apply(this, arguments), sof = E && E.ad === 'Shield of Faith' && !E.kons && !E.dmKons && SURUM24.k24, L = dm.ini.liste || []; if (!E || !L.length || (E.ad !== 'Doğanın Sığınağı' && !sof)) return r;
    const o = yanO(h), e = o && (o.etkiler || []).find(z => z.id === E.id), by = L.find(z => { const k = z.kid && kBul(z.kid); return (k ? k.ch.ad : z.ad) === E.kimden; }); if (e && by) e.krBit = { tip: 'bas', ad: by.ad, n: 10 }; return r;
  }; }
  /* saldırının avantaj nedeni ve zarı tepki kartına kalsın; yardımcının aldığı son hasar (Zincir Efendisi) */
  { const _tb = tpSaldiriBildir; tpSaldiriBildir = function (h, v) { const once = new Set(Object.keys(TP.bekleyen)), r = _tb.apply(this, arguments); Object.keys(TP.bekleyen).forEach(i => { if (!once.has(i)) Object.assign(TP.bekleyen[i], { neden: String((v || {}).neden || ''), detay: String((v || {}).detay || '') }); }); return r; }; }
  { const _hv = hasarVer; hasarVer = function (h) { const r = _hv.apply(this, arguments), y = h && h.x && h.x.yoldas && h.x._y; if (y && y.tur === 'familiar' && r) { if (r.mk > 0) y.s2Son = r.mk; else delete y.s2Son; } return r; }; }
  /* Doğanın Sığınağı (toprak 14, 2014): hayvan ya da bitki saldırınca BİL kurtarması */
  if (typeof koSiginak === 'function') { const _ks = koSiginak; koSiginak = function (kim, h) {
    if (_ks.apply(this, arguments)) return true; if (SURUM24.k24 || !kim || !kim.x || !h || !h.k || !/canavar$|hayvan|bitki/.test(turOf(kim.x))) return false; const s = hesaplaK(h.k); if (!s2Alt(s, 'druid', 'land', 14) || (kim.x.s2Sig || []).includes(h.ad)) return false;
    const kz = s2KZ(s, 'WIS'), r = canavarKurtarma(kim.x, 'WIS', kz, false); if (r.basari) (kim.x.s2Sig = kim.x.s2Sig || []).push(h.ad); yaz(kim.ad, `🌿 Doğanın Sığınağı (${h.ad}): BİL kurtarması → ${r.basari ? 'saldırabilir (24 saat etkilenmez)' : 'başka hedef seçmeli ya da ıskalar'}`, `${r.detay} = ${r.toplam} (KZ ${kz})`, r.basari ? '✓' : '✗'); return !r.basari;
  }; }
  /* Düşünce Kalkanı: psişik hasar aynen yansır */
  { const _hv = hasarVer; hasarVer = function (h, mk, b) {
    const r = _hv.apply(this, arguments); if (!h || !h.k || !b || !b.kim || b.s2Yansi || !r || !(r.mk > 0)) return r; const P = (b.parca || []).filter(p => p && +p[0] > 0), ps = P.filter(p => /psişik/i.test(String(p[1]))); if (!ps.length || !s2Alt(hesaplaK(h.k), 'warlock', 'greatoldone', 10)) return r;
    const top = P.reduce((t, p) => t + +p[0], 0), n = Math.floor(r.mk * ps.reduce((t, p) => t + +p[0], 0) / top), y = hedefAdla(b.kim); if (!n || !y || y.ad === h.ad) return r;
    const d = hasarVer(y, n, { parca: [[n, 'psişik']], s2Yansi: 1 }); yaz(h.ad, `🧠 Düşünce Kalkanı → ${y.ad}: ${d.mk} psişik yansıdı`, '', d.mk); return r;
  }; }
  /* Ölüm Hasadı: turda bir, yapı ve ölümsüz değil; Karanlığın Lütfu 5.5: 10 ft içindeki başka düşüş */
  { const _to = tpOldurdu; tpOldurdu = function (b, ad, x) {
    const k = dm.karakterler.find(z => z.ch && z.ch.esId === b.esId), s = k && hesaplaK(k), h = hedefAdla(ad), nek = s && s2Alt(s, 'wizard', 'necromancy', 2); let X = x;
    if (nek) { const tk = `${dm.ini.tur}:${dm.ini.sira}`, t = h && h.x ? turOf(h.x) : ''; if (/ölümsüz|yapı/.test(t) || (k.s2Has === tk && (dm.ini.liste || []).length)) X = null; else if (/⚡/.test(String((x || {}).ne || ''))) k.s2Has = tk; }
    const r = _to.call(this, b, ad, X);
    if (SURUM24.k24 && h && h.x) dm.karakterler.forEach(z => { if (z === k || !z.ch) return; const s2 = hesaplaK(z); if (!s2Alt(s2, 'warlock', 'fiend', 3) || mevcutHP(z, s2) <= 0) return; const u = dmUzaklik(z.ch.ad, ad); if (u == null || u > 10) return; const n = Math.max(1, s2.mod.CHA + TP_SV(s2, 'warlock')); hpDegistir(z, n, 'gecici'); yaz(z.ch.ad, `😈 Karanlığın Lütfu: ${ad} yakınında düştü → ${n} geçici CP`, '', '+' + n); });
    return r;
  }; }
  /* oyuncudan: başkasını iyileştir */
  { const _ev = tpDmEtkiVer; tpDmEtkiVer = function (b, m) {
    if (!m || m.tur !== 's2iyi') return _ev.apply(this, arguments); const ky = esDmKarakter(b.esId), h = hedefAdla(String((m.hedef || [])[0] || '').slice(0, 60)); if (!ky || !h || (!h.k && !h.x)) return;
    const mx = h.k ? hesaplaK(h.k).hp : +h.x.maxhp || 0, cur = h.k ? mevcutHP(h.k, hesaplaK(h.k)) : +(h.x.hp ?? mx), ist = m.yarisi === true ? Math.floor(mx / 2) : sinir(m.miktar, 0, 200), n = Math.max(0, Math.min(ist, (m.yari === true ? Math.floor(mx / 2) : mx) - cur)); const ad = String(m.ad || 'İyileştirme').slice(0, 40);
    if (n) hedefIyiles(h, n); if (m.yarisi === true) ['Yerde', 'Bilinçsiz'].forEach(d => hedefDurum(h, d, false)); yaz(ky.ch.ad || 'Oyuncu', `${ad} → ${h.ad}: +${n} CP`, m.yari === true ? 'CP üst sınırının yarısına kadar' : '', '+' + n); ES.cizBekle = true;
  }; }
  /* tepki cevapları */
  const S2_AD = { s2parlama: '✨ Koruyucu Parlama', s2entropik: '🌀 Entropik Koruma', s2benlik: '👤 Yanıltıcı Benlik', s2buyuleyen: '🍃 Büyüleyen Savunma', s2kesici: '🗣 Kesici Sözler', s2element: '🌿 Elementleri Yumuşatma', s2cazibe: '💫 İçgüdüsel Büyü', s2hasmet: '👑 Kırılmaz Haşmet', s2kalkan: '🛡 Yansıtılan Kalkan', s2buk: '🎲 Şansı Bükme', s2denge: '⚖ Dengeyi Kurma' };
  const yetki = (id, s) => ({ s2parlama: s2Alt(s, 'cleric', 'light'), s2entropik: s2Alt(s, 'warlock', 'greatoldone', 6), s2benlik: s2Alt(s, 'wizard', 'illusion', 10), s2buyuleyen: s2Alt(s, 'warlock', 'archfey', 10), s2kesici: s2Alt(s, 'bard', 'lore', 3), s2element: s2Alt(s, 'cleric', 'nature', 6), s2cazibe: s2Alt(s, 'wizard', 'enchantment', 6), s2hasmet: s2Alt(s, 'bard', 'glamour', 14), s2kalkan: s2Alt(s, 'wizard', 'abjuration', 6), s2buk: s2Alt(s, 'sorcerer', 'wildmagic', 6), s2denge: s2Alt(s, 'sorcerer', 'clockwork', 3) }[id]);
  /* { iska } saldırı ıskalar, { geri } hasar azalır; not: kayıt */
  const isle = (id, P, h, m, yapan) => {
    const A = saldiran(P), kz = sinir(m.kz, 8, 30);
    if (id === 's2parlama' || id === 's2entropik') { const z = 1 + Math.floor(Math.random() * 20), avli = /avantaj/.test(P.neden || '') && !/dezavantaj/.test(P.neden || ''), nat = avli ? z : Math.min(+P.nat || 20, z), top = P.toplam - (+P.nat || 0) + nat; return { iska: nat === 1 || (nat !== 20 && top < P.zs), not: `d20 ${P.nat}, ${z} → ${top} (ZS ${P.zs})` }; }
    if (id === 's2buk') { const n = sinir(m.azalt, 1, 4), top = P.toplam - n; return { iska: P.nat !== 20 && top < P.zs, not: `saldırı ${P.toplam} − ${n} = ${top} (ZS ${P.zs})` }; }
    if (id === 's2denge') { const Z = /d20\[(\d+),(\d+)\]/.exec(P.detay || ''); if (!Z || Math.max(+Z[1], +Z[2]) !== +P.nat) return { not: 'avantajlı zar değil' }; const nat = +Z[1], top = P.toplam - P.nat + nat; return { iska: nat === 1 || (nat !== 20 && top < P.zs), not: `avantaj kalktı: d20[${Z[1]},${Z[2]}] → ${nat}, toplam ${top} (ZS ${P.zs})` }; }
    if (id === 's2benlik') return { iska: true, not: 'saldırı kopyaya gitti' };
    if (id === 's2cazibe' || id === 's2hasmet') { if (!A) return { not: 'saldıran listede yok: BİL/KAR kurtarmasını DM atar' }; const yet = id === 's2cazibe' ? 'WIS' : 'CHA', r = canavarKurtarma(A.x, yet, kz, false, id === 's2cazibe' ? ['Büyülenmiş'] : []); if (r.basari && id === 's2hasmet') yanKur(A, 'Haşmetle sarsıldı', { kim: yapan.ch.ad, esId: yapan.ch.esId }); return { iska: !r.basari, not: `${A.ad} ${YETENEK_KISA[yet]} ${r.detay} = ${r.toplam} (KZ ${kz})${!r.basari && id === 's2cazibe' ? ' · saldırı menzildeki en yakın başka yaratığa yönelir (DM)' : ''}` }; }
    if (id === 's2kesici') { const n = sinir(m.azalt, 1, 12); return { geri: Math.min(P.hasar, n), not: `hasar −${n}` }; }
    if (id === 's2element') return S2_ELEMAN.test(`${P.tip || ''} ${(P.parca || []).map(p => p[1]).join(' ')}`) ? { geri: P.hasar - Math.floor(P.hasar / 2), not: 'direnç' } : { not: 'hasar bu türlerden değil' };
    if (id === 's2buyuleyen') { const kal = Math.floor(P.hasar / 2); if (A) { const r = canavarKurtarma(A.x, 'WIS', kz, false); if (!r.basari) { const d = hasarVer(A, kal, { parca: [[kal, 'psişik']] }); yaz(yapan.ch.ad, `🍃 Büyüleyen Savunma → ${A.ad}: ${d.mk} psişik`, `BİL ${r.detay} = ${r.toplam} (KZ ${kz})`, d.mk); } } return { geri: P.hasar - kal, not: 'hasar yarıya indi' }; }
    if (id === 's2kalkan') { const K = (yapan.ch.oyun || {}).kalkan, n = K ? Math.min(K.hp, P.hasar) : 0; if (n) K.hp -= n; return { geri: n, not: `kalkan ${n} hasar emdi (${K ? K.hp : 0}/${K ? K.max : 0})` }; } return {};
  };
  { const _dc = tpDmCevap; tpDmCevap = function (b, m) {
    const id = m && String(m.secim || ''); if (!m || !Object.prototype.hasOwnProperty.call(S2_AD, id)) return _dc.apply(this, arguments);
    const M = TP.muttefik[m.id], P = TP.bekleyen[M ? M.asil : m.id], yapan = esDmKarakter(b.esId); if (!yapan || (M && M.esId !== b.esId)) return; if (M) delete TP.muttefik[m.id];
    if (!P || P.tur !== 'saldiri' || !P.isabet) { tpSonuc(b, m.id, 'Saldırı zaten çözülmüş.'); return; } if (!M && P.esId && P.esId !== b.esId) return; const k = kBul(P.kid); if (!k || !yetki(id, hesaplaK(yapan))) return; const h = { k, ad: k.ch.ad, zs: hesaplaK(k).zs }, bh = M ? tpBaglanti(k) : null;
    if (m.yuva && /^oyun\.kaynak\.[A-Za-z0-9]+$/.test(String(m.yuva.yol)) && Number.isFinite(+m.yuva.deger)) { const o = yapan.ch.oyun = yapan.ch.oyun || {}; o.kaynak = o.kaynak || {}; yolAyarla(yapan.ch, m.yuva.yol, Math.max(+yolOku(yapan.ch, m.yuva.yol) || 0, sinir(m.yuva.deger, 0, 20))); }
    const r = isle(id, P, h, m, yapan), geri = r.iska ? P.hasar : r.geri || 0; if (geri) hedefGeri(h, geri); if (r.iska) yEtkiGeri(P, h);
    if (r.iska && id === 's2entropik') { const A = saldiran(P); if (A) yanKur(A, 'Kışkırtılmış', { kim: yapan.ch.ad, esId: b.esId }); }
    const metin = r.iska ? `${S2_AD[id]}: saldırı ıskaladı, ${geri} hasar geri alındı.` : geri ? `${S2_AD[id]}: hasar ${geri} azaldı (${P.hasar - geri} kaldı).` : `${S2_AD[id]} yetmedi.`;
    yaz(yapan.ch.ad, `${S2_AD[id]} → ${P.kim}${M ? ` (${h.ad})` : ''}: ${r.iska ? 'ıskaladı' : geri ? `hasar ${P.hasar} → ${P.hasar - geri}` : 'değişmedi'}`, `${r.not || ''}${m.detay ? ' · ' + String(m.detay).slice(0, 80) : ''}`, r.iska ? '✓' : geri ? '−' + geri : '✗');
    const aID = M ? M.asil : m.id; if (r.iska) delete TP.bekleyen[aID]; else { P.hasar -= geri; if (!M && id !== 's2hasmet') delete TP.bekleyen[aID]; }
    tpSonuc(b, m.id, metin, M || r.iska || id !== 's2hasmet'); if (bh && geri) tpSonuc(bh, aID, `${yapan.ch.ad} · ${metin}`, !!r.iska); ES.cizBekle = true;
  }; }
}
