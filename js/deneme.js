/* DM: deneme savaşı. Hazır iki karakter, üç goblin ve küçük bir odayla adım adım alıştırma.
   Başlarken DM'in kendi verisi dm.deneme.yedek içine konur, bitince aynen geri gelir (sayfa yenilense de). */
'use strict';

const DN_ALAN = ['ini', 'karakterler', 'harita', 'sahneAktif', 'sahneYayin', 'kisiSahne', 'kayit', 'masaPop', 'karsekme', 'karsSekme'];
const DN = { an: '' };
function dnKarakterler() {
  const a = ornekKarakter(), b = yeniKarakter();
  Object.assign(b, { ad: 'Borka Taşkıran', oyuncu: 'Örnek Oyuncu', xp: '900', seviye: 3, irk: 'dwarf', altirk: 'mountain', sinif: 'fighter', altsinif: 'champion', arkaplan: 'soldier', yontem: 'standard', puanlar: { STR: 15, DEX: 12, CON: 14, INT: 8, WIS: 13, CHA: 10 }, zirh: 'Chain mail', kalkan: true, silahlar: ['Longsword', 'Handaxe'], ekipman: 'Kâşif çantası' });
  return [b, a].map(c => {
    if (dmKural() === '2024') { kuralDegistir(c, '2024'); const L = (ARKAPLANLAR[c.arkaplan] || {}).yetenekler || [], iki = L.includes('INT') ? 'INT' : L[0]; if (iki) c.apBonus = { tur: '21', iki, bir: L.find(y => y !== iki) }; }
    return { id: yeniId(), ch: c, durumlar: [], kons: false, dmNot: '' };
  });
}
function dnBasla() {
  if (dm.deneme) { dm.sekme = 'masa'; ciz(); return; }
  if (ES.durum === 'acik' || dm.esAcik) { alert('Deneme savaşı tek başınıza alıştırma içindir. Önce çevrimiçi oturumu kapatın.'); return; }
  const y = yaratikBul('Goblin'); if (!y) { alert('Deneme için gereken yaratık bulunamadı.'); return; }
  const yedek = {}; DN_ALAN.forEach(k => { if (dm[k] !== undefined) yedek[k] = JSON.parse(JSON.stringify(dm[k])); });
  const K = dnKarakterler();
  dm.karakterler = K; dm.sahneAktif = ''; dm.sahneYayin = ''; dm.kisiSahne = {}; dm.kayit = []; dm.masaPop = '';
  const bonus = yIni(y);
  dm.ini = { liste: [...[1, 2, 3].map(n => ({ ad: `Goblin ${n}`, deger: n === 1 ? 18 : 11, bonus, hp: y.hp, maxhp: y.hp, zs: y.zs, not: '', yad: 'Goblin', durumlar: [] })), { ad: K[0].ch.ad, deger: 15, bonus: 1, kid: K[0].id }, { ad: K[1].ch.ad, deger: 9, bonus: 2, kid: K[1].id }], sira: 0, tur: 1, sureler: [] }; iniSirala();
  dm.harita = null; const H = hrDm(); const d = (x1, y1, x2, y2, o) => Object.assign({ id: 'dn' + x1 + y1 + x2 + y2, x1, y1, x2, y2 }, o);
  Object.assign(H, { hucre: 60, duvarlar: [d(6, 5, 24, 5), d(6, 15, 24, 15), d(6, 5, 6, 15), d(24, 5, 24, 15), d(15, 5, 15, 9), d(15, 9, 15, 10, { k: true, a: true }), d(15, 10, 15, 15)], konum: { [K[0].ch.ad]: [12, 9], [K[1].ch.ad]: [9, 11], 'Goblin 1': [17, 9], 'Goblin 2': [19, 7], 'Goblin 3': [20, 12] }, npcJeton: [], bekleyen: [] });
  dm.deneme = { yedek, adim: 0, sekme: dm.sekme }; dm.sekme = 'masa'; dnTazeleHarita(); dnAdimBasla(); dmKaydet(); ciz(); dnCiz();
}
function dnTazeleHarita() { if (HR.dmKok) { HR.dmKok._g = null; HR.dmKok._ok = ''; if (HR.dmKok._cs) HR.dmKok._cs.clear(); } if (typeof HS !== 'undefined') { HS.sonKonum = ''; HS.gorA = ''; HS.arr = null; } GA.yigin = []; GA.son = null; }
function dnBitir() {
  const D = dm.deneme; if (!D) return; DN_ALAN.forEach(k => { if (D.yedek[k] === undefined) delete dm[k]; else dm[k] = D.yedek[k]; });
  dm.karakterler = dm.karakterler || []; dm.ini = dm.ini || { liste: [], sira: 0, tur: 1 }; dm.kayit = dm.kayit || []; dm.sekme = D.sekme || 'grup'; delete dm.deneme;
  /* deneme sırasında başka sahne açıldıysa asıl haritanın resmi geri yüklenir */
  const H = dm.harita, s = shAktif(); if (H && H.resimId && HR.resimId !== H.resimId && s && s.g && GR.depo[s.g]) { HR.resim = GR.depo[s.g]; HR.resimId = H.resimId; try { hrResimSakla(H.resimId, HR.resim); } catch (e) { /* yok */ } }
  dnTazeleHarita(); dmKaydet(); ciz(); dnCiz();
}
/* [başlık, metin, tamam mı?(başlangıç durumu)] */
const DN_ADIM = [
  ['Jeton taşıyın', 'Sıra Goblin 1\'de. Jetonunu Borka\'nın (BT) yanına sürükleyin. Tıkladıktan sonra ok tuşlarıyla da yürütebilirsiniz.', b => JSON.stringify(hrDm().konum) !== b.konum],
  ['Hedef seçin', 'Borka\'nın jetonuna tıklayın. Çerçevesi kırmızıya döner ve soldaki <b>Hedef</b> kutusunda adı seçilir.', () => /^k:/.test(dm.ini.sonHedef || '')],
  ['Saldırın', 'Solda, sıra listesinin altındaki <b>Pala</b> düğmesine basın. İsabet ederse hasar Borka\'nın canından kendiliğinden düşer.', b => dm.kayit.slice(0, dm.kayit.length - b.kayit).some(x => x.nat !== undefined)],
  ['Sırayı ilerletin', 'Soldaki <b>Sıradaki ▶</b> düğmesine basın. Oyuncular saldırılarını kendi ekranlarından atar; siz yaratıkları oynatırsınız.', b => dm.ini.sira !== b.sira || dm.ini.tur !== b.tur],
  ['Geri alın', 'Yanlış bir şey mi yaptınız? Haritaya tıklayıp <b>Ctrl+Z</b> yapın ya da üstteki <b>↶</b> düğmesine basın.', b => DN.geri],
];
function dnAdimBasla() { DN.geri = false; const D = dm.deneme; if (D.adim === 1) dm.ini.sonHedef = ''; D.b = { konum: JSON.stringify(hrDm().konum), kayit: dm.kayit.length, sira: dm.ini.sira, tur: dm.ini.tur }; }
function dnCiz() {
  const D = dm.deneme; let e = document.getElementById('dn-kart'); if (!D) { if (e) e.remove(); return; }
  if (!e) { e = document.createElement('div'); e.id = 'dn-kart'; e.setAttribute('role', 'status'); document.body.appendChild(e); }
  const A = DN_ADIM[D.adim], n = DN_ADIM.length;
  e.innerHTML = `<div class="dn-ust"><b>🧪 Deneme savaşı</b><small>${A ? `${D.adim + 1} / ${n}` : 'Bitti'}</small></div><i class="dn-cubuk"><b style="width:${D.adim / n * 100}%"></b></i>
    ${A ? `<h4>${A[0]}</h4><p>${A[1]}</p>` : '<h4>🎉 Hepsi bu kadar</h4><p>İsterseniz savaşı sonuna kadar oynayın. Bitirince kendi haritanız ve karakterleriniz geri gelir.</p>'}
    <div class="dn-alt">${A ? '<button type="button" class="dugme kucuk" data-dn="atla">Bu adımı geç</button>' : '<button type="button" class="dugme kucuk" data-kisayol>⌨ Kısayollar</button>'}<button type="button" class="dugme kucuk${A ? '' : ' ana'}" data-dn="bitir">Denemeyi bitir</button></div>`;
}
function dnIlerle() { dm.deneme.adim++; dnAdimBasla(); dmKaydet(); dnCiz(); }
setInterval(() => { const D = dm.deneme; const e = document.getElementById('dn-kart'); if (!D) return; if (!e) dnCiz(); const A = DN_ADIM[D.adim]; try { if (A && D.b && A[2](D.b)) dnIlerle(); } catch (er) { /* yok */ } }, 400);
{ const _ga = gaGeriAl; gaGeriAl = function () { const n = GA.yigin.length; const r = _ga.apply(this, arguments); if (GA.yigin.length < n) DN.geri = true; return r; }; }
{ const _eb = esDmBaslat; esDmBaslat = function () { if (dm.deneme) { alert('Deneme savaşı açık. Oturum başlatmak için önce "Denemeyi bitir" deyin.'); return; } return _eb.apply(this, arguments); }; }
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-dn]'); if (!b) return; const is = b.dataset.dn;
  if (is === 'basla') dnBasla(); else if (is === 'atla') dnIlerle(); else if (is === 'bitir') dnBitir();
});
{ const _sb = sadeDmBasla; sadeDmBasla = function () { return _sb.apply(this, arguments).replace('Tek başınıza denemek için: ', 'Tek başınıza denemek için: <button type="button" class="dugme kucuk ana" data-dn="basla">⚔ Deneme savaşı</button> '); }; }
{ const _mh = masaHTML; masaHTML = function () { const h = _mh.apply(this, arguments); return dm.ini.liste.length || dm.esAcik || dm.deneme ? h : h.replace('<div class="masa-alt">', '<p class="dn-satir"><button type="button" class="dugme kucuk" data-dn="basla" title="Hazır karakterler ve goblinlerle adım adım alıştırma; kendi haritanız geri gelir">🧪 Deneme savaşı</button></p><div class="masa-alt">'); }; }
{ const _my = masaYardimHTML; masaYardimHTML = function () { return _my.apply(this, arguments).replace('<p class="masa-yardim-alt">', `<p class="masa-yardim-alt"><button type="button" class="dugme kucuk ana" data-dn="${dm.deneme ? 'bitir' : 'basla'}">🧪 ${dm.deneme ? 'Denemeyi bitir' : 'Deneme savaşı başlat'}</button> `); }; }
