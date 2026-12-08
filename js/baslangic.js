/* Başlangıç ekipmanı (seçenekli, tiklenebilir) + eşya satın alma.
   Sınıf listeleri D&D 5e (2014) PHB başlangıç ekipmanının kısa Türkçe karşılığıdır.
   Her sınıf: grup listesi; grup = seçenek listesi; seçenek = eşya listesi.
   '@savas' / '@savasYakin' / '@basit' / '@basitYakin' / '@muzik' → açılır listeden seçilir. */
'use strict';

const BASLANGIC = {
  barbarian: [[['Büyük balta'], ['@savasYakin']], [['2 El baltası'], ['@basit']], [['Kâşif çantası', '4 Cirit']]],
  bard: [[['Meç'], ['Uzun kılıç'], ['@basit']], [['Diplomat çantası'], ['Eğlence çantası']], [['Lavta'], ['@muzik']], [['Deri zırh', 'Hançer']]],
  cleric: [[['Gürz'], ['Savaş çekici']], [['Pullu zırh'], ['Deri zırh'], ['Zincir zırh']], [['Hafif arbalet', '20 arbalet cıvatası'], ['@basit']],
    [['Rahip çantası'], ['Kâşif çantası']], [['Kalkan', 'Kutsal sembol']]],
  druid: [[['Tahta kalkan'], ['@basit']], [['Pala'], ['@basitYakin']], [['Deri zırh', 'Kâşif çantası', 'Druid odağı']]],
  fighter: [[['Zincir zırh'], ['Deri zırh', 'Uzun yay', '20 ok']], [['@savas', 'Kalkan'], ['@savas', '@savas']],
    [['Hafif arbalet', '20 arbalet cıvatası'], ['2 El baltası']], [['Zindan çantası'], ['Kâşif çantası']]],
  monk: [[['Kısa kılıç'], ['@basit']], [['Zindan çantası'], ['Kâşif çantası']], [['10 Dart']]],
  paladin: [[['@savas', 'Kalkan'], ['@savas', '@savas']], [['5 Cirit'], ['@basitYakin']], [['Rahip çantası'], ['Kâşif çantası']], [['Zincir zırh', 'Kutsal sembol']]],
  ranger: [[['Pullu zırh'], ['Deri zırh']], [['2 Kısa kılıç'], ['@basitYakin', '@basitYakin']], [['Zindan çantası'], ['Kâşif çantası']], [['Uzun yay', 'Sadak', '20 ok']]],
  rogue: [[['Meç'], ['Kısa kılıç']], [['Kısa yay', 'Sadak', '20 ok'], ['Kısa kılıç']], [['Hırsız çantası'], ['Zindan çantası'], ['Kâşif çantası']],
    [['Deri zırh', '2 Hançer', 'Hırsız aletleri']]],
  sorcerer: [[['Hafif arbalet', '20 arbalet cıvatası'], ['@basit']], [['Bileşen kesesi'], ['Arkana odağı']], [['Zindan çantası'], ['Kâşif çantası']], [['2 Hançer']]],
  warlock: [[['Hafif arbalet', '20 arbalet cıvatası'], ['@basit']], [['Bileşen kesesi'], ['Arkana odağı']], [['Akademisyen çantası'], ['Zindan çantası']],
    [['Deri zırh', '@basit', '2 Hançer']]],
  wizard: [[['Asa'], ['Hançer']], [['Bileşen kesesi'], ['Arkana odağı']], [['Akademisyen çantası'], ['Kâşif çantası']], [['Büyü kitabı']]],
};

/* Ekipman yerine başlangıç altını: [zar sayısı, çarpan] (d4) */
const BASLANGIC_ALTIN = { barbarian: [2, 10], bard: [5, 10], cleric: [5, 10], druid: [2, 10], fighter: [5, 10], monk: [5, 1], paladin: [5, 10],
  ranger: [5, 10], rogue: [4, 10], sorcerer: [3, 10], warlock: [4, 10], wizard: [4, 10] };

const BS_SECIM = {
  '@savas': ['Bir savaş silahı', () => SILAHLAR.filter(w => w.kat === 'martial')],
  '@savasYakin': ['Bir savaş yakın dövüş silahı', () => SILAHLAR.filter(w => w.kat === 'martial' && w.tur === 'melee')],
  '@basit': ['Bir basit silah', () => SILAHLAR.filter(w => w.kat === 'simple')],
  '@basitYakin': ['Bir basit yakın dövüş silahı', () => SILAHLAR.filter(w => w.kat === 'simple' && w.tur === 'melee')],
  '@muzik': ['Bir müzik aleti', () => ['Flüt', 'Davul', 'Lir', 'Lavta'].map(a => ({ id: a, ad: a }))],
};

/* ---- Para yardımcıları (bakır cinsinden) ---- */
const BS_BIRIM = { ap: 100, gp: 10, bp: 1 }; // ap altın, gp gümüş, bp bakır
function bsFiyatBp(metin) {
  const m = String(metin || '').match(/(\d+(?:[.,]\d+)?)(?:\s*[–-]\s*\d+)?\s*(ap|gp|bp)/);
  return m ? Math.round(parseFloat(m[1].replace(',', '.')) * BS_BIRIM[m[2]]) : null;
}
function bsParaYaz(bp) {
  if (bp == null) return '—';
  const a = Math.floor(bp / 100), g = Math.floor(bp % 100 / 10), b = bp % 10;
  return [a ? a + ' ap' : '', g ? g + ' gp' : '', b ? b + ' bp' : ''].filter(Boolean).join(' ') || '0 ap';
}
function bsCuzdan(ch) {
  const p = ch.para || {};
  return (+p.pp || 0) * 1000 + (+p.gp || 0) * 100 + (+p.ep || 0) * 50 + (+p.sp || 0) * 10 + (+p.cp || 0);
}
function bsOde(ch, bp) {
  const p = ch.para = ch.para || { pp: 0, gp: 0, ep: 0, sp: 0, cp: 0 };
  if (bsCuzdan(ch) < bp) return false;
  let havuz = (+p.gp || 0) * 100 + (+p.sp || 0) * 10 + (+p.cp || 0);
  if (havuz < bp) { havuz += (+p.ep || 0) * 50 + (+p.pp || 0) * 1000; p.ep = 0; p.pp = 0; }
  havuz -= bp;
  p.gp = Math.floor(havuz / 100); p.sp = Math.floor(havuz % 100 / 10); p.cp = havuz % 10;
  return true;
}

/* "2 Hançer" → {adet:2, ad:'Hançer'} */
function bsAdet(s) { const m = String(s).match(/^(\d+)\s+(.+)$/); return m ? { adet: +m[1], ad: m[2] } : { adet: 1, ad: String(s) }; }

/* Önce tam ad eşleşmesi (ör. "Uzun mızrak" ≠ "Mızrak"), yoksa katalog araması */
function bsBul(ad) {
  const k = String(ad).toLocaleLowerCase('tr');
  const w = SILAHLAR.find(x => x.ad.toLocaleLowerCase('tr') === k);
  if (w) return { tur: 'silah', v: w };
  const z = ZIRHLAR.find(x => x.id !== 'none' && x.ad.toLocaleLowerCase('tr') === k);
  if (z) return { tur: 'zirh', v: z };
  return esyaBul(ad);
}

/* Eşyanın fiyatı (bakır). Silahlarda adetle çarpılır; mermi/paket fiyatı zaten tanelik değildir. */
function bsEsyaFiyat(s) {
  const { adet, ad } = bsAdet(s);
  const b = bsBul(ad);
  if (!b) return null;
  if (b.tur === 'silah') { const f = bsFiyatBp((SILAH_EK[b.v.id] || [])[0]); return f == null ? null : f * adet; }
  if (b.tur === 'zirh') return bsFiyatBp((ZIRH_EK[b.v.id] || [])[0]);
  if (b.tur === 'kalkan') return 1000;
  return bsFiyatBp(b.v.fiyat);
}

/* Eşyayı karaktere işle: silah → silah listesi, zırh → zırh, kalkan → kalkan, diğerleri → ekipman satırı */
function bsEnvantereKoy(ch, s) {
  const { adet, ad } = bsAdet(s);
  const b = bsBul(ad);
  if (b && b.tur === 'silah' && b.v.ad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr')) {
    ch.silahlar = ch.silahlar || [];
    if (!ch.silahlar.includes(b.v.id)) ch.silahlar.push(b.v.id);
    if (adet > 1 && /thrown/.test(b.v.ozl.join())) bsSatirEkle(ch, s); // fırlatılan silahlarda adet önemli
    return;
  }
  if (b && b.tur === 'zirh') { ch.zirh = b.v.id; return; }
  if (b && b.tur === 'kalkan') { ch.kalkan = true; return; }
  bsSatirEkle(ch, s);
}
function bsSatirEkle(ch, s) { ch.ekipman = ((ch.ekipman || '').trim() ? ch.ekipman.trim() + '\n' : '') + s; }

/* ---- Seçim durumu: ch.basSec = { mod, g:{grup:seçenek}, s:{anahtar:silahId}, kapali:{anahtar:true}, alindi } ---- */
function bsDurum(ch) {
  const d = ch.basSec = ch.basSec || {};
  d.g = d.g || {}; d.s = d.s || {}; d.kapali = d.kapali || {}; d.mod = d.mod || 'esya';
  return d;
}
/* Seçili eşyalar: [{anahtar, ad(çözülmüş), ham}] */
function bsSecilenler(ch, s) {
  const d = bsDurum(ch), liste = BASLANGIC[ch.sinif] || [], sonuc = [];
  liste.forEach((grup, gi) => {
    const si = Math.min(+d.g[gi] || 0, grup.length - 1);
    grup[si].forEach((es, ei) => {
      const k = `${gi}.${si}.${ei}`;
      if (d.kapali[k]) return;
      let ad = es;
      if (es[0] === '@') {
        const sec = BS_SECIM[es][1]();
        const id = d.s[k] || sec[0].id;
        ad = (sec.find(w => w.id === id) || sec[0]).ad;
      }
      sonuc.push({ anahtar: k, ad });
    });
  });
  if (s && s.ap && d.mod === 'esya') {
    (s.ap.ekipman || '').split(/,\s*/).filter(Boolean).forEach((es, i) => {
      const k = 'ap.' + i;
      if (!d.kapali[k]) sonuc.push({ anahtar: k, ad: es, ap: true });
    });
  }
  return sonuc;
}

function bsFiyatEt(s) { const f = bsEsyaFiyat(s); return f == null ? '' : ` <small class="bs-fiyat">${bsParaYaz(f)}</small>`; }

function bsEsyaEtiket(gi, si, ei, es, d, secili) {
  const k = `${gi}.${si}.${ei}`;
  const kutu = `<input type="checkbox" data-bs-kutu="${k}"${d.kapali[k] ? '' : ' checked'}${secili ? '' : ' disabled'}>`;
  if (es[0] === '@') {
    const [baslik, f] = BS_SECIM[es];
    const sec = f(), id = d.s[k] || sec[0].id;
    const secilen = sec.find(w => w.id === id) || sec[0];
    return `<span class="bs-esya">${kutu} <em class="bs-sec-et">${esc(baslik)} seç:</em> <select data-bs-sil="${k}" title="${esc(baslik)}"${secili ? '' : ' disabled'}>${sec.map(w => `<option value="${esc(w.id)}"${w.id === id ? ' selected' : ''}>${esc(w.ad)} — ${bsParaYaz(bsEsyaFiyat(w.ad))}</option>`).join('')}</select>
      <button type="button" class="bilgi-d" data-esya="${esc(secilen.ad)}" title="Açıklama">ⓘ</button></span>`;
  }
  return `<label class="bs-esya">${kutu} ${esc(es)}${bsFiyatEt(es)} <button type="button" class="bilgi-d" data-esya="${esc(bsAdet(es).ad)}" title="Açıklama">ⓘ</button></label>`;
}

/* Bölüm A: başlangıç ekipmanı */
function baslangicBolumu(s) {
  const d = bsDurum(ch), liste = BASLANGIC[ch.sinif] || [];
  const altin = BASLANGIC_ALTIN[ch.sinif];
  const esyaMod = d.mod === 'esya';
  const gruplar = liste.map((grup, gi) => {
    const si = Math.min(+d.g[gi] || 0, grup.length - 1);
    const secenekler = grup.map((sec, i) => {
      const secili = i === si;
      const icerik = sec.map((es, ei) => bsEsyaEtiket(gi, i, ei, es, d, secili && esyaMod)).join('');
      return grup.length > 1
        ? `<div class="bs-secenek${secili ? ' secili' : ''}"><label class="bs-radyo"><input type="radio" name="bs-g${gi}" data-bs-grup="${gi}" value="${i}"${secili ? ' checked' : ''}${esyaMod ? '' : ' disabled'}> ${String.fromCharCode(97 + i)})</label>${icerik}</div>`
        : `<div class="bs-secenek secili">${icerik}</div>`;
    }).join(grup.length > 1 ? '<span class="bs-veya">veya</span>' : '');
    return `<div class="bs-grup">${secenekler}</div>`;
  }).join('');
  const apListe = (s.ap.ekipman || '').split(/,\s*/).filter(Boolean);
  const secilen = bsSecilenler(ch, s);
  const toplam = secilen.reduce((t, x) => t + (bsEsyaFiyat(x.ad) || 0), 0);
  return `<div class="bs-kutu">
    <h3>A) Başlangıç ekipmanı</h3>
    <div class="bs-mod">
      <label><input type="radio" name="bs-mod" data-bs-mod="esya"${esyaMod ? ' checked' : ''}> Sınıf ve arka plan ekipmanını al</label>
      ${altin ? `<label><input type="radio" name="bs-mod" data-bs-mod="altin"${esyaMod ? '' : ' checked'}> Yerine altın al (${altin[0]}d4${altin[1] > 1 ? ' × ' + altin[1] : ''} ap)</label>` : ''}
    </div>
    ${esyaMod ? `
    <p class="bilgi">Her satırda bir seçenek işaretle; istemediğin eşyanın tikini kaldır. Açılır listeli satırlarda kitap "istediğin bir silah" der; listeden kendin seçersin. Fiyatlar değer bilgisi içindir, başlangıç ekipmanı ücretsizdir.<br><b>ap</b> = altın · <b>gp</b> = gümüş (1 ap = 10 gp) · <b>bp</b> = bakır (1 gp = 10 bp)</p>
    <h4>${esc(s.sinif.ad)}</h4>${gruplar || '<p class="bilgi">Bu sınıf için liste yok.</p>'}
    <h4>Arka plan: ${esc(s.ap.ad)}</h4>
    <div class="bs-grup"><div class="bs-secenek secili">${apListe.map((es, i) => `<label class="bs-esya"><input type="checkbox" data-bs-kutu="ap.${i}"${d.kapali['ap.' + i] ? '' : ' checked'}> ${esc(es)}${bsFiyatEt(es)}</label>`).join('') || '<span class="bilgi">—</span>'}
      <label class="bs-esya"><input type="checkbox" data-bs-kutu="ap.para"${d.kapali['ap.para'] ? '' : ' checked'}> Kese: <b>${s.ap.para} ap</b></label></div></div>
    <p class="bs-alt">Seçilen: ${secilen.length} eşya · değeri ${bsParaYaz(toplam)}
      <button type="button" class="dugme kucuk ana" data-bs-eylem="ekle">${d.alindi ? 'Tekrar envantere ekle' : 'Seçilenleri envantere ekle'}</button>${d.alindi ? ' <span class="bs-tamam">✓ Eklendi</span>' : ''}</p>`
    : `<p class="bilgi">Kurala göre altın alırsan sınıf ve arka plan ekipmanından vazgeçersin. Altını at, sonra yandaki dükkândan alışveriş yap.</p>
    <p class="bs-alt"><button type="button" class="dugme kucuk ana" data-bs-eylem="altin">🎲 ${altin[0]}d4${altin[1] > 1 ? ' × ' + altin[1] : ''} at ve keseye ekle</button>${d.altinSonuc ? ` <span class="bs-tamam">Atılan: ${d.altinSonuc} ap</span>` : ''}</p>`}
  </div>`;
}

/* Bölüm B: dükkân */
const BS = { ara: '' };
function bsDukkanListe() {
  const L = [];
  SILAHLAR.forEach(w => L.push({ id: 's:' + w.id, ad: w.ad, kat: w.kat === 'simple' ? 'Basit silahlar' : 'Savaş silahları', f: bsFiyatBp((SILAH_EK[w.id] || [])[0]), a: (SILAH_EK[w.id] || [])[1] }));
  ZIRHLAR.filter(z => z.id !== 'none').forEach(z => L.push({ id: 'z:' + z.id, ad: z.ad, kat: 'Zırhlar', f: bsFiyatBp((ZIRH_EK[z.id] || [])[0]), a: (ZIRH_EK[z.id] || [])[1] }));
  L.push({ id: 'k', ad: 'Kalkan', kat: 'Zırhlar', f: 1000, a: 6 });
  ESYA_KATALOG.forEach((e, i) => L.push({ id: 'e:' + i, ad: e.ad, kat: 'Eşyalar ve aletler', f: bsFiyatBp(e.fiyat), a: e.agirlik, fiyatMetin: e.fiyat }));
  return L;
}
function bsAraUygula(kok) {
  const q = BS.ara.trim().toLocaleLowerCase('tr');
  (kok || document).querySelectorAll('.bs-dukkan [data-bs-ad]').forEach(r => { r.hidden = !!q && !r.dataset.bsAd.includes(q); });
  (kok || document).querySelectorAll('.bs-dukkan .bs-kat').forEach(h => {
    let n = h.nextElementSibling, var_ = false;
    while (n && !n.classList.contains('bs-kat')) { if (!n.hidden) var_ = true; n = n.nextElementSibling; }
    h.hidden = !var_;
  });
}
function dukkanBolumu() {
  const cuzdan = bsCuzdan(ch), q = BS.ara.trim().toLocaleLowerCase('tr');
  let kat = '';
  const satirlar = bsDukkanListe().filter(x => !q || x.ad.toLocaleLowerCase('tr').includes(q)).map(x => {
    const bas = x.kat !== kat ? `<div class="bs-kat">${(kat = x.kat)}</div>` : '';
    const yetmez = x.f != null && x.f > cuzdan;
    return `${bas}<div class="bs-urun" data-bs-ad="${esc(x.ad.toLocaleLowerCase('tr'))}">
      <span class="bs-urun-ad">${esc(x.ad)} <button type="button" class="bilgi-d" data-esya="${esc(x.ad)}" title="Açıklama">ⓘ</button></span>
      <small>${x.a != null ? x.a + ' lb' : ''}</small>
      <b class="bs-fiyat">${esc(x.fiyatMetin || bsParaYaz(x.f))}</b>
      <button type="button" class="dugme kucuk" data-bs-al="${x.id}"${yetmez ? ' disabled title="Paran yetmiyor"' : ''}>Al</button></div>`;
  }).join('');
  return `<div class="bs-kutu bs-dukkan">
    <h3>B) Eşya satın al</h3>
    <p class="bs-alt">Kesende: <b>${bsParaYaz(cuzdan)}</b> <small>(ap altın · gp gümüş · bp bakır; fiyat keseden düşülür, para üstü gümüş/bakır olarak verilir)</small></p>
    <input type="search" class="bs-ara" data-bs-ara placeholder="Ara (ör. iksir, ip, kılıç)" value="${esc(BS.ara)}">
    <div class="bs-liste">${satirlar}</div>
  </div>`;
}

function ekipmanBolumleri(s) { return `<div class="bs-iki">${baslangicBolumu(s)}${dukkanBolumu()}</div>`; }

/* ---- Olaylar ---- */
function bsDegisim(t) {
  const d = bsDurum(ch);
  if (t.dataset.bsGrup != null) d.g[t.dataset.bsGrup] = +t.value;
  else if (t.dataset.bsSil) d.s[t.dataset.bsSil] = t.value;
  else if (t.dataset.bsKutu) { if (t.checked) delete d.kapali[t.dataset.bsKutu]; else d.kapali[t.dataset.bsKutu] = true; }
  else if (t.dataset.bsMod) d.mod = t.dataset.bsMod;
  else return false;
  return true;
}

document.addEventListener('change', e => {
  const t = e.target;
  if (!t.closest || !t.closest('.bs-kutu')) return;
  if (bsDegisim(t)) { e.stopPropagation(); ciz(true); }
}, true);

document.addEventListener('input', e => {
  if (e.target.matches && e.target.matches('[data-bs-ara]')) { BS.ara = e.target.value; bsAraUygula(e.target.closest('.bs-dukkan')); }
});

document.addEventListener('click', e => {
  const al = e.target.closest && e.target.closest('[data-bs-al]');
  const ey = e.target.closest && e.target.closest('[data-bs-eylem]');
  if (!al && !ey) return;
  if (al) {
    const id = al.dataset.bsAl, x = bsDukkanListe().find(u => u.id === id);
    if (!x) return;
    if (x.f != null && !bsOde(ch, x.f)) { alert('Kesendeki para yetmiyor.'); return; }
    bsEnvantereKoy(ch, x.ad);
    ciz(true);
    return;
  }
  const d = bsDurum(ch), s = hesapla(ch);
  if (ey.dataset.bsEylem === 'ekle') {
    if (d.alindi && !confirm('Başlangıç ekipmanı zaten eklendi. Bir kez daha eklensin mi?')) return;
    bsSecilenler(ch, s).forEach(x => bsEnvantereKoy(ch, x.ad));
    if (!d.kapali['ap.para']) { ch.para = ch.para || {}; ch.para.gp = (+ch.para.gp || 0) + (+s.ap.para || 0); }
    d.alindi = true;
    ciz(true);
  }
  if (ey.dataset.bsEylem === 'altin') {
    const a = BASLANGIC_ALTIN[ch.sinif];
    if (!a) return;
    if (d.altinSonuc && !confirm(`Daha önce ${d.altinSonuc} ap atıldı. Yeniden atıp keseye eklensin mi?`)) return;
    let t = 0; for (let i = 0; i < a[0]; i++) t += 1 + Math.floor(Math.random() * 4);
    t *= a[1];
    ch.para = ch.para || {}; ch.para.gp = (+ch.para.gp || 0) + t;
    d.altinSonuc = t;
    ciz(true);
  }
});
