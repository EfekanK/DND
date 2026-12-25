/* Yazdırılabilir karakter sayfası (A4) — kendi tasarımımız */
'use strict';

function sayfaOlustur(ch, s) {
  const surumOnce = SURUM24.k24; surum24(K24(ch));
  try { return sayfaOlusturIc(ch, s); } finally { if (typeof dm !== 'undefined') surum24(surumOnce); }
}
function sayfaOlusturIc(ch, s) {
  const e = t => esc(t);
  const kutuBilgi = (deger, etiket) => `<div class="s-hucre"><div class="s-deger">${e(deger) || '&nbsp;'}</div><div class="s-etiket">${etiket}</div></div>`;
  const nokta = (dolu, cift) => `<span class="s-nokta${dolu ? ' dolu' : ''}${cift ? ' cift' : ''}"></span>`;
  const oy = ch.oyun || {};
  const girdi = (k, v, cls = '') => `<input type="text" class="s-girdi ${cls}" data-sk="${k}" value="${e(v ?? '')}" autocomplete="off">`;
  const sayac = (tur, n, dolu) => Array.from({ length: n }, (_, i) => `<span class="s-daire tik${i < (dolu || 0) ? ' dolu' : ''}" data-sayac="${tur}" data-n="${n}" title="Tıkla: işaretle / kaldır"></span>`).join('');
  const zr = (b, ad, ek = '') => ` data-r="${b}" data-r-ad="${e(ad)}"${ek}`;
  const sinifSeviye = sinifYazi(s, (s.siniflar || []).length > 1);

  const ust = `<header class="s-ust">
    <div class="s-adkutu"><div class="s-ad">${e(ch.ad) || '&nbsp;'}</div><div class="s-etiket">Karakter Adı</div>
      <div class="s-marka">D&amp;D 5e · Karakter Sayfası</div></div>
    <div class="s-bilgi">
      ${kutuBilgi(sinifSeviye, 'Sınıf ve Seviye')}${kutuBilgi(s.ap.ad, 'Arka Plan')}${kutuBilgi(ch.oyuncu, 'Oyuncu Adı')}
      ${kutuBilgi(s.alt.ad || s.irk.ad, s.irk.kural ? 'Tür (2024)' : 'Irk')}${kutuBilgi(ch.hizalanim, 'Hizalanım')}<div class="s-hucre"><div class="s-deger">${girdi('xp', ch.xp)}</div><div class="s-etiket">Tecrübe Puanı</div></div>
    </div></header>`;

  /* --- A sütunu: yetenekler */
  const yetenekler = YETENEKLER.map(y => `<div class="s-yetenek zarli"${zr(s.mod[y], YETENEK_AD[y] + ' kontrolü', ' data-r-tur="kontrol"')}>
      <div class="s-yetenek-ad">${YETENEK_AD[y]}</div>
      <div class="s-yetenek-mod">${isaret(s.mod[y])}</div>
      <div class="s-yetenek-puan">${s.puan[y]}</div></div>`).join('');

  /* --- B sütunu: kurtarma ve beceriler */
  const kurtarmalar = YETENEKLER.map(y => `<li class="zarli"${zr(s.kurtarma[y], YETENEK_AD[y] + ' kurtarması', ` data-r-tur="kurtarma" data-r-yet="${y}"`)}>${nokta(s.kurtarmaP.has(y))}<b>${isaret(s.kurtarma[y])}</b><span>${YETENEK_AD[y]}</span></li>`).join('');
  const beceriler = TUM_BECERILER.slice().sort((a, b) => BECERILER[a].ad.localeCompare(BECERILER[b].ad, 'tr')).map(k => {
    const b = s.beceri[k];
    return `<li class="zarli"${zr(b.bonus, BECERILER[k].ad, ' data-r-tur="kontrol"')}>${nokta(b.uzman, b.uzmanlik)}<b>${isaret(b.bonus)}</b><span>${BECERILER[k].ad} <i>(${YETENEK_KISA[BECERILER[k].y]})</i></span></li>`;
  }).join('');

  /* --- C sütunu: savaş */
  const olumKutulari = n => Array.from({ length: n }, () => '<span class="s-daire"></span>').join('');
  const saldirilar = s.saldirilar.slice(0, 9).map(a => `<tr class="zarli"${zr(a.atak !== null && a.atak !== undefined ? a.atak : '', a.ad, ` data-r-hasar="${e(a.hasar)}"${a.kz ? ` data-r-kz="${e(a.kz)}"` : ''}${a.atak !== null && a.atak !== undefined ? ' data-r-tur="saldiri"' : ''}${a.tip ? ` data-r-sald="${a.tip}"` : ''}${a.finesse ? ' data-r-finesse' : ''}${a.guc ? ` data-r-guc="${a.guc}"` : ''}${a.firlat && a.tip === 'melee' ? ` data-r-firlat="${e(a.firlat.hasar)}"` : ''}`)}><td class="s-sad">${e(a.ad)}${a.firlat && a.tip === 'melee' ? ` <button type="button" class="oyun-only s-sarf" data-firlat="${e(a.ad)}" title="Fırlat: menzil ${e(a.firlat.menzil)} ft">🤾 Fırlat</button>` : ''}</td><td class="s-orta">${a.atak !== null && a.atak !== undefined ? isaret(a.atak) : e(a.kz)}</td><td>${e(a.hasar)}</td><td class="s-not">${e(a.not)}</td></tr>`).join('');
  const bosSatir = Math.max(0, 6 - s.saldirilar.length);
  const ekipmanListe = [], kusanili = []; // kusanili[i]: listenin başındaki kuşanılmış eşyanın yeri
  if (s.zirh.tur !== 'none') ekipmanListe.push(s.zirh.ad + (s.zirh.gizlilikDez ? ' (Gizlilikte dezavantaj)' : '')), kusanili.push('zirh');
  if (ch.kalkan) ekipmanListe.push('Kalkan'), kusanili.push('kalkan');
  (ch.silahlar || []).forEach(id => { const w = SILAHLAR.find(x => x.id === id); if (w) ekipmanListe.push(w.ad), kusanili.push('silah:' + id); });
  (s.buyuluEsyalar || []).forEach(be => { if (be.tur === 'diger') ekipmanListe.push('✨ ' + be.ad + (be.bagGerek ? (be.bag ? ' (bağlı)' : ' (bağlı değil)') : '')); });
  const sabitSayi = ekipmanListe.length;
  (ch.ekipman || '').split('\n').map(x => x.trim()).filter(Boolean).forEach(x => ekipmanListe.push(x));
  const para = ch.para || {};
  const paraKutu = [['BP', 'cp'], ['GP', 'sp'], ['EP', 'ep'], ['AP', 'gp'], ['PP', 'pp']].map(([t, k]) => `<div class="s-para"><small>${t}</small>${girdi('para.' + k, parseInt(para[k]) || 0, 'para')}</div>`).join('');

  const zirhYet = [...s.zirhP].map(z => ZIRH_TUR_AD[z]).filter(Boolean);
  const silahYet = [...s.silahP].map(w => w === 'simple' ? 'Basit silahlar' : w === 'martial' ? 'Savaş silahları' : (SILAHLAR.find(x => x.id === w) || { ad: w }).ad);
  const yeterlilik = `
    <p><b>Zırh:</b> ${zirhYet.length ? zirhYet.join(', ') : 'Yok'}${s.sinif.notZirh ? ' <i>(' + s.sinif.notZirh + ')</i>' : ''}</p>
    <p><b>Silahlar:</b> ${silahYet.join(', ') || 'Yok'}</p>
    <p><b>Araçlar:</b> ${e(s.araclar.join(', ') || 'Yok')}${s.uzmanlik.has('thieves') ? ' <i>(hırsız aletlerinde uzmanlık)</i>' : ''}</p>
    <p><b>Diller:</b> ${e(s.diller.join(', '))}${s.ekDilSayisi > s.diller.length - s.dillerSabit.length ? ` <i>(+${s.ekDilSayisi - (s.diller.length - s.dillerSabit.length)} seçilecek)</i>` : ''}</p>`;

  const sayfa1 = `<div class="sayfa">${ust}
    <div class="s-govde">
      <div class="s-kolA">${yetenekler}</div>
      <div class="s-kolB">
        <div class="s-kucukkutu"><div class="s-yuvarlak tik" data-sayac="ilham" data-n="1" title="Tıkla: ilham ver / kullan">${oy.ilham ? '★' : '&nbsp;'}</div><span>İlham</span></div>
        <div class="s-kucukkutu"><div class="s-yuvarlak">${isaret(s.pb)}</div><span>Uzmanlık Bonusu</span></div>
        <div class="s-kutu"><ul class="s-liste">${kurtarmalar}</ul><div class="s-kutu-ad">Kurtarma Zarları</div></div>
        <div class="s-kutu"><ul class="s-liste">${beceriler}</ul><div class="s-kutu-ad">Beceriler</div>
          <div class="s-aciklama">● yeterlilik · ◉ uzmanlık (çift bonus)${s.sinifSv && s.sinifSv('bard') >= 2 ? ' · Her İşin Ustası dahil' : ''}</div></div>
        <div class="s-kucukkutu"><div class="s-yuvarlak">${s.pasifAlgi}</div><span>Pasif Bilgelik (Algı)</span></div>
        <div class="s-kucukkutu"><div class="s-yuvarlak">${s.pasifSezgi}</div><span>Pasif Sezgi</span></div>
      </div>
      <div class="s-kolC">
        <div class="s-savas">
          <div class="s-kalkan"><div class="s-buyuk">${s.zs}</div><div class="s-etiket">Zırh Sınıfı</div><div class="s-mini">${e(s.zsAciklama)}</div></div>
          <div class="s-kare zarli"${zr(s.inisiyatif, 'İnisiyatif', ' data-r-tur="kontrol"')}><div class="s-buyuk">${isaret(s.inisiyatif)}</div><div class="s-etiket">İnisiyatif</div></div>
          <div class="s-kare"><div class="s-buyuk">${s.hiz}<small> ft</small></div><div class="s-etiket">Hız</div><div class="s-mini">${s.ucma ? `uçma ${s.ucma} ft` : (s.hiz * 0.3).toLocaleString('tr-TR') + ' m'}</div></div>
        </div>
        <div class="s-kutu s-hp"><div class="s-hp-max">Maksimum Can Puanı: <b>${s.hp}</b></div><div class="s-hp-deger">${girdi('oyun.hp', oy.hp ?? s.hp, 'buyuk')}</div>
   <div class="oyun-only s-hpkontrol"><input type="text" class="s-miktar" data-hp-miktar placeholder="miktar" inputmode="numeric"><button type="button" data-oyun="hasar">− Hasar</button><button type="button" data-oyun="iyiles">+ İyileş</button></div>
   ${oy.kons ? `<div class="oyun-only s-kons">◉ Konsantrasyon: <b>${e(oy.kons)}</b> <button type="button" data-kons-bitir>bitir</button></div>` : ''}
   <div class="s-kutu-ad">Mevcut Can Puanı</div></div>
        <div class="s-kutu s-hp kisa"><div class="s-hp-deger">${girdi('oyun.gecici', oy.gecici || '', 'buyuk')}</div><div class="s-kutu-ad">Geçici Can Puanı</div></div>
        <div class="s-ikili">
          <div class="s-kutu"><div class="s-satir">Toplam: <b>${s.canZari}</b></div><div class="s-satir">Kalan: ${girdi('oyun.canZari', oy.canZari ?? s.toplamSeviye, 'kisa')} / ${s.toplamSeviye}</div><div class="s-kutu-ad">Can Zarları</div></div>
          <div class="s-kutu"><div class="s-olum"><span>Başarı</span>${sayac('olumB', 3, oy.olumB)}</div><div class="s-olum"><span>Başarısızlık</span>${sayac('olumF', 3, oy.olumF)}</div><button type="button" class="oyun-only s-olumat"${zr(0, 'Ölüm kurtarması', ' data-r-olum data-r-tur="kurtarma"')}>🎲 At</button><div class="s-kutu-ad">Ölüm Kurtarmaları</div></div>
        </div>
        <div class="s-kutu"><table class="s-tablo"><thead><tr><th>Ad</th><th>Saldırı / KZ</th><th>Hasar / Tür</th><th>Notlar</th></tr></thead>
          <tbody>${saldirilar}${'<tr><td>&nbsp;</td><td></td><td></td><td></td></tr>'.repeat(bosSatir)}</tbody></table><div class="s-kutu-ad">Saldırılar ve Büyü Yapma</div></div>
        <div class="s-kutu s-ekipman"><div class="s-paralar">${paraKutu}</div><ul class="s-esya">${ekipmanListe.map((x, i) => `<li><span class="s-esya-ad" data-esya="${e(x)}">${e(x)}</span>${typeof ksDugme !== 'function' ? '' : i < sabitSayi ? (kusanili[i] ? ksDugme(ch, s, { cikar: kusanili[i] }) : '') : ksDugme(ch, s, { satir: i - sabitSayi, ad: x })}${i >= sabitSayi && typeof ozSarfTur === 'function' && ozSarfTur(x) ? `<button type="button" class="oyun-only s-sarf" data-sarf="${i - sabitSayi}" title="${ozSarfTur(x) === 'iksir' ? 'İç: CP iyileşir, adet düşer' : ozSarfTur(x) === 'firlat' ? 'Hedefe fırlat' : 'Bir tane kullan'}">${ozSarfTur(x) === 'iksir' ? '🧪 İç' : ozSarfTur(x) === 'firlat' ? '🤾 Fırlat' : '−1'}</button>` : ''}${i >= sabitSayi ? `<button type="button" class="oyun-only s-sil" data-esya-sil="${i - sabitSayi}" title="Sil">×</button>` : ''}</li>`).join('')}<li class="oyun-only s-yeni"><input type="text" data-yeni-esya list="esya-oneri" placeholder="Yeni eşya (ör. İyileşme iksiri)"><button type="button" data-esya-ekle>Ekle</button></li></ul>${s.yuk ? `<div class="s-yuk">Yük: ${s.yuk.toplam} / ${s.yuk.kapasite} lb${s.yukDurum ? ' · ' + e(s.yukDurum) : ''}</div>` : ''}<div class="s-kutu-ad">Ekipman</div></div>
      </div>
    </div>
    <div class="s-kutu s-yeterlilik">${yeterlilik}<div class="s-kutu-ad">Diğer Yeterlilikler ve Diller</div></div>
    <footer class="s-alt">Boyut: ${e(s.boyut)} · Can zarı: ${s.canZari} · Kurtarma: ${s.sinif.kurtarma.map(y => YETENEK_AD[y]).join(', ')} · Pasif Araştırma: ${s.pasifAras}</footer>
  </div>`;

  /* --- Sayfa 2: özellikler ve kişilik */
  const ozellik = s.ozellikler.map(g => `<div class="s-ozgrup"><h3>${e(g.baslik)}</h3>${g.liste.map(o => `<p><b>${e(o.ad)}${o.seviye ? ` <i>(${o.seviye}. sv)</i>` : ''}.</b> ${e(o.aciklama)}</p>`).join('')}</div>`).join('');
  const kisilikKutu = (baslik, metin) => `<div class="s-kutu s-kisilik"><div class="s-metin">${e(metin).replace(/\n/g, '<br>') || '&nbsp;'}</div><div class="s-kutu-ad">${baslik}</div></div>`;
  const miniUst = `<header class="s-ust mini"><div class="s-adkutu"><div class="s-ad">${e(ch.ad) || '&nbsp;'}</div><div class="s-etiket">Karakter Adı</div></div>
    <div class="s-bilgi">${kutuBilgi(ch.yas, 'Yaş')}${kutuBilgi(ch.boy, 'Boy')}${kutuBilgi(ch.kilo, 'Kilo')}${kutuBilgi(ch.gozler, 'Gözler')}${kutuBilgi(ch.ten, 'Ten')}${kutuBilgi(ch.sac, 'Saç')}</div></header>`;
  const sayfa2 = `<div class="sayfa akan">${miniUst}
    <div class="s-kisilik-izgara">${kisilikKutu('Kişilik Özellikleri', ch.kisilik)}${kisilikKutu('İdealler', ch.idealler)}${kisilikKutu('Bağlar', ch.baglar)}${kisilikKutu('Kusurlar', ch.kusurlar)}</div>
    ${s.kaynaklar.length ? `<div class="s-kutu s-kaynaklar"><div class="s-kaynak-izgara">${s.kaynaklar.map(r => {
      const kul = ((oy.kaynak || {})[r.id]) || 0;
      const kalan = (oy.kalan || {})[r.id];
      const deger = r.sayi ? `<span class="s-kaynak-sayi">Kalan ${girdi('oyun.kalan.' + r.id, kalan ?? r.max, 'kisa')} / ${r.max}</span>` : `<span class="s-kaynak-daire">${sayac('kaynak.' + r.id, r.max, kul)}</span>`;
      return `<div class="s-kaynak"><b>${e(r.ad)}</b>${deger}<small>${r.yenilenme === 'kisa' ? 'kısa/uzun dinlenme' : r.kisa1 ? 'kısa dinlenmede 1, uzunda tümü' : 'uzun dinlenme'}${r.not ? ' · ' + e(r.not) : ''}</small></div>`;
    }).join('')}</div><div class="s-kutu-ad">Sınıf Kaynakları (harcadıkça işaretle)</div></div>` : ''}
    ${(s.buyuluEsyalar || []).length ? `<div class="s-kutu s-buyulu">${s.buyuluEsyalar.map(be => `<p><b>✨ ${e(be.ad)}</b>${be.bagGerek ? ` <i>${be.bag ? '· bağlı' : '· bağlı değil (etkisiz)'}</i>` : ''}${be.sarj ? ` <i>· ${be.sarj} şarj${be.yenile ? ', ' + e(be.yenile) : ''}</i>` : ''}. ${e(be.aciklama)}</p>`).join('')}<div class="s-kutu-ad">Büyülü Eşyalar</div></div>` : ''}
    <div class="s-kutu s-ozellikler"><div class="s-sutunlu">${ozellik}</div><div class="s-kutu-ad">Özellikler ve Yetenekler</div></div>
    <div class="s-ikili s-hikaye">
      ${kisilikKutu('Görünüm', ch.gorunum)}
      ${kisilikKutu('Geçmiş / Hikâye', ch.hikaye)}
    </div>
    <div class="s-kutu s-kisilik s-notlar"><textarea class="s-girdi oyun-only" data-sk="notlar" rows="5" placeholder="Oyun sırasında notlarınız: görevler, isimler, kazanılanlar...">${e(ch.notlar)}</textarea><div class="s-metin yazdir-only">${e(ch.notlar).replace(/\n/g, '<br>') || '&nbsp;'}</div><div class="s-kutu-ad">Oturum Notları</div></div>
  </div>`;

  /* --- Sayfa 3: büyüler (her büyü yapan sınıf için bir sayfa) */
  const tumYuva = (s.tumBuyu || []).find(x => x.yuvalar && x.yuvalar.length);
  const buyuSayfasi = (b, ilk) => {
    const satir = (ad, hazir, etiket, not) => {
      const bb = BUYU_BUL[ad] || {};
      const yap = bb.seviye >= 0 ? `<button type="button" class="oyun-only s-byap${oy.kons === ad ? ' kons' : ''}" data-buyu-yap="${e(ad)}" title="${bb.seviye > 0 ? 'Büyüyü yap (yuva harca)' : 'Cantrip yap (yuva harcamaz)'}">⚡</button>` : '';
      const isaretler = [bb.ritual ? 'R' : '', bb.kons ? 'K' : ''].filter(Boolean).join(' ');
      return `<li>${yap}${hazir === null ? '' : nokta(hazir)}<span class="s-bad" data-detay="${e(ad)}">${e(ad)}</span>${etiket ? `<em>${e(etiket)}</em>` : ''}${not ? `<em>${e(not)}</em>` : ''}<span class="s-bokul">${bb.okul ? OKUL_AD[bb.okul] : ''}${isaretler ? ' · ' + isaretler : ''}</span></li>`;
    };
    const cantrip = b.cantripler.map(c => satir(c.ad, null, c.etiket)).join('');
    const seviyeKutulari = [];
    const maxL = b.sadeceIrk ? Math.max(0, ...b.irkBuyuleri.map(x => (BUYU_BUL[x.ad] || {}).seviye || 0)) : Math.max(b.maxSeviye || 0, ...b.seviyeli.map(x => (BUYU_BUL[x.ad] || {}).seviye || 0));
    const yuvaSay = b.yuvalar ? b.yuvalar.length : 0;
    const gosterilecek = Math.max(maxL, yuvaSay, b.sadeceIrk ? 0 : Math.min(9, Math.max(3, maxL)));
    for (let l = 1; l <= gosterilecek; l++) {
      const liste = b.seviyeli.filter(x => (BUYU_BUL[x.ad] || {}).seviye === l).sort((x, y) => x.ad.localeCompare(y.ad));
      let yuva = '';
      const yk = oy.yuva || {};
      if (b.pakt) { if (l === b.pakt.seviye) yuva = `Pakt yuvası: ${sayac('pakt', b.pakt.adet, oy.pakt)}`; else if (b.arkanum && b.arkanum.includes(l)) yuva = 'Arkanum: ' + sayac('yuva.ark' + l, 1, yk['ark' + l]); }
      else if (b.yuvalar && b.yuvalar[l - 1]) yuva = `Yuva: ${sayac('yuva.' + l, b.yuvalar[l - 1], yk[l])}`;
      else if (!b.sadeceIrk && tumYuva && tumYuva !== b && tumYuva.yuvalar[l - 1]) yuva = '<small>ortak yuvalar</small>';
      const satirlar = liste.map(x => satir(x.ad, b.hazirlik === 'spellbook' || b.hazirlik === 'prepared' ? x.hazir : null, x.etiket, x.not)).join('');
      const bos = Math.max(0, 4 - liste.length);
      seviyeKutulari.push(`<div class="s-kutu s-bseviye"><div class="s-bbaslik"><b>${l}. Seviye</b><span>${yuva}</span></div><ul class="s-bliste">${satirlar}${'<li class="bos">&nbsp;</li>'.repeat(bos)}</ul></div>`);
    }
    const kaynakAd = b.sinifAd || (b.sadeceIrk ? 'Irk büyüleri' : s.sinif.ad);
    const hazirBilgi = b.sadeceIrk ? '' : b.hazirSayisi ? `Hazırlanabilir: ${b.hazirSayisi}${b.kitapSayisi ? ` · Kitaptaki büyü: ${b.secimSay.bilinen}` : ''}` : b.bilinenSayisi ? `Bilinen büyü: ${b.bilinenSayisi}` : '';
    const hazirDegis = b.hazirlik === 'spellbook' || b.hazirlik === 'prepared' ? `<button type="button" class="oyun-only s-hazirdegis" data-hazir-degis="${e(b.ekYol || 'buyuler')}">📖 Hazırlanan büyüleri değiştir (${b.secimSay.hazir}/${b.hazirSayisi})</button>` : '';
    return `<div class="sayfa akan">
      <header class="s-ust mini">
        <div class="s-adkutu"><div class="s-ad">${e(kaynakAd)}</div><div class="s-etiket">Büyü Yapan Sınıf</div></div>
        <div class="s-bilgi uclu">
          ${kutuBilgi(YETENEK_AD[b.yetenek], 'Büyü Yeteneği')}${kutuBilgi(String(b.dc), 'Büyü Kurtarma KZ')}${kutuBilgi(isaret(b.atak), 'Büyü Saldırı Bonusu')}
        </div></header>
      <p class="s-bnot">KZ = 8 + uzmanlık bonusu (${s.pb}) + ${YETENEK_AD[b.yetenek]} değiştiricisi (${isaret(b.mod)}). ${hazirBilgi}${b.odak ? ' · Odak: ' + e(b.odak) : ''}
        ${b.hazirlik === 'spellbook' || b.hazirlik === 'prepared' ? ' · ● = hazırlanmış' : ''} · R = ritüel · K = konsantrasyon${b.not ? ' · ' + e(b.not) : ''}${b.ortakYuva ? ` · Çok sınıflı büyücü seviyesi ${b.ortakYuva}: yuvalar tüm sınıfların ortak havuzudur` : ''} ${hazirDegis}</p>
      ${b.cantripler.length || b.cantripSayisi ? `<div class="s-kutu s-cantrip"><div class="s-bbaslik"><b>Cantrip'ler (0. seviye)</b><span>${b.cantripSayisi ? `Bilinen: ${b.cantripSayisi}` : ''}</span></div><ul class="s-bliste iki">${cantrip || '<li class="bos">&nbsp;</li>'}</ul></div>` : ''}
      <div class="s-bizgara">${seviyeKutulari.join('')}</div>
      ${ilk && b.irkBuyuleri.length ? `<p class="s-bnot">Irk büyüleri: ${b.irkBuyuleri.map(x => `${e(x.ad)} (${e(x.not)}, ${YETENEK_AD[x.kaynak.yetenek]})`).join('; ')}.</p>` : ''}
    </div>`;
  };
  const bloklar = (s.tumBuyu || []).filter(x => !x.sadeceIrk || x === s.buyu);
  // ana sınıf büyü yapmıyorsa ırk / alt sınıf büyüleri, ek sınıfın sayfasından sonra kendi sayfasında durur
  const sayfa3 = bloklar.slice().sort((a, x) => (a.sadeceIrk ? 1 : 0) - (x.sadeceIrk ? 1 : 0)).map((x, i) => buyuSayfasi(x, i === 0)).join('');
  const b = s.buyu || (s.ekBuyu || [])[0];
  /* --- Sayfa 4: büyü açıklamaları */
  let sayfa4 = '';
  if (bloklar.length && ch.buyuAciklamaPdf !== false) {
    const adlar = [];
    bloklar.forEach(bl => { bl.cantripler.forEach(c => { if (!adlar.includes(c.ad)) adlar.push(c.ad); }); bl.seviyeli.forEach(x => { if (!adlar.includes(x.ad)) adlar.push(x.ad); }); });
    const sirali = adlar.filter(a => BUYU_BUL[a]).sort((x, y) => BUYU_BUL[x].seviye - BUYU_BUL[y].seviye || x.localeCompare(y));
    if (sirali.length) {
      const kart = ad => {
        const bb = BUYU_BUL[ad], d = BUYU_DETAY[ad];
        return `<div class="s-bkart"><div class="s-bkart-ust"><b>${e(ad)}</b><span>${bb.seviye === 0 ? 'Cantrip' : bb.seviye + '. sv'} · ${OKUL_AD[bb.okul]}${bb.ritual ? ' · R' : ''}${bb.kons ? ' · K' : ''}</span></div>
          ${d ? `<div class="s-bkart-bilgi"><span><i>Yapılış:</i> ${e(d[0])}</span><span><i>Menzil:</i> ${e(d[1])}</span><span><i>Bileşen:</i> ${e(d[2])}</span><span><i>Süre:</i> ${e(d[3])}</span></div><p>${e(d[4])}</p>` : ''}</div>`;
      };
      sayfa4 = `<div class="sayfa akan"><header class="s-ust mini"><div class="s-adkutu"><div class="s-ad">${e(ch.ad) || '&nbsp;'}</div><div class="s-etiket">Karakter Adı</div></div>
        <div class="s-bilgi uclu">${kutuBilgi(String(b.dc), 'Büyü Kurtarma KZ')}${kutuBilgi(isaret(b.atak), 'Büyü Saldırı Bonusu')}${kutuBilgi(String(sirali.length), 'Büyü Sayısı')}</div></header>
        <div class="s-kutu s-baciklama"><div class="s-sutunlu">${sirali.map(kart).join('')}</div><div class="s-kutu-ad">Büyü Açıklamaları</div></div>
        <p class="s-bnot">Açıklamalar kısa özettir; tam kural metni için Oyuncu El Kitabı'na bakın.</p></div>`;
    }
  }
  /* --- Ekipman açıklamaları */
  let sayfa5 = '';
  if (ch.esyaAciklamaPdf !== false) {
    const gorulen = new Set();
    const kartlar = ekipmanListe.map(x => esyaOzet(x)).filter(o => o && !gorulen.has(o.alt + o.metin) && gorulen.add(o.alt + o.metin));
    if (kartlar.length) {
      sayfa5 = `<div class="sayfa akan"><header class="s-ust mini"><div class="s-adkutu"><div class="s-ad">${e(ch.ad) || '&nbsp;'}</div><div class="s-etiket">Karakter Adı</div></div>
        <div class="s-bilgi uclu">${kutuBilgi(String(s.zs), 'Zırh Sınıfı')}${kutuBilgi(String(kartlar.length), 'Açıklanan Eşya')}${kutuBilgi(String((s.puan.STR || 10) * 15) + ' lb', 'Taşıma Kapasitesi')}</div></header>
        <div class="s-kutu s-baciklama"><div class="s-sutunlu">${kartlar.map(o => `<div class="s-bkart"><div class="s-bkart-ust"><b class="s-esya-ad" data-esya="${e(o.ad)}">${e(o.ad)}</b><span>${e(o.alt)}</span></div><p>${e(o.metin)}</p></div>`).join('')}</div><div class="s-kutu-ad">Ekipman Açıklamaları</div></div>
        <p class="s-bnot">Açıklamalar kısa özettir. Fiyat: ap altın, gp gümüş, bp bakır · 1 lb ≈ 0,45 kg.</p></div>`;
    }
  }
  /* --- yoldaşlar / familiar / Vahşi Biçim sayfası */
  const yoldasL = (ch.yoldaslar || []).map((k, i) => ({ h: typeof yoldasHesapla === 'function' ? yoldasHesapla(ch, s, k) : null, i })).filter(x => x.h);
  const ymod = p => Math.floor((p - 10) / 2);
  const sayfaY = yoldasL.length ? `<div class="sayfa akan"><header class="s-ust mini"><div class="s-adkutu"><div class="s-ad">${e(ch.ad) || '&nbsp;'}</div><div class="s-etiket">Karakter Adı</div></div>
      <div class="s-bilgi uclu">${kutuBilgi(String(yoldasL.length), 'Yoldaş / Biçim')}${kutuBilgi(String(s.pb > 0 ? '+' + s.pb : s.pb), 'Uzmanlık Bonusu')}${kutuBilgi('Yoldaşlar', 'Sayfa')}</div></header>
    <div class="s-yizgara">${yoldasL.map(({ h, i }) => `<div class="s-kutu s-ykart">
      <div class="s-ybas"><b>${e(h.ad)}</b> <i>${h.ad !== h.y.ad ? e(h.y.ad) + ' · ' : ''}${e(h.y.tur)} · KD ${e(h.kd)}</i></div>
      <div class="s-ysatir"><span>ZS <b>${h.zs}</b></span><span>CP ${girdi(`yoldaslar.${i}.hp`, h.hp, 'kisa')} / ${h.hpMax}</span><span>Hız ${e(h.hiz)}</span></div>
      <div class="s-ypuan">${YETENEKLER.map((y, j) => `<span class="zarli"${zr(ymod(h.puan[j]), h.ad + ': ' + YETENEK_AD[y] + ' kontrolü')}><small>${YETENEK_KISA[y]}</small> ${h.puan[j]} <i>(${isaret(ymod(h.puan[j]))})</i></span>`).join('')}</div>
      ${h.saldirilar.length ? `<table class="s-tablo"><tr><th>Eylem</th><th>İsabet</th><th>Hasar</th><th>Not</th></tr>${h.saldirilar.map(a => `<tr class="zarli"${zr(a.atak !== null && a.atak !== undefined ? a.atak : '', h.ad + ': ' + a.ad, a.hasar ? ` data-r-hasar="${e(a.hasar)}"` : '')}><td class="s-sad">${e(a.ad)}</td><td class="s-orta">${a.atak !== null && a.atak !== undefined ? isaret(a.atak) : '—'}</td><td>${e(a.hasar)}</td><td class="s-not">${e(a.metin)}</td></tr>`).join('')}</table>` : ''}
      ${h.ozellikler.length ? `<p class="s-ynot">${h.ozellikler.map(o => `<b>${e(o[0])}.</b> ${e(o[1])}`).join(' ')}</p>` : ''}
      ${h.notlar.map(n => `<p class="s-ynot"><i>${e(n)}</i></p>`).join('')}${h.kayit.not ? `<p class="s-ynot">${e(h.kayit.not)}</p>` : ''}
      <div class="s-kutu-ad">${e(YOLDAS_TUR[h.tur] || '')}</div></div>`).join('')}</div>
    <p class="s-bnot">Satırlara tıklayınca zar atılır. Yaratık değerleri SRD 5.1'den (CC BY 4.0).</p></div>` : '';
  const oneriler = [...ESYA_KATALOG.filter(x => !x.eski).map(x => x.ad), ...SILAHLAR.filter(w => !w.k24 || K24(ch)).map(w => w.ad), ...ZIRHLAR.filter(z => z.id !== 'none').map(z => z.ad), 'Kalkan'];
  const datalist = `<datalist id="esya-oneri">${oneriler.map(o => `<option value="${e(o)}">`).join('')}</datalist>`;
  return sayfa1 + sayfa2 + sayfaY + sayfa3 + sayfa4 + sayfa5 + datalist;
}
