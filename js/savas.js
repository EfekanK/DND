/* ================= SAVAŞ GÖRÜNÜMÜ =================
   Oyun sayfasında (önizleme) geniş ekranlar için oyun tarzı düzen:
   ortada karakter sayfası, altta eylem çubuğu, sağda zar kaydı.
   Eylem çubuğundaki düğmeler sayfadaki düğmelerin veri özelliklerini (data-r-*, data-buyu-yap,
   data-yk, data-eko, data-sarf) aynen taşır; tıklayınca mevcut zar/otomasyon kodu çalışır. */
const SV = { anahtar: 'dnd_savas', bekle: 0 };

function svAcik() { return document.body.classList.contains('savas'); }
function svOzellikKopya(el) {
  return [...el.attributes].filter(a => a.name.startsWith('data-')).map(a => ` ${a.name}="${esc(a.value)}"`).join('');
}
function svSaldirilar(sayfa) {
  return [...sayfa.querySelectorAll('tr.zarli[data-r-ad][data-r-hasar]')]
    .filter(tr => !/: /.test(tr.dataset.rAd) && !(tr.dataset.rSald === 'buyu' && typeof BUYU_BUL !== 'undefined' && (BUYU_BUL[tr.dataset.rAd] || {}).seviye === 0))
    .map(tr => {
      const td = tr.querySelectorAll('td');
      const isabet = td[1] ? td[1].textContent.trim() : '', hasar = td[2] ? td[2].textContent.trim() : '';
      const ikon = tr.dataset.rSald === 'ranged' ? '🏹' : tr.dataset.rSald === 'melee' ? '⚔' : '✨';
      return `<button type="button" class="sv-d"${svOzellikKopya(tr)} title="${esc(tr.dataset.rAd + ' · isabet ' + isabet + ' · ' + hasar + (td[3] ? ' · ' + td[3].textContent.trim() : ''))}"><span class="sv-ikon">${ikon}</span><span class="sv-ad">${esc(tr.dataset.rAd.replace(" (iki elle)", " · 2 el"))}</span><small>${esc(isabet)} · ${esc(hasar)}</small></button>`
        + (tr.dataset.rFirlat ? `<button type="button" class="sv-d" data-firlat="${esc(tr.dataset.rAd)}" title="${esc(tr.dataset.rAd + ' fırlat · ' + tr.dataset.rFirlat)}"><span class="sv-ikon">🤾</span><span class="sv-ad">${esc(tr.dataset.rAd.replace(" (iki elle)", " · 2 el"))}</span><small>fırlat</small></button>` : '');
    });
}
function svBuyuler(sayfa) {
  const gruplar = {};
  const gorulen = new Set();
  sayfa.querySelectorAll('[data-buyu-yap]').forEach(b => {
    const ad = b.dataset.buyuYap; if (gorulen.has(ad)) return;
    const li = b.closest('li'); const n = li && li.querySelector('.s-nokta');
    if (n && !n.classList.contains('dolu')) return; // hazırlanmamış
    gorulen.add(ad);
    const bb = (typeof BUYU_BUL !== 'undefined' && BUYU_BUL[ad]) || {};
    const sv = bb.seviye >= 0 ? bb.seviye : 1;
    (gruplar[sv] = gruplar[sv] || []).push(`<button type="button" class="sv-d sv-buyu${b.classList.contains('kons') ? ' aktif' : ''}" data-buyu-yap="${esc(ad)}" title="${esc(ad + ' · ' + (sv ? sv + '. seviye' : 'cantrip') + (bb.kons ? ' · konsantrasyon' : '') + ' · tıkla: yuva seç ve yap')}"><span class="sv-ikon">✨</span><span class="sv-ad">${esc(ad)}</span><small>${sv ? sv + '. sv' : 'cantrip'}${bb.kons ? ' · K' : ''}</small></button>`);
  });
  return gruplar;
}
function svYuvalar(c, s) {
  if (typeof ozYuvalar !== 'function') return '';
  const L = ozYuvalar(c.ch, s, 1);
  return L.map(y => `<span class="sv-yuva" title="${esc(y.ad)}: ${y.max - y.kul}/${y.max} kaldı"><b>${esc(/Pakt/.test(y.ad) ? 'P' : /Arkanum/.test(y.ad) ? 'A' : String(y.seviye))}</b>${Array.from({ length: y.max }, (_, i) => `<i class="${i < y.max - y.kul ? 'dolu' : ''}"></i>`).join('')}</span>`).join('');
}
function svSinif(huner) {
  if (typeof ykPanelHTML !== 'function') return '';
  const t = document.createElement('template'); t.innerHTML = ykPanelHTML();
  const D = [...t.content.querySelectorAll(huner ? '.zp-huner > .zp-durumlar' : '.zp-yk:not(.zp-huner) > .zp-durumlar')]; if (!D.length) return '';
  D.forEach(d => d.querySelectorAll('.zp-yk-bos').forEach(x => x.remove()));
  return D.map(d => d.innerHTML).join('');
}
function svEsyalar(sayfa) {
  /* fırlatılabilir silahlar saldırıların yanında zaten var */
  const silah = new Set([...sayfa.querySelectorAll('[data-firlat]')].map(b => trKucuk(b.dataset.firlat)));
  return [...sayfa.querySelectorAll('[data-sarf]')].filter(b => { const x = (b.closest('li') || b).querySelector('.s-esya-ad'); return !x || !silah.has(trKucuk(satirAdet(x.textContent).ad)); }).map(b => {
    const ad = ((b.closest('li') || {}).querySelector ? b.closest('li').querySelector('.s-esya-ad') : null);
    const yazi = ad ? ad.textContent.trim() : 'Eşya';
    return `<button type="button" class="sv-d"${svOzellikKopya(b)} title="${esc(yazi + ' · ' + (b.title || 'kullan'))}"><span class="sv-ikon">${/İç/.test(b.textContent) ? '🧪' : /Fırlat/.test(b.textContent) ? '🤾' : '🎒'}</span><span class="sv-ad">${esc(yazi)}</span></button>`;
  });
}
const SV_EYLEM = [
  ['kacin', '🛡', 'Kaçın', 'Kaçınma (Dodge): sıradaki turuna kadar sana yapılan saldırılar dezavantajlı (görebildiğin saldıranlar), ÇEV kurtarmalarında avantaj'],
  ['geri', '↩', 'Geri çekil', 'Geri Çekilme (Disengage): bu tur hareketin fırsat saldırısına yol açmaz'],
  ['yardim', '🤝', 'Yardım', 'Yardım (Help): bir müttefikin sıradaki kontrolüne ya da 5 ft içindeki bir hedefe ilk saldırısına avantaj'],
  ['saklan', '👁', 'Saklan', 'Saklanma (Hide): Gizlilik kontrolü atılır'],
];
function svEylemTik(id) {
  const c = typeof tpBaglam === 'function' && tpBaglam(); if (!c) return;
  const E = SV_EYLEM.find(x => x[0] === id); if (!E) return;
  if (typeof ekoIzin === 'function' && !ekoIzin(c, 'e', E[2])) { ozPanel(); return; }
  const g = { ad: `${E[1]} ${E[2]}`, toplam: E[1], detay: esc(E[3].split(': ').slice(1).join(': ')) };
  if (id === 'saklan') {
    const s = hesapla(c.ch); const b = (s.beceri && s.beceri.stealth && s.beceri.stealth.bonus) || 0;
    const zm = kontrolModu(c, 'stealth'), d = ozD20(b, zm.mod, 'kontrol'); g.toplam = d.toplam; g.detay = esc(d.detay + zm.not) + ' · Gizlilik (DM, görenlerin Pasif Algısıyla karşılaştırır)';
    g.sinif = d.nat === 20 ? 'nat20' : d.nat === 1 ? 'nat1' : '';
  }
  if (id === 'kacin') { const o = c.ch.oyun = c.ch.oyun || {}; o.durumlar = [...new Set([...(Array.isArray(o.durumlar) ? o.durumlar : []), 'Kaçınıyor'])]; g.detay += esc(' · sıradaki turuna kadar sana saldırılar otomatik dezavantajlı'); c.kaydet(); }
  if (typeof ekoHarca === 'function') ekoHarca(c, 'e', E[2]);
  ozEkle(g);
  if (c.kayit) c.kayit(g.ad, g);
}

function svCpCubuk(can, kucuk) {
  if (!can || !can[1]) return '';
  const [hp, mx, gec] = can; const o = hp / mx;
  return `<span class="sv-cp${kucuk ? ' kucuk' : ''}${o <= 0.25 ? ' kritik' : o <= 0.5 ? ' yarim' : ''}" title="CP ${hp}/${mx}${gec ? ' +' + gec + ' geçici' : ''}"><i style="width:${Math.max(0, Math.min(100, o * 100))}%"></i><span>${hp}/${mx}${gec ? ' +' + gec : ''}</span></span>`;
}
function svEtiketler(L, n = 3) {
  L = L || []; if (!L.length) return '';
  return `<span class="sv-etiketler">${L.slice(0, n).map(d => `<span class="es-etiket" title="${esc((typeof DURUM_ACIKLAMA !== 'undefined' && DURUM_ACIKLAMA[d]) || d)}">${esc(d)}</span>`).join('')}${L.length > n ? `<span class="es-etiket" title="${esc(L.slice(n).join(', '))}">+${L.length - n}</span>` : ''}</span>`;
}
function svBasHarf(ad) { return esc(String(ad || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x.replace('(', '')[0] || '').join('').toLocaleUpperCase('tr-TR')); }
function svSiraCiz() {
  let el = document.getElementById('sv-sira');
  const I = typeof ES !== 'undefined' && ES.ini;
  const goster = svAcik() && document.body.classList.contains('onizleme') && I && Array.isArray(I.liste) && I.liste.length;
  if (!goster) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'sv-sira'; const a = document.getElementById('onizleme-araclar'); (a || document.body.firstChild).after(el); }
  const benId = typeof ch !== 'undefined' && ch && ch.esId;
  const hed = typeof OZ !== 'undefined' ? OZ.hedefler : [];
  const kartlar = I.liste.map((x, i) => {
    const ben = x.esId && x.esId === benId; const hedefte = hed.includes(x.ad);
    const alt = x.can ? svCpCubuk([+x.can[0], +x.can[1]], true) : x.saglik ? `<small class="sv-saglik">${esc(x.saglik)}</small>` : '';
    return `<button type="button" class="sv-kart${i === I.sira ? ' sirada' : ''}${ben ? ' ben' : ''}${hedefte ? ' hedefte' : ''}${x.oyuncu ? ' oyuncu' : ' canavar'}" data-es="hedef" data-ad="${esc(x.ad)}" title="${esc(x.ad)}${x.deger != null ? ' · inisiyatif ' + x.deger : ''} · tıkla: hedef seç / bırak"><span class="sv-harf">${hedefte ? '🎯' : svBasHarf(x.ad)}</span>${x.deger != null ? `<span class="sv-ini">${+x.deger}</span>` : ''}<span class="sv-kart-ad">${ben ? 'Sen' : esc(x.ad)}</span>${alt}${svEtiketler(x.durumlar, 2)}</button>`;
  }).join('');
  const sira = I.liste[I.sira] || {}; const benim = sira.esId && sira.esId === benId;
  el.innerHTML = `<div class="sv-sira-bas${benim ? ' sende' : ''}"><b>${benim ? '🔔 Sıra sende' : '⚔ Sıra: ' + esc(sira.ad || '—')}</b><small>Tur ${+I.tur || 1}</small><small>Hedef için karta tıkla</small></div><div class="sv-sira-kartlar">${kartlar}</div>`;
  const s = el.querySelector('.sv-kart.sirada'); const k = el.querySelector('.sv-sira-kartlar');
  if (s && k) k.scrollLeft = Math.max(0, s.offsetLeft - k.offsetLeft - 40);
  svGrupYanKonum(); // şerit yeni çıktıysa grup kutusu altına insin
}
function svGrup(c, s) {
  if (typeof ES === 'undefined' || ES.durum !== 'acik' || !(ES.grup || []).length) return '';
  const o = c.ch.oyun || {}; const mx = s.hp || 0;
  return ES.grup.map(u => {
    const ben = (u.esId && u.esId === c.ch.esId) || u.ad === c.ch.ad;
    const can = ben ? [o.hp === '' || o.hp == null ? mx : +o.hp, mx, +o.gecici || 0] : u.can;
    const dz = ben ? (o.durumlar || []) : u.durumlar;
    return `<div class="sv-uye${ben ? ' ben' : ''}" title="${esc(u.ad)}${ben ? ' (sen)' : u.bagli ? ' · bağlı' : ' · bağlı değil'}"><div class="sv-uye-ust"><span class="es-nokta ${ben || u.bagli ? 'yesil' : 'kirmizi'}"></span><b>${esc(u.ad)}</b></div>${svCpCubuk(can, true) || '<small>CP bilinmiyor</small>'}${svEtiketler(dz, 2)}</div>`;
  }).join('');
}
/* ---------- çok büyüsü olanda bar tek satırdır: saldırılar açıkta, her büyü seviyesi (ve eylemler, sınıf, eşyalar) yukarı açılan bir menü */
const SV_MENU_ESIK = 8; // bundan az büyüsü olanda her şey zaten sığar, bar düz kalır
function svMenuBar(c, s, B) {
  const Y = typeof ozYuvalar === 'function' ? ozYuvalar(c.ch, s, 1) : [], yv = {}, pakt = Y.filter(y => /Pakt/.test(y.ad));
  Y.filter(y => !pakt.includes(y)).forEach(y => { const e = yv[y.seviye] = yv[y.seviye] || { max: 0, kul: 0 }; e.max += y.max; e.kul += y.kul; });
  const nokta = (max, kul) => `<span class="sv-yuva">${Array.from({ length: max }, (_, i) => `<i class="${i < max - kul ? 'dolu' : ''}"></i>`).join('')}</span>`;
  /* kurtarma zarlı cantriplerin saldırı satırı Cantrip menüsünde durur */
  const kok = b => (/data-r-ad="([^"]*)"/.exec(b) || ['', ''])[1].replace(/&#39;/g, "'").replace(/ \(.*\)$/, ''), cSat = b => !/data-r-sald="(melee|ranged)"/.test(b) && (BUYU_BUL[kok(b)] || {}).seviye === 0;
  const sald = B.sald.filter(b => !cSat(b)), ek = B.sald.filter(b => cSat(b) && !(B.bg[0] || []).some(x => x.includes(/data-r-ad="[^"]*"/.exec(b)[0].replace('data-r-ad', 'data-buyu-yap'))));
  const M = []; const menu = (id, ad, alt, ic, baslik, sinif = '') => { M.push({ id, ad, alt, ic, baslik, sinif }); };
  if ((B.bg[0] || []).length || ek.length) menu('0', 'Cantrip', `<small>${(B.bg[0] || []).length + ek.length} büyü</small>`, (B.bg[0] || []).concat(ek).join(''), 'Cantripler · yuva harcamaz');
  for (let i = 1; i <= 9; i++) {
    const L = B.bg[i] || [], y = yv[i]; if (!L.length && !y) continue; const kal = y ? y.max - y.kul : 0;
    menu(String(i), i + '. sv', y ? nokta(y.max, y.kul) : `<small>${L.length} büyü</small>`, L.join('') || `<p>Bu seviyede hazır büyün yok. Alt seviye bir büyüyü yaparken bu yuvayı seçebilirsin.</p>`, `${i}. seviye büyüler${y ? ` · ${kal}/${y.max} yuva kaldı` : ''}`, (y && !kal ? ' bitti' : '') + (L.some(x => /sv-buyu aktif/.test(x)) ? ' aktif' : ''));
  }
  M.forEach(m => { m.ic = m.ic.replace(/<small>(?:\d\. sv|cantrip)(?: · (K))?<\/small>/g, (_, k) => (k ? '<small>K</small>' : '')); }); // seviye zaten başlıkta
  const buyuN = M.length;
  menu('eylem', 'Eylemler', '', B.eylem, 'Eylemler'); if (B.sinif) menu('sinif', 'Sınıf', '', B.sinif, 'Sınıf yetenekleri'); if (B.huner) menu('huner', 'Hünerler', '', B.huner, 'Hünerler'); if (B.esya) menu('esya', 'Eşyalar', '', B.esya, 'Eşyalar');
  if (!/^(tur-|fav$)/.test(SV.menu || '') && !M.some(m => m.id === SV.menu)) SV.menu = '';
  const dug = m => `<button type="button" class="sv-d sv-ac${m.sinif}" data-sv-ac="${m.id}" aria-expanded="${m.id === SV.menu}" title="${esc(m.baslik)}"><span class="sv-ad">${m.ad}</span>${m.alt}</button>`;
  return `${B.grup ? `<section class="sv-grup"><div class="sv-dugmeler">${B.grup}</div></section>` : ''}${sald.length ? `<section class="sv-grup sv-dz">${sald.join('')}</section>` : ''}
    <section class="sv-grup sv-dz">${pakt.map(y => `<span class="sv-pakt" title="${esc(y.ad)}: ${y.max - y.kul}/${y.max} kaldı"><small>Pakt ${y.seviye}. sv</small>${nokta(y.max, y.kul)}</span>`).join('')}${M.slice(0, buyuN).map(dug).join('')}</section>
    <section class="sv-grup sv-dz">${M.slice(buyuN).map(dug).join('')}</section>
    ${M.map(m => `<div class="sv-menu" data-m="${m.id}" role="group" aria-label="${esc(m.baslik)}"${m.id === SV.menu ? '' : ' hidden'}><div class="sv-baslik">${esc(m.baslik)}</div><div class="sv-menu-ic">${m.ic}</div></div>`).join('')}`;
}
/* ---------- eylem / bonus / tepki: hangi düğme neyi harcar, hakkı bitenler soluk, üstteki kutuya basınca o türün listesi */
const SV_YK = {
  b: 'ofke:ofke ilham:ilham ikinci:ikinci ki:ki:yagmur ki:ki:sabir ki:ki:ruzgar ki:ki:sabirB ki:ki:ruzgarB kullan:savasrahibi kullan:gozkorkut kullan:tanrisavas kullan:cosku kullan:hasmet kullan:kirilmaz kullan:ayadim kullan:dusmantani kullan:psisicrama kullan:gucsiper kullan:butunluk kullan:yemin20 kullan:isaret kullan:pece kullan:puslugezgin kullan:efsun kullan:duzentrans kullan:kanat kullan:periadim kullan:sifaliisik kullan:durugoru sc:golge sc:savasBuyu sc:kurnaz:atil sc:kurnaz:geri sc:kurnaz:saklan',
  e: 'mudahale:mudahale kullan:mudahale24 kullan:isiktac kullan:yucemerhamet kullan:yorulmaz kullan:psipece kullan:cokus kullan:suvari kullan:sezgi kullan:arinma sc:yaylim',
  t: 'kullan:parlama kullan:firtina kullan:alamet24 kullan:gorkemli kullan:buyuhirsiz kullan:denge kullan:buyuleyen kullan:benlik sc:dusus',
};
Object.keys(SV_YK).forEach(k => { SV_YK[k] = new Set(SV_YK[k].split(' ')); });
/* 'saldiri' | 'e' | 'b' | 't' | '' (tur hakkı harcamaz) */
function svTur(b, c, s) {
  const d = b.dataset;
  if (d.svEylem) return 'e';
  if (d.buyuYap) return ekoBuyuTur(d.buyuYap) || '';
  if (d.firlat !== undefined) return /\(bonus\)/.test(d.firlat) ? 'b' : 'saldiri';
  if (d.rAd) return /\(bonus\)/.test(d.rAd) ? 'b' : /^(melee|ranged)$/.test(d.rSald || '') ? 'saldiri' : 'e';
  if (d.sarf !== undefined) return iyilesmeIksiri(b.querySelector('.sv-ad') ? satirAdet(b.querySelector('.sv-ad').textContent).ad : '') ? (s.k24 ? 'b' : 'e') : /🤾/.test(b.textContent) ? (s.k24 ? 'saldiri' : 'e') : '';
  if (!d.yk) return '';
  const [a, id, alt] = d.yk.split(':');
  if (a === 'el') return s.k24 ? 'b' : 'e';
  if (a === 'nefes') return s.k24 ? 'saldiri' : 'e';
  if (a === 'manevra') return (alt && MANEVRALAR[alt] && MANEVRALAR[alt].eko) || '';
  if (a === 'kullan') { const r = (s.kaynaklar || []).find(x => x.id === id) || {}; if (r.eko || r.buyu) return r.eko || ekoBuyuTur(r.buyu) || ''; }
  if (id === 'dis') { const D = SC_DISIPLIN[alt] || {}; return D.buyu ? ekoBuyuTur(D.buyu) || '' : D.eko || ''; }
  if (id === 'kanal') { const x = kanalSecenek(s).find(k => k.id === alt); return (x && x.eko) || ''; }
  for (const k of ['b', 'e', 't']) if (SV_YK[k].has(d.yk)) return k;
  const m = /^(Bonus eylem|Eylem|Tepki)(?=[: ])/.exec(b.title || ''); return m ? { B: 'b', E: 'e', T: 't' }[m[1][0]] : /\(bonus\)/.test(b.textContent) ? 'b' : '';
}
/* eylem bitince bonus eylemle yapılabilen saldırılar: keşişin silahsız vuruşu, iki hafif silahı olanın öbür eli */
function svIkinciEl(c, s) {
  const E = ekoAl(c); if (!ekoZorunlu() || !ekoSiram(c) || (E.b || 0) > 0 || E.sk > 0 || E.serbest > 0 || (E.e || 0) < (E.eMax || 1)) return () => false;
  const hafif = SILAHLAR.filter(w => w.tur === 'melee' && w.ozl.includes('light')).map(w => trKucuk(w.ad)); let n = 0;
  ozEkipmanSatirlari(c.ch).forEach(x => { const y = satirAdet(x); if (hafif.includes(trKucuk(y.ad))) n += y.adet || 1; });
  const kesis = (s.sinifSv ? s.sinifSv('monk') : 0) > 0;
  return ad => (kesis && /^Silahsız/.test(ad)) || (n > 1 && hafif.includes(trKucuk(ad)));
}
function svTurIsle(c, s) {
  const bar = document.getElementById('savas-bar'), E = ekoAl(c), savas = typeof ES !== 'undefined' && ES.ini && (ES.ini.liste || []).length > 0, o = c.ch.oyun || {};
  const kal = { e: (E.e || 0) < (E.eMax || 1), b: (E.b || 0) < 1, t: (E.t || 0) < 1 }; kal.saldiri = kal.e || E.sk > 0 || E.serbest > 0;
  const YZ = { e: 'eylemini', saldiri: 'eylemini', b: 'bonus eylemini', t: 'tepkini' }, ikinci = svIkinciEl(c, s), yuvaVar = {};
  bar.querySelectorAll('.eko-k[data-eko]').forEach(b => { const k = b.dataset.eko; delete b.dataset.eko; b.dataset.svAc = 'tur-' + k; b.setAttribute('aria-expanded', SV.menu === 'tur-' + k); b.title = `${{ e: 'Eylemle', b: 'Bonus eylemle', t: 'Tepkiyle' }[k]} yapabileceklerini göster`; });
  bar.querySelectorAll('.sv-gruplar button').forEach(b => {
    if (b.dataset.svAc || b.dataset.svFavDuzen !== undefined) return; const t = svTur(b, c, s); if (t) b.dataset.svTur = t; let n = '';
    if (t === 'saldiri' && ikinci(b.dataset.rAd || b.dataset.firlat || '')) b.dataset.svTur = 'b';
    else if (savas && t && !kal[t]) n = `bu tur ${YZ[t]} kullandın`;
    const ad = b.dataset.buyuYap, bb = ad && BUYU_BUL[ad];
    if (!n && bb && bb.seviye > 0) {
      const v = bb.seviye; if (!(v in yuvaVar)) yuvaVar[v] = ozYuvalar(c.ch, s, v).some(y => y.kul < y.max);
      if (!yuvaVar[v] && !(bb.ritual && !savas)) n = 'uygun yuvan kalmadı';
      else if (savas && E.yuva24) n = 'bu tur zaten bir yuva harcadın';
    }
    if (!n && bb && savas && !s.k24 && ((E.bonusBuyu && !(bb.seviye === 0 && t === 'e')) || (t === 'b' && E.digerBuyu))) n = 'bonus eylemle büyü yapılan tur yalnızca bir cantrip daha yapılır';
    if (n) { b.classList.add('sv-yok'); b.title += ' · ' + n; }
  });
  bar.querySelectorAll('.menulu .sv-ac').forEach(a => { const L = [...bar.querySelectorAll(`.sv-menu[data-m="${a.dataset.svAc}"] button`)]; if (L.length && L.every(b => b.matches('.sv-yok'))) a.classList.add('sv-yok'); });
}
/* ---------- favoriler: oyuncunun seçtiği düğmelerin kopyası barın başındaki menüde durur (ch.favoriler: anahtar listesi) */
const SV_FAV_EN = 12;
function svFavAnahtar(b) {
  const d = b.dataset; if (d.svAc || d.fav === '') return '';
  return d.buyuYap ? 'b:' + d.buyuYap : d.yk ? 'y:' + d.yk : d.svEylem ? 'e:' + d.svEylem : d.firlat ? 'f:' + d.firlat : d.sarf !== undefined ? 'i:' + trKucuk(satirAdet((b.querySelector('.sv-ad') || b).textContent).ad) : d.rAd ? 's:' + d.rAd : '';
}
function svFavDegis(k) {
  const L = Array.isArray(ch.favoriler) ? ch.favoriler : [];
  if (!L.includes(k) && L.filter(x => !SV.favVar || SV.favVar.has(x)).length >= SV_FAV_EN) { esBildirimGoster(`Favorilere en çok ${SV_FAV_EN} şey eklenir. Önce birini çıkar.`); return; }
  const A = ch.favoriAd = Object.assign({}, ch.favoriAd); // düğmesi kaybolunca da adıyla gösterilir
  if (L.includes(k)) delete A[k]; else { const b = [...document.querySelectorAll('#savas-bar button[data-fav], .sv-fav-tel button[data-fav]')].find(x => x.dataset.fav === k); A[k] = b ? svFavAd(b) : k.slice(2); }
  ch.favoriler = L.includes(k) ? L.filter(x => x !== k) : [...L, k]; kaydet(); svCiz();
}
const svFavAd = b => (b.querySelector('.sv-ad') || b).textContent.replace(/\s+/g, ' ').replace(/^★ /, '').trim();
/* bitmiş iksir, hazırlıktan çıkmış büyü: yalnızca seçme modunda soluk görünür ki çıkarılabilsin; sınıra sayılmaz */
const svFavYok = (c, F, M, sinif) => F.filter(k => !M.has(k)).map(k => `<button type="button" class="${sinif} sv-fav-eski" data-fav="${esc(k)}" data-fav-kopya title="Şu an listende yok. Favorilerden çıkarmak için bas"><span class="sv-ad">${esc((c.ch.favoriAd || {})[k] || k.slice(2))}</span></button>`).join('');
/* alt barın olmadığı yerde (telefon, dar ekran) favoriler zar panelinin başında durur */
window.matchMedia('(min-width: 1200px)').addEventListener('change', () => svFavTel());
function svFavTel(p) {
  p = p || document.getElementById('zar-panel'); if (!p || typeof dm !== 'undefined') return; const eski = p.querySelector('.sv-fav-tel');
  const c = !(svAcik() && svGenis()) && document.body.classList.contains('onizleme') && typeof tpBaglam === 'function' && tpBaglam(), sayfa = document.getElementById('sayfa');
  if (!c || !sayfa) { if (eski) eski.remove(); return; }
  const F = Array.isArray(c.ch.favoriler) ? c.ch.favoriler : [], M = new Map(), t = document.createElement('div');
  const gr = svKaynak(c, hesapla(c.ch), sayfa).filter(g => g[1]).map(([ad, h]) => {
    t.innerHTML = h; const L = [...t.querySelectorAll('button')].map(b => {
      const k = svFavAnahtar(b); if (!k || M.has(k)) return ''; const ik = b.querySelector('.sv-ikon'), a = svFavAd(b);
      const x = document.createElement('button'); [...b.attributes].forEach(z => { if (z.name.startsWith('data-') || z.name === 'title') x.setAttribute(z.name, z.value); });
      x.type = 'button'; x.className = 'zp-chip' + (F.includes(k) ? ' sv-favli' : ''); x.dataset.fav = k; if (b.disabled) x.disabled = true; x.innerHTML = `${ik ? `<span>${ik.innerHTML}</span> ` : ''}<span class="sv-ad">${esc(a)}</span>`; M.set(k, x.outerHTML); return x.outerHTML;
    }).join(''); return L ? `<span class="zp-yk-grup">${ad}</span>${L}` : '';
  }).join('');
  SV.favVar = new Set(M.keys()); const var_ = F.filter(k => M.has(k));
  const s = document.createElement('div'); s.className = 'sv-fav-tel' + (SV.duzen ? ' sv-duzen' : '');
  s.innerHTML = `<span class="zp-yk-grup">★ Favoriler</span>${SV.duzen ? '' : var_.map(k => M.get(k)).join('')}<button type="button" class="zp-chip sv-fav-duzen" data-sv-fav-duzen aria-pressed="${!!SV.duzen}">${SV.duzen ? '✓ Bitti' : var_.length ? '☆ Düzenle' : '☆ Favori ekle'}</button>${SV.duzen ? '<small class="sv-fav-not">Eklemek ya da çıkarmak için bas.</small>' + svFavYok(c, F, M, 'zp-chip') + gr : ''}`;
  if (eski) eski.replaceWith(s); else { const h = p.querySelector(':scope > .oz-hedefler') || p.querySelector(':scope > .zp-bas'); if (h) h.after(s); else p.prepend(s); }
}
/* düğmenin durduğu bölümün adı: "Cantrip", "2. seviye", "Sınıf yetenekleri"… */
function svGrupAdi(b) {
  const bas = b.closest('.sv-menu, .sv-grup').querySelector('.sv-baslik'), bb = b.dataset.buyuYap && BUYU_BUL[b.dataset.buyuYap];
  return bb ? (bb.seviye ? bb.seviye + '. seviye' : 'Cantrip') : bas ? bas.textContent.replace(/^[^\p{L}]+/u, '').split(' · ')[0].replace('Cantripler', 'Cantrip') : 'Saldırılar';
}
/* barda "Favoriler" düğmesi; büyü ve sınıf menüleri gibi yukarı açılan pencerede favoriler durur, ekleme ve çıkarma da oradadır */
function svFavIsle(c) {
  const g = document.querySelector('#savas-bar .sv-gruplar'); if (!g) return; const F = Array.isArray(c.ch.favoriler) ? c.ch.favoriler : [], M = new Map(), G = new Map();
  g.querySelectorAll('button').forEach(b => {
    const k = svFavAnahtar(b); if (!k) return; b.dataset.fav = k; if (M.has(k)) return; M.set(k, b);
    const a = svGrupAdi(b); if (!G.has(a)) G.set(a, []); G.get(a).push(k);
  });
  SV.favVar = new Set(M.keys());
  const kopya = k => { const y = M.get(k).cloneNode(true); y.dataset.favKopya = ''; if (F.includes(k)) y.classList.add('sv-favli'); return y.outerHTML; };
  const var_ = F.filter(k => M.has(k)), ac = SV.menu === 'fav', m = document.createElement('div');
  m.className = 'sv-menu sv-favmenu' + (SV.duzen ? ' sv-duzen' : ''); m.dataset.m = 'fav'; m.hidden = !ac; m.setAttribute('role', 'group'); m.setAttribute('aria-label', 'Favoriler');
  m.innerHTML = `<div class="sv-baslik">${SV.duzen ? `Favorilerini seç · ${var_.length}/${SV_FAV_EN}` : 'Favoriler'}</div><div class="sv-menu-ic">${SV.duzen
    ? svFavYok(c, F, M, 'sv-d') + [...G].map(([a, L]) => `<span class="zp-yk-grup">${esc(a)}</span>${L.map(kopya).join('')}`).join('')
    : var_.map(kopya).join('') || '<p>Sık kullandığın saldırı, büyü, yetenek ve eşyaları buraya ekleyebilirsin.</p>'}</div>
    <div class="sv-tur-alt"><button type="button" class="eko-mini" data-sv-fav-duzen>${SV.duzen ? '✓ Bitti' : F.length ? '☆ Düzenle' : '☆ Favori ekle'}</button></div>`;
  g.appendChild(m);
  const s = document.createElement('section'); s.className = 'sv-grup sv-dz sv-fav';
  s.innerHTML = `<button type="button" class="sv-d sv-ac" data-sv-ac="fav" aria-expanded="${ac}" title="Favorilerin. Eklemek için aç ya da herhangi bir düğmeye sağ tıkla"><span class="sv-ad">★ Favoriler</span>${var_.length ? `<small>${var_.length} kayıtlı</small>` : ''}</button>`;
  g.prepend(s);
}
window.addEventListener('click', e => {
  const t = e.target; if (!t.closest || !t.closest('#savas-bar, .sv-fav-tel')) return;
  if (t.closest('[data-sv-fav-duzen]')) { e.preventDefault(); e.stopImmediatePropagation(); SV.duzen = !SV.duzen; svCiz(); return; }
  if (!SV.duzen) return; const b = t.closest('.sv-favmenu button, .sv-fav-tel button'); if (!b) return;
  e.preventDefault(); e.stopImmediatePropagation(); if (b.dataset.fav) svFavDegis(b.dataset.fav); else esBildirimGoster('Bu düğme favorilere eklenemez.');
}, true);
window.addEventListener('contextmenu', e => { const b = e.target.closest && e.target.closest('#savas-bar button[data-fav], .sv-fav-tel button[data-fav]'); if (!b || !b.dataset.fav) return; e.preventDefault(); const var_ = (ch.favoriler || []).includes(b.dataset.fav); svFavDegis(b.dataset.fav); if (var_ !== (ch.favoriler || []).includes(b.dataset.fav)) esBildirimGoster(var_ ? '☆ Favorilerden çıkarıldı' : '★ Favorilere eklendi'); }, true);
/* üstteki Eylem / Bonus / Tepki kutusunun listesi: çubuktaki düğmelerin o türden olanları */
function svTurMenu() {
  const bar = document.getElementById('savas-bar'); if (!bar) return; bar.querySelectorAll('.sv-menu[data-m^="tur-"]').forEach(x => x.remove());
  const k = (/^tur-([ebt])$/.exec(SV.menu || '') || [])[1], c = k && tpBaglam(); if (!c) return;
  const E = ekoAl(c), G = new Map(); let n = 0;
  bar.querySelectorAll('.sv-gruplar button[data-sv-tur]:not([data-fav-kopya])').forEach(b => {
    const t = b.dataset.svTur; if (t !== k && !(t === 'saldiri' && k === 'e')) return;
    const g = svGrupAdi(b), bb = b.dataset.buyuYap && BUYU_BUL[b.dataset.buyuYap];
    if (!G.has(g)) G.set(g, []); const y = b.cloneNode(true); if (bb) y.querySelectorAll('small').forEach(x => x.remove()); G.get(g).push(y.outerHTML); n++;
  });
  const bitti = k === 'e' ? (E.e || 0) >= (E.eMax || 1) : (E[k] || 0) >= 1, ad = { e: 'Eylem', b: 'Bonus eylem', t: 'Tepki' }[k];
  const p = document.createElement('div'); p.className = 'sv-menu sv-turler'; p.dataset.m = SV.menu; p.setAttribute('role', 'group'); p.setAttribute('aria-label', ad);
  const bos = k === 't' ? 'Tepki düğmen yok. Fırsat saldırısı gibi tepkiler, sırası gelince ekrana kart olarak çıkar.' : `${ad}le yapabileceğin bir düğmen yok.`;
  p.innerHTML = `<div class="sv-baslik">${{ e: 'Eylemle', b: 'Bonus eylemle', t: 'Tepkiyle' }[k]} yapabileceklerin${bitti ? ' · bu tur kullandın' : ''}</div><div class="sv-menu-ic">${n ? [...G].map(([g, L]) => `<span class="zp-yk-grup">${esc(g)}</span>${L.join('')}`).join('') : `<p>${bos}</p>`}</div>
    <div class="sv-tur-alt">${bitti ? '' : `<button type="button" class="eko-mini" data-eko="${k}" title="Listede olmayan bir şey yaptıysan">Elle harca</button>`}${(E[k] || 0) > 0 && !ekoZorunlu() ? `<button type="button" class="eko-mini" data-eko-geri="${k}">Geri al</button>` : ''}</div>`;
  bar.appendChild(p);
}
function svMenuKonum() {
  const bar = document.getElementById('savas-bar'), m = bar && bar.querySelector('.sv-menu:not([hidden])'), b = m && bar.querySelector(`[data-sv-ac="${m.dataset.m}"]`); if (!b) return;
  const R = bar.getBoundingClientRect(), o = R.width / (bar.offsetWidth || 1) || 1, r = b.getBoundingClientRect();
  m.style.maxWidth = Math.min(760, R.width / o) + 'px'; m.style.bottom = (innerHeight - R.top) / o + 8 + 'px'; m.style.maxHeight = Math.max(120, R.top / o - 70) + 'px';
  m.style.left = Math.max(R.left, Math.min(r.left + r.width / 2 - m.offsetWidth * o / 2, R.right - m.offsetWidth * o)) / o + 'px';
}
function svMenuAc(id) {
  const bar = document.getElementById('savas-bar'); if (!bar) return; SV.menu = id;
  if (SV.duzen && id !== 'fav') { SV.duzen = false; svCiz(); } // pencere kapandı: seçme de biter
  svTurMenu();
  bar.querySelectorAll('.sv-menu').forEach(m => { m.hidden = m.dataset.m !== id; }); bar.querySelectorAll('[data-sv-ac]').forEach(b => b.setAttribute('aria-expanded', b.dataset.svAc === id));
  svMenuKonum();
}
/* aranan düğme kapalı bir menüdeyse o menüyü açan düğme (öğretici işaret ederken) */
function svAcan(q) { const e = document.querySelector('#savas-bar .sv-menu[hidden] ' + q); return e ? document.querySelector(`#savas-bar [data-sv-ac="${e.closest('.sv-menu').dataset.m}"]`) : null; }
window.addEventListener('click', e => {
  const t = e.target; if (!t.closest) return; const a = t.closest('[data-sv-ac]');
  if (a) { svMenuAc(SV.menu === a.dataset.svAc ? '' : a.dataset.svAc); return; }
  if (!SV.menu) return; const m = t.closest('.sv-menu');
  /* sınıf ve hüner düğmelerine peş peşe basılabilir; büyü, eylem ya da eşya seçilince ve dışarı tıklanınca kapanır */
  if (!m || (t.closest('button') && !/^(sinif|huner)$/.test(m.dataset.m))) setTimeout(() => svMenuAc(''), 0);
}, true);
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !SV.menu || (typeof HR !== 'undefined' && HR.sablon) || !document.getElementById('modal').hidden) return; const b = document.querySelector(`#savas-bar [data-sv-ac="${SV.menu}"]`);
  e.stopPropagation(); svMenuAc(''); if (b) b.focus();
}, true);
window.addEventListener('resize', svMenuKonum);
const svEylemler = () => SV_EYLEM.map(([id, ikon, ad, t]) => `<button type="button" class="sv-d" data-sv-eylem="${id}" title="${esc(t)}"><span class="sv-ikon">${ikon}</span><span class="sv-ad">${esc(ad)}</span></button>`).join('');
function svKaynak(c, s, sayfa) {
  const bg = svBuyuler(sayfa);
  return [['⚔ Saldırılar', svSaldirilar(sayfa).join('')], ['🎯 Eylemler', svEylemler()], ...Object.keys(bg).sort((a, b) => a - b).map(sv => [+sv ? `✨ ${sv}. seviye` : '🪄 Cantripler', bg[sv].join('')]), ['⚡ Sınıf', svSinif()], ['🎖 Hünerler', svSinif(true)], ['🎒 Eşyalar', svEsyalar(sayfa).join('')]];
}
function svCiz() {
  SV.bekle = 0;
  let bar = document.getElementById('savas-bar');
  if (!svAcik() || !document.body.classList.contains('onizleme')) { if (bar) bar.innerHTML = ''; svFavTel(); svSiraCiz(); svHarita(); const g = document.getElementById('sv-grup-yan'); if (g) g.remove(); document.body.classList.remove('sv-grup-solda'); return; }
  const c = typeof tpBaglam === 'function' && tpBaglam(); const sayfa = document.getElementById('sayfa');
  if (!c || !sayfa) return;
  if (!bar) { bar = document.createElement('div'); bar.id = 'savas-bar'; document.body.appendChild(bar); }
  const s = hesapla(c.ch);
  const o = c.ch.oyun || {};
  const hpMax = s.hp || 0; const hp = o.hp === '' || o.hp == null ? hpMax : +o.hp;
  const grup = (baslik, icerik, ek = '') => icerik ? `<section class="sv-grup"><div class="sv-baslik">${baslik}${ek}</div><div class="sv-dugmeler">${icerik}</div></section>` : '';
  const grupU = svGrup(c, s);
  const saldL = svSaldirilar(sayfa), sald = saldL.join('');
  const eylem = svEylemler();
  const bg = svBuyuler(sayfa);
  const cantrip = (bg[0] || []).join('');
  const buyu = Object.keys(bg).filter(sv => +sv > 0).sort((a, b) => a - b).map(sv => bg[sv].join('')).join('');
  const sinif = svSinif(); const hunerD = svSinif(true);
  const esya = svEsyalar(sayfa).join('');
  const menulu = Object.keys(bg).some(k => +k > 0) && Object.values(bg).reduce((t, L) => t + L.length, 0) > SV_MENU_ESIK; if (!menulu && !/^(tur-|fav$)/.test(SV.menu || '')) SV.menu = '';
  const mk = bar.querySelector('.sv-menu:not([hidden])'), my = mk ? mk.scrollTop : 0;
  const kaydir = bar.querySelector('.sv-gruplar'); const sx = kaydir ? kaydir.scrollLeft : 0;
  bar.innerHTML = `<div class="sv-ust">
      <div class="sv-kim"><b>${esc(c.ch.ad || 'Karakter')}</b><span class="sv-cp${hp <= hpMax / 4 ? ' kritik' : hp <= hpMax / 2 ? ' yarim' : ''}" title="Can puanı"><i style="width:${hpMax ? Math.max(0, Math.min(100, hp / hpMax * 100)) : 0}%"></i><span>CP ${hp}/${hpMax}${+o.gecici ? ` +${+o.gecici}` : ''}</span></span><small>ZS ${s.zs ?? s.ac ?? '?'} · Hız ${s.hiz || 0} ft</small></div>
      ${typeof ekoPanelHTML === 'function' ? ekoPanelHTML() : ''}
    </div>
    <div class="sv-gruplar${menulu ? ' menulu' : ''}">
      ${menulu ? svMenuBar(c, s, { grup: svGrupYan(grupU) ? '' : grupU, sald: saldL, bg, eylem, sinif, huner: hunerD, esya }) : `${svGrupYan(grupU) ? '' : grup('👥 Grup', grupU)}
      ${grup('⚔ Saldırılar', sald)}
      ${grup('🎯 Eylemler', eylem)}
      ${grup('🪄 Cantripler', cantrip)}
      ${grup('✨ Büyüler', buyu, `<span class="sv-yuvalar">${svYuvalar(c, s)}</span>`)}
      ${grup('⚡ Sınıf', sinif)}
      ${grup('🎖 Hünerler', hunerD)}
      ${grup('🎒 Eşyalar', esya)}`}
    </div>`;
  const yeni = bar.querySelector('.sv-gruplar'); if (yeni) yeni.scrollLeft = sx;
  svFavIsle(c); svFavTel(); svTurIsle(c, s); svTurMenu();
  svMenuKonum(); if (my) { const y = bar.querySelector('.sv-menu:not([hidden])'); if (y) y.scrollTop = my; }
  document.documentElement.style.setProperty('--sv-bar-h', bar.offsetHeight + 'px');
  svSiraCiz(); svGrupYanKonum(); svHarita();
}
/* grup kartları: sayfanın solunda yer varsa sıra şeridinin altına, yoksa alt panelde */
function svGrupYan(html) {
  let el = document.getElementById('sv-grup-yan');
  const yer = window.matchMedia('(min-width: 1200px)').matches;
  document.body.classList.toggle('sv-grup-solda', !!(html && svAcik() && yer));
  if (!html || !svAcik() || !yer) { if (el) el.remove(); return false; }
  if (!el) { el = document.createElement('div'); el.id = 'sv-grup-yan'; document.body.appendChild(el); }
  el.innerHTML = `<div class="sv-baslik">👥 Grup</div><div class="sv-grup-yan-liste">${html}</div>`;
  svGrupYanKonum();
  return true;
}
function svGrupYanKonum() {
  const el = document.getElementById('sv-grup-yan'); if (!el) return;
  const s = document.getElementById('sv-sira') || document.getElementById('onizleme-araclar'); const ust = s ? Math.max(0, s.getBoundingClientRect().bottom) : 0;
  const o = el.getBoundingClientRect().width / (el.offsetWidth || 1) || 1, bar = document.getElementById('savas-bar'), b = bar && bar.offsetHeight ? bar.getBoundingClientRect().top : innerHeight;
  el.style.top = (ust / o + 10) + 'px'; el.style.maxHeight = Math.max(60, (b - ust) / o - 20) + 'px'; // alt çubuğun altına girmesin
}
window.addEventListener('scroll', svGrupYanKonum, { passive: true });
window.addEventListener('resize', () => { if (typeof svPlanla === 'function') svPlanla(); });
function svPlanla() { if (!svAcik() || SV.bekle) return; SV.bekle = requestAnimationFrame(svCiz); }
function svAyarla(acik) {
  document.body.classList.toggle('savas', acik);
  if (acik) svCiz(); else { const b = document.getElementById('savas-bar'); if (b) b.innerHTML = ''; svSiraCiz(); const g = document.getElementById('sv-grup-yan'); if (g) g.remove(); document.body.classList.remove('sv-grup-solda'); }
  svHarita();
}

/* ---------- mini harita: DM haritayı paylaşınca sağ üstte durur, tıklayınca büyür */
function svGenis() { return window.matchMedia('(min-width: 1200px)').matches; }
function svHaritaOlmali() { return svAcik() && svGenis() && document.body.classList.contains('onizleme') && typeof ES !== 'undefined' && !!ES.harita; }
function svHaritaBoyut(mini) {
  const p = document.getElementById('hr-oy'); if (!p) return;
  mini = !!mini && svHaritaOlmali();
  p.classList.toggle('mini', mini);
  document.body.classList.toggle('sv-harita-mini', mini && !p.hidden);
  if (!p.querySelector('.sv-harita-buyut')) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sv-harita-buyut'; b.title = 'Haritayı büyüt'; b.setAttribute('aria-label', 'Haritayı büyüt');
    b.innerHTML = '<span>⤢ Büyüt</span>';
    b.addEventListener('click', e => { e.stopPropagation(); svHaritaBoyut(false); });
    const yer = p.querySelector('.hr-oy-yer'); if (yer) yer.appendChild(b);
  }
  const k = p.querySelector('[data-hroy="kapat"]'); if (k) k.textContent = svHaritaOlmali() ? '▾ Küçült' : 'Kapat ×';
  if (typeof HR !== 'undefined' && HR.oyKok) { HR.oyKok._g = null; requestAnimationFrame(() => { if (typeof hrOyYenile === 'function') hrOyYenile(); }); }
}
function svHarita() {
  const p = document.getElementById('hr-oy');
  if (!svHaritaOlmali()) {
    if (p && p.classList.contains('mini')) { p.classList.remove('mini'); if (typeof _svHrKapat === 'function') _svHrKapat(); }
    document.body.classList.remove('sv-harita-mini');
    return;
  }
  if (!p || p.hidden) { if (typeof _svHrAc === 'function') { _svHrAc(); svHaritaBoyut(true); } }
  else document.body.classList.toggle('sv-harita-mini', p.classList.contains('mini'));
}
let _svHrAc = null, _svHrKapat = null;
if (typeof hrOyAc === 'function' && typeof hrOyKapat === 'function') {
  _svHrAc = hrOyAc; _svHrKapat = hrOyKapat;
  // "🗺 Harita" düğmesi: büyük açar
  hrOyAc = function () { _svHrAc(); svHaritaBoyut(false); };
  // Kapat / Esc: savaş görünümünde haritayı kapatmak yerine küçültür
  hrOyKapat = function () {
    const p = document.getElementById('hr-oy');
    if (p && !p.hidden && !p.classList.contains('mini') && svHaritaOlmali()) { svHaritaBoyut(true); return; }
    if (p && p.classList.contains('mini') && svHaritaOlmali()) return;
    _svHrKapat(); document.body.classList.remove('sv-harita-mini');
  };
}

/* ---------- masa kaydı (herkesin atışları) zar panelinin altında */
function svMasaListe() {
  const L = (typeof ES !== 'undefined' && ES.masa) || [];
  return L.map(x => `<li class="${x.nat === 20 ? 'nat20' : x.nat === 1 ? 'nat1' : ''}"><div class="zp-ust"><span><b>${esc(x.kim)}</b> · ${esc(x.ne)}</span><span class="es-toplam">${esc(x.toplam)}</span></div>${x.detay ? `<small>${esc(x.detay)}</small>` : ''}</li>`).join('') || '<li><small>Henüz atış yok.</small></li>';
}
function svMasa(p) {
  p = p || document.getElementById('zar-panel'); if (!p) return;
  const bagli = typeof ES !== 'undefined' && (ES.durum === 'acik' || (ES.masa || []).length);
  let d = p.querySelector('.zp-masa');
  if (!bagli) { if (d) d.remove(); return; }
  if (!d) {
    d = document.createElement('details'); d.className = 'zp-masa'; d.open = !!SV.masaAcik;
    d.addEventListener('toggle', () => { SV.masaAcik = d.open; });
    p.appendChild(d);
  }
  d.innerHTML = `<summary>🎲 Masa kaydı <small>(${(ES.masa || []).length}) · herkesin atışları</small></summary><ul class="es-masa">${svMasaListe()}</ul>`;
}
if (typeof esArayuz === 'function') { const _ea = esArayuz; esArayuz = function () { const r = _ea.apply(this, arguments); svMasa(); return r; }; }
if (typeof esIniYan === 'function') { const _ey = esIniYan; esIniYan = function () { const r = _ey.apply(this, arguments); svSiraCiz(); svHarita(); return r; }; }
/* alt çubuk yalnızca geniş ekranda var; dar ekranda ve telefonda aynı eylemler zar panelinde durur */
function svPanelEylem(p) {
  if (!p || typeof dm !== 'undefined' || !(typeof tpBaglam === 'function' && tpBaglam())) return;
  const e = document.createElement('div'); e.className = 'zp-eylem';
  e.innerHTML = '<span class="zp-yk-grup">🎯 Eylemler</span>' + SV_EYLEM.map(([id, ikon, ad, t]) => `<button type="button" class="zp-chip" data-sv-eylem="${id}" title="${esc(t)}">${ikon} ${esc(ad)}</button>`).join('');
  const m = p.querySelector('.zp-mod'); if (m) m.before(e);
}
{ const _op = ozPanel; ozPanel = function () { const p = _op.apply(this, arguments); svPanelEylem(p || document.getElementById('zar-panel')); svFavTel(p); svMasa(p); svPlanla(); return p; }; }

document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-sv-eylem]'); if (!t) return;
  e.stopPropagation(); svEylemTik(t.dataset.svEylem);
}, true);
// eylem çubuğunda fare tekerleği yatay kaydırır
document.addEventListener('wheel', e => {
  const g = e.target.closest && e.target.closest('#savas-bar .sv-gruplar');
  if (!g || g.scrollWidth <= g.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  e.preventDefault(); g.scrollLeft += e.deltaY;
}, { passive: false });
window.addEventListener('resize', () => { svHarita(); if (svAcik()) { const b = document.getElementById('savas-bar'); if (b) document.documentElement.style.setProperty('--sv-bar-h', b.offsetHeight + 'px'); } });

(function svKur() {
  // ayrı bir "savaş görünümü" düğmesi yok: geniş ekranda (1200 px+) oyun sayfası hep bu düzende açılır
  try { localStorage.removeItem(SV.anahtar); } catch (e) { /* yok */ }
  svAyarla(true);
})();
