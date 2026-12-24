/* =====================================================================
   1) 📨 Oyuncudan zar isteme   2) 📌 haritada not iğneleri
   3) duvarlardan geçişi engelleme   4) 💡 ayarlanabilir ışık
   5) taşınabilir pencereler
   DM ve oyuncu sayfası ortak; en son yüklenir (önceki dosyaları sarar).
   ===================================================================== */
'use strict';

const E5_DM = typeof dm !== 'undefined';
const e5Say = (v, en, cok, yoksa) => { const n = +v; return Number.isFinite(n) ? Math.max(en, Math.min(cok, n)) : yoksa; };
const e5Renk = (v, yoksa) => /^#[0-9a-f]{6}$/i.test(v || '') ? v : yoksa;

/* ======================= 1) oyuncudan zar isteme ======================= */
const ZI = { istek: [], son: { ne: 'b:perception', kz: '', goster: false, mod: 'normal', not: '' } };
function ziAd(ne) {
  const [t, a] = String(ne || '').split(':');
  if (t === 'b' && BECERILER[a]) return BECERILER[a].ad;
  if (t === 'y' && YETENEKLER.includes(a)) return YETENEK_AD[a] + ' kontrolü';
  if (t === 'k' && YETENEKLER.includes(a)) return YETENEK_AD[a] + ' kurtarması';
  return '';
}
function ziBonus(s, ne) { const [t, a] = ne.split(':'); return +(t === 'b' ? (s.beceri[a] || {}).bonus : t === 'k' ? s.kurtarma[a] : s.mod[a]) || 0; }
const ziModAd = { avantaj: 'avantajla', dezavantaj: 'dezavantajla' };

/* ---------- DM */
function ziBagli() { return new Set(E5_DM && ES.dmMi && ES.durum === 'acik' ? [...ES.baglantilar.values()].filter(b => b.esId && b.conn && b.conn.open).map(b => b.esId) : []); }
function ziAc() {
  const S = ZI.son; const bagli = ziBagli(); const L = dm.karakterler.filter(k => k.ch && k.ch.ad);
  if (!L.length) { alert('Grupta henüz oyuncu yok.'); return; }
  const sec = (v, ad) => `<option value="${v}"${S.ne === v ? ' selected' : ''}>${esc(ad)}</option>`;
  modalAc(`<h3>📨 Oyuncudan zar iste</h3>
    <p class="bilgi">İstek oyuncunun ekranında kart olarak açılır; zarı kendi bonusuyla kendisi atar, sonuç size gelir.</p>
    <div class="zi-form">
      <label>Ne atılsın? <select id="zi-ne">
        <optgroup label="Beceri">${TUM_BECERILER.map(b => sec('b:' + b, BECERILER[b].ad)).join('')}</optgroup>
        <optgroup label="Kurtarma zarı">${YETENEKLER.map(y => sec('k:' + y, YETENEK_AD[y] + ' kurtarması')).join('')}</optgroup>
        <optgroup label="Yetenek kontrolü">${YETENEKLER.map(y => sec('y:' + y, YETENEK_AD[y] + ' kontrolü')).join('')}</optgroup></select></label>
      <label>Zorluk (KZ) <input type="number" id="zi-kz" min="1" max="40" value="${esc(S.kz)}" placeholder="boş: yok"></label>
      <label>Zar <select id="zi-mod">${[['normal', 'Normal'], ['avantaj', 'Avantajlı'], ['dezavantaj', 'Dezavantajlı']].map(([v, a]) => `<option value="${v}"${S.mod === v ? ' selected' : ''}>${a}</option>`).join('')}</select></label>
      <label class="zi-tam"><input type="checkbox" id="zi-goster"${S.goster ? ' checked' : ''}> Zorluğu oyuncular da görsün</label>
      <label class="zi-tam">Açıklama <input type="text" id="zi-not" maxlength="160" value="${esc(S.not)}" placeholder="isteğe bağlı: Kapının ardından bir ses geliyor…"></label>
    </div>
    <h4>Kimler atsın?</h4>
    <div class="zi-kisiler">${L.map(k => `<label><input type="checkbox" value="${esc(k.id)}" checked> ${esc(k.ch.ad)} <small>${bagli.has(k.ch.esId) ? '🟢 bağlı' : '⚪ bağlı değil: zarını siz atarsınız'}</small></label>`).join('')}</div>
    <p class="zi-alt"><button type="button" class="dugme ana" data-zi="gonder">📨 Gönder</button> <button type="button" class="dugme" data-eylem="kapat">Vazgeç</button></p>`);
}
function ziGonder() {
  const el = id => document.getElementById(id); const m = el('modal-icerik');
  const ids = [...m.querySelectorAll('.zi-kisiler input:checked')].map(i => i.value);
  if (!ids.length) { alert('En az bir oyuncu seçin.'); return; }
  const kz = Math.round(e5Say(el('zi-kz').value, 0, 40, 0)) || 0;
  ZI.son = { ne: el('zi-ne').value, kz: kz || '', goster: el('zi-goster').checked, mod: el('zi-mod').value, not: el('zi-not').value.trim() };
  const I = Object.assign({}, ZI.son, { kz, id: 'zi' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), kisi: ids.map(id => { const k = kBul(id); return k && { kid: id, esId: k.ch.esId || '', ad: k.ch.ad, sonuc: null }; }).filter(Boolean) });
  ZI.istek.unshift(I); ZI.istek = ZI.istek.slice(0, 4);
  el('modal').hidden = true;
  const bagli = ziBagli();
  I.kisi.forEach(p => { if (p.esId && bagli.has(p.esId)) ziYolla(I, p); else ziYerine(I, p, true); });
  ziBitti(I); kayitCiz(); dmKaydet(); ziTakip();
}
function ziYolla(I, p) {
  const k = kBul(p.kid); let aura = 0;
  if (k && I.ne[0] === 'k' && typeof tpAura === 'function') { try { aura = tpAura({ k, ad: p.ad }) || 0; } catch (e) { /* yok */ } }
  const m = { t: 'zarIste', id: I.id, ne: I.ne, mod: I.mod, not: I.not, aura }; if (I.kz && I.goster) m.kz = I.kz;
  ES.baglantilar.forEach(b => { if (b.esId === p.esId) esGonder(b.conn, m); });
}
function ziYerine(I, p, sessiz) {
  const k = kBul(p.kid); if (!k || p.sonuc) return;
  const s = hesaplaK(k); const [t, a] = I.ne.split(':');
  const e = durumEtkisi(ozDurumlar(k.ch), t === 'k' ? 'kurtarma' : 'kontrol', a);
  const toplam = d20At(ziBonus(s, I.ne) + yorgunCeza(k.ch), p.ad, ziAd(I.ne) + ' (DM attı)', zarModuBirlestir(I.mod, e));
  p.sonuc = { toplam, nat: (dm.kayit[0] || {}).nat, oto: t === 'k' ? e.oto || '' : '', dm: true };
  if (p.esId) ES.baglantilar.forEach(b => { if (b.esId === p.esId) esGonder(b.conn, { t: 'zarIsteBitti', id: I.id }); });
  if (!sessiz) { ziBitti(I); kayitCiz(); dmKaydet(); ziTakip(); }
}
function ziBasari(I, r) { return !!I.kz && !r.oto && r.toplam >= I.kz; }
function ziBitti(I) {
  if (I.yazildi || I.kisi.some(p => !p.sonuc)) return; I.yazildi = true;
  const n = I.kisi.filter(p => ziBasari(I, p.sonuc)).length;
  kayitEkle({ kim: 'DM', ne: `📨 ${ziAd(I.ne)}${I.kz ? ' · KZ ' + I.kz : ''}`, detay: I.kisi.map(p => `${p.ad} ${p.sonuc.toplam}${I.kz ? (ziBasari(I, p.sonuc) ? ' ✔' : ' ✖') : ''}`).join(', '), toplam: I.kz ? `${n}/${I.kisi.length}` : '📨', dmOzel: true });
}
function ziDmMesaj(b, m) {
  const I = ZI.istek.find(x => x.id === m.id); const p = I && I.kisi.find(x => x.esId === b.esId); if (!p) return;
  if (p.sonuc && (p.sonuc.dm || !m.yeniden)) return;
  const toplam = Math.round(+m.toplam); if (!Number.isFinite(toplam) || Math.abs(toplam) > 200) return;
  const eski = I.yazildi; p.sonuc = { toplam, nat: m.nat === 20 || m.nat === 1 ? m.nat : null, oto: String(m.oto || '').slice(0, 30) };
  if (eski) I.yazildi = false; // ilhamla yeniden atıldı: özet yeniden yazılsın
  ziBitti(I); kayitCiz(); dmKaydet(); ziTakip();
  if (!document.getElementById('zi-takip')) esBildirimGoster(`📨 ${p.ad}: ${ziAd(I.ne)} ${toplam}`);
}
function ziTakip() {
  let d = document.getElementById('zi-takip'); const L = ZI.istek.filter(I => !I.kapali);
  if (!L.length) { if (d) d.remove(); return; }
  if (!d) { d = document.createElement('div'); d.id = 'zi-takip'; d.setAttribute('role', 'status'); document.body.appendChild(d); }
  d.innerHTML = L.map(I => `<section data-zi-id="${I.id}"><div class="zi-ust"><b>📨 ${esc(ziAd(I.ne))}${I.kz ? ` · KZ ${I.kz}` : ''}</b><button type="button" data-zi="takipKapat" title="Kapat" aria-label="Kapat">×</button></div>
    ${I.not ? `<small class="zi-not">${esc(I.not)}</small>` : ''}<ul>${I.kisi.map((p, i) => { const r = p.sonuc; const ok = r && ziBasari(I, r);
      return `<li class="${!r ? 'bekle' : I.kz ? (ok ? 'ok' : 'yok') : ''}"><span>${esc(p.ad)}</span>${r ? `<b>${r.toplam}</b><small>${r.nat === 20 ? 'doğal 20 ' : r.nat === 1 ? 'doğal 1 ' : ''}${r.oto ? 'otomatik başarısız: ' + esc(r.oto) : I.kz ? (ok ? '✔ başarılı' : '✖ başarısız') : ''}${r.dm ? ' · siz attınız' : ''}</small>`
        : `<small>⏳ bekleniyor</small><button type="button" class="dugme kucuk" data-zi="tekrar" data-i="${i}" title="İsteği yeniden gönder">🔁</button><button type="button" class="dugme kucuk" data-zi="yerine" data-i="${i}" title="Onun yerine siz atın">🎲</button>`}</li>`; }).join('')}</ul>
    ${I.kz && I.kisi.length > 1 && I.yazildi ? (() => { const n = I.kisi.filter(p => ziBasari(I, p.sonuc)).length; return `<small class="zi-grup">${n}/${I.kisi.length} başarılı · grup kontrolüyse ${n * 2 >= I.kisi.length ? 'grup <b>başardı</b>' : 'grup <b>başaramadı</b>'}</small>`; })() : ''}</section>`).join('');
}
if (E5_DM) {
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-zi]'); if (!b) return;
    const a = b.dataset.zi; if (a === 'ac') { ziAc(); return; } if (a === 'gonder') { ziGonder(); return; }
    const kap = b.closest('[data-zi-id]'); const I = kap && ZI.istek.find(x => x.id === kap.dataset.ziId); if (!I) return;
    if (a === 'takipKapat') { I.kapali = true; ziTakip(); return; }
    const p = I.kisi[+b.dataset.i]; if (!p) return;
    if (a === 'yerine') ziYerine(I, p);
    else if (a === 'tekrar') { if (ziBagli().has(p.esId)) { ziYolla(I, p); esBildirimGoster(`📨 İstek ${p.ad} için yeniden gönderildi`); } else alert(`${p.ad} şu an bağlı değil. 🎲 ile onun yerine atabilirsiniz.`); }
  });
  if (typeof masaOrtaHTML === 'function') {
    const _mo5 = masaOrtaHTML;
    masaOrtaHTML = function () { return _mo5.apply(this, arguments).replace('<span class="masa-cbos"></span>', '<button type="button" class="masa-cd" data-zi="ac" title="Oyuncunun ekranına zar isteği gönder"><span>📨</span><b>Zar iste</b></button><span class="masa-cbos"></span>'); };
  }
}

/* ---------- oyuncu */
function ziOyMesaj(m) {
  if (E5_DM) return;
  const id = String(m.id || '').slice(0, 40); const var_ = TP.kartlar.find(k => k.id === id);
  if (m.t === 'zarIsteBitti') { if (var_ && !var_.bitti) { var_.bitti = true; var_.sonuc = 'Zarı DM attı.'; tpCiz(); } return; }
  if (!id || !ziAd(m.ne)) return;
  if (var_) { if (!var_.bitti) { var_.kapali = false; tpCiz(); } return; }
  TP.kartlar.unshift({ id, tur: 'iste', v: { ne: String(m.ne), kz: Math.round(e5Say(m.kz, 0, 40, 0)), mod: ['avantaj', 'dezavantaj'].includes(m.mod) ? m.mod : 'normal', not: String(m.not || '').slice(0, 160), aura: e5Say(m.aura, 0, 10, 0) } });
  TP.kartlar = TP.kartlar.slice(0, 12); tpCiz();
}
function ziOyBonus(s, v) { return ziBonus(s, v.ne) + (v.ne[0] === 'k' ? Math.max(0, v.aura - (s.auraKoruma || 0)) : 0); }
function ziKartHTML(k, c, s) {
  const v = k.v; const b = s ? ziOyBonus(s, v) : 0;
  return `<div class="tp-kart iste${k.bitti ? ' bitti' : ''}" data-tp="${esc(k.id)}"><div class="tp-ust">📨 DM zar istiyor: <b>${esc(ziAd(v.ne))}</b><button type="button" class="tp-kapat" data-tp-sec="kapat" title="Kapat">×</button></div>
    ${v.not ? `<div class="tp-satir">${esc(v.not)}</div>` : ''}${v.kz || v.mod !== 'normal' ? `<div class="tp-satir">${v.kz ? `Zorluk: <b>KZ ${v.kz}</b> ` : ''}${v.mod !== 'normal' ? `<i>${ziModAd[v.mod]} atılır</i>` : ''}</div>` : ''}
    ${k.sonuc ? `<div class="tp-sonuc">${esc(k.sonuc)}</div>` : ''}${k.bitti ? '' : `<div class="tp-secenek"><button type="button" class="dugme kucuk ana" data-tp-sec="at">🎲 At (d20 ${isaret(b)})</button></div>`}</div>`;
}
function ziKartTik(k) {
  const c = tpBaglam(); if (!c || k.bitti) return; const s = hesapla(c.ch); const [t, a] = k.v.ne.split(':');
  const el = document.createElement('span');
  Object.assign(el.dataset, { r: String(ziOyBonus(s, k.v)), rAd: `📨 ${ziAd(k.v.ne)}`, rTur: t === 'k' ? 'kurtarma' : 'kontrol', ziId: k.id, ziMod: k.v.mod });
  if (t === 'k') el.dataset.rYet = a; if (k.v.kz) el.dataset.rHedef = String(k.v.kz);
  ozAt(el);
}
if (!E5_DM && typeof ozAt === 'function') {
  const _oa5 = ozAt;
  ozAt = function (el) {
    const ds = el && el.dataset; if (!ds || !ds.ziId) return _oa5.apply(this, arguments);
    const k = TP.kartlar.find(x => x.id === ds.ziId); const c = tpBaglam(); const once = OZ.gecmis[0]; const m0 = OZ.mod;
    OZ.mod = zarModuBirlestir(m0, { av: ds.ziMod === 'avantaj' ? ['DM'] : [], dez: ds.ziMod === 'dezavantaj' ? ['DM'] : [] });
    let r; try { r = _oa5.apply(this, arguments); } finally { OZ.mod = m0; if (typeof ozPanel === 'function') ozPanel(); }
    const g = OZ.gecmis[0]; if (!k || !g || g === once) return r;
    const oto = ds.rTur === 'kurtarma' && c ? durumEtkisi(ozDurumlar(c.ch), 'kurtarma', ds.rYet || '').oto : '';
    esGonder(ES.conn, { t: 'zarCevap', id: k.id, toplam: g.toplam, nat: g.sinif === 'nat20' ? 20 : g.sinif === 'nat1' ? 1 : null, oto, yeniden: !!k.bitti });
    k.bitti = true; k.sonuc = `🎲 Sonuç: ${g.toplam}${g.sinif === 'nat20' ? ' (doğal 20!)' : g.sinif === 'nat1' ? ' (doğal 1)' : ''}${k.v.kz ? (!oto && g.toplam >= k.v.kz ? ' · başarılı' : ' · başarısız') : ' · DM\'e gönderildi'}`;
    tpCiz(); clearTimeout(k.zaman); k.zaman = setTimeout(() => { k.kapali = true; tpCiz(); }, 9000);
    return r;
  };
}

/* ======================= 3) duvarlardan geçiş (oyuncu jetonu) ======================= */
/* true: eski kareden yeni kareye makul uzunlukta yürünebilir yol yok. Sahte duvar ve ağaçlık geçişi engellemez. */
function dvYolEngel(H, eski, yeni, boy) {
  if (H.duvarEngel === false || !Array.isArray(eski)) return false;
  const kay = Math.floor(((boy || 1) - 1) / 2); const x0 = eski[0] + kay, y0 = eski[1] + kay, x1 = yeni[0] + kay, y1 = yeni[1] + kay;
  if (x0 === x1 && y0 === y1) return false;
  const D = (H.duvarlar || []).filter(d => !(d.k && d.a) && d.t !== 'sahte' && d.t !== 'agac' && dvUzaklik(x0 + 0.5, y0 + 0.5, d) >= 0.02);
  const gk = (H.isaretler || []).some(m => m.t === 'gkapi' && m.gizli); let opak = H.zindan || gk ? hsOpak(H) : null;
  if (opak && opak(y0 * 1000 + x0)) opak = null; // kayanın içinde başlayan jeton takılı kalmasın
  if (!D.length && !opak) return false;
  const K = new Map(); D.forEach(d => { for (let y = Math.floor(Math.min(d.y1, d.y2)) - 1; y <= Math.max(d.y1, d.y2) + 1; y++) for (let x = Math.floor(Math.min(d.x1, d.x2)) - 1; x <= Math.max(d.x1, d.x2) + 1; x++) { const a = y * 1000 + x; if (!K.has(a)) K.set(a, []); K.get(a).push(d); } });
  const adim = (x, y, X, Y) => X >= 0 && Y >= 0 && !(opak && opak(Y * 1000 + X)) && !(K.get(y * 1000 + x) || []).some(d => hsKesisir(x + 0.5, y + 0.5, X + 0.5, Y + 0.5, d.x1, d.y1, d.x2, d.y2));
  const duz = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); const sinir = Math.max(6, Math.min(duz + 30, Math.ceil(duz * 1.5) + 1));
  const gor = new Set([y0 * 1000 + x0]); let uc = [[x0, y0]];
  for (let n = 0; n < sinir && uc.length; n++) {
    const son = [];
    for (const [x, y] of uc) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const X = x + a, Y = y + b, m = Y * 1000 + X; if ((!a && !b) || gor.has(m) || !adim(x, y, X, Y)) continue;
      if (X === x1 && Y === y1) return false;
      if (Math.max(Math.abs(x1 - X), Math.abs(y1 - Y)) > sinir - n - 1) continue;
      gor.add(m); son.push([X, Y]);
    }
    uc = son;
  }
  return true;
}
/* oyuncu: DM hareketi reddetti → jeton hemen eski yerine döner, harcanan hareket geri verilir */
function hrJetonRed(m) {
  const j = ES.harita && ES.harita.jetonlar.find(z => z.ad === m.ad); const x = +m.x, y = +m.y; if (!j || !Number.isFinite(x) || !Number.isFinite(y)) return;
  delete HR.bekleyen[j.ad];
  const c = j.yoldas ? null : tpBaglam(); if (c && typeof ekoAl === 'function') { const E = ekoAl(c); E.ft = Math.max(0, (E.ft || 0) - Math.max(Math.abs(j.x - x), Math.abs(j.y - y)) * 5); ekoKaydet(c); }
  j.x = x; j.y = y; hrOyYenile(); esBildirimGoster(m.k ? '🔒 DM bu jetonu kilitledi: şimdilik oynatamazsın.' : '🧱 Yol kapalı: oraya yürüyemiyorsun.');
}
if (E5_DM) document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-dv-yapis]')) DVC.yapis = e.target.checked; });
if (E5_DM) document.addEventListener('change', e => {
  if (!e.target.matches || !e.target.matches('[data-dv-engel]')) return;
  const H = dvDm(); if (e.target.checked) delete H.duvarEngel; else H.duvarEngel = false; dmKaydet();
});

/* ======================= 4) ayarlanabilir ışık ======================= */
/* ayar: { r: parlak ft, l: loş ft, c: renk, aci, yon (0 = sağ, saat yönünde), s: canlandırma, h: hız 1-3, g: güç %, kapali } */
const ISK_VARS = { ates: { r: 20, l: 10, c: '#ff9a3c', s: 'titreme' }, fener: { r: 15, l: 15, c: '#ffc46b', s: '' }, mum: { r: 5, l: 5, c: '#ffb347', s: 'titreme' }, isik: { r: 20, l: 20, c: '#fff1c4', s: '' } };
const ISK_JETON = { mum: ISK_VARS.mum, mesale: { r: 20, l: 20, c: '#ff9a3c', s: 'titreme' }, fener: { r: 30, l: 30, c: '#ffc46b', s: '' } };
const ISK_ANIM = { '': 'Sabit', titreme: 'Titreme (ateş)', nabiz: 'Nabız (büyülü)', yanson: 'Yanıp sönme' };
const ISK_HAZIR = [['🕯 Mum', ISK_VARS.mum], ['🔥 Meşale', ISK_JETON.mesale], ['🏮 Fener', ISK_JETON.fener], ['🔦 Hedefli fener', { r: 60, l: 60, c: '#ffe2a0', s: '', aci: 60 }], ['🔮 Büyülü mavi', { r: 20, l: 20, c: '#5aa9ff', s: 'nabiz' }], ['☠ Lanetli yeşil', { r: 10, l: 20, c: '#6bdc5a', s: 'nabiz' }], ['🌋 Lav', { r: 15, l: 15, c: '#ff4a1c', s: 'titreme' }]];
function iskTam(a) {
  a = a || {};
  return { r: e5Say(a.r, 0, 120, 20), l: e5Say(a.l, 0, 120, 0), c: e5Renk(a.c, '#ffc46b'), aci: e5Say(a.aci, 15, 360, 360), yon: e5Say(a.yon, 0, 360, 0), s: ISK_ANIM[a.s] ? a.s : '', h: e5Say(a.h, 1, 3, 2), g: e5Say(a.g, 10, 100, 60), kapali: !!a.kapali };
}
function iskEsya(x) { return x.isik || ISK_VARS[x.t] ? iskTam(Object.assign({}, ISK_VARS[x.t], x.isik)) : null; }
function iskJeton(H, ad) { const t = (H.jetonIsik || {})[ad]; return t && ISK_JETON[t] ? iskTam(Object.assign({}, ISK_JETON[t], (H.jetonIsikA || {})[ad])) : null; }
/* haritadaki yanan ışıklar: x,y = kaynağın karesi · cx,cy = merkez (kare birimi) · r = toplam yarıçap (kare) */
function isListe(H) {
  const L = [];
  const ekle = (a, t, x, y, cx, cy, ek) => { const r = Math.round((a.r + a.l) / 5); if (!a.kapali && r > 0) L.push(Object.assign({ t, x, y, cx, cy, r, aci: a.aci, yon: a.yon, a }, ek)); };
  (H.esyalar || []).forEach(x => { const a = iskEsya(x); if (!a) return; const w = +x.w || 1, h = +x.h || 1; ekle(a, x.t, x.x + Math.floor((w - 1) / 2), x.y + Math.floor((h - 1) / 2), x.x + w / 2, x.y + h / 2, { ozel: !!x.isik }); });
  if (Object.keys(H.jetonIsik || {}).length) hrDmJetonlar().forEach(j => { if (j.dustu) return; const a = iskJeton(H, j.ad); if (!a) return; const b = j.boy || 1; ekle(a, 'j', j.x + Math.floor(b / 2), j.y + Math.floor(b / 2), j.x + b / 2, j.y + b / 2, { gizli: j.gizli, ozel: !!(H.jetonIsikA || {})[j.ad] }); });
  return L;
}
function isKoniIcinde(I, dx, dy) { if (!dx && !dy) return true; const f = Math.abs(((Math.atan2(dy, dx) * 180 / Math.PI - I.yon) % 360 + 540) % 360 - 180); return f <= I.aci / 2 + 2; }
/* ışığın duvarlarla kesilmiş biçimi: % cinsinden köşeler; kesilme yoksa ve tam daireyse '' */
const ISP = new Map();
function isPoly(H, I) {
  const R = (I.a.r + I.a.l) / 5; const tam = I.aci >= 360;
  const D = (H.duvarlar || []).filter(d => !(d.k && d.a) && !['gorunmez', 'pencere', 'agac'].includes(d.t) && Math.max(d.x1, d.x2) >= I.cx - R && Math.min(d.x1, d.x2) <= I.cx + R && Math.max(d.y1, d.y2) >= I.cy - R && Math.min(d.y1, d.y2) <= I.cy + R);
  const gk = [...hsGizliKapilar(H)].filter(n => Math.abs(n % 1000 - I.cx) <= R + 1 && Math.abs(Math.floor(n / 1000) - I.cy) <= R + 1);
  const opak = H.zindan || gk.length ? hsOpak(H) : null;
  if (tam && !D.length && !opak) return '';
  const anahtar = [I.cx, I.cy, R, I.aci, I.yon, H.zindan ? H.zindan.resimId : '', gk.join(), D.map(d => [d.x1, d.y1, d.x2, d.y2].join()).join(';')].join('|');
  if (ISP.has(anahtar)) return ISP.get(anahtar);
  const bas = tam ? 0 : (I.yon - I.aci / 2) * Math.PI / 180, gen = (tam ? 360 : I.aci) * Math.PI / 180; const N = Math.max(8, Math.round(120 * gen / (2 * Math.PI)));
  const acilar = []; for (let i = 0; i <= N; i++) if (!tam || i < N) acilar.push(gen * i / N);
  D.slice(0, 60).forEach(d => [[d.x1, d.y1], [d.x2, d.y2]].forEach(([x, y]) => { if (Math.hypot(x - I.cx, y - I.cy) > R) return; let a = (Math.atan2(y - I.cy, x - I.cx) - bas) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; [a - 0.002, a + 0.002].forEach(z => { if (z >= 0 && z <= gen) acilar.push(z); }); }));
  acilar.sort((a, b) => a - b);
  let kesik = !tam; const P = tam ? [] : [[50, 50]];
  acilar.forEach(z => {
    const ux = Math.cos(bas + z), uy = Math.sin(bas + z); let u = R;
    D.forEach(d => { const ex = d.x2 - d.x1, ey = d.y2 - d.y1; const p = ux * ey - uy * ex; if (Math.abs(p) < 1e-9) return; const wx = d.x1 - I.cx, wy = d.y1 - I.cy; const t = (wx * ey - wy * ex) / p, s = (wx * uy - wy * ux) / p; if (t > 0.02 && t < u && s >= -1e-6 && s <= 1 + 1e-6) u = t; });
    if (opak) for (let t = 0.5; t < u; t += 0.1) { const X = Math.floor(I.cx + ux * t), Y = Math.floor(I.cy + uy * t); if (X < 0 || Y < 0 || opak(Y * 1000 + X)) { u = Math.min(u, t + 0.35); break; } }
    if (u < R - 0.01) kesik = true;
    P.push([Math.round(500 + 500 * u / R * ux) / 10, Math.round(500 + 500 * u / R * uy) / 10]);
  });
  const sonuc = kesik ? P : ''; if (ISP.size > 400) ISP.clear(); ISP.set(anahtar, sonuc); return sonuc;
}
function isGonder(H, dmMi) {
  const evre = !H.zindan && H.isikEtki !== false && typeof hvEvre === 'function' ? hvEvre(hvZaman(H.zaman).dk).ad : ''; const gunduz = ['Gündüz', 'Şafak'].includes(evre);
  return isListe(H).filter(I => dmMi || (!I.gizli && (!H.sis || hsAlanAcik(H, Math.max(0, I.x - I.r), Math.max(0, I.y - I.r), I.r * 2 + 1, I.r * 2 + 1)))).slice(0, 80).map(I => {
    const o = { x: I.cx, y: I.cy, r: I.a.r, l: I.a.l, c: I.a.c, g: Math.round(I.a.g * (gunduz && !I.ozel ? 0.4 : 1)) }; if (I.a.s) { o.s = I.a.s; o.h = I.a.h; }
    const p = isPoly(H, I); if (p) o.p = p; return o;
  });
}
function isKatman(k) {
  const el = k.querySelector('.hr-isiklar'); const d = k._d; if (!el || !d) return; const h = Math.max(10, +d.hucre || 50), ox = +d.ox || 0, oy = +d.oy || 0;
  const html = (Array.isArray(d.isiklar) ? d.isiklar : []).slice(0, 80).map((I, i) => {
    const a = iskTam(I); const R = (a.r + a.l) / 5 * h; const cx = ox + e5Say(I.x, -50, 1050, 0) * h, cy = oy + e5Say(I.y, -50, 1050, 0) * h; if (!R) return '';
    const g = e5Say(I.g, 1, 100, 60) / 100; const rgb = [1, 3, 5].map(n => parseInt(a.c.slice(n, n + 2), 16)).join(','); const par = Math.round(a.r / (a.r + a.l) * 100); const s = v => `rgba(${rgb},${(v * g).toFixed(3)})`;
    const kl = Array.isArray(I.p) && I.p.length > 2 ? `clip-path:polygon(${I.p.slice(0, 400).map(p => `${+p[0] || 0}% ${+p[1] || 0}%`).join(',')});` : '';
    return `<i class="hr-isk${a.s ? ' isk-' + a.s : ''}" style="left:${cx - R}px;top:${cy - R}px;width:${2 * R}px;height:${2 * R}px;background:radial-gradient(circle closest-side,${s(0.75)},${s(0.5)} ${Math.round(par * 0.7)}%,${s(0.28)} ${par}%,${s(0)} 100%);${kl}--isk-h:${[0, 1.7, 1, 0.55][Math.round(a.h)]};animation-delay:-${(i * 0.73 % 3).toFixed(2)}s"></i>`;
  }).join('');
  if (el._h !== html) { el._h = html; el.innerHTML = html; }
}

/* ---------- ışık ayar paneli (DM) */
const ISK = { hedef: null };
function iskNesne(H) {
  const T = ISK.hedef; if (!T) return null;
  if (T.id) { const x = (H.esyalar || []).find(z => z.id === T.id); return x ? { ad: (HE_ESYA[x.t] || { ad: 'Eşya' }).ad.replace(/ \(.*\)/, ''), al: () => iskEsya(x), kendi: () => x.isik, yaz: v => { x.isik = v; }, sil: () => { delete x.isik; }, isikli: !!ISK_VARS[x.t] } : null; }
  return (H.jetonIsik || {})[T.jeton] ? { ad: T.jeton, al: () => iskJeton(H, T.jeton), kendi: () => (H.jetonIsikA || {})[T.jeton], yaz: v => { H.jetonIsikA = H.jetonIsikA || {}; H.jetonIsikA[T.jeton] = v; }, sil: () => { if (H.jetonIsikA) delete H.jetonIsikA[T.jeton]; }, isikli: true } : null;
}
function iskPanel() {
  const N = iskNesne(hrDm()); if (!N) return '';
  const bas = `<div class="hx-p-bas"><b>💡 Işık: ${esc(N.ad)}</b><button type="button" data-hx="kapat" title="Kapat">×</button></div>`;
  const hazir = `<div class="hx-p-sat">${ISK_HAZIR.map(([a], i) => `<button type="button" class="dugme kucuk" data-isk-hazir="${i}">${a}</button>`).join('')}</div>`;
  const a = N.al(); if (!a) return bas + '<p class="hx-p-not">Bu eşya şu an ışık vermiyor. Bir ışık seçin:</p>' + hazir;
  const kay = (key, ad, en, cok, adim, birim) => `<label class="isk-sat"><span>${ad}</span><input type="range" data-isk="${key}" min="${en}" max="${cok}" step="${adim}" value="${a[key]}"><b data-isk-y="${key}" data-birim="${birim}">${a[key]}${birim}</b></label>`;
  return `${bas}${hazir}
    ${kay('r', 'Parlak ışık', 0, 120, 5, ' ft')}${kay('l', 'Loş ışık (ek)', 0, 120, 5, ' ft')}${kay('aci', 'Yayılma açısı', 15, 360, 15, '°')}${kay('yon', 'Yön', 0, 345, 15, '°')}${kay('g', 'Güç', 10, 100, 5, '%')}
    <div class="hx-p-sat"><label>Renk <input type="color" data-isk="c" value="${a.c}"></label>
      <label>Canlandırma <select data-isk="s">${Object.entries(ISK_ANIM).map(([v, t]) => `<option value="${v}"${a.s === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>Hız <select data-isk="h">${[[1, 'Yavaş'], [2, 'Orta'], [3, 'Hızlı']].map(([v, t]) => `<option value="${v}"${Math.round(a.h) === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>
    <div class="hx-p-sat"><button type="button" class="dugme kucuk${a.kapali ? ' ana' : ''}" data-isk-is="yak">${a.kapali ? '🔥 Yak' : '🌑 Söndür'}</button>${N.kendi() ? `<button type="button" class="dugme kucuk" data-isk-is="sifirla">↺ ${N.isikli ? 'Varsayılana dön' : 'Işığı kaldır'}</button>` : ''}</div>
    <p class="hx-p-not">Yön yalnızca açı 360°'den küçükken etkilidir (0° sağ, 90° aşağı). Savaş sisi ve görüş hattı açıkken ışığın ulaştığı yerler oyunculara görünür.</p>`;
}
function iskKaydet(H, ciz5) {
  if (typeof HS !== 'undefined') HS.gorA = ''; hrDmYenile();
  clearTimeout(ISK.zaman); ISK.zaman = setTimeout(dmKaydet, 250);
  if (ciz5 && HR.dmKok) { const h = iskPanel(); if (h) hxPanelYaz(HR.dmKok, 'isk', h); else hxPanelKapat(HR.dmKok); }
}
if (E5_DM) {
  const _ei5 = hxEsyaIslem;
  hxEsyaIslem = function (ne) {
    if (ne !== 'isik') { const r = _ei5.apply(this, arguments); if (ne === 'sil' && HR.dmKok) { const p = HR.dmKok.querySelector('.hx-panel'); if (!p.hidden && p.dataset.tur === 'isk') p.hidden = true; } return r; }
    ISK.hedef = { id: HX.secEsya }; const h = iskPanel(); if (h) hxPanelYaz(HR.dmKok, 'isk', h);
  };
  const degis = e => {
    const t = e.target; if (!t.dataset || !t.dataset.isk) return; const H = hrDm(); const N = iskNesne(H); if (!N) return;
    const key = t.dataset.isk; const v = key === 'c' || key === 's' ? t.value : +t.value; const a = N.al(); if (!a) return; a[key] = v; if (!a.kapali) delete a.kapali; N.yaz(a);
    const y = t.closest('.hx-panel').querySelector(`[data-isk-y="${key}"]`); if (y) y.textContent = v + y.dataset.birim;
    iskKaydet(H, false);
  };
  document.addEventListener('input', degis); document.addEventListener('change', degis);
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-isk-hazir],[data-isk-is],[data-isk-jt]'); if (!b) return; const H = hrDm();
    if (b.dataset.iskJt) { ISK.hedef = { jeton: b.dataset.iskJt }; if (typeof masaPopAc === 'function' && dm.masaPop) masaPopAc(''); const h = iskPanel(); if (h && HR.dmKok) hxPanelYaz(HR.dmKok, 'isk', h); return; }
    const N = iskNesne(H); if (!N) return;
    if (b.dataset.iskHazir) { const y = N.al(); N.yaz(Object.assign({}, ISK_HAZIR[+b.dataset.iskHazir][1], { yon: y ? y.yon : 0 })); }
    else if (b.dataset.iskIs === 'yak') { const a = N.al(); a.kapali = !a.kapali; if (!a.kapali) delete a.kapali; N.yaz(a); }
    else if (b.dataset.iskIs === 'sifirla') N.sil();
    iskKaydet(H, true);
  });
  if (typeof hxGorselDugme === 'function') {
    const _gd5 = hxGorselDugme;
    hxGorselDugme = function (j) { const h = _gd5.apply(this, arguments); return (hrDm().jetonIsik || {})[j.ad] ? h + `<button type="button" class="dugme kucuk" data-isk-jt="${esc(j.ad)}" title="Işığın rengi, yarıçapı, açısı ve titremesi">💡</button>` : h; };
  }
}

/* ======================= 2) haritada not iğneleri ======================= */
/* H.igneler = [{ id, x, y (kare birimi, ondalıklı), ad, not (DM), acik (oyuncu), ikon, renk, gizli, df: defter kaydı }] */
const IGN_IKON = ['📌', '❗', '❓', '⭐', '🏰', '🏠', '🍺', '⚔', '💀', '💰', '🗝', '📜', '🧑', '🔥', '🕳', '⛩', '🪜'];
const IGN_RENK = ['#d32f2f', '#f57c00', '#c9a227', '#2e7d32', '#1976d2', '#6a3fb5', '#455a64'];
function ignListe(H) { return Array.isArray(H.igneler) ? H.igneler : []; }
function ignDf(n) { return n.df && typeof dfBul === 'function' ? dfBul(n.df) || null : null; }
function ignGorunum(H, dmMi) {
  return ignListe(H).filter(n => dmMi || (!n.gizli && (!H.sis || hsAcikMi(H, Math.floor(n.x), Math.floor(n.y), 1)))).slice(0, 200).map(n => {
    const d = ignDf(n); const o = { id: n.id, x: n.x, y: n.y, ad: n.ad || (d && d.ad) || 'İğne', ikon: n.ikon, renk: n.renk }; if (n.git && (dmMi || n.serbest !== false)) o.git = shSahneAd(n.git.s);
    if (dmMi) { o.gizli = !!n.gizli; return o; }
    o.m = [n.acik, d && d.paylas ? d.acik : ''].filter(Boolean).join('\n\n').slice(0, 3000);
    if (d && d.paylas && d.gorsel && typeof grAl === 'function' && grAl(d.gorsel)) o.g = hxPaylas(grAl(d.gorsel));
    return o;
  });
}
function ignKatman(k) {
  const el = k.querySelector('.hr-igneler'); const d = k._d; if (!el || !d) return; const h = Math.max(10, +d.hucre || 50), ox = +d.ox || 0, oy = +d.oy || 0; const s = Math.max(20, h * 0.62);
  const html = (Array.isArray(d.igneler) ? d.igneler : []).slice(0, 200).map(n => `<button type="button" class="hr-igne${n.gizli ? ' gizli' : ''}" data-igne="${esc(n.id)}" style="left:${ox + (+n.x || 0) * h}px;top:${oy + (+n.y || 0) * h}px;--ig:${s}px;--ir:${e5Renk(n.renk, '#d32f2f')}" title="${esc(n.ad)}${n.gizli ? ' (yalnızca siz görüyorsunuz)' : ''}"><i>${esc(IGN_IKON.includes(n.ikon) ? n.ikon : '📌')}</i><small>${esc(n.ad)}</small></button>`).join('');
  if (el._h !== html) { el._h = html; el.innerHTML = html; }
  k.classList.toggle('ign-koy', k._mod === 'igne');
}
function ignBul(id) { return ignListe(hrDm()).find(n => n.id === id); }
function ignPanel(n) {
  const d = ignDf(n); const L = typeof dfListe === 'function' ? dfListe() : [];
  const sec = Object.entries(DEFTER_TUR).map(([t, ad]) => { const G = L.filter(x => x.tur === t); return G.length ? `<optgroup label="${esc(ad)}">${G.map(x => `<option value="${esc(x.id)}"${n.df === x.id ? ' selected' : ''}>${esc(x.ad)}</option>`).join('')}</optgroup>` : ''; }).join('');
  return `<div class="hx-p-bas"><b>${esc(n.ikon || '📌')} Not iğnesi</b><button type="button" data-hx="kapat" title="Kapat">×</button></div>
    <input type="text" class="ign-tam" data-ign-a="ad" maxlength="80" value="${esc(n.ad || '')}" placeholder="${esc(d ? d.ad : 'Ad (ör. Terk edilmiş değirmen)')}" aria-label="İğnenin adı">
    <div class="hx-p-sat ign-ikon">${IGN_IKON.map(i => `<button type="button" class="${n.ikon === i ? 'aktif' : ''}" data-ign="ikon" data-v="${i}" aria-label="Simge ${i}">${i}</button>`).join('')}</div>
    <div class="hx-p-sat ign-renk">${IGN_RENK.map(r => `<button type="button" class="${n.renk === r ? 'aktif' : ''}" data-ign="renk" data-v="${r}" style="background:${r}" aria-label="Renk ${r}"></button>`).join('')}</div>
    <label class="ign-et">📖 Defter kaydı <select data-ign-a="df"><option value="">— bağlı değil —</option>${sec}</select></label>
    ${d ? `<div class="ign-df">${d.metin ? `<div>${esc(d.metin.slice(0, 600)).replace(/\n/g, '<br>')}${d.metin.length > 600 ? '…' : ''}</div>` : '<small>Bu kayıtta DM notu yok.</small>'}<button type="button" class="dugme kucuk" data-ign="defter">📖 Defterde aç</button>${d.paylas ? '' : ' <small>Kayıt oyuncularla paylaşılmıyor; metni iğnede görünmez.</small>'}</div>` : '<div class="hx-p-sat"><button type="button" class="dugme kucuk" data-ign="yeniDf">＋ Bu iğneden defter kaydı oluştur</button></div>'}
    <label class="ign-et">🔒 Size özel not <textarea data-ign-a="not" rows="3" maxlength="3000" placeholder="Yalnızca siz görürsünüz">${esc(n.not || '')}</textarea></label>
    <label class="hx-p-sat"><input type="checkbox" data-ign-a="goster"${n.gizli ? '' : ' checked'}> 👁 İğneyi oyunculara göster</label>
    ${n.gizli ? '' : `<label class="ign-et">Oyuncuların göreceği metin <textarea data-ign-a="acik" rows="3" maxlength="3000" placeholder="İğneye tıklayan oyuncu bunu okur">${esc(n.acik || '')}</textarea></label>`}
    <div class="hx-p-sat"><button type="button" class="dugme kucuk" data-ign="sil">🗑 İğneyi sil</button></div>`;
}
function ignAc(k, n) { k._ign = n.id; hxPanelYaz(k, 'ign', ignPanel(n)); }
function ignOyPanel(n) {
  const g = n.g ? (GR.depo[n.g] ? `<img src="${GR.depo[n.g]}" alt="">` : (grIste(n.g), '<small>🖼 Görsel yükleniyor…</small>')) : '';
  return `<div class="hx-p-bas"><b>${esc(IGN_IKON.includes(n.ikon) ? n.ikon : '📌')} ${esc(n.ad)}</b><button type="button" data-hx="kapat" title="Kapat">×</button></div>${g}<div class="ign-metin">${n.m ? esc(n.m).replace(/\n/g, '<br>') : '<small>DM bu yer için not yazmamış.</small>'}</div>`;
}
function ignKaydet() { hrDmYenile(); clearTimeout(ISK.zaman2); ISK.zaman2 = setTimeout(dmKaydet, 300); }
if (typeof hxBas === 'function') {
  const _b8 = hxBas;
  hxBas = function (k, e) {
    const solTus = e.pointerType !== 'mouse' || e.button === 0; const el = e.target.closest && e.target.closest('.hr-igne');
    if (!k._g || !k._d || !solTus) return _b8.apply(this, arguments);
    const dmMi = hxDmMi(k); const d = k._d, h = Math.max(10, +d.hucre || 50), ox = +d.ox || 0, oy = +d.oy || 0;
    const yer = ev => { const [px, py] = hrSahneNokta(k, ev); return [Math.round(Math.max(0, (px - ox) / h) * 10) / 10, Math.round(Math.max(0, (py - oy) / h) * 10) / 10]; };
    if (dmMi && k._mod === 'igne' && !el && !e.target.closest('.hx-arac, .hx-panel, .hv-rozet, .hr-zoom, .hr-esya-arac')) {
      e.preventDefault(); const H = hrDm(); H.igneler = ignListe(H); if (H.igneler.length >= 200) { alert('En fazla 200 iğne konabilir.'); return true; }
      hrBirakinca(e, ev => { const [x, y] = yer(ev); const n = { id: 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), x, y, ad: '', not: '', acik: '', ikon: '📌', renk: IGN_RENK[0], gizli: true, df: '' };
      if (k._merdiven) Object.assign(n, { ikon: '🪜', ad: 'Merdiven', gizli: false }); k._merdiven = false;
      H.igneler.push(n); k._mod = ''; dmKaydet(); hrDmYenile(); ignAc(k, n); }); return true;
    }
    if (!el || (k._mod && k._mod !== 'igne') || (typeof HR !== 'undefined' && (HR.sablon || (dmMi && HR.arac)))) return _b8.apply(this, arguments);
    e.preventDefault(); const bas = [e.clientX, e.clientY]; let oynadi = false; const n = dmMi ? ignBul(el.dataset.igne) : (d.igneler || []).find(z => z.id === el.dataset.igne); if (!n) return true;
    const ilk = [n.x, n.y], tut = yer(e);
    const hareket = ev => { if (!dmMi || (!oynadi && Math.hypot(ev.clientX - bas[0], ev.clientY - bas[1]) < 5)) return; oynadi = true; const [x, y] = yer(ev); n.x = Math.max(0, Math.round((ilk[0] + x - tut[0]) * 10) / 10); n.y = Math.max(0, Math.round((ilk[1] + y - tut[1]) * 10) / 10); el.style.left = ox + n.x * h + 'px'; el.style.top = oy + n.y * h + 'px'; };
    const son = ev => { window.removeEventListener('pointermove', hareket); window.removeEventListener('pointerup', son); window.removeEventListener('pointercancel', son); if (oynadi) { dmKaydet(); hrDmYenile(); return; } if (ev.type === 'pointercancel') return; if (dmMi) ignAc(k, n); else { k._ign = n.id; hxPanelYaz(k, 'ign', ignOyPanel(n)); } };
    window.addEventListener('pointermove', hareket); window.addEventListener('pointerup', son); window.addEventListener('pointercancel', son);
    return true;
  };
}
if (E5_DM) {
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-ign]'); if (!b) return; const k = HR.dmKok; const a = b.dataset.ign;
    if (a === 'koy' || a === 'merdiven') { k._merdiven = a === 'merdiven'; k._mod = 'igne'; HR.arac = null; HX.secEsya = null; hxPanelKapat(k); hxCiz(k); if (typeof gaBilgi === 'function') gaBilgi(k._merdiven ? '🪜 Merdivenin yerine tıklayın (Esc: vazgeç)' : '📌 İğneyi koymak için haritaya tıklayın (Esc: vazgeç)'); return; }
    const n = ignBul(k && k._ign); if (!n) return;
    if (a === 'ikon' || a === 'renk') { n[a] = b.dataset.v; ignKaydet(); ignAc(k, n); }
    else if (a === 'sil') { if (!confirm(`"${n.ad || (ignDf(n) || {}).ad || 'İğne'}" silinsin mi? (Ctrl+Z ile geri alabilirsiniz.)`)) return; const H = hrDm(); H.igneler = ignListe(H).filter(z => z !== n); hxPanelKapat(k); dmKaydet(); hrDmYenile(); }
    else if (a === 'defter' && ignDf(n)) { dm.defterGorunum = Object.assign({ tur: '', ara: '', sec: '' }, dm.defterGorunum, { tur: '', ara: '', sec: n.df }); dm.sekme = 'defter'; dmKaydet(); ciz(); }
    else if (a === 'yeniDf') { const x = dfYeni('yer', n.ad || 'Yeni yer', n.not || ''); x.acik = n.acik || ''; n.df = x.id; n.not = ''; n.acik = ''; x.paylas = !n.gizli && !!x.acik; dmKaydet(); hrDmYenile(); ignAc(k, n); }
  });
  const yaz = e => {
    const t = e.target; if (!t.dataset || !t.dataset.ignA) return; const k = HR.dmKok; const n = ignBul(k && k._ign); if (!n) return; const a = t.dataset.ignA;
    if (a === 'goster') { if (e.type !== 'change') return; n.gizli = !t.checked; ignKaydet(); ignAc(k, n); }
    else if (a === 'df') { if (e.type !== 'change') return; n.df = t.value; ignKaydet(); ignAc(k, n); }
    else { n[a] = t.value; ignKaydet(); }
  };
  document.addEventListener('input', yaz); document.addEventListener('change', yaz);
}

/* ======================= ortak: katmanlar ve veri ======================= */
if (typeof hrKokOlustur === 'function') {
  const _k5 = hrKokOlustur;
  hrKokOlustur = function () {
    const k = _k5.apply(this, arguments);
    k.querySelector('.hr-esyalar').insertAdjacentHTML('beforebegin', '<div class="hr-isiklar"></div>');
    k.querySelector('.hr-jetonlar').insertAdjacentHTML('beforebegin', '<div class="hr-igneler"></div>');
    return k;
  };
}
if (typeof hxCiz === 'function') {
  const _c5 = hxCiz;
  hxCiz = function (k) {
    const r = _c5.apply(this, arguments);
    try {
      isKatman(k); ignKatman(k);
      const p = k.querySelector('.hx-panel');
      if (!hxDmMi(k) && p && !p.hidden && p.dataset.tur === 'ign') { const n = (k._d.igneler || []).find(z => z.id === k._ign); if (!n) p.hidden = true; else { const h = ignOyPanel(n); if (p._ih !== h) { p._ih = h; p.innerHTML = h; } } }
    } catch (e) { console.error(e); }
    return r;
  };
}
if (E5_DM && typeof hrDmVeri === 'function') {
  const _v5 = hrDmVeri;
  hrDmVeri = function () { const d = _v5.apply(this, arguments); const H = hrDm(); return Object.assign(d, { isiklar: isGonder(H, true), igneler: ignGorunum(H, true) }); };
}
if (E5_DM && typeof haritaGorunum === 'function') {
  const _g5 = haritaGorunum;
  haritaGorunum = function () {
    const a = arguments, t = this;
    return shYayinIle(() => { const d = _g5.apply(t, a); if (d) { const H = hrDm(); d.isiklar = isGonder(H, false); d.igneler = ignGorunum(H, false); } return d; });
  };
}

/* ======================= 5) taşınabilir pencereler ======================= */
/* Konum CSS "translate" ile kaydırılır; pencere yeniden çizilse de yerinde kalsın diye kural olarak yazılır.
   [pencere, tutma yeri, anahtar (hatırlanır) ya da null (her açılışta ortada)] */
const TAS_ANAHTAR = 'dnd5e-pencere-v1';
const TAS = { yer: {}, stil: null };
try { const v = JSON.parse(localStorage.getItem(TAS_ANAHTAR) || '{}'); if (v && typeof v === 'object') Object.entries(v).forEach(([a, p]) => { if (Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)) TAS.yer[a] = p; }); } catch (e) { /* yok */ }
const TAS_PENCERE = [
  ['.masa-pop', ':scope > header', p => `.masa-pop[data-pop="${p.dataset.pop}"]`],
  ['.hx-panel', '.hx-p-bas', p => `.hr-alan .hx-panel[data-tur="${p.dataset.tur}"]`],
  ['#zi-takip', '.zi-ust', () => '#zi-takip'],
  ['#zar-pop', ':scope > header', () => '#zar-pop'],
  ['#tp-kartlar', '.tp-ust', () => '#tp-kartlar'],
  ['#es-ini-yan', '.es-ini-yan-ust', () => '#es-ini-yan'],
  ['#zar-panel', '.zp-mod', () => 'body.onizleme #zar-panel'],
  ['#os-pop', '.os-p-bas', null],
  ['.modal-kutu', '', null], ['.es-kutu', '', null], ['.el-kutu', '', null], ['.tp-kisi-kutu', '', null], ['.gr-kirp-kutu', '', null]
];
const tasGenis = () => typeof matchMedia !== 'function' || matchMedia('(min-width: 821px)').matches;
function tasStil() {
  if (!TAS.stil) { TAS.stil = document.createElement('style'); TAS.stil.id = 'tas-stil'; document.head.appendChild(TAS.stil); }
  TAS.stil.textContent = `@media screen and (min-width: 821px) { ${Object.entries(TAS.yer).filter(([a]) => !/[{}<]/.test(a)).map(([a, [x, y]]) => `${a} { translate: ${x}px ${y}px; }`).join(' ')} }`;
}
function tasKaydet() { try { localStorage.setItem(TAS_ANAHTAR, JSON.stringify(TAS.yer)); } catch (e) { /* yok */ } }
/* tıklanan yer bir pencerenin tutma yeri mi? Başlığı olmayan pencerelerde üst 46 px tutma yeridir. */
function tasBul(e) {
  const t = e.target; if (!t.closest || t.closest('button, a, input, select, textarea, label, summary, [data-es="hedef"]')) return null;
  for (const [sec, tut, anah] of TAS_PENCERE) {
    const p = t.closest(sec); if (!p) continue;
    if (sec === '#zar-panel' && getComputedStyle(p).position !== 'fixed') return null;
    if (tut) { const h = t.closest(tut.replace(':scope > ', '')); if (!h || !p.contains(h) || (tut.startsWith(':scope') && h.parentElement !== p)) return null; }
    else { const r = p.getBoundingClientRect(); const o = p.offsetWidth ? r.width / p.offsetWidth : 1; if ((e.clientY - r.top) / o > 46 || e.clientX - r.left > p.clientWidth * o) return null; }
    return { p, a: anah ? anah(p) : null };
  }
  return null;
}
function tasOku(T) { if (T.a) return TAS.yer[T.a] || [0, 0]; return T.p._tas || [0, 0]; }
function tasYaz(T, x, y) {
  x = Math.round(x); y = Math.round(y);
  if (T.a) { if (x || y) TAS.yer[T.a] = [x, y]; else delete TAS.yer[T.a]; tasStil(); }
  else { T.p._tas = [x, y]; T.p.style.translate = x || y ? `${x}px ${y}px` : ''; }
}
/* pencerenin başlığı görünür alanda kalsın */
function tasSinirla(T) {
  const r = T.p.getBoundingClientRect(); if (!r.width) return; const o = T.p.offsetWidth ? r.width / T.p.offsetWidth : 1;
  const kap = T.p.classList.contains('hx-panel') && T.p.closest('.hr-alan'); const K = kap ? kap.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
  const pay = Math.min(90 * o, r.width); let dx = 0, dy = 0;
  if (r.right < K.left + pay) dx = K.left + pay - r.right; else if (r.left > K.right - pay) dx = K.right - pay - r.left;
  if (r.top < K.top) dy = K.top - r.top; else if (r.top > K.bottom - 40 * o) dy = K.bottom - 40 * o - r.top;
  if (dx || dy) { const [x, y] = tasOku(T); tasYaz(T, x + dx / o, y + dy / o); }
}
document.addEventListener('pointerdown', e => {
  if ((e.pointerType === 'mouse' && e.button !== 0) || !tasGenis()) return; const T = tasBul(e); if (!T) return;
  const bas = [e.clientX, e.clientY], ilk = tasOku(T); const r0 = T.p.getBoundingClientRect(); const o = T.p.offsetWidth ? r0.width / T.p.offsetWidth : 1; let oynadi = false;
  if (!T.a && !T.p._tasGoz) { // her açılışta ortadan başlasın
    const ort = T.p.closest('[hidden], #modal, #es-panel, #es-elden'); if (ort && typeof MutationObserver !== 'undefined') { T.p._tasGoz = new MutationObserver(() => { if (ort.hidden) tasYaz(T, 0, 0); }); T.p._tasGoz.observe(ort, { attributes: true, attributeFilter: ['hidden'] }); }
  }
  const hareket = ev => {
    if (ev.pointerId !== e.pointerId) return;
    if (!oynadi) { if (Math.hypot(ev.clientX - bas[0], ev.clientY - bas[1]) < 4) return; oynadi = true; document.documentElement.classList.add('tasiniyor'); const s = getSelection && getSelection(); if (s) s.removeAllRanges(); }
    ev.preventDefault(); tasYaz(T, ilk[0] + (ev.clientX - bas[0]) / o, ilk[1] + (ev.clientY - bas[1]) / o); tasSinirla(T);
  };
  const son = ev => {
    if (ev.pointerId !== e.pointerId) return;
    window.removeEventListener('pointermove', hareket); window.removeEventListener('pointerup', son); window.removeEventListener('pointercancel', son);
    if (!oynadi) return; document.documentElement.classList.remove('tasiniyor'); if (T.a) tasKaydet();
    const yut = c => { c.stopPropagation(); c.preventDefault(); }; window.addEventListener('click', yut, { capture: true, once: true }); setTimeout(() => window.removeEventListener('click', yut, true), 0);
    if (!E5_DM && T.p.id === 'es-ini-yan' && typeof hrOyYenile === 'function') hrOyYenile();
  };
  window.addEventListener('pointermove', hareket); window.addEventListener('pointerup', son); window.addEventListener('pointercancel', son);
}, true);
document.addEventListener('dblclick', e => { const T = tasGenis() && tasBul(e); if (!T) return; e.preventDefault(); tasYaz(T, 0, 0); if (T.a) tasKaydet(); });
/* pencere açılınca ya da ekran küçülünce, dışarıda kalan pencereyi içeri al */
function tasDenetle() {
  if (!Object.keys(TAS.yer).length || !tasGenis()) return;
  TAS_PENCERE.forEach(([sec, , anah]) => { if (anah) document.querySelectorAll(sec).forEach(p => { if (p.hidden || !p.offsetWidth) return; const a = anah(p); if (TAS.yer[a]) tasSinirla({ p, a }); }); });
}
window.addEventListener('resize', () => { clearTimeout(TAS.zaman); TAS.zaman = setTimeout(tasDenetle, 150); });
document.addEventListener('click', () => requestAnimationFrame(tasDenetle));
tasStil();
