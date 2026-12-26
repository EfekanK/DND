'use strict';
/* DM araçları: ganimet üretici, rastgele NPC / isim üretici, oturum günlüğü.
   Tablolar bu proje için hazırlanmış basit, özgün tablolardır (resmî hazine tablolarının kopyası değildir). */

const rastSec = a => a[Math.floor(Math.random() * a.length)];
const rastAt = ifade => { const r = ifadeAt(ifade); return r ? Math.max(0, r.toplam) : 0; };

/* ------------------------------------------------------------ İSİMLER */
const NPC_IRKLAR = {
  insan: {
    ad: 'İnsan',
    erkek: ['Aldric', 'Bran', 'Cedric', 'Doran', 'Edwin', 'Garrick', 'Hale', 'Joren', 'Marek', 'Osric', 'Roland', 'Tobin', 'Ulric', 'Wendel', 'Anselm', 'Bertram', 'Corwin', 'Dirk', 'Emeric', 'Falk'],
    kadin: ['Alina', 'Brina', 'Cara', 'Delia', 'Elise', 'Fiona', 'Greta', 'Hilde', 'Ilse', 'Kara', 'Lena', 'Mira', 'Nora', 'Sela', 'Tamsin', 'Vera', 'Willa', 'Ysolde', 'Rowena', 'Marta'],
    soyad: ['Demirci', 'Taşyürek', 'Değirmen', 'Karaağaç', 'Ashford', 'Blackwood', 'Brightwater', 'Greenhill', 'Hawke', 'Marsh', 'Oakridge', 'Stone', 'Thorne', 'Vale', 'Whitlock', 'Yıldızlı'],
  },
  elf: { ad: 'Elf', on: ['Ae', 'Ela', 'Fae', 'Gal', 'Ith', 'Lia', 'Mel', 'Nae', 'Syl', 'Thal', 'Va', 'Ere', 'Cae', 'Ilph'], son_e: ['ndil', 'thas', 'lor', 'las', 'nor', 'vyn', 'ran', 'dor'], son_k: ['riel', 'wyn', 'lia', 'thiel', 'ra', 'nia', 'sha', 'wen'], soyad: ['Ayışığı', 'Gümüşyaprak', 'Yıldızçiçeği', 'Rüzgârşarkısı', 'Amastacia', 'Holimion', 'Liadon', 'Siannodel', 'Xiloscient'] },
  cuce: { ad: 'Cüce', on: ['Bal', 'Dur', 'Gim', 'Har', 'Kor', 'Mor', 'Thor', 'Brom', 'Dag', 'Ror', 'Vond'], son_e: ['din', 'grim', 'rak', 'dur', 'ek', 'nar', 'gar', 'bek'], son_k: ['dis', 'hild', 'ra', 'wynn', 'una', 'gret', 'mira', 'trude'], soyad: ['Demirbalta', 'Taşkalkan', 'Örsçekiç', 'Kayayumruk', 'Altınsakal', 'Kömürocak', 'Battlehammer', 'Fireforge'] },
  bucukluk: { ad: 'Buçukluk', on: ['Al', 'Cad', 'El', 'Lin', 'Mer', 'Os', 'Per', 'Ros', 'Wel', 'Bree', 'Kith'], son_e: ['ton', 'ric', 'do', 'by', 'win', 'lo'], son_k: ['lie', 'ra', 'sa', 'wyn', 'ly', 'ri'], soyad: ['Çaydanlık', 'Tüylüayak', 'Uzuntepe', 'Fundalık', 'Brushgather', 'Goodbarrel', 'Tealeaf', 'Underbough'] },
  gnom: { ad: 'Gnom', on: ['Bim', 'Fon', 'Glim', 'Nim', 'Orr', 'Wren', 'Zook', 'Tink', 'Bod', 'Quil'], son_e: ['ble', 'kin', 'wick', 'nik', 'zel', 'dle'], son_k: ['wyn', 'bi', 'ella', 'ifi', 'ly', 'na'], soyad: ['Çarkdişi', 'Kıvılcımcı', 'Beren', 'Daergel', 'Murnig', 'Nackle', 'Timbers'] },
  yarimork: { ad: 'Yarı-ork', on: ['Dench', 'Gor', 'Hol', 'Kru', 'Mur', 'Rag', 'Thok', 'Bag', 'Ova', 'Sut', 'Vol'], son_e: ['ash', 'g', 'uk', 'ak', 'nar', 'osh'], son_k: ['ga', 'a', 'iva', 'ka', 'ra', 'ya'], soyad: ['Kemikkıran', 'Kızılpençe', 'Demirdiş', '—'] },
  tiefling: { ad: 'Tiefling', on: ['Ak', 'Bar', 'Dam', 'Ek', 'Mor', 'Ska', 'Kal', 'Nem', 'Ori', 'Ri', 'Zar'], son_e: ['menos', 'akas', 'aithus', 'emon', 'thos', 'ius'], son_k: ['ta', 'eia', 'ala', 'kis', 'ma', 'via'], soyad: ['Umut', 'Şarkı', 'Kayıtsız', 'Arayış', 'Korku', 'Keder', 'Cesaret'] },
  ejder: { ad: 'Ejderdoğan', on: ['Ar', 'Bal', 'Don', 'Gher', 'Kri', 'Med', 'Nad', 'Pan', 'Rho', 'Sor', 'Tor'], son_e: ['jhan', 'asar', 'aar', 'iv', 'rash', 'ash'], son_k: ['ra', 'ann', 'ess', 'iri', 'thys', 'arra'], soyad: ['Clethtinthiallor', 'Daardendrian', 'Kepeshkmolik', 'Myastan', 'Yarjerit', 'Kerrhylon'] },
};
function isimUret(irk, cins) {
  const r = NPC_IRKLAR[irk] || NPC_IRKLAR.insan;
  let ad;
  if (r.erkek) ad = rastSec(cins === 'k' ? r.kadin : r.erkek);
  else ad = rastSec(r.on) + rastSec(cins === 'k' ? r.son_k : r.son_e);
  const soy = rastSec(r.soyad);
  return soy && soy !== '—' ? `${ad} ${soy}` : ad;
}

/* ------------------------------------------------------------ NPC */
const NPC_TABLO = {
  meslek: ['hancı', 'demirci', 'tüccar', 'muhafız', 'rahip', 'çiftçi', 'balıkçı', 'avcı', 'şifacı', 'kâtip', 'gezgin ozan', 'paralı asker', 'hırsız', 'dilenci', 'soylu', 'simyacı', 'kervan başı', 'madenci', 'marangoz', 'kâhin', 'yankesici', 'liman işçisi', 'büyücü çırağı', 'muhtar', 'kumarbaz', 'mezarcı'],
  yas: ['genç', 'yetişkin', 'orta yaşlı', 'yaşlı', 'çok yaşlı'],
  gorunus: ['yüzünde eski bir yara izi var', 'göze çarpan dövmeleri var', 'giysileri yamalı ama temiz', 'pahalı mücevherler takıyor', 'hep bir şeyler yiyor', 'gözlerinden biri bulanık', 'saçları alışılmadık bir renkte', 'çok uzun boylu', 'kısa ve tıknaz', 'parmakları mürekkep lekeli', 'ağır bir parfüm kokuyor', 'dişleri eksik', 'kıyafetleri fazla gösterişli', 'sürekli öksürüyor', 'ellerinde nasır var', 'zayıf ve solgun'],
  kisilik: ['güler yüzlü ve konuşkan', 'şüpheci ve ketum', 'kibirli', 'utangaç', 'aceleci ve sabırsız', 'sakin ve düşünceli', 'meraklı, çok soru sorar', 'kaba ama dürüst', 'dalkavuk', 'karamsar', 'neşeli ve şakacı', 'sinirli', 'dindar', 'pinti', 'cömert', 'unutkan'],
  konusma: ['fısıldayarak konuşur', 'çok yüksek sesle konuşur', 'cümlelerini atasözleriyle bitirir', 'kekeler', 'kelimeleri uzatır', 'kendinden üçüncü şahıs olarak söz eder', 'sürekli "dostum" der', 'yabancı bir aksanı var', 'resmî ve kibar konuşur', 'argo kullanır', 'çok hızlı konuşur', 'sözünü sık sık keser'],
  istek: ['borcunu ödemek', 'kayıp bir yakınını bulmak', 'zengin olmak', 'intikam almak', 'saygınlık kazanmak', 'köyünü korumak', 'bir sırrı saklamak', 'şehirden kaçmak', 'tanrısına hizmet etmek', 'bir rakibi alt etmek', 'sevdiği kişiyle evlenmek', 'eski bir hatayı telafi etmek'],
  sir: ['bir hırsızlar loncasına bilgi satıyor', 'gizlice bir tarikata üye', 'aslında soylu bir aileden kaçmış', 'bir cinayete tanık oldu', 'kumar borcu yüzünden şantaj altında', 'yasak bir büyü kitabı saklıyor', 'kimliğini değiştirmiş bir eski asker', 'bir canavarla anlaşma yapmış', 'yerel yöneticinin gayrimeşru çocuğu', 'sırrı yok, ama varmış gibi davranıyor'],
  tavir: ['dost canlısı', 'kayıtsız', 'temkinli', 'düşmanca', 'yardımsever ama bir karşılık bekliyor'],
};
const HAN_ON = ['Altın', 'Gümüş', 'Kızıl', 'Kara', 'Yaşlı', 'Sarhoş', 'Uyuyan', 'Dans Eden', 'Kırık', 'Neşeli', 'Gülen', 'Paslı', 'Yalnız', 'Mavi'];
const HAN_SON = ['Ejder', 'Grifon', 'Domuz', 'Kazan', 'Fıçı', 'Kılıç', 'Midilli', 'Baykuş', 'Kurt', 'Ay', 'Çapa', 'Tilki', 'Mızrak', 'Kuzgun'];
function npcUret(irk, cins) {
  const irkK = irk && irk !== 'rastgele' ? irk : rastSec(['insan', 'insan', 'insan', 'elf', 'cuce', 'bucukluk', 'gnom', 'yarimork', 'tiefling', 'ejder']);
  const c = cins && cins !== 'rastgele' ? cins : rastSec(['e', 'k']);
  const T = NPC_TABLO;
  return { ad: isimUret(irkK, c), irk: NPC_IRKLAR[irkK].ad, cins: c === 'k' ? 'kadın' : 'erkek', yas: rastSec(T.yas), meslek: rastSec(T.meslek), gorunus: rastSec(T.gorunus), kisilik: rastSec(T.kisilik), konusma: rastSec(T.konusma), istek: rastSec(T.istek), sir: rastSec(T.sir), tavir: rastSec(T.tavir) };
}
const npcMetin = n => `${n.ad} — ${n.yas} ${n.irk} ${n.cins}, ${n.meslek}. ${n.gorunus[0].toUpperCase() + n.gorunus.slice(1)}; ${n.kisilik}, ${n.konusma}. İsteği: ${n.istek}. Sırrı: ${n.sir}. Gruba karşı ${n.tavir}.`;

/* ------------------------------------------------------------ GANİMET */
const GANIMET_BANT = [
  { ad: 'KD 0–4', bireysel: { cp: '4d6*3', sp: '3d6*2', gp: '1d6' }, istif: { cp: '6d6*100', sp: '3d6*100', gp: '2d6*10' }, mucevher: [10, 25, 50], esyaSans: 0.5, esyaAdet: '1d4', tablo: 0 },
  { ad: 'KD 5–10', bireysel: { sp: '4d6*10', gp: '2d6*10', pp: '1d6' }, istif: { cp: '2d6*100', sp: '2d6*1000', gp: '6d6*100', pp: '3d6*10' }, mucevher: [50, 100, 250], esyaSans: 0.65, esyaAdet: '1d4+1', tablo: 1 },
  { ad: 'KD 11–16', bireysel: { gp: '4d6*100', pp: '1d6*10' }, istif: { gp: '4d6*1000', pp: '5d6*100' }, mucevher: [250, 500, 750], esyaSans: 0.8, esyaAdet: '1d6+1', tablo: 2 },
  { ad: 'KD 17+', bireysel: { gp: '2d6*1000', pp: '8d6*100' }, istif: { gp: '12d6*1000', pp: '8d6*1000' }, mucevher: [1000, 2500, 5000], esyaSans: 0.9, esyaAdet: '1d6+2', tablo: 3 },
];
const MUCEVHER_ADLAR = ['akik', 'kehribar', 'ametist', 'yeşim', 'mercan', 'inci', 'lal', 'safir', 'zümrüt', 'topaz', 'turmalin', 'opal', 'elmas', 'oniks', 'firuze', 'aytaşı'];
const SANAT_ADLAR = ['gümüş kadeh', 'işlemeli ipek pelerin', 'oymalı fildişi heykelcik', 'altın kemer tokası', 'mücevherli hançer kını', 'küçük yağlı boya portre', 'altın kaplı dua kitabı', 'gümüş ayna', 'mücevher kakmalı kolye', 'işlemeli duvar halısı'];
// [ad, katalog id (karaktere verilince büyülü eşyaya dönüşür) veya null]
const BUYULU_TABLO = [
  [['İyileşme İksiri (2d4+2)', null], ['İyileşme İksiri (2d4+2)', null], ['Büyü Parşömeni (cantrip)', null], ['Büyü Parşömeni (1. sv)', null], ['Tırmanma İksiri', null], ['Ateş Nefesi İksiri', null], ['Büyük İyileşme İksiri (4d4+4)', null], ['+1 Silah', 'silah1'], ['Taşıma Torbası', 'tutma-torba'], ['Gece Gözlüğü', 'gece-gozluk'], ['Elf Çizmeleri', 'elf-cizme'], ['Tüy Düşüşü Yüzüğü', 'tuy-yuzuk'], ['Sihirli Mermi Değneği', 'fuze-degnek'], ['+1 Kalkan', 'kalkan1']],
  [['Büyük İyileşme İksiri (4d4+4)', null], ['Büyü Parşömeni (2. sv)', null], ['Büyü Parşömeni (3. sv)', null], ['Üstün İyileşme İksiri (8d4+8)', null], ['Ateş Direnci İksiri', null], ['+1 Silah', 'silah1'], ['+1 Zırh', 'zirh1'], ['Elf Pelerini', 'elf-pelerin'], ['Koruma Pelerini', 'koruma-pelerin'], ['Koruma Yüzüğü', 'koruma-yuzuk'], ['Savaş Büyücüsü Değneği +1', 'savas-buyucu'], ['Ogre Gücü Eldivenleri', 'ogre-eldiven'], ['Suda Yürüme Yüzüğü', 'su-yuzuk'], ['Savunma Bileklikleri', 'savunma-bilek']],
  [['Üstün İyileşme İksiri (8d4+8)', null], ['Büyü Parşömeni (4. sv)', null], ['Büyü Parşömeni (5. sv)', null], ['+2 Silah', 'silah2'], ['+2 Zırh', 'zirh2'], ['+2 Kalkan', 'kalkan2'], ['Ateş Topu Değneği', 'atestopu-degnek'], ['Hız Çizmeleri', 'hiz-cizme'], ['Sağlık Muskası', 'saglik-muska'], ['Zekâ Tacı', 'zeka-tac'], ['İyileştirme Asası', 'iyilesme-asa'], ['Savaş Büyücüsü Değneği +2', 'savas-buyucu2']],
  [['Destansı İyileşme İksiri (10d4+20)', null], ['Büyü Parşömeni (6. sv)', null], ['Büyü Parşömeni (7. sv)', null], ['+3 Silah', 'silah3'], ['+3 Zırh', 'zirh3'], ['+2 Silah', 'silah2'], ['+2 Zırh', 'zirh2'], ['Ateş Topu Değneği', 'atestopu-degnek'], ['Hız Çizmeleri', 'hiz-cizme'], ['Sağlık Muskası', 'saglik-muska']],
];
function ganimetUret(bantI, tip) {
  const b = GANIMET_BANT[bantI] || GANIMET_BANT[0];
  const para = {};
  Object.entries(tip === 'istif' ? b.istif : b.bireysel).forEach(([k, ifade]) => {
    const [zar, carp] = ifade.split('*');
    const v = rastAt(zar) * (parseInt(carp) || 1);
    if (v) para[k] = v;
  });
  const esyalar = [];
  if (tip === 'istif') {
    const mAdet = rastAt('2d4') - 2;
    for (let i = 0; i < mAdet; i++) {
      const deger = rastSec(b.mucevher);
      esyalar.push(Math.random() < 0.6 ? { ad: `${rastSec(MUCEVHER_ADLAR)} taşı (${deger} ap)`, deger } : { ad: `${rastSec(SANAT_ADLAR)} (${deger * 2} ap)`, deger: deger * 2 });
    }
    if (Math.random() < b.esyaSans) {
      const n = rastAt(b.esyaAdet);
      for (let i = 0; i < n; i++) {
        const t = Math.random() < 0.3 && b.tablo > 0 ? b.tablo - 1 : b.tablo;
        const [ad, id] = rastSec(BUYULU_TABLO[t]);
        esyalar.push({ ad, buyulu: true, katalog: id });
      }
    }
  } else if (Math.random() < 0.15) {
    const [ad, id] = rastSec(BUYULU_TABLO[b.tablo]);
    esyalar.push({ ad, buyulu: true, katalog: id });
  }
  return { zaman: Date.now(), bant: b.ad, tip, para, esyalar };
}
const PARA_AD = { pp: 'pp', gp: 'ap', ep: 'ep', sp: 'gp', cp: 'bp' };
const paraYazi = p => ['pp', 'gp', 'ep', 'sp', 'cp'].filter(k => p[k]).map(k => `${p[k].toLocaleString('tr-TR')} ${PARA_AD[k]}`).join(', ') || 'para yok';
const ganimetMetin = g => `${g.tip === 'istif' ? 'Hazine istifi' : 'Bireysel ganimet'} (${g.bant}): ${paraYazi(g.para)}${g.esyalar.length ? '; ' + g.esyalar.map(x => (x.buyulu ? '✨ ' : '') + x.ad).join(', ') : ''}.`;

/* ------------------------------------------------------------ GÜNLÜK */
function gunlukEkle(metin, tur) {
  dm.gunluk = dm.gunluk || [];
  dm.gunluk.unshift({ zaman: new Date().toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }), oturum: dm.oturum || 1, tur: tur || 'not', metin });
}

/* ------------------------------------------------------------ HTML */
function araclarHTML() {
  const a = dm.araclar = dm.araclar || { bant: 0, tip: 'bireysel', irk: 'rastgele', cins: 'rastgele' };
  const g = a.ganimet, n = a.npc;
  const kSecim = dm.karakterler.length ? `<select id="g-kime">${dm.karakterler.map(k => `<option value="${k.id}">${esc(k.ch.ad || 'Karakter')}</option>`).join('')}</select>` : '';
  const ganimetH = g ? `<div class="ar-sonuc">
      <p><b>${g.tip === 'istif' ? 'Hazine istifi' : 'Bireysel ganimet'}</b> · ${esc(g.bant)}</p>
      <p>💰 ${esc(paraYazi(g.para))} ${g.bolundu ? "<small>→ gruba bölündü</small>" : dm.karakterler.length && Object.keys(g.para).length ? `<button class="dugme kucuk" data-arac="paraBol" title="Paraları gruptaki karakterlere eşit böl (kalan ilk karaktere)">Gruba eşit böl</button>` : ''}</p>
      ${g.esyalar.length ? `<ul class="ar-esya">${g.esyalar.map((x, i) => `<li>${x.buyulu ? '✨ ' : '💎 '}${esc(x.ad)}${x.verildi ? ` <small>→ ${esc(x.verildi)}</small>` : kSecim ? ` <button class="dugme kucuk" data-arac="esyaVer" data-i="${i}">Ver</button>` : ''}</li>`).join('')}</ul>` : '<p><small>Eşya çıkmadı.</small></p>'}
      ${kSecim ? `<p class="ar-kime">Eşyayı alacak karakter: ${kSecim} <small>(büyülü eşyalar "Büyülü eşyalar" listesine, diğerleri ekipmana eklenir)</small></p>` : ''}
      <button class="dugme kucuk" data-arac="ganimetGunluk">📜 Günlüğe ekle</button></div>` : '';
  const npcH = n ? `<div class="ar-sonuc">
      <p class="ar-npc-ad"><b>${esc(n.ad)}</b> <small>${esc(n.yas)} ${esc(n.irk)} ${esc(n.cins)} · ${esc(n.meslek)}</small></p>
      <p><b>Görünüş:</b> ${esc(n.gorunus)}</p><p><b>Kişilik:</b> ${esc(n.kisilik)}; ${esc(n.konusma)}</p>
      <p><b>İsteği:</b> ${esc(n.istek)}</p><p><b>Sırrı:</b> ${esc(n.sir)}</p><p><b>Tavrı:</b> ${esc(n.tavir)}</p>
      <button class="dugme kucuk" data-arac="npcGunluk">📜 Günlüğe ekle</button> <button class="dugme kucuk" data-arac="npcDefter">📖 Deftere kaydet</button></div>` : '';
  const isimH = a.isimler ? `<div class="ar-isimler">${a.isimler.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : '';
  const gun = dm.gunluk || [];
  const gunH = gun.map((x, i) => `<li class="gn-${x.tur}"><div class="gn-ust"><span>Oturum ${x.oturum} · ${esc(x.zaman)}</span><button class="sp-sil" data-arac="gunlukSil" data-i="${i}" title="Sil">✕</button></div><div>${esc(x.metin).replace(/\n/g, '<br>')}</div></li>`).join('');
  return `<div class="ar-izgara">
    <section class="ar-kutu">
      <h2>🎁 Ganimet üretici</h2>
      <div class="ar-satir">
        <select id="g-bant">${GANIMET_BANT.map((b, i) => `<option value="${i}"${a.bant === i ? ' selected' : ''}>${b.ad}</option>`).join('')}</select>
        <select id="g-tip"><option value="bireysel"${a.tip === 'bireysel' ? ' selected' : ''}>Bireysel (tek yaratık)</option><option value="istif"${a.tip === 'istif' ? ' selected' : ''}>Hazine istifi (in, baş düşman)</option></select>
        <button class="dugme ana" data-arac="ganimet">🎲 Üret</button>
      </div>
      ${ganimetH}
      <p class="bilgi">Basitleştirilmiş, bu araca özel tablolar. Sonucu beğenmezseniz yeniden üretin ya da elle düzenleyin.</p>
    </section>
    <section class="ar-kutu">
      <h2>🧑 NPC üretici</h2>
      <div class="ar-satir">
        <select id="n-irk"><option value="rastgele">Rastgele ırk</option>${Object.entries(NPC_IRKLAR).map(([k, r]) => `<option value="${k}"${a.irk === k ? ' selected' : ''}>${r.ad}</option>`).join('')}</select>
        <select id="n-cins"><option value="rastgele">Rastgele</option><option value="e"${a.cins === 'e' ? ' selected' : ''}>Erkek</option><option value="k"${a.cins === 'k' ? ' selected' : ''}>Kadın</option></select>
        <button class="dugme ana" data-arac="npc">🎲 NPC</button>
        <button class="dugme" data-arac="isimler">10 isim</button>
        <button class="dugme" data-arac="han">🍺 Han adı</button>
      </div>
      ${a.han ? `<p class="ar-han">🍺 <b>${esc(a.han)}</b></p>` : ''}
      ${npcH}${isimH}
    </section>
    <section class="ar-kutu ar-gunluk">
      <h2>📜 Oturum günlüğü <small>Oturum ${dm.oturum || 1}</small></h2>
      <textarea id="gn-metin" rows="3" placeholder="Bu oturumda ne oldu? (ör. Grup köprüdeki trolü yendi, Mira'dan harita aldı.)"></textarea>
      <div class="ar-satir">
        <button class="dugme ana" data-arac="gunlukYaz">Ekle</button>
        <button class="dugme" data-arac="oturumYeni" title="Oturum numarasını bir artır">+ Yeni oturum</button>
        <button class="dugme" data-arac="zarOzet" title="Zar kaydındaki kritikleri, sona eren durumları ve büyük hasarları günlüğe ekler">Zar kaydından özet</button>
        <button class="dugme" data-arac="gunlukIndir">⬇ .txt indir</button>
      </div>
      <ul class="ar-gunluk-liste">${gunH || '<li class="bos"><small>Günlük boş.</small></li>'}</ul>
    </section>
  </div>`;
}

/* ------------------------------------------------------------ OLAYLAR */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-arac]');
  if (!t) return;
  const a = dm.araclar = dm.araclar || {};
  const deger = id => (document.getElementById(id) || {}).value;
  switch (t.dataset.arac) {
    case 'ganimet': a.bant = +deger('g-bant') || 0; a.tip = deger('g-tip') || 'bireysel'; a.ganimet = ganimetUret(a.bant, a.tip); break;
    case 'paraBol': {
      const g = a.ganimet; const n = dm.karakterler.length; if (!g || !n || g.bolundu) return;
      if (!confirm(`${paraYazi(g.para)} ${n} karaktere eşit bölünsün mü?`)) return;
      Object.entries(g.para).forEach(([k, v]) => {
        const pay = Math.floor(v / n), artan = v - pay * n;
        dm.karakterler.forEach((x, i) => { x.ch.para = x.ch.para || {}; x.ch.para[k] = (parseInt(x.ch.para[k]) || 0) + pay + (i === 0 ? artan : 0); });
      });
      kayitEkle({ kim: 'Grup', ne: 'Ganimet paylaşıldı', detay: paraYazi(g.para), toplam: '💰', oyuncu: true });
      if (typeof esBildir === 'function') dm.karakterler.forEach(x => esBildir(x, `💰 Ganimetten payınız kesenize eklendi (${paraYazi(g.para)} ÷ ${n}).`));
      g.bolundu = true;
      break;
    }
    case 'esyaVer': {
      const g = a.ganimet; const x = g && g.esyalar[+t.dataset.i]; const k = kBul(deger('g-kime')); if (!x || !k) return;
      if (x.katalog) { k.ch.buyuluEsyalar = k.ch.buyuluEsyalar || []; k.ch.buyuluEsyalar.push({ id: x.katalog, hedef: '', bag: false, ad: '', not: '' }); }
      else k.ch.ekipman = (k.ch.ekipman ? k.ch.ekipman.replace(/\s+$/, '') + '\n' : '') + x.ad;
      x.verildi = k.ch.ad || 'karakter';
      kayitEkle({ kim: k.ch.ad, ne: 'Eşya aldı', detay: x.ad, toplam: x.buyulu ? '✨' : '💎' });
      if (typeof esBildir === 'function') esBildir(k, `${x.buyulu ? '✨' : '💎'} Yeni eşya: ${x.ad}${x.katalog ? ' (Büyülü eşyalar listenize eklendi)' : ' (ekipmanınıza eklendi)'}`);
      break;
    }
    case 'ganimetGunluk': if (a.ganimet) gunlukEkle(ganimetMetin(a.ganimet), 'ganimet'); break;
    case 'npc': a.irk = deger('n-irk'); a.cins = deger('n-cins'); a.npc = npcUret(a.irk, a.cins); break;
    case 'isimler': { a.irk = deger('n-irk'); a.cins = deger('n-cins'); a.isimler = Array.from({ length: 10 }, () => { const n = npcUret(a.irk, a.cins); return `${n.ad} (${n.irk})`; }); break; }
    case 'han': a.han = `${rastSec(HAN_ON)} ${rastSec(HAN_SON)} Hanı`; break;
    case 'npcDefter': if (a.npc && typeof dfYeni === 'function') { const n = a.npc; const x = dfYeni('npc', n.ad, `${n.yas} ${n.irk} ${n.cins}, ${n.meslek}.\nGörünüş: ${n.gorunus}\nKişilik: ${n.kisilik}; ${n.konusma}\nİsteği: ${n.istek}\nSırrı: ${n.sir}\nTavrı: ${n.tavir}`); x.acik = `${n.yas} ${n.irk} ${n.meslek}; ${n.gorunus}.`; dm.defterGorunum = Object.assign(dm.defterGorunum || {}, { sec: x.id }); kayitEkle({ kim: 'DM', ne: 'Deftere eklendi', detay: n.ad, toplam: '📖' }); } break;
    case 'npcGunluk': if (a.npc) gunlukEkle('NPC: ' + npcMetin(a.npc), 'npc'); break;
    case 'gunlukYaz': { const v = (deger('gn-metin') || '').trim(); if (!v) return; gunlukEkle(v, 'not'); break; }
    case 'oturumYeni': dm.oturum = (dm.oturum || 1) + 1; gunlukEkle(`— Oturum ${dm.oturum} başladı —`, 'oturum'); break;
    case 'gunlukSil': if (!confirm('Bu günlük kaydı silinsin mi?')) return; dm.gunluk.splice(+t.dataset.i, 1); break;
    case 'zarOzet': {
      const onemli = (dm.kayit || []).filter(x => x.nat === 20 || x.nat === 1 || /sona erdi|KRİTİK|hasar aldı|Eşya aldı|paylaşıldı/.test(x.ne || '')).slice(0, 20).reverse();
      if (!onemli.length) { alert('Zar kaydında öne çıkan bir olay yok.'); return; }
      gunlukEkle(onemli.map(x => `${x.zaman || ''} ${x.kim}: ${x.ne}${x.nat === 20 ? ' (doğal 20)' : x.nat === 1 ? ' (doğal 1)' : ''}`).join('\n'), 'ozet');
      break;
    }
    case 'gunlukIndir': {
      const metin = [...(dm.gunluk || [])].reverse().map(x => `[Oturum ${x.oturum} · ${x.zaman}]\n${x.metin}\n`).join('\n');
      const bl = new Blob([metin], { type: 'text/plain;charset=utf-8' });
      const u = document.createElement('a'); u.href = URL.createObjectURL(bl); u.download = 'oturum_gunlugu.txt'; u.click(); setTimeout(() => URL.revokeObjectURL(u.href), 1000);
      return;
    }
    default: return;
  }
  ciz();
});
