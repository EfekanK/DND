/* Kural tamamlamaları: barbar, savaşçı, keşiş, hırsız, korucu, paladin. kural_yan.js yardımcılarını kullanır.
   index.html ve dm.html ortak yükler; DM işleri KR_DM, oyuncu işleri !KR_DM bloklarında. */
'use strict';

/* ======================= ortak ======================= */
const s1Alt = (s, cls, alt, sv = 1) => !!(s && s.altVar && s.altVar(cls, alt)) && TP_SV(s, cls) >= sv;
const s1KZ = (s, y) => 8 + s.pb + s.mod[y];
const s1Acik = () => typeof ES !== 'undefined' && ES.durum === 'acik' && !!ES.conn;
const s1Ben = c => c.ch.ad || 'Ben';
const s1Hak = (c, s, id, n = 1) => { const r = o24Kay(s, id); return r && ykKalan(c, r) >= n ? r : null; };
const s1Gon = m => { if (s1Acik()) esGonder(ES.conn, m); return s1Acik(); };
const s1Agir = s => typeof krAgir === 'function' && !!krAgir(s);
const s1Not = (g, t) => { if (g) g.detay = (g.detay || '') + `<br><small>${esc(t)}</small>`; };
const s1Yuva = (c, s, n) => ozYuvalar(c.ch, s, n).filter(y => y.kul < y.max && y.yol !== 'oyun.pakt').sort((a, b) => a.seviye - b.seviye)[0];
const s1Ofkeli = (ch, s) => !!((ch.oyun || {}).ofkeli) && TP_SV(s, 'barbarian') > 0;
/* uçuş ve hayvan biçimi özellikleri ağır zırhta (Şahin: her zırhta) çalışmaz */
const s1Zirhsiz = s => !s.zirh || s.zirh.tur === 'none';
/* kendine ya da dostlara ZS bonusu: sıradaki turlarının başına dek */
function s1Zs(c, adlar, n, ad) { const ben = s1Ben(c); if (adlar.includes(ben)) { const o = c.ch.oyun = c.ch.oyun || {}; o.zsEk = (Array.isArray(o.zsEk) ? o.zsEk : []).filter(e => e.ad !== ad).concat([{ ad, ek: n, sira: true }]); } s1Gon({ t: 'etkiVer', tur: 's1', ne: 'zs', hedef: adlar, n, ad }); }
/* durum kaldır: kendinden hemen, herkesten DM üzerinden */
function s1Temizle(c, adlar, D, neden) { if (adlar.includes(s1Ben(c))) { const o = c.ch.oyun = c.ch.oyun || {}; o.durumlar = (o.durumlar || []).filter(d => !D.includes(d)); } s1Gon({ t: 'etkiVer', tur: 's1', ne: 'temizle', hedef: adlar, durumlar: D, ad: neden }); }
function s1Iyi(c, ad, n, neden) {
  if (ad !== s1Ben(c)) { s1Gon({ t: 'etkiVer', tur: 'iyiles', miktar: n, hedef: [ad], ad: neden }); return `${ad}: ${n} CP${s1Acik() ? '' : ' (elle ekleyin)'}`; }
  const s = hesapla(c.ch), o = c.ch.oyun = c.ch.oyun || {}, once = o.hp === '' || o.hp == null ? s.hp : +o.hp; o.hp = Math.min(s.hp, once + n); if (o.hp > 0) { o.olumB = 0; o.olumF = 0; bilincsizEsitle(o); } return `CP ${once} → ${o.hp}/${s.hp}`;
}
function s1Gecici(c, ad, n, neden) { if (ad === s1Ben(c)) { const o = c.ch.oyun = c.ch.oyun || {}; o.gecici = Math.max(parseInt(o.gecici) || 0, n); } else s1Gon({ t: 'etkiVer', tur: 'gecici', miktar: n, hedef: [ad], ad: neden }); }
/* bir havuzu kişilere dağıt: cb([[ad, n], …]) */
function s1Dagit(baslik, not, havuz, cb) {
  tpKisiSec({ baslik, aciklama: not, benDahil: true, coklu: true, max: 12 }, adlar => {
    if (adlar.length < 2) return adlar.length ? cb([[adlar[0], havuz]]) : undefined; const m = document.getElementById('modal'), ic = document.getElementById('modal-icerik'), pay = Math.floor(havuz / adlar.length); if (!m || !ic) return undefined;
    ic.innerHTML = `<h3>${esc(baslik)}</h3><p>Toplam en çok ${havuz}.</p>${adlar.map((a, i) => `<label class="fz-satir"><span>${esc(a)}</span><input type="number" min="0" max="${havuz}" value="${pay + (i < havuz % adlar.length ? 1 : 0)}" data-s1-pay="${i}"></label>`).join('')}<div class="oz-secenek"><button type="button" class="dugme ana" data-s1-tamam>Dağıt</button></div>`;
    ic.querySelector('[data-s1-tamam]').addEventListener('click', () => { const L = [...ic.querySelectorAll('[data-s1-pay]')].map(i => [adlar[+i.dataset.s1Pay], Math.max(0, Math.floor(+i.value) || 0)]).filter(x => x[1] > 0), t = L.reduce((n, x) => n + x[1], 0); if (!t) return; if (t > havuz) { alert(`Toplam ${t}: en çok ${havuz} dağıtabilirsin.`); return; } m.hidden = true; cb(L); });
    m.hidden = false; return undefined;
  });
}
/* tek seçimlik pencere: L = [[yazı, değer]] */
function s1Sec(baslik, not, L, cb) {
  const m = document.getElementById('modal'), ic = document.getElementById('modal-icerik'); if (!m || !ic) return;
  ic.innerHTML = `<h3>${esc(baslik)}</h3><p>${esc(not || '')}</p><div class="oz-secenek">${L.map((x, i) => `<button type="button" class="dugme" data-s1-sec="${i}">${esc(x[0])}</button>`).join('')}</div>`;
  ic.querySelectorAll('[data-s1-sec]').forEach(b => b.addEventListener('click', () => { m.hidden = true; cb(L[+b.dataset.s1Sec][1]); })); m.hidden = false;
}
/* son saldırının toplamını değiştir: DM isabeti yeniden hesaplar (Hassas Saldırı ile aynı yol) */
function s1AtakEkle(c, son, n, ad, detay, yirmi) {
  son = OZ.gecmis.find(x => x.gid === son && x.saldiri) || null; if (!son) { alert('Önce saldırı zarını at.'); return false; }
  const e = son.saldiri.toplam, yeni = e + n; son.saldiri.toplam = yeni; ykBitir(c, Object.assign({ ad, toplam: yeni, detay: esc(`${detay} · saldırı ${e} → ${yeni}`) }, (son.hedef || []).length ? { hedef: son.hedef, gid: son.gid, hassas: true, saldiri: Object.assign({}, son.saldiri, { toplam: yeni, nat: yirmi ? 20 : son.saldiri.nat === 1 ? 1 : 0 }) } : {})); return true;
}

/* ---- kısa süreli etkiler */
yanTanim('Topallatan Darbe', { bit: 'bas', hiz: -15, yazi: () => 'hızı −15 ft' });
yanTanim('Sarsan Darbe', { bit: 'bas', kurDez: { ilk: true }, firsatYok: true, yazi: () => 'sıradaki kurtarması dezavantajlı, fırsat saldırısı yapamaz' });
yanTanim('Yaran Darbe', { bit: 'bas', arti: 5, yazi: e => `ona ${e.kimden || 'yapan'} dışındakilerin sıradaki saldırısı +5` });
yanTanim('Coşturan Varlık', { bit: 'bas', atAv: 'hep', kurAv: {}, yazi: () => 'saldırıları ve kurtarmaları avantajlı' });
yanTanim('Dikkati Dağıldı', { bit: 'bas', hedefAv: { ilk: true, kim: 'baska' }, yazi: e => `${e.kimden || 'yapan'} dışındakilerin ona sıradaki saldırısı avantajlı` });
yanTanim('Çalışılmış Hedef', { bit: 'son', hedefAv: { ilk: true, kim: 'yapan' }, yazi: e => `${e.kimden || 'yapan'} ona sıradaki saldırısında avantajlı` });
yanTanim('Gizemli Darbe izi', { bit: 'son', yazi: e => `${e.kimden || 'yapan'} büyüsüne karşı sıradaki kurtarması dezavantajlı` });
yanTanim('Sersemletici Darbe: sarsıldı', { bit: 'bas', hizYari: true, hedefAv: { ilk: true, kim: '' }, yazi: () => 'hızı yarıya indi, ona sıradaki saldırı avantajlı' });
yanTanim('Tepkisiz', { bit: 'son', tepkiYok: true, yazi: () => 'tepki kullanamaz' });
yanTanim('Fırsat saldırısı yok', { bit: 'bas', firsatYok: true, yazi: () => 'fırsat saldırısı yapamaz' });
yanTanim('Şaşkın', { bit: 'hson', yazi: () => 'turunda hareket, eylem ya da bonus eylemden yalnızca biri' });
yanTanim('Sindirildi', { yazi: () => 'Korkmuş kaldıkça turunda hareket, eylem ya da bonus eylemden yalnızca biri; hasar alınca biter' });
yanTanim('Vuruşu dağıldı', { bit: 'buson', atDezBaska: false, yazi: e => `${e.kimden || 'korucu'} hedefine bu tur diğer saldırıları dezavantajlı` });
yanTanim('Köklendi', { bit: 'buson', hiz0: true, yazi: () => 'hızı 0' });
yanTanim('Koruyan Darbe', { bit: 'bas', zs: 2, yazi: () => 'ZS ve ÇEV kurtarması +2 (yarım siper)' });
yanTanim('Çeviklik Aurası', { bit: 'hson', hiz: 10, yazi: () => 'hızı +10 ft' });
yanTanim('Element Uyumu', { sure: 100, ucma: s => (TP_SV(s, 'monk') >= 11 ? s.hiz : 0), yazi: () => 'silahsız vuruş erimi +10 ft, element hasarı; 11. sv uçma ve yüzme' });
yanTanim('Yaşayan Efsane', { sure: 100, yazi: () => 'KAR kontrolleri avantajlı; turda bir ıskayı isabete çevirir; kurtarmayı tepkiyle yeniden atar' });
yanTanim('Eşsiz Atlet', { sure: 600, yazi: () => 'Atletizm ve Akrobasi avantajlı, uzun ve yüksek atlama +10 ft, taşıma iki kat' });
yanTanim('Kutsal Hale', { get sure() { return SURUM24.k24 ? 100 : 10; }, yazi: () => (SURUM24.k24 ? 'aurada turuna başlayan düşman ışıltı hasarı alır; iblis ve ölümsüzlere karşı kurtarmaların avantajlı' : '30 ft içinde turuna başlayan düşman 10 ışıltı hasarı alır; iblis ve ölümsüz büyülerine karşı kurtarmaların avantajlı') });
yanTanim('Kadim Şampiyon', { sure: 10, yazi: () => 'tur başında 10 CP; 1 eylemlik paladin büyülerin bonus eylem' });
yanTanim('İntikam Meleği', { get sure() { return SURUM24.k24 ? 100 : 600; }, ucma: () => 60, yazi: () => `uçma 60 ft; ${SURUM24.k24 ? 'aurada' : '30 ft içinde'} turuna başlayan düşman BİL kurtarması atar, başaramazsa Korkmuş` });

/* hız: yarıya inme ve koşullu ekler (kural_yan sabit değerleri kendisi uygular) */
{ const _h = hesapla; hesapla = function (ch) {
  const s = _h.apply(this, arguments), o = ch && ch.oyun; if (!s || !s.mod) return s;
  if (s1Alt(s, 'barbarian', 'totem', 6) && s.secim && s.secim('totemGorunum', 'kaplan')) ['athletics', 'acrobatics', 'stealth', 'survival'].filter(b => s.secim('kaplanBeceri', b)).forEach(b => { const B = s.beceri[b]; if (B && !B.uzman) { s.beceri[b] = Object.assign({}, B, { uzman: true, bonus: B.bonus + s.pb }); } });
  if (!o) return s; const L = yanL(o);
  if (o.ofkeli) {
    if (!s1Agir(s) && s.secim && s.secim('totem', 'geyik') && !s.k24) s.hiz += 15;
    if (!s1Agir(s) && s.secim && s.secim('totemUyum', 'kartal') || (s.k24 && s1Zirhsiz(s) && s.secim && s.secim('yabanGuc', 'sahin'))) s.ucma = Math.max(s.ucma || 0, s.hiz);
  }
  if (L.some(e => YAN[e.ad].hizYari)) s.hiz = Math.floor(s.hiz / 2);
  if (L.some(e => e.ad === 'Koruyan Darbe')) s.kurtarma = Object.assign({}, s.kurtarma, { DEX: s.kurtarma.DEX + 2 });
  return s;
}; }
/* Kaplan Görünümü (2014): iki beceri yeterliliği */
if (typeof SECIMLER !== 'undefined' && !SECIMLER.some(g => g.id === 'kaplanBeceri')) {
  const i = SECIMLER.findIndex(g => g.id === 'totemGorunum'); SECIMLER.splice(i + 1, 0, { id: 'kaplanBeceri', ad: 'Kaplan Görünümü becerileri', sayi: (s, ch) => (SEC_ALT(s, 'barbarian', 'totem') && SEC_SV(s, 'barbarian') >= 6 && [].concat(((ch && ch.secimler) || {}).totemGorunum || []).includes('kaplan') ? 2 : 0), secenekler: { athletics: { ad: 'Atletizm', aciklama: 'Atletizm yeterliliği.' }, acrobatics: { ad: 'Akrobasi', aciklama: 'Akrobasi yeterliliği.' }, stealth: { ad: 'Gizlilik', aciklama: 'Gizlilik yeterliliği.' }, survival: { ad: 'Hayatta Kalma', aciklama: 'Hayatta Kalma yeterliliği.' } } });
  const D = (SECIMLER.find(g => g.id === 'disiplin') || { secenekler: {} }).secenekler.dagsavunma; if (D && D.on && D.on.sv) D.on.sv = 17; // Eternal Mountain Defense
}
/* Baykuş (5.5): karanlık görüş +60 ft */
if (typeof hsKaranlikGorus === 'function') { const _kg = hsKaranlikGorus; hsKaranlikGorus = function (c) { const n = _kg.apply(this, arguments), L = ((c && c.secimler) || {}).yabanYuz || []; return Array.isArray(L) && L.includes('baykus') && c.sinif && K24(c) ? n + 60 : n; }; }
/* Ayı Görünümü: taşıma iki kat; Eşsiz Atlet de öyle */
{ const _yk = yukHesapla; yukHesapla = function (ch, s) { const r = _yk.apply(this, arguments); if ((!s.k24 && s1Alt(s, 'barbarian', 'totem', 6) && [].concat((ch.secimler || {}).totemGorunum || []).includes('ayi')) || etkiVar(ch, 'Eşsiz Atlet')) { r.kapasite *= 2; if (r.yuklu) r.yuklu *= 2; if (r.agir) r.agir *= 2; } return r; }; }
/* ölüm kurtarması avantajı (koruma.js sorar) */
function s1OlumAv(ch) { if (!ch || !K24(ch)) return ''; const s = hesapla(ch); return s1Alt(s, 'fighter', 'champion', 18) ? 'Hayatta Kalan' : ''; }
/* 18-20 doğal 20 sayılır */
const s1Olum20 = (ch, z) => (z >= 18 && s1OlumAv(ch) ? 20 : z);
/* DM'in attığı ÇEV kurtarmaları: Kaçınma var mı */
function s1Kac(h, yet) { return !!(h && h.k && yet === 'DEX' && krKacinma(h.k.ch, hesaplaK(h.k))); }

/* ---- 0 CP'de ayakta kalma: Amansız Öfke, Ölümsüz Nöbetçi (hem oyuncu hem DM hesaplar) */
{ const _am = amansiz; amansiz = function (ch, onceHp) {
  const n = _am.apply(this, arguments); if (n) return n; const o = ch.oyun = ch.oyun || {}; if (!(onceHp > 0) || +o.hp !== 0 || o.olumF >= 3) return n || ''; const s = hesapla(ch), c = { ch };
  const kal = v => { o.hp = Math.max(1, Math.min(s.hp, v)); o.olumB = 0; o.olumF = 0; };
  if (TP_SV(s, 'barbarian') >= 11 && o.ofkeli) {
    const kz = 10 + 5 * (+o.amansizOfke || 0), k = KR_DM && dm.karakterler.find(z => z.ch === ch), r = k ? krDmKurtarma(k, 'CON', kz, {}) : (() => { const e = krKartEtki(ch, s, { yet: 'CON' }), d = ozD20(s.kurtarma.CON, zarModuBirlestir('normal', e), 'kurtarma'); return { toplam: d.toplam, detay: d.detay, basari: d.toplam >= kz }; })(); o.amansizOfke = (+o.amansizOfke || 0) + 1;
    if (r.basari) { kal(s.k24 ? 2 * TP_SV(s, 'barbarian') : 1); return `😤 Amansız Öfke: DAY ${r.detay} = ${r.toplam} (KZ ${kz}) → ${o.hp} CP ile ayakta kaldı`; }
    const yazi = `DAY ${r.detay} = ${r.toplam} (KZ ${kz})`; if (KR_DM) kayitEkle({ kim: ch.ad, ne: '😤 Amansız Öfke: tutmadı', detay: yazi, toplam: '✗', oyuncu: true }); else setTimeout(() => ozEkle({ ad: '😤 Amansız Öfke: tutmadı', toplam: '✗', detay: esc(yazi) }), 0);
  }
  const r = s1Alt(s, 'paladin', 'ancients', 15) && s1Hak(c, s, 'nobetci'); if (r) { ykHarca(c, r); kal(s.k24 ? 1 + 3 * TP_SV(s, 'paladin') : 1); return `🌿 Ölümsüz Nöbetçi: 0 yerine ${o.hp} CP ile ayakta kaldı (uzun dinlenmeye dek bir kez)`; }
  return '';
}; }
{ const _ky = kaynakYenile; kaynakYenile = function (ch, s, tur) {
  const r = _ky.apply(this, arguments), o = ch.oyun = ch.oyun || {}; delete o.amansizOfke; delete o.s1Tele; delete o.s1Bagnaz; delete o.yemin; delete o.kutsalSilah;
  if (tur === 'kisa' && s && s.k24 && TP_SV(s, 'ranger') >= 10 && +o.yorgunluk > 0) o.yorgunluk = +o.yorgunluk - 1; // Yorulmaz
  return r;
}; }

/* ---- bağışıklıklar */
const s1AuraFt = s => (TP_SV(s, 'paladin') >= 18 ? 30 : 10);
/* DM: bu kişiyi aurası içine alan ilk paladin (koşula uyan) */
function s1AuraKim(h, uy) {
  if (!KR_DM || !h) return null; for (const k2 of dm.karakterler) { const s2 = hesaplaK(k2); if (TP_SV(s2, 'paladin') < 6 || mevcutHP(k2, s2) <= 0 || !uy(s2, k2)) continue; if (krEtkisiz(kDurum(k2).durumlar || [])) continue; if (k2 === h.k) return k2; const u = s1Uz(k2.ch.ad, h.ad || (h.k && h.k.ch.ad)); if (u != null && u <= s1AuraFt(s2)) return k2; } return null;
}
/* DM: iki jeton arası ft; harita yoksa null */
function s1Uz(a, b) { if (!KR_DM || !dmHaritali()) return null; const J = hrDmJetonlar(), x = J.find(j => j.ad === a), y = J.find(j => j.ad === b); return x && y ? mzMesafe(x, y) : null; }
{ const _eb = etkiBagisik; etkiBagisik = function (h, d) {
  const n = _eb.apply(this, arguments); if (n || !h || !h.k) return n; const s = hesaplaK(h.k), ch = h.k.ch;
  if ((d === 'Büyülenmiş' || d === 'Korkmuş') && s1Alt(s, 'barbarian', 'berserker', 6) && (ch.oyun || {}).ofkeli) return s.k24 ? 'Kör Öfke' : 'Zihinsiz Öfke';
  if (d === 'Zehirlenmiş' && TP_SV(s, 'monk') >= 10 && !s.k24) return 'Beden Saflığı'; if (d === 'Zehirlenmiş' && s.k24 && s1Alt(s, 'druid', 'land', 10)) return 'Doğanın Koruması';
  if (d === 'Büyülenmiş' && s1AuraKim(h, s2 => s1Alt(s2, 'paladin', 'devotion', 7))) return 'Adanmışlık Aurası'; return n;
}; }
{ const _od = oyuncuDirencleri; oyuncuDirencleri = function (k) {
  const L = _od.apply(this, arguments), s = hesaplaK(k), ch = k.ch; if (!s.k24 && TP_SV(s, 'monk') >= 10) L.push({ t: hasarTurleri('zehir'), ad: 'Beden Saflığı', bagisik: true });
  if (etkiVar(ch, 'Element Uyumu') && s1Alt(s, 'monk', 'elements', 17) && (ch.oyun || {}).s1Element) L.push({ t: hasarTurleri(trKucuk(ch.oyun.s1Element)), ad: 'Element Zirvesi' }); return L;
}; }
/* kurtarma avantajları */
{ const _ia = krIrkAv; krIrkAv = function (ch, s, v) {
  const n = _ia.apply(this, arguments); if (n) return n; const D = [...(v.durumlar || []), ...(v.tekrarD || [])]; if (D.includes('Korkmuş') && s.secim && s.secim('avciSavunma', 'irade')) return 'Çelik İrade';
  return n;
}; }

/* ---- etkisi süren kurtarmalar: tur sonunda yeniden ya da hasarla biten */
const S1_TEKRAR = ['Zehir', 'Bayılt', 'Kandıran Dönüş', 'Doğanın Öfkesi', 'Göz Korkutan Varlık', 'Zihni Parçala', 'Kandıran Büyü'];
{ const _oe = ozEkle; ozEkle = function (g) { if (!KR_DM && g && g.kurtarma) { const K = g.kurtarma; if (S1_TEKRAR.includes(K.buyu)) K.tekrar = true; s1KurtarmaHazir(g); } return _oe.apply(this, arguments); }; }
['Bayılt', 'Düşmanları Sindir', 'Kutsal Olmayanı Kov', 'İnançsızları Kov', 'Düşmanı Lanetle'].forEach(b => { HASAR_SON[b] = { kim: 'herkes', ne: 'bit' }; });
KR_BITIS.push([/^Toplu Korku/, () => 'bas']);

/* ======================= oyuncu: tur başı, tur sonu, savaş başı ======================= */
const s1Gunluk = (ad, toplam, detay) => ozEkle({ ad, toplam, detay: esc(detay || '') });
/* kurtarma kaydı gitmeden: adı ve dezavantajı düzelt */
function s1KurtarmaHazir(g) {
  const K = g.kurtarma, c = tpBaglam(); if (!c) return; if (K.buyu === 'Açık El Tekniği' && K.yet === 'STR') K.buyu = 'Açık El İtmesi';
  if (K.buyu === 'Doğanın Öfkesi' && !K24(c.ch)) K.s1 = 1;
  /* Büyülü Pusu (gizemli düzenbaz 9): gizliyken yapılan büyüye karşı kurtarma dezavantajlı */
  if (BUYU_BUL[K.buyu] && !K.dez) { const o = c.ch.oyun || {}; if ((o.saklandi || (o.durumlar || []).includes('Görünmez')) && s1Alt(hesapla(c.ch), 'rogue', 'arcanetrickster', 9)) { K.dez = (g.hedef || []).slice(); s1Not(g, 'Büyülü Pusu: gizliydin, kurtarma dezavantajlı'); } }
}
/* inisiyatif atınca dolanlar */
function s1SavasBasi(c) {
  const s = hesapla(c.ch), y = [], dol = (id, esik, n, ad) => { const r = o24Kay(s, id); if (r && ykKalan(c, r) <= esik) { const k = ykKalan(c, r); o24Ver(c, r, n - k); y.push(ad); } };
  if (!s.k24 && s1Alt(s, 'fighter', 'battlemaster', 15)) dol('ustunluk', 0, 1, 'Amansız: 1 üstünlük zarı geri geldi');
  if (TP_SV(s, 'monk') >= (s.k24 ? 15 : 20)) dol('ki', s.k24 ? 3 : 0, 4, s.k24 ? 'Kusursuz Odak: odağın 4 oldu' : 'Kusursuz Benlik: 4 ki geri geldi');
  if (y.length) { c.kaydet(); s1Gunluk('⚔ Savaş başladı', '✓', y.join(' · ')); }
}
function s1TurBasi(c) {
  const s = hesapla(c.ch), o = c.ch.oyun = c.ch.oyun || {}, E = ekoAl(c), y = [], hp = o.hp === '' || o.hp == null ? s.hp : +o.hp;
  if (s.k24 && s1Alt(s, 'fighter', 'champion', 10) && !o.ilham && hp > 0) { o.ilham = 1; y.push('Kahraman Savaşçı: Kahramanca İlham kazandın'); }
  if (etkiVar(c.ch, 'Kadim Şampiyon') && hp > 0 && hp < s.hp) { o.hp = Math.min(s.hp, hp + 10); y.push(`Kadim Şampiyon: CP ${hp} → ${o.hp}`); }
  if (s.k24 && s1Alt(s, 'ranger', 'gloomstalker', 3) && ES.ini && +ES.ini.tur === 1) { E.ftEk = (E.ftEk || 0) + 10; y.push('Dehşet Pusucusu: bu tur hızın +10 ft'); }
  if (TP_SV(s, 'rogue') >= 17 && s1Alt(s, 'rogue', 'thief') && ES.ini && +ES.ini.tur === 1 && !o.s1Ref) { o.s1Ref = 1; y.push('Hırsızın Refleksleri: bu ilk turda inisiyatifinin 10 altında bir sıran daha var; DM\'e hatırlat'); }
  o.s1OfkeTur = o.ofkeli ? (+o.s1OfkeTur || 0) + 1 : 0; if (y.length) s1Gunluk('🔔 Turun başladı', '✓', y.join(' · '));
}
function s1TurSonu(c) {
  const s = hesapla(c.ch), o = c.ch.oyun = c.ch.oyun || {}, E = ekoAl(c);
  if (s.k24 && TP_SV(s, 'monk') >= 10) { const d = ['Büyülenmiş', 'Korkmuş', 'Zehirlenmiş'].find(z => (o.durumlar || []).includes(z)); if (d) { s1Temizle(c, [s1Ben(c)], [d], 'Kendini Yenileme'); s1Gunluk(`☯ Kendini Yenileme: ${d} bitti`, '✓', 'tur sonunda kendiliğinden'); c.kaydet(); c.yenile(); } }
  if (s.k24 && o.ofkeli && TP_SV(s, 'barbarian') < 15 && !E.s1Sald && (+o.s1OfkeTur || 0) > 0) s1Gunluk('😠 Öfken bitiyor olabilir', '!', 'Bu tur düşmana saldırmadın, kurtarma attırmadın ve bonus eylemle sürdürmedin. Kural: öfke biter ("Öfkeyi bitir" düğmesi).');
}
if (!KR_DM) {
  { const _ei = ekoIniKontrol; ekoIniKontrol = function () {
    const once = OZ._ekoBen, E0 = tpBaglam() && Object.assign({}, ekoAl(tpBaglam())), r = _ei.apply(this, arguments), c = tpBaglam(), n = ES.ini && Array.isArray(ES.ini.liste) ? ES.ini.liste.length : 0; if (!c) return r; const E = ekoAl(c);
    if (!n) { OZ._s1Sav = 0; delete E.s1Ini; const o = c.ch.oyun || {}; delete o.s1Ref; } else if (!OZ._s1Sav) { OZ._s1Sav = 1; if (!E.s1Ini) { E.s1Ini = 1; s1SavasBasi(c); } }
    if (n && once === true && !ekoSiram(c)) { void E0; s1TurSonu(c); } return r;
  }; }
  { const _oz = ozAt; ozAt = function (el) { const r = _oz.apply(this, arguments); if (el && el.dataset && el.dataset.rAd === 'İnisiyatif' && !s1Acik()) { const c = tpBaglam(); if (c) s1SavasBasi(c); } return r; }; }
  { const _es = ekoSifirla; ekoSifirla = function (c, yeni) {
    const r = _es.apply(this, arguments); if (!c) return r; const E = ekoAl(c); Object.keys(E).forEach(k => { if (/^s1/.test(k) && k !== 's1Ini') delete E[k]; }); ['s1Son', 's1Vahsi', 's1Bekle', 's1Gizli', 's1Firsat'].forEach(k => { delete OZ[k]; });
    if (yeni && ekoZorunlu() && ekoSiram(c)) { try { s1TurBasi(c); } catch (e) { console.warn(e); } } return r;
  }; }
  /* bu tur saldırdı ya da kurtarma attırdı mı (öfke süresi) */
  { const _oe = ozEkle; ozEkle = function (g) { const c = g && (g.saldiri || (g.kurtarma && (g.hedef || []).length)) && tpBaglam(); if (c && ekoSiram(c)) ekoAl(c).s1Sald = 1; return _oe.apply(this, arguments); }; }
}

/* ======================= oyuncu: isabet ve ıska ======================= */
/* 5.5 Vahşi Darbe etkileri: 13'ten sonra dört seçenek, 17'de iki etki */
function s1VahsiD(c, s, hedef) {
  const b = TP_SV(s, 'barbarian'), hak = b >= 17 ? 2 : 1, E = ekoAl(c), ver = f => c2 => { const E2 = ekoAl(c2); if ((E2.s1VahsiN || 0) >= hak) { alert(`Vahşi Darbe'de en çok ${hak} etki seçilir.`); return false; } f(c2); E2.s1VahsiN = (E2.s1VahsiN || 0) + 1; return true; }; E.s1VahsiN = 0;
  const D = [{ yazi: '💨 15 ft it ve yaklaş', not: 'Hedef itilir; hızının yarısı kadar fırsat saldırısı almadan ona doğru gidersin', is: ver(c2 => { yanItGonder(hedef, 15, 'Vahşi Darbe'); const E2 = ekoAl(c2), y = Math.floor((s.hiz || 30) / 2); E2.ftEk = (E2.ftEk || 0) + y; s1Gunluk(`💨 Vahşi Darbe → ${hedef.join(', ')}`, '15 ft', `15 ft itildi; ona doğru ${y} ft fırsat saldırısı almadan gidebilirsin (hareketine eklendi)`); }) },
    { yazi: '🦵 Hızı −15 ft', is: ver(c2 => { yanVer(c2, hedef, 'Topallatan Darbe'); s1Gunluk(`🦵 Topallatan Darbe → ${hedef.join(', ')}`, '−15 ft', 'sıradaki turunun başına dek'); }) }];
  if (b >= 13) D.push({ yazi: '💫 Sars', not: 'Sıradaki kurtarması dezavantajlı, fırsat saldırısı yapamaz', is: ver(c2 => { yanVer(c2, hedef, 'Sarsan Darbe'); s1Gunluk(`💫 Sarsan Darbe → ${hedef.join(', ')}`, '✓', 'sıradaki kurtarması dezavantajlı, fırsat saldırısı yok'); }) },
    { yazi: '🪓 Yar: dosta +5', not: 'Ona başka birinin sıradaki saldırısı +5', is: ver(c2 => { yanVer(c2, hedef, 'Yaran Darbe'); s1Gunluk(`🪓 Yaran Darbe → ${hedef.join(', ')}`, '+5', 'başkasının sıradaki saldırısına'); }) });
  return D;
}
const s1Silahsiz = R => !!(R.a && R.a.en === 'Unarmed') || /Silahsız/i.test(R.ad || '');
/* bekleyen hasara zar ekle (isabet edince, kritikte iki katı) */
function s1BekleyenEk(R, zar, ad) { const b = OZ.bekleyen[R.gid]; if (!b) return false; b.hasar = `${b.hasar} & ${zar}`; const t = `<small>+ ${esc(zar)} (${esc(ad)}) hasara eklendi</small>`; R.g.detay = (R.g.detay || '') + '<br>' + t; ozPanel(); return true; }
if (!KR_DM) YAN_ISABET.push((c, s, R) => {
  const D = [], o = c.ch.oyun || {}, E = ekoAl(c), buyu = R.sald === 'buyu', guc = !buyu && koGucAd(c.ch, R.ad, R.sald), sv = k => TP_SV(s, k); OZ.s1Son = { hedef: R.vur.slice(), iska: R.iska.slice(), kritik: R.kritik, a: R.a, ad: R.ad, sald: R.sald, gid: R.gid, tur: R.tur };
  const tur = /^\s*[^\d&]*?([a-zçğıöşü ]+)$/i.test(R.tur) ? R.tur.split('&')[0].trim() : '';
  if (R.vur.length) {
    const vur = R.vur;
    if (!buyu && R.a && s1Alt(s, 'fighter', 'eldritch', 10)) { yanVer(c, vur, 'Gizemli Darbe izi'); s1Not(R.g, 'Gizemli Darbe: büyüne karşı sıradaki kurtarması dezavantajlı'); }
    if (s.k24 && o.ofkeli && R.sald === 'melee' && s.secim && s.secim('yabanGuc', 'koc')) D.push({ yazi: '🐏 Koç: yere düşür', not: 'Büyük ya da daha küçük hedef; kurtarma yok', is: () => { ozEkle({ ad: `🐏 Koç → ${vur.join(', ')}`, toplam: '⬇', hedef: vur, durumVer: ['Yerde'], detay: 'Büyük ya da daha küçükse yere düşer.' }); } });
    if (s.k24 && s1Alt(s, 'fighter', 'champion', 3) && R.kritik && yanTurHak(c, 's1atlet')) { const y = Math.floor((s.hiz || 30) / 2); E.ftEk = (E.ftEk || 0) + y; s1Not(R.g, `Üstün Atlet: fırsat saldırısı almadan ${y} ft daha gidebilirsin`); }
    if (!buyu && OZ.ek.mark && o.kons === "Hunter's Mark" && s.k24 && s1Alt(s, 'ranger', 'hunter', 11) && yanTurVar(c, 's1avustun')) D.push({ yazi: '🏹 Üstün Avcının Avı', not: 'Turda bir kez: işaretli hedefin 30 ft yakınındaki başka bir yaratığı hedef seç, sonra bas; işaret zarı kadar hasar', is: c2 => {
      const L = OZ.hedefler.filter(z => !vur.includes(z)).slice(0, 1); if (!L.length && OZ.hedefBilgi && OZ.hedefBilgi().length) { alert('Önce 30 ft içindeki ikinci yaratığı hedef seç.'); return false; } if (!yanTurHak(c2, 's1avustun')) return true; const z = ozIfade(sv('ranger') >= 20 ? '1d10' : '1d6'); ozEkle({ ad: `🏹 Üstün Avcının Avı → ${L.join(', ') || 'ikinci hedef'}`, toplam: z.toplam, hasar: z.toplam, hedef: L, gid: 's1' + Date.now().toString(36), detay: esc(`${z.detay} güç hasarı`) }); return true; } });
    { const tr = s1Silahsiz(R) && (E.s1Dis ? 'ateş' : etkiVar(c.ch, 'Element Uyumu') && o.s1Element ? trKucuk(o.s1Element) : ''), b = tr && OZ.bekleyen[R.gid]; if (b && / ezme/.test(b.hasar)) { b.hasar = b.hasar.replace(' ezme', ' ' + tr); s1Not(R.g, `Hasar türü: ${tr}`); } }
    if (E.s1Dis && s1Silahsiz(R)) { D.push({ yazi: '🔥 +1d10 ateş (1 ki)', is: c2 => { const r = s1Hak(c2, s, 'ki'); if (!r) { alert('Ki kalmadı.'); return false; } ykHarca(c2, r); const z = ozIfade('1d10', R.kritik); ozEkle({ ad: `🔥 Ateş Yılanının Dişleri → ${vur.join(', ')}`, toplam: z.toplam, hasar: z.toplam, hedef: vur, kaynak: R.gid, gid: 's1' + Date.now().toString(36), detay: esc(`${z.detay} ateş · kalan ${ykKalan(c2, r)}/${r.max} ki`) }); return true; } }); }
    if (!s.k24 && sv('ranger') >= 20 && !buyu && !E.dk) D.push({ yazi: `🎯 Düşman Katili: hasara +${Math.max(0, s.mod.WIS)}`, not: 'Turda bir kez, gözde düşmana', is: c2 => { const E2 = ekoAl(c2); if (E2.dk) return true; E2.dk = 1; const n = Math.max(0, s.mod.WIS); ozEkle({ ad: `🎯 Düşman Katili → ${vur.join(', ')}`, toplam: n, hasar: n, hedef: vur, kaynak: R.gid, gid: 's1' + Date.now().toString(36), detay: `+${n} BİL` }); return true; } });
    if (OZ.s1Firsat && s1Alt(s, 'paladin', 'vengeance', 7)) { OZ.s1Firsat = 0; const y = Math.floor((s.hiz || 30) / 2); if (s.k24) yanVer(c, vur, 'Köklendi'); s1Not(R.g, `Amansız İntikamcı: ${s.k24 ? 'hedefin hızı bu tur 0; ' : ''}fırsat saldırısı almadan ${y} ft gidebilirsin`); }
    /* Aldatmaca, Uzanan Saldırı: zar isabet edince hasara */
    const B = OZ.s1Bekle; if (B && !buyu && (!B.hedef || vur.includes(B.hedef))) { OZ.s1Bekle = null; s1BekleyenEk(R, `${B.zar}${tur ? ' ' + tur : ''}`, B.ad); }
  } else if (R.iska.length) {
    OZ.s1Bekle = OZ.s1Bekle && !buyu ? null : OZ.s1Bekle;
    if (s.k24 && sv('fighter') >= 13 && !buyu) { yanVer(c, R.iska, 'Çalışılmış Hedef'); s1Not(R.g, 'Çalışılmış Saldırılar: ona sıradaki saldırın avantajlı'); }
    const sans = s1Hak(c, s, 'sans'); if (sans && sv('rogue') >= 20) D.push({ yazi: '🍀 Şans Darbesi: isabete çevir', is: c2 => (ykHarca(c2, sans) ? s1AtakEkle(c2, R.gid, s.k24 ? 20 : 40, '🍀 Şans Darbesi', s.k24 ? 'd20 = 20' : 'ıska isabet oldu', s.k24) : false) });
    if (etkiVar(c.ch, 'Yaşayan Efsane') && yanTurVar(c, 's1efsane') && !buyu) D.push({ yazi: '🏅 Yaşayan Efsane: isabet etti say', not: 'Turda bir kez, silah saldırısı', is: c2 => (yanTurHak(c2, 's1efsane') ? s1AtakEkle(c2, R.gid, 40, '🏅 Yaşayan Efsane', 'ıska isabet oldu') : true) });
    const psi = o24Kay(s, 'psi'); if (s1Alt(s, 'rogue', 'soulknife', 9) && psi && ykKalan(c, psi) > 0 && /Psişik|Psychic/i.test(`${R.ad} ${(R.a || {}).en || ''}`)) D.push({ yazi: `🗡 Güdümlü Bıçak (${psi.zar || '1d6'})`, not: 'Yine ıskalarsan zar harcanmaz', is: c2 => { ykHarca(c2, psi); const z = ozIfade(psi.zar || '1d6'); OZ._s1Bicak = R.gid; return s1AtakEkle(c2, R.gid, z.toplam, '🗡 Güdümlü Bıçak', z.detay); } });
  }
  if (OZ._s1Bicak === R.gid && !D.some(d => /Güdümlü/.test(d.yazi) && !R.iska.length)) { const psi = o24Kay(s, 'psi'); if (R.g.s1Bicak || !R.vur.length) { if (R.g.s1Bicak && !R.vur.length && psi) { o24Ver(c, psi, 1); s1Not(R.g, 'Güdümlü Bıçak yetmedi: zarın duruyor'); } } }
  return D;
});
/* Güdümlü Bıçak ikinci sonucu: hâlâ ıskaysa zar geri gelir */
if (!KR_DM) { const _ii = ozIsabetIsle; ozIsabetIsle = function (gid, L) {
  const bek = OZ._s1Bicak === gid, r = _ii.apply(this, arguments), c = tpBaglam(); if (!c || !Array.isArray(L)) return r; const s = hesapla(c.ch), g = OZ.gecmis.find(x => x.gid === gid);
  if (bek) { OZ._s1Bicak = ''; if (L.length && L.every(z => !z.vurdu)) { const psi = o24Kay(s, 'psi'); if (psi) { o24Ver(c, psi, 1); c.kaydet(); s1Gunluk('🗡 Güdümlü Bıçak yetmedi', '↩', 'Psionik zarın duruyor.'); } } }
  /* Zehirli Silahlar (suikastçı 13): Zehir'e karşı kurtaramayan 2d6 zehir */
  const K = g && g.kurtarma, kal = L.filter(z => z.kurtarma && !z.basari).map(z => z.ad); if (K && K.buyu === 'Zehir' && kal.length && s1Alt(s, 'rogue', 'assassin', 13)) { const z = ozIfade('2d6'); ozEkle({ ad: `☠ Zehirli Silahlar → ${kal.join(', ')}`, toplam: z.toplam, hasar: z.toplam, hedef: kal, gid: 's1' + Date.now().toString(36), detay: esc(`${z.detay} zehir (zehir direncini yok sayar)`) }); } return r;
}; }

/* ---- saldırıya avantaj: Vahşi Darbe'de avantajdan vazgeçme, işaretli hedef (korucu 17), erim ekleri */
if (!KR_DM) {
  { const _oa = ozAt; ozAt = function (el) {
    const d = (el && el.dataset) || {}, c = tpBaglam(); if (!c || d.rTur !== 'saldiri' || (typeof YJ !== 'undefined' && YJ.atis)) return _oa.apply(this, arguments); const s = hesapla(c.ch), E = ekoAl(c), o = c.ch.oyun || {}, m0 = OZ.mod, g0 = OZ.gecmis[0]; let not = '', perv;
    if (OZ.s1Vahsi && E.pervasiz && d.rSald === 'melee' && koGucAd(c.ch, d.rAd, 'melee')) { perv = E.pervasiz; E.pervasiz = 0; not = 'Vahşi Darbe: avantajdan vazgeçtin'; }
    else if (s.k24 && TP_SV(s, 'ranger') >= 17 && o.kons === "Hunter's Mark" && o.s1Isaret && OZ.hedefler.length === 1 && OZ.hedefler[0] === o.s1Isaret && OZ.mod !== 'avantaj') { OZ.mod = OZ.mod === 'dezavantaj' ? 'normal' : 'avantaj'; not = 'Keskin Avcı: işaretli hedefe avantaj'; }
    const B = OZ.s1Bekle; if (B && B.av && OZ.hedefler.includes(B.hedef) && OZ.mod !== 'avantaj') { OZ.mod = OZ.mod === 'dezavantaj' ? 'normal' : 'avantaj'; B.av = 0; not = 'Aldatmaca: avantaj'; }
    if (!not) return _oa.apply(this, arguments);
    try { return _oa.apply(this, arguments); } finally { OZ.mod = m0; if (perv) E.pervasiz = perv; if (OZ.gecmis[0] && OZ.gecmis[0] !== g0) { s1Not(OZ.gecmis[0], not); if (perv) { OZ.s1Vahsi = 0; E.s1VahsiAt = 1; } if (m0 !== 'normal') OZ.mod = 'normal'; ozPanel(); } }
  }; }
  { const _mz = mzSaldiri; mzSaldiri = function (c, el) {
    const d = (el && el.dataset) || {}, E = c && ekoAl(c); if (!c || d.rSald !== 'melee' || !mzAktif() || !OZ.hedefler.length) return _mz.apply(this, arguments); const s = hesapla(c.ch), a = yanSatir(s, d.rAd), w = a && SILAHLAR.find(x => x.id === a.en), bos = /Silahsız/i.test(d.rAd || '') || (a && a.en === 'Unarmed');
    let ek = 0; if (bos && (E.s1Dis || etkiVar(c.ch, 'Element Uyumu'))) ek += 10; if (OZ.s1Bekle && OZ.s1Bekle.erim) ek += 5; if (s.k24 && s1Alt(s, 'barbarian', 'worldtree', 10) && w && w.ozl.some(z => z === 'heavy' || /^versatile/.test(z)) && ekoSiram(c)) ek += 10;
    if (ek) { const L = mzUzaklik(c, OZ.hedefler), uz = L.length ? Math.max(...L.map(x => x.ft)) : 0; if (uz <= (w && w.ozl.includes('reach') ? 10 : 5) + ek) return true; } return _mz.apply(this, arguments);
  }; }
  /* Hunter's Mark kime */
  { const _by = ozBuyuYap; ozBuyuYap = function (ad) { const h = OZ.hedefler[0], g0 = OZ.gecmis[0], r = _by.apply(this, arguments); if (ad === "Hunter's Mark" && OZ.gecmis[0] !== g0) { const c = tpBaglam(); if (c) { (c.ch.oyun = c.ch.oyun || {}).s1Isaret = h || ''; c.kaydet(); } } return r; }; }
}
/* Öfke hasarı yalnız GÜÇ ile yapılan saldırıya */
{ const _se = ozSurekliEkler; ozSurekliEkler = function (sec, sald) { const L = _se.apply(this, arguments), c = tpBaglam && tpBaglam(); return OZ._hasarAd && c && L.some(e => e.ad === 'Öfke') && !koGucAd(c.ch, OZ._hasarAd, sald) ? L.filter(e => e.ad !== 'Öfke') : L; }; }

/* ======================= isabete eklenen hasarlar ======================= */
{ const _et = ek24Tum; ek24Tum = function (c, s) {
  let L = _et.apply(this, arguments); const E = ekoAl(c), guc = !OZ._hasarAd || koGucAd(c.ch, OZ._hasarAd, 'melee');
  L = L.filter(x => (x.id === 'cilgin' ? E.pervasiz && guc : x.id === 'vahsidarbe' ? E.s1VahsiAt && guc : x.id === 'zirve' ? !!etkiVar(c.ch, 'Element Uyumu') : x.id === 'suikast' ? !(ES.ini && (ES.ini.liste || []).length) || +ES.ini.tur === 1 : true));
  const z = L.find(x => x.id === 'zarareli'); if (z && E.s1Yagmur) { delete z.kay; z.n = 0; z.ad = 'Zarar Eli (yağmur: odaksız)'; }
  return L;
}; }
/* ek düğmesi basıldıktan sonra: f(c, s, g, hedef) → düğmeler */
const S1_EKSON = {
  vahsidarbe: (c, s, g, h) => s1VahsiD(c, s, h),
  zarareli: (c, s, g, h) => { if (TP_SV(s, 'monk') >= 6) ozEkle({ ad: `☠ Zarar Eli: zehir → ${h.join(', ')}`, toplam: '☠', hedef: h, durumVer: ['Zehirlenmiş'], detay: 'Sıradaki turunun sonuna dek Zehirlenmiş.' }); },
  psidarbe: (c, s, g, h) => (TP_SV(s, 'fighter') >= 7 ? [['⬇ Telekinetik İtiş: yere düşür', 'Telekinetik İtiş', ['Yerde']], ['💨 Telekinetik İtiş: 10 ft it', 'Telekinetik Sürükleme', []]].map(([yazi, buyu, D]) => ({ yazi, not: `KZ ${s1KZ(s, 'INT')} GÜÇ; vuruş başına biri`, is: c2 => { if (g.s1Itis) return true; g.s1Itis = 1; krGiris(c2, { ad: `💥 ${buyu}`, hdf: h, yet: 'STR', kz: s1KZ(s, 'INT'), durumlar: D, buyu }); return true; } })) : []),
  dehset: (c, s, g, h) => (s1Alt(s, 'ranger', 'gloomstalker', 11) ? [{ yazi: '⚔ Ani Vuruş: ek saldırı', not: 'İlk hedefin 5 ft yakınındaki başka bir yaratığı seç, sonra bas (aynı silahla)', is: c2 => { const L = OZ.hedefler.filter(z => !h.includes(z)).slice(0, 1), a = (OZ.s1Son || {}).a; if (!a) return true; if (!L.length && OZ.hedefBilgi && OZ.hedefBilgi().length) { alert('Önce ikinci hedefi seç.'); return false; } yanEkSaldiri(c2, a, { ad: a.ad + ' (Ani Vuruş)', hedef: L }); return true; } },
    { yazi: `😱 Toplu Korku (KZ ${s1KZ(s, 'WIS')})`, not: 'Hedef ve 10 ft çevresindekileri seç: BİL kurtarması, başaramazsa sıradaki turunun başına dek Korkmuş', is: c2 => { krGiris(c2, { ad: '😱 Toplu Korku', hdf: OZ.hedefler.length ? OZ.hedefler.slice() : h, yet: 'WIS', kz: s1KZ(s, 'WIS'), durumlar: ['Korkmuş'], buyu: 'Toplu Korku' }); } }] : []),
  smite: (c, s, g, h) => s1DarbeSonu(c, s),
};
if (typeof ozEkAt === 'function' && !KR_DM) { const _ea = ozEkAt; ozEkAt = function (el) {
  const ek = el && el.dataset ? el.dataset.ozEk : '', c = tpBaglam(); if (!c) return _ea.apply(this, arguments); const s = hesapla(c.ch), g0 = OZ.gecmis[0], hs = OZ.gecmis.find(x => x.gid === el.dataset.ozG), hedef = ((hs && hs.hedef) || OZ.hedefler).slice();
  if (ek === 'kolos') {
    if (!yanTurVar(c, 's1kolos')) { alert('Kolos Avcısı turda bir kez kullanılır.'); return undefined; } const z = ((ES.ini && ES.ini.liste) || []).find(x => x.ad === hedef[0]); if (z && z.saglik === 'sağlam' && !confirm(`${hedef[0]} yaralı görünmüyor. Kolos Avcısı yalnız CP'si eksik hedefe eklenir.\n\nYine de eklensin mi?`)) return undefined;
  }
  const r = _ea.apply(this, arguments), g = OZ.gecmis[0]; if (g === g0 || !g) return r; if (ek === 'kolos') yanTurHak(c, 's1kolos');
  const f = S1_EKSON[ek === 'ek24' ? el.dataset.ozSv : ek], D = f && Object.prototype.hasOwnProperty.call(S1_EKSON, ek === 'ek24' ? el.dataset.ozSv : ek) ? f(c, s, g, hedef) : null; if (D && D.length) yanDugme(g, D); return r;
}; }
/* İlahi Darbe'den sonra: Esinleyen Darbe (şan 3), Koruyan Darbe (adanmışlık 15) */
function s1AuraDost(c, s) { const J = (ES.harita && ES.harita.jetonlar) || [], b = mzBen(c), ft = s1AuraFt(s); return b ? J.filter(j => j !== b && (j.oyuncu || j.yoldas) && mzMesafe(b, j) <= ft).map(j => j.ad) : null; }
function s1DarbeSonu(c, s) {
  const D = []; if (!s.k24) return D; ekoAl(c).s1Darbe = 1;
  if (s1Alt(s, 'paladin', 'devotion', 15)) { const L = s1AuraDost(c, s), ben = s1Ben(c); if (!yanVer(c, [ben].concat(L || []), 'Koruyan Darbe')) etkiKendim(c, 'Koruyan Darbe'); s1Gunluk('🛡 Koruyan Darbe', '+2', `Aurandakiler (${[ben].concat(L || []).join(', ')}) sıradaki turunun başına dek yarım siperde: ZS ve ÇEV kurtarması +2`); if (!L) D.push({ yazi: '🛡 Koruyan Darbe: dostlara da', is: c2 => { tpKisiSec({ baslik: '🛡 Auranda kimler var?', coklu: true, max: 12 }, sec => yanVer(c2, sec, 'Koruyan Darbe')); } }); }
  if (s1Alt(s, 'paladin', 'glory', 3) && s1Hak(c, s, 'kanal')) D.push({ yazi: `🏅 Esinleyen Darbe (2d8+${TP_SV(s, 'paladin')} geçici CP)`, not: '1 İlahi Kanal hakkı; 30 ft içindekilere dağıt', is: c2 => { s1Esinle(c2); } }); return D;
}
function s1Esinle(c) {
  const s = hesapla(c.ch), r = s1Hak(c, s, 'kanal'); if (!r) { alert('İlahi Kanal hakkın kalmadı.'); return; } const z = ozIfade(`2d8+${TP_SV(s, 'paladin')}`); ykHarca(c, r); c.kaydet(); c.yenile();
  s1Dagit('🏅 Esinleyen Darbe', `${z.toplam} geçici CP'yi 30 ft içindekilere dağıt (sen dahil).`, z.toplam, L => { L.forEach(([a, n]) => s1Gecici(c, a, n, 'Esinleyen Darbe')); ykBitir(c, { ad: '🏅 Esinleyen Darbe', toplam: z.toplam, detay: esc(`${z.detay} · ${L.map(x => x.join(' ')).join(', ')} geçici CP · kalan ${ykKalan(c, r)}/${r.max}`) }); });
}

/* ======================= DM ======================= */
const S1_KURT = 'Kurt sürüsü'; // savaş listesindeki etiket: "Kurt sürüsü: Ad"
yanTanim('Lanetli: kıpırdayamaz', { hiz0: true, yazi: () => 'hızı 0' });
yanTanim('Lanetli: ağır', { hizYari: true, yazi: () => 'hızı yarıya indi' });
yanTanim('Melek Korkusu', { hedefAv: { kim: '' }, yazi: () => 'meleksi görünümden korktu: ona saldırılar avantajlı, hasar alınca biter' });
['Lanetli: kıpırdayamaz', 'Lanetli: ağır', 'Melek Korkusu', 'Sindirildi'].forEach(a => { HASAR_SON[a] = { kim: 'herkes', ne: 'bit' }; });
const S1_KISI = { s1alan: '🛡 Koruyucu Alan', s1mudahale: '🛡 Müdahale', s1golge: '🌑 Gölgeli Kaçış', s1gorkem: '🏅 Görkemli Savunma' };
const s1Yetki = (id, s, ch) => ({ s1alan: s.k24 && s1Alt(s, 'fighter', 'psiwarrior', 3), s1mudahale: s.k24 && (ch.stil === 'interception' || ch.stil2 === 'interception'), s1golge: s.k24 && s1Alt(s, 'ranger', 'gloomstalker', 15), s1gorkem: s1Alt(s, 'paladin', 'glory', 15) }[id]);
const S1_KAY = { s1alan: 'psi', s1gorkem: 'gorkemli' };
/* müttefike de sorulan tepkiler (DM kartı buna göre yollar) */
{ const _mu = tpMuttefikUygun; tpMuttefikUygun = function (s, ch) { const L = _mu.apply(this, arguments), c = { ch }; ['s1mudahale', 's1alan', 's1gorkem'].forEach(id => { if (s1Yetki(id, s, ch) && (!S1_KAY[id] || s1Hak(c, s, S1_KAY[id]))) L.push(id); }); return L; }; }
if (KR_DM) {
  const yaz = (kim, ne, detay, toplam) => kayitEkle({ kim, ne, detay: detay || '', toplam: toplam ?? '', oyuncu: true });
  const TEMIZ = ['Büyülenmiş', 'Korkmuş', 'Zehirlenmiş', 'Kör', 'Sağır', 'Felçli', 'Sersemlemiş'], sayi = (v, a, b) => Math.max(a, Math.min(b, Math.floor(+v) || 0)), dz = h => (h.k ? kDurum(h.k).durumlar : h.x && h.x.durumlar) || [];
  const ofkeli = (k, s) => !!(k.ch.oyun || {}).ofkeli && TP_SV(s, 'barbarian') > 0 && mevcutHP(k, s) > 0 && !krEtkisiz(dz({ k }));
  const firsat = (k, m) => { const b = tpBaglanti(k); if (b) esGonder(b.conn, Object.assign({ t: 'tpFirsat', id: tpId() }, m)); return !!b; };
  { const _ev = tpDmEtkiVer; tpDmEtkiVer = function (b, m) {
    if (!m || m.tur !== 's1') return _ev.apply(this, arguments); const kay = esDmKarakter(b.esId); if (!kay) return undefined; const kim = kay.ch.ad || 'Oyuncu', ad = String(m.ad || '').slice(0, 60);
    const L = [...new Set((Array.isArray(m.hedef) ? m.hedef : []).slice(0, 12).map(String))].map(a => hedefAdla(a)).filter(h => h && (h.k || h.x)); ES.cizBekle = true;
    if (m.ne === 'temizle') {
      const D = (Array.isArray(m.durumlar) ? m.durumlar : []).filter(d => TEMIZ.includes(d));
      L.forEach(h => { const var_ = D.filter(d => dz(h).includes(d)); D.forEach(d => { const ie = h.x || dm.ini.liste.find(z => z.kid === h.k.id); hedefDurum(h, d, false); if (ie && ie.buyuDurum) ie.buyuDurum = ie.buyuDurum.filter(z => z.d !== d); if (ie && ie.oyTekrar) ie.oyTekrar = ie.oyTekrar.filter(z => !(z.durumlar || []).includes(d)); }); if (var_.length) yaz(kim, `✨ ${ad} → ${h.ad}: ${var_.join(', ')} bitti`, '', '✓'); }); return undefined;
    }
    if (m.ne === 'zs') { const n = sayi(m.n, 1, 12); L.forEach(h => { tpZsEkle(h, ad || 'Manevra', n); yaz(kim, `🛡 ${ad} → ${h.ad}: ZS +${n}`, 'sıradaki turunun başına dek', '+' + n); }); return undefined; }
    if (m.ne === 'tepki') { const zar = /^\d{0,2}d\d{1,2}$/.test(String(m.zar || '')) ? m.zar : ''; L.filter(h => h.k).slice(0, 1).forEach(h => { const ok = firsat(h.k, { kim: String(m.kim || '').slice(0, 60), neden: `${kim} · ${ad}`, s1Zar: zar, s1Ad: ad }); yaz(kim, `⚔ ${ad} → ${h.ad}`, ok ? 'müttefike soruldu' : 'müttefik tepkisiyle saldırabilir', '⚔'); }); return undefined; }
    if (m.ne === 'yeniden') yaz(kim, `🎲 ${ad}: kurtarma yeniden atıldı`, '', '🎲'); return undefined;
  }; }

  /* --- oyuncunun saldırısı: Yaran Darbe +5, Fırsatçı (gölge keşişi 17) */
  { const _ih = esIsabetHesapla; esIsabetHesapla = function (H, sd, esId) {
    const k = esId && esDmKarakter(esId), ben = k ? k.ch.ad : '', yar = {}; if (sd && +sd.toplam) H.forEach(a => { const h = hedefAdla(a), e = h && yanL(yanO(h)).find(z => YAN[z.ad].arti && z.kimden !== ben); if (e) { yar[a] = YAN[e.ad].arti; yanSil(h, e); } });
    let L; if (!Object.keys(yar).length) L = _ih.apply(this, arguments); else { L = []; H.forEach(a => { const r = _ih.call(this, [a], yar[a] ? Object.assign({}, sd, { toplam: +sd.toplam + yar[a] }) : sd, esId); if (yar[a]) { yaz(ben, `🪓 Yaran Darbe: ${a} hedefine saldırı +${yar[a]}`, '', '+' + yar[a]); } L.push(...r); }); }
    if (!SURUM24.k24 && k) dm.karakterler.forEach(k2 => { if (k2 === k || !k2.ch) return; const s2 = hesaplaK(k2); if (!s1Alt(s2, 'monk', 'shadow', 17) || mevcutHP(k2, s2) <= 0 || krEtkisiz(dz({ k: k2 }))) return; const v = L.find(z => z.vurdu && (u => u != null && u <= 5)(s1Uz(k2.ch.ad, z.ad))); if (v) firsat(k2, { kim: v.ad, neden: `Fırsatçı: ${ben} yanındaki ${v.ad} hedefini vurdu` }); });
    return L;
  }; }
  /* --- fırsat saldırısı yapamayanlar */
  { const _fy = yanFirsatYok; yanFirsatYok = function (j, z) { const h = z && hedefAdla(z.ad); return !!(h && yanL(yanO(h)).some(e => YAN[e.ad].firsatYok)) || _fy.apply(this, arguments); }; }
  let FIRSAT = false; { const _df = tpDmFirsat; tpDmFirsat = function () { FIRSAT = true; try { return _df.apply(this, arguments); } finally { FIRSAT = false; } }; }

  /* --- yaratığın saldırısı */
  { const _sd = saldiriDurumModu; saldiriDurumModu = function (a, b, yakin, ie, hedefAd) {
    const r = _sd.apply(this, arguments); if (!ie || ie.kid || !hedefAd) return r; const h = hedefAdla(hedefAd), sh = h && h.k ? hesaplaK(h.k) : null;
    if (yanL(ie).some(e => e.ad === 'Vuruşu dağıldı' && e.kimden === hedefAd)) r.dez.push('Çoklu Saldırı Savunması');
    if (FIRSAT && sh) { if (sh.secim && sh.secim('avciSavunma', 'kacis')) r.dez.push('Sürüden Kaçış'); if (!sh.k24 && sh.secim && sh.secim('totem', 'kartal') && ofkeli(h.k, sh) && !krAgir(sh)) r.dez.push('Kartal Totemi'); }
    if (!krBagisikKorku(ie)) for (const k2 of dm.karakterler) { if (!k2.ch || k2.ch.ad === hedefAd) continue; const s2 = hesaplaK(k2), ad = s2.k24 ? s2.secim && s2.secim('yabanGuc', 'aslan') && 'Aslan' : s2.secim && s2.secim('totemUyum', 'ayi') && 'Ayı Uyumu'; if (!ad || !ofkeli(k2, s2)) continue; const u = s1Uz(k2.ch.ad, ie.ad); if (u != null && u <= 5 && !(sh && ofkeli(h.k, sh) && sh.secim && (sh.secim('yabanGuc', 'aslan') || sh.secim('totemUyum', 'ayi')))) { r.dez.push(`${ad} (${k2.ch.ad})`); break; } }
    return r;
  }; }
  /* 2014 Ayı Uyumu korkutulamayan yaratığı etkilemez */
  function krBagisikKorku(ie) { return !SURUM24.k24 && !!etkiBagisik({ x: ie, ad: ie.ad }, 'Korkmuş'); }
  { const _sb = tpSaldiriBildir; tpSaldiriBildir = function (h, v) {
    const r = _sb.apply(this, arguments); if (!h || !h.k || !v || !v.kim) return r; const A = hedefAdla(v.kim), s = hesaplaK(h.k); if (!A || !A.x) return r;
    if (v.isabet && s.k24 && s.secim && s.secim('avciSavunma', 'coklu24') && !yanL(A.x).some(e => e.ad === 'Vuruşu dağıldı' && e.kimden === h.ad)) yanKur(A, 'Vuruşu dağıldı', { kim: h.ad, esId: h.k.ch.esId, bit: 'hson' });
    dm.karakterler.forEach(k2 => { const o2 = k2.ch && k2.ch.oyun; if (!o2 || o2.yemin !== v.kim || !(A.x.hp == null || A.x.hp > 0)) return; const s2 = hesaplaK(k2); if (!s1Alt(s2, 'paladin', 'vengeance', 15) || mevcutHP(k2, s2) <= 0) return; const u = s1Uz(k2.ch.ad, v.kim), J = u != null && hrDmJetonlar().find(j => j.ad === k2.ch.ad); if (u != null && u > yanErim(J)) return; firsat(k2, { kim: v.kim, neden: `İntikam Ruhu: ${v.kim} saldırdı` }); });
    return r;
  }; }
  /* --- kurtarmalar */
  YAN_KURMOD.push((ie, yet, K, av, dez) => {
    if (K.buyuya) { const e = yanL(ie).find(z => z.ad === 'Gizemli Darbe izi' && z.kimden === K.kim); if (e) { dez.push('Gizemli Darbe'); yanSil({ x: ie, ad: ie.ad }, e); } }
    if (/^Düşmanı Lanetle/.test(K.buyu) && /iblis|şeytan|ölümsüz/i.test(String(((ie.yad && yaratikBul(ie.yad)) || {}).tur || ''))) dez.push('iblis ya da ölümsüz');
  });
  { const _ka = esKurtarmaAt; esKurtarmaAt = function (H, yet) {
    const B = ES._kurBaglam || {}; if (SURUM24.k24 || !/^Doğanın Öfkesi/.test(B.buyu || '') || yet !== 'STR') return _ka.apply(this, arguments); const A = [...arguments], S = { STR: [], DEX: [] };
    H.forEach(a => { const h = hedefAdla(a), y = h && h.x && h.x.yad ? yaratikBul(h.x.yad) : null, s = h && h.k ? hesaplaK(h.k) : null, n = t => (y ? yKurtarma(y, t) : s ? s.kurtarma[t] : 0); S[n('DEX') > n('STR') ? 'DEX' : 'STR'].push(a); });
    return ['STR', 'DEX'].flatMap(t => (S[t].length ? _ka.apply(this, [S[t], t].concat(A.slice(2))) : []));
  }; }
  const IT = { '10 ft oynat': 10, 'Açık El İtmesi': 15, 'İten Saldırı': 15, 'Telekinetik Sürükleme': 10, 'Element Uyumu: it': 10 };
  { const _ke = tpKurtarmaEtki; tpKurtarmaEtki = function (buyu, kur, esId, kim, kz) {
    const r = _ke.apply(this, arguments), k24 = SURUM24.k24; kur.forEach(s => {
      const h = hedefAdla(s.ad); if (!h || (!h.k && !h.x)) return; const ver = ad => { if (yanKur(h, ad, { kim, esId })) (s.durumlar = s.durumlar || []).push(ad); };
      if (s.basari) { if (k24 && /^Sersemletici Darbe/.test(buyu)) ver('Sersemletici Darbe: sarsıldı'); if (/^Düşmanı Lanetle/.test(buyu)) ver('Lanetli: ağır'); return; }
      if (/^Şaşırt/.test(buyu)) ver('Şaşkın'); if (/^Düşmanları Sindir/.test(buyu)) ver('Sindirildi'); if (/^Düşmanı Lanetle/.test(buyu)) ver('Lanetli: kıpırdayamaz'); if (/^Ağacın Dalları/.test(buyu)) ver('Köklendi');
      if (Object.prototype.hasOwnProperty.call(IT, buyu)) { const g = yanIt(h, kim, IT[buyu]); yaz(h.ad, `💨 ${IT[buyu]} ft itildi`, `${buyu}${g == null ? ' · jetonu elle oynatın' : g < IT[buyu] ? ` · engel: ${g} ft gitti` : ''}`, '💨'); }
    }); return r;
  }; }
  /* --- savaş listesindeki etiket: öfkeli kurt barbarın 5 ft yakınındaki düşman */
  { const _ig = esIniGorunum; esIniGorunum = function () {
    const r = _ig.apply(this, arguments); if (!r || !dmHaritali()) return r; const B = dm.karakterler.filter(k => { const s = k.ch && hesaplaK(k); return s && s.secim && (s.k24 ? s.secim('yabanOfke', 'kurt') : s.secim('totem', 'kurt') && !krAgir(s)) && ofkeli(k, s); });
    if (B.length) dm.ini.liste.forEach((x, i) => { if (x.kid || !r.liste[i]) return; const L = B.filter(k => (u => u != null && u <= 5)(s1Uz(k.ch.ad, x.ad))); if (L.length) r.liste[i].durumlar = [...r.liste[i].durumlar, `${S1_KURT}: ${L.length > 1 ? 'grup' : L[0].ch.ad}`]; }); return r;
  }; }
  /* --- tur başı auraları */
  { const _il = iniIlerle; iniIlerle = function () {
    const r = _il.apply(this, arguments); try {
      const x = dm.ini.liste[dm.ini.sira], k = x && x.kid && kBul(x.kid); if (!x) return r;
      if (k) { const p = s1AuraKim({ k, ad: k.ch.ad }, (s2, k2) => s2.k24 && k2 !== k && s1Alt(s2, 'paladin', 'glory', 7)); if (p) yanKur({ k, ad: k.ch.ad }, 'Çeviklik Aurası', { kim: p.ch.ad, esId: p.ch.esId }); return r; }
      if (!(x.hp == null || x.hp > 0)) return r; const h = { x, ad: x.ad };
      dm.karakterler.forEach(k2 => {
        if (!k2.ch || TP_SV(hesaplaK(k2), 'paladin') < 20) return; const s2 = hesaplaK(k2), u = s1Uz(k2.ch.ad, x.ad), ft = s2.k24 ? s1AuraFt(s2) : 30; if (u == null || u > ft) return;
        if (etkiVar(k2.ch, 'Kutsal Hale')) { const n = s2.k24 ? Math.max(0, s2.mod.CHA) + s2.pb : 10, d = hasarVer(h, n, { parca: [[n, 'ışıltı']], buyu: true }); yaz(k2.ch.ad, `☀ Kutsal Hale → ${x.ad}: ${d.mk} ışıltı`, `turuna aurada başladı${d.not || ''} · kalan CP ${d.kalan ?? '?'}`, d.mk); }
        if (etkiVar(k2.ch, 'İntikam Meleği') && !(x.durumlar || []).includes('Korkmuş') && !(!s2.k24 && x.s1Melek === k2.ch.esId)) { x.s1Melek = k2.ch.esId; const kz = s1KZ(s2, 'CHA'), c = canavarKurtarma(x, 'WIS', kz, false, ['Korkmuş']); if (!c.basari && buyuDurumVer(x, ['Korkmuş'], { buyu: 'Melek Korkusu', esId: k2.ch.esId, kim: k2.ch.ad, kz, yet: 'WIS', tekrar: false, kons: false }).length) yanKur(h, 'Melek Korkusu', { kim: k2.ch.ad, esId: k2.ch.esId }); yaz(k2.ch.ad, `👼 İntikam Meleği → ${x.ad}: ${c.basari ? 'dayandı' : 'Korkmuş'}`, `BİL ${c.detay} = ${c.toplam} (KZ ${kz})`, c.basari ? '✓' : '✗'); }
      }); ES.cizBekle = true;
    } catch (e) { console.warn(e); } return r;
  }; }

  /* --- tepki cevapları */
  { const _dc = tpDmCevap; tpDmCevap = function (b, m) {
    const id = m && String(m.secim || ''); if (!m || !Object.prototype.hasOwnProperty.call(S1_KISI, id)) return _dc.apply(this, arguments);
    const M = TP.muttefik[m.id], P = TP.bekleyen[M ? M.asil : m.id], yapan = esDmKarakter(b.esId); if (!yapan || (M && M.esId !== b.esId)) return; if (M) delete TP.muttefik[m.id]; const sy = hesaplaK(yapan), ad = S1_KISI[id], aID = M ? M.asil : m.id;
    if (!P || P.tur !== 'saldiri' || !P.isabet) { tpSonuc(b, m.id, 'Saldırı zaten çözülmüş.'); return; } if (!M && P.esId && P.esId !== b.esId) return; const k = kBul(P.kid); if (!k || !s1Yetki(id, sy, yapan.ch)) return; const h = { k, ad: k.ch.ad, zs: hesaplaK(k).zs }, bh = M ? tpBaglanti(k) : null;
    let iska = false, geri = 0, not = '';
    if (id === 's1golge') { const z = zarAt(20), nat = Math.min(P.nat, z), top = P.toplam - P.nat + nat; iska = nat !== 20 && top < P.zs; not = `dezavantaj: d20 ${P.nat}, ${z} → ${top}`; }
    else if (id === 's1gorkem') { const n = Math.max(1, sy.mod.CHA); iska = P.nat !== 20 && P.toplam < P.zs + n; not = `ZS ${P.zs} + ${n}`; }
    else { geri = Math.min(P.hasar, sayi(m.azalt, 1, 40)); not = String(m.detay || '').slice(0, 60); }
    if (iska) { geri = P.hasar; } if (geri) hedefGeri(h, geri); if (iska) yEtkiGeri(P, h);
    const metin = iska ? `${ad}: saldırı ıskaladı, ${geri} hasar geri alındı.` : geri ? `${ad}: hasar ${geri} azaldı (${P.hasar - geri} kaldı).` : `${ad} yetmedi.`;
    yaz(yapan.ch.ad, `${ad} → ${P.kim}${M ? ` (${h.ad})` : ''}: ${iska ? 'ıskaladı' : geri ? `hasar ${P.hasar} → ${P.hasar - geri}` : 'değişmedi'}`, not, iska ? '✓' : geri ? '−' + geri : '✗');
    if (iska || !M) delete TP.bekleyen[aID]; else P.hasar -= geri; tpSonuc(b, m.id, metin); if (bh && geri) tpSonuc(bh, aID, `${yapan.ch.ad} · ${metin}`, iska);
    if (iska && id === 's1gorkem') { const u = s1Uz(yapan.ch.ad, P.kim), J = u != null && hrDmJetonlar().find(j => j.ad === yapan.ch.ad); if (u == null || u <= yanErim(J)) firsat(yapan, { kim: P.kim, neden: `Görkemli Savunma: ${P.kim} ıskaladı`, s1Bedava: 1 }); } ES.cizBekle = true;
  }; }
}
/* oyuncu: kurt sürüsü etiketi olan hedefe avantaj (barbarın kendisi yararlanmaz; 2014'te yalnız yakın saldırı) */
if (!KR_DM) { const _sd = saldiriDurumModu; saldiriDurumModu = function (a, b, yakin) {
  const r = _sd.apply(this, arguments), e = (b || []).map(String).find(d => d.startsWith(S1_KURT)); if (!e) return r; const c = tpBaglam(); if (c && !e.endsWith(': ' + s1Ben(c)) && (K24(c.ch) || yakin)) r.av.push('kurt sürüsü'); return r;
}; }

/* ======================= oyuncu: tepki kartları ======================= */
const s1PsiZar = s => (o24Kay(s, 'psi') || {}).zar || '1d6';
function s1TepkiIleti(s, id) { if (id === 's1alan') { const z = ozIfade(s1PsiZar(s) + o24Mod(s.mod.INT)); return { azalt: Math.max(1, z.toplam), detay: z.detay }; } if (id === 's1mudahale') { const z = ozIfade(`1d10+${s.pb}`); return { azalt: z.toplam, detay: z.detay }; } return {}; }
const s1TepkiYazi = (s, id, dost) => ({ s1alan: `🛡 Koruyucu Alan (tepki${dost ? ', 30 ft' : ''}, 1 psionik zar): hasar ${s1PsiZar(s)}${o24Mod(s.mod.INT)} azalır`, s1mudahale: `🛡 Müdahale (tepki, 5 ft; kalkan ya da silah tutarken): hasar 1d10+${s.pb} azalır`, s1golge: '🌑 Gölgeli Kaçış (tepki): saldırı dezavantajla yeniden, sonra 30 ft ışınlan', s1gorkem: `🏅 Görkemli Savunma (tepki${dost ? ', 10 ft' : ''}): ZS +${Math.max(1, s.mod.CHA)}; ıskalarsa ona saldırırsın` }[id]);
const s1Cevap = (c, s, k, id) => { const kay = S1_KAY[id], r = kay ? s1Hak(c, s, kay) : null; if (kay && !r) { alert('Bu yeteneğin hakkı kalmadı.'); return false; } if (!ekoIzin(c, 't', S1_KISI[id])) return false; ekoHarca(c, 't', S1_KISI[id]); if (r) ykHarca(c, r); esGonder(ES.conn, Object.assign({ t: 'tpCevap', id: k.id, secim: id }, s1TepkiIleti(s, id))); c.kaydet(); c.yenile(); k.gonderildi = true; return true; };
/* başarısız kurtarmayı değiştirenler: [id, yazı, ek, 20 mi] */
function s1Kurtar(c, s) {
  const o = c.ch.oyun || {}, L = [];
  if (s.k24 && s1Alt(s, 'barbarian', 'zealot', 6) && o.ofkeli && !o.s1Bagnaz) { const n = +((/\+(\d+)/.exec((o24Kay(s, 'ofke') || {}).not || '') || [])[1]) || (TP_SV(s, 'barbarian') >= 16 ? 4 : TP_SV(s, 'barbarian') >= 9 ? 3 : 2); L.push(['s1bagnaz', `🔥 Bağnaz Odak (öfke başına bir kez): +${n} ile yeniden at`, n]); }
  if (TP_SV(s, 'rogue') >= 20 && s.k24 && s1Hak(c, s, 'sans')) L.push(['s1sans', '🍀 Şans Darbesi: zar 20 sayılır', 0, 1]);
  if (etkiVar(c.ch, 'Yaşayan Efsane') && !(ekoAl(c).t > 0)) L.push(['s1efsane', '🏅 Yaşayan Efsane (tepki): yeniden at', 0]); return L;
}
function s1KurtarHarca(c, s, id) {
  const o = c.ch.oyun = c.ch.oyun || {}; if (id === 's1bagnaz') { if (o.s1Bagnaz) return false; o.s1Bagnaz = 1; } else if (id === 's1sans') { const r = s1Hak(c, s, 'sans'); if (!r) return false; ykHarca(c, r); } else if (id === 's1efsane') { if (!ekoIzin(c, 't', 'Yaşayan Efsane')) return false; ekoHarca(c, 't', 'Yaşayan Efsane'); } else if (id === 's1yilmaz') { const r = s1Hak(c, s, 'yilmaz'); if (!r) return false; ykHarca(c, r); } return true;
}
const S1_YAD = { s1bagnaz: '🔥 Bağnaz Odak', s1sans: '🍀 Şans Darbesi', s1efsane: '🏅 Yaşayan Efsane', s1yilmaz: '💪 Yılmaz' };
{ const _d = ozD20; ozD20 = function (bonus) { const r = _d.apply(this, arguments); if (!OZ._s1Yirmi) return r; r.toplam += 20 - r.nat; r.nat = 20; r.detay = String(r.detay).replace(/d20\[[^\]]*\]/, 'd20[20]') + ' (Şans Darbesi)'; return r; }; }
if (!KR_DM) {
  { const _se = tpSecenekler; tpSecenekler = function (k, c, s) {
    const L = _se.apply(this, arguments), v = k.v || {};
    if (k.bitti && !k.ilhamKullanildi && k.tur !== 'saldiri' && k.ilhamOlabilir && /Kurtaramadın/.test(String(k.sonuc || ''))) { s1Kurtar(c, s).forEach(x => L.push([x[0], x[1]])); const r = s1Hak(c, s, 'yilmaz'); if (r) L.push(['s1yilmaz', `💪 Yılmaz (${ykKalan(c, r)})${r.ekSayi ? ' +' + r.ekSayi : ''}: yeniden at`]); return L; }
    if (k.tur !== 'saldiri' || k.bitti || k.gonderildi || !v.isabet || !v.hasar || k.asama < 1 || ekoAl(c).t > 0) return L; const X = ['s1golge', 's1gorkem', 's1alan'].filter(id => s1Yetki(id, s, c.ch) && (!S1_KAY[id] || s1Hak(c, s, S1_KAY[id])) && !(id !== 's1alan' && v.nat === 20 && id !== 's1golge')).map(id => [id, s1TepkiYazi(s, id)]);
    const i = L.findIndex(x => x[0] === 'tamam'); L.splice(i < 0 ? L.length : i, 0, ...X); return L;
  }; }
  { const _tt = tpTik; tpTik = function (e) {
    const b = e && e.target && e.target.closest && e.target.closest('[data-tp-sec]'), a = b && b.dataset ? b.dataset.tpSec : '', kart = a && b.closest('[data-tp]'), k = kart && TP.kartlar.find(z => z.id === kart.dataset.tp), c = k && tpBaglam(); if (!c) return _tt.apply(this, arguments); const s = hesapla(c.ch);
    if (S1_KISI[a] && !k.gonderildi) { if (s1Cevap(c, s, k, a)) { k.sonuc = S1_KISI[a]; tpCiz(); } return undefined; }
    if (S1_YAD[a] && k.bitti && !k.ilhamKullanildi) {
      const ek = a === 's1yilmaz' ? +(o24Kay(s, 'yilmaz') || {}).ekSayi || 0 : ((s1Kurtar(c, s).find(x => x[0] === a) || [])[2] || 0); if (!s1KurtarHarca(c, s, a)) return undefined; c.kaydet(); s1Gon({ t: 'etkiVer', tur: 's1', ne: 'yeniden', hedef: [], ad: S1_YAD[a] });
      k.elmas = true; k.ilhamKullanildi = true; k.ilhamYeni = true; k.bitti = false; k.gonderildi = false; k.onceki = k.sonuc; k.sonuc = ''; const au = k.v.aura; if (ek) k.v.aura = Math.max(+au || 0, s.auraKoruma || 0) + ek; OZ._s1Yirmi = a === 's1sans'; k.v.s1Ek = ek ? S1_YAD[a].replace(/^\S+ /, '') : '';
      try { return _tt({ target: { closest: q => (q === '[data-tp-sec]' || q === '[data-tp-sec="kurtarma"]' ? { dataset: { tpSec: 'kurtarma' }, closest: q2 => (q2 === '[data-tp]' ? { dataset: { tp: k.id } } : null) } : null) } }); } finally { OZ._s1Yirmi = false; k.v.aura = au; delete k.v.s1Ek; }
    }
    if (a === 'firsat') { const v = k.v; if (v.s1Zar) OZ.s1Bekle = { zar: v.s1Zar, ad: v.s1Ad || 'Komutanın Vuruşu' }; else if (!v.neden) OZ.s1Firsat = 1; if (v.s1Bedava) { const E = ekoAl(c), t = E.t; E.t = 0; try { return _tt.apply(this, arguments); } finally { E.t = Math.max(t, E.t); } } }
    return _tt.apply(this, arguments);
  }; }
  { const _mh = tpMuttefikHTML; tpMuttefikHTML = function (k, c, s) { return _mh.apply(this, arguments).replace(/(data-tp-sec="m(s1[a-z]+)">)[^<]*/g, (m, a, id) => a + esc(s ? s1TepkiYazi(s, id, true) : id)); }; }
  { const _mt = tpMuttefikTik; tpMuttefikTik = function (k, a) { const id = String(a).slice(1); if (!Object.prototype.hasOwnProperty.call(S1_KISI, id)) return _mt.apply(this, arguments); const c = tpBaglam(); if (c && !k.gonderildi && s1Cevap(c, hesapla(c.ch), k, id)) tpCiz(); return undefined; }; }
  /* alan kurtarmaları */
  { const _ks = tpKurtarSecenekler; tpKurtarSecenekler = function (c) { const L = _ks.apply(this, arguments), K = arguments[1]; if (!K.basari && !K.kullanildi) s1Kurtar(c, hesapla(c.ch)).forEach(x => L.push([x[0], x[1]])); return L; }; }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-kyr]'); if (!b) return; const [id, a] = b.dataset.kyr.split('|'), K = (OZ.kurtar || {})[id], c = tpBaglam(); if (!S1_YAD[a] || !K || !c || K.kullanildi) return;
    const s = hesapla(c.ch), x = s1Kurtar(c, s).find(z => z[0] === a); if (!x || !s1KurtarHarca(c, s, a)) return; const z = x[3] ? 20 : ozZar(20), top = z + K.bonus + (x[2] || 0), detay = `${S1_YAD[a]}: d20[${z}] ${isaret(K.bonus)}${x[2] ? ' +' + x[2] : ''} = ${top}`;
    Object.assign(K, { kullanildi: true, toplam: top, basari: top >= K.kz, detay }); c.kaydet(); c.yenile(); if (ES.conn) esGonder(ES.conn, { t: 'kurtarYeniden', id, toplam: top, detay, neden: S1_YAD[a] }); tpKurtarYaz(K);
  });
  /* Saptırma: hasar 0'a indiyse geri yolla */
  { const _om = tpOyMesaj; tpOyMesaj = function (m) {
    const k = m && m.t === 'tpSonuc' && TP.kartlar.find(z => z.id === m.id), on = k ? String(k.sonuc || '') : '', r = _om.apply(this, arguments); if (!/yakaladın/.test(on) || k.s1Geri) return r; k.s1Geri = 1; const c = tpBaglam(); if (!c) return r; s1GeriYolla(c, k.v.kim); return r;
  }; }
}
function s1GeriYolla(c, kim) {
  const s = hesapla(c.ch), zar = '1' + s1Dovus(s), kz = s1KZ(s, 'DEX');
  krHazir(c, `🖐 Saptırma: hasar 0'a indi`, s.k24 ? `1 odak: 5 ft (yakın) ya da 60 ft (menzilli) içindeki bir yaratık KZ ${kz} ÇEV kurtarması atar, başaramazsa 2 dövüş zarı + ÇEV hasar alır.` : '1 ki: yakaladığın cephaneyi aynı tepkiyle menzilli saldırı olarak geri fırlat (20/60 ft, dövüş zarı + ÇEV).', [{ yazi: s.k24 ? `↩ Geri yolla (1 odak) → ${kim}` : `↩ Geri fırlat (1 ki) → ${kim}`, is: c2 => {
    const r = s1Hak(c2, s, 'ki'); if (!r) { alert(s.k24 ? 'Odak kalmadı.' : 'Ki kalmadı.'); return false; } const H = s.k24 && OZ.hedefler.length ? OZ.hedefler.slice(0, 1) : [kim]; ykHarca(c2, r); c2.kaydet();
    if (s.k24) { krGiris(c2, { ad: '🖐 Saldırı Saptırma', hdf: H, zar: `2${s1Dovus(s)}${o24Mod(s.mod.DEX)}`, yet: 'DEX', kz, buyu: 'Saldırı Saptırma' }); return true; }
    const el = document.createElement('button'), H0 = OZ.hedefler.slice(); Object.assign(el.dataset, { r: String(s.pb + s.mod.DEX), rAd: '🏹 Ok Saptırma: geri atış', rTur: 'saldiri', rSald: 'ranged', rHasar: `${zar}${o24Mod(s.mod.DEX)} delme` }); OZ.hedefler = H; OZ._ekoSus = true; try { ozAt(el); } finally { OZ._ekoSus = false; OZ.hedefler = H0; } return true;
  } }], true);
}
/* dövüş sanatları zarı: 'd6' */
function s1Dovus(s) { const n = TP_SV(s, 'monk'); return 'd' + (s.k24 ? (n >= 17 ? 12 : n >= 11 ? 10 : n >= 5 ? 8 : 6) : n >= 17 ? 10 : n >= 11 ? 8 : n >= 5 ? 6 : 4); }

/* ======================= sınıf eylemleri ======================= */
/* hakkı biten yetenek başka kaynakla geri alınır (5.5): [kaynak, miktar] ; yuva:n = n. seviye ve üstü boş yuva, pakt = pakt yuvası */
const S1_YENILE = { gozkorkut: ['ofke', 1], cosku: ['ofke', 1], yemin20: ['yuva', 5], psisicrama: ['psi', 1], gucsiper: ['psi', 1], teleusta: ['psi', 1], psipece: ['psi', 1], zihinparca: ['psi', 3], dusmantani: ['ustunluk', 1], kandiran: ['ilham', 1], hasmet: ['yuva', 3], duzentrans: ['buyuPuani', 5], cokus: ['buyuPuani', 5], kanat: ['buyuPuani', 3], suvari: ['buyuPuani', 7], buyuleyen: ['pakt', 1], cehennem: ['pakt', 1], durugoru: ['pakt', 1], ayadim: ['yuva', 2], benlik: ['yuva', 2] };
const S1_KAYAD = { ofke: 'Öfke hakkı', psi: 'psionik zar', ustunluk: 'üstünlük zarı', ilham: 'Ozan İlhamı', buyuPuani: 'büyücülük puanı' };
const s1Pakt = (c, s) => ozYuvalar(c.ch, s, 1).find(y => y.yol === 'oyun.pakt' && y.kul < y.max);
function s1YenileL(c, s) {
  if (!s.k24) return []; return Object.keys(S1_YENILE).map(id => {
    const r = o24Kay(s, id), [k, n] = S1_YENILE[id]; if (!r || r.max < 1 || ykKalan(c, r) > 0) return null;
    const y = k === 'yuva' ? s1Yuva(c, s, n) || null : k === 'pakt' ? s1Pakt(c, s) : s1Hak(c, s, k, n); if ((k !== 'yuva' && k !== 'pakt') && !o24Kay(s, k)) return null;
    const bedel = k === 'yuva' ? `${y ? y.seviye : n + '+'}. sv yuva` : k === 'pakt' ? 'pakt yuvası' : `${n} ${S1_KAYAD[k] || k}`;
    return { grup: '♻ Hak yenile', id: 'yen_' + id, ad: `♻ ${o24Sade(r.ad)} (${bedel})`, kapali: !y, not: `Hakkın bitti: ${bedel} harcayıp bir kullanım geri al (eylem istemez)`, is: c2 => { if (k === 'yuva' || k === 'pakt') yolAyarla(c2.ch, y.yol, y.kul + 1); else if (!ykHarca(c2, y, n)) return; o24Ver(c2, r, 1); ykBitir(c2, { ad: `♻ ${o24Sade(r.ad)}: hak yenilendi`, toplam: '+1', detay: esc(`${bedel} harcandı`) }); } };
  }).filter(Boolean);
}
const s1Eko = (c, tur, ne) => { if (!ekoIzin(c, tur, ne)) return false; ekoHarca(c, tur, ne); return true; };
const s1Hedefler = () => { const L = OZ.hedefler.slice(); if (!L.length) alert('Önce hedefi seçin.'); return L; };
/* havuzdan 5 CP ile durum bitirme (Şifalı Eller, 14. sv Onaran Dokunuş) */
function s1ElDurum(c, s) {
  const r = s1Hak(c, s, 'el', 5); if (!r) { alert('Havuzda en az 5 CP olmalı.'); return; } const D = s.k24 && TP_SV(s, 'paladin') >= 14 ? ['Zehirlenmiş', 'Büyülenmiş', 'Kör', 'Sağır', 'Korkmuş', 'Felçli', 'Sersemlemiş'] : ['Zehirlenmiş'];
  const yap = d => tpKisiSec({ baslik: `🤲 Kimin ${d} durumu bitsin?`, aciklama: `Havuzdan 5 CP harcanır (${ykKalan(c, r)} var); CP vermez.${s.k24 ? '' : ' Bir hastalık için de kullanılır.'}`, benDahil: true }, sec => { if (!s1Eko(c, s.k24 ? 'b' : 'e', 'Şifalı Eller')) return; if (!ykHarca(c, r, 5)) return; s1Temizle(c, sec, [d], 'Şifalı Eller'); ykBitir(c, { ad: `🤲 Şifalı Eller → ${sec[0]}: ${d} bitti`, toplam: '✓', detay: esc(`5 CP harcandı · kalan ${ykKalan(c, r)}/${r.max}`) }); });
  if (D.length === 1) yap(D[0]); else s1Sec('🤲 Onaran Dokunuş', 'Bitecek durum başına 5 CP.', D.map(d => [d, d]), yap);
}
function s1Dugmeler(c, s) {
  const o = c.ch.oyun || {}, E = ekoAl(c), L = [], sv = k => TP_SV(s, k), ekle = (grup, id, ad, not, is, x) => L.push(Object.assign({ grup, id, ad, not, is }, x)); let G = '🪓 Barbar';
  /* barbar */
  if (s.k24 && sv('barbarian') >= 9 && E.pervasiz) ekle(G, 'vahsi', `🪓 Vahşi Darbe${OZ.s1Vahsi ? ' (hazır)' : ''}`, 'Sıradaki GÜÇ saldırısında Pervasız avantajından vazgeç; isabet ederse +hasar ve etki düğmeleri çıkar', () => { OZ.s1Vahsi = OZ.s1Vahsi ? 0 : 1; ozPanel(); }, { aktif: !!OZ.s1Vahsi });
  if (s.k24 && o.ofkeli && sv('barbarian') && sv('barbarian') < 15) ekle(G, 'surdur', '😠 Öfkeyi sürdür', 'Bonus eylem: bu tur saldırmadıysan öfken sıradaki turunun sonuna dek sürer', c2 => { if (!s1Eko(c2, 'b', 'Öfkeyi sürdür')) return; ekoAl(c2).s1Sald = 1; ykBitir(c2, { ad: '😠 Öfke sürüyor', toplam: '✓', detay: 'bonus eylemle uzatıldı' }); }, { kapali: !!E.s1Sald });
  if (etkiVar(c.ch, 'Tanrıların Öfkesi') && s1Alt(s, 'barbarian', 'zealot', 14)) ekle(G, 'dirilt', `🔥 Diriltme (${sv('barbarian')} CP)`, '30 ft içinde CP\'si 0 olan birine: tepki ve 1 Öfke hakkı', c2 => { const r = s1Hak(c2, s, 'ofke'); if (!r) { alert('Öfke hakkın kalmadı.'); return; } tpKisiSec({ baslik: '🔥 Kim ayağa kalksın?', aciklama: 'Tepki · 1 Öfke hakkı', benDahil: true }, sec => { if (!s1Eko(c2, 't', 'Tanrıların Öfkesi')) return; ykHarca(c2, r); const y = s1Iyi(c2, sec[0], sv('barbarian'), 'Tanrıların Öfkesi'); ykBitir(c2, { ad: `🔥 Tanrıların Öfkesi → ${sec[0]}`, toplam: sv('barbarian'), detay: esc(y) }); }); }, { kapali: !s1Hak(c, s, 'ofke') });
  /* savaşçı */
  G = '⚔ Savaşçı'; const dd = (o.durumlar || []).filter(d => d === 'Büyülenmiş' || d === 'Korkmuş');
  if (s.k24 && s1Alt(s, 'fighter', 'psiwarrior', 10) && dd.length) ekle(G, 'zihin', '🧠 Korunan Zihin (1 psionik zar)', 'Tur başında: Büyülenmiş ve Korkmuş biter', c2 => { const r = s1Hak(c2, s, 'psi'); if (!r) return; ykHarca(c2, r); s1Temizle(c2, [s1Ben(c2)], ['Büyülenmiş', 'Korkmuş'], 'Korunan Zihin'); ykBitir(c2, { ad: '🧠 Korunan Zihin', toplam: '✓', detay: esc(`${dd.join(', ')} bitti · kalan ${ykKalan(c2, r)}/${r.max}`) }); }, { kapali: !s1Hak(c, s, 'psi') });
  { const r = o24Kay(s, 'ustunluk'); if (s.k24 && s1Alt(s, 'fighter', 'battlemaster', 15) && r && ykKalan(c, r) < 1 && yanTurVar(c, 's1amansiz')) (s.manevralar || []).filter(m => MANEVRALAR[m] && MANEVRALAR[m].tur !== 'tepki').forEach(m => ekle(G, 'am_' + m, `⚔ Amansız: ${MANEVRALAR[m].kisa} (d8)`, 'Turda bir kez üstünlük zarı harcamadan d8', () => ykTik('manevra:ustunluk:' + m))); }
  if (s.k24 && [s.stil, s.stil2, s.stil3].includes(SAVAS_STILLERI.unarmed)) ekle(G, 'tutulan', '🤼 Tuttuğuna 1d4 ezme', 'Turunun başında, tuttuğun bir yaratığa', c2 => { const H = s1Hedefler().slice(0, 1); if (!H.length || !yanTurHak(c2, 's1tutulan')) return; const z = ozIfade('1d4'); ykBitir(c2, { ad: `🤼 Silahsız Dövüş → ${H[0]}`, toplam: z.toplam, hasar: z.toplam, hedef: H, gid: 's1' + Date.now().toString(36), detay: esc(`${z.detay} ezme`) }); }, { kapali: !yanTurVar(c, 's1tutulan') });
  /* keşiş */
  G = '☯ Keşiş';
  if (!s.k24 && sv('monk') >= 7 && dd.length) dd.forEach((d, i) => ekle(G, 'dingin' + i, `☯ Zihin Dinginliği: ${d}`, 'Eylem: bu durum biter', c2 => { if (!s1Eko(c2, 'e', 'Zihin Dinginliği')) return; s1Temizle(c2, [s1Ben(c2)], [d], 'Zihin Dinginliği'); ykBitir(c2, { ad: `☯ Zihin Dinginliği: ${d} bitti`, toplam: '✓', detay: '' }); }));
  if (!s.k24 && s1Alt(s, 'monk', 'openhand', 11) && !etkiVar(c.ch, 'Sanctuary') && !o.s1Huzur) ekle(G, 'huzur', '🕊 Huzur (Sanctuary)', `Uzun dinlenme sonunda: KZ ${s1KZ(s, 'WIS')} Sanctuary, saldırana ya da sıradaki uzun dinlenmeye dek`, c2 => { c2.ch.oyun.s1Huzur = 1; etkiKendim(c2, 'Sanctuary', s1KZ(s, 'WIS')); ykBitir(c2, { ad: '🕊 Huzur', toplam: '✓', detay: esc(`Sana saldıran önce KZ ${s1KZ(s, 'WIS')} BİL kurtarması atar; saldırınca biter`) }); });
  if (s.k24 && s1Alt(s, 'monk', 'openhand', 11) && E.b > 0) ekle(G, 'seri', '👣 Seri Adım: Rüzgâr Adımı', 'Başka bir bonus eylemden hemen sonra: bonus eylem harcamadan Atılma', c2 => { if (!yanTurHak(c2, 's1seri')) return; const E2 = ekoAl(c2); E2.ftEk = (E2.ftEk || 0) + hareketHizi(c2.ch, s); ykBitir(c2, { ad: '👣 Seri Adım', toplam: `+${hareketHizi(c2.ch, s)} ft`, detay: 'odak harcarsan Geri Çekilme de sayılır (Rüzgâr Adımı düğmesi)' }); }, { kapali: !yanTurVar(c, 's1seri') });
  /* hırsız */
  G = '🗝 Hırsız';
  if (s1Alt(s, 'rogue', 'arcanetrickster', 13) && !s.k24) ekle(G, 'elsasirt', '🖐 Çok Yönlü Düzenbaz', 'Bonus eylem: büyücü eli hedefin 5 ft yanında; bu turun sonuna dek ona saldırıların avantajlı', c2 => { const H = s1Hedefler().slice(0, 1); if (!H.length || !s1Eko(c2, 'b', 'Çok Yönlü Düzenbaz')) return; yanVer(c2, H, 'El şaşırttı'); ykBitir(c2, { ad: `🖐 Çok Yönlü Düzenbaz → ${H[0]}`, toplam: '✓', detay: 'bu tur ona saldırıların avantajlı' }); });
  if (sv('rogue') >= 20 && s1Hak(c, s, 'sans')) ekle(G, 'sans', '🍀 Şans Darbesi: son kontrol 20', 'Başarısız kontrolün zarı 20 sayılır (ıskada düğme saldırı kaydında çıkar)', c2 => { const g = OZ.gecmis.find(x => /d20\[/.test(String(x.detay || '')) && !x.saldiri), m = g && /d20\[([\d,]+)\]/.exec(String(g.detay)), r = s1Hak(c2, s, 'sans'); if (!m || !r || typeof g.toplam !== 'number') { alert('Önce kontrol zarını at.'); return; } const Z = m[1].split(',').map(Number), kalan = [Math.max(...Z), Math.min(...Z)], nat = Z.length > 1 && /dezavantaj/.test(String(g.detay)) ? kalan[1] : kalan[0], t = g.toplam - nat + 20; ykHarca(c2, r); ykBitir(c2, { ad: `🍀 Şans Darbesi: ${String(g.ad || '').slice(0, 60)}`, toplam: t, sinif: 'nat20', detay: esc(`d20 ${nat} yerine 20: ${g.toplam} → ${t}`) }); });
  /* paladin */
  G = '🛡 Paladin'; if (sv('paladin') && o24Kay(s, 'el')) ekle(G, 'eldurum', `🤲 ${s.k24 && sv('paladin') >= 14 ? 'Onaran Dokunuş' : 'Zehri gider'} (5 CP)`, `${s.k24 ? 'Bonus eylem' : 'Eylem'}: Şifalı Eller havuzundan 5 CP ile bir durumu bitir`, c2 => s1ElDurum(c2, s), { kapali: !s1Hak(c, s, 'el', 5) });
  /* korucu */
  G = '🏹 Korucu';
  if (!s.k24 && sv('ranger') >= 10) ekle(G, 'kamufle', '🌿 Göz Önünde Saklan (+10)', '1 dk hazırlıkla kamufle olup kıpırdamadan: Gizlilik kontrolüne +10', c2 => { const zm = kontrolModu(c2, 'stealth'), d = ozD20(((s.beceri.stealth || {}).bonus || 0) + 10, zm.mod, 'kontrol'); ykBitir(c2, { ad: '🌿 Göz Önünde Saklan (Gizlilik)', toplam: d.toplam, detay: esc(d.detay + zm.not + ' · hareket edince ya da eylem yapınca biter') }); });
  if (!s.k24 && sv('ranger') >= 14 && sv('rogue') < 2) ekle(G, 'kaybol', '🌿 Kaybol: Saklan', 'Bonus eylem: Gizlilik kontrolü', c2 => scYap(c2, s, 'kurnaz', 'saklan'));
  return L.concat(s1YenileL(c, s));
}
yanTanim('El şaşırttı', { bit: 'buson', hedefAv: { kim: 'yapan' }, yazi: e => `${e.kimden || 'yapan'} bu tur ona avantajlı saldırır` });
if (!KR_DM) {
  { const _p = scPanelHTML; scPanelHTML = function (c, s, d) { let h = _p.apply(this, arguments), g = ''; s1Dugmeler(c, s).forEach(x => { if (x.grup !== g) { g = x.grup; h += `<span class="zp-yk-grup">${esc(g)}</span>`; } h += d('sc:s1:' + x.id, esc(x.ad), x.not, !!x.kapali, !!x.aktif); }); return h; }; }
  { const _y = scYap; scYap = function (c, s, id, alt) {
    if (id === 's1') { const x = s1Dugmeler(c, s).find(z => z.id === alt); if (x && !x.kapali) x.is(c); return undefined; }
    const o = c.ch.oyun = c.ch.oyun || {}, g0 = OZ.gecmis[0], H = OZ.hedefler.slice(), E = ekoAl(c), yeni = () => OZ.gecmis[0] !== g0;
    if (id === 'kanal' && s.k24 && alt === 'esinleyen') { if (!E.s1Darbe && !confirm('Esinleyen Darbe, İlahi Darbe\'den hemen sonra kullanılır. Yine de kullanılsın mı?')) return undefined; return s1Esinle(c); }
    if (id === 'k24' && alt === 'donus' && H.length) return s1Sec('🌀 Kandıran Dönüş', 'Kurtaramayan hangi duruma girsin?', [['Büyülenmiş', 'Büyülenmiş'], ['Korkmuş', 'Korkmuş']], d => { OZ._s1Durum = d; try { _y(c, s, id, alt); } finally { OZ._s1Durum = ''; } });
    if (id === 'k24' && alt === 'uyum24') return s1Sec('🌀 Element Uyumu', TP_SV(s, 'monk') >= 17 ? 'Seçtiğin türe direnç de kazanırsın.' : 'Vuruşlarının hasar türü.', ['Asit', 'Soğuk', 'Ateş', 'Şimşek', 'Gök gürültüsü'].map(x => [x, x]), t => { o.s1Element = t; const g1 = OZ.gecmis[0]; _y(c, s, id, alt); if (OZ.gecmis[0] !== g1) { etkiKendim(c, 'Element Uyumu'); s1Not(OZ.gecmis[0], 'Element: ' + t); c.kaydet(); c.yenile(); ozPanel(); } });
    if (id === 'dis') return s1Disiplin(c, s, alt, () => _y(c, s, id, alt));
    const r = _y.apply(this, arguments); if (!yeni()) return r; const g = OZ.gecmis[0];
    if (id === 'k24' && alt === 'kartal24') tpGeriIsaretle();
    if (id === 'k24' && alt === 'kvcekil') { E.ftEk = (E.ftEk || 0) + Math.floor(hareketHizi(c.ch, s) / 2); tpGeriIsaretle(); }
    if (id === 'k24' && (alt === 'taktik' || alt === 'psibeceri')) { const k = o24Kay(s, alt === 'taktik' ? 'ikinci' : 'psi'); yanDugme(g, [{ yazi: '↩ Yine başarısız: hakkı geri al', is: c2 => { o24Ver(c2, k, 1); c2.kaydet(); c2.yenile(); } }]); }
    if (id === 'k24' && alt === 'telehareket' && !o.s1Tele) { o.s1Tele = 1; c.kaydet(); }
    if (id === 'k24' && alt === 'sifaeli' && TP_SV(s, 'monk') >= 6) s1SifaSor(c, g);
    if (id === 'acik' && alt === 'tepki' && H.length) yanVer(c, H, s.k24 ? 'Fırsat saldırısı yok' : 'Tepkisiz');
    if (id === 'kanal' && alt === 'esatlet') { etkiKendim(c, 'Eşsiz Atlet'); c.kaydet(); c.yenile(); }
    return r;
  }; }
}
/* Şifa Eli 6. sv: iyileştirdiğinin bir durumunu bitir */
function s1SifaSor(c, g) { const m = / → (.+)$/.exec(String(g.ad || '')); if (m) yanDugme(g, [{ yazi: '✨ Bir durumunu bitir', not: 'Kör, Sağır, Felçli, Zehirlenmiş ya da Sersemlemiş', is: c2 => { s1Sec('💚 Şifa Eli', `${m[1]}: hangi durum bitsin?`, ['Kör', 'Sağır', 'Felçli', 'Zehirlenmiş', 'Sersemlemiş'].map(d => [d, d]), d => { s1Temizle(c2, [m[1]], [d], 'Şifa Eli'); s1Gunluk(`💚 Şifa Eli: ${m[1]} · ${d} bitti`, '✓', ''); c2.kaydet(); c2.yenile(); }); return true; } }]); }

/* ---- Dört Element (2014): büyü başına ki tavanı, ek ki ile yükseltme, Ateş Yılanının Dişleri */
const s1KiTavan = s => { const n = TP_SV(s, 'monk'); return n >= 17 ? 6 : n >= 13 ? 5 : n >= 9 ? 4 : n >= 5 ? 3 : 2; };
function s1Disiplin(c, s, alt, asil) {
  const D = SC_DISIPLIN[alt], r = o24Kay(s, 'ki'), g0 = OZ.gecmis[0]; if (!D || !r) return asil(); const O = scSecenek('disiplin', alt), ad = O.ad.replace(/ \(.*\)/, '');
  const ust = Math.max(0, Math.min(s1KiTavan(s), ykKalan(c, r)) - D.ki); if (!D.buyu || !ust || ykKalan(c, r) < D.ki) { const x = asil(); if (OZ.gecmis[0] !== g0 && /Yılan|Fangs/i.test(O.ad)) { ekoAl(c).s1Dis = 1; } return x; }
  const ek = parseInt(prompt(`${ad} (${D.buyu}): büyüyü yükseltmek için kaç ek ki? Her ki bir seviye (en çok ${ust}).`, '0')); if (isNaN(ek) || ek < 0) return undefined; const n = Math.min(ek, ust), tb = (BUYU_BUL[D.buyu] || {}).seviye || 1;
  return buyuHakla(D.buyu, tb + n, () => { ykHarca(c, r, D.ki + n); ozEkle({ ad: `🌊 ${ad}`, toplam: `${D.ki + n} ki`, detay: esc(`${D.buyu}${n ? ` (${tb + n}. sv)` : ''} ki ile yapıldı · kalan ${ykKalan(c, r)}/${r.max} ki`) }); c.kaydet(); c.yenile(); });
}

/* ---- 5.5 düğme listesi düzeltmeleri */
{ const _e = eylem24; eylem24 = function (c, s) {
  const L = _e.apply(this, arguments), o = c.ch.oyun || {}, E = ekoAl(c), bul = id => L.find(x => x.id === id); let x;
  if ((x = bul('telehareket')) && !o.s1Tele) { delete x.kay; x.ad += ' (ilki bedava)'; x.not = 'Büyük ya da küçük bir nesneyi ya da gönüllüyü 30 ft taşı; kısa dinlenmede ilki zar harcamaz'; }
  if ((x = bul('donus')) && OZ._s1Durum && x.kur) x.kur = Object.assign({}, x.kur, { durum: OZ._s1Durum });
  if ((x = bul('uyumit'))) { if (!etkiVar(c.ch, 'Element Uyumu')) L.splice(L.indexOf(x), 1); else x.ad = '↔ Element Uyumu: it'; }
  if ((x = bul('uyum24')) && etkiVar(c.ch, 'Element Uyumu')) x.ad = '🌀 Element Uyumu: elementi değiştir ya da yenile (1 odak)';
  if ((x = bul('sifaeli')) && E.s1Yagmur) { delete x.kay; delete x.eko; x.ad = '💚 Şifa Eli (yağmur: odaksız)'; }
  if ((x = bul('teleit')) && x.not) x.not = 'Psionik Darbe\'den sonra kaydın altında iki seçenek düğmesi de çıkar';
  if ((x = bul('ruhisabet'))) L.splice(L.indexOf(x), 1); // ıska kaydındaki düğme zarı doğru düşürür
  if ((x = bul('koruyucualan'))) x.not += ' (saldırı kartında kendiliğinden çıkar)';
  if (TP_SV(s, 'rogue') >= 9 && s1Alt(s, 'rogue', 'thief')) { const i = L.findIndex(z => z.id === 'kvcekil'); L.splice(i + 1, 0, { id: 'kvgizli', grup: '🗡 Kurnaz Vuruş (Sinsi Saldırıdan önce seç)', ad: 'Gizli Saldırı (−1d6)', dus: 1, not: 'Saklanmışken saldırdıysan Görünmezliğin sürer; turu siperde ya da görünmeden bitirmelisin', yap: () => { if (!OZ.s1Gizli) { alert('Bu tur saklanmışken saldırmadın.'); return false; } o.durumlar = [...new Set([...(o.durumlar || []), 'Görünmez'])]; o.saklandi = true; } }); }
  return L;
}; }
/* Gizli Saldırı: saldırıdan önce saklı mıydı */
if (!KR_DM) { const _sb = saklanmaBitir; saklanmaBitir = function (c) { if ((c.ch.oyun || {}).saklandi) OZ.s1Gizli = 1; return _sb.apply(this, arguments); }; }

/* ---- kaynak düğmeleri */
if (!KR_DM) { const _yt = ykTik; ykTik = function (v) {
  const [a, id, alt] = String(v).split(':'), c = tpBaglam(); if (!c || a === 'sc') return _yt.apply(this, arguments); const s = hesapla(c.ch), o = c.ch.oyun = c.ch.oyun || {}, E = ekoAl(c), g0 = OZ.gecmis[0], H = OZ.hedefler.slice();
  if (a === 'ki' && alt === 'sersem' && s.k24 && !yanTurVar(c, 's1sersem')) { alert('Sersemletici Darbe turda bir kez kullanılır.'); return undefined; }
  const ki = o24Kay(s, 'ki'), kk = ki ? ykKalan(c, ki) : 0, bedava = a === 'ki' && alt === 'yagmur' && s.k24 && s1Alt(s, 'monk', 'shadow', 17) && (o.durumlar || []).includes('Görünmez'); if (bedava && kk < 1) o24Ver(c, ki, 1);
  const r = _yt.apply(this, arguments), oldu = OZ.gecmis[0] !== g0, g = OZ.gecmis[0]; if (!oldu) return r;
  if (a === 'ki' && alt === 'sersem' && s.k24) yanTurHak(c, 's1sersem');
  if (bedava) { o24Ver(c, ki, 1); s1Not(g, 'Gölge Pelerini: odak harcanmadı'); }
  if (a === 'ki' && s.k24 && ['ruzgar', 'sabir', 'sabirB'].includes(alt)) E.geri = 1;
  if (a === 'ofke' && o.ofkeli) s1OfkeBasi(c, s, g);
  if (a === 'ikinci' && s.k24 && TP_SV(s, 'fighter') >= 5) { const y = Math.floor(hareketHizi(c.ch, s) / 2); E.ftEk = (E.ftEk || 0) + y; s1Not(g, `Taktik Kayma: fırsat saldırısı almadan ${y} ft gidebilirsin (hareketine eklendi)`); }
  if (a === 'kullan' && id === 'yagmur24') { E.s1Yagmur = 1; s1Not(g, 'Bu tur Şifa Eli ve Zarar Eli odak istemez.'); }
  if (a === 'kullan' && id === 'arinma') s1Not(g, 'Bitecek büyüyü söyle: kendindekini etki listesinden × ile kaldır, başkasındakini DM kaldırır.');
  if (a === 'kullan' && id === 'cosku') tpKisiSec({ baslik: '🔥 Coşturan Varlık kimlere?', aciklama: '60 ft içindeki dostlar: sıradaki turunun başına dek saldırıları ve kurtarmaları avantajlı.', coklu: true, max: 10 }, sec => { yanVer(c, sec, 'Coşturan Varlık'); s1Gunluk(`🔥 Coşturan Varlık → ${sec.join(', ')}`, '✓', 'saldırıları ve kurtarmaları avantajlı'); });
  if (a === 'kullan' && id === 'yemin20') { const E20 = { devotion: 'Kutsal Hale', ancients: 'Kadim Şampiyon', vengeance: 'İntikam Meleği', glory: 'Yaşayan Efsane' }, y = Object.keys(E20).find(k => s1Alt(s, 'paladin', k, 20)); if (y) { etkiKendim(c, E20[y]); s1Not(g, YAN[E20[y]].yazi({})); } }
  if (oldu) { c.kaydet(); c.yenile(); ozPanel(); } return r;
}; }
function s1OfkeBasi(c, s, g) {
  const o = c.ch.oyun, E = ekoAl(c); o.s1OfkeTur = 0; delete o.s1Bagnaz; E.s1Sald = 1;
  if (s1Alt(s, 'barbarian', 'berserker', 6)) { const D = ['Büyülenmiş', 'Korkmuş'].filter(d => (o.durumlar || []).includes(d)); if (D.length) { s1Temizle(c, [s1Ben(c)], D, 'Öfke'); s1Not(g, `${D.join(', ')} bitti`); } }
  if (!s.k24) return; if (TP_SV(s, 'barbarian') >= 7) { const y = Math.floor(hareketHizi(c.ch, s) / 2); E.ftEk = (E.ftEk || 0) + y; s1Not(g, `İçgüdüsel Atılış: hareketine ${y} ft eklendi`); }
  if (s.secim && s.secim('yabanOfke', 'kartal') && !s1Agir(s)) { E.ftEk = (E.ftEk || 0) + hareketHizi(c.ch, s); E.geri = 1; s1Not(g, 'Kartal: Atılma ve Geri Çekilme bu bonus eylemle birlikte'); }
  if (s1Alt(s, 'barbarian', 'worldtree', 3)) { const n = TP_SV(s, 'barbarian'); o.gecici = Math.max(parseInt(o.gecici) || 0, n); s1Not(g, `Öfke dalgası: geçici CP ${o.gecici}`); }
}

/* ---- kontrol avantajları: Üstün Sinsilik (2014 hırsız 9), Eşsiz Atlet, Yaşayan Efsane */
{ const _km = kontrolModu; kontrolModu = function (c, beceri) {
  const r = _km.apply(this, arguments); if (!c || !c.ch) return r; const s = hesapla(c.ch), N = [], y = BECERILER[beceri] ? BECERILER[beceri].y : beceri;
  if (beceri === 'stealth' && !s.k24 && s1Alt(s, 'rogue', 'thief', 9) && !KR_DM && (+ekoAl(c).ft || 0) <= hareketHizi(c.ch, s) / 2) N.push('Üstün Sinsilik'); if ((beceri === 'athletics' || beceri === 'acrobatics') && etkiVar(c.ch, 'Eşsiz Atlet')) N.push('Eşsiz Atlet'); if (y === 'CHA' && etkiVar(c.ch, 'Yaşayan Efsane')) N.push('Yaşayan Efsane');
  if (!N.length || r.mod === 'avantaj') return r; return { mod: r.mod === 'dezavantaj' ? 'normal' : 'avantaj', not: `${r.not || ''} (${N.join(', ')}: avantaj)` };
}; }
/* 2014 Ruh Saflığı (adanmışlık 15): sürekli Protection from Evil and Good */
{ const _h = hesapla; hesapla = function (ch) { const s = _h.apply(this, arguments); if (s && !s.k24 && s1Alt(s, 'paladin', 'devotion', 15) && ch.oyun && !etkiVar(ch, KO_KOTU)) (ch.oyun.etkiler = Array.isArray(ch.oyun.etkiler) ? ch.oyun.etkiler : []).push({ id: 's1saflik', etki: true, ad: KO_KOTU, n: 0, zar: '', turler: [], kons: false, kimden: 'Ruh Saflığı', kaynakEsId: 'ruh' }); return s; }; }

/* ---- Büyülü Şövalye (5.5): saldırılardan biri yerine cantrip (7), ikisi yerine 1-2. sv büyü (18) */
const s1EkBuyu = (c, ad) => { const b = BUYU_BUL[ad]; if (!c || !b || b.seviye > 2) return 0; const s = hesapla(c.ch); return !s.k24 || ekoBuyuTur(ad) !== 'e' ? 0 : b.seviye === 0 ? (s1Alt(s, 'fighter', 'eldritch', 7) ? 1 : 0) : s1Alt(s, 'fighter', 'eldritch', 18) ? 2 : 0; };
if (!KR_DM) {
  { const _ei = ekoIzin; ekoIzin = function (c, tur, ne) { const n = tur === 'e' ? s1EkBuyu(c, ne) : 0; if (n) { const E = ekoAl(c); if (E.sk >= n && !E.s1Cant) return true; } return _ei.apply(this, arguments); }; }
  { const _eb = ekoBuyu; ekoBuyu = function (ad) {
    const c = tpBaglam(), n = s1EkBuyu(c, ad); if (!n) return _eb.apply(this, arguments); const E = ekoAl(c);
    if (E.sk >= n && !E.s1Cant) E.sk -= n; else { E.e = (E.e || 0) + 1; E.sk = Math.max(0, ekoEkSaldiri(hesapla(c.ch), c.ch) - n); } E.s1Cant = 1; E.son = ad; ekoKaydet(c); return undefined;
  }; }
  /* çılgınlık / savaş büyüsü bonus saldırısı son kullanılan silahla */
  { const _is = tpIlkSaldiri; tpIlkSaldiri = function (yakin) { const S = OZ.s1Son, el = S && S.a && [...document.querySelectorAll('[data-r-tur="saldiri"]')].find(x => x.dataset.rAd === S.a.ad && /^(melee|ranged)$/.test(x.dataset.rSald || '') && (!yakin || x.dataset.rSald === 'melee')); return el || _is.apply(this, arguments); }; }
  /* Amansız Avcı (korucu 13, 5.5): hasar Hunter's Mark konsantrasyonunu bozmaz */
  { const _tc = tpCiz; tpCiz = function () {
    const K = TP.kartlar.filter(k => k.tur === 'kons' && !k.bitti && k.v && k.v.buyu === "Hunter's Mark"), c = K.length && tpBaglam(), s = c && hesapla(c.ch); if (s && s.k24 && TP_SV(s, 'ranger') >= 13) K.forEach(k => { k.bitti = true; k.sonuc = 'Amansız Avcı: konsantrasyon korundu'; }); return _tc.apply(this, arguments);
  }; }
}

/* ======================= Savaş Ustası manevraları ======================= */
MANEVRALAR.pushing.kisa = 'İten Saldırı'; // genel "İtme" eylemiyle karışmasın
if (!KR_DM) { const _my = manevraYap; manevraYap = function (c, s, r, id, hedef, kalanYazi) {
  const o = c.ch.oyun = c.ch.oyun || {}, E = ekoAl(c), M = MANEVRALAR[id], son = OZ.s1Son, A = [...arguments]; let bedava = false;
  /* Amansız (5.5, sv 15): turda bir zar harcamadan d8 */
  if (s.k24 && s1Alt(s, 'fighter', 'battlemaster', 15) && r.id === 'ustunluk' && yanTurVar(c, 's1amansiz') && confirm('Amansız: turda bir kez üstünlük zarı harcamadan d8 atabilirsin. Kullanılsın mı?')) { bedava = true; yanTurHak(c, 's1amansiz'); }
  const R0 = r, kal = ykKalan(c, r); if (bedava) { r = Object.assign({}, r, { not: 'd8' }); A[2] = r; if (kal < 1) o24Ver(c, R0, 1); }
  const harca = () => { if (bedava) return true; if (ykHarca(c, r)) return true; alert('Üstünlük zarın kalmadı (kısa dinlenmede yenilenir).'); return false; }, zar = () => (/^d/.test(r.not) ? '1' + r.not : r.not), iade = () => { if (bedava) { o24Ver(c, R0, 1); c.kaydet(); c.yenile(); ozPanel(); } };
  const bitti = (ad, detay) => { ykBitir(c, { ad, toplam: '⚔', detay: esc(detay + (bedava ? ' · Amansız: zar harcanmadı' : kalanYazi ? kalanYazi() : '')) }); };
  if (s.k24 && (id === 'evasive' || id === 'lunging')) { if (!ekoIzin(c, 'b', M.kisa)) { if (bedava && kal < 1) ykHarca(c, R0); return undefined; } OZ._ekoBekle = { tur: 'b', neden: M.kisa }; }
  if (id === 'feinting' || id === 'lunging') {
    if (id === 'feinting' && !hedef.length) { alert('Önce hedefi seçin.'); return undefined; } if (id === 'feinting' ? !OZ._ekoBekle && !ekoIzin(c, 'b', M.kisa) : false) return undefined; if (!harca()) return undefined;
    OZ.s1Bekle = { zar: zar(), ad: M.kisa, hedef: id === 'feinting' ? hedef[0] : '', av: id === 'feinting' ? 1 : 0, erim: id === 'lunging' ? 1 : 0 }; if (id === 'lunging' && s.k24) E.ftEk = (E.ftEk || 0) + hareketHizi(c.ch, s);
    return bitti(`⚔ ${M.kisa}${hedef.length && id === 'feinting' ? ' → ' + hedef[0] : ''}`, id === 'feinting' ? `ona sıradaki saldırın avantajlı; isabet ederse ${zar()} hasara eklenir` : s.k24 ? `Atılma sayılır; 5 ft düz ilerleyip yaptığın yakın saldırı isabet ederse ${zar()} hasara eklenir` : `sıradaki yakın saldırının erimi +5 ft; isabet ederse ${zar()} hasara eklenir`);
  }
  if (id === 'evasive' || id === 'bait') {
    const git = adlar => { if (!harca()) return; const z = ozIfade(zar()); s1Zs(c, adlar, z.toplam, M.kisa); if (id === 'evasive' && s.k24) E.geri = 1; bitti(`⚔ ${M.kisa} → ${adlar.join(', ')}: ZS +${z.toplam}`, `${z.detay}${id === 'evasive' && s.k24 ? ' · Geri Çekilme sayılır' : ''}; ${id === 'evasive' && !s.k24 ? 'hareketin bitince × ile kaldır' : 'sıradaki turunun başına dek'}`); };
    if (id === 'evasive') return git([s1Ben(c)]); return tpKisiSec({ baslik: `⚔ ${M.kisa}: ZS bonusu kime?`, aciklama: 'Yer değiştirdiğin gönüllü ya da sen; 5 ft hareket harcanır.', benDahil: true }, sec => git(sec.slice(0, 1)));
  }
  if (id === 'commander') {
    const H = OZ.hedefler[0] || (son && son.vur && son.vur[0]) || ''; return tpKisiSec({ baslik: '⚔ Komutanın Vuruşu: kim saldırsın?', aciklama: `Bir saldırından vazgeçersin${s.k24 ? '' : ' ve bonus eylemin gider'}; müttefik tepkisiyle saldırır, isabet ederse hasarına ${zar()} eklenir.`, benDahil: false }, sec => {
      if (!s.k24 && !ekoIzin(c, 'b', M.kisa)) return; if (!harca()) return; if (!s.k24) ekoHarca(c, 'b', M.kisa); if (E.sk > 0) E.sk--; else if (E.e < (E.eMax || 1)) { E.e++; E.sk = ekoEkSaldiri(s, c.ch) - 1; }
      s1Gon({ t: 'etkiVer', tur: 's1', ne: 'tepki', hedef: sec.slice(0, 1), kim: H, zar: zar(), ad: M.kisa }); bitti(`⚔ ${M.kisa} → ${sec[0]}`, `tepkisiyle saldırır; isabet ederse +${zar()}`);
    });
  }
  if (id === 'rally') {
    const ek = s.k24 ? Math.floor(TP_SV(s, 'fighter') / 2) : s.mod.CHA || 0, B = OZ._ekoBekle; return tpKisiSec({ baslik: '⚔ Toparla kime?', aciklama: `Bonus eylem · seni görebilen ya da duyabilen bir müttefik: ${zar()}${isaret(ek)} geçici CP.`, benDahil: false }, sec => { if (!harca()) return; OZ._ekoBekle = B; const z = ozIfade(zar()), n = Math.max(1, z.toplam + ek); s1Gecici(c, sec[0], n, M.kisa); bitti(`⚔ Toparla → ${sec[0]}: ${n} geçici CP`, `${z.detay} ${isaret(ek)}`); });
  }
  const krit = M && (M.tur === 'kurtarma' || M.tur === 'hasar') && son && son.kritik, g0 = OZ.gecmis[0]; OZ._mvKrit = !!krit; try { _my.apply(this, A); } finally { OZ._mvKrit = false; } if (OZ.gecmis[0] === g0) { if (bedava && kal < 1) ykHarca(c, R0); return undefined; } iade();
  const H = hedef.length ? hedef : (son && son.vur) || []; if (id === 'distracting' && H.length) yanVer(c, H.slice(0, 1), 'Dikkati Dağıldı');
  if (id === 'maneuvering') yanDugme(OZ.gecmis[0], [{ yazi: '👣 Müttefike söyle', not: 'Hızının yarısı kadar, hedeften fırsat saldırısı almadan hareket', is: c2 => { tpKisiSec({ baslik: '👣 Kim hareket etsin?', aciklama: 'Tepkisiyle hızının yarısı kadar; hedeften fırsat saldırısı almaz.', benDahil: false }, sec => s1Gunluk(`👣 Yönlendirme → ${sec[0]}`, '✓', `tepkisiyle hızının yarısı kadar gider; ${H[0] || 'hedef'} ona fırsat saldırısı yapamaz`)); return true; } }]);
  return undefined;
}; }

/* ======================= yoldaşın eylem ekonomisi (hayvan ustası) ======================= */
if (!KR_DM && typeof yjAt === 'function') { const _ya = yjAt; yjAt = function (h, a) {
  const c = tpBaglam(), tur = h && h.kayit && h.kayit.tur; if (!c || tur !== 'yoldas') return _ya.apply(this, arguments); const s = hesapla(c.ch), E = ekoAl(c), g0 = OZ.gecmis[0], b = TP_SV(s, 'ranger') >= 11 ? 2 : 1; let nasil = '';
  if (ekoZorunlu() && !(E.s1Yoldas > 0)) { if (s.k24 && E.b > 0 && E.sk > 0 && ekoSiram(c)) nasil = 'sk'; else { const t = s.k24 ? 'b' : 'e'; if (!ekoIzin(c, t, 'yoldaşa saldır emri')) return undefined; nasil = t; } }
  _ya.apply(this, arguments); const g = OZ.gecmis[0]; if (g === g0) return undefined;
  if (ekoZorunlu()) { if (E.s1Yoldas > 0) E.s1Yoldas--; else { if (nasil === 'sk') E.sk--; else { if (nasil) ekoHarca(c, nasil, 'yoldaşa emir'); if (nasil === 'e' && TP_SV(s, 'ranger') >= 5) E.sk = Math.max(E.sk || 0, 1); } E.s1Yoldas = b - 1; } }
  const H = (g.hedef || []).slice(); if (s.k24 && b === 2 && (c.ch.oyun || {}).kons === "Hunter's Mark" && H.includes((c.ch.oyun || {}).s1Isaret) && yanTurVar(c, 's1hayvani')) yanDugme(g, [{ yazi: '🐾 Hayvani Hiddet: +işaret hasarı', not: 'Turda bir kez, isabet ederse', is: c2 => { if (!yanTurHak(c2, 's1hayvani')) return true; const z = ozIfade(TP_SV(s, 'ranger') >= 20 ? '1d10' : '1d6'); ozEkle({ ad: `🐾 Hayvani Hiddet → ${H.join(', ')}`, toplam: z.toplam, hasar: z.toplam, hedef: H, kaynak: g.gid, gid: 's1' + Date.now().toString(36), detay: esc(`${z.detay} güç`) }); return true; } }]);
  c.kaydet(); ozPanel(); return undefined;
}; }

/* Koruma stili (5.5): müttefike saldırılar sıradaki turuna dek dezavantajlı */
yanTanim('Kalkanla korunuyor', { bit: 'bas', yazi: e => `${e.kimden || 'koruyan'} 5 ft yakınındayken ona saldırılar dezavantajlı` });
if (KR_DM) {
  { const _dc = tpDmCevap; tpDmCevap = function (b, m) { const M = m && m.secim === 'koruma' && SURUM24.k24 ? TP.muttefik[m.id] : null, P = M && TP.bekleyen[M.asil], k = P && kBul(P.kid), y = esDmKarakter(b.esId), r = _dc.apply(this, arguments); if (k && y) yanKur({ k, ad: k.ch.ad }, 'Kalkanla korunuyor', { kim: y.ch.ad, esId: b.esId }); return r; }; }
  { const _sd = saldiriDurumModu; saldiriDurumModu = function (a, b, yakin, ie, hedefAd) { const r = _sd.apply(this, arguments), h = ie && hedefAd ? hedefAdla(hedefAd) : null, e = h && h.k && yanL(yanO(h)).find(z => z.ad === 'Kalkanla korunuyor'); if (e) { const u = s1Uz(e.kimden, hedefAd); if (u == null || u <= 5) r.dez.push('Koruma stili'); } return r; }; }
}
