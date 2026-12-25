/* Kendi içeriğin: kendi büyülerin, eşyaların, silahların (iki sayfada) ve rastgele tabloların (DM).
   - DM'inkiler dm.ozel = { b, e, t, paylas } içinde; oturumda oyunculara gönderilir.
   - Oyuncununkiler tarayıcıda (IC_ANAHTAR); karakterin kullandıkları ch.ozelIcerik ile karakterle birlikte gider, böylece DM'de de çalışır.
   Kayıtlar sitenin kendi listelerine (BUYULER, ESYA_KATALOG, SILAHLAR) eklenir; hazır bir kaydın yerine geçemez. */
'use strict';

const IC_ANAHTAR = 'dnd5e-icerik-v1';
const IC_DM = typeof dm !== 'undefined';
const IC = { kendi: { b: [], e: [] }, dmden: { b: [], e: [] }, b: new Map(), e: new Map(), gorulen: new WeakSet(), sekme: 'b', duzen: null, sonuc: {} };
const IC_YET = [['STR', 'Güç', 'GÜÇ'], ['DEX', 'Çeviklik', 'ÇEV'], ['CON', 'Dayanıklılık', 'DAY'], ['INT', 'Zekâ', 'ZEK'], ['WIS', 'Bilgelik', 'BİL'], ['CHA', 'Karizma', 'KAR']];
const IC_HASAR = ['ateş', 'soğuk', 'yıldırım', 'gök gürültüsü', 'asit', 'zehir', 'nekrotik', 'ışıma', 'psişik', 'güç', 'kesme', 'delme', 'ezme'];
const IC_DURUM = [['', '— yok —'], ['felç olur', 'Felçli'], ['korkar', 'Korkmuş'], ['büyülenir', 'Büyülenmiş'], ['yere düşer', 'Yerde'], ['kör olur', 'Kör'], ['sağır olur', 'Sağır'], ['sersemler', 'Sersemlemiş'], ['bilinçsiz kalır', 'Bilinçsiz'], ['zehirlenir', 'Zehirlenmiş'], ['kısıtlanır', 'Kısıtlanmış']];
const IC_SINIF = [['B', 'Ozan'], ['C', 'Ruhban'], ['D', 'Druid'], ['P', 'Paladin'], ['R', 'Korucu'], ['S', 'Efsuncu'], ['K', 'Warlock'], ['W', 'Büyücü']];
const IC_OZL = Object.keys(OZELLIK_AD).filter(k => k !== 'versatile');
const icAdS = a => String(a || '').trim().toLocaleLowerCase('tr-TR');
/* hazır adlar: üstlerine yazılamaz */
const IC_HAZIR = { b: new Set(Object.keys(BUYU_BUL).map(icAdS)), e: new Set([...(typeof ESYA14 !== 'undefined' ? ESYA14 : ESYA_KATALOG), ...(typeof ESYA24 !== 'undefined' ? ESYA24 : []), ...ZIRHLAR].map(x => icAdS(x.ad)).concat(SILAHLAR.flatMap(w => [icAdS(w.ad), icAdS(w.id)]), ['kalkan'])) };

/* ------------------------------------------------------------ temizlik: dosyadan ya da oturumdan gelen kayıt da buradan geçer */
const icMetin = (v, n) => String(v ?? '').replace(/[<>]/g, m => (m === '<' ? '‹' : '›')).replace(/"/g, '”').slice(0, n).trim();
const icSec = (v, L, d) => (L.includes(v) ? v : d);
const icZar = v => { const z = String(v || '').replace(/\s+/g, '').toLowerCase().replace(/^d/, '1d').replace('−', '-'); return /^\d{1,2}d\d{1,3}([+-]\d{1,3})?$/.test(z) ? z : ''; };
function icTemizB(x) {
  if (!x || typeof x !== 'object') return null; const ad = icMetin(x.ad, 60); if (!ad || IC_HAZIR.b.has(icAdS(ad))) return null;
  return { ad, sv: Math.max(0, Math.min(9, parseInt(x.sv) || 0)), okul: icSec(x.okul, Object.keys(OKUL_AD), 'Ev'), sn: IC_SINIF.map(s => s[0]).filter(h => String(x.sn || '').includes(h)).join('') || 'W', rit: !!x.rit, kons: !!x.kons,
    y: icMetin(x.y, 40) || '1 eylem', m: icMetin(x.m, 60) || '60 ft', bi: icMetin(x.bi, 80) || 'V, S', su: icMetin(x.su, 60) || (x.kons ? 'Konsantrasyon, 1 dakika' : 'Anlık'),
    tip: icSec(x.tip, ['yok', 'atak', 'kurtarma', 'sifa'], 'yok'), yet: icSec(x.yet, IC_YET.map(z => z[0]), 'DEX'), zar: icZar(x.zar), tur: icSec(x.tur, IC_HASAR, 'ateş'), yari: x.yari !== false, dz: icSec(x.dz, IC_DURUM.map(z => z[0]), ''), yuk: icZar(x.yuk), metin: icMetin(x.metin, 1500) };
}
function icTemizE(x) {
  if (!x || typeof x !== 'object') return null; const ad = icMetin(x.ad, 60); if (!ad || IC_HAZIR.e.has(icAdS(ad))) return null; const silah = x.t === 'silah';
  const o = { t: silah ? 'silah' : 'esya', ad, fiyat: icMetin(x.fiyat, 20) || '—', kg: Math.max(0, Math.min(2000, parseFloat(String(x.kg ?? '').replace(',', '.')) || 0)), metin: icMetin(x.metin, 1000) };
  if (silah) Object.assign(o, { kat: icSec(x.kat, ['simple', 'martial'], 'martial'), st: icSec(x.st, ['melee', 'ranged'], 'melee'), zar: icZar(x.zar).replace(/[+-]\d+$/, '') || '1d8', tur: icSec(x.tur, IC_HASAR, 'kesme'), ozl: (Array.isArray(x.ozl) ? x.ozl : []).filter(z => IC_OZL.includes(z)), iki: icZar(x.iki).replace(/[+-]\d+$/, ''), menzil: /^\d{1,4}\/\d{1,4}$/.test(String(x.menzil || '').trim()) ? String(x.menzil).trim() : '' });
  if (silah && !o.menzil && (o.st === 'ranged' || o.ozl.includes('thrown'))) o.menzil = o.st === 'ranged' ? '80/320' : '20/60';
  return o;
}
const icTemizL = (L, f) => { const g = new Set(); return (Array.isArray(L) ? L : []).slice(0, 200).map(f).filter(x => x && !g.has(icAdS(x.ad)) && g.add(icAdS(x.ad))); };

/* ------------------------------------------------------------ site kayıtlarına çevirme */
const icKisa = k => (IC_YET.find(z => z[0] === k) || IC_YET[1])[2];
/* zar paneli hasarı, kurtarmayı ve durumu bu cümlelerden okur */
function icBuyuMetin(x) {
  const h = x.zar ? `${x.zar} ${x.tur} hasarı` : '', dz = x.dz; let t = '';
  if (x.tip === 'atak') t = `Büyü saldırısı yap${h ? `; isabet ederse ${h} verir` : ''}.`;
  else if (x.tip === 'kurtarma') t = `Hedef ${icKisa(x.yet)} kurtarması yapar${h || dz ? `; başarısızsa ${[h && h + ' alır', dz && dz].filter(Boolean).join(' ve ')}${h ? (x.yari ? ', başarılıysa hasarın yarısını alır' : '') : ''}` : ''}.`;
  else if (x.tip === 'sifa' && x.zar) t = `Bir yaratık ${x.zar} + büyü yeteneği değiştiricin kadar CP kazanır.`;
  else if (h) t = `${h} verir.`;
  return [t, x.metin, x.yuk && x.sv > 0 ? `Yüksek seviye: yuva her seviye arttığında +${x.yuk}.` : ''].filter(Boolean).join(' ');
}
function icUygula() {
  for (let i = BUYULER.length - 1; i >= 0; i--) if (BUYULER[i].ozel) BUYULER.splice(i, 1);
  Object.keys(BUYU_BUL).forEach(a => { if (BUYU_BUL[a].ozel) { delete BUYU_BUL[a]; delete BUYU_DETAY[a]; delete CANTRIP_SALDIRI[a]; if (typeof TP_SIFA !== 'undefined') delete TP_SIFA[a]; } });
  IC.b.forEach(x => {
    const b = { ad: x.ad, seviye: x.sv, okul: x.okul, siniflar: x.sn, ritual: x.rit, kons: x.kons, ozel: true }; BUYULER.push(b); BUYU_BUL[x.ad] = b; BUYU_DETAY[x.ad] = [x.y, x.m, x.bi, x.su, icBuyuMetin(x)];
    if (x.sv === 0 && x.zar && (x.tip === 'atak' || x.tip === 'kurtarma')) CANTRIP_SALDIRI[x.ad] = { tip: x.tip === 'atak' ? 'atak' : x.yet, zar: 'd' + x.zar.split('d')[1].replace(/[+-].*/, ''), tur: x.tur, menzil: x.m };
    if (x.tip === 'sifa' && x.zar && typeof TP_SIFA !== 'undefined') { const [n, d] = x.zar.split(/d|[+-]/).map(Number); TP_SIFA[x.ad] = { n, zar: d, mod: true, max: 1, yukZar: x.yuk ? +x.yuk.split('d')[0] : 0 }; }
  });
  for (let i = ESYA_KATALOG.length - 1; i >= 0; i--) if (ESYA_KATALOG[i].ozel) ESYA_KATALOG.splice(i, 1);
  for (let i = SILAHLAR.length - 1; i >= 0; i--) if (SILAHLAR[i].ozel) { delete SILAH_EK[SILAHLAR[i].id]; delete SILAH_USTALIK[SILAHLAR[i].id]; SILAHLAR.splice(i, 1); }
  IC.e.forEach(x => {
    if (x.t === 'silah') { const id = 'oz:' + x.ad; SILAHLAR.push({ id, ad: x.ad, kat: x.kat, tur: x.st, zar: x.zar, hasarTuru: x.tur, ozl: [...x.ozl, ...(x.iki ? ['versatile:' + x.iki] : [])], menzil: x.menzil, ozel: true, not: x.metin }); SILAH_EK[id] = [x.fiyat, x.kg]; SILAH_USTALIK[id] = 'sap'; }
    else ESYA_KATALOG.push({ ad: x.ad, anahtarlar: [icAdS(x.ad)], fiyat: x.fiyat, agirlik: x.kg, aciklama: x.metin || 'Kendi eşyan.', ozel: true });
  });
}
function icEkle(L) { let d = false; ['b', 'e'].forEach(t => icTemizL(L && L[t], t === 'b' ? icTemizB : icTemizE).forEach(x => { const a = icAdS(x.ad); if (!IC[t].has(a)) { IC[t].set(a, x); d = true; } })); return d; }
/* sıra: kendi kayıtların, DM'in paylaştıkları, karakterlerin yanında gelenler */
function icKur() {
  IC.b.clear(); IC.e.clear(); IC.gorulen = new WeakSet();
  icEkle(IC_DM ? dm.ozel : IC.kendi); if (!IC_DM) icEkle(IC.dmden);
  (IC_DM ? dm.karakterler.map(k => k.ch) : [ch]).forEach(c => { if (c && c.ozelIcerik) { icEkle(c.ozelIcerik); IC.gorulen.add(c.ozelIcerik); } });
  icUygula();
}
{ const _s = surum24; surum24 = function () { const e = SURUM24.k24; const r = _s.apply(this, arguments); if (e !== SURUM24.k24) icUygula(); return r; }; }
/* karakter kendi içeriğini yanında getirir (dosyadan açılan, oturumla gelen) */
{ const _h = hesapla; hesapla = function (c) { const o = c && c.ozelIcerik; if (o && typeof o === 'object' && !IC.gorulen.has(o)) { IC.gorulen.add(o); if (icEkle(o)) icUygula(); } return _h.apply(this, arguments); }; }
/* karakterin kullandığı kayıtları karakterin içine koy */
function icGom(c) {
  if (!c || (!IC.b.size && !IC.e.size && !c.ozelIcerik)) return; const { ozelIcerik, ...k } = c; const m = icAdS(JSON.stringify(k)); const al = M => [...M.values()].filter(x => m.includes(icAdS(JSON.stringify(x.ad).slice(1, -1)))); const b = al(IC.b), e = al(IC.e);
  if (!b.length && !e.length) { delete c.ozelIcerik; return; } if (JSON.stringify({ b, e }) !== JSON.stringify(c.ozelIcerik)) { c.ozelIcerik = JSON.parse(JSON.stringify({ b, e })); IC.gorulen.add(c.ozelIcerik); }
}
if (!IC_DM) {
  try { const v = JSON.parse(localStorage.getItem(IC_ANAHTAR) || 'null'); if (v) { IC.kendi = { b: icTemizL(v.b, icTemizB), e: icTemizL(v.e, icTemizE) }; const d = v.dm || {}; IC.dmden = { b: icTemizL(d.b, icTemizB), e: icTemizL(d.e, icTemizE) }; } } catch (e) { /* yok */ }
  const _k = kaydet; kaydet = function () { try { icGom(ch); } catch (e) { console.error(e); } return _k.apply(this, arguments); };
}
function icSakla() {
  if (IC_DM) dmKaydet(); else try { localStorage.setItem(IC_ANAHTAR, JSON.stringify({ b: IC.kendi.b, e: IC.kendi.e, dm: IC.dmden })); } catch (e) { alert('Tarayıcı belleği dolu: içerik kaydedilemedi.'); }
  icKur(); if (IC_DM) ciz(); else ciz(true);
}
const icL = t => (IC_DM ? (dm.ozel = dm.ozel || { b: [], e: [], t: [] }) : IC.kendi)[t] || ((IC_DM ? dm.ozel : IC.kendi)[t] = []);

/* ------------------------------------------------------------ oturum: DM → oyuncular */
if (IC_DM) {
  const _t = esDmTik;
  esDmTik = function () {
    const r = _t.apply(this, arguments);
    if (ES.peer && ES.durum === 'acik') {
      const o = dm.ozel || {}; const v = o.paylas === false ? { b: [], e: [] } : { b: o.b || [], e: o.e || [] }; const j = JSON.stringify(v);
      ES.baglantilar.forEach(b => { if (!b.esId || b._ic === j || (b._ic === undefined && !v.b.length && !v.e.length)) return; b._ic = j; esGonder(b.conn, { t: 'icerik', v: JSON.parse(j) }); });
    }
    return r;
  };
} else {
  const _m = esOyuncuMesaj;
  esOyuncuMesaj = function (m) {
    if (!m || m.t !== 'icerik') return _m.apply(this, arguments);
    const v = { b: icTemizL((m.v || {}).b, icTemizB), e: icTemizL((m.v || {}).e, icTemizE) }; if (JSON.stringify(v) === JSON.stringify(IC.dmden)) return; const n = v.b.length + v.e.length; IC.dmden = v; icSakla(); if (n) esBildirimGoster(`📚 DM'in ${n} özel büyü / eşyası listelerine eklendi`);
  };
}

/* ------------------------------------------------------------ rastgele tablolar (DM) */
function icTabloCoz(metin) {
  const L = String(metin || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean); const re = /^(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?\s*[:.)]\s*(.+)$/;
  const M = L.map(x => re.exec(x)); if (L.length && M.every(Boolean)) { const S = M.map(m => { const a = +m[1], b = m[2] ? +m[2] : a; return { a: Math.min(a, b), b: Math.max(a, b), m: m[3] }; }); return { zar: Math.max(...S.map(s => s.b)), S }; }
  return { zar: L.length, S: L.map((m, i) => ({ a: i + 1, b: i + 1, m })) };
}
function icTabloAt(t, derin = 0) {
  const T = icTabloCoz(t.metin); if (!T.zar) return { n: 0, zar: 0, m: 'Tablo boş.' }; const n = zarAt(T.zar); const s = T.S.find(x => n >= x.a && n <= x.b);
  const m = (s ? s.m : 'Bu zara karşılık yok.').replace(/\[\[([^\]]+)\]\]/g, (_, ad) => { const u = icL('t').find(x => icAdS(x.ad) === icAdS(ad)); return u && derin < 5 ? icTabloAt(u, derin + 1).m : ad; }).replace(/\[(\d*d\d+(?:\s*[+-]\s*\d+)?)\]/gi, (h, z) => { const r = ifadeAt(z); return r ? r.toplam : h; });
  return { n, zar: T.zar, m };
}

/* ------------------------------------------------------------ pencere */
const icOps = (L, v) => L.map(([k, a]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(a)}</option>`).join('');
const icAl = (et, ic, tam) => `<label class="ic-al${tam ? ' tam' : ''}"><span>${et}</span>${ic}</label>`;
const icGir = (n, v, yer, n2) => `<input type="text" data-ic-a="${n}" value="${esc(v ?? '')}" placeholder="${esc(yer || '')}" maxlength="${n2 || 80}">`;
const icKutu = (n, v, et) => `<label class="kutu"><input type="checkbox" data-ic-a="${n}"${v ? ' checked' : ''}> ${et}</label>`;
function icFormB(x) {
  return `<div class="ic-form" data-ic-form="b"><div class="ic-izgara">${icAl('Büyünün adı', icGir('ad', x.ad, 'ör. Kum Fırtınası', 60))}${icAl('Seviye', `<select data-ic-a="sv" data-ic-yenile>${icOps([['0', 'Cantrip'], ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => [String(n), n + '. seviye'])], String(x.sv ?? 1))}</select>`)}${icAl('Okul', `<select data-ic-a="okul">${icOps(Object.entries(OKUL_AD), x.okul || 'Ev')}</select>`)}
    ${icAl('Yapılış', icGir('y', x.y, '1 eylem'))}${icAl('Menzil', icGir('m', x.m, '60 ft'))}${icAl('Bileşenler', icGir('bi', x.bi, 'V, S'))}${icAl('Süre', icGir('su', x.su, 'Anlık'))}</div>
    <div class="ic-sinif"><span>Kimler öğrenebilir</span>${IC_SINIF.map(([h, a]) => `<label class="kutu"><input type="checkbox" data-ic-sn="${h}"${String(x.sn ?? 'W').includes(h) ? ' checked' : ''}> ${a}</label>`).join('')}</div>
    <div class="ic-sinif">${icKutu('kons', x.kons, 'Konsantrasyon ister')}${icKutu('rit', x.rit, 'Ritüel olarak yapılabilir')}</div>
    <div class="ic-izgara">${icAl('Etkisi', `<select data-ic-a="tip" data-ic-yenile>${icOps([['yok', 'Yalnızca açıklama'], ['atak', 'Büyü saldırısı'], ['kurtarma', 'Hedef kurtarma atar'], ['sifa', 'İyileştirir']], x.tip || 'yok')}</select>`)}
      ${x.tip === 'kurtarma' ? icAl('Kurtarma', `<select data-ic-a="yet">${icOps(IC_YET, x.yet || 'DEX')}</select>`) : ''}${x.tip && x.tip !== 'yok' ? icAl(x.tip === 'sifa' ? 'İyileştirme zarı' : 'Hasar zarı', icGir('zar', x.zar, '2d6', 12)) : ''}${x.tip === 'atak' || x.tip === 'kurtarma' ? icAl('Hasar türü', `<select data-ic-a="tur">${icOps(IC_HASAR.map(h => [h, h]), x.tur || 'ateş')}</select>`) : ''}
      ${x.tip === 'kurtarma' ? icAl('Kurtaramayan', `<select data-ic-a="dz">${icOps(IC_DURUM, x.dz || '')}</select>`) : ''}${x.tip && x.tip !== 'yok' && String(x.sv ?? 1) !== '0' ? icAl('Yuva seviyesi başına +', icGir('yuk', x.yuk, '1d6', 12)) : ''}</div>
    ${x.tip === 'kurtarma' ? icKutu('yari', x.yari !== false, 'Başarılı kurtarma yarı hasar alır') : ''}
    ${icAl('Açıklama', `<textarea data-ic-a="metin" rows="4" maxlength="1500" placeholder="Ne yapar?">${esc(x.metin || '')}</textarea>`, 1)}${icFormAlt()}</div>`;
}
function icFormE(x) {
  const s = x.t === 'silah';
  return `<div class="ic-form" data-ic-form="e"><div class="ic-izgara">${icAl('Adı', icGir('ad', x.ad, 'ör. Gümüş kanca', 60))}${icAl('Tür', `<select data-ic-a="t" data-ic-yenile>${icOps([['esya', 'Eşya'], ['silah', 'Silah']], x.t || 'esya')}</select>`)}${icAl('Fiyat', icGir('fiyat', x.fiyat, '5 ap', 20))}${icAl('Ağırlık (lb)', icGir('kg', x.kg, '1', 8))}
    ${s ? icAl('Sınıfı', `<select data-ic-a="kat">${icOps([['simple', 'Basit silah'], ['martial', 'Savaş silahı']], x.kat || 'martial')}</select>`) + icAl('Kullanımı', `<select data-ic-a="st">${icOps([['melee', 'Yakın dövüş'], ['ranged', 'Menzilli']], x.st || 'melee')}</select>`) + icAl('Hasar zarı', icGir('zar', x.zar, '1d8', 12)) + icAl('Hasar türü', `<select data-ic-a="tur">${icOps(IC_HASAR.map(h => [h, h]), x.tur || 'kesme')}</select>`) + icAl('İki elle hasar', icGir('iki', x.iki, 'yoksa boş', 12)) + icAl('Menzil (ft)', icGir('menzil', x.menzil, '20/60', 9)) : ''}</div>
    ${s ? `<div class="ic-sinif"><span>Özellikleri</span>${IC_OZL.map(o => `<label class="kutu"><input type="checkbox" data-ic-ozl="${o}"${(x.ozl || []).includes(o) ? ' checked' : ''}> ${OZELLIK_AD[o]}</label>`).join('')}</div>` : ''}
    ${icAl('Açıklama', `<textarea data-ic-a="metin" rows="3" maxlength="1000" placeholder="Ne işe yarar?">${esc(x.metin || '')}</textarea>`, 1)}${icFormAlt()}</div>`;
}
function icFormT(x) {
  return `<div class="ic-form" data-ic-form="t">${icAl('Tablonun adı', icGir('ad', x.ad, 'ör. Köyde olanlar', 60), 1)}${icAl('Satırlar', `<textarea data-ic-a="metin" rows="9" maxlength="8000" placeholder="Her satıra bir sonuç">${esc(x.metin || '')}</textarea>`, 1)}
    <p class="bilgi">Her satır eşit olasılıktadır. Olasılık vermek için bütün satırları <b>1-3: metin</b> gibi numaralandırın. Metne <b>[2d6]</b> yazarsanız zar atılır, <b>[[Başka tablo]]</b> yazarsanız o tablodan sonuç gelir.</p>${icFormAlt()}</div>`;
}
const icFormAlt = () => `<p class="ic-hata" role="alert"></p><p class="ic-alt"><button type="button" class="dugme ana" data-ic="kaydet">Kaydet</button> <button type="button" class="dugme" data-ic="vazgec">Vazgeç</button></p>`;
function icSatir(t, x, i, dmden) {
  const D = (is, a, b, s) => `<button type="button" class="dugme kucuk${s || ''}" data-ic="${is}" data-i="${i}"${b ? ` title="${b}"` : ''}>${a}</button>`; const son = dmden ? '' : D('duzenle', '✏ Düzenle') + D('sil', '✕', 'Sil');
  if (t === 't') { const s = IC.sonuc[x.id]; return `<li><div class="ic-ust"><b>${esc(x.ad)}</b><small>d${icTabloCoz(x.metin).zar}</small><span></span>${D('at', '🎲 At', '', ' ana')}${son}</div>${s ? `<div class="ic-sonuc"><b>${s.n}</b><span>${esc(s.m)}</span><button type="button" class="dugme kucuk" data-ic="gunluk" data-i="${i}">📜 Günlüğe</button><button type="button" class="dugme kucuk" data-ic="goster" data-i="${i}">👁 Oyunculara göster</button></div>` : ''}</li>`; }
  const alt = t === 'b' ? `${x.sv ? x.sv + '. seviye' : 'Cantrip'} · ${OKUL_AD[x.okul]}${x.kons ? ' · konsantrasyon' : ''}` : x.t === 'silah' ? `Silah · ${x.zar} ${x.tur}` : `Eşya · ${x.fiyat}`;
  const al = IC_DM ? (t === 'e' && dm.karakterler.length ? `<select data-ic-kime aria-label="Kime">${dm.karakterler.map(k => `<option value="${k.id}">${esc(k.ch.ad || 'Karakter')}</option>`).join('')}</select>` + D('ver', 'Ver', 'Seçili karaktere ver') : '') : D('ekle', '＋ Karakterime ekle', '', ' ana');
  return `<li data-dm="${dmden ? 1 : ''}"><div class="ic-ust"><b>${esc(x.ad)}</b><small>${esc(alt)}${dmden ? ' · DM\'den' : ''}</small><span></span>${al}${son}</div></li>`;
}
function icHTML() {
  const t = IC.sekme; const S = [['b', '✨ Büyüler'], ['e', '⚔ Eşya ve silahlar'], ...(IC_DM ? [['t', '🎲 Rastgele tablolar']] : [])];
  const bas = `<h3>📚 Kendi içeriğin</h3><p class="modal-alt">${IC_DM ? 'Yazdıklarınız sitenin listelerine eklenir; oturumdaki oyuncular da seçebilir.' : 'Yazdıkların bu tarayıcıda saklanır ve sitenin listelerine eklenir. Karakterinin kullandıkları karakter dosyasıyla birlikte gider.'}</p><div class="ic-sekme" role="tablist">${S.map(([k, a]) => `<button type="button" role="tab" class="dugme${k === t ? ' ana' : ''}" aria-selected="${k === t}" data-ic-sekme="${k}">${a} <small>${icL(k).length || ''}</small></button>`).join('')}</div>`;
  if (IC.duzen) return bas + { b: icFormB, e: icFormE, t: icFormT }[t](IC.duzen);
  const L = icL(t), D = !IC_DM && t !== 't' ? IC.dmden[t] : []; const yeni = { b: '＋ Yeni büyü', e: '＋ Yeni eşya ya da silah', t: '＋ Yeni tablo' }[t];
  return `${bas}<p><button type="button" class="dugme ana" data-ic="yeni">${yeni}</button>${t === 't' && !L.length ? ' <button type="button" class="dugme" data-ic="ornek">Örnek tablo ekle</button>' : ''}</p>
    ${L.length || D.length ? `<ul class="ic-liste">${L.map((x, i) => icSatir(t, x, i)).join('')}${D.map((x, i) => icSatir(t, x, i, true)).join('')}</ul>` : '<p class="bilgi">Henüz bir şey yok.</p>'}
    <p class="ic-alt">${IC_DM && t !== 't' ? `<label class="kutu"><input type="checkbox" data-ic-paylas${(dm.ozel || {}).paylas === false ? '' : ' checked'}> Oturumdaki oyuncularla paylaş</label>` : ''}<button type="button" class="dugme kucuk" data-ic="ver-dosya">⬇ Dosyaya kaydet</button> <label class="dugme kucuk">📂 Dosyadan ekle<input type="file" accept=".json,application/json" data-ic-dosya hidden></label></p>`;
}
function icAc(sekme) { if (sekme) { IC.sekme = sekme; IC.duzen = null; } if (IC_DM) modalAc(icHTML()); else { document.getElementById('modal-icerik').innerHTML = icHTML(); document.getElementById('modal').hidden = false; } }
function icOku() {
  const f = document.querySelector('[data-ic-form]'); const x = Object.assign({}, IC.duzen); f.querySelectorAll('[data-ic-a]').forEach(i => { x[i.dataset.icA] = i.type === 'checkbox' ? i.checked : i.value; });
  const sn = f.querySelectorAll('[data-ic-sn]'); if (sn.length) x.sn = [...sn].filter(i => i.checked).map(i => i.dataset.icSn).join(''); const oz = f.querySelectorAll('[data-ic-ozl]'); if (oz.length) x.ozl = [...oz].filter(i => i.checked).map(i => i.dataset.icOzl); return x;
}
/* kaydetmeden önce: anlaşılır hata */
function icDenetle(t, x, yer) {
  const ad = icMetin(x.ad, 60); if (!ad) return 'Bir ad yazın.'; if (icL(t).some((z, i) => i !== yer && icAdS(z.ad) === icAdS(ad))) return `"${ad}" adlı bir kaydınız zaten var.`;
  if (t === 't') return icTabloCoz(x.metin).zar ? '' : 'En az bir satır yazın.'; if (IC_HAZIR[t].has(icAdS(ad))) return `"${ad}" sitede hazır var; başka bir ad seçin.`;
  if (t === 'b') { if (!x.sn) return 'Büyüyü öğrenebilecek en az bir sınıf seçin.'; if (x.tip === 'sifa' && !icZar(x.zar)) return 'İyileştirme zarını 2d8 gibi yazın.'; if (x.zar && !icZar(x.zar)) return 'Hasar zarını 2d6 gibi yazın.'; if (x.yuk && !icZar(x.yuk)) return 'Yuva seviyesi başına artışı 1d6 gibi yazın.'; }
  if (t === 'e' && x.t === 'silah') { if (!icZar(x.zar)) return 'Hasar zarını 1d8 gibi yazın.'; if (x.iki && !icZar(x.iki)) return 'İki elle hasarı 1d10 gibi yazın.'; if (x.menzil && !/^\s*\d{1,4}\/\d{1,4}\s*$/.test(x.menzil)) return 'Menzili 20/60 gibi yazın.'; }
  return '';
}
function icKarakterEkle(c, t, x) {
  if (t === 'b') { if (IC_DM) return ''; const s = hesapla(c); const B = s.buyu && !s.buyu.sadeceIrk ? s.buyu : null; if (!B) return 'Karakterinin büyü listesi yok.'; if (x.sv > 0 && x.sv > B.maxSeviye) return `Karakterin henüz ${x.sv}. seviye büyü yapamıyor.`; c.buyuler = c.buyuler || {}; c.buyuler[x.ad] = { s: true, h: true }; if (!x.sn.includes(B.liste)) return `${x.ad} eklendi (sınıfının listesinde değil, "diğer liste" olarak görünür).`; }
  else if (x.t === 'silah') { c.silahlar = c.silahlar || []; if (!c.silahlar.includes('oz:' + x.ad)) c.silahlar.push('oz:' + x.ad); }
  else c.ekipman = ((c.ekipman || '').trim() ? c.ekipman.trim() + '\n' : '') + x.ad;
  icGom(c); return '';
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-ic], [data-ic-sekme], [data-ic-ac]'); if (!b) return;
  if (b.dataset.icAc) { icAc(b.dataset.icAc); return; } if (b.dataset.icSekme) { icAc(b.dataset.icSekme); return; }
  const t = IC.sekme, i = +b.dataset.i, is = b.dataset.ic; const dmden = !!(b.closest('li') && b.closest('li').dataset.dm); const x = (dmden ? IC.dmden[t] : icL(t))[i];
  if (is === 'yeni') { IC.duzen = {}; IC.yer = -1; } else if (is === 'vazgec') IC.duzen = null;
  else if (is === 'duzenle') { IC.duzen = JSON.parse(JSON.stringify(x)); IC.yer = i; }
  else if (is === 'sil') { if (!confirm(`"${x.ad}" silinsin mi?`)) return; icL(t).splice(i, 1); icSakla(); }
  else if (is === 'ornek') { icL('t').push({ id: 't' + Date.now().toString(36), ad: 'Yolda karşılaşılanlar', metin: '1-3: Sakin bir gün, bir şey olmaz.\n4-5: [1d4] yorgun tüccar ve bozulmuş arabaları.\n6: Yağmur başlar; [2d6] saat sürer.\n7: Terk edilmiş bir kamp, külleri hâlâ sıcak.\n8: Uzaktan gelen bir kurt uluması.' }); icSakla(); }
  else if (is === 'kaydet') {
    const y = icOku(); const h = icDenetle(t, y, IC.yer); if (h) { IC.duzen = y; document.querySelector('.ic-hata').textContent = '⚠ ' + h; return; }
    const z = t === 'b' ? icTemizB(y) : t === 'e' ? icTemizE(y) : { id: y.id || 't' + Date.now().toString(36), ad: icMetin(y.ad, 60), metin: String(y.metin || '').slice(0, 8000) }; if (!z) return; if (IC.yer >= 0) icL(t)[IC.yer] = z; else icL(t).push(z); IC.duzen = null; icSakla();
  } else if (is === 'at') { IC.sonuc[x.id] = icTabloAt(x); }
  else if (is === 'gunluk') { gunlukEkle(`${x.ad}: ${IC.sonuc[x.id].m}`, 'not'); dmKaydet(); b.textContent = 'Eklendi ✓'; b.disabled = true; return; }
  else if (is === 'goster') { if (elGonder({ id: 'tb' + Date.now().toString(36), baslik: x.ad, metin: IC.sonuc[x.id].m }) !== false) { b.textContent = 'Gösterildi ✓'; b.disabled = true; } return; }
  else if (is === 'ekle') { const m = icKarakterEkle(ch, t, x); kaydet(); ciz(true); b.textContent = m ? b.textContent : 'Eklendi ✓'; if (m) alert(m); return; }
  else if (is === 'ver') { const k = kBul(b.parentNode.querySelector('[data-ic-kime]').value); if (!k) return; icKarakterEkle(k.ch, t, x); kayitEkle({ kim: k.ch.ad, ne: 'Eşya aldı', detay: x.ad, toplam: '💎' }); esBildir(k, `💎 Yeni eşya: ${x.ad}`); dmKaydet(); ciz(); b.textContent = 'Verildi ✓'; return; }
  else if (is === 'ver-dosya') { const o = IC_DM ? { b: icL('b'), e: icL('e'), t: icL('t') } : { b: icL('b'), e: icL('e') }; const u = document.createElement('a'); u.href = URL.createObjectURL(new Blob([JSON.stringify({ dndIcerik: 1, ...o }, null, 1)], { type: 'application/json' })); u.download = 'kendi_icerigim.json'; u.click(); setTimeout(() => URL.revokeObjectURL(u.href), 1000); return; }
  icAc();
});
document.addEventListener('change', e => {
  const t = e.target; if (!t.matches) return;
  if (t.matches('[data-ic-yenile]')) { IC.duzen = icOku(); icAc(); }
  else if (t.matches('[data-ic-paylas]')) { dm.ozel = dm.ozel || { b: [], e: [], t: [] }; dm.ozel.paylas = t.checked; dmKaydet(); }
  else if (t.matches('[data-ic-dosya]')) {
    const f = t.files && t.files[0]; t.value = ''; if (!f) return; const r = new FileReader();
    r.onload = () => { let v = null; try { v = JSON.parse(r.result); } catch (er) { /* aşağıda */ } if (!v || !v.dndIcerik) { alert('Bu dosya "Kendi içeriğin" dosyası değil.'); return; } let n = 0; [['b', icTemizB], ['e', icTemizE], ...(IC_DM ? [['t', x => (x && icMetin(x.ad, 60) ? { id: 't' + Math.random().toString(36).slice(2, 9), ad: icMetin(x.ad, 60), metin: String(x.metin || '').slice(0, 8000) } : null)]] : [])].forEach(([k, g]) => icTemizL(v[k], g).forEach(x => { if (!icL(k).some(z => icAdS(z.ad) === icAdS(x.ad))) { icL(k).push(x); n++; } })); icSakla(); icAc(); alert(n ? `${n} kayıt eklendi.` : 'Dosyadaki kayıtların hepsi zaten vardı.'); };
    r.readAsText(f);
  }
});
/* düğmeler */
if (IC_DM) {
  const _ah = araclarHTML;
  araclarHTML = function () {
    const n = ['b', 'e', 't'].map(k => icL(k).length);
    return _ah.apply(this, arguments).replace(/<\/div>\s*$/, `<section class="ar-kutu ic-kutu"><h2>📚 Kendi içeriğin</h2><p class="bilgi">Kendi büyülerinizi, eşya ve silahlarınızı, rastgele tablolarınızı yazın.</p><div class="ar-satir"><button class="dugme" data-ic-ac="b">✨ Büyüler${n[0] ? ` (${n[0]})` : ''}</button><button class="dugme" data-ic-ac="e">⚔ Eşya ve silahlar${n[1] ? ` (${n[1]})` : ''}</button><button class="dugme ana" data-ic-ac="t">🎲 Rastgele tablolar${n[2] ? ` (${n[2]})` : ''}</button></div></section></div>`);
  };
} else {
  if (typeof buyuBolumu === 'function') { const _bb = buyuBolumu; buyuBolumu = function (s, bEk) { const h = _bb.apply(this, arguments); return h && !bEk ? h.replace(/<\/section>\s*$/, '<p><button type="button" class="dugme kucuk" data-ic-ac="b">✨ Kendi büyünü yaz</button></p></section>') : h; }; }
  if (typeof buyuluEsyaBolumu === 'function') { const _be = buyuluEsyaBolumu; buyuluEsyaBolumu = function () { return '<p><button type="button" class="dugme kucuk" data-ic-ac="e">⚔ Kendi eşyanı ya da silahını yaz</button></p>' + _be.apply(this, arguments); }; }
}
window.addEventListener('DOMContentLoaded', () => { try { icKur(); if (IC_DM) { if (dm.sekme === 'araclar') ciz(); } else if (IC.b.size || IC.e.size) ciz(true); } catch (e) { console.error(e); } });
