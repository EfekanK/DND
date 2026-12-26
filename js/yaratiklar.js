/* Yaratık istatistik blokları (D&D 5e 2014).
   'PHB' = Oyuncu El Kitabı Ek D'deki yaratıklar (familiar, binek, Wild Shape, Animate Dead vb.).
   'SRD' = sık kullanılan temel canavarlar. Oyun değerleri SRD 5.1'den (CC BY 4.0, Wizards of the Coast);
   özellik/eylem metinleri bu program için yazılmış kısa Türkçe özetlerdir. */
'use strict';

const KD_XP = { '0': 10, '1/8': 25, '1/4': 50, '1/2': 100, '1': 200, '2': 450, '3': 700, '4': 1100, '5': 1800, '6': 2300, '7': 2900, '8': 3900, '9': 5000, '10': 5900, '11': 7200, '12': 8400, '13': 10000, '14': 11500, '15': 13000 };

// Y(ad, en, kaynak, tür, zs, zsNot, hp, hpZar, hız, [GÜÇ,ÇEV,DAY,ZEK,BİL,KAR], kd, ek{beceri,kurtarma,direnc,bagisik,durumBagisik,zayif,duyu,dil,buyuler}, özellikler[[ad,metin]], eylemler[[ad,metin,atak,hasar]])
const YARATIKLAR = [];
function Y(ad, en, kaynak, tur, zs, zsNot, hp, hpZar, hiz, puan, kd, ek, ozellikler, eylemler) {
  YARATIKLAR.push(Object.assign({ ad, en, kaynak, tur, zs, zsNot, hp, hpZar, hiz, puan, kd, xp: KD_XP[kd] ?? 0, ozellikler, eylemler }, ek));
}
const KESKIN_KOKU = ['Keskin Koku Alma', 'Kokuya dayalı Bilgelik (Algı) kontrollerinde avantaj.'];
const KESKIN_ISITME_KOKU = ['Keskin İşitme ve Koku Alma', 'İşitme veya kokuya dayalı Bilgelik (Algı) kontrollerinde avantaj.'];
const SURU_TAKTIGI = ['Sürü Taktiği', 'Hedefin 5 ft yakınında etkisiz olmayan bir müttefiki varsa saldırı zarlarında avantaj.'];
const BUYU_DIRENCI = ['Büyü Direnci', 'Büyülere ve diğer büyülü etkilere karşı kurtarma zarlarında avantaj.'];
const ORUMCEK = [['Örümcek Tırmanışı', 'Tavan dahil zor yüzeylere yetenek kontrolü yapmadan tırmanır.'], ['Ağ Hissi', 'Bir ağa temas ederken o ağa dokunan her yaratığın yerini bilir.'], ['Ağda Yürüme', 'Ağlardan etkilenmeden hareket eder.']];

/* ---------------- PHB Ek D ---------------- */
Y('Yarasa', 'Bat', 'PHB', 'Minik hayvan', 12, '', 1, '1d4-1', '5 ft, uçma 30 ft', [2, 15, 8, 2, 12, 4], '0', { duyu: 'kör görüş 60 ft, pasif Algı 11' },
  [['Yankıyla Yön Bulma', 'Sağır kaldığında kör görüşünü kullanamaz.'], ['Keskin İşitme', 'İşitmeye dayalı Algı kontrollerinde avantaj.']],
  [['Isırık', 'Yakın dövüş, 5 ft, tek hedef.', 0, '1 delici']]);
Y('Kara Ayı', 'Black Bear', 'PHB', 'Orta hayvan', 11, 'doğal zırh', 19, '3d8+6', '40 ft, tırmanma 30 ft', [15, 10, 14, 2, 12, 7], '1/2', { beceri: 'Algı +3', duyu: 'pasif Algı 13' },
  [KESKIN_KOKU], [['Çoklu Saldırı', 'Bir ısırık ve bir pençe saldırısı yapar.'], ['Isırık', 'Yakın dövüş, 5 ft.', 3, '1d6+2 delici'], ['Pençeler', 'Yakın dövüş, 5 ft.', 3, '2d4+2 kesici']]);
Y('Yaban Domuzu', 'Boar', 'PHB', 'Orta hayvan', 11, 'doğal zırh', 11, '2d8+2', '40 ft', [13, 11, 12, 2, 9, 5], '1/4', { duyu: 'pasif Algı 9' },
  [['Hücum', 'Düz bir çizgide en az 20 ft koşup aynı turda dişle vurursa +1d6 kesici; hedef KZ 11 GÜÇ kurtarmasında başarısız olursa yere düşer.'], ['Yılmaz (kısa/uzun dinlenmede yenilenir)', '7 veya daha az hasar onu 0 CP\'ye indirecekse 1 CP\'de kalır.']],
  [['Diş', 'Yakın dövüş, 5 ft.', 3, '1d6+1 kesici']]);
Y('Boz Ayı', 'Brown Bear', 'PHB', 'Büyük hayvan', 11, 'doğal zırh', 34, '4d10+12', '40 ft, tırmanma 30 ft', [19, 10, 16, 2, 13, 7], '1', { beceri: 'Algı +3', duyu: 'pasif Algı 13' },
  [KESKIN_KOKU], [['Çoklu Saldırı', 'Bir ısırık ve bir pençe saldırısı yapar.'], ['Isırık', 'Yakın dövüş, 5 ft.', 6, '1d8+4 delici'], ['Pençeler', 'Yakın dövüş, 5 ft.', 6, '2d6+4 kesici']]);
Y('Kedi', 'Cat', 'PHB', 'Minik hayvan', 12, '', 2, '1d4', '40 ft, tırmanma 30 ft', [3, 15, 10, 3, 12, 7], '0', { beceri: 'Algı +3, Gizlilik +4', duyu: 'pasif Algı 13' },
  [KESKIN_KOKU], [['Pençeler', 'Yakın dövüş, 5 ft.', 0, '1 kesici']]);
Y('Boğucu Yılan', 'Constrictor Snake', 'PHB', 'Büyük hayvan', 12, '', 13, '2d10+2', '30 ft, yüzme 30 ft', [15, 14, 12, 1, 10, 3], '1/4', { duyu: 'kör görüş 10 ft, pasif Algı 10' },
  [], [['Isırık', 'Yakın dövüş, 5 ft.', 4, '1d6+2 delici'], ['Sarılma', 'Yakın dövüş, 5 ft. Hedef yakalanır (kaçış KZ 14) ve yakalama sürdükçe kısıtlanır; yılan başka hedefi saramaz.', 4, '1d8+2 ezici', { d: ['Yakalanmış', 'Kısıtlanmış'] }]]);
Y('Timsah', 'Crocodile', 'PHB', 'Büyük hayvan', 12, 'doğal zırh', 19, '3d10+3', '20 ft, yüzme 30 ft', [15, 10, 13, 2, 10, 5], '1/2', { beceri: 'Gizlilik +2', duyu: 'pasif Algı 10' },
  [['Nefes Tutma', '15 dakika nefesini tutabilir.']], [['Isırık', 'Yakın dövüş, 5 ft. Orta veya daha küçük hedef yakalanır (kaçış KZ 12) ve kısıtlanır; timsah başka hedefi ısıramaz.', 4, '1d10+2 delici', { d: ['Yakalanmış', 'Kısıtlanmış'], b: 2 }]]);
Y('Dev Kurt', 'Dire Wolf', 'PHB', 'Büyük hayvan', 14, 'doğal zırh', 37, '5d10+10', '50 ft', [17, 15, 15, 3, 12, 7], '1', { beceri: 'Algı +3, Gizlilik +4', duyu: 'pasif Algı 13' },
  [KESKIN_ISITME_KOKU, SURU_TAKTIGI], [['Isırık', 'Yakın dövüş, 5 ft. Hedef KZ 13 GÜÇ kurtarmasında başarısız olursa yere düşer.', 5, '2d6+3 delici']]);
Y('Yük Atı', 'Draft Horse', 'PHB', 'Büyük hayvan', 10, '', 19, '3d10+3', '40 ft', [18, 10, 12, 2, 11, 7], '1/4', { duyu: 'pasif Algı 10' },
  [], [['Toynaklar', 'Yakın dövüş, 5 ft.', 6, '2d4+4 ezici']]);
Y('Geyik', 'Elk', 'PHB', 'Büyük hayvan', 10, '', 13, '2d10+2', '50 ft', [16, 10, 12, 2, 10, 6], '1/4', { duyu: 'pasif Algı 10' },
  [['Hücum', 'Düz çizgide en az 20 ft koşup aynı turda toslarsa +2d6 hasar; hedef KZ 13 GÜÇ kurtarmasında başarısızsa yere düşer.']],
  [['Toslama', 'Yakın dövüş, 5 ft.', 5, '1d6+3 ezici'], ['Toynaklar', 'Yalnızca yerdeki hedefe, yakın dövüş, 5 ft.', 5, '2d4+3 ezici']]);
Y('Kurbağa', 'Frog', 'PHB', 'Minik hayvan', 11, '', 1, '1d4-1', '20 ft, yüzme 20 ft', [1, 13, 8, 1, 8, 3], '0', { xp: 0, beceri: 'Algı +1, Gizlilik +3', duyu: 'karanlık görüş 30 ft, pasif Algı 11' },
  [['Amfibi', 'Hem havada hem suda nefes alabilir.'], ['Durduğu Yerden Atlama', 'Koşmadan 10 ft uzun, 5 ft yüksek atlayabilir.']], []);
Y('Dev Porsuk', 'Giant Badger', 'PHB', 'Orta hayvan', 10, '', 13, '2d8+4', '30 ft, kazma 10 ft', [13, 10, 15, 2, 12, 5], '1/4', { duyu: 'karanlık görüş 30 ft, pasif Algı 11' },
  [KESKIN_KOKU], [['Çoklu Saldırı', 'Bir ısırık ve bir pençe saldırısı yapar.'], ['Isırık', 'Yakın dövüş, 5 ft.', 3, '1d6+1 delici'], ['Pençeler', 'Yakın dövüş, 5 ft.', 3, '2d4+1 kesici']]);
Y('Dev Kırkayak', 'Giant Centipede', 'PHB', 'Küçük hayvan', 13, 'doğal zırh', 4, '1d6+1', '30 ft, tırmanma 30 ft', [5, 14, 12, 1, 7, 3], '1/4', { duyu: 'kör görüş 30 ft, pasif Algı 8' },
  [], [['Isırık', 'Yakın dövüş, 5 ft. Hedef KZ 11 DAY kurtarmasında başarısızsa 3d6 zehir hasarı alır; bu hasar onu 0 CP\'ye indirirse dengede kalır ama 1 saat zehirli ve felçli olur.', 4, '1d4+2 delici']]);
Y('Dev Zehirli Yılan', 'Giant Poisonous Snake', 'PHB', 'Orta hayvan', 14, '', 11, '2d8+2', '30 ft, yüzme 30 ft', [10, 18, 13, 2, 10, 3], '1/4', { beceri: 'Algı +2', duyu: 'kör görüş 10 ft, pasif Algı 12' },
  [], [['Isırık', 'Yakın dövüş, 10 ft. Hedef KZ 11 DAY kurtarması yapar: başarısızsa 3d6 zehir, başarılıysa yarısı.', 6, '1d4+4 delici']]);
Y('Dev Örümcek', 'Giant Spider', 'PHB', 'Büyük hayvan', 14, 'doğal zırh', 26, '4d10+4', '30 ft, tırmanma 30 ft', [14, 16, 12, 2, 11, 4], '1', { beceri: 'Gizlilik +7', duyu: 'kör görüş 10 ft, karanlık görüş 60 ft, pasif Algı 10' },
  ORUMCEK, [['Isırık', 'Yakın dövüş, 5 ft. Hedef KZ 11 DAY kurtarması yapar: başarısızsa 2d8 zehir, başarılıysa yarısı. 0 CP\'ye inen hedef dengede kalır ama 1 saat felçli olur.', 5, '1d8+3 delici'],
    ['Ağ (5–6 ile yenilenir)', 'Menzilli, 30/60 ft. İsabet eden kısıtlanır; KZ 12 GÜÇ kontrolüyle kurtulur. Ağın ZS 10, 5 CP\'si vardır; ateşe karşı zayıftır.', 5, null, { d: ['Kısıtlanmış'] }]]);
Y('Şahin', 'Hawk', 'PHB', 'Minik hayvan', 13, '', 1, '1d4-1', '10 ft, uçma 60 ft', [5, 16, 8, 2, 14, 6], '0', { beceri: 'Algı +4', duyu: 'pasif Algı 14' },
  [['Keskin Görüş', 'Görmeye dayalı Algı kontrollerinde avantaj.']], [['Pençeler', 'Yakın dövüş, 5 ft.', 5, '1 kesici']]);
Y('Aslan', 'Lion', 'PHB', 'Büyük hayvan', 12, '', 26, '4d10+4', '50 ft', [17, 15, 13, 3, 12, 8], '1', { beceri: 'Algı +3, Gizlilik +6', duyu: 'pasif Algı 13' },
  [KESKIN_KOKU, SURU_TAKTIGI, ['Üstüne Atlama', 'Düz çizgide 20 ft koşup aynı turda pençeyle vurursa hedef KZ 13 GÜÇ kurtarması yapar; başarısızsa yere düşer ve aslan bonus eylemle ısırabilir.'], ['Koşarak Sıçrama', '10 ft koşarak 25 ft uzun atlayabilir.']],
  [['Isırık', 'Yakın dövüş, 5 ft.', 5, '1d8+3 delici'], ['Pençe', 'Yakın dövüş, 5 ft.', 5, '1d6+3 kesici']]);
Y('Mastif', 'Mastiff', 'PHB', 'Orta hayvan', 12, '', 5, '1d8+1', '40 ft', [13, 14, 12, 3, 12, 7], '1/8', { beceri: 'Algı +3', duyu: 'pasif Algı 13' },
  [KESKIN_ISITME_KOKU], [['Isırık', 'Yakın dövüş, 5 ft. Hedef KZ 11 GÜÇ kurtarmasında başarısızsa yere düşer.', 3, '1d6+1 delici']]);
Y('Katır', 'Mule', 'PHB', 'Orta hayvan', 10, '', 11, '2d8+2', '40 ft', [14, 10, 13, 2, 10, 5], '1/8', { duyu: 'pasif Algı 10' },
  [['Yük Hayvanı', 'Taşıma kapasitesi açısından Büyük hayvan sayılır.'], ['Sağlam Basış', 'Yere düşmeye karşı GÜÇ ve ÇEV kurtarmalarında avantaj.']],
  [['Toynaklar', 'Yakın dövüş, 5 ft.', 2, '1d4+2 ezici']]);
Y('Baykuş', 'Owl', 'PHB', 'Minik hayvan', 11, '', 1, '1d4-1', '5 ft, uçma 60 ft', [3, 13, 8, 2, 12, 7], '0', { beceri: 'Algı +3, Gizlilik +3', duyu: 'karanlık görüş 120 ft, pasif Algı 13' },
  [['Uçarak Geçiş', 'Bir düşmanın erişiminden uçarak çıkarken fırsat saldırısı almaz.'], ['Keskin İşitme ve Görüş', 'İşitme veya görmeye dayalı Algı kontrollerinde avantaj.']],
  [['Pençeler', 'Yakın dövüş, 5 ft.', 3, '1 kesici']]);
Y('Panter', 'Panther', 'PHB', 'Orta hayvan', 12, '', 13, '3d8', '50 ft, tırmanma 40 ft', [14, 15, 10, 3, 14, 7], '1/4', { beceri: 'Algı +4, Gizlilik +6', duyu: 'pasif Algı 14' },
  [KESKIN_KOKU, ['Üstüne Atlama', 'Düz çizgide 20 ft koşup aynı turda pençeyle vurursa hedef KZ 12 GÜÇ kurtarması yapar; başarısızsa yere düşer ve panter bonus eylemle ısırabilir.']],
  [['Isırık', 'Yakın dövüş, 5 ft.', 4, '1d6+2 delici'], ['Pençe', 'Yakın dövüş, 5 ft.', 4, '1d4+2 kesici']]);
Y('Zehirli Yılan', 'Poisonous Snake', 'PHB', 'Minik hayvan', 13, '', 2, '1d4', '30 ft, yüzme 30 ft', [2, 16, 11, 1, 10, 3], '1/8', { duyu: 'kör görüş 10 ft, pasif Algı 10' },
  [], [['Isırık', 'Yakın dövüş, 5 ft. Hedef KZ 10 DAY kurtarması yapar: başarısızsa 2d4 zehir, başarılıysa yarısı.', 5, '1 delici']]);
Y('Midilli', 'Pony', 'PHB', 'Orta hayvan', 10, '', 11, '2d8+2', '40 ft', [15, 10, 13, 2, 11, 7], '1/8', { duyu: 'pasif Algı 10' },
  [], [['Toynaklar', 'Yakın dövüş, 5 ft.', 4, '2d4+2 ezici']]);
Y('Sıçan', 'Rat', 'PHB', 'Minik hayvan', 10, '', 1, '1d4-1', '20 ft', [2, 11, 9, 2, 10, 4], '0', { duyu: 'karanlık görüş 30 ft, pasif Algı 10' },
  [KESKIN_KOKU], [['Isırık', 'Yakın dövüş, 5 ft.', 0, '1 delici']]);
Y('Kuzgun', 'Raven', 'PHB', 'Minik hayvan', 12, '', 1, '1d4-1', '10 ft, uçma 50 ft', [2, 14, 8, 2, 12, 6], '0', { beceri: 'Algı +3', duyu: 'pasif Algı 13' },
  [['Taklit', 'Duyduğu basit sesleri (fısıltı, bebek ağlaması, hayvan sesi) taklit eder; fark etmek KZ 10 Sezgi kontrolü ister.']],
  [['Gaga', 'Yakın dövüş, 5 ft.', 4, '1 delici']]);
Y('Binek Atı', 'Riding Horse', 'PHB', 'Büyük hayvan', 10, '', 13, '2d10+2', '60 ft', [16, 10, 12, 2, 11, 7], '1/4', { duyu: 'pasif Algı 10' },
  [], [['Toynaklar', 'Yakın dövüş, 5 ft.', 2, '2d4+3 ezici']]);
Y('Örümcek', 'Spider', 'PHB', 'Minik hayvan', 12, '', 1, '1d4-1', '20 ft, tırmanma 20 ft', [2, 14, 8, 1, 10, 2], '0', { beceri: 'Gizlilik +4', duyu: 'karanlık görüş 30 ft, pasif Algı 10' },
  ORUMCEK, [['Isırık', 'Yakın dövüş, 5 ft. Hedef KZ 9 DAY kurtarmasında başarısızsa 1d4 zehir hasarı alır.', 4, '1 delici']]);
Y('Kaplan', 'Tiger', 'PHB', 'Büyük hayvan', 12, '', 37, '5d10+10', '40 ft', [17, 15, 14, 3, 12, 8], '1', { beceri: 'Algı +3, Gizlilik +6', duyu: 'karanlık görüş 60 ft, pasif Algı 13' },
  [KESKIN_KOKU, ['Üstüne Atlama', 'Düz çizgide 20 ft koşup aynı turda pençeyle vurursa hedef KZ 13 GÜÇ kurtarması yapar; başarısızsa yere düşer ve kaplan bonus eylemle ısırabilir.']],
  [['Isırık', 'Yakın dövüş, 5 ft.', 5, '1d10+3 delici'], ['Pençe', 'Yakın dövüş, 5 ft.', 5, '1d8+3 kesici']]);
Y('Savaş Atı', 'Warhorse', 'PHB', 'Büyük hayvan', 11, '', 19, '3d10+3', '60 ft', [18, 12, 13, 2, 12, 7], '1/2', { duyu: 'pasif Algı 11' },
  [['Ezici Hücum', 'Düz çizgide 20 ft koşup aynı turda toynakla vurursa hedef KZ 14 GÜÇ kurtarması yapar; başarısızsa yere düşer ve at bonus eylemle bir kez daha toynak saldırısı yapabilir.']],
  [['Toynaklar', 'Yakın dövüş, 5 ft.', 6, '2d6+4 ezici']]);
Y('Kurt', 'Wolf', 'PHB', 'Orta hayvan', 13, 'doğal zırh', 11, '2d8+2', '40 ft', [12, 15, 12, 3, 12, 6], '1/4', { beceri: 'Algı +3, Gizlilik +4', duyu: 'pasif Algı 13' },
  [KESKIN_ISITME_KOKU, SURU_TAKTIGI], [['Isırık', 'Yakın dövüş, 5 ft. Hedef KZ 11 GÜÇ kurtarmasında başarısızsa yere düşer.', 4, '2d4+2 delici']]);
Y('İmp', 'Imp', 'PHB', 'Minik iblis (şeytan, şekil değiştiren)', 13, '', 10, '3d4+3', '20 ft, uçma 40 ft', [6, 17, 13, 11, 12, 14], '1',
  { beceri: 'Aldatma +4, Sezgi +3, İkna +4, Gizlilik +5', direnc: 'soğuk; gümüş olmayan büyüsüz silahlardan ezici/delici/kesici', bagisik: 'ateş, zehir', durumBagisik: 'zehirlenmiş', duyu: 'karanlık görüş 120 ft, pasif Algı 11', dil: 'Cehennem dili, Ortak' },
  [['Şekil Değiştirme', 'Eylemle sıçan, kuzgun veya örümcek biçimine ya da asıl biçimine geçer; istatistikleri (hız hariç) aynı kalır.'], ['Şeytan Görüşü', 'Büyülü karanlık görüşünü engellemez.'], BUYU_DIRENCI],
  [['İğne (hayvan biçiminde ısırık)', 'Yakın dövüş, 5 ft. Hedef KZ 11 DAY kurtarması yapar: başarısızsa 3d6 zehir, başarılıysa yarısı.', 5, '1d4+3 delici'], ['Görünmezlik', 'Eylemle, konsantrasyonla görünmez olur; saldırınca veya konsantrasyon bitince görünür olur.']]);
Y('Yalancı Ejder', 'Pseudodragon', 'PHB', 'Minik ejder', 13, 'doğal zırh', 7, '2d4+2', '15 ft, uçma 60 ft', [6, 15, 13, 10, 12, 10], '1/4',
  { beceri: 'Algı +3, Gizlilik +4', duyu: 'kör görüş 10 ft, karanlık görüş 60 ft, pasif Algı 13', dil: 'Ortak ve Ejder dilini anlar, konuşamaz' },
  [['Keskin Duyular', 'Görme, işitme veya kokuya dayalı Algı kontrollerinde avantaj.'], BUYU_DIRENCI, ['Sınırlı Telepati', '100 ft içindeki dil bilen bir yaratığa basit duygu ve görüntüler aktarabilir.']],
  [['Isırık', 'Yakın dövüş, 5 ft.', 4, '1d4+2 delici'], ['İğne', 'Yakın dövüş, 5 ft. Hedef KZ 11 DAY kurtarmasında başarısızsa 1 saat zehirlenir; 5 veya daha fazla farkla başarısızsa o süre boyunca bilinçsiz kalır (hasar alırsa ya da biri eylemle uyandırırsa uyanır).', 4, '1d4+2 delici']]);
Y('Kuazit', 'Quasit', 'PHB', 'Minik iblis (demon, şekil değiştiren)', 13, '', 7, '3d4', '40 ft', [5, 17, 10, 7, 10, 10], '1',
  { beceri: 'Gizlilik +5', direnc: 'soğuk, ateş, şimşek; büyüsüz silahlardan ezici/delici/kesici', bagisik: 'zehir', durumBagisik: 'zehirlenmiş', duyu: 'karanlık görüş 120 ft, pasif Algı 10', dil: 'Abis dili, Ortak' },
  [['Şekil Değiştirme', 'Eylemle yarasa, kırkayak veya kurbağa biçimine ya da asıl biçimine geçer.'], BUYU_DIRENCI],
  [['Pençeler (hayvan biçiminde ısırık)', 'Yakın dövüş, 5 ft. Hedef KZ 10 DAY kurtarmasında başarısızsa 2d4 zehir hasarı alır ve 1 dakika zehirlenir (her turun sonunda tekrar dener).', 4, '1d4+3 delici'],
    ['Korkutma (günde 1)', '20 ft içindeki bir yaratık KZ 10 BİL kurtarmasında başarısızsa 1 dakika korkar; kuazit görüşündeyken dezavantajla her tur tekrar dener.'], ['Görünmezlik', 'Eylemle, konsantrasyonla görünmez olur; saldırınca bozulur.']]);
Y('Peri (Sprite)', 'Sprite', 'PHB', 'Minik peri', 15, 'deri zırh', 2, '1d4', '10 ft, uçma 40 ft', [3, 18, 10, 14, 13, 11], '1/4',
  { beceri: 'Algı +3, Gizlilik +8', duyu: 'pasif Algı 13', dil: 'Ortak, Elf dili, Sylvan' }, [],
  [['Uzun kılıç', 'Yakın dövüş, 5 ft.', 2, '1 kesici'], ['Kısa yay', 'Menzilli, 40/160 ft. Hedef KZ 10 DAY kurtarmasında başarısızsa 1 dakika zehirlenir; 5+ farkla başarısızsa o süre bilinçsiz kalır.', 6, '1 delici'],
    ['Kalp Görüşü', 'Dokunduğu yaratığın duygusal durumunu ve hizalanımını öğrenir (hedef KZ 10 KAR kurtarmasıyla engelleyebilir).'], ['Görünmezlik', 'Eylemle, konsantrasyonla görünmez olur; saldırınca veya büyü yapınca bozulur.']]);
Y('İskelet', 'Skeleton', 'PHB', 'Orta ölümsüz', 13, 'zırh parçaları', 13, '2d8+4', '30 ft', [10, 14, 15, 6, 8, 5], '1/4',
  { zayif: 'ezici', bagisik: 'zehir', durumBagisik: 'yorgunluk, zehirlenmiş', duyu: 'karanlık görüş 60 ft, pasif Algı 9', dil: 'yaşarken bildiği dilleri anlar, konuşamaz' }, [],
  [['Kısa kılıç', 'Yakın dövüş, 5 ft.', 4, '1d6+2 delici'], ['Kısa yay', 'Menzilli, 80/320 ft.', 4, '1d6+2 delici']]);
Y('Zombi', 'Zombie', 'PHB', 'Orta ölümsüz', 8, '', 22, '3d8+9', '20 ft', [13, 6, 16, 3, 6, 5], '1/4',
  { kurtarma: 'BİL +0', bagisik: 'zehir', durumBagisik: 'zehirlenmiş', duyu: 'karanlık görüş 60 ft, pasif Algı 8', dil: 'yaşarken bildiği dilleri anlar, konuşamaz' },
  [['Ölümsüz Dayanıklılığı', 'Hasar onu 0 CP\'ye indirirse KZ 5+alınan hasar DAY kurtarması yapar; başarılıysa 1 CP\'de kalır. Işıyan hasar ve kritik vuruşlarda işlemez.']],
  [['Yumruk', 'Yakın dövüş, 5 ft.', 3, '1d6+1 ezici']]);

/* ---------------- Temel canavarlar (SRD) ---------------- */
Y('Köylü', 'Commoner', 'SRD', 'Orta insansı', 10, '', 4, '1d8', '30 ft', [10, 10, 10, 10, 10, 10], '0', { duyu: 'pasif Algı 10', dil: 'bir dil (genelde Ortak)' },
  [], [['Sopa', 'Yakın dövüş, 5 ft.', 2, '1d4 ezici']]);
Y('Haydut', 'Bandit', 'SRD', 'Orta insansı', 12, 'deri zırh', 11, '2d8+2', '30 ft', [11, 12, 12, 10, 10, 10], '1/8', { duyu: 'pasif Algı 10', dil: 'bir dil (genelde Ortak)' },
  [], [['Pala', 'Yakın dövüş, 5 ft.', 3, '1d6+1 kesici'], ['Hafif arbalet', 'Menzilli, 80/320 ft.', 3, '1d8+1 delici']]);
Y('Muhafız', 'Guard', 'SRD', 'Orta insansı', 16, 'zincir gömlek, kalkan', 11, '2d8+2', '30 ft', [13, 12, 12, 10, 11, 10], '1/8', { beceri: 'Algı +2', duyu: 'pasif Algı 12', dil: 'bir dil (genelde Ortak)' },
  [], [['Mızrak', 'Yakın dövüş 5 ft veya fırlatma 20/60 ft. İki elle 1d8+1.', 3, '1d6+1 delici']]);
Y('Tarikatçı', 'Cultist', 'SRD', 'Orta insansı', 12, 'deri zırh', 9, '2d8', '30 ft', [11, 12, 10, 10, 11, 10], '1/8', { beceri: 'Aldatma +2, Din +2', duyu: 'pasif Algı 10', dil: 'bir dil (genelde Ortak)' },
  [['Karanlık Bağlılık', 'Büyülenme ve korkuya karşı kurtarmalarda avantaj.']], [['Pala', 'Yakın dövüş, 5 ft.', 3, '1d6+1 kesici']]);
Y('Rahip Yamağı', 'Acolyte', 'SRD', 'Orta insansı', 10, '', 9, '2d8', '30 ft', [10, 10, 10, 10, 14, 11], '1/4',
  { beceri: 'Tıp +4, Din +2', duyu: 'pasif Algı 12', dil: 'bir dil (genelde Ortak)', buyuler: ['Light', 'Sacred Flame', 'Thaumaturgy', 'Bless', 'Cure Wounds', 'Sanctuary'] },
  [['Büyü Kullanımı', '1. seviye büyü yapan; yetenek BİL (KZ 12, saldırı +4). Cantrip: Light, Sacred Flame, Thaumaturgy. 1. seviye (3 yuva): Bless, Cure Wounds, Sanctuary.']],
  [['Sopa', 'Yakın dövüş, 5 ft.', 2, '1d4 ezici']]);
Y('Kabadayı', 'Thug', 'SRD', 'Orta insansı', 11, 'deri zırh', 32, '5d8+10', '30 ft', [15, 11, 14, 10, 10, 11], '1/2', { beceri: 'Gözdağı +2', duyu: 'pasif Algı 10', dil: 'bir dil (genelde Ortak)' },
  [SURU_TAKTIGI], [['Çoklu Saldırı', 'İki yakın dövüş saldırısı yapar.'], ['Gürz', 'Yakın dövüş, 5 ft.', 4, '1d6+2 ezici'], ['Ağır arbalet', 'Menzilli, 100/400 ft.', 2, '1d10 delici']]);
Y('Gazi Asker', 'Veteran', 'SRD', 'Orta insansı', 17, 'parçalı zırh', 58, '9d8+18', '30 ft', [16, 13, 14, 10, 11, 10], '3', { beceri: 'Atletizm +5, Algı +2', duyu: 'pasif Algı 12', dil: 'bir dil (genelde Ortak)' },
  [], [['Çoklu Saldırı', 'İki uzun kılıç saldırısı; kısa kılıcı çekiliyse ek olarak bir kısa kılıç saldırısı.'], ['Uzun kılıç', 'Yakın dövüş, 5 ft. İki elle 1d10+3.', 5, '1d8+3 kesici'], ['Kısa kılıç', 'Yakın dövüş, 5 ft.', 5, '1d6+3 delici'], ['Ağır arbalet', 'Menzilli, 100/400 ft.', 3, '1d10+1 delici']]);
Y('Haydut Reisi', 'Bandit Captain', 'SRD', 'Orta insansı', 15, 'çivili deri', 65, '10d8+20', '30 ft', [15, 16, 14, 14, 11, 14], '2',
  { kurtarma: 'GÜÇ +4, ÇEV +5, BİL +2', beceri: 'Atletizm +4, Aldatma +4', duyu: 'pasif Algı 10', dil: 'iki dil' },
  [], [['Çoklu Saldırı', 'Üç yakın dövüş saldırısı: iki pala, bir hançer. Ya da iki menzilli hançer saldırısı.'], ['Pala', 'Yakın dövüş, 5 ft.', 5, '1d6+3 kesici'], ['Hançer', 'Yakın dövüş 5 ft veya fırlatma 20/60 ft.', 5, '1d4+3 delici'],
    ['Savuşturma (tepki)', 'Görebildiği bir yakın dövüş saldırısına karşı ZS\'ine +2 ekler (silah tutuyor olmalı).']]);
Y('Goblin', 'Goblin', 'SRD', 'Küçük insansı (goblinoid)', 15, 'deri zırh, kalkan', 7, '2d6', '30 ft', [8, 14, 10, 10, 8, 8], '1/4', { beceri: 'Gizlilik +6', duyu: 'karanlık görüş 60 ft, pasif Algı 9', dil: 'Ortak, Goblin dili' },
  [['Çevik Kaçış', 'Her turunda bonus eylemle Geri Çekilme veya Saklanma yapabilir.']], [['Pala', 'Yakın dövüş, 5 ft.', 4, '1d6+2 kesici'], ['Kısa yay', 'Menzilli, 80/320 ft.', 4, '1d6+2 delici']]);
Y('Kobold', 'Kobold', 'SRD', 'Küçük insansı', 12, '', 5, '2d6-2', '30 ft', [7, 15, 9, 8, 7, 8], '1/8', { duyu: 'karanlık görüş 60 ft, pasif Algı 8', dil: 'Ortak, Ejder dili' },
  [['Güneş Işığı Hassasiyeti', 'Güneş ışığında saldırılarda ve görmeye dayalı Algı kontrollerinde dezavantaj.'], SURU_TAKTIGI],
  [['Hançer', 'Yakın dövüş, 5 ft.', 4, '1d4+2 delici'], ['Sapan', 'Menzilli, 30/120 ft.', 4, '1d4+2 ezici']]);
Y('Ork', 'Orc', 'SRD', 'Orta insansı (ork)', 13, 'post zırh', 15, '2d8+6', '30 ft', [16, 12, 16, 7, 11, 10], '1/2', { beceri: 'Gözdağı +2', duyu: 'karanlık görüş 60 ft, pasif Algı 10', dil: 'Ortak, Ork dili' },
  [['Saldırgan', 'Bonus eylemle hızı kadar, görebildiği bir düşmana doğru hareket edebilir.']], [['Büyük balta', 'Yakın dövüş, 5 ft.', 5, '1d12+3 kesici'], ['Cirit', 'Yakın dövüş 5 ft veya fırlatma 30/120 ft.', 5, '1d6+3 delici']]);
Y('Hobgoblin', 'Hobgoblin', 'SRD', 'Orta insansı (goblinoid)', 18, 'zincir zırh, kalkan', 11, '2d8+2', '30 ft', [13, 12, 12, 10, 10, 9], '1/2', { duyu: 'karanlık görüş 60 ft, pasif Algı 10', dil: 'Ortak, Goblin dili' },
  [['Savaş Üstünlüğü', 'Turda bir kez, hedefin 5 ft yakınında etkisiz olmayan bir müttefiki varsa silah saldırısına +2d6 hasar ekler.']],
  [['Uzun kılıç', 'Yakın dövüş, 5 ft. İki elle 1d10+1.', 3, '1d8+1 kesici'], ['Uzun yay', 'Menzilli, 150/600 ft.', 3, '1d8+1 delici']]);
Y('Gnoll', 'Gnoll', 'SRD', 'Orta insansı (gnoll)', 15, 'post zırh, kalkan', 22, '5d8', '30 ft', [14, 12, 11, 6, 10, 7], '1/2', { duyu: 'karanlık görüş 60 ft, pasif Algı 10', dil: 'Gnoll dili' },
  [['Kudurma', 'Turunda bir yaratığı yakın dövüşle 0 CP\'ye indirirse bonus eylemle hızının yarısı kadar ilerleyip ısırabilir.']],
  [['Isırık', 'Yakın dövüş, 5 ft.', 4, '1d4+2 delici'], ['Mızrak', 'Yakın dövüş 5 ft veya fırlatma 20/60 ft. İki elle 1d8+2.', 4, '1d6+2 delici'], ['Uzun yay', 'Menzilli, 150/600 ft.', 3, '1d8+1 delici']]);
Y('Bugbear', 'Bugbear', 'SRD', 'Orta insansı (goblinoid)', 16, 'post zırh, kalkan', 27, '5d8+5', '30 ft', [15, 14, 13, 8, 11, 9], '1', { beceri: 'Gizlilik +6, Hayatta Kalma +2', duyu: 'karanlık görüş 60 ft, pasif Algı 10', dil: 'Ortak, Goblin dili' },
  [['Vahşi', 'Yakın dövüş silahı isabet ettiğinde bir hasar zarı fazla atar (aşağıdaki hasarlara dahil).'], ['Sürpriz Saldırı', 'Savaşın ilk turunda gafil avlanmış bir yaratığa isabet ederse +2d6 hasar.']],
  [['Topuz', 'Yakın dövüş, 5 ft.', 4, '2d8+2 delici'], ['Cirit', 'Yakın dövüş 5 ft (2d6+2) veya fırlatma 30/120 ft (1d6+2).', 4, '2d6+2 delici']]);
Y('Dev Sıçan', 'Giant Rat', 'SRD', 'Küçük hayvan', 12, '', 7, '2d6', '30 ft', [7, 15, 11, 2, 10, 4], '1/8', { duyu: 'karanlık görüş 60 ft, pasif Algı 10' },
  [KESKIN_KOKU, SURU_TAKTIGI], [['Isırık', 'Yakın dövüş, 5 ft.', 4, '1d4+2 delici']]);
Y('Gulyabani', 'Ghoul', 'SRD', 'Orta ölümsüz', 12, '', 22, '5d8', '30 ft', [13, 15, 10, 7, 10, 6], '1',
  { bagisik: 'zehir', durumBagisik: 'büyülenmiş, yorgunluk, zehirlenmiş', duyu: 'karanlık görüş 60 ft, pasif Algı 10', dil: 'Ortak' }, [],
  [['Çoklu Saldırı', 'Bir ısırık ve bir pençe saldırısı yapar.'], ['Isırık', 'Yakın dövüş, 5 ft.', 2, '2d6+2 delici'],
    ['Pençeler', 'Yakın dövüş, 5 ft. Elf veya ölümsüz olmayan hedef KZ 10 DAY kurtarmasında başarısızsa 1 dakika felç olur (her turun sonunda tekrar dener).', 4, '2d4+2 kesici']]);
Y('Ogre', 'Ogre', 'SRD', 'Büyük dev', 11, 'post zırh', 59, '7d10+21', '40 ft', [19, 8, 16, 5, 7, 7], '2', { duyu: 'karanlık görüş 60 ft, pasif Algı 8', dil: 'Ortak, Dev dili' },
  [], [['Büyük sopa', 'Yakın dövüş, 5 ft.', 6, '2d8+4 ezici'], ['Cirit', 'Yakın dövüş 5 ft veya fırlatma 30/120 ft.', 6, '2d6+4 delici']]);
Y('Baykuşayı', 'Owlbear', 'SRD', 'Büyük ucube', 13, 'doğal zırh', 59, '7d10+21', '40 ft', [20, 12, 17, 3, 12, 7], '3', { beceri: 'Algı +3', duyu: 'karanlık görüş 60 ft, pasif Algı 13' },
  [['Keskin Görüş ve Koku Alma', 'Görme veya kokuya dayalı Algı kontrollerinde avantaj.']],
  [['Çoklu Saldırı', 'Bir gaga ve bir pençe saldırısı yapar.'], ['Gaga', 'Yakın dövüş, 5 ft.', 7, '1d10+5 delici'], ['Pençeler', 'Yakın dövüş, 5 ft.', 7, '2d8+5 kesici']]);

/* ---------------- Güçlü canavarlar (SRD, zorluk 1/2–15) ---------------- */
const DIRENC_BUYUSUZ = 'büyüsüz silahlardan ezici/delici/kesici';
const EFSANEVI = (n = 3) => ['Efsanevi Direnç (günde ' + n + ')', 'Bir kurtarma zarında başarısız olursa başarılı saymayı seçebilir.'];
const EFSANEVI_EYLEM = t => ['Efsanevi Eylemler (3/tur)', t];
Y('Gölge', 'Shadow', 'SRD', 'Orta ölümsüz', 12, '', 16, '3d8+3', '40 ft', [6, 14, 13, 6, 10, 8], '1/2',
  { beceri: 'Gizlilik +4 (loş ışıkta +6)', zayif: 'ışıyan', direnc: 'asit, soğuk, ateş, şimşek, gök gürültüsü; ' + DIRENC_BUYUSUZ, bagisik: 'nekrotik, zehir', durumBagisik: 'yorgunluk, korkmuş, yakalanmış, felçli, taşlaşmış, zehirlenmiş, yerde, kısıtlanmış', duyu: 'karanlık görüş 60 ft, pasif Algı 10' },
  [['Şekilsiz', '1 inç genişliğindeki aralıklardan sıkışmadan geçer.'], ['Gölge Gizliliği', 'Loş ışık veya karanlıkta bonus eylemle saklanabilir.'], ['Güneş Işığı Zaafı', 'Güneş ışığında saldırı, yetenek kontrolü ve kurtarmalarda dezavantaj.']],
  [['Güç Emme', 'Yakın dövüş, 5 ft. Hedefin GÜÇ puanı 1d4 azalır (kısa/uzun dinlenmede geri gelir); 0\'a inerse ölür.', 4, '2d6+2 nekrotik']]);
Y('Worg', 'Worg', 'SRD', 'Büyük ucube', 13, 'doğal zırh', 26, '4d10+4', '50 ft', [16, 13, 13, 7, 11, 8], '1/2', { beceri: 'Algı +4', duyu: 'karanlık görüş 60 ft, pasif Algı 14', dil: 'Goblin dili, Worg dili' },
  [KESKIN_ISITME_KOKU], [['Isırık', 'Yakın dövüş, 5 ft. Hedef KZ 13 GÜÇ kurtarmasında başarısızsa yere düşer.', 5, '2d6+3 delici']]);
Y('Harpi', 'Harpy', 'SRD', 'Orta ucube', 11, '', 38, '7d8+7', '20 ft, uçma 40 ft', [12, 13, 12, 7, 10, 13], '1', { duyu: 'pasif Algı 10', dil: 'Ortak' }, [],
  [['Çoklu Saldırı', 'Bir pençe ve bir sopa saldırısı.'], ['Pençeler', 'Yakın dövüş, 5 ft.', 3, '2d4+1 kesici'], ['Sopa', 'Yakın dövüş, 5 ft.', 3, '1d4+1 ezici'],
    ['Cezbeden Şarkı', 'Konsantrasyonla; 300 ft içinde duyan insansı ve devler KZ 11 BİL kurtarmasında başarısızsa büyülenir ve harpiye doğru yürür (hasar alınca veya her tur sonunda tekrar dener).']]);
Y('Hortlak (Specter)', 'Specter', 'SRD', 'Orta ölümsüz', 12, '', 22, '5d8', '0 ft, uçma 50 ft (süzülme)', [1, 14, 11, 10, 10, 11], '1',
  { direnc: 'asit, soğuk, ateş, şimşek, gök gürültüsü; ' + DIRENC_BUYUSUZ, bagisik: 'nekrotik, zehir', durumBagisik: 'büyülenmiş, yorgunluk, yakalanmış, felçli, taşlaşmış, zehirlenmiş, yerde, kısıtlanmış, bilinçsiz', duyu: 'karanlık görüş 60 ft, pasif Algı 10', dil: 'yaşarken bildiği dilleri anlar, konuşamaz' },
  [['Cisimsiz Hareket', 'Yaratık ve nesnelerin içinden geçebilir (içinde tur bitirirse 1d10 güç hasarı).'], ['Güneş Işığı Hassasiyeti', 'Güneşte saldırılarda ve görmeye dayalı Algı kontrollerinde dezavantaj.']],
  [['Yaşam Emme', 'Yakın dövüş, 5 ft. Hedef KZ 10 DAY kurtarmasında başarısızsa azami CP\'si alınan hasar kadar azalır (uzun dinlenmeye kadar).', 4, '3d6 nekrotik']]);
Y('Gulyabani Kralı (Ghast)', 'Ghast', 'SRD', 'Orta ölümsüz', 13, '', 36, '8d8', '30 ft', [16, 17, 10, 11, 10, 8], '2',
  { direnc: 'nekrotik', bagisik: 'zehir', durumBagisik: 'büyülenmiş, yorgunluk, zehirlenmiş', duyu: 'karanlık görüş 60 ft, pasif Algı 10', dil: 'Ortak' },
  [['Leş Kokusu', '5 ft içinde turuna başlayan yaratık KZ 10 DAY kurtarmasında başarısızsa turunun başına kadar zehirlenir.'], ['Kovulmaya Direnç', 'Kendisi ve 30 ft içindeki gulyabaniler ölümsüz kovmaya karşı kurtarmalarda avantajlı.']],
  [['Isırık', 'Yakın dövüş, 5 ft.', 3, '2d8+3 delici'], ['Pençeler', 'Yakın dövüş, 5 ft. Ölümsüz olmayan hedef KZ 10 DAY kurtarmasında başarısızsa 1 dakika felç olur.', 5, '2d6+3 kesici']]);
Y('Gargoyl', 'Gargoyle', 'SRD', 'Orta elemental', 15, 'doğal zırh', 52, '7d8+21', '30 ft, uçma 60 ft', [15, 11, 16, 6, 11, 7], '2',
  { direnc: 'adamantin olmayan büyüsüz silahlardan ezici/delici/kesici', bagisik: 'zehir', durumBagisik: 'yorgunluk, taşlaşmış, zehirlenmiş', duyu: 'karanlık görüş 60 ft, pasif Algı 10', dil: 'Toprak dili' },
  [['Sahte Görünüş', 'Kıpırdamazken sıradan bir heykelden ayırt edilemez.']],
  [['Çoklu Saldırı', 'Bir ısırık ve bir pençe.'], ['Isırık', 'Yakın dövüş, 5 ft.', 4, '1d6+2 delici'], ['Pençeler', 'Yakın dövüş, 5 ft.', 4, '1d6+2 kesici']]);
Y('Wight', 'Wight', 'SRD', 'Orta ölümsüz', 14, 'çivili deri', 45, '6d8+18', '30 ft', [15, 14, 16, 10, 13, 15], '3',
  { beceri: 'Algı +3, Gizlilik +4', direnc: 'nekrotik; gümüş olmayan ' + DIRENC_BUYUSUZ, bagisik: 'zehir', durumBagisik: 'yorgunluk, zehirlenmiş', duyu: 'karanlık görüş 60 ft, pasif Algı 13', dil: 'yaşarken bildiği diller' },
  [['Güneş Işığı Hassasiyeti', 'Güneşte saldırılarda ve görmeye dayalı Algı kontrollerinde dezavantaj.']],
  [['Çoklu Saldırı', 'İki uzun kılıç ya da iki uzun yay saldırısı; uzun kılıçlardan birinin yerine Yaşam Emme kullanabilir.'], ['Yaşam Emme', 'Yakın dövüş, 5 ft. Hedef KZ 13 DAY kurtarmasında başarısızsa azami CP\'si hasar kadar azalır; bununla ölen insansı 24 saat sonra zombi olarak kalkar.', 4, '1d6+2 nekrotik'],
    ['Uzun kılıç', 'Yakın dövüş, 5 ft. İki elle 1d10+2.', 4, '1d8+2 kesici'], ['Uzun yay', 'Menzilli, 150/600 ft.', 4, '1d8+2 delici']]);
Y('Kurtadam', 'Werewolf', 'SRD', 'Orta insansı (şekil değiştiren)', 11, '12 kurt/melez biçiminde', 58, '9d8+18', '30 ft (kurt biçiminde 40 ft)', [15, 13, 14, 10, 11, 10], '3',
  { beceri: 'Algı +4, Gizlilik +3', bagisik: 'gümüş olmayan ' + DIRENC_BUYUSUZ, duyu: 'pasif Algı 14', dil: 'Ortak (kurt biçiminde konuşamaz)' },
  [['Şekil Değiştirme', 'Eylemle kurt, kurt-insan melezi veya insan biçimine geçer.'], KESKIN_ISITME_KOKU],
  [['Çoklu Saldırı', 'İnsan biçiminde iki mızrak; melez biçimde bir ısırık ve bir pençe (ya da iki mızrak).'], ['Isırık', 'Yakın dövüş, 5 ft. İnsansı hedef KZ 12 DAY kurtarmasında başarısızsa kurtadam laneti (likantropi) alır.', 4, '1d8+2 delici'],
    ['Pençeler', 'Yakın dövüş, 5 ft.', 4, '2d4+2 kesici'], ['Mızrak', 'Yakın dövüş 5 ft veya fırlatma 20/60 ft. İki elle 1d8+2.', 4, '1d6+2 delici']]);
Y('Cehennem Tazısı', 'Hell Hound', 'SRD', 'Orta iblis', 15, 'doğal zırh', 45, '7d8+14', '50 ft', [17, 12, 14, 6, 13, 6], '3',
  { beceri: 'Algı +5', bagisik: 'ateş', duyu: 'karanlık görüş 60 ft, pasif Algı 15', dil: 'Cehennem dilini anlar' },
  [KESKIN_ISITME_KOKU, SURU_TAKTIGI],
  [['Isırık', 'Yakın dövüş, 5 ft.', 5, '1d8+3 delici & 2d6 ateş'], ['Ateş Nefesi (5–6 ile yenilenir)', '15 ft koni; KZ 12 ÇEV kurtarması: başarısızsa 6d6 ateş, başarılıysa yarısı.', null, '6d6 ateş']]);
Y('Minotor', 'Minotaur', 'SRD', 'Büyük ucube', 14, 'doğal zırh', 76, '9d10+27', '40 ft', [18, 11, 16, 6, 16, 9], '3', { beceri: 'Algı +7', duyu: 'karanlık görüş 60 ft, pasif Algı 17', dil: 'Abis dili' },
  [['Hücum', 'En az 10 ft düz koşup boynuzla vurursa +2d8 delici; hedef KZ 14 GÜÇ kurtarmasında başarısızsa 10 ft itilir ve yere düşer.'], ['Labirent Hafızası', 'Geçtiği her yolu kusursuz hatırlar.'], ['Pervasız', 'Turunun başında pervasız olmayı seçerse yakın dövüş saldırıları avantajlı, ona yapılanlar da avantajlı olur.']],
  [['Büyük balta', 'Yakın dövüş, 5 ft.', 6, '2d12+4 kesici'], ['Boynuz', 'Yakın dövüş, 5 ft.', 6, '2d8+4 delici']]);
Y('Mantikor', 'Manticore', 'SRD', 'Büyük ucube', 14, 'doğal zırh', 68, '8d10+24', '30 ft, uçma 50 ft', [17, 16, 17, 7, 12, 8], '3', { duyu: 'karanlık görüş 60 ft, pasif Algı 11', dil: 'Ortak' },
  [['Kuyruk Dikeni Yenilenmesi', '24 dikeni vardır; uzun dinlenmede yenilenir.']],
  [['Çoklu Saldırı', 'Bir ısırık ve iki pençe ya da üç kuyruk dikeni.'], ['Isırık', 'Yakın dövüş, 5 ft.', 5, '1d8+3 delici'], ['Pençe', 'Yakın dövüş, 5 ft.', 5, '1d6+3 kesici'], ['Kuyruk Dikeni', 'Menzilli, 100/200 ft.', 5, '1d8+3 delici']]);
Y('Şövalye', 'Knight', 'SRD', 'Orta insansı', 18, 'tam zırh', 52, '8d8+16', '30 ft', [16, 11, 14, 11, 11, 15], '3', { kurtarma: 'DAY +4, BİL +2', duyu: 'pasif Algı 10', dil: 'bir dil (genelde Ortak)' },
  [['Cesur', 'Korkuya karşı kurtarmalarda avantaj.']],
  [['Çoklu Saldırı', 'İki büyük kılıç saldırısı.'], ['Büyük kılıç', 'Yakın dövüş, 5 ft.', 5, '2d6+3 kesici'], ['Ağır arbalet', 'Menzilli, 100/400 ft.', 2, '1d10 delici'],
    ['Liderlik (kısa/uzun dinlenmede yenilenir)', '1 dakika boyunca 30 ft içindeki müttefikler saldırı ve kurtarmalarına d4 ekler.'], ['Savuşturma (tepki)', 'Bir yakın dövüş saldırısına karşı ZS +2.']]);
Y('Mumya', 'Mummy', 'SRD', 'Orta ölümsüz', 11, 'doğal zırh', 58, '9d8+18', '20 ft', [16, 8, 15, 6, 10, 12], '3',
  { kurtarma: 'BİL +2', zayif: 'ateş', direnc: DIRENC_BUYUSUZ, bagisik: 'nekrotik, zehir', durumBagisik: 'büyülenmiş, yorgunluk, korkmuş, felçli, zehirlenmiş', duyu: 'karanlık görüş 60 ft, pasif Algı 10', dil: 'yaşarken bildiği diller' }, [],
  [['Çoklu Saldırı', 'Korkunç Bakış ve bir çürütücü yumruk.'], ['Çürütücü Yumruk', 'Yakın dövüş, 5 ft. Hedef KZ 12 DAY kurtarmasında başarısızsa mumya çürümesine yakalanır (iyileşemez, her gün azami CP 3d6 düşer).', 5, '2d6+3 ezici & 3d6 nekrotik'],
    ['Korkunç Bakış', '60 ft içinde görebildiği bir yaratık KZ 11 BİL kurtarmasında başarısızsa mumyanın sonraki turunun sonuna kadar korkar (5+ farkla başarısızsa felç olur).']]);
Y('Çok Başlı Dev (Ettin)', 'Ettin', 'SRD', 'Büyük dev', 12, 'doğal zırh', 85, '10d10+30', '40 ft', [21, 8, 17, 6, 10, 8], '4', { beceri: 'Algı +4', duyu: 'karanlık görüş 60 ft, pasif Algı 14', dil: 'Dev dili, Ork dili' },
  [['İki Kafa', 'Algı ve sağır/kör/büyülenme/korkma/sersemleme/bilinçsizliğe karşı kurtarmalarda avantaj.'], ['Uyanık', 'Bir kafası uyurken diğeri uyanıktır.']],
  [['Çoklu Saldırı', 'Bir savaş baltası ve bir topuz.'], ['Savaş baltası', 'Yakın dövüş, 5 ft.', 7, '2d8+5 kesici'], ['Topuz', 'Yakın dövüş, 5 ft.', 7, '2d8+5 delici']]);
Y('Hayalet', 'Ghost', 'SRD', 'Orta ölümsüz', 11, '', 45, '10d8', '0 ft, uçma 40 ft (süzülme)', [7, 13, 10, 10, 12, 17], '4',
  { direnc: 'asit, ateş, şimşek, gök gürültüsü; ' + DIRENC_BUYUSUZ, bagisik: 'soğuk, nekrotik, zehir', durumBagisik: 'büyülenmiş, yorgunluk, korkmuş, yakalanmış, felçli, taşlaşmış, zehirlenmiş, yerde, kısıtlanmış', duyu: 'karanlık görüş 60 ft, pasif Algı 11', dil: 'yaşarken bildiği diller' },
  [['Eterik Görüş', 'Eterik Düzlem\'i 60 ft görebilir.'], ['Cisimsiz Hareket', 'Yaratık ve nesnelerin içinden geçebilir.']],
  [['Soldurucu Dokunuş', 'Yakın dövüş, 5 ft.', 5, '4d6+3 nekrotik'], ['Eterikleşme', 'Eterik Düzlem\'e geçer ya da geri döner.'],
    ['Dehşet Verici Yüz', '60 ft içinde görenler KZ 13 BİL kurtarmasında başarısızsa 1 dakika korkar; 5+ farkla başarısız olan 1d4×10 yıl yaşlanır.'], ['Ele Geçirme (6 ile yenilenir)', '5 ft içindeki insansı KZ 13 KAR kurtarmasında başarısızsa hayalet bedenini ele geçirir.']]);
Y('Gladyatör', 'Gladiator', 'SRD', 'Orta insansı', 16, 'çivili deri, kalkan', 112, '15d8+45', '30 ft', [18, 15, 16, 10, 12, 15], '5',
  { kurtarma: 'GÜÇ +7, ÇEV +5, DAY +6', beceri: 'Atletizm +10, Gözdağı +5', duyu: 'pasif Algı 11', dil: 'bir dil (genelde Ortak)' },
  [['Cesur', 'Korkuya karşı kurtarmalarda avantaj.'], ['Vahşi', 'Yakın dövüş silahı vurunca bir hasar zarı fazla atar (aşağıya dahil).']],
  [['Çoklu Saldırı', 'Üç yakın dövüş ya da iki menzilli saldırı.'], ['Mızrak', 'Yakın dövüş 5 ft veya fırlatma 20/60 ft. İki elle yakın dövüşte 2d8+4.', 7, '2d6+4 delici'],
    ['Kalkan Darbesi', 'Yakın dövüş, 5 ft. Orta veya küçük hedef KZ 15 GÜÇ kurtarmasında başarısızsa yere düşer.', 7, '2d4+4 ezici'], ['Savuşturma (tepki)', 'Bir yakın dövüş saldırısına karşı ZS +3.']]);
Y('Trol', 'Troll', 'SRD', 'Büyük dev', 15, 'doğal zırh', 84, '8d10+40', '30 ft', [18, 13, 20, 7, 9, 7], '5', { beceri: 'Algı +2', duyu: 'karanlık görüş 60 ft, pasif Algı 12', dil: 'Dev dili' },
  [KESKIN_KOKU, ['Yenilenme', 'Turunun başında 10 CP kazanır; o tur asit veya ateş hasarı aldıysa işlemez. Yalnızca turunun başında 0 CP\'deyse ve yenilenemiyorsa ölür.']],
  [['Çoklu Saldırı', 'Bir ısırık ve iki pençe.'], ['Isırık', 'Yakın dövüş, 5 ft.', 7, '1d6+4 delici'], ['Pençe', 'Yakın dövüş, 5 ft.', 7, '2d6+4 kesici']]);
Y('Tepe Devi', 'Hill Giant', 'SRD', 'Devasa dev', 13, 'doğal zırh', 105, '10d12+40', '40 ft', [21, 8, 19, 5, 9, 6], '5', { beceri: 'Algı +2', duyu: 'pasif Algı 12', dil: 'Dev dili' }, [],
  [['Çoklu Saldırı', 'İki büyük sopa saldırısı.'], ['Büyük sopa', 'Yakın dövüş, 10 ft.', 8, '3d8+5 ezici'], ['Kaya', 'Menzilli, 60/240 ft.', 8, '3d10+5 ezici']]);
Y('Hayalet Ruh (Wraith)', 'Wraith', 'SRD', 'Orta ölümsüz', 13, '', 67, '9d8+27', '0 ft, uçma 60 ft (süzülme)', [6, 16, 16, 12, 14, 15], '5',
  { direnc: 'asit, soğuk, ateş, şimşek, gök gürültüsü; gümüş olmayan ' + DIRENC_BUYUSUZ, bagisik: 'nekrotik, zehir', durumBagisik: 'büyülenmiş, yorgunluk, yakalanmış, felçli, taşlaşmış, zehirlenmiş, yerde, kısıtlanmış', duyu: 'karanlık görüş 60 ft, pasif Algı 12', dil: 'yaşarken bildiği diller' },
  [['Cisimsiz Hareket', 'Yaratık ve nesnelerin içinden geçebilir.'], ['Güneş Işığı Hassasiyeti', 'Güneşte saldırılarda ve görmeye dayalı Algı kontrollerinde dezavantaj.']],
  [['Yaşam Emme', 'Yakın dövüş, 5 ft. Hedef KZ 14 DAY kurtarmasında başarısızsa azami CP\'si hasar kadar azalır.', 6, '4d8+3 nekrotik'], ['Hortlak Yaratma', '10 ft içinde son 1 dakikada ölmüş bir insansıdan hortlak (Specter) yaratır (en fazla 7).']]);
Y('Toprak Elementali', 'Earth Elemental', 'SRD', 'Büyük elemental', 17, 'doğal zırh', 126, '12d10+60', '30 ft, kazma 30 ft', [20, 8, 20, 5, 10, 5], '5',
  { zayif: 'gök gürültüsü', direnc: DIRENC_BUYUSUZ, bagisik: 'zehir', durumBagisik: 'yorgunluk, felçli, taşlaşmış, zehirlenmiş, bilinçsiz', duyu: 'karanlık görüş 60 ft, titreşim duyusu 60 ft, pasif Algı 10', dil: 'Toprak dili' },
  [['Toprakta Kayma', 'İşlenmemiş toprak ve taşın içinden geçer.'], ['Kuşatma Canavarı', 'Nesne ve yapılara iki kat hasar verir.']],
  [['Çoklu Saldırı', 'İki yumruk.'], ['Yumruk', 'Yakın dövüş, 10 ft.', 8, '2d8+5 ezici']]);
Y('Ateş Elementali', 'Fire Elemental', 'SRD', 'Büyük elemental', 13, '', 102, '12d10+36', '50 ft', [10, 17, 16, 6, 10, 7], '5',
  { direnc: DIRENC_BUYUSUZ, bagisik: 'ateş, zehir', durumBagisik: 'yorgunluk, yakalanmış, felçli, taşlaşmış, zehirlenmiş, yerde, kısıtlanmış, bilinçsiz', duyu: 'karanlık görüş 60 ft, pasif Algı 10', dil: 'Ateş dili' },
  [['Ateş Biçimi', 'Dar aralıklardan geçer; dokunan ya da 5 ft içinden yakın dövüşle vuran 1d10 ateş hasarı alır; girdiği alandaki yaratıkları tutuşturur.'], ['Aydınlatma', '30 ft parlak, 30 ft loş ışık saçar.'], ['Su Zaafı', 'Her 5 ft suda veya 1 galon su dökülünce 1 soğuk hasarı alır.']],
  [['Çoklu Saldırı', 'İki dokunuş.'], ['Dokunuş', 'Yakın dövüş, 5 ft. Hedef tutuşur: biri eylemle söndürene kadar her turunun başında 1d10 ateş.', 6, '2d6+3 ateş']]);
Y('Bulette', 'Bulette', 'SRD', 'Büyük ucube', 17, 'doğal zırh', 94, '9d10+45', '40 ft, kazma 40 ft', [19, 11, 21, 2, 10, 5], '5', { beceri: 'Algı +6', duyu: 'karanlık görüş 60 ft, titreşim duyusu 60 ft, pasif Algı 16' },
  [['Durduğu Yerden Atlama', 'Koşmadan 30 ft uzun, 15 ft yüksek atlar.']],
  [['Isırık', 'Yakın dövüş, 5 ft.', 7, '4d12+4 delici'], ['Ölümcül Sıçrama', 'En az 15 ft sıçrayıp yaratıkların üstüne iner: her biri KZ 16 GÜÇ veya ÇEV kurtarması yapar; başarısızsa 3d6+4 ezici + 3d6+4 kesici ve yere düşer, başarılıysa yarısı.', null, '3d6+4 ezici & 3d6+4 kesici']]);
Y('Büyücü (Mage)', 'Mage', 'SRD', 'Orta insansı', 12, '15 mage armor ile', 40, '9d8', '30 ft', [9, 14, 11, 17, 12, 11], '6',
  { kurtarma: 'ZEK +6, BİL +4', beceri: 'Arkana +6, Tarih +6', duyu: 'pasif Algı 11', dil: 'dört dil', buyuler: ['Fire Bolt', 'Light', 'Mage Hand', 'Prestidigitation', 'Detect Magic', 'Mage Armor', 'Magic Missile', 'Shield', 'Misty Step', 'Suggestion', 'Counterspell', 'Fireball', 'Fly', 'Greater Invisibility', 'Ice Storm', 'Cone of Cold'] },
  [['Büyü Kullanımı', '9. seviye büyücü; ZEK (KZ 14, saldırı +6). Cantrip: Fire Bolt, Light, Mage Hand, Prestidigitation. 1 (4): Detect Magic, Mage Armor, Magic Missile, Shield. 2 (3): Misty Step, Suggestion. 3 (3): Counterspell, Fireball, Fly. 4 (3): Greater Invisibility, Ice Storm. 5 (1): Cone of Cold.']],
  [['Hançer', 'Yakın dövüş 5 ft veya fırlatma 20/60 ft.', 5, '1d4+2 delici']]);
Y('Wyvern', 'Wyvern', 'SRD', 'Büyük ejder', 13, 'doğal zırh', 110, '13d10+39', '20 ft, uçma 80 ft', [19, 10, 16, 5, 12, 6], '6', { beceri: 'Algı +4', duyu: 'karanlık görüş 60 ft, pasif Algı 14' }, [],
  [['Çoklu Saldırı', 'Bir ısırık ve bir iğne; uçarken ısırık yerine pençe kullanabilir.'], ['Isırık', 'Yakın dövüş, 10 ft.', 7, '2d6+4 delici'], ['Pençeler', 'Yakın dövüş, 5 ft.', 7, '2d8+4 kesici'],
    ['İğne', 'Yakın dövüş, 10 ft. Hedef KZ 15 DAY kurtarması yapar: başarısızsa 7d6 zehir, başarılıysa yarısı.', 7, '2d6+4 delici']]);
Y('Medusa', 'Medusa', 'SRD', 'Orta ucube', 15, 'doğal zırh', 127, '17d8+51', '30 ft', [10, 15, 16, 12, 13, 15], '6',
  { beceri: 'Aldatma +5, Sezgi +4, Algı +4, Gizlilik +5', duyu: 'karanlık görüş 60 ft, pasif Algı 14', dil: 'Ortak' },
  [['Taşlaştıran Bakış', '30 ft içinde gözlerine bakan, turunun başında KZ 14 DAY kurtarması yapar; 5+ farkla başarısızsa anında taşlaşır, başarısızsa kısıtlanmaya başlar. Gözünü kaçırabilir (dezavantajla saldırır).']],
  [['Çoklu Saldırı', 'Bir yılan saç ve bir kısa kılıç ya da iki uzun yay saldırısı.'], ['Yılan Saç', 'Yakın dövüş, 5 ft.', 5, '1d4+2 delici & 4d6 zehir'], ['Kısa kılıç', 'Yakın dövüş, 5 ft.', 5, '1d6+2 delici'],
    ['Uzun yay', 'Menzilli, 150/600 ft.', 5, '1d8+2 delici & 2d6 zehir']]);
Y('Kimera', 'Chimera', 'SRD', 'Büyük ucube', 14, 'doğal zırh', 114, '12d10+48', '30 ft, uçma 60 ft', [19, 11, 19, 3, 14, 10], '6', { beceri: 'Algı +8', duyu: 'karanlık görüş 60 ft, pasif Algı 18', dil: 'Ejder dilini anlar' }, [],
  [['Çoklu Saldırı', 'Bir ısırık, bir boynuz ve bir pençe; ateş nefesi hazırsa ısırık ya da boynuz yerine kullanabilir.'], ['Isırık', 'Yakın dövüş, 5 ft.', 7, '2d6+4 delici'], ['Boynuzlar', 'Yakın dövüş, 5 ft.', 7, '1d12+4 ezici'], ['Pençeler', 'Yakın dövüş, 5 ft.', 7, '2d6+4 kesici'],
    ['Ateş Nefesi (5–6 ile yenilenir)', '15 ft koni; KZ 15 ÇEV kurtarması: başarısızsa 7d8 ateş, başarılıysa yarısı.', null, '7d8 ateş']]);
Y('Taş Devi', 'Stone Giant', 'SRD', 'Devasa dev', 17, 'doğal zırh', 126, '11d12+55', '40 ft', [23, 15, 20, 10, 12, 9], '7',
  { kurtarma: 'ÇEV +5, DAY +8, BİL +4', beceri: 'Atletizm +12, Algı +4', duyu: 'karanlık görüş 60 ft, pasif Algı 14', dil: 'Dev dili' },
  [['Taş Kamuflajı', 'Kayalık arazide saklanmak için Gizlilik kontrollerinde avantaj.']],
  [['Çoklu Saldırı', 'İki büyük sopa saldırısı.'], ['Büyük sopa', 'Yakın dövüş, 15 ft.', 9, '3d8+6 ezici'], ['Kaya', 'Menzilli, 60/240 ft. Hedef KZ 17 GÜÇ kurtarmasında başarısızsa yere düşer.', 9, '4d10+6 ezici'],
    ['Kaya Yakalama (tepki)', 'Üstüne atılan kayayı KZ 10 ÇEV kurtarmasıyla yakalar, hasar almaz.']]);
Y('Oni', 'Oni', 'SRD', 'Büyük dev', 16, 'zincir zırh', 110, '13d10+39', '30 ft, uçma 30 ft', [19, 11, 16, 14, 12, 15], '7',
  { kurtarma: 'ÇEV +3, DAY +6, BİL +4, KAR +5', beceri: 'Arkana +5, Aldatma +8, Algı +4', duyu: 'karanlık görüş 60 ft, pasif Algı 14', dil: 'Ortak, Dev dili', buyuler: ['Darkness', 'Invisibility', 'Charm Person', 'Cone of Cold', 'Gaseous Form', 'Sleep'] },
  [['Doğuştan Büyü', 'KAR (KZ 13). İstediği zaman: Darkness, Invisibility. Günde 1: Charm Person, Cone of Cold, Gaseous Form, Sleep.'], ['Büyülü Silahlar', 'Silah saldırıları büyülü sayılır.'], ['Yenilenme', 'En az 1 CP\'si varsa turunun başında 10 CP kazanır.']],
  [['Çoklu Saldırı', 'İki pençe ya da iki glaive saldırısı.'], ['Pençe (oni biçiminde)', 'Yakın dövüş, 5 ft.', 7, '1d8+4 kesici'], ['Glaive', 'Yakın dövüş, 10 ft. Küçük/orta biçimde 1d10+4.', 7, '2d10+4 kesici'],
    ['Şekil Değiştirme', 'Küçük veya Orta bir insansıya ya da Büyük bir deve dönüşür.']]);
Y('Genç Kara Ejderha', 'Young Black Dragon', 'SRD', 'Büyük ejder', 18, 'doğal zırh', 127, '15d10+45', '40 ft, uçma 80 ft, yüzme 40 ft', [19, 14, 17, 12, 11, 15], '7',
  { kurtarma: 'ÇEV +5, DAY +6, BİL +3, KAR +5', beceri: 'Algı +6, Gizlilik +5', bagisik: 'asit', duyu: 'kör görüş 30 ft, karanlık görüş 120 ft, pasif Algı 16', dil: 'Ortak, Ejder dili' },
  [['Amfibi', 'Havada ve suda nefes alır.']],
  [['Çoklu Saldırı', 'Bir ısırık ve iki pençe.'], ['Isırık', 'Yakın dövüş, 10 ft.', 7, '2d10+4 delici & 1d8 asit'], ['Pençe', 'Yakın dövüş, 5 ft.', 7, '2d6+4 kesici'],
    ['Asit Nefesi (5–6 ile yenilenir)', '30 ft uzunluk, 5 ft genişlik çizgi; KZ 14 ÇEV kurtarması: başarısızsa 11d8 asit, başarılıysa yarısı.', null, '11d8 asit']]);
Y('Genç Yeşil Ejderha', 'Young Green Dragon', 'SRD', 'Büyük ejder', 18, 'doğal zırh', 136, '16d10+48', '40 ft, uçma 80 ft, yüzme 40 ft', [19, 12, 17, 16, 13, 15], '8',
  { kurtarma: 'ÇEV +4, DAY +6, BİL +4, KAR +5', beceri: 'Aldatma +5, Algı +7, Gizlilik +4', bagisik: 'zehir', durumBagisik: 'zehirlenmiş', duyu: 'kör görüş 30 ft, karanlık görüş 120 ft, pasif Algı 17', dil: 'Ortak, Ejder dili' },
  [['Amfibi', 'Havada ve suda nefes alır.']],
  [['Çoklu Saldırı', 'Bir ısırık ve iki pençe.'], ['Isırık', 'Yakın dövüş, 10 ft.', 7, '2d10+4 delici & 2d6 zehir'], ['Pençe', 'Yakın dövüş, 5 ft.', 7, '2d6+4 kesici'],
    ['Zehir Nefesi (5–6 ile yenilenir)', '30 ft koni; KZ 14 DAY kurtarması: başarısızsa 12d6 zehir, başarılıysa yarısı.', null, '12d6 zehir']]);
Y('Hidra', 'Hydra', 'SRD', 'Devasa ucube', 15, 'doğal zırh', 172, '15d12+75', '30 ft, yüzme 30 ft', [20, 12, 20, 2, 10, 7], '8', { beceri: 'Algı +6', duyu: 'karanlık görüş 60 ft, pasif Algı 16' },
  [['Nefes Tutma', '1 saat nefesini tutar.'], ['Çok Başlı', '5 başı vardır. Bir turda 25+ hasar alınca bir baş ölür; tur sonunda ateş hasarı almadıysa ölen her baş için iki baş çıkar ve her yeni baş için 10 CP kazanır. Tüm başları ölürse ölür.'], ['Tepkili Başlar', 'Birinci baştan fazla her baş için ek bir tepkisi vardır (yalnızca fırsat saldırısı).'], ['Uyanık', 'Uyurken bir başı daima uyanıktır.']],
  [['Çoklu Saldırı', 'Baş sayısı kadar ısırık.'], ['Isırık', 'Yakın dövüş, 10 ft.', 8, '1d10+5 delici']]);
Y('Buz Devi', 'Frost Giant', 'SRD', 'Devasa dev', 15, 'yamalı zırh', 138, '12d12+60', '40 ft', [23, 9, 21, 9, 10, 12], '8',
  { kurtarma: 'DAY +8, BİL +3, KAR +4', beceri: 'Atletizm +9, Algı +3', bagisik: 'soğuk', duyu: 'pasif Algı 13', dil: 'Dev dili' }, [],
  [['Çoklu Saldırı', 'İki büyük balta saldırısı.'], ['Büyük balta', 'Yakın dövüş, 10 ft.', 9, '3d12+6 kesici'], ['Kaya', 'Menzilli, 60/240 ft.', 9, '4d10+6 ezici']]);
Y('Suikastçı (Assassin)', 'Assassin', 'SRD', 'Orta insansı', 15, 'çivili deri', 78, '12d8+24', '30 ft', [11, 16, 14, 13, 11, 10], '8',
  { kurtarma: 'ÇEV +6, ZEK +4', beceri: 'Akrobasi +6, Aldatma +3, Algı +3, Gizlilik +9', direnc: 'zehir', duyu: 'pasif Algı 13', dil: 'Hırsız argosu ve iki dil' },
  [['Suikast', 'İlk turunda henüz sırası gelmemiş yaratığa avantajla saldırır; gafil avlanmış hedefe isabet kritik sayılır.'], ['Kaçınma', 'ÇEV kurtarmasıyla yarı hasar alacağı etkilerde başarılıysa hiç, başarısızsa yarı hasar alır.'], ['Sinsi Saldırı', 'Turda bir kez, avantajlıyken ya da hedefin yanında müttefiki varken +4d6 hasar.']],
  [['Çoklu Saldırı', 'İki kısa kılıç saldırısı.'], ['Kısa kılıç', 'Yakın dövüş, 5 ft. Hedef KZ 15 DAY kurtarması yapar: başarısızsa 7d6 zehir, başarılıysa yarısı.', 6, '1d6+3 delici'],
    ['Hafif arbalet', 'Menzilli, 80/320 ft. Hedef KZ 15 DAY kurtarması yapar: başarısızsa 7d6 zehir, başarılıysa yarısı.', 6, '1d8+3 delici']]);
Y('Ateş Devi', 'Fire Giant', 'SRD', 'Devasa dev', 18, 'tam zırh', 162, '13d12+78', '30 ft', [25, 9, 23, 10, 14, 13], '9',
  { kurtarma: 'ÇEV +3, DAY +10, KAR +5', beceri: 'Atletizm +11, Algı +6', bagisik: 'ateş', duyu: 'pasif Algı 16', dil: 'Dev dili' }, [],
  [['Çoklu Saldırı', 'İki büyük kılıç saldırısı.'], ['Büyük kılıç', 'Yakın dövüş, 10 ft.', 11, '6d6+7 kesici'], ['Kaya', 'Menzilli, 60/240 ft.', 11, '4d10+7 ezici']]);
Y('Genç Mavi Ejderha', 'Young Blue Dragon', 'SRD', 'Büyük ejder', 18, 'doğal zırh', 152, '16d10+64', '40 ft, kazma 20 ft, uçma 80 ft', [21, 10, 19, 14, 13, 17], '9',
  { kurtarma: 'ÇEV +4, DAY +8, BİL +5, KAR +7', beceri: 'Algı +9, Gizlilik +4', bagisik: 'şimşek', duyu: 'kör görüş 30 ft, karanlık görüş 120 ft, pasif Algı 19', dil: 'Ortak, Ejder dili' }, [],
  [['Çoklu Saldırı', 'Bir ısırık ve iki pençe.'], ['Isırık', 'Yakın dövüş, 10 ft.', 9, '2d10+5 delici & 1d10 şimşek'], ['Pençe', 'Yakın dövüş, 5 ft.', 9, '2d6+5 kesici'],
    ['Şimşek Nefesi (5–6 ile yenilenir)', '60 ft uzunluk, 5 ft genişlik çizgi; KZ 16 ÇEV kurtarması: başarısızsa 10d10 şimşek, başarılıysa yarısı.', null, '10d10 şimşek']]);
Y('Ağaç Adam (Treant)', 'Treant', 'SRD', 'Devasa bitki', 16, 'doğal zırh', 138, '12d12+60', '30 ft', [23, 8, 21, 12, 16, 12], '9',
  { zayif: 'ateş', direnc: 'ezici, delici', duyu: 'pasif Algı 13', dil: 'Ortak, Druid dili, Elf dili, Sylvan' },
  [['Sahte Görünüş', 'Kıpırdamazken sıradan bir ağaçtan ayırt edilemez.'], ['Kuşatma Canavarı', 'Nesne ve yapılara iki kat hasar verir.']],
  [['Çoklu Saldırı', 'İki yumruk.'], ['Yumruk', 'Yakın dövüş, 5 ft.', 10, '3d6+6 ezici'], ['Kaya', 'Menzilli, 60/180 ft.', 10, '4d10+6 ezici'], ['Ağaçları Canlandırma (günde 1)', '60 ft içindeki iki ağacı canlandırır (treant gibi savaşırlar, hareket edemezler).']]);
Y('Genç Kızıl Ejderha', 'Young Red Dragon', 'SRD', 'Büyük ejder', 18, 'doğal zırh', 178, '17d10+85', '40 ft, tırmanma 40 ft, uçma 80 ft', [23, 10, 21, 14, 11, 19], '10',
  { kurtarma: 'ÇEV +4, DAY +9, BİL +4, KAR +8', beceri: 'Algı +8, Gizlilik +4', bagisik: 'ateş', duyu: 'kör görüş 30 ft, karanlık görüş 120 ft, pasif Algı 18', dil: 'Ortak, Ejder dili' }, [],
  [['Çoklu Saldırı', 'Bir ısırık ve iki pençe.'], ['Isırık', 'Yakın dövüş, 10 ft.', 10, '2d10+6 delici & 1d6 ateş'], ['Pençe', 'Yakın dövüş, 5 ft.', 10, '2d6+6 kesici'],
    ['Ateş Nefesi (5–6 ile yenilenir)', '30 ft koni; KZ 17 ÇEV kurtarması: başarısızsa 16d6 ateş, başarılıysa yarısı.', null, '16d6 ateş']]);
Y('Taş Golem', 'Stone Golem', 'SRD', 'Büyük yapı', 17, 'doğal zırh', 178, '17d10+85', '30 ft', [22, 9, 20, 3, 11, 1], '10',
  { bagisik: 'zehir, psişik; adamantin olmayan ' + DIRENC_BUYUSUZ, durumBagisik: 'büyülenmiş, yorgunluk, korkmuş, felçli, taşlaşmış, zehirlenmiş', duyu: 'karanlık görüş 120 ft, pasif Algı 10', dil: 'yaratıcısının dilini anlar' },
  [['Değişmez Biçim', 'Biçimini değiştiren büyü ve etkilere bağışık.'], BUYU_DIRENCI, ['Büyülü Silahlar', 'Saldırıları büyülü sayılır.']],
  [['Çoklu Saldırı', 'İki yumruk.'], ['Yumruk', 'Yakın dövüş, 5 ft.', 10, '3d8+6 ezici'], ['Yavaşlatma (5–6 ile yenilenir)', '10 ft içindeki yaratıklar KZ 17 BİL kurtarmasında başarısızsa 1 dakika Slow etkisine girer.']]);
Y('Behir', 'Behir', 'SRD', 'Devasa ucube', 17, 'doğal zırh', 168, '16d12+64', '50 ft, tırmanma 40 ft', [23, 16, 18, 7, 14, 12], '11',
  { beceri: 'Algı +6, Gizlilik +7', bagisik: 'şimşek', duyu: 'karanlık görüş 90 ft, pasif Algı 16', dil: 'Ejder dili' }, [],
  [['Çoklu Saldırı', 'Bir ısırık ve bir sarılma.'], ['Isırık', 'Yakın dövüş, 10 ft.', 10, '3d10+6 delici'], ['Sarılma', 'Yakın dövüş, 5 ft. Büyük veya daha küçük hedef yakalanır (kaçış KZ 16) ve kısıtlanır.', 10, '2d10+6 ezici & 2d10+6 kesici', { d: ['Yakalanmış', 'Kısıtlanmış'], b: 3 }],
    ['Şimşek Nefesi (5–6 ile yenilenir)', '20 ft uzunluk, 5 ft genişlik çizgi; KZ 16 ÇEV kurtarması: başarısızsa 12d10 şimşek, başarılıysa yarısı.', null, '12d10 şimşek'], ['Yutma', 'Yakaladığı orta veya küçük hedefi ısırıkla yutar: kör ve kısıtlanır, her tur 6d6 asit alır.']]);
Y('Başbüyücü (Archmage)', 'Archmage', 'SRD', 'Orta insansı', 12, '15 mage armor ile', 99, '18d8+18', '30 ft', [10, 14, 12, 20, 15, 16], '12',
  { kurtarma: 'ZEK +9, BİL +6', beceri: 'Arkana +13, Tarih +13', direnc: 'büyülerden gelen hasar; büyüsüz ezici/delici/kesici (stoneskin ile)', duyu: 'pasif Algı 12', dil: 'altı dil',
    buyuler: ['Fire Bolt', 'Light', 'Mage Hand', 'Prestidigitation', 'Shocking Grasp', 'Detect Magic', 'Identify', 'Mage Armor', 'Magic Missile', 'Detect Thoughts', 'Mirror Image', 'Misty Step', 'Counterspell', 'Fly', 'Lightning Bolt', 'Banishment', 'Fire Shield', 'Stoneskin', 'Cone of Cold', 'Scrying', 'Wall of Force', 'Globe of Invulnerability', 'Teleport', 'Mind Blank', 'Time Stop'] },
  [BUYU_DIRENCI, ['Büyü Kullanımı', '18. seviye büyücü; ZEK (KZ 17, saldırı +9). Cantrip: Fire Bolt, Light, Mage Hand, Prestidigitation, Shocking Grasp. 1 (4): Detect Magic, Identify, Mage Armor, Magic Missile. 2 (3): Detect Thoughts, Mirror Image, Misty Step. 3 (3): Counterspell, Fly, Lightning Bolt. 4 (3): Banishment, Fire Shield, Stoneskin. 5 (3): Cone of Cold, Scrying, Wall of Force. 6 (1): Globe of Invulnerability. 7 (1): Teleport. 8 (1): Mind Blank. 9 (1): Time Stop.']],
  [['Hançer', 'Yakın dövüş 5 ft veya fırlatma 20/60 ft.', 6, '1d4+2 delici']]);
Y('Vampir', 'Vampire', 'SRD', 'Orta ölümsüz (şekil değiştiren)', 16, 'doğal zırh', 144, '17d8+68', '30 ft', [18, 18, 18, 17, 15, 18], '13',
  { kurtarma: 'ÇEV +9, BİL +7, KAR +9', beceri: 'Algı +7, Gizlilik +9', direnc: 'nekrotik; ' + DIRENC_BUYUSUZ, duyu: 'karanlık görüş 120 ft, pasif Algı 17', dil: 'yaşarken bildiği diller' },
  [['Şekil Değiştirme', 'Yarasa, sis bulutu veya asıl biçimine geçer.'], EFSANEVI(), ['Sisle Kaçış', '0 CP\'ye düşünce (dinlenme yerinin dışında) sis biçimine geçip tabutuna kaçar.'], ['Yenilenme', 'En az 1 CP\'si varsa ve akan suda/güneşte değilse turunun başında 20 CP kazanır; ışıyan hasar veya kutsal su o tur engeller.'], ['Örümcek Tırmanışı', 'Tavan dahil yüzeylerde tırmanır.'], ['Vampir Zaafları', 'Davetsiz eve giremez, akan suda yanar, kalbine kazık saplanırsa felç olur, güneşte 20 ışıyan hasar alır ve dezavantajlıdır.'],
    EFSANEVI_EYLEM('Hareket (fırsat saldırısı almadan), Silahsız Vuruş, Isırık (2 eylem).')],
  [['Çoklu Saldırı', 'İki saldırı; yalnızca biri ısırık olabilir.'], ['Silahsız Vuruş', 'Yakın dövüş, 5 ft. Hasar yerine yakalayabilir (kaçış KZ 18).', 9, '1d8+4 ezici'],
    ['Isırık', 'Yakın dövüş, 5 ft; isteyen, yakalanmış, etkisiz ya da kısıtlanmış hedefe. Nekrotik hasar kadar hedefin azami CP\'si azalır, vampir o kadar iyileşir.', 9, '1d6+4 delici & 3d6 nekrotik'],
    ['Büyüleme', '30 ft içinde onu gören bir insansı KZ 17 BİL kurtarmasında başarısızsa 24 saat büyülenir.']]);
Y('Fırtına Devi', 'Storm Giant', 'SRD', 'Devasa dev', 16, 'pullu zırh', 230, '20d12+100', '50 ft, yüzme 50 ft', [29, 14, 20, 16, 18, 18], '13',
  { kurtarma: 'GÜÇ +14, DAY +10, BİL +9, KAR +9', beceri: 'Arkana +8, Atletizm +14, Tarih +8, Algı +9', direnc: 'soğuk', bagisik: 'şimşek, gök gürültüsü', duyu: 'pasif Algı 19', dil: 'Ortak, Dev dili' },
  [['Amfibi', 'Havada ve suda nefes alır.'], ['Doğuştan Büyü', 'KAR (KZ 17). İstediği zaman: Detect Magic, Feather Fall, Levitate, Light. Günde 3: Control Weather, Water Breathing.']],
  [['Çoklu Saldırı', 'İki büyük kılıç saldırısı.'], ['Büyük kılıç', 'Yakın dövüş, 10 ft.', 14, '6d6+9 kesici'], ['Kaya', 'Menzilli, 60/240 ft.', 14, '4d12+9 ezici'],
    ['Yıldırım Çarpması (5–6 ile yenilenir)', '500 ft içinde bir noktaya 10 ft yarıçaplı yıldırım; KZ 17 ÇEV kurtarması: başarısızsa 12d8 şimşek, başarılıysa yarısı.', null, '12d8 şimşek']]);
Y('Yetişkin Beyaz Ejderha', 'Adult White Dragon', 'SRD', 'Devasa ejder', 18, 'doğal zırh', 200, '16d12+96', '40 ft, kazma 30 ft, uçma 80 ft, yüzme 40 ft', [22, 10, 22, 8, 12, 12], '13',
  { kurtarma: 'ÇEV +5, DAY +11, BİL +6, KAR +6', beceri: 'Algı +11, Gizlilik +5', bagisik: 'soğuk', duyu: 'kör görüş 60 ft, karanlık görüş 120 ft, pasif Algı 21', dil: 'Ortak, Ejder dili' },
  [['Buzda Yürüme', 'Buzlu yüzeyler onun için zorlu arazi değildir.'], EFSANEVI(), EFSANEVI_EYLEM('Algılama (Algı kontrolü), Kuyruk saldırısı, Kanat Çırpma (2 eylem: 10 ft içindekiler KZ 19 ÇEV, 2d6+6 ezici ve yere düşme; sonra yarı hızıyla uçar).')],
  [['Çoklu Saldırı', 'Ürkütücü Heybet, ardından bir ısırık ve iki pençe.'], ['Isırık', 'Yakın dövüş, 10 ft.', 11, '2d10+6 delici & 1d8 soğuk'], ['Pençe', 'Yakın dövüş, 5 ft.', 11, '2d6+6 kesici'], ['Kuyruk', 'Yakın dövüş, 15 ft.', 11, '2d8+6 ezici'],
    ['Ürkütücü Heybet', '120 ft içindeki düşmanlar KZ 14 BİL kurtarmasında başarısızsa 1 dakika korkar.'], ['Soğuk Nefesi (5–6 ile yenilenir)', '60 ft koni; KZ 19 DAY kurtarması: başarısızsa 12d8 soğuk, başarılıysa yarısı.', null, '12d8 soğuk']]);
Y('Yetişkin Kara Ejderha', 'Adult Black Dragon', 'SRD', 'Devasa ejder', 19, 'doğal zırh', 195, '17d12+85', '40 ft, uçma 80 ft, yüzme 40 ft', [23, 14, 21, 14, 13, 17], '14',
  { kurtarma: 'ÇEV +7, DAY +10, BİL +6, KAR +8', beceri: 'Algı +11, Gizlilik +7', bagisik: 'asit', duyu: 'kör görüş 60 ft, karanlık görüş 120 ft, pasif Algı 21', dil: 'Ortak, Ejder dili' },
  [['Amfibi', 'Havada ve suda nefes alır.'], EFSANEVI(), EFSANEVI_EYLEM('Algılama, Kuyruk saldırısı, Kanat Çırpma (2 eylem: KZ 19 ÇEV, 2d6+6 ezici ve yere düşme).')],
  [['Çoklu Saldırı', 'Ürkütücü Heybet, ardından bir ısırık ve iki pençe.'], ['Isırık', 'Yakın dövüş, 10 ft.', 11, '2d10+6 delici & 2d8 asit'], ['Pençe', 'Yakın dövüş, 5 ft.', 11, '2d6+6 kesici'], ['Kuyruk', 'Yakın dövüş, 15 ft.', 11, '2d8+6 ezici'],
    ['Ürkütücü Heybet', '120 ft içindeki düşmanlar KZ 16 BİL kurtarmasında başarısızsa 1 dakika korkar.'], ['Asit Nefesi (5–6 ile yenilenir)', '60 ft uzunluk, 5 ft genişlik çizgi; KZ 18 ÇEV kurtarması: başarısızsa 13d8 asit, başarılıysa yarısı.', null, '13d8 asit']]);
Y('Mumya Lordu', 'Mummy Lord', 'SRD', 'Orta ölümsüz', 17, 'doğal zırh', 97, '13d8+39', '20 ft', [18, 10, 17, 11, 18, 16], '15',
  { kurtarma: 'DAY +8, ZEK +5, BİL +9, KAR +8', beceri: 'Tarih +5, Din +5', zayif: 'ateş', bagisik: 'nekrotik, zehir; ' + DIRENC_BUYUSUZ, durumBagisik: 'büyülenmiş, yorgunluk, korkmuş, felçli, zehirlenmiş', duyu: 'karanlık görüş 60 ft, pasif Algı 14', dil: 'yaşarken bildiği diller',
    buyuler: ['Sacred Flame', 'Thaumaturgy', 'Command', 'Guiding Bolt', 'Shield of Faith', 'Hold Person', 'Silence', 'Spiritual Weapon', 'Animate Dead', 'Dispel Magic', 'Divination', 'Guardian of Faith', 'Contagion', 'Insect Plague', 'Harm'] },
  [BUYU_DIRENCI, ['Yeniden Doğuş', 'Kalbi yok edilmedikçe 24 saat sonra tam CP ile geri döner.'], ['Büyü Kullanımı', '10. seviye rahip; BİL (KZ 17, saldırı +9). Cantrip: Sacred Flame, Thaumaturgy. 1 (4): Command, Guiding Bolt, Shield of Faith. 2 (3): Hold Person, Silence, Spiritual Weapon. 3 (3): Animate Dead, Dispel Magic. 4 (3): Divination, Guardian of Faith. 5 (2): Contagion, Insect Plague. 6 (1): Harm.'],
    EFSANEVI_EYLEM('Saldırı (çürütücü yumruk ya da Korkunç Bakış), Körleten Toz, Lanetli Söz (2 eylem), Kum Kasırgası (2 eylem).')],
  [['Çoklu Saldırı', 'Korkunç Bakış ve bir çürütücü yumruk.'], ['Çürütücü Yumruk', 'Yakın dövüş, 5 ft. Hedef KZ 16 DAY kurtarmasında başarısızsa mumya çürümesine yakalanır.', 9, '3d6+4 ezici & 6d6 nekrotik'],
    ['Korkunç Bakış', '60 ft içindeki bir yaratık KZ 16 BİL kurtarmasında başarısızsa mumyanın sonraki turunun sonuna kadar korkar (5+ farkla başarısızsa felç olur).']]);
Y('Yetişkin Yeşil Ejderha', 'Adult Green Dragon', 'SRD', 'Devasa ejder', 19, 'doğal zırh', 207, '18d12+90', '40 ft, uçma 80 ft, yüzme 40 ft', [23, 12, 21, 18, 15, 17], '15',
  { kurtarma: 'ÇEV +6, DAY +10, BİL +7, KAR +8', beceri: 'Aldatma +8, Sezgi +7, Algı +12, İkna +8, Gizlilik +6', bagisik: 'zehir', durumBagisik: 'zehirlenmiş', duyu: 'kör görüş 60 ft, karanlık görüş 120 ft, pasif Algı 22', dil: 'Ortak, Ejder dili' },
  [['Amfibi', 'Havada ve suda nefes alır.'], EFSANEVI(), EFSANEVI_EYLEM('Algılama, Kuyruk saldırısı, Kanat Çırpma (2 eylem: KZ 19 ÇEV, 2d6+6 ezici ve yere düşme).')],
  [['Çoklu Saldırı', 'Ürkütücü Heybet, ardından bir ısırık ve iki pençe.'], ['Isırık', 'Yakın dövüş, 10 ft.', 11, '2d10+6 delici & 2d6 zehir'], ['Pençe', 'Yakın dövüş, 5 ft.', 11, '2d6+6 kesici'], ['Kuyruk', 'Yakın dövüş, 15 ft.', 11, '2d8+6 ezici'],
    ['Ürkütücü Heybet', '120 ft içindeki düşmanlar KZ 16 BİL kurtarmasında başarısızsa 1 dakika korkar.'], ['Zehir Nefesi (5–6 ile yenilenir)', '60 ft koni; KZ 18 DAY kurtarması: başarısızsa 16d6 zehir, başarılıysa yarısı.', null, '16d6 zehir']]);

const YARATIK_BUL = Object.fromEntries(YARATIKLAR.map(y => [y.ad, y]));
