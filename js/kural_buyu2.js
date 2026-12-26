/* Kural tamamlamaları: 3-5. seviye büyüler. kural_yan.js yardımcılarını kullanır. */
'use strict';

const B2_DAGIT = 'Dispel Magic', B2_KARSI = 'Counterspell';
const b2Taban = ad => (BUYU_BUL[ad] || {}).seviye || 0;
const b2Fark = (ad, sv) => Math.max(0, (+sv || 0) - b2Taban(ad));
const b2Acik = () => typeof ES !== 'undefined' && ES.durum === 'acik' && !!ES.conn;
/* büyüyü yapan sınıfın yetenek değiştiricisi / KZ / saldırı bonusu */
const b2Mod = (s, ad) => { const b = yanBlok(s, ad) || {}; return s.mod[b.yetenek] || 0; };
const b2KZ = (c, ad) => { const s = hesapla(c.ch), b = yanBlok(s, ad) || {}; return b.dc || s.buyuDC || 10; };

/* ======================= etkilerde büyü seviyesi (sv) ======================= */
/* o an işlenen büyünün seviyesi */
let b2Baglam = null;
function b2Sv(ad) {
  let n = 0;
  if (b2Baglam && b2Baglam.ad === ad) n = +b2Baglam.sv || 0;
  if (!n && !KR_DM && OZ._yanSv && OZ._yanSv.ad === ad) n = +OZ._yanSv.sv || 0;
  if (!n && KR_DM && (ES._kurBaglam || {}).buyu === ad) n = +ES._kurBaglam.sv || 0;
  return Math.min(9, Math.max(n, b2Taban(ad)));
}
const b2Icinde = (ad, sv, f) => { const e = b2Baglam; b2Baglam = { ad, sv: +sv || 0 }; try { return f(); } finally { b2Baglam = e; } };
{ const _ek = etkiKur; etkiKur = function (ch, E) { if (E && !E.sv && BUYU_BUL[E.ad]) E.sv = b2Sv(E.ad); return _ek.apply(this, arguments); }; }
if (KR_DM) { const _ek = etkiKurH; etkiKurH = function (h, E) { if (E && !E.sv && BUYU_BUL[E.ad]) E.sv = b2Sv(E.ad); return _ek.apply(this, arguments); }; }
/* oyuncunun kurtarma isteğine seviye (ve seçim) ekle */
const B2_SECIMLI = new Set();
if (!KR_DM) {
  const _oe = ozEkle; ozEkle = function (g) {
    const K = g && g.kurtarma, Y = OZ._yanSv; if (K && K.buyu && !K.sv && Y && Y.ad === K.buyu) K.sv = Y.sv;
    if (K && B2_SECIMLI.has(K.buyu) && !K.n) K.n = KO_SECIM[K.buyu] || 1;
    return _oe.apply(this, arguments);
  };
}

/* ======================= Dispel Magic: hedefteki büyüler ======================= */
KO_DOST.push(B2_DAGIT);
const b2DagitZar = (ad, sv, yuva, bonus) => {
  if (sv <= yuva) return { ok: true, y: `${ad} (${sv}. sv) bitti` };
  const z = ozZar(20), t = z + bonus; return { ok: t >= 10 + sv, y: `${ad} (${sv}. sv): d20[${z}]${isaret(bonus)} = ${t}, KZ ${10 + sv} → ${t >= 10 + sv ? 'bitti' : 'sürüyor'}` };
};
/* Karakterin üstündeki etki kayıtlarından büyü olanlar */
const b2EtkiBuyu = o => { const M = new Map(); ((o || {}).etkiler || []).forEach(e => { if (e && BUYU_BUL[e.ad]) M.set(e.ad, Math.max(M.get(e.ad) || 0, +e.sv || 0, b2Taban(e.ad))); }); if (o && o.form && o.form.buyu) M.set(o.form.buyu, Math.max(+o.form.sv || 0, b2Taban(o.form.buyu))); return M; };
const b2DagitBonus = s => { const g = s.k24 && s.altVar && s.altVar('wizard', 'abjuration') && TP_SV(s, 'wizard') >= 10; return b2Mod(s, B2_DAGIT) + (g ? s.pb : !s.k24 && s.altVar && s.altVar('wizard', 'abjuration') && TP_SV(s, 'wizard') >= 10 ? s.pb : TP_SV(s, 'bard') >= 2 ? Math.floor(s.pb / 2) : 0); };
if (!KR_DM) {
  const _bs = krBuyuSon; krBuyuSon = function (c, ad, sv, hdf) {
    if (ad !== B2_DAGIT) return _bs.apply(this, arguments);
    const s = hesapla(c.ch), bonus = b2DagitBonus(s), ben = c.ch.ad || 'Ben', yuva = Math.max(3, +sv || 3);
    const git = a => {
      const Y = {}, yz = [];
      if (a === ben) b2EtkiBuyu(c.ch.oyun).forEach((bsv, b) => { const r = b2DagitZar(b, bsv, yuva, bonus); Y[b] = r.ok; yz.push(r.y); if (!r.ok) return; etkiSil(c.ch, b); const o = c.ch.oyun; if (o.form && o.form.buyu === b) o.form = null; if (o.kons === b) krKons(c); });
      if (b2Acik()) esGonder(ES.conn, { t: 'etkiVer', tur: 'b2Dagit', sv: yuva, bonus, hedef: [a], yapildi: a === ben ? Y : null });
      hesapla(c.ch); ykBitir(c, { ad: `🧹 ${ad} → ${a}`, toplam: '🧹', sinif: 'buyu', detay: esc(`${yuva}. seviye ve altındaki büyüler biter; üstü için d20${isaret(bonus)} ile KZ 10 + büyü seviyesi${yz.length ? ' · ' + yz.join(' · ') : ''}${b2Acik() ? ' · DM\'e gitti' : a === ben ? '' : ' (oturum dışı: elle işleyin)'}`) });
    };
    if ((hdf || []).length === 1) git(hdf[0]); else tpKisiSec({ baslik: `🧹 ${ad} kime?`, aciklama: 'Üstündeki büyüler dağılır.', benDahil: true, disi: true, coklu: false }, sec => git(sec[0]));
    return true;
  };
}

if (KR_DM) {
  const yaz = (kim, ne, detay, toplam) => kayitEkle({ kim, ne, detay: detay || '', toplam: toplam ?? '✨', oyuncu: true });
  const satirIe = h => dm.ini.liste.find(z => (h.k ? z.kid === h.k.id : z === h.x));
  const dotHedef = h => (h.k ? 'k:' + h.k.id : 'm:' + h.ad);
  const adi = z => { const k = z && z.kid && kBul(z.kid); return k ? k.ch.ad : (z || {}).ad; };
  window.b2SatirIe = satirIe;

  /* --- yazılan durum, süreli hasar ve tekrar kurtarmalarına seviye */
  const damga = () => { (dm.ini.dotlar || []).forEach(d => { const b = (d.kons || {}).buyu || d.ad; if (d.sv == null && BUYU_BUL[b]) d.sv = b2Sv(b); }); dm.ini.liste.forEach(x => (x.oyTekrar || []).forEach(z => { if (z.sv == null && BUYU_BUL[z.buyu]) z.sv = b2Sv(z.buyu); })); };
  { const _bv = buyuDurumVer; buyuDurumVer = function (ie, D, b) { if (b && !b.sv && BUYU_BUL[b.buyu]) b.sv = b2Sv(b.buyu); return _bv.apply(this, arguments); }; }
  { const _kt = krTekrarEtki; krTekrarEtki = function () { const r = _kt.apply(this, arguments); if (r) damga(); return r; }; }
  { const _ot = tpOyTekrarIsle; tpOyTekrarIsle = function (P) { const r = P && P.buyu ? b2Icinde(P.buyu, P.seviye, () => _ot.apply(this, arguments)) : _ot.apply(this, arguments); damga(); return r; }; }
  { const _ev = tpDmEtkiVer; tpDmEtkiVer = function (b, m) { return m && BUYU_BUL[m.buyu] ? b2Icinde(m.buyu, Math.min(9, Math.max(0, +m.sv || 0)), () => _ev.apply(this, arguments)) : _ev.apply(this, arguments); }; }

  /* büyücü: konsantrasyonunu bitir / o büyüye konsantre mi */
  const buyucu = (esId, kim) => { const k = esId && esId !== 'dm' ? esDmKarakter(esId) : null; return k ? { k } : { x: dm.ini.liste.find(z => !z.kid && z.ad === kim) || null }; };
  const konsVar = (B, ad) => (B.k ? koOyun(B.k.ch).kons === ad : !!B.x && B.x.kons === ad);
  function konsBitir(B, ad) {
    if (!konsVar(B, ad)) return; if (B.k) { const o = koOyun(B.k.ch); o.kons = ''; B.k.kons = false; o.konsSv = 0; const g = tpBaglanti(B.k); if (g) esGonder(g.conn, { t: 'tpSonuc', id: 'b2kons', b2Kons: ad, metin: '', bitti: true }); } else { B.x.kons = ''; }
    alanListe().filter(z => z.ad === ad && (B.k ? z.sahipEsId === B.k.ch.esId : z.sahip === B.x.ad)).forEach(z => alanSil(z.id, true));
  }
  window.b2KonsBitir = (esId, kim, ad) => konsBitir(buyucu(esId, kim), ad);
  const konsSv = (esId, kim, ad) => { const B = buyucu(esId, kim); return konsVar(B, ad) ? +(B.k ? koOyun(B.k.ch).konsSv : B.x.konsSv) || 0 : 0; };

  /* hedefteki bütün büyüler: ad → { sv, kay: [[esId, kim]] } */
  function buyuler(h) {
    const M = new Map(), o = etkiSahip(h) || {}, ie = satirIe(h) || {}, ek = (ad, sv, esId, kim) => { if (!BUYU_BUL[ad]) return; const z = M.get(ad) || { sv: b2Taban(ad), kay: [] }; z.sv = Math.max(z.sv, +sv || 0, konsSv(esId, kim, ad)); z.kay.push([esId, kim]); M.set(ad, z); };
    (o.etkiler || []).forEach(e => ek(e.ad, e.sv, e.kaynakEsId, e.kimden)); if (o.form && o.form.buyu) ek(o.form.buyu, o.form.sv, o.form.esId, o.form.kim);
    if (h.x) (h.x.buyuDurum || []).forEach(z => ek(z.buyu, z.sv, z.esId, z.kim)); else (ie.oyTekrar || []).forEach(z => ek(z.buyu, z.sv, z.esId || 'dm', z.kim));
    (dm.ini.dotlar || []).forEach(d => { if (d.hedef === dotHedef(h)) ek((d.kons || {}).buyu || d.ad, d.sv, (d.kons || {}).esId, (d.kons || {}).kim); });
    alanListe().forEach(z => { if (z.takip === h.ad) ek(z.ad, 0, z.sahipEsId || 'dm', z.sahip); });
    if (h.k) Object.values(TP.cozulen || {}).forEach(C => { if (C.P.kid === h.k.id && C.durumlar.some(d => (koOyun(h.k.ch).durumlar || []).includes(d))) ek(C.P.buyu, C.P.seviye, 'dm', C.P.kim); });
    return M;
  }
  /* büyünün o hedefteki her izini kaldır */
  function kaldir(h, ad) {
    const o = etkiSahip(h); krDurumBitir(h, ad);
    if (o.etkiler) o.etkiler = o.etkiler.filter(e => e.ad !== ad); if (o.form && o.form.buyu === ad) { if (h.x && window.b2FormGeri) b2FormGeri(h.x); o.form = null; }
    dm.ini.dotlar = (dm.ini.dotlar || []).filter(d => { if (d.hedef !== dotHedef(h) || ((d.kons || {}).buyu || d.ad) !== ad) return true; if (d.durum) hedefDurum(h, d.durum, false); return false; });
    if (h.k) { Object.values(TP.cozulen || {}).forEach(C => { if (C.P.kid === h.k.id && C.P.buyu === ad) C.durumlar.splice(0).forEach(d => hedefDurum(h, d, false)); }); hesaplaK(h.k); } else etkiYaratikIsle(h.x);
  }
  window.b2BuyuKaldir = kaldir;
  const herkes = () => dm.ini.liste.map(z => { const k = z.kid && kBul(z.kid); return k ? { k, ad: k.ch.ad } : { x: z, ad: z.ad }; }).concat(dm.karakterler.filter(k => !dm.ini.liste.some(z => z.kid === k.id)).map(k => ({ k, ad: k.ch.ad })));
  window.b2Herkes = herkes;
  window.b2Dagit = function (h, yuva, bonus, kim, hazir) {
    const L = buyuler(h), yz = []; ES.cizBekle = true; Object.keys(hazir || {}).forEach(ad => { if (BUYU_BUL[ad] && !L.has(ad)) L.set(ad, { sv: b2Taban(ad), kay: [] }); });
    L.forEach((v, ad) => {
      const on = hazir && Object.prototype.hasOwnProperty.call(hazir, ad), r = on ? { ok: hazir[ad] === true, y: `${ad}: ${hazir[ad] === true ? 'bitti' : 'sürüyor'}` } : b2DagitZar(ad, v.sv, yuva, bonus); yz.push(r.y); if (!r.ok) return;
      kaldir(h, ad); v.kay.forEach(([e, k]) => { if (!herkes().some(t => buyuler(t).has(ad))) konsBitir(buyucu(e, k), ad); });
    });
    yaz(kim, `🧹 ${B2_DAGIT} → ${h.ad}${L.size ? '' : ': üstünde büyü yok'}`, yz.join(' · '), '🧹');
  };
  { const _ev = tpDmEtkiVer; tpDmEtkiVer = function (b, m) {
    if (m.tur !== 'b2Dagit') return _ev.apply(this, arguments); const k = esDmKarakter(b.esId), h = hedefAdla(String((m.hedef || [])[0] || '')); if (!k || !h) return undefined;
    const hz = m.yapildi && typeof m.yapildi === 'object' && h.k === k ? Object.fromEntries(Object.entries(m.yapildi).slice(0, 30)) : null; return b2Dagit(h, Math.min(9, Math.max(3, +m.sv || 3)), Math.min(20, Math.max(-5, Math.floor(+m.bonus) || 0)), k.ch.ad || 'Oyuncu', hz);
  }; }
  /* yaratığın büyü yeteneği: en yüksek zihinsel puan */
  const zihinMod = x => { const y = x && x.yad && yaratikBul(x.yad); return y ? Math.max(...[3, 4, 5].map(i => Math.floor(((+y.puan[i] || 10) - 10) / 2))) : 3; };

  /* ======================= Counterspell: büyünün tamamı iptal ======================= */
  /* o an yapılan büyünün izi: verdiği hasar, durum, etki ve alan */
  let Y = null; const YAPIM = new Map();
  const yeniYapim = v => { const z = Object.assign({ id: tpId(), hasar: [], hedef: [], alan0: new Set(alanListe().map(a => a.id)), zaman: Date.now() }, v); YAPIM.set(z.id, z); YAPIM.forEach((q, i) => { if (Date.now() - q.zaman > 900000) YAPIM.delete(i); }); return z; };
  { const _hv = hasarVer; hasarVer = function (h, mk, b) { const r = _hv.apply(this, arguments), z = Y; if (z && r && r.mk > 0) z.hasar.push([h.ad, r.mk]); return r; }; }
  { const _tt = tpTehdit; tpTehdit = function (h, v) {
    const once = new Set(Object.keys(TP.bekleyen)), r = _tt.apply(this, arguments); if (r && Y) Object.keys(TP.bekleyen).forEach(i => { if (!once.has(i)) { TP.bekleyen[i].b2Y = Y.id; Y.kart = (Y.kart || new Set()).add(h.ad); } }); return r;
  }; }
  function iptal(z, kim) {
    if (z.bitti) return; z.bitti = true; const yz = [];
    Object.keys(TP.bekleyen).forEach(i => { const P = TP.bekleyen[i]; if (P.b2Y !== z.id) return; delete TP.bekleyen[i]; if (P.satir) { P.satir.ne = String(P.satir.ne).replace(/⏳.*$/, `🚫 ${B2_KARSI} ile engellendi`); if (P.hid) P.satir.uyg = Object.assign(P.satir.uyg || {}, { [P.hedefAd]: 0 }); } const k = kBul(P.kid), g = k && tpBaglanti(k); if (g) tpSonuc(g, i, `🚫 ${z.ad} engellendi (${kim}).`); });
    Object.keys(TP.cozulen || {}).forEach(i => { const C = TP.cozulen[i]; if (C.P.b2Y !== z.id) return; const k = kBul(C.P.kid); if (!k) return; const h = { k, ad: k.ch.ad }; if (C.mk) { hedefGeri(h, C.mk); yz.push(`${h.ad} +${C.mk} CP`); } C.durumlar.forEach(d => hedefDurum(h, d, false)); kaldir(h, z.ad); delete TP.cozulen[i]; });
    z.hasar.forEach(([a, n]) => { const h = hedefAdla(a); if (h) { hedefGeri(h, n); yz.push(`${a} +${n} CP`); } });
    herkes().forEach(h => { const o = etkiSahip(h), B = z.x ? ['dm', z.x.ad] : [z.esId, z.kim], var_ = (o.etkiler || []).some(e => e.ad === z.ad && e.kimden === B[1] && !(z.once || []).includes(e.id)) || (h.x && (h.x.buyuDurum || []).some(e => e.buyu === z.ad && e.kim === B[1])); if (var_) kaldir(h, z.ad); });
    alanListe().filter(a => !z.alan0.has(a.id) && a.ad === z.ad).forEach(a => alanSil(a.id, true)); if (z.x && z.x.kons === z.ad) { z.x.kons = ''; z.x.konsSv = 0; } if (!z.x) konsBitir(buyucu(z.esId, z.kim), z.ad);
    dm.ini.dotlar = (dm.ini.dotlar || []).filter(d => !(((d.kons || {}).buyu || d.ad) === z.ad && (d.kons || {}).kim === (z.x ? z.x.ad : z.kim)));
    if (SURUM24.k24 && z.x && z.x.buyuYuva && z.x.buyuYuva[z.sv] > 0 && z.yuva) { z.x.buyuYuva[z.sv]--; yz.push('yuvası harcanmadı'); }
    yaz(kim, `🚫 ${z.ad} tümüyle iptal`, yz.join(' · ') || 'hiç kimseye etki etmedi', '🚫'); ES.cizBekle = true;
  }
  window.b2Iptal = iptal; window.b2Yapimlar = YAPIM;
  /* hedef olmayan ama engelleyebilecek oyunculara kart */
  function karsiKart(z) {
    if (!z.x || z.ad === B2_KARSI) return;
    dm.karakterler.forEach(k => {
      const g = tpBaglanti(k); if (!g || (z.kart && z.kart.has(k.ch.ad)) || krEtkisiz(kDurum(k).durumlar)) return; const s = hesaplaK(k); if (!tpBuyuBlok(s, B2_KARSI) || !tpBosYuvalar({ ch: k.ch }, s, 3).length) return;
      const ft = dmUzaklik(z.x.ad, k.ch.ad); if (ft != null && ft > 60) return; const id = tpId();
      TP.bekleyen[id] = { kid: k.id, esId: k.ch.esId, hedefAd: k.ch.ad, tur: 'tehdit', etki: 'karsi', kim: z.x.ad, buyu: z.ad, seviye: z.sv, hasar: 0, durumlar: [], b2Y: z.id };
      esGonder(g.conn, { t: 'tpTehdit', id, kim: z.x.ad, ne: z.ad, buyu: z.ad, seviye: z.sv, etki: 'karsi', yet: '', kz: 0, hasar: 0, hasarDetay: '', tip: '', yari: false, durumlar: [], tekrarD: [], atak: null });
    });
  }
  { const _db = tpDmBuyu; tpDmBuyu = function () {
    const x = dm.ini.liste[dm.ini.sira], B = dm.ini.spB || {}, ad = String(B.ad || '').trim(), sv = Math.max(b2Taban(ad), +B.sv || 0);
    if (ad === B2_DAGIT) {
      if (!krYapabilir(x)) return undefined; const hv = (document.getElementById('sp-hedef') || {}).value || '', h = hedefCoz(hv); dm.ini.sonHedef = hv; if (!h) { alert('Önce hedef seçin.'); return undefined; }
      const kim = x ? adi(x) : 'DM'; if (x && !x.kid) etkiSaldirdi(x, true); const z = Y = yeniYapim({ ad, sv, x: x && !x.kid ? x : null, kim }), not = tpYaratikYuvaHarca(x, ad, sv); Y = null; if (not) yaz(kim, `✨ ${ad}`, not);
      const bonus = x && x.kid ? b2DagitBonus(hesaplaK(kBul(x.kid))) : zihinMod(x); b2Dagit(h, sv, bonus, kim); z.bitti = true; ciz(); dmKaydet(); return undefined;
    }
    if (!BUYU_BUL[ad] || Y) return _db.apply(this, arguments);
    const y0 = x && x.buyuYuva ? +x.buyuYuva[sv] || 0 : 0, n0 = dm.kayit[0], z = Y = yeniYapim({ ad, sv, x: x && !x.kid ? x : null, kim: x ? adi(x) : 'DM', once: herkes().flatMap(h => ((etkiSahip(h) || {}).etkiler || []).filter(e => e.ad === ad).map(e => e.id)) });
    let r; try { r = b2Icinde(ad, sv, () => _db.apply(this, arguments)); } finally { Y = null; }
    if (dm.kayit[0] === n0) { YAPIM.delete(z.id); return r; }
    if (z.x) { z.yuva = (z.x.buyuYuva ? +z.x.buyuYuva[sv] || 0 : 0) > y0; if (z.x.kons === ad) z.x.konsSv = sv; } damga(); karsiKart(z); return r;
  }; }
  { const _dc = tpDmCevap; tpDmCevap = function (b, m) {
    const P = TP.bekleyen[m && m.id]; if (!P || P.esId !== b.esId) return _dc.apply(this, arguments);
    if (P.etki === 'karsi' && m.secim !== 'karsi') { delete TP.bekleyen[m.id]; return undefined; }
    const elle = P.satir && P.satir.uyg && P.satir.uyg[P.hedefAd] != null, z = YAPIM.get(P.b2Y);
    if (m.secim === 'karsi' && z && z.bitti) { delete TP.bekleyen[m.id]; tpSonuc(b, m.id, 'Büyü zaten engellendi.'); return undefined; }
    const eski = Y; if (m.secim === 'devam' && z) Y = z;
    let r; try { r = b2Icinde(P.buyu, P.seviye, () => _dc.apply(this, arguments)); } finally { Y = eski; }
    if (m.secim === 'karsi' && !elle && z && !TP.bekleyen[m.id]) iptal(z, (kBul(P.kid) || { ch: {} }).ch.ad || 'Oyuncu');
    return r;
  }; }

  /* --- yaratık oyuncunun büyüsünü engeller: sonuç gelince DM'e düğme */
  const bilen = (kimAd) => dm.ini.liste.filter(x => { if (x.kid || !(x.hp > 0) || x.b2Tepki === `${dm.ini.tur}` || krEtkisiz(x.durumlar)) return false; const y = x.yad && yaratikBul(x.yad); if (!y || !tpYaratikBuyuListe(y).includes(B2_KARSI)) return false; const ft = dmUzaklik(x.ad, kimAd); return ft == null || ft <= 60; });
  const yuvaBul = x => { const Bi = tpYaratikBuyuBilgi(yaratikBul(x.yad)).yuva || {}; const L = Object.keys(Bi).map(Number).filter(l => l >= 3 && Bi[l] - ((x.buyuYuva || {})[l] || 0) > 0).sort((a, b) => a - b); return L.length ? L[0] : Object.keys(Bi).length ? 0 : 3; };
  function karsiSor(z) {
    const L = bilen(z.kim).filter(yuvaBul); if (!L.length) return; document.getElementById('b2-karsi')?.remove(); const el = document.createElement('div'); el.id = 'b2-karsi'; el.className = 'tp-kart tehdit'; el.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:60;max-width:320px';
    el.innerHTML = `<div class="tp-ust">✨ <b>${esc(z.kim)}</b> ${esc(z.ad)} (${z.sv}. sv) yaptı</div><div class="tp-secenek">${L.map(x => `<button type="button" class="dugme kucuk" data-b2-karsi="${esc(x.ad)}">🚫 ${esc(x.ad)}: ${B2_KARSI} (tepki, ${yuvaBul(x)}. sv)</button>`).join('')}<button type="button" class="dugme kucuk" data-b2-karsi="">Geç</button></div>`;
    el.addEventListener('click', e => { const t = e.target.closest('[data-b2-karsi]'); if (!t) return; el.remove(); const x = dm.ini.liste.find(q => !q.kid && q.ad === t.dataset.b2Karsi); if (x) yaratikKarsi(x, z); }); document.body.appendChild(el); setTimeout(() => el.remove(), 25000);
  }
  function yaratikKarsi(x, z) {
    const yv = yuvaBul(x); if (!yv || z.bitti) return; tpYaratikYuvaHarca(x, B2_KARSI, yv); x.b2Tepki = `${dm.ini.tur}`; let ok, detay; const k = kBul(z.kid);
    if (SURUM24.k24) { const y = yaratikBul(x.yad), oz = (y.ozellikler || []).map(o => o.join(' ')).join(' '), kz = +((/KZ\s*(\d+)/.exec(oz) || [])[1]) || 13, r = krDmKurtarma(k, 'CON', kz, { buyu: B2_KARSI, durumlar: [] }); ok = !r.basari; detay = `${z.kim} DAY kurtarması ${r.detay} = ${r.toplam} (KZ ${kz})${ok ? ' · büyücünün yuvası harcanmaz: sayfasında geri alsın' : ''}`; }
    else if (yv >= z.sv) { ok = true; detay = 'yuva seviyesi yeterli'; } else { const a = ozZar(20), b = zihinMod(x); ok = a + b >= 10 + z.sv; detay = `d20[${a}]${isaret(b)} = ${a + b}, KZ ${10 + z.sv}`; }
    yaz(x.ad, `✨ ${B2_KARSI} (${yv}. sv) → ${z.ad}: ${ok ? 'büyü engellendi' : 'başarısız'}`, detay, ok ? '🚫' : '✗'); if (ok) iptal(z, x.ad); ciz(); dmKaydet();
  }
  window.b2YaratikKarsi = yaratikKarsi;
  { const _dm = esDmMesaj; esDmMesaj = function (conn, m) {
    if (!m || (m.t !== 'zar' && m.t !== 'etkiVer') || Y) return _dm.apply(this, arguments); let b = null; ES.baglantilar.forEach(q => { if (q.conn === conn) b = q; }); const k = b && b.esId && esDmKarakter(b.esId); if (!k) return _dm.apply(this, arguments);
    const ad = m.t === 'etkiVer' ? m.buyu : (m.kurtarma || {}).buyu || (typeof tpBuyuAdBul === 'function' ? tpBuyuAdBul(String(m.ad || '')) : ''); if (!BUYU_BUL[ad] || !bilen(k.ch.ad).length) return _dm.apply(this, arguments);
    let z = null; YAPIM.forEach(q => { if (q.kid === k.id && q.ad === ad && Date.now() - q.zaman < 20000 && !q.bitti) z = q; }); const yeni = !z; if (yeni) z = yeniYapim({ ad, sv: Math.max(b2Taban(ad), Math.min(9, +(m.kurtarma || {}).sv || +m.sv || 0)), kid: k.id, esId: b.esId, kim: k.ch.ad });
    Y = z; let r; try { r = _dm.apply(this, arguments); } finally { Y = null; } if (yeni) karsiSor(z); return r;
  }; }
}
if (!KR_DM) {
  { const _ts = tpSecenekler; tpSecenekler = function (k) { const L = _ts.apply(this, arguments); if (k && k.v && k.v.etki === 'karsi' && !k.bitti && !k.gonderildi) L.push(['devam', 'Engelleme']); return L; }; }
  { const _om = tpOyMesaj; tpOyMesaj = function (m) { if (m && m.t === 'tpSonuc' && m.b2Kons) { const c = tpBaglam(); if (c && koOyun(c.ch).kons === m.b2Kons) { krKons(c); ozEkle({ ad: `⏱ ${m.b2Kons} bitti`, toplam: '⏱', sinif: 'buyu', detay: 'büyü dağıtıldı ya da engellendi' }); c.kaydet(); c.yenile(); } return undefined; } return _om.apply(this, arguments); }; }
}

/* ======================= küçük seçim penceresi ======================= */
/* L: [[değer, yazı, not]]; vazgeçince cb çağrılmaz */
function b2Sec(baslik, aciklama, L, cb) {
  document.getElementById('tp-kisi')?.remove(); const el = document.createElement('div'); el.id = 'tp-kisi';
  el.innerHTML = `<div class="tp-kisi-kutu" role="dialog" aria-label="${esc(baslik)}"><h4>${esc(baslik)}</h4>${aciklama ? `<p class="tp-kisi-not">${esc(aciklama)}</p>` : ''}<div class="tp-kisi-liste" style="max-height:55vh;overflow:auto">${L.map((x, i) => `<button type="button" class="dugme kucuk tp-kisi-sec" data-b2-sec="${i}">${esc(x[1])}${x[2] ? ` <small>${esc(x[2])}</small>` : ''}</button>`).join('') || '<p class="tp-kisi-not">Uygun seçenek yok.</p>'}</div><div class="tp-kisi-alt"><button type="button" class="dugme kucuk" data-b2-sec="">İptal</button></div></div>`;
  el.addEventListener('click', e => { const b = e.target.closest('[data-b2-sec]'); if (!b) return; e.stopPropagation(); el.remove(); if (b.dataset.b2Sec !== '') cb(L[+b.dataset.b2Sec][0]); }); document.body.appendChild(el);
}
const b2YaratikBul = ad => (KR_DM ? yaratikBul(ad) : YARATIK_BUL[ad]);
const b2YaratikNot = y => `KD ${y.kd} · CP ${y.hp} · ZS ${y.zs} · ${y.hiz}`;

/* ======================= Polymorph ======================= */
const B2_BICIM = 'Polymorph';
yanTanim(B2_BICIM, { yazi: e => `${e.yad || 'hayvan'} biçiminde: büyü yapamaz, biçimin CP'si bitince döner` });
KR_TEKRAR[B2_BICIM] = { etki: true };
{ const _bd = krBuyuDuzelt; krBuyuDuzelt = function (ad) { const r = _bd.apply(this, arguments); return ad === B2_BICIM ? Object.assign(r, { yet: 'WIS', zar: '', durumlar: [], tekrar: false, yari: false }) : r; }; }
const b2Hayvanlar = kd => (KR_DM ? (dm.ozelYaratiklar || []).concat(YARATIKLAR) : YARATIKLAR).filter(y => yaratikHayvan(y) && kdSayi(y.kd) <= kd).sort((a, b) => kdSayi(b.kd) - kdSayi(a.kd) || a.ad.localeCompare(b.ad, 'tr'));
const b2BicimSec = (kime, kd, cb) => b2Sec(`🐾 ${B2_BICIM}: ${kime}`, `Hangi hayvana dönüşsün?${kd < 99 ? ` En çok KD ${kd}.` : ' KD, hedefin KD\'sini (oyuncuysa seviyesini) geçemez.'}`, b2Hayvanlar(kd).map(y => [y.ad, y.ad, b2YaratikNot(y)]), cb);
const b2Form = (y, v) => Object.assign({ ad: y.ad, yad: y.ad, hp: y.hp, max: y.hp, buyu: B2_BICIM, tam: true }, SURUM24.k24 ? { k24: true } : null, v);
/* Biçim ile etki kaydı birbirini izler: biri bitince öteki de biter */
function b2BicimDenetle(o) {
  const f = o && o.form && o.form.buyu === B2_BICIM ? o.form : null, e = o && koE(o, B2_BICIM);
  if (f && (!e || !(f.hp > 0))) { o.form = null; if (e) o.etkiler = o.etkiler.filter(z => z !== e); return f; }
  if (e && !f) o.etkiler = o.etkiler.filter(z => z !== e); return e && !f ? { esId: e.kaynakEsId, kim: e.kimden } : null;
}
{ const _h = hesapla; hesapla = function (ch) { const o = ch && ch.oyun; if (o && (o.form || {}).buyu !== undefined || (o && koE(o, B2_BICIM))) { const f = b2BicimDenetle(o); if (f) { if (KR_DM && window.b2KonsBitir) b2KonsBitir(f.esId, f.kim, B2_BICIM); else if (!KR_DM && o.kons === B2_BICIM && (f.esId === 'ben' || f.esId === ch.esId)) o.kons = ''; } } return _h.apply(this, arguments); }; }
{ const _be = krBuyuEngel; krBuyuEngel = function (c) { const r = _be.apply(this, arguments); return r || ((koOyun(c.ch).form || {}).buyu === B2_BICIM ? 'Hayvan biçimindeyken büyü yapamazsın.' : r); }; }
if (!KR_DM) {
  const biciminYaz = (c, yad, sv) => { const o = c.ch.oyun = c.ch.oyun || {}, y = YARATIK_BUL[yad], ben = c.ch.ad || 'Ben'; o.form = b2Form(y, { esId: c.ch.esId || 'ben', kim: ben, sv }); etkiKur(c.ch, { id: tpId(), etki: true, ad: B2_BICIM, yad, n: 0, zar: '', turler: [], tek: false, kons: true, kimden: ben, kaynakEsId: c.ch.esId || 'ben', sv }); hesapla(c.ch); };
  { const _bs = krBuyuSon; krBuyuSon = function (c, ad, sv, hdf) {
    if (ad !== B2_BICIM) return _bs.apply(this, arguments); const ben = c.ch.ad || 'Ben', s = hesapla(c.ch), kz = b2KZ(c, ad);
    const git = a => {
      const dost = a === ben || tpOturumdaMi(a) || !((ES.ini || {}).liste || []).some(x => x.ad === a && !x.oyuncu), kd = dost ? a === ben ? s.toplamSeviye : 20 : 99;
      b2BicimSec(a, kd, yad => {
        const c2 = tpBaglam() || c, y = YARATIK_BUL[yad]; if (a === ben) biciminYaz(c2, yad, sv); else if (b2Acik()) esGonder(ES.conn, { t: 'etkiVer', tur: 'b2Bicim', yad, sv, hedef: [a], istekli: dost });
        if (dost) ykBitir(c2, { ad: `🐾 ${ad} → ${a}: ${yad}`, toplam: '🐾', sinif: 'buyu', detay: esc(`${b2YaratikNot(y)} · ${s.k24 ? `${y.hp} geçici CP; bitince büyü biter` : 'CP\'si 0 olunca döner, artan hasar kendi CP\'sine geçer'}`) });
        else krGiris(c2, { ad: `🐾 ${ad} (${yad})`, hdf: [a], yet: 'WIS', kz, buyu: ad, kons: true, sv, not: `başaramayan ${yad} olur · ${b2YaratikNot(y)} · şekil değiştirenlere etkisiz` });
      });
    };
    if ((hdf || []).length === 1) git(hdf[0]); else tpKisiSec({ baslik: `🐾 ${ad} kime?`, aciklama: 'İsteksiz hedef BİL kurtarması atar.', benDahil: true, disi: true, coklu: false }, sec => git(sec[0])); return true;
  }; }
  /* genel kurtarma kaydı çıkmasın: istek yukarıda, hedef ve biçim seçilince gider */
  { const _oe = ozEkle; ozEkle = function (g) { if (g && g.kurtarma && g.kurtarma.buyu === B2_BICIM && /^⚡/.test(g.ad || '')) g.kurtarma = null; if (g && String(g.ad || '').startsWith('⚡ ' + B2_BICIM)) g.detay = String(g.detay || '').replace(/<br>[^]*$/, ''); return _oe.apply(this, arguments); }; }
  /* biçimin saldırı düğmeleri */
  { const _ep = ozEkPanelHTML; ozEkPanelHTML = function (c) {
    const h = _ep.apply(this, arguments), o = koOyun(c.ch), s = o.form && o.form.buyu ? hesapla(c.ch) : null; if (!s || !s.form) return h; const f = o.form, y = s.form.y;
    return h + `<div class="zp-suren"><span class="zp-yk-grup">🐾 ${esc(f.ad)} (${B2_BICIM}) · CP ${f.hp}/${f.max} · ZS ${s.form.zs} · ${esc(y.hiz)}</span>${TP_SV(s, 'druid') >= 2 ? '' : (y.eylemler || []).filter(a => a[2] != null).map(a => `<button type="button" class="zp-chip" data-r="${a[2]}" data-r-ad="🐾 ${esc(f.ad)}: ${esc(a[0])}" data-r-hasar="${esc(a[3] || '')}" data-r-tur="saldiri" data-r-sald="${/^Menzilli/i.test(a[1]) ? 'ranged' : 'melee'}" title="${esc(a[1])}">🐾 ${esc(a[0])} ${isaret(a[2])} · ${esc(a[3] || '')}</button>`).join('')}</div>`;
  }; }
}
if (KR_DM) {
  const yaz = (kim, ne, detay, toplam) => kayitEkle({ kim, ne, detay: detay || '', toplam: toplam ?? '🐾', oyuncu: true });
  const SEC = {}; // büyücü → seçtiği biçim
  /* yaratık: özellikleri biçimden gelir, asıl CP'si altta kalır */
  window.b2FormGeri = x => { if (x.asil) { x.yad = x.asil.yad; x.zs = x.asil.zs; delete x.asil; } x.form = null; };
  const sinir = h => (h.k ? hesaplaK(h.k).toplamSeviye : h.x.yad && yaratikBul((h.x.asil || h.x).yad) ? kdSayi(yaratikBul((h.x.asil || h.x).yad).kd) : 99);
  const sekilci = h => { const y = h.x && h.x.yad && yaratikBul(h.x.yad); return !!y && /şekil değiştir/i.test(y.tur + ' ' + (y.ozellikler || []).map(o => o[0]).join(' ')); };
  window.b2BicimVer = function (h, yad, esId, kim, sv) {
    const y = yaratikBul(yad); if (!y || !yaratikHayvan(y)) return false; if (sekilci(h)) { yaz(h.ad, `🛡 ${B2_BICIM}: şekil değiştirene etkisiz`); return false; }
    if (kdSayi(y.kd) > sinir(h)) { yaz(h.ad, `✗ ${B2_BICIM}: ${yad} olamaz`, `biçimin KD'si (${y.kd}) hedefinkinden (${sinir(h)}) yüksek; başka biçim seçin`, '✗'); return false; }
    const o = etkiSahip(h); if (h.x && h.x.asil) b2FormGeri(h.x); if (h.x) { h.x.asil = { yad: h.x.yad, zs: h.x.zs }; h.x.yad = y.ad; h.x.zs = y.zs; } o.form = b2Form(y, { esId, kim, sv });
    krEtkiVer(h, B2_BICIM, esId, kim, { yad: y.ad, sv }, true); if (h.k) hesaplaK(h.k); yaz(h.ad, `🐾 ${y.ad} oldu (${B2_BICIM})`, b2YaratikNot(y)); ES.cizBekle = true; return true;
  };
  { const _kt = krTekrarEtki; krTekrarEtki = function (h, ad, kz, esId, kim, sv) { if (ad !== B2_BICIM) return _kt.apply(this, arguments); const yad = SEC[esId === 'dm' ? 'dm' : esId]; return !!yad && b2BicimVer(h, yad, esId, kim, +sv || b2Sv(ad)); }; }
  { const _ev = tpDmEtkiVer; tpDmEtkiVer = function (b, m) {
    if (m.tur !== 'b2Bicim') return _ev.apply(this, arguments); const k = esDmKarakter(b.esId), h = hedefAdla(String((m.hedef || [])[0] || '')), y = yaratikBul(String(m.yad || '')); if (!k || !h || !y) return undefined;
    SEC[b.esId] = y.ad; if (m.istekli) { const once = dm.kayit[0]; if (!b2BicimVer(h, y.ad, b.esId, k.ch.ad, Math.min(9, +m.sv || 4)) && dm.kayit[0] !== once) esGonder(b.conn, { t: 'zar', x: esKayitSatir(dm.kayit[0]) }); } return undefined;
  }; }
  { const _db = tpDmBuyu; tpDmBuyu = function () {
    const B = dm.ini.spB || {}; if (String(B.ad || '').trim() !== B2_BICIM || SEC._hazir) return _db.apply(this, arguments); const hv = (document.getElementById('sp-hedef') || {}).value || '', h = hedefCoz(hv); if (!h) { alert('Önce hedef seçin.'); return undefined; }
    const x = dm.ini.liste[dm.ini.sira]; b2BicimSec(h.ad, sinir(h), yad => {
      SEC.dm = yad; const s0 = document.getElementById('sp-hedef'); if (s0) s0.value = hv;
      if (x && confirm(`${h.ad} dönüşmek istiyor mu?\n\nTamam: istekli. İptal: BİL kurtarması atar.`)) { const sv = Math.max(4, +B.sv || 4); if (!krYapabilir(x)) return; etkiSaldirdi(x, true); yaz(x.kid ? kBul(x.kid).ch.ad : x.ad, `✨ ${B2_BICIM} → ${h.ad}`, tpYaratikYuvaHarca(x, B2_BICIM, sv) || ''); if (!x.kid) { x.kons = B2_BICIM; x.konsSv = sv; } b2BicimVer(h, yad, x.kid ? kBul(x.kid).ch.esId : 'dm', x.kid ? kBul(x.kid).ch.ad : x.ad, sv); }
      else { SEC._hazir = 1; try { tpDmBuyu(); } finally { delete SEC._hazir; } } ciz(); dmKaydet();
    }); return undefined;
  }; }
  /* yaratık biçimdeyken hasar önce biçime gider */
  { const _hh = hedefHasar; hedefHasar = function (h, n) {
    const f = h && h.x && h.x.form && h.x.form.buyu === B2_BICIM ? h.x.form : null; if (!f || !(n > 0)) return _hh.apply(this, arguments);
    const em = Math.min(f.hp, n); f.hp -= em; f.son = em; if (f.hp <= 0) { b2FormGeri(h.x); h.x.etkiler = koL(h.x).length ? h.x.etkiler.filter(e => e.ad !== B2_BICIM) : h.x.etkiler; yaz(h.ad, `🐾 ${f.ad} biçimi bozuldu`, n > em ? `${n - em} hasar kendi CP'sine geçti` : ''); b2KonsBitir(f.esId, f.kim, B2_BICIM); }
    else yaz(h.ad, `🐾 ${f.ad} biçimi ${em} hasar emdi`, `biçim CP ${f.hp}/${f.max}`); return n > em ? _hh.call(this, h, n - em) : h.x.hp;
  }; }
  { const _hg = hedefGeri; hedefGeri = function (h, n) { const f = h && h.x && h.x.form; if (f && f.son > 0 && n > 0) { const g = Math.min(f.son, n, f.max - f.hp); f.hp += g; f.son = 0; if (n - g <= 0) return undefined; return _hg.call(this, h, n - g); } return _hg.apply(this, arguments); }; }
  { const _yi = etkiYaratikIsle; etkiYaratikIsle = function (x) { if (x && x.form && x.form.buyu === B2_BICIM && !koE(x, B2_BICIM)) { yaz(x.ad, `🐾 ${x.form.ad} biçiminden döndü`); b2FormGeri(x); } return _yi.apply(this, arguments); }; }
  { const _k = tpEtkiKonsKontrol; tpEtkiKonsKontrol = function () { const r = _k.apply(this, arguments); let d = false; dm.ini.liste.forEach(x => { if (!x.kid && x.form && x.form.buyu === B2_BICIM && !koE(x, B2_BICIM)) { etkiYaratikIsle(x); d = true; } }); return r || d; }; }
}

/* ======================= konsantrasyonla süren büyüler: her tur düğmeleri ======================= */
const b2Zar = (ad, sv) => { const e = ozBuyuEtki(ad, sv); return e.zarKesin || e.zar || ''; };
/* düz hasar (saldırı ve kurtarma yok) */
const b2Hasar = (c, ad, zar, buyu, not) => krGiris(c, { ad, zar, buyu, not });
Object.assign(YAN_SUREN, {
  'Vampiric Touch': { L: (c, s, sv) => [{ yazi: '🧛 Yeniden dokun', eko: 'e', hedef: true, not: `${3 + b2Fark('Vampiric Touch', sv)}d6 nekrotik; verdiğin hasarın yarısı kadar iyileşirsin`, is: c2 => { yanBuyuSaldiri(c2, '🧛 Vampiric Touch', `${3 + b2Fark('Vampiric Touch', sv)}d6 nekrotik`, { buyu: 'Vampiric Touch' }); return true; } }] },
  'Aura of Vitality': { L: (c, s, sv) => [{ yazi: '💚 2d6 iyileştir', eko: s.k24 ? '' : 'b', not: s.k24 ? 'Tur başında, eylem harcamaz; turda bir kez' : '30 ft içindeki biri', is: c2 => { if (s.k24 && !yanTurHak(c2, 'b2vital')) { alert('Bu tur kullandın.'); return false; } tpBuyuIyiles(c2, 'Aura of Vitality', 3); return s.k24 ? undefined : true; } }] },
  'Call Lightning': { L: (c, s, sv) => [[0, '⚡ Yıldırım düşür'], [1, '⛈ Fırtınalı havada']].map(([f, yazi]) => { const n = 3 + b2Fark('Call Lightning', sv) + f; return { yazi, eko: 'e', hedef: true, not: `Noktanın 5 ft yakını: ${n}d10 yıldırım, ÇEV yarı${f ? ' (fırtına +1d10)' : ''}`, is: c2 => { krGiris(c2, { ad: '⚡ Call Lightning', yet: 'DEX', kz: b2KZ(c2, 'Call Lightning'), zar: `${n}d10 yıldırım`, yari: true, buyu: 'Call Lightning', sv }); } }; }) },
  'Grasping Vine': { L: (c, s, sv) => [{ yazi: '🌿 Sarmaşık', eko: 'b', hedef: true, not: s.k24 ? 'İsabette Yakalanmış' : 'ÇEV: başaramayan sarmaşığa doğru 20 ft çekilir', is: c2 => { if (s.k24) yanBuyuSaldiri(c2, '🌿 Grasping Vine', b2Zar('Grasping Vine', sv), { buyu: 'Grasping Vine' }); else krGiris(c2, { ad: '🌿 Grasping Vine', yet: 'DEX', kz: b2KZ(c2, 'Grasping Vine'), buyu: 'Grasping Vine', not: 'başaramayan sarmaşığa doğru 20 ft çekilir', sv }); return true; } }] },
  "Bigby's Hand": { L: (c, s, sv, m) => {
    const B = "Bigby's Hand", f = b2Fark(B, sv), kz = b2KZ(c, B), ez = `${(s.k24 ? 4 : 2) + 2 * f}d6${m ? '+' + m : ''} ezme`, gures = (c2, ne) => { const z = ozZar(20); if (b2Acik()) esGonder(ES.conn, { t: 'etkiVer', tur: 'gures', ne, toplam: z + 8, hedef: OZ.hedefler.slice(0, 1) }); ozEkle({ ad: `✊ ${B}: ${ne === 'yakala' ? 'kavra' : 'it'}`, toplam: z + 8, sinif: 'buyu', detay: `d20[${z}] +8 (elin GÜÇ kontrolü) hedefin Atletizm ya da Akrobasisine karşı` }); };
    return [{ yazi: '✊ Yumruk', eko: 'b', hedef: true, not: b2Zar(B, sv), is: c2 => { yanBuyuSaldiri(c2, `✊ ${B}`, b2Zar(B, sv), { buyu: B }); return true; } },
      { yazi: '🖐 Kavra', eko: 'b', hedef: true, not: 'Devasa ve daha küçükler', is: c2 => (s.k24 ? void krGiris(c2, { ad: `🖐 ${B}: kavra`, yet: 'DEX', kz, durumlar: ['Yakalanmış'], buyu: B, sv, kons: true }) : gures(c2, 'yakala')) },
      { yazi: `🗜 Ez ${ez}`, eko: 'b', hedef: true, not: 'Kavradığı hedefe, zarsız', is: c2 => { b2Hasar(c2, `🗜 ${B}: ez`, ez, B); } },
      { yazi: '💨 İt', eko: 'b', hedef: true, not: `${5 + 5 * m} ft iter`, is: c2 => { if (s.k24) krGiris(c2, { ad: `💨 ${B}: it`, yet: 'STR', kz, buyu: B, not: `başaramayan ${5 + 5 * m} ft itilir` }); else gures(c2, 'it'); } },
      { yazi: '🛡 Araya gir', eko: 'b', hedef: true, not: 'Hedefe karşı yarım siper (ZS +2); hedef eli geçemez', is: c2 => { ozEkle({ ad: `🛡 ${B}: araya girdi → ${OZ.hedefler.join(', ')}`, toplam: '+2 ZS', sinif: 'buyu', detay: 'Hedefin sana saldırısına karşı ZS +2 (yarım siper). DM siper düğmesiyle işler.' }); } }]; } },
  "Mordenkainen's Faithful Hound": { sure: 4800, L: (c, s, sv) => [{ yazi: '🐕 Isır', eko: '', hedef: true, not: 'Senin turunun başında, 5 ft yakınındaki düşmanı; eylem harcamaz', is: c2 => { if (!yanTurHak(c2, 'b2tazi')) { alert('Bu tur ısırdı.'); return false; } const B = "Mordenkainen's Faithful Hound", z = b2Zar(B, sv); if (s.k24) krGiris(c2, { ad: '🐕 Sadık Tazı', yet: 'DEX', kz: b2KZ(c2, B), zar: z, buyu: B }); else yanBuyuSaldiri(c2, '🐕 Sadık Tazı', z, { buyu: B }); return undefined; } }] },
  'Control Water': { L: (c, s, sv) => [{ yazi: '🌀 Girdap', eko: '', hedef: true, not: 'Girdaba giren ya da turuna orada başlayan: 2d8 ezme, GÜÇ yarı', is: c2 => { krGiris(c2, { ad: '🌀 Control Water: girdap', yet: 'STR', kz: b2KZ(c2, 'Control Water'), zar: '2d8 ezme', yari: true, buyu: 'Control Water' }); } }] },
});

/* ======================= 2014 çağırma büyüleri ======================= */
/* seçim o.b2cagri'de durur; saldırı düğmeleri gorus.js'teki CAGRI14 düzeninden gelir, konsantrasyon bitince kalkar */
const B2_CAGRI = {
  'Conjure Animals': { tur: y => yaratikHayvan(y), kat: sv => (sv >= 9 ? 4 : sv >= 7 ? 3 : sv >= 5 ? 2 : 1), ad: 'hayvan' },
  'Conjure Woodland Beings': { tur: y => /peri|fey/i.test(y.tur), kat: sv => (sv >= 8 ? 3 : sv >= 6 ? 2 : 1), ad: 'peri' },
  'Conjure Minor Elementals': { tur: y => /elemental/i.test(y.tur), kat: sv => (sv >= 8 ? 3 : sv >= 6 ? 2 : 1), ad: 'elemental' },
  'Conjure Elemental': { tur: y => /elemental/i.test(y.tur), tek: true, ad: 'elemental' },
};
Object.keys(B2_CAGRI).forEach(ad => { CAGRI14[ad] = () => {
  const c = !KR_DM && tpBaglam(), q = c && koOyun(c.ch).b2cagri, y = q && q.buyu === ad && YARATIK_BUL[q.yad]; if (!y) return { bas: 'yaratık seçilmedi', not: '', sal: [] };
  return { bas: `${q.n} × ${y.ad} (ZS ${y.zs}, CP ${y.hp}, ${y.hiz})`, not: 'Çağrılanlar kendi inisiyatifinde oynar; CP\'lerini DM izler', sal: (y.eylemler || []).filter(a => a[2] != null).map(a => { const h = /^(\S+)\s*(.*)$/.exec(String(a[3] || '')) || [0, '1', '']; return [a[0], h[1], h[2], /^Menzilli/i.test(a[1]) ? 'ranged' : 'melee', '', { atak: a[2], cok: q.n }]; }) };
}; });
if (!KR_DM) {
  const cagir = (c, ad, sv) => {
    const T = B2_CAGRI[ad], kat = T.tek ? 1 : T.kat(sv), kal = T.tek ? [[5 + Math.max(0, sv - 5), 1]] : [[2, 1], [1, 2], [.5, 4], [.25, 8]].map(([kd, n]) => [kd, n * kat]), kdY = k => (k === .5 ? '1/2' : k === .25 ? '1/4' : k);
    const L = kal.flatMap(([kd, n]) => YARATIKLAR.filter(y => T.tur(y) && (T.tek ? kdSayi(y.kd) <= kd : kdSayi(y.kd) <= kd && !kal.some(([k2]) => k2 < kd && kdSayi(y.kd) <= k2))).map(y => [{ yad: y.ad, n }, `${n} × ${y.ad}`, b2YaratikNot(y)]));
    b2Sec(`👻 ${ad}`, T.tek ? `KD en çok ${kal[0][0]} olan bir elemental.` : `${kal.map(([k, n]) => `KD ${kdY(k)}: ${n}`).join(' · ')} ${T.ad}. Listede olmayanı DM ekler.`, L, q => {
      const c2 = tpBaglam() || c, o = c2.ch.oyun, y = YARATIK_BUL[q.yad]; if (o.kons !== ad) return; o.b2cagri = Object.assign({ buyu: ad }, q);
      ykBitir(c2, { ad: `👻 ${ad}: ${q.n} × ${q.yad}`, toplam: q.n, sinif: 'buyu', detay: esc(`${b2YaratikNot(y)} · saldırı düğmeleri panelde · ${T.tek ? 'konsantrasyonun bozulursa kalır ve düşmanlaşır' : '0 CP\'ye düşen ya da konsantrasyon bitince kaybolur'}`) });
    });
  };
  { const _bs = krBuyuSon; krBuyuSon = function (c, ad, sv) { if (SURUM24.k24 || !B2_CAGRI[ad]) return _bs.apply(this, arguments); delete c.ch.oyun.b2cagri; cagir(c, ad, sv); return true; }; }
  /* konsantrasyon bitince seçim silinir; Conjure Elemental'ınki düşman olur, DM'e bildirilir */
  { const _h = hesapla; hesapla = function (ch) {
    const o = ch && ch.oyun, q = o && o.b2cagri; if (q && o.kons !== q.buyu) { delete o.b2cagri; if (q.buyu === 'Conjure Elemental' && b2Acik() && typeof OZ !== 'undefined' && (tpBaglam() || {}).ch === ch) { esGonder(ES.conn, { t: 'etkiVer', tur: 'b2Dusman', yad: q.yad, hedef: [] }); setTimeout(() => ozEkle({ ad: `👻 ${q.yad} artık düşman`, toplam: '!', sinif: 'buyu', detay: 'Konsantrasyonun bozuldu: elemental kalır, sana ve yanındakilere saldırır. DM listeye ekler.' }), 0); } }
    return _h.apply(this, arguments);
  }; }
}
if (KR_DM) { const _ev = tpDmEtkiVer; tpDmEtkiVer = function (b, m) {
  if (m.tur !== 'b2Dusman') return _ev.apply(this, arguments); const k = esDmKarakter(b.esId), y = yaratikBul(String(m.yad || '')); if (!k || !y || !/elemental/i.test(y.tur)) return undefined;
  const bas = y.ad + ' (serbest)'; let ad = bas, i = 2; while (dm.ini.liste.some(z => z.ad === ad)) ad = `${bas} ${i++}`; if (dm.ini.liste.length) dm.ini.liste.push({ ad, deger: 0, bonus: 0, hp: y.hp, maxhp: y.hp, zs: y.zs, yad: y.ad, durumlar: [] });
  kayitEkle({ kim: k.ch.ad, ne: `👻 ${y.ad} denetimden çıktı: artık düşman`, detay: dm.ini.liste.length ? 'inisiyatifin sonuna eklendi; en çok 1 saat kalır' : 'en çok 1 saat kalır', toplam: '!', oyuncu: true }); ES.cizBekle = true; return undefined;
}; }

/* ======================= Animate Dead, Phantom Steed: yoldaş kaydı ======================= */
if (!KR_DM) { const _bs = krBuyuSon; krBuyuSon = function (c, ad, sv) {
  if (ad !== 'Animate Dead' && ad !== 'Phantom Steed') return _bs.apply(this, arguments);
  const ekle = (yad, isim, n, ek) => { const L = c.ch.yoldaslar = c.ch.yoldaslar || []; for (let i = 1; i <= n; i++) L.push(Object.assign({ tur: ad === 'Phantom Steed' ? 'binek' : 'cagri', yad, ad: n > 1 ? `${isim} ${L.filter(z => String(z.ad).startsWith(isim)).length + 1}` : isim, harita: true }, ek)); };
  if (ad === 'Animate Dead') { const n = 1 + 2 * b2Fark(ad, sv); b2Sec(`💀 ${ad}`, `${n} ceset canlandır (24 saat sana uyar; sürdürmek için yeniden yap).`, ['İskelet', 'Zombi'].filter(a => YARATIK_BUL[a]).map(a => [a, `${n} × ${a}`, b2YaratikNot(YARATIK_BUL[a])]), yad => { ekle(yad, yad, n); ykBitir(tpBaglam() || c, { ad: `💀 ${ad}: ${n} × ${yad}`, toplam: n, sinif: 'buyu', detay: 'Yoldaşlarına eklendi. Bonus eylemle komut verirsin.' }); }); return true; }
  const y = ['Binek Atı', 'At', 'Riding Horse'].map(a => YARATIK_BUL[a]).find(Boolean) || YARATIKLAR.find(z => /horse/i.test(z.en || '') && !/war/i.test(z.en)); if (y) ekle(y.ad, 'Hayalet At', 1);
  ozEkle({ ad: `🐎 ${ad}`, toplam: '🐎', sinif: 'buyu', detay: `${y ? 'Yoldaşlarına eklendi (Hayalet At). ' : ''}Hızı 100 ft, 1 saat sürer; hasar alırsa kaybolur.` }); c.kaydet(); c.yenile(); return true;
}; }

/* ======================= başaramayana kalan etkiler ======================= */
const B2_SURGUN = ['Banishment', 'Banishing Smite'], B2_KURE = "Otiluke's Resilient Sphere", B2_KATIL = 'Phantasmal Killer', B2_STATIK = 'Synaptic Static', B2_VEBA = 'Contagion', B2_DESEN = 'Hypnotic Pattern';
B2_SURGUN.forEach(ad => { yanTanim(ad, { hiz0: true, yazi: e => (e.n === 9 ? 'kendi düzlemine sürüldü' : 'başka düzlemde: hedef alınamaz, bir şey yapamaz') }); KR_TEKRAR[ad] = { etki: true }; });
yanTanim(B2_KURE, { yazi: () => 'kürede: içeri ve dışarı saldırı, büyü ve hasar geçmez' }); KR_TEKRAR[B2_KURE] = { etki: true };
yanTanim(B2_KATIL, { atDez: 'hep', konDez: true, yazi: () => 'saldırı ve kontrolleri dezavantajlı' });
yanTanim(B2_STATIK, { yazi: () => 'saldırı, kontrol ve konsantrasyonundan −1d6; tur sonunda ZEK kurtarması' }); KR_TEKRAR[B2_STATIK] = { etki: true, yet: 'INT', kons: false };
yanTanim(B2_DESEN, { hiz0: true, yazi: () => 'büyülendi: hızı 0; hasar alınca ya da sarsılınca biter' }); KR_TEKRAR[B2_DESEN] = { etki: true };
yanTanim(B2_VEBA, { yazi: e => `zehirli${e.n ? `, ${YETENEK_AD[KO_YET[e.n - 1]]} kurtarmaları dezavantajlı` : ''}; tur sonu DAY: ${e.b || 0} başarı, ${e.f || 0} başarısızlık${e.f >= 3 ? ' (7 gün sürer)' : ''}` }); KR_TEKRAR[B2_VEBA] = { etki: true, yet: 'CON', kons: false };
yanTanim('Compulsion', { yazi: () => 'büyücü yönlendirir; tur sonunda BİL kurtarması' }); KR_TEKRAR.Compulsion = { etki: true, yet: 'WIS', k24: false };
KR_TEKRAR['Dispel Evil and Good'] = { etki: true, kons: false };
/* iki hasar türü de seviyeyle artar */
{ const _bd = krBuyuDuzelt; krBuyuDuzelt = function (ad, sv) { const r = _bd.apply(this, arguments); if (ad === "Jallarzi's Storm of Radiance") { const n = 2 + b2Fark(ad, sv); r.zar = `${n}d10 ışıma & ${n}d10 gök gürültüsü`; } return r; }; }
KR_TEKRAR['Vitriolic Sphere'] = { dot: () => ({ zar: '5d4', tur: 'asit', zaman: 'son', yet: '', kalan: 1, kons: null }) };
KR_TEKRAR['Conjure Elemental'] = { k24: true, dot: () => ({ zar: '4d8', tur: ['yıldırım', 'gök gürültüsü', 'ateş', 'soğuk'][(b2ElSec() || 1) - 1], zaman: 'bas', yet: 'DEX', durum: 'Kısıtlanmış', durumBitir: true }) };
const b2ElSec = () => (KR_DM && (ES._kurBaglam || {}).buyu === 'Conjure Elemental' && ES._kurBaglam.n) || KO_SECIM['Conjure Elemental'] || 1;
Object.assign(HASAR_SON, { [B2_DESEN]: { kim: 'herkes', ne: 'bit' }, 'Dominate Person': { kim: 'herkes', ne: 'tekrar' }, 'Dominate Beast': { kim: 'herkes', ne: 'tekrar' }, 'Charm Monster': { kim: 'taraf', ne: 'bit' }, 'Modify Memory': { kim: 'herkes', ne: 'bit', k24: true } });
KR_BITIS.push([/^Stinking Cloud/, () => 'hson'], [/^Fount of Moonlight/, () => 'son']);

/* yaparken seçim */
KO_SOR['Fire Shield'] = () => ({ soru: 'Hangi kalkan?', L: ['Sıcak: soğuğa direnç, vurana 2d8 ateş', 'Soğuk: ateşe direnç, vurana 2d8 soğuk'] });
KO_SOR[B2_VEBA] = () => (SURUM24.k24 ? { soru: 'Hangi yeteneğin kurtarmaları dezavantajlı olsun?', L: KO_YET.map(y => YETENEK_AD[y]) } : null);
KO_SOR['Conjure Elemental'] = () => (SURUM24.k24 ? { soru: 'Hangi element?', L: ['Hava (yıldırım)', 'Toprak (gök gürültüsü)', 'Ateş', 'Su (soğuk)'] } : null);
KO_SOR['Conjure Minor Elementals'] = () => (SURUM24.k24 ? { soru: 'Ek hasar hangi türde olsun?', L: ['asit', 'soğuk', 'ateş', 'yıldırım'] } : null);
KO_SOR['Destructive Wave'] = () => ({ soru: 'İkinci hasar hangi türde olsun?', L: ['ışıma', 'nekrotik'] });
const B2_RUN = ['asit', 'soğuk', 'ateş', 'yıldırım', 'gök gürültüsü'];
KO_SOR['Glyph of Warding'] = () => ({ soru: 'Patlayıcı rün hangi türde olsun?', L: B2_RUN });
const B2_FIZ = ['ezme', 'delme', 'kesme'];
['Conjure Barrage', 'Conjure Volley'].forEach(ad => { KO_SOR[ad] = () => (SURUM24.k24 ? null : { soru: 'Kullandığın silah ya da cephane hangi türde vuruyor?', L: B2_FIZ }); });
KO_SOR['Spirit Guardians'] = () => ({ soru: 'Hasar türü? (İyi ya da tarafsız: ışıma, kötü: nekrotik)', L: ['ışıma', 'nekrotik'] });
[B2_VEBA, 'Conjure Elemental'].forEach(a => B2_SECIMLI.add(a));

{ const _bd = krBuyuDuzelt; krBuyuDuzelt = function (ad, sv, R) {
  const r = _bd.apply(this, arguments), k = SURUM24.k24, f = b2Fark(ad, sv), Y = v => Object.assign(r, v), sec = L => L[(KO_SECIM[ad] || 1) - 1] || L[0];
  switch (ad) {
    case 'Banishment': return Y({ yet: 'CHA', zar: '', durumlar: [], tekrar: false, yari: false });
    case 'Banishing Smite': return k ? Y({ yet: '', durumlar: [], tekrar: false }) : Y({ yet: '', zar: KR_DM ? r.zar : '', durumlar: [], tekrar: false });
    case B2_KURE: return Y({ yet: 'DEX', zar: '', durumlar: [], tekrar: false });
    case B2_STATIK: return Y({ tekrar: false, durumlar: [] });
    case B2_VEBA: return k ? Y({ durumlar: [], tekrar: false }) : Y({ yet: '', zar: '', durumlar: [], tekrar: false });
    case 'Compulsion': return k ? Y({ yet: 'WIS', durumlar: ['Büyülenmiş'], tekrar: true }) : Y({ yet: 'WIS', durumlar: [], tekrar: false });
    case 'Geas': return Y({ yet: 'WIS', zar: '', durumlar: ['Büyülenmiş'], tekrar: false });
    case 'Control Water': return Y({ yari: true });
    case 'Sleet Storm': return Y({ yet: '', zar: '', durumlar: [], tekrar: false });
    case 'Stinking Cloud': return Y({ yet: 'CON', durumlar: k ? ['Zehirlenmiş'] : [], tekrar: false });
    case 'Lightning Arrow': return KR_DM || k ? r : Y({ yet: '', zar: '', zarOnce: '', ekSaldiri: '', durumlar: [] });
    case 'Glyph of Warding': return Y({ zar: String(r.zar || '').replace(/^(\d+d\d+).*$/, '$1 ' + sec(B2_RUN)) });
    case 'Conjure Barrage': case 'Conjure Volley': return k ? r : Y({ zar: String(r.zar || '').replace(/^(\d+d\d+).*$/, '$1 ' + sec(B2_FIZ)) });
    case 'Conjure Elemental': return k ? Y({ zar: `${8 + f}d8 ${sec(['yıldırım', 'gök gürültüsü', 'ateş', 'soğuk'])}`, yari: false, tekrar: false, durumlar: ['Kısıtlanmış'] }) : r;
    case 'Spirit Guardians': return Y({ zar: String(r.zar || '').replace(/^(\d+d\d+).*$/, '$1 ' + sec(['ışıma', 'nekrotik'])) });
    case 'Destructive Wave': return Y({ zar: String(r.zar || '').replace(/(ışıma|nekrotik)/, sec(['ışıma', 'nekrotik'])) });
  }
  return r;
}; }

/* kendine yapılan ve süren büyüler */
const B2_GAZ = 'Gaseous Form', B2_KABUK = 'Antilife Shell', B2_AY = 'Fount of Moonlight', B2_KOVMA = 'Dispel Evil and Good', B2_ALEV = 'Fire Shield', B2_ALDAT = 'Mislead';
Object.assign(BUYU_ETKI, {
  [B2_ALEV]: { kendi: true, deger: () => KO_SECIM[B2_ALEV] || 1, yazi: e => (e.n === 2 ? 'ateşe direnç; 5 ft içinden vurana 2d8 soğuk' : 'soğuğa direnç; 5 ft içinden vurana 2d8 ateş') },
  [B2_GAZ]: { hedef: 1, get cok() { return SURUM24.k24; }, ucma: () => 10, yazi: () => `sis: yalnız 10 ft uçar, saldıramaz ve büyü yapamaz; ${SURUM24.k24 ? 'ezme, delme, kesmeye' : 'büyüsüz hasara'} direnç; GÜÇ, ÇEV, DAY kurtarmaları avantajlı`, is: 'biçimden çık', isNot: 'Büyü senin için biter' },
  [B2_KABUK]: { kendi: true, yazi: () => '10 ft: ölümsüz ve yapı dışındakiler giremez, uzanıp yakından vuramaz' },
  [B2_AY]: { kendi: true, yazi: () => 'ışımaya direnç; yakın dövüş isabetine +2d6 ışıma; hasar verene tepkiyle DAY, başaramayan Kör' },
  [B2_KOVMA]: { kendi: true, yazi: () => 'göksel, elemental, peri, iblis ve ölümsüzlerin sana saldırıları dezavantajlı', is: 'büyüyü bitir', isNot: 'Eylem: büyü ve korkuyu kaldır ya da yaratığı sür' },
  [B2_ALDAT]: { kendi: true, gorunmez: true, yazi: () => 'görünmezsin; saldırınca ya da büyü yapınca görünmezlik biter, ikizin sürer' },
});
KO_DOST.push(B2_ALEV, B2_GAZ, B2_KABUK, B2_AY, B2_KOVMA, B2_ALDAT);
delete BUYU_ZAR_EK[B2_ALEV]; OZ_HASAR_ATLA.push(B2_ALEV, B2_AY, B2_KOVMA, 'Conjure Minor Elementals', 'Hunger of Hadar');
/* Fire Shield, Gaseous Form, Fount of Moonlight dirençleri */
{ const _dd = dsDirencler; dsDirencler = function (h) {
  const L = _dd.apply(this, arguments), o = etkiSahip(h), a = koE(o, B2_ALEV); if (a) L.push({ t: [a.n === 2 ? 'ateş' : 'soğuk'], ad: B2_ALEV });
  if (koE(o, B2_AY)) L.push({ t: ['ışıyan'], ad: B2_AY }); if (koE(o, B2_GAZ)) L.push(SURUM24.k24 ? { t: DS_FIZ, ad: B2_GAZ } : { t: KO_TUR.map(t => t[1]).concat('psişik', 'güç'), ad: B2_GAZ, buyusuz: true }); return L;
}; }
{ const _de = durumEtkisi; durumEtkisi = function (dz, tur, yet) {
  const r = _de.apply(this, arguments); if (tur !== 'kurtarma') return r; const L = koL(dz && { etkiler: dz.etkiler }); if (L.some(e => e.ad === B2_GAZ) && ['STR', 'DEX', 'CON'].includes(yet)) r.av.push(B2_GAZ);
  const v = L.find(e => e.ad === B2_VEBA); if (v && v.n && KO_YET[v.n - 1] === yet) r.dez.push(B2_VEBA); return r;
}; }
{ const _eb = etkiBagisik; etkiBagisik = function (h, d) { return _eb.apply(this, arguments) || (d === 'Yerde' && SURUM24.k24 && koE(etkiSahip(h), B2_GAZ) ? B2_GAZ : ''); }; }
{ const _h = hesapla; hesapla = function (ch) { const o = ch && ch.oyun; if (o && o.hp === 0 && koE(o, B2_GAZ)) o.etkiler = o.etkiler.filter(e => e.ad !== B2_GAZ); const s = _h.apply(this, arguments); if (s && koE(o, B2_GAZ)) s.hiz = Math.min(s.hiz, 10); return s; }; }
{ const _be = krBuyuEngel; krBuyuEngel = function (c) { return _be.apply(this, arguments) || (koE(koOyun(c.ch), B2_GAZ) ? 'Sis biçimindeyken büyü yapamazsın.' : ''); }; }
/* Dispel Evil and Good: bu türlerin saldırısı dezavantajlı (sapkın yok) */
const b2Kovulur = ie => { const y = ie && !ie.kid && ie.yad && KR_DM ? yaratikBul(ie.yad) : null; return !!y && /göksel|elemental|fey|peri|iblis|ölümsüz/i.test(String(y.tur || '')); };
{ const _sd = saldiriDurumModu; saldiriDurumModu = function (a, b, yakin, ie, hedefAd) { const r = _sd.apply(this, arguments), h = KR_DM && ie && hedefAd ? hedefAdla(hedefAd) : null; if (h && koE(etkiSahip(h), B2_KOVMA) && b2Kovulur(ie)) r.dez.push(B2_KOVMA); return r; }; }
/* savaşılan hedefin ilk kurtarması avantajlı */
const B2_SAVASAV = ['Dominate Person', 'Dominate Beast', 'Charm Monster', 'Modify Memory'];
YAN_KURMOD.push((ie, yet, K, av, dez) => { const b = K.buyu || (b2Baglam || {}).ad || ''; if (B2_SAVASAV.includes(b) && yet === 'WIS' && !av.includes('hasar aldı') && dm.ini.liste.includes(ie)) av.push('savaşıyor'); if (b === 'Blight' && !SURUM24.k24 && b2TurRe(ie, /bitki/i)) dez.push('bitki'); });
{ const _ke = krKartEtki; krKartEtki = function (ch, s, v) {
  const e = _ke.apply(this, arguments), ini = KR_DM ? dm.ini.liste.length : (((typeof ES !== 'undefined' && ES.ini) || {}).liste || []).length; if (v && B2_SAVASAV.includes(v.buyu) && ini && !e.av.includes('savaşıyor')) { e.av.push('savaşıyor'); e.neden = [...e.av, ...e.dez].join(', '); } return e;
}; }
const b2TurRe = (ie, re) => { const y = KR_DM && ie && !ie.kid && ie.yad ? yaratikBul(ie.yad) : null; return !!y && re.test(String(y.tur || '')); };

/* ======================= oyuncu sayfası: yapılınca ======================= */
Object.assign(KR_DARBE14, { 'Banishing Smite': { zar: () => '5d10 güç', yet: '', d: [], not: 'hedef 50 ya da az CP\'de kalırsa sürülür (kurtarmasız)' } });
if (!KR_DM) {
  const kayit = (ad, toplam, detay) => ozEkle({ ad, toplam, sinif: 'buyu', detay });
  { const _bs = krBuyuSon; krBuyuSon = function (c, ad, sv, hdf, gid) {
    const s = hesapla(c.ch), k = s.k24, f = b2Fark(ad, sv);
    if (ad === 'Aura of Vitality' && !k) { kayit('💚 Aura of Vitality sürüyor', '💚', 'Her tur bonus eylemle 30 ft içindeki birine 2d6 CP: paneldeki düğme.'); return true; }
    if (ad === 'Lightning Arrow' && !k) {
      const isl = vur => c2 => { const son = OZ.gecmis.find(x => x.saldiri), L = (OZ.hedefler.length ? OZ.hedefler : (son && son.hedef) || []).slice(0, 1), z = ozIfade(`${4 + f}d8`, vur && !!son && son.sinif === 'nat20'), n = vur ? z.toplam : Math.floor(z.toplam / 2); ozEkle({ ad: `🏹 ${ad} (${vur ? 'isabet' : 'ıska: yarı'})${L.length ? ' → ' + L.join(', ') : ''}`, toplam: n, hasar: n, hedef: L, gid: 'g' + (++OZ.sayac), sinif: 'buyu', detay: esc(`${z.detay} yıldırım · okun kendi hasarı yerine geçer`) }); krKons(c2); c2.kaydet(); c2.yenile(); return false; };
      krHazir(c, `🏹 ${ad} hazır`, 'Sıradaki menzilli silah saldırında silahın hasarını atma, uygun düğmeye bas. Sonra 10 ft içindekileri seçip patlamayı at.', [{ yazi: `İsabet: ${4 + f}d8`, is: isl(true) }, { yazi: 'Iska: yarısı', is: isl(false) }, { yazi: `💥 10 ft: ${2 + f}d8`, hedef: true, is: c2 => { krGiris(c2, { ad: `💥 ${ad}: patlama`, yet: 'DEX', kz: b2KZ(c2, ad), zar: `${2 + f}d8 yıldırım`, yari: true, buyu: ad, sv }); } }]); return true;
    }
    if (ad === 'Geas') { krHazir(c, '📜 Geas: emre uymadı', 'Büyülenen, emrine açıkça karşı gelirse (günde bir kez).', [{ yazi: '5d10 psişik', hedef: true, is: c2 => { b2Hasar(c2, '📜 Geas: emre uymadı', '5d10 psişik', ad); } }]); return true; }
    if (ad === 'Telekinesis' && !k) {
      const it = c2 => { const s2 = hesapla(c2.ch), z = ozZar(20), t = z + b2Mod(s2, ad) + (TP_SV(s2, 'bard') >= 2 ? Math.floor(s2.pb / 2) : 0); if (b2Acik()) esGonder(ES.conn, { t: 'etkiVer', tur: 'b2Tele', toplam: t, hedef: OZ.hedefler.slice(0, 1) }); ozEkle({ ad: `🖐 ${ad} → ${OZ.hedefler[0] || ''}`, toplam: t, sinif: 'buyu', detay: `d20[${z}] büyü yeteneği kontrolü, hedefin GÜÇ kontrolüne karşı; kazanırsan 30 ft oynatırsın, sıradaki turunun sonuna dek Kısıtlanmış` }); };
      if (hdf.length) { const e = OZ.hedefler; OZ.hedefler = hdf.slice(0, 1); try { it(c); } finally { OZ.hedefler = e; } } return true;
    }
    if (ad === 'Steel Wind Strike' && hdf.length) { const e = OZ.hedefler, etk = ozBuyuEtki(ad, sv), b = yanBlok(s, ad); try { hdf.slice(0, 5).forEach(a => { OZ.hedefler = [a]; const el = document.createElement('button'); Object.assign(el.dataset, { r: String(b.atak || 0), rAd: `⚡ ${ad}`, rTur: 'saldiri', rSald: 'melee', rHasar: etk.zar || etk.zarKesin || '6d10 güç' }); ozAt(el); }); } finally { OZ.hedefler = e; } return true; }
    if (ad === 'Meld into Stone') { krHazir(c, '🪨 Meld into Stone', 'Taş parçalanırsa dışarı atılır ve ezilirsin.', [{ yazi: 'Taş hasar gördü: 6d6', is: c2 => { const z = ozIfade('6d6'); kayit('🪨 Taştan atıldın', z.toplam, esc(`${z.detay} ezme · ${krKendiHasar(c2, z.toplam)}`)); } }, { yazi: 'Taş yok oldu: 50', is: c2 => { kayit('🪨 Taş yok oldu', 50, esc(`50 ezme · ${krKendiHasar(c2, 50)}`)); } }]); return true; }
    if (ad === 'Wind Wall') setTimeout(() => kayit('💨 Wind Wall', '💨', 'Sürdükçe duvardan geçen yay ve arbalet okları ıskalar; Küçük ve daha minik uçanlar, gaz biçimindekiler geçemez.'), 0);
    if (ad === 'Plant Growth') setTimeout(() => kayit('🌿 Plant Growth', '🌿', 'Kalıcı: sık bitkide her 1 ft yol 4 ft hareket harcar.'), 0);
    return _bs.apply(this, arguments);
  }; }
  /* Banishing Smite: hasardan sonra CP'ye DM bakar */
  function surgunDene(ad, L, kur) { const c = tpBaglam(); if (c && b2Acik() && L.length) esGonder(ES.conn, { t: 'etkiVer', tur: 'b2Surgun', hedef: L.slice(0, 1), kz: kur ? b2KZ(c, ad) : 0 }); }
  { const _oe = ozEkle; ozEkle = function (g) { const r = _oe.apply(this, arguments); if (g && /^⚡ Banishing Smite hasarı/.test(g.ad || '') && g.hedef) setTimeout(() => surgunDene('Banishing Smite', g.hedef, SURUM24.k24), 800); return r; }; }
  /* isabet edince: Grasping Vine (5.5) Yakalanmış, Contagion (2014) hastalık, Dispel Evil (2014) KAR kurtarması */
  { const _ii = ozIsabetIsle; ozIsabetIsle = function (gid, S) {
    const g = OZ.gecmis.find(x => x.gid === gid), yeni = g && !g.isabetSonuc, r = _ii.apply(this, arguments); if (!yeni || !Array.isArray(S)) return r; const V = S.filter(x => x.vurdu && !x.kurtarma).map(x => x.ad), c = V.length && tpBaglam(), ad = String(g.ad); if (!c) return r; const k = K24(c.ch);
    if (k && ad.includes('Grasping Vine')) krGiris(c, { ad: '🌿 Grasping Vine: yakaladı', hdf: V, durumVer: ['Yakalanmış'], not: `kurtulma KZ ${b2KZ(c, 'Grasping Vine')}` });
    if (!k && ad.includes(B2_VEBA)) { yanVer(c, V, B2_VEBA, { n: b2KZ(c, B2_VEBA) }); kayit(`🤢 ${B2_VEBA} → ${V.join(', ')}`, '🤢', 'Zehirlenmiş; her turunun sonunda DAY kurtarması: üç başarıda biter, üç başarısızlıkta seçtiğin hastalık 7 gün sürer.'); }
    if (!k && ad.includes(B2_KOVMA)) krGiris(c, { ad: `🚪 ${B2_KOVMA}`, hdf: V, yet: 'CHA', kz: b2KZ(c, B2_KOVMA), buyu: B2_KOVMA, not: 'başaramayan kendi düzlemine sürülür' }); return r;
  }; }
  /* etki kutucuğundaki düğmeler */
  DS_IS[B2_GAZ] = (c, e) => { etkiSil(c.ch, B2_GAZ); if (e.yalniz && koOyun(c.ch).kons === B2_GAZ) krKons(c); ykBitir(c, { ad: '🌫 Biçimden çıktın', toplam: '🌫', detay: '' }); };
  DS_IS[B2_KOVMA] = (c, e, s) => { b2Sec(B2_KOVMA, 'Büyü biter. Eylemini harcar.', [['temiz', 'Büyü ve korkuyu kaldır', 'dokunduğun kişi'], ['sur', 'Yaratığı sür', `${s.k24 ? '' : 'yakın büyü saldırısı, isabette '}KAR kurtarması; seçili hedefe`]], x => {
    if (x === 'sur' && !OZ.hedefler.length) { alert('Önce hedef seç.'); return; } if (!ekoIzin(c, 'e', B2_KOVMA)) return; const bit = () => { etkiSil(c.ch, B2_KOVMA); krKons(c); ekoHarca(c, 'e', B2_KOVMA); c.kaydet(); c.yenile(); };
    if (x === 'sur') { const sus = OZ._ekoSus; OZ._ekoSus = true; try { if (s.k24) krGiris(c, { ad: `🚪 ${B2_KOVMA}`, yet: 'CHA', kz: b2KZ(c, B2_KOVMA), buyu: B2_KOVMA, not: 'başaramayan kendi düzlemine sürülür' }); else yanBuyuSaldiri(c, `🚪 ${B2_KOVMA}`, '', { buyu: B2_KOVMA }); } finally { OZ._ekoSus = sus; } bit(); return; }
    tpKisiSec({ baslik: 'Kime dokunuyorsun?', benDahil: true, coklu: false }, sec => { const D = ['Büyülenmiş', 'Korkmuş']; if (sec[0] === (c.ch.ad || 'Ben')) { const o = koOyun(c.ch); o.durumlar = (o.durumlar || []).filter(d => !D.includes(d)); } if (b2Acik()) esGonder(ES.conn, { t: 'etkiVer', tur: 'b2Temiz', hedef: [sec[0]] }); kayit(`🚪 ${B2_KOVMA} → ${sec[0]}`, '💚', 'Büyülenmiş ve Korkmuş kalktı'); bit(); });
  }); };
  /* Mislead: saldırınca ya da büyü yapınca görünmezlik biter, konsantrasyon sürer */
  { const _gt = gorunmezTetik; gorunmezTetik = function (c) { const r = _gt.apply(this, arguments), g = OZ.gecmis[0]; if (etkiVar(c.ch, B2_ALDAT) && !(g && String(g.ad).includes('⚡ ' + B2_ALDAT))) { etkiSil(c.ch, B2_ALDAT); setTimeout(() => { kayit('👁 Mislead: göründün', '👁', 'Saldırdın ya da büyü yaptın; ikizin konsantrasyon sürdükçe kalır.'); c.kaydet(); c.yenile(); }, 0); } return r; }; }
  /* sis biçiminde saldırı yok */
  { const _oa = ozAt; ozAt = function (el) { const c = tpBaglam(); if (el && el.dataset && el.dataset.rTur === 'saldiri' && c && koE(koOyun(c.ch), B2_GAZ) && !confirm('Sis biçimindeyken saldıramazsın.\n\nYine de at?')) return undefined; return _oa.apply(this, arguments); }; }
  /* Fount of Moonlight: hasar verene tepki */
  { const _ts = tpSecenekler; tpSecenekler = function (k, c) { const L = _ts.apply(this, arguments), v = (k || {}).v || {}; if (k && k.tur === 'saldiri' && v.isabet && v.hasar && !k.bitti && !k.gonderildi && !k.b2ay && c && koE(koOyun(c.ch), B2_AY)) L.push(['b2ay', `🌕 ${B2_AY} (tepki, 60 ft): ${v.kim} DAY kurtarması, başaramazsa Kör`]); return L; }; }
  { const _tt = tpTik; tpTik = function (e) {
    const b = e.target.closest && e.target.closest('[data-tp-sec="b2ay"]'), kart = b && b.closest('[data-tp]'), k = kart && TP.kartlar.find(z => z.id === kart.dataset.tp), c = k && tpBaglam(); if (!c) return _tt.apply(this, arguments);
    if (!ekoIzin(c, 't', B2_AY)) return undefined; ekoHarca(c, 't', B2_AY); k.b2ay = true; krGiris(c, { ad: `🌕 ${B2_AY}`, hdf: [k.v.kim], yet: 'CON', kz: b2KZ(c, B2_AY), durumlar: ['Kör'], buyu: B2_AY, not: 'sıradaki turunun sonuna dek' }); c.kaydet(); tpCiz(); return undefined;
  }; }
  /* Conjure Minor Elementals: ek hasarın türü */
  { const _et = ek24Tum; ek24Tum = function () { const L = _et.apply(this, arguments), x = L.find(z => z.id === 'minorel'); if (x) x.tur = ['asit', 'soğuk', 'ateş', 'yıldırım'][(KO_SECIM['Conjure Minor Elementals'] || 1) - 1]; return L; }; }
  /* Slow: tek eylemlik büyü gecikebilir (2014) ya da bozulabilir (5.5) */
  let slowGec = null;
  { const _by = ozBuyuYap; ozBuyuYap = function (ad, yol, sv) {
    const c = tpBaglam(), D = BUYU_DETAY[ad] || [], e = c && koE(koOyun(c.ch), 'Slow'); if (!e || !/^1 eylem/i.test(D[0] || '') || (slowGec && slowGec.ad === ad && Date.now() - slowGec.t < 60000)) return _by.apply(this, arguments);
    const k = K24(c.ch); if (k && !/S/.test(D[2] || '')) return _by.apply(this, arguments); if (c.ch.oyun.b2yavas === ad) { delete c.ch.oyun.b2yavas; slowGec = { ad, t: Date.now() }; return _by.apply(this, arguments); }
    const z = ozZar(k ? 100 : 20), iyi = k ? z > 25 : z < 11; if (iyi) slowGec = { ad, t: Date.now() }; else { document.getElementById('modal').hidden = true; if (!k) c.ch.oyun.b2yavas = ad; }
    kayit(`🐌 Slow: ${ad}${iyi ? ' yapılabiliyor' : k ? ' bozuldu' : ' gecikti'}`, z, k ? `d100[${z}], 25 ve altı bozulur${iyi ? '' : ' · eylemin harcandı; yuva harcanıp harcanmadığına DM karar verir'}` : `d20[${z}], 11 ve üstü gecikir${iyi ? '' : ' · büyüyü sıradaki turunun eylemiyle bitirirsin: yeniden yap, zar atılmaz'}`); if (!iyi) { ekoHarca(c, 'e', ad); c.kaydet(); return undefined; }
    return _by.apply(this, arguments);
  }; }
}
/* Telekinesis: her tur eylemle yinelenir */
YAN_SUREN.Telekinesis = { L: (c, s, sv) => [{ yazi: '🖐 Yeniden tut', eko: 'e', hedef: true, not: s.k24 ? 'GÜÇ kurtarması: başaramayan 30 ft oynar, Kısıtlanmış' : 'Büyü yeteneği kontrolü, hedefin GÜÇ kontrolüne karşı', is: c2 => { if (s.k24) krGiris(c2, { ad: '🖐 Telekinesis', yet: 'STR', kz: b2KZ(c2, 'Telekinesis'), durumlar: ['Kısıtlanmış'], buyu: 'Telekinesis', kons: true, sv, not: 'başaramayanı 30 ft oynatırsın' }); else krBuyuSon(c2, 'Telekinesis', sv, OZ.hedefler.slice()); } }] };
/* Synaptic Static: konsantrasyon kurtarmasından da düşer */
const b2Statik = (o, f) => { const e = koE(o, B2_STATIK), T = e && e.turler; if (!e) return f(); e.turler = (T || []).concat('kurtarma'); try { return f(); } finally { e.turler = T; } };
if (!KR_DM) {
  { const _tk = tpKonsAt; tpKonsAt = function (k, c) { return b2Statik(koOyun(c.ch), () => _tk.apply(this, arguments)); }; }
  { const _oa = ozAt; ozAt = function (el) { const c = el && el.dataset && el.dataset.rKons !== undefined && tpBaglam(); return c ? b2Statik(koOyun(c.ch), () => _oa.apply(this, arguments)) : _oa.apply(this, arguments); }; }
}

/* ======================= harita alanları ======================= */
/* { ne: ['bas' | 'son' | 'giris'], yet, yari, par: f => [[zar, tür]], sabit: [n, tür], kota, durum, ic: [içerideyken], secici, engelli: zaten kısıtlıysa kurtarmasız, kons: konsantrasyona etkisi } */
const B2_ALAN = {
  "Evard's Black Tentacles": k => ({ ne: k ? ['son', 'giris'] : ['bas', 'giris'], yet: k ? 'STR' : 'DEX', par: () => [['3d6', 'ezme']], durum: 'Kısıtlanmış', engelli: !k }),
  'Sleet Storm': k => ({ ne: ['bas', 'giris'], yet: 'DEX', durum: 'Yerde', kons: k ? 'yitir' : 'kurtar' }),
  'Stinking Cloud': k => ({ ne: ['bas'], yet: 'CON', zehir: true, durum: k ? 'Zehirlenmiş' : '', not: k ? 'bu tur eylem ve bonus eylem yok' : 'öğürüyor: bu tur eylemini yitirir' }),
  "Jallarzi's Storm of Radiance": () => ({ ne: ['son', 'giris'], yet: 'CON', yari: true, par: f => [[`${2 + f}d10`, 'ışıma'], [`${2 + f}d10`, 'gök gürültüsü']], ic: ['Kör', 'Sağır'] }),
  "Yolande's Regal Presence": () => ({ ne: ['son', 'giris'], yet: 'WIS', yari: true, par: f => [[`${4 + f}d6`, 'psişik']], durum: 'Yerde', secici: true }),
  'Guardian of Faith': () => ({ ne: ['bas', 'giris'], yet: 'DEX', yari: true, sabit: [20, 'ışıma'], kota: 60, secici: true }),
  'Wall of Fire': () => ({ ne: ['son', 'giris'], par: f => [[`${5 + f}d8`, 'ateş']] }),
  'Conjure Elemental': k => (k ? { ne: ['bas', 'giris'], yet: 'DEX', par: f => [[`${8 + f}d8`, '']], durum: 'Kısıtlanmış', element: true, tekKisi: true } : null),
  'Hunger of Hadar': k => ({ ne: ['bas', 'son'], ayri: true, par: (f, ol) => (ol === 'bas' ? [[`${2 + (k ? f : 0)}d6`, 'soğuk']] : [[`${2 + (k ? f : 0)}d6`, 'asit']]), yetSon: 'DEX', ic: ['Kör'] }),
};
const b2AlanT = ad => (Object.prototype.hasOwnProperty.call(B2_ALAN, ad) ? B2_ALAN[ad](SURUM24.k24) : null);
{ const _ab = alanBilgi; alanBilgi = function (ad) {
  if (ad === "Evard's Black Tentacles") return { sekil: 'kup', ft: 20, kendi: false }; if (ad === 'Wall of Fire') return { sekil: 'cizgi', ft: 60, gen: 5, kendi: false }; if (ad === 'Guardian of Faith') return { sekil: 'daire', ft: 10, kendi: false };
  if (ad === 'Conjure Elemental') return SURUM24.k24 ? { sekil: 'daire', ft: 10, kendi: false } : null; return _ab.apply(this, arguments);
}; }
let b2Tanimda = false; // alanTanim zarı okurken yapılış kurtarması kısılmasın
{ const _at = alanTanim; alanTanim = function (ad, sv, kz) { const e = b2Tanimda; b2Tanimda = true; let v; try { v = _at.apply(this, arguments); } finally { b2Tanimda = e; } v.b2kz = +kz || 13; v.b2sv = +sv || 0; if (b2AlanT(ad)) { v.hasar = null; v.hasar2 = null; if (b2AlanT(ad).element) v.b2n = KO_SECIM[ad] || 1; } return v; }; }
/* alan haritaya konduysa yapılınca kurtarma / hasar olmayan büyüler */
const b2Alanda = ad => !b2Tanimda && (KR_DM ? (dm.ini.spB || {}).alanAd === ad && !!(dm.ini.spB || {}).alanHucre : !!OZ._alanSon && OZ._alanSon.ad === ad);
{ const _bd = krBuyuDuzelt; krBuyuDuzelt = function (ad) {
  const r = _bd.apply(this, arguments), k = SURUM24.k24; if (ad === 'Sleet Storm' && !b2Alanda(ad)) return Object.assign(r, { yet: 'DEX', durumlar: ['Yerde'] });
  if ((['Stinking Cloud', 'Guardian of Faith', 'Hunger of Hadar'].includes(ad) || (!k && ['Spirit Guardians', 'Cloudkill', "Evard's Black Tentacles"].includes(ad))) && b2Alanda(ad)) return Object.assign(r, { yet: '', zar: '', durumlar: [], tekrar: false, yari: false }); return r;
}; }
if (!KR_DM) OZ_HASAR_ATLA.push('Sleet Storm', 'Guardian of Faith');
/* haritasız oynarken: içeridekilere elle */
Object.assign(YAN_SUREN, {
  'Sleet Storm': { L: c => [{ yazi: '🌨 İçindekiler: ÇEV', eko: '', hedef: true, not: 'Harita kullanmıyorsan: alana giren ya da turuna orada başlayan', is: c2 => { krGiris(c2, { ad: '🌨 Sleet Storm', yet: 'DEX', kz: b2KZ(c, 'Sleet Storm'), durumlar: ['Yerde'], buyu: 'Sleet Storm', not: SURUM24.k24 ? 'başaramayan konsantrasyonunu da yitirir' : 'konsantre olan ayrıca DAY kurtarması atar' }); } }] },
  'Stinking Cloud': { L: c => [{ yazi: '🤢 İçindekiler: DAY', eko: '', hedef: true, not: 'Harita kullanmıyorsan: turuna orada başlayan', is: c2 => { krGiris(c2, { ad: '🤢 Stinking Cloud', yet: 'CON', kz: b2KZ(c, 'Stinking Cloud'), durumlar: SURUM24.k24 ? ['Zehirlenmiş'] : [], buyu: 'Stinking Cloud', not: 'başaramayan bu tur eylemini yitirir' }); } }] },
});

if (KR_DM) {
  const yaz = (kim, ne, detay, toplam) => kayitEkle({ kim, ne, detay: detay || '', toplam: toplam ?? '✨', oyuncu: true });
  const satirIe = b2SatirIe, kisi = ie => { const k = ie && ie.kid && kBul(ie.kid); return k ? { k, ad: k.ch.ad } : ie ? { x: ie, ad: ie.ad } : null; }, DL = h => (h.k ? kDurum(h.k).durumlar : h.x.durumlar) || [];
  const kurAt = (h, yet, kz, buyu, D) => (h.k ? krDmKurtarma(h.k, yet, kz, { buyu, durumlar: D || [] }) : b2Icinde(buyu, 0, () => canavarKurtarma(h.x, yet, kz, true, D || []))), gor = r => `${r.detay}${r.oto ? '' : ' = ' + r.toplam}`;

  /* --- alan kaydı: KZ ve seviye saklanır; Daylight karanlığı dağıtır */
  { const _ae = alanEkle; alanEkle = function (v, sahip) {
    const z = _ae.apply(this, arguments); if (!z) return z; const T = b2AlanT(z.ad); z.b2kz = Math.max(1, Math.min(40, parseInt(v.b2kz) || 13)); z.b2sv = Math.max(b2Taban(z.ad), Math.min(9, parseInt(v.b2sv) || 0));
    if (T) { z.b2 = 1; z.hasar = null; z.hasar2 = null; z.b2n = Math.max(1, Math.min(4, parseInt(v.b2n) || 1)); if (T.kota) z.kota = T.kota; z.not = `${sahip || ''}${z.kons ? ' · konsantrasyon sürdükçe' : ` · ${z.kalanTur} tur`}${T.yet ? ` · KZ ${z.b2kz} ${YETENEK_KISA[T.yet]}` : ''} · ${T.ne.map(x => ({ bas: 'tur başında', son: 'tur sonunda', giris: 'girince' }[x])).join(', ')}`; }
    if (z.ad === 'Daylight') { const J = hrDmJetonlar(), S = new Set(alanHucre(z, J).map(c => c.join())); alanListe().filter(a => a.ad === 'Darkness' && (+a.b2sv || 2) <= 3 && alanHucre(a, J).some(c => S.has(c.join()))).forEach(a => { alanSil(a.id, true); yaz(sahip, '☀ Daylight karanlığı dağıttı', `${a.sahip}: Darkness`); window.b2KonsBitir(a.sahipEsId || 'dm', a.sahip, 'Darkness'); }); }
    icDenetle(); return z;
  }; }
  function tetik(z, h, olay, neden) {
    const T = b2AlanT(z.ad); if (!T || !T.ne.includes(olay) || (z.takip && z.takip === h.ad)) return; if (T.secici && !!h.k === !!z.sahipEsId) return; const key = `${dm.ini.tur}:${dm.ini.sira}${T.ayri ? olay : ''}`; z.tetik = z.tetik || {}; if (z.tetik[h.ad] === key) return; if (gvEngel(h, z.sahip, z.ad)) return;
    if (h.x && h.x.hp != null && h.x.hp <= 0) return; if (T.tekKisi && b2Herkes().some(q => (dm.ini.dotlar || []).some(d => d.ad === z.ad && d.hedef === (q.k ? 'k:' + q.k.id : 'm:' + q.ad)))) return; z.tetik[h.ad] = key;
    const f = b2Fark(z.ad, z.b2sv), bagli = T.engelli && DL(h).includes('Kısıtlanmış') && ((h.x && (h.x.buyuDurum || []).some(q => q.buyu === z.ad)) || (h.k && (koOyun(h.k.ch).b2ev === z.id))), yet = T.yetSon && olay === 'son' ? T.yetSon : T.yetSon ? '' : T.yet;
    let r = null; if (yet && !bagli) { const bag = T.zehir && (etkiBagisik(h, 'Zehirlenmiş') || b2TurRe(h.x, /yapı|ölümsüz/i)); r = bag ? { basari: true, toplam: '—', detay: 'zehre bağışık', oto: 1 } : kurAt(h, yet, z.b2kz, z.ad, T.durum ? [T.durum] : []); }
    const kaldi = !!r && r.basari, yz = []; if (r) yz.push(`KZ ${z.b2kz} ${YETENEK_KISA[yet]}: ${gor(r)} → ${kaldi ? 'kurtardı' : 'kurtaramadı'}`); if (bagli) yz.push('zaten kısıtlı: kurtarma yok');
    let P = T.sabit ? [T.sabit] : T.par ? T.par(f, olay).map(([zr, tur]) => { const a = ozIfade(zr); yz.push(a.detay); return [a.toplam, tur || ['yıldırım', 'gök gürültüsü', 'ateş', 'soğuk'][z.b2n - 1]]; }) : []; if (kaldi) P = T.yari && !dsHalka(h) ? P.map(([n, t]) => [Math.floor(n / 2), t]) : []; const top = P.reduce((t, p) => t + p[0], 0); let mk = 0;
    if (top) { const dv = hasarVer(h, top, { parca: P, buyu: true, buyuAd: z.ad, kim: z.sahip === h.ad ? '' : z.sahip }); mk = dv.mk; yz.push(`${P.map(p => p.join(' ')).join(' + ')}${dv.not} · kalan CP ${dv.kalan ?? '?'}`); }
    const ver = []; if (!kaldi && T.durum && !bagli && !etkiBagisik(h, T.durum)) { const es = z.sahipEsId || 'dm'; if (h.x) ver.push(...buyuDurumVer(h.x, [T.durum], { buyu: z.ad, esId: es, kim: z.sahip, yet: T.element ? '' : yet, kz: z.b2kz, tekrar: false, kons: T.durum !== 'Yerde' && !!z.kons, sv: z.b2sv })); else { hedefDurum(h, T.durum, true); if (DL(h).includes(T.durum)) { ver.push(T.durum); if (T.durum === 'Kısıtlanmış') koOyun(h.k.ch).b2ev = z.id; if (z.ad === 'Stinking Cloud') krBitisEkle(satirIe(h), T.durum, z.ad, z.sahip); } }
      if (z.ad === 'Stinking Cloud') ((satirIe(h) || {}).krBit || []).forEach(q => { if (q.buyu === z.ad) q.n = 1; }); // bu turun sonunda biter
      if (T.element) { b2Icinde(z.ad, z.b2sv, () => { const s0 = KO_SECIM[z.ad]; KO_SECIM[z.ad] = z.b2n; const B0 = ES._kurBaglam; ES._kurBaglam = null; krTekrarEtki(h, z.ad, z.b2kz, es, z.sahip, z.b2sv); KO_SECIM[z.ad] = s0; ES._kurBaglam = B0; }); } }
    if (!kaldi && T.kons === 'yitir') yitir(h, z.ad); if (T.kons === 'kurtar') konsKur(h, z);
    yaz(h.ad, `${z.ikon} ${z.ad} (${neden})${top || mk ? `: ${mk} hasar` : ''}${ver.length ? ' · ' + ver.join(', ') : ''}${!kaldi && T.not ? ' · ' + T.not : kaldi && !top ? ': kurtardı' : ''}`, yz.join(' · '), mk || (kaldi ? '✓' : '✗')); ES.cizBekle = true;
    if (z.kota != null && mk) { z.kota -= mk; if (z.kota <= 0) { alanSil(z.id, true); yaz(z.sahip, `${z.ikon} ${z.ad} kayboldu`, '60 hasar verdi', '⏱'); } }
  }
  const yitir = (h, ad) => { const b = h.k ? koOyun(h.k.ch).kons : h.x.kons; if (!b) return; window.b2KonsBitir(h.k ? h.k.ch.esId : 'dm', h.ad, b); yaz(h.ad, `🧠 ${b}: konsantrasyon bitti`, ad, '✗'); };
  const konsKur = (h, z) => { const b = h.k ? koOyun(h.k.ch).kons : h.x.kons; if (!b) return; const r = kurAt(h, 'CON', z.b2kz, z.ad); yaz(h.ad, `🧠 ${z.ad}: konsantrasyon ${r.basari ? 'korundu' : 'bozuldu'}`, `KZ ${z.b2kz} DAY: ${gor(r)}`, r.basari ? '✓' : '✗'); if (!r.basari) yitir(h, z.ad); };
  window.b2AlanTetik = tetik;
  { const _at = alanTetikle; alanTetikle = function (zaman, ie) { const r = _at.apply(this, arguments); if (!ie) return r; const J = hrDmJetonlar(), j = J.find(t => t.ad === ie.ad), h = kisi(ie); if (j && h) alanListe().filter(z => z.b2 && alanIcinde(z, j, J)).forEach(z => tetik(z, h, zaman, zaman === 'bas' ? 'tur başı' : 'tur sonu')); return r; }; }
  { const _tf = tpFirsatKontrol; tpFirsatKontrol = function (J, ad, eski) {
    const r = _tf.apply(this, arguments); try { const j = eski && J.find(z => z.ad === ad), o = j && Object.assign({}, j, { x: eski[0], y: eski[1] }), h = j && hedefAdla(ad); if (h && (h.k || h.x)) alanListe().filter(z => z.b2 && alanIcinde(z, j, J) && !alanIcinde(z, o, J)).forEach(z => tetik(z, h, 'giris', 'alana girdi')); icDenetle(); } catch (e) { console.warn(e); } return r;
  }; }
  /* içerideyken süren durumlar (Kör, Sağır) */
  function icDenetle() {
    const Z = alanListe().filter(z => z.b2 && b2AlanT(z.ad).ic), H = b2Herkes(); if (!Z.length && !H.some(h => (etkiSahip(h) || {}).b2ic)) return false; const J = Z.length ? hrDmJetonlar() : []; let d = false;
    H.forEach(h => { const o = etkiSahip(h); if (!o) return; const j = J.find(t => t.ad === h.ad), ol = [...new Set(Z.filter(z => j && !j.bekle && alanIcinde(z, j, J)).flatMap(z => b2AlanT(z.ad).ic))], es = o.b2ic || []; es.filter(x => !ol.includes(x)).forEach(x => { hedefDurum(h, x, false); d = true; }); const yeni = ol.filter(x => !es.includes(x) && !DL(h).includes(x) && !etkiBagisik(h, x)); yeni.forEach(x => { hedefDurum(h, x, true); d = true; }); const kal = es.filter(x => ol.includes(x)).concat(yeni); if (kal.length) o.b2ic = kal; else delete o.b2ic; }); return d;
  }
  /* Evard'dan kısıtlanan oyuncu: alan kalkınca çözülür */
  const evBitir = () => { let d = false; dm.karakterler.forEach(k => { const o = koOyun(k.ch); if (!o.b2ev || alanListe().some(z => z.id === o.b2ev)) return; delete o.b2ev; hedefDurum({ k, ad: k.ch.ad }, 'Kısıtlanmış', false); d = true; }); return d; };
  /* alan taşıma: Conjure Animals (5.5), Cloudkill */
  const TASI = ad => ad === 'Cloudkill' || (SURUM24.k24 && ad === 'Conjure Animals');
  { const _lh = alanListeHTML; alanListeHTML = function () { const h = _lh.apply(this, arguments), L = alanListe().filter(z => !z.takip && TASI(z.ad)); return h + L.map(z => `<div class="sp-satir"><small>${z.ikon} ${esc(z.ad)}${z.ad === 'Cloudkill' ? ' (sahibinin tur başında 10 ft uzaklaşır)' : ' (sahibinin turunda en çok 30 ft)'}:</small> ${[['←', -1, 0], ['↑', 0, -1], ['↓', 0, 1], ['→', 1, 0]].map(([y, a, b]) => `<button type="button" class="dugme kucuk" data-b2-tasi="${esc(z.id)}|${a}|${b}" title="5 ft kaydır">${y}</button>`).join('')}</div>`).join(''); }; }
  window.b2AlanTasi = function (id, dx, dy) {
    const z = alanListe().find(a => a.id === id); if (!z) return; const J = hrDmJetonlar(), once = J.filter(j => alanIcinde(z, j, J)).map(j => j.ad), Y = z.hucreler.map(([x, y]) => [x + dx, y + dy]); if (Y.some(c => c[0] < 0 || c[1] < 0)) return; z.hucreler = Y;
    if (z.hasar && SURUM24.k24) J.filter(j => !once.includes(j.ad) && !j.bekle && alanIcinde(z, j, J)).forEach(j => alanTetik(z, j.ad, 'alan üstüne geldi')); dmKaydet(); hrDmYenile(); ES.cizBekle = true; kayitCiz();
  };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-b2-tasi]'); if (!b) return; e.stopPropagation(); const [id, x, y] = b.dataset.b2Tasi.split('|'); b2AlanTasi(id, +x, +y); }, true);

  /* --- kurtaramayana etki: büyülenemeyen etkilenmez; Dispel Evil sürgünü; Phantasmal Killer'ın dezavantajı */
  { const _kt = krTekrarEtki; krTekrarEtki = function (h, ad, kz, esId, kim) {
    if (ad === B2_DESEN && etkiBagisik(h, 'Büyülenmiş')) return false; if (ad === B2_KOVMA) { krEtkiVer(h, 'Banishment', esId, kim, { n: 9 }, false); return true; } if (ad === B2_VEBA && etkiBagisik(h, 'Zehirlenmiş')) return false;
    const r = _kt.apply(this, arguments); if (r && ad === B2_KATIL && SURUM24.k24) yanKur(h, B2_KATIL, { kim, esId, kons: true }); return r;
  }; }
  { const _ek = etkiKurH; etkiKurH = function (h, E) {
    if (E && E.ad === B2_STATIK) Object.assign(E, { zar: '1d6', turler: ['saldiri', 'kontrol'], eksi: true, kalanTur: 10 });
    if (E && E.ad === B2_VEBA && E.kz2 == null) { if (etkiBagisik(h, 'Zehirlenmiş')) return undefined; E.kz2 = +E.krKz || +E.n || 13; if (!SURUM24.k24) E.n = 0; delete E.krYet; delete E.krKz; E.b = 0; E.f = 0; E.kalanTur = 99999; hedefDurum(h, 'Zehirlenmiş', true); }
    return _ek.apply(this, arguments);
  }; }
  /* --- mesajlar */
  { const _ev = tpDmEtkiVer; tpDmEtkiVer = function (b, m) {
    if (!['b2Surgun', 'b2Temiz', 'b2Tele'].includes(m.tur)) return _ev.apply(this, arguments); const k = esDmKarakter(b.esId), h = hedefAdla(String((m.hedef || [])[0] || '')); if (!k || !h) return undefined; ES.cizBekle = true; const kim = k.ch.ad;
    if (m.tur === 'b2Temiz') { ['Büyülenmiş', 'Korkmuş'].forEach(d => { if (!DL(h).includes(d)) return; if (h.x) h.x.buyuDurum = (h.x.buyuDurum || []).filter(z => z.d !== d); hedefDurum(h, d, false); }); yaz(kim, `🚪 ${B2_KOVMA} → ${h.ad}: büyülenme ve korku kalktı`); return undefined; }
    if (m.tur === 'b2Surgun') { b2SurgunBak(h, b.esId, kim, Math.max(0, Math.min(40, +m.kz || 0))); return undefined; }
    teleBak(h, Math.max(-10, Math.min(60, Math.floor(+m.toplam) || 0)), b.esId, kim); return undefined;
  }; }
  /* 2014 Telekinesis: kontrol karşılaştırması */
  function teleBak(h, t, esId, kim) {
    const y = h.x && h.x.yad && yaratikBul(h.x.yad), g = ozZar(20), n = g + (h.k ? hesaplaK(h.k).mod.STR : y ? yMod(y.puan[0]) : 0), ok = t > n; if (ok) { if (h.x) buyuDurumVer(h.x, ['Kısıtlanmış'], { buyu: 'Telekinesis', esId, kim, yet: '', kz: 0, tekrar: false, kons: true }); else hedefDurum(h, 'Kısıtlanmış', true); }
    yaz(h.ad, `🖐 Telekinesis: ${t} - ${n} → ${ok ? 'tutuldu, Kısıtlanmış' : 'direndi'}`, `GÜÇ kontrolü d20[${g}]${isaret(n - g)}`, ok ? '✗' : '✓');
  }
  /* Banishing Smite: 50 ya da az CP'de sürgün */
  window.b2SurgunBak = function (h, esId, kim, kz) {
    const ad = 'Banishing Smite', hp = tpDmHedefHP(h); if (hp == null || hp > 50 || hp <= 0) { yaz(h.ad, `${ad}: sürgün yok`, hp > 50 ? '50\'den çok CP\'si var' : '', '—'); return; } const r = kz ? kurAt(h, 'CHA', kz, ad) : null;
    if (!r || !r.basari) krEtkiVer(h, ad, esId, kim, { sv: b2Sv(ad) }, true); yaz(h.ad, `🚪 ${ad}: ${!r || !r.basari ? 'sürüldü' : 'kurtardı'}`, r ? `KZ ${kz} KAR: ${gor(r)}` : '50 ya da az CP: kurtarma yok', !r || !r.basari ? '✗' : '✓');
  };

  /* --- tür kısıtları */
  { const _ck = canavarKurtarma; canavarKurtarma = function (ie, yet, kz) {
    const b = (YAN_KB || {}).buyu || (b2Baglam || {}).ad || '', y = ie && ie.yad ? yaratikBul(ie.yad) : null, t = y ? String(y.tur) : '', ol = n => ({ toplam: '—', basari: true, detay: `(${n})`, oto: n, nat: null });
    if (y && b === 'Dominate Beast' && !yaratikHayvan(y)) return ol('hayvan değil'); if (y && b === 'Dominate Person' && !/insansı/i.test(t)) return ol('insansı değil'); if (y && b === 'Hold Monster' && !SURUM24.k24 && /ölümsüz/i.test(t)) return ol('ölümsüz: etkisiz');
    const r = b === 'Blight' && SURUM24.k24 && /bitki/i.test(t) ? { toplam: '—', basari: false, detay: '(bitki: otomatik başarısız)', oto: 'bitki', nat: null } : _ck.apply(this, arguments); if (b === 'Blight') ie.b2soldur = { b: r.basari, sv: b2Sv(b), t: Date.now() }; return r;
  }; }
  { const _hv = hasarVer; hasarVer = function (h, mk, b) {
    if (mk > 0 && b && (b.buyuAd || (b.buyu && (YAN_KB || {}).buyu)) === 'Blight' && !SURUM24.k24 && h.x) { if (b2TurRe(h.x, /ölümsüz|yapı/i)) return { mk: 0, not: ' · ölümsüz ve yapıya etkisiz', kalan: h.x.hp }; const q = h.x.b2soldur; if (q && b2TurRe(h.x, /bitki/i)) { const n = (8 + b2Fark('Blight', q.sv)) * 8; mk = q.b ? Math.floor(n / 2) : n; b = Object.assign({}, b, { parca: [[mk, 'nekrotik']] }); const r = _hv.call(this, h, mk, b); r.not += ' · bitki: en yüksek hasar'; return r; } }
    const r = _hv.call(this, h, mk, b);
    /* Vampiric Touch: verilen hasarın yarısı kadar iyileşme */
    if (r && r.mk > 1 && b && b.buyuAd === 'Vampiric Touch') { const x = dm.ini.liste[dm.ini.sira], v = (b.kim && hedefAdla(b.kim)) || kisi(x), n = Math.floor(r.mk / 2); if (v && v.ad !== h.ad) { hedefIyiles(v, n); yaz(v.ad, `🧛 Vampiric Touch: +${n} CP`, `verdiği ${r.mk} hasarın yarısı`, '+' + n); } } return r;
  }; }
  { const _hh = hedefHasar; hedefHasar = function (h) { return h && h.x ? b2Statik(h.x, () => _hh.apply(this, arguments)) : _hh.apply(this, arguments); }; }

  /* --- Fire Shield: yakından vurana 2d8 */
  { const _ka = etkiKarsi; etkiKarsi = function (h) { const a = _ka.apply(this, arguments), e = koE(etkiSahip(h), B2_ALEV); return e ? Object.assign({}, e, { b2fs: 1, asil: a }) : a; }; }
  { const _kv = etkiKarsiVur; etkiKarsiVur = function (e, h, v) {
    if (!e.b2fs) return _kv.apply(this, arguments); const ft = dmUzaklik(h.ad, v.ad), t = e.n === 2 ? 'soğuk' : 'ateş'; if (ft == null || ft <= 5) { const z = ozIfade('2d8'), dv = hasarVer(v, z.toplam, { parca: [[z.toplam, t]], buyu: true, buyuAd: B2_ALEV }); yaz(h.ad, `🔥 ${B2_ALEV} → ${v.ad}: ${dv.mk} ${t} hasarı`, `${z.detay} · yakından vurdu${dv.not} · kalan CP ${dv.kalan ?? '?'}`, dv.mk); }
    return e.asil ? _kv.call(this, e.asil, h, v) : undefined;
  }; }

  /* --- Otiluke's Resilient Sphere ve Antilife Shell */
  { const _ge = gvEngel; gvEngel = function (h, kim) { const r = _ge.apply(this, arguments); if (r || !h || !(h.k || h.x) || !kim || kim === h.ad) return r; const v = hedefAdla(kim); return koE(etkiSahip(h), B2_KURE) || (v && (v.k || v.x) && koE(etkiSahip(v), B2_KURE)) ? B2_KURE : r; }; }
  const KABUK = new Map(); // kabuk kurulurken içeride olanlar
  const kabukTara = () => b2Herkes().forEach(h => { const e = koE(etkiSahip(h), B2_KABUK); if (e && !KABUK.has(e.id)) KABUK.set(e.id, new Set(hrDmJetonlar().filter(j => { const f = dmUzaklik(h.ad, j.ad); return f != null && f <= 10; }).map(j => j.ad))); });
  const kabuk = (kim, h) => { if (kim.x && b2TurRe(kim.x, /ölümsüz|yapı/i)) return ''; kabukTara(); return b2Herkes().some(s => { const e = koE(etkiSahip(s), B2_KABUK); if (!e || s.ad === kim.ad || (s.ad !== h.ad && !((dmUzaklik(s.ad, h.ad) ?? 99) <= 10))) return false; return !KABUK.get(e.id).has(kim.ad); }) ? B2_KABUK : ''; };
  { const _ks = koSiginak; koSiginak = function (kim, h, ne) {
    if (h && kim && gvEngel(h, kim.ad, '') === B2_KURE) { yaz(h.ad, `🛡 ${B2_KURE}: ${ne || 'saldırı'} geçmedi`, 'küreden içeri ve dışarı bir şey geçmez', '🛡'); return true; }
    const x = kim && kim.x, a = x && x.yad && ((yaratikBul(x.yad) || {}).eylemler || []).find(q => q[0] === ne), yakin = a ? /yakın/i.test(a[1] || '') && a[2] != null : /yakın dövüş büyü saldırısı/i.test(String((BUYU_DETAY[ne] || [])[4] || '')); if (yakin && h && kabuk(kim, h)) { yaz(h.ad, `🛡 ${B2_KABUK}: ${kim.ad} uzanamadı`, `${ne}: canlılar 10 ft içine giremez`, '🛡'); return true; }
    return _ks.apply(this, arguments);
  }; }
  { const _ih = esIsabetHesapla; esIsabetHesapla = function (H, sd, esId) { const k = esId && esDmKarakter(esId), L = _ih.apply(this, arguments); if (!k) return L; L.forEach(s => { const yakin = Array.isArray(sd.yakin) ? sd.yakin.includes(s.ad) : sd.sald === 'melee', h = s.vurdu && yakin && hedefAdla(s.ad); if (h && kabuk({ k, ad: k.ch.ad }, h)) { s.vurdu = false; s.kritik = false; yaz(s.ad, `🛡 ${B2_KABUK}: ${k.ch.ad} uzanamadı`, 'canlılar 10 ft içine giremez', '🛡'); } }); return L; }; }

  /* --- sis biçimindeki yaratık saldıramaz, büyü yapamaz */
  { const _ky = krYapabilir; krYapabilir = function (ie) { if (ie && !ie.kid && koE(ie, B2_GAZ) && !confirm(`${ie.ad} sis biçiminde: saldıramaz ve büyü yapamaz.\n\nYine de yapsın mı?`)) return false; return _ky.apply(this, arguments); }; }
  { const _yi = etkiYaratikIsle; etkiYaratikIsle = function (x) { if (x && x.hp === 0 && koE(x, B2_GAZ)) x.etkiler = x.etkiler.filter(e => e.ad !== B2_GAZ); return _yi.apply(this, arguments); }; }
  /* Mislead: yaratık saldırınca görünür */
  { const _es = etkiSaldirdi; etkiSaldirdi = function (x) { const e = x && !x.kid && koE(x, B2_ALDAT); if (e) { x.etkiler = x.etkiler.filter(z => z !== e); etkiYaratikIsle(x); yaz(x.ad, '👁 Mislead: göründü', 'ikizi konsantrasyon sürdükçe kalır', '👁'); } return _es.apply(this, arguments); }; }
  /* yaratığın büyüsü: Slow, büyü yaptığı yuvaya göre Banishing Smite */
  { const _db = tpDmBuyu; tpDmBuyu = function () {
    const x = dm.ini.liste[dm.ini.sira], ad = String((dm.ini.spB || {}).ad || '').trim(), D = BUYU_DETAY[ad] || [], k = SURUM24.k24;
    if (x && !x.kid && dm._koTaze !== ad && koE(x, 'Slow') && /^1 eylem/i.test(D[0] || '') && (!k || /S/.test(D[2] || ''))) { if (x.b2yavas === ad) delete x.b2yavas; else { const z = ozZar(k ? 100 : 20), kotu = k ? z <= 25 : z >= 11; yaz(x.ad, `🐌 Slow: ${ad} ${kotu ? (k ? 'bozuldu' : 'gecikti: sıradaki turunun eylemiyle bitirir') : 'yapılabiliyor'}`, `${k ? 'd100' : 'd20'}[${z}]`, z); if (kotu) { if (!k) x.b2yavas = ad; ciz(); return undefined; } } }
    const n0 = dm.kayit[0], hv = (document.getElementById('sp-hedef') || {}).value, r = _db.apply(this, arguments); if (ad === 'Banishing Smite' && dm.kayit[0] !== n0 && x) { const h = hedefCoz(hv); if (h) b2SurgunBak(h, 'dm', x.ad, k ? +dm.ini.spB.kz || 13 : 0); } return r;
  }; }

  /* yaratığın yaptığı büyüler (kural_buyu1.js düzeni) */
  if (typeof B1_DM_BUYU !== 'undefined') {
    const kendi14 = K => (K.k24 ? {} : { kendi: true });
    Object.assign(B1_DM_BUYU, {
      'Animate Dead': () => ({ kendi: true }), 'Phantom Steed': () => ({ kendi: true }), 'Conjure Animals': kendi14, 'Conjure Woodland Beings': kendi14, 'Conjure Elemental': kendi14, 'Conjure Minor Elementals': () => ({ kendi: true, zar: '' }),
      'Contagion': K => (K.k24 ? {} : { vur: h => { krTekrarEtki(h, B2_VEBA, K.kz, 'dm', K.kim, K.sv); } }),
      'Grasping Vine': K => (K.k24 ? { vur: h => { if (!etkiBagisik(h, 'Yakalanmış')) hedefDurum(h, 'Yakalanmış', true); } } : {}),
      'Telekinesis': K => (K.k24 ? {} : { oto: h => teleBak(h, ozZar(20) + K.mod, 'dm', K.kim) }),
    });
  }

  /* --- tur olayları */
  const YON = ['kuzey', 'kuzeydoğu', 'doğu', 'güneydoğu', 'güney', 'güneybatı', 'batı', 'kuzeybatı'];
  function saskin(ie) {
    const h = kisi(ie), e = h && koE(etkiSahip(h), 'Confusion'); if (!e) return; const z = ozZar(10); let y;
    if (z === 1) y = `bütün hareketiyle ${YON[ozZar(8) - 1]} yönüne gider, eylem yapmaz`; else if (z <= 6) y = 'hareket etmez, eylem yapmaz'; else if (z <= 8) { const L = b2Herkes().filter(q => q.ad !== h.ad && dmUzaklik(h.ad, q.ad) != null && dmUzaklik(h.ad, q.ad) <= 5); y = L.length ? `rastgele hedef: ${L[ozZar(L.length) - 1].ad} için yakın dövüş saldırısı yapar, hareket etmez` : 'erimindeki rastgele birine yakın dövüş saldırısı yapar; kimse yoksa bir şey yapmaz'; } else y = 'serbestçe davranır';
    yaz(h.ad, `😵 Confusion: ${y}`, `d10[${z}]`, z);
  }
  /* Contagion: üç başarı biter, üç başarısızlık kalır */
  const vebaSay = (h, e, r) => { if (r.basari) e.b++; else e.f++; const bit = e.b >= 3; if (bit) { yanSil(h, e); hedefDurum(h, 'Zehirlenmiş', false); } yaz(h.ad, `🤢 ${B2_VEBA}: DAY ${r.basari ? 'başarılı' : 'başarısız'} (${e.b} başarı, ${e.f} başarısızlık)${bit ? ' → iyileşti' : e.f >= 3 ? ' → hastalık yerleşti: 7 gün' : ''}`, `${gor(r)} (KZ ${e.kz2})`, r.basari ? '✓' : '✗'); if (h.k) hesaplaK(h.k); };
  const veba = ie => { const h = kisi(ie), e = h && koE(etkiSahip(h), B2_VEBA); if (!e || e.f >= 3) return; if (h.k && tpTehdit({ k: h.k, ad: h.ad, zs: 10 }, { kim: e.kimden, ne: `🔁 ${B2_VEBA}`, buyu: '', seviye: 0, tur: 'kurtarma', yet: 'CON', kz: e.kz2, hasar: 0, durumlar: [], oyTekrar: { buyu: B2_VEBA, durumlar: [] } })) return; vebaSay(h, e, kurAt(h, 'CON', e.kz2, B2_VEBA)); };
  { const _ot = tpOyTekrarIsle; tpOyTekrarIsle = function (P, h, basari) { const r = _ot.apply(this, arguments); if (P && P.oyTekrar && P.oyTekrar.buyu === B2_VEBA && h && h.k) { const e = koE(koOyun(h.k.ch), B2_VEBA); if (e) vebaSay(h, e, { basari, toplam: '', detay: 'oyuncu attı', oto: 1 }); } return r; }; }
  { const _il = iniIlerle; iniIlerle = function () {
    try { veba(dm.ini.liste[dm.ini.sira]); } catch (e) { console.warn(e); } const r = _il.apply(this, arguments);
    try { const ie = dm.ini.liste[dm.ini.sira]; saskin(ie); if (ie) alanListe().filter(z => z.ad === 'Cloudkill' && z.sahip === ie.ad).forEach(z => yaz(ie.ad, `${z.ikon} Cloudkill 10 ft uzaklaşır`, 'alan listesindeki oklarla kaydırın', '→')); duzenle(); } catch (e) { console.warn(e); } return r;
  }; }
  /* eşleşen kaydı biten etkiler */
  function duzenle() {
    let d = evBitir(); d = icDenetle() || d;
    b2Herkes().forEach(h => { const e = koE(etkiSahip(h), B2_KATIL); if (e && !(dm.ini.dotlar || []).some(q => q.ad === B2_KATIL && q.hedef === (h.k ? 'k:' + h.k.id : 'm:' + h.ad))) { yanSil(h, e); d = true; } }); return d;
  }
  { const _k = tpEtkiKonsKontrol; tpEtkiKonsKontrol = function () { const r = _k.apply(this, arguments); let d = false; try { d = duzenle(); kabukTara(); } catch (e) { console.warn(e); } return r || d; }; }
  /* Fear: büyücüyü göremediği yerde turunu bitiren yeniden dener */
  { const _sp = siradakiPanel; siradakiPanel = function () { const r = _sp.apply(this, arguments), x = dm.ini.liste[dm.ini.sira], z = x && !x.kid && (x.buyuDurum || []).find(q => q.buyu === 'Fear' && q.kz); return z ? `<div class="sp-satir"><b>Fear:</b> <button type="button" class="dugme kucuk" data-b2-fear>🔁 Büyücüyü görmüyor: BİL kurtarması</button> <small>turunun sonunda</small></div>` + r : r; }; }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-b2-fear]'), x = b && dm.ini.liste[dm.ini.sira], z = x && (x.buyuDurum || []).find(q => q.buyu === 'Fear'); if (!z) return; e.stopPropagation(); const r = canavarKurtarma(x, z.yet || 'WIS', z.kz, true, ['Korkmuş']); yaz(x.ad, `Fear: BİL kurtarması → ${r.basari ? 'kurtuldu' : 'sürüyor'}`, `${gor(r)} (KZ ${z.kz})`, r.basari ? '✓' : '✗'); if (r.basari) krDurumBitir({ x, ad: x.ad }, 'Fear'); dmKaydet(); ciz(); }, true);
}
