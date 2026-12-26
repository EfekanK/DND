/* Çevrimiçi oturum: DM paneli ile oyuncuların Karakter Oluşturucu'su arasında gerçek zamanlı eşitleme.
   PeerJS (WebRTC) ile eşler arası çalışır; hesap gerekmez. DM odayı açar (sunucu gibi davranır),
   oyuncular oda koduyla bağlanır. Bağlantıyı kurmak için PeerJS'nin ücretsiz aracı sunucusu kullanılır;
   veriler (karakter, zar, inisiyatif) doğrudan tarayıcılar arasında gider.
   index.html ve dm.html ortak kullanır; hangi sayfada olduğunu `dm` değişkeninden anlar. */
'use strict';

const ES = {
  onek: 'dnd5etr-',
  dmMi: typeof dm !== 'undefined',
  peer: null,
  baglantilar: new Map(), // DM: conn.peer -> { conn, esId }
  conn: null,             // oyuncu: DM bağlantısı
  durum: 'kapali',        // kapali | baglaniyor | acik | hata
  hata: '',
  son: {},                // gönderilen/alınan son durum (yankıyı önlemek için)
  cizBekle: false,
  masa: [],               // oyuncu: ortak zar kaydı
  ini: null,              // oyuncu: DM'den gelen inisiyatif görünümü
  isabetler: {}, // DM: oyuncu saldırılarının isabet sonuçları (hasar zarı gelince kullanılır)
  gorulen: new WeakSet(), // DM: oyunculara gönderilmiş kayıt satırları
  deneme: 0,
  zamanlayici: null,
};
const ES_ANAHTAR = 'dnd5e-esitleme-v1';
const ES_KOD_HARF = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const esKodUret = () => Array.from({ length: 6 }, () => ES_KOD_HARF[Math.floor(Math.random() * ES_KOD_HARF.length)]).join('');
const esKodTemiz = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
const esHostId = kod => ES.onek + kod.toLowerCase();
/* Gelen değişiklikle ekranı yeniden çizerken odaktaki kutuyu, içine yazılanı ve imleci korur
   (eskiden biri bir kutuya odaklıyken çizim bekletiliyordu; seçim kutuları odakta kaldığı için canlar güncellenmiyordu). */
function esOdakKoru(fn) {
  const a = document.activeElement;
  let anahtar = null, deger, s0 = null, s1 = null;
  if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) {
    const P = [...a.attributes].filter(x => x.name === 'id' || x.name === 'name' || x.name.startsWith('data-')).map(x => `[${x.name}="${CSS.escape(x.value)}"]`);
    if (P.length) { anahtar = a.tagName.toLowerCase() + P.join(''); deger = a.value; try { s0 = a.selectionStart; s1 = a.selectionEnd; } catch (e) { /* number */ } }
  }
  fn();
  if (!anahtar || document.contains(a)) return;
  const b = document.querySelector(anahtar); if (!b) return;
  b.value = deger; b.focus({ preventScroll: true });
  try { if (s0 != null) b.setSelectionRange(s0, s1); } catch (e) { /* number */ }
}
const esMetin = h => String(h ?? '').replace(/<span class="zp-ekler"[^]*?<!--ek-->/g, '').replace(/<br><span class="zp-hasar-bekle"[^]*?<!--hs-->/g, '').replace(/<br\s*\/?>/gi, ' · ').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').slice(0, 400);
const esId = () => 'es' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
function esAyarOku() { try { return JSON.parse(localStorage.getItem(ES_ANAHTAR)) || {}; } catch (e) { return {}; } }
function esAyarYaz(a) { try { localStorage.setItem(ES_ANAHTAR, JSON.stringify(a)); } catch (e) { /* yok */ } }
function esGonder(conn, m) { try { if (conn && conn.open) conn.send(m); } catch (e) { /* kopmuş */ } }
/* sayfa sürümü (web_guncelle.ps1 betik adreslerine ?v= ekler): DM ile oyuncu farklı sürümdeyse uyar */
function esSurum() { const s = document.querySelector('script[src*="esitleme.js"]'); const r = /[?&]v=(\d+)/.exec((s && s.getAttribute('src')) || ''); return r ? r[1] : ''; }
function esSurumKarsilastir(conn, v, ad) {
  const ben = esSurum(); if (!v || !ben || v === ben) return;
  if (v > ben) { const t = '⚠ ' + ad + ' daha yeni bir sürüm kullanıyor: DM sayfasını yenileyin (Ctrl+F5), yoksa bazı otomatik kurallar çalışmaz.'; esBildirimGoster(t); if (typeof kayitEkle === 'function') kayitEkle({ kim: 'Sistem', ne: t, detay: '', toplam: '⚠' }); }
  else esGonder(conn, { t: 'bildirim', metin: '⚠ DM daha yeni bir sürüm kullanıyor: sayfanı yenile (Ctrl+F5).' });
}
function esGecerli(m, sinir) { return m && typeof m === 'object' && typeof m.t === 'string' && JSON.stringify(m).length < (sinir || 600000); }
function esPeerHata(err) {
  const t = err && err.type;
  return t === 'peer-unavailable' ? 'Oda bulunamadı. Kodu kontrol edin; DM oturumu açık mı?'
    : t === 'unavailable-id' ? 'Bu oda kodu şu an kullanımda.'
      : t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed' ? 'Bağlantı sunucusuna ulaşılamadı. İnternet bağlantısını kontrol edin.'
        : t === 'browser-incompatible' ? 'Bu tarayıcı WebRTC desteklemiyor. Chrome, Edge veya Firefox kullanın.'
          : 'Bağlantı hatası: ' + (t || (err && err.message) || 'bilinmiyor');
}

/* ================================================================ DM TARAFI */
function esDmBaslat(kod) {
  if (typeof Peer === 'undefined') { alert('PeerJS yüklenemedi (js/lib/peerjs.min.js).'); return; }
  esKapat(true);
  dm.esOda = kod || dm.esOda || esKodUret();
  dm.esAcik = true; dm.kural = dmKural(); dmKaydet(); // kart eklenip silinince oturumun kuralı kaymasın
  ES.durum = 'baglaniyor'; ES.hata = '';
  (dm.kayit || []).forEach(x => ES.gorulen.add(x));
  const peer = ES.peer = new Peer(esHostId(dm.esOda));
  peer.on('open', () => { ES.durum = 'acik'; ES.deneme = 0; esArayuz(); });
  peer.on('connection', conn => {
    conn.on('open', () => { ES.baglantilar.set(conn.peer, { conn, esId: null }); });
    conn.on('data', m => { if (esGecerli(m)) esDmMesaj(conn, m); });
    conn.on('close', () => { ES.baglantilar.delete(conn.peer); esArayuz(); });
    conn.on('error', () => { ES.baglantilar.delete(conn.peer); esArayuz(); });
  });
  peer.on('disconnected', () => { if (ES.peer === peer && !peer.destroyed) setTimeout(() => { try { peer.reconnect(); } catch (e) { /* yok */ } }, 2000); });
  peer.on('error', err => {
    if (err.type === 'peer-unavailable') return;
    if (err.type === 'unavailable-id' && ES.deneme < 5) { // sayfa yenilenince eski kayıt birkaç saniye sürebilir
      ES.deneme++; ES.hata = 'Oda yeniden açılıyor…'; esArayuz();
      setTimeout(() => { if (dm.esAcik) esDmBaslat(dm.esOda); }, 3000); return;
    }
    ES.durum = 'hata'; ES.hata = esPeerHata(err); esArayuz();
  });
  esArayuz();
  esZamanlayici();
}
function esDmKapat() {
  ES.baglantilar.forEach(b => esGonder(b.conn, { t: 'kapandi' }));
  dm.esAcik = false; dmKaydet();
  setTimeout(() => esKapat(), 150);
}
/* oturum kuralına uymayan karakter: nedeni bildirilir ve bağlantı kapatılır */
const ES_KURAL_RED = new Map();
function esKuralReddet(conn, c) {
  conn._kuralRed = true;
  esGonder(conn, { t: 'kuralHata', kural: dmKural(), karakter: K24(c) ? '2024' : '2014' });
  ES.baglantilar.delete(conn.peer); setTimeout(() => { try { conn.close(); } catch (e) { /* yok */ } }, 800);
  const an = (c.esId || c.ad || '?') + dmKural(); if (Date.now() - (ES_KURAL_RED.get(an) || 0) < 20000) return; ES_KURAL_RED.set(an, Date.now());
  const t = kuralHataMetni(c, dmKural()); esBildirimGoster('⚠ ' + (c.ad || 'Bir oyuncu') + ' katılamadı. ' + t);
  kayitEkle({ kim: c.ad || 'Oyuncu', ne: 'Oturuma alınmadı: ' + t, detay: '', toplam: '⛔' }); kayitCiz(); dmKaydet();
}
function esKuralDenetle() { [...ES.baglantilar.values()].forEach(b => { const k = b.esId && esDmKarakter(b.esId); if (k && !kuralUyar(k.ch)) esKuralReddet(b.conn, k.ch); }); }
function esDmKarakter(esIdV) { return dm.karakterler.find(k => k.ch && k.ch.esId === esIdV); }
function esDmMesaj(conn, m) {
  if (conn._kuralRed) return;
  const b = ES.baglantilar.get(conn.peer) || { conn, esId: null };
  ES.baglantilar.set(conn.peer, b);
  if (m.t === 'surum') { esSurumKarsilastir(conn, String(m.v || ''), String(m.ad || 'Bir oyuncu').slice(0, 60)); return; }
  if ((m.t === 'katil' || m.t === 'ch') && m.ch && typeof m.ch === 'object' && m.ch.esId) {
    const ch = Object.assign(yeniKarakter(), m.ch);
    if (!kuralUyar(ch)) { esKuralReddet(conn, ch); esArayuz(); return; }
    let k = esDmKarakter(ch.esId);
    if (!k && ch.ad) {
      // Aynı karakter farklı kimlikle geldi (DM önceden JSON yüklemiş, oyuncu başka cihazdan/yeniden içe aktararak bağlanmış):
      // yeni kart açma, şu an bağlı olmayan aynı adlı kartı kullan (inisiyatifteki kart öncelikli). Böylece inisiyatif,
      // canavar saldırıları ve DM'in gördüğü kart oyuncunun güncel canıyla eşleşir.
      const aktif = new Set([...ES.baglantilar.values()].filter(x => x !== b && x.esId).map(x => x.esId));
      const aday = dm.karakterler.filter(z => z.ch && z.ch.ad === ch.ad && !aktif.has(z.ch.esId) && adAyniKisi(z.ch, ch));
      k = aday.find(z => (dm.ini.liste || []).some(x => x.kid === z.id)) || aday[0] || null;
      if (k && k.ch.esId) delete ES.son[k.ch.esId];
    }
    /* aynı adlı başka karakter varsa bu karakterin adına numara eklenir; oyuncuya da bildirilir */
    const istenenAd = ch.ad; ch.ad = adAyir(ch.ad, k); const adYeni = !!istenenAd && ch.ad !== istenenAd.trim();
    if (!adYeni) ch.ad = istenenAd;
    if (k) { const eskiAd = k.ch.ad; k.ch = ch; adDegisti(k, eskiAd, ch.ad); }
    else { k = { id: yeniId(), ch, durumlar: [], kons: false, dmNot: '' }; dm.karakterler.push(k); }
    ES.cizBekle = true;
    if (b.esId && b.esId !== ch.esId) delete ES.son[b.esId];
    b.esId = ch.esId;
    ES.son[ch.esId] = JSON.stringify(esDmPaket(k));
    if (adYeni) { esGonder(conn, { t: 'ch', ...esDmPaket(k) }); esGonder(conn, { t: 'bildirim', metin: `Bu oturumda "${istenenAd.trim()}" adı kullanılıyor. Karışmasın diye karakterinin adı "${ch.ad}" oldu; istersen formdan başka bir ad verebilirsin.` }); }
    if (m.t === 'katil') {
      kayitEkle({ kim: ch.ad || 'Oyuncu', ne: 'Oturuma katıldı', detay: '', toplam: '🌐' });
      esGonder(conn, { t: 'hosgeldin', oda: dm.esOda });
      esGonder(conn, { t: 'ini', ini: kisiAyri() ? kisiIle(b.esId, esIniGorunum) : esIniGorunum() });
      esGonder(conn, { t: 'grup', liste: esGrupListe() });
      if (typeof haritaGorunum === 'function') esGonder(conn, { t: 'harita', h: haritaGorunumKisi(b) });
      if (typeof defterOyuncu === 'function') esGonder(conn, { t: 'defter', liste: defterOyuncu() });
      esGonder(conn, { t: 'masa', liste: (dm.kayit || []).filter(esHerkese).slice(0, 30).reverse().map(esKayitSatir) });
      (dm.kayit || []).forEach(x => ES.gorulen.add(x));
      if (ES.oy && !ES.oy.bitti) esGonder(conn, { t: 'oy', id: ES.oy.id, soru: ES.oy.soru, secenekler: ES.oy.secenekler });
    }
    ES.cizBekle = true;
  } else if (m.t === 'dotVer' && b.esId && typeof tpDmDotVer === 'function') { tpDmDotVer(b, m); ES.cizBekle = true;
  } else if (m.t === 'alanVer' && b.esId && typeof tpDmAlanVer === 'function') { tpDmAlanVer(b, m); ES.cizBekle = true;
  } else if (m.t === 'esikBuyu' && b.esId) { krEsikMesaj(b, m); ES.cizBekle = true;
  } else if (m.t === 'etkiVer' && b.esId && typeof tpDmEtkiVer === 'function') { tpDmEtkiVer(b, m);
  } else if (m.t === 'tpCevap' && b.esId && typeof tpDmCevap === 'function') { tpDmCevap(b, m);
  } else if ((m.t === 'jeton' || m.t === 'haritaIste' || m.t === 'gorselIste' || m.t === 'cizim' || m.t === 'cizimSil') && typeof haritaDmMesaj === 'function') { haritaDmMesaj(b, m);
  } else if (m.t === 'oyCevap' && ES.oy && m.id === ES.oy.id && b.esId) {
    if (ES.oy.secenekler.includes(m.secim)) { ES.oy.cevaplar[b.esId] = m.secim; }
  } else if (m.t === 'zarCevap' && b.esId) { if (typeof ziDmMesaj === 'function') ziDmMesaj(b, m);
  } else if (m.t === 'siraBitti' && b.esId) {
    const I = dm.ini; const x = I && I.liste[I.sira]; const k = x && x.kid && kBul(x.kid);
    if (k && k.ch.esId === b.esId) { kayitEkle({ kim: k.ch.ad || 'Oyuncu', ne: 'Sırasını bitirdi', detay: '', toplam: '✔', oyuncu: true }); iniIlerle(); ES.cizBekle = true; }
  } else if (m.t === 'dinlenme' && b.esId && (m.tur === 'uzun' || m.tur === 'kisa')) {
    const k = esDmKarakter(b.esId); const ad = k ? (k.ch.ad || 'Oyuncu') : 'Oyuncu';
    const uzun = m.tur === 'uzun';
    const cz = m.canZari !== '' && m.canZari != null ? ` · kalan can zarı ${Number(m.canZari) || 0}` : '';
    kayitEkle({ kim: ad, ne: uzun ? 'Uzun dinlenme yaptı' : 'Kısa dinlenme yaptı', detay: uzun ? `CP, büyü yuvaları ve kaynaklar yenilendi${cz}` : `kısa dinlenme kaynakları ve pakt yuvaları yenilendi${cz}`, toplam: uzun ? '🌙' : '☕', oyuncu: true });
    const satir = dm.kayit[0]; ES.gorulen.add(satir);
    ES.baglantilar.forEach(o => { if (o.conn !== conn) esGonder(o.conn, { t: 'zar', x: esKayitSatir(satir) }); });
    esBildirimGoster(`${uzun ? '🌙' : '☕'} ${ad} ${uzun ? 'uzun' : 'kısa'} dinlenme yaptı`);
    kayitCiz(); dmKaydet(); ES.cizBekle = true;
  } else if (m.t === 'zar') {
    const k = b.esId && esDmKarakter(b.esId);
    const x = { kim: k ? (k.ch.ad || 'Oyuncu') : 'Oyuncu', ne: String(m.ad || 'Atış').slice(0, 120), detay: esMetin(m.detay), toplam: m.toplam ?? '', nat: m.nat === 20 || m.nat === 1 ? m.nat : null, oyuncu: true, zr: /^#[0-9a-f]{6}$/i.test(m.renk || '') ? m.renk : undefined };
    const hedef = Array.isArray(m.hedef) ? m.hedef.slice(0, 30).map(a => String(a).slice(0, 60)) : [];
    if (hedef.length && typeof m.hasar === 'number' && m.hasar > 0) { x.hedef = hedef; x.hasar = Math.min(999, Math.floor(m.hasar)); x.hid = 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
    if (hedef.length && m.saldiri && typeof m.saldiri.toplam === 'number') {
      ES._atisAd = String(m.ad || ''); const sonuc = esIsabetHesapla(hedef, m.saldiri, b.esId);
      if (sonuc.length) { ES.isabetler[b.esId + ':' + String(m.gid || '')] = sonuc; x.detay += ' · ' + sonuc.map(s => `${s.ad}: ${s.vurdu ? 'isabet' : 'ıska'} (ZS ${s.zs})${s.kritik ? ' kritik' : ''}`).join(', '); esGonder(conn, { t: 'isabet', gid: String(m.gid || ''), sonuc: sonuc.map(s => ({ ad: s.ad, vurdu: s.vurdu, kritik: s.kritik })) }); }
    }
    if (hedef.length && Array.isArray(m.durumVer)) { const dz = m.durumVer.filter(d => DURUMLAR.includes(d)).slice(0, 2); hedef.forEach(ad => { const h = hedefAdla(ad); if (!h || h.k) return; krDurumVer(h, dz, m, b.esId, x.kim); if (dz.length) x.detay += ` · ${ad} → ${dz.join(', ')}`; }); ES.cizBekle = true; }
    if (hedef.length && m.kurtarma && YETENEK_KISA[m.kurtarma.yet] && +m.kurtarma.kz > 0) {
      ES._kurBaglam = { buyu: String(m.kurtarma.buyu || '').slice(0, 60), kim: x.kim, key: b.esId + ':' + String(m.gid || ''), yari: !!m.kurtarma.yari, durumlar: Array.isArray(m.kurtarma.durumlar) ? m.kurtarma.durumlar.map(String).slice(0, 3) : [], sv: Math.min(9, +m.kurtarma.sv || 0), n: Math.min(9, +m.kurtarma.n || 0) };
      const kur = esKurtarmaAt(hedef, String(m.kurtarma.yet), Math.min(40, +m.kurtarma.kz), !!m.kurtarma.yari, Array.isArray(m.kurtarma.dez) ? m.kurtarma.dez.map(String) : null, Array.isArray(m.kurtarma.koru) ? m.kurtarma.koru.map(String).slice(0, 6) : null);
      if (kur.length) {
        ES.isabetler[b.esId + ':' + String(m.gid || '')] = kur;
        x.detay = x.detay.replace(' — DM atıyor…', '') + ' · ' + kur.map(s => `${s.ad}: ${YETENEK_KISA[s.yet]} kurtarması ${s.detay}${s.oto ? '' : ' = ' + s.toplam} → ${s.basari ? 'başarılı' : 'başarısız'}`).join(', ');
        const dzL = Array.isArray(m.kurtarma.durumlar) ? m.kurtarma.durumlar.filter(d => DURUMLAR.includes(d)).slice(0, 2) : [];
        if (dzL.length) kur.forEach(s => {
          if (s.basari || s.oyuncu) return;
          const ie = dm.ini.liste.find(z => z.ad === s.ad); if (!ie) return;
          s.durumlar = buyuDurumVer(ie, dzL, { buyu: String(m.kurtarma.buyu || '').slice(0, 60), esId: b.esId, kim: x.kim, kz: Math.min(40, +m.kurtarma.kz), yet: String(m.kurtarma.yet), tekrar: !!m.kurtarma.tekrar, kons: !!m.kurtarma.kons });
          if (s.durumlar.length) x.detay += ` · ${s.ad} → ${s.durumlar.join(', ')}`;
        });
        if (String(m.kurtarma.buyu || '') === 'Kışkırtma') kur.forEach(s => {
          if (s.basari) return; const ie = dm.ini.liste.find(z => z.ad === s.ad && !z.kid); if (!ie) return;
          const sirada = dm.ini.liste[dm.ini.sira] === ie;
          ie.kiskirt = { kim: x.kim, kalan: sirada ? 2 : 1 };
          x.detay += ` · ${s.ad} kışkırtıldı: ${x.kim} dışındakilere saldırıları dezavantajlı`;
        });
        if (typeof tpKurtarmaEtki === 'function') tpKurtarmaEtki(String(m.kurtarma.buyu || ''), kur, b.esId, x.kim, +m.kurtarma.kz);
        esGonder(conn, { t: 'isabet', gid: String(m.gid || ''), sonuc: kur.map(s => ({ ad: s.ad, kurtarma: true, basari: s.basari, yari: s.yari, vurdu: !s.basari, durumlar: s.durumlar || [], toplam: s.oto ? null : s.toplam, yet: s.yet, oto: s.oto || '' })) });
        ES.cizBekle = true;
      }
    }
    // hedefli hasar: isabet eden hedeflere kendiliğinden uygula (DM "↶" ile geri alabilir)
    if (x.hid && dm.esOtoHasar !== false) {
      const v = m.kaynak ? ES.isabetler[b.esId + ':' + String(m.kaynak)] : null;
      x.uyg = {}; x.kalan = {}; const hBilgi = Object.assign(oyuncuHasarBilgi(m, x.detay, b.esId), { kim: x.kim });
      x.hedef.forEach(ad => {
        const v2 = v || ES.isabetler[b.esId + ':' + String(m.gid || '')];
        let mk = x.hasar;
        if (v2) { const s = v2.find(z => z.ad === ad); if (s && s.kurtarma) mk = s.basari ? (s.yari ? Math.floor(x.hasar / 2) : Math.min(999, Math.max(0, +((m.kurtarma || {}).basariHasar) || 0))) : x.hasar; else if (s && !s.vurdu) { if (!s.yariIska) return; mk = Math.floor(x.hasar / 2); } }
        if (!mk) { x.uyg[ad] = 0; return; }
        const h = hedefAdla(ad); if (!h) return;
        const mk0 = mk, dv = hasarVer(h, mk, hBilgi); mk = dv.mk; x.oran = Object.assign(x.oran || {}, { [ad]: mk / mk0 }); if (dv.not) x.detay += ` · ${ad}${dv.not.replace(' · ', ' ')}`;
        x.kalan[ad] = dv.kalan; x.uyg[ad] = mk; if (!mk) return; if (h.k && typeof tpKurtarHasar === 'function') tpKurtarHasar(b, String(m.kaynak || m.gid || ''), ad, mk, x, h); if (x.kalan[ad] === 0 && typeof tpOldurdu === 'function') tpOldurdu(b, ad, x); else koLanetVur(b.esId, h);
      });
      ES.cizBekle = true;
    }
    kayitEkle(x);
    const satir = dm.kayit[0]; ES.gorulen.add(satir);
    ES.baglantilar.forEach(o => { if (o.conn !== conn) esGonder(o.conn, { t: 'zar', x: esKayitSatir(satir) }); });
    // tutuşturan eşya (simya ateşi): isabet alan / kurtaramayan hedef her tur başında yanar
    if (hedef.length && m.dot && typeof tpDmDotVer === 'function') { const v = ES.isabetler[b.esId + ':' + String(m.gid || '')] || [], L = hedef.filter(ad => v.some(s => s.ad === ad && s.vurdu)); if (L.length) { tpDmDotVer(b, { ad: m.dot.ad, zar: m.dot.zar, tur: m.dot.tur, bitir: m.dot.bitir, zaman: 'bas', hedef: L }); ES.cizBekle = true; } }
    kayitCiz(); dmKaydet();
  }
  esArayuz();
}
function esDmPaket(k) { kDurum(k); return { ch: k.ch, kons: !!k.kons }; }
/* oyuncunun hedefli saldırısı: ZS gizli kalır, oyuncuya yalnızca isabet/ıska gider */
function esIsabetHesapla(hedefler, sd) {
  const nat = +sd.nat || 0, top = +sd.toplam;
  return hedefler.map(ad => {
    const ie = (dm.ini.liste || []).find(z => z.ad === ad); if (!ie) return null;
    const k = ie.kid && kBul(ie.kid);
    const zs = k ? hesaplaK(k).zs : parseInt(ie.zs);
    if (!zs && zs !== 0) return null;
    const vurdu = nat === 20 || sd.kritik === true || (nat !== 1 && top >= zs);
    const dz = k ? kDurum(k).durumlar : (ie.durumlar || []);
    const kritik = vurdu && (nat === 20 || sd.kritik === true || ((Array.isArray(sd.yakin) ? sd.yakin.includes(ad) : sd.sald === 'melee') && (dz.includes('Felçli') || dz.includes('Bilinçsiz'))));
    return { ad, zs, vurdu, kritik, yariIska: !vurdu && sd.yariIska === true };
  }).filter(Boolean);
}
/* oyuncunun büyüsüne karşı canavarların kurtarma zarları (oyuncu karakterleri kendi atar) */
function esKurtarmaAt(hedefler, yet, kz, yari) {
  return hedefler.map(ad => {
    const ie = (dm.ini.liste || []).find(z => z.ad === ad);
    const hk = typeof hedefAdla === 'function' ? hedefAdla(ad) : null;
    if (hk && hk.k) { // alandaki oyuncu (büyüyü yapan da olabilir): kurtarmayı DM atar
      const B = ES._kurBaglam || {}, R = krDmKurtarma(hk.k, yet, kz, { buyu: krBuyuMu(B.buyu), durumlar: B.durumlar || [] });
      const halka = yari && krBuyuMu(B.buyu) && dsHalka(hk); let basari = R.basari, yr = basari && yari && !halka, detay = R.detay + (halka && basari ? ` · ${DS_HALKA}: hasar yok` : '');
      if (yet === 'DEX' && yari && !(halka && basari) && krKacinma(hk.k.ch, hesaplaK(hk.k))) { if (basari) { yr = false; detay += ' · Kaçınma: hasar yok'; } else { basari = true; yr = true; detay += ' · Kaçınma: yarı hasar'; } }
      const sonuc = { ad, yet, toplam: R.toplam, basari, yari: yr, kurtarma: true, vurdu: !basari, detay, oto: R.oto, oyuncu: true };
      if (typeof tpKurtarBildir === 'function') tpKurtarBildir(hk, sonuc, { d: R.nat, bonus: R.bonus, kz, yariBuyu: !!yari && !halka, kac: detay.includes('Kaçınma'), oto: R.oto });
      return sonuc;
    }
    if (!ie || ie.kid) return null;
    const kb = ES._kurBaglam || {}, r = canavarKurtarma(ie, yet, kz, !kb.buyu || krBuyuMu(kb.buyu), kb.durumlar), halka = r.basari && yari && dsHalka({ x: ie, ad: ie.ad });
    if (halka) r.detay += ` · ${DS_HALKA}: hasar yok`;
    return { ad, yet, toplam: r.toplam, basari: r.basari, yari: r.basari && yari && !halka, kurtarma: true, vurdu: !r.basari, detay: r.detay, oto: r.oto };
  }).filter(Boolean);
}
function esIniGorunum() {
  const I = dm.ini || { liste: [], sira: 0, tur: 1 };
  if (!I.liste.length) return null;
  return {
    tur: I.tur, sira: I.sira, kural: dm.turKurali !== false,
    liste: I.liste.map(x => {
      const k = x.kid && kBul(x.kid);
      let saglik = '';
      if (!k && x.maxhp) { const o = (x.hp ?? x.maxhp) / x.maxhp; saglik = o <= 0 ? 'düştü' : o < 0.5 ? 'ağır yaralı' : o < 1 ? 'yaralı' : 'sağlam'; }
      const can = !k && x.maxhp && dm.esCanGoster ? [x.hp ?? x.maxhp, x.maxhp] : null;
      return { ad: x.ad, deger: x.deger ?? null, oyuncu: !!k, esId: k ? k.ch.esId || null : null, saglik, can, durumlar: k ? kDurum(k).durumlar : (x.durumlar || []) };
    }),
  };
}
/* oyuncunun saldırdığı hedefin ZS'si yalnızca DM'in kaydında görünür */
const esZsGizle = t => typeof t === 'string' ? t.replace(/(isabet|ıska) \(ZS \d+\)/g, '$1') : t;
function esKayitSatir(x) { return { kim: x.kim, ne: x.ne, detay: esZsGizle(x.detay), toplam: x.toplam, nat: x.nat ?? null, zaman: x.zaman, zr: x.zr }; }
function esHerkese(x) {
  if (x.dmOzel) return false;
  if (x.oyuncu || dm.esZarGoster) return true;
  // gizli modda bile oyuncuyu ilgilendiren satırlar (kendi atışı, ona yapılan saldırı, aldığı hasar) gider
  return dm.karakterler.some(k => k.ch && k.ch.esId && k.ch.ad && (k.ch.ad === x.kim || String(x.ne || '').includes(k.ch.ad)));
}
function esGrupListe() {
  const bagli = new Set([...ES.baglantilar.values()].map(b => b.esId).filter(Boolean));
  return (dm.karakterler || []).filter(k => k.ch && k.ch.ad).map(k => {
    // savaş görünümündeki grup paneli için CP ve durumlar
    let can = null; try { const mx = +hesapla(k.ch).hp || 0; const o = k.ch.oyun || {}; if (mx) can = [o.hp === '' || o.hp == null ? mx : +o.hp, mx, +o.gecici || 0]; } catch (e) { /* yok */ }
    const d = typeof kDurum === 'function' ? kDurum(k) : { durumlar: [] };
    return { ad: k.ch.ad, esId: k.ch.esId || null, bagli: !!(k.ch.esId && bagli.has(k.ch.esId)), can, durumlar: (d.durumlar || []).slice(0, 12) };
  });
}
function esDmTik() {
  if (!ES.peer || ES.durum !== 'acik') return;
  if (buyuDurumKonsKontrol()) { ES.cizBekle = true; dmKaydet(); }
  if (typeof tpEtkiKonsKontrol === 'function' && tpEtkiKonsKontrol()) { ES.cizBekle = true; dmKaydet(); }
  // karakter değişiklikleri (DM'in verdiği hasar, durum, yuva...) sahibine
  ES.baglantilar.forEach(b => {
    if (!b.esId) return;
    const k = esDmKarakter(b.esId); if (!k) return;
    const p = esDmPaket(k); const j = JSON.stringify(p);
    if (ES.son[b.esId] !== j) { ES.son[b.esId] = j; esGonder(b.conn, { t: 'ch', ...p }); }
  });
  // inisiyatif herkese
  const ayri = typeof kisiAyri === 'function' && kisiAyri();
  if (ayri) { ES.son._ini = null; ES.baglantilar.forEach(b => { const j = JSON.stringify(b.esId ? kisiIle(b.esId, esIniGorunum) : esIniGorunum()); if (b._ini !== j) { b._ini = j; esGonder(b.conn, { t: 'ini', ini: JSON.parse(j) }); } }); }
  else ES.baglantilar.forEach(b => { b._ini = null; });
  const ini = ayri ? null : JSON.stringify(esIniGorunum());
  if (!ayri && ES.son._ini !== ini) { ES.son._ini = ini; ES.baglantilar.forEach(b => esGonder(b.conn, { t: 'ini', ini: JSON.parse(ini) })); }
  // grup listesi (buff / iyileştirme hedef seçimi için)
  const grup = JSON.stringify(esGrupListe());
  if (ES.son._grup !== grup) { ES.son._grup = grup; ES.baglantilar.forEach(b => esGonder(b.conn, { t: 'grup', liste: JSON.parse(grup) })); }
  if (typeof haritaDmTik === 'function') haritaDmTik();
  // paylaşılan defter kayıtları
  if (typeof defterOyuncu === 'function') { const df = JSON.stringify(defterOyuncu()); if (ES.son._defter !== df) { ES.son._defter = df; ES.baglantilar.forEach(b => esGonder(b.conn, { t: 'defter', liste: JSON.parse(df) })); } }
  // yeni kayıt satırları
  const yeni = [];
  for (const x of (dm.kayit || []).slice(0, 20)) { if (ES.gorulen.has(x)) break; yeni.push(x); }
  yeni.reverse().forEach(x => { ES.gorulen.add(x); if (esHerkese(x)) ES.baglantilar.forEach(b => esGonder(b.conn, { t: 'zar', x: esKayitSatir(x) })); });
  // oyuncudan gelen değişiklikleri ekrana yansıt (yazı yazılırken bekle)
  if (ES.cizBekle) {
    ES.cizBekle = false;
    esOdakKoru(() => {
      ciz();
      if (acikSayfa) { const kk = kBul(acikSayfa); if (kk) document.getElementById('sayfa').innerHTML = sayfaOlustur(kk.ch, hesapla(kk.ch)); }
    });
  }
}

/* DM → tek oyuncuya bildirim (ganimet vb.) */
function esBildir(k, metin) {
  if (!ES.dmMi || ES.durum !== 'acik' || !k || !k.ch || !k.ch.esId) return;
  ES.baglantilar.forEach(b => { if (b.esId === k.ch.esId) esGonder(b.conn, { t: 'bildirim', metin }); });
}
/* oylama / hızlı soru */
function esOySor() {
  const soru = ((document.getElementById('es-oy-soru') || {}).value || '').trim();
  if (!soru) { alert('Önce soruyu yazın.'); return; }
  const sec = ((document.getElementById('es-oy-sec') || {}).value || 'Evet, Hayır').split(',').map(x => x.trim()).filter(Boolean).slice(0, 6);
  ES.oy = { id: 'oy' + Date.now().toString(36), soru, secenekler: sec.length >= 2 ? sec : ['Evet', 'Hayır'], cevaplar: {} };
  ES.baglantilar.forEach(b => esGonder(b.conn, { t: 'oy', id: ES.oy.id, soru: ES.oy.soru, secenekler: ES.oy.secenekler }));
}
function esOyBitir() {
  const oy = ES.oy; if (!oy) return;
  const say = oy.secenekler.map(x => `${x}: ${Object.values(oy.cevaplar).filter(c => c === x).length}`).join(', ');
  kayitEkle({ kim: 'Oylama', ne: oy.soru, detay: say, toplam: '🗳', oyuncu: true });
  ES.baglantilar.forEach(b => esGonder(b.conn, { t: 'oyBitti', id: oy.id }));
  ES.oy = null; kayitCiz(); dmKaydet();
}
function esOyHTML() {
  const oy = ES.oy;
  if (!oy) return `<h4>🗳 Soru / oylama</h4><div class="es-oyform"><input id="es-oy-soru" placeholder="ör. Kısa dinlenme yapalım mı?"><input id="es-oy-sec" placeholder="Seçenekler (virgülle): Evet, Hayır"><button class="dugme kucuk" data-es="oySor">Sor</button></div>`;
  const kisi = [...ES.baglantilar.values()].filter(b => b.esId);
  const isim = id => { const k = esDmKarakter(id); return k ? k.ch.ad || 'Adsız' : '?'; };
  return `<h4>🗳 ${esc(oy.soru)}</h4><ul class="es-liste">${oy.secenekler.map(x => { const kim = Object.entries(oy.cevaplar).filter(([, c]) => c === x).map(([id]) => isim(id)); return `<li><b>${esc(x)}</b>: ${kim.length} ${kim.length ? '<small>(' + kim.map(esc).join(', ') + ')</small>' : ''}</li>`; }).join('')}</ul>
    <small>${Object.keys(oy.cevaplar).length}/${kisi.length} oyuncu yanıtladı.</small> <button class="dugme kucuk" data-es="oyBitir">Bitir ve sonucu kayda yaz</button>`;
}
function esBildirimGoster(metin) {
  let d = document.getElementById('es-bildirim');
  if (!d) { d = document.createElement('div'); d.id = 'es-bildirim'; document.body.appendChild(d); }
  d.textContent = metin; d.classList.remove('uyari'); d.classList.add('gorunur');
  clearTimeout(ES.bildirimZaman); ES.bildirimZaman = setTimeout(() => d.classList.remove('gorunur'), 6000);
}

/* ================================================================ OYUNCU TARAFI */
function esOyuncuKatil(kod) {
  if (typeof Peer === 'undefined') { alert('PeerJS yüklenemedi (js/lib/peerjs.min.js).'); return; }
  kod = esKodTemiz(kod);
  if (kod.length !== 6) { ES.hata = 'Oda kodu 6 karakterdir.'; esArayuz(); return; }
  esKapat(true);
  if (!ch.esId) { ch.esId = esId(); kaydet(); }
  esAyarYaz({ kod, aktif: true });
  ES.durum = 'baglaniyor'; ES.hata = ''; ES.kod = kod; ES.kuralHata = null;
  const peer = ES.peer = new Peer();
  peer.on('open', () => {
    const conn = ES.conn = peer.connect(esHostId(kod), { reliable: true });
    const zaman = setTimeout(() => { if (ES.conn === conn && !conn.open) { ES.durum = 'hata'; ES.hata = 'DM\'e ulaşılamadı. Kodu kontrol edin; DM oturumu açık mı?'; esArayuz(); esYenidenDene(); } }, 15000);
    conn.on('open', () => {
      clearTimeout(zaman);
      ES.durum = 'acik'; ES.deneme = 0;
      ES.son.ch = JSON.stringify(ch);
      esGonder(conn, { t: 'katil', ch });
      esArayuz();
    });
    conn.on('data', m => { if (esGecerli(m, 4000000)) esOyuncuMesaj(m); });
    conn.on('close', () => { if (ES.conn !== conn) return; ES.durum = 'hata'; ES.hata = 'DM ile bağlantı koptu, yeniden deneniyor…'; esArayuz(); esYenidenDene(); });
  });
  peer.on('error', err => {
    ES.durum = 'hata'; ES.hata = esPeerHata(err); esArayuz();
    if (err.type !== 'browser-incompatible') esYenidenDene();
  });
  esArayuz();
  esZamanlayici();
}
function esYenidenDene() {
  const a = esAyarOku(); if (!a.aktif || !a.kod) return;
  ES.deneme++;
  if (ES.deneme > 40) { ES.hata += ' (yeniden deneme durdu)'; esArayuz(); return; }
  clearTimeout(ES.yeniden);
  ES.yeniden = setTimeout(() => { const b = esAyarOku(); if (b.aktif && b.kod && ES.durum !== 'acik') { const d = ES.deneme; esOyuncuKatil(b.kod); ES.deneme = d; } }, Math.min(15000, 3000 + ES.deneme * 1000));
}
function esOyuncuAyril() {
  esAyarYaz({ kod: (esAyarOku().kod || ''), aktif: false });
  clearTimeout(ES.yeniden);
  esKapat();
  ES.ini = null; ES.grup = null; ES.harita = null; if (typeof hrOyKapat === 'function') hrOyKapat();
  esArayuz();
}
function esOyuncuMesaj(m) {
  if (m.t === 'ch' && m.ch && typeof m.ch === 'object') {
    const yeni = Object.assign(yeniKarakter(), m.ch);
    yeni.esId = ch.esId; // karakter kimliği oyuncuda kalır
    const j = JSON.stringify(yeni);
    if (j !== JSON.stringify(ch)) { ch = yeni; ES.son.ch = j; kaydet(); ES.cizBekle = true; }
    esArayuz();
  } else if ((m.t === 'tpSaldiri' || m.t === 'tpTehdit' || m.t === 'tpSonuc' || m.t === 'tpFirsat' || m.t === 'tpMuttefik' || m.t === 'tpBilgi') && typeof tpOyMesaj === 'function') { tpOyMesaj(m);
  } else if ((m.t === 'harita' || m.t === 'haritaResim' || m.t === 'haritaParca' || m.t === 'gorsel') && typeof haritaOyMesaj === 'function') { haritaOyMesaj(m);
  } else if (m.t === 'zarIste' || m.t === 'zarIsteBitti') { if (typeof ziOyMesaj === 'function') ziOyMesaj(m);
  } else if (m.t === 'jetonRed') { if (typeof hrJetonRed === 'function') hrJetonRed(m);
  } else if (m.t === 'grup') { ES.grup = Array.isArray(m.liste) ? m.liste.slice(0, 30).map(x => ({ ad: String(x.ad || '').slice(0, 60), esId: x.esId ? String(x.esId) : null, bagli: !!x.bagli, can: Array.isArray(x.can) && x.can.length >= 2 ? x.can.slice(0, 3).map(n => +n || 0) : null, durumlar: Array.isArray(x.durumlar) ? x.durumlar.slice(0, 12).map(d => String(d).slice(0, 30)) : [] })).filter(x => x.ad) : []; if (typeof svPlanla === 'function') svPlanla();
  } else if (m.t === 'ini') { ES.ini = m.ini && Array.isArray(m.ini.liste) ? m.ini : null; if (typeof ekoIniKontrol === 'function') ekoIniKontrol(); if (typeof OZ !== 'undefined') { const adlar = ES.ini ? ES.ini.liste.map(x => x.ad) : []; const once = OZ.hedefler.length; OZ.hedefler = OZ.hedefler.filter(a => adlar.includes(a)); if (once !== OZ.hedefler.length) ozPanel(); } esArayuz(); }
  else if (m.t === 'isabet' && m.gid && typeof ozIsabetIsle === 'function') { const L = (m.sonuc || []).slice(0, 30).map(x => ({ ad: String(x.ad || '').slice(0, 60), vurdu: !!x.vurdu, kritik: !!x.kritik, kurtarma: !!x.kurtarma, basari: !!x.basari, yari: !!x.yari, toplam: Number.isFinite(+x.toplam) && x.toplam !== null ? +x.toplam : null, yet: typeof YETENEK_KISA !== 'undefined' && YETENEK_KISA[x.yet] ? x.yet : '', oto: String(x.oto || '').slice(0, 40), durumlar: Array.isArray(x.durumlar) ? x.durumlar.slice(0, 2).map(d => String(d).slice(0, 20)) : [] })); ozIsabetIsle(String(m.gid), L); const v = L.filter(x => x.vurdu).length; esBildirimGoster(L.some(x => x.kurtarma) ? `🛡 Kurtarma: ${L.map(x => x.ad + (x.toplam != null ? ` (${x.toplam})` : '') + (x.basari ? ' kurtardı' : ' kurtaramadı')).join(', ')}` : v ? `🎯 İsabet! Hasar zarını atın.` : '✗ Iskaladınız.'); }
  else if (m.t === 'zar' && m.x) { ES.masa.unshift(m.x); ES.masa = ES.masa.slice(0, 40); esArayuz(); }
  else if (m.t === 'masa' && Array.isArray(m.liste)) { ES.masa = m.liste.slice().reverse().slice(0, 40); esArayuz(); }
  else if (m.t === 'elden') { const x = { id: String(m.id || '').slice(0, 40), baslik: String(m.baslik || '').slice(0, 120), metin: String(m.metin || '').slice(0, 4000), g: /^g[0-9a-z]{4,40}$/.test(String(m.g || '')) ? String(m.g) : '' }; if (!x.baslik && !x.metin && !x.g) { esEldenKapat(); } else { ES.eller = (ES.eller || []).filter(y => y.id !== x.id); ES.eller.unshift(x); ES.eller = ES.eller.slice(0, 30); esEldenGoster(x); ES.masa.unshift({ kim: 'DM', ne: '📺 ' + (x.baslik || 'Bir şey gösteriyor'), detay: '', toplam: '' }); ES.masa = ES.masa.slice(0, 40); esArayuz(); } }
  else if (m.t === 'bildirim' && m.metin) { esBildirimGoster(String(m.metin).slice(0, 300)); ES.masa.unshift({ kim: 'DM', ne: String(m.metin).slice(0, 300), detay: '', toplam: '' }); ES.masa = ES.masa.slice(0, 40); esArayuz(); }
  else if (m.t === 'oy' && m.id && Array.isArray(m.secenekler)) { ES.oyO = { id: String(m.id), soru: String(m.soru || '').slice(0, 200), secenekler: m.secenekler.map(x => String(x).slice(0, 40)).slice(0, 6), secim: '' }; esBildirimGoster('🗳 DM soruyor: ' + ES.oyO.soru); esArayuz(); }
  else if (m.t === 'oyBitti') { if (ES.oyO && ES.oyO.id === m.id) ES.oyO = null; esArayuz(); }
  else if (m.t === 'defter' && Array.isArray(m.liste)) { const once = (ES.defter || []).length; ES.defter = m.liste.slice(0, 300).map(x => ({ tur: String(x.tur || 'not'), ad: String(x.ad || '').slice(0, 120), acik: String(x.acik || '').slice(0, 4000), durum: String(x.durum || ''), g: /^g[0-9a-z]{4,30}$/.test(x.g || '') ? x.g : '' })); if (ES.defter.length > once && once) esBildirimGoster('📖 Bildiklerimiz güncellendi'); esArayuz(); const p = document.getElementById('es-panel'); if (p && !p.hidden && ES.panelDefter) { const ae = document.activeElement; if (ae && ae.matches && ae.matches('[data-es-dfara]')) esDfListeYenile(); else p.querySelector('.es-ic').innerHTML = esDefterHTML(); } }
  else if (m.t === 'kuralHata') {
    const ad = v => v === '2024' ? '5.5 (2024)' : '2014';
    clearTimeout(ES.yeniden); esAyarYaz({ kod: ES.kod, aktif: false }); esKapat(true); ES.ini = null; ES.grup = null; ES.harita = null; if (typeof hrOyKapat === 'function') hrOyKapat();
    ES.katiliyor = false; ES.kuralHata = { kural: m.kural === '2024' ? '2024' : '2014', kod: ES.kod };
    ES.hata = `Oturuma katılamadın: DM bu oturumu ${ad(m.kural)} kurallarıyla açtı, karakterin ise ${ad(m.karakter)} karakteri. Aşağıdaki düğmeyle çevirebilir ya da o sürümde başka bir karakter seçebilirsin.`;
    esArayuz(); esPanelAc();
  }
  else if (m.t === 'kapandi') { esAyarYaz({ kod: ES.kod, aktif: false }); esKapat(); ES.hata = 'DM oturumu kapattı.'; ES.ini = null; ES.grup = null; ES.harita = null; if (typeof hrOyKapat === 'function') hrOyKapat(); esArayuz(); }
}
function esOyuncuTik() {
  if (ES.durum !== 'acik' || !ES.conn) return;
  if (ES._surumConn !== ES.conn) { ES._surumConn = ES.conn; esGonder(ES.conn, { t: 'surum', v: esSurum(), ad: ch.ad || '' }); }
  if (!ch.esId) { ch.esId = esId(); kaydet(); }
  const j = JSON.stringify(ch);
  if (ES.son.ch !== j) { ES.son.ch = j; esGonder(ES.conn, { t: 'ch', ch }); }
  if (ES.cizBekle && !document.querySelector('#modal:not([hidden])')) { ES.cizBekle = false; esOdakKoru(() => ciz(true)); }
}

/* ================================================================ ORTAK */
function esKapat(sessiz) {
  try { if (ES.conn) ES.conn.close(); } catch (e) { /* yok */ }
  try { if (ES.peer) ES.peer.destroy(); } catch (e) { /* yok */ }
  ES.peer = null; ES.conn = null; ES.baglantilar.clear(); ES.son = {};
  if (typeof GR !== 'undefined') GR.istenen = {}; if (typeof HR !== 'undefined') { HR.istenen = ''; HR.bekleyen = {}; } // yeniden bağlanınca yarım kalan resimler hemen istensin
  ES.durum = 'kapali';
  if (!sessiz) esArayuz();
}
function esZamanlayici() {
  if (ES.zamanlayici) return;
  ES.zamanlayici = setInterval(() => { try { if (ES.dmMi) esDmTik(); else esOyuncuTik(); } catch (e) { console.error(e); } }, 500);
}

/* ---------------------------------------------------------------- arayüz */
function esDugmeYazi() {
  if (ES.durum === 'acik') return ES.dmMi ? `🌐 Oda ${esc(dm.esOda)} · ${[...ES.baglantilar.values()].filter(b => b.esId).length} oyuncu` : `🟢 Bağlı · ${esc(ES.kod || '')}`;
  if (ES.durum === 'baglaniyor') return '🌐 Bağlanıyor…';
  if (ES.durum === 'hata') return '🔴 Çevrimiçi oturum';
  return ES.dmMi ? '🌐 Çevrimiçi oturum' : '🌐 Oturuma katıl';
}
function esPanelHTML() {
  const yardim = '<p class="es-not">Hesap gerekmez, yalnızca internet gerekir. Bilgiler yalnızca bu odadaki kişilerle paylaşılır.</p>';
  if (ES.dmMi) {
    if (ES.durum === 'kapali' || (ES.durum === 'hata' && !dm.esAcik)) {
      return `<h3>🌐 Çevrimiçi oturum</h3>${ES.hata ? `<p class="es-hata">${esc(ES.hata)}</p>` : ''}
        <p>Oturumu başlatın, çıkan <b>davet bağlantısını</b> oyunculara gönderin. Bağlantıya tıklayan oyuncu karakterini seçip katılır; kartı panele kendiliğinden gelir.</p>
        <div class="es-kural"><b>Oturumun kuralları</b><div class="es-kural-dg">${['2014', '2024'].map(v => `<button type="button" class="dugme${dmKural() === v ? ' ana' : ''}" data-dm-kural="${v}" aria-pressed="${dmKural() === v}">${kuralAdi(v)}</button>`).join('')}</div><small>Yalnızca ${kuralAdi(dmKural())} karakterleri oynayabilir; öbür sürümle gelen oyuncu katılırken karakterini tek tıkla çevirebilir.</small></div>
        <button class="dugme ana" data-es="dmBaslat">Oturumu başlat</button>${dm.esOda ? ` <button class="dugme" data-es="dmBaslatEski">Önceki kodla aç (${esc(dm.esOda)})</button>` : ''}${yardim}`;
    }
    const oyuncular = [...ES.baglantilar.values()].filter(b => b.esId).map(b => { const k = esDmKarakter(b.esId); return `<li>🟢 ${esc(k ? k.ch.ad || 'Adsız' : 'Bağlanıyor…')}</li>`; }).join('');
    return `<h3>🌐 Çevrimiçi oturum</h3>
      ${ES.durum === 'acik' ? `<p>Oyunculara bu bağlantıyı gönderin:</p><p><button class="dugme ana" data-es="davet">🔗 Davet bağlantısını kopyala</button></p><p>ya da oda kodunu söyleyin:</p><div class="es-kod">${esc(dm.esOda)}</div><button class="dugme kucuk" data-es="kopyala">Kodu kopyala</button>` : `<p>${ES.durum === 'baglaniyor' ? 'Oda açılıyor…' : ''}</p>`}
      ${ES.hata ? `<p class="es-hata">${esc(ES.hata)}</p>` : ''}
      <div class="es-kural"><b>Oturumun kuralları</b><div class="es-kural-dg">${['2014', '2024'].map(v => `<button type="button" class="dugme${dmKural() === v ? ' ana' : ''}" data-dm-kural="${v}" aria-pressed="${dmKural() === v}">${kuralAdi(v)}</button>`).join('')}</div><small>Yalnızca ${kuralAdi(dmKural())} karakterleri oynayabilir; öbür sürümle gelen oyuncu katılırken karakterini tek tıkla çevirebilir.</small></div>
      <h4>Bağlı oyuncular</h4><ul class="es-liste">${oyuncular || '<li><small>Henüz kimse bağlanmadı.</small></li>'}</ul>
      ${oyuncular || ES.oy ? esOyHTML() : ''}
      <details class="es-ayarlar"${ES.ayarAcik ? ' open' : ''}><summary data-es="ayarAc">⚙ Oturum ayarları</summary>
      <label class="es-sec"><input type="checkbox" data-es-ayar="otoHasar"${dm.esOtoHasar !== false ? ' checked' : ''}> Oyuncuların hedefli hasarını kendiliğinden uygula (zar kaydındaki ↶ ile geri alınır)</label>
      <label class="es-sec"><input type="checkbox" data-es-ayar="direncOto"${dm.direncOto !== false ? ' checked' : ''}> Yaratıkların direnç, bağışıklık ve zayıflığını, oyuncuların kalıcı dirençlerini hasara kendiliğinden yansıt</label>
      <label class="es-sec"><input type="checkbox" data-es-ayar="canGoster"${dm.esCanGoster ? ' checked' : ''}> Canavarların canını oyunculara göster (inisiyatif ve harita)</label>
      <label class="es-sec"><input type="checkbox" data-es-ayar="turKurali"${dm.turKurali !== false ? ' checked' : ''}> Tur kurallarını uygula (sırası olmayan / eylemi, hareketi bitmiş oyuncu saldıramaz, büyü yapamaz, yürüyemez)</label>
      <label class="es-sec"><input type="checkbox" data-es-ayar="zarGoster"${dm.esZarGoster ? ' checked' : ''}> Kendi zar atışlarımı (canavar saldırıları vb.) oyunculara göster</label>
      <p class="es-not">Kapalıyken oyuncular yalnızca kendi atışlarını, diğer oyuncuların atışlarını ve kendileriyle ilgili satırları görür.</p></details>
      <button class="dugme" data-es="dmKapat">Oturumu kapat</button>${yardim}`;
  }
  const a = esAyarOku();
  if (ES.durum === 'acik') {
    return `<h3>🟢 Oturuma bağlı</h3><p>Oda: <b>${esc(ES.kod)}</b> · Karakter: <b>${esc(ch.ad || 'Adsız')}</b></p>
      <p>CP, yuvalar, kaynaklar ve zarlarınız DM ile anında eşitlenir. DM'in verdiği hasar ve durumlar sayfanıza işlenir.</p>
      <button class="dugme" data-es="ayril">Oturumdan ayrıl</button>${yardim}`;
  }
  return `<h3>🌐 Oturuma katıl</h3>${ES.hata ? `<p class="es-hata">${esc(ES.hata)}</p>` : ''}
    ${ES.kuralHata ? `<p><button class="dugme ana" data-es="cevir">🔄 Karakterimi ${ES.kuralHata.kural === '2024' ? "5.5 (2024)'e" : "2014'e"} çevir ve katıl</button></p><p class="es-not">Öbür sürümde olmayan seçimlerin yerine sınıfına uygun olanlar konur; sonra değiştirebilirsin.</p>` : ''}
    ${typeof sadeKatilHTML === 'function' ? sadeKatilHTML() : ''}
    <p>DM'in verdiği 6 karakterlik oda kodunu yaz:</p>
    <div class="es-satir"><input id="es-kod" maxlength="7" placeholder="ör. K7M2QX" value="${esc((typeof SADE !== 'undefined' && SADE.oda) || a.kod || '')}" autocomplete="off" autocapitalize="characters" aria-label="Oda kodu"><button class="dugme${ES.kuralHata ? '' : ' ana'}" data-es="katil">Katıl</button></div>
    ${ES.durum === 'baglaniyor' ? '<p>Bağlanıyor…</p>' : ''}${ES.durum === 'hata' && a.aktif ? '<button class="dugme" data-es="ayril">Denemeyi bırak</button>' : ''}${yardim}`;
}
function esIniSatir(x, i, I) {
  const hedef = typeof OZ !== 'undefined' && OZ.hedefler.includes(x.ad);
  const can = x.can ? `<span class="es-can" title="${+x.can[0]}/${+x.can[1]} CP"><span style="width:${Math.max(0, Math.min(100, x.can[0] / (x.can[1] || 1) * 100))}%"></span></span><small>${+x.can[0]}/${+x.can[1]}</small>` : (x.saglik ? ` <i>${esc(x.saglik)}</i>` : '');
  return `<li class="${i === I.sira ? 'sirada' : ''}${x.esId && x.esId === ch.esId ? ' ben' : ''}${hedef ? ' hedefte' : ''}${x.oyuncu ? ' oyuncu' : ' canavar'}" data-es="hedef" data-ad="${esc(x.ad)}" title="Hedef olarak seç / bırak"><span class="es-ini-no">${i === I.sira ? '▶' : i + 1}</span><span class="es-ini-ad">${hedef ? '🎯 ' : ''}${esc(x.ad)}</span>${x.deger != null ? `<span class="es-ini-deger">${+x.deger}</span>` : ''}${can}${(x.durumlar || []).map(d => ` <span class="es-etiket">${esc(d)}</span>`).join('')}</li>`;
}
/* telefonda liste haritanın yarısını kapatır: kapalı başlar */
function esIniKapali() { return ES.iniKapali === undefined ? innerWidth <= 820 : !!ES.iniKapali; }
function esIniYan() {
  let p = document.getElementById('es-ini-yan');
  const I = ES.ini;
  if (!I || !I.liste.length) { if (p) p.remove(); return; }
  if (!p) { p = document.createElement('div'); p.id = 'es-ini-yan'; document.body.appendChild(p); }
  const kapali = esIniKapali();
  p.classList.toggle('kapali', !!kapali);
  p.innerHTML = `<div class="es-ini-yan-ust"><b>⚔ İnisiyatif</b> <small>Tur ${+I.tur || 1}</small><button type="button" class="es-kucult" data-es="iniKucult" title="${kapali ? 'Aç' : 'Küçült'}">${kapali ? '▸' : '▾'}</button></div>${kapali ? '' : `<ol class="es-ini-dikey">${I.liste.map((x, i) => esIniSatir(x, i, I)).join('')}</ol><small class="es-not">Bir ada tıklayın: hedef seçilir.</small>`}`;
}
function esIniHTML() {
  const I = ES.ini; if (!I || !I.liste.length) return '';
  const sira = I.liste[I.sira] || {};
  const benim = sira.esId && sira.esId === ch.esId;
  const sonraki = I.liste[(I.sira + 1) % I.liste.length] || {};
  return `<div class="es-ini${benim ? ' sende' : ''}">
    <div class="es-ini-ust">${benim ? '🔔 <b>Sıra sende!</b>' : `⚔ Sıra: <b>${esc(sira.ad || '—')}</b>`} <small>Tur ${+I.tur || 1} · Sonra: ${esc(sonraki.ad || '—')}</small></div>
  </div>`;
}
function esArayuz() {
  // araç çubuğu düğmeleri
  const yerler = ES.dmMi ? ['#sekmeler'] : ['#araclar', '#onizleme-araclar'];
  yerler.forEach(sec => {
    const kap = document.querySelector(sec); if (!kap) return;
    let d = kap.querySelector('.es-dugme');
    if (!d) { d = document.createElement('button'); d.type = 'button'; d.className = 'dugme es-dugme'; d.dataset.es = 'panel'; kap.appendChild(d); }
    d.innerHTML = esDugmeYazi();
    d.classList.toggle('bagli', ES.durum === 'acik'); d.classList.toggle('hatali', ES.durum === 'hata');
  });
  const p = document.getElementById('es-panel');
  if (p && !p.hidden && !ES.panelDefter && !ES.panelNot) { const ae = document.activeElement; const ac = ae && p.contains(ae) && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA'); if (!ac) p.querySelector('.es-ic').innerHTML = esPanelHTML(); }
  if (!ES.dmMi) esOyuncuSerit();
}
function esOyuncuSerit() {
  let s = document.getElementById('es-serit');
  const bagli = ES.durum === 'acik' || (ES.durum === 'hata' && esAyarOku().aktif);
  if (!bagli) { if (s) s.remove(); esIniYan(); document.title = document.title.replace(/^🔔 /, ''); return; }
  if (!s) { s = document.createElement('div'); s.id = 'es-serit'; document.body.appendChild(s); }
  const I = ES.ini; const benim = I && I.liste[I.sira] && I.liste[I.sira].esId === ch.esId;
  const d = { durumlar: ((ch.oyun || {}).durumlar || []).map(String), yorgunluk: +(ch.oyun || {}).yorgunluk || 0 };
  const acik = s.dataset.acik === '1';
  s.innerHTML = `<div class="es-serit-ust">
      <span class="es-nokta ${ES.durum === 'acik' ? 'yesil' : 'kirmizi'}"></span>
      ${I ? esIniHTML() : `<span>${ES.durum === 'acik' ? 'Oturuma bağlı' : esc(ES.hata || 'Bağlantı yok')}</span>`}
      ${(d.durumlar || []).length || d.kons || d.yorgunluk ? `<div class="es-durumlar">${(d.durumlar || []).map(x => `<span class="es-etiket" title="${esc((typeof DURUM_ACIKLAMA !== 'undefined' && DURUM_ACIKLAMA[x]) || '')}">${esc(x)}</span>`).join('')}${d.yorgunluk ? `<span class="es-etiket">Yorgunluk ${+d.yorgunluk}</span>` : ''}</div>` : ''}
      ${benim ? '<button type="button" class="dugme kucuk ana" data-es="siraBitti" title="DM\'e sıranızın bittiğini bildirir; inisiyatif sıradakine geçer">✔ Sıramı bitirdim</button>' : ''}
      ${ES.harita ? '<button type="button" class="dugme kucuk" data-es="harita">🗺 Harita</button>' : ''}
      ${(ES.defter || []).length ? `<button type="button" class="dugme kucuk" data-es="defter">📖 Bildiklerimiz (${ES.defter.length})</button>` : ''}
      <button type="button" class="dugme kucuk" data-es="masa">${acik ? '▲' : '▼'} Masa kaydı${ES.masa.length ? ` (${ES.masa.length})` : ''}</button>
    </div>
    ${ES.oyO ? `<div class="es-oy">🗳 <b>${esc(ES.oyO.soru)}</b> ${ES.oyO.secenekler.map(x => `<button type="button" class="dugme kucuk${ES.oyO.secim === x ? ' ana' : ''}" data-es="oyVer" data-secim="${esc(x)}">${esc(x)}</button>`).join(' ')}${ES.oyO.secim ? ' <small>oyunuz gönderildi (değiştirebilirsiniz)</small>' : ''}</div>` : ''}
    ${acik ? `<ul class="es-masa">${ES.masa.map(x => `<li class="${x.nat === 20 ? 'nat20' : x.nat === 1 ? 'nat1' : ''}"><b>${esc(x.kim)}</b> · ${esc(x.ne)} <span class="es-toplam">${esc(x.toplam)}</span><div><small>${esc(x.detay)}</small></div></li>`).join('') || '<li><small>Henüz atış yok.</small></li>'}</ul>` : ''}`;
  esIniYan(); if (typeof hrOyYenile === 'function') hrOyYenile();
  const baslik = document.title.replace(/^🔔 /, '');
  document.title = (benim ? '🔔 ' : '') + baslik;
}
function esDefterHTML() {
  const TUR = { elden: '📺 DM\'in gösterdikleri', yer: '🏰 Yerler', npc: '🧑 Kişiler', gorev: '📜 Görevler', fraksiyon: '⚑ Fraksiyonlar', esya: '💎 Eşyalar', not: '📝 Notlar' };
  const DUR = { aktif: 'aktif', tamam: 'tamamlandı', basarisiz: 'başarısız', beklemede: 'beklemede' };
  const F = ES.dfF = ES.dfF || { tur: '', ara: '' };
  const T = (ES.eller || []).map(x => ({ tur: 'elden', ad: x.baslik || 'Gösterilen', acik: x.metin, g: x.g, durum: '' })).concat(ES.defter || []);
  const ara = (F.ara || '').toLocaleLowerCase('tr-TR').trim();
  const L = T.filter(y => (!F.tur || (F.tur === 'aktif' ? y.tur === 'gorev' && y.durum === 'aktif' : y.tur === F.tur)) && (!ara || (y.ad + ' ' + y.acik).toLocaleLowerCase('tr-TR').includes(ara)));
  const bol = Object.entries(TUR).map(([k, v]) => { const x = L.filter(y => y.tur === k); return x.length ? `<h4>${v}</h4>${x.map(y => `<div class="es-df"><b>${esc(y.ad)}</b>${y.durum ? ` <small class="df-durum ${esc(y.durum)}">${esc(DUR[y.durum] || y.durum)}</small>` : ''}${y.g ? (GR.depo[y.g] ? `<img class="es-df-gorsel" src="${GR.depo[y.g]}" alt="">` : (grIste(y.g), '<span class="es-df-gorsel bos">🖼</span>')) : ''}<div>${esc(y.acik).replace(/\[\[([^\]]{1,80})\]\]/g, '<b>$1</b>').replace(/\n/g, '<br>')}</div></div>`).join('')}` : ''; }).join('');
  if (ES.dfSadeceListe) return bol || (T.length ? '<p class="es-not">Bu filtreye uyan kayıt yok.</p>' : '<p>Henüz paylaşılan bilgi yok.</p>');
  const say = k => k === 'aktif' ? T.filter(y => y.tur === 'gorev' && y.durum === 'aktif').length : k ? T.filter(y => y.tur === k).length : T.length;
  const cip = (k, ad) => { const n = say(k); return n || !k ? `<button type="button" class="es-df-cip${F.tur === k ? ' secili' : ''}" data-es-dft="${k}">${ad} <small>${n}</small></button>` : ''; };
  return `<h3>📖 Bildiklerimiz</h3><p class="es-not">DM'in sizinle paylaştığı kampanya bilgileri. DM güncelledikçe burası da güncellenir.</p>${T.length ? `<div class="es-df-filtre"><input type="search" data-es-dfara value="${esc(F.ara || '')}" placeholder="🔍 Ara: ad ya da bilgi…" aria-label="Bildiklerimizde ara"><div class="es-df-cipler">${cip('', 'Hepsi')}${cip('aktif', '⏳ Açık görevler')}${Object.entries(TUR).map(([k, v]) => cip(k, v)).join('')}</div></div>` : ''}<div class="es-df-liste">${bol || (T.length ? '<p class="es-not">Bu filtreye uyan kayıt yok.</p>' : '<p>Henüz paylaşılan bilgi yok.</p>')}</div>`;
}
/* Bildiklerimiz: arama ve tür süzgeci (yalnızca liste yenilenir, yazarken odak kaybolmaz) */
function esDfListeYenile() { const l = document.querySelector('#es-panel .es-df-liste'); if (!l) return; ES.dfSadeceListe = true; try { l.innerHTML = esDefterHTML(); } finally { ES.dfSadeceListe = false; } }
document.addEventListener('input', e => { if (!e.target.matches || !e.target.matches('[data-es-dfara]')) return; ES.dfF = ES.dfF || { tur: '', ara: '' }; ES.dfF.ara = e.target.value; esDfListeYenile(); });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-es-dft]'); if (!b) return; ES.dfF = ES.dfF || { tur: '', ara: '' }; ES.dfF.tur = b.dataset.esDft; document.querySelectorAll('#es-panel [data-es-dft]').forEach(x => x.classList.toggle('secili', x === b)); esDfListeYenile(); });
/* oyuncu: DM'in gösterdiği not / görsel (el notu) */
function esEldenGoster(x) {
  let d = document.getElementById('es-elden');
  if (!d) { d = document.createElement('div'); d.id = 'es-elden'; d.innerHTML = '<div class="el-kutu" role="dialog" aria-modal="true"><button type="button" class="es-kapat" data-el-kapat aria-label="Kapat">×</button><div class="el-ic"></div></div>'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-el-kapat]')) esEldenKapat(); }); }
  ES.elAcik = x; d.hidden = false;
  const img = x.g ? (GR.depo[x.g] ? `<img src="${GR.depo[x.g]}" alt="${esc(x.baslik)}">` : (grIste(x.g), '<div class="el-bekle">🖼 Görsel yükleniyor…</div>')) : '';
  d.querySelector('.el-ic').innerHTML = `<small class="el-ust">📺 DM gösteriyor</small>${x.baslik ? `<h2>${esc(x.baslik)}</h2>` : ''}${img}${x.metin ? `<div class="el-metin">${esc(x.metin).replace(/\n/g, '<br>')}</div>` : ''}<p class="es-not">Bu not "📖 Bildiklerimiz" içinde de saklanır.</p>`;
}
function esEldenKapat() { const d = document.getElementById('es-elden'); if (d) d.hidden = true; ES.elAcik = null; }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && ES.elAcik) esEldenKapat(); });
function esPanelAc() {
  let p = document.getElementById('es-panel');
  if (!p) {
    p = document.createElement('div'); p.id = 'es-panel'; p.hidden = true;
    p.innerHTML = '<div class="es-kutu"><button type="button" class="es-kapat" data-es="kapat" aria-label="Kapat">×</button><div class="es-ic"></div></div>';
    document.body.appendChild(p);
  }
  p.hidden = false; p.querySelector('.es-ic').innerHTML = esPanelHTML();
  const g = document.getElementById('es-kod'); if (g) g.focus();
}

document.addEventListener('click', e => {
  const p = document.getElementById('es-panel');
  if (p && !p.hidden && e.target === p) { p.hidden = true; return; }
  const t = e.target.closest('[data-es]'); if (!t) return;
  switch (t.dataset.es) {
    case 'panel': ES.panelDefter = false; esPanelAc(); return;
    case 'kapat': p.hidden = true; return;
    case 'dmBaslat': esDmBaslat(esKodUret()); break;
    case 'dmBaslatEski': esDmBaslat(dm.esOda); break;
    case 'dmKapat': if (confirm('Çevrimiçi oturum kapatılsın mı? Oyuncuların bağlantısı kesilir.')) esDmKapat(); break;
    case 'kopyala': try { navigator.clipboard.writeText(dm.esOda); t.textContent = 'Kopyalandı ✓'; } catch (er) { /* yok */ } return;
    case 'davet': try { navigator.clipboard.writeText(davetBaglantisi()).then(() => { t.textContent = 'Kopyalandı ✓ Oyunculara gönderin'; }, () => prompt('Bağlantıyı kopyalayın:', davetBaglantisi())); } catch (er) { prompt('Bağlantıyı kopyalayın:', davetBaglantisi()); } return;
    case 'ayarAc': ES.ayarAcik = !t.parentNode.open; return;
    case 'cevir': { const h = ES.kuralHata; if (!h) return; ES.kuralHata = null; kuralDegistir(ch, h.kural); if (typeof sadeDoldur === 'function') sadeDoldur(ch); ciz(true); ES.katiliyor = true; esOyuncuKatil(h.kod); break; }
    case 'karakterYap': p.hidden = true; hizliAc(); return;
    case 'katil': ES.katiliyor = true; esOyuncuKatil((document.getElementById('es-kod') || {}).value); break;
    case 'ayril': esOyuncuAyril(); break;
    case 'defter': esPanelAc(); ES.panelDefter = true; document.querySelector('#es-panel .es-ic').innerHTML = esDefterHTML(); return;
    case 'siraBitti': esGonder(ES.conn, { t: 'siraBitti' }); t.disabled = true; t.textContent = 'Bildirildi…'; return;
    case 'oyVer': if (ES.oyO) { ES.oyO.secim = t.dataset.secim; esGonder(ES.conn, { t: 'oyCevap', id: ES.oyO.id, secim: ES.oyO.secim }); esOyuncuSerit(); } return;
    case 'oySor': esOySor(); break;
    case 'oyBitir': esOyBitir(); break;
    case 'hedef': { const a = t.dataset.ad; OZ.hedefler = OZ.hedefler.includes(a) ? OZ.hedefler.filter(x => x !== a) : [...OZ.hedefler, a].slice(-30); esOyuncuSerit(); ozPanel(); return; }
    case 'harita': if (typeof hrOyAc === 'function') hrOyAc(); return;
    case 'iniKucult': ES.iniKapali = !esIniKapali(); esIniYan(); return;
    case 'masa': { const s = document.getElementById('es-serit'); if (s) s.dataset.acik = s.dataset.acik === '1' ? '' : '1'; esOyuncuSerit(); return; }
    default: return;
  }
  esArayuz();
  if (p && !p.hidden) p.querySelector('.es-ic').innerHTML = esPanelHTML();
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'es-kod') { e.preventDefault(); ES.katiliyor = true; esOyuncuKatil(e.target.value); const p = document.getElementById('es-panel'); if (p) p.querySelector('.es-ic').innerHTML = esPanelHTML(); } });
document.addEventListener('change', e => {
  if (e.target.dataset.esAyar === 'direncOto') { dm.direncOto = e.target.checked; dmKaydet(); }
  if (e.target.dataset.esAyar === 'otoHasar') { dm.esOtoHasar = e.target.checked; dmKaydet(); }
  if (e.target.dataset.esAyar === 'zarGoster') { dm.esZarGoster = e.target.checked; dmKaydet(); }
  if (e.target.dataset.esAyar === 'turKurali') { dm.turKurali = e.target.checked; dmKaydet(); document.querySelectorAll('[data-es-ayar="turKurali"]').forEach(x => { x.checked = dm.turKurali; }); }
  if (e.target.dataset.esAyar === 'canGoster') { dm.esCanGoster = e.target.checked; dmKaydet(); document.querySelectorAll('[data-es-ayar="canGoster"]').forEach(x => { x.checked = dm.esCanGoster; }); if (typeof hrDmYenile === 'function') hrDmYenile(); }
});

/* oyuncunun kendi zarlarını DM'e gönder */
if (!ES.dmMi && typeof OZ !== 'undefined') OZ.hedefBilgi = () => (ES.ini && ES.ini.liste) || [];
if (!ES.dmMi && typeof ozEkle === 'function') {
  const _ozEkle = ozEkle;
  // eslint-disable-next-line no-global-assign
  ozEkle = function (g) {
    _ozEkle(g);
    if (ES.durum === 'acik' && ES.conn) {
      const nat = g.sinif === 'nat20' ? 20 : g.sinif === 'nat1' ? 1 : null;
      const satir = { kim: ch.ad || 'Ben', ne: String(g.ad || 'Atış'), detay: esMetin(g.detay), toplam: g.toplam ?? '', nat };
      esGonder(ES.conn, { t: 'zar', ad: satir.ne, detay: satir.detay, toplam: satir.toplam, nat, renk: (typeof ZG !== 'undefined' && ZG.ayar.renk) || '', gid: g.gid || '', hedef: g.hedef || [], saldiri: g.saldiri || null, hasar: typeof g.hasar === 'number' ? g.hasar : null, kaynak: g.kaynak || '', parca: g.parca || null, silah: g.silah || null, yoksay: g.yoksay || '', kurtarma: (typeof tpKurtarmaSon === 'function' ? tpKurtarmaSon(g) : g.kurtarma) || null, durumVer: g.durumVer || null, dot: g.dot || null });
      ES.masa.unshift(satir); ES.masa = ES.masa.slice(0, 40); esOyuncuSerit();
    }
  };
}

/* oyuncu dinlenince DM'e haber ver */
function esDinlenmeBildir(tur) {
  if (ES.dmMi || ES.durum !== 'acik' || !ES.conn) return;
  const o = ch.oyun || {};
  esGonder(ES.conn, { t: 'dinlenme', tur, cp: o.hp ?? '', canZari: o.canZari ?? '' });
  ES.masa.unshift({ kim: ch.ad || 'Ben', ne: tur === 'uzun' ? 'Uzun dinlenme yaptı' : 'Kısa dinlenme yaptı', detay: '', toplam: tur === 'uzun' ? '🌙' : '☕' });
  ES.masa = ES.masa.slice(0, 40); esOyuncuSerit();
}
if (!ES.dmMi && typeof uzunDinlenme === 'function' && typeof kisaDinlenme === 'function') {
  const _uzun = uzunDinlenme, _kisa = kisaDinlenme;
  // eslint-disable-next-line no-global-assign
  uzunDinlenme = function () { const r = _uzun.apply(this, arguments); esDinlenmeBildir('uzun'); return r; };
  // kısa dinlenme sonunda bilgi penceresi açılır; DM beklemesin diye önce haber verilir
  // eslint-disable-next-line no-global-assign
  kisaDinlenme = function () { esDinlenmeBildir('kisa'); return _kisa.apply(this, arguments); };
}

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    esArayuz();
    if (ES.dmMi) { if (dm.esAcik && dm.esOda) esDmBaslat(dm.esOda); }
    else { const a = esAyarOku(); if (a.aktif && a.kod && !new URLSearchParams(location.search).has('ornek')) esOyuncuKatil(a.kod); }
  }, 50);
});
