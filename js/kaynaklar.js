/* Sınıf/ırk kaynakları (oyun sırasında harcanan haklar), TP eşikleri ve dinlenme yenilemesi. */
'use strict';

// PHB: seviye için gereken toplam tecrübe puanı (indeks = seviye - 1)
const TP_ESIK = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];
function tpSeviyesi(xp) { let l = 1; TP_ESIK.forEach((e, i) => { if ((parseInt(xp) || 0) >= e) l = i + 1; }); return l; }

/* Her kaynak: { id, ad, max, yenilenme: 'kisa' | 'uzun', not, sayi (true = büyük havuz, sayı kutusu ile) } */
function kaynaklarHesapla(ch, s) {
  const k = [], M = s.mod;
  const ekle = (id, ad, max, yenilenme, not = '', sayi = false, ek = null) => {
    if (!(max > 0)) return;
    const onceki = k.find(r => r.id === id);
    if (onceki) { // aynı kaynak iki sınıftan (ör. İlahi Kanal): kullanım sayısı birleşmez, ikinci ayrı gösterilir
      if (onceki.max >= max) return;
      k.splice(k.indexOf(onceki), 1);
    }
    k.push(Object.assign({ id, ad, max, yenilenme, not, sayi: sayi || max > 10 }, ek || {}));
  };
  const kademe = (dizi, l) => dizi.filter(x => l >= x[0]).reduce((v, x) => x[1], 0);
  const siniflar = s.siniflar || [{ id: ch.sinif, sv: s.seviye, altKey: ch.altsinif }];
  siniflar.forEach(c => (s.k24 ? sinifKaynaklari24 : sinifKaynaklari)(c.id, c.sv, c.altKey, s, M, ekle, kademe));
  const svT = s.toplamSeviye || s.seviye;
  // ırk
  if (ch.irk === 'dragonborn') ekle('nefes', 'Nefes Silahı', 1, 'kisa', `${kademe([[1, 2], [6, 3], [11, 4], [16, 5]], svT)}d6, KZ ${8 + M.CON + s.pb}`);
  if (ch.irk === 'halforc') ekle('dayanik', 'Amansız Dayanıklılık', 1, 'uzun', '0 yerine 1 CP');
  if (ch.irk === 'y_dragonborn') { ekle('nefes', 'Nefes Silahı', s.pb, 'uzun', `${s.nefesZar}, KZ ${s.nefesDC}`); if (svT >= 5) ekle('ejderucus', 'Ejder Uçuşu', 1, 'uzun', '10 dakika uçuş'); }
  if (ch.irk === 'y_orc') { ekle('dayanik', 'Amansız Dayanıklılık', 1, 'uzun', '0 yerine 1 CP'); ekle('adrenalin', 'Adrenalin Patlaması', s.pb, 'kisa', `bonus eylem Atılma, ${s.pb} geçici CP`, false, { eko: 'b', atilma: true, zar: String(s.pb), sifa: 'gecici' }); }
  if (ch.irk === 'y_dwarf') ekle('tasbilgi', 'Taş Bilgisi (titreşim duyusu)', s.pb, 'uzun', '60 ft, 10 dk');
  if (ch.irk === 'y_goliath') { ekle('devsoyu', s.alt.ozellikler[0][0], s.pb, 'uzun', s.alt.ad); if (svT >= 5) ekle('iribicim', 'İri Biçim', 1, 'uzun', '10 dakika'); }
  if (ch.irk === 'y_aasimar') { ekle('sifadokunus', 'Şifalı Dokunuş', 1, 'uzun', `${s.pb}d4 CP`); if (svT >= 3) ekle('gokselacilis', 'Göksel Açılış', 1, 'uzun', `1 dk, +${s.pb} hasar`); }
  // hünerler
  const h = s.huner || (() => false);
  if (h('lucky')) ekle('sansli', 'Şans Puanı (Lucky)', 3, 'uzun', 'ek d20');
  if (h('lucky 2024')) ekle('sansli', 'Şans Puanı (Lucky)', s.pb, 'uzun', 'avantaj / dezavantaj');
  if (h('martial adept') && !(s.altVar && s.altVar('fighter', 'battlemaster'))) ekle('ustunlukH', 'Üstünlük Zarı (Savaş Ustası)', 1, 'kisa', 'd6');
  if (h('inspiring leader')) ekle('lider', 'İlham Veren Lider', 1, 'kisa', `${svT + Math.max(0, s.k24 ? M[hunerYet24(s, 'inspiring leader') || 'CHA'] : M.CHA)} geçici CP`);
  if (h('healer')) ekle('sifaci', 'Şifacı çantası iyileştirmesi', 1, 'kisa', 'kişi başı');
  // büyülü eşya şarjları
  (s.buyuluEsyalar || []).forEach((e, i) => { if (e.sarj > 0 && (!e.bagGerek || e.bag)) ekle('sarj' + i, e.ad.replace(/ \(.*\)/, '') + ' şarjı', e.sarj, 'uzun', e.yenile || '', e.sarj > 10); });
  return k;
}

function sinifKaynaklari(sinifId, sv, alt, s, M, ekle, kademe) {
  switch (sinifId) {
    case 'barbarian':
      if (sv < 20) ekle('ofke', 'Öfke (Rage)', kademe([[1, 2], [3, 3], [6, 4], [12, 5], [17, 6]], sv), 'uzun', `hasar +${kademe([[1, 2], [9, 3], [16, 4]], sv)}`);
      break;
    case 'bard':
      ekle('ilham', 'Ozan İlhamı', Math.max(1, M.CHA), sv >= 5 ? 'kisa' : 'uzun', 'd' + kademe([[1, 6], [5, 8], [10, 10], [15, 12]], sv));
      break;
    case 'cleric':
      ekle('kanal', 'İlahi Kanal (Channel Divinity)', kademe([[2, 1], [6, 2], [18, 3]], sv), 'kisa');
      if (sv >= 10) ekle('mudahale', 'İlahi Müdahale', 1, 'uzun', sv >= 20 ? 'otomatik başarı' : `%${sv} şans; başarılıysa 7 gün beklenir`);
      if (alt === 'war') ekle('savasrahibi', 'Savaş Rahibi (bonus saldırı)', Math.max(1, M.WIS), 'uzun');
      if (alt === 'light') ekle('parlama', 'Koruyucu Parlama', Math.max(1, M.WIS), 'uzun');
      if (alt === 'tempest') ekle('firtina', 'Fırtınanın Gazabı', Math.max(1, M.WIS), 'uzun');
      break;
    case 'druid':
      if (sv >= 2 && sv < 20) ekle('vahsi', 'Vahşi Biçim (Wild Shape)', 2, 'kisa');
      if (alt === 'land' && sv >= 2) ekle('dogal', 'Doğal Toparlanma', 1, 'uzun', `${Math.ceil(sv / 2)} seviyelik yuva, kısa dinlenmede`);
      break;
    case 'fighter':
      ekle('ikinci', 'İkinci Soluk (Second Wind)', 1, 'kisa', `1d10+${sv} CP`);
      if (sv >= 2) ekle('atilim', 'Eylem Atılımı (Action Surge)', sv >= 17 ? 2 : 1, 'kisa');
      if (sv >= 9) ekle('yilmaz', 'Yılmaz (Indomitable)', kademe([[9, 1], [13, 2], [17, 3]], sv), 'uzun');
      if (alt === 'battlemaster' && sv >= 3) ekle('ustunluk', 'Üstünlük Zarı', kademe([[3, 4], [7, 5], [15, 6]], sv), 'kisa', 'd' + kademe([[3, 8], [10, 10], [18, 12]], sv));
      break;
    case 'monk':
      if (sv >= 2) ekle('ki', 'Ki Puanı', sv, 'kisa', `KZ ${8 + s.pb + M.WIS}`);
      break;
    case 'paladin':
      ekle('el', 'Şifalı Eller (Lay on Hands) havuzu', 5 * sv, 'uzun', 'CP', true);
      ekle('sezgi', 'İlahi Sezgi', 1 + Math.max(0, M.CHA), 'uzun');
      if (sv >= 3) ekle('kanal', 'İlahi Kanal (Channel Divinity)', 1, 'kisa');
      if (sv >= 14) ekle('arinma', 'Arındırıcı Dokunuş', Math.max(1, M.CHA), 'uzun');
      break;
    case 'rogue':
      if (sv >= 20) ekle('sans', 'Şans Darbesi', 1, 'kisa');
      break;
    case 'sorcerer':
      if (sv >= 2) ekle('buyuPuani', 'Büyücülük Puanı', sv, 'uzun', '', true);
      if (alt === 'wildmagic') ekle('talih', 'Talihin Akışı (Tides of Chaos)', 1, 'uzun');
      break;
    case 'warlock':
      if (alt === 'fiend' && sv >= 6) ekle('iblisSans', 'Karanlığın Şansı', 1, 'kisa', '+1d10');
      if (sv >= 20) ekle('ustad', 'Kadim Ustalık (Eldritch Master)', 1, 'uzun');
      break;
    case 'wizard':
      ekle('toparlanma', 'Arkana Toparlanması', 1, 'uzun', `${Math.ceil(sv / 2)} seviyelik yuva, kısa dinlenmede`);
      if (alt === 'divination' && sv >= 2) ekle('kehanet', 'Kehanet zarları (Portent)', sv >= 14 ? 3 : 2, 'uzun', 'uzun dinlenmede d20 at, yaz');
      break;
  }
}

/* Dinlenmede kaynakları yeniler. tur: 'kisa' | 'uzun' */
function kaynakYenile(ch, s, tur) {
  const o = ch.oyun = ch.oyun || {};
  o.kaynak = o.kaynak || {}; o.kalan = o.kalan || {};
  o.ofkeli = false; // dinlenince öfke biter
  if (tur === 'uzun') delete o.kehanet; // Kehanet zarları her uzun dinlenmede yeniden atılır
  (s.kaynaklar || []).forEach(r => {
    if (tur === 'uzun' || r.yenilenme === 'kisa') { delete o.kaynak[r.id]; delete o.kalan[r.id]; }
    else if (r.kisa1) { // 5.5: kısa dinlenmede bir hak döner
      if (o.kaynak[r.id] > 0) o.kaynak[r.id]--;
      if (parseInt(o.kalan[r.id]) >= 0) o.kalan[r.id] = Math.min(r.max, parseInt(o.kalan[r.id]) + 1);
    }
  });
}
