/* 5.5 (2024) sınıfları ve alt sınıfları: kısa Türkçe özetler. 2014 tablosu (SINIFLAR) olduğu gibi kalır;
   sınıf bilgisi her yerde sinifTablo(ch) ile alınır. Sınıf ve ortak alt sınıf kimlikleri iki sürümde aynıdır. */
'use strict';

const S24_TAM = [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22];
const S24_YARIM = [2, 3, 4, 5, 6, 6, 7, 7, 9, 9, 10, 10, 11, 11, 12, 12, 14, 14, 15, 15];
const S24_KADEME = (sv, L) => L.reduce((n, [l, x]) => (sv >= l ? x : n), 0);
const s24SV = (s, id) => (s.sinifSv ? s.sinifSv(id) : s.seviye);
const S24_HAFIF = SILAHLAR.filter(w => w.kat === 'martial' && w.ozl.includes('light')).map(w => w.id);
const S24_CEVIK = SILAHLAR.filter(w => w.kat === 'martial' && (w.ozl.includes('light') || w.ozl.includes('finesse'))).map(w => w.id);
const S24_STIL = ['archery', 'blind', 'defense', 'dueling', 'gwf', 'interception', 'protection', 'thrown', 'twf', 'unarmed'];
const S24_STIL_OZ = (ek = '') => s => `${s.stil ? s.stil.ad + ': ' + (s.stil.aciklama24 || s.stil.aciklama) : 'Bir savaş stili hüneri seçer.'}${ek}`;
const s24KZ = (s, y) => 8 + s.pb + s.mod[y];
const s24Art = n => Math.max(1, n);

Object.assign(SAVAS_STILLERI, {
  blind: { ad: 'Kör Dövüş', aciklama: '10 ft kör görüş: bu mesafede görünmez ve karanlıktakileri görürsün.', kural: '2024' },
  interception: { ad: 'Araya Girme', aciklama: 'Kalkan ya da silah tutarken 5 ft içindeki birine gelen hasarı tepkiyle 1d10 + yeterlilik bonusu azaltırsın.', kural: '2024' },
  thrown: { ad: 'Fırlatma', aciklama: 'Fırlatılan silahlarla menzilli saldırıda hasara +2.', kural: '2024' },
  unarmed: { ad: 'Silahsız Dövüş', aciklama: 'Silahsız vuruş 1d6 + GÜÇ (ellerin boşsa 1d8); tuttuğun yaratığa tur başında 1d4 ezme.', kural: '2024' },
  blessed: { ad: 'Kutsal Savaşçı', aciklama: 'Ruhban listesinden 2 cantrip öğrenirsin (KAR ile).', kural: '2024' },
  druidic: { ad: 'Druid Savaşçı', aciklama: 'Druid listesinden 2 cantrip öğrenirsin (BİL ile).', kural: '2024' },
});
SAVAS_STILLERI.gwf.aciklama24 = 'İki elli/çok yönlü silahı iki elle kullanırken hasar zarındaki 1 ve 2\'ler 3 sayılır.';
SAVAS_STILLERI.protection.aciklama24 = 'Kalkan tutarken 5 ft içindeki müttefikine yapılan saldırıya tepkiyle dezavantaj verirsin; müttefik sana yakın kaldıkça sıradaki turuna dek ona yapılan tüm saldırılar dezavantajlı.';

const S24 = (id, ek) => Object.assign({}, SINIFLAR[id], { altSinifSeviye: 3, kural: '2024' }, ek);
const NIMET = [19, 'Epik Nimet', 'Bir epik nimet hüneri ya da uygun olduğun başka bir hüner alırsın.'];

const SINIFLAR24 = {
  barbarian: S24('barbarian', {
    altSinifAd: 'Barbar Yolu', ekBeceri: [[3, 1]],
    ozellikler: [
      [1, 'Öfke', s => `Bonus eylem, ağır zırhsız: ezme/delme/kesme direnci, GÜÇ kontrol ve kurtarmalarında avantaj, GÜÇ saldırılarında hasar +${S24_KADEME(s.seviye, [[1, 2], [9, 3], [16, 4]])}. Büyü yapamaz, konsantre olamazsın. Bir sonraki turunun sonuna dek sürer; saldırarak, kurtarma attırarak ya da bonus eylemle uzatılır (en çok 10 dk). Kısa dinlenmede 1, uzun dinlenmede tüm hakların döner.`],
      [1, 'Zırhsız Savunma', 'Zırhsızken ZS = 10 + ÇEV + DAY (kalkan kullanılabilir).'],
      [2, 'Tehlike Sezgisi', 'Etkisiz değilken ÇEV kurtarmalarında avantaj.'],
      [2, 'Pervasız Saldırı', 'Turundaki ilk saldırıda: sıradaki turuna dek GÜÇ saldırıların avantajlı, sana yapılan saldırılar da avantajlı.'],
      [3, 'İlkel Bilgi', 'Barbar listesinden bir beceri daha. Öfkeliyken Akrobasi, Gözdağı, Algı, Gizlilik ve Hayatta Kalma kontrollerini GÜÇ ile yapabilirsin.'],
      [5, 'Ek Saldırı', 'Saldırı eyleminde iki kez saldırırsın.'],
      [5, 'Hızlı Hareket', 'Ağır zırh giymiyorken hız +10 ft.'],
      [7, 'Yabani İçgüdü', 'İnisiyatifte avantaj.'],
      [7, 'İçgüdüsel Atılış', 'Öfkeye girerken hızının yarısı kadar hareket edebilirsin.'],
      [9, 'Vahşi Darbe', s => `Pervasız Saldırıda bir GÜÇ saldırısının avantajından vazgeç: isabet ederse +${s.seviye >= 17 ? '2d10 ve iki farklı etki' : '1d10 ve bir etki'}: 15 ft it ve ardından yaklaş; ya da hedefin hızı 15 ft azalır.`],
      [11, 'Amansız Öfke', s => `Öfkeliyken 0 CP'ye düşersen KZ 10 DAY kurtarması (her kullanımda +5): başarırsan CP'n ${2 * s.seviye} olur.`],
      [13, 'Gelişmiş Vahşi Darbe', 'Yeni etkiler: hedefin sıradaki kurtarması dezavantajlı olur ve fırsat saldırısı yapamaz; ya da ona yapılacak bir sonraki başka saldırı +5 alır.'],
      [15, 'Sürekli Öfke', 'İnisiyatif atınca tüm öfke haklarını geri alabilirsin (uzun dinlenmede bir kez). Öfken uzatma gerekmeden 10 dk sürer.'],
      [18, 'Boyun Eğmez Kudret', 'GÜÇ kontrol ya da kurtarman GÜÇ puanından düşükse puanını kullanırsın.'],
      NIMET, [20, 'İlkel Şampiyon', 'GÜÇ ve DAY +4 (en çok 25).'],
    ],
    altsiniflar: {
      berserker: { ad: 'Çılgın Savaşçı Yolu', en: 'Path of the Berserker', ozellikler: [
        [3, 'Çılgınlık', s => `Öfkeliyken Pervasız Saldırı yaparsan turunda GÜÇ ile vurduğun ilk hedefe +${S24_KADEME(s.seviye, [[1, 2], [9, 3], [16, 4]])}d6 hasar.`],
        [6, 'Kör Öfke', 'Öfkeliyken Büyülenmiş ve Korkmuş olamazsın.'],
        [10, 'Misilleme', '5 ft içindeki biri sana hasar verince tepkiyle ona yakın saldırı yaparsın.'],
        [14, 'Göz Korkutan Duruş', s => `Bonus eylem: 30 ft içindeki seçtiğin yaratıklar KZ ${s24KZ(s, 'STR')} BİL kurtarması, başarısızsa 1 dk Korkmuş (tur sonunda yeniden atar). Uzun dinlenmede ya da bir öfke hakkı harcayarak yenilenir.`],
      ] },
      wildheart: { ad: 'Yaban Yüreği Yolu', en: 'Path of the Wild Heart', ozellikler: [
        [3, 'Hayvanlarla Konuşma', 'Beast Sense ve Speak with Animals büyülerini yalnızca ritüel olarak yaparsın.'],
        [3, 'Yabanın Öfkesi', 'Her öfkelendiğinde Ayı, Kartal ya da Kurt etkisini seçersin.'],
        [6, 'Yabanın Yüzü', 'Baykuş, Panter ya da Somon özelliğini seçersin; uzun dinlenmede değişir.'],
        [10, 'Doğayla Konuşma', 'Commune with Nature büyüsünü ritüel olarak yaparsın.'],
        [14, 'Yabanın Gücü', 'Her öfkelendiğinde Şahin, Aslan ya da Koç etkisini seçersin.'],
      ] },
      worldtree: { ad: 'Dünya Ağacı Yolu', en: 'Path of the World Tree', ozellikler: [
        [3, 'Ağacın Canlılığı', s => `Öfkelenince ${s.seviye} geçici CP. Öfkeliyken her turun başında 10 ft içindeki başka birine ${S24_KADEME(s.seviye, [[1, 2], [9, 3], [16, 4]])}d6 geçici CP verebilirsin.`],
        [6, 'Ağacın Dalları', s => `Öfkeliyken tepki: 30 ft içinde turuna başlayan yaratık KZ ${s24KZ(s, 'STR')} GÜÇ kurtarması; başarısızsa yanına ışınlanır ve hızını 0 yapabilirsin.`],
        [10, 'Döven Kökler', 'Turunda ağır ya da çok yönlü yakın silahların erimi +10 ft; İtme ya da Devirme ustalığını silahın kendi ustalığına ek olarak kullanabilirsin.'],
        [14, 'Ağaçta Yolculuk', 'Öfkelenince ve öfkeliyken bonus eylemle 60 ft ışınlanırsın; öfke başına bir kez 150 ft ve en çok 6 gönüllüyle.'],
      ] },
      zealot: { ad: 'Bağnaz Yolu', en: 'Path of the Zealot', ozellikler: [
        [3, 'İlahi Hiddet', s => `Öfkeliyken turunda ilk vurduğun hedefe +1d6+${Math.floor(s.seviye / 2)} nekrotik ya da ışıma.`],
        [3, 'Tanrıların Savaşçısı', s => `${S24_KADEME(s.seviye, [[3, 4], [6, 5], [12, 6], [17, 7]])} adet d12'lik havuz: bonus eylemle istediğin kadarını atıp iyileşirsin (uzun dinlenmede yenilenir).`],
        [6, 'Bağnaz Odak', 'Öfke başına bir kez başarısız kurtarmanı öfke hasar bonusu ekleyerek yeniden atarsın.'],
        [10, 'Coşturan Haykırış', 'Bonus eylem: 60 ft içinde en çok 10 kişi, sıradaki turunun başına dek saldırı ve kurtarmalarda avantaj. Uzun dinlenmede ya da bir öfke hakkıyla yenilenir.'],
        [14, 'Tanrıların Öfkesi', s => `Öfkelenince (uzun dinlenmede bir kez) 1 dk: uçuş, nekrotik/psişik/ışıma direnci; 30 ft içinde 0 CP'ye düşecek birini tepki ve bir öfke hakkıyla ${s.seviye} CP'ye getirirsin.`],
      ] },
    },
  }),

  bard: S24('bard', {
    silahlar: ['simple'], altSinifAd: 'Ozan Okulu', uzmanlik: [[2, 2], [9, 2]],
    buyu: { tur: 'full', yetenek: 'CHA', liste: 'B', hazirlik: 'known', cantrip: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4], bilinen: S24_TAM, odak: 'Müzik aleti', ekHarf: [10, 'CDW'] },
    herZaman: [[20, 'Power Word Heal'], [20, 'Power Word Kill']],
    ozellikler: [
      [1, 'Ozan İlhamı', s => `Bonus eylem, 60 ft: bir yaratığa d${S24_KADEME(s.seviye, [[1, 6], [5, 8], [10, 10], [15, 12]])} zarı ver; 1 saat içinde başarısız olduğu bir d20 testine ekler. KAR değiştiricin kadar kez.`],
      [2, 'Her İşten Anlar', 'Yeterli olmadığın becerilerle yapılan kontrollere yeterlilik bonusunun yarısı.'],
      [2, 'Uzmanlık', 'İki beceride çift yeterlilik bonusu; 9. seviyede iki tane daha.'],
      [5, 'İlham Pınarı', 'İlham hakların kısa dinlenmede de yenilenir; bir büyü yuvası harcayarak bir hak geri alabilirsin.'],
      [7, 'Karşı Ezgi', 'Tepki: 30 ft içinde sen ya da biri Büyülenme/Korkma kurtarmasını başaramayınca avantajla yeniden atar.'],
      [10, 'Büyülü Sırlar', 'Yeni hazırladığın büyüleri Ozan, Ruhban, Druid ve Büyücü (Wizard) listelerinden seçebilirsin; hepsi ozan büyüsü sayılır.'],
      [18, 'Üstün İlham', 'İnisiyatif atınca ilham hakların 2\'den azsa 2\'ye tamamlanır.'],
      NIMET, [20, 'Yaratılış Sözleri', 'Power Word Heal ve Power Word Kill her zaman hazır; 10 ft yakındaki ikinci bir hedefi de etkiler.'],
    ],
    altsiniflar: {
      dance: { ad: 'Dans Okulu', en: 'College of Dance', unarmored: 'dance', ozellikler: [
        [3, 'Göz Kamaştıran Adımlar', s => `Zırhsız ve kalkansızken: ZS = 10 + ÇEV + KAR; dans gösterilerinde avantaj; silahsız vuruşların ÇEV kullanır ve hasarı d${S24_KADEME(s.seviye, [[1, 6], [5, 8], [10, 10], [15, 12]])} + ÇEV; ilham harcadığın eylem, bonus eylem ya da tepkinin parçası olarak bir silahsız vuruş yaparsın.`],
        [6, 'Esinleyen Hareket', 'Tepki ve bir ilham: görebildiğin düşman turunu 5 ft yanında bitirince hızının yarısı kadar yürürsün, 30 ft içindeki bir müttefik de tepkisiyle yürür; fırsat saldırısı olmaz.'],
        [6, 'Uyumlu Ayaklar', 'İnisiyatif atınca bir ilham harcayıp zarı at: sen ve 30 ft içindeki müttefiklerin inisiyatifine eklenir.'],
        [14, 'Birlikte Kaçınma', 'ÇEV kurtarmasında yarı hasar yerine başarıda hiç, başarısızlıkta yarı hasar; 5 ft yanındakilerle paylaşırsın.'],
      ] },
      glamour: { ad: 'Cazibe Okulu', en: 'College of Glamour', buyuler24: { 3: ['Charm Person', 'Mirror Image'], 6: ['Command'] }, ozellikler: [
        [3, 'Kandıran Büyü', s => `Charm Person ve Mirror Image her zaman hazır. Yuvayla büyüleme/illüzyon büyüsü yapınca 60 ft içindeki biri KZ ${s24KZ(s, 'CHA')} BİL kurtarması, başarısızsa 1 dk Büyülenmiş ya da Korkmuş (tur sonunda yeniden atar). Uzun dinlenmede ya da bir ilhamla yenilenir.`],
        [3, 'İlham Pelerini', s => `Bonus eylem ve bir ilham: 60 ft içinde ${s24Art(s.mod.CHA)} kişi, zarın iki katı geçici CP alır ve tepkisiyle fırsat saldırısı almadan hareket eder.`],
        [6, 'Haşmet Pelerini', 'Bonus eylemle Command yaparsın ve 1 dk her tur yuvasız yinelersin; Büyülediklerin kurtarmayı kendiliğinden kaybeder. Uzun dinlenmede ya da 3.+ seviye yuvayla yenilenir.'],
        [14, 'Kırılmaz Haşmet', s => `Bonus eylem, 1 dk: turda sana ilk kez isabet eden saldırgan KZ ${s24KZ(s, 'CHA')} KAR kurtarması yapamazsa ıskalar. Kısa dinlenmede yenilenir.`],
      ] },
      lore: { ad: 'Bilgi Okulu', en: 'College of Lore', ekBeceri: [[3, 3]], ozellikler: [
        [3, 'Ek Yeterlilikler', 'Seçtiğin üç beceride yeterlilik.'],
        [3, 'Kesici Sözler', 'Tepki ve bir ilham: 60 ft içindeki birinin hasar zarından ya da başarılı kontrol/saldırı zarından ilham zarını düşersin.'],
        [6, 'Büyülü Keşifler', 'Ruhban, Druid ya da Büyücü listesinden 2 büyü her zaman hazır; hazırlık sayına girmez.'],
        [14, 'Eşsiz Beceri', 'Başarısız kontrol ya da saldırına bir ilham zarı eklersin; yine başarısızsa hak harcanmaz.'],
      ] },
      valor: { ad: 'Yiğitlik Okulu', en: 'College of Valor', zirhlar: ['medium', 'shield'], silahlar: ['martial'], ozellikler: [
        [3, 'Savaş İlhamı', 'İlham zarını alan, onu tepkiyle bir saldırıya karşı ZS\'ne ya da isabet eden saldırısının hasarına ekleyebilir.'],
        [3, 'Dövüş Eğitimi', 'Savaş silahları, orta zırh ve kalkan yeterliliği; silahını büyü odağı olarak kullanabilirsin.'],
        [6, 'Ek Saldırı', 'Saldırı eyleminde iki kez saldırırsın; birinin yerine cantrip yapabilirsin.'],
        [14, 'Savaş Büyüsü', 'Eylemle büyü yaptıktan sonra bonus eylemle bir silah saldırısı.'],
      ] },
    },
  }),

  cleric: S24('cleric', {
    altSinifAd: 'İlahi Alan',
    buyu: { tur: 'full', yetenek: 'WIS', liste: 'C', hazirlik: 'prepared', cantrip: [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5], hazir: S24_TAM, odak: 'Kutsal sembol' },
    ozellikler: [
      [1, 'İlahi Düzen', 'Koruyucu ya da Mucize Yaratan yolunu seçersin.'],
      [2, 'İlahi Kanal', s => `İlahi Kıvılcım ve Ölümsüzleri Kovma. ${S24_KADEME(s.seviye, [[2, 2], [6, 3], [18, 4]]) || 2} kez; kısa dinlenmede 1, uzun dinlenmede tümü döner.`],
      [2, 'İlahi Kıvılcım', s => `Eylem, 30 ft: ${S24_KADEME(s.seviye, [[1, 1], [7, 2], [13, 3], [18, 4]])}d8${s.mod.WIS >= 0 ? '+' : ''}${s.mod.WIS} iyileştir ya da DAY kurtarmasıyla (yarı) o kadar nekrotik/ışıma hasarı ver.`],
      [2, 'Ölümsüzleri Kovma', '30 ft içindeki seçtiğin ölümsüzler BİL kurtarması; başarısızsa 1 dk Korkmuş ve Etkisiz, senden kaçar (hasar alınca biter).'],
      [5, 'Ölümsüzleri Yakma', s => `Kovduğun ölümsüzler ${s24Art(s.mod.WIS)}d8 ışıma hasarı da alır; bu hasar kovmayı bitirmez.`],
      [7, 'Kutsanmış Vuruşlar', 'İlahi Vuruş ya da Güçlü Büyü seçeneğini alırsın.'],
      [10, 'İlahi Müdahale', 'Eylem: tepki gerektirmeyen, 5. seviyeye kadar bir ruhban büyüsünü yuvasız ve malzemesiz yaparsın (uzun dinlenmede bir kez).'],
      [14, 'Gelişmiş Kutsanmış Vuruşlar', s => `İlahi Vuruş 2d8 olur; ya da Güçlü Büyü ile hasar verince 60 ft içindeki birine ${2 * Math.max(0, s.mod.WIS)} geçici CP.`],
      NIMET, [20, 'Yüce İlahi Müdahale', 'İlahi Müdahale ile Wish seçebilirsin; o zaman 2d4 uzun dinlenme yeniden kullanamazsın.'],
    ],
    altsiniflar: {
      life: { ad: 'Yaşam Alanı', en: 'Life Domain', buyuler24: { 3: ['Aid', 'Bless', 'Cure Wounds', 'Lesser Restoration'], 5: ['Mass Healing Word', 'Revivify'], 7: ['Aura of Life', 'Death Ward'], 9: ['Greater Restoration', 'Mass Cure Wounds'] }, ozellikler: [
        [3, 'Yaşamın Müridi', 'Yuvayla iyileştirdiğin yaratık 2 + yuva seviyesi kadar fazladan CP alır.'],
        [3, 'Yaşamı Koru', s => `İlahi Kanal: 30 ft içindeki yaralılara ${5 * s.seviye} CP dağıtırsın (her biri en çok CP'sinin yarısına kadar).`],
        [6, 'Kutsanmış Şifacı', 'Yuvayla başkasını iyileştirince sen de 2 + yuva seviyesi kadar iyileşirsin.'],
        [17, 'Yüce Şifa', 'Büyü ya da İlahi Kanal ile iyileştirirken zarlar en yüksek değer sayılır.'],
      ] },
      light: { ad: 'Işık Alanı', en: 'Light Domain', buyuler24: { 3: ['Burning Hands', 'Faerie Fire', 'Scorching Ray', 'See Invisibility'], 5: ['Daylight', 'Fireball'], 7: ['Arcane Eye', 'Wall of Fire'], 9: ['Flame Strike', 'Scrying'] }, ozellikler: [
        [3, 'Şafağın Işıltısı', s => `İlahi Kanal: 30 ft içindeki seçtiğin yaratıklar DAY kurtarması, 2d10+${s.seviye} ışıma (başarıda yarı); büyülü karanlık dağılır.`],
        [3, 'Koruyucu Parlama', s => `Tepki: 30 ft içindeki birinin saldırısına dezavantaj; ${s24Art(s.mod.WIS)} kez.`],
        [6, 'Gelişmiş Koruyucu Parlama', s => `Haklar kısa dinlenmede de yenilenir; saldırının hedefi 2d6+${Math.max(0, s.mod.WIS)} geçici CP alır.`],
        [17, 'Işık Tacı', 'Eylem, 1 dk: 60 ft gün ışığı; içindeki düşmanlar Şafağın Işıltısı ile ateş/ışıma büyülerine karşı kurtarmada dezavantajlı.'],
      ] },
      trickery: { ad: 'Hilekârlık Alanı', en: 'Trickery Domain', buyuler24: { 3: ['Charm Person', 'Disguise Self', 'Invisibility', 'Pass without Trace'], 5: ['Hypnotic Pattern', 'Nondetection'], 7: ['Confusion', 'Dimension Door'], 9: ['Dominate Person', 'Modify Memory'] }, ozellikler: [
        [3, 'Hilebazın Lütfu', 'Eylem: sen ya da 30 ft içindeki gönüllü biri uzun dinlenmene dek Gizlilik kontrollerinde avantajlı.'],
        [3, 'İkizini Çağır', 'İlahi Kanal, bonus eylem, 1 dk: 30 ft içinde illüzyon kopyan belirir; büyülerini onun yerinden yapabilir, ikiniz bir düşmanın 5 ft yanındayken ona avantajla saldırırsın.'],
        [6, 'Hilebazın Yer Değişimi', 'Kopyayı yarattığında ya da oynattığında onunla yer değiştirebilirsin.'],
        [17, 'Gelişmiş İkiz', s => `Müttefiklerin de kopyanın dikkat dağıtmasından yararlanır; kopya bitince yanındaki biri ${s.seviye} CP iyileşir.`],
      ] },
      war: { ad: 'Savaş Alanı', en: 'War Domain', buyuler24: { 3: ['Guiding Bolt', 'Magic Weapon', 'Shield of Faith', 'Spiritual Weapon'], 5: ["Crusader's Mantle", 'Spirit Guardians'], 7: ['Fire Shield', 'Freedom of Movement'], 9: ['Hold Monster', 'Steel Wind Strike'] }, ozellikler: [
        [3, 'Rehber Vuruş', 'İlahi Kanal: sen ya da 30 ft içindeki bir müttefik (tepkiyle) ıskaladığında saldırı zarına +10.'],
        [3, 'Savaş Rahibi', s => `Bonus eylemle bir silah saldırısı ya da silahsız vuruş; ${s24Art(s.mod.WIS)} kez, kısa ya da uzun dinlenmede yenilenir.`],
        [6, 'Savaş Tanrısının Lütfu', 'İlahi Kanal ile Shield of Faith ya da Spiritual Weapon yaparsın: yuvasız ve konsantrasyonsuz, 1 dk.'],
        [17, 'Savaşın Avatarı', 'Ezme, delme ve kesme hasarına direnç.'],
      ] },
    },
  }),

  druid: S24('druid', {
    zirhlar: ['light', 'shield'], silahlar: ['simple'], altSinifAd: 'Druid Çemberi',
    buyu: { tur: 'full', yetenek: 'WIS', liste: 'D', hazirlik: 'prepared', cantrip: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4], hazir: S24_TAM, odak: 'Druid odağı' },
    herZaman: [[1, 'Speak with Animals']],
    ozellikler: [
      [1, 'Druidce', 'Druidlerin gizli dili; Speak with Animals her zaman hazır.'],
      [1, 'İlkel Düzen', 'Büyü Bilgesi ya da Bekçi yolunu seçersin.'],
      [2, 'Vahşi Biçim', s => `Bonus eylemle bildiğin bir hayvana dönüşürsün; kendi CP'n kalır, ${s.seviye} geçici CP alırsın. En çok KD ${s.seviye >= 8 ? '1 (uçabilir)' : s.seviye >= 4 ? '1/2' : '1/4'}; ${S24_KADEME(s.seviye, [[1, 4], [4, 6], [8, 8]])} biçim bilirsin. Kısa dinlenmede 1, uzun dinlenmede tüm haklar döner.`],
      [2, 'Yaban Yoldaşı', 'Bir büyü yuvası ya da Vahşi Biçim hakkıyla Find Familiar yaparsın (peri; uzun dinlenmede kaybolur).'],
      [5, 'Vahşi Toparlanma', 'Vahşi Biçim hakkın yoksa turda bir kez yuva harcayıp 1 hak alırsın; uzun dinlenmede bir kez 1 hakkı 1. seviye yuvaya çevirirsin.'],
      [7, 'Element Öfkesi', 'Güçlü Büyü ya da İlkel Vuruş seçeneğini alırsın.'],
      [15, 'Gelişmiş Element Öfkesi', 'İlkel Vuruş 2d8 olur; ya da 10 ft+ menzilli druid cantriplerinin menzili 300 ft artar.'],
      [18, 'Hayvan Büyüleri', 'Vahşi Biçimdeyken büyü yapabilirsin (ücretli malzemeliler hariç).'],
      NIMET, [20, 'Baş Druid', 'İnisiyatif atınca Vahşi Biçim hakkın yoksa 1 kazanırsın; hakları 2 büyü seviyesi değerinde yuvaya çevirebilirsin (uzun dinlenmede bir kez); çok yavaş yaşlanırsın.'],
    ],
    altsiniflar: {
      land: { ad: 'Toprak Çemberi', en: 'Circle of the Land', araziSecimi: true, ozellikler: [
        [3, 'Çember Büyüleri', 'Uzun dinlenmede bir arazi seçersin; onun büyüleri her zaman hazır olur.'],
        [3, 'Toprağın Yardımı', s => `Vahşi Biçim hakkı, eylem: 60 ft içinde 10 ft yarıçap; seçtiğin düşmanlar DAY kurtarması ${S24_KADEME(s.seviye, [[1, 2], [10, 3], [14, 4]])}d6 nekrotik (yarı), biri aynı zar kadar iyileşir.`],
        [6, 'Doğal Toparlanma', s => `Bir çember büyüsünü yuvasız yaparsın; kısa dinlenmede toplam ${Math.ceil(s.seviye / 2)} seviyelik (en çok 5. sv) yuva geri alırsın. İkisi de uzun dinlenmede yenilenir.`],
        [10, 'Doğanın Koruması', 'Zehirlenmiş olamazsın; araziye göre direnç: Kurak ateş, Kutup soğuk, Ilıman yıldırım, Tropik zehir.'],
        [14, 'Doğanın Sığınağı', 'Vahşi Biçim hakkı: 15 ft küplük hayalet ağaçlık, 1 dk; içinde sen ve müttefiklerin yarım siper ve arazi direncini alır.'],
      ] },
      moon: { ad: 'Ay Çemberi', en: 'Circle of the Moon', buyuler24: { 3: ['Cure Wounds', 'Moonbeam', 'Starry Wisp'], 5: ['Conjure Animals'], 7: ['Fount of Moonlight'], 9: ['Mass Cure Wounds'] }, ozellikler: [
        [3, 'Çember Biçimleri', s => `Biçimlerin en çok KD ${Math.max(1, Math.floor(s.seviye / 3))}; biçimde ZS en az ${13 + s.mod.WIS}, geçici CP ${3 * s.seviye}.`],
        [3, 'Ay Büyüleri', 'Çember büyülerin her zaman hazır ve biçimdeyken yapılabilir.'],
        [6, 'Gelişmiş Çember Biçimleri', 'Biçimde saldırıların ışıma hasarı verebilir; DAY kurtarmalarına BİL eklenir.'],
        [10, 'Ay Işığı Adımı', s => `Bonus eylem: 30 ft ışınlan, bu turki sıradaki saldırın avantajlı. ${s24Art(s.mod.WIS)} kez; 2.+ seviye yuvayla yenilenir.`],
        [14, 'Ay Biçimi', 'Biçimde turda bir kez +2d10 ışıma hasarı; Ay Işığı Adımı ile bir müttefiki de götürebilirsin.'],
      ] },
      sea: { ad: 'Deniz Çemberi', en: 'Circle of the Sea', buyuler24: { 3: ['Fog Cloud', 'Gust of Wind', 'Ray of Frost', 'Shatter', 'Thunderwave'], 5: ['Lightning Bolt', 'Water Breathing'], 7: ['Control Water', 'Ice Storm'], 9: ['Conjure Elemental', 'Hold Monster'] }, ozellikler: [
        [3, 'Denizin Gazabı', s => `Vahşi Biçim hakkı, bonus eylem, 10 dk: ${s.seviye >= 6 ? 10 : 5} ft serpinti; açarken ve sonraki turlarda bonus eylemle içindeki biri DAY kurtarması, başarısızsa ${s24Art(s.mod.WIS)}d6 soğuk ve 15 ft itilir.`],
        [6, 'Suya Yakınlık', 'Serpinti 10 ft olur; yüzme hızın yürüme hızına eşit.'],
        [10, 'Fırtınadan Doğan', 'Serpinti sürerken uçma hızı ile soğuk, yıldırım ve gök gürültüsü direnci.'],
        [14, 'Okyanusun Armağanı', 'Serpintiyi 60 ft içindeki bir gönüllüye verirsin; iki hak harcarsan ikinizde birden olur.'],
      ] },
      stars: { ad: 'Yıldızlar Çemberi', en: 'Circle of the Stars', buyuler24: { 3: ['Guidance', 'Guiding Bolt'] }, ozellikler: [
        [3, 'Yıldız Haritası', s => `Guidance ve Guiding Bolt her zaman hazır; Guiding Bolt'u ${s24Art(s.mod.WIS)} kez yuvasız yaparsın.`],
        [3, 'Yıldızlı Biçim', s => `Vahşi Biçim hakkı, bonus eylem, 10 dk: Okçu (bonus eylemle büyü saldırısı ${s.seviye >= 10 ? 2 : 1}d8+BİL ışıma), Kadeh (yuvayla iyileştirince biri ${s.seviye >= 10 ? 2 : 1}d8+BİL CP) ya da Ejder (ZEK/BİL kontrolü ve konsantrasyonda 9 ve altı 10 sayılır).`],
        [6, 'Kozmik Alamet', s => `Uzun dinlenmede zar at. Çift: tepkiyle 30 ft içindeki bir d20 testine +1d6; tek: −1d6. ${s24Art(s.mod.WIS)} kez.`],
        [10, 'Parıldayan Takımyıldızlar', 'Yıldızlı Biçim güçlenir (2d8; Ejder ile 20 ft uçuş); her tur başında takımyıldızını değiştirebilirsin.'],
        [14, 'Yıldızlarla Dolu', 'Yıldızlı Biçimde ezme, delme ve kesme direnci.'],
      ] },
    },
  }),

  fighter: S24('fighter', {
    beceriListesi: ['acrobatics', 'animal', 'athletics', 'history', 'insight', 'intimidation', 'persuasion', 'perception', 'survival'],
    altSinifAd: 'Savaşçı Alt Sınıfı', savasStili: { seviye: 1, liste: S24_STIL },
    ozellikler: [
      [1, 'Savaş Stili', S24_STIL_OZ(' Her savaşçı seviyesinde değiştirilebilir.')],
      [1, 'İkinci Nefes', s => `Bonus eylem: 1d10+${s.seviye} CP. ${S24_KADEME(s.seviye, [[1, 2], [4, 3], [10, 4]])} kez; kısa dinlenmede 1, uzun dinlenmede tümü döner.`],
      [2, 'Eylem Atılımı', s => `Turunda bir ek eylem (Büyü eylemi hariç)${s.seviye >= 17 ? '; iki kez, ama turda bir' : ''}. Kısa dinlenmede yenilenir.`],
      [2, 'Taktik Zekâ', 'Başarısız bir yetenek kontrolüne İkinci Nefes hakkı harcayıp 1d10 eklersin; yine başarısızsa hak harcanmaz.'],
      [5, 'Ek Saldırı', s => `Saldırı eyleminde ${s.seviye >= 20 ? 4 : s.seviye >= 11 ? 3 : 2} kez saldırırsın.`],
      [5, 'Taktik Kayma', 'İkinci Nefes kullanınca fırsat saldırısı almadan hızının yarısı kadar hareket edersin.'],
      [9, 'Yılmaz', s => `Başarısız kurtarmanı +${s.seviye} ekleyerek yeniden atarsın; ${S24_KADEME(s.seviye, [[1, 1], [13, 2], [17, 3]])} kez, uzun dinlenmede yenilenir.`],
      [9, 'Taktik Ustalık', 'Ustalaştığın silahla saldırırken ustalığın yerine İtme, Zayıflatma ya da Yavaşlatma kullanabilirsin.'],
      [13, 'Rakibi Okuma', 'Iskaladığın yaratığa sıradaki turunun sonuna dek yapacağın bir sonraki saldırı avantajlı.'],
      NIMET,
    ],
    altsiniflar: {
      champion: { ad: 'Şampiyon', en: 'Champion', ozellikler: [
        [3, 'Gelişmiş Kritik', s => `Silah ve silahsız saldırıların ${s.seviye >= 15 ? '18–20' : '19–20'} ile kritik vurur.`],
        [3, 'Üstün Atlet', 'İnisiyatif ve Atletizmde avantaj; kritikten sonra fırsat saldırısı almadan hızının yarısı kadar hareket.'],
        [7, 'Ek Savaş Stili', s => `${s.stil2 ? s.stil2.ad + ': ' + (s.stil2.aciklama24 || s.stil2.aciklama) : 'İkinci bir savaş stili seçersin.'}`],
        [10, 'Kahraman Savaşçı', 'Savaşta turuna başlarken Kahramanca İlhamın yoksa kendine verirsin.'],
        [15, 'Üstün Kritik', 'Kritik aralığın 18–20.'],
        [18, 'Hayatta Kalan', s => `Ölüm kurtarmalarında avantaj, 18–20 doğal 20 sayılır. CP'n yarı ya da altındaysa (0 değilse) tur başında ${5 + s.mod.CON} iyileşirsin.`],
      ] },
      battlemaster: { ad: 'Savaş Ustası', en: 'Battle Master', ekBeceriListe: ['acrobatics', 'animal', 'athletics', 'history', 'insight', 'intimidation', 'persuasion', 'perception', 'survival'], araclar: ['Bir zanaatkâr aleti'], ozellikler: [
        [3, 'Savaş Üstünlüğü', s => `${S24_KADEME(s.seviye, [[3, 4], [7, 5], [15, 6]]) || 4} üstünlük zarı (d${S24_KADEME(s.seviye, [[1, 8], [10, 10], [18, 12]])}); manevralarda harcanır, kısa dinlenmede yenilenir.`],
        [3, 'Savaş Öğrencisi', 'Bir zanaatkâr aleti ve savaşçı listesinden bir beceri.'],
        [7, 'Düşmanını Tanı', 'Bonus eylem: 30 ft içindeki yaratığın bağışıklık, direnç ve zaaflarını öğrenirsin. Uzun dinlenmede ya da bir üstünlük zarıyla yenilenir.'],
        [15, 'Amansız', 'Turda bir kez manevrada üstünlük zarı harcamak yerine d8 atarsın.'],
      ] },
      eldritch: { ad: 'Büyülü Şövalye', en: 'Eldritch Knight',
        buyu: { tur: 'third', yetenek: 'INT', liste: 'W', hazirlik: 'known', cantrip: [0, 0, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3], bilinen: [0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13], odak: 'Arkana odağı' }, ozellikler: [
        [3, 'Büyü Yapma', 'Büyücü (Wizard) listesinden ZEK ile büyü; okul sınırı yok.'],
        [3, 'Savaş Bağı', 'İki silaha kadar bağlanırsın: elinden düşürülemez, bonus eylemle eline ışınlanır.'],
        [7, 'Savaş Büyüsü', 'Saldırı eyleminde saldırılarından birinin yerine bir büyücü cantripi yaparsın.'],
        [10, 'Gizemli Darbe', 'Silahla vurduğun yaratık, sıradaki turunun sonuna dek büyüne karşı ilk kurtarmasında dezavantajlı.'],
        [15, 'Arkana Hücumu', 'Eylem Atılımı kullanınca 30 ft ışınlanırsın.'],
        [18, 'Gelişmiş Savaş Büyüsü', 'Saldırılarından ikisinin yerine 1.–2. seviye bir büyücü büyüsü yaparsın.'],
      ] },
      psiwarrior: { ad: 'Psi Savaşçısı', en: 'Psi Warrior', ozellikler: [
        [3, 'Psionik Güç', s => `${S24_KADEME(s.seviye, S24_PSI_N) || 4} psionik enerji zarı (d${S24_KADEME(s.seviye, S24_PSI_D) || 6}); kısa dinlenmede 1, uzun dinlenmede tümü. Koruyucu Alan: tepkiyle 30 ft içindeki hasarı zar + ZEK azalt. Psionik Darbe: turda bir isabete zar + ZEK güç hasarı. Telekinetik Hareket: Büyük ya da daha küçük bir şeyi 30 ft taşı.`],
        [7, 'Telekinetik Usta', s => `Bir zar harcamadan (kısa dinlenmede bir) ya da zarla iki kat hızda uçarsın. Psionik Darbede hedef KZ ${s24KZ(s, 'INT')} GÜÇ kurtarması yapamazsa Yerde ya da 10 ft itilir.`],
        [10, 'Korunan Zihin', 'Psişik direnç; tur başında bir zar harcayıp üstündeki Büyülenmiş ve Korkmuş etkilerini bitirirsin.'],
        [15, 'Güç Siperi', s => `Bonus eylem, 1 dk: 30 ft içindeki ${s24Art(s.mod.INT)} yaratık yarım siper alır. Uzun dinlenmede ya da bir zarla yenilenir.`],
        [18, 'Telekinezi Ustası', 'Telekinesis yuvasız ve malzemesiz (ZEK); sürerken bonus eylemle bir silah saldırısı. Uzun dinlenmede ya da bir zarla yenilenir.'],
      ] },
    },
  }),

  monk: S24('monk', {
    silahlar: ['simple', ...S24_HAFIF], altSinifAd: 'Keşiş Alt Sınıfı', araclar: ['Bir zanaatkâr aleti veya müzik aleti'],
    ozellikler: [
      [1, 'Dövüş Sanatları', s => `Silahsız vuruş ve keşiş silahlarında ÇEV ve d${S24_KADEME(s.seviye, [[1, 6], [5, 8], [11, 10], [17, 12]])}; bonus eylemle bir silahsız vuruş (saldırı eylemi şart değil). Zırhsız ve kalkansız.`],
      [1, 'Zırhsız Savunma', 'Zırhsız ve kalkansızken ZS = 10 + ÇEV + BİL.'],
      [2, 'Keşiş Odağı', s => `${s.seviye} odak puanı, kısa dinlenmede yenilenir. Darbe Yağmuru (1): bonus eylemle ${s.seviye >= 10 ? 'üç' : 'iki'} silahsız vuruş. Sabırlı Savunma: bonus eylemle Geri Çekilme; 1 puanla Kaçınma da. Rüzgâr Adımı: bonus eylemle Atılma; 1 puanla Geri Çekilme ve iki kat atlama da.`],
      [2, 'Zırhsız Hareket', s => `Zırhsız ve kalkansızken hız +${S24_KADEME(s.seviye, [[2, 10], [6, 15], [10, 20], [14, 25], [18, 30]]) || 10} ft; 9. seviyede dik yüzey ve su üstünde yürürsün.`],
      [2, 'Olağanüstü Metabolizma', s => `İnisiyatif atınca tüm odak puanlarını geri alır ve dövüş zarı + ${s.seviye} CP iyileşirsin (uzun dinlenmede bir kez).`],
      [3, 'Saldırı Saptırma', s => `Tepki: ${s.seviye >= 13 ? 'herhangi bir türdeki' : 'ezme, delme ya da kesme'} saldırı hasarını 1d10+${s.mod.DEX + s.seviye} azaltırsın; 0'a inerse 1 puanla başka birine yönlendir: KZ ${s24KZ(s, 'WIS')} ÇEV kurtarması, 2 dövüş zarı + ÇEV.`],
      [4, 'Yavaş Düşüş', s => `Tepkiyle düşme hasarı ${5 * s.seviye} azalır.`],
      [5, 'Ek Saldırı', 'Saldırı eyleminde iki kez saldırırsın.'],
      [5, 'Sersemletici Darbe', s => `Turda bir kez, isabette 1 puan: KZ ${s24KZ(s, 'WIS')} DAY kurtarması; başarısızsa sıradaki turunun başına dek Sersemlemiş, başarırsa hızı yarılanır ve ona sıradaki saldırı avantajlı.`],
      [6, 'Güçlendirilmiş Vuruşlar', 'Silahsız vuruşların güç hasarı verebilir.'],
      [7, 'Kaçınma', 'ÇEV kurtarmasında yarı hasar yerine başarıda hiç, başarısızlıkta yarı hasar.'],
      [10, 'Yükselmiş Odak', 'Darbe Yağmuru üç vuruş olur; Sabırlı Savunma 2 dövüş zarı geçici CP verir; Rüzgâr Adımında bir gönüllüyü yanında götürürsün.'],
      [10, 'Kendini Arındırma', 'Tur sonunda üstündeki Büyülenmiş, Korkmuş ya da Zehirlenmiş durumlarından birini atarsın; aç ve susuz kalmak yorgunluk vermez.'],
      [13, 'Enerji Saptırma', 'Saldırı Saptırma her hasar türünde çalışır.'],
      [14, 'Sarsılmaz Disiplin', 'Tüm kurtarmalarda yeterlilik; başarısız kurtarmayı 1 puanla yeniden atarsın.'],
      [15, 'Kusursuz Odak', 'İnisiyatif atınca (Olağanüstü Metabolizma kullanmazsan) puanın 4\'ten azsa 4 olur.'],
      [18, 'Üstün Savunma', 'Tur başında 3 puan: 1 dk güç dışındaki tüm hasarlara direnç.'],
      NIMET, [20, 'Beden ve Zihin', 'ÇEV ve BİL +4 (en çok 25).'],
    ],
    altsiniflar: {
      mercy: { ad: 'Merhamet Savaşçısı', en: 'Warrior of Mercy', beceriler: ['insight', 'medicine'], araclar: ['Şifalı ot kiti'], ozellikler: [
        [3, 'Zarar Eli', s => `Turda bir kez silahsız isabette 1 puan: dövüş zarı + ${s.mod.WIS} nekrotik.${s.seviye >= 6 ? ' Hedef sıradaki turunun sonuna dek Zehirlenmiş olur.' : ''}`],
        [3, 'Şifa Eli', s => `Eylemle ya da Darbe Yağmurunun bir vuruşu yerine 1 puan: dövüş zarı + ${s.mod.WIS} CP.${s.seviye >= 6 ? ' Kör, Sağır, Felçli, Zehirlenmiş ya da Sersemlemiş durumlarından birini de bitirir.' : ''}`],
        [3, 'Merhamet Araçları', 'Sezgi, Tıp ve şifalı ot kitinde yeterlilik.'],
        [6, 'Hekimin Dokunuşu', 'Zarar Eli zehirler, Şifa Eli bir durumu bitirir.'],
        [11, 'Şifa ve Zarar Yağmuru', s => `Darbe Yağmurundaki her vuruşu Şifa Eli yapabilir, bir vuruşta puansız Zarar Eli kullanırsın; uzun dinlenmede ${s24Art(s.mod.WIS)} kez.`],
        [17, 'Yüce Merhamet Eli', s => `Eylem ve 5 puan: son 24 saatte ölmüş birini 4d10+${s.mod.WIS} CP ile diriltirsin (uzun dinlenmede bir kez).`],
      ] },
      shadow: { ad: 'Gölge Savaşçısı', en: 'Warrior of Shadow', bonusCantrip: 'Minor Illusion', ozellikler: [
        [3, 'Gölge Sanatları', '1 puanla Darkness yaparsın, içini görür ve her tur 60 ft taşırsın; 60 ft karanlık görüş (varsa +60); Minor Illusion bilirsin.'],
        [6, 'Gölge Adımı', 'Bonus eylem: loş ışık ya da karanlıktan 60 ft içindeki başka bir loş yere ışınlan; bu turki sıradaki yakın saldırın avantajlı.'],
        [11, 'Gelişmiş Gölge Adımı', '1 puanla ışık şartı olmadan ışınlanır ve aynı bonus eylemde bir silahsız vuruş yaparsın.'],
        [17, 'Gölge Pelerini', 'Eylem ve 3 puan, loş ışık ya da karanlıkta, 1 dk: Görünmez olur, varlıkların içinden geçer ve Darbe Yağmurunu puansız kullanırsın.'],
      ] },
      elements: { ad: 'Elementlerin Savaşçısı', en: 'Warrior of the Elements', ozellikler: [
        [3, 'Element Uyumu', s => `Tur başında 1 puan, 10 dk: silahsız vuruşların erimi +10 ft, hasarı asit/soğuk/ateş/yıldırım/gök gürültüsü olabilir; o zaman hedef KZ ${s24KZ(s, 'WIS')} GÜÇ kurtarması yapamazsa 10 ft oynatırsın.`],
        [3, 'Elementleri Biçimlendir', 'Elementalism cantripini bilirsin.'],
        [6, 'Element Patlaması', s => `Eylem ve 2 puan: 120 ft içinde 20 ft yarıçap, KZ ${s24KZ(s, 'WIS')} ÇEV kurtarması, 3 dövüş zarı element hasarı (başarıda yarı).`],
        [11, 'Elementlerin Adımı', 'Element Uyumu sürerken uçma ve yüzme hızın yürüme hızına eşit.'],
        [17, 'Element Zirvesi', 'Element Uyumu sürerken seçtiğin türe direnç; Rüzgâr Adımında hız +20 ve yanından geçtiklerine dövüş zarı hasar; turda bir vuruşa ek dövüş zarı.'],
      ] },
      openhand: { ad: 'Açık El Savaşçısı', en: 'Warrior of the Open Hand', ozellikler: [
        [3, 'Açık El Tekniği', s => `Darbe Yağmuru isabetinde birini uygula: fırsat saldırısı yapamaz; KZ ${s24KZ(s, 'WIS')} GÜÇ kurtarması ya da 15 ft itilir; ÇEV kurtarması ya da Yerde.`],
        [6, 'Beden Bütünlüğü', s => `Bonus eylem: dövüş zarı + ${s.mod.WIS} CP; ${s24Art(s.mod.WIS)} kez, uzun dinlenmede yenilenir.`],
        [11, 'Seri Adım', 'Rüzgâr Adımı dışında bir bonus eylem kullanınca hemen ardından Rüzgâr Adımını da kullanırsın.'],
        [17, 'Titreyen Avuç', s => `Silahsız isabette 4 puan: titreşim yerleştir. Sonra eylemle tetikle: KZ ${s24KZ(s, 'WIS')} DAY kurtarması, 10d12 güç (başarıda yarı).`],
      ] },
    },
  }),

  paladin: S24('paladin', {
    altSinifAd: 'Paladin Yemini', savasStili: { seviye: 2, liste: [...S24_STIL, 'blessed'] },
    buyu: { tur: 'half', yetenek: 'CHA', liste: 'P', hazirlik: 'prepared', cantrip: null, hazir: S24_YARIM, odak: 'Kutsal sembol' },
    herZaman: [[2, 'Divine Smite'], [5, 'Find Steed']],
    ozellikler: [
      [1, 'Şifalı Eller', s => `Bonus eylem: ${5 * s.seviye} CP'lik havuzdan dokunarak iyileştir; 5 CP harcayıp Zehirlenmiş durumunu bitir.`],
      [2, 'Savaş Stili', S24_STIL_OZ()],
      [2, 'Paladin Darbesi', 'Divine Smite her zaman hazır (isabetten hemen sonra bonus eylem, 2d8 ışıma, yuva seviyesi başına +1d8); uzun dinlenmede bir kez yuvasız.'],
      [3, 'İlahi Kanal', s => `${s.seviye >= 11 ? 3 : 2} kez; kısa dinlenmede 1, uzun dinlenmede tümü döner. İlahi Sezgi: bonus eylemle 10 dk 60 ft içindeki göksel, iblis ve ölümsüzleri sezersin.`],
      [5, 'Ek Saldırı', 'Saldırı eyleminde iki kez saldırırsın.'],
      [5, 'Sadık Binek', 'Find Steed her zaman hazır; uzun dinlenmede bir kez yuvasız.'],
      [6, 'Koruma Aurası', s => `Sen ve ${s.seviye >= 18 ? 30 : 10} ft içindeki müttefiklerin kurtarmalarına +${s24Art(s.mod.CHA)}.`],
      [9, 'Düşmanları Sindir', s => `İlahi Kanal, eylem: 60 ft içindeki ${s24Art(s.mod.CHA)} yaratık KZ ${s24KZ(s, 'CHA')} BİL kurtarması; başarısızsa 1 dk (ya da hasar alana dek) Korkmuş ve turunda hareket, eylem ya da bonus eylemden yalnızca birini yapar.`],
      [10, 'Cesaret Aurası', 'Auranda sen ve müttefiklerin Korkmuş olamaz.'],
      [11, 'Işıltılı Vuruşlar', 'Yakın silah ve silahsız isabetlerin +1d8 ışıma.'],
      [14, 'Arındıran Dokunuş', 'Şifalı Eller ile her biri 5 CP\'ye Kör, Büyülenmiş, Sağır, Korkmuş, Felçli ya da Sersemlemiş durumunu bitirirsin.'],
      [18, 'Aura Genişlemesi', 'Auraların 30 ft olur.'],
      NIMET,
    ],
    altsiniflar: {
      devotion: { ad: 'Adanmışlık Yemini', en: 'Oath of Devotion', buyuler24: { 3: ['Protection from Evil and Good', 'Shield of Faith'], 5: ['Aid', 'Zone of Truth'], 9: ['Beacon of Hope', 'Dispel Magic'], 13: ['Freedom of Movement', 'Guardian of Faith'], 17: ['Commune', 'Flame Strike'] }, ozellikler: [
        [3, 'Kutsal Silah', s => `İlahi Kanal, Saldırı eyleminin parçası, 10 dk: tuttuğun yakın silahla saldırı zarına +${s24Art(s.mod.CHA)}, hasarı ışıma olabilir ve ışık saçar.`],
        [7, 'Adanmışlık Aurası', 'Auranda sen ve müttefiklerin Büyülenmiş olamaz.'],
        [15, 'Koruyan Darbe', 'Divine Smite yapınca sıradaki turunun başına dek auranda yarım siper.'],
        [20, 'Kutsal Hale', s => `Bonus eylem, 10 dk: iblis ve ölümsüzlere karşı kurtarmada avantaj; auranda tura başlayan düşman ${s.mod.CHA + s.pb} ışıma alır; gün ışığı. Uzun dinlenmede ya da 5. seviye yuvayla yenilenir.`],
      ] },
      glory: { ad: 'Şan Yemini', en: 'Oath of Glory', buyuler24: { 3: ['Guiding Bolt', 'Heroism'], 5: ['Enhance Ability', 'Magic Weapon'], 9: ['Haste', 'Protection from Energy'], 13: ['Compulsion', 'Freedom of Movement'], 17: ['Legend Lore', "Yolande's Regal Presence"] }, ozellikler: [
        [3, 'Esinleyen Darbe', s => `Divine Smite sonrası İlahi Kanal: 2d8+${s.seviye} geçici CP'yi 30 ft içindekilere dağıt.`],
        [3, 'Eşsiz Atlet', 'İlahi Kanal, bonus eylem, 1 saat: Atletizm ve Akrobaside avantaj, atlama mesafesi +10 ft.'],
        [7, 'Çeviklik Aurası', 'Hızın +10 ft; auranda tura başlayan ya da ilk giren müttefikin hızı da +10 ft.'],
        [15, 'Görkemli Savunma', s => `Tepki: 10 ft içindeki birine isabet eden saldırıya karşı ZS +${s24Art(s.mod.CHA)}; ıskalarsa saldırgana bir silah saldırısı. ${s24Art(s.mod.CHA)} kez.`],
        [20, 'Yaşayan Efsane', 'Bonus eylem, 10 dk: KAR kontrollerinde avantaj; başarısız kurtarmayı tepkiyle yeniden at; turda bir ıskalayan silah saldırısı isabet eder. Uzun dinlenmede ya da 5. seviye yuvayla yenilenir.'],
      ] },
      ancients: { ad: 'Kadimler Yemini', en: 'Oath of the Ancients', buyuler24: { 3: ['Ensnaring Strike', 'Speak with Animals'], 5: ['Misty Step', 'Moonbeam'], 9: ['Plant Growth', 'Protection from Energy'], 13: ['Ice Storm', 'Stoneskin'], 17: ['Commune with Nature', 'Tree Stride'] }, ozellikler: [
        [3, 'Doğanın Öfkesi', s => `İlahi Kanal, eylem: 15 ft içindeki seçtiğin yaratıklar KZ ${s24KZ(s, 'CHA')} GÜÇ kurtarması; başarısızsa 1 dk Kısıtlanmış (tur sonunda yeniden atar).`],
        [7, 'Koruma Aurası (büyü)', 'Auranda sen ve müttefiklerin nekrotik, psişik ve ışıma hasarına direnç.'],
        [15, 'Ölümsüz Nöbetçi', s => `0 CP'ye düşünce 1 CP'de kalır ve ${3 * s.seviye} CP iyileşirsin (uzun dinlenmede bir kez).`],
        [20, 'Kadim Şampiyon', 'Bonus eylem, 1 dk: auradaki düşmanlar büyü ve İlahi Kanal kurtarmalarında dezavantajlı; tur başında 10 CP; eylemlik büyüleri bonus eylemle yaparsın. Uzun dinlenmede ya da 5. seviye yuvayla yenilenir.'],
      ] },
      vengeance: { ad: 'İntikam Yemini', en: 'Oath of Vengeance', buyuler24: { 3: ['Bane', "Hunter's Mark"], 5: ['Hold Person', 'Misty Step'], 9: ['Haste', 'Protection from Energy'], 13: ['Banishment', 'Dimension Door'], 17: ['Hold Monster', 'Scrying'] }, ozellikler: [
        [3, 'Düşmanlık Yemini', 'İlahi Kanal, Saldırı eyleminin parçası: 30 ft içindeki birine 1 dk saldırıların avantajlı; o düşerse yemini başkasına aktarırsın.'],
        [7, 'Amansız İntikamcı', 'Fırsat saldırın isabet edince hedefin hızı 0 olur, sen de aynı tepkiyle hızının yarısı kadar ilerlersin.'],
        [15, 'İntikam Ruhu', 'Yemin ettiğin hedef saldırınca tepkiyle ona yakın saldırı yaparsın.'],
        [20, 'İntikam Meleği', s => `Bonus eylem, 10 dk: 60 ft uçuş; auranda tura başlayan düşman KZ ${s24KZ(s, 'CHA')} BİL kurtarması yapamazsa 1 dk Korkmuş ve ona saldırılar avantajlı. Uzun dinlenmede ya da 5. seviye yuvayla yenilenir.`],
      ] },
    },
  }),

  ranger: S24('ranger', {
    altSinifAd: 'Korucu Alt Sınıfı', ekDil: 0, savasStili: { seviye: 2, liste: [...S24_STIL, 'druidic'] }, uzmanlik: [[2, 1], [9, 2]],
    buyu: { tur: 'half', yetenek: 'WIS', liste: 'R', hazirlik: 'prepared', cantrip: null, hazir: S24_YARIM, odak: 'Druid odağı' },
    herZaman: [[1, "Hunter's Mark"]],
    ozellikler: [
      [1, 'Ezeli Düşman', s => `Hunter's Mark her zaman hazır; uzun dinlenmede ${S24_KADEME(s.seviye, [[1, 2], [5, 3], [9, 4], [13, 5], [17, 6]])} kez yuvasız yaparsın.`],
      [2, 'Usta Kâşif', 'Bir beceride uzmanlık ve iki dil.'],
      [2, 'Savaş Stili', S24_STIL_OZ()],
      [5, 'Ek Saldırı', 'Saldırı eyleminde iki kez saldırırsın.'],
      [6, 'Gezginlik', 'Ağır zırhsızken hız +10 ft; tırmanma ve yüzme hızın yürüme hızına eşit.'],
      [9, 'Uzmanlık', 'İki beceride daha uzmanlık.'],
      [10, 'Yorulmaz', s => `Eylem: 1d8+${Math.max(0, s.mod.WIS)} geçici CP, ${s24Art(s.mod.WIS)} kez. Kısa dinlenmede yorgunluğun 1 azalır.`],
      [13, 'Amansız Avcı', 'Hasar almak Hunter\'s Mark konsantrasyonunu bozamaz.'],
      [14, 'Doğanın Peçesi', s => `Bonus eylem: sıradaki turunun sonuna dek Görünmez; ${s24Art(s.mod.WIS)} kez.`],
      [17, 'Keskin Avcı', 'Hunter\'s Mark ile işaretli hedefe saldırıların avantajlı.'],
      [18, 'Yabani Duyular', '30 ft kör görüş.'],
      NIMET, [20, 'Düşman Katili', 'Hunter\'s Mark hasarı d6 yerine d10.'],
    ],
    altsiniflar: {
      beastmaster: { ad: 'Hayvan Terbiyecisi', en: 'Beast Master', ozellikler: [
        [3, 'İlkel Yoldaş', 'Kara, Deniz ya da Gök Hayvanı çağırırsın; senin turunda oynar. Bonus eylemle ya da saldırılarından birinin yerine onu saldırtırsın; komutsuz yalnız Kaçınma yapar. Öldükten sonraki 1 saat içinde eylem ve bir yuvayla, 1 dakika sonra tam CP ile geri gelir.'],
        [7, 'Olağanüstü Eğitim', 'Bonus eylemle yoldaşına komut verirken ona kendi bonus eylemiyle Atılma, Geri Çekilme, Kaçınma ya da Yardım da yaptırırsın; vuruşları güç hasarı verebilir.'],
        [11, 'Hayvani Hiddet', 'Yoldaşın iki kez vurur; Hunter\'s Mark hedefine turda ilk isabetinde işaretin ek hasarını da verir.'],
        [15, 'Büyü Paylaşma', 'Kendini hedefleyen büyün 30 ft içindeki yoldaşını da etkiler.'],
      ] },
      feywanderer: { ad: 'Peri Gezgini', en: 'Fey Wanderer', ekBeceriListe: ['deception', 'performance', 'persuasion'], buyuler24: { 3: ['Charm Person'], 5: ['Misty Step'], 9: ['Summon Fey'], 13: ['Dimension Door'], 17: ['Mislead'] }, ozellikler: [
        [3, 'Ürpertici Vuruşlar', s => `Silah isabetine turda yaratık başına bir kez +1d${s.seviye >= 11 ? 6 : 4} psişik.`],
        [3, 'Öte Dünya Cazibesi', s => `KAR kontrollerine +${s24Art(s.mod.WIS)} (BİL); Aldatma, Gösteri ya da İkna becerilerinden biri.`],
        [7, 'Kandıran Dönüş', s => `Büyülenme/Korkma kurtarmalarında avantaj. 120 ft içinde biri böyle bir kurtarmayı başarınca tepkiyle başka birine: KZ ${s24KZ(s, 'WIS')} BİL kurtarması, başarısızsa 1 dk Büyülenmiş ya da Korkmuş.`],
        [11, 'Peri Takviyesi', 'Summon Fey malzemesiz; uzun dinlenmede bir kez yuvasız; istersen konsantrasyonsuz 1 dk.'],
        [15, 'Puslu Gezgin', s => `Misty Step'i ${s24Art(s.mod.WIS)} kez yuvasız yapar, 5 ft yanındaki bir gönüllüyü de götürürsün.`],
      ] },
      gloomstalker: { ad: 'Karanlık Takipçisi', en: 'Gloom Stalker', buyuler24: { 3: ['Disguise Self'], 5: ['Rope Trick'], 9: ['Fear'], 13: ['Greater Invisibility'], 17: ['Seeming'] }, ozellikler: [
        [3, 'Dehşet Pusucusu', s => `İnisiyatife +${s.mod.WIS} (BİL); savaşın ilk turunda hız +10 ft. Dehşetli Vuruş: turda bir silah isabetine ${s.seviye >= 11 ? '2d8' : '2d6'} psişik, ${s24Art(s.mod.WIS)} kez.`],
        [3, 'Alaca Görüş', '60 ft karanlık görüş (varsa +60); karanlıkta, karanlık görüşe güvenenlere görünmezsin.'],
        [7, 'Demir Zihin', 'BİL kurtarmasında yeterlilik (zaten varsa ZEK ya da KAR).'],
        [11, 'Takipçinin Seri Vuruşu', s => `Dehşetli Vuruş 2d8 olur ve birini ekler: 5 ft yakındaki başka birine aynı silahla saldırı; ya da hedef ve 10 ft çevresi KZ ${s24KZ(s, 'WIS')} BİL kurtarması, başarısızsa Korkmuş.`],
        [15, 'Gölgeli Kaçış', 'Tepki: sana yapılan saldırıya dezavantaj; sonra 30 ft ışınlanabilirsin.'],
      ] },
      hunter: { ad: 'Avcı', en: 'Hunter', ozellikler: [
        [3, 'Avcının Bilgisi', 'Hunter\'s Mark ile işaretlediğin yaratığın bağışıklık, direnç ve zaaflarını bilirsin.'],
        [3, 'Avcının Avı', 'Kolos Avcısı ya da Sürü Kıran seçersin; dinlenmede değişir.'],
        [7, 'Savunma Taktikleri', 'Sürüden Kaçış ya da Çoklu Saldırı Savunması seçersin; dinlenmede değişir.'],
        [11, 'Üstün Avcının Avı', 'Turda bir kez işaretli hedefe Hunter\'s Mark hasarı verince 30 ft içindeki başka birine de aynı ek hasarı verirsin.'],
        [15, 'Üstün Avcı Savunması', 'Hasar alınca tepkiyle bu tur sonuna dek o hasar türüne direnç kazanırsın (bu hasar dahil).'],
      ] },
    },
  }),

  rogue: S24('rogue', {
    silahlar: ['simple', ...S24_CEVIK], altSinifAd: 'Düzenbaz Alt Sınıfı', ekDil: 1,
    beceriListesi: ['acrobatics', 'athletics', 'deception', 'insight', 'intimidation', 'investigation', 'perception', 'persuasion', 'sleight', 'stealth'],
    ozellikler: [
      [1, 'Uzmanlık', 'İki beceride çift yeterlilik bonusu; 6. seviyede iki tane daha.'],
      [1, 'Sinsi Saldırı', s => `Turda bir kez, avantajlıysan ya da hedefin 5 ft yanında bir müttefikin varsa, çevik ya da menzilli silahla +${Math.ceil(s.seviye / 2)}d6.`],
      [1, 'Hırsız Argosu', 'Gizli dil ve seçtiğin bir dil daha.'],
      [2, 'Kurnaz Eylem', 'Bonus eylemle Atılma, Geri Çekilme ya da Saklanma.'],
      [3, 'Sabit Nişan', 'Bu tur hareket etmediysen bonus eylem: sıradaki saldırın avantajlı, tur sonuna dek hızın 0.'],
      [5, 'Kurnaz Vuruş', s => `Sinsi Saldırı zarlarından 1d6 vazgeçerek (KZ ${s24KZ(s, 'DEX')}): Zehir (DAY, 1 dk Zehirlenmiş), Çelme (ÇEV, Yerde) ya da Çekil (hızının yarısı, fırsat saldırısı yok).`],
      [5, 'Olağanüstü Kaçınma', 'Görebildiğin saldırganın isabetindeki hasarı tepkiyle yarıya indirirsin.'],
      [7, 'Kaçınma', 'ÇEV kurtarmasında yarı hasar yerine başarıda hiç, başarısızlıkta yarı hasar.'],
      [7, 'Güvenilir Yetenek', 'Yeterli olduğun beceri ve araç kontrollerinde 9 ve altı d20, 10 sayılır.'],
      [11, 'Gelişmiş Kurnaz Vuruş', 'Aynı Sinsi Saldırıda iki etki kullanabilirsin.'],
      [14, 'Sinsi Darbeler', 'Yeni etkiler: Şaşırt (2d6, DAY: yalnızca hareket, eylem ya da bonus eylem), Bayılt (6d6, DAY: 1 dk Bilinçsiz), Körlet (3d6, ÇEV: sıradaki turunun sonuna dek Kör).'],
      [15, 'Zapt Edilmez Zihin', 'BİL ve KAR kurtarmalarında yeterlilik.'],
      [18, 'Ele Geçmez', 'Etkisiz değilken sana yapılan hiçbir saldırı avantajlı olamaz.'],
      NIMET, [20, 'Şans Eseri', 'Başarısız bir d20 testini 20\'ye çevirirsin; kısa dinlenmede yenilenir.'],
    ],
    altsiniflar: {
      arcanetrickster: { ad: 'Büyülü Düzenbaz', en: 'Arcane Trickster',
        buyu: { tur: 'third', yetenek: 'INT', liste: 'W', hazirlik: 'known', cantrip: [0, 0, 3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4], bilinen: [0, 0, 3, 4, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10, 11, 11, 11, 12, 13], sabitCantrip: 'Mage Hand', odak: 'Arkana odağı' }, ozellikler: [
        [3, 'Büyü Yapma', 'Büyücü (Wizard) listesinden ZEK ile büyü; okul sınırı yok.'],
        [3, 'Usta Büyücü Eli', 'Mage Hand\'i bonus eylemle yapar, görünmez kılar ve onunla El Çabukluğu kullanırsın.'],
        [9, 'Büyülü Pusu', 'Görünmezken büyü yaptığın hedef o turda kurtarmada dezavantajlı.'],
        [13, 'Çok Yönlü Düzenbaz', 'Çelme etkisini Mage Hand\'in 5 ft yanındaki başka birine de uygularsın.'],
        [17, 'Büyü Hırsızı', s => `Tepki: sana yapılan büyünün sahibi KZ ${s24KZ(s, 'INT')} ZEK kurtarması; başarısızsa etkisiz kalır ve büyüyü 8 saatliğine çalarsın (uzun dinlenmede bir kez).`],
      ] },
      assassin: { ad: 'Suikastçı', en: 'Assassin', araclar: ['Kılık değiştirme kiti', 'Zehirci kiti'], ozellikler: [
        [3, 'Suikast', s => `İnisiyatifte avantaj. İlk turda henüz sırası gelmemiş yaratıklara saldırıların avantajlı; o tur Sinsi Saldırı isabetine +${s.seviye} hasar.`],
        [3, 'Suikastçı Araçları', 'Kılık değiştirme kiti ve zehirci kiti, yeterlilikle birlikte.'],
        [9, 'Sızma Uzmanlığı', 'Bir saat incelediğin kişinin sesini, yazısını ve tavrını taklit edersin; Sabit Nişan hızını 0 yapmaz.'],
        [13, 'Zehirli Silahlar', 'Kurnaz Vuruştaki Zehir etkisinde başarısız olan hedef ayrıca 2d6 zehir hasarı alır (direnci yok sayar).'],
        [17, 'Ölüm Darbesi', s => `İlk turda Sinsi Saldırı isabetinde hedef KZ ${s24KZ(s, 'DEX')} DAY kurtarması yapamazsa hasar iki katı.`],
      ] },
      soulknife: { ad: 'Ruh Bıçağı', en: 'Soulknife', ozellikler: [
        [3, 'Psionik Güç', s => `${S24_KADEME(s.seviye, S24_PSI_N) || 4} psionik enerji zarı (d${S24_KADEME(s.seviye, S24_PSI_D) || 6}); kısa dinlenmede 1, uzun dinlenmede tümü. Başarısız beceri/araç kontrolüne ekle; ya da grubunla 1 mil içinde telepati kur (uzun dinlenmede ilk kullanım bedava).`],
        [3, 'Psişik Bıçaklar', 'Elinde beliren çevik, fırlatılabilir (60/120 ft) bıçak: 1d6 + değiştirici psişik, Bunaltma ustalığı; bonus eylemle ikinci bıçak 1d4.'],
        [9, 'Ruh Bıçakları', 'Iskalayan bıçak saldırısına bir psionik zar ekle; ya da bonus eylemle zarın 10 katı ft ışınlan.'],
        [13, 'Psişik Peçe', 'Eylem: 1 saat Görünmez (saldırınca biter). Uzun dinlenmede ya da bir psionik zarla yenilenir.'],
        [17, 'Zihni Parçala', s => `Bıçakla Sinsi Saldırıda hedef KZ ${s24KZ(s, 'DEX')} BİL kurtarması yapamazsa 1 dk Sersemlemiş. Uzun dinlenmede ya da 3 psionik zarla yenilenir.`],
      ] },
      thief: { ad: 'Hırsız', en: 'Thief', ozellikler: [
        [3, 'Hızlı Eller', 'Bonus eylemle El Çabukluğu, hırsız aletleri, eşya kullanma ya da büyülü eşya kullanma.'],
        [3, 'Çatı Ustası', 'Tırmanma hızın yürüme hızına eşit; atlama mesafesini ÇEV ile hesaplarsın.'],
        [9, 'Üstün Gizlilik', 'Kurnaz Vuruş (1d6): tam ya da dörtte üç siperde bitirirsen saldırı Gizliliğini bozmaz.'],
        [13, 'Büyülü Eşya Kullanımı', 'Dört eşyaya bağlanırsın; şarj harcayınca d6\'da 6 gelirse harcanmaz; parşömenleri ZEK ile kullanırsın.'],
        [17, 'Hırsızın Refleksleri', 'Savaşın ilk turunda iki tur oynarsın: ikincisi inisiyatifin −10\'da.'],
      ] },
    },
  }),

  sorcerer: S24('sorcerer', {
    silahlar: ['simple'], altSinifAd: 'Efsun Kökeni',
    buyu: { tur: 'full', yetenek: 'CHA', liste: 'S', hazirlik: 'known', cantrip: [4, 4, 4, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6], bilinen: [2, 4, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 17, 18, 18, 19, 20, 21, 22], odak: 'Arkana odağı' },
    ozellikler: [
      [1, 'Doğuştan Efsun', 'Bonus eylem, 1 dk: efsuncu büyülerinin KZ\'si +1 ve büyü saldırıların avantajlı; uzun dinlenmede iki kez.'],
      [2, 'Büyü Pınarı', s => `${s.seviye} efsun puanı. Yuvayı seviyesi kadar puana çevirir (eylemsiz) ya da bonus eylemle puandan yuva yaratırsın (1: 2, 2: 3, 3: 5, 4: 6, 5: 7 puan).`],
      [2, 'Metabüyü', 'İki metabüyü seçersin; 10 ve 17. seviyede ikişer tane daha.'],
      [5, 'Efsun Toparlanması', s => `Kısa dinlenmede ${Math.floor(s.seviye / 2)} puana kadar geri alırsın (uzun dinlenmede bir kez).`],
      [7, 'Bedenlenmiş Efsun', 'Doğuştan Efsun hakkın yoksa 2 puanla kullanırsın; sürerken bir büyüye iki metabüyü uygulayabilirsin.'],
      NIMET, [20, 'Arkana Yücelişi', 'Doğuştan Efsun sürerken her tur bir metabüyüyü puansız kullanırsın.'],
    ],
    altsiniflar: {
      aberrant: { ad: 'Sapkın Efsun', en: 'Aberrant Sorcery', buyuler24: { 3: ['Arms of Hadar', 'Calm Emotions', 'Detect Thoughts', 'Dissonant Whispers', 'Mind Sliver'], 5: ['Hunger of Hadar', 'Sending'], 7: ["Evard's Black Tentacles", 'Summon Aberration'], 9: ["Rary's Telepathic Bond", 'Telekinesis'] }, ozellikler: [
        [3, 'Telepatik Konuşma', s => `Bonus eylem: 30 ft içindeki biriyle ${s.seviye} dk, ${s24Art(s.mod.CHA)} mil içinde telepati.`],
        [6, 'Psionik Efsun', 'Psionik büyülerini yuva yerine seviyesi kadar puanla, sözsüz ve hareketsiz yapabilirsin.'],
        [6, 'Psişik Savunma', 'Psişik direnç; Büyülenme ve Korkma kurtarmalarında avantaj.'],
        [14, 'Bedenin Dönüşümü', 'Bonus eylem ve 1+ puan, 10 dk; puan başına bir etki: su altında yaşam ve yüzme, uçma, görünmezi görme ya da dar yerlerden süzülme.'],
        [18, 'Uzamı Büken Çöküş', s => `Eylem: 120 ft ışınlan; ayrıldığın yerin 30 ft çevresi KZ ${s24KZ(s, 'CHA')} GÜÇ kurtarması, 3d10 güç ve oraya çekilir (başarıda yarı). Uzun dinlenmede ya da 5 puanla yenilenir.`],
      ] },
      clockwork: { ad: 'Saat Düzeni Efsunu', en: 'Clockwork Sorcery', buyuler24: { 3: ['Aid', 'Alarm', 'Lesser Restoration', 'Protection from Evil and Good'], 5: ['Dispel Magic', 'Protection from Energy'], 7: ['Freedom of Movement', 'Summon Construct'], 9: ['Greater Restoration', 'Wall of Force'] }, ozellikler: [
        [3, 'Dengeyi Kurma', s => `Tepki: 60 ft içinde birinin d20 testindeki avantaj ya da dezavantajı kaldır; ${s24Art(s.mod.CHA)} kez.`],
        [6, 'Düzenin Kalesi', 'Eylem ve 1–5 puan: 30 ft içindeki birine o kadar d8\'lik koruma; hasar alınca zarları harcayıp azaltır.'],
        [14, 'Düzen Transı', 'Bonus eylem, 1 dk: sana saldırılar avantajlı olamaz; d20\'de 9 ve altı 10 sayılır. Uzun dinlenmede ya da 5 puanla yenilenir.'],
        [18, 'Çarklı Ruhlar Alayı', 'Eylem, 30 ft küp: 100 CP iyileştirme dağıt, nesneleri onar, 6. seviyeye kadar büyüleri bitir. Uzun dinlenmede ya da 7 puanla yenilenir.'],
      ] },
      draconic: { ad: 'Ejder Efsunu', en: 'Draconic Sorcery', ejderAtasi: true, hpSeviyeBasi: 1, unarmored: 'draconic24', buyuler24: { 3: ['Alter Self', 'Chromatic Orb', 'Command', "Dragon's Breath"], 5: ['Fear', 'Fly'], 7: ['Arcane Eye', 'Charm Monster'], 9: ['Legend Lore', 'Summon Dragon'] }, ozellikler: [
        [3, 'Ejder Dayanıklılığı', 'Maks. CP seviye başına +1; zırhsızken ZS = 10 + ÇEV + KAR.'],
        [6, 'Elemental Yakınlık', s => `${s.ejderAtasi ? s.ejderAtasi.hasar : 'Seçtiğin türdeki'} hasara direnç; o türde büyülerinde bir hasar zarına KAR eklersin.`],
        [14, 'Ejder Kanatları', 'Bonus eylem, 1 saat: 60 ft uçuş. Uzun dinlenmede ya da 3 puanla yenilenir.'],
        [18, 'Ejder Yoldaş', 'Summon Dragon malzemesiz; uzun dinlenmede bir kez yuvasız; istersen konsantrasyonsuz 1 dk.'],
      ] },
      wildmagic: { ad: 'Vahşi Büyü Efsunu', en: 'Wild Magic Sorcery', ozellikler: [
        [3, 'Vahşi Büyü Dalgası', 'Turda bir kez, yuvayla efsuncu büyüsü yapınca d20: 20 gelirse Vahşi Büyü tablosundan etki.'],
        [3, 'Talihin Akışı', 'Bir d20 testine avantaj; uzun dinlenmede ya da yuvayla efsuncu büyüsü yapıp tablodan atınca yenilenir.'],
        [6, 'Şansı Bükme', 'Tepki ve 1 puan: bir yaratığın d20 testine 1d4 ekle ya da çıkar.'],
        [14, 'Denetimli Kaos', 'Tablodan iki kez atıp birini seçersin.'],
        [18, 'Ehlileştirilmiş Dalga', 'Yuvayla büyü yapınca tablodan (son satır hariç) istediğin etkiyi seçersin; uzun dinlenmede bir kez.'],
      ] },
    },
  }),

  warlock: S24('warlock', {
    altSinifAd: 'Warlock Hamisi',
    buyu: { tur: 'pact', yetenek: 'CHA', liste: 'K', hazirlik: 'known', cantrip: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4], bilinen: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15], odak: 'Arkana odağı' },
    ozellikler: [
      [1, 'Gizemli Çağrılar', 'Bir çağrı ile başlarsın (pakt armağanları da artık çağrıdır); seviyeyle 10\'a çıkar.'],
      [1, 'Pakt Büyüsü', 'Yuvaların hep en yüksek seviyede; kısa dinlenmede yenilenir.'],
      [2, 'Büyülü Kurnazlık', s => `1 dakikalık ayinle harcanmış pakt yuvalarının ${s.seviye >= 20 ? 'tümünü' : 'yarısını (yukarı yuvarla)'} geri alırsın; uzun dinlenmede bir kez.`],
      [9, 'Hamiyle Temas', 'Contact Other Plane her zaman hazır; uzun dinlenmede bir kez yuvasız, kurtarması kendiliğinden başarılı.'],
      [11, 'Gizemli Arkanum', '6. seviye bir büyüyü uzun dinlenmede bir kez yuvasız yaparsın; 13, 15 ve 17. seviyede 7, 8 ve 9. seviye büyüler de.'],
      NIMET, [20, 'Kadim Ustalık', 'Büyülü Kurnazlık tüm pakt yuvalarını geri verir.'],
    ],
    herZaman: [[9, 'Contact Other Plane']],
    altsiniflar: {
      archfey: { ad: 'Peri Hükümdarı Hamisi', en: 'Archfey Patron', buyuler24: { 3: ['Calm Emotions', 'Faerie Fire', 'Misty Step', 'Phantasmal Force', 'Sleep'], 5: ['Blink', 'Plant Growth'], 7: ['Dominate Beast', 'Greater Invisibility'], 9: ['Dominate Person', 'Seeming'] }, ozellikler: [
        [3, 'Peri Adımları', s => `Misty Step'i ${s24Art(s.mod.CHA)} kez yuvasız yaparsın. Her yaptığında: sen ya da 10 ft içindeki biri 1d10 geçici CP; ya da ayrıldığın yerin 5 ft çevresi KZ ${s24KZ(s, 'CHA')} BİL kurtarması, başarısızsa senden başkasına saldırısı dezavantajlı.`],
        [6, 'Puslu Kaçış', 'Hasar alınca tepkiyle Misty Step. Yeni etkiler: sıradaki turunun başına dek Görünmez; ya da 5 ft çevre 2d10 psişik (BİL kurtarması).'],
        [10, 'Büyüleyen Savunma', s => `Büyülenmiş olamazsın. İsabette tepki: hasar yarıya iner, saldıran KZ ${s24KZ(s, 'CHA')} BİL kurtarması yapamazsa aynı kadar psişik alır. Uzun dinlenmede ya da bir pakt yuvasıyla yenilenir.`],
        [14, 'Efsunlu Büyü', 'Yuvayla büyüleme ya da illüzyon büyüsü yapınca aynı eylemde Misty Step de yaparsın.'],
      ] },
      celestial: { ad: 'Göksel Hami', en: 'Celestial Patron', buyuler24: { 3: ['Aid', 'Cure Wounds', 'Guiding Bolt', 'Lesser Restoration', 'Light', 'Sacred Flame'], 5: ['Daylight', 'Revivify'], 7: ['Guardian of Faith', 'Wall of Fire'], 9: ['Greater Restoration', 'Summon Celestial'] }, ozellikler: [
        [3, 'Şifalı Işık', s => `${1 + s.seviye} adet d6'lık havuz: bonus eylemle 60 ft içinde birini, bir kerede en çok ${s24Art(s.mod.CHA)} zarla iyileştir.`],
        [6, 'Işıltılı Ruh', 'Işıma direnci; turda bir kez ateş ya da ışıma büyü hasarına KAR eklenir.'],
        [10, 'Göksel Dayanıklılık', s => `Büyülü Kurnazlık kullanınca ve dinlenince ${s.seviye + s.mod.CHA} geçici CP; en çok 5 kişiye ${Math.floor(s.seviye / 2) + s.mod.CHA}.`],
        [14, 'Yakan İntikam', s => `Sen ya da 60 ft içindeki müttefik ölüm kurtarması atacakken: CP'sinin yarısını kazanır, ayağa kalkar; 30 ft içindeki seçtiklerin 2d8+${s.mod.CHA} ışıma ve tur sonuna dek Kör. Uzun dinlenmede bir kez.`],
      ] },
      fiend: { ad: 'İblis Hamisi', en: 'Fiend Patron', buyuler24: { 3: ['Burning Hands', 'Command', 'Scorching Ray', 'Suggestion'], 5: ['Fireball', 'Stinking Cloud'], 7: ['Fire Shield', 'Wall of Fire'], 9: ['Geas', 'Insect Plague'] }, ozellikler: [
        [3, 'Karanlığın Lütfu', s => `Bir düşmanı (ya da 10 ft içinde başkası) 0 CP'ye düşürünce ${s24Art(s.mod.CHA + s.seviye)} geçici CP.`],
        [6, 'Karanlığın Şansı', s => `Bir kontrol ya da kurtarmaya +1d10 (sonucu gördükten sonra da); ${s24Art(s.mod.CHA)} kez, zar başına bir.`],
        [10, 'İblis Dayanıklılığı', 'Dinlenmede seçtiğin, güç dışındaki bir hasar türüne direnç.'],
        [14, 'Cehenneme Fırlat', s => `Turda bir isabette hedef KZ ${s24KZ(s, 'CHA')} KAR kurtarması; başarısızsa kaybolur, iblis değilse 8d10 psişik alır ve sıradaki turunun sonuna dek Etkisiz. Uzun dinlenmede ya da bir pakt yuvasıyla yenilenir.`],
      ] },
      greatoldone: { ad: 'Kadim Varlık Hamisi', en: 'Great Old One Patron', buyuler24: { 3: ['Detect Thoughts', 'Dissonant Whispers', 'Phantasmal Force', "Tasha's Hideous Laughter"], 5: ['Clairvoyance', 'Hunger of Hadar'], 7: ['Confusion', 'Summon Aberration'], 9: ['Modify Memory', 'Telekinesis'], 10: ['Hex'] }, ozellikler: [
        [3, 'Uyanmış Zihin', s => `Bonus eylem: 30 ft içindeki biriyle ${s.seviye} dk, ${s24Art(s.mod.CHA)} mil içinde telepati.`],
        [3, 'Psişik Büyüler', 'Warlock büyülerinin hasarını psişik yapabilirsin; büyüleme ve illüzyon büyülerini sözsüz ve hareketsiz yaparsın.'],
        [6, 'Durugörür Savaşçı', s => `Telepati kurduğun yaratık KZ ${s24KZ(s, 'CHA')} BİL kurtarması; başarısızsa bağ boyunca sana dezavantajlı, sen ona avantajlı saldırırsın. Kısa dinlenmede ya da bir pakt yuvasıyla yenilenir.`],
        [10, 'Gizemli Lanet', 'Hex her zaman hazır; seçtiğin yeteneğin kurtarmaları da dezavantajlı olur.'],
        [10, 'Düşünce Kalkanı', 'Düşüncelerin okunamaz; psişik direnç; sana psişik hasar veren aynısını alır.'],
        [14, 'Kul Yaratma', s => `Summon Aberration'ı konsantrasyonsuz 1 dk yaparsın; yaratık ${s.seviye + s.mod.CHA} geçici CP alır ve Hex hedefine ek psişik hasar verir.`],
      ] },
    },
  }),

  wizard: S24('wizard', {
    silahlar: ['simple'], altSinifAd: 'Büyücü Alt Sınıfı', beceriListesi: ['arcana', 'history', 'insight', 'investigation', 'medicine', 'nature', 'religion'], uzmanlik: [[2, 1]],
    buyu: { tur: 'full', yetenek: 'INT', liste: 'W', hazirlik: 'spellbook', cantrip: [3, 3, 3, 4, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5], hazir: [4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16, 16, 17, 18, 19, 21, 22, 23, 24, 25], odak: 'Arkana odağı' },
    ozellikler: [
      [1, 'Ritüel Ustası', 'Kitabındaki ritüel büyülerini hazırlamadan ritüel olarak yaparsın.'],
      [1, 'Arkana Toparlanması', s => `Kısa dinlenmede toplam ${Math.ceil(s.seviye / 2)} seviyelik (en çok 5. sv) yuva geri alırsın; uzun dinlenmede bir kez.`],
      [2, 'Bilgin', 'Arkana, Tarih, Araştırma, Tıp, Doğa ya da Din becerilerinden yeterli olduğun birinde uzmanlık.'],
      [5, 'Büyü Ezberleme', 'Kısa dinlenmede hazır büyülerinden birini kitabındaki başka biriyle değiştirirsin.'],
      [18, 'Büyü Ustalığı', 'Kitabındaki 1. ve 2. seviye birer eylemlik büyü her zaman hazır; en düşük seviyede yuvasız, sınırsız.'],
      NIMET, [20, 'Gözde Büyüler', 'İki adet 3. seviye büyü her zaman hazır; her biri kısa dinlenmede bir kez yuvasız.'],
    ],
    altsiniflar: {
      abjuration: { ad: 'Koruyucu', en: 'Abjurer', bilgin: true, buyuler24: { 10: ['Counterspell', 'Dispel Magic'] }, ozellikler: [
        [3, 'Koruma Bilgini', 'Kitabına 2. seviyeye kadar 2 koruma büyüsü eklersin; her yeni yuva seviyesinde bir tane daha.'],
        [3, 'Arkana Kalkanı', s => `Yuvayla koruma büyüsü yapınca ${2 * s.seviye + s.mod.INT} CP'lik kalkan (uzun dinlenmede bir kurulur); sonraki koruma büyüleri ya da bonus eylemle harcanan yuva, seviyesinin iki katı onarır.`],
        [6, 'Yansıtılan Kalkan', 'Tepki: 30 ft içindeki birinin aldığı hasarı kalkanın karşılar.'],
        [10, 'Büyü Bozan', 'Counterspell ve Dispel Magic her zaman hazır; Dispel Magic bonus eylem ve kontrolüne yeterlilik bonusu eklenir; başarısız olurlarsa yuva harcanmaz.'],
        [14, 'Büyü Direnci', 'Büyülere karşı kurtarmalarda avantaj ve büyü hasarına direnç.'],
      ] },
      divination: { ad: 'Kâhin', en: 'Diviner', bilgin: true, ozellikler: [
        [3, 'Kehanet Bilgini', 'Kitabına 2. seviyeye kadar 2 kehanet büyüsü eklersin; her yeni yuva seviyesinde bir tane daha.'],
        [3, 'Alamet', s => `Uzun dinlenmede ${s.seviye >= 14 ? 3 : 2} d20 at, yaz; gördüğün bir yaratığın d20 testinden önce yerine koyarsın.`],
        [6, 'Uzman Kehanet', '2.+ seviye yuvayla kehanet büyüsü yapınca daha düşük (en çok 5. sv) bir yuva geri alırsın.'],
        [10, 'Üçüncü Göz', 'Bonus eylem: 120 ft karanlık görüş, tüm dilleri okuma ya da görünmezi görme; dinlenmeye dek.'],
        [14, 'Yüce Alamet', 'Alamet için üç d20 atarsın.'],
      ] },
      evocation: { ad: 'Yıkımcı', en: 'Evoker', bilgin: true, ozellikler: [
        [3, 'Yıkım Bilgini', 'Kitabına 2. seviyeye kadar 2 yıkım büyüsü eklersin; her yeni yuva seviyesinde bir tane daha.'],
        [3, 'Güçlü Cantrip', 'Cantripin ıskalasa ya da hedef kurtarsa bile yarı hasar verir (ek etkisi olmaz).'],
        [6, 'Büyüyü Biçimlendir', 'Yıkım büyünün alanında 1 + büyü seviyesi kadar kişi kurtarmayı kendiliğinden başarır ve hasar almaz.'],
        [10, 'Güçlendirilmiş Yıkım', 'Yıkım büyünün bir hasar zarına ZEK eklenir.'],
        [14, 'Aşırı Yükleme', '1.–5. seviye yuvayla hasar büyüsünde en yüksek hasar; ilkinden sonra her kullanım yuva seviyesi başına 2d12 (+1d12) nekrotik.'],
      ] },
      illusion: { ad: 'İllüzyoncu', en: 'Illusionist', bilgin: true, bonusCantrip: 'Minor Illusion', buyuler24: { 6: ['Summon Beast', 'Summon Fey'] }, ozellikler: [
        [3, 'İllüzyon Bilgini', 'Kitabına 2. seviyeye kadar 2 illüzyon büyüsü eklersin; her yeni yuva seviyesinde bir tane daha.'],
        [3, 'Gelişmiş İllüzyonlar', 'İllüzyonları sözsüz yaparsın, 10 ft+ menzilleri +60 ft; Minor Illusion\'ı bonus eylemle, ses ve görüntü birlikte yaparsın.'],
        [6, 'Hayalî Yaratıklar', 'Summon Beast ve Summon Fey her zaman hazır; illüzyon sürümünü her biri uzun dinlenmede bir kez yuvasız yaparsın (yaratığın CP\'si yarı).'],
        [10, 'Yanıltıcı Benlik', 'Tepki: sana isabet eden saldırı ıskalar. Kısa dinlenmede ya da 2.+ seviye yuvayla yenilenir.'],
        [14, 'Yanıltıcı Gerçeklik', 'İllüzyon büyündeki cansız bir nesneyi bonus eylemle 1 dk gerçek yaparsın (hasar veremez).'],
      ] },
    },
  }),
};
var S24_PSI_N = [[3, 4], [5, 6], [9, 8], [13, 10], [17, 12]], S24_PSI_D = [[3, 6], [5, 8], [11, 10], [17, 12]];

const ARAZI24 = {
  arid: { ad: 'Kurak', b: [[3, 'Blur'], [3, 'Burning Hands'], [3, 'Fire Bolt'], [5, 'Fireball'], [7, 'Blight'], [9, 'Wall of Stone']] },
  polar: { ad: 'Kutup', b: [[3, 'Fog Cloud'], [3, 'Hold Person'], [3, 'Ray of Frost'], [5, 'Sleet Storm'], [7, 'Ice Storm'], [9, 'Cone of Cold']] },
  temperate: { ad: 'Ilıman', b: [[3, 'Misty Step'], [3, 'Shocking Grasp'], [3, 'Sleep'], [5, 'Lightning Bolt'], [7, 'Freedom of Movement'], [9, 'Tree Stride']] },
  tropical: { ad: 'Tropik', b: [[3, 'Acid Splash'], [3, 'Ray of Sickness'], [3, 'Web'], [5, 'Stinking Cloud'], [7, 'Polymorph'], [9, 'Insect Plague']] },
};

/* ---- sürüme göre tablo */
function sinifTablo(ch) { return K24(ch) ? SINIFLAR24 : SINIFLAR; }
function araziTablo(ch) { return K24(ch) ? ARAZI24 : ARAZI_BUYULERI; }
const MC_YETERLILIK24 = {
  barbarian: { zirh: ['shield'], silah: ['martial'] }, bard: { zirh: ['light'], beceri: 1, arac: 'bir müzik aleti' }, cleric: { zirh: ['light', 'medium', 'shield'] },
  druid: { zirh: ['light', 'shield'] }, fighter: { zirh: ['light', 'medium', 'shield'], silah: ['martial'] }, monk: {}, paladin: { zirh: ['light', 'medium', 'shield'], silah: ['martial'] },
  ranger: { zirh: ['light', 'medium', 'shield'], silah: ['martial'], beceri: 1 }, rogue: { zirh: ['light'], beceri: 1, arac: 'Hırsız aletleri' }, sorcerer: {}, warlock: { zirh: ['light'] }, wizard: {},
};
function mcYeterlilik(ch, id) { return (K24(ch) ? MC_YETERLILIK24 : MC_YETERLILIK)[id] || {}; }

/* ---- her zaman hazır büyüler: sınıftan ve alt sınıftan. Listede henüz olmayan 5.5 büyüleri atlanır, eklenince kendiliğinden gelir. */
function herZaman24(ch, altS, sv) {
  const L = []; const ekle = (ad, etiket) => { if (BUYU_BUL[ad] && !L.some(x => x.ad === ad)) L.push({ ad, etiket }); };
  (SINIFLAR24[ch.sinif].herZaman || []).forEach(([l, ad]) => { if (sv >= l) ekle(ad, 'Sınıf'); });
  Object.entries((altS && altS.buyuler24) || {}).forEach(([l, B]) => { if (sv >= +l) B.forEach(ad => ekle(ad, 'Alt sınıf')); });
  if (altS && altS.araziSecimi && ARAZI24[ch.arazi]) ARAZI24[ch.arazi].b.forEach(([l, ad]) => { if (sv >= l) ekle(ad, 'Çember'); });
  return L;
}
Object.values(SINIFLAR24).forEach(S => Object.values(S.altsiniflar).forEach(A => {
  if (!A.buyuler24) return;
  A.ozellikler.push([+Object.keys(A.buyuler24)[0], 'Alt Sınıf Büyüleri', s => 'Her zaman hazır: ' + Object.entries(A.buyuler24).filter(([l]) => s.seviye >= +l).map(([l, B]) => `${l}. sv ${B.map(b => (BUYU_BUL[b] ? b : b + ' (yakında)')).join(', ')}`).join('; ') + '.']);
  A.ozellikler.sort((a, b) => a[0] - b[0]);
}));

/* ---- kaynaklar. ek: { kisa1: kısa dinlenmede 1 hak döner, eko, zar, sifa: 'ben'|'biri', aciklama } */
function sinifKaynaklari24(id, sv, alt, s, M, ekle, kademe) {
  const U = 'uzun', K = 'kisa', bir = y => Math.max(1, M[y]); const isr = n => (n >= 0 ? '+' : '') + n;
  const psi = () => { ekle('psi', 'Psionik Enerji Zarı', kademe(S24_PSI_N, sv), U, 'd' + kademe(S24_PSI_D, sv), false, { kisa1: true, zar: '1d' + kademe(S24_PSI_D, sv), aciklama: 'Psionik zar harcandı.' }); };
  switch (id) {
    case 'barbarian': {
      ekle('ofke', 'Öfke (Rage)', kademe([[1, 2], [3, 3], [6, 4], [12, 5], [17, 6]], sv), U, `hasar +${kademe([[1, 2], [9, 3], [16, 4]], sv)}`, false, { kisa1: true });
      if (sv >= 15) ekle('surekliofke', 'Sürekli Öfke', 1, U, 'inisiyatifte tüm öfke hakları', false, { doldur: 'ofke' });
      if (alt === 'berserker' && sv >= 14) ekle('gozkorkut', 'Göz Korkutan Duruş', 1, U, `KZ ${s24KZ(s, 'STR')} BİL`, false, { eko: 'b', kur: { yet: 'WIS', kz: s24KZ(s, 'STR'), durum: 'Korkmuş' } });
      if (alt === 'zealot') {
        ekle('tanrisavas', 'Tanrıların Savaşçısı (d12)', kademe([[3, 4], [6, 5], [12, 6], [17, 7]], sv), U, 'd12 CP', false, { eko: 'b', zar: '1d12', sifa: 'ben', coklu: true });
        if (sv >= 10) ekle('cosku', 'Coşturan Haykırış', 1, U, '10 müttefike avantaj', false, { eko: 'b' });
        if (sv >= 14) ekle('tanriofke', 'Tanrıların Öfkesi', 1, U, '1 dk uçuş ve direnç', false, { etki: 'Tanrıların Öfkesi' });
      }
      break; }
    case 'bard':
      ekle('ilham', 'Ozan İlhamı', bir('CHA'), sv >= 5 ? K : U, 'd' + kademe([[1, 6], [5, 8], [10, 10], [15, 12]], sv));
      if (alt === 'glamour') {
        ekle('kandiran', 'Kandıran Büyü', 1, U, `KZ ${s24KZ(s, 'CHA')} BİL`, false, { kur: { yet: 'WIS', kz: s24KZ(s, 'CHA'), durum: 'Büyülenmiş' } });
        if (sv >= 6) ekle('hasmet', 'Haşmet Pelerini', 1, U, 'yuvasız Command, 1 dk', false, { eko: 'b', buyu: 'Command', surdur: 'Haşmet Pelerini' });
        if (sv >= 14) ekle('kirilmaz', 'Kırılmaz Haşmet', 1, K, `KZ ${s24KZ(s, 'CHA')} KAR`, false, { eko: 'b' });
      }
      break;
    case 'cleric':
      if (sv >= 2) ekle('kanal', 'İlahi Kanal (Channel Divinity)', kademe([[2, 2], [6, 3], [18, 4]], sv), U, '', false, { kisa1: true });
      if (sv >= 10) ekle('mudahale24', 'İlahi Müdahale', 1, U, sv >= 20 ? '5. sv\'ye kadar ruhban büyüsü ya da Wish' : '5. sv\'ye kadar ruhban büyüsü, yuvasız', false, { eko: 'e', buyuSec: 'rahip' });
      if (alt === 'war') ekle('savasrahibi', 'Savaş Rahibi (bonus saldırı)', bir('WIS'), K);
      if (alt === 'light') { ekle('parlama', 'Koruyucu Parlama', bir('WIS'), sv >= 6 ? K : U, sv >= 6 ? `hedefe 2d6${isr(M.WIS)} geçici CP` : ''); if (sv >= 17) ekle('isiktac', 'Işık Tacı', bir('WIS'), U, '1 dk', false, { eko: 'e' }); }
      break;
    case 'druid':
      if (sv >= 2) ekle('vahsi', 'Vahşi Biçim (Wild Shape)', kademe([[2, 2], [6, 3], [17, 4]], sv), U, '', false, { kisa1: true });
      if (sv >= 5) ekle('dirilis', 'Vahşi Toparlanma', 1, U, '1 Vahşi Biçim hakkı → 1. sv yuva');
      if (alt === 'land' && sv >= 6) { ekle('dogal', 'Doğal Toparlanma', 1, U, `${Math.ceil(sv / 2)} seviyelik yuva, kısa dinlenmede`); ekle('cemberbedava', 'Yuvasız çember büyüsü', 1, U, '', false, { buyuSec: 'cember' }); }
      if (alt === 'moon' && sv >= 10) ekle('ayadim', 'Ay Işığı Adımı', bir('WIS'), U, '30 ft ışınlanma', false, { eko: 'b' });
      if (alt === 'stars') { ekle('yildizharita', 'Yuvasız Guiding Bolt', bir('WIS'), U, '', false, { buyu: 'Guiding Bolt' }); if (sv >= 6) ekle('alamet24', 'Kozmik Alamet', bir('WIS'), U, '±1d6', false, { eko: 't', zar: '1d6', aciklama: 'Bir d20 testine ekle (çift gün) ya da çıkar (tek gün).' }); }
      break;
    case 'fighter':
      ekle('ikinci', 'İkinci Nefes (Second Wind)', kademe([[1, 2], [4, 3], [10, 4]], sv), U, `1d10+${sv} CP`, false, { kisa1: true });
      if (sv >= 2) ekle('atilim', 'Eylem Atılımı (Action Surge)', sv >= 17 ? 2 : 1, K);
      if (sv >= 9) ekle('yilmaz', 'Yılmaz (Indomitable)', kademe([[9, 1], [13, 2], [17, 3]], sv), U, `yeniden at, +${sv}`, false, { ekSayi: sv });
      if (alt === 'battlemaster') { ekle('ustunluk', 'Üstünlük Zarı', kademe([[3, 4], [7, 5], [15, 6]], sv), K, 'd' + kademe([[3, 8], [10, 10], [18, 12]], sv)); if (sv >= 7) ekle('dusmantani', 'Düşmanını Tanı', 1, U, '', false, { eko: 'b' }); }
      if (alt === 'psiwarrior') { psi(); if (sv >= 7) ekle('psisicrama', 'Psi Sıçrayışı', 1, K, 'iki kat hızda uçuş', false, { eko: 'b', etki: 'Psi Sıçrayışı' }); if (sv >= 15) ekle('gucsiper', 'Güç Siperi', 1, U, 'yarım siper, 1 dk', false, { eko: 'b' }); if (sv >= 18) ekle('teleusta', 'Yuvasız Telekinesis', 1, U, '', false, { buyu: 'Telekinesis' }); }
      break;
    case 'monk': {
      const d = kademe([[1, 6], [5, 8], [11, 10], [17, 12]], sv);
      if (sv >= 2) { ekle('ki', 'Odak Puanı', sv, K, `KZ ${s24KZ(s, 'WIS')}`); ekle('metabolizma', 'Olağanüstü Metabolizma', 1, U, 'inisiyatifte tüm odak + iyileşme', false, { doldur: 'ki', zar: `1d${d}+${sv}`, sifa: 'ben' }); }
      if (alt === 'openhand' && sv >= 6) ekle('butunluk', 'Beden Bütünlüğü', bir('WIS'), U, `1d${d}${isr(M.WIS)} CP`, false, { eko: 'b', zar: `1d${d}${isr(M.WIS)}`, sifa: 'ben' });
      if (alt === 'mercy') { if (sv >= 11) ekle('yagmur24', 'Şifa ve Zarar Yağmuru', bir('WIS'), U); if (sv >= 17) ekle('yucemerhamet', 'Yüce Merhamet Eli (5 odak)', 1, U, `ölüyü 4d10${isr(M.WIS)} CP ile dirilt`, false, { eko: 'e', maliyet: ['ki', 5], zar: `4d10${isr(M.WIS)}` }); }
      break; }
    case 'paladin':
      ekle('el', 'Şifalı Eller (Lay on Hands) havuzu', 5 * sv, U, 'CP', true);
      if (sv >= 2) ekle('smite24', 'Yuvasız İlahi Darbe', 1, U, '2d8 ışıma, bonus eylem');
      if (sv >= 3) ekle('kanal', 'İlahi Kanal (Channel Divinity)', sv >= 11 ? 3 : 2, U, '', false, { kisa1: true });
      if (sv >= 5) ekle('binek', 'Yuvasız Find Steed', 1, U, '', false, { buyu: 'Find Steed' });
      if (alt === 'glory' && sv >= 15) ekle('gorkemli', 'Görkemli Savunma', bir('CHA'), U, `ZS +${bir('CHA')}`, false, { eko: 't' });
      if (alt === 'ancients' && sv >= 15) ekle('nobetci', 'Ölümsüz Nöbetçi', 1, U, `1 CP + ${3 * sv}`, false, { zar: `${3 * sv}`, sifa: 'ben' });
      if (alt && sv >= 20) ekle('yemin20', { devotion: 'Kutsal Hale', glory: 'Yaşayan Efsane', ancients: 'Kadim Şampiyon', vengeance: 'İntikam Meleği' }[alt] || 'Yemin gücü', 1, U, 'ya da 5. sv yuva', false, { eko: 'b' });
      break;
    case 'ranger':
      ekle('isaret', "Yuvasız Hunter's Mark", kademe([[1, 2], [5, 3], [9, 4], [13, 5], [17, 6]], sv), U, '', false, { buyu: "Hunter's Mark" });
      if (sv >= 10) ekle('yorulmaz', 'Yorulmaz', bir('WIS'), U, `1d8${isr(Math.max(0, M.WIS))} geçici CP`, false, { eko: 'e', zar: `1d8${isr(Math.max(0, M.WIS))}`, sifa: 'gecici' });
      if (sv >= 14) ekle('pece', 'Doğanın Peçesi', bir('WIS'), U, 'Görünmez', false, { eko: 'b', gorunmez: { son: 1 } });
      if (alt === 'gloomstalker') ekle('dehset', 'Dehşetli Vuruş', bir('WIS'), U, sv >= 11 ? '2d8 psişik' : '2d6 psişik', false, { gizli: true });
      if (alt === 'feywanderer') { if (sv >= 11) ekle('peritakviye', 'Yuvasız Summon Fey', 1, U, '', false, { buyu: 'Summon Fey' }); if (sv >= 15) ekle('puslugezgin', 'Yuvasız Misty Step', bir('WIS'), U, '', false, { buyu: 'Misty Step' }); }
      break;
    case 'rogue':
      if (alt === 'soulknife') { psi(); if (sv >= 13) ekle('psipece', 'Psişik Peçe', 1, U, '1 saat Görünmez', false, { eko: 'e', gorunmez: { biter: 'hasar' } }); if (sv >= 17) ekle('zihinparca', 'Zihni Parçala', 1, U, `KZ ${s24KZ(s, 'DEX')} BİL`, false, { kur: { yet: 'WIS', kz: s24KZ(s, 'DEX'), durum: 'Sersemlemiş' } }); }
      if (alt === 'arcanetrickster' && sv >= 17) ekle('buyuhirsiz', 'Büyü Hırsızı', 1, U, `KZ ${s24KZ(s, 'INT')} ZEK`, false, { eko: 't' });
      if (sv >= 20) ekle('sans', 'Şans Eseri', 1, K);
      break;
    case 'sorcerer':
      ekle('efsun', 'Doğuştan Efsun', 2, U, '1 dk: KZ +1, büyü saldırıları avantajlı', false, { eko: 'b', etki: 'Doğuştan Efsun' });
      if (sv >= 2) ekle('buyuPuani', 'Efsun Puanı', sv, U, '', true);
      if (sv >= 5) ekle('efsuntop', 'Efsun Toparlanması', 1, U, `kısa dinlenmede ${Math.floor(sv / 2)} puan`, false, { puanVer: ['buyuPuani', Math.floor(sv / 2)] });
      if (alt === 'wildmagic') { ekle('talih', 'Talihin Akışı (Tides of Chaos)', 1, U); if (sv >= 18) ekle('ehlidalga', 'Ehlileştirilmiş Dalga', 1, U); }
      if (alt === 'clockwork') { ekle('denge', 'Dengeyi Kurma', bir('CHA'), U, '', false, { eko: 't' }); if (sv >= 14) ekle('duzentrans', 'Düzen Transı', 1, U, '1 dk', false, { eko: 'b' }); if (sv >= 18) ekle('suvari', 'Çarklı Ruhlar Alayı', 1, U, '100 CP dağıt', false, { eko: 'e' }); }
      if (alt === 'draconic') { if (sv >= 14) ekle('kanat', 'Ejder Kanatları', 1, U, '1 saat 60 ft uçuş', false, { eko: 'b', etki: 'Ejder Kanatları' }); if (sv >= 18) ekle('ejderyoldas', 'Yuvasız Summon Dragon', 1, U, '', false, { buyu: 'Summon Dragon' }); }
      if (alt === 'aberrant' && sv >= 18) ekle('cokus', 'Uzamı Büken Çöküş', 1, U, `KZ ${s24KZ(s, 'CHA')} GÜÇ, 3d10 güç`, false, { eko: 'e', zar: '3d10', kur: { yet: 'STR', kz: s24KZ(s, 'CHA'), yari: true } });
      break;
    case 'warlock':
      if (sv >= 2) ekle('kurnazlik', 'Büyülü Kurnazlık', 1, U, sv >= 20 ? 'tüm pakt yuvaları' : 'pakt yuvalarının yarısı', false, { pakt: sv >= 20 ? 1 : 0.5 });
      if (sv >= 9) ekle('hamitemas', 'Yuvasız Contact Other Plane', 1, U, '', false, { buyu: 'Contact Other Plane' });
      if (alt === 'archfey') { ekle('periadim', 'Yuvasız Misty Step', bir('CHA'), U, '', false, { buyu: 'Misty Step' }); if (sv >= 10) ekle('buyuleyen', 'Büyüleyen Savunma', 1, U, 'hasar yarı', false, { eko: 't' }); }
      if (alt === 'celestial') { ekle('sifaliisik', 'Şifalı Işık (d6)', 1 + sv, U, `d6, bir kerede en çok ${bir('CHA')}`, false, { eko: 'b', zar: '1d6', sifa: 'biri', coklu: bir('CHA') }); if (sv >= 14) ekle('yakan', 'Yakan İntikam', 1, U, `2d8${isr(M.CHA)} ışıma`, false, { zar: `2d8${isr(M.CHA)}`, hasar: 'ışıma' }); }
      if (alt === 'fiend' && sv >= 6) ekle('iblisSans', 'Karanlığın Şansı', bir('CHA'), U, '+1d10', false, { zar: '1d10', aciklama: 'Kontrol ya da kurtarmaya ekle.' });
      if (alt === 'greatoldone' && sv >= 6) ekle('durugoru', 'Durugörür Savaşçı', 1, K, `KZ ${s24KZ(s, 'CHA')} BİL`, false, { eko: 'b', kur: { yet: 'WIS', kz: s24KZ(s, 'CHA') } });
      break;
    case 'wizard':
      ekle('toparlanma', 'Arkana Toparlanması', 1, U, `${Math.ceil(sv / 2)} seviyelik yuva, kısa dinlenmede`);
      if (alt === 'divination') ekle('kehanet', 'Kehanet zarları (Portent)', sv >= 14 ? 3 : 2, U, 'uzun dinlenmede d20 at, yaz');
      if (alt === 'illusion') { if (sv >= 6) ekle('hayali', 'Yuvasız Summon Beast / Fey', 2, U, '', false, { eko: 'e', buyuSec: ['Summon Beast', 'Summon Fey'] }); if (sv >= 10) ekle('benlik', 'Yanıltıcı Benlik', 1, K, 'saldırı ıskalar', false, { eko: 't' }); }
      break;
  }
}

/* ---- seçimler: 2014 grupları 5.5'te kapanır; ortak grupların 5.5 hâli "k24" alanında */
Object.assign(MANEVRALAR, {
  ambush: { ad: 'Pusu (Ambush)', kisa: 'Pusu', tur: 'ozel', eko: null, kural: '2024', aciklama: 'Gizlilik kontrolüne ya da inisiyatife üstünlük zarını ekle.' },
  bait: { ad: 'Oyala ve Yer Değiştir (Bait and Switch)', kisa: 'Yer Değiş', tur: 'ozel', eko: null, kural: '2024', aciklama: '5 ft içindeki bir gönüllüyle yer değiştir (en az 5 ft hareket harcar, fırsat saldırısı yok); biriniz sıradaki turunun başına dek zar kadar ZS kazanır.' },
  presence: { ad: 'Buyurgan Duruş (Commanding Presence)', kisa: 'Buyurgan Duruş', tur: 'ozel', eko: null, kural: '2024', aciklama: 'Gözdağı, Gösteri ya da İkna kontrolüne üstünlük zarını ekle.' },
  assessment: { ad: 'Taktik Değerlendirme (Tactical Assessment)', kisa: 'Taktik Değerlendirme', tur: 'ozel', eko: null, kural: '2024', aciklama: 'Tarih, Araştırma ya da Sezgi kontrolüne üstünlük zarını ekle.' },
});
function manevraListe(ch) { return Object.entries(MANEVRALAR).filter(([, M]) => !M.kural || K24(ch)); }
function secGrup(id, k24) { const g = SECIMLER.find(x => x.id === id); return g && k24 && g.k24 ? Object.assign({}, g, g.k24) : g; }
{
  const ORTAK = ['arkanum6', 'arkanum7', 'arkanum8', 'arkanum9', 'ustalik1', 'ustalik2', 'imza'];
  const g = id => SECIMLER.find(x => x.id === id); const sv = SEC_SV, alt = SEC_ALT;
  const cag = g('cagri').secenekler; const C = (k, ek, metin, ad) => Object.assign({}, cag[k], { on: ek || {} }, metin ? { aciklama: metin } : {}, ad ? { ad } : {});
  g('cagri').k24 = { sayi: s => [0, 1, 3, 3, 3, 5, 5, 6, 6, 7, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 10][Math.min(20, sv(s, 'warlock'))] || 0, secenekler: {
    pactBlade: { ad: 'Bıçak Paktı (Pact of the Blade)', aciklama: 'Bonus eylemle pakt silahı yaratır ya da büyülü bir silaha bağlanırsın; onunla yeterlisin, saldırı ve hasarda KAR kullanabilir, hasarını nekrotik, psişik ya da ışıma yapabilirsin.' },
    pactChain: { ad: 'Zincir Paktı (Pact of the Chain)', aciklama: 'Find Familiar\'ı eylemle yuvasız yaparsın; familiar özel biçimler alabilir ve saldırılarından biri yerine tepkisiyle saldırabilir.' },
    pactTome: { ad: 'Kitap Paktı (Pact of the Tome)', aciklama: 'Gölgelerin Kitabı: herhangi listeden 3 cantrip ve 2 adet 1. seviye ritüel büyüsü; kitap odak olarak da kullanılır.' },
    agonizing: C('agonizing', { sv: 2, eb: 1 }, 'Seçtiğin hasar cantripinin (burada Eldritch Blast) hasarına KAR eklersin.'),
    armor: C('armor'), devilsight: C('devilsight', { sv: 2 }, 'Büyülü olanlar dahil karanlıkta 120 ft görürsün.'), spear: C('spear', { sv: 2, eb: 1 }, 'Seçtiğin hasar cantripinin menzili warlock seviyen × 30 ft artar.'),
    fiendish: C('fiendish', { sv: 2 }, 'Kendine istediğin zaman yuvasız False Life yaparsın; geçici CP zarı en yüksek sayılır.'), mask: C('mask', { sv: 2 }), misty: C('misty', { sv: 2 }), otherworldly: C('otherworldly', { sv: 2 }), repelling: C('repelling', { sv: 2, eb: 1 }, 'Cantripinle vurduğun Büyük ya da daha küçük yaratığı 10 ft itebilirsin.'),
    eldritchmind: { ad: 'Gizemli Zihin (Eldritch Mind)', aciklama: 'Konsantrasyon için DAY kurtarmalarında avantaj.', on: {} },
    lessons: { ad: 'İlk Varlıkların Dersleri (Lessons of the First Ones)', aciklama: 'Bir köken hüneri kazanırsın (Hünerler alanına ekleyin; bu hüner yetenek artışı hakkından düşülmez).', on: { sv: 2 } },
    ascendant: C('ascendant', { sv: 5 }), eldritchsmite: { ad: 'Gizemli Darbe (Eldritch Smite)', aciklama: 'Turda bir kez pakt silahı isabetinde bir pakt yuvası harca: 1d8 + yuva seviyesi başına 1d8 güç; Devasa ya da daha küçükse Yerde.', on: { sv: 5, cagri: 'pactBlade' } },
    gaze: C('gaze', { sv: 5 }, 'Eylemle dokunduğun gönüllünün duyularını kullanır, 60 ft içindeyse büyülerini onun yerinden yaparsın.'), depths: { ad: 'Derinliklerin Armağanı (Gift of the Depths)', aciklama: 'Su altında nefes alır, yürüme hızın kadar yüzersin; uzun dinlenmede bir kez yuvasız Water Breathing.', on: { sv: 5 } },
    investment: { ad: 'Zincir Efendisinin Himayesi (Investment of the Chain Master)', aciklama: 'Familiar\'ın uçar ya da yüzer, bonus eylemle saldırır, büyü KZ\'ni kullanır, nekrotik/ışıma verebilir ve tepkinle hasarına direnç alır.', on: { sv: 5, cagri: 'pactChain' } },
    master: C('master', { sv: 5 }), oneshadows: C('oneshadows', { sv: 5 }, 'Loş ışıkta ya da karanlıkta kendine yuvasız Invisibility yaparsın.'), thirsting: C('thirsting', { sv: 5, cagri: 'pactBlade' }),
    whispers: C('whispers', { sv: 7 }), protectors: { ad: 'Koruyucuların Armağanı (Gift of the Protectors)', aciklama: 'Kitabına adı yazılı biri 0 CP yerine 1 CP\'de kalır (uzun dinlenmede bir kez).', on: { sv: 9, cagri: 'pactTome' } },
    lifedrinker: C('lifedrinker', { sv: 9, cagri: 'pactBlade' }, 'Turda bir kez pakt silahı isabetine +1d6 nekrotik, psişik ya da ışıma; bir can zarı harcayıp iyileşebilirsin.'), visions: C('visions', { sv: 9 }),
    devouring: { ad: 'Yutan Bıçak (Devouring Blade)', aciklama: 'Kana Susamış Bıçak iki ek saldırı verir (toplam üç).', on: { sv: 12, cagri: 'thirsting' } }, witchsight: C('witchsight', { sv: 15 }, '30 ft gerçek görüş.'),
  } };
  const mt = g('metabuyu').secenekler; const T = (k, m) => Object.assign({}, mt[k], { aciklama: m });
  g('metabuyu').k24 = { sayi: s => SEC_KADEME(sv(s, 'sorcerer'), [[2, 2], [10, 4], [17, 6]]), secenekler: {
    dikkatli: T('dikkatli', '1 puan: KAR değiştiricin kadar yaratık kurtarmayı otomatik başarır ve başarıda yarı hasar varsa hiç almaz.'), uzak: mt.uzak, guclu: mt.guclu, uzatilmis: T('uzatilmis', '1 puan: süre iki katı (en çok 24 saat) ve konsantrasyon kurtarmasında avantaj.'),
    yukseltilmis: T('yukseltilmis', '2 puan: bir hedef büyüye karşı kurtarmalarında dezavantajlı.'), hizli: mt.hizli, sessiz: mt.sessiz, ikiz: T('ikiz', '1 puan: yuva seviyesi artınca hedef sayısı artan büyünün etkin seviyesi 1 artar (bir hedef daha).'),
    arayan: { ad: 'Arayan Büyü (Seeking Spell)', aciklama: '1 puan: ıskalayan büyü saldırısını yeniden at (başka metabüyüyle birlikte kullanılabilir).' }, donusturulmus: { ad: 'Dönüştürülmüş Büyü (Transmuted Spell)', aciklama: '1 puan: asit, soğuk, ateş, yıldırım, zehir ya da gök gürültüsü hasarını bu türlerden birine çevir.' },
  } };
  const av = g('avciAv').secenekler; g('avciAv').k24 = { sayi: g('avciAv').sayi, secenekler: { kolos: av.kolos, ordu: av.ordu } };
  const as = g('avciSavunma').secenekler; g('avciSavunma').k24 = { sayi: g('avciSavunma').sayi, secenekler: { kacis: as.kacis, coklu24: { ad: as.coklu.ad, aciklama: 'Bir yaratık sana vurunca bu tur sana yapacağı diğer tüm saldırılar dezavantajlı.' } } };
  g('kitapCantrip').k24 = { sayi: (s, ch) => (((ch || {}).secimler || {}).cagri || []).includes('pactTome') ? 3 : 0 };
  g('sirlarLore').k24 = { ad: 'Büyülü Keşifler (Bilgi Okulu)', etiket: 'Keşif', sayi: g('sirlarLore').sayi, aday: b => BUYULER.filter(x => x.seviye <= (b.maxSeviye || 0) && /[CDW]/.test(x.siniflar)).map(x => x.ad), ipucu: 'Ruhban, Druid ya da Büyücü listesinden 2 büyü; her zaman hazır, sayıya girmez.' };
  SECIMLER.forEach(x => { const eski = x.sayi; if (!ORTAK.includes(x.id)) x.sayi = (s, ch) => (s.k24 ? 0 : eski(s, ch)); });
  const yeni = (id, ad, sayi, secenekler) => SECIMLER.push({ id, ad, kural: '2024', sayi: (s, ch) => (s.k24 ? sayi(s, ch) : 0), secenekler });
  yeni('ilahiDuzen', 'İlahi Düzen', s => (sv(s, 'cleric') >= 1 ? 1 : 0), { koruyucu: { ad: 'Koruyucu (Protector)', aciklama: 'Savaş silahları ve ağır zırh yeterliliği.' }, mucize: { ad: 'Mucize Yaratan (Thaumaturge)', aciklama: 'Bir ruhban cantripi daha; Arkana ve Din kontrollerine +BİL (en az 1).' } });
  yeni('kutsalVurus', 'Kutsanmış Vuruşlar (7. sv)', s => (sv(s, 'cleric') >= 7 ? 1 : 0), { ilahi: { ad: 'İlahi Vuruş (Divine Strike)', aciklama: 'Turda bir silah isabetine +1d8 nekrotik ya da ışıma (14. sv: 2d8).' }, guclu: { ad: 'Güçlü Büyü (Potent Spellcasting)', aciklama: 'Ruhban cantriplerinin hasarına BİL eklenir.' } });
  yeni('ilkelDuzen', 'İlkel Düzen', s => (sv(s, 'druid') >= 1 ? 1 : 0), { bilge: { ad: 'Büyü Bilgesi (Magician)', aciklama: 'Bir druid cantripi daha; Arkana ve Doğa kontrollerine +BİL (en az 1).' }, bekci: { ad: 'Bekçi (Warden)', aciklama: 'Savaş silahları ve orta zırh yeterliliği.' } });
  yeni('elementOfke', 'Element Öfkesi (7. sv)', s => (sv(s, 'druid') >= 7 ? 1 : 0), { guclu: { ad: 'Güçlü Büyü (Potent Spellcasting)', aciklama: 'Druid cantriplerinin hasarına BİL eklenir.' }, ilkel: { ad: 'İlkel Vuruş (Primal Strike)', aciklama: 'Turda bir silah ya da biçim isabetine +1d8 soğuk, ateş, yıldırım ya da gök gürültüsü (15. sv: 2d8).' } });
  const yb = (l) => s => (alt(s, 'barbarian', 'wildheart') && sv(s, 'barbarian') >= l ? 1 : 0);
  yeni('yabanOfke', 'Yabanın Öfkesi', yb(3), { ayi: { ad: 'Ayı', aciklama: 'Öfkeliyken güç, nekrotik, psişik ve ışıma dışındaki tüm hasarlara direnç.' }, kartal: { ad: 'Kartal', aciklama: 'Öfkelenirken Geri Çekilme ve Atılma yaparsın; öfkeliyken bonus eylemle ikisini birden.' }, kurt: { ad: 'Kurt', aciklama: 'Öfkeliyken 5 ft yanındaki düşmanlara müttefiklerinin saldırıları avantajlı.' } });
  yeni('yabanYuz', 'Yabanın Yüzü (6. sv)', yb(6), { baykus: { ad: 'Baykuş', aciklama: '60 ft karanlık görüş; varsa +60 ft.' }, panter: { ad: 'Panter', aciklama: 'Yürüme hızın kadar tırmanma hızı.' }, somon: { ad: 'Somon', aciklama: 'Yürüme hızın kadar yüzme hızı.' } });
  yeni('yabanGuc', 'Yabanın Gücü (14. sv)', yb(14), { sahin: { ad: 'Şahin', aciklama: 'Zırhsızken öfke boyunca yürüme hızın kadar uçarsın.' }, aslan: { ad: 'Aslan', aciklama: 'Öfkeliyken 5 ft yanındaki düşmanlar, senden (ya da başka bir Aslan barbardan) başkasına dezavantajla saldırır.' }, koc: { ad: 'Koç', aciklama: 'Öfkeliyken yakın saldırıyla vurduğun Büyük ya da daha küçük yaratık Yerde olur.' } });
  const stilli = (a, k) => (s, ch) => (ch && ch.stil === a && sv(s, k) >= 2 ? 2 : 0);
  SECIMLER.push({ id: 'kutsalCantrip', tur: 'buyu', ad: 'Kutsal Savaşçı cantrip\'leri', etiket: 'Stil', sayi: (s, ch) => (s.k24 ? stilli('blessed', 'paladin')(s, ch) : 0), blok: b => b.liste === 'P', aday: () => SEC_BUYU_LISTE('C', 0), ipucu: 'Ruhban listesinden 2 cantrip.' },
    { id: 'druidCantrip24', tur: 'buyu', ad: 'Druid Savaşçı cantrip\'leri', etiket: 'Stil', sayi: (s, ch) => (s.k24 ? stilli('druidic', 'ranger')(s, ch) : 0), blok: b => b.liste === 'R', aday: () => SEC_BUYU_LISTE('D', 0), ipucu: 'Druid listesinden 2 cantrip.' });
}
{ const _sok = secimOnKosul; secimOnKosul = function (on, s, ch) {
  if (on && on.cagri && !((ch.secimler || {}).cagri || []).includes(on.cagri)) return `${(secGrup('cagri', true).secenekler[on.cagri] || {}).ad} gerekir`;
  return _sok(on, s, ch);
}; }

/* ---- sürüm değişince: iki sürümün seçimleri ayrı saklanır, geri dönünce kaldığı yerden sürer */
const K24_ALT = { totem: 'wildheart' }, K24_ALT_GERI = { wildheart: 'totem' };
const K24_SAKLA = ['irk', 'altirk', 'arkaplan', 'serbestBonus', 'beceri', 'irkCantrip', 'irkHuner', 'ejder', 'apBonus', 'altsinif', 'stil', 'stil2', 'secimler', 'manevralar', 'arazi', 'ejderAtasi', 'druidCantrip', 'hunerSecim', 'ustalik', 'turBoy', 'turYetenek'];
{ const _kd = kuralDegistir; kuralDegistir = function (ch, yeni) {
  const eski = ch.kural || '2014'; if (eski === yeni) return;
  const kop = x => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const Y = ch.kuralYedek = ch.kuralYedek || {}; const al = {}; K24_SAKLA.forEach(k => { al[k] = kop(ch[k]); });
  al._sinif = ch.sinif; al._ek = (ch.ekSiniflar || []).map(e => ({ sinif: e.sinif, altsinif: e.altsinif, arazi: e.arazi })); Y[eski] = al;
  _kd(ch, yeni);
  const T = sinifTablo(ch); const H = yeni === '2024' ? K24_ALT : K24_ALT_GERI; const cevir = (id, a) => { const A = (T[id] || {}).altsiniflar || {}; const n = H[a] || a; return A[n] ? n : ''; };
  const once = Y[yeni];
  if (once && once._sinif === ch.sinif) K24_SAKLA.forEach(k => { if (once[k] !== undefined) ch[k] = kop(once[k]); });
  else {
    ch.altsinif = cevir(ch.sinif, ch.altsinif); ch.secimler = {}; ch.arazi = ''; ch.druidCantrip = ''; ch.ustalik = [];
    const st = (T[ch.sinif].savasStili || {}).liste || []; if (!st.includes(ch.stil)) ch.stil = '';
    if (ch.stil2 && SAVAS_STILLERI[ch.stil2].kural && yeni === '2014') ch.stil2 = '';
    const izin = new Set(manevraListe(ch).map(x => x[0])); ch.manevralar = (ch.manevralar || []).filter(m => izin.has(m));
    const bl = T[ch.sinif].beceriListesi; ch.beceri.sinif = (ch.beceri.sinif || []).filter(b => bl === TUM_BECERILER || bl.includes(b)); ch.beceri.ekAlt = []; ch.beceri.bilgi = [];
  }
  (ch.ekSiniflar || []).forEach((e, i) => { const o2 = once && once._ek && once._ek[i]; if (o2 && o2.sinif === e.sinif) { e.altsinif = o2.altsinif; e.arazi = o2.arazi; } else { e.altsinif = cevir(e.sinif, e.altsinif); e.arazi = ''; } });
  if (ch.oyun) { ch.oyun.form = null; ch.oyun.ofkeli = false; ch.oyun.cilgin = false; }
}; }
{ const _es = eksikSecimler; eksikSecimler = function (ch, s) { const L = _es.apply(this, arguments); return K24(ch) && Array.isArray(L) ? L.map(x => (typeof x === 'string' ? x.replace(/^Irk\b/, 'Tür') : x)) : L; }; }
