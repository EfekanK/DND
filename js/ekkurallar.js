/* Ek kurallar: hüner (feat) etkileri, büyülü eşyalar, çok sınıflı karakter tabloları, yük hesabı.
   Açıklamalar bu program için yazılmış kısa özetlerdir. */
'use strict';

/* ---------------------------------------------------------------- HÜNERLER
   Her satır: ad (İngilizce, küçük harf anahtar) → { ad: Türkçe ad, artis: [yetenekler] (+1 seçilebilir),
   etki(s, secim) fonksiyonu motor içinden çağrılır, aciklama } */
const HUNERLER = {
  'actor': { ad: 'Aktör', artis: ['CHA'], aciklama: '+1 KAR. Başka biri gibi davranırken Aldatma ve Performans kontrollerinde avantaj; duyduğun sesleri taklit edebilirsin.' },
  'alert': { ad: 'Tetikte', aciklama: 'İnisiyatife +5; bilinçliyken gafil avlanmazsın; görmediğin yaratıklar sana avantajla saldıramaz.' },
  'athlete': { ad: 'Atlet', artis: ['STR', 'DEX'], aciklama: '+1 GÜÇ veya ÇEV. Yerden kalkmak 5 ft hareket harcar; tırmanma hız kaybettirmez; 5 ft koşuyla uzun/yüksek atlama.' },
  'charger': { ad: 'Hücumcu', aciklama: 'Atılma eyleminden sonra bonus eylemle bir yakın saldırı ya da itme. Hemen öncesinde en az 10 ft düz koştuysan saldırıya +5 hasar ya da itişe 10 ft mesafe eklenir.' },
  'crossbow expert': { ad: 'Arbalet Uzmanı', aciklama: 'Arbaletlerde doldurma özelliği yok sayılır; 5 ft içinde menzilli saldırı dezavantajsız; tek elli saldırıdan sonra bonus eylemle el arbaleti.' },
  'defensive duelist': { ad: 'Savunmacı Düellocu', aciklama: 'Çevik silah tutarken tepkiyle bir yakın saldırıya karşı ZS\'ye yeterlilik bonusunu ekle.' },
  'dual wielder': { ad: 'Çift Silahlı', aciklama: 'Her elinde silah varken ZS +1; hafif olmayan tek elli silahlarla da iki silahla dövüşebilir, iki silahı birden çekip kaldırabilirsin.' },
  'dungeon delver': { ad: 'Zindan Kâşifi', aciklama: 'Gizli kapı bulmaya yönelik Algı ve Araştırma kontrollerinde avantaj; tuzaklara karşı kurtarmada avantaj ve tuzak hasarına direnç; normal tempoda yürürken tuzak arayabilirsin.' },
  'durable': { ad: 'Dayanıklı', artis: ['CON'], aciklama: '+1 DAY. Can zarı harcarken en az 2 × DAY değiştiricisi kadar iyileşirsin.' },
  'elemental adept': { ad: 'Element Ustası', aciklama: 'Seçtiğin hasar türünde direnç yok sayılır; o türün hasar zarlarında 1\'ler 2 sayılır.' },
  'grappler': { ad: 'Güreşçi', aciklama: 'Yakaladığın yaratığa saldırıda avantaj; onu kısıtlamaya çalışabilirsin.' },
  'great weapon master': { ad: 'Büyük Silah Ustası', aciklama: 'Kritik ya da öldürünce bonus eylemle saldırı. Ağır silahla saldırıda −5 isabet / +10 hasar seçebilirsin.' },
  'healer': { ad: 'Şifacı', aciklama: 'Şifacı çantasıyla 0 CP\'deki birini 1 CP ile ayağa kaldırırsın ya da 1d6+4 + hedefin can zarı sayısı kadar iyileştirirsin (kısa dinlenmede bir kez).' },
  'heavily armored': { ad: 'Ağır Zırhlı', artis: ['STR'], zirh: ['heavy'], aciklama: '+1 GÜÇ. Ağır zırh yeterliliği.' },
  'heavy armor master': { ad: 'Ağır Zırh Ustası', artis: ['STR'], aciklama: '+1 GÜÇ. Ağır zırhtayken büyüsüz ezici/delici/kesici hasar 3 azalır.' },
  'inspiring leader': { ad: 'İlham Veren Lider', aciklama: '10 dakikalık konuşmayla 6 kişiye seviye + KAR değiştiricisi kadar geçici CP (kısa dinlenmede bir kez).' },
  'keen mind': { ad: 'Keskin Zihin', artis: ['INT'], aciklama: '+1 ZEK. Kuzeyi ve günün saatini bilirsin; son bir ayda gördüğün/duyduğun her şeyi hatırlarsın.' },
  'lightly armored': { ad: 'Hafif Zırhlı', artis: ['STR', 'DEX'], zirh: ['light'], aciklama: '+1 GÜÇ veya ÇEV. Hafif zırh yeterliliği.' },
  'linguist': { ad: 'Dilbilimci', artis: ['INT'], dil: 3, aciklama: '+1 ZEK. Üç dil öğrenirsin; şifreler yazıp çözebilirsin.' },
  'lucky': { ad: 'Şanslı', aciklama: 'Günde 3 şans puanı: bir saldırı, yetenek ya da kurtarma zarında ek d20 atıp hangisini kullanacağını seçersin; sana yapılan saldırıda da kullanabilirsin.' },
  'mage slayer': { ad: 'Büyücü Avcısı', aciklama: '5 ft içinde büyü yapana tepkiyle saldırı; vurduğun büyücü konsantrasyonda dezavantajlı; yakın büyülerine kurtarmada avantaj.' },
  'magic initiate': { ad: 'Büyü Çırağı', aciklama: 'Bir sınıfın listesinden 2 cantrip ve bir 1. seviye büyü (günde bir kez yuvasız).' },
  'martial adept': { ad: 'Savaş Ustası', aciklama: 'İki manevra ve bir üstünlük zarı (d6, kısa dinlenmede yenilenir).' },
  'medium armor master': { ad: 'Orta Zırh Ustası', aciklama: 'Orta zırh Gizliliğe dezavantaj vermez; orta zırhta ÇEV\'den en çok +3 eklenir.' },
  'mobile': { ad: 'Hareketli', aciklama: 'Hız +10 ft; Atılmada zorlu arazi yavaşlatmaz; saldırdığın yaratıktan fırsat saldırısı almazsın.' },
  'moderately armored': { ad: 'Orta Zırhlı', artis: ['STR', 'DEX'], zirh: ['medium', 'shield'], aciklama: '+1 GÜÇ veya ÇEV. Orta zırh ve kalkan yeterliliği.' },
  'mounted combatant': { ad: 'Atlı Savaşçı', aciklama: 'Bineğinden küçük yaratıklara avantaj; bineğine yapılan saldırıyı üstüne çekebilirsin; bineğin yarı hasarlı ÇEV kurtarmalarında başarıda hiç, başarısızlıkta yarı hasar alır.' },
  'observant': { ad: 'Gözlemci', artis: ['INT', 'WIS'], aciklama: '+1 ZEK veya BİL. Dudak okursun; pasif Algı ve pasif Araştırma +5.' },
  'polearm master': { ad: 'Uzun Saplı Silah Ustası', aciklama: 'Glaive, teber, asa ya da mızrakla bonus eylemle sap ucu saldırısı (1d4 ezme); bu silahlarla ya da uzun mızrakla erimine giren yaratığa fırsat saldırısı.' },
  'resilient': { ad: 'Dirençli', artis: ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'], kurtarmaSecim: true, aciklama: 'Seçtiğin yetenekte +1 ve o yeteneğin kurtarma zarında yeterlilik.' },
  'ritual caster': { ad: 'Ritüel Büyücüsü', aciklama: 'Ritüel kitabı: seçtiğin sınıfın 1. seviye ritüellerini ritüel olarak yapabilirsin.' },
  'savage attacker': { ad: 'Vahşi Saldırgan', aciklama: 'Turda bir kez yakın silah (2024: herhangi bir silah) hasar zarlarını yeniden atıp yüksek olanı alabilirsin.' },
  'sentinel': { ad: 'Nöbetçi', aciklama: 'Fırsat saldırısıyla vurduğun yaratığın hızı 0 olur; Geri Çekilme fırsat saldırısını engellemez; yanındakine saldırana tepkiyle saldırırsın.' },
  'sharpshooter': { ad: 'Keskin Nişancı', aciklama: 'Uzun menzil dezavantajı ve yarım/üç çeyrek siper yok sayılır. Menzilli silahla −5 isabet / +10 hasar seçebilirsin.' },
  'shield master': { ad: 'Kalkan Ustası', aciklama: 'Saldırı eyleminde bonus eylemle kalkanla itme; tek hedefli büyülere ÇEV kurtarmasına kalkanın ZS\'sini ekle; yarı hasarlı ÇEV kurtarmasında başarılı olunca tepkiyle hiç hasar alma.' },
  'skilled': { ad: 'Yetenekli', aciklama: 'Üç beceri ya da araçta yeterlilik.' },
  'skulker': { ad: 'Sinsi', aciklama: 'Görüş kısmen kapalıyken saklanabilirsin; ıskalayan menzilli saldırın yerini belli etmez; loş ışık Algıya dezavantaj vermez.' },
  'spell sniper': { ad: 'Büyü Keskin Nişancısı', aciklama: 'Saldırı büyülerinin menzili iki katı; yarım/üç çeyrek siper yok sayılır; bir saldırı cantrip\'i öğrenirsin.' },
  'tavern brawler': { ad: 'Meyhane Kavgacısı', artis: ['STR', 'CON'], aciklama: '+1 GÜÇ veya DAY. Silahsız vuruş 1d4; doğaçlama silahlarda yeterlilik; vurduktan sonra bonus eylemle yakalama.' },
  'tough': { ad: 'Sağlam', aciklama: 'Azami CP her seviye için +2.' },
  'war caster': { ad: 'Savaş Büyücüsü', aciklama: 'Konsantrasyon kurtarmalarında avantaj; ellerin doluyken de hareketli bileşen; fırsat saldırısı yerine büyü yapabilirsin.' },
  'weapon master': { ad: 'Silah Ustası', artis: ['STR', 'DEX'], aciklama: '+1 GÜÇ veya ÇEV. Seçtiğin dört silahta yeterlilik.' },
};
/* 2014 hüner ön koşulları: metne eklenir, tutmuyorsa engine uyarır (5.5'te buyuler24.js kendi metnini ve denetimini kullanır) */
const HUNER_ON14 = {
  'defensive duelist': { yet: { DEX: 13 } }, 'skulker': { yet: { DEX: 13 } }, 'grappler': { yet: { STR: 13 } }, 'inspiring leader': { yet: { CHA: 13 } }, 'ritual caster': { yet: { INT: 13, WIS: 13 } },
  'heavily armored': { zirh: 'medium' }, 'medium armor master': { zirh: 'medium' }, 'heavy armor master': { zirh: 'heavy' }, 'moderately armored': { zirh: 'light' },
  'elemental adept': { buyu: true }, 'spell sniper': { buyu: true }, 'war caster': { buyu: true },
};
function hunerOn14Metin(k) {
  const o = HUNER_ON14[k], ad = { STR: 'GÜÇ', DEX: 'ÇEV', INT: 'ZEK', WIS: 'BİL', CHA: 'KAR' }; if (!o) return '';
  return o.yet ? Object.entries(o.yet).map(([y, n]) => `${ad[y]} ${n}`).join(' veya ') : o.zirh ? { light: 'hafif zırh', medium: 'orta zırh', heavy: 'ağır zırh' }[o.zirh] + ' yeterliliği' : 'en az bir büyü yapabilmek';
}
Object.keys(HUNER_ON14).forEach(k => { HUNERLER[k].aciklama += ` Ön koşul: ${hunerOn14Metin(k)}.`; });
function hunerDenetle14(s) {
  (s.hunerler || []).forEach(h => {
    const o = HUNER_ON14[h.anahtar]; if (!o) return;
    const tamam = o.yet ? Object.entries(o.yet).some(([y, n]) => s.puan[y] >= n) : o.zirh ? s.zirhP.has(o.zirh) : (s.tumBuyu || []).some(b => (b.yuvalar || []).length || b.pakt || (b.cantripler || []).length || (b.seviyeli || []).length || b.cantripSayisi);
    if (!tamam) s.uyarilar.push(`${h.h.ad} hüneri için ${hunerOn14Metin(h.anahtar)} gerekir.`);
  });
}
const YET_ESLE = { STR: 'STR', DEX: 'DEX', CON: 'CON', INT: 'INT', WIS: 'WIS', CHA: 'CHA', 'GÜÇ': 'STR', 'GUC': 'STR', 'ÇEV': 'DEX', 'CEV': 'DEX', 'DAY': 'CON', 'ZEK': 'INT', 'BİL': 'WIS', 'BIL': 'WIS', 'KAR': 'CHA' };
/* "Resilient (DAY)" → { anahtar: 'resilient', h, yet: 'CON', metin } */
function hunerCoz(satir) {
  const m = String(satir).trim().match(/^(.*?)\s*(?:\(([^)]*)\))?\s*$/);
  const ad = (m ? m[1] : satir).trim();
  const ic = m && m[2] ? m[2].trim().toLocaleUpperCase('tr') : '';
  const anahtar = { 'kargı ustası': 'polearm master', 'zindan kaşifi': 'dungeon delver' }[ad.toLocaleLowerCase('tr')] || ad.toLowerCase(); // eski kayıt adları
  const h = HUNERLER[anahtar] || Object.entries(HUNERLER).find(([, v]) => v.ad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr'))?.[1] || null;
  const gercekAnahtar = HUNERLER[anahtar] ? anahtar : h ? Object.keys(HUNERLER).find(k => HUNERLER[k] === h) : null;
  let yet = YET_ESLE[ic] || null;
  if (h && h.artis && h.artis.length === 1) yet = h.artis[0];
  if (h && h.artis && yet && !h.artis.includes(yet)) yet = null;
  return { anahtar: gercekAnahtar, h, yet, ad, metin: String(satir).trim() };
}

/* ---------------------------------------------------------------- BÜYÜLÜ EŞYALAR
   tur: silah | zirh | kalkan | diger. Sayısal etkiler: atak/hasar (silaha), zs, kurtarma, buyuAtak, buyuDC, yetenek {CON:19}, sarj. */
const BUYULU_KATALOG = [
  { id: 'silah1', ad: '+1 Silah', tur: 'silah', bonus: 1, aciklama: 'Saldırı ve hasar zarlarına +1; büyülü sayılır.' },
  { id: 'silah2', ad: '+2 Silah', tur: 'silah', bonus: 2, aciklama: 'Saldırı ve hasar zarlarına +2; büyülü sayılır. (nadir)' },
  { id: 'silah3', ad: '+3 Silah', tur: 'silah', bonus: 3, aciklama: 'Saldırı ve hasar zarlarına +3; büyülü sayılır. (çok nadir)' },
  { id: 'zirh1', ad: '+1 Zırh', tur: 'zirh', bonus: 1, aciklama: 'Giyili zırhın ZS\'sine +1.' },
  { id: 'zirh2', ad: '+2 Zırh', tur: 'zirh', bonus: 2, aciklama: 'Giyili zırhın ZS\'sine +2.' },
  { id: 'zirh3', ad: '+3 Zırh', tur: 'zirh', bonus: 3, aciklama: 'Giyili zırhın ZS\'sine +3.' },
  { id: 'kalkan1', ad: '+1 Kalkan', tur: 'kalkan', bonus: 1, aciklama: 'Kalkanın normal +2\'sine ek +1 ZS.' },
  { id: 'kalkan2', ad: '+2 Kalkan', tur: 'kalkan', bonus: 2, aciklama: 'Kalkanın normal +2\'sine ek +2 ZS.' },
  { id: 'koruma-yuzuk', ad: 'Koruma Yüzüğü (Ring of Protection)', tur: 'diger', bag: true, zs: 1, kurtarma: 1, aciklama: 'Bağlıyken ZS ve tüm kurtarma zarlarına +1.' },
  { id: 'koruma-pelerin', ad: 'Koruma Pelerini (Cloak of Protection)', tur: 'diger', bag: true, zs: 1, kurtarma: 1, aciklama: 'Bağlıyken ZS ve tüm kurtarma zarlarına +1.' },
  { id: 'savunma-bilek', ad: 'Savunma Bileklikleri (Bracers of Defense)', tur: 'diger', bag: true, zsZirhsiz: 2, aciklama: 'Bağlıyken, zırh giymiyor ve kalkan kullanmıyorsan ZS +2.' },
  { id: 'savas-buyucu', ad: 'Savaş Büyücüsü Değneği +1 (Wand of the War Mage)', tur: 'diger', bag: true, buyuAtak: 1, aciklama: 'Bağlı büyücü için büyü saldırılarına +1; yarım siperi yok sayar.' },
  { id: 'savas-buyucu2', ad: 'Savaş Büyücüsü Değneği +2', tur: 'diger', bag: true, buyuAtak: 2, aciklama: 'Bağlı büyücü için büyü saldırılarına +2.' },
  { id: 'ogre-eldiven', ad: 'Ogre Gücü Eldivenleri (Gauntlets of Ogre Power)', tur: 'diger', bag: true, yetenek: { STR: 19 }, aciklama: 'Bağlıyken GÜÇ puanın 19 olur (zaten yüksekse etkisiz).' },
  { id: 'saglik-muska', ad: 'Sağlık Muskası (Amulet of Health)', tur: 'diger', bag: true, yetenek: { CON: 19 }, aciklama: 'Bağlıyken DAY puanın 19 olur.' },
  { id: 'zeka-tac', ad: 'Zekâ Tacı (Headband of Intellect)', tur: 'diger', bag: true, yetenek: { INT: 19 }, aciklama: 'Bağlıyken ZEK puanın 19 olur.' },
  { id: 'fuze-degnek', ad: 'Sihirli Mermi Değneği (Wand of Magic Missiles)', tur: 'diger', sarj: 7, yenile: '1d6+1 şafakta', aciklama: '7 şarj. 1 şarjla 1. seviye Magic Missile; her ek şarj büyü seviyesini 1 artırır. Son şarj harcanınca 1d20\'de 1 gelirse yok olur.' },
  { id: 'atestopu-degnek', ad: 'Ateş Topu Değneği (Wand of Fireballs)', tur: 'diger', bag: true, sarj: 7, yenile: '1d6+1 şafakta', aciklama: 'Bağlıyken 7 şarj. 1 şarjla Fireball (KZ 15); her ek şarj seviyeyi 1 artırır.' },
  { id: 'iyilesme-asa', ad: 'İyileştirme Asası (Staff of Healing)', tur: 'diger', bag: true, sarj: 10, yenile: '1d6+4 şafakta', aciklama: 'Ozan/rahip/druid bağlanır. Cure Wounds (seviye başına 1 şarj), Lesser Restoration (2), Mass Cure Wounds (5).' },
  { id: 'hiz-cizme', ad: 'Hız Çizmeleri (Boots of Speed)', tur: 'diger', bag: true, aciklama: 'Bonus eylemle topuklarını birbirine vurunca 10 dakika hız iki katı, fırsat saldırılarına dezavantaj (uzun dinlenmede yenilenir).' },
  { id: 'elf-cizme', ad: 'Elf Çizmeleri (Boots of Elvenkind)', tur: 'diger', aciklama: 'Adımların ses çıkarmaz; sessiz hareket için Gizlilik kontrollerinde avantaj.' },
  { id: 'elf-pelerin', ad: 'Elf Pelerini (Cloak of Elvenkind)', tur: 'diger', bag: true, aciklama: 'Başlık takılıyken Algı ile görülmen zorlaşır (dezavantaj), Gizlilikte avantaj.' },
  { id: 'tutma-torba', ad: 'Taşıma Torbası (Bag of Holding)', tur: 'diger', agirlik: 15, aciklama: '500 lb / 64 fit küp taşır, kendisi hep 15 lb gelir. İçindekiler yüke sayılmaz.' },
  { id: 'gece-gozluk', ad: 'Gece Gözlüğü (Goggles of Night)', tur: 'diger', aciklama: '60 ft karanlık görüş verir (varsa 60 ft uzatır).' },
  { id: 'su-yuzuk', ad: 'Suda Yürüme Yüzüğü', tur: 'diger', aciklama: 'Su ve sıvı yüzeylerde katı zemindeymiş gibi yürürsün.' },
  { id: 'tuy-yuzuk', ad: 'Tüy Düşüşü Yüzüğü (Ring of Feather Falling)', tur: 'diger', bag: true, aciklama: 'Düşerken turda 60 ft hızla yavaşça iner, düşme hasarı almazsın.' },
  { id: 'ozel', ad: 'Özel büyülü eşya', tur: 'diger', aciklama: '' },
];
const BUYULU_BUL = Object.fromEntries(BUYULU_KATALOG.map(x => [x.id, x]));
/* ch.buyuluEsyalar elemanı: { id (katalog), ad (özel ad), hedef (silah id), bag (bağlı mı), not, zs, kurtarma, atak, hasar, sarj } */
function buyuluEtki(e) {
  const k = BUYULU_BUL[e.id] || BUYULU_BUL.ozel;
  const sayi = v => (v === '' || v === undefined || v === null ? undefined : +v || 0);
  return {
    ad: e.ad || (k.id === 'ozel' ? 'Büyülü eşya' : k.tur === 'silah' && e.hedef ? `${k.ad.split(' ')[0]} ${(SILAHLAR.find(w => w.id === e.hedef) || { ad: '' }).ad}` : k.ad),
    tur: k.tur, bonus: k.bonus || 0, hedef: e.hedef || '',
    bagGerek: k.id === 'ozel' ? !!e.bagGerek : !!k.bag, bag: !!e.bag,
    zs: sayi(e.zs) ?? k.zs ?? 0, kurtarma: sayi(e.kurtarma) ?? k.kurtarma ?? 0, zsZirhsiz: k.zsZirhsiz || 0,
    buyuAtak: sayi(e.buyuAtak) ?? k.buyuAtak ?? 0, yetenek: k.yetenek || null,
    sarj: sayi(e.sarj) ?? k.sarj ?? 0, yenile: e.yenile || k.yenile || '', agirlik: k.agirlik,
    aciklama: (k.aciklama || '') + (e.not ? (k.aciklama ? ' ' : '') + e.not : ''), katalog: k,
  };
}

/* ---------------------------------------------------------------- ÇOK SINIF */
const MC_ON_KOSUL = { // her grup: [[yet, min], ...] hepsi; fighter: GÜÇ veya ÇEV
  barbarian: [['STR', 13]], bard: [['CHA', 13]], cleric: [['WIS', 13]], druid: [['WIS', 13]], fighter: 'STR|DEX',
  monk: [['DEX', 13], ['WIS', 13]], paladin: [['STR', 13], ['CHA', 13]], ranger: [['DEX', 13], ['WIS', 13]],
  rogue: [['DEX', 13]], sorcerer: [['CHA', 13]], warlock: [['CHA', 13]], wizard: [['INT', 13]],
};
function mcOnKosulTamam(id, puan) {
  const k = MC_ON_KOSUL[id];
  if (k === 'STR|DEX') return puan.STR >= 13 || puan.DEX >= 13;
  return (k || []).every(([y, n]) => puan[y] >= n);
}
function mcOnKosulMetin(id) {
  const k = MC_ON_KOSUL[id];
  if (k === 'STR|DEX') return 'GÜÇ 13 veya ÇEV 13';
  return (k || []).map(([y, n]) => `${YETENEK_KISA[y]} ${n}`).join(' ve ');
}
/* İkinci sınıf olarak alınınca kazanılan yeterlilikler */
const MC_YETERLILIK = {
  barbarian: { zirh: ['shield'], silah: ['simple', 'martial'] },
  bard: { zirh: ['light'], beceri: 1, arac: 'bir müzik aleti' },
  cleric: { zirh: ['light', 'medium', 'shield'] },
  druid: { zirh: ['light', 'medium', 'shield'] },
  fighter: { zirh: ['light', 'medium', 'shield'], silah: ['simple', 'martial'] },
  monk: { silah: ['simple', 'Shortsword'] },
  paladin: { zirh: ['light', 'medium', 'shield'], silah: ['simple', 'martial'] },
  ranger: { zirh: ['light', 'medium', 'shield'], silah: ['simple', 'martial'], beceri: 1 },
  rogue: { zirh: ['light'], beceri: 1, arac: 'Hırsız aletleri' },
  sorcerer: {}, warlock: { zirh: ['light'], silah: ['simple'] }, wizard: {},
};
/* büyü yuvası için büyücü seviyesi katkısı */
function mcBuyucuKatki(sinifId, alt, sv, ch) {
  const sinif = sinifTablo(ch)[sinifId];
  let tur = sinif.buyu ? sinif.buyu.tur : null;
  if (!tur) { const a = sinif.altsiniflar[alt]; if (a && a.buyu && sv >= sinif.altSinifSeviye) tur = a.buyu.tur; }
  if (tur === 'full') return sv;
  if (tur === 'half') return Math.floor(sv / 2);
  if (tur === 'third') return Math.floor(sv / 3);
  return 0;
}

/* ---------------------------------------------------------------- YÜK */
/* Eşya satırından adet ve tekil ağırlık: "20 arbalet oku", "Meşale x5", "3× İksir" */
function satirAdet(metin) {
  const t = String(metin).trim();
  let m = t.match(/^(\d+)\s*[x×]?\s+(.+)$/i);
  if (m) return { adet: +m[1], ad: m[2] };
  m = t.match(/^(.+?)\s*[x×(]\s*(\d+)\s*\)?$/i);
  if (m) return { adet: +m[2], ad: m[1] };
  return { adet: 1, ad: t };
}
function yukHesapla(ch, s) {
  let toplam = 0, bilinmeyen = [];
  const sat = [];
  const ekle = (ad, lb, adet = 1) => { toplam += lb * adet; sat.push({ ad, lb, adet }); };
  if (s.zirh.tur !== 'none') ekle(s.zirh.ad, (ZIRH_EK[s.zirh.id] || [0, 0])[1]);
  if (ch.kalkan) ekle('Kalkan', 6);
  (ch.silahlar || []).forEach(id => { const w = SILAHLAR.find(x => x.id === id); if (w && !(typeof ksCantadaSayili === 'function' && ksCantadaSayili(ch, w))) ekle(w.ad, (SILAH_EK[id] || [0, 0])[1]); }); // "4 Cirit" satırı eldekini de sayar
  (ch.ekipman || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean).forEach(x => {
    const { adet, ad } = satirAdet(x);
    const b = esyaBul(ad) || esyaBul(x);
    let lb = null, paketAd = '';
    if (b && b.tur === 'esya') { lb = b.v.agirlik; paketAd = b.v.ad; }
    else if (b && b.tur === 'silah') lb = (SILAH_EK[b.v.id] || [0, 0])[1];
    else if (b && b.tur === 'zirh') lb = (ZIRH_EK[b.v.id] || [0, 0])[1];
    else if (b && b.tur === 'kalkan') lb = 6;
    if (typeof lb === 'number') {
      // katalogda "(20)" gibi paket halinde satılanlar: adet paketten azsa tek paket sayılır
      const paket = /\((\d+)\)/.exec(paketAd);
      if (paket) ekle(x, adet > +paket[1] ? lb / +paket[1] : lb, adet > +paket[1] ? adet : 1);
      else ekle(x, lb, adet);
    } else bilinmeyen.push(x);
  });
  (s.buyuluEsyalar || []).forEach(e => { if (e.agirlik) ekle(e.ad, e.agirlik); });
  const p = ch.para || {};
  const para = ['pp', 'gp', 'ep', 'sp', 'cp'].reduce((t, k) => t + (parseInt(p[k]) || 0), 0);
  if (para) ekle('Para (' + para + ' sikke)', para / 50);
  const guc = s.puan.STR;
  const g2 = !K24(ch) && koE((ch || {}).oyun, DS_YET), carpan = g2 && g2.n === 1 ? 2 : 1; // Enhance Ability (2014, GÜÇ)
  const kapasite = guc * 15 * carpan;
  toplam = Math.round(toplam * 10) / 10;
  return { toplam, kapasite, yuklu: guc * 5, agir: guc * 10, bilinmeyen, satirlar: sat };
}

/* ------------------------------------------------------------ YOLDAŞLAR, FAMILIAR, WILD SHAPE
   ch.yoldaslar: [{ yad (yaratık adı), ad (özel isim), tur: familiar|yoldas|binek|bicim|cagri, hp (mevcut CP), not }] */
const YOLDAS_TUR = { familiar: 'Familiar (Find Familiar)', yoldas: 'Hayvan yoldaş (Beast Master)', bicim: 'Vahşi Biçim (Wild Shape)', binek: 'Binek', cagri: 'Çağrılan / diğer' };
const FAMILIAR_ADLAR = ['Yarasa', 'Kedi', 'Kurbağa', 'Şahin', 'Baykuş', 'Zehirli Yılan', 'Sıçan', 'Kuzgun', 'Örümcek', 'Yengeç', 'Kertenkele', 'Ahtapot', 'Gelincik', 'Denizatı'];
const FAMILIAR_PAKT = ['İmp', 'Yalancı Ejder', 'Kuazit', 'Peri (Sprite)'];
const kdSayi = kd => (String(kd).includes('/') ? 1 / +String(kd).split('/')[1] : +kd || 0);
const yaratikHayvan = y => /(canavar|hayvan)$/.test(y.tur || '');
/* Wild Shape sınırı (2014): seviye 2: KD 1/4, uçma/yüzme yok; 4: KD 1/2, uçma yok; 8: KD 1. Ay Çemberi: 2'de KD 1, 6'dan sonra seviye/3. */
function bicimSiniri(s) {
  const lv = s.sinifSv ? s.sinifSv('druid') : 0;
  if (!lv) return null;
  const ay = s.altVar && s.altVar('druid', 'moon');
  if (s.k24) return { lv, kd: ay ? Math.max(1, Math.floor(lv / 3)) : lv >= 8 ? 1 : lv >= 4 ? 0.5 : 0.25, ucma: lv >= 8, yuzme: true, ay, k24: true, gecici: ay ? 3 * lv : lv };
  const kd = ay ? (lv >= 6 ? Math.floor(lv / 3) : 1) : lv >= 8 ? 1 : lv >= 4 ? 0.5 : 0.25;
  return { lv, kd, ucma: lv >= 8, yuzme: lv >= 4, ay };
}
function yoldasUygun(tur, y, s) {
  if (!y) return false;
  if (tur === 'familiar') return FAMILIAR_ADLAR.includes(y.ad) || FAMILIAR_PAKT.includes(y.ad);
  if (tur === 'yoldas') return yaratikHayvan(y) && kdSayi(y.kd) <= 0.25 && !/^(Büyük|Devasa|Muazzam)/.test(y.tur);
  if (tur === 'bicim') { const b = bicimSiniri(s); return yaratikHayvan(y) && (!b || (kdSayi(y.kd) <= b.kd && (b.ucma || !/uçma/i.test(y.hiz)) && (b.yuzme || !/yüzme/i.test(y.hiz)))); }
  return true;
}
function hasarArtir(h, n) {
  if (!h || !n) return h;
  const m = /^(\d*d\d+)\s*([+\-−]\s*\d+)?(.*)$/.exec(h);
  if (!m) { const k = /^(\d+)(.*)$/.exec(h); return k ? (+k[1] + n) + k[2] : h; }
  const b = (m[2] ? parseInt(m[2].replace(/\s/g, '').replace('−', '-')) : 0) + n;
  return `${m[1]}${b ? (b > 0 ? '+' : '') + b : ''}${m[3]}`;
}
function yoldasHesapla(ch, s, kayit) {
  const y = typeof YARATIK_BUL !== 'undefined' ? (YARATIK_BUL[kayit.yad] || null) : null;
  if (!y) return null;
  const notlar = [];
  let zs = y.zs, hpMax = y.hp, atakEk = 0, hasarEk = 0;
  if (kayit.tur === 'yoldas' && s.altVar && s.altVar('ranger', 'beastmaster')) {
    const lv = s.sinifSv('ranger');
    zs += s.pb; atakEk = s.pb; hasarEk = s.pb; hpMax = Math.max(y.hp, 4 * lv);
    notlar.push(`Hayvan Terbiyecisi: ZS, saldırı, hasar, kurtarma ve becerilerine +${s.pb}; en yüksek CP ${hpMax}.`);
  }
  if (kayit.tur === 'bicim') {
    const b = bicimSiniri(s);
    if (b) {
      if (kdSayi(y.kd) > b.kd) notlar.push(`⚠ Druid ${b.lv}. seviyede en fazla KD ${b.kd < 1 ? '1/' + Math.round(1 / b.kd) : b.kd} biçim alınabilir.`);
      if (!b.ucma && /uçma/i.test(y.hiz)) notlar.push('⚠ Uçan biçimler 8. seviyede açılır.');
      if (!b.yuzme && /yüzme/i.test(y.hiz)) notlar.push('⚠ Yüzen biçimler 4. seviyede açılır.');
    }
    notlar.push('Biçimdeyken ZEK, BİL, KAR ve beceri/kurtarma yeterliliklerin sende kalır. Biçimin CP\'si 0\'a inince normal hâline dönersin, artan hasar sana geçer. Büyü yapamazsın.');
  }
  if (kayit.tur === 'familiar') notlar.push('Kendi inisiyatifiyle hareket eder, saldıramaz; Yardım eylemi yapabilir. Duyularını kullanabilir, dokunuşlu büyüleri onun üzerinden yaparsın. 0 CP\'de kaybolur.');
  const saldirilar = (y.eylemler || []).map(a => ({ ad: a[0], metin: a[1], atak: a[2] === null || a[2] === undefined ? null : a[2] + atakEk, hasar: a[3] ? hasarArtir(a[3], hasarEk) : '' }));
  return { y, kayit, ad: kayit.ad || y.ad, tur: kayit.tur, zs, hpMax, hp: kayit.hp === undefined || kayit.hp === '' ? hpMax : +kayit.hp, hiz: y.hiz, puan: y.puan, kd: y.kd, saldirilar, notlar, ozellikler: y.ozellikler || [] };
}

/* ---- Savaş Ustası manevraları (PHB 2014). tur: kurtarma = hasara zar + hedef kurtarır; hasar = hasara zar; atak = saldırı zarına; tepki; ozel */
const MANEVRALAR = {
  commander: { ad: 'Komutanın Vuruşu (Commander\'s Strike)', kisa: 'Komutanın Vuruşu', tur: 'ozel', eko: null, aciklama: 'Saldırı eyleminde saldırılarından birinden vazgeç ve bonus eylem harca: seni görebilen/duyabilen bir müttefik tepkisiyle hemen bir silah saldırısı yapar ve hasarına üstünlük zarını ekler.' },
  disarming: { ad: 'Silahsızlandırma (Disarming Attack)', kisa: 'Silahsızlandırma', tur: 'kurtarma', yet: 'STR', etki: 'başarısızsa tuttuğu bir eşyayı (silahını) ayağının dibine düşürür', aciklama: 'Vurduğunda hasara üstünlük zarını ekle; hedef GÜÇ kurtarması yapar, başarısızsa elindeki, senin seçtiğin bir eşyayı yere düşürür.' },
  distracting: { ad: 'Dikkat Dağıtan Vuruş (Distracting Strike)', kisa: 'Dikkat Dağıtma', tur: 'hasar', etki: 'senin bir sonraki turunun başına kadar senden başka birinin bu hedefe yapacağı ilk saldırı avantajlı', aciklama: 'Vurduğunda hasara üstünlük zarını ekle; bir sonraki turunun başına kadar senden başka birinin hedefe yapacağı ilk saldırı avantajlıdır.' },
  evasive: { ad: 'Sıyrılma Adımları (Evasive Footwork)', kisa: 'Sıyrılma Adımları', tur: 'ozel', eko: null, aciklama: 'Hareket ederken üstünlük zarını at ve hareketin bitene kadar ZS\'ne ekle.' },
  feinting: { ad: 'Aldatmaca (Feinting Attack)', kisa: 'Aldatmaca', tur: 'hasar', eko: 'b', etki: 'bu tur bu hedefe yapacağın bir sonraki saldırı avantajlı (zar panelinden Avantaj seçin); isabet ederse bu zar hasara eklendi', aciklama: 'Bonus eylemle 5 ft içindeki bir yaratığa çalım at: bu tur ona yapacağın bir sonraki saldırı avantajlı olur; isabet ederse hasara üstünlük zarını ekle.' },
  goading: { ad: 'Kışkırtma (Goading Attack)', kisa: 'Kışkırtma', tur: 'kurtarma', yet: 'WIS', etki: 'başarısızsa bir sonraki turunun sonuna kadar senden başkasına yaptığı saldırılar dezavantajlı', aciklama: 'Vurduğunda hasara üstünlük zarını ekle; hedef BİL kurtarması yapar, başarısızsa bir sonraki turunun sonuna kadar senden başka hedeflere saldırılarında dezavantaj alır.' },
  lunging: { ad: 'Uzanan Saldırı (Lunging Attack)', kisa: 'Uzanan Saldırı', tur: 'hasar', etki: 'bu yakın dövüş saldırısında erim +5 ft', aciklama: 'Yakın dövüş saldırısı yaparken erimini 5 ft artır; isabet ederse hasara üstünlük zarını ekle.' },
  maneuvering: { ad: 'Yönlendiren Saldırı (Maneuvering Attack)', kisa: 'Yönlendirme', tur: 'hasar', etki: 'seni görebilen/duyabilen bir müttefik tepkisiyle hızının yarısı kadar, hedeften fırsat saldırısı almadan hareket edebilir', aciklama: 'Vurduğunda hasara üstünlük zarını ekle; bir müttefik tepkisiyle hızının yarısı kadar hareket eder ve bu hareket hedeften fırsat saldırısı tetiklemez.' },
  menacing: { ad: 'Korkutan Saldırı (Menacing Attack)', kisa: 'Korkutma', tur: 'kurtarma', yet: 'WIS', durum: 'Korkmuş', etki: 'başarısızsa bir sonraki turunun sonuna kadar senden korkar', aciklama: 'Vurduğunda hasara üstünlük zarını ekle; hedef BİL kurtarması yapar, başarısızsa bir sonraki turunun sonuna kadar senden Korkmuş olur.' },
  parry: { ad: 'Savuşturma (Parry)', kisa: 'Savuşturma', tur: 'tepki', aciklama: 'Bir yaratık yakın dövüş saldırısıyla sana hasar verince tepkinle hasarı üstünlük zarı + ÇEV kadar azalt.' },
  precision: { ad: 'Hassas Saldırı (Precision Attack)', kisa: 'Hassas Saldırı', tur: 'atak', aciklama: 'Silah saldırısı yaptığında saldırı zarına üstünlük zarını ekle (zarı attıktan sonra, sonuç açıklanmadan önce de olabilir).' },
  pushing: { ad: 'İten Saldırı (Pushing Attack)', kisa: 'İtme', tur: 'kurtarma', yet: 'STR', etki: 'Büyük ya da daha küçükse ve başarısız olursa 15 ft geriye itilir', aciklama: 'Vurduğunda hasara üstünlük zarını ekle; hedef Büyük ya da daha küçükse GÜÇ kurtarması yapar, başarısızsa senden 15 ft uzağa itilir.' },
  rally: { ad: 'Toparla (Rally)', kisa: 'Toparla', tur: 'ozel', eko: 'b', aciklama: 'Bonus eylemle seni görebilen/duyabilen bir müttefike üstünlük zarı + KAR değiştiricin kadar geçici CP ver.' },
  riposte: { ad: 'Karşı Saldırı (Riposte)', kisa: 'Karşı Saldırı', tur: 'tepki', aciklama: 'Bir yaratık yakın dövüş saldırısıyla seni ıskalayınca tepkinle ona bir yakın dövüş saldırısı yap; isabet ederse hasara üstünlük zarını ekle.' },
  sweeping: { ad: 'Süpüren Saldırı (Sweeping Attack)', kisa: 'Süpürme', tur: 'supur', etki: 'ilk hedefin 5 ft yakınında ve senin eriminde olan ikinci bir yaratığa, saldırı zarın onun ZS\'sini geçiyorsa üstünlük zarı kadar hasar (silahın hasar türüyle)', aciklama: 'Yakın dövüşte vurduğunda, hedefin 5 ft yakınındaki ve eriminde olan başka bir yaratığa (saldırı zarın onun ZS\'sini geçiyorsa) üstünlük zarı kadar hasar ver.' },
  trip: { ad: 'Ayak Çelme (Trip Attack)', kisa: 'Ayak Çelme', tur: 'kurtarma', yet: 'STR', durum: 'Yerde', etki: 'Büyük ya da daha küçükse ve başarısız olursa yere düşer', aciklama: 'Vurduğunda hasara üstünlük zarını ekle; hedef Büyük ya da daha küçükse GÜÇ kurtarması yapar, başarısızsa Yerde (prone) kalır.' },
};

/* ---- Sınıf / alt sınıf seçimleri (PHB 2014; SCAG olanlar belirtilmiştir). Kısa Türkçe özetler.
   sayi(s): bu karakterin bu gruptan kaç seçim yapacağı (0: gösterme). on: seçenek ön koşulu (s, secim) → '' ya da neden */
const SEC_SV = (s, k) => (s.sinifSv ? s.sinifSv(k) : 0);
const SEC_ALT = (s, k, a) => !!(s.altVar && s.altVar(k, a));
const SEC_KADEME = (sv, L) => L.reduce((n, [l, x]) => (sv >= l ? x : n), 0);
const TOTEM_SEC = (sev, metin) => ({
  ayi: { ad: 'Ayı', aciklama: metin.ayi }, kartal: { ad: 'Kartal', aciklama: metin.kartal }, kurt: { ad: 'Kurt', aciklama: metin.kurt },
  geyik: { ad: 'Geyik (SCAG)', aciklama: metin.geyik }, kaplan: { ad: 'Kaplan (SCAG)', aciklama: metin.kaplan },
});
const SECIMLER = [
  { id: 'totem', ad: 'Totem Ruhu (3. sv)', sayi: s => SEC_ALT(s, 'barbarian', 'totem') && SEC_SV(s, 'barbarian') >= 3 ? 1 : 0,
    secenekler: TOTEM_SEC(3, {
      ayi: 'Öfkeliyken psişik dışındaki TÜM hasar türlerine direnç.',
      kartal: 'Öfkeliyken ağır zırh giymiyorsan düşmanların sana fırsat saldırısında dezavantajlı; bonus eylemle Atılma yapabilirsin.',
      kurt: 'Öfkeliyken 5 ft içindeki ve sana düşman olan yaratıklara müttefiklerinin yakın dövüş saldırıları avantajlı.',
      geyik: 'Öfkeliyken ağır zırh giymiyorsan yürüme hızın +15 ft.',
      kaplan: 'Öfkeliyken uzun ve yüksek atlama mesafen +10 ft / +3 ft.' }) },
  { id: 'totemGorunum', ad: 'Hayvan Görünümü (6. sv)', sayi: s => SEC_ALT(s, 'barbarian', 'totem') && SEC_SV(s, 'barbarian') >= 6 ? 1 : 0,
    secenekler: TOTEM_SEC(6, {
      ayi: 'Taşıma kapasiten iki katı; itme, çekme, kaldırma ve kırma için GÜÇ kontrollerinde avantaj.',
      kartal: '1 mil uzağı 100 ft gibi net görürsün; loş ışık Algı kontrollerine dezavantaj vermez.',
      kurt: 'Yolculukta hızlı tempoda iz sürebilir, normal tempoda gizlice ilerleyebilirsin.',
      geyik: 'Sen ve 10 kişiye kadar yol arkadaşın yolculukta iki kat hızlı ilerlersiniz.',
      kaplan: 'Atletizm, Akrobasi, Gizlilik, Hayatta Kalma arasından iki beceride yeterlilik.' }) },
  { id: 'totemUyum', ad: 'Totem Uyumu (14. sv)', sayi: s => SEC_ALT(s, 'barbarian', 'totem') && SEC_SV(s, 'barbarian') >= 14 ? 1 : 0,
    secenekler: TOTEM_SEC(14, {
      ayi: 'Öfkeliyken 5 ft içindeki ve seni görebilen düşmanların senden başkasına saldırıları dezavantajlı (o hedef de sen gibi dayanıklı olmadıkça).',
      kartal: 'Öfkeliyken uçma hızın yürüme hızına eşit (tur sonunda havada kalamazsın).',
      kurt: 'Öfkeliyken Büyük ya da daha küçük bir yaratığa yakın saldırıyla vurduğunda bonus eylemle onu yere düşürebilirsin.',
      geyik: 'Öfkeliyken bonus eylemle Büyük ya da daha küçük bir yaratığın içinden geçip onu ezersin: GÜÇ kurtarması, başarısızsa yere düşer ve 1d12 + GÜÇ ezme hasarı alır.',
      kaplan: 'Öfkeliyken bir hedefe en az 20 ft düz koşup yakın saldırı yaparsan bonus eylemle ona bir yakın saldırı daha yapabilirsin.' }) },
  { id: 'avciAv', ad: 'Avcının Avı (3. sv)', sayi: s => SEC_ALT(s, 'ranger', 'hunter') && SEC_SV(s, 'ranger') >= 3 ? 1 : 0, secenekler: {
    kolos: { ad: 'Kolos Avcısı (Colossus Slayer)', aciklama: 'CP\'si maksimumun altındaki bir yaratığa silahla vurduğunda turda bir kez +1d8 hasar.' },
    dev: { ad: 'Dev Katili (Giant Killer)', aciklama: '5 ft içindeki Büyük ya da daha büyük bir yaratık sana saldırınca (vursa da ıskalasa da) tepkiyle hemen ona saldırabilirsin.' },
    ordu: { ad: 'Sürü Kıran (Horde Breaker)', aciklama: 'Turda bir kez silah saldırısı yaptığında, ilk hedefin 5 ft yakınındaki başka bir yaratığa aynı silahla bir saldırı daha yaparsın.' } } },
  { id: 'avciSavunma', ad: 'Savunma Taktikleri (7. sv)', sayi: s => SEC_ALT(s, 'ranger', 'hunter') && SEC_SV(s, 'ranger') >= 7 ? 1 : 0, secenekler: {
    kacis: { ad: 'Sürüden Kaçış (Escape the Horde)', aciklama: 'Sana yapılan fırsat saldırıları dezavantajlı.' },
    coklu: { ad: 'Çoklu Saldırı Savunması (Multiattack Defense)', aciklama: 'Bir yaratık sana vurunca, o turda sana yapacağı sonraki saldırılara karşı ZS\'n +4.' },
    irade: { ad: 'Çelik İrade (Steel Will)', aciklama: 'Korkutulmaya karşı kurtarmalarda avantaj.' } } },
  { id: 'avciCoklu', ad: 'Çoklu Saldırı (11. sv)', sayi: s => SEC_ALT(s, 'ranger', 'hunter') && SEC_SV(s, 'ranger') >= 11 ? 1 : 0, secenekler: {
    yaylim: { ad: 'Yaylım Ateşi (Volley)', aciklama: 'Eyleminle, gördüğün bir noktanın 10 ft içindeki her yaratığa ayrı ayrı menzilli silah saldırısı yaparsın (her biri için cephane).' },
    kasirga: { ad: 'Kasırga Saldırısı (Whirlwind Attack)', aciklama: 'Eyleminle 5 ft içindeki her yaratığa ayrı ayrı yakın dövüş saldırısı yaparsın.' } } },
  { id: 'avciUstun', ad: 'Üstün Avcı Savunması (15. sv)', sayi: s => SEC_ALT(s, 'ranger', 'hunter') && SEC_SV(s, 'ranger') >= 15 ? 1 : 0, secenekler: {
    kacinma: { ad: 'Kaçınma (Evasion)', aciklama: 'Yarı hasar veren ÇEV kurtarmasında başarılıysan hiç hasar almazsın, başarısızsan yarısını alırsın.' },
    akinti: { ad: 'Akına Karşı Durma (Stand Against the Tide)', aciklama: 'Bir düşman yakın saldırıda seni ıskalayınca tepkiyle o saldırıyı başka bir yaratığa yönlendirirsin.' },
    tekinsiz: { ad: 'Olağanüstü Kaçınma (Uncanny Dodge)', aciklama: 'Gördüğün bir saldırgan sana vurunca tepkiyle hasarı yarıya indirirsin.' } } },
  { id: 'gozdeDusman', ad: 'Ezeli Düşman', sayi: s => SEC_KADEME(SEC_SV(s, 'ranger'), [[1, 1], [6, 2], [14, 3]]), secenekler: Object.fromEntries([
    ['abartma', 'Sapkınlar'], ['canavar', 'Hayvanlar'], ['goksel', 'Gökseller'], ['yapi', 'Yapılar'], ['ejder', 'Ejderhalar'], ['element', 'Elementaller'], ['peri', 'Periler'], ['iblis', 'İblisler'],
    ['dev', 'Devler'], ['ucube', 'Ucubeler (monstrosity)'], ['balcik', 'Balçıklar'], ['bitki', 'Bitkiler'], ['olumsuz', 'Ölümsüzler'], ['insansi', 'İki insansı ırk (ör. ork ve goblin)']
  ].map(([k, ad]) => [k, { ad, aciklama: `${ad}: onları izlerken Hayatta Kalma (BİL) ve onlar hakkında bilgi hatırlarken ZEK kontrollerinde avantaj; bunlardan birinin konuştuğu bir dili öğrenirsin.` }])) },
  { id: 'gozdeArazi', ad: 'Doğal Kâşif (bildik arazi)', sayi: s => SEC_KADEME(SEC_SV(s, 'ranger'), [[1, 1], [6, 2], [10, 3]]), secenekler: Object.fromEntries([
    ['kutup', 'Kutup'], ['kiyi', 'Kıyı'], ['col', 'Çöl'], ['orman', 'Orman'], ['ova', 'Çayır / ova'], ['dag', 'Dağ'], ['bataklik', 'Bataklık'], ['altkaranlik', 'Altkaranlık (Underdark)']
  ].map(([k, ad]) => [k, { ad, aciklama: `${ad}: bu araziyle ilgili ZEK ve BİL kontrollerinde (yeterliysen) yeterlilik bonusu iki katı; burada yolculukta zorlu arazi grubu yavaşlatmaz, kaybolmazsın, gizlice ilerlerken de tetikte kalırsın, iz sürerken ve yiyecek ararken avantajlar kazanırsın.` }])) },
  { id: 'metabuyu', ad: 'Metabüyü', sayi: s => SEC_KADEME(SEC_SV(s, 'sorcerer'), [[3, 2], [10, 3], [17, 4]]), secenekler: {
    dikkatli: { ad: 'Dikkatli Büyü (Careful Spell)', aciklama: '1 efsun puanı: kurtarma isteyen büyüde KAR değiştiricin kadar yaratık o kurtarmayı otomatik başarır.' },
    uzak: { ad: 'Uzak Büyü (Distant Spell)', aciklama: '1 puan: 5 ft+ menzilli büyünün menzili iki katı; dokunma büyüsünün menzili 30 ft.' },
    guclu: { ad: 'Güçlendirilmiş Büyü (Empowered Spell)', aciklama: '1 puan: hasar zarlarından KAR değiştiricin kadarını yeniden at (başka metabüyüyle birlikte kullanılabilir).' },
    uzatilmis: { ad: 'Uzatılmış Büyü (Extended Spell)', aciklama: '1 puan: 1 dakika ya da daha uzun süren büyünün süresi iki katı (en fazla 24 saat).' },
    yukseltilmis: { ad: 'Yükseltilmiş Büyü (Heightened Spell)', aciklama: '3 puan: bir hedef büyünün ilk kurtarmasında dezavantajlı.' },
    hizli: { ad: 'Hızlı Büyü (Quickened Spell)', aciklama: '2 puan: 1 eylemlik büyüyü bonus eylemle yap.' },
    sessiz: { ad: 'Sessiz Büyü (Subtle Spell)', aciklama: '1 puan: sözlü ve hareketli bileşen gerekmez (Counterspell ile fark edilmesi zorlaşır).' },
    ikiz: { ad: 'İkiz Büyü (Twinned Spell)', aciklama: 'Büyünün seviyesi kadar puan (cantrip 1): tek hedefli, kendini hedeflemeyen büyü ikinci bir yaratığı da hedefler.' } } },
  { id: 'pakt', ad: 'Pakt Armağanı (3. sv)', sayi: s => SEC_SV(s, 'warlock') >= 3 ? 1 : 0, secenekler: {
    zincir: { ad: 'Zincir Paktı (Pact of the Chain)', aciklama: 'Find Familiar büyüsünü öğrenirsin; familiar\'ın imp, yalancı ejder, kuazit ya da sprite olabilir. Saldırı eyleminde bir saldırından vazgeçip familiar\'ına tepkiyle saldırtabilirsin.' },
    bicak: { ad: 'Bıçak Paktı (Pact of the Blade)', aciklama: 'Eylemle elinde pakt silahı yaratırsın (istediğin yakın dövüş silahı biçiminde); onunla yeterlisin ve büyülü sayılır. Büyülü bir silahı ritüelle pakt silahına bağlayabilirsin.' },
    kitap: { ad: 'Kitap Paktı (Pact of the Tome)', aciklama: 'Gölgelerin Kitabı: herhangi sınıf listesinden 3 cantrip seçersin; kitap yanındayken onları bilirsin.' } } },
  { id: 'cagri', ad: 'Gizemli Çağrılar', sayi: s => [0, 2, 2, 2, 3, 3, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7, 8, 8, 8][Math.min(20, SEC_SV(s, 'warlock')) - 1] || 0, secenekler: {} },
  { id: 'disiplin', ad: 'Element Disiplinleri', sayi: s => SEC_ALT(s, 'monk', 'elements') ? SEC_KADEME(SEC_SV(s, 'monk'), [[3, 2], [6, 3], [11, 4], [17, 5]]) : 0, secenekler: {} },
];
/* Gizemli Çağrılar: [anahtar, ad, açıklama, {sv, pakt, eb}] */
[
  ['agonizing', 'İşkence Patlaması (Agonizing Blast)', 'Eldritch Blast hasarına KAR değiştiricini eklersin (her ışın).', { eb: 1 }],
  ['armor', 'Gölge Zırhı (Armor of Shadows)', 'Kendine istediğin zaman, yuva harcamadan Mage Armor yaparsın.'],
  ['ascendant', 'Yükselen Adım (Ascendant Step)', 'Kendine istediğin zaman yuvasız Levitate yaparsın.', { sv: 9 }],
  ['beast', 'Hayvan Dili (Beast Speech)', 'İstediğin zaman yuvasız Speak with Animals yaparsın.'],
  ['beguiling', 'Büyüleyici Etki (Beguiling Influence)', 'Aldatma ve İkna becerilerinde yeterlilik.'],
  ['bewitching', 'Büyülü Fısıltılar (Bewitching Whispers)', 'Uzun dinlenmede bir kez pakt yuvasıyla Compulsion yaparsın.', { sv: 7 }],
  ['bookancient', 'Kadim Sırlar Kitabı (Book of Ancient Secrets)', 'Gölgelerin Kitabı\'na iki 1. seviye ritüel büyüsü yazarsın; bulduğun başka ritüelleri de ekleyip ritüel olarak yapabilirsin.', { pakt: 'kitap' }],
  ['chains', 'Carceri Zincirleri (Chains of Carceri)', 'Göksel, iblis ya da elemental üzerinde yuvasız Hold Monster; aynı yaratık için uzun dinlenmeye kadar bir kez.', { sv: 15, pakt: 'zincir' }],
  ['devilsight', 'Şeytan Görüşü (Devil\'s Sight)', 'Büyülü olanlar dahil karanlıkta 120 ft normal görürsün.'],
  ['dreadful', 'Korkunç Söz (Dreadful Word)', 'Uzun dinlenmede bir kez pakt yuvasıyla Confusion yaparsın.', { sv: 7 }],
  ['eldritchsight', 'Gizemli Görüş (Eldritch Sight)', 'İstediğin zaman yuvasız Detect Magic yaparsın.'],
  ['spear', 'Gizemli Mızrak (Eldritch Spear)', 'Eldritch Blast menzili 300 ft olur.', { eb: 1 }],
  ['eyesrune', 'Rün Bekçisinin Gözleri (Eyes of the Rune Keeper)', 'Tüm yazıları okuyabilirsin.'],
  ['fiendish', 'İblis Gücü (Fiendish Vigor)', 'Kendine istediğin zaman 1. seviye False Life yaparsın (yuvasız).'],
  ['gaze', 'İki Zihnin Bakışı (Gaze of Two Minds)', 'Eylemle dokunduğun gönüllü insansının duyularını bir sonraki turunun sonuna kadar kullanırsın (eylemle uzatılabilir).'],
  ['lifedrinker', 'Can İçici (Lifedrinker)', 'Pakt silahınla vurduğunda hedef +KAR değiştiricin kadar nekrotik hasar alır (en az 1).', { sv: 12, pakt: 'bicak' }],
  ['mask', 'Bin Yüzün Maskesi (Mask of Many Faces)', 'İstediğin zaman yuvasız Disguise Self yaparsın.'],
  ['master', 'Sayısız Biçimin Efendisi (Master of Myriad Forms)', 'İstediğin zaman yuvasız Alter Self yaparsın.', { sv: 15 }],
  ['minions', 'Kaosun Hizmetkârları (Minions of Chaos)', 'Uzun dinlenmede bir kez pakt yuvasıyla Conjure Elemental yaparsın.', { sv: 9 }],
  ['mire', 'Zihni Bulandır (Mire the Mind)', 'Uzun dinlenmede bir kez pakt yuvasıyla Slow yaparsın.', { sv: 5 }],
  ['misty', 'Puslu Görüntüler (Misty Visions)', 'İstediğin zaman yuvasız Silent Image yaparsın.'],
  ['oneshadows', 'Gölgelerle Bir (One with Shadows)', 'Loş ışıkta ya da karanlıkta eylemle görünmez olursun; hareket edene ya da eylem/tepki kullanana kadar sürer.', { sv: 5 }],
  ['otherworldly', 'Öte Dünya Sıçrayışı (Otherworldly Leap)', 'Kendine istediğin zaman yuvasız Jump yaparsın.', { sv: 9 }],
  ['repelling', 'İten Patlama (Repelling Blast)', 'Eldritch Blast ışınının vurduğu yaratık senden 10 ft uzağa itilir.', { eb: 1 }],
  ['sculptor', 'Beden Yoğuran (Sculptor of Flesh)', 'Uzun dinlenmede bir kez pakt yuvasıyla Polymorph yaparsın.', { sv: 7 }],
  ['sign', 'Uğursuzluk İşareti (Sign of Ill Omen)', 'Uzun dinlenmede bir kez pakt yuvasıyla Bestow Curse yaparsın.', { sv: 5 }],
  ['thief', 'Beş Kaderin Hırsızı (Thief of Five Fates)', 'Uzun dinlenmede bir kez pakt yuvasıyla Bane yaparsın.'],
  ['thirsting', 'Kana Susamış Bıçak (Thirsting Blade)', 'Saldırı eyleminde pakt silahınla bir yerine iki kez saldırırsın.', { sv: 5, pakt: 'bicak' }],
  ['visions', 'Uzak Diyarların Görüntüleri (Visions of Distant Realms)', 'İstediğin zaman yuvasız Arcane Eye yaparsın.', { sv: 15 }],
  ['voice', 'Zincir Efendisinin Sesi (Voice of the Chain Master)', 'Familiar\'ınla her mesafede telepatik konuşur, onun duyularını kullanır ve onun ağzından konuşabilirsin.', { pakt: 'zincir' }],
  ['whispers', 'Mezar Fısıltıları (Whispers of the Grave)', 'İstediğin zaman yuvasız Speak with Dead yaparsın.', { sv: 9 }],
  ['witchsight', 'Cadı Görüşü (Witch Sight)', '30 ft içindeki şekil değiştirenleri ve illüzyon ya da dönüşüm (transmutation) büyüsüyle gizlenmiş yaratıkları gerçek hâlleriyle görürsün.', { sv: 15 }],
].forEach(([k, ad, aciklama, on]) => { SECIMLER.find(g => g.id === 'cagri').secenekler[k] = { ad, aciklama, on: on || {} }; });
/* Dört Element Yolu disiplinleri: [anahtar, ad, açıklama, min seviye] */
[
  ['uyum', 'Element Uyumu (Elemental Attunement)', '0 ki: küçük element etkileri (mum yakma, rüzgârla eşya oynatma, ateşi söndürme gibi) yaparsın. 3. seviyede kendiliğinden bilinir.', 3],
  ['atesyilani', 'Ateş Yılanının Dişleri (Fangs of the Fire Snake)', '1 ki: bu tur silahsız saldırıların 10 ft erimli olur ve ateş hasarı verir; isabette 1 ki daha harcayıp +1d10 ateş.', 3],
  ['dortgok', 'Dört Gök Gürültüsü Yumruğu (Fist of Four Thunders)', '2 ki: Thunderwave yaparsın.', 3],
  ['kirilmazhava', 'Kırılmaz Hava Yumruğu (Fist of Unbroken Air)', '2 ki: 30 ft içindeki yaratık GÜÇ kurtarması yapar; başarısızsa 3d10 ezme (+1d10/ek ki), 20 ft itilir ve yere düşer; başarılıysa yarı hasar.', 3],
  ['firtinaruh', 'Fırtına Ruhlarının Hücumu (Rush of the Gale Spirits)', '2 ki: Gust of Wind yaparsın.', 3],
  ['nehir', 'Akan Nehri Biçimlendir (Shape the Flowing River)', '1 ki: 120 ft içindeki 30 ft küplük suyu ya da buzu şekillendirir, dondurur ya da eritirsin.', 3],
  ['kul', 'Süpüren Kor Vuruşu (Sweeping Cinder Strike)', '2 ki: Burning Hands yaparsın.', 3],
  ['kirbac', 'Su Kırbacı (Water Whip)', '2 ki: 30 ft içindeki yaratık ÇEV kurtarması yapar; başarısızsa 3d10 ezme (+1d10/ek ki) ve yere düşer ya da 25 ft sana çekilir; başarılıysa yarı hasar.', 3],
  ['kuzeyruzgar', 'Kuzey Rüzgârının Kıskacı (Clench of the North Wind)', '3 ki: Hold Person yaparsın.', 6],
  ['zirvegongu', 'Zirvenin Gongu (Gong of the Summit)', '3 ki: Shatter yaparsın.', 6],
  ['dagsavunma', 'Ebedi Dağ Savunması (Eternal Mountain Defense)', '5 ki: kendine Stoneskin yaparsın.', 11],
  ['anka', 'Anka Kuşunun Alevleri (Flames of the Phoenix)', '4 ki: Fireball yaparsın.', 11],
  ['sis', 'Sis Duruşu (Mist Stance)', '4 ki: kendine Gaseous Form yaparsın.', 11],
  ['ruzgarbin', 'Rüzgâra Bin (Ride the Wind)', '4 ki: kendine Fly yaparsın.', 11],
  ['kis', 'Kışın Nefesi (Breath of Winter)', '6 ki: Cone of Cold yaparsın.', 17],
  ['acalev', 'Aç Alev Nehri (River of Hungry Flame)', '5 ki: Wall of Fire yaparsın.', 17],
  ['toprakdalga', 'Kabaran Toprak Dalgası (Wave of Rolling Earth)', '6 ki: Wall of Stone yaparsın.', 17],
].forEach(([k, ad, aciklama, sv]) => { SECIMLER.find(g => g.id === 'disiplin').secenekler[k] = { ad, aciklama, on: { sv, sinif: 'monk' } }; });
/* ön koşul kontrolü: '' (uygun) ya da neden */
function secimOnKosul(on, s, ch) {
  if (!on) return '';
  const sv = on.sinif ? SEC_SV(s, on.sinif) : SEC_SV(s, 'warlock');
  if (on.sv && sv < on.sv) return `${on.sv}. seviye gerekir`;
  if (on.pakt && !((ch.secimler || {}).pakt || []).includes(on.pakt)) return `${({ zincir: 'Zincir', bicak: 'Bıçak', kitap: 'Kitap' })[on.pakt]} Paktı gerekir`;
  if (on.eb && !(s.tumBuyu || []).some(b => (b.cantripler || []).some(c => c.ad === 'Eldritch Blast'))) return 'Eldritch Blast cantrip\'i gerekir';
  return '';
}

/* ---- büyü seçimleri: tur 'buyu' (seçenekler büyü adlarıdır; açılır listelerle seçilir) */
const SEC_BUYU_LISTE = (harf, sv) => BUYULER.filter(b => b.seviye === sv && (!harf || b.siniflar.includes(harf))).map(b => b.ad);
const SEC_KITAPTAN = (blok, sv) => { const L = (blok.seviyeli || []).filter(x => x.kitap && (BUYU_BUL[x.ad] || {}).seviye === sv).map(x => x.ad); return L.length ? L : SEC_BUYU_LISTE('W', sv); };
const SEC_ESKI = sv => (blok, ch) => Object.entries(ch.buyuler || {}).filter(([a, d]) => d && d.s && BUYU_BUL[a] && BUYU_BUL[a].seviye === sv).map(([a]) => a);
[[6, 11], [7, 13], [8, 15], [9, 17]].forEach(([l, sv]) => SECIMLER.push({
  id: 'arkanum' + l, tur: 'buyu', ad: `Gizemli Arkanum (${l}. seviye büyü)`, etiket: 'Arkanum', sayi: s => SEC_SV(s, 'warlock') >= sv ? 1 : 0,
  blok: b => b.tur === 'pact', aday: () => SEC_BUYU_LISTE('K', l), eski: SEC_ESKI(l),
  ipucu: 'Uzun dinlenmede bir kez yuva harcamadan yapılır (sayfadaki Arkanum kutusu). Bilinen büyü sayısına dahil değildir.' }));
SECIMLER.push(
  { id: 'kitapCantrip', tur: 'buyu', ad: 'Gölgelerin Kitabı cantrip\'leri', etiket: 'Kitap', sayi: (s, ch) => (((ch || {}).secimler || {}).pakt || []).includes('kitap') && SEC_SV(s, 'warlock') >= 3 ? 3 : 0,
    blok: b => b.tur === 'pact', aday: () => SEC_BUYU_LISTE('', 0), ipucu: 'Kitap Paktı: herhangi bir sınıfın listesinden 3 cantrip. Cantrip sayınıza dahil değildir; warlock büyüsü sayılır.' },
  { id: 'ustalik1', tur: 'buyu', ad: 'Büyü Ustalığı (1. seviye)', etiket: 'Ustalık', sayi: s => SEC_SV(s, 'wizard') >= 18 ? 1 : 0,
    blok: b => b.hazirlik === 'spellbook', aday: b => SEC_KITAPTAN(b, 1), ipucu: 'Hazırken en düşük seviyesinde yuva harcamadan, istediğin kadar yapabilirsin.' },
  { id: 'ustalik2', tur: 'buyu', ad: 'Büyü Ustalığı (2. seviye)', etiket: 'Ustalık', sayi: s => SEC_SV(s, 'wizard') >= 18 ? 1 : 0,
    blok: b => b.hazirlik === 'spellbook', aday: b => SEC_KITAPTAN(b, 2), ipucu: 'Hazırken en düşük seviyesinde yuva harcamadan, istediğin kadar yapabilirsin.' },
  { id: 'imza', tur: 'buyu', ad: 'Gözde Büyüler (3. seviye)', etiket: 'Gözde', sayi: s => SEC_SV(s, 'wizard') >= 20 ? 2 : 0,
    blok: b => b.hazirlik === 'spellbook', aday: b => SEC_KITAPTAN(b, 3), ipucu: 'Her zaman hazır, hazırlık sayısına girmez; her biri kısa/uzun dinlenmede bir kez yuvasız 3. seviyede yapılır.' },
  { id: 'sirlar', tur: 'buyu', ad: 'Büyülü Sırlar', etiket: 'Sırlar', sayilir: true, sayi: s => SEC_KADEME(SEC_SV(s, 'bard'), [[10, 2], [14, 4], [18, 6]]),
    blok: b => b.liste === 'B', aday: b => BUYULER.filter(x => x.seviye <= (b.maxSeviye || 0)).map(x => x.ad), ipucu: 'Herhangi bir sınıfın listesinden (cantrip dahil); ozan büyüsü sayılır ve Bilinen büyü sayınıza dahildir.' },
  { id: 'sirlarLore', tur: 'buyu', ad: 'Ek Büyülü Sırlar (Bilgi Okulu)', etiket: 'Sırlar', sayi: s => SEC_ALT(s, 'bard', 'lore') && SEC_SV(s, 'bard') >= 6 ? 2 : 0,
    blok: b => b.liste === 'B', aday: b => BUYULER.filter(x => x.seviye <= (b.maxSeviye || 0)).map(x => x.ad), ipucu: 'Herhangi bir sınıfın listesinden 2 büyü; Bilinen büyü sayınıza dahil değildir.' },
);
/* yuvasız ya da pakt yuvasıyla yapılan çağrı büyüleri */
const CAGRI_BUYU = { armor: 'Mage Armor', ascendant: 'Levitate', beast: 'Speak with Animals', bewitching: 'Compulsion', chains: 'Hold Monster', dreadful: 'Confusion', eldritchsight: 'Detect Magic', fiendish: 'False Life', mask: 'Disguise Self', master: 'Alter Self', minions: 'Conjure Elemental', mire: 'Slow', misty: 'Silent Image', otherworldly: 'Jump', sculptor: 'Polymorph', sign: 'Bestow Curse', thief: 'Bane', visions: 'Arcane Eye', whispers: 'Speak with Dead' };

/* ---- hüner seçenekleri: ch.hunerSecim[anahtar] */
const HUNER_SINIF_LISTE = [['B', 'Ozan', 'CHA'], ['C', 'Ruhban', 'WIS'], ['D', 'Druid', 'WIS'], ['S', 'Efsuncu (Sorcerer)', 'CHA'], ['K', 'Warlock', 'CHA'], ['W', 'Büyücü (Wizard)', 'INT']];
const ELEMENT_TURLERI = ['asit', 'soğuk', 'ateş', 'yıldırım', 'gök gürültüsü'];
const HUNER_SECIMLI = ['skilled', 'weapon master', 'elemental adept', 'magic initiate', 'ritual caster'];

/* ---- Vahşi Biçim: uygun hayvanlar (PHB: KD sınırı, yüzme 4., uçma 8. seviyeden önce yok) */
function vahsiSinir(s) { const b = bicimSiniri(s); if (!b || b.lv < 2) return null; return Object.assign({ L: b.lv, saat: Math.floor(b.lv / 2), eko: b.ay || b.k24 ? 'b' : 'e' }, b); }
function vahsiUygun(s) {
  const S = vahsiSinir(s); if (!S || typeof YARATIKLAR === 'undefined') return [];
  return YARATIKLAR.filter(y => / (canavar|hayvan)$/.test(y.tur) && kdSayi(y.kd) <= S.kd && (S.ucma || !/uçma/.test(y.hiz)) && (S.yuzme || !/yüzme/.test(y.hiz)))
    .sort((a, b) => kdSayi(b.kd) - kdSayi(a.kd) || a.ad.localeCompare(b.ad, 'tr'));
}
/* gelen hasar önce Arkana Kalkanı'na, sonra hayvan biçimine gider; kalan normal CP'den düşer */
function onHasarEmici(o, miktar) {
  let kalan = Math.max(0, +miktar || 0); const not = [];
  if (kalan && o.kalkan && o.kalkan.hp > 0) { const em = Math.min(o.kalkan.hp, kalan); o.kalkan.hp -= em; kalan -= em; not.push(`🛡 Arkana Kalkanı ${em} hasar emdi (${o.kalkan.hp}/${o.kalkan.max})`); }
  if (kalan && o.form) {
    const em = Math.min(o.form.hp, kalan); o.form.hp -= em; kalan -= em;
    if (o.form.k24) { if (em) not.push(`🐾 ${o.form.ad}: geçici CP ${em} hasar emdi (${o.form.hp}/${o.form.max})`); } // 5.5: biçim geçici CP bitince sona ermez
    else if (o.form.hp <= 0) { not.push(`🐾 ${o.form.ad} biçimi bozuldu${kalan ? `, ${kalan} hasar kendi CP'ne geçti` : ''}`); o.form = null; }
    else { not.push(`🐾 ${o.form.ad} ${em} hasar aldı (${o.form.hp}/${o.form.max} CP)`); kalan = 0; }
  }
  return { kalan, not: not.join(' · ') };
}

/* ======================= Seçilmemiş özellikler: karakter oluşturucuda "şunu seçmedin" listesi ======================= */
function eksikSecimler(ch, s) {
  const L = []; if (!ch || !s) return L;
  const say = a => (a || []).filter(Boolean).length;
  const eksik = (n, alinan, metin) => { const k = n - alinan; if (k > 0) L.push(metin(k)); };
  const irk = (typeof IRKLAR !== 'undefined' && IRKLAR[ch.irk]) || {}; const alt = s.alt || {}; const altS = s.altS || null;
  if (!String(ch.ad || '').trim()) L.push('Karakter adı yazılmadı.');
  // diller
  const dilSay = String(ch.diller || '').split(',').map(x => x.trim()).filter(Boolean).length;
  eksik(s.ekDilSayisi || 0, dilSay, k => `${k} ek dil seçmedin ("Ek diller" alanı).`);
  // beceriler
  const bec = (alan, n, ad) => eksik(n || 0, say((ch.beceri[alan] || []).slice(0, n || 0)), k => `${ad}: ${k} beceri seçmedin.`);
  if (s.ap && s.ap.ozel) bec('ozelArkaplan', 2, 'Arka plan becerileri');
  bec('sinif', s.sinifBeceriSayisi, 'Sınıf becerileri');
  bec('irk', s.irkBeceriSayisi, 'Irk becerileri');
  bec('yedek', s.yedekSayisi, 'Çakışan beceri yerine');
  if (s.ekAltBeceri) bec('ekAlt', s.ekAltBeceri.sayi, 'Alt sınıf becerileri');
  bec('bilgi', s.bilgiSayisi, 'Bilginin Kutsaması');
  bec('mc', s.mcBeceriSayisi, 'Çok sınıf becerisi');
  bec('uzmanlik', s.uzmanlikSayisi, 'Uzmanlık (Expertise)');
  if ((ch.yontem || 'pointbuy') === 'pointbuy') eksik(27, s.pointBuyHarcanan || 0, k => `Yetenek puanları: ${k} puan dağıtmadın.`);
  // yetenek puanı artışı
  const asiT = Object.values(ch.asi || {}).reduce((t, n) => t + (+n || 0), 0);
  eksik(s.asiButce || 0, asiT, k => `Yetenek Puanı Artışı: ${k} puan dağıtmadın (ya da onun yerine hüner seç).`);
  const sb = (alt.serbestBonus || irk.serbestBonus);
  if (sb && sb.adet) eksik(sb.adet, new Set((ch.serbestBonus || []).filter(Boolean)).size, k => `Irk: ${k} yetenek için +${sb.miktar || 1} seçmedin.`);
  if (alt.feat && !String(ch.irkHuner || '').trim()) L.push('Irk: başlangıç hünerini (feat) seçmedin.');
  if (s.ap && s.ap.yetenekler && !apBonusHesapla(ch, s.ap).tamam) L.push('Geçmiş: yetenek artışını (+2/+1) seçmedin.');
  if (s.ustalikSayi) eksik(s.ustalikSayi, s.ustalik.length, k => `Silah ustalığı: ${k} silah seçmedin.`);
  // ırk ve alt sınıf seçimleri
  if (irk.ejderSoyu && !ch.ejder) L.push('Ejder soyunu seçmedin.');
  if (alt.irkCantrip && !ch.irkCantrip) L.push('Irk cantrip\'ini seçmedin.');
  if (altS && altS.ejderAtasi && !ch.ejderAtasi) L.push('Ejder atasını seçmedin.');
  if (altS && altS.araziSecimi && !ch.arazi) L.push('Çember arazisini seçmedin.');
  if (altS && altS.druidCantrip && !ch.druidCantrip) L.push('Druid cantrip\'ini seçmedin.');
  // sınıf seçimleri
  if (s.stilListe && !(typeof SAVAS_STILLERI !== 'undefined' && SAVAS_STILLERI[ch.stil])) L.push('Savaş stilini seçmedin.');
  if (s.stil2 !== undefined && s.altVar && s.altVar('fighter', 'champion') && s.sinifSv && s.sinifSv('fighter') >= (s.k24 ? 7 : 10) && !ch.stil2) L.push(`Ek savaş stilini seçmedin (Şampiyon ${s.k24 ? 7 : 10}).`);
  if (s.manevraSayi && typeof MANEVRALAR !== 'undefined') eksik(s.manevraSayi, (ch.manevralar || []).filter(id => MANEVRALAR[id]).length, k => `Savaş manevraları: ${k} tane daha seçmedin.`);
  (s.secimGruplari || []).forEach(G => eksik(G.sayi, G.secili.length, k => `${G.ad}: ${G.sayi === 1 ? 'seçim yapmadın' : k + ' seçim eksik'}.`));
  Object.entries(s.buyuSecim || {}).forEach(([gid, B]) => { const g = secGrup(gid, s.k24) || {}; eksik(B.n, B.L.length, k => `${g.ad || gid}: ${k} büyü seçmedin.`); });
  // büyüler
  (s.tumBuyu || []).forEach(b => {
    const S = b.secimSay || {}; const on = b.sinifAd ? b.sinifAd + ' büyüleri' : 'Büyüler';
    eksik(b.cantripSayisi || 0, S.cantrip || 0, k => `${on}: ${k} cantrip seçmedin.`);
    if (b.bilinenSayisi != null) eksik(b.bilinenSayisi, S.bilinen || 0, k => `${on}: ${k} ${s.k24 ? 'hazırlanan' : 'bilinen'} büyü seçmedin.`);
    if (b.kitapSayisi) eksik(b.kitapSayisi, S.bilinen || 0, k => `${on}: büyü kitabına ${k} büyü daha ekleyebilirsin.`);
    if (b.hazirSayisi) eksik(b.hazirSayisi, S.hazir || 0, k => `${on}: ${k} büyü daha hazırlayabilirsin.`);
  });
  // hüner alt seçimleri
  const HS = ch.hunerSecim || {};
  (s.hunerler || []).forEach(h => {
    const H = HS[h.anahtar] || {}; const ad = h.h ? h.h.ad : h.metin;
    if (K24(ch) && HUNER_SECIM24[h.anahtar]) HUNER_SECIM24[h.anahtar].forEach(([a, n, et]) => eksik(n(s), say((H[a] || []).slice(0, n(s))), k => `${ad}: ${et} için ${k} seçim yapmadın.`));
    else if (h.anahtar === 'skilled') eksik(3, say(H.beceri), k => `${ad}: ${k} beceri seçmedin.`);
    else if (h.anahtar === 'weapon master') eksik(4, say(H.silah), k => `${ad}: ${k} silah seçmedin.`);
    else if (h.anahtar === 'elemental adept') { if (!H.tur) L.push(`${ad}: hasar türünü seçmedin.`); }
    else if (h.anahtar === 'magic initiate') { if (!H.liste) L.push(`${ad}: sınıf listesini seçmedin.`); else { eksik(2, say(H.cantrip), k => `${ad}: ${k} cantrip seçmedin.`); if (!H.buyu || (Array.isArray(H.buyu) && !say(H.buyu))) L.push(`${ad}: 1. seviye büyüyü seçmedin.`); } }
    else if (h.anahtar === 'ritual caster') { if (!H.liste) L.push(`${ad}: sınıf listesini seçmedin.`); else eksik(2, say(H.buyu), k => `${ad}: ${k} ritüel büyüsü seçmedin.`); }
  });
  return L;
}
