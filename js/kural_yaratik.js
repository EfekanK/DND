/* Kural tamamlamaları: yaratık özellikleri ve eylemleri (yalnız DM). kural_yan.js yardımcılarını kullanır.
   dm.js sirEylem, tepki.js tpDmFirsat / tpDmYonlendir buradaki yrOn, yrEylem, yrHasarAt ve yrIsabet işlevlerini çağırır.
   Oyuncu sayfasında da görünen etkilerin tanımı yaratiklar24.js'in sonundadır. */
'use strict';

/* ======================= eylem metnini çöz ======================= */
const Y_YET = 'GÜÇ|ÇEV|DAY|ZEK|BİL|KAR', Y_TUR = '(ezici|delici|kesici|ateş|soğuk|asit|zehir|nekrotik|ışıyan|şimşek|gök gürültüsü|güç|psişik)';
const Y_KZ = new RegExp(`KZ\\s*(\\d+)\\s*(${Y_YET})(?:\\s+(?:veya|ya da)\\s+(${Y_YET}))?\\s+kurtarma`);
const Y_ZAR = new RegExp(`(\\d+d\\d+(?:[+-]\\d+)?)\\s+${Y_TUR}`), Y_DOT = new RegExp(`(\\S*)\\s*her tur(?:unun başında)?\\s+(?:hedef\\s+)?(\\d+d\\d+)\\s+${Y_TUR}`);
const Y_BOY = ad => ['Minik', 'Küçük', 'Orta', 'Büyük', 'Devasa', 'Muazzam'].indexOf(ad), yrIyelik = s => /[ıiuü]n$/.test(s || ''); // "aslanın", "mumyanın"
const yrDurumlar = t => { const s = trKucuk(t).replace(/çürümesine yakalan\S*/g, ''), L = []; BUYU_DURUM_RE.concat([[/yakalan(?!mış)/, 'Yakalanmış'], [/taşlaşır/, 'Taşlaşmış'], [/zehirli (ve|olur)/, 'Zehirlenmiş']]).forEach(([re, d]) => { if (re.test(s) && !L.includes(d)) L.push(d); }); return L; };
const Y_COZ = new Map();
/* { kz, yet, yet2, zar: isabetten sonraki kurtarmanın hasarı, anlik: a[3] kurtarmayla hemen işler, yari, durumlar, bes: 5+ farkla, sifir: 0 CP'ye inince, asama: ikinci kalışta,
     tekrar, sure: { bit: 'bas'|'son', yapan }, dot: { zar, tur, yapan }, azami, emer, curu, it, itS, boy, boySart, hiz0, sis, slow, kons, yakKz, kalan: kurtaramayana ne olur } */
function yrCoz(metin, hasar) {
  const m0 = String(metin || ''), an = m0 + '|' + (hasar || ''); if (Y_COZ.has(an)) return Y_COZ.get(an);
  const Y = { kz: 0, yet: '', yet2: '', zar: '', durumlar: [], bes: [], sifir: [], asama: '' }; let m = m0, r;
  if ((r = /[(;,]?\s*5\s*(?:\+|veya daha fazla)\s*fark[a-zçğıöşü]*\s+(?:başarısız(?:sa| olan)?|kalırsa)\s*([^;),.(]*(?:\([^)]*\))?)\)?/.exec(m))) { Y.bes = yrDurumlar(r[1]); Y.besMetin = r[1].trim(); m = m.replace(r[0], ' '); }
  if ((r = /(?:;\s*bu hasar onu|\.)?\s*0 CP'ye[^.]*dengede[^.]*\./.exec(m))) { Y.sifir = yrDurumlar(r[0]); m = m.replace(r[0], '.'); }
  if ((r = /[;,]?\s*yine kalırsa[^.]*taşlaşır/.exec(m)) || /gözlerine bakan/.test(m)) { Y.asama = 'Taşlaşmış'; if (r) m = m.replace(r[0], ''); }
  const k = Y_KZ.exec(m), i = m.search(/başarısız|tutturamazsa|başaramayan/), s = m.search(/[;,]\s*başarılıysa/);
  const F = k ? (i < 0 ? '' : m.slice(i, s > i ? s : undefined)) : m, S = s >= 0 ? m.slice(s).split('.')[0] : '', C = F.split(/\.\s/)[0];
  if (k) { Y.kz = +k[1]; Y.yet = KISA_YET[k[2]]; Y.yet2 = k[3] ? KISA_YET[k[3]] : ''; Y.durumlar = yrDurumlar(C); Y.on = m.slice(0, k.index); }
  Y.yari = /yarısı/.test(S); const z = k && Y_ZAR.exec(C); if (z) Y.zar = `${z[1]} ${z[2]}`;
  if ((r = Y_DOT.exec(F))) Y.dot = { zar: r[2], tur: r[3], yapan: yrIyelik(r[1]) || /yut/i.test(m) };
  const h0 = String(hasar || '').split(' ')[0]; Y.anlik = !Y.dot || !h0 || C.replace(Y_DOT, '').includes(h0);
  if ((r = /(\S+)\s+(?:bir\s+)?sonraki turunun (başına|sonuna) (?:dek|kadar)/.exec(C)) && k) Y.sure = { bit: r[2] === 'başına' ? 'bas' : 'son', yapan: yrIyelik(r[1]) };
  Y.tekrar = !!k && !Y.asama && (/(her tur[a-zığüşöç ]*sonunda|her tur tekrar|tekrar dener|yineler)/.test(m) || (/1 dakika/.test(C) && Y.durumlar.some(d => d === 'Felçli' || d === 'Korkmuş')));
  Y.azami = /azami CP'si|CP üst sınırı (?:alınan|nekrotik|o kadar)/.test(m); Y.emer = /vampir o kadar/.test(m); Y.curu = /mumya çürümesi|CP kazanamaz/.test(m);
  Y.it = +((/(\d+) ft(?:'e kadar)? itilir/.exec(C) || [])[1] || 0); Y.itS = +((/(\d+) ft itilir/.exec(S) || [])[1] || 0);
  r = /(Küçük|Orta|Büyük|Devasa)\s+(?:ya da|veya)\s+(?:daha\s+)?küçük/i.exec(m); Y.boy = r ? Y_BOY(r[1][0].toLocaleUpperCase('tr-TR') + r[1].slice(1)) : -1; Y.boySart = /küçük (?:bir yaratı|her yaratı|hedefi)/.test(m);
  Y.hiz0 = /hızı 0/.test(C); Y.sis = /ZS −2/.test(C); Y.bocek = /konsantrasyon kurtarmaları/.test(C); Y.slow = /Slow/.test(C); Y.kons = /Konsantrasyon[.l]/.test(m); Y.yakKz = +((/kaçış KZ (\d+)/.exec(m) || [])[1] || 0);
  Y.bag = /24 saat bağışık/.test(m); Y.kalan = C.replace(/^(başarısız(sa)?|tutturamazsa)\s*/, '').trim(); Y_COZ.set(an, Y); return Y;
}
/* alan: { sekil, ft, gen, kendi, menzil } haritada yerleştirilir · { herkes, ft, dusman } çevresindekiler · null tek hedef */
function yrAlan(m) {
  let r; m = String(m || '');
  if ((r = /(\d+) ft koni/.exec(m))) return { sekil: 'koni', ft: +r[1] };
  if ((r = /(\d+) ft (?:uzunluk|uzun), (\d+) ft (?:genişlik|geniş) çizgi/.exec(m))) return { sekil: 'cizgi', ft: +r[1], gen: +r[2] };
  if ((r = /(\d+) ft içinde (?:bir nokta)[^;]*?(\d+) ft yarıçap/.exec(m))) return { sekil: 'daire', ft: +r[2], menzil: +r[1] };
  if (/alanına girdiği her|indiği alandaki|Alanındaki her|yaratıkların üstüne iner/.test(m)) return { herkes: true, ft: 0 };
  r = /(\d+) ft içinde(?:ki)?\s+(?!bir )([^;:.]{0,60}?)(?:her |(?:ler|lar)(?=[ ,;]))/.exec(m); return r ? { herkes: true, ft: +r[1], dusman: /düşman|yaratıklar/.test(r[0]) } : null;
}
const yrYen = ad => { const r = /(\d)(?:[–-]\d)?\s*ile yenilenir/.exec(ad || ''); return r ? +r[1] : 0; };
const yrGun = ad => +((/günde (\d+)/.exec(ad || '') || [])[1] || 0);
/* erim ve menzil (ft) */
function yrMenzil(a) {
  const m = String((a && a[1]) || ''), uz = /(\d+)\/(\d+)\s*ft/.exec(m), tek = /Menzilli, (\d+) ft/.exec(m) || /5 ft ya da (\d+) ft/.exec(m), er = /yakın/i.test(m) ? +(/(\d+)\s*ft/.exec(m) || [])[1] || 5 : 0;
  return { erim: er, kisa: uz ? +uz[1] : tek ? +tek[1] : 0, uzun: uz ? +uz[2] : tek ? +tek[1] : 0 };
}

if (KR_DM) {
  const yaz = (kim, ne, detay, toplam) => kayitEkle({ kim, ne, detay: detay || '', toplam: toplam ?? '•', oyuncu: true });
  const yOf = x => (x && !x.kid && x.yad ? yaratikBul(x.yad) : null), ozel = (y, re) => ((y && y.ozellikler) || []).find(o => re.test(o[0])) || null, kisaAd = a => String(a[0]).replace(/\s*\([^)]*\)/g, '');
  const satirOf = h => (h.k ? dm.ini.liste.find(z => z.kid === h.k.id) : h.x), dz = h => (h.k ? kDurum(h.k).durumlar : h.x.durumlar) || [], anah = () => `${dm.ini.tur}:${dm.ini.sira}`;
  const hKey = h => (h.k ? 'k:' + h.k.id : 'm:' + h.x.ad), yari = x => x && x.maxhp > 0 && x.hp != null && x.hp <= x.maxhp / 2, sag = x => !krEtkisiz(x.durumlar || []) && !(x.hp != null && x.hp <= 0);
  const boyOf = h => (h.k ? Y_BOY(hesaplaK(h.k).boyut || 'Orta') : (y => (y ? Y_BOY(String(y.tur || '').split(' ')[0]) : 2))(yOf(h.x)));
  const jet = () => (dmHaritali() ? hrDmJetonlar().filter(j => !j.bekle && !j.npc) : null), jBul = (J, ad) => J && J.find(j => j.ad === ad), taraf = j => !!(j.oyuncu || j.yoldas);
  const at = z => ifadeAt(String(z)), ciftL = L => L.filter(Boolean).join(' · ');
  const YR_GERI = new Map(), YR_KRIT = new Map(), YR_V = []; // vuruş geri alınınca: "yapan|hedef" → işlevler · son kritikler · oyuncuların bu turki isabetleri

  /* ======================= komşuluk, güneş ======================= */
  /* x'in dostu hedefin 5 ft yakınında mı; harita yoksa paneldeki düğme */
  const dostYan = (x, hAd) => { const J = jet(), b = jBul(J, hAd), a = jBul(J, x.ad); if (!a || !b) return x.yrYan === hAd ? 'elle' : ''; return (J.find(j => j !== a && j !== b && taraf(j) === taraf(a) && !j.dustu && !krEtkisiz(j.durumlar) && mzMesafe(j, b) <= 5) || {}).ad || ''; };
  const cevre = (x, re, ft) => { const J = jet(), a = jBul(J, x.ad); if (ozel(yOf(x), re) && sag(x)) return x.ad; if (!a) return ''; const v = dm.ini.liste.find(z => !z.kid && z !== x && sag(z) && ozel(yOf(z), re) && (b => b && mzMesafe(a, b) <= ft)(jBul(J, z.ad))); return v ? v.ad : ''; };
  const Y_GUNES = /^Güneş (Işığı )?(Hassas|Zaaf|Zayıf)|^Vampir Za/, drow = k => !K24(k.ch) && k.ch.irk === 'elf' && k.ch.altirk === 'drow';
  const gunesli = x => !!dm.gunes && !!ozel(yOf(x), Y_GUNES);
  /* oyuncu Drow: etki sayfasına yazılır */
  const gunesEsitle = () => dm.karakterler.forEach(k => { const h = { k, ad: k.ch.ad }, e = yanL(yanO(h)).find(z => z.ad === 'Güneş altında'), gerek = !!dm.gunes && drow(k); if (gerek && !e) yanKur(h, 'Güneş altında', { kim: 'Güneş' }); else if (!gerek && e) yanSil(h, e); });

  /* ======================= saldırı avantajı ======================= */
  { const _sd = saldiriDurumModu; saldiriDurumModu = function (a, b, yakin, ie, hedefAd, eylem) {
    const r = _sd.apply(this, arguments), y = yOf(ie); if (!y) return r; const h = hedefAd ? hedefAdla(hedefAd) : null, T = eylem ? String(eylem[1] || '') : '', o = h && yanO(h), M = eylem ? yrMenzil(eylem) : null, u = h ? dmUzaklik(ie.ad, h.ad) : null;
    if (h && ozel(y, /^Sürü Taktiği/)) { const d = dostYan(ie, h.ad); if (d) r.av.push('Sürü Taktiği'); }
    if (yari(ie) && ozel(y, /^Kanlı (Öfke|Cinnet)/)) r.av.push(ozel(y, /^Kanlı/)[0]);
    if (cevre(ie, /^Otorite Aurası/, 10)) r.av.push('Otorite Aurası');
    if (/Yakaladığı hedefe avantajlı/.test(T) && o && o.yakalayan === ie.ad && dz(h).includes('Yakalanmış')) r.av.push('yakaladığı hedef');
    if (/Savaşın ilk turunda avantajlı/.test(T) && dm.ini.tur === 1) r.av.push('ilk tur');
    if ((a || []).includes('Pervasız') && (M ? M.erim && (u == null ? yakin || !M.kisa : u <= M.erim) : yakin)) r.av.push('Pervasız');
    if (SURUM24.k24 && (a || []).includes('Yakalanmış') && ie.yakalayan && hedefAd && ie.yakalayan !== hedefAd) r.dez.push('yakalanmış');
    if (gunesli(ie)) r.dez.push('güneş ışığı');
    if (M && u != null && M.uzun > M.kisa && u > M.erim && u > M.kisa) r.dez.push(`uzun menzil (${u} ft)`);
    if (h && ozel(y, /^Suikast$/)) { const s = satirOf(h); if (s && dm.ini.tur === 1 && dm.ini.liste.indexOf(s) > dm.ini.liste.indexOf(ie)) r.av.push('Suikast'); if (s && s.sasir) r.kritik = r.kritik || 'sürprize uğramış'; }
    return r;
  }; }
  /* kurtarma avantajları */
  YAN_KURMOD.push((ie, yet, K, av, dez) => {
    const y = yOf(ie); if (!y) return; const D = K.durumlar || [], v = (re, L) => { const o = ozel(y, re); if (o && D.some(d => L.includes(d))) av.push(o[0]); };
    v(/^Cesur/, ['Korkmuş']); v(/^Karanlık Bağlılık/, ['Korkmuş', 'Büyülenmiş']); v(/^İki Kafa/, ['Sağır', 'Kör', 'Büyülenmiş', 'Korkmuş', 'Sersemlemiş', 'Bilinçsiz']); if (yet === 'STR' || yet === 'DEX') v(/^Sağlam Basış/, ['Yerde']);
    if (yari(ie) && ozel(y, /^Kanlı Cinnet/)) av.push('Kanlı Cinnet'); if (cevre(ie, /^Otorite Aurası/, 10)) av.push('Otorite Aurası');
    if (/kovma|ölümsüz kov|turn undead/i.test(K.buyu || '') && (ozel(y, /^Kovulmaya Direnç/) || (/Gulyabani/.test(y.ad) && cevre(ie, /^Kovulmaya Direnç/, 30)))) av.push('Kovulmaya Direnç');
    if (dm.gunes && /(kurtarma|d20 test)/.test((ozel(y, Y_GUNES) || [])[1] || '')) dez.push('güneş ışığı');
  });
  /* Kaçınma: ÇEV + yarı hasar */
  window.yrKacinma = h => (h.k ? krKacinma(h.k.ch, hesaplaK(h.k)) : !!ozel(yOf(h.x), /^Kaçınma/) && !(SURUM24.k24 && krEtkisiz(h.x.durumlar || [])));
  { const _ka = esKurtarmaAt; esKurtarmaAt = function (L0, yet, kz, yar) {
    const L = _ka.apply(this, arguments); L.forEach(s => YR_KRIT.delete(s.ad)); if (yet !== 'DEX' || !yar) return L;
    return L.map(s => { const h = !s.oyuncu && hedefAdla(s.ad); if (!h || !h.x || !yrKacinma(h) || (s.basari && !s.yari)) return s; return s.basari ? Object.assign({}, s, { yari: false, detay: s.detay + ' · Kaçınma: hasar yok' }) : Object.assign({}, s, { basari: true, yari: true, vurdu: false, detay: s.detay + ' · Kaçınma: yarı hasar' }); });
  }; }

  /* ======================= hasar ======================= */
  /* koşarak vurma: 5.5 eylem metninde, 2014 özellikte */
  function yrKosu(x, a) {
    const y = yOf(x), r = /Düz çizgide en az (\d+) ft koşup vurursa \+(\d+d\d+) (\S+) ve/.exec(a[1] || ''); let K = null;
    if (r) K = { ft: +r[1], zar: `${r[2]} ${r[3]}`, kz: 0, it: 0, boy: yrCoz(a[1]).boy };
    else if (a[2] != null) {
      const o = ozel(y, /^(Hücum|Ezici Hücum|Üstüne Atlama)$/), m = o && o[1]; if (!m || !trKucuk(m).includes(trKucuk(a[0]).slice(0, 4))) return null; const e = /\+(\d+d\d+)\s*(delici|kesici|ezici)?/.exec(m), k = Y_KZ.exec(m);
      K = { ft: +(/(\d+) ft/.exec(m) || [])[1] || 20, zar: e ? `${e[1]} ${e[2] || yTip(a[3])}` : '', kz: k ? +k[1] : 0, it: +((/(\d+) ft itilir/.exec(m) || [])[1] || 0), boy: -1, not: (/ve (\S+ bonus eylemle [^.]*)\./.exec(m) || [])[1] || '', ad: o[0] };
    }
    if (!K) return null; const B = yurBilgi(); K.acik = x.yrKos != null ? !!x.yrKos : !!(B && B.ad === x.ad && B.ft >= K.ft); K.ad = K.ad || 'Hücum'; return K;
  }
  const turBir = (x, id) => { if (x.yrTur && x.yrTur.k === anah() && x.yrTur[id]) return false; if (!x.yrTur || x.yrTur.k !== anah()) x.yrTur = { k: anah() }; x.yrTur[id] = 1; return true; };
  /* isabet hasarı: a[3] + koşula bağlı zarlar */
  window.yrHasarAt = function (x, h, a, zm, krt) {
    const y = yOf(x), T = String(a[1] || ''), N = [], P = String(a[3] || '').split('&').map(s => s.trim()), tur0 = P[0].replace(/^\S+\s*/, ''), o = yanO(h) || {}; let r; YR_KRIT.set(h.ad, { kim: x.ad, krit: !!krt });
    if (y) {
      if (yari(x) && (r = /yarıya indiyse hasar (\d+d\d+)/.exec(T))) { P[0] = `${r[1]} ${tur0}`; N.push('sürü yarıya indi'); }
      if ((r = /delici hasar (\d+d\d+[+]\d+) olur/.exec(T)) && o.yakalayan === x.ad) { P[0] = `${r[1]} ${tur0}`; N.push('yakaladığı hedef'); }
      if (zm === 'avantaj' && (r = /avantajlıysa hasar (\d+d\d+[+]\d+)/.exec(T))) { P[0] = `${r[1]} ${tur0}`; N.push('avantajlı'); }
      if (zm === 'avantaj' && (r = /avantajlıysa \+(\d+d\d+) (\S+?)\.?$/.exec(T))) { P.push(`${r[1]} ${r[2]}`); N.push(`avantajlı +${r[1]}`); }
      const K = yrKosu(x, a); if (K && K.acik && K.zar) { P.push(K.zar); N.push(`${K.ad} +${K.zar}`); }
      if (ozel(y, /^Savaş Üstünlüğü/) && dostYan(x, h.ad) && turBir(x, 'su')) { P.push(`2d6 ${tur0}`); N.push('Savaş Üstünlüğü +2d6'); }
      if (ozel(y, /^Sinsi Saldırı/) && (zm === 'avantaj' || (zm !== 'dezavantaj' && dostYan(x, h.ad))) && turBir(x, 'ss')) { P.push(`4d6 ${tur0}`); N.push('Sinsi Saldırı +4d6'); }
      if (ozel(y, /^Sürpriz Saldırı/) && dm.ini.tur === 1 && (satirOf(h) || {}).sasir) { P.push(`2d6 ${tur0}`); N.push('Sürpriz Saldırı +2d6'); }
    }
    const R = yHasarAt(P.join(' & '), krt); if (R && N.length) R.detay += ` (${N.join(', ')})`; return R;
  };

  /* ======================= kullanım: yenilenme, günlük hak, menzil ======================= */
  const isaretle = (x, a) => { if (yrYen(a[0])) (x.yrBek = x.yrBek || {})[a[0]] = 1; };
  window.yrOn = function (x, h, a) {
    const S = dm.ini.yrAlan, ayni = S && S.key === anah() + a[0]; let r; if (ayni && h && S.adlar && !S.adlar.includes(h.ad)) return true; // aynı nefesin öteki hedefi
    if ((x.yrBek || {})[a[0]] && !confirm(`${a[0]}: henüz yenilenmedi. Yine de kullanılsın mı?`)) return false;
    const g = yrGun(a[0]); if (g) { x.yrGun = x.yrGun || {}; if ((x.yrGun[a[0]] || 0) >= g && !confirm(`${a[0]}: bugünkü hakkı bitti. Yine de kullanılsın mı?`)) return false; }
    if (h) {
      const M = yrMenzil(a), u = dmUzaklik(x.ad, h.ad), tek = a[2] == null && (r = /^(\d+) ft içinde(?:ki)? (?:görebildiği |onu gören |istekli|Orta|Büyük|insansı|bir )/.exec(a[1] || '')) ? +r[1] : 0, en = a[2] != null ? Math.max(M.erim, M.uzun) : yrAlan(a[1]) ? 0 : tek;
      if (u != null && en && u > en && !confirm(`${h.ad} ${u} ft uzakta; ${a[0]} en çok ${en} ft'e yetişir. Yine de yapılsın mı?`)) return false;
      const O = yanO(h) || {}, D = dz(h); if (/yakalanmış, etkisiz/.test(a[1] || '') && !D.some(d => ['Yakalanmış', 'Etkisiz', 'Kısıtlanmış', 'Felçli', 'Bilinçsiz', 'Sersemlemiş'].includes(d)) && !confirm(`${a[0]} yalnızca istekli, yakalanmış, etkisiz ya da kısıtlanmış hedefe yapılır. Yine de yapılsın mı?`)) return false;
      if (/^Yakaladığı/.test(a[1] || '') && O.yakalayan !== x.ad && !confirm(`${x.ad} bu hedefi yakalamış görünmüyor. Yine de yapılsın mı?`)) return false;
    }
    if (g) x.yrGun[a[0]] = (x.yrGun[a[0]] || 0) + 1; isaretle(x, a); return true;
  };

  /* ======================= kurtarma ve sonrası ======================= */
  const yetSec = (h, Y) => { if (!Y.yet2) return Y.yet; const b = z => (h.k ? hesaplaK(h.k).kurtarma[z] || 0 : (y => (y ? yKurtarma(y, z) : 0))(yOf(h.x))); return b(Y.yet2) > b(Y.yet) ? Y.yet2 : Y.yet; };
  /* bu hedefe işlemez mi */
  function muaf(h, x, a, Y) {
    const m = Y.on || a[1] || '', y = h.x && yOf(h.x), t = y ? String(y.tur) : h.k ? 'insansı' : '', elf = h.k && ['elf', 'y_elf'].includes(h.k.ch.irk);
    if (/ölümsüz olmayan/i.test(m) && /ölümsüz/.test(t)) return 'ölümsüz'; if (/Elf .*olmayan/.test(m) && elf) return 'elf'; if (/her insansı ve dev|insansı ve devler/.test(m)) return t && !/insansı|dev/.test(t.replace(/^Devasa/, '')) ? 'insansı ya da dev değil' : '';
    if (/(İnsansı hedef|(?:bir|içindeki) insansı)/.test(m) && t && !/insansı/.test(t)) return 'insansı değil'; if (Y.boySart && Y.boy >= 0 && boyOf(h) > Y.boy) return 'çok büyük';
    return (dm.ini.yrBag || {})[`${x.ad}|${kisaAd(a)}|${h.ad}`] ? '24 saat bağışık' : '';
  }
  const sureEkle = (x, h, d, S) => {
    const L = dm.ini.liste, by = S.yapan ? x : satirOf(h) || x, i = L.indexOf(by), son = S.bit === 'son', simdi = i === dm.ini.sira, bu = i > dm.ini.sira ? 0 : 1, v = { hedef: hKey(h), hedefAd: h.ad, durum: d, sure: 1, bitisTur: dm.ini.tur + bu + (son ? 1 : 0), sahip: by.ad }; if (son) v.yrSon = { ad: by.ad, n: simdi ? 2 : 1 };
    dm.ini.sureler = (dm.ini.sureler || []).filter(z => !(z.hedef === v.hedef && z.durum === d)).concat([v]); return () => { dm.ini.sureler = (dm.ini.sureler || []).filter(z => z !== v); };
  };
  /* durumları yaz; yazildi: bağlı oyuncunun kartı zaten yazdı */
  function durumYaz(x, h, a, Y, D, G, yazildi) {
    D = D.filter(d => !etkiBagisik(h, d)); if (!D.length) return []; const o = yanO(h), ad = `${kisaAd(a)} (${x.ad})`, tekrar = Y.tekrar || !!Y.asama, ie = satirOf(h);
    if (h.x) { D = buyuDurumVer(h.x, D, { buyu: ad, esId: 'dm', kim: x.ad, yet: Y.yet, kz: Y.kz, tekrar, kons: !!Y.kons }); (h.x.buyuDurum || []).filter(z => z.buyu === ad).forEach(z => { if (Y.asama) z.yrAsama = Y.asama; if (Y.bekle) { z.tekrar = false; z.yrBekle = 1; } }); G.push(() => D.forEach(d => { hedefDurum(h, d, false); h.x.buyuDurum = (h.x.buyuDurum || []).filter(z => z.buyu !== ad); })); }
    else {
      if (!yazildi) { D = D.filter(d => !dz(h).includes(d)); D.forEach(d => hedefDurum(h, d, true)); }
      if (ie && D.length && (tekrar || Y.kons)) { const E = { buyu: ad, yet: Y.yet, kz: Y.kz, durumlar: D.slice(), kim: x.ad, tekrar: tekrar && !Y.bekle, kons: !!Y.kons }; if (Y.asama) E.yrAsama = Y.asama; if (Y.bekle) E.yrBekle = 1; ie.oyTekrar = (ie.oyTekrar || []).filter(z => z.buyu !== ad).concat([E]); G.push(() => { ie.oyTekrar = (ie.oyTekrar || []).filter(z => z !== E); }); }
      G.push(() => D.forEach(d => hedefDurum(h, d, false)));
    }
    if (D.includes('Yakalanmış')) { o.yakalayan = x.ad; o.yakKz = Y.yakKz || 0; } if (Y.sure && !tekrar) D.forEach(d => G.push(sureEkle(x, h, d, Y.sure))); return D;
  }
  const nekPay = (mk, P) => { if (!Array.isArray(P) || P.length < 2) return mk; const t = P.reduce((s, p) => s + p[0], 0), n = P.filter(p => /nekrotik/.test(p[1])).reduce((s, p) => s + p[0], 0); return t && n ? Math.round(mk * n / t) : mk; };
  function azamiYaz(x, h, n, Y, G) {
    if (!(n > 0)) return ''; if (h.k) { const o = h.k.ch.oyun = h.k.ch.oyun || {}, e0 = +o.azamiEksi || 0; azamiDus(h, n); G.push(() => { o.azamiEksi = Math.max(0, (+o.azamiEksi || 0) - n); if (!o.azamiEksi && !e0) delete o.azamiEksi; hesaplaK(h.k); }); } else azamiDus(h, n);
    let s = `en yüksek CP −${n}`; if (Y.emer && x.hp != null) { const e = x.hp; hedefIyiles({ x, ad: x.ad }, n); const g = x.hp - e; if (g) { s += `, ${x.ad} +${g} CP`; G.push(() => { x.hp = Math.max(0, x.hp - g); }); } } return s;
  }
  const curut = (x, h, G) => { if (!yanKur(h, 'Mumya çürümesi', { kim: x.ad })) return ''; G.push(() => { const e = yanL(yanO(h)).find(z => z.ad === 'Mumya çürümesi'); if (e) yanSil(h, e); }); return 'mumya çürümesi: iyileşemez, her gün en yüksek CP\'si 3d6 düşer (Remove Curse kaldırır)'; };
  function dotYaz(x, h, a, D, G, durum) {
    const v = { hedef: hKey(h), hedefAd: h.ad, ad: kisaAd(a), zar: D.zar, tur: D.tur, zaman: D.yapan ? 'yr' : 'bas', kalan: 0, yet: '', kz: 0, mod: '', bitir: durum ? '' : 'eylemle biter' }; if (D.yapan) v.yrSahip = x.ad; if (durum) v[D.yapan ? 'yrDurum' : 'durum'] = durum;
    dm.ini.dotlar = (dm.ini.dotlar || []).filter(z => !(z.hedef === v.hedef && z.ad === v.ad)).concat([v]); G.push(() => { dm.ini.dotlar = (dm.ini.dotlar || []).filter(z => z !== v); }); return `${D.yapan ? x.ad + ' turunun' : 'her turunun'} başında ${D.zar} ${D.tur}`;
  }
  /* kurtarma çözüldükten sonra. v: { basari, fark, mk, parca, vurMk, vurParca, verilen (kart yazdıysa), D } ; notları döndürür, geri alma işlevlerini G'ye ekler */
  function sonra(x, h, a, Y, v, G) {
    const N = [], itil = ft => { const g = yanIt(h, x.ad, ft); N.push(`${ft} ft itildi${g == null ? ' (jetonu elle oynatın)' : ''}`); };
    if (v.basari) { if (Y.itS) itil(Y.itS); if (Y.bag || /^Ürkütücü Heybet/.test(a[0])) (dm.ini.yrBag = dm.ini.yrBag || {})[`${x.ad}|${kisaAd(a)}|${h.ad}`] = 1; return N; }
    const D = durumYaz(x, h, a, Y, v.D || [], G, !!v.kart); N.push(...D);
    if (v.fark >= 5 && Y.besMetin) { const E = Y.bes.filter(d => !D.includes(d)); if (E.length) { if (E.includes('Taşlaşmış')) { hedefDurum(h, 'Kısıtlanmış', false); if (h.x) h.x.buyuDurum = (h.x.buyuDurum || []).filter(z => !z.yrAsama); else if (satirOf(h)) satirOf(h).oyTekrar = (satirOf(h).oyTekrar || []).filter(z => !z.yrAsama); } N.push(...durumYaz(x, h, { 0: kisaAd(a) + ' 5+' }, E.includes('Taşlaşmış') || E.includes('Bilinçsiz') ? { yet: Y.yet, kz: Y.kz } : Y, E, G).map(d => `${d} (5+ farkla)`)); } else if (!Y.bes.length) N.push(`5+ farkla: ${Y.besMetin}`); }
    if (Y.sifir.length && (h.k ? mevcutHP(h.k, hesaplaK(h.k)) : h.x.hp) === 0) { if (h.k) { const o = h.k.ch.oyun; o.olumB = 3; o.olumF = 0; } N.push('0 CP: dengede, 1 saat ' + durumYaz(x, h, a, {}, Y.sifir, G).join(', ')); }
    const temel = v.vurMk != null ? v.vurMk : v.mk; if (Y.azami) N.push(azamiYaz(x, h, nekPay(temel, v.vurMk != null ? v.vurParca : v.parca), Y, G)); if (Y.curu) N.push(curut(x, h, G)); if (Y.it) itil(Y.it);
    if (Y.dot) N.push(dotYaz(x, h, a, Y.dot, G, ['Yakalanmış', 'Kısıtlanmış'].find(d => (v.D || []).includes(d)) || ''));
    if (Y.slow) { krEtkiVer(h, 'Slow', 'dm', x.ad, { n: 0, krYet: Y.yet, krKz: Y.kz }, false); N.push('Slow'); }
    [['hiz0', 'Donakaldı'], ['sis', 'Zehirli Sis'], ['bocek', 'Böcek Bulutu']].forEach(([k, ad]) => { if (Y[k] && yanKur(h, ad, { kim: x.ad })) N.push(ad); });
    if (!N.filter(Boolean).length && !v.mk && Y.kalan) N.push(Y.kalan.slice(0, 160)); return N;
  }
  /* bir hedefe kurtarma attır. R: { toplam, detay, parca, son } ya da null ; ek: { vurMk, vurParca, G } */
  function uygula(x, h, a, Y, R, ek) {
    ek = ek || {}; const ne = muaf(h, x, a, Y); if (ne) { yaz(h.ad, `${kisaAd(a)}: etkilenmedi`, ne, '—'); return; }
    const yet = yetSec(h, Y), kucuk = Y.boy < 0 || boyOf(h) <= Y.boy, D = Y.durumlar.filter(d => kucuk || !['Yerde', 'Yakalanmış', 'Kısıtlanmış'].includes(d)), n = R ? Math.max(0, R.toplam) : 0, tip = R ? (R.parca ? R.parca.map(p => p[1]).join(' + ') : R.son) : '', parca = R ? R.parca || [[n, tip]] : null, V = { x, a, Y, yet, vurMk: ek.vurMk, vurParca: ek.vurParca };
    if (h.k && tpTehdit(h, { tur: 'kurtarma', kim: x.ad, ne: a[0], yet, kz: Y.kz, hasar: n, hasarDetay: R ? R.detay : '', tip, parca, yari: Y.yari, durumlar: D, yr: V })) return;
    const K = h.k ? krDmKurtarma(h.k, yet, Y.kz, { buyu: false, durumlar: D.concat(Y.bes), tip }) : canavarKurtarma(h.x, yet, Y.kz, /Slow|Charm|Bakış|Büyüle/.test(a[0] + a[1]), D.concat(Y.bes)), kac = n && yet === 'DEX' && Y.yari && yrKacinma(h);
    const mk0 = !n ? 0 : kac ? (K.basari ? 0 : Math.floor(n / 2)) : K.basari ? (Y.yari ? Math.floor(n / 2) : 0) : n, dv = mk0 ? hasarVer(h, mk0, { parca, kim: x.ad }) : null, G = ek.G || [];
    const N = sonra(x, h, a, Y, { basari: K.basari, fark: K.oto ? 0 : Y.kz - K.toplam, mk: dv ? dv.mk : 0, parca, vurMk: ek.vurMk, vurParca: ek.vurParca, D }, G).filter(Boolean);
    yaz(h.ad, `${kisaAd(a)}: ${YETENEK_KISA[yet]} kurtarması (KZ ${Y.kz}) → ${K.basari ? 'kurtardı' : 'kurtaramadı'}${n ? ` · ${dv ? dv.mk : 0} hasar${kac ? ' (Kaçınma)' : ''}` : ''}${N.length ? ' · ' + N.join(', ') : ''}`, `${K.detay}${K.oto ? '' : ' = ' + K.toplam}${dv ? `${dv.not} · kalan CP ${dv.kalan ?? '?'}` : ''}`, dv ? dv.mk : K.basari ? '✓' : '✗');
  }
  /* bağlı oyuncunun kartı çözülünce */
  { const _dc = tpDmCevap; tpDmCevap = function (b, m) {
    if (m.secim === 'ilhamYeniden') { const C = (TP.cozulen || {})[m.id]; if (C && C.yrG) C.yrG.splice(0).forEach(f => f()); }
    const P = TP.bekleyen[m.id] || ((TP.cozulen || {})[m.id] || {}).P, r = _dc.apply(this, arguments), C = (TP.cozulen || {})[m.id]; if (!P || !P.yr || !C || C.yrG && C.yrG.length || TP.bekleyen[m.id] || P.esId !== b.esId || !Number.isFinite(+m.toplam)) return r;
    const k = kBul(P.kid), V = P.yr; if (!k) return r; const h = { k, ad: k.ch.ad }, G = C.yrG = [], basari = !m.oto && +m.toplam >= P.kz, N = sonra(V.x, h, V.a, V.Y, { basari, fark: m.oto ? 0 : P.kz - +m.toplam, mk: C.mk, parca: P.parca, vurMk: V.vurMk, vurParca: V.vurParca, D: P.durumlar, kart: true }, G).filter(z => z && !(P.durumlar || []).includes(z));
    if (N.length) yaz(h.ad, `${kisaAd(V.a)}: ${N.join(', ')}`, V.x.ad, '⚠'); G.push(() => {}); ES.cizBekle = true; return r;
  }; }
  /* ikinci kurtarmada da kalan taşlaşır */
  const tasla = (h, z, ad) => { hedefDurum(h, 'Kısıtlanmış', false); hedefDurum(h, z, true); yaz(h.ad, `🗿 ${ad}: ${z}`, 'ikinci kurtarmada da kaldı', '🗿'); };
  { const _ot = tpOyTekrarIsle; tpOyTekrarIsle = function (P, h, basari) { const r = _ot.apply(this, arguments), z = P && P.oyTekrar; if (z && z.yrAsama && !basari && h && h.k) { const ie = satirOf(h); if (ie) ie.oyTekrar = (ie.oyTekrar || []).filter(q => q.buyu !== z.buyu); tasla(h, z.yrAsama, z.buyu); } return r; }; }

  /* ======================= isabetten sonra ======================= */
  /* v: { mk, krt, r, kalan } ; hasar uygulandıktan ve oyuncuya bildirildikten sonra çağrılır */
  window.yrIsabet = function (x, h, a, v) {
    if (!h || !(h.k || h.x)) return; v = v || {}; const Y = yrCoz(a[1]), T = String(a[1] || ''), G = [], N = [], P = v.r && v.r.parca, y = yOf(x), kucuk = Y.boy < 0 || boyOf(h) <= Y.boy; let r; YR_GERI.set(`${x.ad}|${h.ad}`, G);
    const K = yrKosu(x, a);
    if (K && K.acik) {
      if (K.kz) uygula(x, h, [K.ad, ''], { kz: K.kz, yet: 'STR', yet2: '', yari: false, durumlar: ['Yerde'], bes: [], sifir: [], asama: '', it: K.it, boy: -1 }, null, { G }); else if ((K.boy < 0 || boyOf(h) <= K.boy) && !dz(h).includes('Yerde') && !etkiBagisik(h, 'Yerde')) { hedefDurum(h, 'Yerde', true); G.push(() => hedefDurum(h, 'Yerde', false)); N.push('Yerde'); }
      if (K.not) N.push(`yere düşerse ${K.not}`); x.yrKos = false; // koşu bir vuruşa yeter
    }
    if (Y.kz) uygula(x, h, a, Y, Y.zar ? yHasarAt(Y.zar) : null, { vurMk: v.mk || 0, vurParca: P, G });
    else {
      if (Y.azami) N.push(azamiYaz(x, h, nekPay(v.mk || 0, P), Y, G)); if (Y.curu) N.push(curut(x, h, G)); if (Y.dot) N.push(dotYaz(x, h, a, Y.dot, G));
      const yan = (ad, bit, w) => { const hh = w || h; if (yanKur(hh, ad, { kim: x.ad, bit })) { N.push(`${ad}${w ? '' : ''}: ${YAN[ad].yazi({ ad, kimden: x.ad, n: 0 })}`); G.push(() => { const e = yanL(yanO(hh)).find(z => z.ad === ad && z.kimden === x.ad); if (e) yanSil(hh, e); }); } };
      if (/sonraki saldırısı dezavantajlı/.test(T)) yan('Zayıflatma', 'hson'); if (/hedefe yapılan bir sonraki saldırı avantajlı/.test(T)) yan('Açık hedef'); if (/bu turdaki bir sonraki saldırısı avantajlı/.test(T)) yan('Fırsat kolluyor', '', { x, ad: x.ad }); if (/hızı[^.]*? 10 ft azalır/.test(T)) yan('Yavaşlatma', 'hson');
      if ((r = /(\d+) ft'e kadar itilir/.exec(T)) && kucuk) { const g = yanIt(h, x.ad, +r[1]); N.push(`${r[1]} ft itildi${g == null ? ' (jetonu elle oynatın)' : ''}`); }
      if ((r = /GÜÇ puanı (\d+d\d+) azalır/.exec(T))) {
        const e = yanL(yanO(h)).find(z => z.ad === 'Güç Emme'), n = at(r[1]).toplam, t = (e ? +e.n || 0 : 0) + n, puan = h.k ? (hesaplaK(h.k).puan || {}).STR : ((yOf(h.x) || {}).puan || [])[0]; if (!h.k && !puan) return;
        yanKur(h, 'Güç Emme', { kim: x.ad, n: t }); G.push(() => { const z = yanL(yanO(h)).find(q => q.ad === 'Güç Emme'); if (z) { if (t - n) z.n = t - n; else yanSil(h, z); } }); N.push(`GÜÇ −${n} (toplam −${t}${puan ? `, kalan ${Math.max(0, puan - t)}` : ''})${puan && t >= puan ? ' ☠ GÜÇ 0: ölür' : ''}`);
      }
    }
    if (h.x && yrMenzil(a).erim && dmYakin(x.ad, h.ad, true)) atesGeri(x, { x, ad: x.ad }, h.x);
    if (y && (v.kalan === 0 && ozel(y, /^Kudurma/))) N.push('Kudurma: bonus eylemle hızının yarısı kadar ilerleyip ısırabilir'); if (y && h.x && yari(h.x) && ozel(y, /^Azgınlık/)) N.push('Azgınlık: bonus eylemle ilerleyip bir Parçalama daha yapabilir (günde 1)');
    if (N.filter(Boolean).length) yaz(h.ad, `${kisaAd(a)}: ${N.filter(Boolean).join(' · ')}`, x.ad, '⚠');
  };
  { const _yv = yEtkiVer; yEtkiVer = function (x, h, a) { const V = _yv.apply(this, arguments), k = yrCoz((a || [])[1]).yakKz; if (k && V.includes('Yakalanmış')) yanO(h).yakKz = k; return V; }; }
  { const _yg = yEtkiGeri; yEtkiGeri = function (P, h) { const r = _yg.apply(this, arguments), k = P && h && `${P.kim}|${h.ad}`, G = k && YR_GERI.get(k); if (G) { YR_GERI.delete(k); G.splice(0).reverse().forEach(f => f()); Object.keys(TP.bekleyen).forEach(i => { const z = TP.bekleyen[i]; if (z.yr && z.yr.vurMk != null && z.kim === P.kim && z.hedefAd === h.ad) { if (z.satir) z.satir.ne = z.satir.ne.replace(/⏳.*$/, '— saldırı ıskaladı'); delete TP.bekleyen[i]; const b = tpBaglanti(h.k); if (b) tpSonuc(b, i, 'Saldırı ıskaladı: kurtarma gerekmiyor.'); } }); } return r; }; }
  /* yakından vuran yanar (2014 Ateş Biçimi) */
  function atesGeri(x, h, v) { const o = ozel(yOf(v), /^Ateş Biçimi/), r = o && /5 ft içinden yakın dövüşle vuran (\d+d\d+) (\S+)/.exec(o[1]); if (!r) return; const n = at(r[1]).toplam, d = hasarVer(h, n, { parca: [[n, r[2]]], kim: v.ad }); yaz(h.ad, `🔥 Ateş Biçimi: ${d.mk} ateş hasarı`, `${v.ad} yakından vuruldu${d.not}`, d.mk); }

  /* ======================= kurtarmalı ve alan eylemleri ======================= */
  /* true: burada çözüldü */
  window.yrEylem = function (x, h, a) {
    const Y = yrCoz(a[1], a[3]), A = yrAlan(a[1]);
    if (!Y.kz) {
      if (!Y.dot || !/^Yakaladığı/.test(a[1] || '') || !h) return false; const G = [], D = durumYaz(x, h, a, {}, yrDurumlar(a[1]).filter(d => d !== 'Yakalanmış'), G); yanO(h).yakalayan = x.ad;
      yaz(h.ad, `${kisaAd(a)}: ${D.concat(dotYaz(x, h, a, Y.dot, G, 'Kısıtlanmış')).join(', ')}`, `${x.ad} ısırıkla yuttu (önce Isırık isabet etmeli)`, '⚠'); return true;
    }
    if (!h && !A && a[3]) return false; if (!h && !A) { yaz(x.ad, a[0], (a[1] || '').slice(0, 300)); return true; }
    if (/^Üstüne atılan/.test(a[1])) { const K = canavarKurtarma(x, Y.yet, Y.kz, false); yaz(x.ad, `${kisaAd(a)}: ${K.basari ? 'kayayı yakaladı, hasar yok' : 'yakalayamadı'}`, `${K.detay} = ${K.toplam} · KZ ${Y.kz}`, K.basari ? '✓' : '✗'); return true; }
    const key = anah() + a[0], S0 = dm.ini.yrAlan, ayni = S0 && S0.key === key && A, hasarli = a[3] && Y.anlik; etkiSaldirdi(x, true); if (Y.kons) x.kons = `${kisaAd(a)} (${x.ad})`;
    const R = ayni ? S0.R : hasarli ? yHasarAt(a[3]) : null, adlar = ayni ? S0.adlar : []; if (A) dm.ini.yrAlan = { key, R, adlar };
    const vur = L => { L.forEach(z => { if (!adlar.includes(z.ad)) adlar.push(z.ad); uygula(x, z, a, Y, R); }); if (!L.length) yaz(x.ad, `${a[0]}: alanda kimse yok`, '', '—'); };
    if (R && !ayni) kayitEkle({ kim: x.ad, ne: `${a[0]} hasarı${A ? ' (herkese aynı zar)' : ''}`, detay: `${R.detay} ${R.son} · KZ ${Y.kz} ${YETENEK_KISA[Y.yet]}`, toplam: Math.max(0, R.toplam) });
    const J = jet(), ben = jBul(J, x.ad), canli = z => z && (z.k || z.x) && !(z.x && z.x.hp === 0);
    if (A && A.sekil && ben && !ayni) {
      const geri = () => { if (yrYen(a[0]) && x.yrBek) delete x.yrBek[a[0]]; dm.ini.yrAlan = null; yaz(x.ad, `${a[0]}: vazgeçildi`, '', '—'); dmKaydet(); ciz(); };
      dm.sekme = 'masa'; setTimeout(() => {
        if (!HR.dmKok) { vur(h ? [h] : []); ciz(); return; }
        hrSablonBaslat(HR.dmKok, { ad: a[0], kaynak: x.ad, sekil: A.sekil, ft: A.ft, gen: A.gen || 5, menzil: A.menzil || null, iptal: geri, bitir: (L, r) => { vur(L.filter(z => z !== x.ad).map(z => hedefAdla(z)).filter(canli)); if (r && r.hucreler && r.hucreler.length) alanEkle({ ad: a[0], hucreler: r.hucreler, ft: r.ft, anlik: true, turYazi: R ? R.son : '' }, x.ad); dmKaydet(); ciz(); } });
      }, 80);
      yaz(x.ad, `📐 ${a[0]}: alanı haritada yerleştirin`, `${A.ft} ft ${A.sekil === 'koni' ? 'koni' : A.sekil === 'cizgi' ? 'çizgi' : 'yarıçap'}`); return true;
    }
    if (A && A.herkes && A.ft && !(ayni && h)) {
      const L = ben ? J.filter(j => j !== ben && !j.dustu && (!A.dusman || taraf(j) !== taraf(ben)) && mzMesafe(ben, j) <= A.ft).map(j => hedefAdla(j.ad)) : A.dusman || !h ? dm.ini.liste.filter(z => z.kid && kBul(z.kid)).map(z => ({ k: kBul(z.kid), ad: kBul(z.kid).ch.ad })) : [h];
      vur(L.filter(canli)); return true;
    }
    if (!h) { yaz(x.ad, `${a[0]}: hedef seçin`, 'alandaki her hedefi seçip düğmeye yeniden basın; hasar zarı aynı kalır'); return true; }
    vur([h]); if (A && !ayni) yaz(x.ad, `${a[0]}: başka hedef varsa`, 'hedefi değiştirip aynı düğmeye yeniden basın; hasar zarı aynı kalır'); return true;
  };

  /* ======================= hasar alınca ======================= */
  { const _hv = hasarVer; hasarVer = function (h, mk, b) {
    const x = h && h.x, y = yOf(x), hp0 = x ? x.hp : null, r = _hv.apply(this, arguments); if (!x || !r || !(r.mk > 0)) return r; b = b || {};
    const V = b.kim && YR_V.find(z => z.ad === h.ad && z.kim === b.kim); if (V) { V.hasar += r.mk; V.parca = V.parca.concat(b.parca || []); } if (!y) return r;
    const T = [...new Set((b.parca || []).flatMap(p => (+p[0] > 0 ? hasarTurleri(p[1]) : [])))], Z = x.yrTH && x.yrTH.k === anah() ? x.yrTH : (x.yrTH = { k: anah(), top: 0, kes: 0 }); Z.top += r.mk; x.yrTip = [...new Set([...(x.yrTip || []), ...T])];
    if (T.includes('soğuk') && ozel(y, /^Donma/)) { yanKur({ x, ad: x.ad }, 'Donma', { kim: x.ad }); yaz(x.ad, '❄ Donma: hızı −20 ft', 'bir sonraki turunun sonuna dek', '❄'); }
    if (ozel(y, /^Çok Başlı/)) { if (x.yrBas == null) x.yrBas = 5; if (Z.top >= 25 && !Z.bas) { Z.bas = 1; x.yrBas--; x.yrOlenBas = (x.yrOlenBas || 0) + 1; yaz(x.ad, `🐉 Bir baş öldü: kalan ${x.yrBas}`, 'bu turda 25+ hasar aldı', '☠'); if (x.yrBas <= 0) { x.hp = 0; r.kalan = 0; } } }
    if (ozel(y, /^Kopan Uzuvlar/) && yari(x) && x.hp > 0) { Z.kes += (b.parca || []).filter(p => /kesici|kesme/.test(p[1])).reduce((s, p) => s + p[0], 0); if (Z.kes >= 15 && !Z.uzuv && (x.yrUzuv || 0) < 4) { Z.uzuv = 1; x.yrUzuv = (x.yrUzuv || 0) + 1; yaz(x.ad, '🦾 Bir uzvu koptu', `ayrı bir Trol Uzvu olur (${x.yrUzuv}/4); eksik uzuv başına 1 yorgunluk`, '🦾'); } }
    if (hp0 > 0 && x.hp === 0) {
      const ks = YR_KRIT.get(h.ad), krit = !!(ks && ks.krit && ks.kim === b.kim); let kal = '';
      if (ozel(y, /^Ölümsüz Dayanıklılığı/) && !T.includes('ışıyan') && !krit) { const K = canavarKurtarma(x, 'CON', 5 + r.mk, false); if (K.basari) kal = 'Ölümsüz Dayanıklılığı'; yaz(x.ad, `Ölümsüz Dayanıklılığı: DAY kurtarması (KZ ${5 + r.mk}) → ${K.basari ? '1 CP ile ayakta' : 'düştü'}`, `${K.detay} = ${K.toplam}`, K.basari ? '✓' : '✗'); }
      else if (ozel(y, /^Yılmaz/) && r.mk <= 7 && !x.yrYilmaz) { x.yrYilmaz = 1; kal = 'Yılmaz'; yaz(x.ad, 'Yılmaz: 1 CP ile ayakta', 'dinlenene dek bir kez', '✓'); }
      if (kal) { x.hp = 1; r.kalan = 1; const A = HASAR_ANI.get(x); if (A) A.sonra = haOku(h); }
    }
    return r;
  }; }

  /* ======================= tur başı ve sonu ======================= */
  function turSonu(c) {
    dm.ini.yrAlan = null; const h = c.kid ? (k => k && { k, ad: k.ch.ad })(kBul(c.kid)) : { x: c, ad: c.ad }; if (!h) return;
    dm.ini.sureler = (dm.ini.sureler || []).filter(s => { if (!s.yrSon || s.yrSon.ad !== c.ad || --s.yrSon.n > 0) return true; const g = hedefCoz(s.hedef); if (g) { hedefDurum(g, s.durum, false); if (g.x) g.x.buyuDurum = (g.x.buyuDurum || []).filter(z => z.d !== s.durum); } yaz(s.hedefAd, `${s.durum} sona erdi`, `${c.ad} turunu bitirdi`, '⏱'); return false; });
    if (c.kid) return; const y = yOf(c); delete c.yrKos; delete c.yrYan; let o, r;
    if ((o = ozel(y, /^Ateş Aurası/)) && sag(c) && (r = /(\d+) ft içindeki her yaratık (\d+d\d+) (\S+)/.exec(o[1]))) {
      const J = jet(), b = jBul(J, c.ad); if (!b) yaz(c.ad, `🔥 Ateş Aurası: ${r[1]} ft içindekiler ${r[2]} ateş alır ve yanar`, 'harita yok: Ölçü ya da süreli hasar panelinden uygulayın', '🔥');
      else J.filter(j => j !== b && !j.dustu && mzMesafe(b, j) <= +r[1]).map(j => hedefAdla(j.ad)).filter(z => z && (z.k || z.x)).forEach(z => { const n = at(r[2]).toplam, d = hasarVer(z, n, { parca: [[n, r[3]]], kim: c.ad }); if (d.mk) dotYaz(c, z, ['Yanma'], { zar: '1d4', tur: 'ateş' }, []); yaz(z.ad, `🔥 Ateş Aurası: ${d.mk} ateş hasarı${d.mk ? ', yanıyor' : ''}`, `${c.ad}${d.not} · kalan CP ${d.kalan ?? '?'}`, d.mk); });
    }
    if (c.yrOlenBas) { const n = c.yrOlenBas; delete c.yrOlenBas; if (c.hp > 0 && !(c.yrTip || []).includes('ateş')) { c.yrBas += 2 * n; hedefIyiles({ x: c, ad: c.ad }, 20 * n); yaz(c.ad, `🐉 ${2 * n} yeni baş çıktı: ${c.yrBas} baş, +${20 * n} CP`, 'ateş hasarı almadı', '🐉'); } else if (c.hp > 0) yaz(c.ad, 'Yeni baş çıkmadı', 'ateş hasarı aldı', '—'); }
    if (ozel(y, /^Çok Başlı/)) c.yrTip = [];
  }
  function turBasi(x, c) {
    /* önceki sahibin tekrar kurtarması: kalan taşlaşır */
    if (c && !c.kid) { const E = (c.buyuDurum || []).filter(z => z.yrAsama && z.tekrar); if (E.length) { c.buyuDurum = c.buyuDurum.filter(z => !E.includes(z)); tasla({ x: c, ad: c.ad }, E[0].yrAsama, E[0].buyu); } }
    if (c) [...(c.buyuDurum || []), ...(c.oyTekrar || [])].forEach(z => { if (z.yrBekle) { delete z.yrBekle; z.tekrar = true; } });
    if (!x) return; gunesEsitle(); const h = x.kid ? (k => k && { k, ad: k.ch.ad })(kBul(x.kid)) : { x, ad: x.ad }; dm.ini.yrSor = null; if (!h) return; const y = yOf(x); let o, r;
    if (y) {
      delete x.yrTepki; if ((x.durumlar || []).includes('Pervasız')) x.durumlar = x.durumlar.filter(d => d !== 'Pervasız');
      if ((o = ozel(y, /^Yenilenme$/)) && (r = /(\d+) CP kazanır/.exec(o[1])) && x.maxhp) {
        const K = x.yrTip || [], trol = /asit/.test(o[1]), kes = trol ? K.find(t => t === 'asit' || t === 'ateş') : /ışıyan/.test(o[1]) ? K.find(t => t === 'ışıyan') || (dm.gunes ? 'güneş ışığı' : '') : '', hp = x.hp ?? x.maxhp;
        if (kes) yaz(x.ad, 'Yenilenme işlemedi', kes + (hp <= 0 && trol ? ' · turuna 0 CP ile başladı: ölür' : ''), hp <= 0 ? '☠' : '—'); else if ((hp > 0 || (trol && !x.yrOldu)) && hp < x.maxhp) { x.hp = Math.min(x.maxhp, hp + +r[1]); yaz(x.ad, `💚 Yenilenme: +${x.hp - hp} CP${hp <= 0 ? ', ayağa kalkabilir' : ''}`, `CP ${x.hp}/${x.maxhp}`, '+' + (x.hp - hp)); }
        if (kes && hp <= 0 && trol) x.yrOldu = 1;
      }
      if (!ozel(y, /^Çok Başlı/)) x.yrTip = [];
      if (sag(x) || !(x.hp <= 0)) Object.keys(x.yrBek || {}).forEach(ad => { const z = zarAt(6), n = yrYen(ad), ol = z >= n; if (ol) delete x.yrBek[ad]; kayitEkle({ kim: x.ad, ne: `${ad.replace(/\s*\([^)]*\)/, '')}: ${ol ? 'yenilendi' : 'yenilenmedi'}`, detay: `d6[${z}], ${n}${n < 6 ? '+' : ''} gerek`, toplam: ol ? '✓' : '✗', dmOzel: true }); });
      if (dm.gunes && x.hp > 0 && (r = /güneşte(?: turuna başlarsa)?[^.]*?(\d+) ışıyan/.exec((ozel(y, /^Vampir Za/) || [])[1] || ''))) { const d = hasarVer(h, +r[1], { parca: [[+r[1], 'ışıyan']], kim: 'Güneş' }); yaz(x.ad, `☀ Güneşte: ${d.mk} ışıyan hasar`, `kalan CP ${d.kalan}`, d.mk); x.yrTip = []; }
    }
    /* sahibinin turunda işleyen süreli hasar (sarılma, yutma, içine alma) */
    dm.ini.dotlar = (dm.ini.dotlar || []).filter(d => {
      if (!d.yrSahip) return true; const g = hedefCoz(d.hedef), by = dm.ini.liste.find(z => z.ad === d.yrSahip); if (!g || !by || by.hp === 0 || (g.x && g.x.hp === 0) || (d.yrDurum && !dz(g).includes(d.yrDurum))) return false; if (by !== x) return true;
      const z = at(d.zar), v = hasarVer(g, z.toplam, { parca: [[z.toplam, d.tur]], kim: x.ad }); yaz(g.ad, `⏱ ${d.ad}: ${v.mk} ${d.tur} hasarı`, `${x.ad} turunun başı · ${z.detay}${v.not} · kalan CP ${v.kalan ?? '?'}`, v.mk); return true;
    });
    /* çevresinde tura başlayanı etkileyenler */
    const J = jet(), a = jBul(J, x.ad); if (!a || (h.x && h.x.hp === 0)) return;
    dm.ini.liste.filter(z => !z.kid && z !== x && sag(z) && jBul(J, z.ad)).forEach(z => {
      const zy = yOf(z), b = jBul(J, z.ad), u = mzMesafe(a, b); let q;
      if ((q = ozel(zy, /^Leş Kokusu/)) && u <= 5 && !etkiBagisik(h, 'Zehirlenmiş') && !/ölümsüz/.test((y || {}).tur || '')) uygula(z, h, ['Leş Kokusu', q[1]], Object.assign({}, yrCoz(q[1]), { durumlar: ['Zehirlenmiş'], sure: { bit: 'bas', yapan: false }, bag: true }), null);
      if ((q = ozel(zy, /^Taşlaştıran Bakış/)) && u <= 30 && !dz(h).includes('Kör') && !dz(h).includes('Taşlaşmış') && taraf(a) !== taraf(b)) dm.ini.yrSor = { x: z.ad, h: x.ad };
    });
  }
  { const _il = iniIlerle; iniIlerle = function () {
    const c = dm.ini.liste[dm.ini.sira]; try { if (c) turSonu(c); } catch (e) { console.warn(e); } const r = _il.apply(this, arguments); try { turBasi(dm.ini.liste[dm.ini.sira], c); } catch (e) { console.warn(e); } return r;
  }; }

  /* ======================= oyuncunun isabeti: tepkiler ve yakından vuranın yanması ======================= */
  /* [{ id, yazi, zs }] */
  function tepkiler(V) {
    const x = dm.ini.liste.find(z => z.ad === V.ad && !z.kid), y = yOf(x); if (!y || x.yrTepki || !sag(x) || yanTepkisiz(x.ad)) return []; const T = (y.ozellikler || []).concat(y.eylemler || []), b = re => T.find(o => re.test(o[0])), L = []; let o; const coz = n => V.nat !== 20 && V.top < V.zs + n;
    if (V.melee && (o = b(/^Savuşturma/))) { const n = +(/\+\s*(\d)/.exec(o[1]) || [])[1] || 2; if (coz(n)) L.push({ id: 'savus', zs: n, yazi: `🛡 Savuştur (ZS +${n})`, ad: 'Savuşturma' }); }
    if (V.melee && b(/^Karşı Hamle/) && coz(3)) L.push({ id: 'karsi', zs: 3, yazi: '⚔ Karşı Hamle (ZS +3)', ad: 'Karşı Hamle' });
    if (b(/^Kum Kasırgası/) && coz(2)) L.push({ id: 'kum', zs: 2, yazi: '🌪 Kum Kasırgası (ZS +2)', ad: 'Kum Kasırgası' });
    o = b(/^Koruyucu Büyü/); const sh = o || (tpYaratikBuyuListe(y).includes('Shield') ? ['Shield'] : null); if (sh && coz(5) && !(yrGun(sh[0]) && ((x.yrGun || {})[sh[0]] || 0) >= yrGun(sh[0]))) L.push({ id: 'shield', zs: 5, yazi: '🛡 Shield (ZS +5)', ad: 'Shield', gun: sh[0] });
    if (!V.melee && V.hasar > 0 && (o = b(/^Mermi Saptırma/)) && !(x.yrBek || {})[o[0]]) L.push({ id: 'saptir', yazi: '🪨 Mermi saptır (1d10+6)', ad: 'Mermi Saptırma', bek: o[0] });
    if (b(/^Saldırı Yönlendirme/)) L.push({ id: 'yonlen', yazi: '🔀 Yanındakine yönlendir', ad: 'Saldırı Yönlendirme' }); return L;
  }
  const vurusGeri = V => { V.s.vurdu = false; V.s.kritik = false; if (V.hasar) hedefGeri({ x: dm.ini.liste.find(z => z.ad === V.ad), ad: V.ad }, V.hasar); for (const z of dm.kayit) { if (z === V.satir0) break; if (z.kim === V.kim && z.uyg && z.uyg[V.ad] != null) { z.uyg[V.ad] = 0; if (z.kalan) delete z.kalan[V.ad]; } } const key = Object.keys(ES.isabetler || {}).find(k => (ES.isabetler[k] || []).includes(V.s)), k = V.esId && esDmKarakter(V.esId), b = k && tpBaglanti(k); if (key && b) esGonder(b.conn, { t: 'isabet', gid: key.slice(key.indexOf(':') + 1), sonuc: ES.isabetler[key].map(s => ({ ad: s.ad, vurdu: s.vurdu, kritik: s.kritik })) }); };
  { const _ih = esIsabetHesapla; esIsabetHesapla = function (hedefler, sd, esId) {
    const L = _ih.apply(this, arguments), k = esId && esDmKarakter(esId), kim = k ? k.ch.ad : 'Oyuncu', key = anah(); for (let i = YR_V.length - 1; i >= 0; i--) if (YR_V[i].key !== key) YR_V.splice(i, 1);
    L.forEach(s => {
      YR_KRIT.set(s.ad, { kim, krit: !!s.kritik }); const h = hedefAdla(s.ad); if (!h || !h.x || !s.vurdu) return; const melee = Array.isArray(sd.yakin) ? sd.yakin.includes(s.ad) : sd.sald === 'melee', ek = /\+(\d) siper/.exec(String(s.zs));
      YR_V.unshift({ key, s, ad: s.ad, kim, esId, top: +sd.toplam || 0, nat: +sd.nat || 0, zs: (parseInt(s.zs) || 0) + (ek ? +ek[1] : 0), melee, hasar: 0, parca: [], satir0: dm.kayit[0] }); YR_V.splice(8);
      if (k && melee && sd.sald !== 'buyu' && dmYakin(kim, s.ad, true)) atesGeri(null, { k, ad: kim }, h.x);
    }); return L;
  }; }
  function tepkiYap(V, id) {
    const T = tepkiler(V).find(t => t.id === id), x = dm.ini.liste.find(z => z.ad === V.ad && !z.kid); if (!T || !x) return; const h = { x, ad: x.ad }; x.yrTepki = 1; if (T.gun && yrGun(T.gun)) { x.yrGun = x.yrGun || {}; x.yrGun[T.gun] = (x.yrGun[T.gun] || 0) + 1; }
    if (T.zs) {
      vurusGeri(V); YR_V.splice(YR_V.indexOf(V), 1); yaz(x.ad, `${T.yazi}: ${V.kim} ıskaladı`, `${V.top} < ZS ${V.zs + T.zs}${V.hasar ? ` · ${V.hasar} hasar geri alındı` : ''}${id === 'kum' ? ' · 60 ft\'e kadar ışınlanır; vardığı yerin 5 ft yakınındaki seçtikleri kör olur' : id === 'shield' && !yrGun(T.gun) && T.gun === 'Shield' ? ' · 1. seviye yuva harcar' : ''}`, '🛡');
      if (id === 'shield') yanKur(h, 'Shield (yaratık)', { kim: x.ad }); if (id === 'karsi') tpDmFirsat(x.ad, V.kim);
    } else if (id === 'saptir') {
      x.yrBek = x.yrBek || {}; x.yrBek[T.bek] = 1; const n = at('1d10+6'), g = Math.min(n.toplam, V.hasar); hedefGeri(h, g); V.hasar -= g; yaz(x.ad, `🪨 Mermi Saptırma: hasar ${g} azaldı`, `${n.detay}${V.hasar <= 0 ? ' · sıfırlandı: 60 ft içinde birine yöneltebilir (KZ 17 ÇEV, 1d10+6 güç)' : ''}`, `−${g}`);
    } else {
      const J = jet(), a = jBul(J, x.ad), uy = z => z && !z.kid && z !== x && sag(z) && boyOf({ x: z }) <= 2 && boyOf({ x: z }) >= 1, z = dm.ini.liste.find(q => uy(q) && (!a || (b => b && mzMesafe(a, b) <= 5)(jBul(J, q.ad)))); if (!z) { x.yrTepki = 0; alert('5 ft yakınında Küçük ya da Orta boy bir müttefiki yok.'); return; }
      const n = V.hasar, P = V.parca, vur = V.nat === 20 || V.top >= (parseInt(z.zs) || 0); vurusGeri(V); YR_V.splice(YR_V.indexOf(V), 1); if (a) { const H = hrDm(), p = H.konum[x.ad]; H.konum[x.ad] = H.konum[z.ad]; H.konum[z.ad] = p; hrDmYenile(); }
      const d = vur && n ? hasarVer({ x: z, ad: z.ad }, n, { parca: P }) : null; yaz(x.ad, `🔀 Saldırı Yönlendirme → ${z.ad}: ${vur ? 'isabet' : 'ıska'}${d ? `, ${d.mk} hasar` : ''}`, vur && !n ? `hasar gelince ${z.ad} üzerine uygulayın` : 'yer değiştirdiler', '🔀');
    }
  }

  /* ======================= sıradaki paneli ======================= */
  const Y_HATIR = /^(Saldırgan|Kudurma|Azgınlık|Hücum \(bonus|Bedensiz|Cisimsiz|Kuşatma|Su Zaafı|Suya Duyar|Su Biçimi|Hava Biçimi|Ateş Biçimi|Tepkili|Tetikte Baş|Balçık|Yapışkan|Vampir Za|Sisl?e? ?Kaç|Sisli Kaç|Çevik Kaçış|Kurnaz|Ölümsüz Çevik|Şekil Değiş|Sıçrama|Kaya Yakalama|Toprakta|Ruh Kav|Yeniden Doğ)/;
  const dug = (id, yazi, bas, not) => `<button type="button" class="dugme kucuk${bas ? ' ana' : ''}" data-yr="${esc(id)}" aria-pressed="${!!bas}" title="${esc(not || '')}">${esc(yazi)}</button>`;
  { const _sp = siradakiPanel; siradakiPanel = function () {
    let r = _sp.apply(this, arguments); const x = dm.ini.liste[dm.ini.sira], y = yOf(x), S = [];
    const V = YR_V.filter(v => v.key === anah()).map((v, i) => [v, i, tepkiler(v)]).filter(v => v[2].length); V.forEach(([v, , T]) => S.push(`<div class="sp-satir"><b>${esc(v.ad)}</b> tepkisi · ${esc(v.kim)} vurdu (${v.top}, ZS ${v.zs}${v.hasar ? `, ${v.hasar} hasar` : ''}): ${T.map(t => dug(`tepki:${YR_V.indexOf(v)}:${t.id}`, t.yazi, false, 'Tepkisini harcar')).join(' ')}</div>`));
    const q = dm.ini.yrSor; if (q && x && q.h === x.ad) S.push(`<div class="sp-satir">👁 <b>${esc(q.x)}</b> 30 ft içinde. ${dug('bakis', 'Bakışa uğradı: kurtarma', false, 'Gözünü kaçırmadıysa')} <small>gözünü kaçıran ona dezavantajla saldırır</small></div>`);
    if (dm.ini.liste.some(z => ozel(yOf(z), Y_GUNES) || (z.kid && kBul(z.kid) && drow(kBul(z.kid))))) S.push(`<div class="sp-satir">${dug('gunes', dm.gunes ? '☀ Güneş altında ✓' : '☀ Güneş altında', dm.gunes, 'Doğrudan güneş ışığı var: güneşe hassas olanlar dezavantajlı')}</div>`);
    if (y) {
      const T = [], hAd = (h => (h ? h.ad : ''))(dm.ini.sonHedef ? hedefCoz(dm.ini.sonHedef) : null), K = (y.eylemler || []).map(a => yrKosu(x, a)).find(Boolean);
      if (K) T.push(dug('kos', `🏃 En az ${K.ft} ft koştu${K.acik ? ' ✓' : ''}`, K.acik, 'Düz çizgide koşup vurursa ek etki. Haritada yürüdüyse kendiliğinden seçilir'));
      if (!jet() && ozel(y, /^(Sürü Taktiği|Savaş Üstünlüğü|Sinsi Saldırı)/)) T.push(dug('yan', `👥 Hedefin yanında dostu var${x.yrYan && x.yrYan === hAd ? ' ✓' : ''}`, x.yrYan && x.yrYan === hAd, 'Harita yokken: hedefin 5 ft yakınında etkisiz olmayan dostu var'));
      if (ozel(y, /^Pervasız/)) { const p = (x.durumlar || []).includes('Pervasız'); T.push(dug('perv', `🪓 Pervasız${p ? ' ✓' : ''}`, p, 'Turunun başında: yakın saldırıları avantajlı, sıradaki turuna dek ona yapılanlar da')); }
      (y.ozellikler || []).forEach((o, i) => { if (!yrYen(o[0]) || /tepki/.test(o[0])) return; const b = (x.yrBek || {})[o[0]]; T.push(dug('oz:' + i, `✨ ${kisaAd(o)}${b ? ' ⏳' : ''}`, false, (b ? 'Henüz yenilenmedi. ' : '') + o[1])); });
      if (ozel(y, /^Çok Başlı/)) T.push(`<span>🐉 Baş: <b>${x.yrBas ?? 5}</b> <small>(o kadar ısırık)</small></span>`);
      const H = (y.ozellikler || []).filter(o => Y_HATIR.test(o[0])); if (T.length) S.push(`<div class="sp-satir">${T.join(' ')}</div>`); if (H.length) S.push(`<div class="sp-satir"><small>Unutma: ${H.map(o => `<span title="${esc(o[1])}" tabindex="0"><u>${esc(kisaAd(o))}</u></span>`).join(', ')}</small></div>`);
      (y.eylemler || []).forEach((a, i) => { const b = (x.yrBek || {})[a[0]], g = yrGun(a[0]) && ((x.yrGun || {})[a[0]] || 0) >= yrGun(a[0]); if (b || g) r = r.replace(`data-eylem="sirEylem" data-e="${i}" title="`, `style="opacity:.5" data-eylem="sirEylem" data-e="${i}" title="${b ? 'Henüz yenilenmedi' : 'Bugünkü hakkı bitti'}. `); });
    }
    return S.join('') + r;
  }; }
  /* düğmesi olmayan yenilenir özellikler */
  function ozEylem(x, o, hv) {
    if ((x.yrBek || {})[o[0]] && !confirm(`${kisaAd(o)}: henüz yenilenmedi. Yine de kullanılsın mı?`)) return; isaretle(x, o); const h = hedefCoz(hv), by = /(Slow|Charm Person)/.exec(o[1]);
    if (by) { dm.ini.spB = Object.assign({}, dm.ini.spB || {}, { ad: by[1], kz: +(/KZ (\d+)/.exec(o[1]) || [])[1] || 13, sv: '' }); yaz(x.ad, `✨ ${kisaAd(o)}: ${by[1]}`, 'aşağıdaki büyü satırına yazıldı; hedefi seçip büyüyü yaptırın', '✨'); return; }
    if (/^Savaş Narası/.test(o[0])) { const g = h && h.x ? h : { x, ad: x.ad }, z = at('2d10+5'); g.x.gecici = Math.max(parseInt(g.x.gecici) || 0, z.toplam); yanKur(g, 'Savaş Narası', { kim: x.ad }); yaz(g.ad, `📣 Savaş Narası: ${z.toplam} geçici CP`, `${z.detay} · sonraki turunun başına dek saldırıları avantajlı`, '+' + z.toplam); return; }
    yaz(x.ad, kisaAd(o), o[1]);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-yr]'); if (!b) return; e.stopPropagation(); const x = dm.ini.liste[dm.ini.sira], [id, p1, p2] = b.dataset.yr.split(':'), sp = document.getElementById('sp-hedef'), hv = sp ? sp.value : dm.ini.sonHedef || ''; if (sp) dm.ini.sonHedef = hv; if (!x) return;
    if (id === 'gunes') { dm.gunes = !dm.gunes; gunesEsitle(); } else if (id === 'tepki') { const V = YR_V[+p1]; if (V) tepkiYap(V, p2); }
    else if (id === 'bakis') { const q = dm.ini.yrSor, z = q && dm.ini.liste.find(v => v.ad === q.x), o = z && ozel(yOf(z), /^Taşlaştıran Bakış/), h = q && hedefAdla(q.h); dm.ini.yrSor = null; if (o && h) uygula(z, h, ['Taşlaştıran Bakış', o[1]], Object.assign({}, yrCoz(o[1]), { bekle: true }), null); }
    else if (id === 'kos') { const K = ((yOf(x) || {}).eylemler || []).map(a => yrKosu(x, a)).find(Boolean); x.yrKos = !(K && K.acik); }
    else if (id === 'yan') { const h = hedefCoz(hv); if (!h) { alert('Önce bir hedef seçin.'); return; } x.yrYan = x.yrYan === h.ad ? '' : h.ad; }
    else if (id === 'perv') { const D = x.durumlar || [], v = D.includes('Pervasız'); x.durumlar = v ? D.filter(d => d !== 'Pervasız') : D.concat(['Pervasız']); if (!v) yaz(x.ad, '🪓 Pervasız', 'yakın saldırıları avantajlı; sıradaki turuna dek ona yapılan saldırılar da', '🪓'); }
    else if (id === 'oz') { const o = ((yOf(x) || {}).ozellikler || [])[+p1]; if (o) ozEylem(x, o, hv); }
    ES.cizBekle = true; dmKaydet(); ciz();
  }, true);
}
