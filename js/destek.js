/* Destek ve onarma büyüleri (2014 ve 5.5): Blade Ward, Magic Weapon, Elemental Weapon, Divine Favor, Swift Quiver, Enhance Ability,
   Protection from Energy, Freedom of Movement, Aura of Life, Aura of Purity, Circle of Power, Mind Blank;
   durum ve lanet kaldıranlar, diriltenler, Spare the Dying. koruma.js'in yardımcılarını kullanır, ondan sonra yüklenir. */
'use strict';

const DS_KILIC = 'Blade Ward', DS_MW = 'Magic Weapon', DS_EW = 'Elemental Weapon', DS_DF = 'Divine Favor', DS_SQ = 'Swift Quiver', DS_YET = 'Enhance Ability', DS_ENJ = 'Protection from Energy';
const DS_OZGUR = 'Freedom of Movement', DS_YASAM = 'Aura of Life', DS_ARI = 'Aura of Purity', DS_HALKA = 'Circle of Power', DS_ZIHIN = 'Mind Blank';
const DS_EN = [['asit', 'asit'], ['soğuk', 'soğuk'], ['ateş', 'ateş'], ['yıldırım', 'şimşek'], ['gök gürültüsü', 'gök gürültüsü']];
const DS_ARI_D = ['Kör', 'Büyülenmiş', 'Sağır', 'Korkmuş', 'Felçli', 'Zehirlenmiş', 'Sersemlemiş'];
const dsYetN = () => (SURUM24.k24 ? [1, 2, 4, 5, 6] : [1, 2, 3, 4, 5, 6]); // 5.5: DAY seçilemez
const dsEl = e => ({ kat: Math.max(1, Math.floor((+e.n || 11) / 10)), tur: DS_EN[((+e.n || 11) % 10) - 1] || DS_EN[0] });
const dsArti = e => (e.ad === DS_EW ? dsEl(e).kat : Math.max(1, +e.n || 1));

/* ======================= seçimler ve etki tanımları ======================= */
Object.assign(KO_SOR, {
  [DS_YET]: () => ({ soru: 'Hangi yeteneğin kontrolleri avantajlı olsun?', L: dsYetN().map(n => YETENEK_AD[KO_YET[n - 1]] + (n === 3 ? ' (ayrıca 2d6 geçici CP)' : '')) }),
  [DS_ENJ]: () => ({ soru: 'Hangi hasar türüne direnç?', L: DS_EN.map(t => t[0]) }),
  [DS_EW]: () => ({ soru: 'Silahın ek hasarı hangi türden olsun?', L: DS_EN.map(t => t[0]) }),
});
const DS_BOS = 'işleyeceği büyüsüz silah yok';
const dsSilahYazi = e => (e.silahAd ? e.silahAd : 'silah');
Object.assign(BUYU_ETKI, {
  [DS_KILIC]: { kendi: true, yazi: () => (SURUM24.k24 ? 'sana saldıran, saldırı zarından 1d4 düşer' : 'sıradaki turunun sonuna dek silahların ezme, delme, kesme hasarına direnç') },
  [DS_MW]: { hedef: 1, deger: (s, sv) => (sv >= 6 ? 3 : sv >= (SURUM24.k24 ? 3 : 4) ? 2 : 1), yazi: e => e.silah === '' ? DS_BOS : `${dsSilahYazi(e)} büyülü: isabet ve hasar +${dsArti(e)}`, is: 'silah değiştir', isNot: 'Büyü tek silaha işler: basınca öteki silahına geçer' },
  [DS_EW]: { hedef: 1, deger: (s, sv) => 10 * (sv >= 7 ? 3 : sv >= 5 ? 2 : 1) + (KO_SECIM[DS_EW] || 1), yazi: e => e.silah === '' ? DS_BOS : `${dsSilahYazi(e)} büyülü: isabet +${dsArti(e)}, isabette +${dsArti(e)}d4 ${dsEl(e).tur[0]}`, is: 'silah değiştir', isNot: 'Büyü tek silaha işler: basınca öteki silahına geçer' },
  [DS_DF]: { kendi: true, yazi: () => 'silah isabetlerine +1d4 ışıma' },
  [DS_SQ]: { kendi: true, yazi: () => 'her tur bonus eylemle yayla ya da arbaletle iki saldırı', is: 'iki saldırı', isNot: 'Bonus eylem: iki menzilli silah saldırısı' },
  [DS_YET]: { hedef: 1, cok: true, deger: () => dsYetN()[(KO_SECIM[DS_YET] || 1) - 1] || 1, yazi: e => (e.n ? `${YETENEK_AD[KO_YET[e.n - 1]]} kontrolleri avantajlı${e.n === 1 && !SURUM24.k24 ? ', taşıma kapasitesi iki kat' : e.n === 3 && !SURUM24.k24 ? ', 2d6 geçici CP' : ''}` : 'seçilen yeteneğin kontrolleri avantajlı') },
  [DS_ENJ]: { hedef: 1, deger: () => KO_SECIM[DS_ENJ] || 1, yazi: e => `${(DS_EN[e.n - 1] || ['seçilen tür'])[0]} hasarına direnç` },
  [DS_OZGUR]: { hedef: 1, get cok() { return SURUM24.k24; }, yazi: () => 'büyüler onu yavaşlatamaz, felç edemez, kısıtlayamaz; zorlu arazi etkilemez', is: 'bağdan kurtul', isNot: '5 ft hareketle sihirsiz bağdan ya da yakalanmadan kurtul' },
  [DS_YASAM]: { hedef: 30, yazi: () => 'büyücünün 30 ft yakınında: nekrotik direnç; tura 0 CP ile başlayan 1 CP kazanır' },
  [DS_ARI]: { hedef: 30, yazi: () => 'büyücünün 30 ft yakınında: zehir direnci; kör, büyülenmiş, sağır, korkmuş, felçli, zehirlenmiş, sersemlemiş kurtarmaları avantajlı' },
  [DS_HALKA]: { hedef: 30, yazi: () => 'büyücünün 30 ft yakınında: büyülere karşı kurtarmalar avantajlı; yarı hasarlı büyüde başarırsa hasar almaz' },
  [DS_ZIHIN]: { hedef: 1, yazi: () => 'psişik hasara ve büyülenmeye bağışık; düşüncesi okunamaz, kehanetle bulunamaz' },
});
const DS_DIRILIS = 'Diriliş bitkinliği';
YETENEK_ETKI[DS_DIRILIS] = { yazi: e => `bütün d20 atışlarına −${e.n}; her uzun dinlenmede 1 azalır` };
ETKI_BAGISIK['Büyülenmiş'] = (ETKI_BAGISIK['Büyülenmiş'] || []).concat(DS_ZIHIN);

/* durum / lanet kaldıranlar ve diriltenler: anında olur, etki bırakmaz */
const DS_DIRILT = {
  'Revivify': { hp: 1 }, 'Raise Dead': { hp: 1, ceza: true, temiz: ['Zehirlenmiş'] }, 'Resurrection': { ceza: true, temiz: ['Zehirlenmiş'] },
  'True Resurrection': { temiz: ['Zehirlenmiş', 'Kör', 'Sağır', 'Felçli', 'Büyülenmiş', 'Korkmuş', 'Taşlaşmış', 'Sersemlemiş'], lanet: true }, 'Reincarnate': {},
};
const DS_ANINDA = ['Lesser Restoration', 'Greater Restoration', 'Remove Curse', 'Spare the Dying'].concat(Object.keys(DS_DIRILT));
const DS_NOT = {
  'Lesser Restoration': 'Kör, Sağır, Felçli ya da Zehirlenmiş durumlarından biri kalkar.',
  'Greater Restoration': 'Bir yorgunluk seviyesi azalır ya da şunlardan biri kalkar: Büyülenmiş, Taşlaşmış, lanet, zihin çökmesi.',
  'Remove Curse': 'Üzerindeki bütün lanetler kalkar.', 'Spare the Dying': '0 CP\'deki yaratık dengeye gelir.',
};
KO_DOST.push(DS_KILIC, DS_MW, DS_EW, DS_DF, DS_SQ, DS_YET, DS_ENJ, DS_OZGUR, DS_YASAM, DS_ARI, DS_HALKA, DS_ZIHIN, ...DS_ANINDA);
if (typeof OZ_HASAR_ATLA !== 'undefined') OZ_HASAR_ATLA.push(DS_EW, DS_DF, DS_YET);

/* ======================= ortak yardımcılar ======================= */
/* aura, büyücünün 30 ft yakınındayken işler; harita yoksa uzaklık DM'e kalır */
function dsAurada(e, ad) {
  if (!e.kimden || e.kimden === ad) return true;
  if (KR_DM) { const u = dmUzaklik(e.kimden, ad); return !(u > 30); }
  if (typeof ES === 'undefined' || !ES.harita) return true; const a = mzJeton(e.kimden), b = mzJeton(ad); return !(a && b && mzMesafe(a, b) > 30);
}
const dsAura = (o, ad, kim) => { const e = koE(o, ad); return e && dsAurada(e, kim) ? e : null; };
/* Circle of Power: başarılı kurtarmada yarı hasar yerine hiç */
const dsHalka = h => !!(h && dsAura(etkiSahip(h), DS_HALKA, h.ad));
/* yaratığın kurtarma avantajı (dm.js, canavarKurtarma) */
function dsYarAv(ie, buyu, D) { return !koL(ie).length ? '' : buyu && dsAura(ie, DS_HALKA, ie.ad) ? DS_HALKA : (D || []).some(d => DS_ARI_D.includes(d)) && dsAura(ie, DS_ARI, ie.ad) ? DS_ARI : ''; }
{ const _ia = krIrkAv; krIrkAv = function (ch, s, v) {
  const r = _ia.apply(this, arguments), o = koOyun(ch); if (r || !koL(o).length) return r;
  if ((v.buyu || /^🔁/.test(v.ne || '')) && dsAura(o, DS_HALKA, ch.ad)) return DS_HALKA;
  return ([...(v.durumlar || []), ...(v.tekrarD || [])].some(d => DS_ARI_D.includes(d)) || /zehirlen/i.test(v.ne || '')) && dsAura(o, DS_ARI, ch.ad) ? DS_ARI : '';
}; }

/* ======================= Enhance Ability ======================= */
{ const _de = durumEtkisi; durumEtkisi = function (dz, tur, yet) {
  const r = _de.apply(this, arguments), e = tur === 'kontrol' && dz && koE({ etkiler: dz.etkiler }, DS_YET); if (!e) return r;
  const A = OZ._zirhAt && OZ._zirhAt.tur === tur ? OZ._zirhAt : null; if (krBec(tur, yet || '', A ? A.ad : '').y === KO_YET[e.n - 1]) r.av.push(DS_YET); return r;
}; }
{ const _ie = iniEtki24; iniEtki24 = function (ch) { const r = _ie.apply(this, arguments), e = koE(koOyun(ch), DS_YET); return e && e.n === 2 ? { av: [...r.av, DS_YET], dez: r.dez } : r; }; }
/* 2014, DAY: 2d6 geçici CP; büyü bitince kalanı gider */
function dsDayanik(o, E) { if (!E || E.ad !== DS_YET || E.n !== 3 || SURUM24.k24) return; const z = ozIfade('2d6').toplam; if (z > (parseInt(o.gecici) || 0)) { o.gecici = z; o.dsKah = z; } }
{ const _eo = etkiOrtak; etkiOrtak = function (o) { const r = _eo.apply(this, arguments); if (o.dsKah && !koL(o).some(e => e.ad === DS_YET && e.n === 3)) { if ((parseInt(o.gecici) || 0) <= o.dsKah) o.gecici = ''; delete o.dsKah; } return r; }; }

/* ======================= Magic Weapon, Elemental Weapon ======================= */
const dsSilahSatir = s => (s.saldirilar || []).filter(a => (a.tip === 'melee' || a.tip === 'ranged') && SILAHLAR.some(w => w.id === a.en));
/* büyünün işleyebileceği (büyülü olmayan) silahlar */
const dsAday = s => [...new Set(dsSilahSatir(s).filter(a => !/^\+\d/.test(a.ad)).map(a => a.en))];
const dsHasarEk = (t, n) => String(t).replace(/^(\d*d\d+|\d+)(\s*[+\-−]\s*\d+)?/, (m, z, b) => { if (!/d/.test(z)) return String(+z + n); const k = (b ? parseInt(b.replace(/\s/g, '').replace('−', '-')) : 0) + n; return z + (k ? isaret(k) : ''); });
{ const _h = hesapla; hesapla = function (ch) {
  const s = _h.apply(this, arguments), L = s ? koL(koOyun(ch)).filter(e => e.ad === DS_MW || e.ad === DS_EW) : []; if (!L.length) return s;
  const aday = dsAday(s), dolu = [];
  L.forEach(e => {
    const bos = aday.filter(x => !dolu.includes(x)); if (!bos.includes(e.silah)) e.silah = bos[0] || ''; e.silahAd = e.silah ? SILAHLAR.find(w => w.id === e.silah).ad : ''; if (!e.silah) return; dolu.push(e.silah);
    const n = dsArti(e); dsSilahSatir(s).filter(a => a.en === e.silah).forEach(a => {
      if (a.atak != null) a.atak += n; a.dsBuyulu = true; if (e.ad === DS_EW) a.dsEl = dsEl(e); else { a.hasar = dsHasarEk(a.hasar, n); if (a.firlat) a.firlat = Object.assign({}, a.firlat, { hasar: dsHasarEk(a.firlat.hasar, n) }); }
      a.not = [a.not, `${e.ad} +${n}`].filter(Boolean).join(', ');
    });
  });
  return s;
}; }
/* atılan saldırının adından silah satırı (en uzun eşleşen) */
const dsSatir = (ch, ad) => dsSilahSatir(hesapla(ch)).filter(a => String(ad || '').includes(a.ad)).sort((a, b) => b.ad.length - a.ad.length)[0] || null;
const dsBuyuluMu = (ch, ad) => !!(dsSatir(ch, ad) || {}).dsBuyulu;
{ const _se = ozSurekliEkler; ozSurekliEkler = function (sec, sald) {
  const L = _se.apply(this, arguments), c = (sald === 'melee' || sald === 'ranged') && !(typeof YJ !== 'undefined' && YJ.atis) && OZ.baglam && OZ.baglam(), o = c && koOyun(c.ch); if (!o || !koL(o).length) return L;
  const ad = OZ._koAd || OZ._hasarAd || ''; if (/^⚡/.test(ad)) return L;
  if (koE(o, DS_DF) && !(K24(c.ch) && /Silahsız/.test(ad))) L.push({ ad: DS_DF, zar: '1d4', tur: 'ışıma' });
  const a = koE(o, DS_EW) && dsSatir(c.ch, ad); if (a && a.dsEl) L.push({ ad: DS_EW, zar: a.dsEl.kat + 'd4', tur: a.dsEl.tur[0] }); return L;
}; }

/* ======================= dirençler ======================= */
const DS_FIZ = ['ezici', 'delici', 'kesici'];
/* [{ t: [türler], ad, silah: yalnızca silah hasarı, bagisik }] */
function dsDirencler(h) {
  const o = etkiSahip(h), L = []; if (!koL(o).length) return L; const n = koE(o, DS_ENJ);
  if (n && DS_EN[n.n - 1]) L.push({ t: [DS_EN[n.n - 1][1]], ad: DS_ENJ });
  if (dsAura(o, DS_YASAM, h.ad)) L.push({ t: ['nekrotik'], ad: DS_YASAM }); if (dsAura(o, DS_ARI, h.ad)) L.push({ t: ['zehir'], ad: DS_ARI });
  if (koE(o, DS_KILIC) && !SURUM24.k24) L.push({ t: DS_FIZ, ad: DS_KILIC, silah: true }); if (koE(o, DS_ZIHIN)) L.push({ t: ['psişik'], ad: DS_ZIHIN, bagisik: true });
  return L;
}

/* ======================= onarma ve diriltme ======================= */
/* kaldırılabilecekler, öncelik sırasıyla: [{ t: 'd' durum | 'e' etki | 'y' yorgunluk | 'c' Contact Other Plane, v, y }] */
function dsSecenek(ad, o) {
  const D = o.durumlar || [], L = [], d = (...X) => X.forEach(v => { if (D.includes(v)) L.push({ t: 'd', v, y: v }); }), lanet = () => koL(o).filter(e => e.ad === KO_LANET).forEach(e => L.push({ t: 'e', v: e.ad, y: `Lanet (${e.ad})` }));
  if (ad === 'Lesser Restoration') d('Felçli', 'Zehirlenmiş', 'Kör', 'Sağır');
  if (ad === 'Remove Curse') lanet();
  if (ad === 'Greater Restoration') {
    d('Taşlaşmış', 'Büyülenmiş'); koL(o).filter(e => ['Feeblemind', 'Befuddlement'].includes(e.ad)).forEach(e => L.push({ t: 'e', v: e.ad, y: e.ad })); lanet();
    if (o.copEtk && D.includes('Etkisiz')) L.push({ t: 'c', v: 'Etkisiz', y: 'Contact Other Plane' }); if (+o.yorgunluk > 0) L.push({ t: 'y', v: '', y: `Yorgunluk (${o.yorgunluk} → ${o.yorgunluk - 1})` });
  }
  return L;
}
function dsKaldir(o, x) {
  if (x.t === 'd' || x.t === 'c') { o.durumlar = (o.durumlar || []).filter(d => d !== x.v); if (x.t === 'c') delete o.copEtk; }
  if (x.t === 'e') o.etkiler = (o.etkiler || []).filter(e => !(e.etki && e.ad === x.v)); if (x.t === 'y') o.yorgunluk = Math.max(0, (+o.yorgunluk || 0) - 1);
}
/* birden çok seçenek varsa sorar */
function dsSor(ad, kim, L, cb) {
  if (L.length < 2 || ad === 'Remove Curse') return cb(L[0] || null); const m = document.getElementById('modal'), ic = document.getElementById('modal-icerik');
  ic.innerHTML = `<h3>${esc(ad)} → ${esc(kim)}</h3><p>Hangisi kalksın?</p><div class="oz-secenek">${L.map((x, i) => `<button type="button" class="dugme" data-ds-sec="${i}">${esc(x.y)}</button>`).join('')}</div>`;
  ic.querySelectorAll('[data-ds-sec]').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); m.hidden = true; cb(L[+b.dataset.dsSec]); })); setTimeout(() => { m.hidden = false; }, 0);
  return undefined;
}
const dsYok = { get 'Lesser Restoration'() { return 'kaldırılacak durum yok' + (SURUM24.k24 ? '' : ' (hastalık varsa iyileşir)'); }, 'Greater Restoration': 'kaldırılacak bir şey yok', 'Remove Curse': 'işlenmiş bir lanet yok; lanetli eşyayla bağ kopar' };

/* ======================= oyuncu sayfası ======================= */
/* etki kutucuğundaki düğmeler (etkiler.js) */
const dsSilahDegis = (c, e, s) => {
  const L = dsAday(s); if (L.length < 2) { alert(L.length ? 'Büyünün işleyebileceği tek silahın bu.' : 'Büyüsüz silahın yok.'); return; }
  e.silah = L[(L.indexOf(e.silah) + 1) % L.length]; hesapla(c.ch); ykBitir(c, { ad: `✨ ${e.ad}`, toplam: '⚔', detay: esc(`artık ${e.silahAd} üzerinde`) });
};
const DS_IS = {
  [DS_MW]: dsSilahDegis, [DS_EW]: dsSilahDegis,
  [DS_SQ]: c => { if (!ekoIzin(c, 'b', DS_SQ)) return; OZ._ekoBekle = { tur: 'b', serbest: 2 }; ykBitir(c, { ad: `🏹 ${DS_SQ}`, toplam: '+2', detay: 'Yayın ya da arbaletinle iki saldırı yap; bunlar eylemini harcamaz.' }); },
  [DS_OZGUR]: (c, e, s, E) => {
    const o = c.ch.oyun, D = ['Yakalanmış', 'Kısıtlanmış'].filter(d => (o.durumlar || []).includes(d)); if (!D.length) { alert('Yakalanmış ya da Kısıtlanmış değilsin.'); return; }
    o.durumlar = o.durumlar.filter(d => !D.includes(d)); E.ft = (E.ft || 0) + 5; ykBitir(c, { ad: `🕊 ${DS_OZGUR}: kurtuldun`, toplam: '−5 ft', detay: esc(D.join(', ') + ' kalktı') });
  },
};
{ const _ek = etkiKur; etkiKur = function (ch, E) {
  if (E && E.ad === DS_KILIC && !SURUM24.k24 && E.kalanTur == null) E.kalanTur = 99; // sıradaki turunun sonunda biter
  const r = _ek.apply(this, arguments); if (!E) return r; dsDayanik(ch.oyun, E);
  if (!KR_DM && E.ad === DS_SQ && SURUM24.k24) { const X = ekoAl({ ch }); X.serbest = (X.serbest || 0) + 2; } // 5.5: yapınca hemen iki saldırı
  return r;
}; }
if (!KR_DM) {
  { const _es = ekoSifirla; ekoSifirla = function (c, yeniTur) { const r = _es.apply(this, arguments), e = c && yeniTur && !SURUM24.k24 && koE(koOyun(c.ch), DS_KILIC); if (e) e.basladi = 1; return r; }; }
  { const _ts = gorunmezTurSonu; gorunmezTurSonu = function (c) { const r = _ts.apply(this, arguments), e = !SURUM24.k24 && koE(koOyun(c.ch), DS_KILIC); if (e && e.basladi) { etkiSil(c.ch, DS_KILIC); c.kaydet(); } return r; }; }

  const acik = () => typeof ES !== 'undefined' && ES.durum === 'acik' && !!ES.conn;
  /* hedefin sayfada bilinen durumları */
  const bilinen = a => { const x = ((ES.ini || {}).liste || []).find(z => z.ad === a) || (ES.grup || []).find(z => z.ad === a) || {}; return (x.durumlar || []).filter(d => DURUMLAR.includes(d)); };
  const kendime = (c, ad, x) => {
    const o = c.ch.oyun, L = ad === 'Remove Curse' ? dsSecenek(ad, o) : x ? [x] : []; L.forEach(y => dsKaldir(o, y)); hesapla(c.ch);
    if (acik()) esGonder(ES.conn, { t: 'etkiVer', tur: 'dsOnar', ad, hedef: [c.ch.ad || 'Ben'], yapildi: L.map(y => ({ t: y.t, v: y.v })) });
    ykBitir(c, { ad: `💚 ${ad}`, toplam: '💚', sinif: 'buyu', detay: esc(L.length ? L.map(y => y.y).join(', ') + ' kalktı' : dsYok[ad]) });
  };
  const git = (c, ad, a) => {
    if (a === (c.ch.ad || 'Ben')) return dsSor(ad, a, dsSecenek(ad, c.ch.oyun), x => kendime(c, ad, x));
    return dsSor(ad, a, dsSecenek(ad, { durumlar: bilinen(a) }), x => {
      if (acik()) esGonder(ES.conn, { t: 'etkiVer', tur: 'dsOnar', ad, hedef: [a], secim: x ? { t: x.t, v: x.v } : null });
      ykBitir(c, { ad: `💚 ${ad} → ${a}`, toplam: '💚', sinif: 'buyu', detay: esc(`${x ? x.y + ' kalkıyor' : DS_NOT[ad] || 'hayata döner'}${acik() ? ' · DM\'e gitti' : ' (oturum dışı: elle işleyin)'}`) });
    });
  };
  { const _bs = krBuyuSon; krBuyuSon = function (c, ad, sv, hdf) {
    if (!DS_ANINDA.includes(ad)) return _bs.apply(this, arguments);
    const ben = c.ch.ad || 'Ben', oluye = !!DS_DIRILT[ad] || ad === 'Spare the Dying', L = (hdf || []).filter(a => (a === ben ? !oluye : tpOturumdaMi(a)));
    if (L.length === 1) git(c, ad, L[0]); else tpKisiSec({ baslik: `💚 ${ad} kime?`, aciklama: DS_NOT[ad] || (DS_DIRILT[ad].hp === 1 ? 'Ölen yaratık 1 CP ile döner.' : 'Ölen yaratık bütün CP\'siyle döner.'), benDahil: !oluye, disi: true, coklu: false }, sec => git(tpBaglam() || c, ad, sec[0]));
    return true;
  }; }
}

/* ======================= DM masası ======================= */
if (KR_DM) {
  const yaz = (kim, ne, detay, toplam) => kayitEkle({ kim, ne, detay: detay || '', toplam: toplam ?? '✨', oyuncu: true });
  const satirIe = h => dm.ini.liste.find(z => (h.k ? z.kid === h.k.id : z === h.x));

  /* --- hasar: dirençler ve bağışıklık */
  { const _od = oyuncuDirencleri; oyuncuDirencleri = function (k) { return _od.apply(this, arguments).concat(dsDirencler({ k, ad: k.ch.ad })); }; }
  { const _dh = direncHesapla; direncHesapla = function (h, mk, b) {
    const r = _dh.apply(this, arguments); if (!h || !h.x || h.k || !(r.mk > 0) || dm.direncOto === false) return r; const D = dsDirencler(h); if (!D.length) return r;
    const P = ((b || {}).parca || []).filter(p => p && +p[0] > 0), top = P.reduce((t, p) => t + +p[0], 0); if (!top) return r; const not = []; let az = 0;
    P.forEach(([n, tr]) => {
      const T = hasarTurleri(tr), d = T.length === 1 && (D.find(x => x.bagisik && x.t.includes(T[0])) || D.find(x => x.t.includes(T[0]) && !(x.silah && !b.silah) && !(x.buyusuz && (b.buyu || b.buyulu)))); if (!d) return;
      const m = +n * mk / top, t = _dh(h, m, Object.assign({}, b, { parca: [[m, tr]] })); if (!(t.mk > 0) || (!d.bagisik && /dirençli|yarı/.test(t.not))) return;
      az += d.bagisik ? t.mk : t.mk / 2; not.push(`${T[0]}: ${d.bagisik ? 'bağışık' : 'dirençli, yarı'} (${d.ad})`);
    });
    return az ? { mk: Math.max(0, Math.floor(r.mk - az + 1e-9)), not: `${r.not} · 🛡 ${[...new Set(not)].join(', ')}` } : r;
  }; }

  /* --- saldırı zarı: yaratığın büyülü silahı, hedefin 5.5 Blade Ward'ı */
  const silahMi = a => !!a && a[2] != null && !/büyü saldırısı/i.test(String(a[1] || ''));
  { const _se = tpSatirEk; tpSatirEk = function (ie, satir, tur, h, a) {
    let n = _se.apply(this, arguments); if (tur !== 'saldiri' || !satir) return n;
    const ekle = (m, y) => { n += m; satir.toplam = (+satir.toplam || 0) + m; satir.detay = (satir.detay || '') + y; };
    const L = silahMi(a) ? koL(ie).filter(e => e.ad === DS_MW || e.ad === DS_EW) : []; if (L.length) { const m = Math.max(...L.map(dsArti)); ekle(m, ` +${m} ${L[0].ad}`); }
    if (h && SURUM24.k24 && koE(etkiSahip(h), DS_KILIC)) { const z = ozZar(4); ekle(-z, ` −1d4[${z}] ${DS_KILIC}`); } return n;
  }; }
  { const _ih = esIsabetHesapla; esIsabetHesapla = function (hedefler, sd) {
    const L = _ih.apply(this, arguments); if (!SURUM24.k24) return L;
    L.forEach(s => {
      const h = hedefAdla(s.ad); if (!s.vurdu || !h || +sd.nat === 20 || !koE(etkiSahip(h), DS_KILIC)) return; const z = ozZar(4), iska = +sd.toplam - z < s.zs;
      yaz(s.ad, `🛡 ${DS_KILIC}: ${iska ? 'saldırı ıskaladı' : 'yine de isabet'}`, `${sd.toplam} − 1d4[${z}] = ${sd.toplam - z}`, `−${z}`); if (iska) { s.vurdu = false; s.kritik = false; s.yariIska = sd.yariIska === true; }
    });
    return L;
  }; }
  /* yaratığın silah isabeti: Magic Weapon, Elemental Weapon, Divine Favor */
  { const _hz = tpHzuAzalt; tpHzuAzalt = function (ie, h, mk, tip, a, r) {
    const z = _hz.apply(this, arguments), L = silahMi(a) && mk > 0 ? koL(ie).filter(e => [DS_MW, DS_EW, DS_DF].includes(e.ad)) : []; if (!L.length) return z; let m = z ? z.mk : mk, not = z ? z.not : '';
    const ek = (n, tur, y) => { m += n; not += ` · ${y}`; if (r) r.parca = (r.parca || [[mk, tip]]).concat([[n, tur]]); };
    L.forEach(e => { if (e.ad === DS_MW) return ek(dsArti(e), ((r && r.parca) || [[0, tip]])[0][1], `+${dsArti(e)} (${e.ad})`); const x = e.ad === DS_DF ? ['1d4', 'ışıma'] : [dsArti(e) + 'd4', dsEl(e).tur[0]], q = ozIfade(x[0]); return ek(q.toplam, x[1], `+${x[0]}[${q.toplam}] ${x[1]} (${e.ad})`); });
    return { mk: m, not };
  }; }

  /* --- Freedom of Movement: büyüyle felç ve kısıtlanma olmaz */
  let buyuden = false; const buyudenYap = (ad, f) => { const e = buyuden; buyuden = !!ad && krBuyuMu(ad); try { return f(); } finally { buyuden = e; } };
  const DS_BAG = ['Felçli', 'Kısıtlanmış'];
  { const _eb = etkiBagisik; etkiBagisik = function (h, d) { const r = _eb.apply(this, arguments); return r || (buyuden && DS_BAG.includes(d) && koE(etkiSahip(h), DS_OZGUR) ? DS_OZGUR : r); }; }
  { const _bv = buyuDurumVer; buyuDurumVer = function (ie, D, b) { return buyudenYap(b && b.buyu, () => _bv.apply(this, arguments)); }; }
  { const _dc = tpDmCevap; tpDmCevap = function (b, m) { const P = TP.bekleyen[m && m.id] || {}; return buyudenYap(P.buyu, () => _dc.apply(this, arguments)); }; }
  { const _bz = krBagsiz; krBagsiz = function (h, ad) { return buyudenYap(ad, () => _bz.apply(this, arguments)); }; }
  { const _eu = krEsikUygula; krEsikUygula = function (ad) { return buyudenYap(ad, () => _eu.apply(this, arguments)); }; }
  /* büyü yapılmadan önce bağlanmış olan da kurtulur */
  const ozgurlestir = () => {
    let d = false; dm.ini.liste.forEach(x => {
      const k = x.kid && kBul(x.kid), h = k ? { k, ad: k.ch.ad } : { x, ad: x.ad }; if (!koE(k ? k.ch.oyun : x, DS_OZGUR)) return;
      const G = k ? (x.oyTekrar || []).filter(z => krBuyuMu(z.buyu) && z.durumlar.some(y => DS_BAG.includes(y))).flatMap(z => z.durumlar) : (x.buyuDurum || []).filter(z => krBuyuMu(z.buyu)).map(z => z.d), V = [...new Set(G)].filter(y => DS_BAG.includes(y) && ((k ? k.ch.oyun : x).durumlar || []).includes(y)); if (!V.length) return;
      V.forEach(v => durumSil(h, v)); yaz(h.ad, `🕊 ${DS_OZGUR}: ${V.join(', ')} kalktı`, 'büyüler onu bağlayamaz', '✓'); d = true;
    }); return d;
  };
  { const _k = tpEtkiKonsKontrol; tpEtkiKonsKontrol = function () { const a = _k.apply(this, arguments), b = ozgurlestir(); return a || b; }; }

  { const _kh = etkiKurH; etkiKurH = function (h, E) {
    const r = _kh.apply(this, arguments); if (!E) return r; if (!h.k) dsDayanik(etkiSahip(h), E);
    if (E.ad === DS_KILIC && !SURUM24.k24) { const T = satirIe(h); E.kalanTur = 999; E.krBit = { tip: 'son', ad: h.k && !T ? h.ad : (T || h).ad, n: T && dm.ini.liste[dm.ini.sira] === T ? 2 : 1 }; } return r;
  }; }

  /* --- Aura of Life: tura 0 CP ile başlayan 1 CP kazanır */
  { const _il = iniIlerle; iniIlerle = function () {
    const r = _il.apply(this, arguments); try {
      const x = dm.ini.liste[dm.ini.sira], k = x && x.kid && kBul(x.kid), o = k && koOyun(k.ch);
      if (o && dsAura(o, DS_YASAM, k.ch.ad) && mevcutHP(k, hesaplaK(k)) <= 0 && !(o.olumF >= 3)) { hedefIyiles({ k, ad: k.ch.ad }, 1); bilincsizEsitle(o); hesaplaK(k); yaz(k.ch.ad, `🌿 ${DS_YASAM}: 1 CP ile ayıldı`, 'turuna 0 CP ile başladı', '+1'); ES.cizBekle = true; }
    } catch (e) { console.warn(e); } return r;
  }; }

  /* --- onarma ve diriltme */
  function durumSil(h, v) {
    if (h.x) { const L = (h.x.buyuDurum || []).filter(z => z.d === v); h.x.buyuDurum = (h.x.buyuDurum || []).filter(z => !L.includes(z)); } else tekrarSil(h, v);
    hedefDurum(h, v, false);
  }
  /* oyuncunun tur sonu tekrar kurtarması da biter */
  function tekrarSil(h, v) { const ie = satirIe(h); if (ie && ie.oyTekrar) { ie.oyTekrar.forEach(z => { z.durumlar = z.durumlar.filter(d => d !== v); }); ie.oyTekrar = ie.oyTekrar.filter(z => z.durumlar.length); } }
  const lanetSon = E => E.filter(e => e.kons && e.kaynakEsId && e.kaynakEsId !== 'dm').forEach(e => { const k = esDmKarakter(e.kaynakEsId); if (k && koOyun(k.ch).kons === e.ad) { k.ch.oyun.kons = ''; k.kons = false; } });
  const kaldirH = (h, x) => {
    const o = etkiSahip(h); if (x.t === 'd') return durumSil(h, x.v); if (x.t === 'e') lanetSon(koL(o).filter(e => e.ad === x.v)); dsKaldir(o, x);
    if (h.k) hesaplaK(h.k); else etkiYaratikIsle(h.x); return undefined;
  };
  const dirilt = (h, ad, kim) => {
    const T = DS_DIRILT[ad], o = etkiSahip(h), hp = tpDmHedefHP(h), oldu = h.k ? hp <= 0 && +o.olumF >= 3 : hp <= 0;
    if (!oldu) return yaz(kim, `${ad} → ${h.ad}: işe yaramadı`, hp > 0 ? 'hedef ölü değil' : 'hedef ölmedi, yalnızca bilinçsiz: iyileştirme ya da Spare the Dying yeter', '✗');
    (T.temiz || []).forEach(d => { if ((o.durumlar || []).includes(d)) durumSil(h, d); }); if (T.lanet) dsSecenek('Remove Curse', o).forEach(x => kaldirH(h, x));
    if (h.k) { const s = hesaplaK(h.k); if (+o.yorgunluk >= 6) o.yorgunluk = 5; o.hp = T.hp || s.hp; o.olumB = 0; o.olumF = 0; bilincsizEsitle(o); if (T.ceza) etkiKur(h.k.ch, { id: tpId(), etki: true, ad: DS_DIRILIS, n: 4, zar: '', turler: [], kons: false, kimden: kim, kaynakEsId: 'dm' }); hesaplaK(h.k); } else h.x.hp = T.hp || h.x.maxhp || 1;
    return yaz(kim, `💚 ${ad} → ${h.ad}: hayata döndü`, `CP ${tpDmHedefHP(h)}${T.ceza ? ' · d20 atışlarına −4, her uzun dinlenmede 1 azalır' : ''}${ad === 'Reincarnate' ? ' · yeni türünü DM belirler' : ''}`, '💚');
  };
  window.dsOnar = function (h, ad, kim, secim) {
    const o = etkiSahip(h); ES.cizBekle = true; if (DS_DIRILT[ad]) return dirilt(h, ad, kim);
    if (ad === 'Spare the Dying') {
      const hp = tpDmHedefHP(h); if (hp > 0 || +o.olumF >= 3) return yaz(kim, `${ad} → ${h.ad}: işe yaramadı`, hp > 0 ? 'hedef 0 CP\'de değil' : 'hedef ölmüş', '✗');
      if (h.k) { o.olumB = 3; o.olumF = 0; } return yaz(kim, `🛌 ${ad} → ${h.ad}: dengede`, 'ölüm kurtarması atmaz; hasar alırsa denge bozulur', '🛌');
    }
    const S = dsSecenek(ad, o), L = ad === 'Remove Curse' ? S : [(secim && S.find(x => x.t === secim.t && x.v === secim.v)) || S[0]].filter(Boolean); L.forEach(x => kaldirH(h, x)); const kal = S.filter(x => !L.includes(x));
    return yaz(kim, `💚 ${ad} → ${h.ad}${L.length ? ': ' + L.map(x => x.y).join(', ') + ' kalktı' : ''}`, L.length ? (kal.length ? 'sürenler: ' + kal.map(x => x.y).join(', ') : '') : dsYok[ad], '💚');
  };
  { const _ev = tpDmEtkiVer; tpDmEtkiVer = function (b, m) {
    if (m.tur !== 'dsOnar') return _ev.apply(this, arguments); const k = esDmKarakter(b.esId), ad = String(m.ad || ''), h = hedefAdla(String((m.hedef || [])[0] || '')); if (!k || !h || !DS_ANINDA.includes(ad)) return undefined;
    if (!Array.isArray(m.yapildi)) return dsOnar(h, ad, k.ch.ad || 'Oyuncu', m.secim && typeof m.secim === 'object' ? { t: String(m.secim.t), v: String(m.secim.v) } : null);
    if (h.k !== k) return undefined; // oyuncu kendine yaptı: sayfasında işlendi
    const Y = m.yapildi.slice(0, 5), o = koOyun(k.ch); Y.forEach(x => { const v = String((x || {}).v || ''); if (x && x.t === 'd' && DURUMLAR.includes(v)) durumSil(h, v); if (x && x.t === 'e') { lanetSon(koL(o).filter(e => e.ad === v)); dsKaldir(o, { t: 'e', v }); } });
    ES.cizBekle = true; return yaz(h.ad, `💚 ${ad}: ${Y.map(x => (x && x.t === 'y' ? 'yorgunluk azaldı' : String((x || {}).v) + ' kalktı')).join(', ') || 'kendine yaptı'}`, '', '💚');
  }; }
  { const _db = tpDmBuyu; tpDmBuyu = function () {
    const B = dm.ini.spB || {}, ad = String(B.ad || '').trim(); if (!DS_ANINDA.includes(ad)) return _db.apply(this, arguments);
    const x = dm.ini.liste[dm.ini.sira]; if (!krYapabilir(x)) return undefined; const hv = (document.getElementById('sp-hedef') || {}).value || '', h = hedefCoz(hv); dm.ini.sonHedef = hv; if (!h) { alert('Önce hedef seçin.'); return undefined; }
    const kim = x ? (x.kid && kBul(x.kid) ? kBul(x.kid).ch.ad : x.ad) : 'DM', sv = (BUYU_BUL[ad] || {}).seviye || 0; if (x && !x.kid) etkiSaldirdi(x, true);
    const yuva = tpYaratikYuvaHarca(x, ad, sv ? Math.max(sv, +B.sv || sv) : 0); kayitEkle({ kim, ne: `✨ ${ad} → ${h.ad}`, detay: yuva || '', toplam: '✨' });
    return dsSor(ad, h.ad, dsSecenek(ad, etkiSahip(h)), s => { dsOnar(h, ad, kim, s); ciz(); dmKaydet(); });
  }; }
}
