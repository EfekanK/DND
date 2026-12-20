'use strict';
/* Kampanya defteri (DM): yerler, NPC'ler, görevler, fraksiyonlar, eşyalar ve notlar.
   Her kaydın DM'e özel notu ve oyuncuların bildiği (paylaşılan) metni vardır. [[Ad]] yazımı başka kayda bağlantı verir.
   "Oyuncularla paylaş" işaretli kayıtlar çevrimiçi oturumda oyunculara "📖 Bildiklerimiz" olarak gider. */

const DEFTER_TUR = { yer: '🏰 Yer', npc: '🧑 NPC', gorev: '📜 Görev', fraksiyon: '⚑ Fraksiyon', esya: '💎 Eşya', not: '📝 Not' };
const GOREV_DURUM = { aktif: 'Aktif', tamam: 'Tamamlandı', basarisiz: 'Başarısız', beklemede: 'Beklemede' };
const dfId = () => 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function dfListe() { dm.defter = dm.defter || []; return dm.defter; }
function dfBul(id) { return dfListe().find(x => x.id === id); }
function dfAdBul(ad) { const a = String(ad).toLocaleLowerCase('tr-TR'); return dfListe().find(x => (x.ad || '').toLocaleLowerCase('tr-TR') === a); }
function dfYeni(tur, ad, metin) {
  const x = { id: dfId(), tur: tur || 'not', ad: ad || 'Yeni kayıt', metin: metin || '', acik: '', paylas: false, durum: tur === 'gorev' ? 'aktif' : '', guncel: Date.now() };
  dfListe().unshift(x); return x;
}
/* metin → HTML: kaçış + [[Ad]] bağlantıları */
function dfMetinHTML(t, oyuncu) {
  return esc(t || '').replace(/\[\[([^\]]{1,80})\]\]/g, (m, ad) => {
    if (oyuncu) return `<b>${ad}</b>`;
    const x = dfAdBul(ad.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"'));
    return x ? `<button type="button" class="df-link" data-df-ac="${x.id}">${ad}</button>` : `<button type="button" class="df-link yok" data-df-olustur="${ad}" title="Bu adla kayıt yok — tıklayınca oluşturulur">${ad}</button>`;
  }).replace(/\n/g, '<br>');
}
/* bu kayda bağlantı veren kayıtlar */
function dfGeriBaglar(x) {
  const ad = (x.ad || '').toLocaleLowerCase('tr-TR'); if (!ad) return [];
  return dfListe().filter(y => y !== x && new RegExp('\\[\\[' + ad.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\]\\]', 'i').test((y.metin || '') + ' ' + (y.acik || '')));
}

function defterHTML() {
  const d = dm.defterGorunum = dm.defterGorunum || { tur: '', ara: '', sec: '' };
  const L = dfListe();
  const ara = (d.ara || '').toLocaleLowerCase('tr-TR');
  const goster = L.filter(x => (!d.tur || x.tur === d.tur) && (!ara || ((x.ad || '') + ' ' + (x.metin || '') + ' ' + (x.acik || '')).toLocaleLowerCase('tr-TR').includes(ara)))
    .sort((a, b) => (a.tur === 'gorev' && a.durum === 'aktif' ? 0 : 1) - (b.tur === 'gorev' && b.durum === 'aktif' ? 0 : 1) || (b.guncel || 0) - (a.guncel || 0));
  const sec = dfBul(d.sec) || null;
  const sayi = t => L.filter(x => x.tur === t).length;
  const liste = goster.map(x => `<li class="${sec === x ? 'secili' : ''}${x.durum === 'tamam' || x.durum === 'basarisiz' ? ' kapali' : ''}" data-df-ac="${x.id}"><span>${DEFTER_TUR[x.tur] ? DEFTER_TUR[x.tur].split(' ')[0] : '📝'}</span> <b>${esc(x.ad)}</b>${x.tur === 'gorev' && x.durum ? ` <small class="df-durum ${x.durum}">${GOREV_DURUM[x.durum] || ''}</small>` : ''}${x.paylas ? ' <small title="Oyuncularla paylaşılıyor">👁</small>' : ''}</li>`).join('');
  let duzen = '<div class="df-bos"><p>Soldan bir kayıt seçin ya da yeni kayıt ekleyin.</p><p class="bilgi">Metinde <code>[[Ad]]</code> yazınca o adlı kayda bağlantı oluşur (yoksa tıklayınca oluşturulur). "Oyuncularla paylaş" işaretli kayıtların <b>oyuncuların bildiği</b> kısmı çevrimiçi oturumda oyunculara "📖 Bildiklerimiz" olarak gider; DM notu hiçbir zaman gitmez.</p></div>';
  if (sec) {
    const geri = dfGeriBaglar(sec);
    duzen = `<div class="df-duzen">
      <div class="df-ust"><select data-df="tur">${Object.entries(DEFTER_TUR).map(([k, v]) => `<option value="${k}"${sec.tur === k ? ' selected' : ''}>${v}</option>`).join('')}</select>
        <input data-df="ad" value="${esc(sec.ad)}" placeholder="Ad">
        ${sec.tur === 'gorev' ? `<select data-df="durum">${Object.entries(GOREV_DURUM).map(([k, v]) => `<option value="${k}"${sec.durum === k ? ' selected' : ''}>${v}</option>`).join('')}</select>` : ''}
        <button class="dugme kucuk tehlike" data-df-eylem="sil" title="Kaydı sil">✕</button></div>
      <div class="df-gorsel">${sec.gorsel && typeof grAl === 'function' && grAl(sec.gorsel) ? `<img src="${grAl(sec.gorsel)}" alt="">` : '<span class="df-gorsel-bos">🖼</span>'}
        <div><b>Görsel</b> <small>(NPC portresi, şehir, harita, eşya…)${sec.tur === 'npc' ? ' · Bu adla inisiyatife eklenen yaratığın jetonunda da görünür.' : ''}${sec.paylas ? ' · Paylaşımlı: oyuncular da görür.' : ''}</small><br>
        <button type="button" class="dugme kucuk" data-df-eylem="gorsel">🖼 ${sec.gorsel ? 'Değiştir' : 'Görsel ekle'}</button>${sec.gorsel ? ' <button type="button" class="dugme kucuk" data-df-eylem="gorselSil">Kaldır</button>' : ''}</div></div>
      <label class="df-etiket">DM notu (gizli)</label>
      <textarea data-df="metin" rows="7" placeholder="Sırlar, istatistikler, planlar… [[Başka Kayıt]] ile bağlantı verin.">${esc(sec.metin)}</textarea>
      <label class="df-etiket"><input type="checkbox" data-df="paylas"${sec.paylas ? ' checked' : ''}> Oyuncularla paylaş — oyuncuların bildiği:</label>
      <textarea data-df="acik" rows="4" placeholder="Oyuncuların öğrendiği bilgi (ör. 'Köy muhtarı; kayıp kızını arıyor.')">${esc(sec.acik)}</textarea>
      <div class="df-onizleme"><h4>Önizleme</h4><div>${dfMetinHTML(sec.metin) || '<small>—</small>'}</div>${sec.acik ? `<h4>Oyuncular görür${sec.paylas ? '' : ' (paylaşım kapalı)'}</h4><div>${dfMetinHTML(sec.acik)}</div>` : ''}
        ${geri.length ? `<h4>Bu kayda bağlananlar</h4><div>${geri.map(y => `<button type="button" class="df-link" data-df-ac="${y.id}">${esc(y.ad)}</button>`).join(' ')}</div>` : ''}</div>
    </div>`;
  }
  return `<section class="dm-arac">
      <b>📖 Kampanya defteri</b>
      ${['', ...Object.keys(DEFTER_TUR)].map(t => `<button class="dugme kucuk${d.tur === t ? ' ana' : ''}" data-df-tur="${t}">${t ? DEFTER_TUR[t] + ` (${sayi(t)})` : `Hepsi (${L.length})`}</button>`).join('')}
      <input id="df-ara" placeholder="Ara…" value="${esc(d.ara || '')}">
      <button class="dugme" data-df-eylem="yeni">+ Yeni kayıt</button>
      <button class="dugme" data-df-eylem="indir" title="Defteri metin dosyası olarak indir">⬇ .txt</button>
    </section>
    <div class="df-izgara"><ul class="df-liste">${liste || '<li class="bos"><small>Kayıt yok.</small></li>'}</ul>${duzen}</div>`;
}
function dfListeYenile() {
  const ul = document.querySelector('.df-liste'); if (!ul) return;
  const tmp = document.createElement('div'); tmp.innerHTML = defterHTML();
  ul.replaceWith(tmp.querySelector('.df-liste'));
}

/* oyunculara giden görünüm */
function defterOyuncu() {
  return dfListe().filter(x => x.paylas && (x.acik || '').trim()).map(x => ({ tur: x.tur, ad: x.ad, acik: x.acik, durum: x.tur === 'gorev' ? x.durum : '', g: x.gorsel && typeof hxPaylas === 'function' && grAl(x.gorsel) ? hxPaylas(grAl(x.gorsel)) : '' }));
}

document.addEventListener('click', e => {
  const t = e.target;
  const tur = t.closest('[data-df-tur]');
  if (tur) { dm.defterGorunum.tur = tur.dataset.dfTur; ciz(); return; }
  const ac = t.closest('[data-df-ac]');
  if (ac) { dm.defterGorunum = dm.defterGorunum || {}; dm.defterGorunum.sec = ac.dataset.dfAc; dm.sekme = 'defter'; ciz(); return; }
  const ol = t.closest('[data-df-olustur]');
  if (ol) { const x = dfYeni('not', ol.dataset.dfOlustur); dm.defterGorunum.sec = x.id; ciz(); return; }
  const ey = t.closest('[data-df-eylem]');
  if (!ey) return;
  const g = dm.defterGorunum = dm.defterGorunum || {};
  if (ey.dataset.dfEylem === 'yeni') { const x = dfYeni(g.tur || 'not'); g.sec = x.id; ciz(); setTimeout(() => { const i = document.querySelector('[data-df="ad"]'); if (i) { i.focus(); i.select(); } }, 0); }
  if (ey.dataset.dfEylem === 'gorsel') { const x = dfBul(g.sec); if (x && typeof grSec === 'function') { const kare = x.tur === 'npc'; grSec(kare ? 320 : 900, kare).then(v => { if (!v) return; const id = grEkle(v); if (id) { x.gorsel = id; x.guncel = Date.now(); dmKaydet(); grTemizle(); ciz(); } }); } return; }
  if (ey.dataset.dfEylem === 'gorselSil') { const x = dfBul(g.sec); if (x && confirm('Görsel kaldırılsın mı?')) { delete x.gorsel; dmKaydet(); grTemizle(); ciz(); } return; }
  if (ey.dataset.dfEylem === 'sil') { const x = dfBul(g.sec); if (x && confirm(`"${x.ad}" silinsin mi?`)) { dm.defter = dfListe().filter(y => y !== x); g.sec = ''; ciz(); } }
  if (ey.dataset.dfEylem === 'indir') {
    const metin = Object.entries(DEFTER_TUR).map(([k, v]) => { const L = dfListe().filter(x => x.tur === k); return L.length ? `== ${v.replace(/^\S+\s/, '')} ==\n` + L.map(x => `* ${x.ad}${x.durum ? ' [' + (GOREV_DURUM[x.durum] || x.durum) + ']' : ''}\n${x.metin ? '  DM: ' + x.metin.replace(/\n/g, '\n  ') + '\n' : ''}${x.acik ? '  Oyuncular: ' + x.acik.replace(/\n/g, '\n  ') + '\n' : ''}`).join('\n') : ''; }).filter(Boolean).join('\n');
    const u = document.createElement('a'); u.href = URL.createObjectURL(new Blob([metin], { type: 'text/plain;charset=utf-8' })); u.download = 'kampanya_defteri.txt'; u.click(); setTimeout(() => URL.revokeObjectURL(u.href), 1000);
  }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'df-ara') { dm.defterGorunum.ara = t.value; dfListeYenile(); return; }
  if (!t.dataset || t.dataset.df === undefined) return;
  const x = dfBul((dm.defterGorunum || {}).sec); if (!x) return;
  const k = t.dataset.df;
  x[k] = t.type === 'checkbox' ? t.checked : t.value; x.guncel = Date.now();
  dmKaydet();
  if (k === 'ad') dfListeYenile();
});
document.addEventListener('change', e => {
  const t = e.target;
  if (!t.dataset || t.dataset.df === undefined) return;
  const x = dfBul((dm.defterGorunum || {}).sec); if (!x) return;
  const k = t.dataset.df;
  x[k] = t.type === 'checkbox' ? t.checked : t.value; x.guncel = Date.now();
  if (k === 'tur' && x.tur === 'gorev' && !x.durum) x.durum = 'aktif';
  ciz();
});
