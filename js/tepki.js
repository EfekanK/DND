/* Oyuncuya gelen saldırılar ve büyüler (çevrimiçi oturum).
   DM tarafı: canavar bağlı bir oyuncuya saldırınca ya da büyü / kurtarmalı eylem yapınca oyuncuya kart gönderir.
   Oyuncu tarafı: kart önce saldırı zarını (ZS'ye karşı), sonra hasarı gösterir; tepki seçenekleri sunar:
   kurtarma zarı, Counterspell, Shield, Tekinsiz Kaçınma. Sonuç DM'e döner, hasar / durum kendiliğinden uygulanır. */
'use strict';

const TP = { bekleyen: {}, kartlar: [] }; // DM: id -> bekleyen etki · oyuncu: ekrandaki kartlar
const tpYet = y => (typeof YETENEK_KISA !== 'undefined' && YETENEK_KISA[y]) || y;

/* hasar ifadesi ("8d6 ateş", "2d8 ezme & 4d6 soğuk", "1d6+2 delici") → { toplam, detay, tip } */
function tpZarAt(zar, kritik) {
  let toplam = 0; const detay = [], tip = [], parca = [];
  String(zar || '').split('&').map(x => x.trim()).filter(Boolean).forEach(p => {
    const m = /^(\d*d\d+(?:\s*[+\-−]\s*\d+)?|\d+)\s*(.*)$/.exec(p); if (!m) return;
    const r = ozIfade(m[1].replace(/\s/g, ''), kritik); if (!r) return;
    toplam += r.toplam; parca.push([r.toplam, m[2] || '']); detay.push(r.detay + (m[2] ? ' ' + m[2] : '')); if (m[2]) tip.push(m[2]);
  });
  return { toplam, detay: detay.join(' + '), tip: tip.join(' + '), parca };
}

/* ======================= DM tarafı ======================= */
function tpBaglanti(k) {
  const e = k && k.ch && k.ch.esId;
  if (!e || typeof ES === 'undefined' || !ES.dmMi || ES.durum !== 'acik') return null;
  for (const b of ES.baglantilar.values()) if (b.esId === e && b.conn && b.conn.open) return b;
  return null;
}
let TP_SAYAC = 0;
function tpId() { return 't' + Date.now().toString(36) + (++TP_SAYAC).toString(36) + Math.random().toString(36).slice(2, 6); }
function tpHid() { return 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

/* canavar saldırısı çözüldü → oyuncuya kart (isabet/ıska, hasar, tepki seçenekleri) */
/* direncin azalttığı miktar; çift türlü hasarda (ör. kesici + ateş) yalnızca uyan parça yarılanır */
const TP_FIZ = /ezme|ezici|delme|delici|kesi|kesme|bludg|pierc|slash/i;
const TP_DIRENC = { fiz: t => TP_FIZ.test(t), ayi: t => !/psiş|psych/i.test(t), ayi24: t => !/psiş|psych|güç|kuvvet|force|nekro|necro|ışı|radiant/i.test(t), kuvvetsiz: t => !/kuvvet|force|güç/i.test(t) };
const tpDirencMod = s => s.secim && s.secim('yabanOfke', 'ayi') ? 'ayi24' : s.secim && s.secim('totem', 'ayi') ? 'ayi' : 'fiz';
const tpDirencVar = (v, mod) => Array.isArray(v.parca) && v.parca.length && v.parca.every(p => p[2]) ? false : Array.isArray(v.parca) && v.parca.length > 1 ? tpDirencAz(v, mod) > 0 : TP_DIRENC[mod](`${v.hasarDetay || ''} ${v.tip || ''}${mod === 'fiz' ? ' ' + (v.ne || '') : ''}`);
function tpDirencAz(v, mod) {
  const tam = v.hasar - Math.floor(v.hasar / 2); if (Array.isArray(v.parca) && v.parca.length === 1 && v.parca[0][2]) return 0; if (!Array.isArray(v.parca) || v.parca.length < 2 || !TP_DIRENC[mod]) return tam;
  return Math.min(tam, v.parca.reduce((t, p) => t + (!p[2] && TP_DIRENC[mod](String(p[1])) ? (+p[0] || 0) - Math.floor((+p[0] || 0) / 2) : 0), 0));
}
function tpSaldiriBildir(h, v) {
  if (!h || !h.k) return;
  const b = tpBaglanti(h.k); if (!b) return;
  if (h._dir) { v = Object.assign({}, v, { parca: h._dir, hasarDetay: `${v.hasarDetay || ''} · 🛡 ${[...new Set(h._dir.filter(p => p[2]).map(p => p[1]))].join(', ')} direnci düşüldü` }); h._dir = null; }
  const id = tpId();
  TP.bekleyen[id] = { tur: 'saldiri', isabet: !!v.isabet, kid: h.k.id, esId: h.k.ch.esId, hedefAd: h.ad, hasar: v.hasar || 0, toplam: v.toplam, zs: v.zs, nat: v.nat, kim: v.kim, ne: v.ne, buyu: v.buyu || '', verilen: v.verilen || [], parca: v.parca || null };
  // eski, cevapsız saldırı kayıtlarını temizle
  Object.keys(TP.bekleyen).forEach(i => { const p = TP.bekleyen[i]; p.zaman = p.zaman || Date.now(); if (p.tur === 'saldiri' && Date.now() - p.zaman > 600000) delete TP.bekleyen[i]; });
  esGonder(b.conn, { t: 'tpSaldiri', id, kim: v.kim, ne: v.ne, buyu: v.buyu || '', toplam: v.toplam, nat: v.nat, detay: v.detay || '', zs: v.zs, isabet: !!v.isabet, kritik: !!v.kritik, hasar: v.hasar || 0, hasarDetay: v.hasarDetay || '', tip: v.tip || '', parca: v.parca || null, kalan: v.kalan ?? null, neden: v.neden || '' });
}

/* kurtarmalı etki / büyü → bağlı oyuncuya kart; cevap gelene kadar kayıtta "bekleniyor" satırı (elle uygulama düğmeleriyle) */
function tpTehdit(h, v) {
  const b = h && h.k && tpBaglanti(h.k); if (!b) return false;
  const id = tpId(); const hid = v.hasar > 0 ? tpHid() : null;
  const neYazi = v.tur === 'kurtarma' ? `KZ ${v.kz} ${tpYet(v.yet)} kurtarması bekleniyor` : v.buyu ? 'oyuncunun tepkisi bekleniyor' : 'bekleniyor';
  const satir = { kim: v.kim, ne: `${v.buyu ? '✨ ' + v.buyu + (v.seviye ? ` (${v.seviye}. sv)` : '') : v.ne} → ${h.ad}: ⏳ ${neYazi}`, detay: [v.hasarDetay, v.durumlar && v.durumlar.length ? 'başarısızsa ' + v.durumlar.join(', ') : ''].filter(Boolean).join(' · '), toplam: v.hasar > 0 ? v.hasar : '⏳' };
  if (hid) Object.assign(satir, { hid, hedef: [h.ad], hasar: v.hasar, parca: tpParca(v), buyu: !!v.buyu, buyuAd: v.buyu || '' });
  kayitEkle(satir);
  TP.bekleyen[id] = Object.assign({ kid: h.k.id, esId: h.k.ch.esId, hedefAd: h.ad, hid, satir: dm.kayit[0] }, v, { tur: 'tehdit', etki: v.tur });
  esGonder(b.conn, { t: 'tpTehdit', aura: typeof tpAura === 'function' ? tpAura(h) : 0, id, kim: v.kim, ne: v.ne || '', buyu: v.buyu || '', seviye: v.seviye || 0, etki: v.tur, yet: v.yet || '', kz: v.kz || 0, hasar: v.hasar || 0, hasarDetay: v.hasarDetay || '', tip: v.tip || '', yari: !!v.yari, durumlar: v.durumlar || [], tekrarD: v.oyTekrar ? v.oyTekrar.durumlar || [] : [], atak: v.atak ?? null });
  return true;
}
const tpParca = v => Array.isArray(v.parca) && v.parca.length ? v.parca : [[v.hasar, v.tip || v.hasarDetay || '']];
function tpUygula(P, h, mk0) {
  const dv = hasarVer(h, mk0, { parca: tpParca(P), buyu: !!P.buyu, buyuAd: P.buyu }), mk = dv.mk, kalan = dv.kalan; h._dir = null;
  if (P.satir) P.satir.oran = Object.assign(P.satir.oran || {}, { [h.ad]: mk0 ? mk / mk0 : 1 });
  if (P.satir && P.hid) { P.satir.uyg = Object.assign(P.satir.uyg || {}, { [h.ad]: mk }); P.satir.kalan = Object.assign(P.satir.kalan || {}, { [h.ad]: kalan }); }
  return dv;
}
function tpSonuc(b, id, metin, bitti = true) { esGonder(b.conn, { t: 'tpSonuc', id, metin, bitti }); }

/* oyuncunun cevabı */
function tpDmCevap(b, m) {
  if (m.secim === 'ilhamYeniden') {
    const C = (TP.cozulen || {})[m.id]; if (!C || C.P.esId !== b.esId || Date.now() - C.zaman > 900000) return;
    const k0 = kBul(C.P.kid); if (!k0) return; const h0 = { k: k0, ad: k0.ch.ad, zs: hesaplaK(k0).zs };
    if (C.mk) hedefGeri(h0, C.mk);
    C.durumlar.forEach(d => hedefDurum(h0, d, false));
    if (C.etki) { const o = k0.ch.oyun || {}; o.etkiler = (o.etkiler || []).filter(e => e.ad !== C.etki); }
    if (C.P.satir && C.satirNe != null) C.P.satir.ne = C.satirNe;
    if (C.P.satir) { if (C.P.satir.uyg) delete C.P.satir.uyg[h0.ad]; if (C.P.satir.kalan) delete C.P.satir.kalan[h0.ad]; }
    kayitEkle({ kim: h0.ad, ne: m.elmas ? (K24(k0.ch) ? '💎 Disiplinli Hayatta Kalan (1 odak)' : '💎 Elmas Ruh (1 ki)') + ': kurtarmayı yeniden atıyor — önceki sonuç geri alındı' : '✨ İlham: kurtarmayı yeniden atıyor — önceki sonuç geri alındı', detay: C.mk ? `${C.mk} hasar geri verildi` : '', toplam: '✨', oyuncu: true });
    delete TP.cozulen[m.id]; TP.bekleyen[m.id] = C.P;
    if (!m.elmas) { const o = k0.ch.oyun = k0.ch.oyun || {}; o.ilham = 0; }
    m = Object.assign({}, m, { secim: 'kurtarma' });
  }
  const P = TP.bekleyen[m.id]; if (!P || P.esId !== b.esId) return;
  const k = kBul(P.kid); if (!k) { delete TP.bekleyen[m.id]; return; }
  const h = { k, ad: k.ch.ad, zs: hesaplaK(k).zs };
  const elle = P.satir && P.satir.uyg && P.satir.uyg[h.ad] != null;
  if (elle) { delete TP.bekleyen[m.id]; tpSonuc(b, m.id, 'DM etkiyi zaten elle uyguladı.'); ES.cizBekle = true; return; }
  // oyuncunun bu tepki için harcadığı yuva: DM'in kopyasına da işle (eşzamanlı güncellemede kaybolmasın)
  if (m.yuva && /^oyun\.(yuva\.(\d|ark\d)|pakt|kaynak\.[A-Za-z]+)$/.test(String(m.yuva.yol)) && Number.isFinite(+m.yuva.deger)) {
    const o = k.ch.oyun = k.ch.oyun || {}; if (!o.yuva || Array.isArray(o.yuva)) o.yuva = Object.assign({}, o.yuva || {});
    yolAyarla(k.ch, m.yuva.yol, Math.max(+yolOku(k.ch, m.yuva.yol) || 0, Math.min(20, +m.yuva.deger)));
  }
  const sv = +(BUYU_BUL[P.buyu] || {}).seviye || 0; const buyuSv = Math.max(sv, +P.seviye || 0);

  if (m.secim === 'karsi' && P.tur === 'tehdit' && P.buyu && K24(k.ch)) { // 5.5: büyüyü yapan DAY kurtarması atar
    const s0 = hesaplaK(k), bl = tpBuyuBlok(s0, 'Counterspell'); const kz = (bl && bl.dc) || s0.buyuDC; const y = hedefAdla(P.kim);
    let z; if (y && y.x) z = canavarKurtarma(y.x, 'CON', kz, true); else { const a = 1 + Math.floor(Math.random() * 20); z = { toplam: a, basari: a >= kz, detay: `d20[${a}]` }; }
    kayitEkle({ kim: h.ad, ne: `✨ Counterspell → ${P.buyu}: ${z.basari ? 'büyücü kurtardı, büyü sürüyor' : 'büyü engellendi'}`, detay: `${P.kim || 'Büyücü'} DAY kurtarması ${z.detay} = ${z.toplam} (KZ ${kz})${z.basari ? '' : ' · 5.5: büyücünün yuvası harcanmaz'}`, toplam: z.basari ? '✗' : '🚫', oyuncu: true });
    if (!z.basari) { if (P.satir) { P.satir.ne = P.satir.ne.replace(/⏳.*$/, '🚫 Counterspell ile engellendi'); if (P.hid) P.satir.uyg = { [h.ad]: 0 }; } delete TP.bekleyen[m.id]; tpSonuc(b, m.id, `🚫 ${P.buyu} engellendi!`); }
    else { P.karsiDenendi = true; tpSonuc(b, m.id, `${P.kim || 'Büyücü'} DAY kurtarmasını tutturdu (KZ ${kz}). Büyü sürüyor.`, false); }
    ES.cizBekle = true; return;
  }
  if (m.secim === 'karsi' && P.tur === 'tehdit' && P.buyu) {
    const yuva = Math.min(9, Math.max(3, +m.seviye || 3));
    const kontrol = m.kontrol && Number.isFinite(+m.kontrol.toplam) ? +m.kontrol.toplam : null;
    const basari = yuva >= buyuSv || (kontrol !== null && kontrol >= 10 + buyuSv);
    kayitEkle({ kim: h.ad, ne: `✨ Counterspell (${yuva}. sv) → ${P.buyu}: ${basari ? 'büyü engellendi' : 'başarısız'}`, detay: yuva >= buyuSv ? 'yuva seviyesi yeterli' : `kontrol ${kontrol ?? '?'} vs KZ ${10 + buyuSv}${m.kontrol && m.kontrol.detay ? ' · ' + m.kontrol.detay : ''}`, toplam: basari ? '🚫' : '✗', oyuncu: true });
    if (basari) { if (P.satir) { P.satir.ne = P.satir.ne.replace(/⏳.*$/, '🚫 Counterspell ile engellendi'); if (P.hid) { P.satir.uyg = { [h.ad]: 0 }; } } delete TP.bekleyen[m.id]; tpSonuc(b, m.id, `🚫 ${P.buyu} engellendi!`); }
    else { P.karsiDenendi = true; tpSonuc(b, m.id, `Counterspell başarısız oldu (${kontrol ?? '?'} < ${10 + buyuSv}). Büyü sürüyor.`, false); }
    ES.cizBekle = true; return;
  }
  if (m.secim === 'kurtarma' && P.tur === 'tehdit' && P.etki === 'kurtarma' && Number.isFinite(+m.toplam)) {
    TP.satirNe0 = P.satir ? P.satir.ne : null;
    const basari = !m.oto && +m.toplam >= P.kz;
    const kac = !!m.kacinma && P.yet === 'DEX' && P.yari;
    let mk = basari && !P.kesin ? (P.yari && !(P.buyu && dsHalka(h)) ? Math.floor(P.hasar / 2) : 0) : P.hasar;
    if (kac) mk = basari ? 0 : Math.floor(P.hasar / 2);
    const dv = tpUygula(P, h, mk), kalan = dv.kalan; mk = dv.mk;
    const verilen = !basari ? (P.durumlar || []).filter(d => !etkiBagisik(h, d)) : [];
    verilen.forEach(d => hedefDurum(h, d, true));
    if (typeof tpOyTekrarIsle === 'function') tpOyTekrarIsle(P, h, basari, verilen);
    // Bane gibi kurtarmalı zar etkileri
    if (!basari && TP_BUFF[P.buyu] && TP_BUFF[P.buyu].kurtarmali && tpEtkiEkle(h, P.buyu, 'dm', P.kim)) verilen.push(`${P.buyu} (zarlarına −${TP_BUFF[P.buyu].zar})`);
    if (!basari && krTekrarEtki(h, P.buyu, P.kz, 'dm', P.kim)) verilen.push(P.buyu); if (basari && !P.oyTekrar) krBasariEtki(h, P.buyu, 'dm', P.kim);
    const sonucYazi = `${basari ? 'kurtardı' : 'kurtaramadı'}${mk ? ` · ${mk} hasar${kac ? ' (Kaçınma)' : ''}` : (P.hasar ? ' · hasar yok' + (kac ? ' (Kaçınma)' : '') : '')}${verilen.length ? ' · ' + verilen.join(', ') : ''}`;
    if (P.satir) P.satir.ne = P.satir.ne.replace(/⏳.*$/, (basari ? '✓ ' : '✗ ') + sonucYazi);
    kayitEkle({ kim: h.ad, ne: `${tpYet(P.yet)} kurtarması (KZ ${P.kz}) → ${sonucYazi}`, detay: (m.detay || '') + (m.oto ? ` · otomatik başarısız (${m.oto})` : '') + dv.not + (mk ? ` · kalan CP ${kalan ?? '?'}` : ''), toplam: +m.toplam, nat: +m.nat || null, oyuncu: true });
    TP.cozulen = TP.cozulen || {}; TP.cozulen[m.id] = { P, mk, durumlar: !basari ? (P.durumlar || []).slice() : [], etki: !basari && ((TP_BUFF[P.buyu] && TP_BUFF[P.buyu].kurtarmali) || (KR_TEKRAR[P.buyu] || {}).etki) ? P.buyu : '', satirNe: TP.satirNe0 != null ? TP.satirNe0 : null, zaman: Date.now() }; TP.satirNe0 = null;
    delete TP.bekleyen[m.id];
    tpSonuc(b, m.id, `${basari ? '✓ Kurtardın' : '✗ Kurtaramadın'}${mk ? ` — ${mk} hasar aldın${dv.not.includes('dirençli') ? ' (dirençlisin, yarısı)' : ''}` : P.hasar ? ' — hasar almadın' : ''}${verilen.length ? ` — artık ${verilen.join(', ')}` : ''}.`);
    ES.cizBekle = true; return;
  }
  if (m.secim === 'devam' && P.tur === 'tehdit') {
    delete TP.bekleyen[m.id];
    if (P.etki === 'saldiri') { // büyü saldırısı: şimdi at
      tpSonuc(b, m.id, '', true);
      const R = b1DmSaldiri({ x: dm.ini.liste.find(z => z.ad === P.kim && !z.kid), kim: P.kim, h, ad: P.buyu, atak: P.atak, kz: P.kz, etk: P.b1E || P, zar: P.zar, isin: P.b1Isin, durum: P.saldiranDurum });
      if (P.satir) P.satir.ne = P.satir.ne.replace(/⏳.*$/, R.isabet ? `isabet${R.mk ? ', ' + R.mk + ' hasar' : ''}` : R.mk ? `ıskaladı, ${R.mk} hasar` : 'ıskaladı');
      if (P.satir && P.hid) P.satir.uyg = { [h.ad]: R.mk };
    } else { // otomatik isabet eden etki (ör. Magic Missile) ya da hasarsız büyü
      const dv = tpUygula(P, h, P.hasar || 0), kalan = dv.kalan, mk = dv.mk;
      if (TP_BUFF[P.buyu] && !TP_BUFF[P.buyu].kurtarmali) tpEtkiEkle(h, P.buyu, 'dm', P.kim); // ör. NPC'nin Bless'i
      else if (!TP_BUFF[P.buyu]) etkiNpc(h, P.buyu, P.kim, P.seviye);
      if (P.satir) P.satir.ne = P.satir.ne.replace(/⏳.*$/, P.hasar ? `${mk} hasar` : 'etkilendi');
      if (P.hasar) kayitEkle({ kim: h.ad, ne: `${P.buyu || P.ne}: ${mk} hasar aldı`, detay: `kalan CP ${kalan ?? '?'}${dv.not}`, toplam: mk, oyuncu: true });
      tpSonuc(b, m.id, P.hasar ? `${mk} hasar aldın${dv.not.includes('dirençli') ? ' (dirençlisin, yarısı)' : ''}.` : 'Büyü sana etki etti.');
    }
    ES.cizBekle = true; return;
  }
  if (m.secim === 'shield') {
    // saldırıya karşı: ZS +5 ile ıskalıyorsa hasar geri; Magic Missile'e karşı: hasar yok
    if (P.tur === 'saldiri' && P.nat !== 20 && P.toplam < P.zs + 5) {
      hedefGeri(h, P.hasar); yEtkiGeri(P, h); tpZsEkle(h, 'Shield', 5);
      kayitEkle({ kim: h.ad, ne: `🛡 Shield → ${P.kim} ıskaladı (${P.toplam} < ZS ${P.zs + 5})`, detay: `${P.hasar} hasar geri alındı · ZS bir sonraki sırasına kadar +5`, toplam: '🛡', oyuncu: true });
      delete TP.bekleyen[m.id]; tpSonuc(b, m.id, `🛡 Shield: saldırı ıskaladı, ${P.hasar} hasar geri alındı.`);
    } else if (P.tur === 'tehdit' && P.buyu === 'Magic Missile') {
      tpZsEkle(h, 'Shield', 5);
      if (P.satir) { P.satir.ne = P.satir.ne.replace(/⏳.*$/, '🛡 Shield ile etkisiz'); if (P.hid) P.satir.uyg = { [h.ad]: 0 }; }
      kayitEkle({ kim: h.ad, ne: '🛡 Shield → Magic Missile etkisiz', detay: '', toplam: '🛡', oyuncu: true });
      delete TP.bekleyen[m.id]; tpSonuc(b, m.id, '🛡 Shield: füzeler etkisiz.');
    } else tpSonuc(b, m.id, 'Shield bu saldırıyı engellemeye yetmiyor.', P.tur === 'saldiri');
    ES.cizBekle = true; return;
  }
  if (m.secim === 'duellocu' && P.tur === 'saldiri') {
    const pb = Math.min(6, Math.max(2, +m.pb || 2));
    if (P.nat !== 20 && P.toplam < P.zs + pb) { hedefGeri(h, P.hasar); yEtkiGeri(P, h); kayitEkle({ kim: h.ad, ne: `🤺 Savunmacı Düellocu → ${P.kim} ıskaladı (${P.toplam} < ZS ${P.zs + pb})`, detay: `${P.hasar} hasar geri alındı`, toplam: '🤺', oyuncu: true }); tpSonuc(b, m.id, `🤺 Saldırı ıskaladı, ${P.hasar} hasar geri alındı.`); }
    else tpSonuc(b, m.id, 'Savunmacı Düellocu bu saldırıyı engellemeye yetmiyor.');
    delete TP.bekleyen[m.id]; ES.cizBekle = true; return;
  }
  if (m.secim === 'rebuke' && P.tur === 'saldiri') {
    const n = Math.min(9, Math.max(1, +m.seviye || 1)); const kz = Math.min(30, Math.max(8, +m.kz || 13));
    const ie = dm.ini.liste.find(z => z.ad === P.kim && !z.kid);
    const z = tpZarAt(`${n + 1}d10 ateş`, false);
    if (ie) {
      const c = canavarKurtarma(ie, 'DEX', kz, true); const dv = hasarVer({ x: ie, ad: ie.ad }, c.basari ? Math.floor(z.toplam / 2) : z.toplam, { parca: z.parca, buyu: true }); const mk = dv.mk, kalan = dv.kalan;
      kayitEkle({ kim: h.ad, ne: `🔥 Hellish Rebuke (${n}. sv) → ${ie.ad}: ${mk} ateş${c.basari ? ' (kurtardı, yarı)' : ''}`, detay: `${z.detay} · ÇEV ${c.detay} vs KZ ${kz}${dv.not} · kalan CP ${kalan ?? '?'}`, toplam: mk, oyuncu: true });
      tpSonuc(b, m.id, `🔥 ${ie.ad} ${c.basari ? 'kurtardı, yarı hasar' : 'kurtaramadı'}: ${mk} ateş hasarı.`);
    } else { kayitEkle({ kim: h.ad, ne: `🔥 Hellish Rebuke (${n}. sv) → ${P.kim}`, detay: `${z.detay} · KZ ${kz} ÇEV — DM uygular`, toplam: z.toplam, oyuncu: true }); tpSonuc(b, m.id, `🔥 ${z.toplam} ateş (KZ ${kz} ÇEV) — DM uygulayacak.`); }
    delete TP.bekleyen[m.id]; ES.cizBekle = true; return;
  }
  if (m.secim === 'direnc' && P.tur === 'saldiri' && P.isabet) {
    const geri = tpDirencAz(P, m.mod); hedefGeri(h, geri);
    kayitEkle({ kim: h.ad, ne: `${m.etiket ? String(m.etiket).slice(0, 30) : '😠 Öfke'} direnci → ${P.ne} hasarı ${geri} azaldı`, detay: `${P.hasar} yerine ${P.hasar - geri}`, toplam: P.hasar - geri, oyuncu: true });
    delete TP.bekleyen[m.id]; tpSonuc(b, m.id, `😠 Direnç: ${P.hasar - geri} hasar aldın.`); ES.cizBekle = true; return;
  }
  if (m.secim === 'tekinsiz' && P.tur === 'saldiri') {
    const geri = P.hasar - Math.floor(P.hasar / 2);
    hedefGeri(h, geri);
    kayitEkle({ kim: h.ad, ne: `🤸 Tekinsiz Kaçınma → ${P.ne} hasarı yarıya indi`, detay: `${P.hasar} yerine ${Math.floor(P.hasar / 2)}`, toplam: Math.floor(P.hasar / 2), oyuncu: true });
    delete TP.bekleyen[m.id]; tpSonuc(b, m.id, `🤸 Hasar yarıya indi: ${Math.floor(P.hasar / 2)}.`);
    ES.cizBekle = true; return;
  }
  if ((m.secim === 'parry' || m.secim === 'saptir' || m.secim === 'hzu') && P.tur === 'saldiri' && P.isabet) {
    const etk = m.secim === 'hzu' ? '🛡 Ağır Zırh Ustası' : m.secim === 'saptir' ? '🏹 Ok Saptırma' : '🛡 Parry';
    const az = Math.min(P.hasar, Math.max(0, Math.round(+m.azalt) || 0));
    hedefGeri(h, az);
    kayitEkle({ kim: h.ad, ne: `${etk} → ${P.ne} hasarı ${az} azaldı`, detay: `${m.detay || ''} · ${P.hasar} yerine ${P.hasar - az}`, toplam: P.hasar - az, oyuncu: true });
    delete TP.bekleyen[m.id]; tpSonuc(b, m.id, `${etk}: hasar ${az} azaldı (${P.hasar - az} aldın).`); ES.cizBekle = true; return;
  }
  if (m.secim === 'kesici' && P.tur === 'saldiri' && P.isabet) {
    const ek = Math.min(12, Math.max(1, Math.round(+m.ek) || 1));
    if (P.nat !== 20 && P.toplam - ek < P.zs) { hedefGeri(h, P.hasar); yEtkiGeri(P, h); kayitEkle({ kim: h.ad, ne: `🗣 Kesici Sözler → ${P.kim} ıskaladı (${P.toplam} − ${ek} < ZS ${P.zs})`, detay: `${m.detay || ''} · ${P.hasar} hasar geri alındı`, toplam: '🗣', oyuncu: true }); tpSonuc(b, m.id, `🗣 Saldırı ${P.toplam - ek}'e düştü ve ıskaladı, ${P.hasar} hasar geri alındı.`); }
    else { kayitEkle({ kim: h.ad, ne: `🗣 Kesici Sözler (−${ek}) yetmedi`, detay: m.detay || '', toplam: '✗', oyuncu: true }); tpSonuc(b, m.id, `🗣 Saldırı ${P.toplam - ek} oldu, yine isabet etti.`); }
    delete TP.bekleyen[m.id]; ES.cizBekle = true; return;
  }
  if (m.secim === 'savasIlham' && P.tur === 'saldiri' && P.isabet) {
    const ek = Math.min(12, Math.max(1, Math.round(+m.ek) || 1));
    { const o = k.ch.oyun || {}; const i = (o.etkiler || []).findIndex(e => e.tek && e.savas); if (i >= 0) o.etkiler.splice(i, 1); } // harcanan ilham zarı
    if (P.nat !== 20 && P.toplam < P.zs + ek) { hedefGeri(h, P.hasar); yEtkiGeri(P, h); kayitEkle({ kim: h.ad, ne: `🎵 Savaş İlhamı → ${P.kim} ıskaladı (${P.toplam} < ZS ${P.zs + ek})`, detay: `${m.detay || ''} · ${P.hasar} hasar geri alındı`, toplam: '🎵', oyuncu: true }); tpSonuc(b, m.id, `🎵 ZS ${P.zs + ek}: saldırı ıskaladı, ${P.hasar} hasar geri alındı.`); }
    else { kayitEkle({ kim: h.ad, ne: `🎵 Savaş İlhamı (+${ek} ZS) yetmedi`, detay: m.detay || '', toplam: '✗', oyuncu: true }); tpSonuc(b, m.id, `🎵 ZS ${P.zs + ek} yetmedi, saldırı yine isabet etti.`); }
    delete TP.bekleyen[m.id]; ES.cizBekle = true; return;
  }
  if (m.secim === 'riposte' && P.tur === 'saldiri' && !P.isabet) {
    kayitEkle({ kim: h.ad, ne: `⚔ Riposte → ${P.kim}`, detay: 'üstünlük zarı harcandı; saldırı oyuncunun zar kaydında', toplam: '⚔', oyuncu: true });
    delete TP.bekleyen[m.id]; ES.cizBekle = true; return;
  }
  if (m.secim === 'tamam' && P.tur === 'saldiri') delete TP.bekleyen[m.id];
}
/* canavar eylem metninden kurtaramayana verilen durum ("başarısız olursa yere düşer") */
function tpDurumBul(metin) {
  const t = String(metin || '').toLocaleLowerCase('tr-TR'); const i = t.search(/başarısız/); if (i < 0) return [];
  const cumle = t.slice(i).split(/başarılı|\.\s/)[0]; const L = [];
  (typeof BUYU_DURUM_RE !== 'undefined' ? BUYU_DURUM_RE : []).forEach(([re, d]) => { if (re.test(cumle) && !L.includes(d)) L.push(d); });
  return L.slice(0, 2);
}

/* DM'in sıradaki yaratıkla büyü yapması */
function tpDmBuyu() {
  const x = dm.ini.liste[dm.ini.sira]; const B = dm.ini.spB || {};
  const ad = String(B.ad || '').trim(); const bb = BUYU_BUL[ad];
  if (!bb) { alert('Büyü bulunamadı. Listeden seçin (İngilizce adıyla, ör. Fireball).'); return; }
  const sv = Math.max(bb.seviye, +B.sv || bb.seviye);
  const surer = Object.prototype.hasOwnProperty.call(BUYU_ETKI, ad) ? BUYU_ETKI[ad] : null; // Haste, Mage Armor, Blur… (etkiler.js)
  const etk = surer ? { durumlar: [] } : b1DmEtk(ad, sv, x); const d = String((BUYU_DETAY[ad] || [])[4] || '');
  const saldiri = !surer && !etk.saldiriZar && /büyü saldırısı/i.test(d), alanda = !!B.alanHucre && B.alanAd === ad;
  let hedefler;
  if (((surer && surer.kendi) || etk.kendi) && x) { const kx = x.kid && kBul(x.kid); hedefler = [kx ? { k: kx, ad: kx.ch.ad } : { x, ad: x.ad, zs: x.zs }]; }
  else if ((B.alan || []).length && B.alanAd === ad) hedefler = B.alan.map(a => { const h = hedefAdla(a); if (!h) return null; return Object.assign(h, { zs: h.k ? hesaplaK(h.k).zs : h.x.zs }); }).filter(Boolean);
  else if (B.hepsi) hedefler = dm.karakterler.filter(k => tpBaglanti(k)).map(k => ({ k, ad: k.ch.ad, zs: hesaplaK(k).zs }));
  else { const hv = (document.getElementById('sp-hedef') || {}).value || ''; dm.ini.sonHedef = hv; const h = hedefCoz(hv); hedefler = h ? [h] : []; }
  if (alanda && b1IlkYok(ad)) { hedefler = []; Object.assign(etk, { yet: '', zar: '', durumlar: [], saldiriZar: '' }); } // yalnız alan kurulur
  if (!hedefler.length && !alanda) { alert(B.hepsi ? 'Bağlı oyuncu yok.' : 'Önce hedef seçin.'); return; }
  const kz = +B.kz || 13, atak = B.atak === '' || B.atak == null ? 5 : +B.atak;
  const kim = x ? x.ad : 'DM';
  const rH = saldiri ? null : b1DmPay(etk, hedefler); // hedef başına ayrı zar (dartlar, Toll the Dead)
  let r = etk.zar && !saldiri && !rH ? tpZarAt(etk.zar, !!etk.krt) : null; // alan büyüsü: herkese aynı zar
  const yuvaNot = tpYaratikYuvaHarca(x, ad, bb.seviye ? sv : 0);
  kayitEkle({ kim, ne: `✨ ${ad}${sv > bb.seviye ? ` (${sv}. sv)` : ''} → ${hedefler.map(h => h.ad).join(', ') || 'alan'}`, detay: (etk.yet ? `KZ ${kz} ${tpYet(etk.yet)} kurtarması${etk.durumlar.length ? ' · başarısızsa ' + etk.durumlar.join(', ') : ''}` : saldiri ? `büyü saldırısı +${atak}` : '') + yuvaNot, toplam: r ? r.toplam : '✨' });
  if (x && !x.kid && !saldiri) b1Yapti(x, !(etk.yet || r || rH)); if (x && r) koBuyuZar(x, r);
  const T = TP_BUFF[ad], tekil = !(B.hepsi || ((B.alan || []).length && B.alanAd === ad));
  const HL = gvSuz(hedefler, kim, ad), ana = etk.saldiriZar ? HL.find(h => h.ad === (hedefCoz((document.getElementById('sp-hedef') || {}).value || '') || {}).ad) || HL[0] : null;
  HL.forEach(h => {
    if (rH && !(r = rH(h))) return;
    if (x && tekil && (etk.yet || saldiri || r) && koSiginak(x.kid ? hedefAdla(x.ad) : { x, ad: x.ad }, h, ad)) return;
    const ortak = { kim, ne: ad, buyu: ad, seviye: sv, zar: etk.zar, tip: r ? r.tip : '', parca: r ? r.parca || [[r.toplam, r.tip]] : null, durumlar: etk.durumlar, yari: etk.yari && !!etk.zar, kesin: !!etk.kesin, saldiranDurum: x ? x.durumlar || [] : [], b1E: etk };
    if (h === ana) ortak.b1Sal = { x, kim, ad, atak, kz, etk, zar: etk.saldiriZar, durum: ortak.saldiranDurum };
    if (etk.yet) {
      if (tpTehdit(h, Object.assign(ortak, { tur: 'kurtarma', yet: etk.yet, kz, hasar: r ? r.toplam : 0, hasarDetay: r ? r.detay : '' }))) return;
      if (ortak.b1Sal) b1DmSaldiri(Object.assign({ h }, ortak.b1Sal));
      if (h.x) { // canavar hedef: kurtarmayı burada at
        const c = canavarKurtarma(h.x, etk.yet, kz, true, etk.durumlar);
        const dv = hasarVer(h, c.basari && !etk.kesin ? (etk.yari && r && !dsHalka(h) ? Math.floor(r.toplam / 2) : 0) : (r ? r.toplam : 0), { parca: r ? r.parca || [[r.toplam, r.tip]] : [], buyu: true }); const mk = dv.mk, kalan = dv.kalan;
        const ver = !c.basari && etk.durumlar.length ? buyuDurumVer(h.x, etk.durumlar, { buyu: ad, esId: 'dm', kim, yet: etk.yet, kz, tekrar: etk.tekrar, kons: etk.kons }) : [];
        if (!c.basari && T && T.kurtarmali && tpEtkiEkle(h, ad, 'dm', kim)) ver.push(ad);
        if (!c.basari && krTekrarEtki(h, ad, kz, 'dm', kim)) ver.push(ad); if (c.basari) krBasariEtki(h, ad, 'dm', kim);
        kayitEkle({ kim: h.ad, ne: `${tpYet(etk.yet)} kurtarması (KZ ${kz}) → ${c.basari ? 'kurtardı' : 'kurtaramadı'}${mk ? ` · ${mk} hasar` : ''}${ver.length ? ' · ' + ver.join(', ') : ''}`, detay: `${c.detay}${dv.not}${mk ? ` · kalan CP ${kalan ?? '?'}` : ''}`, toplam: c.toplam, nat: c.nat });
      } else if (krBagsiz(h, ad, sv, etk, kz, kim, r)) return;
      else if (r) kayitEkle({ kim, ne: `${ad} → ${h.ad}: KZ ${kz} ${tpYet(etk.yet)} (oyuncu bağlı değil)`, detay: r.detay + ' — kurtarmaya göre uygulayın', toplam: r.toplam, hid: tpHid(), hedef: [h.ad], hasar: r.toplam, parca: r.parca || [[r.toplam, r.tip]], buyu: true, buyuAd: ad });
      else kayitEkle({ kim, ne: `${ad} → ${h.ad}: KZ ${kz} ${tpYet(etk.yet)} kurtarması (oyuncu bağlı değil)`, detay: etk.durumlar.length ? `kurtaramazsa ${etk.durumlar.join(', ')} — oyuncu zarı atsın, durumu karttan ekleyin` : 'oyuncu zarı atsın, sonucu elle uygulayın', toplam: '⏳' });
      return;
    }
    if (saldiri) {
      const isin = b1IsinPay(etk, HL, h); if (!isin) return;
      if (tpTehdit(h, Object.assign(ortak, { tur: 'saldiri', atak, kz, hasar: 0, b1Isin: isin }))) return;
      b1DmSaldiri({ x, kim, h, ad, atak, kz, etk, isin, durum: ortak.saldiranDurum }); // kural_buyu1.js
      return;
    }
    // otomatik isabet / hasarsız büyü
    if (surer && !(h.k && tpBaglanti(h.k))) { etkiNpc(h, ad, kim, sv); return; }
    if (tpTehdit(h, Object.assign(ortak, { tur: 'oto', hasar: r ? r.toplam : 0, hasarDetay: r ? r.detay : '' }))) return;
    if (T && !T.kurtarmali && tpEtkiEkle(h, ad, 'dm', kim)) kayitEkle({ kim: h.ad, ne: `✨ ${ad}: zarlarına +${T.zar}`, detay: T.turler.join(', '), toplam: '▲' });
    if (r && r.toplam) { const dv = hasarVer(h, r.toplam, { parca: r.parca || [[r.toplam, r.tip]], buyu: true, buyuAd: ad }); kayitEkle({ kim, ne: `✨ ${ad} → ${h.ad}: ${dv.mk} hasar`, detay: `${r.detay}${dv.not} · kalan CP ${dv.kalan ?? '?'}`, toplam: dv.mk }); }
    if (etk.oto) etk.oto(h, etk.K);
  });
}
function tpDmBuyuHTML(x, y) {
  const B = dm.ini.spB || {};
  // yaratığın büyü özelliğinden KZ / saldırı bonusu tahmini
  const oz = y ? (y.ozellikler || []).map(o => o.join(' ')).join(' ') : '';
  const kzT = /KZ\s*(\d+)/.exec(oz), atT = /([+-]\d+)\s*(?:ile\s*)?(?:isabet|büyü saldırı)/i.exec(oz) || /saldırı\S*\s*([+-]\d+)/i.exec(oz);
  const yb = y && tpYaratikBuyuListe(y).filter(a => BUYU_BUL[a]);
  const hizli = yb && yb.length ? `<div class="sp-satir sp-ybuyu"><small>${esc(x.ad)} büyüleri:</small> ${yb.map(a => `<button class="dugme kucuk${B.ad === a ? ' ana' : ''}" data-eylem="yBuyuSec" data-ad="${esc(a)}" data-kim="${esc(x.ad)}" data-yad="${esc(y.ad)}" title="${esc(String((BUYU_DETAY[a] || [])[4] || '').slice(0, 160))}">${esc(a)}${BUYU_BUL[a].seviye ? ` <small>${BUYU_BUL[a].seviye}</small>` : ''}</button>`).join(' ')}${(() => { const Bi = tpYaratikBuyuBilgi(y); const k = Object.keys(Bi.yuva); return k.length ? ` <small>· yuvalar: ${k.map(l => `${l}. sv ${(Bi.yuva[l] - ((x.buyuYuva || {})[l] || 0))}/${Bi.yuva[l]}`).join(', ')}</small>` : ''; })()}</div>` : '';
  const kz = B.kz ?? (kzT ? kzT[1] : 13), atak = B.atak ?? (atT ? atT[1].replace('+', '') : 5);
  return `${hizli}<div class="sp-satir sp-buyu">✨ Büyü: <input data-sp-b="ad" list="sp-buyu-liste" value="${esc(B.ad || '')}" placeholder="ör. Fireball" size="14">
    <label class="sp-al">sv <input data-sp-b="sv" type="number" min="0" max="9" value="${esc(B.sv ?? '')}" style="width:44px" title="Boş: büyünün kendi seviyesi"></label>
    <label class="sp-al">KZ <input data-sp-b="kz" type="number" min="1" max="30" value="${esc(kz)}" style="width:50px"></label>
    <label class="sp-al">Saldırı + <input data-sp-b="atak" type="number" min="-5" max="20" value="${esc(atak)}" style="width:50px"></label>
    <label class="sp-al" title="Seçili hedef yerine bağlı tüm oyunculara"><input type="checkbox" data-sp-b="hepsi"${B.hepsi ? ' checked' : ''}> tüm oyuncular</label>
    ${typeof alanBilgi === 'function' && alanBilgi(B.ad) ? `<button class="dugme kucuk" data-eylem="spAlan" title="Haritada alanı yerleştir; içinde kalanlar hedef olur">📐 Alanla hedefle</button>` : ''}
    <button class="dugme kucuk ana" data-eylem="spBuyu">✨ Yap</button>
    ${(B.alan || []).length ? `<div class="sp-alan">📐 Alandakiler (${B.alanAd ? esc(B.alanAd) : ''}): <b>${B.alan.map(esc).join(', ')}</b> <button class="dugme kucuk" data-eylem="spAlanSil" title="Alan hedeflerini temizle">✕</button></div>` : ''}
    <datalist id="sp-buyu-liste">${(typeof BUYULER !== 'undefined' ? BUYULER : []).map(b => `<option value="${esc(b.ad)}">`).join('')}</datalist></div>
    <details class="sp-yardim" data-katlanir="spYardim"${(dm.katlar || {}).spYardim ? ' open' : ''}><summary>❓ Nasıl uygulanır?</summary><p class="bilgi">Saldırı isabet ederse hasar kendiliğinden düşer. Kurtarma isteyen eylemde "Hedefe uygula" ya da "Yarısını uygula" deyin. Bağlı oyuncuya gelen büyüde oyuncunun ekranına seçenekler çıkar (kurtarma zarı, Counterspell, Shield); cevabı gelince hasar ve durum kendiliğinden uygulanır. Cevap gelmezse kayıttaki düğmelerle elle uygulayabilirsiniz.</p></details>`;
}
document.addEventListener('input', e => {
  const t = e.target; if (!t.dataset || !t.dataset.spB || typeof dm === 'undefined') return;
  dm.ini.spB = dm.ini.spB || {}; dm.ini.spB[t.dataset.spB] = t.type === 'checkbox' ? t.checked : t.value; dmKaydet();
});
document.addEventListener('change', e => {
  const t = e.target; if (!t.dataset || !t.dataset.spB || typeof dm === 'undefined') return;
  dm.ini.spB = dm.ini.spB || {}; dm.ini.spB[t.dataset.spB] = t.type === 'checkbox' ? t.checked : t.value; dmKaydet();
});

/* ======================= oyuncu tarafı ======================= */
function tpBaglam() { const c = typeof OZ !== 'undefined' && OZ.baglam && OZ.baglam(); return c || null; }
function tpBuyuBlok(s, ad) {
  return (s.tumBuyu || []).find(b => (b.seviyeli || []).some(x => x.ad === ad && (!(b.hazirlik === 'spellbook' || b.hazirlik === 'prepared') || x.hazir)) || (b.irkBuyuleri || []).some(x => x.ad === ad)) || null;
}
function tpOzellik(s, ad) { return (s.ozellikler || []).some(g => (g.liste || []).some(o => o.ad === ad)) || !!(s.secim && ((ad === 'Tekinsiz Kaçınma' && s.secim('avciUstun', 'tekinsiz')) || (ad === 'Kaçınma' && s.secim('avciUstun', 'kacinma')))); }
function tpBosYuvalar(c, s, min) { return ozYuvalar(c.ch, s, min).filter(y => y.kul < y.max); }
function tpYuvaHarca(c, s, seviye) {
  const y = tpBosYuvalar(c, s, seviye).sort((a, b) => a.seviye - b.seviye).find(z => z.seviye === seviye) || tpBosYuvalar(c, s, seviye)[0];
  if (!y) return null;
  c.ch.oyun = c.ch.oyun || {};
  if (!c.ch.oyun.yuva || Array.isArray(c.ch.oyun.yuva)) c.ch.oyun.yuva = Object.assign({}, c.ch.oyun.yuva || {});
  yolAyarla(c.ch, y.yol, y.kul + 1); y.deger = y.kul + 1; return y;
}
function tpOyMesaj(m) {
  if (m.t === 'tpMuttefik') { TP.kartlar = TP.kartlar.filter(k => !k.kapali); TP.kartlar.push({ id: m.id, tur: 'muttefik', v: m, asama: 1, zaman: Date.now(), sonuc: '', bitti: false, gonderildi: false }); tpCiz(); setTimeout(() => { const k = TP.kartlar.find(z => z.id === m.id); if (k && !k.gonderildi) { k.kapali = true; tpCiz(); } }, 20000); return; }
  if (m.t === 'tpSaldiri' || m.t === 'tpTehdit') {
    TP.kartlar = TP.kartlar.filter(k => !k.kapali && (!k.bitti || Date.now() - k.zaman < 30000));
    if (m.t === 'tpSaldiri' && !m.isabet) setTimeout(() => { const k = TP.kartlar.find(z => z.id === m.id); const c = tpBaglam(); if (k && !(c && !k.bitti && tpSecenekler(k, c, hesapla(c.ch)).length)) { k.kapali = true; tpCiz(); } }, 12000);
    TP.kartlar.push({ id: m.id, tur: m.t === 'tpSaldiri' ? 'saldiri' : 'tehdit', v: m, asama: 0, zaman: Date.now(), sonuc: '', bitti: false, gonderildi: false });
    tpCiz();
    if (m.t === 'tpSaldiri') setTimeout(() => { const k = TP.kartlar.find(z => z.id === m.id); if (k) { k.asama = 1; tpCiz(); } }, 1100);
    try { if (document.hidden && 'Notification' in window && Notification.permission === 'granted') new Notification('D&D: ' + (m.kim || 'Saldırı'), { body: m.buyu || m.ne || '' }); } catch (e) { /* yok */ }
  } else if (m.t === 'tpFirsat') { tpFirsatKart(m);
  } else if (m.t === 'tpSonuc') {
    const k = TP.kartlar.find(z => z.id === m.id); if (!k) return;
    if (m.metin) k.sonuc = m.metin;
    k.gonderildi = false; if (m.bitti) k.bitti = true; else k.karsiBitti = true;
    if (!m.metin && m.bitti) TP.kartlar = TP.kartlar.filter(z => z !== k); // büyü saldırısı: yeni saldırı kartı geliyor
    tpCiz();
  }
}
function tpSecenekler(k, c, s) {
  const v = k.v, L = [];
  if (k.bitti && k.ilhamOlabilir && !k.ilhamKullanildi && (c.ch.oyun || {}).ilham && k.tur !== 'saldiri') return [['ilhamYeniden', '✨ İlhamla yeniden at (ilham harcanır, önceki sonuç geri alınır)']];
  if (k.bitti || k.gonderildi) return L;
  if (k.tur === 'saldiri') {
    const ustun0 = tpKaynak(c, s, ['ustunluk', 'ustunlukH']);
    const bilir = id => !(s.manevralar || []).length || s.manevralar.includes(id);
    const ustun = ustun0 && bilir('riposte') ? ustun0 : null;
    if (!v.isabet) {
      // Riposte (Savaş Ustası): yakın saldırı ıskalayınca tepkiyle karşı saldırı
      if (ustun && !v.buyu) L.push(['riposte', `⚔ Riposte (tepki, üstünlük zarı ${ustun.not}): ${v.kim} yakın saldırıyla ıskaladıysa karşı saldırı`]);
      if (s.secim && s.secim('avciAv', 'dev') && !v.buyu) L.push(['devKatili', `🗡 Dev Katili (tepki): ${v.kim} Büyük ya da daha iriyse ve 5 ft içindeyse hemen ona saldır`]);
      if (s.secim && s.secim('avciUstun', 'akinti') && !v.buyu) L.push(['akinti', `🌊 Akıntıya Direnme (tepki): ıskalayan yakın saldırıyı yakındaki başka bir yaratığa yönlendir`]);
      if (L.length) L.push(['tamam', 'Tamam']);
      return L;
    }
    if (!v.hasar || k.asama < 1) return L;
    const sb = tpBuyuBlok(s, 'Shield');
    const si = tpSavasIlham(c);
    { const kr = (s.altVar && s.altVar('bard', 'lore') && s.sinifSv('bard') >= 3) ? tpKaynak(c, s, ['ilham']) : null; if (kr && v.nat !== 20) L.push(['kesici', `🗣 Kesici Sözler (tepki, ${kr.not}): saldırı zarından düş → yeterse ıskalar`]); }
    if (si && v.nat !== 20) L.push(['savasIlham', `🎵 Savaş İlhamı (${si.zar}): ZS'ye ekle → yeterse ıskalar`]);
    if (ustun0 && bilir('parry') && !v.buyu) L.push(['parry', `🛡 Parry (tepki, yakın saldırıya; ${ustun0.not} ${isaret(parryMod(s))}): hasarı azalt`]);
    if (sb && v.nat !== 20 && v.toplam < v.zs + 5 && tpBosYuvalar(c, s, 1).length) L.push(['shield', `🛡 Shield (tepki, yuva harcar): ZS ${v.zs + 5} olur → ıskalar`]);
    if (tpOzellikIcerir(s, 'Savunmacı Düellocu') && v.nat !== 20 && v.toplam < v.zs + s.pb) L.push(['duellocu', `🤺 Savunmacı Düellocu (tepki, çevik silahla yakın saldırıya): ZS ${v.zs + s.pb} → ıskalar`]);
    const hr = tpBuyuBlok(s, 'Hellish Rebuke');
    if (hr) { const n = (tpBosYuvalar(c, s, 1).map(y => y.seviye).sort((a, b) => a - b)[0]); if (n) L.push(['rebuke:' + n, `🔥 Hellish Rebuke (${n}. sv, tepki): ${v.kim} ${n + 1}d10 ateş, KZ ${hr.dc} ÇEV`]); }
    if ((c.ch.oyun || {}).ofkeli && !krAgir(s) && ((s.kaynaklar || []).some(r => r.id === 'ofke') || (s.sinifSv ? s.sinifSv('barbarian') : (c.ch.sinif === 'barbarian' ? s.seviye : 0)) >= 20) && tpDirencVar(v, tpDirencMod(s))) L.push(['direnc', `😠 ${s.secim && s.secim('totem', 'ayi') ? 'Ayı totemi' : 'Öfke'} direnci: hasar ${v.hasar - tpDirencAz(v, tpDirencMod(s))} olur`]);
    if (TP_SV(s, 'monk') >= 3 && !v.buyu) L.push(['saptir', `${s.k24 ? '🖐 Saldırı Saptırma (tepki' + (TP_SV(s, 'monk') < 13 ? '; ezme/delme/kesme' : '') + ')' : '🏹 Ok Saptırma (tepki, menzilli silah saldırısıysa)'}: hasar 1d10${isaret(s.mod.DEX + TP_SV(s, 'monk'))} azalır`]);
    if (tpOzellik(s, 'Tekinsiz Kaçınma')) L.push(['tekinsiz', `🤸 Tekinsiz Kaçınma (tepki): hasar ${Math.floor(v.hasar / 2)} olur`]);
    if (s.secim && s.secim('avciAv', 'dev') && !v.buyu) L.push(['devKatili', `🗡 Dev Katili (tepki): hasarı al ve ${v.kim} Büyük ya da daha iriyse hemen ona saldır`]);
    if (s.secim && s.secim('avciSavunma', 'coklu24')) L.push(['tamam', `🛡 Çoklu Saldırı Savunması: hasarı al; ${v.kim} bu tur sana diğer saldırılarında dezavantajlı`]);
    if (s.secim && s.secim('avciSavunma', 'coklu')) L.push(['coklu', `🛡 Çoklu Saldırı Savunması: hasarı al; bu tur ${v.kim}'in sana sonraki saldırılarına ZS +4`]);
    L.push(['tamam', 'Tamam']);
    return L;
  }
  if (v.etki === 'kurtarma') {
    const e = krKartEtki(c.ch, s, v), zm = zarModuBirlestir(OZ.mod, e);
    L.push(['kurtarma', `🎲 ${tpYet(v.yet)} kurtarması at (${isaret(s.kurtarma[v.yet])})${zm !== 'normal' ? ' · ' + zm : ''}${e.neden ? ` (${e.neden})` : ''}${e.oto ? ' · otomatik başarısız: ' + e.oto : ''}`]);
  }
  if (v.buyu && !k.karsiBitti && tpBuyuBlok(s, 'Counterspell')) {
    const sv = [...new Set(tpBosYuvalar(c, s, 3).map(y => y.seviye))].sort((a, b) => a - b).slice(0, 4);
    if (s.k24) { if (sv.length) L.push(['karsi:' + sv[0], `✨ Counterspell (${sv[0]}. sv yuva) — büyücü KZ ${tpBuyuBlok(s, 'Counterspell').dc || s.buyuDC} DAY kurtarması atar`]); }
    else sv.forEach(n => L.push(['karsi:' + n, `✨ Counterspell (${n}. sv yuva)${n >= Math.max(v.seviye, 0) ? ' — kesin engeller' : ` — kontrol gerekir (KZ ${10 + v.seviye})`}`]));
  }
  if (v.buyu === 'Magic Missile' && tpBuyuBlok(s, 'Shield') && tpBosYuvalar(c, s, 1).length) L.push(['shield', '🛡 Shield (tepki): füzeler etkisiz']);
  if (v.etki === 'saldiri') L.push(['devam', '🎯 Bırak gelsin (DM saldırı zarını atar)']);
  if (v.etki === 'oto') L.push(['devam', v.hasar ? `Kabul et (${v.hasar} hasar)` : 'Kabul et']);
  return L;
}
function tpCiz() {
  let p = document.getElementById('tp-kartlar');
  const goster = TP.kartlar.filter(k => !k.kapali);
  if (!goster.length) { if (p) p.remove(); return; }
  if (!p) { p = document.createElement('div'); p.id = 'tp-kartlar'; document.body.appendChild(p); p.addEventListener('click', tpTik); }
  const c = tpBaglam(); const s = c ? hesapla(c.ch) : null;
  p.innerHTML = goster.map(k => {
    const v = k.v; let govde = '';
    if (k.tur === 'iste') return ziKartHTML(k, c, s);
    if (k.tur === 'kons') return tpKonsKartHTML(k, c, s);
    if (k.tur === 'firsat') return tpFirsatHTML(k);
    if (k.tur === 'muttefik') return tpMuttefikHTML(k, c, s);
    if (k.tur === 'saldiri') {
      govde = `<div class="tp-satir">🎲 <b class="tp-sayi">${+v.toplam}</b> <small>${esc(v.detay)}</small> vs ZS <b>${+v.zs}</b> → ${v.isabet ? `<b class="tp-vurdu">${v.kritik ? 'KRİTİK İSABET!' : 'İSABET'}</b>` : '<b class="tp-iska">ISKA</b>'}${v.neden ? ` <small>(${esc(v.neden)})</small>` : ''}</div>`;
      if (v.isabet && v.hasar) govde += k.asama >= 1 ? `<div class="tp-satir tp-hasar">💥 <b class="tp-sayi">${+v.hasar}</b> ${esc(v.tip)} hasar <small>${esc(v.hasarDetay)}</small>${v.kalan != null ? ` · kalan CP <b>${+v.kalan}</b>` : ''}</div>` : '<div class="tp-satir tp-bekle">💥 hasar zarı atılıyor…</div>';
    } else {
      const ne = v.etki === 'kurtarma' ? `<b>KZ ${+v.kz} ${esc(tpYet(v.yet))} kurtarması</b> yapmalısın.${v.hasar ? ` Başarısızsa <b>${+v.hasar}</b> ${esc(v.tip)} hasar${v.yari ? ', başarılıysa yarısı' : ''}.` : ''}${(v.durumlar || []).length ? ` Başarısızsa <b>${v.durumlar.map(esc).join(', ')}</b> olursun.` : ''}`
        : v.etki === 'saldiri' ? `Büyü saldırısı (+${+v.atak}) sana yöneldi.` : v.hasar ? `Seni otomatik vurur: <b>${+v.hasar}</b> hasar.` : 'Sana etki edecek.';
      govde = `<div class="tp-satir">${ne}</div>`;
    }
    const sec = c && s ? tpSecenekler(k, c, s) : [];
    const baslik = k.tur !== 'saldiri' && /^🔁/.test(v.ne || '') && !v.buyu ? `🔁 <b>${esc(String(v.ne).replace(/^🔁\s*/, ''))}</b>: turunun sonunda tekrar kurtarma.` : k.tur === 'saldiri' ? `⚔ <b>${esc(v.kim)}</b> sana saldırdı: ${esc(v.buyu ? '✨ ' + v.buyu : v.ne)}` : `✨ <b>${esc(v.kim)}</b> sana ${v.buyu ? `<b>${esc(v.buyu)}</b>${v.seviye ? ` (${+v.seviye}. sv)` : ''} büyüsünü yaptı!` : `<b>${esc(v.ne)}</b> yaptı!`} Ne yapacaksın?`;
    return `<div class="tp-kart${k.tur === 'saldiri' ? (v.isabet ? ' vurdu' : ' iska') : ' tehdit'}${k.bitti ? ' bitti' : ''}" data-tp="${esc(k.id)}">
      <div class="tp-ust">${baslik}<button type="button" class="tp-kapat" data-tp-sec="kapat" title="Kapat">×</button></div>${govde}
      ${k.sonuc ? `<div class="tp-sonuc">${esc(k.sonuc)}</div>` : ''}
      ${k.gonderildi ? '<div class="tp-bekle">DM\'e gönderildi…</div>' : ''}
      ${sec.length ? `<div class="tp-secenek">${sec.map(([a, y], i) => `<button type="button" class="dugme kucuk${i === 0 ? ' ana' : ''}" data-tp-sec="${esc(a)}">${esc(y)}</button>`).join('')}</div>${k.tur === 'tehdit' && v.etki === 'kurtarma' ? '<small class="tp-ipucu">Irk ve sınıf avantajların kendiliğinden sayılır. DM başka bir avantaj verdiyse önce zar panelinden Avantaj seç.</small>' : ''}` : ''}
    </div>`;
  }).join('');
}
function tpTik(e) {
  const b = e.target.closest('[data-tp-sec]'); if (!b) return;
  const kart = b.closest('[data-tp]'); const k = TP.kartlar.find(z => z.id === kart.dataset.tp); if (!k) return;
  const a = b.dataset.tpSec; const v = k.v;
  if (k.tur === 'iste' && a !== 'kapat') { ziKartTik(k); return; }
  if (k.tur === 'muttefik' && a !== 'kapat') { tpMuttefikTik(k, a); return; }
  if (a === 'kapat') { k.kapali = true; if (!k.bitti && k.tur === 'saldiri') esGonder(ES.conn, { t: 'tpCevap', id: k.id, secim: 'tamam' }); tpCiz(); return; }
  const c = tpBaglam(); if (!c) return; const s = hesapla(c.ch);
  if (typeof ekoHarca === 'function' && (['shield', 'parry', 'riposte', 'duellocu', 'tekinsiz', 'firsat', 'devKatili', 'akinti', 'kesici', 'saptir'].includes(a) || /^(karsi|rebuke):/.test(a))) { ekoHarca(c, 't', a); OZ._ekoSus = true; setTimeout(() => { OZ._ekoSus = false; }, 0); }
  const gonder = (m, yazi) => { esGonder(ES.conn, Object.assign({ t: 'tpCevap', id: k.id }, m)); k.gonderildi = true; if (yazi) k.sonuc = yazi; tpCiz(); };
  if (a === 'tamam') { k.bitti = true; k.kapali = true; esGonder(ES.conn, { t: 'tpCevap', id: k.id, secim: 'tamam' }); tpCiz(); return; }
  if (a === 'ilhamYeniden') {
    const o = c.ch.oyun = c.ch.oyun || {}; if (!o.ilham) { alert('İlhamınız yok.'); return; }
    // ilhamı DM düşürür (burada kaydetmek, DM'in geri verdiği CP'yi eski veriyle ezebilir)
    k.ilhamKullanildi = true; k.ilhamYeni = true; k.bitti = false; k.gonderildi = false; k.onceki = k.sonuc; k.sonuc = '';
    tpTik({ target: { closest: q => (/^\[data-tp-sec(="kurtarma")?\]$/.test(q) ? { dataset: { tpSec: 'kurtarma' }, closest: () => ({ dataset: { tp: k.id } }) } : null) } });
    return;
  }
  if (a === 'kurtarma') {
    const et = krKartEtki(c.ch, s, v), zm = zarModuBirlestir(OZ.mod, et); OZ._krBec = { tur: 'kurtarma', yet: v.yet };
    const auraEk = Math.max(0, (+v.aura || 0) - (s.auraKoruma || 0));
    const d = ozD20(s.kurtarma[v.yet] + auraEk, zm, 'kurtarma');
    const detay = d.detay + (zm !== 'normal' ? ` (${zm}${et.neden ? ': ' + et.neden : ''})` : '') + (auraEk ? ` (${k.v.s1Ek || 'Koruma Aurası'} +${auraEk})` : '');
    k.ilhamOlabilir = !k.ilhamKullanildi;
    gonder({ secim: k.ilhamKullanildi && k.ilhamYeni ? 'ilhamYeniden' : 'kurtarma', toplam: d.toplam, nat: d.nat, oto: et.oto || '', detay, kacinma: krKacinma(c.ch, s), elmas: !!k.elmas }, `🎲 ${tpYet(v.yet)} kurtarması: ${d.toplam} (${detay})${et.oto ? ' — otomatik başarısız: ' + et.oto : ''}`);
    return;
  }
  if (a.startsWith('karsi:')) {
    const n = +a.slice(6); const y = tpYuvaHarca(c, s, n); if (!y) { alert('Bu seviyede boş yuva kalmadı.'); return; }
    let kontrol = null;
    if (n < v.seviye && !s.k24) { const blok = tpBuyuBlok(s, 'Counterspell'); const bon = (s.mod[(blok && blok.yetenek) || 'INT'] || 0) + (typeof s2KarsiEk === 'function' ? s2KarsiEk(s) : 0); const d = ozD20(bon, 'normal'); if (typeof b3KarsiGlib === 'function') b3KarsiGlib(c.ch, s, (blok && blok.yetenek) || 'INT', d); kontrol = { toplam: d.toplam, detay: d.detay }; }
    c.kaydet(); c.yenile();
    k.karsiBitti = true;
    gonder({ secim: 'karsi', seviye: n, kontrol, yuva: { yol: y.yol, deger: y.deger } }, `✨ Counterspell (${y.ad})${kontrol ? ` — kontrol ${kontrol.toplam} vs KZ ${10 + v.seviye}` : ''}`);
    return;
  }
  if (a === 'shield') {
    const y = tpYuvaHarca(c, s, 1); if (!y) { alert('Boş yuva kalmadı.'); return; }
    c.kaydet(); c.yenile();
    gonder({ secim: 'shield', yuva: { yol: y.yol, deger: y.deger } }, `🛡 Shield (${y.ad})`);
    return;
  }
  if (a === 'parry' || a === 'riposte') {
    const r = tpKaynak(c, s, ['ustunluk', 'ustunlukH']); if (!r) { alert('Üstünlük zarı kalmadı.'); return; }
    const kay = tpKaynakHarca(c, r); const z = ozIfade('1' + r.not, false);
    if (a === 'parry') {
      const pm = parryMod(s), az = z.toplam + pm; c.kaydet(); c.yenile();
      gonder({ secim: 'parry', azalt: Math.max(0, az), detay: `${z.detay} ${isaret(pm)} = ${az}`, yuva: kay }, `🛡 Parry: ${z.detay} ${isaret(pm)} = ${az} azaltma`);
      return;
    }
    const el = [...document.querySelectorAll('[data-r-tur="saldiri"][data-r-sald="melee"]')][0];
    esGonder(ES.conn, { t: 'tpCevap', id: k.id, secim: 'riposte', yuva: kay });
    c.kaydet(); c.yenile();
    if (el) { OZ.hedefler = [v.kim]; if (typeof esOyuncuSerit === 'function') esOyuncuSerit(); ozAt(el); const g = OZ.gecmis[0]; if (g && OZ.bekleyen[g.gid]) OZ.bekleyen[g.gid].hasar += ` & 1${r.not}`; }
    k.bitti = true; k.sonuc = el ? `⚔ Riposte: ${el.dataset.rAd} → ${v.kim} (isabet ederse hasara +1${r.not} eklenir)` : 'Riposte: yakın dövüş saldırısı bulunamadı; zar panelinden atın (+üstünlük zarı).';
    tpCiz(); return;
  }
  if (a === 'devKatili' || a === 'akinti' || a === 'coklu') {
    const akH = a === 'akinti' ? tpAkintiHedef(c, v.kim) : '';
    if (a === 'akinti' && !akH) return;
    esGonder(ES.conn, a === 'akinti' ? { t: 'tpCevap', id: k.id, secim: 'akinti', hedef: akH } : { t: 'tpCevap', id: k.id, secim: 'tamam' }); k.bitti = true;
    if (a === 'devKatili') {
      const el = [...document.querySelectorAll('[data-r-tur="saldiri"]')].find(x => x.dataset.rSald === 'melee') || document.querySelector('[data-r-tur="saldiri"]');
      if (el) { OZ.hedefler = [v.kim]; if (typeof esOyuncuSerit === 'function') esOyuncuSerit(); OZ._ekoSus = true; try { ozAt(el); } finally { OZ._ekoSus = false; } }
      k.sonuc = el ? `🗡 Dev Katili: ${el.dataset.rAd} → ${v.kim}` : 'Dev Katili: saldırı bulunamadı; zar panelinden atın.';
    } else if (a === 'akinti') {
      k.sonuc = `🌊 Akıntıya Direnme: ${v.kim}'in saldırısı ${akH} hedefine yöneldi (DM kendiliğinden atar)`;
      ozEkle({ ad: `🌊 Akıntıya Direnme: ${v.kim} → ${akH}`, toplam: '↩', detay: esc('Iskalayan yakın saldırı yönlendirildi; DM aynı saldırıyı yeni hedefe yeniden atar') });
    } else {
      const o = c.ch.oyun = c.ch.oyun || {}; o.cokluSav = { kim: v.kim, zaman: Date.now(), tur: typeof ES !== 'undefined' && ES.ini ? ES.ini.tur : null };
      k.sonuc = `🛡 Bu tur ${v.kim}'in sana sonraki saldırılarına ZS +4`;
      ozEkle({ ad: `🛡 Çoklu Saldırı Savunması: ${v.kim}`, toplam: '+4', detay: esc(`Bu tur ${v.kim}'in sonraki saldırılarına karşı ZS ${hesapla(c.ch).zs + 4} (DM sayar)`) });
    }
    c.kaydet(); c.yenile(); tpCiz(); return;
  }
  if (a === 'saptir') { const z = ozIfade('1d10' + isaret(s.mod.DEX + TP_SV(s, 'monk')), false); gonder({ secim: 'saptir', azalt: Math.max(0, z.toplam), detay: z.detay }, `🏹 Ok Saptırma: ${z.detay} = ${z.toplam} azaltma${z.toplam >= v.hasar ? ' — oku yakaladın! (1 ' + (s.k24 ? 'odak' : 'ki') + ' ile geri fırlatabilirsin)' : ''}`); return; }
  if (a === 'kesici') {
    const r = tpKaynak(c, s, ['ilham']); if (!r) { alert('Ozan İlhamı kalmadı.'); return; }
    tpKaynakHarca(c, r); const z = ozIfade('1' + r.not, false); c.kaydet(); c.yenile();
    gonder({ secim: 'kesici', ek: z.toplam, detay: z.detay }, `🗣 Kesici Sözler: saldırı −${z.toplam} (${z.detay})`);
    return;
  }
  if (a === 'savasIlham') {
    const si = tpSavasIlham(c); if (!si) return;
    const z = ozIfade(/^d/.test(si.zar) ? '1' + si.zar : si.zar, false); const o = c.ch.oyun || {};
    o.etkiler = (o.etkiler || []).filter(e => e.id !== si.id); c.kaydet(); c.yenile();
    gonder({ secim: 'savasIlham', ek: z.toplam, detay: z.detay }, `🎵 Savaş İlhamı: ZS +${z.toplam} (${z.detay})`);
    return;
  }
  if (a === 'duellocu') { gonder({ secim: 'duellocu', pb: s.pb }, '🤺 Savunmacı Düellocu'); return; }
  if (a.startsWith('rebuke:')) {
    const n = +a.slice(7); const y = tpYuvaHarca(c, s, n); if (!y) { alert('Boş yuva kalmadı.'); return; }
    const blok = tpBuyuBlok(s, 'Hellish Rebuke'); c.kaydet(); c.yenile();
    gonder({ secim: 'rebuke', seviye: y.seviye, kz: blok ? blok.dc : s.buyuDC, yuva: { yol: y.yol, deger: y.deger } }, `🔥 Hellish Rebuke (${y.ad})`);
    return;
  }
  if (a === 'kons') { tpKonsAt(k, c, s); return; }
  if (a === 'konsIlham') { const o = c.ch.oyun = c.ch.oyun || {}; if (!o.ilham || !k.konsBozulan) return; o.ilham = 0; o.kons = k.konsBozulan; if (k.etkiOnce) o.etkiler = k.etkiOnce; k.ilhamKullanildi = true; k.bitti = false; k.sonuc = ''; tpKonsAt(k, c, s); if (k.sonuc) k.sonuc = '✨ İlhamla yeniden: ' + k.sonuc; tpCiz(); return; }
  if (a === 'gec') { k.bitti = true; k.kapali = true; tpCiz(); return; }
  if (a === 'firsat') {
    const el = [...document.querySelectorAll('[data-r-tur="saldiri"][data-r-sald="melee"]')].find(x => x.dataset.rAd === b.dataset.silah);
    if (!el) { alert('Saldırı satırı bulunamadı.'); return; }
    OZ.hedefler = [v.kim]; if (typeof esOyuncuSerit === 'function') esOyuncuSerit();
    ozAt(el); k.bitti = true; k.sonuc = `⚔ ${b.dataset.silah} → ${v.kim}: sonuç zar panelinde (isabet ettiyse "Hasar at").`; tpCiz(); return;
  }
  if (a === 'tekinsiz') { gonder({ secim: 'tekinsiz' }, '🤸 Tekinsiz Kaçınma'); return; }
  if (a === 'direnc') { gonder({ secim: 'direnc', mod: tpDirencMod(hesapla(c.ch)) }, '😠 Öfke direnci'); return; }
  if (a === 'devam') { gonder({ secim: 'devam' }); }
}


/* ======================= zar etkileri: Bless, Ozan İlhamı ======================= */
// Konsantrasyonlu bufflar: yapanın konsantrasyonu bitince DM kaldırır
const TP_BUFF = {
  'Bless': { zar: '1d4', turler: ['saldiri', 'kurtarma'], kons: true },
  'Bane': { zar: '1d4', turler: ['saldiri', 'kurtarma'], kons: true, eksi: true, kurtarmali: true },
};
function tpOzellikIcerir(s, parca) { return (s.ozellikler || []).some(g => (g.liste || []).some(o => String(o.ad).includes(parca))); }
/* ozD20 her d20 atışında çağırır: aktif etkilerin zarını ekler */
function tpD20Ek(tur) {
  const c = tpBaglam(); if (!c) return null;
  if (tur === 'saldiri' && typeof ekoSaldiri === 'function') ekoSaldiri(c);
  const o = c.ch.oyun || {}; const L = o.etkiler || []; if (!L.length) return null;
  let toplam = 0, detay = '', kullanildi = false;
  L.forEach(e => {
    if (e.tek) { if (OZ.ilhamKullan !== e.id) return; }
    else if (!tur || !(e.turler || []).includes(tur)) return;
    const r = ozIfade(/^d/.test(e.zar) ? '1' + e.zar : e.zar, false); if (!r) return;
    toplam += e.eksi ? -r.toplam : r.toplam; detay += ` ${e.eksi ? '−' : '+'}${e.tek ? '🎵' : e.eksi ? '▼' : '✨'}${e.ad} ${r.detay}`;
    if (e.tek) { e.bitti = true; kullanildi = true; OZ.ilhamKullan = null; }
  });
  if (kullanildi) { o.etkiler = L.filter(e => !e.bitti); c.kaydet(); }
  return detay ? { toplam, detay } : null;
}
/* zar panelinin üstünde: üzerimdeki etkiler + ozan için "İlham ver" */
function tpEtkiHTML() {
  const c = tpBaglam(); if (!c) return '';
  const o = c.ch.oyun || {}; const L = o.etkiler || [];
  const ust = L.map(e => e.tek
    ? `<button type="button" class="zp-chip${OZ.ilhamKullan === e.id ? ' aktif' : ''}" data-tp-ilham="${esc(e.id)}" title="Açıkken bir sonraki d20 atışınıza (saldırı, kurtarma, kontrol) eklenir ve harcanır${e.savas ? '. Savaş İlhamı: size saldırı gelince ZS\'ye de eklenebilir' : ''}">🎵 Ozan İlhamı ${esc(e.zar)} <small>(${esc(e.kimden || '')})</small>${OZ.ilhamKullan === e.id ? ' · sonraki d20\'ye eklenecek' : ' · kullan'}</button>`
    : e.etki ? `<span class="zp-chip aktif" title="${esc(etkiYazi(e))}${e.kons ? '; yapanın konsantrasyonu bitince kalkar' : ''}">✨ ${esc(e.ad)} <small>${esc(etkiYazi(e))}${e.kimden && e.kimden !== (c.ch.ad || 'Ben') ? ` (${esc(e.kimden)})` : ''}</small>${(BUYU_ETKI[e.ad] || {}).is ? ` <button type="button" class="zp-at" data-tp-etki-is="${esc(e.ad)}" title="${esc(BUYU_ETKI[e.ad].isNot)}">${esc(BUYU_ETKI[e.ad].is)}</button>` : ''} <b data-tp-etki-sil="${esc(e.id)}" title="Kaldır">×</b></span>`
    : `<span class="zp-chip aktif${e.eksi ? ' eksi' : ''}" title="${esc((e.turler || []).join(', '))} zarlarına ${e.eksi ? 'eksi olarak ' : ''}eklenir${e.kons ? '; yapanın konsantrasyonu bitince kalkar' : ''}">${e.eksi ? '▼' : '✨'} ${esc(e.ad)} ${e.eksi ? '−' : '+'}${esc(e.zar)} <small>(${esc(e.kimden || '')})</small> <b data-tp-etki-sil="${esc(e.id)}" title="Kaldır">×</b></span>`).join('');
  return ust ? `<div class="zp-etkiler">${ust}</div>` : ''; // İlham vermek: "⚡ Sınıf yetenekleri" → kime seçilir
}
document.addEventListener('click', e => {
  const t = e.target;
  const il = t.closest && t.closest('[data-tp-ilham]');
  if (il) { e.stopPropagation(); OZ.ilhamKullan = OZ.ilhamKullan === il.dataset.tpIlham ? null : il.dataset.tpIlham; ozPanel(); return; }
  const sil = t.closest && t.closest('[data-tp-etki-sil]');
  if (sil) { e.stopPropagation(); const c = tpBaglam(); if (!c) return; const o = c.ch.oyun || {}; o.etkiler = (o.etkiler || []).filter(x => x.id !== sil.dataset.tpEtkiSil); hesapla(c.ch); c.kaydet(); c.yenile(); ozPanel(); return; }
  const iv = t.closest && t.closest('[data-tp-ilham-ver]');
  if (iv) {
    e.stopPropagation();
    const c = tpBaglam(); if (!c || !OZ.hedefler.length) return;
    const s = hesapla(c.ch); const r = (s.kaynaklar || []).find(x => x.id === 'ilham'); if (!r) return;
    const o = c.ch.oyun = c.ch.oyun || {}; o.kaynak = o.kaynak || {};
    if ((o.kaynak.ilham || 0) >= r.max) { alert('İlham zarı kalmadı.'); return; }
    o.kaynak.ilham = (o.kaynak.ilham || 0) + 1;
    esGonder(ES.conn, { t: 'etkiVer', tur: 'ilham', zar: r.not, hedef: [OZ.hedefler[0]] });
    ozEkle({ ad: `🎵 Ozan İlhamı → ${OZ.hedefler[0]}`, detay: `${esc(r.not)} zarı verildi · kalan ${r.max - o.kaynak.ilham}/${r.max}`, sinif: 'buyu' });
    c.kaydet(); c.yenile();
  }
}, true);
/* Bless gibi bufflar: büyü hedeflere yapılınca DM'e bildir */
if (typeof ozBuyuYap === 'function' && typeof dm === 'undefined') {
  const _ozBuyuYap = ozBuyuYap;
  // eslint-disable-next-line no-global-assign
  ozBuyuYap = function (ad, yol, sv) {
    { const c = tpBaglam(); const tur = typeof ekoBuyuTur === 'function' ? ekoBuyuTur(ad) : null; if (c && tur && !ekoIzin(c, tur, ad)) return;
      if (c && !OZ._alanGec && typeof mzBuyu === 'function' && !mzBuyu(c, ad)) return;
      if (c && typeof alanSor === 'function' && alanSor(c, ad, () => ozBuyuYap(ad, yol, sv))) return; }
    const T = TP_BUFF[ad] || (typeof BUYU_ETKI !== 'undefined' ? BUYU_ETKI[ad] : null), etkiMi = !!T && !TP_BUFF[ad]; const konsuz = OZ._buyuEk && OZ._buyuEk.ad === ad && OZ._buyuEk.konsuz;
    const kons = !!T && (etkiMi ? !!(BUYU_BUL[ad] || {}).kons && !konsuz : T.kons); // Mage Armor, Haste, Aid… (etkiler.js)
    const cevrim = typeof ES !== 'undefined' && ES.durum === 'acik';
    const yap = hdf => {
      const once = OZ.hedefler.slice(); if (hdf) OZ.hedefler = hdf.slice();
      const g0 = OZ.gecmis[0]; OZ._ekoSus = true;
      try { _ozBuyuYap(ad, yol, sv); } finally { OZ._ekoSus = false; }
      if (hdf) OZ.hedefler = once;
      if (OZ.gecmis[0] !== g0 && typeof ekoBuyu === 'function') ekoBuyu(ad);
      if (!T || T.kurtarmali || OZ.gecmis[0] === g0 || (kons && (ch.oyun || {}).kons !== ad)) return; // büyü yapılamadıysa
      const benAd = ch.ad || 'Ben'; let secili = hdf || OZ.hedefler, n = 0; const olur = a => tpOturumdaMi(a) || (!!hdf && etkiDisi().some(x => x.ad === a)); // yaratık ve yoldaş yalnızca listeden seçilince
      if (etkiMi) { secili = T.kendi ? [benAd] : secili.filter(a => (a === benAd && !T.baska) || olur(a)).slice(0, enCok()); const s = hesapla(ch), blok = (s.tumBuyu || []).find(b => (b.seviyeli || []).some(x => x.ad === ad)) || s.buyu || {}; n = T.deger ? T.deger(s, Math.max(+sv || 0, (BUYU_BUL[ad] || {}).seviye || 1), s.mod[blok.yetenek] || 0) : 0; }
      const zorla = T.istemsiz ? secili.filter(a => a !== benAd && ((ES.ini && ES.ini.liste) || []).some(x => x.ad === a && !x.oyuncu)) : [];
      if (zorla.length) krIstemsiz(ad, zorla, n, kons);
      const L = secili.filter(a => olur(a) && !zorla.includes(a) && !(etkiMi && a === benAd));
      // kendine: etkiyi burada yaz (DM'in yazdığı, aynı anda gelen karakter verisiyle ezilmesin; çevrimdışında da çalışır)
      if (etkiMi && secili.includes(benAd)) {
        etkiKur(ch, { id: tpId(), etki: true, ad, n, yalniz: secili.length === 1, zar: '', turler: [], eksi: false, tek: false, kons, kimden: benAd, kaynakEsId: ch.esId || 'ben' });
        if (ad === 'Expeditious Retreat') { const c = tpBaglam(), E = ekoAl(c); E.ftEk = (E.ftEk || 0) + hareketHizi(c.ch); }
        const c = tpBaglam(); if (c) { c.kaydet(); c.yenile(); }
      } else if (secili.includes(benAd)) {
        const o = ch.oyun = ch.oyun || {};
        o.etkiler = (o.etkiler || []).filter(x => x.ad !== ad);
        o.etkiler.push({ id: tpId(), ad, zar: T.zar, turler: T.turler, eksi: !!T.eksi, tek: false, kons: T.kons, sv: Math.max(+sv || 0, (BUYU_BUL[ad] || {}).seviye || 0), kimden: ch.ad || 'Ben', kaynakEsId: ch.esId || 'ben' });
        const c = tpBaglam(); if (c) { c.kaydet(); c.yenile(); }
      }
      if (L.length && cevrim) esGonder(ES.conn, Object.assign({ t: 'etkiVer', buyu: ad, hedef: L, sv: Math.max(+sv || 0, (BUYU_BUL[ad] || {}).seviye || 0) }, etkiMi ? { n, kons } : {}));
    };
    const enCok = () => { const temel = (BUYU_BUL[ad] || {}).seviye || 1, ek = Math.max(0, (parseInt(sv) || temel) - temel); return etkiMi ? T.hedef + (T.cok ? ek : 0) : (T.hedef || 3) + ek; };
    // Maze: seçili düşmana
    if (T && T.dusman && OZ.hedefler.length === 1 && etkiDisi().some(x => x.ad === OZ.hedefler[0])) { yap(OZ.hedefler.slice()); return; }
    // Bless gibi müttefik buffı: hedef olarak oyuncu seçilmemişse "kime?" sor
    if (T && !T.kurtarmali && !T.kendi && !OZ.hedefler.some(a => tpOturumdaMi(a) || (a === (ch.ad || 'Ben') && !T.baska))) {
      const bek = OZ._kimeBekle = {}; const max = enCok();
      tpKisiSec({ baslik: `✨ ${ad} kimlere?`, aciklama: etkiMi ? T.yazi({ ad, n: krEtkiN(ad, sv) }) : `${T.turler.map(x => x === 'saldiri' ? 'saldırı' : x).join(' ve ')} zarlarına +${T.zar}${T.kons ? ' (konsantrasyon)' : ''}.`, benDahil: !T.baska, disi: true, coklu: max > 1, max }, sec => { const g0 = OZ.gecmis[0]; buyuEkle(ad, bek.ek, () => yap(sec)); if (bek.bedel && OZ.gecmis[0] !== g0) bek.bedel(); });
      return;
    }
    yap(null);
  };
}
/* DM: etkiyi hedef oyuncuların karakterine yaz (eşitlemeyle oyuncuya gider) */
function tpDmEtkiVer(b, m) {
  const kaynak = esDmKarakter(b.esId); if (!kaynak) return;
  if (m.tur === 'iyiles') { // Şifalı Eller gibi başka oyuncuya iyileştirme
    const n = Math.min(200, Math.max(0, Math.floor(+m.miktar) || 0)); const h = hedefAdla(String((m.hedef || [])[0] || '')); if (!n || !h) return;
    hedefIyiles(h, n);
    kayitEkle({ kim: kaynak.ch.ad || 'Oyuncu', ne: `${String(m.ad || '🤲 Şifalı Eller').slice(0, 40)} → ${h.ad}: +${n} CP`, detay: '', toplam: '+' + n, oyuncu: true });
    ES.cizBekle = true; return;
  }
  if (m.tur === 'gecici') {
    const n = Math.min(200, Math.max(0, Math.floor(+m.miktar) || 0)); const h = hedefAdla(String((m.hedef || [])[0] || '')); if (!n || !h || !h.k) return;
    const o = h.k.ch.oyun = h.k.ch.oyun || {}; o.gecici = Math.max(parseInt(o.gecici) || 0, n);
    kayitEkle({ kim: kaynak.ch.ad || 'Oyuncu', ne: `${String(m.ad || 'Geçici CP').slice(0, 40)} → ${h.ad}: ${n} geçici CP`, detay: '', toplam: '+' + n, oyuncu: true });
    ES.cizBekle = true; return;
  }
  let E;
  if (m.tur === 'ilham') { if (!/^d(6|8|10|12)$/.test(String(m.zar))) return; E = { ad: 'Ozan İlhamı', zar: m.zar, turler: [], tek: true, kons: false, savas: hesaplaK(kaynak).altVar('bard', 'valor') }; }
  else if (typeof BUYU_ETKI !== 'undefined' && Object.prototype.hasOwnProperty.call(BUYU_ETKI, m.buyu) && !BUYU_ETKI[m.buyu].kendi) E = { etki: true, ad: m.buyu, n: Math.min(60, Math.max(0, Math.floor(+m.n) || 0)), zar: '', turler: [], tek: false, kons: !!m.kons };
  else { const T = Object.prototype.hasOwnProperty.call(TP_BUFF, m.buyu) && TP_BUFF[m.buyu]; if (!T) return; E = { ad: m.buyu, zar: T.zar, turler: T.turler, tek: false, kons: T.kons, sv: Math.min(9, Math.max(0, +m.sv || 0)) }; }
  const verilen = [];
  (Array.isArray(m.hedef) ? m.hedef : []).slice(0, 30).forEach(ad => {
    const h = hedefAdla(String(ad)); if (!h) return;
    if (h.x) { if (E.tek) return; const Y = Object.assign({ id: tpId(), kimden: kaynak.ch.ad || 'Oyuncu', kaynakEsId: b.esId }, E); if (E.etki) etkiKurH(h, Y); else h.x.etkiler = (h.x.etkiler || []).filter(x => x.ad !== E.ad).concat([Y]); verilen.push(h.ad); return; }
    const o = h.k.ch.oyun = h.k.ch.oyun || {};
    if (E.etki) { etkiKur(h.k.ch, Object.assign({ id: tpId(), kimden: kaynak.ch.ad || 'Oyuncu', kaynakEsId: b.esId }, E)); verilen.push(h.ad); return; }
    o.etkiler = (o.etkiler || []).filter(x => x.ad !== E.ad); // aynı etki üst üste binmez
    o.etkiler.push(Object.assign({ id: tpId(), kimden: kaynak.ch.ad || 'Oyuncu', kaynakEsId: b.esId }, E));
    verilen.push(h.ad);
  });
  if (verilen.length) kayitEkle({ kim: kaynak.ch.ad || 'Oyuncu', ne: `${E.tek ? `🎵 Ozan İlhamı (${E.zar})` : '✨ ' + E.ad} → ${verilen.join(', ')}`, detay: E.tek ? 'bir d20 atışına eklenebilir' : `${E.etki ? etkiYazi(E) : `+${E.zar}: ${E.turler.join(', ')}`}${E.kons ? ' · konsantrasyon sürdükçe' : ''}`, toplam: '✨', oyuncu: true });
  ES.cizBekle = true;
}
/* DM her tikte: yapanın konsantrasyonu bittiyse buffı kaldır */
function tpEtkiKonsKontrol() {
  let degisti = false;
  dm.karakterler.forEach(k => {
    const o = k.ch && k.ch.oyun; if (!o || !(o.etkiler || []).length) return;
    const kalan = o.etkiler.filter(e => {
      if (!e.kons) return true;
      const y = esDmKarakter(e.kaynakEsId); if (!y) return true;
      return krKonsSurer(e, ((y.ch.oyun || {}).kons || '') === e.ad);
    });
    if (kalan.length !== o.etkiler.length) {
      const giden = o.etkiler.filter(e => !kalan.includes(e));
      o.etkiler = kalan; degisti = true;
      kayitEkle({ kim: k.ch.ad, ne: `${[...new Set(giden.map(e => e.ad))].join(', ')} sona erdi`, detay: 'yapanın konsantrasyonu bitti', toplam: '✓', oyuncu: true });
    }
  });
  // canavarlar ve yoldaşlar üzerindeki etkiler (oyuncunun Bane'i vb.)
  (dm.ini.liste || []).concat(etkiYoldaslar()).forEach(x => {
    if (x.kid || !(x.etkiler || []).length) return;
    const kalan = x.etkiler.filter(e => { if (!e.kons) return true; const y = esDmKarakter(e.kaynakEsId); return !y || ((y.ch.oyun || {}).kons || '') === e.ad; });
    if (kalan.length !== x.etkiler.length) {
      const giden = x.etkiler.filter(e => !kalan.includes(e)); x.etkiler = kalan; degisti = true;
      kayitEkle({ kim: x.ad || x.yad, ne: `${[...new Set(giden.map(e => e.ad))].join(', ')} sona erdi`, detay: 'yapanın konsantrasyonu bitti', toplam: '✓', oyuncu: true });
    }
  });
  return degisti;
}

/* ======================= konsantrasyon kurtarması ======================= */
function tpCanToplam() { if (typeof ch === 'undefined' || !ch) return 0; const s = hesapla(ch); const o = ch.oyun || {}; return (o.hp ?? s.hp) + (parseInt(o.gecici) || 0); }
if (typeof esOyuncuMesaj === 'function' && typeof dm === 'undefined') {
  const _esOyuncuMesaj = esOyuncuMesaj;
  // eslint-disable-next-line no-global-assign
  esOyuncuMesaj = function (m) {
    const once = m && m.t === 'ch' ? tpCanToplam() : null;
    _esOyuncuMesaj(m);
    if (once === null) return;
    const sonra = tpCanToplam(); const o = ch.oyun || {};
    // hasar geri alındıysa (Shield vb.) bekleyen konsantrasyon kartları düşer
    TP.kartlar = TP.kartlar.filter(k => !(k.tur === 'kons' && !k.bitti && sonra >= k.v.canOnce));
    if (o.kons && sonra < once) {
      const hasar = once - sonra; const s = hesapla(ch);
      if ((o.hp ?? s.hp) <= 0) {
        const buyu = o.kons; o.kons = ''; kaydet();
        TP.kartlar.push({ id: tpId(), tur: 'kons', v: { buyu, kz: 0, hasar, canOnce: once }, zaman: Date.now(), bitti: true, sonuc: `${buyu} konsantrasyonu bitti (0 CP).` });
      } else TP.kartlar.push({ id: tpId(), tur: 'kons', v: { buyu: o.kons, kz: Math.max(10, Math.floor(hasar / 2)), hasar, canOnce: once }, zaman: Date.now(), bitti: false, sonuc: '' });
      tpCiz();
    }
    if (typeof ozPanel === 'function' && document.getElementById('zar-panel')) ozPanel();
    tpCiz();
  };
}
function tpKonsKartHTML(k, c, s) {
  const v = k.v; const o = (c && c.ch.oyun) || {};
  const et = c ? durumEtkisi(ozDurumlar(c.ch), 'kurtarma', 'CON') : { av: [], dez: [] };
  const sw = s && tpOzellikIcerir(s, 'Savaş Büyücüsü');
  const zm = c ? zarModuBirlestir(sw ? 'avantaj' : OZ.mod, et) : 'normal';
  return `<div class="tp-kart tehdit${k.bitti ? ' bitti' : ''}" data-tp="${esc(k.id)}"><div class="tp-ust">🧠 <b>${esc(v.buyu)}</b> için konsantrasyon: ${+v.hasar} hasar aldın<button type="button" class="tp-kapat" data-tp-sec="kapat" title="Kapat">×</button></div>
    ${k.bitti ? '' : `<div class="tp-satir"><b>KZ ${+v.kz} DAY kurtarması</b> yapmalısın; başarısızsa konsantrasyon (ve büyünün etkisi) biter.</div>`}
    ${k.sonuc ? `<div class="tp-sonuc">${esc(k.sonuc)}</div>` : ''}
    ${k.bitti && k.konsBozulan && !k.ilhamKullanildi && o.ilham ? '<div class="tp-secenek"><button type="button" class="dugme kucuk ana" data-tp-sec="konsIlham">✨ İlhamla yeniden at (ilham harcanır)</button></div>' : ''}
    ${!k.bitti && s && o.kons === v.buyu ? `<div class="tp-secenek"><button type="button" class="dugme kucuk ana" data-tp-sec="kons">🎲 DAY kurtarması at (${isaret(s.kurtarma.CON)})${zm !== 'normal' ? ' · ' + zm : ''}${sw ? ' · Savaş Büyücüsü' : ''}</button></div>` : ''}</div>`;
}
function tpKonsAt(k, c, s) {
  const o = c.ch.oyun = c.ch.oyun || {};
  if (o.kons !== k.v.buyu) { k.bitti = true; k.sonuc = 'Konsantrasyon zaten bitmiş.'; tpCiz(); return; }
  const et = durumEtkisi(ozDurumlar(c.ch), 'kurtarma', 'CON');
  const zm = zarModuBirlestir(tpOzellikIcerir(s, 'Savaş Büyücüsü') ? 'avantaj' : OZ.mod, et);
  const d = ozD20(s.kurtarma.CON, zm, 'kurtarma');
  const basari = !et.oto && d.toplam >= k.v.kz;
  if (!basari) { k.konsBozulan = o.kons; k.etkiOnce = JSON.parse(JSON.stringify(o.etkiler || [])); o.kons = ''; } else k.konsBozulan = '';
  k.bitti = true; k.sonuc = `${d.toplam} (${d.detay}) vs KZ ${k.v.kz} → ${basari ? '✓ konsantrasyon korundu' : '✗ konsantrasyon bozuldu, ' + k.v.buyu + ' bitti'}`;
  ozEkle({ ad: `Konsantrasyon kurtarması (${k.v.buyu})`, toplam: d.toplam, detay: `${esc(d.detay)} → ${basari ? '<b>başarılı</b>' : '<b>başarısız</b>'} (KZ ${k.v.kz})${basari ? '' : ' · konsantrasyon bozuldu'}`, sinif: d.nat === 20 ? 'nat20' : d.nat === 1 ? 'nat1' : '' });
  c.kaydet(); c.yenile(); tpCiz();
}

/* ======================= fırsat saldırısı (haritadaki hareketten) ======================= */
function tpYakin(a, b, erim) {
  const ab = a.boy || 1, bb = b.boy || 1;
  const dx = Math.max(0, a.x - (b.x + bb - 1), b.x - (a.x + ab - 1));
  const dy = Math.max(0, a.y - (b.y + bb - 1), b.y - (a.y + ab - 1));
  return Math.max(dx, dy) <= Math.max(1, (erim || 5) / 5); // erim ft
}
/* harita.js çağırır: bir jeton taşındı (eski konumdan yeni konuma) */
function tpFirsatKontrol(J, ad, eski) {
  if (typeof dm === 'undefined' || !eski) return;
  const j = J.find(z => z.ad === ad); if (!j) return;
  const once = Object.assign({}, j, { x: eski[0], y: eski[1] });
  J.filter(z => z.ad !== ad && z.oyuncu !== j.oyuncu && !z.dustu && !(z.durumlar || []).some(d => /Etkisiz|Felçli|Sersemlemiş|Bilinçsiz/.test(d)) && !yanTepkisiz(z.ad))
    .forEach(z => {
      if (z.oyuncu && !j.oyuncu && typeof tpKargiKontrol === 'function' && tpKargiKontrol(z, once, j)) return;
      const erim = yanErim(z); if (!tpYakin(once, z, erim) || tpYakin(j, z, erim)) return; // eriminden çıkmadı
      if (yanFirsatYok(j, z)) return;
      if (typeof tpGeriCekildi === 'function' && tpGeriCekildi(j)) { if (z.oyuncu) tpHunerFirsat(z, j.ad, `${j.ad} Geri Çekilme yapsa da yanından ayrılıyor (Nöbetçi)`, { anahtar: 'sentinel', ad: '🛡 Nöbetçi' }); return; }
      if (z.oyuncu) { // oyuncu, canavar uzaklaşırken saldırabilir
        const h = hedefAdla(z.ad); const b = h && h.k && tpBaglanti(h.k);
        if (b) esGonder(b.conn, { t: 'tpFirsat', id: tpId(), kim: j.ad });
        kayitEkle({ kim: z.ad, ne: `⚡ Fırsat saldırısı fırsatı: ${j.ad} yanından ayrıldı`, detay: b ? 'oyuncuya soruldu' : 'oyuncu isterse yakın dövüş saldırısı yapar', toplam: '⚡' });
      } else { // canavar, oyuncu uzaklaşırken saldırabilir
        kayitEkle({ kim: z.ad, ne: `⚡ Fırsat saldırısı fırsatı: ${j.ad} yanından ayrıldı`, detay: 'Geri Çekilme (Disengage) yaptıysa yok sayın', toplam: '⚡', firsat: { y: z.ad, h: j.ad } });
      }
      ES.cizBekle = true;
    });
  if (typeof ciz === 'function') { kayitCiz(); }
}
/* DM: kayıttaki düğmeyle canavarın fırsat saldırısı (ilk yakın dövüş saldırısı) */
function tpDmFirsat(yAd, hAd, satir) {
  const ie = dm.ini.liste.find(z => z.ad === yAd && !z.kid); const y = ie && yaratikBul(ie.yad);
  const h = hedefAdla(hAd); if (!ie || !y || !h) { alert('Yaratık ya da hedef bulunamadı.'); return; }
  const hz = h.k ? { k: h.k, ad: h.ad, zs: hesaplaK(h.k).zs } : { x: h.x, ad: h.ad, zs: h.x.zs };
  const a = (y.eylemler || []).find(e => e[2] !== null && e[2] !== undefined && /yakın/i.test(e[1] || '')) || (y.eylemler || []).find(e => e[2] !== null && e[2] !== undefined);
  if (!a) { alert(yAd + ' için saldırı eylemi bulunamadı.'); return; }
  if (koSiginak({ x: ie, ad: ie.ad }, h, a[0])) return;
  const de = saldiriDurumModu(ie.durumlar || [], h.k ? kDurum(h.k).durumlar : (h.x.durumlar || []), !(+(/(\d+)\s*ft/.exec(a[1] || '') || [])[1] > 5), ie, h.ad, a); // hedef erimin ucundan ayrılırken
  const top0 = d20At(a[2], yAd, `⚡ Fırsat saldırısı: ${a[0]} → ${hz.ad}`, zarModuBirlestir(dm.zarModu, de)); const sRow = dm.kayit[0]; const nat = sRow.nat;
  const top = top0 + tpSatirEk(ie, sRow, 'saldiri', hz, a);
  const isabet = nat === 20 || (nat !== 1 && top >= (parseInt(hz.zs) || 0));
  sRow.ne += ` · ZS ${hz.zs} → ${isabet ? (nat === 20 ? 'KRİTİK' : 'İSABET') : 'ISKA'}`;
  etkiSaldirdi(ie); const kars = isabet && /yakın/i.test(a[1] || '') ? etkiKarsi(hz) : null;
  if (satir) satir.firsat.yapildi = true;
  const hm = a[3] && /^(\d*d\d+(?:[+-]\d+)?|\d+)/.exec(a[3]); const tip = yTip(a[3]);
  let mk = 0, r = null, kalan = null, verilen = [];
  if (isabet && hm) { r = yrHasarAt(ie, hz, a, zarModuBirlestir(dm.zarModu, de), nat === 20); mk = Math.max(0, r ? r.toplam : 0); { const hzu = tpHzuAzalt(ie, hz, mk, tip, a, r); if (hzu) { mk = hzu.mk; if (r) r.detay += hzu.not; } } { const dv = hasarVer(hz, mk, yaratikSilahi(yAd, r, mk, tip)); mk = dv.mk; kalan = dv.kalan; if (dv.not && r) r.son += dv.not; } kayitEkle({ kim: yAd, ne: `⚡ ${a[0]} → ${hz.ad}: ${mk} hasar`, detay: `${r ? r.detay : ''} ${r ? r.son : tip} · kalan CP ${kalan ?? '?'}`, toplam: mk }); verilen = yEtkiVer(ie, hz, a); }
  if (kars) etkiKarsiVur(kars, hz, { x: ie, ad: yAd });
  tpSaldiriBildir(hz, { kim: yAd, ne: '⚡ Fırsat saldırısı: ' + a[0], toplam: top, nat, detay: sRow.detay, zs: hz.zs, isabet, kritik: nat === 20, hasar: mk, hasarDetay: r ? r.detay : '', tip, kalan, verilen, parca: r ? r.parca : null });
  if (isabet) yrIsabet(ie, hz, a, { mk, krt: nat === 20, r, kalan });
}
/* oyuncu: fırsat saldırısı kartı — yakın dövüş saldırı satırlarından biriyle saldır */
function tpFirsatKart(m) {
  { const c = tpBaglam(); if (c && (tpEtkisizMi(c) || krTepkiYok(c))) return; } // tepki kullanamaz
  TP.kartlar.push({ id: m.id, tur: 'firsat', v: m, zaman: Date.now(), bitti: false, sonuc: '' });
  tpCiz();
}
function tpFirsatHTML(k) {
  const satirlar = [...document.querySelectorAll('[data-r-tur="saldiri"][data-r-sald="melee"]')];
  const adlar = [...new Map(satirlar.map(el => [el.dataset.rAd, el])).keys()].slice(0, 5);
  return `<div class="tp-kart vurdu${k.bitti ? ' bitti' : ''}" data-tp="${esc(k.id)}"><div class="tp-ust">⚡ ${k.v.neden ? esc(k.v.neden) : `<b>${esc(k.v.kim)}</b> yanından ayrılıyor`}: <b>fırsat saldırısı</b> yapabilirsin (tepkini harcar).<button type="button" class="tp-kapat" data-tp-sec="kapat" title="Kapat">×</button></div>
    ${k.sonuc ? `<div class="tp-sonuc">${esc(k.sonuc)}</div>` : ''}
    ${k.bitti ? '' : `<div class="tp-secenek">${adlar.map((a, i) => `<button type="button" class="dugme kucuk${i === 0 ? ' ana' : ''}" data-tp-sec="firsat" data-silah="${esc(a)}">⚔ ${esc(a)}</button>`).join('') || '<small>Yakın dövüş saldırısı bulunamadı; zar panelinden atın.</small>'}<button type="button" class="dugme kucuk" data-tp-sec="gec">Saldırma</button></div>`}</div>`;
}

/* ======================= canavar üzerindeki zar etkileri (Bane, Bless) ======================= */
function tpEtkiEkle(h, ad, kaynakEsId, kimden) {
  const T = TP_BUFF[ad]; if (!T || !h) return false;
  const E = { id: tpId(), ad, zar: T.zar, turler: T.turler, eksi: !!T.eksi, tek: false, kons: T.kons && kaynakEsId !== 'dm', dmKons: !!T.kons && kaynakEsId === 'dm', kaynakEsId, kimden };
  const hedef = h.k ? (h.k.ch.oyun = h.k.ch.oyun || {}) : h.x;
  hedef.etkiler = (hedef.etkiler || []).filter(e => e.ad !== ad); hedef.etkiler.push(E);
  return true;
}
function tpCanavarEk(ie, tur) {
  const L = (ie && ie.etkiler) || []; let toplam = 0, detay = '';
  L.forEach(e => {
    if (!(e.turler || []).includes(tur)) return;
    const r = ozIfade(e.zar, false); if (!r) return;
    toplam += e.eksi ? -r.toplam : r.toplam; detay += ` ${e.eksi ? '−' : '+'}${e.ad} ${r.detay}`;
  });
  return detay ? { toplam, detay } : null;
}
/* d20At ile yazılmış kayıt satırına canavarın etkisini ekle; farkı döndürür */
function tpSatirEk(ie, satir, tur) {
  const ek = tpCanavarEk(ie, tur); if (!ek || !satir) return 0;
  satir.toplam = (+satir.toplam || 0) + ek.toplam; satir.detay = (satir.detay || '') + ek.detay;
  return ek.toplam;
}
function tpEtkiEtiket(x) {
  const k = x.kid && kBul(x.kid); const L = k ? ((k.ch.oyun || {}).etkiler || []) : (x.etkiler || []);
  return L.map(e => ` <span class="ini-durum ini-etki${e.eksi ? ' eksi' : ''}" title="${esc(e.kimden || '')}: ${e.etki ? esc(etkiYazi(e)) : e.tek ? 'bir d20 atışına eklenebilir' : (e.turler || []).join(', ') + ' zarlarına ' + (e.eksi ? '−' : '+') + e.zar}">${e.tek ? '🎵' : e.eksi ? '▼' : '▲'} ${esc(e.ad)}${e.kalanTur != null ? ' ·' + e.kalanTur + 't' : ''}${e.ad ? ` <b data-etki-kaldir="${esc(e.ad)}" data-kim="${esc(x.ad)}" title="Etkiyi kaldır" style="cursor:pointer">×</b>` : ''}</span>`).join('');
}
/* oyuncunun kurtarmalı büyüsü (Bane): kurtaramayan canavarlara etki */
function tpKurtarmaEtki(buyu, kur, esId, kim, kz) {
  kur.forEach(s => { const h = !s.basari && KR_TEKRAR[buyu] ? hedefAdla(s.ad) : null; if (h && krTekrarEtki(h, buyu, kz, esId, kim)) (s.durumlar = s.durumlar || []).push(buyu); });
  kur.forEach(s => { const h = s.basari ? hedefAdla(s.ad) : null; if (h) krBasariEtki(h, buyu, esId, kim); });
  const T = TP_BUFF[buyu]; if (!T || !T.kurtarmali) return;
  kur.forEach(s => { if (s.basari) return; const ie = dm.ini.liste.find(z => z.ad === s.ad && !z.kid); if (ie && tpEtkiEkle({ x: ie, ad: ie.ad }, buyu, esId, kim)) (s.durumlar = s.durumlar || []).push(buyu); });
}

/* ======================= tepkiler için kaynak (üstünlük zarı) ======================= */
function tpKaynak(c, s, idler) {
  const o = c.ch.oyun || {}; const kul = o.kaynak || {};
  return (s.kaynaklar || []).find(r => idler.includes(r.id) && (kul[r.id] || 0) < r.max) || null;
}
function tpKaynakHarca(c, r) {
  const o = c.ch.oyun = c.ch.oyun || {}; o.kaynak = o.kaynak || {};
  o.kaynak[r.id] = (o.kaynak[r.id] || 0) + 1; return { yol: 'oyun.kaynak.' + r.id, deger: o.kaynak[r.id] };
}
function tpSavasIlham(c) { return ((c.ch.oyun || {}).etkiler || []).find(e => e.tek && e.savas) || null; }

/* ======================= yaratık büyüleri (istatistik bloğu) ======================= */
function tpYaratikBuyuBilgi(y) {
  const oz = (y.ozellikler || []).find(o => /Büyü Kullanımı|Doğuştan Büyü/i.test(o[0]));
  const t = oz ? oz[1] : '';
  const kz = /KZ\s*(\d+)/.exec(t), at = /saldırı\s*([+-]\d+)/i.exec(t);
  const yuva = {}; let m; const re = /(\d)(?:\.\s*seviye)?\s*\((\d+)(?:\s*yuva)?\)/g;
  while ((m = re.exec(t))) yuva[+m[1]] = +m[2];
  return { kz: kz ? +kz[1] : null, atak: at ? +at[1] : null, yuva, metin: t };
}
function tpYaratikBuyuHTML(y, kim) {
  const L = tpYaratikBuyuListe(y).filter(ad => BUYU_BUL[ad]); if (!L.length) return '';
  const B = tpYaratikBuyuBilgi(y);
  const ie = kim && dm.ini.liste.find(z => z.ad === kim && !z.kid);
  const gruplar = {}; L.forEach(ad => { const sv = BUYU_BUL[ad].seviye || 0; (gruplar[sv] = gruplar[sv] || []).push(ad); });
  const kisa = ad => { const d = String((BUYU_DETAY[ad] || [])[4] || ''); const c = d.split(/(?<=\.)\s/)[0]; return c.length > 140 ? c.slice(0, 137) + '…' : c; };
  return `<h4>✨ Büyüler${B.kz ? ` <small>KZ ${B.kz}${B.atak != null ? ` · büyü saldırısı ${isaret(B.atak)}` : ''}</small>` : ''}</h4>
    ${Object.keys(gruplar).sort((a, b) => a - b).map(sv => {
      const n = B.yuva[sv] || 0; const kul = ie ? ((ie.buyuYuva || {})[sv] || 0) : 0;
      const daire = +sv && n ? ` ${Array.from({ length: n }, (_, i) => ie ? `<button class="sb-yuva${i < kul ? ' dolu' : ''}" data-eylem="yYuva" data-kim="${esc(kim)}" data-yad="${esc(y.ad)}" data-sv="${sv}" data-i="${i}" title="Yuva harcandı / geri al"></button>` : '<span class="sb-yuva"></span>').join('')} <small>${ie ? `${n - kul}/${n} kaldı` : n + ' yuva'}</small>` : '';
      return `<div class="sb-buyu-sv"><b>${+sv ? sv + '. seviye' : 'Cantrip'}</b>${daire}
        ${gruplar[sv].map(ad => `<div class="sb-buyu"><button class="buyu-ad" data-detay="${esc(ad)}" title="Açıklamayı aç">${esc(ad)}</button>${BUYU_BUL[ad].kons ? ' <small>K</small>' : ''}${kim ? ` <button class="dm-zar" data-eylem="yBuyuSec" data-ad="${esc(ad)}" data-kim="${esc(kim)}" data-yad="${esc(y.ad)}" title="Savaş sayfasında bu büyüyü hazırla">✨ seç</button>` : ''}<div class="sb-buyu-kisa">${esc(kisa(ad))}</div></div>`).join('')}</div>`;
    }).join('')}`;
}
function tpYBuyuSec(t) {
  const y = yaratikBul(t.dataset.yad); const B = y ? tpYaratikBuyuBilgi(y) : {};
  const i = dm.ini.liste.findIndex(z => z.ad === t.dataset.kim);
  dm.ini.spB = Object.assign({}, dm.ini.spB || {}, { ad: t.dataset.ad, sv: '', kz: B.kz != null ? String(B.kz) : (dm.ini.spB || {}).kz, atak: B.atak != null ? String(B.atak) : (dm.ini.spB || {}).atak });
  if (i >= 0 && i !== dm.ini.sira && !confirm(`${t.dataset.kim} şu an sırada değil. Sırayı ona getirip büyüyü hazırlayayım mı?`)) return;
  if (i >= 0) dm.ini.sira = i;
  if (dm.sekme !== 'masa') dm.sekme = 'inisiyatif'; const md = document.getElementById('modal'); if (md) md.hidden = true;
}
function tpYYuva(t) {
  const ie = dm.ini.liste.find(z => z.ad === t.dataset.kim && !z.kid); if (!ie) return;
  ie.buyuYuva = ie.buyuYuva || {}; const sv = t.dataset.sv; const i = +t.dataset.i; const kul = ie.buyuYuva[sv] || 0;
  ie.buyuYuva[sv] = i < kul ? i : i + 1;
  const md = document.getElementById('modal'); const y = yaratikBul(t.dataset.yad);
  if (md && !md.hidden && y) modalAc(statBlokHTML(y, ie.ad));
}
/* DM büyüyü yapınca: yaratığın listesindeki büyü ise uygun yuvayı harca */
function tpYaratikYuvaHarca(x, ad, sv) {
  if (!x || !x.yad || !sv) return '';
  const y = yaratikBul(x.yad); if (!y || !tpYaratikBuyuListe(y).includes(ad)) return '';
  const B = tpYaratikBuyuBilgi(y); x.buyuYuva = x.buyuYuva || {};
  for (let l = sv; l <= 9; l++) { const n = B.yuva[l] || 0; if ((x.buyuYuva[l] || 0) < n) { x.buyuYuva[l] = (x.buyuYuva[l] || 0) + 1; return ` · ${l}. sv yuva (${n - x.buyuYuva[l]}/${n} kaldı)`; } }
  return Object.keys(B.yuva).length ? ' · ⚠ uygun yuva kalmadı' : '';
}
/* yaratığın büyü listesi: veri yoksa özellik metnindeki büyü adlarından çıkar */
function tpYaratikBuyuListe(y) {
  if (!y) return [];
  if ((y.buyuler || []).length) return y.buyuler;
  const t = tpYaratikBuyuBilgi(y).metin; if (!t) return [];
  return Object.keys(BUYU_BUL).filter(ad => t.includes(ad));
}

/* ======================= sınıf yetenekleri çubuğu (oyuncu zar paneli) ======================= */
const YK_ACIKLAMA = {
  atilim: 'Bu tur bir ek eylem kazanırsınız.',
  yilmaz: 'Başarısız bir kurtarma zarını yeniden atın (yeni sonucu kullanmak zorundasınız).',
  kanal: 'İlahi Kanal kullanıldı (seçtiğiniz etkiyi DM\'e söyleyin).',
  sezgi: 'Eylem: 60 ft içindeki göksel, iblis ve ölümsüzleri sezersiniz.',
  vahsi: 'Hayvan biçimine girdiniz (biçimin CP\'si ve istatistikleri DM ile).',
  dogal: 'Kısa dinlenmede harcanmış yuvaları geri alın.',
  toparlanma: 'Kısa dinlenmede harcanmış yuvaları geri alın.',
  savasrahibi: 'Saldırı eyleminden sonra bonus eylemle bir silah saldırısı.',
  parlama: 'Tepki: size saldıranın saldırısına dezavantaj.',
  firtina: 'Tepki: size vurana 2d8 yıldırım/gök gürültüsü hasarı (ÇEV kurtarması yarı).',
  arinma: 'Dokunduğunuz yaratıktaki bir büyüyü sonlandırın.',
  dayanik: 'CP 0 yerine 1\'e düştünüz.',
  lider: '10 dk konuşma: 6 yaratığa geçici CP.',
  sifaci: 'Şifacı çantası: 1d6+4+hedefin can zarı sayısı kadar CP.',
  talih: 'Bir d20 atışına avantaj alın.',
  sans: 'Iskalayan saldırıyı isabete ya da başarısız kontrolü 20\'ye çevirin.',
  ustad: 'Bir dakikalık yalvarışla pakt yuvalarınızı yenileyin.',
  kehanet: 'Kehanet zarlarından birini bir atışın yerine koyun.',
};
/* 5.5: ne yaptığı adından anlaşılmayan düğmeler */
const YK_ACIKLAMA24 = {
  yilmaz: 'Başarısız bir kurtarmayı savaşçı seviyen kadar ek ile yeniden at; yeni sonuç geçerli.',
  surekliofke: 'İnisiyatif atınca harcadığın bütün öfke haklarını geri alırsın.',
  gozkorkut: '30 ft içinde seçtiklerin BİL kurtarması yapar; başaramayan 1 dk Korkmuş (tur sonunda yeniden atar).',
  cosku: '60 ft içinde en çok 10 müttefik, sıradaki turunun başına dek saldırı ve kurtarmalarda avantajlı.',
  tanriofke: 'Öfkelenince 1 dk: uçuş; nekrotik, psişik ve ışıltı direnci; düşen birini tepki ve bir öfke hakkıyla kurtarabilirsin.',
  kandiran: 'Yuvayla büyüleme ya da yanılsama büyüsü yaptıktan hemen sonra: 60 ft içindeki biri BİL kurtarması yapar; başaramazsa 1 dk Büyülenmiş ya da Korkmuş.',
  hasmet: '1 dk (konsantrasyon): şimdi ve her turunda bonus eylemle yuvasız Command yaparsın.',
  kirilmaz: '1 dk: bir turda sana ilk kez isabet eden KAR kurtarması yapar; başaramazsa saldırısı ıskalar.',
  mudahale24: '5. seviyeye kadar, tepki istemeyen bir rahip büyüsünü yuvasız ve malzemesiz yaparsın.',
  isiktac: '1 dk: 60 ft parlak ışık; içindeki düşmanlar ateş ve ışıltı büyülerine karşı dezavantajlı kurtarır.',
  dirilis: 'Bir Vahşi Biçim hakkını harcanmış bir 1. seviye yuvaya çevirir.',
  ayadim: '30 ft içinde boş bir yere ışınlanırsın; bu turdaki sıradaki saldırın avantajlı.',
  dusmantani: '30 ft içindeki bir yaratığın bağışıklıklarını, dirençlerini ve zayıflıklarını öğrenirsin.',
  psisicrama: 'Bu turun sonuna dek hızının iki katı kadar uçarsın.',
  gucsiper: '1 dk: 30 ft içinde seçtiğin yaratıklar yarım siper alır.',
  metabolizma: 'İnisiyatif atınca bütün odak puanlarını geri alır ve dövüş zarın + keşiş seviyen kadar iyileşirsin.',
  yagmur24: 'Darbe Yağmuru sırasında her vuruşun yerine odaksız Şifa Eli yapabilir, bir isabete de odaksız Zarar Eli ekleyebilirsin.',
  gorkemli: '10 ft içinde isabet alan birine ZS olarak KAR eklenir; saldırı ıskalarsa sen de saldırana bir saldırı yaparsın.',
  buyuhirsiz: 'Sana büyü yapan yaratık ZEK kurtarması yapar; başaramazsa büyü sana işlemez ve 8 saat senin olur.',
  zihinparca: 'Psişik Bıçakla Sinsi Saldırı hasarı verince: hedef BİL kurtarması yapar; başaramazsa 1 dk Sersemlemiş.',
  efsun: '1 dk: efsuncu büyülerinin KZ\'si 1 artar, büyü saldırıların avantajlı olur.',
  efsuntop: 'Kısa dinlenme bitince efsuncu seviyenin yarısı kadar puan geri alırsın.',
  cokus: '120 ft içinde bir yere ışınlanırsın; geride bıraktığın yerin 30 ft çevresindekiler GÜÇ kurtarması yapar: 3d10 güç hasarı ve oraya çekilme.',
  denge: '60 ft içindeki birinin d20 atışındaki avantaj ya da dezavantajı kaldırırsın.',
  duzentrans: '1 dk: sana saldırılar avantaj alamaz; d20 atışlarında 9 ve altı 10 sayılır.',
  suvari: '30 ft küpte: 100 CP iyileştirme dağıtılır, kırık eşyalar onarılır, 6. seviyeye kadar büyüler biter.',
  kanat: '1 saat 60 ft uçma hızı.',
  ehlidalga: 'Yuvayla efsuncu büyüsü yapınca: yaban büyüsü tablosundan istediğin etkiyi seçersin (son satır hariç).',
  kurnazlik: '1 dakikalık ayinle harcanmış pakt yuvalarının yarısını (yukarı yuvarla; 20. seviyede tümünü) geri alırsın.',
  buyuleyen: 'İsabet eden saldırının hasarı yarıya iner; saldıran BİL kurtarması yapar, başaramazsa sana verdiği kadar psişik hasar alır.',
  yakan: 'Sen ya da 60 ft içindeki biri ölüm kurtarması atacakken: CP\'sinin yarısıyla ayağa kalkar; 30 ft içinde seçtiklerin 2d8 + KAR ışıltı alır ve Kör olur.',
  durugoru: 'Uyanık Zihin bağındaki yaratık BİL kurtarması yapar; başaramazsa sana saldırıları dezavantajlı, seninkiler avantajlı.',
  benlik: 'Sana isabet eden bir saldırı ıskalar.',
  tasbilgi: '10 dk, 60 ft titreşim duyusu; taş bir yüzeyde ya da ona dokunurken.',
  ejderucus: '10 dk, yürüme hızın kadar uçma hızı.',
  iribicim: '10 dk Büyük boy: GÜÇ kontrollerinde avantaj, hız +10 ft.',
  gokselacilis: '1 dk: kanat, ışık ya da korku biçimi seçersin; turda bir kez hasarına yeterlilik bonusun eklenir.',
  sifadokunus: 'Dokunduğun biri bu kadar d4 iyileşir.',
};
function ykIpucu(r, s) {
  const t = r.aciklama || (s.k24 && YK_ACIKLAMA24[r.id]) || (r.buyu ? r.buyu + ' büyüsünü yuva harcamadan yaparsın.' : '') || (r.isabet ? `Saldırın isabet edince zar panelinden eklenir: +${r.isabet} ${r.tur}.` : '') || YK_ACIKLAMA[r.id] || r.not || 'Kullan';
  const on = { e: 'Eylem: ', b: 'Bonus eylem: ', t: 'Tepki: ' }[r.eko] || ''; return t.startsWith(on) ? t : on + t;
}
const YK_KI24 = { yagmur: 'Darbe Yağmuru: bonus eylemle iki silahsız vuruş (10. seviyeden sonra üç).', sabir: 'Sabırlı Savunma (1): bonus eylemle Geri Çekilme ve Kaçınma birlikte (10. sv: 2 dövüş zarı geçici CP).', ruzgar: 'Rüzgâr Adımı (1): bonus eylemle Atılma ve Geri Çekilme birlikte, zıplama iki katı.', sabirB: 'Geri Çekilme: odak harcamadan bonus eylem.', ruzgarB: 'Atılma: odak harcamadan bonus eylem.' };
function ykKi(a, s) { return (s.k24 && YK_KI24[a]) || YK_KI[a] || ''; }
const YK_KI = { yagmur: 'Darbe Yağmuru: Saldırı eyleminden sonra bonus eylemle iki silahsız saldırı.', sabir: 'Sabırlı Savunma: bonus eylemle Kaçınma (Dodge).', ruzgar: 'Rüzgâr Adımı: bonus eylemle Atılma ya da Geri Çekilme, zıplama mesafesi iki katı.', sersem: 'Sersemletici Darbe' };
function ykKalan(c, r) { const o = c.ch.oyun || {}; return r.sayi ? (parseInt((o.kalan || {})[r.id]) >= 0 ? parseInt(o.kalan[r.id]) : r.max) : r.max - (((o.kaynak || {})[r.id]) || 0); }
function ykHarca(c, r, n = 1) {
  const o = c.ch.oyun = c.ch.oyun || {}; const k = ykKalan(c, r); if (k < n) return false;
  if (r.sayi) { o.kalan = o.kalan || {}; o.kalan[r.id] = k - n; } else { o.kaynak = o.kaynak || {}; o.kaynak[r.id] = (o.kaynak[r.id] || 0) + n; }
  return true;
}
function ykPanelHTML() {
  const c = tpBaglam(); if (!c) return '';
  const s = hesapla(c.ch); const cevrim = typeof ES !== 'undefined' && ES.durum === 'acik';
  const L = (s.kaynaklar || []).filter(r => !(r.id === 'vahsi' && typeof vahsiSinir === 'function' && vahsiSinir(s)) && !(r.id === 'kanal' && typeof kanalSecenek === 'function' && kanalSecenek(s).length)); void cevrim;
  const barb = s.sinifSv ? s.sinifSv('barbarian') : (c.ch.sinif === 'barbarian' ? s.seviye : 0);
  if (barb >= 20 && !s.k24 && !L.some(r => r.id === 'ofke')) L.unshift({ id: 'ofke', ad: 'Öfke (Rage)', max: Infinity, sinirsiz: true, not: 'hasar +4' });
  const o = Object.assign({}, c.ch.oyun || {}); if (!L.some(r => r.id === 'ofke')) o.ofkeli = false; if (typeof o.ofkeli === 'boolean') OZ.ek.ofke = o.ofkeli;
  const d = (v, yazi, t, kapali, aktif) => `<button type="button" class="zp-chip${aktif ? ' aktif' : ''}" data-yk="${esc(v)}"${kapali ? ' disabled' : ''} title="${esc(t)}">${yazi}</button>`;
  const kisa = r => esc(r.ad.replace(/ \(.*\)/, ''));
  const monk = s.sinifSv ? s.sinifSv('monk') : (c.ch.sinif === 'monk' ? s.seviye : 0);
  const HUNER_K = ['sansli', 'ustunlukH', 'lider', 'sifaci'];
  const ciz = r => {
    const k = r.sinirsiz ? 1 : ykKalan(c, r); const kal = r.sinirsiz ? '<small>sınırsız</small>' : `<small>${k}/${r.max}</small>`;
    switch (r.id) {
      case 'ilham': return d('ilham:ilham', `🎵 Ozan İlhamı ${esc(r.not)} ver… ${kal}`, 'Bonus eylem: kime vereceğinizi seçin; oturumdaysa zar doğrudan o oyuncunun paneline gider', k < 1);
      case 'ofke': return o.ofkeli ? d('ofkeBitir', `😠 Öfkeli (${esc(r.not)}) · bitir`, 'Öfkeyi sonlandır', false, true) : d('ofke:ofke', `😠 Öfkelen ${kal}`, 'Bonus eylem: hasar bonusu, GÜÇ avantajı, ezme/delme/kesme direnci', k < 1);
      case 'ikinci': return d('ikinci:ikinci', `💚 İkinci Soluk ${esc(r.not)} ${kal}`, 'Bonus eylem: kendinizi iyileştirin', k < 1);
      case 'ki': return `<span class="zp-yk-grup">☯ ${s.k24 ? 'Odak' : 'Ki'} ${kal}</span>` + [...(s.k24 ? ['sabirB', 'ruzgarB'] : []), 'yagmur', 'sabir', 'ruzgar'].concat(monk >= 5 ? ['sersem'] : []).map(a => d('ki:ki:' + a, a === 'sersem' ? `Sersemletici Darbe (${esc(r.not)})` : esc(ykKi(a, s).split(':')[0]), a === 'sersem' ? 'Yakın isabetten sonra: hedef DAY kurtarması, başarısızsa sersemler. Hedef seçin.' : ykKi(a, s), !/B$/.test(a) && k < 1)).join('');
      case 'el': return d('el:el', `🤲 Şifalı Eller… ${kal} CP`, 'Dokunarak iyileştirin: kimi iyileştireceğinizi seçin', k < 1);
      case 'ustunluk': case 'ustunlukH': { const ML = (s.manevralar || []).filter(m => MANEVRALAR[m] && MANEVRALAR[m].tur !== 'tepki');
        if (!ML.length) return d('manevra:' + r.id, `⚔ Manevra ${esc(r.not)} ${kal}`, (s.manevralar || []).length ? 'Yalnızca tepki manevralarınız var (Parry/Riposte saldırı kartında çıkar). Bu düğme zarı genel olarak atar.' : 'Manevra seçilmemiş: karakter oluşturucuda Sınıf bölümünden seçin. Bu düğme üstünlük zarını genel olarak atar.', k < 1);
        return `<span class="zp-yk-grup" title="Manevra KZ ${s.manevraKZ}">⚔ Üstünlük ${esc(r.not)} ${kal}</span>` + ML.map(m => d('manevra:' + r.id + ':' + m, esc(MANEVRALAR[m].kisa), MANEVRALAR[m].aciklama + (MANEVRALAR[m].yet ? ` (KZ ${s.manevraKZ} ${YETENEK_KISA[MANEVRALAR[m].yet]} kurtarması)` : ''), k < 1)).join(''); }
      case 'nefes': return d('nefes:nefes', `🐉 Nefes Silahı ${esc(s.nefesZar || '')} ${kal}`, (s.ejder ? s.ejder.nefes + ' · ' : '') + 'hedefleri seçin; kurtarmayı DM atar', k < 1);
      case 'mudahale': return d('mudahale:mudahale', `🙏 İlahi Müdahale ${kal}`, r.not || '', k < 1);
      case 'sansli': return d('sansli:sansli', `🍀 Şans ${kal}`, 'Ek bir d20 atın ve istediğinizi seçin', k < 1);
      case 'buyuPuani': return d('puan:buyuPuani', `✨ Büyücülük Puanı ${kal}`, 'Harcanacak puanı girin', k < 1);
      default: return d('kullan:' + r.id, `${kisa(r)} ${kal}`, ykIpucu(r, s), k < 1);
    }
  };
  const dg = L.filter(r => !HUNER_K.includes(r.id)).map(ciz).join('');
  const hunerHTML = L.filter(r => HUNER_K.includes(r.id)).map(ciz).join('') + (typeof hunerEkHTML === 'function' ? hunerEkHTML(c, s, d) : '');
  const hunerBlok = hunerHTML ? `<details class="zp-yk zp-huner"${OZ.hunAcik !== false ? ' open' : ''}><summary data-hun-ozet>🎖 Hünerler (feat)</summary><div class="zp-durumlar">${hunerHTML}</div></details>` : '';
  const bos = L.some(r => !HUNER_K.includes(r.id)) ? '' : `<small class="zp-yk-bos">Bu karakterin harcanan başka sınıf kaynağı yok. Sinsi Saldırı, İlahi Darbe, Hex, Hunter's Mark gibi ek hasarlar saldırı isabet edince hasar satırında düğme olarak çıkar.</small>`;
  return `<details class="zp-yk"${OZ.ykAcik !== false ? ' open' : ''}><summary data-yk-ozet>⚡ Sınıf yetenekleri${o.ofkeli ? ' · 😠 öfkeli' : ''}</summary><div class="zp-durumlar">${dg}${typeof scPanelHTML === 'function' ? scPanelHTML(c, s, d) : ''}${bos}</div></details>${hunerBlok}`;
}
function ykTik(v) {
  const c = tpBaglam(); if (!c) return;
  const s = hesapla(c.ch); const o = c.ch.oyun = c.ch.oyun || {};
  const [a, id, alt] = v.split(':');
  if (a === 'sc') { scYap(c, s, id, alt); return; }
  OZ._ekoBekle = null; { const T = { ofke: 'b', ikinci: 'b', ilham: 'b', el: s.k24 ? 'b' : 'e', nefes: s.k24 && ekoAl(c).sk > 0 ? null : 'e', mudahale: 'e' }[a] || (a === 'manevra' && alt && typeof MANEVRALAR !== 'undefined' && MANEVRALAR[alt] && MANEVRALAR[alt].eko ? MANEVRALAR[alt].eko : a === 'ki' && alt !== 'sersem' ? 'b' : a === 'kullan' ? ({ savasrahibi: 'b', kanal: 'e', vahsi: 'e', sezgi: 'e', arinma: 'e', parlama: 't', firtina: 't' })[id] : null); if (T) { if (!ekoIzin(c, T, a)) return; OZ._ekoBekle = { tur: T, neden: a, serbest: a === 'ki' && alt === 'yagmur' ? (s.k24 && TP_SV(s, 'monk') >= 10 ? 3 : 2) : id === 'savasrahibi' ? 1 : 0 }; } if (a === 'kullan' && id === 'atilim') OZ._ekoBekle = { atilim: true }; }
  if (a === 'nefes' && s.k24) OZ._ekoBekle = { tur: 'nefes' }; // 5.5: Saldırı eylemindeki bir saldırının yerine geçer
  let r = (s.kaynaklar || []).find(x => x.id === id);
  if (!r && id === 'ofke' && (s.sinifSv ? s.sinifSv('barbarian') : (c.ch.sinif === 'barbarian' ? s.seviye : 0)) >= 20) r = { id: 'ofke', ad: 'Öfke (Rage)', max: Infinity, sinirsiz: true, not: 'hasar +4' };
  const yok = () => alert('Bu yeteneğin hakkı kalmadı (dinlenince yenilenir).');
  const kalanYazi = () => r && !r.sinirsiz ? ` · kalan ${ykKalan(c, r)}/${r.max}` : '';
  const harca = (n = 1) => r.sinirsiz || ykHarca(c, r, n);
  const iyiles = n => { const maks = s.hp; const once = o.hp === '' || o.hp == null ? maks : +o.hp; o.hp = Math.min(maks, once + n); if (o.hp > 0) { o.olumB = 0; o.olumF = 0; } return `CP ${once} → ${o.hp}/${maks}`; };
  const hedef = OZ.hedefler.slice();
  let g = null;
  if (a === 'ofkeBitir') { o.ofkeli = false; OZ.ek.ofke = false; g = { ad: '😠 Öfke bitti', detay: '' }; }
  else if (!r) return;
  else if (a === 'ilham') {
    if (ykKalan(c, r) < 1) return yok();
    tpKisiSec({ baslik: `🎵 Ozan İlhamı (${r.not}) kime?`, aciklama: 'Bonus eylem · 60 ft içinde sizi duyabilen bir yaratık (kendiniz hariç).', benDahil: false }, sec => {
      if (!ykHarca(c, r)) return yok();
      const ad = sec[0]; const gitti = tpOturumdaMi(ad) && typeof ES !== 'undefined' && ES.conn;
      if (gitti) esGonder(ES.conn, { t: 'etkiVer', tur: 'ilham', zar: r.not, hedef: [ad] });
      ykBitir(c, { ad: `🎵 Ozan İlhamı → ${ad}`, toplam: '🎵', sinif: 'buyu', detay: esc(`${r.not} zarı verildi${gitti ? ' (oyuncunun zar paneline gitti)' : ': 10 dk içinde bir saldırı, kontrol ya da kurtarma zarına ekleyebilir'}${kalanYazi()}`) });
    });
    return;
  }
  else if (a === 'ofke') { if (!harca()) return yok(); o.ofkeli = true; OZ.ek.ofke = true; g = { ad: '😠 Öfkelendi', toplam: '😠', detay: esc(`1 dk: GÜÇ kontrol ve kurtarmalarında avantaj (kendiliğinden), ezme/delme/kesme hasarına direnç (saldırı kartında seçenek çıkar), yakın GÜÇ saldırılarında ${r.not}${kalanYazi()}`) }; }
  else if (a === 'ikinci') { if (!ykHarca(c, r)) return yok(); const z = ozIfade(r.not); g = { ad: '💚 İkinci Soluk', toplam: z.toplam, detay: esc(`${z.detay} · ${iyiles(z.toplam)}${kalanYazi()}`) }; }
  else if (a === 'el') {
    const k = ykKalan(c, r); if (k < 1) return yok();
    tpKisiSec({ baslik: `🤲 Şifalı Eller kime? (havuzda ${k} CP)`, aciklama: `${s.k24 ? 'Bonus eylem' : 'Eylem'} · dokunduğunuz bir yaratık.`, benDahil: true, miktar: { etiket: 'Kaç CP', max: k, deger: k } }, (sec, n) => {
      const ad = sec[0]; const ben = ad === (c.ch.ad || '');
      if (!(n > 0)) return; if (n > ykKalan(c, r)) { alert(`Havuzda yalnızca ${ykKalan(c, r)} CP var.`); return; }
      ykHarca(c, r, n);
      if (ben) return ykBitir(c, { ad: '🤲 Şifalı Eller', toplam: n, detay: esc(`${iyiles(n)}${kalanYazi()}`) });
      const gitti = tpOturumdaMi(ad) && typeof ES !== 'undefined' && ES.conn;
      if (gitti) esGonder(ES.conn, { t: 'etkiVer', tur: 'iyiles', miktar: n, hedef: [ad] });
      ykBitir(c, { ad: `🤲 Şifalı Eller → ${ad}`, toplam: n, detay: esc(`${n} CP iyileştirme${gitti ? ' (CP\'sine eklendi)' : ''}${kalanYazi()}`) });
    });
    return;
  }
  else if (a === 'ki') {
    if (alt === 'sersem' && !hedef.length) { alert('Önce inisiyatif listesinden hedefi seçin.'); return; }
    if (!/B$/.test(alt) && !ykHarca(c, r)) return yok();
    if (alt === 'ruzgar' || alt === 'ruzgarB') { if (s.k24) { const E = ekoAl(c); E.ftEk = (E.ftEk || 0) + (s.hiz || 30); } }
    if (alt === 'sersem') { const kz = +((/KZ (\d+)/.exec(r.not) || [])[1]) || 10; g = { ad: `☯ Sersemletici Darbe → ${hedef.join(', ')}`, toplam: '☯', detay: esc(`KZ ${kz} DAY kurtarması, başarısızsa bir sonraki turunuzun ${s.k24 ? 'başına' : 'sonuna'} dek Sersemlemiş${s.k24 ? '; kurtarırsa hızı yarıya iner ve ona karşı sıradaki saldırı avantajlı' : ''}${kalanYazi()}`), hedef, gid: 'yk' + Date.now().toString(36), kurtarma: { yet: 'CON', kz, durumlar: ['Sersemlemiş'], buyu: 'Sersemletici Darbe' } }; }
    else g = { ad: '☯ ' + ykKi(alt, s).split(':')[0], toplam: '☯', detay: esc(ykKi(alt, s).split(': ').slice(1).join(': ') + kalanYazi()) };
  }
  else if (a === 'manevra' && alt && typeof MANEVRALAR !== 'undefined' && MANEVRALAR[alt]) { manevraYap(c, s, r, alt, hedef, kalanYazi); return; }
  else if (a === 'manevra') {
    if (!ykHarca(c, r)) return yok(); const z = ozIfade(/^d/.test(r.not) ? '1' + r.not : r.not);
    { /* son saldırı bu hedeflere ıskaladıysa zar ek hasar olarak gitmesin */
      const son = (OZ.gecmis || []).find(x => x.saldiri && typeof x.saldiri.toplam === 'number');
      const vuran = son && son.isabetSonuc ? son.isabetSonuc.filter(v => v.vurdu).map(v => v.ad) : null;
      if (vuran && hedef.length && !hedef.some(h => vuran.includes(h))) {
        g = { ad: '⚔ Üstünlük zarı', toplam: z.toplam, detay: esc(`${z.detay} · son saldırı ıskaladı: hasar uygulanmadı (manevraya göre atışa ekleyin)${kalanYazi()}`) };
        return ykBitir(c, g);
      }
    }
    g = { ad: '⚔ Üstünlük zarı' + (hedef.length ? ' → ' + hedef.join(', ') : ''), toplam: z.toplam, detay: esc(`${z.detay}${hedef.length ? ' · ek hasar DM\'e gitti' : ' · manevraya göre hasara / atışa ekleyin'}${kalanYazi()}`) };
    if (hedef.length) Object.assign(g, { hasar: z.toplam, hedef, gid: 'yk' + Date.now().toString(36) });
  }
  else if (a === 'nefes') {
    if (!ykHarca(c, r)) return yok(); const z = ozIfade(s.nefesZar || '2d6'); const yet = s.ejder && /DAY/.test(s.ejder.nefes) ? 'CON' : 'DEX';
    const tip = s.ejder ? s.ejder.hasar.toLowerCase() : '';
    g = { ad: `🐉 Nefes Silahı${hedef.length ? ' → ' + hedef.join(', ') : ''}`, toplam: z.toplam, detay: esc(`${z.detay} ${tip} · KZ ${s.nefesDC} ${YETENEK_KISA[yet]} kurtarması, başarıda yarı${kalanYazi()}`) };
    if (hedef.length) Object.assign(g, { hasar: z.toplam, hedef, gid: 'yk' + Date.now().toString(36), kurtarma: { yet, kz: s.nefesDC, yari: true, buyu: 'Nefes Silahı' } });
  }
  else if (a === 'mudahale') {
    if (!ykHarca(c, r)) return yok(); const oto = /otomatik/.test(r.not); const esik = +((/%(\d+)/.exec(r.not) || [])[1]) || 0; const z = ozZar(100);
    const ok = oto || z <= esik; g = { ad: '🙏 İlahi Müdahale', toplam: ok ? '✓' : '✗', detay: esc(oto ? 'Tanrınız otomatik olarak yanıt verir.' : `d100[${z}] ≤ ${esik}? ${ok ? 'Tanrınız müdahale ediyor! (7 gün yeniden denenemez)' : 'Yanıt yok.'}`) };
  }
  else if (a === 'sansli') { if (!ykHarca(c, r)) return yok(); const z = ozZar(20); g = { ad: '🍀 Şans puanı', toplam: z, detay: esc(`ek d20[${z}]: saldırı, kontrol ya da kurtarma için iki zardan birini seçin; size yapılan saldırıda da kullanılabilir${kalanYazi()}`) }; }
  else if (a === 'puan') {
    const k = ykKalan(c, r); const n = parseInt(prompt(`Kaç büyücülük puanı harcanacak? (kalan ${k})`, '1')); if (!(n > 0)) return; if (n > k) { alert(`Yalnızca ${k} puan var.`); return; }
    ykHarca(c, r, n); g = { ad: `✨ ${n} büyücülük puanı harcandı`, toplam: n, detay: esc(`Metamagic ya da yuva yaratma için${kalanYazi()}`) };
  }
  else { if (!ykHarca(c, r)) return yok(); g = { ad: `${r.ad.replace(/ \(.*\)/, '')} kullanıldı`, toplam: '✓', detay: esc((YK_ACIKLAMA[r.id] || r.not || '') + kalanYazi()) }; }
  if (g && OZ._ekoBekle) ekoBekleyenIsle(c);
  c.kaydet(); c.yenile(); OZ.ykAcik = true;
  if (g) ozEkle(g); else ozPanel();
}
document.addEventListener('click', e => {
  const t = e.target; if (!t.closest) return;
  const y = t.closest('[data-yk]'); if (y) { e.stopPropagation(); ykTik(y.dataset.yk); return; }
  if (t.closest('[data-hun-ozet]')) setTimeout(() => { const d = document.querySelector('#zar-panel .zp-huner'); OZ.hunAcik = !!(d && d.open); }, 0);
  if (t.closest('[data-yk-ozet]')) setTimeout(() => { const d = document.querySelector('#zar-panel .zp-yk'); OZ.ykAcik = !!(d && d.open); }, 0);
});
/* oyuncu sayfası yeniden çizilince (sınıf/seviye/sayaç/dinlenme/DM eşitlemesi) zar panelini de yenile */
if (typeof ciz === 'function' && typeof ozPanel === 'function' && typeof dm === 'undefined') {
  const _cizYk = ciz;
  // eslint-disable-next-line no-global-assign
  ciz = function (...a) {
    // kendi konsantrasyonu bitince kendine verdiği buff (Bless) kalkar
    try { const o = ch.oyun || {}; if (Array.isArray(o.etkiler)) { const ben = ch.esId || 'ben'; const L = o.etkiler.filter(e => !(e.kons && e.kaynakEsId === ben && o.kons !== e.ad)); if (L.length !== o.etkiler.length) o.etkiler = L; } } catch (e) { /* yok */ }
    const r = _cizYk.apply(this, a); try { if (document.getElementById('zar-panel')) ozPanel(); } catch (e) { /* yok */ } return r; };
}

/* ======================= "Kime?" seçici (buff / iyileştirme hedefi) ======================= */
function ykBitir(c, g) { if (g && OZ._ekoBekle) ekoBekleyenIsle(c); c.kaydet(); c.yenile(); OZ.ykAcik = true; if (g) ozEkle(g); else ozPanel(); }
/* oturumdaki grup üyesi mi (DM'deki karakter listesinde ya da inisiyatifteki oyuncularda) */
function tpOturumdaMi(ad) {
  if (typeof ES === 'undefined' || ES.durum !== 'acik') return false;
  return (ES.grup || []).some(x => x.ad === ad) || ((ES.ini && ES.ini.liste) || []).some(x => x.oyuncu && x.ad === ad);
}
function tpKisiListe(benDahil) {
  const ben = (typeof ch !== 'undefined' && ch.ad) || 'Ben'; const L = [];
  const ekle = (ad, not) => { if (ad && !L.some(x => x.ad === ad)) L.push({ ad, not }); };
  if (benDahil) ekle(ben, 'siz');
  if (typeof ES !== 'undefined' && ES.durum === 'acik') {
    (ES.grup || []).forEach(x => ekle(x.ad, x.bagli ? 'bağlı' : 'grupta'));
    ((ES.ini && ES.ini.liste) || []).filter(x => x.oyuncu).forEach(x => ekle(x.ad, 'savaşta'));
  }
  return benDahil ? L : L.filter(x => x.ad !== ben);
}
/* o: { baslik, aciklama, benDahil, coklu, max, miktar:{etiket,max,deger}, secili:[] }  cb(secilenAdlar, miktar) */
function tpKisiSec(o, cb) {
  document.getElementById('tp-kisi')?.remove();
  const L = tpKisiListe(o.benDahil).concat(o.disi ? etkiDisi() : []); const secili = new Set(o.secili || []);
  const el = document.createElement('div'); el.id = 'tp-kisi';
  const cevrim = typeof ES !== 'undefined' && ES.durum === 'acik';
  el.innerHTML = `<div class="tp-kisi-kutu" role="dialog" aria-label="${esc(o.baslik)}">
    <h4>${esc(o.baslik)}</h4>${o.aciklama ? `<p class="tp-kisi-not">${esc(o.aciklama)}${o.coklu && o.max ? ` En çok ${o.max} hedef.` : ''}</p>` : ''}
    <div class="tp-kisi-liste">${L.map(x => o.coklu
      ? `<label class="tp-kisi-sec"><input type="checkbox" value="${esc(x.ad)}"${secili.has(x.ad) ? ' checked' : ''}> ${esc(x.ad)} <small>${esc(x.not)}</small></label>`
      : `<button type="button" class="dugme kucuk tp-kisi-sec" data-kisi="${esc(x.ad)}">${esc(x.ad)} <small>${esc(x.not)}</small></button>`).join('')}
      ${L.length ? '' : `<p class="tp-kisi-not">${cevrim ? 'Grupta başka oyuncu görünmüyor.' : 'Oturuma bağlı değilsiniz; adını yazın.'}</p>`}</div>
    <div class="tp-kisi-elle"><input type="text" placeholder="Başka biri (ad yazın)" aria-label="Başka hedef adı"></div>
    ${o.miktar ? `<label class="tp-kisi-miktar">${esc(o.miktar.etiket)} <input type="number" min="1" max="${o.miktar.max}" value="${o.miktar.deger}"> <small>/ ${o.miktar.max}</small></label>` : ''}
    <div class="tp-kisi-alt">${o.coklu || o.miktar ? '<button type="button" class="dugme kucuk ana" data-kisi-tamam>Tamam</button>' : '<button type="button" class="dugme kucuk ana" data-kisi-tamam>Yazılan kişiye ver</button>'}<button type="button" class="dugme kucuk" data-kisi-iptal>İptal</button></div></div>`;
  document.body.appendChild(el);
  let tek = null;
  const bitir = () => {
    const elle = el.querySelector('.tp-kisi-elle input').value.trim().slice(0, 60);
    let adlar = o.coklu ? [...el.querySelectorAll('.tp-kisi-liste input:checked')].map(i => i.value) : (tek ? [tek] : []);
    if (elle) adlar = o.coklu ? [...adlar, elle] : [elle];
    adlar = [...new Set(adlar)];
    if (!adlar.length) { alert('Bir hedef seçin ya da adını yazın.'); return; }
    if (o.coklu && o.max && adlar.length > o.max) { alert(`En çok ${o.max} hedef seçebilirsiniz.`); return; }
    const n = o.miktar ? Math.min(o.miktar.max, parseInt(el.querySelector('.tp-kisi-miktar input').value) || 0) : null;
    el.remove(); cb(adlar, n);
  };
  el.addEventListener('click', e => {
    e.stopPropagation();
    const k = e.target.closest('[data-kisi]');
    if (k) { tek = k.dataset.kisi; if (o.miktar) { el.querySelectorAll('[data-kisi]').forEach(b => b.classList.toggle('ana', b === k)); return; } bitir(); return; }
    if (e.target.closest('[data-kisi-tamam]')) { bitir(); return; }
    if (e.target.closest('[data-kisi-iptal]') || e.target === el) el.remove();
  });
  el.addEventListener('keydown', e => { if (e.key === 'Escape') el.remove(); if (e.key === 'Enter' && e.target.tagName === 'INPUT') bitir(); });
  // miktarlı seçimde varsayılan: kendisi
  if (o.miktar && o.benDahil && L[0]) { tek = L[0].ad; el.querySelector('[data-kisi]')?.classList.add('ana'); }
}

/* ======================= tur ekonomisi: eylem / bonus eylem / tepki / hareket ======================= */
/* ch.oyun.eko = { e: kullanılan eylem, eMax: 1 (+ Eylem Atılımı), b, t, ft: yürünen, ftEk: Atılma ile eklenen, sk: saldırı eyleminde kalan saldırı, anah } */
function ekoEkSaldiri(s, ch) {
  const sv = id => (s.sinifSv ? s.sinifSv(id) : (ch.sinif === id ? s.seviye : 0));
  const f = sv('fighter'); if (f >= 20) return 4; if (f >= 11) return 3; if (f >= 5) return 2;
  if (['barbarian', 'monk', 'paladin', 'ranger'].some(id => sv(id) >= 5)) return 2;
  if (sv('bard') >= 6 && s.altVar && s.altVar('bard', 'valor')) return 2;
  return 1;
}
function ekoAl(c) { const o = c.ch.oyun = c.ch.oyun || {}; if (!o.eko || typeof o.eko !== 'object') o.eko = { e: 0, eMax: 1, b: 0, t: 0, ft: 0, ftEk: 0, sk: 0 }; return o.eko; }
function ekoSifirla(c, tepkiDahil = true) { const E = ekoAl(c); Object.assign(E, { e: 0, eMax: 1, b: 0, ft: 0, ftEk: 0, sk: 0, serbest: 0 }); if (tepkiDahil) E.t = 0; OZ.ekoUyari = null; }
function ekoKaydet(c) { c.kaydet(); if (typeof ozPanel === 'function') ozPanel(); }
function ekoHarca(c, tur, neden) {
  const E = ekoAl(c);
  if (tur === 'e') E.e++; else if (tur === 'b') E.b++; else if (tur === 't') E.t++;
  E.son = neden || ''; ekoKaydet(c);
}
function ekoSaldiri(c) {
  if (typeof dm !== 'undefined' || OZ._ekoSus) return;
  const E = ekoAl(c); const s = hesapla(c.ch);
  if (E.serbest > 0) E.serbest--; else if (E.sk > 0) E.sk--; else { E.e++; E.sk = ekoEkSaldiri(s, c.ch) - 1; }
  setTimeout(() => ekoKaydet(c), 0);
}
function ekoBuyu(ad) {
  const c = tpBaglam(); if (!c) return;
  const tur = ekoBuyuTur(ad); // Hızlı Büyü ve hakla yapılan büyüler kendi süresinden farklı hak harcar
  if (tur) ekoHarca(c, tur, ad);
}
function ekoBekleyenIsle(c) {
  const B = OZ._ekoBekle; OZ._ekoBekle = null; if (!B) return;
  const E = ekoAl(c);
  if (B.atilim) { E.eMax = (E.eMax || 1) + 1; return; }
  if (B.tur === 'nefes') { if (E.sk > 0) E.sk--; else { E.e = (E.e || 0) + 1; E.sk = ekoEkSaldiri(hesapla(c.ch), c.ch) - 1; } return; }
  if (B.tur === 'e') E.e++; else if (B.tur === 'b') E.b++; else if (B.tur === 't') E.t++;
  if (B.serbest) E.serbest = (E.serbest || 0) + B.serbest;
}
function ekoHareket(ft) {
  const c = tpBaglam(); if (!c || !(ft > 0)) return;
  const E = ekoAl(c); E.ft = (E.ft || 0) + ft; ekoKaydet(c);
}
/* inisiyatif güncellenince: sıra bana geldiyse turu sıfırla */
function ekoIniKontrol() {
  const c = tpBaglam(); if (!c) return;
  /* savaş bitti: eylemler yenilenir; yoksa yeni savaşın ilk sırası (yine 1. tur) aynı tur sanılıyordu */
  if (!ES.ini || !Array.isArray(ES.ini.liste) || !ES.ini.liste.length) { const E = ekoAl(c); if (E.anah) { ekoSifirla(c, true); delete E.anah; ekoKaydet(c); } return; }
  const x = ES.ini.liste[ES.ini.sira]; if (!x) return;
  const ben = x.esId ? x.esId === c.ch.esId : x.ad === c.ch.ad;
  const anah = ES.ini.tur + ':' + ES.ini.sira;
  const E = ekoAl(c);
  const once = OZ._ekoBen; OZ._ekoBen = ben; if (once === true && !ben && typeof gorunmezTurSonu === 'function') gorunmezTurSonu(c);
  if (ben && E.anah !== anah) { ekoSifirla(c, true); E.anah = anah; ekoKaydet(c); }
  else if (once !== ben && typeof ozPanel === 'function') ozPanel(); // sıra geçti: "Sıra sizde" ve bitir düğmesi kalkar
}
function ekoPanelHTML() {
  const c = tpBaglam(); if (!c) return '';
  const s = hesapla(c.ch); const E = ekoAl(c);
  const hizN = hareketHizi(c.ch, s); const hizMax = hizN ? hizN + (E.ftEk || 0) : 0; const kalanFt = Math.max(0, hizMax - (E.ft || 0));
  const ekS = ekoEkSaldiri(s, c.ch);
  const siram = typeof ES !== 'undefined' && ES.durum === 'acik' && ES.ini && Array.isArray(ES.ini.liste) && (() => { const x = ES.ini.liste[ES.ini.sira]; return x && (x.esId ? x.esId === c.ch.esId : x.ad === c.ch.ad); })();
  const kutu = (kod, ikon, ad, kul, max, ipucu) => {
    const kalan = max - kul; const cls = kalan > 0 ? 'var' : kalan < 0 ? 'asim' : 'yok';
    return `<button type="button" class="eko-k ${cls}" data-eko="${kod}" title="${esc(ipucu)} · tıkla: harca, sağ tık: geri al">${ikon} ${ad}${max > 1 ? ` <b>${Math.max(0, kalan)}/${max}</b>` : kalan > 0 ? ' <b>✓</b>' : ' <b>✗</b>'}</button>`;
  };
  return `<div class="zp-eko${siram ? ' siram' : ''}">
    ${(() => { const zor = typeof ekoZorunlu === 'function' && ekoZorunlu(); const U = OZ.ekoUyari; const u = U && Date.now() - U.zaman < 15000 ? `<div class="eko-uyari${/^✔/.test(U.metin) ? ' sakin' : ''}">${esc(U.metin)}</div>` : ''; return u || (zor && !siram ? '<div class="eko-uyari sakin">⏳ Sıra sende değil: yalnızca tepki kullanabilirsin.</div>' : ''); })()}
    <div class="eko-ust"><b>${siram ? '▶ Sıra sizde' : '🕐 Bu tur'}</b>${E.sk > 0 ? ` <small>· Saldırı eylemi: ${E.sk} saldırı daha</small>` : ekS > 1 ? ` <small>· Ek Saldırı: eylem başına ${ekS} saldırı</small>` : ''}<button type="button" class="eko-yeni" data-eko="yeni" title="Yeni tur: eylem, bonus, tepki ve hareket yenilenir">↺ Yeni tur</button></div>
    <div class="eko-satir">
      ${kutu('e', '⚔', 'Eylem', E.e || 0, E.eMax || 1, 'Saldırı, büyü, Atılma, Kaçınma, Yardım, Saklanma...')}
      ${ekS > 1 ? (() => { const kal = (E.sk || 0) > 0 ? E.sk : (E.e || 0) < (E.eMax || 1) ? ekS : 0; return `<span class="eko-k ${kal > 0 ? 'var' : 'yok'}" title="Ek Saldırı: Saldırı eylemi başına ${ekS} saldırı. İlk saldırı eylemi harcar, kalanlar bu sayaçtan düşer.">🗡 Saldırı <b>${kal}/${ekS}</b></span>`; })() : ''}
      ${kutu('b', '➕', 'Bonus', E.b || 0, 1, 'Bonus eylem: Healing Word, Misty Step, Öfke, ikinci silahla saldırı...')}
      ${kutu('t', '↩', 'Tepki', E.t || 0, 1, 'Tepki: fırsat saldırısı, Shield, Counterspell... Kendi turunuzun başında yenilenir')}
      <span class="eko-k ${kalanFt > 0 ? 'var' : 'yok'}" title="Hareket: haritada jetonu taşıyınca kendiliğinden düşer">👣 <b>${kalanFt}</b>/${hizMax} ft</span>
      <button type="button" class="eko-mini" data-eko="ft-5" title="5 ft yürüdüm">−5</button><button type="button" class="eko-mini" data-eko="ft+5" title="5 ft geri ver">+5</button>
      <button type="button" class="eko-mini" data-eko="atil" title="Atılma (Dash): eylem harcar, hız kadar ek hareket">🏃 Atıl</button>
      ${ozDurumlar(c.ch).durumlar.includes('Yerde') && !(typeof tpEtkisizMi === 'function' && tpEtkisizMi(c)) ? `<button type="button" class="eko-mini" data-eko="kalk" title="Ayağa kalkmak hızının yarısı kadar hareket harcar">🧍 Ayağa kalk (−${kalkmaFt(c.ch, s)} ft)</button>` : ''}
      ${siram && typeof ES !== 'undefined' && ES.conn ? '<button type="button" class="eko-mini eko-bitir" data-eko="bitir" title="DM’e sıranızın bittiğini bildirir; inisiyatif sıradakine geçer">✔ Sıramı bitir</button>' : ''}
    </div>${(() => { const C = (c.ch.oyun || {}).cephaneSavas || {}; const L = Object.entries(C).filter(([, v]) => v.n > 0); return L.length ? `<div class="eko-cephane">🏹 Harcanan: ${L.map(([k, v]) => `${v.n} ${esc(k)}`).join(', ')} <button type="button" class="eko-mini" data-eko="topla" title="Savaştan sonra harcanan cephanenin yarısı (aşağı yuvarlanır) toplanabilir">Yarısını topla</button><button type="button" class="eko-mini" data-eko="toplaSil" title="Toplamadan sıfırla">✕</button></div>` : ''; })()}${typeof frYerdeHTML === 'function' ? frYerdeHTML(c) : ''}</div>`;
}
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-eko]'); if (!t) return;
  e.stopPropagation();
  const c = tpBaglam(); if (!c) return; const E = ekoAl(c); const k = t.dataset.eko;
  if (typeof ekoZorunlu === 'function' && ekoZorunlu()) {
    if (k === 'yeni' || k === 'ft+5') { ekoUyar('🔒 DM tur kurallarını uyguluyor: tur, sıra size gelince kendiliğinden yenilenir.'); return; }
    if ((k === 'e' || k === 'b' || k === 't') && !ekoIzin(c, k, 'elle')) return;
    if (k === 'atil' && !ekoIzin(c, 'e', 'Atılma')) return;
  }
  if (k === 'bitir') { ekoSiraBitir(); return; }
  if (k === 'kalk' || k === 'yat') {
    const o = c.ch.oyun = c.ch.oyun || {}; const dz = Array.isArray(o.durumlar) ? o.durumlar : [];
    if (k === 'yat') { o.durumlar = [...new Set([...dz, 'Yerde'])]; ozEkle({ ad: '⬇ Yere yattı', toplam: '⬇', detay: 'Yerde: yakın saldırılar sana avantajlı, uzaktan saldırılar dezavantajlı; senin saldırıların dezavantajlı' }); }
    else {
      const s = hesapla(c.ch); const yarim = kalkmaFt(c.ch, s), hizN = hareketHizi(c.ch, s); const kalan = hizN + (E.ftEk || 0) - (E.ft || 0);
      if (!hizN) { ekoUyar(`🧍 Hızın 0${hizEngeli(c.ch) ? ` (${hizEngeli(c.ch)})` : ''}: ayağa kalkamazsın.`); return; }
      if (kalan < yarim) { ekoUyar(`🧍 Ayağa kalkmak ${yarim} ft hareket ister, ${Math.max(0, kalan)} ft kaldı.`); return; }
      E.ft = (E.ft || 0) + yarim; o.durumlar = dz.filter(d => d !== 'Yerde');
      ozEkle({ ad: '🧍 Ayağa kalktı', toplam: '−' + yarim + ' ft', detay: `Yerde durumu kalktı · ${yarim} ft hareket harcandı` });
    }
    c.kaydet(); c.yenile(); ekoKaydet(c); return;
  }
  if (k === 'topla' || k === 'toplaSil') { cephaneTopla(c, k === 'topla'); return; }
  if (k === 'yeni') ekoSifirla(c, true);
  else if (k === 'e' || k === 'b' || k === 't') { E[k] = (E[k] || 0) + 1; if (k === 'e') E.sk = 0; }
  else if (k === 'ft-5') E.ft = (E.ft || 0) + 5;
  else if (k === 'ft+5') E.ft = Math.max(0, (E.ft || 0) - 5);
  else if (k === 'atil') { E.e = (E.e || 0) + 1; E.ftEk = (E.ftEk || 0) + hareketHizi(c.ch) + gnAtilEk(c.ch); }
  ekoKaydet(c);
}, true);
document.addEventListener('contextmenu', e => {
  const t = e.target.closest && e.target.closest('[data-eko="e"], [data-eko="b"], [data-eko="t"], [data-sv-ac^="tur-"]'); if (!t) return;
  e.preventDefault(); ekoGeri(t.dataset.eko || t.dataset.svAc.slice(4));
});
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-eko-geri]'); if (t) ekoGeri(t.dataset.ekoGeri); });
function ekoGeri(k) {
  const c = tpBaglam(); if (!c) return; const E = ekoAl(c);
  if (typeof ekoZorunlu === 'function' && ekoZorunlu()) { ekoUyar('🔒 DM tur kurallarını uyguluyor: harcanan eylem geri alınamaz. Yanlışlık olduysa DM’e söyleyin.'); return; }
  E[k] = Math.max(0, (E[k] || 0) - 1); if (k === 'e') E.sk = 0; if (k === 'b') delete E.nisan; ekoKaydet(c);
}

/* ======================= İlham ile yeniden atma (oyuncunun kendi d20 atışları) ======================= */
/* Sonucu beğenmezseniz ilhamı harcayıp aynı atışı yeniden atarsınız: CP / ölüm kurtarması / konsantrasyon önceki hâline döner,
   ıskalayan saldırı aynı hedeflerle yeniden atılır (eylem yeniden harcanmaz). */
OZ.ilhamKayit = OZ.ilhamKayit || {};
if (typeof ozAt === 'function' && typeof dm === 'undefined') {
  const _ozAtIlham = ozAt;
  // eslint-disable-next-line no-global-assign
  ozAt = function (el) {
    const c = tpBaglam(); const d20 = el && el.dataset && el.dataset.r !== undefined && el.dataset.r !== '';
    let bonus = false; // menzil ve fırlatma: firlat.js
    if (c && d20 && el.dataset.rTur === 'saldiri' && !OZ._ekoSus && typeof ekoIzin === 'function') {
      const iz = ekoIzin(c, 'saldiri', el.dataset.rAd || 'saldırı'); if (!iz) return;
      bonus = iz === 'bonus';
    }
    const o = c ? (c.ch.oyun = c.ch.oyun || {}) : {};
    const anlik = { hp: o.hp, olumB: o.olumB, olumF: o.olumF, kons: o.kons };
    const g0 = OZ.gecmis[0];
    if (bonus) OZ._ekoSus = true; try { _ozAtIlham(el); } finally { if (bonus) OZ._ekoSus = false; }
    const g = OZ.gecmis[0];
    if (!c || !d20 || !g || g === g0 || !g.gid) return;
    OZ.ilhamKayit[g.gid] = { ds: Object.assign({}, el.dataset), anlik, hedefler: OZ.hedefler.slice() };
    Object.keys(OZ.ilhamKayit).slice(0, -12).forEach(x => delete OZ.ilhamKayit[x]);
    if ((c.ch.oyun || {}).ilham) { g.detay = (g.detay || '') + `<span class="zp-ilham-y"><br><button type="button" class="zp-at" data-oz-ilham-yeniden="${g.gid}" title="İlhamı harcayıp bu atışı yeniden at; önceki sonuç geri alınır">✨ İlhamla yeniden at</button></span><!--iy-->`; ozPanel(); }
  };
}
function ozIlhamYeniden(gid) {
  const c = tpBaglam(); const K = OZ.ilhamKayit[gid]; if (!c || !K) return;
  const o = c.ch.oyun = c.ch.oyun || {};
  if (!o.ilham) { alert('İlhamınız yok (karakter sayfasındaki İlham dairesi).'); return; }
  const eski = OZ.gecmis.find(x => x.gid === gid);
  if (K.ds.rHasar && K.ds.rTur === 'saldiri' && !OZ.bekleyen[gid] && !/doğal 1/.test((eski && eski.detay) || '')) { alert('Bu saldırının hasarı zaten atıldı; artık yeniden atılamaz.'); return; }
  o.ilham = 0;
  ['hp', 'olumB', 'olumF', 'kons'].forEach(a => { if (K.anlik[a] === undefined) delete o[a]; else o[a] = K.anlik[a]; });
  delete OZ.bekleyen[gid];
  if (eski) { eski.detay = String(eski.detay || '').replace(/<span class="zp-ilham-y">[^]*?<!--iy-->/, '').replace(/<span class="zp-hasar-bekle">[^]*?<!--hs-->/, '') + '<br><i>↺ ilhamla yeniden atıldı (bu sonuç geçersiz)</i>'; eski.sinif = (eski.sinif || '') + ' iptal'; }
  delete OZ.ilhamKayit[gid];
  const el = document.createElement('span'); Object.assign(el.dataset, K.ds); el.dataset.rAd = '✨ İlham: ' + (K.ds.rAd || 'Atış');
  const once = OZ.hedefler; OZ.hedefler = K.hedefler.slice(); OZ._ekoSus = true;
  try { ozAt(el); } finally { OZ._ekoSus = false; OZ.hedefler = once; }
  // yeni sonucun altında yeniden atma düğmesi olmasın (ilham bitti)
  c.kaydet(); c.yenile();
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-oz-ilham-yeniden]'); if (!b) return;
  e.stopPropagation(); ozIlhamYeniden(b.dataset.ozIlhamYeniden);
}, true);

/* ======================= tur kuralları: eylemi / hareketi kalmayan oyuncuyu durdur ======================= */
/* Yalnızca çevrimiçi oturumda inisiyatif açıkken ve DM "Tur kurallarını uygula"yı kapatmadıysa işler. */
function ekoZorunlu() { return typeof ES !== 'undefined' && ES.durum === 'acik' && ES.ini && Array.isArray(ES.ini.liste) && ES.ini.liste.length > 0 && ES.ini.kural !== false; }
function ekoSiram(c) { const x = ES.ini && ES.ini.liste[ES.ini.sira]; return !!x && (x.esId ? x.esId === c.ch.esId : x.ad === c.ch.ad); }
function ekoBuyuTur(ad) { if (OZ._buyuEk && OZ._buyuEk.ad === ad && OZ._buyuEk.tur) return OZ._buyuEk.tur; const z = String(((typeof BUYU_DETAY !== 'undefined' && BUYU_DETAY[ad]) || [])[0] || ''); return /bonus/i.test(z) ? 'b' : /tepki/i.test(z) ? 't' : /eylem/i.test(z) ? 'e' : null; }
function ekoKalanFt(c) { const E = ekoAl(c); return Math.max(0, (hesapla(c.ch).hiz || 0) + (E.ftEk || 0) - (E.ft || 0)); }
function ekoUyar(metin) { // bildirim varsa aynı yazı panelde yinelenmez
  OZ.ekoUyari = typeof esBildirimGoster === 'function' ? null : { metin, zaman: Date.now() };
  if (typeof ozPanel === 'function') ozPanel();
  if (typeof esBildirimGoster === 'function') { esBildirimGoster(metin); document.getElementById('es-bildirim').classList.add('uyari'); } else alert(metin);
  return false;
}
/* tur: 'saldiri' | 'e' | 'b' | 't'  → true (izin), 'bonus' (saldırı bonus eylemle), false (engellendi) */
function ekoIzin(c, tur, ne) {
  if (!ekoZorunlu()) return true;
  const E = ekoAl(c); const ad = ne ? ` (${ne})` : '';
  if (tur === 't') return (E.t || 0) < 1 ? true : ekoUyar(`↩ Tepkini bu tur zaten kullandın${ad}. Tepki kendi turunun başında yenilenir.`);
  if (!ekoSiram(c)) return ekoUyar(`⏳ Sıra sende değil${ad}. Sıran gelene kadar yalnızca tepki kullanabilirsin (fırsat saldırısı, Shield...).`);
  if (tur === 'saldiri') {
    if ((E.serbest || 0) > 0 || (E.sk || 0) > 0 || (E.e || 0) < (E.eMax || 1)) return true;
    if ((E.b || 0) < 1) {
      if (confirm(`Eylemin kalmadı. Bu saldırıyı BONUS EYLEMLE mi yapıyorsun?\n(ikinci silahla saldırı, Polearm Master, keşiş silahsız darbesi...)\n\nTamam: bonus eylemini harcar. İptal: saldırma.`)) { E.b = (E.b || 0) + 1; ekoKaydet(c); return 'bonus'; }
      return false;
    }
    if (ekoBitirSor()) return false;
    return ekoUyar(`⚔ Yapacak eylemin kalmadı: bu tur eylem${(E.eMax || 1) > 1 ? 'lerini' : 'ini'} ve bonus eylemini kullandın. "Sıradaki"ne geçmesi için DM'e haber ver.`);
  }
  if (tur === 'e' && (E.e || 0) >= (E.eMax || 1) && (E.b || 0) >= 1 && ekoBitirSor()) return false;
  if (tur === 'e' && (E.e || 0) >= (E.eMax || 1)) return ekoUyar(`⚔ Yapacak eylemin kalmadı${ad}. Bu tur eylemini kullandın${(E.b || 0) < 1 ? '; bonus eylemin hâlâ duruyor' : ''}.`);
  if (tur === 'b' && (E.b || 0) >= 1) return ekoUyar(`➕ Bonus eylemini bu tur zaten kullandın${ad}.`);
  return true;
}
/* haritada oyuncunun jetonu: kalan hareketten fazlası yürünemez */
if (typeof hrOySec !== 'undefined') {
  hrOySec.maxFt = () => { const c = tpBaglam(); if (!c || !ekoZorunlu()) return null; return ekoSiram(c) ? ekoKalanFt(c) : 0; };
  hrOySec.fazla = (ft, max) => { const c = tpBaglam(); ekoUyar(c && !ekoSiram(c) ? '⏳ Sıra sende değil: şimdi yürüyemezsin.' : `👣 Yürüyecek mesafen kalmadı: ${ft} ft istedin, kalan ${max} ft. (Atılma için zar panelinde "🏃 Atıl")`); };
}

/* ======================= zar kaydı: büyü / özellik adına tıklayınca açıklama ======================= */
const KA_GENEL = {
  'Fırsat saldırısı': ['Kural', 'Gördüğünüz düşman yakın dövüş erişiminizden çıkarken tepkinizle ona bir yakın dövüş saldırısı yaparsınız. Geri Çekilme (Disengage) yapan, ışınlanan ya da kendi hareketi olmadan itilen yaratık fırsat saldırısı tetiklemez.'],
  'Geri Çekilme': ['Eylem', 'Bu tur hareketiniz fırsat saldırısı tetiklemez.'],
  'Atılma': ['Eylem', 'Bu tur hızınız kadar ek hareket kazanırsınız.'],
  'Kaçınma': ['Eylem', 'Bir sonraki turunuza kadar gördüğünüz saldırganların size saldırıları dezavantajlı, ÇEV kurtarmalarınız avantajlı olur (etkisiz kalırsanız ya da hızınız 0 olursa biter).'],
  'Yardım': ['Eylem', 'Bir müttefikin sonraki yetenek kontrolüne ya da sizin 5 ft yakınınızdaki bir hedefe yapacağı ilk saldırıya avantaj verirsiniz.'],
  'Saklanma': ['Eylem', 'Gizlilik (ÇEV) kontrolü yaparak saklanmaya çalışırsınız; görüş hattından çıkmış olmanız gerekir.'],
  'Hazırlanma': ['Eylem', 'Bir tetikleyici ve bir eylem belirlersiniz; tetikleyici gerçekleşince tepkinizle o eylemi yaparsınız. Büyü hazırlamak konsantrasyon gerektirir.'],
  'Konsantrasyon': ['Kural', 'Hasar alınca DAY kurtarması (KZ 10 ya da hasarın yarısı, hangisi büyükse). Başarısızlıkta büyü sona erer. Aynı anda yalnızca bir konsantrasyon büyüsü sürdürülebilir.'],
  'Ölüm kurtarması': ['Kural', '0 CP\'deyken her turun başında d20: 10+ başarı, altı başarısızlık; doğal 20 ile 1 CP\'ye kalkarsınız, doğal 1 iki başarısızlık sayılır. 3 başarı: dengeye gelirsiniz; 3 başarısızlık: ölüm.'],
  'İlham': ['Kural', 'DM\'in verdiği kahramanca ilham: bir d20 atışını (saldırı, kurtarma, yetenek kontrolü) yeniden atmak için harcarsınız.'],
  'Sırasını bitirdi': ['Kural', 'Karakter bu turdaki hamlesini bitirdi; sıra inisiyatifteki bir sonraki kişiye geçer. Tepki sonraki turunun başına kadar kullanılabilir.'],
};
/* kayıtta geçen ad → veri dosyasındaki özellik adı */
const KA_TAKMA = { 'İkinci Soluk': 'İkinci Nefes', 'Second Wind': 'İkinci Nefes', 'Eylem Atılımı': 'Atılım', 'Şifalı Eller': 'El Koyma', 'Lay on Hands': 'El Koyma', 'Bardic Inspiration': 'Ozan İlhamı', 'Vahşi Biçim': 'Vahşi Şekil', 'Wild Shape': 'Vahşi Şekil', 'Üstünlük Zarı': 'Savaş Üstünlüğü', 'Ki Puanı': 'Ki', 'Darbe Yağmuru': 'Ki', 'Sabırlı Savunma': 'Ki', 'Rüzgâr Adımı': 'Ki', 'Sersemletici Darbe': 'Ki', 'Koruyucu Parlama': 'Uyarıcı Parlama', 'İlahi Sezgi': 'İlahi Sezi', 'Talihin Akışı': 'Vahşi Büyü Dalgası', 'Tides of Chaos': 'Vahşi Büyü Dalgası', 'Kadim Ustalık': 'Gizem Ustası', 'Arkana Toparlanması': 'Büyüsel Toparlanma', 'Kehanet zarları': 'Kehanet', 'Indomitable': 'Yılmaz', 'Action Surge': 'Atılım', 'Rage': 'Öfke', 'Öfkeli': 'Öfke' };
const KA_TAKMA_TERS = {}; Object.entries(KA_TAKMA).forEach(([k, v]) => (KA_TAKMA_TERS[v] = KA_TAKMA_TERS[v] || []).push(k));
let KA_STATIK = null;
const kaYal = ad => String(ad).replace(/\s*\([^)]*\)/g, '').trim();
function kaStatik() {
  if (KA_STATIK) return KA_STATIK;
  const L = [];
  const coz = a => { try { return typeof a === 'function' ? a({ seviye: 20, sv: 20, mod: { STR: 0, DEX: 0, CON: 0, INT: 0, WIS: 0, CHA: 0 }, pb: 6 }) : a; } catch (e) { return '(seviyeye göre değişir; karakter sayfasındaki "Özellikler" bölümüne bakın)'; } };
  const ekle = (ad, metin, kaynak) => { const tr = kaYal(ad), en = (/\(([^)]+)\)/.exec(ad) || [])[1]; [ad, tr, en, ...(KA_TAKMA_TERS[tr] || [])].forEach(n => { if (n && n.length >= 4) L.push({ n, baslik: ad, alt: kaynak, metin: () => coz(metin) }); }); };
  [...Object.values(typeof SINIFLAR !== 'undefined' ? SINIFLAR : {}), ...Object.values(typeof SINIFLAR24 !== 'undefined' ? SINIFLAR24 : {}).map(S => Object.assign({}, S, { ad: S.ad + ' (5.5)' }))].forEach(S => {
    (S.ozellikler || []).forEach(o => ekle(o[1], o[2], `${S.ad} · ${o[0]}. seviye`));
    Object.values(S.altsiniflar || {}).forEach(A => (A.ozellikler || []).forEach(o => ekle(o[1], o[2], `${S.ad} · ${A.ad} · ${o[0]}. seviye`)));
  });
  Object.values(typeof IRKLAR !== 'undefined' ? IRKLAR : {}).forEach(I => {
    (I.ozellikler || []).forEach(o => ekle(o[0], o[1], I.ad));
    Object.values(I.altirklar || {}).forEach(A => (A.ozellikler || []).forEach(o => ekle(o[0], o[1], A.ad)));
  });
  Object.values(typeof HUNERLER !== 'undefined' ? HUNERLER : {}).forEach(H => ekle(H.ad, H.aciklama, 'Hüner'));
  Object.values(typeof MANEVRALAR !== 'undefined' ? MANEVRALAR : {}).forEach(M => { ekle(M.ad, M.aciklama, 'Savaş Ustası manevrası'); if (M.kisa) L.push({ n: M.kisa, baslik: M.ad, alt: 'Savaş Ustası manevrası', metin: () => M.aciklama }); });
  Object.entries(KA_GENEL).forEach(([n, [alt, metin]]) => L.push({ n, baslik: n, alt, metin: () => metin }));
  return (KA_STATIK = L);
}
/* kim'e özgü adaylar: karakterin hesaplanmış özellikleri (gerçek seviyesine göre) ya da yaratığın eylemleri */
function kaAdaylar(kim) {
  const L = [];
  let kch = null;
  if (typeof dm !== 'undefined') { const k = (dm.karakterler || []).find(z => z.ch && z.ch.ad === kim); if (k) kch = k.ch; }
  else if (typeof ch !== 'undefined' && ch && (!kim || ch.ad === kim)) kch = ch;
  if (kch) { try { const s = hesapla(kch); (s.ozellikler || []).forEach(g => (g.liste || []).forEach(o => { const tr = kaYal(o.ad), en = (/\(([^)]+)\)/.exec(o.ad) || [])[1]; [o.ad, tr, en, ...(KA_TAKMA_TERS[tr] || [])].forEach(n => { if (n && n.length >= 4) L.push({ n, baslik: o.ad, alt: g.baslik + (o.seviye ? ` · ${o.seviye}. seviye` : ''), metin: () => o.aciklama }); }); })); } catch (e) { /* yok say */ } }
  if (typeof dm !== 'undefined' && kim) {
    const ie = (dm.ini.liste || []).find(z => z.ad === kim && !z.kid); const y = ie && ie.yad ? yaratikBul(ie.yad) : null;
    if (y) [...(y.eylemler || []), ...(y.ozellikler || [])].forEach(o => { if (o[0] && o[0].length >= 3) L.push({ n: kaYal(o[0]), baslik: o[0], alt: y.ad, metin: () => o[1] }); });
  }
  return L;
}
const KA_KAYIT = new Map();
const kaHarf = c => !!c && /[\p{L}\p{N}]/u.test(c);
/* metni güvenli HTML'e çevirir; içindeki büyü / özellik / eylem adlarını tıklanır yapar */
function kaLinkle(metin, kim) {
  const t = String(metin == null ? '' : metin); if (!t) return '';
  const adaylar = [...kaAdaylar(kim), ...Object.keys(typeof BUYU_BUL !== 'undefined' ? BUYU_BUL : {}).filter(a => a.length >= 3).map(a => ({ n: a, buyu: true })), ...kaStatik()];
  const bul = [];
  adaylar.sort((a, b) => b.n.length - a.n.length).forEach(a => {
    if (bul.length >= 4) return;
    let i = t.indexOf(a.n);
    while (i >= 0) {
      const j = i + a.n.length;
      if (!kaHarf(t[i - 1]) && !kaHarf(t[j]) && !bul.some(b => i < b.j && j > b.i)) { bul.push({ i, j, a }); break; }
      i = t.indexOf(a.n, i + 1);
    }
  });
  if (!bul.length) return esc(t);
  bul.sort((x, y) => x.i - y.i);
  let out = '', son = 0;
  bul.forEach(({ i, j, a }) => {
    out += esc(t.slice(son, i));
    if (a.buyu) out += `<span class="ka-link" data-detay="${esc(a.n)}" title="Büyü açıklaması">${esc(t.slice(i, j))}</span>`;
    else { const key = 'ka' + (a.baslik + '|' + a.alt).split('').reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7); KA_KAYIT.set(key, a); out += `<span class="ka-link" data-ka="${key}" title="Açıklama">${esc(t.slice(i, j))}</span>`; }
    son = j;
  });
  return out + esc(t.slice(son));
}
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-ka]'); if (!t) return;
  const a = KA_KAYIT.get(t.dataset.ka); if (!a) return;
  e.preventDefault(); e.stopPropagation();
  const m = document.getElementById('modal'), ic = document.getElementById('modal-icerik'); if (!m || !ic) return;
  ic.innerHTML = `<h3>${esc(a.baslik)}</h3>${a.alt ? `<p class="modal-alt">${esc(a.alt)}</p>` : ''}<p class="modal-metin">${esc(a.metin() || '')}</p><p class="modal-not">Kısa özettir; tam kural metni için Oyuncu El Kitabı'na bakın.</p>`;
  m.hidden = false;
}, true);

/* ======================= menzil (haritadaki mesafeye göre) ======================= */
function mzAktif() { return typeof ES !== 'undefined' && ES.durum === 'acik' && ES.harita && (ES.harita.jetonlar || []).length > 0 && !(ES.ini && ES.ini.kural === false); }
function mzBen(c) { return ((ES.harita || {}).jetonlar || []).find(j => (j.esId && j.esId === c.ch.esId) || j.ad === c.ch.ad) || null; }
function mzJeton(ad) { return ((ES.harita || {}).jetonlar || []).find(j => j.ad === ad) || null; }
function mzMesafe(a, b) {
  const ab = a.boy || 1, bb = b.boy || 1;
  const gx = Math.max(0, b.x - (a.x + ab - 1), a.x - (b.x + bb - 1)), gy = Math.max(0, b.y - (a.y + ab - 1), a.y - (b.y + bb - 1));
  return Math.max(gx, gy) * 5;
}
/* hedeflere uzaklıklar: [{ad, ft}] (haritada jetonu olanlar) */
function mzUzaklik(c, adlar) { const ben = mzBen(c); if (!ben) return []; return adlar.map(ad => { const j = mzJeton(ad); return j ? { ad, ft: mzMesafe(ben, j) } : null; }).filter(Boolean); }
/* ---- 5 ft içinde düşman varken menzilli saldırı dezavantajlı (düşman görebilmeli ve etkisiz olmamalı) */
const YT_ETKISIZ = /Etkisiz|Felçli|Taşlaşmış|Sersemlemiş|Bilinçsiz|Kör|Başka düzlemde/;
const ytTehdit = d => !(d || []).some(x => YT_ETKISIZ.test(x));
const ytYaz = L => `5 ft içinde düşman (${L[0]}${L.length > 1 ? ' +' + (L.length - 1) : ''})`;
/* oyuncu: dezavantaj nedeni ya da '' */
function yakinTehdit(c, el) {
  const ds = el.dataset, sald = ds.rSald || '', ad = ds.rAd || ''; if (sald === 'melee' || OZ._mzDez || !mzAktif()) return ''; // uzun menzil dezavantajı zaten var: ikisi üst üste binmez
  const yol = typeof YJ !== 'undefined' && YJ.atis ? YJ.atis : '', J = ES.harita.jetonlar, ben = yol ? J.find(j => j.yoldas && j.ad === yol) : mzBen(c); if (!ben) return ''; const gz = (ben.durumlar || []).includes('Görünmez') || (!yol && ((c.ch.oyun || {}).durumlar || []).includes('Görünmez')); // görünmezi yalnızca onu görebilen rahatsız eder
  if (!yol) {
    const s = hesapla(c.ch), silah = sald === 'ranged', buyu = silah ? '' : BUYU_BUL[ad] ? ad : tpBuyuAdBul(ad);
    if (buyu && /yakın (dövüş )?büyü saldırısı/i.test(String((BUYU_DETAY[buyu] || [])[4] || ''))) return '';
    const arb = tpHunerVar(s, 'crossbow expert'), a = (s.saldirilar || []).find(x => x.ad === ad);
    if (s.k24 ? (silah ? tpHunerVar(s, 'sharpshooter') || (arb && /crossbow/i.test((a || {}).en || '')) : buyu && tpHunerVar(s, 'spell sniper')) : arb) return '';
  }
  const L = ((ES.ini || {}).liste || []).filter(x => { if (x.oyuncu || x.saglik === 'düştü' || !ytTehdit(x.durumlar) || (gz && !gvEtiketGor(x.durumlar, 5))) return false; const j = mzJeton(x.ad); return j && !j.oyuncu && !j.yoldas && !j.dustu && mzMesafe(ben, j) <= 5 && !(ben.da || []).includes(j.ad); }).map(x => x.ad);
  return L.length ? ytYaz(L) : '';
}
/* DM: yan yana iki jetonun arasında duvar ya da kapalı kapı var mı */
function ytDuvar(H, a, b) {
  const y = (p, q, n) => Math.max(p, Math.min(p + n - 1, q)), ab = a.boy || 1, bb = b.boy || 1;
  const ax = y(a.x, b.x, ab), ay = y(a.y, b.y, ab), bx = y(b.x, ax, bb), by = y(b.y, ay, bb);
  return (H.duvarlar || []).some(d => !(d.k && d.a) && !['gorunmez', 'pencere', 'agac'].includes(d.t) && hsKesisir(ax + 0.5, ay + 0.5, bx + 0.5, by + 0.5, d.x1, d.y1, d.x2, d.y2));
}
const dmHaritali = () => { const H = typeof hrDm === 'function' && hrDm(); return !!H && dm.turKurali !== false && H.paylas !== false && !!(H.resimId || H.zindan || (H.duvarlar || []).length || (H.isaretler || []).length); };
/* saldıran hedefin 5 ft yakınında mı: haritada gerçek uzaklık, harita yoksa saldırının türü */
function yakinBuyu(ad) { const b = BUYU_BUL[ad] ? ad : tpBuyuAdBul(ad); if (!b) return null; const m = mzBuyuMenzil(b); return m === 5 ? true : /yakın (dövüş )?büyü saldırısı/i.test(String((BUYU_DETAY[b] || [])[4] || '')) ? m == null : null; }
function yakin5(c, el, hedefAd) {
  if (mzAktif()) { const ben = typeof YJ !== 'undefined' && YJ.atis ? mzJeton(YJ.atis) : mzBen(c), j = mzJeton(hedefAd); if (ben && j) return mzMesafe(ben, j) <= 5; }
  const sald = el.dataset.rSald || '', b = sald === 'ranged' || (typeof YJ !== 'undefined' && YJ.atis) ? null : yakinBuyu(el.dataset.rAd || ''); return b == null ? sald === 'melee' : b;
}
function dmYakin(a, b, vars) { const u = dmUzaklik(a, b); return u == null ? !!vars : u <= 5; }
/* DM'in yaptırdığı büyü saldırısı: durumlar, uzaklık ve dibindeki düşman */
function dmBuyuMod(kim, durumlar, h, buyu) {
  const ie = dm.ini.liste.find(z => z.ad === kim && !z.kid), yb = !!yakinBuyu(buyu), de = saldiriDurumModu(durumlar || [], h.k ? kDurum(h.k).durumlar || [] : (h.x || {}).durumlar || [], dmYakin(kim, h.ad, yb), ie, h.ad);
  const t5 = ie && !yb && !/yakın (dövüş )?büyü saldırısı/i.test(String((BUYU_DETAY[buyu] || [])[4] || '')) ? dmTehdit(ie) : ''; if (t5) de.dez.push(t5);
  de.neden = [...de.av.map(z => z + ': avantaj'), ...de.dez.map(z => z + ': dezavantaj')].join(', '); return de;
}
function dmUzaklik(a, b) { if (!dmHaritali()) return null; const J = hrDmJetonlar(), p = J.find(j => j.ad === a), q = J.find(j => j.ad === b); return p && q && !p.bekle && !q.bekle ? mzMesafe(p, q) : null; }
/* DM: x'in 5 ft yakınındaki, onu görebilen karşı taraf */
function dmTehdit(x) {
  if (!x || !dmHaritali()) return ''; const H = hrDm(), J = hrDmJetonlar(), ben = J.find(j => j.ad === x.ad); if (!ben || ben.gizli) return ''; const gz = (ben.durumlar || []).includes('Görünmez');
  const L = J.filter(j => { if (j === ben || j.npc || j.bekle || j.dustu || !!(j.oyuncu || j.yoldas) === !!x.kid || !ytTehdit(j.durumlar) || mzMesafe(ben, j) > 5) return false; if (j.oyuncu) { const h = hedefAdla(j.ad); if (h && h.k && String((h.k.ch.oyun || {}).hp) === '0') return false; } if (gz) { const h = hedefAdla(j.ad); if (!h || !(h.k || h.x) || !gvGorur(gvDuyu(h), 5)) return false; } return !ytDuvar(H, ben, j); }).map(j => j.ad);
  return L.length ? ytYaz(L) : '';
}
/* oyuncuya giden haritada: jetonun hemen yanında ama duvarın arkasında kalanlar */
if (typeof haritaGorunum === 'function' && typeof ES !== 'undefined' && ES.dmMi) { const _hgY = haritaGorunum; haritaGorunum = function () {
  const d = _hgY.apply(this, arguments); if (d && d.jetonlar) { const H = hrDm(); if ((H.duvarlar || []).length) d.jetonlar.forEach(a => { if (!a.oyuncu && !a.yoldas) return; const L = d.jetonlar.filter(b => !b.oyuncu && !b.yoldas && mzMesafe(a, b) <= 5 && ytDuvar(H, a, b)).map(b => b.ad); if (L.length) a.da = L; }); } return d;
}; }
/* silah saldırısı: true | 'dez' (uzun menzil) | false (menzil dışı) */
function mzSaldiri(c, el) {
  if (!mzAktif() || !OZ.hedefler.length) return true;
  const L = mzUzaklik(c, OZ.hedefler); if (!L.length) return true;
  if (el.dataset.rSald === 'buyu' || (typeof BUYU_BUL !== 'undefined' && BUYU_BUL[el.dataset.rAd])) return mzBuyu(c, el.dataset.rAd) ? true : false;
  const s = hesapla(c.ch); const a = (s.saldirilar || []).find(x => x.ad === el.dataset.rAd);
  const w = a && typeof SILAHLAR !== 'undefined' ? SILAHLAR.find(x => x.id === a.en) : null;
  const uzak = Math.max(...L.map(x => x.ft)); const kim = L.find(x => x.ft === uzak).ad;
  const erim = w && (w.ozl || []).includes('reach') ? 10 : 5;
  const m = /(\d+)\s*\/\s*(\d+)/.exec((w && w.menzil) || (a && a.firlat && a.firlat.menzil) || ''); const kisa = m ? +m[1] : 0, uzun = m ? +m[2] : 0;
  const menzilli = (el.dataset.rSald || (a && a.tip)) === 'ranged';
  if (!menzilli) {
    if (uzak <= erim) return true;
    if (uzun && uzak <= uzun) { // fırlatılabilir silah
      if (!a.firlat) return ekoUyar(`📏 Menzil dışı: ${kim} ${uzak} ft uzakta.`);
      if (!confirm(`${kim} ${uzak} ft uzakta: yakın dövüş erimi ${erim} ft. ${a.ad} silahını FIRLATIYOR musun?${uzak > kisa ? ' (uzun menzil: dezavantaj)' : ''}`)) return false;
      if (uzak > kisa && !tpHunerVar(s, 'sharpshooter')) { OZ.mzNot = `uzun menzil (${uzak} ft > ${kisa} ft): dezavantaj`; return 'firlatDez'; }
      return 'firlat';
    }
    return ekoUyar(`📏 Menzil dışı: ${kim} ${uzak} ft uzakta, ${a ? a.ad : 'bu saldırı'} ile en fazla ${erim} ft'e vurabilirsin. Önce yaklaş.`);
  }
  if (!uzun) return true;
  if (uzak > uzun) return ekoUyar(`📏 Menzil dışı: ${kim} ${uzak} ft uzakta, ${a.ad} en fazla ${uzun} ft'e atar.`);
  if (uzak > kisa) { { const cc = tpBaglam(); if (cc && tpHunerVar(hesapla(cc.ch), 'sharpshooter')) { OZ.mzNot = `uzun menzil (${uzak} ft): Keskin Nişancı → dezavantaj yok`; return true; } } OZ.mzNot = `uzun menzil (${uzak} ft > ${kisa} ft): dezavantaj`; return 'dez'; }
  return true;
}
/* büyü menzili: "120 ft", "Dokunma", "Kendisi..." */
function mzBuyuMenzil(ad) {
  const m = String(((typeof BUYU_DETAY !== 'undefined' && BUYU_DETAY[ad]) || [])[1] || '');
  if (/^Kendisi/i.test(m)) return null;
  if (/Dokunma/i.test(m)) return 5;
  const r = /(\d+)\s*ft/i.exec(m); if (r) return +r[1];
  return null;
}
function mzBuyu(c, ad) {
  if (!mzAktif() || !OZ.hedefler.length) return true;
  const mn = mzBuyuMenzil(ad); if (mn == null) return true;
  const uzak = mzUzaklik(c, OZ.hedefler).filter(x => x.ft > mn);
  if (!uzak.length) return true;
  return ekoUyar(`📏 Menzil dışı: ${ad} menzili ${mn} ft${mn === 5 ? ' (dokunma)' : ''}; ${uzak.map(x => `${x.ad} ${x.ft} ft`).join(', ')} uzakta.`);
}

/* ======================= alan büyüleri: şablonu haritada yerleştir ======================= */
function alanBilgi(ad) {
  const d = (typeof BUYU_DETAY !== 'undefined' && BUYU_DETAY[ad]) || null; if (!d) return null;
  const m = String(d[1] || ''); const kendi = /^Kendisi/i.test(m); const t = kendi ? m : String(d[4] || ''); let r;
  if ((r = /(\d+)\s*ft\S*\s*koni/i.exec(t))) return { sekil: 'koni', ft: +r[1], kendi };
  if ((r = /(\d+)\s*ft\S*\s*(?:uzunluğunda\s*)?(?:ve\s*\d+\s*ft\S*\s*genişliğinde\s*)?çizgi(?:[^\d]{0,12}(\d+)\s*ft\S*\s*genişli)?/i.exec(t))) return { sekil: 'cizgi', ft: +r[1], gen: +(r[2] || 5), kendi };
  if ((r = /(\d+)\s*ft\S*\s*(?:kenarlı\s*)?küp/i.exec(t))) return { sekil: 'kup', ft: +r[1], kendi };
  if ((r = /(\d+)\s*ft\S*\s*yarıçap/i.exec(t))) return { sekil: 'daire', ft: +r[1], kendi };
  return null;
}
/* hakla / ki ile yapılan büyü: bedel ancak büyü gerçekten yapılınca düşer; alan haritada seçilecekse yerleştirilene kadar bekler */
/* ek: { tur: büyünün kendi süresi yerine harcanan hak ('e' | 'b'), konsuz: konsantrasyon istemez } */
function buyuHakla(ad, sv, bedel, ek) {
  const once = OZ.gecmis[0]; OZ._alanBekle = ''; OZ._alanBedel = null; OZ._kimeBekle = null; buyuEkle(ad, ek, () => ozBuyuYap(ad, 'serbest', sv));
  if (OZ.gecmis[0] !== once) bedel(); else if (OZ._alanBekle === ad) { OZ._alanBedel = bedel; OZ._alanEk = [ad, ek]; } else if (OZ._kimeBekle) Object.assign(OZ._kimeBekle, { bedel, ek });
}
function buyuEkle(ad, ek, is) { const e0 = OZ._buyuEk; OZ._buyuEk = ek ? Object.assign({ ad }, ek) : null; try { is(); } finally { OZ._buyuEk = e0; } }
function alanDevam(devam) {
  const once = OZ.gecmis[0], bedel = OZ._alanBedel, [ekAd, ek] = bedel && OZ._alanEk || []; OZ._alanGec = true; try { buyuEkle(ekAd, ek, devam); } finally { OZ._alanGec = false; OZ._alanBekle = ''; OZ._alanBedel = null; }
  if (bedel && OZ.gecmis[0] !== once) bedel();
}
/* true döndürürse büyü şimdilik durur: oyuncu şablonu yerleştirince devam() yeniden çağrılır */
function alanSor(c, ad, devam) {
  if (OZ._alanGec || typeof ES === 'undefined' || ES.durum !== 'acik' || !ES.harita || typeof hrSablonBaslat !== 'function') return false;
  const A = alanBilgi(ad); const ben = mzBen(c); if (!A || !ben) return false;
  OZ._alanBekle = ad; OZ._alanBedel = null; document.getElementById('modal').hidden = true; // yuva penceresi haritayı örtmesin
  if (typeof hrOyAc === 'function') hrOyAc();
  setTimeout(() => {
    if (!HR.oyKok) return;
    const mn = mzAktif() ? mzBuyuMenzil(ad) : null;
    /* yanlış yere tıklanınca büyüyü baştan seçmeden yeniden yerleştirilir (Esc: vazgeç) */
    const yeniden = () => hrSablonBaslat(HR.oyKok, S), S = Object.assign({ ad, kaynak: ben.ad, menzil: mn, iptal: () => { hrOyKapat(); if (confirm(`${ad}: alan yerleştirilmedi. Şablonsuz devam edilsin mi? (hedefleri elle seçtiysen)`)) alanDevam(devam); else { OZ._alanBekle = ''; OZ._alanBedel = null; } }, bitir: (adlar, r) => {
      if (mn && r && r.merkezFt > mn) { alert(`📏 Menzil dışı: ${ad} en fazla ${mn} ft uzağa yapılır (seçtiğin yer ${r.merkezFt} ft). Yeniden deneyin.`); yeniden(); return; }
      const L = adlar.slice();
      if (!L.length && !(typeof ALAN_KALICI_MI === 'function' && ALAN_KALICI_MI(ad)) && !confirm('Alanda kimse yok. Büyü yine de yapılsın mı?')) { yeniden(); return; }
      OZ._alanSon = r && r.hucreler ? { ad, hucreler: r.hucreler, takip: r.takip, ft: r.ft } : null;
      OZ.hedefler = L.slice(0, 30); if (typeof heykelSor === 'function') OZ.hedefler = heykelSor(c, ad, OZ.hedefler); if (typeof esOyuncuSerit === 'function') esOyuncuSerit();
      if (OZ.hedefler.includes(c.ch.ad) && !KO_DOST.includes(ad) && !confirm('⚠ Sen de alanın içindesin: kurtarmanı DM atar ve hasarı sen de alırsın. Devam edilsin mi?')) { yeniden(); return; }
      const g0 = OZ.gecmis[0];
      alanDevam(devam);
      if (OZ._heykelNot) { const g = OZ.gecmis[0]; if (g && g !== g0) { g.detay = (g.detay || '') + `<br><small>${esc(OZ._heykelNot)}</small>`; ozPanel(); } OZ._heykelNot = null; }
      if (typeof hrOyKapat === 'function') hrOyKapat(); else if (typeof hrOyYenile === 'function') hrOyYenile();
    } }, A);
    yeniden();
  }, 60);
  return true;
}

/* DM: sıradaki yaratığın büyüsünü haritada alanla hedefle */
function tpDmAlan() {
  const B = dm.ini.spB || {}; const ad = String(B.ad || '').trim(); const A = alanBilgi(ad);
  if (!A) { alert('Bu büyünün alanı tanınmadı.'); return; }
  const x = dm.ini.liste[dm.ini.sira];
  const masada = dm.sekme === 'masa'; dm.sekme = 'masa'; ciz();
  setTimeout(() => {
    if (!HR.dmKok) { alert('Önce Savaş Masası sekmesinde bir harita açın.'); return; }
    const kay = x && (HR.dmKok._d.jetonlar || []).some(j => j.ad === x.ad) ? x.ad : null;
    if (!kay && (A.kendi || A.sekil === 'koni' || A.sekil === 'cizgi')) alert(`${x ? x.ad : 'Sıradaki'} haritada jeton olarak yok; şablon tıkladığınız yere göre çizilecek.`);
    hrSablonBaslat(HR.dmKok, Object.assign({ ad, kaynak: kay, menzil: kay ? mzBuyuMenzil(ad) : null, bitir: (adlar, r) => {
      const mn = kay ? mzBuyuMenzil(ad) : null;
      if (mn && r && r.merkezFt > mn) alert(`Not: ${ad} menzili ${mn} ft, seçilen yer ${r.merkezFt} ft uzakta.`);
      dm.ini.spB = Object.assign({}, dm.ini.spB || {}, { alan: adlar, alanAd: ad, alanHucre: r && r.hucreler ? { hucreler: r.hucreler, takip: r.takip, ft: r.ft } : null });
      dm.sekme = masada ? 'masa' : 'inisiyatif'; dmKaydet(); ciz();
    }, iptal: () => { dm.sekme = masada ? 'masa' : 'inisiyatif'; ciz(); } }, A));
  }, 80);
}

/* ======================= süre takibi: büyü etkileri ve Öfke tur tur azalır ======================= */
function sureTurSay(ad) {
  const z = String(((typeof BUYU_DETAY !== 'undefined' && BUYU_DETAY[ad]) || [])[3] || ''); let r;
  if (/raunt/i.test(z)) return 1;
  if ((r = /(\d+)\s*tur/i.exec(z))) return +r[1];
  if ((r = /(\d+)\s*dakika/i.exec(z))) return +r[1] * 10;
  if ((r = /(\d+)\s*saat/i.exec(z))) return +r[1] * 600;
  return null;
}
function sureIsle() {
  const x = dm.ini.liste[dm.ini.sira]; if (!x) return;
  const kSira = x.kid ? kBul(x.kid) : null; const esSira = kSira && kSira.ch.esId;
  const sahibi = e => (esSira && (e.kaynakEsId === esSira || e.esId === esSira)) || (!x.kid && (e.kimden === x.ad || e.kim === x.ad));
  const kons = ad => { if (kSira) { const o = kSira.ch.oyun = kSira.ch.oyun || {}; if (o.kons === ad) { o.kons = ''; kSira.kons = false; } } };
  const bitti = (kim, ad, not) => kayitEkle({ kim, ne: `⏱ ${ad} sona erdi`, detay: not, toplam: '⏱', oyuncu: true });
  // oyuncular ve canavarlar üzerindeki zar etkileri (Bless, Bane...)
  const sahipler = [...dm.karakterler.map(k => ({ ad: k.ch.ad, o: (k.ch.oyun = k.ch.oyun || {}) })), ...dm.ini.liste.filter(z => !z.kid).concat(etkiYoldaslar()).map(z => ({ ad: z.ad || z.yad, o: z }))];
  sahipler.forEach(({ ad, o }) => {
    if (!Array.isArray(o.etkiler) || !o.etkiler.length) return;
    o.etkiler = o.etkiler.filter(e => {
      if (e.tek) return true;
      if (e.kalanTur == null) { const n = sureTurSay(e.ad); if (n == null) return true; e.kalanTur = n; return true; }
      if (!sahibi(e)) return true;
      e.kalanTur--;
      if (e.kalanTur > 0) return true;
      bitti(ad, e.ad, `süresi doldu (${e.kimden || 'büyü'})`); if (e.kons) kons(e.ad); return false;
    });
  });
  // büyüyle verilen durumlar (Hold Person...)
  dm.ini.liste.filter(z => !z.kid && (z.buyuDurum || []).length).forEach(ie => {
    const giden = [];
    ie.buyuDurum.forEach(z => {
      if (z.kalanTur == null) { const n = sureTurSay(z.buyu); if (n != null) z.kalanTur = n; return; }
      if (!sahibi(z)) return;
      z.kalanTur--; if (z.kalanTur <= 0) giden.push(z);
    });
    if (giden.length) { buyuDurumKaldir(ie, giden, 'büyünün süresi doldu'); giden.forEach(z => kons(z.buyu)); }
  });
  // Öfke: 1 dakika = 10 tur
  if (kSira) {
    const o = kSira.ch.oyun = kSira.ch.oyun || {};
    if (o.ofkeli) { o.ofkeTur = (o.ofkeTur || 0) + 1; if (o.ofkeTur > (K24(kSira.ch) ? 100 : 10)) { o.ofkeli = false; o.ofkeTur = 0; bitti(kSira.ch.ad, 'Öfke', K24(kSira.ch) ? '10 dakika (100 tur) doldu' : '1 dakika (10 tur) doldu'); } }
    else if (o.ofkeTur) o.ofkeTur = 0;
  }
}
if (typeof iniIlerle === 'function' && typeof dm !== 'undefined') {
  const _iniIlerleSure = iniIlerle;
  // eslint-disable-next-line no-global-assign
  iniIlerle = function () { const r = _iniIlerleSure.apply(this, arguments); try { sureIsle(); } catch (e) { console.warn('süre', e); } return r; };
}

/* ======================= sırayı bitir / cephane toplama ======================= */
function ekoSiraBitir() {
  if (typeof ES === 'undefined' || !ES.conn) return false;
  esGonder(ES.conn, { t: 'siraBitti' }); OZ.ekoUyari = { metin: '✔ Sıranın bittiği DM’e bildirildi.', zaman: Date.now() };
  if (typeof ozPanel === 'function') ozPanel(); return true;
}
/* eylemi (ve bonusu) bitince: sırayı bitirmeyi öner */
function ekoBitirSor() {
  const c = tpBaglam(); if (!c || typeof ES === 'undefined' || !ES.conn || !ekoSiram(c)) return false;
  const kalanFt = ekoKalanFt(c);
  if (!confirm(`⚔ Yapacak eylemin kalmadı (eylem ve bonus eylem kullanıldı)${kalanFt ? `; ${kalanFt} ft hareketin var` : ' ve yürüyecek mesafen de kalmadı'}.\n\nSıranı bitireyim mi? (Tamam: DM'e bildir, İptal: sırada kal)`)) return false;
  return ekoSiraBitir();
}
function cephaneTopla(c, topla) {
  const o = c.ch.oyun = c.ch.oyun || {}; const C = o.cephaneSavas || {};
  const not = [];
  if (topla) Object.entries(C).forEach(([tur, v]) => {
    const geri = Math.floor(v.n / 2); if (!geri) return;
    const L = ozEkipmanSatirlari(c.ch); const ad = trKucuk(v.ad || tur);
    const i = L.findIndex(x => trKucuk(satirAdet(x).ad) === ad);
    if (i >= 0) { const x = L[i]; const a = satirAdet(x).adet + geri; L[i] = /^\d+/.test(x) ? x.replace(/^\d+/, String(a)) : /\d+\s*\)?\s*$/.test(x) ? x.replace(/(\d+)(\s*\)?\s*)$/, (m, n, son) => a + son) : `${a} ${x}`; }
    else L.push(`${geri} ${v.ad || tur}`);
    c.ch.ekipman = L.join('\n'); not.push(`${geri} ${tur}`);
  });
  o.cephaneSavas = {};
  c.kaydet(); if (c.yenile) c.yenile(); if (typeof ozPanel === 'function') ozPanel();
  if (topla) alert(not.length ? `🏹 Toplandı: ${not.join(', ')} envantere geri eklendi.` : 'Toplanacak cephane yok (1 taneden yarısı çıkmaz).');
}

/* ======================= savaş sonu özeti ======================= */
if (typeof kayitEkle === 'function' && typeof dm !== 'undefined') {
  const _kayitEkleOz = kayitEkle;
  // eslint-disable-next-line no-global-assign
  kayitEkle = function (x) {
    if (dm.ini && dm.ini.liste && dm.ini.liste.length && !dm.ini.savasBas) dm.ini.savasBas = Date.now() - 1;
    return _kayitEkleOz(Object.assign({ ts: Date.now() }, x));
  };
}
function savasOzeti() {
  const I = dm.ini || {}; const L = I.liste || []; const canavar = L.filter(x => !x.kid);
  if (!canavar.length) return '';
  const bas = I.savasBas || 0;
  const kayit = (dm.kayit || []).filter(x => (x.ts || 0) >= bas);
  const hasar = {}, aldi = {};
  kayit.forEach(x => Object.entries(x.uyg || {}).forEach(([hedef, n]) => { n = +n || 0; if (n <= 0) return; hasar[x.kim] = (hasar[x.kim] || 0) + n; aldi[hedef] = (aldi[hedef] || 0) + n; }));
  const olen = canavar.filter(x => x.maxhp && (x.hp ?? x.maxhp) <= 0);
  const tp = olen.reduce((t, x) => { const y = x.yad ? yaratikBul(x.yad) : null; return t + (y ? +y.xp || 0 : 0); }, 0);
  const oyuncular = dm.karakterler || []; const pay = oyuncular.length ? Math.floor(tp / oyuncular.length) : 0;
  const dusen = oyuncular.filter(k => { const s = hesaplaK(k); return mevcutHP(k, s) <= 0; }).map(k => k.ch.ad);
  const sirali = Object.entries(hasar).sort((a, b) => b[1] - a[1]);
  const enIyi = sirali[0];
  const satir = (ad, n, max) => `<div class="oz-satir"><span>${esc(ad)}</span><span class="oz-bar"><span style="width:${Math.round(n / max * 100)}%"></span></span><b>${n}</b></div>`;
  return `<h3>⚔ Savaş özeti</h3>
    <p class="modal-alt">${+I.tur || 1} tur sürdü · ${olen.length}/${canavar.length} düşman yenildi${dusen.length ? ` · düşen oyuncu: ${dusen.map(esc).join(', ')}` : ''}</p>
    ${sirali.length ? `<h4>Verilen hasar</h4>${sirali.map(([a, n]) => satir(a, n, enIyi[1])).join('')}${enIyi ? `<p>🏆 En çok hasar: <b>${esc(enIyi[0])}</b> (${enIyi[1]})</p>` : ''}` : '<p class="bilgi">Kayıtta uygulanmış hasar yok (hasar elle düşüldüyse burada görünmez).</p>'}
    ${Object.keys(aldi).length ? `<h4>Alınan hasar</h4>${Object.entries(aldi).sort((a, b) => b[1] - a[1]).map(([a, n]) => satir(a, n, Math.max(...Object.values(aldi)))).join('')}` : ''}
    <h4>Tecrübe puanı</h4>
    ${tp ? `<p>Yenilen düşmanlar: ${olen.map(x => esc(x.ad)).join(', ')} → toplam <b>${tp} TP</b>${oyuncular.length ? `, kişi başı <b>${pay} TP</b> (${oyuncular.length} oyuncu)` : ''}.</p>
      ${pay ? `<button class="dugme ana" data-tp-dagit="${pay}">⭐ Herkese ${pay} TP ver</button>` : ''}` : '<p class="bilgi">Yenilen düşmanların TP değeri bulunamadı (özel yaratıklar ya da CP\'si düşülmemiş düşmanlar).</p>'}`;
}
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-tp-dagit]'); if (!t || typeof dm === 'undefined') return;
  const pay = +t.dataset.tpDagit || 0; if (!pay) return;
  dm.karakterler.forEach(k => { k.ch.xp = (parseInt(k.ch.xp) || 0) + pay; });
  kayitEkle({ kim: 'Grup', ne: `⭐ Herkese ${pay} TP verildi`, detay: dm.karakterler.map(k => k.ch.ad).join(', '), toplam: '+' + pay, oyuncu: true });
  t.disabled = true; t.textContent = `✓ ${pay} TP verildi`;
  dmKaydet(); ciz();
});

/* ======================= Savaş Ustası manevraları ======================= */
const parryMod = s => (s.k24 ? Math.max(s.mod.STR || 0, s.mod.DEX || 0) : s.mod.DEX || 0);
function manevraYap(c, s, r, id, hedef, kalanYazi) {
  const M = MANEVRALAR[id]; const kz = s.manevraKZ || 8;
  const hedefGerek = ['kurtarma', 'hasar', 'supur'].includes(M.tur) && id !== 'lunging' && id !== 'feinting';
  if (hedefGerek) {
    /* bu manevralar saldırı İSABET ettikten sonra kullanılır: son saldırıya bak */
    const son = (OZ.gecmis || []).find(x => x.saldiri && typeof x.saldiri.toplam === 'number');
    const vuranlar = son && son.isabetSonuc ? son.isabetSonuc.filter(s => s.vurdu).map(s => s.ad) : null;
    if (!son) { if (!confirm(`${M.kisa}: bu manevra silah saldırın İSABET ettikten sonra kullanılır.\nÖnce saldırını yap; isabet ederse manevrayı seç.\n\nYine de şimdi kullanılsın mı?`)) return; }
    else if (vuranlar && !vuranlar.length) { if (!confirm(`${M.kisa}: son saldırın ISKALADI, bu manevra yalnızca isabet edince kullanılır (üstünlük zarı boşa gider).\n\nYine de kullanılsın mı?`)) return; }
    else if (!hedef.length && M.tur !== 'supur') hedef = (vuranlar || son.hedef || []).slice(0, 1);
  }
  if (hedefGerek && !hedef.length && !confirm(`${M.kisa}: hedef seçilmedi. Zar atılsın, hasarı DM elle mi uygulasın?`)) return;
  if (M.tur === 'supur' && hedef.length < 1) { alert('Süpürme: hasar alacak İKİNCİ yaratığı hedef olarak seçin.'); return; }
  if (!ykHarca(c, r)) { alert('Üstünlük zarın kalmadı (kısa dinlenmede yenilenir).'); return; }
  const z = ozIfade(/^d/.test(r.not) ? '1' + r.not : r.not, !!OZ._mvKrit); const gid = 'mv' + Date.now().toString(36);
  const ad = `⚔ ${M.kisa}${hedef.length ? ' → ' + hedef.join(', ') : ''}`;
  if (M.tur === 'kurtarma') {
    const gid2 = gid + 'k';
    const g = { ad, toplam: z.toplam, detay: esc(`üstünlük zarı ${z.detay} hasara eklendi · KZ ${kz} ${YETENEK_KISA[M.yet]} kurtarması: ${M.etki}${kalanYazi()}`) };
    if (hedef.length) Object.assign(g, { hasar: z.toplam, hedef, gid });
    ozEkle(g);
    if (hedef.length) ozEkle({ ad: `${M.kisa}: ${YETENEK_KISA[M.yet]} kurtarması (KZ ${kz})`, toplam: '⚔', detay: esc(M.etki), hedef, gid: gid2, kurtarma: { yet: M.yet, kz, durumlar: M.durum ? [M.durum] : [], buyu: M.kisa } });
    return ykBitir(c, null);
  }
  if (M.tur === 'hasar' || M.tur === 'supur') {
    const g = { ad, toplam: z.toplam, detay: esc(`üstünlük zarı ${z.detay} ${M.tur === 'supur' ? 'hasar (ikinci hedefe)' : 'hasara eklendi'}${M.etki ? ' · ' + M.etki : ''}${kalanYazi()}`) };
    if (hedef.length) Object.assign(g, { hasar: z.toplam, hedef, gid });
    return ykBitir(c, g);
  }
  if (M.tur === 'atak') {
    const son = (OZ.gecmis || []).find(x => x.saldiri && typeof x.saldiri.toplam === 'number');
    const yeni = son ? son.saldiri.toplam + z.toplam : null;
    const g = { ad: '🎯 ' + M.kisa + (son && son.hedef ? ' → ' + son.hedef.join(', ') : ''), toplam: '+' + z.toplam, detay: esc(`üstünlük zarı ${z.detay} saldırı zarına eklendi${son ? ` · saldırı ${son.saldiri.toplam} → ${yeni}` : ''}${kalanYazi()}`) };
    if (son && son.hedef && son.hedef.length) Object.assign(g, { hedef: son.hedef, gid: son.gid || gid, hassas: true, saldiri: { toplam: yeni, nat: son.saldiri.nat === 1 ? 1 : 0, sald: son.saldiri.sald, yakin: son.saldiri.yakin, kritik: !!son.saldiri.kritik } });
    if (son) son.saldiri = Object.assign({}, son.saldiri, { toplam: yeni });
    return ykBitir(c, g);
  }
  if (id === 'rally') {
    const ek = s.k24 ? Math.floor(((s.sinifSv ? s.sinifSv('fighter') : s.seviye) || 0) / 2) : s.mod.CHA || 0, ekAd = s.k24 ? 'yarım savaşçı seviyesi' : 'KAR', n = z.toplam + ek;
    tpKisiSec({ baslik: `⚔ Toparla: ${n} geçici CP kime?`, aciklama: `Bonus eylem · ${s.k24 ? '30 ft içinde ' : ''}seni görebilen ya da duyabilen bir müttefik.`, benDahil: false }, sec => {
      ykBitir(c, { ad: `⚔ Toparla → ${sec[0]}`, toplam: n, detay: esc(`${z.detay} + ${ekAd} ${isaret(ek)} = ${n} geçici CP (geçici CP birikmez; büyüğü kalır)${kalanYazi()}`) });
    });
    return;
  }
  if (id === 'evasive') return ykBitir(c, { ad: '⚔ Kaçamak Adımlar', toplam: '+' + z.toplam, detay: esc(`${z.detay}: ${s.k24 ? 'Geri Çekilme (bonus eylem), sıradaki turunun başına' : 'bu hareketin bitene'} kadar ZS +${z.toplam} (ZS ${s.zs} → ${s.zs + z.toplam})${kalanYazi()}`) });
  if (id === 'commander') return ykBitir(c, { ad: '⚔ Komutanın Vuruşu', toplam: '+' + z.toplam, detay: esc(`bir saldırından vazgeçtin${s.k24 ? '' : ' (bonus eylem de harcanır)'}: müttefik tepkisiyle saldırır ve hasarına ${z.detay} ekler${kalanYazi()}`) });
  return ykBitir(c, { ad, toplam: z.toplam, detay: esc(`${z.detay}${kalanYazi()}`) });
}

/* manevra adına tıklayınca açıklama (karakter oluşturucu, sayfa) */
function manevraBilgiAc(id) {
  const M = typeof MANEVRALAR !== 'undefined' && MANEVRALAR[id]; if (!M) return;
  const m = document.getElementById('modal'), ic = document.getElementById('modal-icerik'); if (!m || !ic) return;
  const kz = typeof ch !== 'undefined' && ch && typeof hesapla === 'function' ? hesapla(ch).manevraKZ : null;
  const tur = { kurtarma: 'İsabet edince · hedef kurtarma yapar', hasar: 'İsabet edince · hasara eklenir', supur: 'İsabet edince · ikinci hedefe hasar', atak: 'Saldırı zarına eklenir', tepki: 'Tepki', ozel: M.eko === 'b' ? 'Bonus eylem' : 'Özel' }[M.tur] || '';
  ic.innerHTML = `<h3>${esc(M.ad)}</h3><p class="modal-alt">Savaş Ustası manevrası · ${esc(tur)}${M.yet ? ` · ${YETENEK_AD[M.yet]} kurtarması${kz ? ' (KZ ' + kz + ')' : ''}` : ''}</p><p class="modal-metin">${esc(M.aciklama)}</p><p class="modal-not">Her manevra bir üstünlük zarı harcar. Kısa özettir; tam kural metni için Oyuncu El Kitabı'na bakın.</p>`;
  m.hidden = false;
}
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-manevra-bilgi]'); if (!t) return;
  e.preventDefault(); e.stopPropagation(); manevraBilgiAc(t.dataset.manevraBilgi);
}, true);

/* genel açıklama penceresi: data-bilgi (başlık), data-bilgi-alt, data-bilgi-metin — sınıf özellikleri ve seçimler */
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-bilgi]'); if (!t) return;
  e.preventDefault(); e.stopPropagation();
  const m = document.getElementById('modal'), ic = document.getElementById('modal-icerik'); if (!m || !ic) return;
  const d = t.dataset;
  ic.innerHTML = `<h3>${esc(d.bilgi)}</h3>${d.bilgiAlt ? `<p class="modal-alt">${esc(d.bilgiAlt)}</p>` : ''}<p class="modal-metin">${esc(d.bilgiMetin || 'Açıklama yok.')}</p><p class="modal-not">Kısa özettir; tam kural metni için Oyuncu El Kitabı'na bakın.</p>`;
  m.hidden = false;
}, true);

/* ======================= sınıf seçimlerine bağlı savaş düğmeleri (totem, avcı, metabüyü, disiplin) ======================= */
const SC_META = { hizli: 2, uzak: 1, guclu: 1, uzatilmis: 1, yukseltilmis: 3, dikkatli: 1, sessiz: 1, ikiz: 0 };
/* disiplin: ki, büyü (yuvasız yapılır) ya da kurtarmalı hasar */
const SC_DISIPLIN = {
  uyum: { ki: 0, eko: 'e' }, atesyilani: { ki: 1 }, nehir: { ki: 1, eko: 'e' },
  dortgok: { ki: 2, buyu: 'Thunderwave' }, firtinaruh: { ki: 2, buyu: 'Gust of Wind' }, kul: { ki: 2, buyu: 'Burning Hands' },
  kirilmazhava: { ki: 2, eko: 'e', kur: { yet: 'STR', zar: 3, durum: 'Yerde', not: 'başarısızsa 20 ft itilir ve yere düşer' } },
  kirbac: { ki: 2, eko: 'e', kur: { yet: 'DEX', zar: 3, durum: 'Yerde', not: 'başarısızsa yere düşer ya da 25 ft sana çekilir' } },
  kuzeyruzgar: { ki: 3, buyu: 'Hold Person' }, zirvegongu: { ki: 3, buyu: 'Shatter' },
  dagsavunma: { ki: 5, buyu: 'Stoneskin' }, anka: { ki: 4, buyu: 'Fireball' }, sis: { ki: 4, buyu: 'Gaseous Form' }, ruzgarbin: { ki: 4, buyu: 'Fly' },
  kis: { ki: 6, buyu: 'Cone of Cold' }, acalev: { ki: 5, buyu: 'Wall of Fire' }, toprakdalga: { ki: 6, buyu: 'Wall of Stone' },
};
const SC_META24 = Object.assign({}, SC_META, { yukseltilmis: 2, ikiz: 1, arayan: 1, donusturulmus: 1 });
const scMetaP = (s, m) => (s.k24 ? SC_META24 : SC_META)[m];
function scGrup(s, id) { return (s.secimGruplari || []).find(g => g.id === id) || { secili: [] }; }
function scSecenek(id, k) { const c = tpBaglam(); const g = secGrup(id, !!c && K24(c.ch)); return (g && g.secenekler[k]) || { ad: k, aciklama: '' }; }
function scPanelHTML(c, s, d) {
  if (typeof SECIMLER === 'undefined' || !s.secim) return '';
  const o = c.ch.oyun || {}; const ofk = !!o.ofkeli; const L = []; const E = ekoAl(c);
  const ofkNot = ofk ? '' : ' (önce öfkelenin)';
  if (s.secim('totem', 'kartal')) L.push(d('sc:kartal', '🦅 Atılma (bonus)', 'Kartal totemi: öfkeliyken bonus eylemle Atılma; hareketinize hızınız kadar eklenir' + ofkNot, !ofk));
  if (s.secim('totemUyum', 'kurt')) L.push(d('sc:kurt', '🐺 Yere düşür', 'Kurt totemi: öfkeliyken Büyük ya da küçük bir yaratığa yakın saldırıyla vurduktan sonra bonus eylemle onu yere düşürün. Önce hedefi seçin.' + ofkNot, !ofk));
  if (s.secim('totemUyum', 'geyik')) L.push(d('sc:geyik', '🦌 Ezip geç', `Geyik totemi: öfkeliyken bonus eylemle hedefin içinden geçin; GÜÇ kurtarması KZ ${8 + s.pb + s.mod.STR}, başarısızsa yere düşer ve 1d12${isaret(s.mod.STR)} ezme. Önce hedefi seçin.` + ofkNot, !ofk));
  if (s.secim('totemUyum', 'kaplan')) L.push(d('sc:kaplan', '🐯 Ek saldırı (bonus)', 'Kaplan totemi: hedefe 20 ft düz koşup yakın saldırı yaptıysanız bonus eylemle bir yakın saldırı daha' + ofkNot, !ofk));
  if (s.secim('avciAv', 'ordu')) L.push(d('sc:ordu', '⚔ Ordu Yıkıcı', 'Turda bir kez: ilk hedefin 5 ft yakınındaki başka bir yaratığa aynı silahla ek saldırı (eylem harcamaz)', !!E.ordu));
  if (s.secim('avciCoklu', 'yaylim')) L.push(d('sc:yaylim', '🏹 Yaylım Ateşi', 'Eylem: bir noktanın 10 ft içindeki her yaratığa ayrı menzilli saldırı. Önce hedefleri seçin; her hedef için saldırı düğmesine basın.', false));
  if (s.secim('avciCoklu', 'kasirga')) L.push(d('sc:kasirga', '🌪 Kasırga Saldırısı', 'Eylem: 5 ft içindeki her yaratığa ayrı yakın saldırı. Önce hedefleri seçin; her hedef için saldırı düğmesine basın.', false));
  const pr = (s.kaynaklar || []).find(r => r.id === 'buyuPuani');
  if (pr) { const k = ykKalan(c, pr); scGrup(s, 'metabuyu').secili.forEach(m => { const O = scSecenek('metabuyu', m); const n = scMetaP(s, m); L.push(d('sc:meta:' + m, `✨ ${esc(O.ad.replace(/ \(.*\)/, ''))} <small>${n ? n + ' p' : 'sv p'}</small>`, O.aciklama + (OZ.meta === m ? ' — sıradaki büyüye uygulanacak (tekrar basınca iptal)' : ''), OZ.meta !== m && k < (n || 1), OZ.meta === m)); }); }
  const kr = (s.kaynaklar || []).find(r => r.id === 'ki');
  if (kr) { const k = ykKalan(c, kr); scGrup(s, 'disiplin').secili.forEach(id => { const D = SC_DISIPLIN[id]; if (!D) return; const O = scSecenek('disiplin', id); L.push(d('sc:dis:' + id, `🌊 ${esc(O.ad.replace(/ \(.*\)/, ''))} <small>${D.ki} ki</small>`, O.aciklama, k < D.ki)); }); }
  return L.length ? `<span class="zp-yk-grup">🎯 Seçimler</span>${L.join('')}` : '';
}
function scYap(c, s, id, alt) {
  const o = c.ch.oyun = c.ch.oyun || {}; const hedef = OZ.hedefler.slice(); const E = ekoAl(c);
  const gid = () => 'sc' + Date.now().toString(36);
  const hedefIste = () => { if (hedef.length) return true; alert('Önce inisiyatif listesinden (ya da haritadan) hedefi seçin.'); return false; };
  const eko = (tur, ek) => { if (tur && !ekoIzin(c, tur, id)) return false; OZ._ekoBekle = Object.assign({ tur, neden: id }, ek || {}); return true; };
  let g = null;
  if (id === 'kartal') { if (!eko('b')) return; E.ftEk = (E.ftEk || 0) + (s.hiz || 30); g = { ad: '🦅 Kartal: Atılma', toplam: '+' + (s.hiz || 30) + ' ft', detay: esc('Bonus eylemle Atılma; düşmanlarınız size fırsat saldırısında dezavantajlı (ağır zırh yoksa)') }; }
  else if (id === 'kurt') { if (!hedefIste() || !eko('b')) return; g = { ad: `🐺 Kurt: ${hedef.join(', ')} yere düştü`, toplam: '⬇', hedef, durumVer: ['Yerde'], detay: esc('Bonus eylem: Büyük ya da daha küçük hedef Yerde (DM durumu işaretler)') }; }
  else if (id === 'geyik') {
    if (!hedefIste() || !eko('b')) return; const kz = 8 + s.pb + s.mod.STR; const z = ozIfade('1d12' + (s.mod.STR ? isaret(s.mod.STR) : ''));
    g = { ad: `🦌 Geyik: ezip geçti → ${hedef.join(', ')}`, toplam: z.toplam, detay: esc(`${z.detay} ezme · KZ ${kz} GÜÇ kurtarması, başarısızsa yere düşer ve hasarı alır`), hedef, hasar: z.toplam, gid: gid(), kurtarma: { yet: 'STR', kz, durumlar: ['Yerde'], buyu: 'Geyik totemi' } };
  }
  else if (id === 'kaplan') { if (!eko('b', { serbest: 1 })) return; g = { ad: '🐯 Kaplan: ek yakın saldırı', toplam: '⚔', detay: esc('Bonus eylem harcandı: şimdi bir yakın saldırı daha yapabilirsiniz (saldırı düğmesi)') }; }
  else if (id === 'ordu') { if (E.ordu) { alert('Ordu Yıkıcı turda bir kez kullanılır.'); return; } OZ._ekoBekle = { serbest: 1 }; E.ordu = 1; g = { ad: '⚔ Ordu Yıkıcı', toplam: '+1', detay: esc('İlk hedefin 5 ft yakınındaki başka bir yaratığa aynı silahla bir saldırı daha (eylem harcamaz): hedefi seçip saldırı düğmesine basın') }; }
  else if (id === 'yaylim' || id === 'kasirga') {
    if (!hedefIste() || !eko('e', { serbest: hedef.length })) return;
    g = { ad: `${id === 'yaylim' ? '🏹 Yaylım Ateşi' : '🌪 Kasırga Saldırısı'} → ${hedef.join(', ')}`, toplam: hedef.length + ' sald.', detay: esc(`Eylem harcandı: ${hedef.length} hedefin her birine ayrı ${id === 'yaylim' ? 'menzilli (her biri cephane harcar)' : 'yakın'} saldırı yapın: hedefi tek tek seçip saldırı düğmesine basın`) };
  }
  else if (id === 'meta') {
    const r = (s.kaynaklar || []).find(x => x.id === 'buyuPuani'); if (!r) return; const O = scSecenek('metabuyu', alt);
    if (OZ.meta === alt) { OZ.meta = null; ozPanel(); return; }
    let n = scMetaP(s, alt);
    if (alt === 'ikiz' && !s.k24) { n = parseInt(prompt('İkiz Büyü: büyünün seviyesi kaç? (cantrip için 1)', '1')); if (!(n > 0)) return; }
    if (!ykHarca(c, r, n)) { alert(`Yeterli büyücülük puanı yok (${n} gerekir).`); return; }
    if (alt === 'hizli' || alt === 'uzak') OZ.meta = alt;
    if (alt === 'yukseltilmis') OZ.yukselt = true;
    const kal = ` · kalan ${ykKalan(c, r)}/${r.max} puan`;
    const etki = { hizli: 'Sıradaki 1 eylemlik büyü BONUS EYLEM olarak yapılır', uzak: 'Sıradaki büyünün menzili iki katı (dokunma → 30 ft)', ikiz: 'Büyü ikinci bir hedefi de etkiler: büyüyü yaparken iki hedef seçin', guclu: `Hasar zarlarından ${Math.max(1, s.mod.CHA)} tanesini yeniden atabilirsiniz`, yukseltilmis: 'Sıradaki kurtarmalı büyüde seçtiğiniz İLK hedef DEZAVANTAJLI kurtarır (oturumda DM kendiliğinden uygular)', dikkatli: `${Math.max(1, s.mod.CHA)} yaratık sıradaki kurtarmalı büyünün kurtarmasını otomatik başarır (büyüyü yaparken kimler olduğunu sorar; oturumda DM kendiliğinden uygular)`, uzatilmis: 'Büyünün süresi iki katı', sessiz: 'Büyü sözlü/hareketli bileşensiz yapılır' }[alt] || '';
    g = { ad: `✨ ${O.ad.replace(/ \(.*\)/, '')}`, toplam: n + ' p', sinif: 'buyu', detay: esc(etki + kal) };
  }
  else if (id === 'dis') {
    const D = SC_DISIPLIN[alt]; const r = (s.kaynaklar || []).find(x => x.id === 'ki'); if (!D || !r) return; const O = scSecenek('disiplin', alt);
    if (D.buyu) {
      if (ykKalan(c, r) < D.ki) { alert(`${D.ki} ki gerekir.`); return; }
      buyuHakla(D.buyu, (BUYU_BUL[D.buyu] || {}).seviye || 1, () => { ykHarca(c, r, D.ki); ozEkle({ ad: `🌊 ${O.ad.replace(/ \(.*\)/, '')}`, toplam: D.ki + ' ki', detay: esc(`${D.buyu} ki ile yapıldı · kalan ${ykKalan(c, r)}/${r.max} ki`) }); c.kaydet(); c.yenile(); });
      return;
    }
    let n = D.ki;
    if (D.kur) {
      if (!hedefIste()) return;
      const ek = parseInt(prompt(`${O.ad}: ek ki harcayarak +1d10 (en fazla ${Math.max(0, ykKalan(c, r) - D.ki)}). Kaç ek ki?`, '0')); if (isNaN(ek) || ek < 0) return; n += ek;
    }
    if (ykKalan(c, r) < n) { alert(`${n} ki gerekir.`); return; }
    if (D.eko && !eko(D.eko)) return;
    ykHarca(c, r, n); const kal = ` · kalan ${ykKalan(c, r)}/${r.max} ki`;
    if (D.kur) {
      const kz = 8 + s.pb + s.mod.WIS; const z = ozIfade((D.kur.zar + n - D.ki) + 'd10');
      g = { ad: `🌊 ${O.ad.replace(/ \(.*\)/, '')} → ${hedef.join(', ')}`, toplam: z.toplam, detay: esc(`${z.detay} ezme · KZ ${kz} ${YETENEK_KISA[D.kur.yet]} kurtarması, ${D.kur.not}; başarılıysa yarı hasar${kal}`), hedef, hasar: z.toplam, gid: gid(), kurtarma: { yet: D.kur.yet, kz, yari: true, durumlar: [D.kur.durum], buyu: O.ad.replace(/ \(.*\)/, '') } };
    } else g = { ad: `🌊 ${O.ad.replace(/ \(.*\)/, '')}`, toplam: n + ' ki', detay: esc(O.aciklama + kal) };
  }
  if (g) ykBitir(c, g);
}
/* Hızlı Büyü: 1 eylemlik büyü bonus eylem olur; Uzak Büyü: menzil iki katı */
if (typeof ekoBuyuTur === 'function') { const _ebt = ekoBuyuTur; ekoBuyuTur = function (ad) { const t = _ebt(ad); return OZ.meta === 'hizli' && t === 'e' ? 'b' : t; }; }
if (typeof mzBuyuMenzil === 'function') { const _mbm = mzBuyuMenzil; mzBuyuMenzil = function (ad) { const m = _mbm(ad); return OZ.meta === 'uzak' && m ? (m === 5 ? 30 : m * 2) : m; }; }
if (typeof ozBuyuYap === 'function') {
  const _obyMeta = ozBuyuYap;
  ozBuyuYap = function (ad, yol, sv) {
    const once = OZ.gecmis[0]; const r = _obyMeta.apply(this, arguments);
    if (OZ.meta && OZ.gecmis[0] !== once) { const m = OZ.meta; OZ.meta = null; const g = OZ.gecmis[0]; if (g) { g.detay = (g.detay || '') + `<br><small>✨ ${m === 'hizli' ? 'Hızlı Büyü: bonus eylemle yapıldı' : 'Uzak Büyü: menzil iki katı'}</small>`; ozPanel(); } }
    return r;
  };
}
/* Büyü Ustalığı ve İmza Büyüleri: büyü penceresine yuvasız seçenek */
if (typeof ozBuyuAc === 'function') {
  const _oba = ozBuyuAc;
  ozBuyuAc = function (ad) {
    _oba.apply(this, arguments);
    const c = OZ.baglam && OZ.baglam(); if (!c) return; const s = hesapla(c.ch); const kutu = document.querySelector('#modal-icerik .oz-secenek'); if (!kutu) return;
    const bb = BUYU_BUL[ad] || {}; let ek = '';
    if ((s.ustalikBuyu || []).includes(ad)) ek += `<button type="button" class="dugme" data-oz-yuva="serbest" data-oz-sv="${bb.seviye}" data-oz-buyu="${esc(ad)}">📘 Büyü Ustalığı (yuvasız, sınırsız)</button>`;
    const i = (s.imzaBuyu || []).indexOf(ad);
    if (i >= 0) { const r = (s.kaynaklar || []).find(x => x.id === 'imza' + i); const k = r ? ykKalan(c, r) : 0; ek += `<button type="button" class="dugme" data-imza="${i}" data-oz-buyu="${esc(ad)}"${k < 1 ? ' disabled' : ''}>🖋 İmza Büyüsü (yuvasız 3. sv) <small>(${k}/1 · kısa dinlenmede yenilenir)</small></button>`; }
    if (ek) kutu.insertAdjacentHTML('afterbegin', ek);
  };
}
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-imza]'); if (!t) return;
  e.preventDefault(); e.stopPropagation();
  const c = OZ.baglam && OZ.baglam(); if (!c) return; const s = hesapla(c.ch);
  const r = (s.kaynaklar || []).find(x => x.id === 'imza' + t.dataset.imza); if (!r || ykKalan(c, r) < 1) { alert('Bu imza büyüsü kısa dinlenmeye kadar kullanıldı.'); return; }
  buyuHakla(t.dataset.ozBuyu, 3, () => { ykHarca(c, r, 1); c.kaydet(); c.yenile(); });
}, true);
/* Ordu Yıkıcı: yeni turda yeniden kullanılabilir */
if (typeof ekoSifirla === 'function') { const _es = ekoSifirla; ekoSifirla = function (c) { const r = _es.apply(this, arguments); const E = ekoAl(c); delete E.ordu; return r; }; }
/* Susamış Bıçak: Saldırı eyleminde iki saldırı */
if (typeof ekoEkSaldiri === 'function') { const _eks = ekoEkSaldiri; ekoEkSaldiri = function (s, ch) { const n = _eks(s, ch); return s.secim && s.secim('cagri', 'devouring') ? Math.max(n, 3) : s.secim && s.secim('cagri', 'thirsting') ? Math.max(n, 2) : n; }; }

/* ======================= Vahşi Biçim, Açık El, Koruma stili, Karanlığın Lütfu, Arkana Kalkanı ======================= */
function scPanel2(c, s, d) {
  const o = c.ch.oyun || {}; const L = [];
  const S = typeof vahsiSinir === 'function' ? vahsiSinir(s) : null;
  if (S) {
    if (o.form && s.form) {
      const y = s.form.y;
      L.push(`<span class="zp-yk-grup" title="${esc((y.ozellikler || []).map(x => x[0] + ': ' + x[1]).join(' · '))}">🐾 ${esc(o.form.ad)} · ${o.form.k24 ? 'geçici CP' : 'CP'} ${o.form.hp}/${o.form.max} · ZS ${s.form.zs} · ${esc(y.hiz)}</span>`);
      (y.eylemler || []).forEach(a => { if (a[2] === null || a[2] === undefined) return; L.push(`<button type="button" class="zp-chip" data-r="${a[2]}" data-r-ad="🐾 ${esc(o.form.ad)}: ${esc(a[0])}" data-r-hasar="${esc(a[3] || '')}" data-r-tur="saldiri" data-r-sald="${/^Menzilli/i.test(a[1]) ? 'ranged' : 'melee'}" title="${esc(a[1])}">🐾 ${esc(a[0])} ${isaret(a[2])} · ${esc(a[3] || '')}</button>`); });
      L.push(d('sc:vahsiBitir', '↩ Normal hâline dön', 'Bonus eylem: biçimden çık (kalan biçim CP\'si kaybolur)', false));
    } else {
      const r = (s.kaynaklar || []).find(x => x.id === 'vahsi'); const k = r ? ykKalan(c, r) : 0; const sinirsiz = S.L >= 20 && !s.k24;
      L.push(d('sc:vahsi', `🐾 Vahşi Biçim… <small>${sinirsiz ? 'sınırsız' : k + '/' + (r ? r.max : 2)}</small>`, `${S.eko === 'b' ? 'Bonus eylem' : 'Eylem'}: en fazla KD ${S.kd < 1 ? '1/' + Math.round(1 / S.kd) : S.kd}${S.yuzme ? '' : ', yüzmesiz'}${S.ucma ? '' : ', uçmasız'} bir hayvana dönüş (${S.saat} saat)`, !sinirsiz && k < 1));
    }
  }
  const monk = s.sinifSv ? s.sinifSv('monk') : 0;
  if (monk >= 3 && s.altVar && s.altVar('monk', 'openhand')) {
    const kz = 8 + s.pb + s.mod.WIS;
    L.push(`<span class="zp-yk-grup" title="Darbe Yağmuru isabet edince, isabet eden her saldırı için birini seçin (hedefi seçin)">✋ Açık El</span>`);
    L.push(d('sc:acik:yere', 'Yere düşür', `Hedef KZ ${kz} ÇEV kurtarması, başarısızsa Yerde`, false));
    L.push(d('sc:acik:it', '15 ft it', `Hedef KZ ${kz} GÜÇ kurtarması, başarısızsa senden 15 ft itilir`, false));
    L.push(d('sc:acik:tepki', 'Tepkisiz bırak', krAcikTepki(s), false));
  }
  if (c.ch.stil === 'protection' || c.ch.stil2 === 'protection') L.push(d('sc:koruma', '🛡 Koruma (tepki)', 'Kalkan tutarken 5 ft içindeki müttefikine yapılan, gördüğün bir saldırıya dezavantaj ver (saldırı atılmadan önce DM\'e söyle)', false));
  if (s.altVar && s.altVar('warlock', 'fiend')) { const n = Math.max(1, s.mod.CHA + s.sinifSv('warlock')); L.push(d('sc:lutuf', `😈 Karanlığın Lütfu +${n}`, `Düşman bir yaratığı 0 CP'ye düşürünce ${n} geçici CP (oturumda DM tarafında otomatik; burada elle)`, false)); }
  if (s.kalkanMax) L.push(`<span class="zp-yk-grup" title="Koruma okulu: 1.+ seviye koruma (abjuration) büyüsü yapınca kurulur (uzun dinlenmede bir kez); sonraki koruma büyüleri seviye×2 doldurur. Hasarı önce kalkan alır.">🛡 Arkana Kalkanı ${o.kalkan ? `${o.kalkan.hp}/${o.kalkan.max}` : o.kalkanKuruldu ? 'yıkıldı' : `kurulmadı (${s.kalkanMax})`}</span>`);
  return L.join('');
}
{ const _scp = scPanelHTML; scPanelHTML = function (c, s, d) { return _scp(c, s, d) + scPanel2(c, s, d); }; }
{ const _scy = scYap; scYap = function (c, s, id, alt) {
  const o = c.ch.oyun = c.ch.oyun || {}; const hedef = OZ.hedefler.slice();
  if (id === 'vahsi') { vahsiSecAc(c, s); return; }
  if (id === 'vahsiBitir') { const f = o.form; o.form = null; if (!ekoIzin(c, 'b', 'biçimden çık')) { o.form = f; return; } OZ._ekoBekle = { tur: 'b' }; return ykBitir(c, { ad: '↩ Normal hâline döndü', toplam: '🐾', detay: esc(f ? `${f.ad} biçiminden çıktı` : '') }); }
  if (id === 'acik') {
    if (!hedef.length) { alert('Önce hedefi seçin.'); return; } const kz = 8 + s.pb + s.mod.WIS; const gid = 'ae' + Date.now().toString(36);
    if (alt === 'tepki') return ykBitir(c, { ad: `✋ Açık El → ${hedef.join(', ')}`, toplam: '✋', hedef, detay: esc(krAcikTepki(s)) });
    const yere = alt === 'yere';
    return ykBitir(c, { ad: `✋ Açık El: ${yere ? 'yere düşür' : '15 ft it'} → ${hedef.join(', ')}`, toplam: '✋', hedef, gid, detay: esc(`KZ ${kz} ${yere ? 'ÇEV' : 'GÜÇ'} kurtarması${yere ? ', başarısızsa Yerde' : ', başarısızsa 15 ft itilir'}`), kurtarma: { yet: yere ? 'DEX' : 'STR', kz, durumlar: yere ? ['Yerde'] : [], buyu: 'Açık El Tekniği' } });
  }
  if (id === 'koruma') { if (!ekoIzin(c, 't', 'Koruma')) return; OZ._ekoBekle = { tur: 't' }; return ykBitir(c, { ad: '🛡 Koruma stili (tepki)', toplam: '🛡', detay: esc('Müttefikine yapılan saldırı DEZAVANTAJLI atılır (DM uygular)') }); }
  if (id === 'lutuf') { const n = Math.max(1, s.mod.CHA + s.sinifSv('warlock')); o.gecici = Math.max(parseInt(o.gecici) || 0, n); return ykBitir(c, { ad: '😈 Karanlığın Lütfu', toplam: '+' + n, detay: esc(`${n} geçici CP (eskisinden yüksekse)`) }); }
  return _scy(c, s, id, alt);
}; }
function vahsiSecAc(c, s) {
  const S = vahsiSinir(s); if (!S) return;
  const kayitli = (c.ch.yoldaslar || []).filter(k => k.tur === 'bicim' && YARATIK_BUL[k.yad]);
  const uygun = vahsiUygun(s);
  const dg = (yad, ad, not) => { const y = YARATIK_BUL[yad]; return `<button type="button" class="dugme" data-vahsi-sec="${esc(yad)}" data-vahsi-ad="${esc(ad)}">${esc(ad)}${ad !== yad ? ` <small>(${esc(yad)})</small>` : ''} <small>KD ${esc(y.kd)} · CP ${y.hp} · ZS ${y.zs} · ${esc(y.hiz)}${not ? ' · ' + esc(not) : ''}</small></button>`; };
  const m = document.getElementById('modal'), ic = document.getElementById('modal-icerik'); if (!m || !ic) return;
  ic.innerHTML = `<h3>🐾 Vahşi Biçim</h3><p class="modal-alt">${S.k24 ? 'Bonus eylem · kendi CP\'n kalır, ' + S.gecici + ' geçici CP' : S.ay ? 'Bonus eylem (Ay Çemberi)' : 'Eylem'} · en fazla KD ${S.kd < 1 ? '1/' + Math.round(1 / S.kd) : S.kd} · ${S.saat} saat · biçimdeyken büyü yapamazsın</p>
    ${kayitli.length ? `<p><b>Kayıtlı biçimlerin</b></p><div class="oz-secenek">${kayitli.map(k => dg(k.yad, k.ad || k.yad, uygun.some(y => y.ad === k.yad) ? '' : '⚠ seviyen için uygun değil')).join('')}</div>` : ''}
    <p><b>Uygun hayvanlar</b></p><div class="oz-secenek">${uygun.map(y => dg(y.ad, y.ad)).join('') || '<small>Uygun hayvan yok.</small>'}</div>`;
  m.hidden = false;
}
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-vahsi-sec]'); if (!t) return;
  e.preventDefault(); e.stopPropagation();
  const c = tpBaglam(); if (!c) return; const s = hesapla(c.ch); const S = vahsiSinir(s); const y = YARATIK_BUL[t.dataset.vahsiSec]; if (!S || !y) return;
  if (!ekoIzin(c, S.eko, 'Vahşi Biçim')) return;
  if (S.L < 20 || S.k24) { const r = (s.kaynaklar || []).find(x => x.id === 'vahsi'); if (!r || !ykHarca(c, r)) { alert('Vahşi Biçim hakkın kalmadı (kısa dinlenmede yenilenir).'); return; } }
  const o = c.ch.oyun = c.ch.oyun || {}; o.form = S.k24 ? { ad: t.dataset.vahsiAd || y.ad, yad: y.ad, hp: S.gecici, max: S.gecici, k24: true } : { ad: t.dataset.vahsiAd || y.ad, yad: y.ad, hp: y.hp, max: y.hp };
  document.getElementById('modal').hidden = true; OZ._ekoBekle = { tur: S.eko };
  ykBitir(c, { ad: `🐾 ${o.form.ad} biçimine girdi`, toplam: o.form.max + (S.k24 ? ' geçici CP' : ' CP'), detay: esc(`ZS ${S.k24 && S.ay ? Math.max(y.zs, 13 + s.mod.WIS) : y.zs} · ${y.hiz} · saldırılar zar panelinde · ${S.k24 ? 'geçici CP bitince hasar kendi CP\'ne geçer, biçim sürer' : 'biçim CP\'si 0 olunca normal hâline dönersin'}`) });
}, true);
/* Arkana Kalkanı: koruma büyüsü yapınca kur / doldur */
if (typeof ozBuyuYap === 'function') {
  const _obyK = ozBuyuYap;
  ozBuyuYap = function (ad, yol, sv) {
    const once = OZ.gecmis[0]; const r = _obyK.apply(this, arguments);
    const c = tpBaglam(); const bb = BUYU_BUL[ad];
    if (c && bb && bb.okul === 'Ab' && bb.seviye >= 1 && OZ.gecmis[0] !== once) {
      const s = hesapla(c.ch); const o = c.ch.oyun = c.ch.oyun || {};
      if (s.kalkanMax) {
        const n = +sv || bb.seviye; let not = '';
        if (!o.kalkanKuruldu) { o.kalkanKuruldu = true; o.kalkan = { hp: s.kalkanMax, max: s.kalkanMax }; not = `🛡 Arkana Kalkanı kuruldu (${s.kalkanMax} CP)`; }
        else if (o.kalkan) { const e = o.kalkan.hp; o.kalkan.hp = Math.min(o.kalkan.max, e + 2 * n); not = `🛡 Arkana Kalkanı ${e} → ${o.kalkan.hp}`; }
        if (not) { const g = OZ.gecmis[0]; if (g) g.detay = (g.detay || '') + `<br><small>${not}</small>`; c.kaydet(); ozPanel(); }
      }
    }
    return r;
  };
}
if (typeof kaynakYenile === 'function') { const _ky = kaynakYenile; kaynakYenile = function (ch, s, tur) { const r = _ky.apply(this, arguments); if (tur === 'uzun') { const o = ch.oyun = ch.oyun || {}; o.kalkanKuruldu = false; o.kalkan = null; } return r; }; }
/* DM: oyuncu karakterine gelen hasar önce kalkana / hayvan biçimine */
if (typeof hpDegistir === 'function' && typeof dm !== 'undefined') {
  const _hpd = hpDegistir;
  hpDegistir = function (k, miktar, tur) {
    if (tur === 'hasar' && typeof onHasarEmici === 'function') { const o = k.ch.oyun = k.ch.oyun || {}; const r = onHasarEmici(o, miktar); if (r.not) kayitEkle({ kim: k.ch.ad, ne: r.not, detay: '', toplam: '🛡' }); miktar = r.kalan; if (!miktar) return; }
    return _hpd.call(this, k, miktar, tur);
  };
}
/* DM: oyuncu bir düşmanı 0 CP'ye düşürünce (İblis hamisi: Karanlığın Lütfu) */
function tpOldurdu(b, ad) {
  if (typeof dm === 'undefined') return; const k = dm.karakterler.find(x => x.ch && x.ch.esId === b.esId); if (!k) return;
  const s = hesaplaK(k); if (!(s.altVar && s.altVar('warlock', 'fiend'))) return;
  const n = Math.max(1, s.mod.CHA + s.sinifSv('warlock')); hpDegistir(k, n, 'gecici');
  kayitEkle({ kim: k.ch.ad, ne: `😈 Karanlığın Lütfu: ${ad} düştü → ${n} geçici CP`, detay: '', toplam: '+' + n });
}

/* ======================= ırk ve sınıf savaş özellikleri (2) ======================= */
const TP_SV = (s, k) => (s.sinifSv ? s.sinifSv(k) : 0);
/* kritikte ek silah zarı: Yarı Ork Vahşi Saldırılar (+1), Barbar Acımasız Kritik (+1/+2/+3) */
function kritikEkler(c, ifade, sald, kritik) {
  if (!kritik || sald !== 'melee' || K24(c.ch)) return [];
  const m = /(\d*)d(\d+)/.exec(String(ifade)); if (!m) return [];
  const s = hesapla(c.ch); const L = [];
  const yuz = +m[2]; const tur = String(ifade).replace(/^\s*(\d+\s*×\s*)?\d*d?\d+(\s*[+\-−]\s*\d+)?\s*/, '').trim();
  if (c.ch.irk === 'halforc') { const r = ozIfade('1d' + yuz, false); L.push({ ad: 'Vahşi Saldırılar', tur, toplam: r.toplam, detay: r.detay }); }
  const bb = TP_SV(s, 'barbarian'); const n = bb >= 17 ? 3 : bb >= 13 ? 2 : bb >= 9 ? 1 : 0;
  if (n) { const r = ozIfade(n + 'd' + yuz, false); L.push({ ad: 'Acımasız Kritik', tur, toplam: r.toplam, detay: r.detay }); }
  return L;
}
/* Element Ustası: seçilen türdeki hasar zarlarında 1'ler 2 sayılır */
function elementUsta(c, ifade, h) {
  if (!h || !c) return; const hs = ((c.ch.hunerSecim || {})['elemental adept'] || {}).tur; if (!hs) return;
  if (!(c.ch.hunerler || '').toLowerCase().includes('elemental adept')) return;
  if (!String(ifade).toLocaleLowerCase('tr').includes(hs)) return;
  const m = /\[([^\]]*)\]/.exec(h.detay || ''); if (!m) return;
  const n = m[1].split(',').filter(x => x.trim() === '1').length; if (!n) return;
  h.toplam += n; h.detay += ` (Element Ustası: ${n}×1→2)`;
}
/* Buçukluk Şanslı: doğal 1 yeniden atılır */
if (typeof ozD20 === 'function') {
  const _d20 = ozD20;
  ozD20 = function (bonus, mod, tur) {
    const d = _d20.apply(this, arguments); const c = OZ.baglam && OZ.baglam();
    if (c && ['halfling', 'y_halfling'].includes(c.ch.irk) && d.nat === 1) { const d2 = _d20.apply(this, arguments); d2.detay = `🍀 Şanslı: 1 yeniden atıldı → ${d2.detay}`; return d2; }
    return d;
  };
}
/* Yarı Ork Amansız Dayanıklılık: 0 CP'ye düşünce (uzun dinlenmede bir kez) 1 CP ile kalır */
function amansiz(ch, onceHp) {
  const o = ch.oyun = ch.oyun || {};
  if (!['halforc', 'y_orc'].includes(ch.irk) || o.amansizKul || (o.kaynak || {}).dayanik > 0 || o.olumF >= 3 || !(onceHp > 0) || +o.hp !== 0) return '';
  o.hp = 1; o.amansizKul = true; o.kaynak = o.kaynak || {}; o.kaynak.dayanik = 1; o.olumB = 0; o.olumF = 0; return '💪 Amansız Dayanıklılık: 0 yerine 1 CP ile ayakta kaldı (uzun dinlenmeye kadar bir kez)';
}
if (typeof hpDegistir === 'function' && typeof dm !== 'undefined') {
  const _hpd2 = hpDegistir;
  hpDegistir = function (k, miktar, tur) {
    const once = tur === 'hasar' ? mevcutHP(k, hesaplaK(k)) : null, yerde = (kDurum(k).durumlar || []).includes('Yerde'); const r = _hpd2.apply(this, arguments);
    if (tur === 'hasar') { const n = amansiz(k.ch, once); if (n) { const o = k.ch.oyun; bilincsizEsitle(o); if (!yerde) o.durumlar = o.durumlar.filter(d => d !== 'Yerde'); kayitEkle({ kim: k.ch.ad, ne: n, detay: '', toplam: '💪' }); } }
    return r;
  };
}
if (typeof kaynakYenile === 'function') { const _ky2 = kaynakYenile; kaynakYenile = function (ch, s, tur) { const r = _ky2.apply(this, arguments); if (tur === 'uzun') { const o = ch.oyun = ch.oyun || {}; o.amansizKul = false; } return r; }; }
/* Barbar Pervasız Saldırı: bu tur GÜÇ'lü yakın saldırılar avantajlı */
if (typeof ozAt === 'function') {
  const _ozAtP = ozAt;
  ozAt = function (el) {
    const c = tpBaglam(); const E = c ? ekoAl(c) : null;
    if (E && E.pervasiz && el && el.dataset && el.dataset.rTur === 'saldiri' && el.dataset.rSald === 'melee') {
      const m = OZ.mod; OZ.mod = m === 'dezavantaj' ? 'normal' : 'avantaj';
      try { return _ozAtP.apply(this, arguments); } finally { OZ.mod = m; }
    }
    return _ozAtP.apply(this, arguments);
  };
}
if (typeof ekoSifirla === 'function') { const _es2 = ekoSifirla; ekoSifirla = function (c) { const r = _es2.apply(this, arguments); const E = ekoAl(c); delete E.pervasiz; return r; }; }
/* Yıkım okulu: Büyüyü Biçimlendir — alan büyüsünde müttefikleri çıkar */
function heykelSor(c, ad, L) {
  const s = hesapla(c.ch); const bb = BUYU_BUL[ad] || {};
  if (!OZ.heykel || bb.okul !== 'Ev' || !(s.altVar && s.altVar('wizard', 'evocation')) || TP_SV(s, 'wizard') < (s.k24 ? 6 : 2)) return L;
  const ben = c.ch.ad || ''; const dost = L.filter(x => x === ben || tpOturumdaMi(x)); if (!dost.length) return L;
  const n = 1 + (bb.seviye || 0); const sec = [...dost.filter(x => x === ben), ...dost.filter(x => x !== ben)].slice(0, n);
  OZ._heykelNot = `🎯 Büyüyü Biçimlendir: ${sec.join(', ')} alandan korundu (hasar almaz)${dost.length > n ? ` · en fazla ${n} kişi korunabildi` : ''}`;
  return L.filter(x => !sec.includes(x));
}
/* panel: Pervasız Saldırı, Yavaş Düşüş, Savaş Biçimi */
function scPanel3(c, s, d) {
  const o = c.ch.oyun || {}; const L = []; const E = ekoAl(c);
  if (TP_SV(s, 'barbarian') >= 2) L.push(d('sc:pervasiz', E.pervasiz ? '🪓 Pervasız (bu tur)' : '🪓 Pervasız Saldırı', 'Turunun ilk saldırısından önce: bu tur GÜÇ\'lü yakın saldırıların avantajlı, ama sıradaki turuna kadar sana yapılan saldırılar da avantajlı', !!E.pervasiz, !!E.pervasiz));
  if (TP_SV(s, 'barbarian') >= 2) L.push(`<span class="zp-yk-grup" title="Görebildiğin etkilere karşı ÇEV kurtarmaları avantajlı (kör, sağır, etkisiz değilken); saldırı kartındaki ÇEV kurtarmasında kendiliğinden uygulanır">⚠ Tehlike Sezgisi</span>`);
  if (TP_SV(s, 'monk') >= 4) L.push(d('sc:dusus', '🪶 Yavaş Düşüş', `Tepki: düşme hasarını ${5 * TP_SV(s, 'monk')} azalt`, false));
  if (o.form && !s.k24 && s.altVar && s.altVar('druid', 'moon')) { const y = (typeof ozYuvalar === 'function' ? ozYuvalar(c.ch, s, 1) : []).filter(x => x.kul < x.max && !String(x.yol).includes('ark')); L.push(d('sc:savasBicim', '💚 Biçimi iyileştir (yuva)', 'Ay Çemberi Savaş Biçimi: bonus eylemle bir büyü yuvası harca, yuva seviyesi başına 1d8 CP kazan', !y.length)); }
  return L.join('');
}
{ const _scp2 = scPanelHTML; scPanelHTML = function (c, s, d) { return _scp2(c, s, d) + scPanel3(c, s, d); }; }
{ const _scy2 = scYap; scYap = function (c, s, id, alt) {
  const o = c.ch.oyun = c.ch.oyun || {}; const E = ekoAl(c);
  if (id === 'pervasiz') { E.pervasiz = 1; o.durumlar = [...new Set([...(Array.isArray(o.durumlar) ? o.durumlar : []), 'Pervasız'])]; ekoKaydet(c); return ykBitir(c, { ad: '🪓 Pervasız Saldırı', toplam: '⚠', detay: esc('Bu tur GÜÇ\'lü yakın saldırıların AVANTAJLI. Sıradaki turuna kadar düşmanlar sana AVANTAJLA saldırır (DM uygular).') }); }
  if (id === 'dusus') { if (!ekoIzin(c, 't', 'Yavaş Düşüş')) return; OZ._ekoBekle = { tur: 't' }; const n = 5 * TP_SV(s, 'monk'); return ykBitir(c, { ad: '🪶 Yavaş Düşüş (tepki)', toplam: '−' + n, detay: esc(`Düşme hasarı ${n} azalır (DM düşer)`) }); }
  if (id === 'savasBicim') {
    if (!o.form) return; const y = ozYuvalar(c.ch, s, 1).filter(x => x.kul < x.max && !String(x.yol).includes('ark')).sort((a, b) => a.seviye - b.seviye);
    if (!y.length) { alert('Boş büyü yuvası yok.'); return; }
    const svL = [...new Set(y.map(x => x.seviye))]; const sv = parseInt(prompt(`Hangi seviye yuva harcansın? (${svL.join(', ')}) — seviye başına 1d8 CP`, String(svL[0]))); const yy = y.find(x => x.seviye === sv); if (!yy) return;
    if (!ekoIzin(c, 'b', 'Savaş Biçimi')) return; OZ._ekoBekle = { tur: 'b' };
    yolAyarla(c.ch, yy.yol, yy.kul + 1); const z = ozIfade(sv + 'd8'); const once = o.form.hp; o.form.hp = Math.min(o.form.max, once + z.toplam);
    return ykBitir(c, { ad: `💚 ${o.form.ad} iyileşti`, toplam: '+' + z.toplam, detay: esc(`${z.detay} · ${yy.ad} harcandı · biçim CP ${once} → ${o.form.hp}/${o.form.max}`) });
  }
  return _scy2(c, s, id, alt);
}; }
/* DM: Ölüm Hasadı (Ölü büyüsü okulu) — büyüyle düşman öldürünce CP */
{ const _old = tpOldurdu; tpOldurdu = function (b, ad, x) {
  _old.apply(this, arguments);
  if (typeof dm === 'undefined' || !x) return; const k = dm.karakterler.find(z => z.ch && z.ch.esId === b.esId); if (!k) return;
  const s = hesaplaK(k); if (!(s.altVar && s.altVar('wizard', 'necromancy')) || TP_SV(s, 'wizard') < 2) return;
  const m = /⚡\s*([^→(]+?)\s*(?:\(|→|$)/.exec(String(x.ne || '')); const bb = m && BUYU_BUL[m[1].trim()]; if (!bb || !bb.seviye) return;
  const n = (bb.okul === 'Ne' ? 3 : 2) * bb.seviye; hpDegistir(k, n, 'iyiles');
  kayitEkle({ kim: k.ch.ad, ne: `💀 Ölüm Hasadı: ${m[1].trim()} ile ${ad} öldü → ${n} CP`, detay: '', toplam: '+' + n });
}; }

/* ======================= müttefike yapılan saldırıya tepki: Kesici Sözler, Koruma stili ======================= */
TP.muttefik = TP.muttefik || {};
function tpMuttefikUygun(s, ch) {
  const L = [];
  if (s.altVar && s.altVar('bard', 'lore') && TP_SV(s, 'bard') >= 3) { const r = (s.kaynaklar || []).find(x => x.id === 'ilham'); const kul = ((ch.oyun || {}).kaynak || {}).ilham || 0; if (r && kul < r.max) L.push('kesici'); }
  if (ch.stil === 'protection' || ch.stil2 === 'protection') L.push('koruma');
  return L;
}
if (typeof tpSaldiriBildir === 'function' && typeof dm !== 'undefined') {
  const _tsb = tpSaldiriBildir;
  tpSaldiriBildir = function (h, v) {
    const once = new Set(Object.keys(TP.bekleyen)); const r = _tsb.apply(this, arguments);
    const id = Object.keys(TP.bekleyen).find(i => !once.has(i));
    if (id && v && v.isabet && h && h.k) {
      dm.karakterler.forEach(k2 => {
        if (k2 === h.k) return; const b2 = tpBaglanti(k2); if (!b2) return;
        const sec = tpMuttefikUygun(hesaplaK(k2), k2.ch); if (!sec.length) return;
        const id2 = tpId(); TP.muttefik[id2] = { asil: id, esId: k2.ch.esId, zaman: Date.now() };
        esGonder(b2.conn, { t: 'tpMuttefik', id: id2, hedef: h.ad, kim: v.kim, ne: v.ne || '', toplam: v.toplam, nat: v.nat, zs: v.zs, hasar: v.hasar || 0, kritik: !!v.kritik });
      });
    }
    return r;
  };
}
/* DM: müttefik cevabı */
{ const _tdc = tpDmCevap; tpDmCevap = function (b, m) {
  const M = TP.muttefik[m.id]; if (!M) return _tdc.apply(this, arguments);
  if (M.esId !== b.esId) return; delete TP.muttefik[m.id];
  const P = TP.bekleyen[M.asil]; const ben = dm.karakterler.find(z => z.ch && z.ch.esId === b.esId); const benAd = ben ? ben.ch.ad : '?';
  if (!P || !P.isabet || m.secim === 'tamam') { if (m.secim !== 'tamam') tpSonuc(b, m.id, 'Saldırı zaten çözülmüş.'); return; }
  const k = kBul(P.kid); if (!k) return; const h = { k, ad: k.ch.ad, zs: hesaplaK(k).zs }; const bh = tpBaglanti(k);
  let yeni = P.toplam, nat = P.nat, neden = '';
  if (m.secim === 'kesici') { const ek = Math.min(12, Math.max(1, Math.round(+m.ek) || 1)); yeni = P.toplam - ek; neden = `🗣 ${benAd} Kesici Sözler (−${ek})`; }
  else if (m.secim === 'koruma') { const z = 1 + Math.floor(Math.random() * 20); nat = Math.min(P.nat, z); yeni = P.toplam - P.nat + nat; neden = `🛡 ${benAd} Koruma stili (dezavantaj: d20 ${P.nat}, ${z})`; }
  else return;
  const iska = nat !== 20 && yeni < P.zs;
  if (iska) { hedefGeri(h, P.hasar); yEtkiGeri(P, h); delete TP.bekleyen[M.asil]; if (bh) tpSonuc(bh, M.asil, `${neden}: saldırı ${yeni}'e düştü ve ıskaladı, ${P.hasar} hasar geri alındı.`); }
  kayitEkle({ kim: benAd, ne: `${neden} → ${P.kim}'in ${h.ad}'e saldırısı ${iska ? 'ıskaladı' : 'yine isabet etti'} (${yeni} vs ZS ${P.zs})`, detay: iska ? `${P.hasar} hasar geri alındı` : '', toplam: iska ? '✓' : '✗', oyuncu: true });
  tpSonuc(b, m.id, iska ? `Başardın: saldırı ${yeni}'e düştü, ${h.ad} hasar almadı.` : `Yetmedi: saldırı ${yeni}, ${h.ad} yine vuruldu.`);
  ES.cizBekle = true;
}; }
/* oyuncu: müttefik kartı */
function tpMuttefikHTML(k, c, s) {
  const v = k.v; const sec = c && s && !k.bitti && !k.gonderildi ? tpMuttefikUygun(s, c.ch) : [];
  const r = s && (s.kaynaklar || []).find(x => x.id === 'ilham');
  const btn = { kesici: `🗣 Kesici Sözler (tepki, ${r ? r.not : ''}; 60 ft içindeysen)`, koruma: '🛡 Koruma (tepki; 5 ft içinde ve kalkanlıysan): dezavantajla yeniden atılır' };
  return `<div class="tp-kart tehdit${k.bitti ? ' bitti' : ''}" data-tp="${esc(k.id)}"><div class="tp-ust">🤝 <b>${esc(v.kim)}</b> → <b>${esc(v.hedef)}</b>: ${esc(v.ne)} isabet etti (${+v.toplam} vs ZS ${+v.zs}${v.kritik ? ', kritik' : ''})<button type="button" class="tp-kapat" data-tp-sec="kapat" title="Kapat">×</button></div>
    ${k.sonuc ? `<div class="tp-sonuc">${esc(k.sonuc)}</div>` : ''}${k.gonderildi && !k.bitti ? '<div class="tp-bekle">DM\'e gönderildi…</div>' : ''}
    ${sec.length ? `<div class="tp-secenek">${sec.map(a => `<button type="button" class="dugme kucuk" data-tp-sec="m${a}">${esc(btn[a])}</button>`).join('')}<button type="button" class="dugme kucuk" data-tp-sec="mtamam">Bir şey yapma</button></div>` : ''}</div>`;
}
function tpMuttefikTik(k, a) {
  const c = tpBaglam(); if (!c) return; const s = hesapla(c.ch);
  if (a === 'mtamam') { k.kapali = true; tpCiz(); return; }
  if (!ekoIzin(c, 't', a === 'mkesici' ? 'Kesici Sözler' : 'Koruma')) return;
  let m = null;
  if (a === 'mkesici') { const r = tpKaynak(c, s, ['ilham']); if (!r) { alert('Ozan İlhamı kalmadı.'); return; } tpKaynakHarca(c, r); const z = ozIfade('1' + r.not, false); m = { secim: 'kesici', ek: z.toplam }; k.sonuc = `🗣 Kesici Sözler: −${z.toplam} (${z.detay})`; }
  else if (a === 'mkoruma') { m = { secim: 'koruma' }; k.sonuc = '🛡 Koruma: dezavantaj istendi'; }
  if (!m) return; ekoHarca(c, 't', a); c.kaydet(); c.yenile();
  esGonder(ES.conn, Object.assign({ t: 'tpCevap', id: k.id }, m)); k.gonderildi = true; tpCiz();
}

/* ======================= İlahi Kanal seçenekleri, Kurnaz Eylem, Koruma Aurası, Sinsi Saldırı koşulu ======================= */
function kanalSecenek(s) {
  if (s.k24) return kanal24(s);
  const L = []; const cl = TP_SV(s, 'cleric'), pa = TP_SV(s, 'paladin'); const alt = (k, a) => s.altVar && s.altVar(k, a);
  const dc = s.buyuDC; const kur = (yet, durum, not) => ({ yet, durum, not });
  if (cl >= 2) {
    L.push({ id: 'kovma', ad: '☀ Ölümsüzleri Kovma', eko: 'e', hedef: true, kur: kur('WIS', 'Korkmuş', `30 ft içindeki ölümsüzler KZ ${dc} BİL kurtarması; başarısızsa 1 dk senden kaçar (hasar alınca biter)${cl >= 5 ? `, KD ${cl >= 17 ? 4 : cl >= 14 ? 3 : cl >= 11 ? 2 : cl >= 8 ? 1 : '1/2'} ve altı yok olur` : ''}`) });
    if (alt('cleric', 'life')) L.push({ id: 'yasam', ad: '💚 Yaşamı Koru', eko: 'e', not: `${5 * cl} CP'yi 30 ft içindeki yaratıklara dağıt (her biri en fazla CP'sinin yarısına kadar)` });
    if (alt('cleric', 'light')) L.push({ id: 'safak', ad: '🌅 Şafağın Işıltısı', eko: 'e', hedef: true, zar: `2d10+${cl}`, kur: kur('CON', null, `30 ft içindeki düşmanlar KZ ${dc} DAY kurtarması; 2d10+${cl} ışıltı, başarılıysa yarısı; büyülü karanlık dağılır`) });
    if (alt('cleric', 'tempest')) L.push({ id: 'yikici', ad: '⚡ Yıkıcı Öfke', not: 'Sıradaki yıldırım ya da gök gürültüsü hasarın en yüksek değerden sayılır' });
    if (alt('cleric', 'trickery')) L.push({ id: 'ikiz', ad: '🎭 İkizini Çağır', eko: 'e', not: '1 dk (konsantrasyon) senin bir illüzyon kopyan; ikiniz de bir yaratığın 5 ft içindeyseniz ona saldırıların avantajlı, büyülerini kopyadan yapabilirsin' });
    if (alt('cleric', 'trickery') && cl >= 6) L.push({ id: 'golgepelerin', ad: '👤 Gölgelerin Pelerini', eko: 'e', not: 'Sıradaki turunun sonuna dek görünmezsin; saldırınca ya da büyü yapınca biter' });
    if (alt('cleric', 'war')) { L.push({ id: 'rehber', ad: '🎯 Rehber Vuruş (+10)', not: 'Sıradaki saldırı zarına +10' }); if (cl >= 6) L.push({ id: 'savasTanri', ad: '🛡 Savaş Tanrısının Lütfu', eko: 't', not: '30 ft içindeki bir yaratığın saldırısına +10 (tepki)' }); }
    if (alt('cleric', 'knowledge')) { L.push({ id: 'bilgiCag', ad: '📚 Çağların Bilgisi', eko: 'e', not: '10 dk boyunca seçtiğin bir beceri ya da araçta yeterlilik' }); if (cl >= 6) L.push({ id: 'zihin', ad: '🧠 Düşünceleri Oku', eko: 'e', hedef: true, kur: kur('WIS', null, `KZ ${dc} BİL kurtarması; başarısızsa 1 dk yüzeysel düşüncelerini okursun ve Suggestion'ı yuvasız yapabilirsin`) }); }
    if (alt('cleric', 'nature')) L.push({ id: 'hayvan', ad: '🌿 Hayvan ve Bitkileri Büyüle', eko: 'e', hedef: true, kur: kur('WIS', 'Büyülenmiş', `30 ft içindeki hayvan ve bitki yaratıkları KZ ${dc} BİL kurtarması; başarısızsa 1 dk büyülenir`) });
  }
  if (pa >= 3) {
    const pdc = 8 + s.pb + s.mod.CHA;
    if (alt('paladin', 'devotion')) { L.push({ id: 'kutsal', ad: '✨ Kutsal Silah', eko: 'e', not: `1 dk: silah saldırılarına +${Math.max(1, s.mod.CHA)} (KAR), silah ışık saçar` }); L.push({ id: 'kutsalOlmayan', ad: '☀ Kutsal Olmayanı Kov', eko: 'e', hedef: true, kur: kur('WIS', 'Korkmuş', `30 ft içindeki iblis ve ölümsüzler KZ ${pdc} BİL kurtarması; başarısızsa 1 dk kaçar`) }); }
    if (alt('paladin', 'ancients')) { L.push({ id: 'dogaOfke', ad: '🌿 Doğanın Öfkesi', eko: 'e', hedef: true, kur: kur('STR', 'Kısıtlanmış', `10 ft içindeki yaratık KZ ${pdc} GÜÇ ya da ÇEV kurtarması; başarısızsa sarmaşıklarla kısıtlanır`) }); L.push({ id: 'inancsiz', ad: '☀ İnançsızları Kov', eko: 'e', hedef: true, kur: kur('WIS', 'Korkmuş', `30 ft içindeki peri ve iblisler KZ ${pdc} BİL kurtarması; başarısızsa 1 dk kaçar`) }); }
    if (alt('paladin', 'vengeance')) { L.push({ id: 'dusmanlik', ad: '⚔ Düşmanı Lanetle', eko: 'e', hedef: true, kur: kur('WIS', 'Korkmuş', `60 ft içindeki yaratık KZ ${pdc} BİL kurtarması (iblis/ölümsüz dezavantajlı); başarısızsa 1 dk korkmuş ve hızı 0`) }); L.push({ id: 'yemin', ad: '🗡 Düşmanlık Yemini', eko: 'b', hedef: true, not: '1 dk: seçtiğin hedefe saldırıların avantajlı' }); }
  }
  return L;
}
function scPanel4(c, s, d) {
  const o = c.ch.oyun || {}; const L = [];
  const kr = (s.kaynaklar || []).find(x => x.id === 'kanal'); const KS = kanalSecenek(s);
  if (kr && KS.length) { const k = ykKalan(c, kr); L.push(`<span class="zp-yk-grup">🙏 İlahi Kanal <small>${k}/${kr.max}</small></span>`); KS.forEach(K => L.push(d('sc:kanal:' + K.id, K.ad, K.kur ? K.kur.not : K.not, k < 1))); }
  if (o.kutsalSilah) L.push(d('sc:kutsalBitir', `✨ Kutsal Silah +${Math.max(1, s.mod.CHA)} · bitir`, 'Kutsal Silah etkisini kaldır', false, true));
  if (o.yemin) L.push(d('sc:yeminBitir', `🗡 Yemin: ${esc(o.yemin)} · bitir`, 'Düşmanlık Yemini etkisini kaldır', false, true));
  if (OZ.rehber) L.push(`<span class="zp-yk-grup">🎯 sıradaki saldırı +10</span>`);
  if (TP_SV(s, 'rogue') >= 2) { L.push(`<span class="zp-yk-grup">🗝 Kurnaz Eylem</span>`); L.push(d('sc:kurnaz:atil', 'Atılma', 'Bonus eylem: hareketine hızın kadar eklenir', false)); L.push(d('sc:kurnaz:geri', 'Geri Çekilme', 'Bonus eylem: bu tur fırsat saldırısına yol açmazsın', false)); L.push(d('sc:kurnaz:saklan', 'Saklan', `Bonus eylem: Gizlilik kontrolü (${isaret((s.beceri.stealth || {}).bonus || 0)})`, false)); }
  if (s.auraKoruma) L.push(`<span class="zp-yk-grup" title="Sen ve ${TP_SV(s, 'paladin') >= 18 ? 30 : 10} ft içindeki müttefiklerin kurtarmalarına +${s.auraKoruma} (oturumda müttefiklere kendiliğinden eklenir)">🛡 Koruma Aurası +${s.auraKoruma}</span>`);
  return L.join('');
}
{ const _scp3 = scPanelHTML; scPanelHTML = function (c, s, d) { return _scp3(c, s, d) + scPanel4(c, s, d); }; }
{ const _scy3 = scYap; scYap = function (c, s, id, alt) {
  const o = c.ch.oyun = c.ch.oyun || {}; const hedef = OZ.hedefler.slice(); const E = ekoAl(c);
  if (id === 'kutsalBitir') { o.kutsalSilah = 0; c.kaydet(); ozPanel(); return; }
  if (id === 'yeminBitir') { o.yemin = ''; c.kaydet(); ozPanel(); return; }
  if (id === 'kurnaz') {
    if (!ekoIzin(c, 'b', 'Kurnaz Eylem')) return; OZ._ekoBekle = { tur: 'b' };
    if (alt === 'atil') { E.ftEk = (E.ftEk || 0) + (s.hiz || 30); return ykBitir(c, { ad: '🗝 Kurnaz Eylem: Atılma', toplam: '+' + (s.hiz || 30) + ' ft', detay: '' }); }
    if (alt === 'geri') return ykBitir(c, { ad: '🗝 Kurnaz Eylem: Geri Çekilme', toplam: '↩', detay: esc('Bu tur hareketin fırsat saldırısına yol açmaz') });
    const zm = kontrolModu(c, 'stealth'), d = ozD20((s.beceri.stealth || {}).bonus || 0, zm.mod, 'kontrol'); return ykBitir(c, { ad: '🗝 Kurnaz Eylem: Saklan (Gizlilik)', toplam: d.toplam, detay: esc(d.detay + zm.not) });
  }
  if (id === 'kanal') {
    const K = kanalSecenek(s).find(x => x.id === alt); const r = (s.kaynaklar || []).find(x => x.id === 'kanal'); if (!K || !r) return;
    if (K.hedef && K.kur && !hedef.length) { alert('Önce hedefleri seçin (inisiyatif listesi ya da harita).'); return; }
    if (alt === 'yemin' && !hedef.length) { alert('Önce yemin edeceğin hedefi seçin.'); return; }
    if (ykKalan(c, r) < 1) { alert('İlahi Kanal hakkın kalmadı (dinlenince yenilenir).'); return; }
    if (K.eko && !ekoIzin(c, K.eko, K.ad)) return; if (K.eko) OZ._ekoBekle = { tur: K.eko };
    const devam = g => { ykHarca(c, r); g.detay = (g.detay || '') + esc(` · kalan ${ykKalan(c, r)}/${r.max} İlahi Kanal`); ykBitir(c, g); };
    if (alt === 'yasam') {
      const havuz = 5 * TP_SV(s, 'cleric');
      tpKisiSec({ baslik: `💚 Yaşamı Koru (${havuz} CP)`, aciklama: 'Eylem · 30 ft içindeki bir yaratık (birden çok kişiye dağıtmak için kalanını DM\'e söyleyin).', benDahil: true, miktar: { etiket: 'Kaç CP', max: havuz, deger: havuz } }, (sec, n) => {
        const ad = sec[0]; if (!(n > 0)) return; const ben = ad === (c.ch.ad || '');
        if (ben) { const once = o.hp === '' || o.hp == null ? s.hp : +o.hp; const yeni = Math.max(once, Math.min(once + n, Math.floor(s.hp / 2))); n = yeni - once; o.hp = yeni; if (!n) { alert('Yaşamı Koru en fazla CP üst sınırının yarısına kadar iyileştirir.'); return; } }
        else if (tpOturumdaMi(ad) && typeof ES !== 'undefined' && ES.conn) esGonder(ES.conn, { t: 'etkiVer', tur: 'iyiles', miktar: n, hedef: [ad] });
        devam({ ad: `💚 Yaşamı Koru → ${ad}`, toplam: n, detay: esc(`${n} CP iyileştirme`) });
      });
      return;
    }
    if (alt === 'yikici') OZ.yikici = true;
    if (alt === 'rehber') OZ.rehber = 10;
    if (alt === 'kutsal') o.kutsalSilah = 1;
    if (alt === 'yemin') o.yemin = hedef[0];
    const g = { ad: `🙏 ${K.ad.replace(/^\S+\s/, '')}${K.hedef && hedef.length ? ' → ' + hedef.join(', ') : ''}`, toplam: '🙏', detay: esc(K.kur ? K.kur.not : K.not || '') };
    if (K.kur) { const kz = TP_SV(s, 'paladin') >= 3 && !TP_SV(s, 'cleric') ? 8 + s.pb + s.mod.CHA : s.buyuDC; Object.assign(g, { hedef, gid: 'kn' + Date.now().toString(36), kurtarma: { yet: K.kur.yet, kz, durumlar: K.kur.durum ? [K.kur.durum] : [], buyu: K.ad.replace(/^\S+\s/, ''), yari: !!K.zar } }); if (K.zar) { const z = ozIfade(K.zar); g.hasar = z.toplam; g.toplam = z.toplam; g.detay += esc(` · ${z.detay} ışıltı`); } }
    return devam(g);
  }
  return _scy3(c, s, id, alt);
}; }
/* Kutsal Silah (+KAR), Rehber Vuruş (+10), Düşmanlık Yemini (avantaj) */
if (typeof ozAt === 'function') {
  const _ozAtK = ozAt;
  ozAt = function (el) {
    const c = tpBaglam(); const o = c ? (c.ch.oyun || {}) : {};
    if (!c || !el || !el.dataset || el.dataset.rTur !== 'saldiri') return _ozAtK.apply(this, arguments);
    const s = hesapla(c.ch); let ek = 0; const not = [];
    if (o.kutsalSilah && el.dataset.rSald && el.dataset.rSald !== 'buyu') { ek += Math.max(1, s.mod.CHA); not.push('Kutsal Silah'); }
    if (OZ.rehber) { ek += OZ.rehber; not.push('Rehber Vuruş'); OZ.rehber = 0; }
    const yemin = o.yemin && OZ.hedefler.includes(o.yemin);
    const r0 = el.dataset.r; const m0 = OZ.mod;
    if (ek && r0 !== undefined && r0 !== '') el.dataset.r = String(+r0 + ek);
    if (yemin) OZ.mod = m0 === 'dezavantaj' ? 'normal' : 'avantaj';
    try { return _ozAtK.apply(this, arguments); }
    finally { if (ek && r0 !== undefined) el.dataset.r = r0; OZ.mod = m0; if ((ek || yemin) && OZ.gecmis[0]) { OZ.gecmis[0].detay = (OZ.gecmis[0].detay || '') + `<br><small>${esc([ek ? `+${ek} (${not.join(', ')})` : '', yemin ? 'Düşmanlık Yemini: avantaj' : ''].filter(Boolean).join(' · '))}</small>`; ozPanel(); } }
  };
}
/* Yıkıcı Öfke: yıldırım / gök gürültüsü hasarı en yüksek */
{ const _eu = elementUsta; elementUsta = function (c, ifade, h) {
  _eu.apply(this, arguments);
  if (OZ.yikici && h && /yıldırım|gök gürültüsü|şimşek/i.test(String(ifade))) { const m = /(\d*)d(\d+)\s*([+\-−]\s*\d+)?/.exec(String(ifade)); if (m) { const mx = (parseInt(m[1]) || 1) * +m[2] * (/\(kritik\)/.test(h.detay) ? 2 : 1) + (m[3] ? parseInt(m[3].replace(/\s/g, '').replace('−', '-')) : 0); h.toplam = Math.max(h.toplam, mx); h.detay += ' (Yıkıcı Öfke: en yüksek)'; OZ.yikici = false; } }
}; }
/* Sinsi Saldırı koşulu: avantaj ya da hedefin 5 ft yakınında müttefik; turda bir kez */
function sinsiKontrol(c, el) {
  const E = ekoAl(c); const hs = OZ.gecmis.find(x => x.gid === el.dataset.ozG); const src = hs && hs.kaynak ? OZ.gecmis.find(x => x.gid === hs.kaynak) : hs; const det = String((src && src.detay) || '');
  const av = /\(avantaj\)/.test(det); const dez = /\(dezavantaj\)/.test(det);
  let muttefik = false;
  if (typeof ES !== 'undefined' && ES.harita && (ES.harita.jetonlar || []).length && OZ.hedefler.length) {
    const J = ES.harita.jetonlar; const hj = J.find(j => j.ad === OZ.hedefler[0]); const ben = typeof mzBen === 'function' ? mzBen(c) : null;
    if (hj) muttefik = J.some(j => (j.oyuncu || j.yoldas) && !j.dustu && j !== ben && j.ad !== (c.ch.ad || '') && mzMesafe(j, hj) <= 5);
  }
  const sorun = [];
  if (E.sinsi) sorun.push('bu tur Sinsi Saldırı zaten kullanıldı');
  if (dez) sorun.push('saldırı dezavantajlıydı');
  else if (!av && !muttefik) sorun.push('avantaj yok' + (ES && ES.harita && (ES.harita.jetonlar || []).length ? ' ve hedefin 5 ft yakınında müttefik görünmüyor' : ' (müttefik hedefin yanında mı?)'));
  if (sorun.length && !confirm(`Sinsi Saldırı koşulu: ${sorun.join('; ')}.\n\nYine de eklensin mi?`)) return false;
  E.sinsi = 1; ekoKaydet(c); return true;
}
if (typeof ekoSifirla === 'function') { const _es3 = ekoSifirla; ekoSifirla = function (c) { const r = _es3.apply(this, arguments); const E = ekoAl(c); delete E.sinsi; const o = c.ch.oyun || {}; if (Array.isArray(o.durumlar)) o.durumlar = o.durumlar.filter(x => x !== 'Pervasız'); return r; }; }

/* ======================= DM tarafı otomatikler ======================= */
/* Pervasız Saldırı: hedef "Pervasız" ise saldırılar avantajlı */
if (typeof saldiriDurumModu === 'function') { const _sdm = saldiriDurumModu; saldiriDurumModu = function (saldiran, hedef, yakin, saldiranIe, hedefAd) { const r = _sdm.apply(this, arguments); if ((hedef || []).includes('Pervasız')) r.av.push('hedef pervasız');
  if ((hedef || []).includes('Kaçınıyor') && !(hedef || []).some(d => /Etkisiz|Felçli|Sersemlemiş|Bilinçsiz|Taşlaşmış/.test(d))) r.dez.push('hedef kaçınıyor');
  if (saldiranIe && saldiranIe.kiskirt && hedefAd && hedefAd !== saldiranIe.kiskirt.kim) r.dez.push('kışkırtıldı (' + saldiranIe.kiskirt.kim + ')');
  return r; }; }
/* Çoklu Saldırı Savunması: aynı saldırgana karşı bu tur ZS +4 */
if (typeof hedefCoz === 'function' && typeof dm !== 'undefined') {
  const _hc = hedefCoz;
  hedefCoz = function (v) {
    const h = _hc.apply(this, arguments);
    if (h && h.k) { const cs = (h.k.ch.oyun || {}).cokluSav; const x = dm.ini.liste[dm.ini.sira]; if (cs && x && cs.kim === x.ad && (cs.tur == null || cs.tur === dm.ini.tur) && Date.now() - (cs.zaman || 0) < 3600000) h.zs = (parseInt(h.zs) || 0) + 4; }
    return h;
  };
}
/* Koruma Aurası: oyuncuya giden kurtarma kartına en yakın paladinin aurası */
function tpAura(h) {
  if (!h || !h.k || typeof dm === 'undefined') return 0;
  const J = typeof hrDmJetonlar === 'function' ? hrDmJetonlar() : []; const hj = J.find(j => j.ad === h.ad);
  let en = 0;
  dm.karakterler.forEach(k2 => {
    if (k2 === h.k) return; const s2 = hesaplaK(k2); if (!s2.auraKoruma || mevcutHP(k2, s2) <= 0) return;
    const j2 = J.find(j => j.ad === k2.ch.ad); if (!hj || !j2) return;
    if (mzMesafe(j2, hj) <= (TP_SV(s2, 'paladin') >= 18 ? 30 : 10)) en = Math.max(en, s2.auraKoruma);
  });
  return en;
}

/* Yükseltilmiş Büyü: sıradaki kurtarmalı büyünün ilk hedefi dezavantajlı kurtarır (DM kendiliğinden uygular) */
function tpKurtarmaSon(g) {
  if (!g.kurtarma) return null;
  if (OZ.yukselt && (g.hedef || []).length) { OZ.yukselt = false; return Object.assign({}, g.kurtarma, { dez: [g.hedef[0]] }); }
  return g.kurtarma;
}
if (typeof esKurtarmaAt === 'function') {
  const _eka = esKurtarmaAt;
  esKurtarmaAt = function (hedefler, yet, kz, yari, dez) {
    const L = _eka.apply(this, arguments); if (!Array.isArray(dez) || !dez.length) return L;
    return L.map(s => {
      if (!dez.includes(s.ad) || s.oto) return s;
      const ie = (dm.ini.liste || []).find(z => z.ad === s.ad && !z.kid); if (!ie) return s;
      const r2 = canavarKurtarma(ie, yet, kz, true, (ES._kurBaglam || {}).durumlar); const kotu = r2.toplam < s.toplam ? r2 : s;
      return Object.assign({}, s, { toplam: kotu.toplam, basari: kotu.basari, yari: kotu.basari && yari && !dsHalka({ x: ie, ad: ie.ad }), vurdu: !kotu.basari, detay: `${s.detay} / ${r2.detay} (Yükseltilmiş Büyü: dezavantaj)` });
    });
  };
}

/* ======================= Suikast, Gölge Adımı, Dikkatli Büyü, Akıntıya Direnme, Cesaret Aurası ======================= */
function tpIniSirasi(ad) { const I = typeof ES !== 'undefined' && ES.ini; if (!I || !I.liste) return null; const i = I.liste.findIndex(x => x.ad === ad); return i < 0 ? null : { i, sira: I.sira, tur: I.tur }; }
function scPanel5(c, s, d) {
  const L = [];
  if (s.altVar && s.altVar('rogue', 'assassin') && TP_SV(s, 'rogue') >= 3) {
    L.push(`<span class="zp-yk-grup" title="İlk turda henüz sırası gelmemiş hedefe saldırıların kendiliğinden avantajlı (oturumda inisiyatif sırasından anlaşılır)">🗡 Suikast</span>`);
    if (!s.k24 || TP_SV(s, 'rogue') >= 17) L.push(d('sc:suikast', s.k24 ? (OZ.suikast ? '💀 Ölüm Vuruşu açık · kapat' : '💀 Ölüm Vuruşu') : OZ.suikast ? '🗡 Hedef sürprizde: isabet = kritik · kapat' : '🗡 Hedef sürprizde', s.k24 ? `Savaşın ilk turunda Sinsi Saldırı ile isabet edince: hedef KZ ${8 + s.pb + s.mod.DEX} DAY kurtarmasını başaramazsa hasar iki katı olur. Açıkken hasar kartında düğmesi çıkar (turun sonunda kapanır)` : 'Açıkken sürprize uğramış hedefe yaptığın isabetli saldırılar kritik sayılır (turun sonunda kapanır)', false, !!OZ.suikast));
  }
  if (s.altVar && s.altVar('monk', 'shadow') && TP_SV(s, 'monk') >= 6) L.push(d('sc:golge', OZ.golgeAv ? '🌑 Gölge Adımı: sıradaki yakın saldırı avantajlı' : '🌑 Gölge Adımı', 'Bonus eylem: loş ışık ya da karanlıktaki bir yerden 60 ft içindeki başka bir loş yere ışınlan; bu turdaki ilk yakın saldırın avantajlı', false, !!OZ.golgeAv));
  if (OZ.dikkatli) L.push(`<span class="zp-yk-grup">✨ Dikkatli Büyü hazır: sıradaki kurtarmalı büyü</span>`);
  return L.join('');
}
{ const _scp4 = scPanelHTML; scPanelHTML = function (c, s, d) { return _scp4(c, s, d) + scPanel5(c, s, d); }; }
{ const _scy4 = scYap; scYap = function (c, s, id, alt) {
  if (id === 'suikast') { OZ.suikast = !OZ.suikast; ozPanel(); return; }
  if (id === 'golge') {
    if (OZ.golgeAv) { OZ.golgeAv = false; ozPanel(); return; }
    if (!ekoIzin(c, 'b', 'Gölge Adımı')) return; OZ._ekoBekle = { tur: 'b' }; OZ.golgeAv = true;
    return ykBitir(c, { ad: '🌑 Gölge Adımı', toplam: '60 ft', detay: esc('Loştan loşa ışınlandın; bu turdaki ilk yakın saldırın avantajlı (harita jetonunu taşıyın)') });
  }
  if (id === 'meta' && alt === 'dikkatli') { const r = _scy4.apply(this, arguments); const pr = (s.kaynaklar || []).find(x => x.id === 'buyuPuani'); if (OZ.gecmis[0] && /Dikkatli/.test(OZ.gecmis[0].ad)) { OZ.dikkatli = Math.max(1, s.mod.CHA); ozPanel(); } return r; }
  return _scy4.apply(this, arguments);
}; }
if (typeof ekoSifirla === 'function') { const _es4 = ekoSifirla; ekoSifirla = function (c) { OZ.suikast = false; OZ.golgeAv = false; return _es4.apply(this, arguments); }; }
/* saldırıda: Suikast avantajı / sürpriz kritiği, Gölge Adımı avantajı */
if (typeof ozAt === 'function') {
  const _ozAtS = ozAt;
  ozAt = function (el) {
    const c = tpBaglam();
    if (!c || !el || !el.dataset || el.dataset.rTur !== 'saldiri') return _ozAtS.apply(this, arguments);
    const s = hesapla(c.ch); const not = []; let av = false;
    const suikastci = s.altVar && s.altVar('rogue', 'assassin') && TP_SV(s, 'rogue') >= 3;
    if (suikastci && OZ.hedefler.length) { const ben = tpIniSirasi(c.ch.ad || ''), h = tpIniSirasi(OZ.hedefler[0]); if (h && h.tur === 1 && h.i > h.sira && (!ben || ben.i <= h.sira)) { av = true; not.push('Suikast: hedef henüz sırasını almadı → avantaj'); } }
    if (OZ.golgeAv && el.dataset.rSald === 'melee') { av = true; not.push('Gölge Adımı → avantaj'); OZ.golgeAv = false; }
    const m0 = OZ.mod; if (av) OZ.mod = m0 === 'dezavantaj' ? 'normal' : 'avantaj';
    const once = OZ.gecmis[0];
    try { return _ozAtS.apply(this, arguments); }
    finally {
      OZ.mod = m0; const g = OZ.gecmis[0];
      if (g && g !== once) {
        if (suikastci && !s.k24 && OZ.suikast && OZ.bekleyen[g.gid]) { OZ.bekleyen[g.gid].kritik = true; g.detay = String(g.detay).replace('🎲 Hasar at</button>', '🎲 Hasar at (kritik)</button>'); not.push('Suikast: hedef sürprizde → isabet kritik'); }
        if (not.length) { g.detay = (g.detay || '') + `<br><small>🗡 ${esc(not.join(' · '))}</small>`; }
        ozPanel();
      }
    }
  };
}
/* Dikkatli Büyü: kurtarmalı büyüde seçilen hedefler kurtarmayı kendiliğinden başarır */
{ const _tks = tpKurtarmaSon; tpKurtarmaSon = function (g) {
  let k = _tks(g); if (!k || !OZ.dikkatli || !(g.hedef || []).length) return k;
  const n = OZ.dikkatli; const oneri = g.hedef.filter(a => typeof tpOturumdaMi === 'function' && tpOturumdaMi(a)).slice(0, n);
  const yaz = prompt(`Dikkatli Büyü: hangi hedefler kurtarmayı kendiliğinden başarsın? (virgülle, en fazla ${n})\nHedefler: ${g.hedef.join(', ')}`, oneri.join(', '));
  OZ.dikkatli = 0; if (yaz == null) return k;
  const koru = yaz.split(',').map(x => x.trim()).filter(x => g.hedef.includes(x)).slice(0, n);
  if (koru.length) k = Object.assign({}, k, { koru });
  return k;
}; }
{ const _eka2 = esKurtarmaAt; esKurtarmaAt = function (hedefler, yet, kz, yari, dez, koru) {
  const L = _eka2.apply(this, arguments); if (!Array.isArray(koru) || !koru.length) return L;
  return L.map(s => koru.includes(s.ad) ? Object.assign({}, s, { basari: true, yari: !!yari && !dsHalka(hedefAdla(s.ad)), vurdu: false, detay: s.detay + ' (Dikkatli Büyü: otomatik başarılı)' }) : s);
}; }
/* Akıntıya Direnme (DM): ıskalayan saldırıyı başka bir yaratığa yeniden at */
function tpDmYonlendir(yAd, saldiriNe, hAd) {
  const ie = dm.ini.liste.find(z => z.ad === yAd && !z.kid); const y = ie && yaratikBul(ie.yad); const h = hedefAdla(hAd);
  if (!ie || !y || !h) { kayitEkle({ kim: yAd, ne: `🌊 Akıntıya Direnme → ${hAd}: yaratık ya da hedef bulunamadı, DM elle atsın`, detay: '', toplam: '↩' }); return; }
  const hz = h.k ? { k: h.k, ad: h.ad, zs: hesaplaK(h.k).zs } : { x: h.x, ad: h.ad, zs: h.x.zs };
  const E = (y.eylemler || []).filter(e => e[2] !== null && e[2] !== undefined);
  const a = E.find(e => String(saldiriNe || '').includes(e[0])) || E.find(e => /yakın/i.test(e[1] || '')) || E[0];
  if (!a) return;
  const de = saldiriDurumModu(ie.durumlar || [], h.k ? kDurum(h.k).durumlar : (h.x.durumlar || []), dmYakin(yAd, h.ad, /yakın/i.test(a[1] || '')), ie, h.ad, a);
  const top0 = d20At(a[2], yAd, `🌊 Akıntıya Direnme: ${a[0]} → ${hz.ad}`, zarModuBirlestir(dm.zarModu, de)); const sRow = dm.kayit[0]; const nat = sRow.nat;
  const top = top0 + tpSatirEk(ie, sRow, 'saldiri', hz, a);
  const isabet = nat === 20 || (nat !== 1 && top >= (parseInt(hz.zs) || 0)), krt = isabet && (nat === 20 || !!de.kritik);
  sRow.ne += ` · ZS ${hz.zs} → ${isabet ? (krt ? 'KRİTİK' : 'İSABET') : 'ISKA'}`;
  etkiSaldirdi(ie); const kars = isabet && dmYakin(yAd, h.ad, /yakın/i.test(a[1] || '')) ? etkiKarsi(hz) : null;
  const hm = a[3] && /^(\d*d\d+(?:[+-]\d+)?|\d+)/.exec(a[3]); const tip = yTip(a[3]);
  let mk = 0, r = null, kalan = null, verilen = [];
  if (isabet && hm) { r = yrHasarAt(ie, hz, a, zarModuBirlestir(dm.zarModu, de), krt); mk = Math.max(0, r ? r.toplam : 0); { const hzu = tpHzuAzalt(ie, hz, mk, tip, a, r); if (hzu) { mk = hzu.mk; if (r) r.detay += hzu.not; } } { const dv = hasarVer(hz, mk, yaratikSilahi(yAd, r, mk, tip)); mk = dv.mk; kalan = dv.kalan; if (dv.not && r) r.son += dv.not; } kayitEkle({ kim: yAd, ne: `🌊 ${a[0]} → ${hz.ad}: ${mk} hasar`, detay: `${r ? r.detay : ''} ${r ? r.son : tip} · kalan CP ${kalan ?? '?'}`, toplam: mk }); verilen = yEtkiVer(ie, hz, a); }
  if (kars) etkiKarsiVur(kars, hz, { x: ie, ad: yAd });
  if (hz.k) tpSaldiriBildir(hz, { kim: yAd, ne: '🌊 Yönlendirilen saldırı: ' + a[0], toplam: top, nat, detay: sRow.detay, zs: hz.zs, isabet, kritik: krt, hasar: mk, hasarDetay: r ? r.detay : '', tip, kalan, verilen, parca: r ? r.parca : null });
  if (isabet) yrIsabet(ie, hz, a, { mk, krt, r, kalan });
  ES.cizBekle = true; if (typeof kayitCiz === 'function') kayitCiz();
}
{ const _tdc = tpDmCevap; tpDmCevap = function (b, m) {
  const P = TP.bekleyen[m && m.id];
  if (m && m.secim === 'akinti' && P && P.tur === 'saldiri' && P.esId === b.esId) { delete TP.bekleyen[m.id]; tpDmYonlendir(P.kim, P.ne, String(m.hedef || '').slice(0, 60)); return; }
  return _tdc.apply(this, arguments);
}; }
/* oyuncu: Akıntıya Direnme için hedef seç (haritada saldırganın 5 ft içindekiler önerilir) */
function tpAkintiHedef(c, kim) {
  let aday = [];
  if (typeof ES !== 'undefined' && ES.harita && (ES.harita.jetonlar || []).length) { const J = ES.harita.jetonlar; const a = J.find(j => j.ad === kim); if (a) aday = J.filter(j => j !== a && j.ad !== (c.ch.ad || '') && !j.dustu && mzMesafe(a, j) <= 5).map(j => j.ad); }
  if (!aday.length && typeof ES !== 'undefined' && ES.ini) aday = ES.ini.liste.map(x => x.ad).filter(a => a !== kim && a !== (c.ch.ad || ''));
  const y = prompt(`Akıntıya Direnme: ${kim}'in saldırısı kime yönelsin? (saldırganın 5 ft içinde, sen hariç)${aday.length ? '\nÖneri: ' + aday.join(', ') : ''}`, aday[0] || '');
  return y ? y.trim() : '';
}
/* Cesaret Aurası (paladin 10+): aura içindeki müttefikler korkutulamaz */
function tpCesaret(h) {
  if (!h || !h.k || typeof dm === 'undefined') return '';
  const J = typeof hrDmJetonlar === 'function' ? hrDmJetonlar() : []; const hj = J.find(j => j.ad === h.ad);
  for (const k2 of dm.karakterler) {
    const s2 = hesaplaK(k2); if (TP_SV(s2, 'paladin') < 10 || mevcutHP(k2, s2) <= 0) continue;
    if (k2 === h.k) return k2.ch.ad;
    const j2 = J.find(j => j.ad === k2.ch.ad); if (hj && j2 && mzMesafe(j2, hj) <= (TP_SV(s2, 'paladin') >= 18 ? 30 : 10)) return k2.ch.ad;
  }
  return '';
}
if (typeof hedefDurum === 'function' && typeof dm !== 'undefined') {
  const _hd = hedefDurum;
  hedefDurum = function (h, d, ekle) {
    if (ekle && d === 'Korkmuş' && h && h.k) { const p = tpCesaret(h); if (p) { kayitEkle({ kim: h.ad, ne: `🦁 Cesaret Aurası (${p}): ${h.ad} korkutulamaz`, detay: 'Korkmuş durumu uygulanmadı', toplam: '🛡' }); return; } }
    return _hd.apply(this, arguments);
  };
}

/* ======================= Şampiyon kritiği, Çılgınlık, Savaş Büyüsü, Ölüm Darbesi, Elmas Ruh ======================= */
/* Şampiyon: silah saldırılarında 19–20 (15. seviyede 18–20) kritik */
function kritikEsik(c, el) {
  if (!c || !el || !el.dataset || !/^(melee|ranged)$/.test(el.dataset.rSald || '')) return 20;
  const s = hesapla(c.ch); if (!(s.altVar && s.altVar('fighter', 'champion'))) return 20;
  const sv = TP_SV(s, 'fighter'); return sv >= 15 ? 18 : sv >= 3 ? 19 : 20;
}
function tpIlkSaldiri(yakin) { const L = [...document.querySelectorAll('[data-r-tur="saldiri"]')].filter(x => /^(melee|ranged)$/.test(x.dataset.rSald || '')); return (yakin ? L.find(x => x.dataset.rSald === 'melee') : L[0]) || L[0] || null; }
function tpBonusSaldiri(c, ad, yakin) {
  const el = tpIlkSaldiri(yakin); if (!el) { alert('Silah saldırısı bulunamadı; zar panelinden atın.'); return false; }
  if (!ekoIzin(c, 'b', ad)) return false;
  if (typeof ekoHarca === 'function') ekoHarca(c, 'b', ad);
  OZ._ekoSus = true; try { ozAt(el); } finally { OZ._ekoSus = false; }
  const g = OZ.gecmis[0]; if (g) { g.ad = `${ad}: ${g.ad}`; ozPanel(); }
  return true;
}
function scPanel6(c, s, d) {
  const o = c.ch.oyun = c.ch.oyun || {}; const E = ekoAl(c); const L = [];
  if (!s.k24 && s.altVar && s.altVar('barbarian', 'berserker') && TP_SV(s, 'barbarian') >= 3) {
    if (!o.ofkeli && o.cilgin) { o.cilgin = false; o.yorgunluk = Math.min(6, (+o.yorgunluk || 0) + 1); if (o.yorgunluk >= 6) yorgunOlum(c.ch); else cpSinirla14(c.ch, o.yorgunluk); setTimeout(() => { ozEkle({ ad: '🪓 Çılgınlık bitti', toplam: '+1', detay: esc(`Öfke sona erdi: 1 yorgunluk seviyesi eklendi (şimdi ${o.yorgunluk})${o.yorgunluk >= 6 ? ' · ☠ 6. seviye: karakter öldü' : ''}`) }); c.kaydet(); }, 0); }
    if (o.ofkeli) L.push(o.cilgin ? d('sc:cilginSald', '🪓 Çılgınlık saldırısı', 'Bonus eylem: bir yakın dövüş silah saldırısı (öfke bitince 1 yorgunluk)', false, true) : d('sc:cilgin', '🪓 Çılgınlığa gir', 'Öfke süresince her tur bonus eylemle bir yakın saldırı; öfke bitince 1 yorgunluk seviyesi', false));
  }
  if (!s.k24 && s.altVar && s.altVar('fighter', 'eldritch') && TP_SV(s, 'fighter') >= 7) {
    const ileri = TP_SV(s, 'fighter') >= 18; const hazir = ileri ? E.buyuYapti : E.cantripYapti;
    L.push(d('sc:savasBuyu', `⚔ Savaş Büyüsü${hazir ? ' (hazır)' : ''}`, `${ileri ? 'Büyü' : 'Cantrip'} yaptığın turda bonus eylemle bir silah saldırısı`, false, !!hazir));
  }
  return L.join('');
}
{ const _scp5 = scPanelHTML; scPanelHTML = function (c, s, d) { return _scp5(c, s, d) + scPanel6(c, s, d); }; }
{ const _scy5 = scYap; scYap = function (c, s, id, alt) {
  const o = c.ch.oyun = c.ch.oyun || {};
  if (id === 'cilgin') { if (!o.ofkeli) { alert('Önce öfkelenin.'); return; } o.cilgin = true; c.kaydet(); ozEkle({ ad: '🪓 Çılgınlığa girdi', toplam: '🪓', detay: esc('Öfke süresince her tur bonus eylemle bir yakın saldırı; öfke bitince 1 yorgunluk') }); return; }
  if (id === 'cilginSald') { if (tpBonusSaldiri(c, '🪓 Çılgınlık', true)) c.kaydet(); return; }
  if (id === 'savasBuyu') {
    const E = ekoAl(c); const ileri = TP_SV(s, 'fighter') >= 18;
    if (!(ileri ? E.buyuYapti : E.cantripYapti) && !confirm(`Savaş Büyüsü: bu tur ${ileri ? 'büyü' : 'cantrip'} yapılmış görünmüyor. Yine de bonus saldırı yapılsın mı?`)) return;
    tpBonusSaldiri(c, '⚔ Savaş Büyüsü', false); return;
  }
  return _scy5.apply(this, arguments);
}; }
if (typeof ozBuyuYap === 'function') {
  const _obyS = ozBuyuYap;
  ozBuyuYap = function (ad) {
    const once = OZ.gecmis[0]; const r = _obyS.apply(this, arguments);
    if (OZ.gecmis[0] !== once) { const c = tpBaglam(); if (c) { const E = ekoAl(c); E.buyuYapti = 1; if (!((BUYU_BUL[ad] || {}).seviye)) E.cantripYapti = 1; ozPanel(); } }
    return r;
  };
}
if (typeof ekoSifirla === 'function') { const _es5 = ekoSifirla; ekoSifirla = function (c) { const r = _es5.apply(this, arguments); const E = ekoAl(c); delete E.buyuYapti; delete E.cantripYapti; return r; }; }
/* Ölüm Darbesi (Suikastçı 17): sürprizdeki hedef DAY kurtarmasını başaramazsa hasar iki katı */
if (typeof ozHasarAt === 'function') {
  const _oha = ozHasarAt;
  ozHasarAt = function (gid) {
    const b = OZ.bekleyen[gid]; const once = OZ.gecmis[0]; const r = _oha.apply(this, arguments);
    const c = tpBaglam(); const g = OZ.gecmis[0];
    if (c && b && g && g !== once && OZ.suikast) {
      const s = hesapla(c.ch);
      if (s.altVar && s.altVar('rogue', 'assassin') && TP_SV(s, 'rogue') >= 17 && +g.toplam > 0) {
        g.detay = (g.detay || '') + `<br><button type="button" class="zp-at" data-olum="${esc(String(b.kaynakGid || g.kaynak || ''))}">💀 Ölüm Darbesi: hasarı iki katına çıkar</button> <small>(önce Sinsi Saldırı gibi ekleri ekleyin)</small>`; ozPanel();
      }
    }
    return r;
  };
}
/* Elmas Ruh (keşiş 14+): başarısız kurtarmayı 1 ki ile yeniden at */
{ const _tps = tpSecenekler; tpSecenekler = function (k, c, s) {
  const L = _tps.apply(this, arguments);
  if (k.bitti && !k.ilhamKullanildi && k.tur !== 'saldiri' && k.ilhamOlabilir && /Kurtaramadın/.test(String(k.sonuc || '')) && TP_SV(s, 'monk') >= 14) {
    const r = (s.kaynaklar || []).find(x => x.id === 'ki'); if (r && ykKalan(c, r) > 0) L.push(['elmasYeniden', `💎 ${s.k24 ? 'Disiplinli Hayatta Kalan: 1 odak' : 'Elmas Ruh: 1 ki'} ile yeniden at (kalan ${ykKalan(c, r)})`]);
  }
  return L;
}; }
{ const _tpt = tpTik; tpTik = function (e) {
  const t = e && e.target && e.target.closest && e.target.closest('[data-tp-sec]');
  if (t && t.dataset.tpSec === 'elmasYeniden') {
    const kk = t.closest('[data-tp]'); const k = kk && TP.kartlar.find(z => z.id === kk.dataset.tp); const c = tpBaglam(); if (!k || !c) return;
    const s = hesapla(c.ch); const r = (s.kaynaklar || []).find(x => x.id === 'ki'); if (!r || !ykHarca(c, r)) { alert(s.k24 ? 'Odak kalmadı.' : 'Ki kalmadı.'); return; }
    c.kaydet(); k.elmas = true; k.ilhamKullanildi = true; k.ilhamYeni = true; k.bitti = false; k.gonderildi = false; k.onceki = k.sonuc; k.sonuc = '';
    return _tpt({ target: { closest: q => (/^\[data-tp-sec(="kurtarma")?\]$/.test(q) ? { dataset: { tpSec: 'kurtarma' }, closest: () => ({ dataset: { tp: k.id } }) } : null) } });
  }
  return _tpt.apply(this, arguments);
}; }

/* ======================= Titreyen Avuç, Cehenneme Fırlat, Boş Beden, Hayatta Kalan, Düşman Katili ======================= */
function scPanel7(c, s, d) {
  const o = c.ch.oyun = c.ch.oyun || {}; const L = []; const ki = (s.kaynaklar || []).find(x => x.id === 'ki'); const kiK = ki ? ykKalan(c, ki) : 0;
  if (s.altVar && s.altVar('monk', 'openhand') && TP_SV(s, 'monk') >= 17) {
    L.push(d('sc:titreyen', s.k24 ? '🖐 Titreyen Avuç (4 odak)' : '🖐 Titreyen Avuç (3 ki)', 'Silahsız vuruşla isabet ettiğin hedefe titreşim yerleştir (sonra eylemle tetiklersin)', kiK < (s.k24 ? 4 : 3)));
    if (o.titreyen) L.push(d('sc:titreyenTetik', `🖐 Titreşimi tetikle → ${esc(o.titreyen)}`, s.k24 ? 'Eylem: hedef DAY kurtarması; 10d12 güç, başarırsa yarı' : 'Eylem: hedef DAY kurtarması; başaramazsa CP 0, başarırsa 10d10 nekrotik', false, true));
  }
  if (TP_SV(s, 'monk') >= 18 && s.k24) L.push(o.bosBeden ? d('sc:bosBedenBitir', '🛡 Üstün Savunma · bitir', 'Direnç sona erer', false, true) : d('sc:bosBeden', '🛡 Üstün Savunma (3 odak)', 'Tur başında: 1 dk güç dışındaki tüm hasarlara direnç', kiK < 3));
  else if (TP_SV(s, 'monk') >= 18) L.push(o.bosBeden ? d('sc:bosBedenBitir', '👻 Boş Beden · bitir', 'Görünmezlik ve direnç sona erer', false, true) : d('sc:bosBeden', '👻 Boş Beden (4 ki)', 'Eylem: 1 dk görünmez, kuvvet dışındaki tüm hasarlara direnç', kiK < 4));
  if (s.altVar && s.altVar('warlock', 'fiend') && TP_SV(s, 'warlock') >= 14) L.push(d('sc:cehennem', '🔥 Cehenneme Fırlat', 'Saldırıyla isabet ettiğin hedef bir tur cehennemde kalır; iblis değilse ' + (s.k24 ? '8d10 psişik, KAR kurtarması' : '10d10 psişik') + ' (uzun dinlenmede yenilenir)', !!o.cehennemKul));
  if (TP_SV(s, 'ranger') >= 20 && !s.k24) L.push(d('sc:dusmanKatili', OZ.dusmanKatili ? `🎯 Düşman Katili: sıradaki saldırı +${s.mod.WIS}` : '🎯 Düşman Katili', `Turda bir kez: seçtiğin düşmana saldırı zarına +${s.mod.WIS} (BİL)`, !OZ.dusmanKatili && !!ekoAl(c).dk, !!OZ.dusmanKatili));
  return L.join('');
}
{ const _scp6 = scPanelHTML; scPanelHTML = function (c, s, d) { return _scp6(c, s, d) + scPanel7(c, s, d); }; }
{ const _scy6 = scYap; scYap = function (c, s, id, alt) {
  const o = c.ch.oyun = c.ch.oyun || {}; const hedef = OZ.hedefler.slice(); const ki = (s.kaynaklar || []).find(x => x.id === 'ki');
  const kiKZ = 8 + s.pb + s.mod.WIS;
  if (id === 'titreyen') {
    if (!hedef.length) { alert('Önce silahsız vuruşla isabet ettiğin hedefi seçin.'); return; }
    const tn = s.k24 ? 4 : 3; if (!ki || !ykHarca(c, ki, tn)) { alert(`${tn} ${s.k24 ? 'odak' : 'ki'} gerekir.`); return; }
    o.titreyen = hedef[0]; c.kaydet();
    return ykBitir(c, { ad: `🖐 Titreyen Avuç → ${hedef[0]}`, toplam: s.k24 ? '4 odak' : '3 ki', detay: esc(`Titreşim yerleşti (seviye gün boyu). Tetiklemek için eylem harca · kalan ${ykKalan(c, ki)} ${s.k24 ? 'odak' : 'ki'}`) });
  }
  if (id === 'titreyenTetik') {
    if (!ekoIzin(c, 'e', 'Titreyen Avuç')) return; OZ._ekoBekle = { tur: 'e' };
    const ad = o.titreyen; o.titreyen = ''; const z = ozIfade(s.k24 ? '10d12' : '10d10');
    if (s.k24) return ykBitir(c, { ad: `🖐 Titreşim tetiklendi → ${ad}`, toplam: z.toplam, hedef: [ad], hasar: z.toplam, gid: 'tv' + Date.now().toString(36), detay: esc(`${z.detay} güç · KZ ${kiKZ} DAY kurtarması, başarıda yarı`), kurtarma: { yet: 'CON', kz: kiKZ, yari: true, durumlar: [], buyu: 'Titreyen Avuç' } });
    return ykBitir(c, { ad: `🖐 Titreşim tetiklendi → ${ad}`, toplam: '💀', hedef: [ad], hasar: 999, gid: 'tv' + Date.now().toString(36), detay: esc(`KZ ${kiKZ} DAY kurtarması: başaramazsa CP 0'a düşer; başarırsa ${z.toplam} nekrotik (${z.detay})`), kurtarma: { yet: 'CON', kz: kiKZ, yari: false, durumlar: [], buyu: 'Titreyen Avuç', basariHasar: z.toplam } });
  }
  if (id === 'bosBeden') {
    if (s.k24) { if (!ki || !ykHarca(c, ki, 3)) { alert('3 odak gerekir.'); return; } o.bosBeden = 1; return ykBitir(c, { ad: '🛡 Üstün Savunma', toplam: '3 odak', detay: esc(`1 dk güç dışındaki hasarlara direnç (saldırı kartında seçenek çıkar) · kalan ${ykKalan(c, ki)} odak`) }); }
    if (!ki || ykKalan(c, ki) < 4) { alert('4 ki gerekir.'); return; }
    if (!ekoIzin(c, 'e', 'Boş Beden')) return; OZ._ekoBekle = { tur: 'e' }; ykHarca(c, ki, 4);
    o.bosBeden = 1; o.durumlar = [...new Set([...(Array.isArray(o.durumlar) ? o.durumlar : []), 'Görünmez'])];
    return ykBitir(c, { ad: '👻 Boş Beden', toplam: '4 ki', detay: esc(`1 dk görünmez; kuvvet dışındaki hasarlara direnç (saldırı kartında seçenek çıkar) · kalan ${ykKalan(c, ki)} ki`) });
  }
  if (id === 'bosBedenBitir') { o.bosBeden = 0; if (Array.isArray(o.durumlar)) o.durumlar = o.durumlar.filter(x => x !== 'Görünmez'); c.kaydet(); ozPanel(); return; }
  if (id === 'cehennem') {
    if (o.cehennemKul) { alert('Cehenneme Fırlat uzun dinlenmede yenilenir.'); return; }
    if (!hedef.length) { alert('Önce isabet ettiğin hedefi seçin.'); return; }
    o.cehennemKul = 1; const z = ozIfade(s.k24 ? '8d10' : '10d10');
    if (s.k24) return ykBitir(c, { ad: `🔥 Cehenneme Fırlat → ${hedef[0]}`, toplam: z.toplam, hedef: [hedef[0]], hasar: z.toplam, gid: 'ch' + Date.now().toString(36), detay: esc(`${z.detay} psişik (iblisse hasar yok) · KZ ${8 + s.pb + s.mod.CHA} KAR kurtarması; başaramazsa kaybolur ve sıradaki turunun sonuna dek Etkisiz`), kurtarma: { yet: 'CHA', kz: 8 + s.pb + s.mod.CHA, yari: false, durumlar: ['Etkisiz'], buyu: 'Cehenneme Fırlat' } });
    return ykBitir(c, { ad: `🔥 Cehenneme Fırlat → ${hedef[0]}`, toplam: z.toplam, hedef: [hedef[0]], hasar: z.toplam, gid: 'ch' + Date.now().toString(36), detay: esc(`${z.detay} psişik (iblisse hasar yok: DM geri alır) · hedef bir sonraki turunun sonuna kadar yok olur`) });
  }
  if (id === 'dusmanKatili') { const E = ekoAl(c); if (OZ.dusmanKatili) { OZ.dusmanKatili = 0; ozPanel(); return; } if (E.dk) { alert('Düşman Katili turda bir kez.'); return; } OZ.dusmanKatili = Math.max(0, s.mod.WIS) || 0; ozPanel(); return; }
  return _scy6.apply(this, arguments);
}; }
/* Düşman Katili: sıradaki saldırıya +BİL */
if (typeof ozAt === 'function') {
  const _ozAtD = ozAt;
  ozAt = function (el) {
    const c = tpBaglam(); const n = OZ.dusmanKatili;
    if (!c || !n || !el || !el.dataset || el.dataset.rTur !== 'saldiri' || el.dataset.r === undefined || el.dataset.r === '') return _ozAtD.apply(this, arguments);
    const r0 = el.dataset.r; el.dataset.r = String(+r0 + n); const once = OZ.gecmis[0];
    try { return _ozAtD.apply(this, arguments); }
    finally { el.dataset.r = r0; const g = OZ.gecmis[0]; if (g && g !== once) { OZ.dusmanKatili = 0; const E = ekoAl(c); E.dk = 1; ekoKaydet(c); g.detay = (g.detay || '') + `<br><small>🎯 Düşman Katili +${n}</small>`; ozPanel(); } }
  };
}
/* tur başı: Hayatta Kalan (Şampiyon 18) iyileşmesi; Düşman Katili hakkı yenilenir */
if (typeof ekoSifirla === 'function') { const _es6 = ekoSifirla; ekoSifirla = function (c, yeniTur) {
  const r = _es6.apply(this, arguments); const E = ekoAl(c); delete E.dk; OZ.dusmanKatili = 0;
  if (yeniTur && c && c.ch) {
    const s = hesapla(c.ch); const o = c.ch.oyun = c.ch.oyun || {};
    if (Array.isArray(o.durumlar) && o.durumlar.includes('Kaçınıyor')) { o.durumlar = o.durumlar.filter(d => d !== 'Kaçınıyor'); setTimeout(() => { ozEkle({ ad: '🛡 Kaçınma sona erdi', toplam: '⏱', detay: 'Tur başı: sana yapılan saldırılar artık normal' }); c.kaydet(); }, 0); }
    if (s.altVar && s.altVar('fighter', 'champion') && TP_SV(s, 'fighter') >= 18) {
      const hp = o.hp === '' || o.hp == null ? s.hp : +o.hp;
      if (hp > 0 && hp < s.hp / 2) { const n = Math.min(s.hp - hp, 5 + s.mod.CON); o.hp = hp + n; setTimeout(() => { ozEkle({ ad: '💪 Hayatta Kalan', toplam: '+' + n, detay: esc(`Tur başı: CP ${hp} → ${o.hp}`) }); c.kaydet(); }, 0); }
    }
  }
  return r;
}; }
/* Cehenneme Fırlat: uzun dinlenmede yenilenir */
if (typeof kaynakYenile === 'function') { const _ky3 = kaynakYenile; kaynakYenile = function (ch, s, tur) { const r = _ky3.apply(this, arguments); if (tur === 'uzun') { const o = ch.oyun || {}; o.cehennemKul = 0; o.titreyen = o.titreyen || ''; } return r; }; }
/* Boş Beden: saldırı kartında direnç seçeneği (kuvvet hasarı hariç) */
{ const _tps2 = tpSecenekler; tpSecenekler = function (k, c, s) {
  const L = _tps2.apply(this, arguments); const v = k.v || {};
  if (k.tur === 'saldiri' && !k.bitti && !k.gonderildi && v.isabet && v.hasar > 0 && (c.ch.oyun || {}).bosBeden && !L.some(x => x[0] === 'direnc') && tpDirencVar(v, 'kuvvetsiz')) L.push(['bosDirenc', `${K24(c.ch) ? '🛡 Üstün Savunma' : '👻 Boş Beden'} direnci: hasar ${v.hasar - tpDirencAz(v, 'kuvvetsiz')} olur`]);
  return L;
}; }
{ const _tpt2 = tpTik; tpTik = function (e) {
  const t = e && e.target && e.target.closest && e.target.closest('[data-tp-sec]');
  if (t && t.dataset.tpSec === 'bosDirenc') {
    const kk = t.closest('[data-tp]'); const k = kk && TP.kartlar.find(z => z.id === kk.dataset.tp); if (!k) return;
    esGonder(ES.conn, { t: 'tpCevap', id: k.id, secim: 'direnc', mod: 'kuvvetsiz', etiket: '👻 Boş Beden' }); k.gonderildi = true; k.sonuc = `👻 Boş Beden direnci: ${(k.v || {}).hasar - tpDirencAz(k.v || {}, 'kuvvetsiz')} hasar`; tpCiz(); return;
  }
  return _tpt2.apply(this, arguments);
}; }

/* ---------- İyileştirme büyüleri: kime? → zar at → kendine ya da DM üzerinden başka oyuncuya CP ekle */
var TP_SIFA = {
  'Cure Wounds': { n: 1, zar: 8, mod: true, max: 1 }, 'Healing Word': { n: 1, zar: 4, mod: true, max: 1 },
  'Prayer of Healing': { n: 2, zar: 8, mod: true, max: 6 }, 'Mass Healing Word': { n: 1, zar: 4, mod: true, max: 6 },
  'Mass Cure Wounds': { n: 3, zar: 8, mod: true, max: 6 }, 'Regenerate': { n: 4, zar: 8, sabit: 15, max: 1, yukZar: 0 },
  'Aura of Vitality': { n: 2, zar: 6, max: 1, yukZar: 0, yasamYok: true }, 'Heal': { n: 0, zar: 0, sabit: 70, yukSabit: 10, max: 1 },
};
function tpBuyuIyiles(c, ad, sv) {
  const T = TP_SIFA[ad]; const bb = BUYU_BUL[ad] || {}; if (!T) return;
  const s = hesapla(c.ch); const blok = (s.tumBuyu || []).find(b => !b.sadeceIrk) || s.buyu || {};
  const fark = Math.max(0, (sv || bb.seviye) - (bb.seviye || 1));
  const n = T.zar ? T.n + fark * (T.yukZar === undefined ? 1 : T.yukZar) : 0;
  let ek = (T.mod ? (s.mod[blok.yetenek] || 0) : 0) + (T.sabit || 0) + (T.yukSabit || 0) * fark;
  // Yaşam Alanı rahibi: Yaşamın Müridi (+2 + büyü seviyesi)
  const murid = s.altVar && s.altVar('cleric', 'life') && !T.yasamYok ? 2 + (sv || bb.seviye) : 0;
  ek += murid;
  const ifade = n ? `${n}d${T.zar}${ek ? (ek > 0 ? '+' : '') + ek : ''}` : String(ek);
  const benAd = c.ch.ad || 'Ben';
  const onSecili = OZ.hedefler.filter(a => a === benAd || tpOturumdaMi(a));
  tpKisiSec({ baslik: `💚 ${ad} kime?`, aciklama: `${ifade} CP iyileştirme${murid ? ` (Yaşamın Müridi +${murid} dahil)` : ''}. Ölümsüz ve yapılara etki etmez.`, benDahil: true, coklu: T.max > 1, max: T.max, secili: onSecili }, sec => {
    const yuce = n && s.altVar && s.altVar('cleric', 'life') && TP_SV(s, 'cleric') >= 17;
    const z = !n ? { toplam: ek, detay: String(ek) } : yuce ? { toplam: n * T.zar + ek, detay: `${n}d${T.zar} en yüksek (Yüce Şifa) = ${n * T.zar}${ek ? (ek > 0 ? ' +' : ' ') + ek : ''}` } : ozIfade(ifade, false);
    const enCok = n * T.zar + ek;
    const sonuc = sec.map(a => {
      if (a === benAd) {
        const o = c.ch.oyun = c.ch.oyun || {}; const once = o.hp === '' || o.hp == null ? s.hp : +o.hp;
        o.hp = Math.min(s.hp, once + (koE(o, 'Beacon of Hope') ? Math.max(z.toplam, enCok) : z.toplam)); if (o.hp > 0) { o.olumB = 0; o.olumF = 0; }
        return `${a}: CP ${once} → ${o.hp}`;
      }
      if (tpOturumdaMi(a) && typeof ES !== 'undefined' && ES.conn) { esGonder(ES.conn, { t: 'etkiVer', tur: 'iyiles', miktar: z.toplam, enCok, hedef: [a], ad: '💚 ' + ad }); return `${a}: +${z.toplam} CP (DM'e gitti)`; }
      return `${a}: +${z.toplam} CP (oturum dışı — CP'sine elle ekleyin)`;
    });
    if (s.altVar && s.altVar('cleric', 'life') && TP_SV(s, 'cleric') >= 6 && (bb.seviye || 0) >= 1 && sec.some(a => a !== benAd)) {
      const n2 = 2 + (sv || bb.seviye); const o = c.ch.oyun = c.ch.oyun || {}; const once = o.hp === '' || o.hp == null ? s.hp : +o.hp;
      o.hp = Math.min(s.hp, once + n2); sonuc.push(`Kutsanmış Şifacı: sen +${n2} (CP ${once} → ${o.hp})`);
    }
    const g = { ad: `💚 ${ad} → ${sec.join(', ')}`, gid: 'g' + (++OZ.sayac), toplam: '+' + z.toplam, detay: esc(`${z.detay} · ${sonuc.join(' · ')}`), sinif: 'buyu' };
    ozEkle(g); if (c.kayit) c.kayit(g.ad, { detay: g.detay, toplam: g.toplam });
    c.kaydet(); c.yenile();
  });
}

/* ======================= Büyük Silah Ustası / Keskin Nişancı: −5 isabet / +10 hasar ======================= */
function gucPanel(c, s, d) {
  const bsu = (s.saldirilar || []).some(a => a.guc === 'bsu'), kn = (s.saldirilar || []).some(a => a.guc === 'kn');
  if (!bsu && !kn) return '';
  const ad = bsu && kn ? 'BSU / Keskin Nişancı' : bsu ? 'Büyük Silah Ustası' : 'Keskin Nişancı';
  const kim = bsu && kn ? 'ağır yakın dövüş ve menzilli silah' : bsu ? 'ağır yakın dövüş silahı' : 'menzilli silah';
  return d('sc:gucVurus', OZ.gucVurus ? `💪 ${ad}: −5/+10 AÇIK` : `💪 ${ad}: −5/+10`, `Açıkken ${kim} saldırılarında isabet −5, isabet ederse hasar +10. Tekrar basınca kapanır.`, false, !!OZ.gucVurus);
}
{ const _scyG = scYap; scYap = function (c, s, id) {
  if (id === 'gucVurus') { OZ.gucVurus = !OZ.gucVurus; ozPanel(); return; }
  return _scyG.apply(this, arguments);
}; }
if (typeof ozAt === 'function') {
  const _ozAtG = ozAt;
  ozAt = function (el) {
    const ds = el && el.dataset;
    if (!OZ.gucVurus || !ds || ds.rTur !== 'saldiri' || !ds.rGuc || ds.r === undefined || ds.r === '') return _ozAtG.apply(this, arguments);
    const r0 = ds.r, h0 = ds.rHasar || '', once = OZ.gecmis[0];
    ds.r = String(+r0 - 5);
    ds.rHasar = h0.replace(/^(\s*\d*d\d+)\s*([+\-−]\s*\d+)?/, (m, z, b) => { const n = (b ? parseInt(b.replace(/\s/g, '').replace('−', '-')) : 0) + 10; return z + (n >= 0 ? '+' : '') + n; });
    try { return _ozAtG.apply(this, arguments); }
    finally { ds.r = r0; ds.rHasar = h0; const g = OZ.gecmis[0]; if (g && g !== once) { g.detay = (g.detay || '') + `<br><small>💪 ${ds.rGuc === 'bsu' ? 'Büyük Silah Ustası' : 'Keskin Nişancı'}: −5 isabet / +10 hasar</small>`; ozPanel(); } }
  };
}

/* ======================= Hünerler paneli: zarı etkileyen hünerler ======================= */
function tpHunerVar(s, k) { return (s.hunerler || []).some(h => h.anahtar === k); }
function hunerEkHTML(c, s, d) {
  const L = [gucPanel(c, s, d)];
  const E = ekoAl(c);
  if (tpHunerVar(s, 'savage attacker')) L.push(d('sc:vahsiSald', OZ.vahsiSald === false ? '🪓 Vahşi Saldırgan: kapalı' : `🪓 Vahşi Saldırgan: açık${E.vs ? ' (bu tur kullanıldı)' : ''}`, 'Turda bir kez: ilk yakın silah hasarın iki kez atılır, yüksek olan alınır. Kapatmak için basın.', false, OZ.vahsiSald !== false && !E.vs));
  if (tpHunerVar(s, 'charger')) L.push(s.k24 ? d('sc:hucum', OZ.hucum ? '🐂 Hücumcu: sıradaki yakın vuruş +1d8' : '🐂 Hücumcu (+1d8)', 'Hedefe doğru en az 10 ft düz ilerleyip Saldırı eylemiyle vurunca turda bir kez: +1d8 hasar ya da 10 ft itme', false, !!OZ.hucum) : d('sc:hucum', OZ.hucum ? '🐂 Hücumcu: sıradaki yakın vuruş +5' : '🐂 Hücumcu (+5)', 'Atılma eyleminden sonra en az 10 ft düz koşup bonus eylemle yakın saldırı: isabet ederse hasar +5', false, !!OZ.hucum));
  if (tpHunerVar(s, 'war caster')) L.push(d('sc:savasBuyucu', '🧙 Savaş Büyücüsü', 'Konsantrasyon kurtarmalarında avantaj: konsantrasyon kurtarması otomatik avantajla atılır', false, true));
  if (tpHunerVar(s, 'heavy armor master') && s.zirh && s.zirh.tur === 'heavy') L.push(d('sc:hzuBilgi', '🛡 Ağır Zırh Ustası', s.k24 ? `Saldırılardan gelen ezme/delme/kesme hasarı ${s.pb} azalır: DM tarafında otomatik uygulanır` : 'Büyüsüz ezme/delme/kesme hasarı 3 azalır: DM tarafında otomatik uygulanır (canavarın silahları büyülüyse uygulanmaz)', false, true));
  return L.join('');
}
/* hünerler ve yeni sınıf yetenekleri için düğmeler */
{ const _scyH = scYap; scYap = function (c, s, id) {
  if (id === 'vahsiSald') { OZ.vahsiSald = OZ.vahsiSald === false; ozPanel(); return; }
  if (id === 'hucum') { OZ.hucum = !OZ.hucum; ozPanel(); return; }
  if (id === 'savasBuyucu' || id === 'hzuBilgi') { ozPanel(); return; }
  if (id === 'ejdervarlik' || id === 'korkutucu') {
    const ej = id === 'ejdervarlik', kz = 8 + s.pb + s.mod.CHA; if (!OZ.hedefler.length) { alert('Önce hedefleri seçin (inisiyatif listesi ya da harita).'); return; }
    const r = ej ? (s.kaynaklar || []).find(x => x.id === 'buyuPuani') : null; if (ej && (!r || ykKalan(c, r) < 5)) { alert('5 büyücülük puanı gerekir.'); return; }
    const durum = ej && confirm('Ejder Varlığı: hayranlık mı? (İptal = korku)') ? 'Büyülenmiş' : 'Korkmuş';
    return o24Uygula(c, s, { ad: ej ? '🐲 Ejder Varlığı' : '😱 Korkutucu Varlık', eko: 'e', hedef: true, kur: { yet: 'WIS', kz, durum }, not: ej ? '1 dk konsantrasyon: 60 ft aurada tura başlayan düşmanlar; başaran 24 saat etkilenmez' : '30 ft içinde seni gören biri, sıradaki turunun sonuna dek; başaran 24 saat etkilenmez' }, ej ? o24Harca(c, r, 5) : () => '');
  }
  if (id === 'sansiBuk') {
    const r = (s.kaynaklar || []).find(x => x.id === 'buyuPuani'); const sbn = s.k24 ? 1 : 2; if (!r || ykKalan(c, r) < sbn) { alert(`${sbn} büyücülük puanı gerekir.`); return; }
    if (!ekoIzin(c, 't', 'Şansı Bükme')) return; OZ._ekoBekle = { tur: 't' };
    ykHarca(c, r, sbn); const z = ozIfade('1d4');
    return ykBitir(c, { ad: '🎲 Şansı Bükme', toplam: '±' + z.toplam, detay: esc(`${z.detay}: gördüğün bir yaratığın saldırı, kontrol ya da kurtarma zarına ekle ya da çıkar (tepki) · kalan ${ykKalan(c, r)} puan`) });
  }
  return _scyH.apply(this, arguments);
}; }
{ const _scpH = scPanelHTML; scPanelHTML = function (c, s, d) {
  let h = _scpH(c, s, d);
  if (!s.k24 && s.altVar && s.altVar('sorcerer', 'draconic') && TP_SV(s, 'sorcerer') >= 18) h += d('sc:ejdervarlik', '🐲 Ejder Varlığı (5 puan)', 'Eylem: 1 dk, 60 ft aura; içinde tura başlayan düşmanlar BİL kurtarması, başarısızsa Büyülenmiş ya da Korkmuş', false);
  if (!s.k24 && s.altVar && s.altVar('barbarian', 'berserker') && TP_SV(s, 'barbarian') >= 10) h += d('sc:korkutucu', '😱 Korkutucu Varlık', `Eylem: 30 ft içinde biri KZ ${8 + s.pb + s.mod.CHA} BİL kurtarması, başarısızsa sıradaki turunun sonuna dek Korkmuş`, false);
  if (s.altVar && s.altVar('sorcerer', 'wildmagic') && TP_SV(s, 'sorcerer') >= 6) h += d('sc:sansiBuk', `🎲 Şansı Bükme (${s.k24 ? 1 : 2} puan)`, 'Tepki: bir yaratığın d20 atışına 1d4 ekle ya da çıkar', false);
  return h;
}; }
/* tur başı: Vahşi Saldırgan hakkı yenilenir */
{ const _esH = ekoSifirla; ekoSifirla = function (c) { const r = _esH.apply(this, arguments); if (c) { const E = ekoAl(c); delete E.vs; } return r; }; }

/* hasar zarı: Vahşi Saldırgan, Hücumcu, büyü hasarı ekleri (Güçlü Büyü, Güçlendirilmiş Yıkım, Elemental Yakınlık) */
const TP_BUYU_ADLAR = typeof BUYU_BUL !== 'undefined' ? Object.keys(BUYU_BUL).sort((a, b) => b.length - a.length) : [];
function tpBuyuAdBul(t) { t = String(t || ''); return TP_BUYU_ADLAR.find(k => t.includes(k)) || ''; }
function tpBuyuHasarEk(c, s, ad, ifade) {
  const b = BUYU_BUL[ad]; if (!b) return [];
  const L = []; const tur = String(ifade).toLocaleLowerCase('tr');
  const cl = TP_SV(s, 'cleric'), wz = TP_SV(s, 'wizard'), so = TP_SV(s, 'sorcerer');
  if (s.k24) {
    if (b.seviye === 0 && s.secim && ((s.secim('kutsalVurus', 'guclu') && /C/.test(b.siniflar || '')) || (s.secim('elementOfke', 'guclu') && /D/.test(b.siniflar || '')))) L.push({ ad: 'Güçlü Büyü (BİL)', n: Math.max(0, s.mod.WIS) });
    if (s.altVar('warlock', 'celestial') && TP_SV(s, 'warlock') >= 6 && /ateş|ışıltı|ışıma/.test(tur) && !ekoAl(c).isilti) { ekoAl(c).isilti = 1; L.push({ ad: 'Işıltılı Ruh (KAR)', n: Math.max(0, s.mod.CHA) }); }
  } else if (cl >= 8 && b.seviye === 0 && /C/.test(b.siniflar || '') && s.altVar && (s.altVar('cleric', 'knowledge') || s.altVar('cleric', 'light'))) L.push({ ad: 'Güçlü Büyü (BİL)', n: Math.max(0, s.mod.WIS) });
  if (wz >= 10 && b.okul === 'Ev' && /W/.test(b.siniflar || '') && s.altVar && s.altVar('wizard', 'evocation')) L.push({ ad: 'Güçlendirilmiş Yıkım (ZEK)', n: Math.max(0, s.mod.INT) });
  if (so >= 6 && s.altVar && s.altVar('sorcerer', 'draconic') && s.ejderAtasi && tur.includes(String(s.ejderAtasi.hasar || '').toLocaleLowerCase('tr'))) L.push({ ad: 'Elemental Yakınlık (KAR)', n: Math.max(0, s.mod.CHA) });
  return L.filter(x => x.n > 0);
}
if (typeof ozHasarAt === 'function') { const _oha = ozHasarAt; ozHasarAt = function (gid) { const b = OZ.bekleyen[gid]; OZ._hasarAd = b ? b.ad : ''; try { return _oha.apply(this, arguments); } finally { OZ._hasarAd = ''; } }; }
if (typeof ozHasarHesapla === 'function') {
  const _ohh = ozHasarHesapla;
  ozHasarHesapla = function (c, ifade, sald, finesse, kritik, gid) {
    const s = c && c.ch ? hesapla(c.ch) : null;
    let r = _ohh.apply(this, arguments);
    if (!s) return r;
    const notlar = [];
    if ((sald === 'melee' || (K24(c.ch) && sald === 'ranged')) && tpHunerVar(s, 'savage attacker') && OZ.vahsiSald !== false) {
      const E = ekoAl(c);
      if (!E.vs) { const r2 = _ohh.apply(this, arguments); E.vs = 1; ekoKaydet(c); notlar.push(`🪓 Vahşi Saldırgan: iki kez atıldı (${r.toplam} / ${r2.toplam}) → ${Math.max(r.toplam, r2.toplam)}`); if (r2.toplam > r.toplam) r = r2; }
    }
    let ek = 0;
    if (sald === 'melee' && OZ.hucum && tpHunerVar(s, 'charger')) { const n = s.k24 ? ozIfade('1d8', kritik).toplam : 5; ek += n; OZ.hucum = false; notlar.push(`🐂 Hücumcu ${s.k24 ? '1d8 ' : ''}+${n}`); }
    if (OZ._hasarAd) { const ad = tpBuyuAdBul(OZ._hasarAd); if (ad) tpBuyuHasarEk(c, s, ad, ifade).forEach(x => { ek += x.n; notlar.push(`${x.ad} +${x.n}`); }); }
    if (!ek && !notlar.length) return r;
    const toplam = r.toplam + ek;
    let detay = String(r.detay || '').replace(/<b>\d+<\/b>/, `<b>${toplam}</b>`);
    const i = detay.indexOf('</small>'); const not = esc(' + ' + notlar.join(' + '));
    detay = i >= 0 ? detay.slice(0, i) + not + detay.slice(i) : detay + `<small>${not}</small>`;
    return { toplam, detay, parca: r.parca ? r.parca.map((p, i) => i ? p : [p[0] + ek, p[1]]) : null };
  };
}
/* Savaş Büyücüsü: konsantrasyon kurtarması avantajlı */
if (typeof ozAt === 'function') {
  const _ozAtSB = ozAt;
  ozAt = function (el) {
    const c = tpBaglam(); const ds = el && el.dataset;
    if (!c || !ds || !/^Konsantrasyon/.test(ds.rAd || '') || !tpHunerVar(hesapla(c.ch), 'war caster')) return _ozAtSB.apply(this, arguments);
    const m0 = OZ.mod; OZ.mod = m0 === 'dezavantaj' ? 'normal' : 'avantaj';
    try { return _ozAtSB.apply(this, arguments); } finally { OZ.mod = m0; const g = OZ.gecmis[0]; if (g) g.detay = (g.detay || '') + '<br><small>🧙 Savaş Büyücüsü: avantaj</small>'; ozPanel(); }
  };
}
/* Ağır Zırh Ustası: isabet eden büyüsüz ezme/delme/kesme hasarı 3 azalır */
{ const _tpsH = tpSecenekler; tpSecenekler = function (k, c, s) {
  const L = _tpsH.apply(this, arguments); const v = k.v;
  if (false && k.tur === 'saldiri' && v.isabet && v.hasar > 0 && !v.buyu && !k.bitti && !k.gonderildi && k.asama >= 1 && tpHunerVar(s, 'heavy armor master') && s.zirh && s.zirh.tur === 'heavy' && /ezme|delme|kesi|kesme|bludg|pierc|slash/i.test(`${v.tip || ''} ${v.hasarDetay || ''}`)) {
    const i = L.findIndex(x => x[0] === 'tamam'); L.splice(i < 0 ? L.length : i, 0, ['hzu', `🛡 Ağır Zırh Ustası: hasar 3 azalır (${v.hasar} → ${Math.max(0, v.hasar - 3)}; silah büyülüyse kullanmayın)`]);
  }
  return L;
}; }
{ const _tptH = tpTik; tpTik = function (e) {
  const b = e.target.closest && e.target.closest('[data-tp-sec]');
  if (b && b.dataset.tpSec === 'hzu') {
    const kart = b.closest('[data-tp]'); const k = TP.kartlar.find(z => z.id === kart.dataset.tp); if (!k) return;
    esGonder(ES.conn, { t: 'tpCevap', id: k.id, secim: 'hzu', azalt: 3, detay: 'büyüsüz ezme/delme/kesme' }); k.gonderildi = true; k.sonuc = '🛡 Ağır Zırh Ustası: hasar 3 azaldı'; tpCiz(); return;
  }
  return _tptH.apply(this, arguments);
}; }
/* kaynak düğmeleri: Fırtınanın Gazabı, İlham Veren Lider, Şifacı, Talihin Akışı, Kehanet, Karanlığın Şansı */
{ const _ykH = ykTik; ykTik = function (v) {
  const [a, id] = String(v).split(':');
  const ozel = ['firtina', 'lider', 'sifaci', 'talih', 'kehanet', 'iblisSans'];
  if (a !== 'kullan' || !ozel.includes(id)) return _ykH.apply(this, arguments);
  const c = tpBaglam(); if (!c) return; const s = hesapla(c.ch); const o = c.ch.oyun = c.ch.oyun || {};
  const r = (s.kaynaklar || []).find(x => x.id === id); if (!r) return;
  const yok = () => alert('Bu yeteneğin hakkı kalmadı (dinlenince yenilenir).');
  const kal = () => ` · kalan ${ykKalan(c, r)}/${r.max}`;
  const benAd = c.ch.ad || 'Ben';
  if (id === 'firtina') {
    const hedef = OZ.hedefler.slice(0, 1); if (!hedef.length) { alert('Önce sana vuran yaratığı hedef olarak seçin.'); return; }
    if (ykKalan(c, r) < 1) return yok(); if (!ekoIzin(c, 't', 'Fırtınanın Gazabı')) return; OZ._ekoBekle = { tur: 't' }; ykHarca(c, r); const kz = (s.buyu && s.buyu.dc) || 8 + s.pb + s.mod.WIS;
    const tur = confirm('Gök gürültüsü mü? (Tamam = gök gürültüsü, İptal = yıldırım)') ? 'gök gürültüsü' : 'yıldırım'; const z = ozIfade('2d8');
    return ykBitir(c, { ad: `⚡ Fırtınanın Gazabı → ${hedef[0]}`, toplam: z.toplam, hedef, hasar: z.toplam, gid: 'fg' + Date.now().toString(36), detay: esc(`${z.detay} ${tur} · tepki · KZ ${kz} ÇEV kurtarması, başarıda yarı${kal()}`), kurtarma: { yet: 'DEX', kz, yari: true, buyu: 'Fırtınanın Gazabı' } });
  }
  if (id === 'iblisSans') { if (!ykHarca(c, r)) return yok(); const z = ozIfade('1d10'); return ykBitir(c, { ad: '😈 Karanlığın Şansı', toplam: '+' + z.toplam, detay: esc(`${z.detay}: bir yetenek kontrolüne ya da kurtarma zarına ekle (zarı gördükten sonra, sonuç açıklanmadan)${kal()}`) }); }
  if (id === 'talih') { if (!ykHarca(c, r)) return yok(); OZ.mod = 'avantaj'; return ykBitir(c, { ad: '🌀 Talihin Akışı', toplam: '✓', detay: esc(`Zar modu Avantaj yapıldı: sıradaki saldırı, kontrol ya da kurtarma avantajlı (sonra kendiliğinden Normal'e döner)${kal()}`) }); }
  if (id === 'kehanet') {
    if (!Array.isArray(o.kehanet) || (!o.kehanet.length && ykKalan(c, r) === r.max)) {
      o.kehanet = Array.from({ length: r.max }, () => ozZar(20));
      return ykBitir(c, { ad: '🔮 Kehanet zarları atıldı', toplam: o.kehanet.join(', '), detay: esc('Uzun dinlenmeye kadar bir saldırı, kontrol ya da kurtarma zarının yerine bunlardan birini koyabilirsin (zar atılmadan önce). Kullanmak için yine bu düğmeye basın.') });
    }
    if (!o.kehanet.length || ykKalan(c, r) < 1) return yok();
    const n = parseInt(prompt(`Hangi kehanet zarı kullanılsın? (${o.kehanet.join(', ')})`, String(o.kehanet[0]))); const i = o.kehanet.indexOf(n); if (i < 0) return;
    o.kehanet.splice(i, 1); ykHarca(c, r);
    return ykBitir(c, { ad: '🔮 Kehanet zarı kullanıldı', toplam: n, detay: esc(`d20 yerine ${n} sayılır${o.kehanet.length ? ' · kalan zarlar: ' + o.kehanet.join(', ') : ''}`) });
  }
  if (id === 'lider') {
    if (ykKalan(c, r) < 1) return yok(); const n = (s.toplamSeviye || s.seviye) + Math.max(0, s.mod.CHA);
    tpKisiSec({ baslik: `🗣 İlham Veren Lider: ${n} geçici CP kimlere?`, aciklama: '10 dk konuşma · sen dahil en çok 6 yaratık.', benDahil: true, coklu: true, max: 6 }, sec => {
      if (!ykHarca(c, r)) return yok();
      const sonuc = sec.map(ad => {
        if (ad === benAd) { o.gecici = Math.max(parseInt(o.gecici) || 0, n); return `${ad}: ${n} geçici CP`; }
        if (tpOturumdaMi(ad) && typeof ES !== 'undefined' && ES.conn) { esGonder(ES.conn, { t: 'etkiVer', tur: 'gecici', miktar: n, hedef: [ad], ad: '🗣 İlham Veren Lider' }); return `${ad}: ${n} geçici CP (DM'e gitti)`; }
        return `${ad}: ${n} geçici CP (elle ekleyin)`;
      });
      ykBitir(c, { ad: '🗣 İlham Veren Lider', toplam: '+' + n, detay: esc(sonuc.join(' · ') + kal()) });
    });
    return;
  }
  if (id === 'sifaci') {
    tpKisiSec({ baslik: '🩹 Şifacı çantası kime?', aciklama: 'Eylem · bir şifacı çantası kullanımı harcanır. Her yaratık kısa ya da uzun dinlenmeye kadar bir kez.', benDahil: true }, sec => {
      const ad = sec[0]; const ben = ad === benAd;
      const sv = ben ? (s.toplamSeviye || s.seviye) : parseInt(prompt(`${ad} kaçıncı seviye? (can zarı sayısı)`, String(s.toplamSeviye || s.seviye)));
      if (!(sv > 0)) return; if (!ykHarca(c, r)) return yok();
      const z = ozIfade(`1d6+${4 + sv}`);
      if (ben) { const once = o.hp === '' || o.hp == null ? s.hp : +o.hp; o.hp = Math.min(s.hp, once + z.toplam); if (o.hp > 0) { o.olumB = 0; o.olumF = 0; } return ykBitir(c, { ad: '🩹 Şifacı', toplam: '+' + z.toplam, detay: esc(`${z.detay} · CP ${once} → ${o.hp}${kal()}`) }); }
      const gitti = tpOturumdaMi(ad) && typeof ES !== 'undefined' && ES.conn;
      if (gitti) esGonder(ES.conn, { t: 'etkiVer', tur: 'iyiles', miktar: z.toplam, hedef: [ad], ad: '🩹 Şifacı' });
      ykBitir(c, { ad: `🩹 Şifacı → ${ad}`, toplam: '+' + z.toplam, detay: esc(`${z.detay}${gitti ? ' (CP\'sine eklendi)' : ' (elle ekleyin)'}${kal()}`) });
    });
    return;
  }
}; }

/* Ölüm Darbesi düğmesi: bu saldırının tüm hasarını (ekler dahil) toplar; hedef DAY kurtarmasını başaramazsa bir kez daha uygulanır */
document.addEventListener('click', e => {
  const btn = e.target.closest && e.target.closest('[data-olum]'); if (!btn) return;
  const c = tpBaglam(); if (!c) return; const s = hesapla(c.ch); const kay = btn.dataset.olum;
  const L = OZ.gecmis.filter(x => x.kaynak === kay && typeof x.hasar === 'number' && x.hasar > 0 && !/Ölüm Darbesi/.test(x.ad));
  const top = L.reduce((a, x) => a + x.hasar, 0); if (!top) return;
  const hedef = (L.find(x => (x.hedef || []).length) || {}).hedef || OZ.hedefler.slice(); const kz = 8 + s.pb + s.mod.DEX;
  OZ.gecmis.forEach(x => { if (x.detay) x.detay = String(x.detay).replace(/<br><button type="button" class="zp-at" data-olum="[^"]*">[^]*?<\/small>/, '<br><span class="zp-kullanildi">Ölüm Darbesi uygulandı ↓</span>'); });
  const g = { ad: `💀 Ölüm Darbesi${hedef.length ? ' → ' + hedef.join(', ') : ''}`, gid: 'g' + (++OZ.sayac), toplam: '+' + top, hasar: top, hedef: hedef.slice(), detay: esc(`${L.map(x => x.ad.replace(/ → .*/, '') + ' ' + x.hasar).join(' + ')} = ${top} · hedef KZ ${kz} DAY kurtarması; başaramazsa ${top} ek hasar (toplam iki katı)`), kurtarma: { yet: 'CON', kz, yari: false, durumlar: [], buyu: 'Ölüm Darbesi' } };
  ozEkle(g); if (c.kayit) c.kayit(g.ad, g);
});

/* ======================= süreli hasar büyüleri (oyuncu → DM) ======================= */
const TP_ALAN_DOT = { 'Spirit Guardians': { yet: 'WIS', mod: 'yari' }, 'Moonbeam': { yet: 'CON', mod: 'yari' }, 'Cloud of Daggers': { yet: '', mod: '' } };
function tpDotGonder(hedefler, v) {
  if (typeof dm !== 'undefined' || typeof ES === 'undefined' || !ES.conn) return 0;
  const L = (hedefler || []).filter(a => tpOturumdaMi(a) || ((ES.ini && ES.ini.liste) || []).some(x => x.ad === a));
  if (!L.length) return 0;
  esGonder(ES.conn, Object.assign({ t: 'dotVer', hedef: L }, v)); return L.length;
}
/* Searing Smite / Melf's Acid Arrow: ilk hasar atılınca süreli hasar DM'e gider */
if (typeof ozHasarAt === 'function') {
  const _ohaD = ozHasarAt;
  ozHasarAt = function (gid) {
    const b = OZ.bekleyen[gid]; const ad = b ? tpBuyuAdBul(b.ad) : ''; const hdf = b ? b1Vuran(gid, b.hedef || []) : [];
    const ifade = (document.querySelector(`[data-oz-hasar-ifade="${gid}"]`) || {}).value || (b && b.hasar) || '';
    const r = _ohaD.apply(this, arguments);
    try {
      const c = tpBaglam(); if (!c || !hdf.length) return r;
      const kz = hesapla(c.ch).buyuDC || 13; let n = 0;
      if (ad === 'Searing Smite' && SURUM24.k24) { const m = /(\d+)d6/.exec(ifade); n = tpDotGonder(hdf, { ad: '🔥 Searing Smite', zar: `${m ? m[1] : 1}d6`, tur: 'ateş', zaman: 'bas', kalan: 0, yet: 'CON', kz, mod: '', once: 1 }); }
      else if (ad === 'Searing Smite') n = tpDotGonder(hdf, { ad: '🔥 Searing Smite', zar: '1d6', tur: 'ateş', zaman: 'bas', kalan: 0, yet: 'CON', kz, mod: '', kons: 'Searing Smite' });
      else if (ad === "Melf's Acid Arrow") { const m = /(\d+)d4/.exec(ifade); const a = Math.max(2, (m ? +m[1] : 4) - 2); n = tpDotGonder(hdf, { ad: '🧪 Asit Oku', zar: `${a}d4`, tur: 'asit', zaman: 'son', kalan: 1, yet: '', kz: 0, mod: '' }); }
      if (n && OZ.gecmis[0]) { OZ.gecmis[0].detay = (OZ.gecmis[0].detay || '') + `<br><small>⏱ Süreli hasar DM'in listesine eklendi${ad === 'Searing Smite' ? ' (tur başında 1d6 ateş, DAY kurtarırsa söner)' : ' (hedefin turu sonunda bir kez)'}</small>`; ozPanel(); }
    } catch (e) { console.warn(e); }
    return r;
  };
}
/* alan büyüleri (Spirit Guardians, Moonbeam, Cloud of Daggers): seçili hedeflerin tur başında hasar, konsantrasyon bitince kalkar */
if (typeof ozBuyuYap === 'function') {
  const _obyD = ozBuyuYap;
  ozBuyuYap = function (ad, yol, sv) {
    const A = TP_ALAN_DOT[ad]; const hdf = OZ.hedefler.slice(); 
    const r = _obyD.apply(this, arguments);
    try {
      const c = tpBaglam(); if (!A || !c || !hdf.length || ((c.ch.oyun || {}).kons !== ad)) return r;
      const bb = BUYU_BUL[ad] || {}; const svE = yol === 'ritual' || yol === 'serbest' ? (bb.seviye || 0) : +sv;
      const etk = ozBuyuEtki(ad, svE); const m = /^(\d+d\d+)\s*(.*)$/.exec(String(etk.zar || '').split('&')[0].trim()); if (!m) return r;
      const kz = hesapla(c.ch).buyuDC || 13;
      const n = tpDotGonder(hdf, { ad: '🌀 ' + ad, zar: m[1], tur: m[2] || '', zaman: (ALAN_HASAR[ad] || {}).zaman || 'bas', kalan: 0, yet: A.yet, kz: A.yet ? kz : 0, mod: A.mod, kons: ad });
      if (n && OZ.gecmis[0]) { OZ.gecmis[0].detay = (OZ.gecmis[0].detay || '') + `<br><small>⏱ ${esc(hdf.join(', '))}: alanda kaldıkça her tur başında ${esc(m[1])} ${esc(m[2] || '')}${A.yet ? ` (${YETENEK_KISA[A.yet]} kurtarırsa yarı)` : ''}; konsantrasyon bitince kalkar. Alandan çıkan olursa DM listeden siler.</small>`; ozPanel(); }
    } catch (e) { console.warn(e); }
    return r;
  };
}
/* DM: oyuncudan gelen süreli hasar */
function tpDmDotVer(b, m) {
  const kaynak = esDmKarakter(b.esId); if (!kaynak) return;
  const zar = String(m.zar || '').slice(0, 20); if (!/^\d{1,2}d\d{1,3}([+-]\d{1,3})?$/.test(zar) || !ifadeAt(zar)) return;
  const yet = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'].includes(m.yet) ? m.yet : '';
  const ad = String(m.ad || 'Süreli hasar').slice(0, 40);
  dm.ini.dotlar = dm.ini.dotlar || []; const eklenen = [];
  (Array.isArray(m.hedef) ? m.hedef : []).slice(0, 20).forEach(a => {
    const h = hedefAdla(String(a)); if (!h) return;
    const hedef = h.k ? 'k:' + h.k.id : 'm:' + h.ad;
    dm.ini.dotlar = dm.ini.dotlar.filter(d => !(d.ad === ad && d.hedef === hedef));
    dm.ini.dotlar.push({ hedef, hedefAd: h.ad, ad, zar, tur: String(m.tur || '').slice(0, 20), zaman: m.zaman === 'son' ? 'son' : 'bas', kalan: Math.max(0, Math.min(100, parseInt(m.kalan) || 0)), yet, kz: yet ? Math.max(1, Math.min(40, parseInt(m.kz) || 10)) : 0, mod: m.mod === 'yari' ? 'yari' : '', kons: m.kons ? { esId: b.esId, buyu: String(m.kons).slice(0, 40) } : null, bitir: String(m.bitir || '').slice(0, 80), durum: DURUMLAR.includes(m.durum) ? m.durum : '', durumBitir: !!m.durumBitir, once: !!m.once });
    eklenen.push(h.ad);
  });
  if (eklenen.length) kayitEkle({ kim: kaynak.ch.ad || 'Oyuncu', ne: `⏱ ${ad} → ${eklenen.join(', ')}: ${zar} ${m.tur || ''}`, detay: `${m.zaman === 'son' ? 'tur sonunda' : 'tur başında'}${yet ? ` · KZ ${m.kz} ${YETENEK_KISA[yet]} ${m.mod === 'yari' ? 'kurtarırsa yarı' : 'kurtarırsa biter'}` : ''}${m.kons ? ' · konsantrasyon sürdükçe' : ''}${m.bitir ? ' · ' + String(m.bitir).slice(0, 80) : ''}`, toplam: '⏱', oyuncu: true });
}

/* ======================= Ağır Zırh Ustası (DM tarafında otomatik) ======================= */
function tpHzuAzalt(ie, h, mk, tip) {
  if (!h || !h.k || !(mk > 0)) return null;
  const s = hesaplaK(h.k); if (!tpHunerVar(s, 'heavy armor master') || !s.zirh || s.zirh.tur !== 'heavy') return null;
  if (!TP_FIZ.test(String(tip || ''))) return null;
  if (s.k24) return { mk: Math.max(0, mk - s.pb), not: ` · 🛡 Ağır Zırh Ustası −${s.pb}` };
  const y = ie && ie.yad && typeof yaratikBul === 'function' ? yaratikBul(ie.yad) : null;
  if (y && (y.ozellikler || []).some(o => /Büyülü Silah|Magic Weapon/i.test(o[0]))) return null;
  return { mk: Math.max(0, mk - 3), not: ` · 🛡 Ağır Zırh Ustası −3` };
}

/* ======================= hünerlerden fırsat saldırıları (DM) ======================= */
function tpJetonlar() { return (typeof ES !== 'undefined' && ES.harita && Array.isArray(ES.harita.jetonlar)) ? ES.harita.jetonlar : []; }
function tpJetonHuner(z, anahtar) {
  if (!z || !z.oyuncu || z.dustu || (z.durumlar || []).some(d => /Etkisiz|Felçli|Sersemlemiş|Bilinçsiz/.test(d))) return null;
  const h = hedefAdla(z.ad); if (!h || !h.k) return null;
  const s = hesaplaK(h.k); if (!tpHunerVar(s, anahtar)) return null;
  return { h, s, b: tpBaglanti(h.k) };
}
function tpHunerFirsat(z, kim, neden, kayit) {
  const H = tpJetonHuner(z, kayit.anahtar); if (!H) return false;
  if (H.b) esGonder(H.b.conn, { t: 'tpFirsat', id: tpId(), kim, neden });
  kayitEkle({ kim: z.ad, ne: `⚡ ${kayit.ad}: fırsat saldırısı → ${kim}`, detay: H.b ? 'oyuncuya soruldu' : 'oyuncu isterse yakın dövüş saldırısı yapar', toplam: '⚡' });
  ES.cizBekle = true; return true;
}
/* Nöbetçi: yanındaki canavar başka birine saldırınca */
function tpNobetciKontrol(saldiranAd, hedefAd) {
  const J = tpJetonlar(); const j = J.find(z => z.ad === saldiranAd && !z.oyuncu); if (!j) return;
  J.filter(z => z.ad !== hedefAd && z.ad !== saldiranAd && tpYakin(j, z)).forEach(z => tpHunerFirsat(z, saldiranAd, `${saldiranAd} yanındayken ${hedefAd} hedefine saldırdı (Nöbetçi)`, { anahtar: 'sentinel', ad: '🛡 Nöbetçi' }));
}
/* Büyücü Avcısı: yanındaki canavar büyü yapınca */
if (typeof tpDmBuyu === 'function') {
  const _tdbM = tpDmBuyu;
  tpDmBuyu = function () {
    const x = dm.ini.liste[dm.ini.sira]; const n0 = dm.kayit[0];
    const r = _tdbM.apply(this, arguments);
    try {
      if (x && !x.kid && dm.kayit[0] !== n0) { const J = tpJetonlar(); const j = J.find(z => z.ad === x.ad && !z.oyuncu); if (j) J.filter(z => tpYakin(j, z)).forEach(z => tpHunerFirsat(z, x.ad, `${x.ad} yanında büyü yaptı (Büyücü Avcısı)`, { anahtar: 'mage slayer', ad: '🧙 Büyücü Avcısı' })); }
    } catch (e) { console.warn(e); }
    return r;
  };
}
/* Kargı Ustası: canavar erişimine girince (glaive/halberd 10 ft, diğerleri 5 ft) */
function tpMesafeKare(a, b) {
  const ab = a.boy || 1, bb = b.boy || 1;
  return Math.max(Math.max(0, a.x - (b.x + bb - 1), b.x - (a.x + ab - 1)), Math.max(0, a.y - (b.y + bb - 1), b.y - (a.y + ab - 1)));
}
function tpKargiKontrol(z, once, j) {
  const H = tpJetonHuner(z, 'polearm master'); if (!H) return false;
  const sa = (H.s.saldirilar || []).find(a => ['Glaive', 'Halberd', 'Quarterstaff', 'Spear', 'Pike'].includes(a.en)); if (!sa) return false;
  const erisim = ['Glaive', 'Halberd', 'Pike'].includes(sa.en) ? 2 : 1;
  if (!(tpMesafeKare(once, z) > erisim && tpMesafeKare(j, z) <= erisim)) return false;
  return tpHunerFirsat(z, j.ad, `${j.ad} erişimine girdi (Kargı Ustası)`, { anahtar: 'polearm master', ad: '🔱 Kargı Ustası' });
}

/* ======================= oyuncu: Nöbetçi isabeti, bonus saldırılar, Çift Silahlı, Talih ======================= */
if (typeof ozIsabetIsle === 'function') {
  const _oiiN = ozIsabetIsle;
  ozIsabetIsle = function (gid, sonuclar) {
    const r = _oiiN.apply(this, arguments);
    try {
      const g = OZ.gecmis.find(x => x.gid === gid && x.nobetci && !x.nobetciTamam);
      if (g && (sonuclar || []).some(s => s.vurdu)) { g.nobetciTamam = true; const ad = (sonuclar.find(s => s.vurdu) || {}).ad || ''; ozEkle({ ad: `🛡 Nöbetçi: ${ad} hızı 0`, toplam: '✓', detay: esc(`Fırsat saldırısı isabet etti: ${ad} bu turun geri kalanında hareket edemez`) }); }
    } catch (e) { console.warn(e); }
    return r;
  };
}
if (typeof ozAt === 'function') {
  const _ozAtB = ozAt;
  ozAt = function (el) {
    const ds = el && el.dataset; const c = tpBaglam();
    if (c && ds && ds.rTur === 'saldiri' && /\(bonus\)/.test(ds.rAd || '') && typeof dm === 'undefined') {
      const E = ekoAl(c);
      const bAd = (/(ikinci el|sap ucu) \(bonus\)/.exec(ds.rAd) || [])[1] || 'bonus';
      if (bAd !== 'bonus' && ekoZorunlu() && ekoSiram(c) && !(E.e > 0) && !confirm(`Bonus eylemle ${bAd} saldırısı, Saldırı eylemini kullandıktan sonra yapılır. Yine de yapılsın mı?`)) return;
      if ((E.b || 0) >= 1 && !confirm(`Bu turun bonus eylemini zaten kullandın. Yine de ${bAd} saldırısı yapılsın mı?`)) return;
      E.b = (E.b || 0) + 1; E.serbest = (E.serbest || 0) + 1; E.son = bAd === 'sap ucu' ? 'Kargı Ustası: sap ucu' : `${bAd[0].toUpperCase()}${bAd.slice(1)} saldırısı`;
    }
    const once = OZ.gecmis[0];
    const r = _ozAtB.apply(this, arguments);
    if (OZ._nobetciBekle && OZ.gecmis[0] && OZ.gecmis[0] !== once) { OZ.gecmis[0].nobetci = true; }
    return r;
  };
}
/* fırsat kartından saldırı: Nöbetçi varsa işaretle */
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-tp-sec="firsat"]'); if (!b) return;
  const c = tpBaglam(); if (!c) return;
  OZ._nobetciBekle = tpHunerVar(hesapla(c.ch), 'sentinel'); setTimeout(() => { OZ._nobetciBekle = false; }, 0);
}, true);
{ const _hekB = hunerEkHTML; hunerEkHTML = function (c, s, d) {
  let h = _hekB.apply(this, arguments);
  const E = ekoAl(c);
  if (tpHunerVar(s, 'great weapon master') && (s.k24 || (s.saldirilar || []).some(a => a.guc === 'bsu'))) h += d('sc:bsuBonus', '💪 BSU bonus saldırısı', 'Yakın silahla kritik vurduğunda ya da bir yaratığı 0 CP\'ye düşürdüğünde: bonus eylemle bir yakın silah saldırısı daha (bonus eylemi harcar, bir saldırı hakkı ekler)', false, (E.b || 0) < 1);
  if (tpHunerVar(s, 'dual wielder') && !s.k24) h += d('sc:ciftSilah', c.ch.ciftSilah === false ? '⚔⚔ Çift Silahlı: kapalı' : '⚔⚔ Çift Silahlı: açık (+1 ZS)', 'İki elde birer yakın silah tutarken ZS +1. Tek silah tutuyorsan kapat.', false, c.ch.ciftSilah !== false);
  return h;
}; }
{ const _scyB = scYap; scYap = function (c, s, id) {
  if (id === 'bsuBonus') {
    const E = ekoAl(c); if ((E.b || 0) >= 1 && !confirm('Bu turun bonus eylemini zaten kullandın. Yine de eklensin mi?')) return;
    E.b = (E.b || 0) + 1; E.serbest = (E.serbest || 0) + 1; E.son = 'BSU bonus saldırısı'; ekoKaydet(c);
    return ykBitir(c, { ad: '💪 Büyük Silah Ustası: bonus saldırı', toplam: '+1', detay: esc('Bonus eylem harcandı: bir yakın silah saldırısı daha yapabilirsin') });
  }
  if (id === 'ciftSilah') { c.ch.ciftSilah = c.ch.ciftSilah === false; c.kaydet(); c.yenile(); ozPanel(); return; }
  return _scyB.apply(this, arguments);
}; }
/* Talihin Akışı: avantaj yalnız sıradaki d20 için */
{ const _ykTikT = ykTik; ykTik = function (v) { const m0 = OZ.mod; const r = _ykTikT.apply(this, arguments); if (v === 'kullan:talih' && OZ.mod === 'avantaj' && m0 !== 'avantaj') OZ.talihBekle = true; return r; }; }
if (typeof ozD20 === 'function') {
  const _ozD20T = ozD20;
  ozD20 = function () {
    const r = _ozD20T.apply(this, arguments);
    if (OZ.talihBekle && OZ.mod === 'avantaj' && typeof dm === 'undefined') { OZ.talihBekle = false; OZ.mod = 'normal'; setTimeout(() => { if (typeof ozPanel === 'function') ozPanel(); }, 0); }
    return r;
  };
}

/* ======================= kalıcı alanlar: haritada görünen büyü alanları ======================= */
const ALAN_TUR_GORUNUM = [[/ateş/, '🔥', 'rgba(255,90,0,.38)'], [/soğuk/, '❄', 'rgba(130,210,255,.42)'], [/asit/, '🧪', 'rgba(120,200,40,.38)'], [/zehir/, '☠', 'rgba(80,180,60,.38)'], [/ışıma|ışıltı|parlak/, '✨', 'rgba(255,230,120,.4)'], [/nekrotik/, '💀', 'rgba(90,40,120,.38)'], [/yıldırım/, '⚡', 'rgba(120,160,255,.4)'], [/gök gürültüsü/, '💥', 'rgba(160,160,255,.35)'], [/güç/, '🔮', 'rgba(200,120,255,.35)'], [/psişik/, '🧠', 'rgba(255,120,200,.35)'], [/kesme|delme|ezme/, '🗡', 'rgba(150,150,150,.4)']];
const ALAN_AD_GORUNUM = { 'Grease': ['🛢', 'rgba(150,110,20,.42)'], 'Web': ['🕸', 'rgba(255,255,255,.55)'], 'Fog Cloud': ['🌫', 'rgba(210,210,210,.6)'], 'Darkness': ['🌑', 'rgba(0,0,0,.55)'], 'Stinking Cloud': ['☠', 'rgba(140,170,40,.42)'], 'Cloudkill': ['☠', 'rgba(110,170,40,.45)'], 'Entangle': ['🌿', 'rgba(60,140,40,.4)'], 'Sleet Storm': ['🧊', 'rgba(150,200,255,.45)'], 'Silence': ['🔇', 'rgba(120,120,160,.35)'], 'Spike Growth': ['🌵', 'rgba(110,140,50,.4)'], 'Hunger of Hadar': ['🌑', 'rgba(20,0,40,.6)'], 'Moonbeam': ['🌙', 'rgba(220,230,255,.45)'], 'Spirit Guardians': ['👼', 'rgba(255,230,140,.3)'], 'Cloud of Daggers': ['🗡', 'rgba(190,190,200,.45)'], "Evard's Black Tentacles": ['🐙', 'rgba(40,20,60,.45)'], 'Insect Plague': ['🦗', 'rgba(120,110,40,.42)'], 'Incendiary Cloud': ['🔥', 'rgba(255,110,30,.45)'], 'Faerie Fire': ['✨', 'rgba(200,140,255,.3)'], 'Hypnotic Pattern': ['🌀', 'rgba(255,140,220,.3)'], 'Wall of Fire': ['🔥', 'rgba(255,90,0,.45)'] };
/* sürekli hasar veren alanlar: tur başı/sonu, kurtarma, başarıda yarı (yari) ya da hiç (yok) */
const ALAN_HASAR = { 'Spirit Guardians': { zaman: 'bas', yet: 'WIS', mod: 'yari', secici: true }, 'Moonbeam': { zaman: 'bas', yet: 'CON', mod: 'yari' }, 'Cloud of Daggers': { zaman: 'bas', yet: '' }, 'Cloudkill': { zaman: 'bas', yet: 'CON', mod: 'yari' }, 'Incendiary Cloud': { zaman: 'son', yet: 'DEX', mod: 'yari' }, 'Insect Plague': { zaman: 'son', yet: 'CON', mod: 'yari' }, 'Hunger of Hadar': { zaman: 'bas', yet: '', ek: { zar: '2d6', tur: 'asit', zaman: 'son', yet: 'DEX', mod: 'yok' } }, "Evard's Black Tentacles": { zaman: 'bas', yet: 'DEX', mod: 'yok', zar: '3d6 ezme' } };
function ALAN_KALICI_MI(ad) { const sure = String(((typeof BUYU_DETAY !== 'undefined' && BUYU_DETAY[ad]) || [])[3] || ''); return !/Anında/i.test(sure) && !!sure; }
/* oyuncu/DM: alanın DM'e gidecek tanımı */
function alanTanim(ad, sv, kz, r) {
  const bb = (typeof BUYU_BUL !== 'undefined' && BUYU_BUL[ad]) || {}; const kalici = ALAN_KALICI_MI(ad);
  const etk = typeof ozBuyuEtki === 'function' ? ozBuyuEtki(ad, sv) : {}; const A = ALAN_HASAR[ad]; let hasar = null;
  if (A) { const zs = A.zar || String(etk.zar || '').split('&')[0].trim(); const m = /^(\d+d\d+(?:[+-]\d+)?)\s*(.*)$/.exec(zs); if (m) hasar = { zar: m[1], tur: m[2] || '', zaman: A.zaman, yet: A.yet, kz: A.yet ? kz : 0, mod: A.mod || '', secici: !!A.secici }; }
  return { ad, hucreler: r.hucreler, takip: r.takip || null, ft: r.ft || 0, hasar, hasar2: A && A.ek ? Object.assign({ kz }, A.ek) : null, kons: !!bb.kons, sure: kalici ? (sureTurSay(ad) || 10) : 0, anlik: !kalici, turYazi: String(etk.zar || '') };
}
function alanListe() { const H = hrDm(); H.alanlar = Array.isArray(H.alanlar) ? H.alanlar : []; return H.alanlar; }
function alanEkle(v, sahip, sahipEsId) {
  const ad = String(v.ad || 'Alan').slice(0, 40);
  const G = ALAN_AD_GORUNUM[ad] || (ALAN_TUR_GORUNUM.find(g => g[0].test(String(v.turYazi || (v.hasar && v.hasar.tur) || ''))) || [null, '✨', 'rgba(180,120,255,.3)']).slice(1);
  const hucreler = (Array.isArray(v.hucreler) ? v.hucreler : []).slice(0, 3000).map(c => [Math.round(+c[0]), Math.round(+c[1])]).filter(c => Number.isFinite(c[0]) && Number.isFinite(c[1]) && c[0] >= 0 && c[1] >= 0 && c[0] < 500 && c[1] < 500);
  if (!hucreler.length && !v.takip) return null;
  const temiz = H => { if (!(H && /^\d{1,2}d\d{1,3}([+-]\d{1,3})?$/.test(String(H.zar || '')))) return null; const yet = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'].includes(H.yet) ? H.yet : ''; return { zar: H.zar, tur: String(H.tur || '').slice(0, 20), zaman: H.zaman === 'son' ? 'son' : 'bas', yet, kz: yet ? Math.max(1, Math.min(40, parseInt(H.kz) || 13)) : 0, mod: H.mod === 'yari' ? 'yari' : H.mod === 'yok' ? 'yok' : '', secici: !!H.secici }; };
  const hasar = temiz(v.hasar), hasar2 = temiz(v.hasar2);
  const L = alanListe();
  for (let i = L.length - 1; i >= 0; i--) if (L[i].ad === ad && L[i].sahip === sahip) L.splice(i, 1); // aynı büyü yeniden yapılınca eskisi kalkar
  const anlik = !!v.anlik;
  const z = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ad, ikon: G[0], renk: G[1], hucreler, takip: v.takip ? String(v.takip).slice(0, 60) : null, ft: Math.max(0, Math.min(120, +v.ft || 0)), sahip: sahip || '', sahipEsId: sahipEsId || null, kons: v.kons ? ad : '', kalanTur: anlik ? 0 : Math.max(1, Math.min(6000, parseInt(v.sure) || 10)), anlik, hasar, hasar2, tetik: {}, t: Date.now() };
  z.not = `${sahip || ''}${anlik ? ' · tur sonunda silinir' : z.kons ? ' · konsantrasyon sürdükçe' : ` · ${z.kalanTur} tur`}${hasar ? ` · ${hasar.zaman === 'bas' ? 'tur başında' : 'tur sonunda'} / girince ${hasar.zar} ${hasar.tur}${hasar.yet ? ` (KZ ${hasar.kz} ${YETENEK_KISA[hasar.yet]})` : ''}` : ''}`;
  L.push(z); while (L.length > 30) L.shift();
  if (anlik && !(dm.ini.liste || []).length) setTimeout(() => { alanSil(z.id, true); }, 10000);
  kayitEkle({ kim: sahip || 'Alan', ne: `${z.ikon} ${ad}: alan haritada`, detay: z.not, toplam: z.ikon, oyuncu: !!sahipEsId });
  if (typeof dmKaydet === 'function') dmKaydet(); if (typeof hrDmYenile === 'function') hrDmYenile(); if (typeof ES !== 'undefined') ES.cizBekle = true;
  return z;
}
function alanSil(id, sessiz) { const H = hrDm(); const z = (H.alanlar || []).find(a => a.id === id); H.alanlar = (H.alanlar || []).filter(a => a.id !== id); if (z && !sessiz) kayitEkle({ kim: z.sahip || 'Alan', ne: `${z.ikon} ${z.ad} alanı kaldırıldı`, detay: '', toplam: '✕' }); dmKaydet(); hrDmYenile(); if (typeof ES !== 'undefined') ES.cizBekle = true; if (typeof ciz === 'function' && !sessiz) ciz(); }
function alanHucre(z, J) {
  if (!z.takip) return z.hucreler || [];
  const j = (J || []).find(t => t.ad === z.takip); if (!j) return z.hucreler || [];
  const b = j.boy || 1, cx = j.x + b / 2, cy = j.y + b / 2, R = z.ft / 5 + b / 2; const L = [];
  for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.ceil(cx + R); x++) for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.ceil(cy + R); y++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= R + 0.01) L.push([x, y]);
  return L;
}
function alanGorunum(J) { if (typeof dm === 'undefined') return []; return alanListe().map(z => ({ ad: z.ad, ikon: z.ikon, renk: z.renk, not: z.not, hucreler: alanHucre(z, J) })); }
function alanIcinde(z, j, J) {
  if (!j || (z.takip && j.ad === z.takip)) return false;
  const S = new Set(alanHucre(z, J).map(c => c[0] + ',' + c[1])); const b = j.boy || 1;
  for (let a = 0; a < b; a++) for (let c = 0; c < b; c++) if (S.has((j.x + a) + ',' + (j.y + c))) return true;
  return false;
}
/* alan hasarı: yaratık başına turda bir kez (tur başı / sonu ya da alana girince) */
function alanTetik(z, ad, neden, H2) {
  const H = H2 || z.hasar; if (!H) return;
  const key = `${dm.ini.tur}:${dm.ini.sira}${H2 ? ':2' : ''}`; z.tetik = z.tetik || {}; if (z.tetik[ad] === key) return;
  const h = hedefAdla(ad); if (!h) return;
  if (H.secici && !!h.k === !!z.sahipEsId) return; // Spirit Guardians: büyücünün tarafını etkilemez
  z.tetik[ad] = key;
  let carp = 1;
  if (H.yet) {
    let r;
    if (h.x) r = canavarKurtarma(h.x, H.yet, H.kz, true);
    else r = krDmKurtarma(h.k, H.yet, H.kz, { buyu: true, tip: H.tur });
    kayitEkle({ kim: h.ad, ne: `${z.ikon} ${z.ad}: ${YETENEK_KISA[H.yet]} kurtarması ${r.basari ? 'başarılı' : 'başarısız'}${r.basari ? (H.mod === 'yari' && !dsHalka(h) ? ' → yarı hasar' : H.zar ? ' → hasar yok' : '') : ''}`, detay: `${r.detay}${r.oto ? '' : ' = ' + r.toplam} (KZ ${H.kz}) · ${neden}`, toplam: r.basari ? '✓' : '✗', oyuncu: true });
    if (r.basari) carp = H.mod === 'yari' && !dsHalka(h) ? 0.5 : 0;
    if (H.mod === 'yari' && s1Kac(h, H.yet)) { if (carp === 0.5) kayitEkle({ kim: h.ad, ne: `${z.ad}: Kaçınma → hasar yok`, detay: '', toplam: '🤸', oyuncu: true }); carp = r.basari ? 0 : 0.5; }
  }
  if (!H.zar) { if (carp) b1AlanDurum(z, h, H, neden); return; } // Web, Grease… (kural_buyu1.js)
  if (!carp) return;
  const zr = ifadeAt(H.zar); const mk0 = Math.floor(Math.max(0, zr ? zr.toplam : 0) * carp); const dv = hasarVer(h, mk0, { parca: [[mk0, H.tur]], buyu: true }); const mk = dv.mk, kalan = dv.kalan;
  kayitEkle({ kim: h.ad, ne: `${z.ikon} ${z.ad}: ${mk} ${H.tur} hasarı (${neden})`, detay: `${zr ? zr.detay : ''}${carp < 1 ? ' · yarısı' : ''}${dv.not} · kalan CP ${kalan ?? '?'}`, toplam: mk, oyuncu: true });
}
function alanTetikle(zaman, ie) {
  if (!ie || typeof hrDmJetonlar !== 'function') return; const J = hrDmJetonlar(); const j = J.find(t => t.ad === ie.ad); if (!j) return;
  alanListe().forEach(z => { if (z.hasar && z.hasar.zaman === zaman && alanIcinde(z, j, J)) alanTetik(z, ie.ad, zaman === 'bas' ? 'tur başı' : 'tur sonu'); if (z.hasar2 && z.hasar2.zaman === zaman && alanIcinde(z, j, J)) alanTetik(z, ie.ad, zaman === 'bas' ? 'tur başı' : 'tur sonu', z.hasar2); });
}
function alanTurSonu(ie) {
  alanTetikle('son', ie);
  const L = alanListe(); const sil = L.filter(z => z.anlik);
  if (sil.length) { hrDm().alanlar = L.filter(z => !z.anlik); dmKaydet(); hrDmYenile(); }
}
function alanTurBasi(ie) {
  if (!ie) return;
  const L = alanListe(); const biten = [];
  L.forEach(z => { if (!z.anlik && z.sahip === ie.ad && z.kalanTur > 0) { z.kalanTur--; if (z.kalanTur <= 0) biten.push(z); } });
  if (biten.length) { hrDm().alanlar = L.filter(z => !biten.includes(z)); biten.forEach(z => kayitEkle({ kim: z.sahip, ne: `⏱ ${z.ad} sona erdi`, detay: 'süresi doldu, alan haritadan kalktı', toplam: '⏱', oyuncu: true })); }
  alanKonsKontrol();
  alanTetikle('bas', ie);
  dmKaydet(); hrDmYenile();
}
/* konsantrasyon bitince alan kalkar */
function alanKonsKontrol() {
  if (typeof dm === 'undefined') return false;
  const L = alanListe(); const biten = L.filter(z => {
    if (!z.kons) return false;
    if (z.sahipEsId) { const k = esDmKarakter(z.sahipEsId); if (!k) return false; if (((k.ch.oyun || {}).kons || '') === z.kons) { z.goruldu = true; return false; } return z.goruldu || Date.now() - (z.t || 0) > 8000; }
    const ie = (dm.ini.liste || []).find(x => x.ad === z.sahip && !x.kid); return !!ie && ie.kons !== z.kons;
  });
  if (!biten.length) return false;
  hrDm().alanlar = L.filter(z => !biten.includes(z));
  biten.forEach(z => kayitEkle({ kim: z.sahip, ne: `${z.ikon} ${z.ad} sona erdi`, detay: 'konsantrasyon bitti, alan haritadan kalktı', toplam: '⏱', oyuncu: true }));
  dmKaydet(); hrDmYenile(); return true;
}
if (typeof tpEtkiKonsKontrol === 'function') { const _tekA = tpEtkiKonsKontrol; tpEtkiKonsKontrol = function () { const r = _tekA.apply(this, arguments); return alanKonsKontrol() || r; }; }
/* jeton alana girince */
if (typeof tpFirsatKontrol === 'function') {
  const _tfkA = tpFirsatKontrol;
  tpFirsatKontrol = function (J, ad, eski) {
    const r = _tfkA.apply(this, arguments);
    try {
      if (typeof dm !== 'undefined' && eski) {
        const j = J.find(z => z.ad === ad); const once = j && Object.assign({}, j, { x: eski[0], y: eski[1] });
        if (j) alanListe().forEach(z => { if (z.hasar && (ALAN_HASAR[z.ad] || {}).girme !== false && alanIcinde(z, j, J) && !alanIcinde(z, once, J)) alanTetik(z, ad, 'alana girdi'); });
        hrDmYenile(); if (typeof kayitCiz === 'function') kayitCiz();
      }
    } catch (e) { console.warn(e); }
    return r;
  };
}
/* DM: oyuncudan gelen alan */
function tpDmAlanVer(b, m) {
  const k = esDmKarakter(b.esId); if (!k || typeof BUYU_BUL === 'undefined' || !BUYU_BUL[m.ad]) return;
  const v = Object.assign({}, m); if (v.hasar) v.hasar = Object.assign({}, v.hasar, { kz: Math.min(+v.hasar.kz || 13, (hesaplaK(k).buyuDC || 30)) });
  if (v.takip && v.takip !== k.ch.ad) v.takip = k.ch.ad;
  alanEkle(v, k.ch.ad, b.esId);
}
/* DM haritası ve süreli hasar panelinde alan listesi */
function alanListeHTML() {
  const L = typeof dm !== 'undefined' ? alanListe() : []; if (!L.length) return '';
  return `<div class="sp-satir"><b>Haritadaki alanlar:</b> ${L.map(z => `<span class="sp-sure">${z.ikon} <b>${esc(z.ad)}</b> <small>${esc(z.not || '')}</small> <button class="sp-sil" data-alan-sil="${esc(z.id)}" title="Alanı kaldır">✕</button></span>`).join('')}</div>`;
}
if (typeof dotPanelHTML === 'function') { const _dphA = dotPanelHTML; dotPanelHTML = function () { return _dphA.apply(this, arguments) + alanListeHTML(); }; }
if (typeof haritaDmHTML === 'function') { const _hdhA = haritaDmHTML; haritaDmHTML = function () { const h = _hdhA.apply(this, arguments); const i = h.lastIndexOf('</aside>'); return i < 0 ? h + alanListeHTML() : h.slice(0, i) + alanListeHTML() + h.slice(i); }; }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-alan-sil]'); if (!b || typeof dm === 'undefined') return; alanSil(b.dataset.alanSil); });

/* oyuncu: büyü yapılınca alanı DM'e gönder (dışarıdaki sarmalayıcı: alanSor'dan sonra) */
if (typeof ozBuyuYap === 'function' && typeof dm === 'undefined') {
  const _obyA = ozBuyuYap;
  ozBuyuYap = function (ad, yol, sv) {
    const g0 = OZ.gecmis[0];
    const r = _obyA.apply(this, arguments);
    try {
      const A = OZ._alanSon; const g = OZ.gecmis[0];
      if (A && A.ad === ad && g && g !== g0 && String(g.ad || '').includes(ad) && typeof ES !== 'undefined' && ES.conn) {
        OZ._alanSon = null; const c = tpBaglam(); const bb = BUYU_BUL[ad] || {};
        const svE = yol === 'ritual' || yol === 'serbest' ? (bb.seviye || 0) : +sv;
        const v = alanTanim(ad, svE, (c && hesapla(c.ch).buyuDC) || 13, A);
        esGonder(ES.conn, Object.assign({ t: 'alanVer' }, v));
        g.detay = (g.detay || '') + `<br><small>🗺 Alan haritada gösteriliyor${v.anlik ? ' (tur sonunda silinir)' : v.kons ? ' (konsantrasyon bitince kalkar)' : ` (${v.sure} tur)`}${v.hasar ? `; ${v.hasar.zaman === 'son' ? 'içinde turunu bitiren' : 'içinde turuna başlayan'}${(ALAN_HASAR[ad] || {}).girme === false ? '' : ' ya da alana giren'} ${v.hasar.zar} ${v.hasar.tur} alır` : ''}</small>`; ozPanel();
      }
    } catch (e) { console.warn(e); }
    return r;
  };
}
/* alan haritaya gittiyse aynı büyü için hedef başına süreli hasar gönderme */
{ const _tdgA = tpDotGonder; tpDotGonder = function (hedefler, v) { if (v && v.kons && OZ._alanSon && OZ._alanSon.ad === v.kons && ALAN_HASAR[v.kons]) return 0; return _tdgA.apply(this, arguments); }; }

/* DM: canavarın alan büyüsü + konsantrasyonu */
if (typeof tpDmBuyu === 'function') {
  const _tdbA = tpDmBuyu;
  tpDmBuyu = function () {
    const x = dm.ini.liste[dm.ini.sira]; const B = Object.assign({}, dm.ini.spB || {}); const ad = String(B.ad || '').trim(); const n0 = dm.kayit[0]; // kayıt 80 satırda kesilir, uzunluğu ölçü olmaz
    const r = _tdbA.apply(this, arguments);
    try {
      if (dm.kayit[0] !== n0 && BUYU_BUL[ad]) {
        const bb = BUYU_BUL[ad];
        if (bb.kons && x && !x.kid && !(ad === 'Bestow Curse' && +B.sv >= 5)) { if (x.kons && x.kons !== ad) kayitEkle({ kim: x.ad, ne: `${x.kons} konsantrasyonu bitti`, detay: 'yeni konsantrasyon büyüsü', toplam: '⏱' }); x.kons = ad; }
        if (B.alanAd === ad && B.alanHucre) {
          const sv = Math.max(bb.seviye, +B.sv || bb.seviye);
          alanEkle(alanTanim(ad, sv, +B.kz || 13, B.alanHucre), x ? x.ad : 'DM', x && x.kid ? ((kBul(x.kid) || {}).ch || {}).esId : null);
          dm.ini.spB.alanHucre = null;
        }
      }
    } catch (e) { console.warn(e); }
    return r;
  };
}
/* canavar hasar alınca konsantrasyon kurtarması (Büyücü Avcısı: dezavantaj) */
if (typeof hedefHasar === 'function' && typeof dm !== 'undefined') {
  const _hhA = hedefHasar;
  hedefHasar = function (h, miktar) {
    const r = _hhA.apply(this, arguments);
    try {
      if (h && h.x && h.x.kons && miktar > 0) {
        const kz = Math.max(10, Math.floor(miktar / 2));
        if (h.x.hp === 0) { kayitEkle({ kim: h.x.ad, ne: `${h.x.kons} konsantrasyonu bitti`, detay: 'düştü', toplam: '⏱' }); h.x.kons = ''; }
        else {
          const sira = dm.ini.liste[dm.ini.sira]; const vk = sira && sira.kid && kBul(sira.kid);
          const ms = vk && tpHunerVar(hesaplaK(vk), 'mage slayer');
          let k1 = canavarKurtarma(h.x, 'CON', kz, false);
          if (ms) { const k2 = canavarKurtarma(h.x, 'CON', kz, false); if (k2.toplam < k1.toplam) k1 = k2; }
          kayitEkle({ kim: h.x.ad, ne: `Konsantrasyon kurtarması (${h.x.kons})${ms ? ' · 🧙 Büyücü Avcısı: dezavantaj' : ''}`, detay: `${k1.detay}${k1.oto ? '' : ' = ' + k1.toplam} (KZ ${kz}) → ${k1.basari ? 'korundu' : 'bozuldu'}`, toplam: k1.basari ? '✓' : '✗' });
          if (!k1.basari) h.x.kons = '';
        }
        if (!h.x.kons) alanKonsKontrol();
      }
    } catch (e) { console.warn(e); }
    return r;
  };
}
/* Geri Çekilme: canavar (DM düğmesi) ya da oyuncu (savaş çubuğu / Kurnaz Eylem / Rüzgâr Adımı) */
function tpGeriCekildi(j) {
  if (typeof dm === 'undefined' || !j) return false;
  const ie = (dm.ini.liste || []).find(x => x.ad === j.ad);
  if (ie && !ie.kid) return ie.geriCekil === `${dm.ini.tur}:${dm.ini.sira}`;
  const h = hedefAdla(j.ad); const E = h && h.k && ((h.k.ch.oyun || {}).eko || {});
  return !!(E && E.geri);
}
function tpGeriIsaretle() { const c = tpBaglam(); if (!c) return; const E = ekoAl(c); E.geri = 1; ekoKaydet(c); }
{ const _esG = ekoSifirla; ekoSifirla = function (c) { const r = _esG.apply(this, arguments); if (c) delete ekoAl(c).geri; return r; }; }
if (typeof svEylemTik === 'function') { const _sveG = svEylemTik; svEylemTik = function (id) { const r = _sveG.apply(this, arguments); if (id === 'geri') tpGeriIsaretle(); return r; }; }
{ const _scyG2 = scYap; scYap = function (c, s, id, alt) { const g0 = OZ.gecmis[0], r = _scyG2.apply(this, arguments); if (id === 'kurnaz' && alt === 'geri' && OZ.gecmis[0] !== g0) tpGeriIsaretle(); return r; }; }
/* keşiş: Sabırlı Savunma Kaçınıyor yapar, Geri Çekilme fırsat saldırısını önler, Atılma ek hareket verir */
{ const _ykG = ykTik; ykTik = function (v) {
  const g0 = OZ.gecmis[0], r = _ykG.apply(this, arguments), m = /^ki:ki:(sabirB|sabir|ruzgar)$/.exec(v); if (!m || OZ.gecmis[0] === g0) return r;
  const c = tpBaglam(), s = hesapla(c.ch), o = c.ch.oyun, g = OZ.gecmis[0], ek = t => { g.detay = (g.detay || '') + '<br><small>' + esc(t) + '</small>'; };
  if (m[1] === 'sabir') {
    o.durumlar = [...new Set([...(Array.isArray(o.durumlar) ? o.durumlar : []), 'Kaçınıyor'])]; ek('Kaçınıyor: sıradaki turuna kadar sana saldırılar dezavantajlı');
    if (s.k24 && TP_SV(s, 'monk') >= 10) { const z = ozIfade('2' + o24Dovus(s)); o.gecici = Math.max(parseInt(o.gecici) || 0, z.toplam); ek(`${z.detay}: geçici CP ${o.gecici}`); }
  }
  if (s.k24 || (m[1] === 'ruzgar' && confirm('Rüzgâr Adımı: Geri Çekilme mi? (İptal = Atılma)'))) tpGeriIsaretle();
  else if (m[1] === 'ruzgar') { const h = hareketHizi(c.ch, s), E = ekoAl(c); E.ftEk = (E.ftEk || 0) + h; ek(`Atılma: +${h} ft hareket`); }
  c.kaydet(); c.yenile(); ozPanel(); return r;
}; }

/* ======================= hünerler: Büyü Keskin Nişancısı, Güreşçi, Atlı Savaşçı, Kalkan Ustası, Dayanıklı, BSU kritik ======================= */
if (typeof mzBuyuMenzil === 'function' && typeof dm === 'undefined') {
  const _mbmS = mzBuyuMenzil;
  mzBuyuMenzil = function (ad) {
    const r = _mbmS.apply(this, arguments); if (r == null || r <= 5) return r;
    const c = tpBaglam(); if (!c || !tpHunerVar(hesapla(c.ch), 'spell sniper')) return r;
    return /büyü saldırısı/i.test(String(((typeof BUYU_DETAY !== 'undefined' && BUYU_DETAY[ad]) || [])[4] || '')) ? (SURUM24.k24 ? (r >= 10 ? r + 60 : r) : r * 2) : r;
  };
}
if (typeof ozAt === 'function') {
  const _ozAtH = ozAt;
  ozAt = function (el) {
    const ds = el && el.dataset; const c = tpBaglam(); const m0 = OZ.mod; const notlar = [];
    let s = null;
    if (c && ds && ds.rTur === 'saldiri') {
      s = hesapla(c.ch);
      const hb = OZ.hedefler.length === 1 && OZ.hedefBilgi ? OZ.hedefBilgi().find(x => x.ad === OZ.hedefler[0]) : null;
      const hd = (hb && hb.durumlar) || [];
      let av = false;
      if (tpHunerVar(s, 'grappler') && hd.includes('Yakalanmış')) { av = true; notlar.push('🤼 Güreşçi: yakaladığın hedefe avantaj'); }
      if (tpHunerVar(s, 'mounted combatant') && OZ.binekli && ds.rSald === 'melee') { av = true; notlar.push('🐎 Atlı Savaşçı: binekten küçük, bineksiz hedefe avantaj'); }
      if (av) OZ.mod = OZ.mod === 'dezavantaj' ? 'normal' : 'avantaj';
    }
    const once = OZ.gecmis[0];
    let r;
    try { r = _ozAtH.apply(this, arguments); } finally { OZ.mod = m0; }
    const g = OZ.gecmis[0];
    if (g && g !== once) {
      if (notlar.length) { g.detay = (g.detay || '') + `<br><small>${notlar.join(' · ')}</small>`; ozPanel(); }
      if (s && (ds.rGuc === 'bsu' || (s.k24 && ds.rSald === 'melee')) && tpHunerVar(s, 'great weapon master')) g.bsuSald = true;
    }
    return r;
  };
}
/* BSU: kritik vuruşta bonus saldırı hakkı */
if (typeof ozIsabetIsle === 'function') {
  const _oiiB = ozIsabetIsle;
  ozIsabetIsle = function (gid, sonuclar) {
    const r = _oiiB.apply(this, arguments);
    try { const g = OZ.gecmis.find(x => x.gid === gid && x.bsuSald && !x.bsuTamam); if (g && (sonuclar || []).some(s => s.kritik)) { g.bsuTamam = true; OZ.bsuHak = true; ozEkle({ ad: '💪 Büyük Silah Ustası: kritik!', toplam: '✓', detay: esc('Bonus eylemle bir yakın silah saldırısı daha yapabilirsin: Hünerler\'deki "BSU bonus saldırısı" düğmesine bas') }); } } catch (e) { console.warn(e); }
    return r;
  };
}
/* BSU: DM bir yaratığı 0 CP'ye düşürdüğünü bildirince */
function tpBsuOldurdu(b, ad) {
  const k = dm.karakterler.find(x => x.ch && x.ch.esId === b.esId); if (!k || !tpHunerVar(hesaplaK(k), 'great weapon master')) return;
  esGonder(b.conn, { t: 'tpBilgi', tur: 'bsu', ad: String(ad).slice(0, 40) });
}
if (typeof tpOldurdu === 'function') { const _toB = tpOldurdu; tpOldurdu = function (b, ad, x) { const r = _toB.apply(this, arguments); try { tpBsuOldurdu(b, ad); } catch (e) { console.warn(e); } return r; }; }
{ const _tomB = tpOyMesaj; tpOyMesaj = function (m) {
  if (m && m.t === 'tpBilgi') { if (m.tur === 'bsu') { OZ.bsuHak = true; ozEkle({ ad: `💪 Büyük Silah Ustası: ${String(m.ad || '')} düştü`, toplam: '✓', detay: esc('Yakın silahla bir yaratığı 0 CP\'ye düşürdüysen bonus eylemle bir saldırı daha yapabilirsin: Hünerler\'deki "BSU bonus saldırısı"') }); } return; }
  return _tomB.apply(this, arguments);
}; }
{ const _hekC = hunerEkHTML; hunerEkHTML = function (c, s, d) {
  let h = _hekC.apply(this, arguments);
  if (OZ.bsuHak) h = h.replace('💪 BSU bonus saldırısı', '💪 BSU bonus saldırısı ✨ hak kazandın');
  if (tpHunerVar(s, 'mounted combatant')) h += d('sc:binekli', OZ.binekli ? '🐎 Binekteyim (açık)' : '🐎 Binekteyim', 'Atlı Savaşçı: binekteyken bineğinden küçük, bineksiz hedeflere yakın saldırıda avantaj. Hedefin boyutunu siz kontrol edin.', false, !!OZ.binekli);
  if (tpHunerVar(s, 'shield master') && c.ch.kalkan && !s.k24) h += d('sc:kalkanIt', '🛡 Kalkanla it (bonus)', `Saldırı eyleminden sonra bonus eylem: Atletizm (${isaret(((s.beceri || {}).athletics || {}).bonus || 0)}) ile hedefi 5 ft it ya da yere düşür (hedef Atletizm/Akrobasi ile karşı koyar). Ayrıca sadece seni hedefleyen ÇEV kurtarmalarına +2; yarı hasarlı ÇEV kurtarmasını başarırsan tepkiyle hiç hasar almazsın.`, false);
  if (tpHunerVar(s, 'crossbow expert')) h += d('sc:arbaletBilgi', '🏹 Arbalet Uzmanı', s.k24 ? 'Doldurma kuralı yok; yanındaki düşmana arbaletle dezavantaj yok; hafif silahla saldırınca bonus eylemle el arbaletiyle ek saldırı, hasarına ÇEV eklenir' : 'Doldurma kuralı yok; yanındaki düşmana menzilli saldırıda dezavantaj yok; tek elli silahla saldırınca bonus eylemle el arbaletiyle saldırı (saldırılar listesinde "(bonus)" satırı)', false, true);
  if (tpHunerVar(s, 'spell sniper')) h += d('sc:keskinBuyu', '🎯 Büyü Keskin Nişancısı', s.k24 ? 'Saldırı zarı isteyen büyülerin menzili +60 ft (haritada otomatik); yarım ve dörtte üç siperi yok sayar, 5 ft içinde dezavantaj yok' : 'Saldırı zarı isteyen büyülerin menzili iki katı (haritada otomatik); yarım ve dörtte üç siperi yok sayar', false, true);
  if (tpHunerVar(s, 'grappler')) h += d('sc:guresBilgi', '🤼 Güreşçi', 'Yakaladığın (Yakalanmış) hedefe saldırılarda avantaj: hedef tekse otomatik', false, true);
  return h;
}; }
{ const _scyH2 = scYap; scYap = function (c, s, id) {
  if (id === 'binekli') { OZ.binekli = !OZ.binekli; ozPanel(); return; }
  if (['arbaletBilgi', 'keskinBuyu', 'guresBilgi'].includes(id)) { ozPanel(); return; }
  if (id === 'bsuBonus') OZ.bsuHak = false;
  if (id === 'kalkanIt') {
    const E = ekoAl(c); if ((E.b || 0) >= 1 && !confirm('Bu turun bonus eylemini zaten kullandın. Yine de itilsin mi?')) return;
    E.b = (E.b || 0) + 1; E.son = 'Kalkan Ustası: itme'; ekoKaydet(c);
    const b = ((s.beceri || {}).athletics || {}).bonus || 0; const zm = kontrolModu(c, 'athletics'), d = ozD20(b, zm.mod, 'kontrol');
    const hdf = OZ.hedefler.slice(0, 1);
    return ykBitir(c, { ad: `🛡 Kalkanla itme${hdf.length ? ' → ' + hdf[0] : ''}`, toplam: d.toplam, sinif: d.nat === 20 ? 'nat20' : d.nat === 1 ? 'nat1' : '', detay: esc(`${d.detay}${zm.not} Atletizm · hedef Atletizm ya da Akrobasi ile karşı koyar; kazanırsan 5 ft itilir ya da yere düşer (bonus eylem)`) });
  }
  if (id === 'canZari') {
    const o = c.ch.oyun = c.ch.oyun || {}; const kalan = o.canZari === '' || o.canZari == null ? s.toplamSeviye : +o.canZari;
    if (kalan < 1) { alert('Can zarın kalmadı (uzun dinlenmede yenilenir).'); return; }
    const zarlar = String(s.canZari || '').match(/d(\d+)/g) || ['d8']; const y = Math.max(...zarlar.map(z => +z.slice(1)));
    const at = ozIfade('1d' + y); const con = s.mod.CON; let n = at.toplam + con; let not = '';
    if (tpHunerVar(s, 'durable') && !s.k24 && n < 2 * con) { not = ` · 💪 Dayanıklı: en az ${2 * con}`; n = 2 * con; }
    n = Math.max(0, n);
    const once = o.hp === '' || o.hp == null ? s.hp : +o.hp; o.hp = Math.min(s.hp, once + n); o.canZari = kalan - 1;
    return ykBitir(c, { ad: '🎲 Can zarı harcandı', toplam: '+' + n, detay: esc(`${at.detay} ${isaret(con)} DAY${not} · CP ${once} → ${o.hp} · kalan can zarı ${o.canZari}/${s.toplamSeviye}`) });
  }
  return _scyH2.apply(this, arguments);
}; }
{ const _scpC = scPanelHTML; scPanelHTML = function (c, s, d) {
  const o = c.ch.oyun || {}; const kalan = o.canZari === '' || o.canZari == null ? s.toplamSeviye : +o.canZari;
  return _scpC.apply(this, arguments) + d('sc:canZari', `🎲 Can zarı harca <small>${kalan}/${s.toplamSeviye}</small>`, `Kısa dinlenmede: can zarını at + DAY kadar iyileş${tpHunerVar(s, 'durable') ? (s.k24 ? ' (Dayanıklı: bonus eylemle savaşta da; ölüm kurtarmaları avantajlı)' : ' (Dayanıklı: en az 2×DAY)') : ''}`, kalan < 1);
}; }

/* Büyüyü Biçimlendir: varsayılan kapalı (alandaki herkes hasar alır); açılırsa sen ve müttefiklerin korunur */
{ const _scpH3 = scPanelHTML; scPanelHTML = function (c, s, d) {
  let h = _scpH3.apply(this, arguments);
  if (s.altVar && s.altVar('wizard', 'evocation') && TP_SV(s, 'wizard') >= (s.k24 ? 6 : 2)) h += d('sc:heykel', OZ.heykel ? '🎯 Büyüyü Biçimlendir: AÇIK' : '🎯 Büyüyü Biçimlendir: kapalı', 'Açıkken yıkım (evocation) büyülerinin alanındaki sen ve müttefiklerin (1 + büyü seviyesi kadar kişi) hasar almaz. Kapalıyken alandaki herkes kurtarma atar ve hasar alır.', false, !!OZ.heykel);
  return h;
}; }
{ const _scyH3 = scYap; scYap = function (c, s, id) { if (id === 'heykel') { OZ.heykel = !OZ.heykel; ozPanel(); return; } return _scyH3.apply(this, arguments); }; }

/* ======================= alan büyüsünde oyuncunun kurtarması: sonucu ekranında, yeniden atma seçenekleri ======================= */
/* DM: kurtarmayı attı → oyuncuya bildir */
function tpKurtarBildir(hk, s, ek) {
  const B = ES._kurBaglam || {}; const b = tpBaglanti(hk.k); const id = tpId();
  ES.kurKayit = ES.kurKayit || {};
  ES.kurKayit[id] = { id, key: B.key || '', ad: s.ad, esId: hk.k.ch.esId, yet: s.yet, kz: ek.kz, bonus: ek.bonus, yariBuyu: !!ek.yariBuyu, kac: !!ek.kac, basari: s.basari, toplam: s.toplam, buyu: B.buyu || 'Büyü', kim: B.kim || '', mk: null, hasar: null, satir: null, zaman: Date.now() };
  s.kid = id;
  if (b) esGonder(b.conn, { t: 'tpBilgi', tur: 'kurtarma', id, buyu: B.buyu || '', kim: B.kim || '', yet: s.yet, kz: ek.kz, toplam: s.toplam, nat: ek.d, bonus: ek.bonus, detay: s.detay, basari: s.basari, yari: !!ek.yariBuyu, kac: !!ek.kac, oto: ek.oto || '' });
}
function tpKurtarMk(R, H) { if (R.kac) return R.basari ? 0 : Math.floor(H / 2); return R.basari ? (R.yariBuyu ? Math.floor(H / 2) : 0) : H; }
/* DM: hasar uygulandı → oyuncuya bildir */
function tpKurtarHasar(b, kaynak, ad, mk, x, h) {
  const key = b.esId + ':' + kaynak;
  const R = Object.values(ES.kurKayit || {}).find(r => r.key === key && r.ad === ad && r.mk == null);
  if (R) { R.mk = mk; const tam = tpKurtarMk(R, x.hasar); R.oran = tam ? Math.min(1, mk / tam) : 1; R.hasar = x.hasar; R.satir = x; }
  const bb = tpBaglanti(h.k); if (!bb) return;
  esGonder(bb.conn, { t: 'tpBilgi', tur: 'hasar', id: R ? R.id : '', kim: x.kim, ne: String(x.ne || '').slice(0, 80), mk, kalan: x.kalan ? x.kalan[ad] : null });
}
/* DM: oyuncu kurtarmayı yeniden attı (Şans, Yılmaz, Elmas Ruh, İlham) */
function tpKurtarYeniden(b, m) {
  const R = (ES.kurKayit || {})[m.id]; if (!R || R.esId !== b.esId || !Number.isFinite(+m.toplam)) return;
  const k = esDmKarakter(b.esId); if (!k) return; const h = { k, ad: k.ch.ad };
  const eski = R.basari; R.toplam = +m.toplam; R.basari = R.toplam >= R.kz;
  const kur = (ES.isabetler || {})[R.key]; const s = kur && kur.find(z => z.ad === R.ad);
  if (s) Object.assign(s, { basari: R.kac ? true : R.basari, yari: R.kac ? !R.basari : (R.basari && R.yariBuyu), vurdu: !R.basari, toplam: R.toplam });
  let not = '';
  if (R.mk != null && R.hasar != null) {
    const yeni = Math.floor(tpKurtarMk(R, R.hasar) * (R.oran ?? 1) + 1e-9); const fark = yeni - R.mk;
    if (fark < 0) hedefGeri(h, -fark); else if (fark > 0) hedefHasar(h, fark);
    if (R.satir) { R.satir.uyg = Object.assign(R.satir.uyg || {}, { [R.ad]: yeni }); }
    not = ` · hasar ${R.mk} → ${yeni}`; R.mk = yeni;
  }
  kayitEkle({ kim: R.ad, ne: `${String(m.neden || 'Yeniden atış').slice(0, 40)}: ${tpYet(R.yet)} kurtarması ${R.toplam} (KZ ${R.kz}) → ${R.basari ? 'başarılı' : 'başarısız'}`, detay: String(m.detay || '').slice(0, 120) + not, toplam: R.toplam, oyuncu: true });
  esGonder(b.conn, { t: 'tpBilgi', tur: 'yeniSonuc', id: R.id, basari: R.basari, toplam: R.toplam, mk: R.mk, eski });
  ES.cizBekle = true; if (typeof dmKaydet === 'function') dmKaydet();
}
if (typeof esDmMesaj === 'function') { const _edmK = esDmMesaj; esDmMesaj = function (conn, m) { if (m && m.t === 'kurtarYeniden') { const b = ES.baglantilar.get(conn.peer); if (b && b.esId) tpKurtarYeniden(b, m); return; } return _edmK.apply(this, arguments); }; }

/* oyuncu: bildirimleri zar paneline yaz */
OZ.kurtar = OZ.kurtar || {};
function tpKurtarSecenekler(c, K) {
  if (K.basari || K.kullanildi) return [];
  const s = hesapla(c.ch); const o = c.ch.oyun || {}; const L = [];
  const r = id => (s.kaynaklar || []).find(x => x.id === id);
  if (r('sansli') && ykKalan(c, r('sansli')) > 0) L.push(['sansli', `🍀 Şans puanı (${ykKalan(c, r('sansli'))}): ek d20, iyisini al`]);
  if (r('yilmaz') && ykKalan(c, r('yilmaz')) > 0) L.push(['yilmaz', `💪 Yılmaz (${ykKalan(c, r('yilmaz'))}): yeniden at`]);
  if (TP_SV(s, 'monk') >= 14 && r('ki') && ykKalan(c, r('ki')) > 0) L.push(['elmas', `💎 ${s.k24 ? 'Disiplinli Hayatta Kalan (1 odak)' : 'Elmas Ruh (1 ki)'}: yeniden at`]);
  if (o.ilham) L.push(['ilham', '✨ İlham: avantajla yeniden at']);
  const bi = (o.etkiler || []).find(e => e.tek && e.ad === 'Ozan İlhamı'); if (bi) L.push(['ozan', `🎵 Ozan İlhamı (${bi.zar}) ekle`]);
  return L;
}
function tpKurtarHTML(c, K) {
  const sonuc = K.basari ? (K.kac ? 'Başarılı: Kaçınma sayesinde hasar almayacaksın' : K.yari ? 'Başarılı: hasarın yarısını alacaksın' : 'Başarılı: hasar almayacaksın') : (K.kac ? 'Başarısız oldun: Kaçınma sayesinde yarı hasar alacaksın' : 'Başarısız oldun: hasarın tamamını alacaksın');
  const L = tpKurtarSecenekler(c, K);
  return `${esc(K.detay)} = <b>${K.toplam}</b> vs KZ ${K.kz} → <b class="${K.basari ? 'zp-iska' : 'zp-vurdu'}">${esc(sonuc)}</b>${K.mkYazi ? `<br>${K.mkYazi}` : ''}${L.length ? `<br><small>Kurtarmayı değiştirebilirsin:</small> ${L.map(([a, t]) => `<button type="button" class="zp-at" data-kyr="${esc(K.id)}|${a}">${esc(t)}</button>`).join(' ')}` : ''}`;
}
function tpKurtarYaz(K) { const g = OZ.gecmis.find(x => x.kyr === K.id); const c = tpBaglam(); if (!g || !c) return; g.detay = tpKurtarHTML(c, K); g.toplam = K.toplam; ozPanel(); }
{ const _tomK = tpOyMesaj; tpOyMesaj = function (m) {
  if (m && m.t === 'tpBilgi' && ['kurtarma', 'hasar', 'yeniSonuc'].includes(m.tur)) {
    const c = tpBaglam(); if (!c) return;
    if (m.tur === 'kurtarma') {
      const K = { id: String(m.id), buyu: String(m.buyu || 'Büyü').slice(0, 60), kim: String(m.kim || '').slice(0, 60), yet: m.yet, kz: +m.kz || 0, toplam: +m.toplam || 0, nat: +m.nat || 0, bonus: +m.bonus || 0, detay: String(m.detay || '').slice(0, 120), basari: !!m.basari, yari: !!m.yari, kac: !!m.kac, kullanildi: !!m.oto };
      OZ.kurtar[K.id] = K;
      ozEkle({ ad: `🛡 ${K.buyu}${K.kim ? ' (' + K.kim + ')' : ''} → ${tpYet(K.yet)} kurtarman`, kyr: K.id, toplam: K.toplam, sinif: K.nat === 20 ? 'nat20' : K.nat === 1 ? 'nat1' : '', detay: tpKurtarHTML(c, K) });
      if (typeof esBildirimGoster === 'function') esBildirimGoster(`🛡 ${K.buyu}: ${tpYet(K.yet)} kurtarman ${K.toplam} → ${K.basari ? 'başarılı' : 'BAŞARISIZ'}`);
      return;
    }
    const K = OZ.kurtar[m.id];
    if (m.tur === 'hasar') {
      const yazi = `💥 <b>${+m.mk || 0} hasar aldın</b>${m.kalan != null ? ` · kalan CP ${+m.kalan}` : ''}`;
      if (K) { K.mkYazi = yazi; tpKurtarYaz(K); } else ozEkle({ ad: `💥 ${String(m.ne || 'Hasar').slice(0, 60)}`, toplam: +m.mk || 0, detay: yazi + (m.kim ? ` <small>(${esc(m.kim)})</small>` : '') });
      return;
    }
    if (m.tur === 'yeniSonuc' && K) { K.basari = !!m.basari; K.toplam = +m.toplam; if (m.mk != null) K.mkYazi = `💥 <b>hasar: ${+m.mk}</b> (yeniden atıştan sonra)`; tpKurtarYaz(K); return; }
    return;
  }
  return _tomK.apply(this, arguments);
}; }
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-kyr]'); if (!b) return;
  const [id, a] = b.dataset.kyr.split('|'); const K = OZ.kurtar[id]; const c = tpBaglam(); if (!K || !c || K.kullanildi) return;
  const s = hesapla(c.ch); const o = c.ch.oyun = c.ch.oyun || {}; const r = x => (s.kaynaklar || []).find(z => z.id === x);
  let top = K.toplam, detay = '', neden = '';
  if (a === 'sansli' || a === 'yilmaz' || a === 'elmas') {
    const kay = r(a === 'elmas' ? 'ki' : a); if (!kay || !ykHarca(c, kay)) { alert('Hakkın kalmadı.'); return; }
    const z = ozZar(20); const yeni = z + K.bonus;
    if (a === 'sansli') { top = Math.max(K.toplam, yeni); detay = `🍀 ek d20[${z}] ${isaret(K.bonus)} = ${yeni} (iyisi: ${top})`; neden = '🍀 Şans puanı'; }
    else { const ye = a === 'yilmaz' ? kay.ekSayi || 0 : 0; top = yeni + ye; detay = `${a === 'yilmaz' ? '💪 Yılmaz' : '💎 Elmas Ruh'}: d20[${z}] ${isaret(K.bonus)}${ye ? ' +' + ye : ''} = ${top}`; neden = a === 'yilmaz' ? '💪 Yılmaz' : '💎 Elmas Ruh'; }
  } else if (a === 'ilham') {
    if (!o.ilham) return; o.ilham = 0; const z1 = ozZar(20), z2 = ozZar(20); top = Math.max(z1, z2) + K.bonus; detay = `✨ İlham (avantaj): d20[${z1},${z2}] ${isaret(K.bonus)} = ${top}`; neden = '✨ İlham';
  } else if (a === 'ozan') {
    const i = (o.etkiler || []).findIndex(x => x.tek && x.ad === 'Ozan İlhamı'); if (i < 0) return; const E = o.etkiler[i]; o.etkiler.splice(i, 1);
    const z = ozIfade('1' + E.zar); top = K.toplam + z.toplam; detay = `🎵 Ozan İlhamı ${z.detay}: ${K.toplam} + ${z.toplam} = ${top}`; neden = '🎵 Ozan İlhamı';
  } else return;
  K.kullanildi = a !== 'ozan' ? true : K.kullanildi; K.toplam = top; K.basari = top >= K.kz; K.detay = detay;
  c.kaydet(); c.yenile();
  if (typeof ES !== 'undefined' && ES.conn) esGonder(ES.conn, { t: 'kurtarYeniden', id, toplam: top, detay, neden });
  tpKurtarYaz(K);
});

/* ======================= cantripler: yuva sormadan yap, karakter seviyesine göre hasar ======================= */
function tpCantripZar(c) { const s = hesapla(c.ch); const t = (s.siniflar || []).reduce((a, x) => a + x.sv, 0) || +c.ch.seviye || 1; return t >= 17 ? 4 : t >= 11 ? 3 : t >= 5 ? 2 : 1; }
const tpCantripMi = ad => { const bb = typeof BUYU_BUL !== 'undefined' && BUYU_BUL[ad]; return !!bb && bb.seviye === 0; };
{ const _oac = ozBuyuAc; ozBuyuAc = function (ad) { if (tpCantripMi(ad)) { ozBuyuYap(ad, 'serbest', 0); return; } return _oac.apply(this, arguments); }; }
{ const _obe = ozBuyuEtki; ozBuyuEtki = function (ad, sv) {
  const r = _obe.apply(this, arguments);
  const c = tpCantripMi(ad) && OZ.baglam && OZ.baglam();
  if (c && r.zar && ad !== 'Eldritch Blast') { const n = tpCantripZar(c); r.zar = r.zar.replace(/^(\d+)d/, (m, a) => `${+a * n}d`); }
  return r;
}; }
{ const _obh = ozBuyuHasar; ozBuyuHasar = function (c, ad, sv, etk, hdf) {
  if (ad !== 'Eldritch Blast') return _obh.apply(this, arguments);
  const s = hesapla(c.ch); const n = tpCantripZar(c);
  const blok = (s.tumBuyu || []).find(b => (b.cantripler || []).some(x => x.ad === ad)) || s.buyu || {};
  const atak = (s.saldirilar || []).find(x => x.en === ad); const at = atak && atak.atak != null ? atak.atak : (blok.atak || 0);
  const agon = ((c.ch.secimler || {}).cagri || []).includes('agonizing') ? s.mod.CHA : 0;
  const once = OZ.hedefler; OZ.hedefler = hdf.slice();
  try { for (let i = 1; i <= n; i++) { const el = document.createElement('button'); Object.assign(el.dataset, { r: at, rAd: `⚡ ${ad}${n > 1 ? ` (ışın ${i}/${n})` : ''}`, rTur: 'saldiri', rSald: 'buyu', rHasar: `1d10${agon ? isaret(agon) : ''} güç` }); ozAt(el); } }
  finally { OZ.hedefler = once; }
}; }
{ const _ozAtC = ozAt; ozAt = function (el) {
  const ad = el && el.dataset && el.dataset.rAd;
  if (ad && el.dataset.rKz && tpCantripMi(ad)) { ozBuyuYap(ad, 'serbest', 0); return; }
  return _ozAtC.apply(this, arguments);
}; }
{ const _obyC = ozBuyuYap; ozBuyuYap = function (ad, yol, sv) {
  if (!tpCantripMi(ad)) return _obyC.apply(this, arguments);
  const r = _obyC.call(this, ad, 'serbest', 0);
  const g = OZ.gecmis.find(x => String(x.ad).startsWith('⚡ ' + ad) && typeof x.detay === 'string' && x.detay.includes('yuva harcanmadı')); if (g) g.detay = g.detay.replace('yuva harcanmadı', 'cantrip (yuva harcanmaz)');
  if (typeof ozPanel === 'function') ozPanel();
  return r;
}; }

/* sonuçlanan tepki kartları (kurtardın / kurtaramadın, ıska, tamamlanan tepki) birkaç saniye sonra kendiliğinden kapanır;
   hâlâ bir seçenek (ör. İlhamla yeniden at) varsa kart açık kalır */
{ const _tpCiz = tpCiz; tpCiz = function () {
  const r = _tpCiz.apply(this, arguments);
  (TP.kartlar || []).forEach(k => {
    if (!k.bitti || k.kapali || k._otoKapat) return;
    k._otoKapat = setTimeout(() => {
      k._otoKapat = null; if (!k.bitti || k.kapali) return;
      const c = tpBaglam(); let L = [];
      try { L = c ? tpSecenekler(k, c, hesapla(c.ch)) : []; } catch (e) { L = []; }
      if (L.length) return; // seçenek var: oyuncu kapatsın
      k.kapali = true; tpCiz();
    }, 8000);
  });
  return r;
}; }

/* aynı saldırının hem isabet kartı hem kurtarma kartı (ör. Dev Kurt ısırığı + yere düşürme) aynı id ile gelir.
   Oyuncu tarafında kurtarma kartı ayrı bir yerel id alır; DM'e giden cevaplarda id geri çevrilir,
   DM'den gelen sonuç da cevap bekleyen karta yazılır. */
const TP_TEHDIT_EK = '~k';
{ const _tpOyMesajI = tpOyMesaj; tpOyMesaj = function (m) {
  if (m && m.t === 'tpTehdit' && (TP.kartlar || []).some(k => k.id === m.id && k.tur === 'saldiri')) {
    const r = _tpOyMesajI.call(this, Object.assign({}, m, { id: m.id + TP_TEHDIT_EK }));
    const k = TP.kartlar.find(z => z.id === m.id + TP_TEHDIT_EK); if (k) k.dmId = m.id;
    return r;
  }
  if (m && m.t === 'tpSonuc') {
    const yerel = (TP.kartlar || []).find(z => z.id === m.id + TP_TEHDIT_EK);
    const asil = (TP.kartlar || []).find(z => z.id === m.id);
    // sonucu, DM'e cevap göndermiş olan karta yaz (kurtarma kartı cevap verdiyse ona)
    if (yerel && yerel.gonderildi && !(asil && asil.gonderildi)) return _tpOyMesajI.call(this, Object.assign({}, m, { id: yerel.id }));
  }
  return _tpOyMesajI.apply(this, arguments);
}; }
{ const _esGonderT = esGonder; esGonder = function (conn, m) {
  if (m && typeof m.id === 'string' && m.id.endsWith(TP_TEHDIT_EK) && /^tp/.test(m.t || '')) m = Object.assign({}, m, { id: m.id.slice(0, -TP_TEHDIT_EK.length) });
  return _esGonderT.call(this, conn, m);
}; }

/* DM büyü satırı: iyileştirme büyüleri ve kurtarmasız "CP eşikli" büyüler (Power Word Kill/Stun, Sleep, Color Spray) */
function tpDmHedefHP(h) { return h.k ? mevcutHP(h.k, hesaplaK(h.k)) : (h.x.hp ?? Infinity); }
{ const _tpDmBuyuO = tpDmBuyu; tpDmBuyu = function () {
  const x = dm.ini.liste[dm.ini.sira]; const B = dm.ini.spB || {};
  const ad = String(B.ad || '').trim(); const bb = BUYU_BUL[ad];
  const OZEL = ['Power Word Kill', 'Power Word Stun', 'Power Word Heal', 'Mass Heal'].concat(SURUM24.k24 ? [] : ['Sleep', 'Color Spray', "Otto's Irresistible Dance"]);
  if (!bb || !(TP_SIFA[ad] || OZEL.includes(ad))) return _tpDmBuyuO.apply(this, arguments);
  const sv = Math.max(bb.seviye, +B.sv || bb.seviye); const fark = Math.max(0, sv - (bb.seviye || 1));
  let hedefler;
  if ((B.alan || []).length && B.alanAd === ad) hedefler = B.alan.map(a => hedefAdla(a)).filter(Boolean);
  else if (B.hepsi) hedefler = dm.karakterler.filter(k => tpBaglanti(k)).map(k => ({ k, ad: k.ch.ad }));
  else { const hv = (document.getElementById('sp-hedef') || {}).value || ''; dm.ini.sonHedef = hv; const h = hedefCoz(hv); hedefler = h ? [h] : []; }
  if (!hedefler.length) { alert(B.hepsi ? 'Bağlı oyuncu yok.' : 'Önce hedef seçin.'); return; }
  const kim = x ? x.ad : 'DM'; const y = x && yaratikBul(x.yad);
  const yuvaNot = tpYaratikYuvaHarca(x, ad, bb.seviye ? sv : 0);
  kayitEkle({ kim, ne: `✨ ${ad}${sv > bb.seviye ? ` (${sv}. sv)` : ''} → ${hedefler.map(h => h.ad).join(', ')}`, detay: yuvaNot || '', toplam: '✨' });
  if (TP_SIFA[ad]) {
    const T = TP_SIFA[ad];
    // büyü yeteneği bilinmiyor: yaratığın ZEK/BİL/KAR değiştiricilerinin en yükseği
    const mod = T.mod && y ? Math.max(0, ...[3, 4, 5].map(i => yMod(y.puan[i] || 10))) : 0;
    const n = T.zar ? T.n + (T.yukZar === 0 ? 0 : fark) : 0; const ek = mod + (T.sabit || 0) + (T.yukSabit || 0) * fark;
    const ifade = n ? `${n}d${T.zar}${ek ? '+' + ek : ''}` : String(ek);
    hedefler.slice(0, T.max || 1).forEach(h => {
      const z = ifadeAt(ifade); const m = Math.max(0, z ? z.toplam : 0); const once = tpDmHedefHP(h);
      if (h.k) hpDegistir(h.k, m, 'iyiles'); else hedefIyiles(h, m);
      kayitEkle({ kim: h.ad, ne: `💚 ${ad}: +${m} CP`, detay: `${z ? z.detay : ifade} · CP ${once} → ${tpDmHedefHP(h)}`, toplam: m });
    });
    return;
  }
  krEsikUygula(ad, sv, hedefler, { kim, esId: 'dm', kz: +B.kz || 13 });
}; }

/* Shield gibi geçici ZS bonusu: hedef oyuncunun bir sonraki sırası başlayınca kalkar (iniIlerle) */
function tpZsEkle(h, ad, ek) {
  if (!h || !h.k) return; const o = h.k.ch.oyun = h.k.ch.oyun || {};
  o.zsEk = (Array.isArray(o.zsEk) ? o.zsEk : []).filter(e => e.ad !== ad).concat([{ ad, ek, sira: true }]);
}
if (typeof iniIlerle === 'function') { const _iniIlerleZ = iniIlerle; iniIlerle = function () {
  const r = _iniIlerleZ.apply(this, arguments);
  const x = dm.ini.liste[dm.ini.sira]; const k = x && x.kid && kBul(x.kid);
  if (k && k.ch.oyun && Array.isArray(k.ch.oyun.zsEk) && k.ch.oyun.zsEk.some(e => e.sira)) {
    const biten = k.ch.oyun.zsEk.filter(e => e.sira).map(e => e.ad);
    k.ch.oyun.zsEk = k.ch.oyun.zsEk.filter(e => !e.sira);
    kayitEkle({ kim: k.ch.ad, ne: `${biten.join(', ')} sona erdi (sıra başı)`, detay: `ZS ${hesaplaK(k).zs}`, toplam: '⏱' });
  }
  return r;
}; }

/* Etkisiz (Bilinçsiz, Sersemlemiş, Felçli, Taşlaşmış, Etkisiz) ya da 0 CP'deki karakter tepki kullanamaz */
const TP_ETKISIZ = ['Etkisiz', 'Bilinçsiz', 'Sersemlemiş', 'Felçli', 'Taşlaşmış'];
function tpEtkisizMi(c) {
  if (!c || !c.ch) return false; const o = c.ch.oyun || {};
  if (typeof o.hp === 'number' && o.hp <= 0) return true;
  const d = typeof ozDurumlar === 'function' ? ozDurumlar(c.ch).durumlar || [] : o.durumlar || [];
  return d.some(x => TP_ETKISIZ.includes(x));
}
{ const _tpSecenekE = tpSecenekler; tpSecenekler = function (k, c, s) {
  const L = _tpSecenekE.apply(this, arguments);
  if (!Array.isArray(L) || !L.length || !(tpEtkisizMi(c) || krTepkiYok(c))) return L;
  const tepki = a => ['shield', 'parry', 'riposte', 'duellocu', 'tekinsiz', 'firsat', 'devKatili', 'akinti', 'kesici', 'saptir'].includes(a) || /^(karsi|rebuke):/.test(a);
  const kalan = L.filter(x => !tepki(x[0]));
  if (kalan.length === 1 && kalan[0][0] === 'tamam') return [];
  return kalan;
}; }

/* 0 CP'de: savaş çubuğunun başında ölüm kurtarması durumu ve düğmesi */
{ const _ekoPanelO = ekoPanelHTML; ekoPanelHTML = function () {
  const h = _ekoPanelO.apply(this, arguments);
  const c = tpBaglam(); if (!c || !h) return h;
  const o = c.ch.oyun || {}; if (!(typeof o.hp === 'number' && o.hp <= 0)) return h;
  const B = o.olumB || 0, F = o.olumF || 0; const nokta = (n, k) => '●'.repeat(n) + '○'.repeat(Math.max(0, 3 - n));
  let ic;
  if (F >= 3) ic = '<b>☠ Karakterin öldü.</b> <small>Yalnızca diriltme büyüsü (ör. Revivify) geri getirebilir.</small>';
  else if (B >= 3) ic = '<b>🛌 Dengede (stabil)</b> <small>bilinçsiz; 1d4 saat sonra 1 CP ile uyanır ya da iyileştirilince kalkar.</small>';
  else ic = `<b>💀 0 CP · bilinçsiz</b> <small>başarı ${nokta(B)} · başarısızlık ${nokta(F)}</small> <button type="button" class="dugme kucuk ana" data-r="0" data-r-ad="Ölüm kurtarması" data-r-olum data-r-tur="kurtarma" title="Sıranın başında d20: 10+ başarı, doğal 20: 1 CP ile uyanırsın, doğal 1: iki başarısızlık">🎲 Ölüm kurtarması at</button>`;
  return `<div class="eko-uyari eko-olum">${ic}</div>` + h;
}; }

/* Oyuncuya "her turunun sonunda kurtarma tekrarı" olan büyü (Hold Person vb.): durum kalıcı kalmasın */
function tpOyTekrarIsle(P, h, basari, verilen) {
  if (!h || !h.k || typeof dm === 'undefined') return;
  const ie = (dm.ini.liste || []).find(z => z.kid === h.k.id); if (!ie) return;
  if (P.oyTekrar) { // bu bir tur sonu tekrar kurtarmasıydı
    if (basari) {
      (P.oyTekrar.durumlar || []).forEach(d => hedefDurum(h, d, false));
      ie.oyTekrar = (ie.oyTekrar || []).filter(z => z.buyu !== P.oyTekrar.buyu);
      kayitEkle({ kim: h.ad, ne: `${P.oyTekrar.buyu} etkisinden kurtuldu`, detay: (P.oyTekrar.durumlar || []).join(', ') + ' kalktı', toplam: '✓', oyuncu: true });
    }
    return;
  }
  if (basari || !verilen.length || !P.buyu || typeof ozBuyuEtki !== 'function') return;
  const etk = ozBuyuEtki(P.buyu, P.seviye || 0); if (!etk || (!etk.tekrar && !etk.kons)) return;
  ie.oyTekrar = (ie.oyTekrar || []).filter(z => z.buyu !== P.buyu).concat([{ buyu: P.buyu, yet: P.yet, kz: P.kz, durumlar: verilen.slice(), kim: P.kim, tekrar: !!etk.tekrar, kons: !!etk.kons }]);
}
if (typeof iniIlerle === 'function' && typeof dm !== 'undefined') { const _iniIlerleT = iniIlerle; iniIlerle = function () {
  const ie = dm.ini.liste[dm.ini.sira]; const k = ie && ie.kid && kBul(ie.kid);
  if (k && (ie.oyTekrar || []).length) {
    const dur = kDurum(k).durumlar || [];
    ie.oyTekrar = ie.oyTekrar.filter(z => z.durumlar.some(d => dur.includes(d))); // DM elle kaldırdıysa
    ie.oyTekrar.filter(z => z.tekrar !== false).forEach(z => {
      const h = { k, ad: k.ch.ad, zs: hesaplaK(k).zs };
      const gitti = tpTehdit(h, { kim: z.kim, ne: `🔁 ${z.buyu}`, buyu: '', seviye: 0, tur: 'kurtarma', yet: z.yet, kz: z.kz, hasar: 0, durumlar: [], oyTekrar: z });
      if (!gitti) kayitEkle({ kim: k.ch.ad, ne: `🔁 ${z.buyu}: tur sonu ${tpYet(z.yet)} kurtarması (KZ ${z.kz})`, detay: `oyuncu bağlı değil — oyuncu zarı atsın; başarırsa ${z.durumlar.join(', ')} kaldırın`, toplam: '⏳' });
    });
  }
  return _iniIlerleT.apply(this, arguments);
}; }

/* Yaratığın konsantrasyonu bitince (düştü, bozuldu, yeni büyü, listeden çıktı) oyunculara verdiği durumları kaldır */
let TP_KONS_KONTROL = false;
function tpYaratikKonsKontrol() {
  if (TP_KONS_KONTROL || typeof dm === 'undefined' || !dm.ini || !Array.isArray(dm.ini.liste)) return;
  TP_KONS_KONTROL = true;
  try {
    dm.ini.liste.forEach(ie => {
      if (!ie.kid || !(ie.oyTekrar || []).some(z => z.kons)) return;
      const k = kBul(ie.kid); if (!k) return;
      const biten = ie.oyTekrar.filter(z => {
        if (!z.kons) return false;
        const x = dm.ini.liste.find(y => !y.kid && y.ad === z.kim);
        if (!x) return !!z.goruldu || false; // büyücü bir oyuncu/DM değilse dokunma
        if (x.kons === z.buyu && !(typeof x.hp === 'number' && x.hp <= 0)) { z.goruldu = true; return false; }
        return true;
      });
      if (!biten.length) return;
      const h = { k, ad: k.ch.ad, zs: hesaplaK(k).zs };
      biten.forEach(z => {
        z.durumlar.forEach(d => hedefDurum(h, d, false));
        kayitEkle({ kim: k.ch.ad, ne: `${z.buyu} etkisi bitti (${z.kim} konsantrasyonu sona erdi)`, detay: z.durumlar.join(', ') + ' kalktı', toplam: '⏱', oyuncu: true });
      });
      ie.oyTekrar = ie.oyTekrar.filter(z => !biten.includes(z));
      if (typeof ES !== 'undefined') ES.cizBekle = true;
    });
    if (typeof buyuDurumKonsKontrol === 'function' && buyuDurumKonsKontrol()) { if (typeof ES !== 'undefined') ES.cizBekle = true; }
  } catch (e) { console.warn('kons', e); } finally { TP_KONS_KONTROL = false; }
}
if (typeof dm !== 'undefined' && typeof ciz === 'function') { const _cizK = ciz; ciz = function () { tpYaratikKonsKontrol(); return _cizK.apply(this, arguments); }; }
if (typeof hedefHasar === 'function' && typeof dm !== 'undefined') { const _hhK = hedefHasar; hedefHasar = function () { const r = _hhK.apply(this, arguments); tpYaratikKonsKontrol(); return r; }; }

/* Arkana Toparlanması: düğme harcanan yuvaları da geri verir (toplam seviye: büyücü seviyesinin yarısı, yukarı; en çok 5. seviye yuva) */
{ const _ykTop = ykTik; ykTik = function (v) {
  if (v !== 'kullan:toparlanma') return _ykTop.apply(this, arguments);
  const c = tpBaglam(); if (!c) return; const s = hesapla(c.ch), o = c.ch.oyun = c.ch.oyun || {}, r = (s.kaynaklar || []).find(x => x.id === 'toparlanma'); if (!r || ykKalan(c, r) < 1) return _ykTop.apply(this, arguments);
  let kalan = Math.ceil(TP_SV(s, 'wizard') / 2); const geri = {};
  ozYuvalar(c.ch, s, 1).filter(z => /^oyun\.yuva\.\d$/.test(z.yol) && z.seviye <= 5 && z.kul > 0).sort((a, b) => b.seviye - a.seviye).forEach(z => { const n = Math.min(z.kul, Math.floor(kalan / z.seviye)); if (n > 0) { geri[z.seviye] = n; kalan -= n * z.seviye; } });
  if (!Object.keys(geri).length) { alert('Harcanmış büyü yuvan yok; hakkın duruyor.'); return; }
  Object.entries(geri).forEach(([sv, n]) => { o.yuva[sv] = Math.max(0, (+o.yuva[sv] || 0) - n); }); ykHarca(c, r);
  ykBitir(c, { ad: '📖 Arkana Toparlanması', toplam: '📖', sinif: 'buyu', detay: esc('Geri gelen yuvalar: ' + Object.entries(geri).map(([sv, n]) => `${sv}. seviye ×${n}`).join(', ') + ' · kısa dinlenmenin sonunda, uzun dinlenmede yenilenir') });
}; }
