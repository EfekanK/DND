/* Kural tamamlamaları: hünerler, ırklar, eşyalar, genel kurallar. kural_yan.js yardımcılarını kullanır. */
'use strict';

const G_D = {}; // geçici durum: kalkan, savasBuyu, sifaci, birler
const gnO = c => (c.ch.oyun = c.ch.oyun || {});
const gnEsya = (s, id) => ((s && s.buyuluEsyalar) || []).find(e => e.katalog && e.katalog.id === id && (!e.bagGerek || e.bag)) || null;
const gnBagli = () => typeof ES !== 'undefined' && ES.durum === 'acik' && !!ES.conn;
const gnYolla = m => { if (!gnBagli()) return false; esGonder(ES.conn, Object.assign({ t: 'etkiVer' }, m)); return true; };
const gnHp = (o, s) => (o.hp === '' || o.hp == null ? s.hp : +o.hp);
/* oyuncunun kendi iyileşmesi */
function gnIyiles(c, s, n) { const o = gnO(c), once = gnHp(o, s); o.hp = Math.min(s.hp, once + Math.max(0, n)); if (o.hp > 0) { o.olumB = 0; o.olumF = 0; } return `CP ${once} → ${o.hp}/${s.hp}`; }
/* bir zar atışında 1 gelenler bir kez yeniden atılır */
function gnBirler(r) {
  const m = r && /(\d+)d(\d+)\[([\d,]+)\]/.exec(r.detay || ''); if (!m || +m[2] < 2) return r;
  let f = 0; const L = m[3].split(',').map(z => { if (+z !== 1) return z; const y = ozZar(+m[2]); f += y - 1; return `1→${y}`; });
  return f || L.some(z => /→/.test(z)) ? Object.assign({}, r, { toplam: r.toplam + f, detay: r.detay.replace(m[0], `${m[1]}d${m[2]}[${L.join(',')}]`) }) : r;
}
/* "1d8+4 delme" → "delme" (zarın d'si türün d'sine karışmasın) */
const gnTur = x => (/(?:^|[\s\d])([a-zçğıöşü][a-zçğıöşü ]+)$/i.exec(String(x || '').trim()) || [])[1] || '';
const gnGrup = t => `<span class="zp-yk-grup">${esc(t)}</span>`;

/* ======================= yan etkiler ======================= */
yanTanim('Ezici kritik', { bit: 'bas', hedefAv: {}, yazi: () => 'ona yapılan saldırılar avantajlı' });
yanTanim('Kesici', { bit: 'bas', hiz: -10, yazi: () => 'hızı −10 ft' });
yanTanim('Kesici kritik', { bit: 'bas', atDez: 'hep', yazi: () => 'saldırıları dezavantajlı' });
yanTanim('Savunmacı Düellocu', { bit: 'bas', yazi: e => `yakın saldırılara karşı ZS +${e.n}` });
yanTanim('Yağlı', { yazi: () => 'ateş hasarı alırsa 5 ateş daha (1 dakika)' });
Object.assign(YETENEK_ETKI, {
  'Hız Çizmeleri': { sure: 100, yazi: () => 'hızın iki katı, sana fırsat saldırıları dezavantajlı' },
  'Panzehir': { sure: 600, yazi: () => 'zehre karşı kurtarmaların avantajlı (1 saat)' },
  'Temel zehir': { sure: 10, yazi: () => 'silahında zehir var: delme ya da kesme isabetinde 1d4 zehir (1 dakika)' },
  'Ateş Direnci İksiri': { sure: 600, yazi: () => 'ateş direnci (1 saat)' },
  'Ateş Nefesi İksiri': { sure: 600, yazi: e => `bonus eylemle ateş üfle: ${e.n} hak (1 saat)` },
  'Gece Ruhu': { yazi: () => 'loş ışıkta ya da karanlıktasın: psişik ve ışıma dışında her hasara direnç' },
});

/* ======================= hesapla: hız, parşömen ve değnek KZ'si ======================= */
{ const _h = hesapla; hesapla = function (ch) {
  const s = _h.apply(this, arguments); if (!s || !ch) return s;
  if (etkiVar(ch, 'Hız Çizmeleri') && !s.asiriYuk) s.hiz *= 2;
  /* parşömen ya da değnekle yapılan büyü kendi KZ ve saldırı bonusunu kullanır */
  const e = !KR_DM && OZ._buyuEk; if (e && e.gnKz) { const f = b => (b ? Object.assign({}, b, { dc: e.gnKz, atak: e.gnAtak == null ? b.atak : e.gnAtak }) : b); s.buyuDC = e.gnKz; s.buyu = f(s.buyu); s.tumBuyu = (s.tumBuyu || []).map(f); }
  return s;
}; }
{ const _k = kaynaklarHesapla; kaynaklarHesapla = function (ch, s) {
  const L = _k.apply(this, arguments), h = s.huner || (() => false); if (s.k24) return L;
  /* Savaş Ustası hüneri alt sınıfla birlikte: ayrı bir d6 */
  if (h('martial adept') && !L.some(r => r.id === 'ustunlukH')) L.push({ id: 'ustunlukH', ad: 'Üstünlük Zarı (Savaş Ustası hüneri)', max: 1, yenilenme: 'kisa', not: 'd6' });
  return L.filter(r => r.id !== 'sifaci'); // Şifacı hakkı kişi başınadır: aşağıda gnSifaci
}; }

/* ======================= avantaj, dezavantaj, dirençler ======================= */
let GN_FIRSAT = false; // DM: çözülen saldırı bir fırsat saldırısı
{ const _sd = saldiriDurumModu; saldiriDurumModu = function (a, b, yakin, ie, hedefAd) {
  const r = _sd.apply(this, arguments), h = KR_DM && hedefAd ? hedefAdla(hedefAd) : null, s = h && h.k ? hesaplaK(h.k) : null, B = b || [];
  const gor = r.av.includes('saldıran görünmez'); // hedef saldıranı göremiyor (gorus.js duyuları düşer)
  if (r.dez.includes('hedef kaçınıyor') && (gor || B.includes('Kör') || B.some(d => HIZ_SIFIR.includes(d)) || (h && h.k && hizEngeli(h.k.ch)))) r.dez = r.dez.filter(n => n !== 'hedef kaçınıyor');
  if (s && gor && !s.k24 && tpHunerVar(s, 'alert')) r.av = r.av.filter(n => n !== 'saldıran görünmez');
  if (s && GN_FIRSAT) { if (tpHunerVar(s, 'speedy')) r.dez.push('Süratli'); if (etkiVar(h.k.ch, 'Hız Çizmeleri')) r.dez.push('Hız Çizmeleri'); }
  return r;
}; }
{ const _de = durumEtkisi; durumEtkisi = function (dz, tur, yet) {
  const r = _de.apply(this, arguments), ch = dz && dz.ch; if (!ch) return r; const A = OZ._zirhAt && OZ._zirhAt.tur === tur ? OZ._zirhAt : null;
  if (tur === 'kurtarma') {
    if (r.av.includes('Kaçınıyor') && (krEtkisiz(dz.durumlar) || hizEngeli(ch))) r.av = r.av.filter(n => n !== 'Kaçınıyor');
    if (A && A.ad === 'Ölüm kurtarması' && K24(ch) && tpHunerVar(hesapla(ch), 'durable')) r.av.push('Dayanıklı');
  }
  if (tur === 'kontrol') {
    const k = krBec(tur, yet || '', A ? A.ad : '').k;
    if (k === 'stealth') { const s = hesapla(ch); if (gnEsya(s, 'elf-cizme')) r.av.push('Elf Çizmeleri'); if (gnEsya(s, 'elf-pelerin')) r.av.push('Elf Pelerini'); }
    if (k === 'perception' && gnGunes(ch)) r.dez.push('güneş ışığı');
  }
  if (tur === 'saldiri' && gnGunes(ch)) r.dez.push('güneş ışığı');
  return r;
}; }
const gnGunesli = s => !s.k24 && tpOzellik(s, 'Güneş Işığı Hassasiyeti');
function gnGunes(ch) { return !!(ch.oyun || {}).gnGunes && gnGunesli(hesapla(ch)); }
{ const _ia = krIrkAv; krIrkAv = function (ch, s, v) {
  const r = _ia.apply(this, arguments); if (r) return r; const D = [...(v.durumlar || []), ...(v.tekrarD || [])], zehirli = D.includes('Zehirlenmiş');
  if (etkiVar(ch, 'Panzehir') && (zehirli || (!K24(ch) && /zehir/i.test(v.tip || '')))) return 'Panzehir';
  if (K24(ch)) return '';
  if (tpHunerVar(s, 'dungeon delver') && /tuza[kğ]/i.test(v.ne || '')) return 'Zindan Kâşifi';
  if (v.buyu && tpHunerVar(s, 'mage slayer')) { const kim = v.kim || (KR_DM && (ES._kurBaglam || {}).kim) || ''; let u = null; if (KR_DM) u = kim ? dmUzaklik(ch.ad, kim) : null; else { const c = tpBaglam(), a = c && mzBen(c), b = mzJeton(kim); u = a && b ? mzMesafe(a, b) : null; } if (u != null && u <= 5) return 'Büyücü Avcısı'; }
  return '';
}; }
/* taşlaşmış zehirlenmez */
{ const _eb = etkiBagisik; etkiBagisik = function (h, d) { const o = d === 'Zehirlenmiş' && h ? (h.k ? h.k.ch.oyun : h.x) : null; return (o && (o.durumlar || []).includes('Taşlaşmış')) || _eb.apply(this, arguments); }; }

/* ======================= dinlenme ======================= */
{ const _ky = kaynakYenile; kaynakYenile = function (ch, s, tur) {
  const o0 = ch.oyun || {}, S = tur !== 'uzun' ? [] : (s.kaynaklar || []).filter(r => /^sarj\d+$/.test(r.id) && /^\d*d\d+/.test(r.not || '')).map(r => [r, r.sayi ? (parseInt((o0.kalan || {})[r.id]) >= 0 ? r.max - parseInt(o0.kalan[r.id]) : 0) : +(o0.kaynak || {})[r.id] || 0]);
  const x = _ky.apply(this, arguments), o = ch.oyun = ch.oyun || {}; delete o.gnSifaci; delete o.gnAsci; if (tur === 'uzun') delete o.gnHiz;
  /* şarjlar şafakta zar kadar döner */
  S.forEach(([r, kul]) => { if (!(kul > 0)) return; const y = Math.max(0, kul - ozIfade(/^\d*d\d+([+-]\d+)?/.exec(r.not)[0]).toplam); if (!y) return; if (r.sayi) o.kalan[r.id] = r.max - y; else o.kaynak[r.id] = y; });
  if (tur === 'uzun' && K24(ch) && ch.irk === 'y_human') o.ilham = 1; // Becerikli
  return x;
}; }

/* ======================= Enerji Direnci Nimeti: tür seçimi ======================= */
const GN_ENERJI = ['asit', 'soğuk', 'ateş', 'yıldırım', 'gök gürültüsü', 'nekrotik', 'zehir', 'psişik', 'ışıma'];
HUNER_SECIM24['boon of energy resistance'] = [['tur', () => 2, 'Direnç türü', () => GN_ENERJI.map(t => [t, t])]];

/* ======================= haritada zorlu arazi ======================= */
const GN_ZOR = ['zor', 'buz', 'su', 'yag', 'ag'];
/* düz hat üzerinde girilen zorlu karelerin ft toplamı */
function gnZorFt(L, x0, y0, x1, y1) {
  const M = (L || []).filter(m => GN_ZOR.includes(m.t)), n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); let t = 0; if (!M.length || !n) return 0;
  for (let i = 1; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); if (M.some(m => x >= m.x && x < m.x + (m.w || 1) && y >= m.y && y < m.y + (m.h || 1))) t += 5; }
  return t;
}
/* Hareketli ve Süratli: Atılma yaptığı turda zorlu arazi yavaşlatmaz; uçan etkilenmez */
const gnZorsuz = (s, atildi) => (s.ucma || 0) > 0 || (atildi && (tpHunerVar(s, 'mobile') || tpHunerVar(s, 'speedy')));
const gnAtilEk = ch => { const s = hesapla(ch); return s.k24 && tpHunerVar(s, 'charger') && hareketHizi(ch, s) ? 10 : 0; }; // tepki.js Atılma düğmesi çağırır

/* ================================================================================= OYUNCU */
if (!KR_DM) {
  /* ---- zorlu arazide yürüme */
  { const _b = hrOySec.birak; hrOySec.birak = function (j, x, y) {
    const c = j.ben && !j.benim ? tpBaglam() : null, t = c && ES.harita && ES.harita.jetonlar.find(z => z.ad === j.ad); if (!t) return _b.apply(this, arguments);
    const zor = gnZorsuz(hesapla(c.ch), (ekoAl(c).ftEk || 0) > 0) ? 0 : gnZorFt(ES.harita.isaretler, t.x, t.y, x, y);
    if (zor && ekoZorunlu()) {
      const ft = Math.max(Math.abs(x - t.x), Math.abs(y - t.y)) * 5, ger = ft * (gnO(c).durumlar || []).includes('Yerde') + ft + zor;
      if (ekoKalanFt(c) < ger) { ekoUyar(`🪨 Zorlu arazi: bu yol ${ger} ft hareket ister, ${ekoKalanFt(c)} ft kaldı.`); hrOyYenile(); return undefined; }
    }
    const r = _b.apply(this, arguments); if (zor) { const E = ekoAl(c); E.ft = (E.ft || 0) + zor; ekoKaydet(c); } return r;
  }; }

  /* ---- isabetten sonra: hünerler, temel zehir */
  const silahsiz = R => !!R.a && R.a.en === 'Unarmed';
  const yakala = (c, s, hdf, ad) => {
    if (s.k24) return krGiris(c, { ad, hdf, yet: 'STR', kz: 8 + s.pb + Math.max(s.mod.STR, TP_SV(s, 'monk') ? s.mod.DEX : -9), durumlar: ['Yakalanmış'], buyu: 'Yakalama', not: 'Hedef GÜÇ ya da ÇEV kurtarmasından iyi olanını atar; senden en çok bir boy büyük olabilir.' });
    const zm = kontrolModu(c, 'athletics'), d = ozD20(yanGures(s), zm.mod, 'kontrol'); ozEkle({ ad: `${ad} → ${hdf[0]}`, toplam: d.toplam, detay: esc(`${d.detay}${zm.not} Atletizm · hedef Atletizm ya da Akrobasi ile karşı koyar`) }); gnYolla({ tur: 'gures', ne: 'yakala', toplam: d.toplam, hedef: hdf });
  };
  YAN_ISABET.push((c, s, R) => {
    const D = [], tur = gnTur(R.b.hasar) || R.tur, hv = k => tpHunerVar(s, k), silah = R.sald === 'melee' || R.sald === 'ranged', not = t => { R.g.detay += `<br><small>${esc(t)}</small>`; };
    if (!R.vur.length) {
      /* Savaş Hüneri Nimeti: ıskayı isabet say */
      if (s.k24 && hv('boon of combat prowess') && yanTurVar(c, 'nimet')) D.push({ yazi: '🏅 Savaş Hüneri: isabet say', not: 'Turda bir kez', is: c2 => { if (!yanTurHak(c2, 'nimet')) return true; if (!OZ.bekleyen[R.gid]) { const K = OZ.ilhamKayit[R.gid]; if (K && K.ds.rHasar) { OZ.bekleyen[R.gid] = { ad: R.ad, hasar: K.ds.rHasar, sald: K.ds.rSald || '', finesse: K.ds.rFinesse !== undefined, kritik: false, hedef: R.iska.slice() }; R.g.detay += `<br><span class="zp-hasar-bekle"><button type="button" class="zp-at ana" data-oz-hasar="${R.gid}">🎲 Hasar at</button></span><!--hs-->`; } } gnYolla({ tur: 'gnIsabet', gid: R.gid, hedef: R.iska.slice(0, 1) }); return true; } });
      return D;
    }
    const V = R.vur.slice(), itD = (id, yazi, ad) => { if (yanTurVar(c, id)) D.push({ yazi, not: 'Turda bir kez; hedef senden en çok bir boy büyük olabilir', is: c2 => { if (yanTurHak(c2, id)) yanItGonder(V.slice(0, 1), 5, ad); } }); };
    if (hv('crusher') && /^ez/.test(tur)) { itD('ezici', '🔨 Ezici: 5 ft it', 'Ezici'); if (R.kritik) { yanVer(c, V, 'Ezici kritik'); not('🔨 Ezici: sıradaki turunun başına dek ona saldırılar avantajlı'); } }
    if (hv('slasher') && /^kes/.test(tur)) { if (yanTurHak(c, 'kesici')) { yanVer(c, V.slice(0, 1), 'Kesici'); not('🗡 Kesici: hızı −10 ft'); } if (R.kritik) { yanVer(c, V, 'Kesici kritik'); not('🗡 Kesici: sıradaki turunun başına dek saldırıları dezavantajlı'); } }
    if (silahsiz(R) && hv('tavern brawler 2024')) itD('meyhane', '🍺 Meyhane Kavgacısı: 5 ft it', 'Meyhane Kavgacısı');
    if (!s.k24 && hv('tavern brawler') && silahsiz(R) && (ekoAl(c).b || 0) < 1) D.push({ yazi: '🍺 Bonus eylemle yakala', is: c2 => { if (!ekoIzin(c2, 'b', 'yakalama')) return false; ekoHarca(c2, 'b', 'Meyhane Kavgacısı'); yakala(c2, hesapla(c2.ch), V.slice(0, 1), '🤼 Yakalama'); return true; } });
    if (s.k24 && hv('grappler') && silahsiz(R) && yanTurVar(c, 'gures')) D.push({ yazi: '🤼 Güreşçi: ayrıca yakala', not: 'Turda bir kez, Saldırı eyleminin silahsız vuruşuyla', is: c2 => { if (yanTurHak(c2, 'gures')) yakala(c2, hesapla(c2.ch), V.slice(0, 1), '🤼 Güreşçi'); } });
    if (s.k24 && hv('charger') && OZ.hucum && R.sald === 'melee') D.push({ yazi: '🐂 Hücumcu: +1d8 yerine 10 ft it', not: 'Hedef senden en çok bir boy büyük olabilir', is: () => { if (!OZ.hucum) return; OZ.hucum = false; yanItGonder(V.slice(0, 1), 10, 'Hücumcu'); } });
    /* silaha sürülen temel zehir */
    if (silah && /^(del|kes)/.test(tur) && etkiVar(c.ch, 'Temel zehir')) {
      if (s.k24) { etkiSil(c.ch, 'Temel zehir'); krGiris(c, { ad: '☠ Temel zehir', hdf: V.slice(0, 1), zar: '1d4 zehir', kritik: R.kritik }); }
      else krGiris(c, { ad: '☠ Temel zehir', hdf: V, yet: 'CON', kz: 10, zar: '1d4 zehir', buyu: 'Temel zehir' });
    }
    return D;
  });

  /* ---- hasar zarı: Delici, Meyhane Kavgacısı 2024, Karşı Konulmaz Hücum Nimeti */
  { const _ke = kritikEkler; kritikEkler = function (c, ifade, sald, kritik) {
    const L = _ke.apply(this, arguments), m = kritik && sald && /^(\d*)d(\d+)/.exec(String(ifade)); if (!m || !/^del/.test(gnTur(ifade)) || !tpHunerVar(hesapla(c.ch), 'piercer')) return L;
    const r = ozIfade('1d' + m[2], false); return L.concat([{ ad: 'Delici', tur: 'delme', toplam: r.toplam, detay: r.detay }]);
  }; }
  { const _ha = ozHasarAt; ozHasarAt = function (gid) { const g = OZ.gecmis.find(x => x.gid === gid); OZ._gnNat = !!(g && g.saldiri && g.saldiri.nat === 20); try { return _ha.apply(this, arguments); } finally { OZ._gnNat = false; } }; }
  { const _hh = ozHasarHesapla; ozHasarHesapla = function (c, ifade, sald, finesse, kritik, gid) {
    const r = _hh.apply(this, arguments); if (!r || !sald || !c || !c.ch) return r; const s = hesapla(c.ch), tur = gnTur(ifade), ad = String(OZ._hasarAd || ''); let f = 0; const N = [];
    const zar = /(\d+)d(\d+)\[([\d,]+)\]/.exec(r.detay || '');
    if (zar && s.k24 && /Silahsız vuruş$/.test(ad) && tpHunerVar(s, 'tavern brawler 2024')) { const n = zar[3].split(',').filter(z => z === '1').length; for (let i = 0; i < n; i++) { const y = ozZar(+zar[2]); f += y - 1; N.push(`🍺 1 yeniden: ${y}`); } }
    /* turda bir kez en düşük delme zarı; ortalamanın altındaysa kendiliğinden yenilenir */
    if (zar && /^del/.test(tur) && tpHunerVar(s, 'piercer') && yanTurVar(c, 'delici')) { const en = Math.min(...zar[3].split(',').map(Number)); if (en <= +zar[2] / 2) { yanTurHak(c, 'delici'); const y = ozZar(+zar[2]); f += y - en; N.push(`🎯 Delici: ${en} yerine ${y}`); } }
    if (OZ._gnNat && s.k24 && tpHunerVar(s, 'boon of irresistible offense')) { const n = s.puan[hunerYet24(s, 'boon of irresistible offense') || (s.puan.DEX > s.puan.STR ? 'DEX' : 'STR')]; f += n; N.push(`🏅 Karşı Konulmaz Hücum +${n}`); }
    if (!N.length) return r;
    r.toplam += f; if (r.parca && r.parca[0]) r.parca[0][0] += f; // direnc.js aynı parça dizisini DM'e gönderir
    r.detay = String(r.detay).replace(/<b>\d+<\/b>/, `<b>${r.toplam}</b>`).replace('</small>', ` · ${esc(N.join(' · '))}</small>`); return r;
  }; }

  /* ---- Büyü Hatırlama Nimeti: 1d4 = yuva seviyesi ise yuva geri gelir */
  { const _by = ozBuyuYap; ozBuyuYap = function (ad, yol, sv) {
    const c = tpBaglam(), n = +sv, izle = c && /^oyun\./.test(String(yol)) && n >= 1 && n <= 4 && K24(c.ch) && tpHunerVar(hesapla(c.ch), 'boon of spell recall'), once = izle ? +yolOku(c.ch, yol) || 0 : 0, r = _by.apply(this, arguments);
    if (izle && (+yolOku(c.ch, yol) || 0) > once) { const z = ozZar(4); if (z === n) yolAyarla(c.ch, yol, once); ozEkle({ ad: '🏅 Büyü Hatırlama', toplam: z, detay: z === n ? `d4[${z}] = yuva seviyesi: yuva harcanmadı` : `d4[${z}]: yuva (${n}. sv) harcandı` }); c.kaydet(); c.yenile(); }
    if (G_D.savasBuyu && G_D.savasBuyu.ad === ad && OZ.gecmis[0] !== G_D.savasBuyu.g0) G_D.savasBuyu = null; return r;
  }; }

  /* ---- iyileşme: Şifacı 2024 (1'ler yeniden), Metanet Nimeti */
  { const _bi = tpBuyuIyiles; tpBuyuIyiles = function (c) { G_D.sifaci = K24(c.ch) && tpHunerVar(hesapla(c.ch), 'healer 2024'); try { return _bi.apply(this, arguments); } finally { G_D.sifaci = false; } }; }
  { const _ks = tpKisiSec; tpKisiSec = function (o, cb) { if (!G_D.sifaci || typeof cb !== 'function') return _ks.apply(this, arguments); return _ks.call(this, o, function () { G_D.birler = true; try { return cb.apply(this, arguments); } finally { G_D.birler = false; } }); }; }
  { const _if = ozIfade; ozIfade = function () { const r = _if.apply(this, arguments); return G_D.birler && !G_D.ic ? (G_D.ic = true, (() => { try { return gnBirler(r); } finally { G_D.ic = false; } })()) : r; }; }
  { const _ko = koSifa; koSifa = function (ch) {
    const z = _ko.apply(this, arguments), c = z && K24(ch) && tpBaglam(); if (!c || c.ch !== ch || !(z.toplam > 0)) return z; const s = hesapla(ch), n = Math.max(0, s.mod.CON);
    return n && tpHunerVar(s, 'boon of fortitude') && yanTurHak(c, 'metanet') ? Object.assign({}, z, { toplam: z.toplam + n, detay: `${z.detay} +${n} Metanet` }) : z;
  }; }

  /* ---- kurtarma kartı: Kalkan Ustası */
  const kalkanli = (c, s, v) => tpHunerVar(s, 'shield master') && c.ch.kalkan && v.etki === 'kurtarma' && v.yet === 'DEX' && !krEtkisiz(ozDurumlar(c.ch).durumlar);
  const kalkanN = s => 2 + Math.max(0, ...(s.buyuluEsyalar || []).filter(e => e.tur === 'kalkan' && (!e.bagGerek || e.bag)).map(e => e.bonus || 0));
  const tepkiVar = c => (ekoAl(c).t || 0) < 1 && !krTepkiYok(c);
  { const _ts = tpSecenekler; tpSecenekler = function (k, c, s) {
    const L = _ts.apply(this, arguments), v = k.v; if (k.bitti || k.gonderildi || !kalkanli(c, s, v)) return L;
    if (!s.k24) L.push(['gnTek', `🛡 Yalnız beni hedefliyor: kurtarmaya +${kalkanN(s)}${k.gnTek ? ' ✓' : ''}`]);
    if (v.yari && v.hasar > 0 && !krKacinma(c.ch, s) && tepkiVar(c)) L.push(['gnSifir', `🛡 Kalkan Ustası: başarırsan tepkiyle hiç hasar alma ${k.gnSifirYok ? '(kapalı)' : '✓'}`]);
    return L;
  }; }
  { const _tt = tpTik; tpTik = function (e) {
    const b = e.target.closest('[data-tp-sec]'), kart = b && b.closest('[data-tp]'), k = kart && TP.kartlar.find(z => z.id === kart.dataset.tp), a = b && b.dataset.tpSec; if (!k) return _tt.apply(this, arguments);
    if (a === 'gnTek') { k.gnTek = !k.gnTek; tpCiz(); return undefined; } if (a === 'gnSifir') { k.gnSifirYok = !k.gnSifirYok; tpCiz(); return undefined; }
    if (a === 'gnBuyu') { savasBuyuSec(k); return undefined; }
    if (a !== 'kurtarma') return _tt.apply(this, arguments); const c = tpBaglam(), s = c && hesapla(c.ch); if (!c || !kalkanli(c, s, k.v)) return _tt.apply(this, arguments);
    G_D.kalkan = { n: !s.k24 && k.gnTek ? kalkanN(s) : 0, sifir: !!k.v.yari && !k.gnSifirYok && !krKacinma(c.ch, s) && tepkiVar(c) }; try { return _tt.apply(this, arguments); } finally { G_D.kalkan = null; }
  }; }
  { const _d = ozD20; ozD20 = function (bonus, mod, tur) { const n = tur === 'kurtarma' && G_D.kalkan ? G_D.kalkan.n : 0; if (!n) return _d.apply(this, arguments); const r = _d.call(this, bonus + n, mod, tur); r.detay += ` (kalkan +${n})`; return r; }; }
  { const _g = esGonder; esGonder = function (conn, m) { return m && m.t === 'tpCevap' && m.secim === 'kurtarma' && G_D.kalkan && G_D.kalkan.sifir ? _g.call(this, conn, Object.assign({}, m, { gnKalkan: 1 })) : _g.apply(this, arguments); }; }
  { const _om = esOyuncuMesaj; esOyuncuMesaj = function (m) {
    if (m && m.t === 'tpBilgi' && m.tur === 'gnKalkan') { const c = tpBaglam(); if (c) { ekoHarca(c, 't', 'Kalkan Ustası'); ozEkle({ ad: '🛡 Kalkan Ustası: hasar yok', toplam: '🛡', detay: 'Kurtarmayı başardın; tepkini harcadın.' }); } return undefined; }
    return _om.apply(this, arguments);
  }; }

  /* ---- Savaş Büyücüsü: fırsat saldırısı yerine 1 eylemlik, tek hedefli büyü */
  const savasBuyuler = s => [...new Set((s.tumBuyu || []).flatMap(b => [...(b.cantripler || []), ...(b.seviyeli || [])].filter(x => x && (x.hazir === undefined || x.hazir)).map(x => x.ad || x)))].filter(a => { const d = BUYU_DETAY[a]; return d && BUYU_BUL[a] && /^1 eylem/i.test(d[0] || '') && !/^Kendisi/i.test(d[1] || '') && !alanBilgi(a) && /büyü saldırısı|kurtarma/i.test(d[4] || ''); });
  function savasBuyuSec(k) {
    const c = tpBaglam(), s = c && hesapla(c.ch); if (!c || !ekoIzin(c, 't', 'Savaş Büyücüsü')) return; const L = savasBuyuler(s); if (!L.length) { alert('Uygun büyün yok: 1 eylemlik ve yalnız o yaratığı hedefleyen bir büyü gerekir.'); return; }
    buyuSecModal('🧙 Savaş Büyücüsü', `Fırsat saldırısı yerine; yalnız ${k.v.kim} hedeflenir, tepkini harcar.`, L, ad => {
      OZ.hedefler = [k.v.kim]; if (typeof esOyuncuSerit === 'function') esOyuncuSerit(); G_D.savasBuyu = { ad, g0: OZ.gecmis[0], zaman: Date.now() }; k.bitti = true; k.sonuc = `✨ ${ad} → ${k.v.kim}`; tpCiz();
      if (BUYU_BUL[ad].seviye) ozBuyuAc(ad); else ozBuyuYap(ad, 'serbest', 0);
    });
  }
  { const _bt = ekoBuyuTur; ekoBuyuTur = function (ad) { return G_D.savasBuyu && G_D.savasBuyu.ad === ad && Date.now() - G_D.savasBuyu.zaman < 120000 ? 't' : _bt.apply(this, arguments); }; }
  { const _fh = tpFirsatHTML; tpFirsatHTML = function (k) {
    const h = _fh.apply(this, arguments), c = tpBaglam(); return k.bitti || k.v.neden || !c || !tpHunerVar(hesapla(c.ch), 'war caster') ? h : h.replace(/<button type="button" class="dugme kucuk" data-tp-sec="gec">/, '<button type="button" class="dugme kucuk" data-tp-sec="gnBuyu">🧙 Büyü yap</button>$&');
  }; }

  /* ---- şifacı çantası */
  const CANTA = /şifacı çantası|healer'?s kit/i, cantaBul = c => ozEkipmanSatirlari(c.ch).findIndex(x => CANTA.test(satirAdet(x).ad));
  const cantaHarca = c => { const i = cantaBul(c), o = gnO(c); if (i < 0) return ''; o.gnCanta = (+o.gnCanta || 0) + 1; if (o.gnCanta < 10) return ` · çantada ${10 - o.gnCanta} kullanım`; o.gnCanta = 0; ozSatirAzalt(c.ch, i); return ' · çanta bitti'; };
  const cantaVar = c => cantaBul(c) >= 0 || (alert('Ekipmanında şifacı çantası yok.'), false);
  function dengele(c) {
    const s = hesapla(c.ch), hn = !s.k24 && tpHunerVar(s, 'healer'); if (!cantaVar(c) || !ekoIzin(c, 'e', 'şifacı çantası')) return;
    tpKisiSec({ baslik: '🩹 Kimi dengeliyorsun?', aciklama: `Eylem: 0 CP'deki birini Tıp kontrolü olmadan dengeler.${hn ? ' Şifacı: ayrıca 1 CP kazanır.' : ''}`, benDahil: false, disi: true }, sec => {
      const kal = cantaHarca(c), gitti = gnYolla(hn ? { tur: 'iyiles', miktar: 1, hedef: [sec[0]], ad: '🩹 Şifacı' } : { tur: 'gnDengele', hedef: [sec[0]] }); ekoHarca(c, 'e', 'Şifacı çantası');
      ykBitir(c, { ad: `🩹 ${sec[0]}: ${hn ? '1 CP ile ayıldı' : 'dengelendi'}`, toplam: hn ? '+1' : '🩹', detay: esc(`${gitti ? 'DM\'e gitti' : 'elle işaretleyin'}${kal}`) });
    });
  }
  /* 2014 Şifacı: her yaratık dinlenme başına bir kez */
  function sifaci14(c, s) {
    if (!cantaVar(c) || !ekoIzin(c, 'e', 'Şifacı')) return; const benAd = c.ch.ad || 'Ben';
    tpKisiSec({ baslik: '🩹 Şifacı: kime?', aciklama: 'Eylem, bir çanta kullanımı: 1d6 + 4 + hedefin can zarı sayısı. Her yaratık dinlenene kadar bir kez.', benDahil: true }, sec => {
      const ad = sec[0], o = gnO(c), K = o.gnSifaci = o.gnSifaci || {}; if (K[ad]) { alert(`${ad} son dinlenmeden beri bu iyileştirmeyi zaten aldı.`); return; }
      const ben = ad === benAd, sv = ben ? s.toplamSeviye : parseInt(prompt(`${ad} kaçıncı seviye? (can zarı sayısı)`, String(s.toplamSeviye))); if (!(sv > 0)) return;
      K[ad] = 1; const z = ozIfade(`1d6+${4 + sv}`), kal = cantaHarca(c), son = ben ? gnIyiles(c, s, z.toplam) : gnYolla({ tur: 'iyiles', miktar: z.toplam, hedef: [ad], ad: '🩹 Şifacı' }) ? 'CP\'sine eklendi' : 'elle ekleyin'; ekoHarca(c, 'e', 'Şifacı');
      ykBitir(c, { ad: `🩹 Şifacı → ${ad}`, toplam: '+' + z.toplam, detay: esc(`${z.detay} · ${son}${kal}`) });
    });
  }
  /* 5.5 Şifacı: hedef can zarı harcar */
  function sifaci24(c, s) {
    if (!cantaVar(c)) return; const benAd = c.ch.ad || 'Ben';
    tpKisiSec({ baslik: '🩹 Savaş hekimi: kime?', aciklama: `Eylem, bir çanta kullanımı: 5 ft içindeki biri bir Can Zarı harcar, zar + ${s.pb} iyileşir (1'ler yeniden atılır).`, benDahil: true }, sec => {
      const ad = sec[0], ben = ad === benAd, o = gnO(c), kl = o.canZari === '' || o.canZari == null ? s.toplamSeviye : +o.canZari; if (ben && kl < 1) { alert('Can zarın kalmadı.'); return; } if (!ekoIzin(c, 'e', 'Şifacı')) return; ekoHarca(c, 'e', 'Şifacı'); const kal = cantaHarca(c);
      if (ben) { o.canZari = kl - 1; const z = gnBirler(ozIfade(`1d${o24CanZar(s)}+${s.pb}`)); return ykBitir(c, { ad: '🩹 Savaş hekimi', toplam: '+' + z.toplam, detay: esc(`${z.detay} · ${gnIyiles(c, s, z.toplam)} · can zarı ${o.canZari}${kal}`) }); }
      const g = gnYolla({ tur: 'gnSifa24', hedef: [ad] }); return ykBitir(c, { ad: `🩹 Savaş hekimi → ${ad}`, toplam: '🩹', detay: esc(`${g ? 'DM hedefin can zarını atıyor' : `hedef can zarını atar, +${s.pb}`}${kal}`) });
    });
  }

  /* ---- iksir, zehir, serpilen eşyalar */
  const SERP = [[/demir diken|caltrops/i, { ad: '📍 Demir dikenler', kz: 15, zar: '1 delme', not14: 'Başaramayan durur; 1 CP iyileşene dek hızı −10 ft.', not24: 'Başaramayanın hızı sonraki turunun başına dek 0.' }], [/^bilye|ball bearing/i, { ad: '⚪ Bilyeler', kz: 10, durumlar: ['Yerde'], not14: 'Yarı hızla yürüyen etkilenmez.', not24: '' }], [/av kapanı|hunting trap/i, { ad: '🪤 Av kapanı', kz: 13, zar: '1d4 delme', not14: 'Başaramayan durur; KZ 13 GÜÇ ile kurtulana dek 3 ft\'ten uzağa gidemez.', not24: 'Hızı sonraki turunun başına dek 0; KZ 13 GÜÇ (Atletizm) ile kurtulana dek 3 ft\'ten uzağa gidemez.' }]];
  const serp = ad => (SERP.find(x => x[0].test(ad)) || [])[1], IKSIR = [[/panzehir|antitoxin/i, 'Panzehir', 0], [/temel zehir|zehir şişesi|basic poison/i, 'Temel zehir', 0], [/ateş direnci|fire resistance/i, 'Ateş Direnci İksiri', 0], [/ateş nefesi|fire breath/i, 'Ateş Nefesi İksiri', 3]], parsomen = ad => /parşömen|scroll/i.test(ad) && /büyü|spell|cantrip|\d\s*\.\s*s[ev]/i.test(ad);
  { const _st = ozSarfTur; ozSarfTur = function (x) { const r = _st.apply(this, arguments); if (r || /^✨/.test(x)) return r; const ad = satirAdet(x).ad; return CANTA.test(ad) || serp(ad) || IKSIR.some(y => y[0].test(ad)) ? 'sarf' : r; }; }
  { const _sk = ozSarfKullan; ozSarfKullan = function (i) {
    const c = tpBaglam(), x = c && ozEkipmanSatirlari(c.ch)[i]; if (!x) return _sk.apply(this, arguments); const ad = satirAdet(x).ad, k24 = K24(c.ch);
    if (CANTA.test(ad)) return dengele(c); if (parsomen(ad)) return parsomenYap(c, x);
    const I = IKSIR.find(y => y[0].test(ad)), S = serp(ad), azalt = () => { const L = ozEkipmanSatirlari(c.ch), j = L[i] === x ? i : L.indexOf(x), n = j >= 0 ? ozSatirAzalt(c.ch, j) : 0; return n > 0 ? 'kalan ' + n : 'bitti'; };
    if (I) { const eko = k24 ? 'b' : 'e'; if (!ekoIzin(c, eko, ad)) return undefined; etkiKendim(c, I[1], I[2]); ekoHarca(c, eko, ad); return ykBitir(c, { ad: `🧪 ${ad}`, toplam: '✓', detay: esc(`${etkiYazi({ etki: true, ad: I[1], n: I[2] })} · ${azalt()}`) }); }
    if (S) { if (!OZ.hedefler.length) { if (!ekoIzin(c, 'e', ad)) return undefined; ekoHarca(c, 'e', ad); return ykBitir(c, { ad: `${S.ad} serildi`, toplam: '✓', detay: esc(`Giren KZ ${S.kz} ÇEV kurtarması yapar. ${k24 ? S.not24 : S.not14} Biri girince onu hedef seçip yeniden kullan · ${azalt()}`) }); } return krGiris(c, { ad: S.ad, yet: 'DEX', kz: S.kz, zar: S.zar, durumlar: S.durumlar || [], buyu: S.ad, not: k24 ? S.not24 : S.not14 }); }
    return _sk.apply(this, arguments);
  }; }

  /* ---- büyü parşömeni: yuva harcanmaz, KZ ve saldırı parşömenin seviyesinden */
  const PARS = [[13, 5], [13, 5], [13, 5], [15, 7], [15, 7], [17, 9], [17, 9], [18, 10], [18, 10], [19, 11]];
  function parsomenYap(c, satir) {
    const ad = satirAdet(satir).ad, s = hesapla(c.ch), belli = tpBuyuAdBul(ad), m = /(\d)\s*\.\s*s[ev]/i.exec(ad), sv = belli ? BUYU_BUL[belli].seviye : m ? +m[1] : /cantrip/i.test(ad) ? 0 : 1; if (!PARS[sv]) return;
    const S = new Set([c.ch.sinif, ...(c.ch.ekSiniflar || []).map(z => z.sinif)].map(k => ({ bard: 'B', cleric: 'C', druid: 'D', paladin: 'P', ranger: 'R', sorcerer: 'S', warlock: 'K', wizard: 'W' })[k]).filter(Boolean)), uygun = a => [...String(BUYU_BUL[a].siniflar || '')].some(z => S.has(z)), L = (belli ? [belli] : BUYULER.filter(b => b.seviye === sv).map(b => b.ad)).filter(uygun);
    if (!L.length) { alert('Bu parşömeni kullanamazsın: büyü, sınıflarından birinin listesinde olmalı.'); return; }
    const yap = a => {
      const tur = ekoBuyuTur(a); if (tur && !ekoIzin(c, tur, a)) return; const bitir = () => { const j = ozEkipmanSatirlari(c.ch).indexOf(satir); if (j >= 0) ozSatirAzalt(c.ch, j); c.kaydet(); c.yenile(); ozPanel(); };
      const B = (s.tumBuyu || []).filter(b => !b.sadeceIrk), en = Math.max(0, ...B.flatMap(b => (b.yuvalar || []).map((n, i) => (n > 0 ? i + 1 : 0)).concat(b.pakt ? b.pakt.seviye || 0 : 0)));
      if (sv > en && sv > 0) { const d = ozD20(Math.max(0, ...B.map(b => s.mod[b.yetenek] || 0)), 'normal', 'kontrol'), ok = d.toplam >= 10 + sv; ozEkle({ ad: '📜 Parşömen: büyü yeteneği kontrolü', toplam: d.toplam, detay: esc(`${d.detay} · KZ ${10 + sv} → ${ok ? 'başarılı' : 'başarısız: parşömen boşa gitti'}`) }); if (!ok) { if (tur) ekoHarca(c, tur, 'Parşömen'); bitir(); return; } }
      buyuHakla(a, sv, bitir, { gnKz: PARS[sv][0], gnAtak: PARS[sv][1], sv });
    };
    if (belli) yap(belli); else buyuSecModal('📜 ' + ad, `Parşömende yazan büyüyü seç. KZ ${PARS[sv][0]}, saldırı +${PARS[sv][1]}; yuva harcanmaz.`, L, yap);
  }

  /* ---- değnekler ve asa */
  function degnek(c, s, i) {
    const e = (s.buyuluEsyalar || [])[i], r = (s.kaynaklar || []).find(x => x.id === 'sarj' + i); if (!e || !r) return; const kl = ykKalan(c, r), id = e.katalog.id;
    const yap = (ad, sv, n, ek) => {
      if (n > kl) { alert(`Yeterli şarj yok (${n} gerekir, ${kl} kaldı).`); return; } if (!ekoIzin(c, 'e', ad)) return;
      buyuHakla(ad, sv, () => { ykHarca(c, r, n); let not = `kalan ${ykKalan(c, r)}/${r.max}`; if (ykKalan(c, r) <= 0) { const z = ozZar(20); not += ` · son şarj: d20[${z}]${z === 1 ? ' → eşya yok oldu, listeden silin' : ''}`; } ozEkle({ ad: `🪄 ${r.ad}: −${n}`, toplam: '−' + n, detay: esc(not) }); c.kaydet(); c.yenile(); ozPanel(); }, Object.assign({ sv, tur: 'e' }, ek));
    };
    if (kl < 1) { alert('Şarj kalmadı.'); return; } const sor = (t, en) => { const n = parseInt(prompt(t, '1')); return n >= 1 && n <= en ? n : 0; };
    if (id === 'fuze-degnek') { const n = sor(`Kaç şarj? (1–${kl}; her ek şarj büyüyü 1 seviye artırır)`, kl); if (n) yap('Magic Missile', n, n); }
    if (id === 'atestopu-degnek') { const n = sor(`Kaç şarj? (1–${Math.min(7, kl)}; 1 şarj 3. seviye, her ek şarj +1)`, Math.min(7, kl)); if (n) yap('Fireball', 2 + n, n, { gnKz: 15 }); }
    if (id === 'iyilesme-asa') buyuSecModal('🪄 İyileştirme Asası', `Cure Wounds: seviye başına 1 şarj (en çok 4). Lesser Restoration 2, Mass Cure Wounds 5. Kalan ${kl}.`, ['Cure Wounds', 'Lesser Restoration', 'Mass Cure Wounds'], ad => { if (ad === 'Cure Wounds') { const n = sor(`Kaç şarj? (1–${Math.min(4, kl)})`, Math.min(4, kl)); if (n) yap(ad, n, n); } else yap(ad, ad === 'Mass Cure Wounds' ? 5 : 2, ad === 'Mass Cure Wounds' ? 5 : 2); });
  }

  /* ---- panel düğmeleri */
  { const _sp = scPanelHTML; scPanelHTML = function (c, s, d) {
    let h = _sp.apply(this, arguments), b = ''; const o = c.ch.oyun || {}, E = ekoAl(c);
    (s.buyuluEsyalar || []).forEach((e, i) => { const id = e.katalog && e.katalog.id, r = ['fuze-degnek', 'atestopu-degnek', 'iyilesme-asa'].includes(id) && (s.kaynaklar || []).find(x => x.id === 'sarj' + i); if (r) b += d('sc:gnDegnek:' + i, `🪄 ${esc(e.ad.replace(/ \(.*\)/, ''))} <small>${ykKalan(c, r)}/${r.max}</small>`, 'Eylem: şarjla büyü yap', ykKalan(c, r) < 1); });
    if (gnEsya(s, 'hiz-cizme')) { const ac = !!etkiVar(c.ch, 'Hız Çizmeleri'); b += d('sc:gnHiz', `👢 Hız Çizmeleri${ac ? ' (açık)' : ''}`, 'Bonus eylem: 10 dakika hızın iki katı, sana fırsat saldırıları dezavantajlı; uzun dinlenmede yenilenir', !ac && !!o.gnHiz, ac); }
    const n = etkiVar(c.ch, 'Ateş Nefesi İksiri'); if (n) b += d('sc:gnNefes', `🔥 Ateş üfle <small>${n.n}</small>`, 'Bonus eylem: 30 ft içindeki bir hedef, KZ 13 ÇEV, 4d6 ateş (başarırsa yarı)', false);
    if (b) h += gnGrup('✨ Eşyalar') + b;
    if (gnGunesli(s)) h += d('sc:gnGunes', '☀ Doğrudan güneş', 'Sen, hedefin ya da baktığın şey doğrudan güneş altındaysa açın: saldırıların ve görmeye dayalı Algı kontrollerin dezavantajlı', false, !!o.gnGunes);
    return h;
  }; }
  { const _hu = hunerEkHTML; hunerEkHTML = function (c, s, d) {
    let h = _hu.apply(this, arguments); const hv = k => tpHunerVar(s, k);
    if (!s.k24) {
      if (hv('healer')) h += d('sc:gnSifaci', '🩹 Şifacı', 'Eylem, bir çanta kullanımı: 1d6 + 4 + hedefin can zarı sayısı CP. Her yaratık dinlenene kadar bir kez.', false);
      if (hv('dungeon delver')) h += d('sc:gnBilgi', '🕳 Zindan Kâşifi', 'Tuzak kurtarmaların avantajlı (adında "tuzak" geçen etkide otomatik) ve tuzak hasarına dirençlisin (DM yarıya indirir); gizli kapı aramada avantaj.', false, true);
      if (hv('grappler')) h = h.replace('Yakaladığın (Yakalanmış) hedefe saldırılarda avantaj: hedef tekse otomatik', '$&. Eylemle yeni bir yakalama kontrolü daha: kazanırsan sen de o da Kısıtlanmış olursunuz (sabitleme)');
    }
    if (hv('mounted combatant')) h = h.replace('Hedefin boyutunu siz kontrol edin.', '$& Bineğine gelen saldırıyı üstüne alabilirsin; bineğin yarı hasarlı ÇEV kurtarmasında Kaçınma kazanır (DM uygular).');
    return h;
  }; }
  { const _sy = scYap; scYap = function (c, s, id, alt) {
    const o = gnO(c);
    if (id === 'gnBilgi') { ozPanel(); return undefined; }
    if (id === 'gnSifaci') return sifaci14(c, s);
    if (id === 'gnDegnek') return degnek(c, s, +alt);
    if (id === 'gnGunes') { o.gnGunes = !o.gnGunes; c.kaydet(); ozPanel(); return undefined; }
    if (id === 'gnHiz') { if (etkiVar(c.ch, 'Hız Çizmeleri')) { etkiSil(c.ch, 'Hız Çizmeleri'); c.kaydet(); c.yenile(); ozPanel(); return undefined; } if (o.gnHiz || !ekoIzin(c, 'b', 'Hız Çizmeleri')) return undefined; ekoHarca(c, 'b', 'Hız Çizmeleri'); o.gnHiz = 1; etkiKendim(c, 'Hız Çizmeleri'); return ykBitir(c, { ad: '👢 Hız Çizmeleri', toplam: '×2', detay: esc(`Hızın ${hesapla(c.ch).hiz} ft (10 dakika)`) }); }
    if (id === 'gnNefes') { const e = etkiVar(c.ch, 'Ateş Nefesi İksiri'); if (!e) return undefined; if (OZ.hedefler.length !== 1) { alert('Önce 30 ft içinde tek bir hedef seç.'); return undefined; } if (!ekoIzin(c, 'b', 'Ateş üfleme')) return undefined; ekoHarca(c, 'b', 'Ateş üfleme'); krGiris(c, { ad: '🔥 Ateş Nefesi', yet: 'DEX', kz: 13, zar: '4d6 ateş', yari: true, buyu: 'Ateş Nefesi İksiri' }); if (--e.n < 1) etkiSil(c.ch, 'Ateş Nefesi İksiri'); c.kaydet(); c.yenile(); ozPanel(); return undefined; }
    if (id === 'canZari' && s.k24 && tpHunerVar(s, 'chef') && !o.gnAsci) { const g0 = OZ.gecmis[0], r = _sy.apply(this, arguments), g = OZ.gecmis[0]; if (g !== g0 && /Can zarı/.test(g.ad)) { const s2 = hesapla(c.ch), z = ozIfade('1d8'); o.gnAsci = 1; g.toplam = '+' + ((parseInt(g.toplam) || 0) + z.toplam); g.detay += esc(` · 🍲 Aşçı +${z.detay} · ${gnIyiles(c, s2, z.toplam)}`); c.kaydet(); c.yenile(); ozPanel(); } return r; }
    return _sy.apply(this, arguments);
  }; }
  /* 5.5 hünerleri: "Hünerler" grubuna */
  { const _e = eylem24; eylem24 = function (c, s) {
    const L = _e.apply(this, arguments), G = '🏅 Hünerler', hv = k => tpHunerVar(s, k), o = c.ch.oyun || {}, ekle = x => L.push(Object.assign({ grup: G, not: '' }, x));
    if (hv('healer 2024')) ekle({ id: 'gnhekim', ad: '🩹 Savaş hekimi', not: `Şifacı çantasıyla (eylem): 5 ft içindeki biri bir Can Zarı harcar, zar + ${s.pb} iyileşir`, yap: () => { sifaci24(c, s); return false; } });
    if (hv('musician')) ekle({ id: 'gnmuzik', ad: '🎶 Cesaret Şarkısı', not: `Kısa ya da uzun dinlenme sonunda: ${s.pb} dostuna Kahramanca İlham`, yap: () => { tpKisiSec({ baslik: '🎶 Kimlere Kahramanca İlham?', aciklama: 'Kısa ya da uzun dinlenmeyi bitirince.', benDahil: false, coklu: true, max: s.pb }, sec => { const g = gnYolla({ tur: 'gnIlham', hedef: sec.slice(0, s.pb) }); ykBitir(c, { ad: `🎶 Kahramanca İlham → ${sec.join(', ')}`, toplam: '✨', detay: g ? 'DM\'e gitti' : 'elle işaretleyin' }); }); return false; } });
    if (hv('chef')) ekle({ id: 'gnasci', ad: '🍲 Kısa dinlenme yemeği', not: `Kısa dinlenmede Can Zarı harcayan ${4 + s.pb} yaratığa kadar: +1d8 CP`, yap: () => { tpKisiSec({ baslik: '🍲 Kimler yedi?', aciklama: 'Bu kısa dinlenmede en az bir Can Zarı harcayanlar. Seninki can zarı atınca kendiliğinden eklenir.', benDahil: false, coklu: true, max: 4 + s.pb }, sec => { const T = sec.map(a => { const z = ozIfade('1d8'); return `${a} +${z.toplam}${gnYolla({ tur: 'iyiles', miktar: z.toplam, hedef: [a], ad: '🍲 Aşçı' }) ? '' : ' (elle ekleyin)'}`; }); ykBitir(c, { ad: '🍲 Kısa dinlenme yemeği', toplam: '1d8', detay: esc(T.join(' · ')) }); }); return false; } });
    if (hv('alert 2024')) ekle({ id: 'gntetik', ad: '⚡ İnisiyatif değiş', not: 'İnisiyatif atıldıktan hemen sonra gönüllü bir dostunla sıranı değiştirirsin (ikiniz de etkisiz değilken)', yap: () => { if (!gnBagli()) { alert('Oturuma bağlı değilsin; sırayı DM değiştirsin.'); return false; } tpKisiSec({ baslik: '⚡ Kiminle sıra değişeceksin?', benDahil: false }, sec => { gnYolla({ tur: 'gnIniDegis', hedef: [sec[0]] }); }); return false; } });
    if (hv('boon of speed')) ekle({ id: 'gnsurat', ad: '💨 Geri Çekilme', eko: 'b', not: 'Bu tur fırsat saldırısına yol açmazsın; yakalanmışsan kurtulursun', yap: () => { tpGeriIsaretle(); const p = gnO(c); if ((p.durumlar || []).includes('Yakalanmış')) { p.durumlar = p.durumlar.filter(d => d !== 'Yakalanmış'); delete p.yakalayan; delete p.yakKz; } } });
    if (hv('boon of dimensional travel')) ekle({ id: 'gnboyut', ad: '🌀 Işınlan (30 ft)', not: 'Saldırı ya da Büyü eyleminden hemen sonra, gördüğün boş bir yere; jetonunu oraya taşı' });
    if (hv('boon of the night spirit')) { ekle({ id: 'gngece', ad: '🌑 Gölgelere karış', eko: 'b', gorunmez: { biter: 'saldiri' }, not: 'Loş ışık ya da karanlıkta: Görünmez olursun; eylem, bonus eylem ya da tepki alınca biter' }); ekle({ id: 'gnlos', ad: `🌘 Loş ışıktayım${etkiVar(c.ch, 'Gece Ruhu') ? ' (açık)' : ''}`, not: 'Loş ışık ya da karanlıktayken açık tut: psişik ve ışıma dışında her hasara direnç', yap: () => { if (etkiVar(c.ch, 'Gece Ruhu')) etkiSil(c.ch, 'Gece Ruhu'); else etkiKendim(c, 'Gece Ruhu'); c.kaydet(); c.yenile(); ozPanel(); return false; } }); }
    return L;
  }; }
  /* Gölgelere karışma: eylem, bonus eylem ya da tepki harcanınca biter (verildiği bonus eylem sayılmaz) */
  { const _eh = ekoHarca; ekoHarca = function (c) { const r = _eh.apply(this, arguments), g = c && (c.ch.oyun || {}).gorunmez; if (g && /Gölgelere karış/.test(g.ad)) gorunmezBitir(c, 'Eylem, bonus eylem ya da tepki kullandın.'); return r; }; }
}

/* ================================================================================= DM */
if (KR_DM) {
  const yaz = (kim, ne, detay, toplam) => { kayitEkle({ kim, ne, detay: detay || '', toplam: toplam || '✓', oyuncu: true }); ES.cizBekle = true; };
  /* ---- oyuncudan gelen istekler */
  { const _ev = tpDmEtkiVer; tpDmEtkiVer = function (b, m) {
    if (!m || !/^gn/.test(String(m.tur))) return _ev.apply(this, arguments);
    const k = esDmKarakter(b.esId); if (!k) return undefined; const s = hesaplaK(k), kim = k.ch.ad || 'Oyuncu', H = (Array.isArray(m.hedef) ? m.hedef : []).slice(0, 10).map(a => hedefAdla(String(a).slice(0, 60))).filter(Boolean), h = H[0];
    if (m.tur === 'gnIsabet') {
      const gid = String(m.gid || '').slice(0, 40), R = (ES.isabetler || {})[b.esId + ':' + gid], z = Array.isArray(R) && h && R.find(x => x.ad === h.ad), t = `${dm.ini.tur}:${dm.ini.sira}`; if (!z || z.vurdu || z.kurtarma || !s.k24 || !tpHunerVar(s, 'boon of combat prowess')) return undefined;
      ES.gnNimet = ES.gnNimet || {}; if (dm.ini.liste.length && ES.gnNimet[b.esId] === t) return undefined; ES.gnNimet[b.esId] = t; z.vurdu = true; z.yariIska = false;
      esGonder(b.conn, { t: 'isabet', gid, sonuc: R.map(x => ({ ad: x.ad, vurdu: x.vurdu, kritik: x.kritik })) }); yaz(kim, `🏅 Savaş Hüneri → ${h.ad}: ıska isabete döndü`); return undefined;
    }
    if (m.tur === 'gnDengele') {
      if (!h || !h.k) return undefined; const o = h.k.ch.oyun = h.k.ch.oyun || {}; if (mevcutHP(h.k, hesaplaK(h.k)) > 0 || o.olumF >= 3) { yaz(kim, `🩹 ${h.ad} dengelenemedi`, o.olumF >= 3 ? 'ölmüş' : '0 CP\'de değil', '✗'); return undefined; }
      o.olumB = 3; o.olumF = 0; yaz(kim, `🩹 ${h.ad} dengelendi`, 'şifacı çantası; hasar alırsa denge bozulur', '🩹'); return undefined;
    }
    if (m.tur === 'gnSifa24') {
      if (!h || !h.k || !s.k24 || !tpHunerVar(s, 'healer 2024')) return undefined; const o = h.k.ch.oyun = h.k.ch.oyun || {}, hs = hesaplaK(h.k), kl = o.canZari === '' || o.canZari == null ? hs.toplamSeviye : +o.canZari; if (kl < 1) { yaz(kim, `🩹 ${h.ad}: can zarı kalmamış`, '', '✗'); return undefined; }
      o.canZari = kl - 1; const z = gnBirler(ozIfade(`1d${o24CanZar(hs)}+${s.pb}`)); hedefIyiles(h, z.toplam); yaz(kim, `🩹 Savaş hekimi → ${h.ad}: +${z.toplam} CP`, `${z.detay} · kalan can zarı ${o.canZari}`, '+' + z.toplam); return undefined;
    }
    if (m.tur === 'gnIlham') {
      if (!s.k24 || !tpHunerVar(s, 'musician')) return undefined; const L = H.filter(x => x.k && x.k !== k).slice(0, s.pb); L.forEach(x => { (x.k.ch.oyun = x.k.ch.oyun || {}).ilham = 1; }); if (L.length) yaz(kim, `🎶 Kahramanca İlham → ${L.map(x => x.ad).join(', ')}`, 'Müzisyen', '✨'); return undefined;
    }
    if (m.tur === 'gnIniDegis') {
      const I = dm.ini, a = I.liste.find(x => x.kid === k.id), c = h && h.k ? I.liste.find(x => x.kid === h.k.id) : null; if (!a || !c || a === c || !s.k24 || !tpHunerVar(s, 'alert 2024') || (I.tur || 1) > 1 || I.gnDegis) return undefined;
      if (krEtkisiz(kDurum(k).durumlar) || krEtkisiz(kDurum(h.k).durumlar)) return undefined;
      const i = I.liste.indexOf(a), j = I.liste.indexOf(c); [a.deger, c.deger] = [c.deger, a.deger]; I.liste[i] = c; I.liste[j] = a; I.gnDegis = 1; yaz(kim, `⚡ Tetikte: ${h.ad} ile sıra değişti`, `${a.deger} ↔ ${c.deger}`, '⚡'); dmKaydet(); return undefined;
    }
    return undefined;
  }; }
  /* ---- Savunmacı Düellocu (5.5): bonus sıradaki turunun başına dek yakın saldırılara karşı sürer; Kalkan Ustası */
  { const _dc = tpDmCevap; tpDmCevap = function (b, m) {
    const P = m && TP.bekleyen[m.id]; if (!P || P.esId !== b.esId) return _dc.apply(this, arguments); const k = kBul(P.kid);
    if (m.secim === 'duellocu' && P.tur === 'saldiri' && k && K24(k.ch) && tpHunerVar(hesaplaK(k), 'defensive duelist')) { const r = _dc.apply(this, arguments); yanKur({ k, ad: k.ch.ad }, 'Savunmacı Düellocu', { kim: k.ch.ad, esId: b.esId, n: hesaplaK(k).pb }); return r; }
    if (m.secim === 'kurtarma' && m.gnKalkan && k && k.ch.kalkan && P.etki === 'kurtarma' && P.yet === 'DEX' && P.yari && P.hasar > 0 && !m.oto && +m.toplam >= P.kz && tpHunerVar(hesaplaK(k), 'shield master')) { P.yari = false; esGonder(b.conn, { t: 'tpBilgi', tur: 'gnKalkan' }); yaz(k.ch.ad, '🛡 Kalkan Ustası: tepkiyle hasar yok', '', '🛡'); }
    return _dc.apply(this, arguments);
  }; }
  const duello = h => (h && h.k && yanL(yanO(h)).find(e => e.ad === 'Savunmacı Düellocu')) || null;
  let eylemNo = -1; document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-eylem="sirEylem"]'); if (t) { eylemNo = +t.dataset.e; setTimeout(() => { eylemNo = -1; }, 0); } }, true);
  { const _hc = hedefCoz; hedefCoz = function () {
    const h = _hc.apply(this, arguments), e = eylemNo >= 0 ? duello(h) : null; if (!e) return h; const x = dm.ini.liste[dm.ini.sira], y = x && x.yad ? yaratikBul(x.yad) : null, a = y && (y.eylemler || [])[eylemNo];
    if (a && /yakın/i.test(a[1] || '')) h.zs = (parseInt(h.zs) || 0) + (+e.n || 0); return h;
  }; }
  /* ---- fırsat saldırısı: Süratli, Hız Çizmeleri, Savunmacı Düellocu */
  { const _df = tpDmFirsat; tpDmFirsat = function (yAd, hAd, satir) { // satır yoksa fırsat değil, karşı saldırıdır (kural_yaratik.js)
    const h = hedefAdla(hAd), e = duello(h), o = e && h.k.ch.oyun; if (e) o.zsEk = (Array.isArray(o.zsEk) ? o.zsEk : []).concat([{ ad: 'gnDuello', ek: +e.n || 0 }]);
    GN_FIRSAT = !!satir; try { return _df.apply(this, arguments); } finally { GN_FIRSAT = false; if (e) o.zsEk = (o.zsEk || []).filter(z => z.ad !== 'gnDuello'); }
  }; }
  /* ---- dirençler */
  { const _od = oyuncuDirencleri; oyuncuDirencleri = function (k) {
    const L = _od.apply(this, arguments), ch = k.ch; if (etkiVar(ch, 'Ateş Direnci İksiri')) L.push({ t: ['ateş'], ad: 'Ateş Direnci İksiri' }); if (!K24(ch)) return L; const s = hesaplaK(k);
    if (tpHunerVar(s, 'boon of energy resistance')) { const t = HS24(ch, 'boon of energy resistance', 'tur', 2).flatMap(x => hasarTurleri(x)); if (t.length) L.push({ t, ad: 'Enerji Direnci Nimeti' }); }
    if (etkiVar(ch, 'Gece Ruhu') && tpHunerVar(s, 'boon of the night spirit')) L.push({ t: ['ezici', 'delici', 'kesici', 'ateş', 'soğuk', 'asit', 'zehir', 'nekrotik', 'şimşek', 'gök gürültüsü', 'güç'], ad: 'Gece Ruhu' });
    return L;
  }; }
  /* Karşı Konulmaz Hücum Nimeti: ezme, delme, kesme direnci yok sayılır */
  { const _dh = direncHesapla; direncHesapla = function (h, mk, b) {
    const v = b && b.kim && !b.yoksay && h && !h.k ? hedefAdla(b.kim) : null; if (!v || !v.k || !K24(v.k.ch) || !tpHunerVar(hesaplaK(v.k), 'boon of irresistible offense')) return _dh.apply(this, arguments);
    const t = (b.parca || []).flatMap(p => hasarTurleri(p && p[1])).find(x => ['ezici', 'delici', 'kesici'].includes(x)); return t ? _dh.call(this, h, mk, Object.assign({}, b, { yoksay: t })) : _dh.apply(this, arguments);
  }; }
  /* ---- Metanet Nimeti: başkasından gelen iyileşme (geri almalar sayılmaz) */
  let geri = false; { const _hg = hedefGeri; hedefGeri = function () { const e = geri; geri = true; try { return _hg.apply(this, arguments); } finally { geri = e; } }; }
  { const _hi = hedefIyiles; hedefIyiles = function (h, n) {
    if (!geri && n > 0 && h && h.k && K24(h.k.ch)) { const s = hesaplaK(h.k), con = s.mod.CON; if (con > 0 && tpHunerVar(s, 'boon of fortitude') && mevcutHP(h.k, s) < s.hp && yanTurHak(h.k, 'metanet')) { n += con; yaz(h.ad, `🏅 Metanet Nimeti: +${con} CP`, '', '+' + con); } }
    return _hi.call(this, h, n);
  }; }
  /* ---- yağ: 2014'te isabet, 5.5'te başarısız kurtarma yağlar; ateş hasarı gelince +5 */
  const YAG = /(^|\s)yağ( şişesi)?$|^oil\b/i, yagla = (ad, kim, esId) => { const h = hedefAdla(ad); if (h && yanKur(h, 'Yağlı', { kim, esId, ek: { kalanTur: 10 } })) yaz(h.ad, '🛢 Yağlandı', 'ateş hasarı alırsa 5 ateş daha', '🛢'); };
  { const _ke = tpKurtarmaEtki; tpKurtarmaEtki = function (buyu, kur, esId, kim) { const r = _ke.apply(this, arguments); if (YAG.test(buyu)) kur.forEach(s => { if (!s.basari) yagla(s.ad, kim, esId); }); return r; }; }
  { const _ih = esIsabetHesapla; esIsabetHesapla = function (H, sd, esId) { const r = _ih.apply(this, arguments), ad = String(ES._atisAd || '').replace(/ → .*$/, ''); if (/^🤾/.test(ad) && YAG.test(ad.replace(/^🤾\s*/, ''))) { const k = esDmKarakter(esId); r.forEach(z => { if (z.vurdu) yagla(z.ad, k ? k.ch.ad : '', esId); }); } return r; }; }
  let dusme = false;
  { const _hv = hasarVer; hasarVer = function (h, mk, b) {
    const e = mk > 0 && h && b && (b.parca || []).some(p => p && +p[0] > 0 && hasarTurleri(p[1]).includes('ateş')) ? yanL(yanO(h)).find(z => z.ad === 'Yağlı') : null;
    if (e) { yanSil(h, e); b = Object.assign({}, b, { parca: b.parca.concat([[5, 'ateş']]) }); mk += 5; yaz(h.ad, '🛢 Yağ tutuştu: +5 ateş', '', '+5'); }
    const r = _hv.call(this, h, mk, b); if (dusme && r && r.mk > 0 && !etkiBagisik(h, 'Yerde')) hedefDurum(h, 'Yerde', true); return r;
  }; }
  /* ---- düşme: hasar panelinde hazır ayar */
  { const _oh = olcHasarHTML; olcHasarHTML = function () { return _oh.apply(this, arguments).replace(/<div class="hx-p-sat"><label>Hasar /, '<div class="hx-p-sat"><label title="10 ft başına 1d6 ezme, en çok 20d6; hasar alan yere düşer">⤵ Düşme <input type="number" data-gn-dusme min="10" step="10" value="10" style="width:60px"> ft</label><button type="button" class="dugme kucuk" data-gn-dus>Doldur</button></div>$&'); }; }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-gn-dus], [data-olch-uygula]'), p = b && b.closest('.hx-panel'); if (!p) return; const al = n => p.querySelector(`[data-olch="${n}"]`), D = p.querySelector('[data-gn-dusme]');
    if (b.dataset.gnDus !== undefined) { const n = Math.min(20, Math.floor((+D.value || 0) / 10)); if (n < 1) { alert('10 ft\'ten kısa düşme hasar vermez.'); return; } al('zar').value = n + 'd6'; al('tur').value = 'ezme'; al('yet').value = ''; al('goster').checked = false; D.dataset.zar = n + 'd6'; p.querySelectorAll('[data-olch-ad]').forEach(x => { const h = hedefAdla(x.dataset.olchAd); if (h && h.k && gnEsya(hesaplaK(h.k), 'tuy-yuzuk')) x.checked = false; }); return; }
    if (D && D.dataset.zar && al('zar').value.trim() === D.dataset.zar && al('tur').value.trim() === 'ezme') { const son = dm.olcSon; dusme = true; setTimeout(() => { dusme = false; dm.olcSon = son; }, 0); }
  }, true);
  /* ---- sürpriz: 2014 Tetikte sürprize uğramaz; Gizlilikte avantajlı oyuncu iki zar atar */
  { const _sa = srpAt; srpAt = function () {
    const r = _sa.apply(this, arguments), S = SRP.S, kis = ad => { const x = dm.ini.liste.find(z => z.ad === ad); return x && x.kid ? kBul(x.kid) : null; }; let d = false;
    S.giz.forEach(g => { const k = kis(g.ad), e = k && durumEtkisi(ozDurumlar(k.ch), 'kontrol', 'stealth'); if (e && e.av.length && !e.dez.length) { g.z = Math.max(g.z, zarAt(20)); g.t = g.z + g.b; d = true; } });
    if (d) { const en = Math.min(...S.giz.map(g => g.t)); S.goz.forEach(g => { g.s = en > g.p; }); }
    S.goz.forEach(g => { const k = kis(g.ad); if (k && !K24(k.ch) && tpHunerVar(hesaplaK(k), 'alert')) g.s = false; }); return r;
  }; }
  /* ---- zorlu arazi ve sürünme: DM'in oynattığı jetonlar */
  { const _b = hrDmSec.birak; hrDmSec.birak = function (j, x, y) {
    const H = hrDm(), e = H.konum[j.ad], B = yurBilgi(), h = B && B.ad === j.ad && !B.uzak && e ? hedefAdla(j.ad) : null; let ek = 0;
    if (h) {
      const s = h.k ? hesaplaK(h.k) : null, yr = h.x && h.x.yad ? yaratikBul(h.x.yad) : null, ucar = yr && /uçma/i.test(yr.hiz || ''), D = h.k ? kDurum(h.k).durumlar : h.x.durumlar || [], Y = dm.ini.yur || {};
      if (!ucar && !(s && gnZorsuz(s, (+Y.ek || 0) > 0))) ek += gnZorFt(H.isaretler, e[0], e[1], x, y); if (D.includes('Yerde')) ek += Math.max(Math.abs(e[0] - x), Math.abs(e[1] - y)) * 5;
    }
    const r = _b.apply(this, arguments); if (ek) yurYaz(Y => { Y.ft += ek; }); return r;
  }; }
  /* ---- Gece Gözlüğü: karanlık görüş +60 ft */
  { const _kg = hsKaranlikGorus; hsKaranlikGorus = function (c) { const n = _kg.apply(this, arguments); return gnEsya({ buyuluEsyalar: (c.buyuluEsyalar || []).map(buyuluEtki) }, 'gece-gozluk') ? n + 60 : n; }; }
}
