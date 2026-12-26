/* 2024 kuralları (5.5) — temel: türler, geçmişler, köken hünerleri, silah ustalığı.
   Kayıtlar 2014 tablolarına "y_" önekli kimliklerle eklenir; ch.kural === '2024' olan karakterler bunları kullanır.
   2014 karakterlerinin kayıtları ve hesapları değişmez. Açıklamalar bu program için yazılmış kısa özetlerdir. */
'use strict';

const K24 = ch => !!ch && ch.kural === '2024';
const K24_PB = 'yeterlilik bonusu kadar kez/uzun dinlenme';

/* ---------------------------------------------------------------- TÜRLER */
const K24_DUZ = (ad, en, ek) => ({ standard: Object.assign({ ad, en, ozellikler: [] }, ek || {}) });
Object.assign(IRKLAR, {
  y_aasimar: {
    ad: 'Aasimar', en: 'Aasimar', hiz: 30, boyut: 'Orta', boySecim: true, irkBuyuleri: [[1, 'Light', 'cantrip']], irkBuyuYetenek: 'CHA',
    ozellikler: [
      ['Karanlık Görüş', '60 ft içinde karanlıkta görebilir.'],
      ['Göksel Direnç', 'Nekrotik ve ışıma hasarına direnç.'],
      ['Şifalı Dokunuş', s => `Büyü eylemi: dokunduğun yaratık ${s.pb}d4 CP kazanır (uzun dinlenmede 1 kez).`],
      ['Işık Taşıyıcı', 'Light cantrip\'ini bilir (Karizma ile).'],
      ['Göksel Tecelli', s => `3. seviyede, bonus eylemle 1 dakika dönüşüm (uzun dinlenmede 1 kez). Her seferinde biri seçilir: Göksel Kanatlar (hızın kadar uçuş), İç Işıltı (10 ft ışık; turunun sonunda 10 ft içindekilere ${s.pb} ışıma) ya da Nekrotik Örtü (10 ft içindeki düşmanlar KZ ${8 + s.pb + s.mod.CHA} KAR kurtarması atar, başaramazsa sıradaki turunun sonuna dek korkar). Dönüşümdeyken her turunda bir hedefe +${s.pb} ek hasar.`],
    ],
    altirklar: K24_DUZ('Aasimar', 'Aasimar'),
  },
  y_dragonborn: {
    ad: 'Ejderdoğan', en: 'Dragonborn', hiz: 30, boyut: 'Orta', ejderSoyu: true,
    ozellikler: [
      ['Ejder Soyu', s => `Soy: ${s.ejder ? s.ejder.ad + ' ejderha (' + s.ejder.hasar + ')' : '—'}.`],
      ['Nefes Silahı', s => `Saldırı eyleminde saldırılardan birinin yerine: 15 ft koni ya da 30 ft çizgi (5 ft geniş), ${s.nefesZar} ${s.ejder ? s.ejder.hasar.toLocaleLowerCase('tr') : ''} hasarı, KZ ${s.nefesDC} ÇEV kurtarması (başarıda yarı). ${s.pb} kez/uzun dinlenme.`],
      ['Hasar Direnci', s => `${s.ejder ? s.ejder.hasar : 'Soyun hasar türü'} hasarına direnç.`],
      ['Karanlık Görüş', '60 ft içinde karanlıkta görebilir.'],
      ['Ejder Uçuşu', '5. seviyede, bonus eylemle 10 dakika hayalet kanatlar: yürüme hızın kadar uçuş (uzun dinlenmede 1 kez).'],
    ],
    altirklar: K24_DUZ('Ejderdoğan', 'Dragonborn'),
  },
  y_dwarf: {
    ad: 'Cüce', en: 'Dwarf', hiz: 30, boyut: 'Orta',
    ozellikler: [
      ['Karanlık Görüş', '120 ft içinde karanlıkta görebilir.'],
      ['Cüce Dayanıklılığı', 'Zehir hasarına direnç; Zehirlenmiş durumundan kaçınma ve kurtulma zarlarında avantaj.'],
      ['Cüce Sağlamlığı', 'Azami CP her seviye için +1.'],
      ['Taş Bilgisi', s => `Bonus eylem: taş yüzeye değerken 10 dakika boyunca 60 ft titreşim duyusu. ${s.pb} kez/uzun dinlenme.`],
    ],
    altirklar: K24_DUZ('Cüce', 'Dwarf', { hpSeviyeBasi: 1 }),
  },
  y_elf: {
    ad: 'Elf', en: 'Elf', hiz: 30, boyut: 'Orta', serbestBeceri: 1, serbestBeceriListe: ['insight', 'perception', 'survival'], yetenekSecim: true,
    ozellikler: [
      ['Karanlık Görüş', '60 ft içinde karanlıkta görebilir.'],
      ['Peri Soyu', 'Büyülenmiş durumundan kaçınma ve kurtulma zarlarında avantaj.'],
      ['Keskin Duyular', 'Sezgi, Algı ya da Hayatta Kalma becerilerinden birinde yeterlilik.'],
      ['Trans', 'Uyumaz, büyüyle uyutulamaz; uzun dinlenmeyi 4 saatlik meditasyonla tamamlar.'],
    ],
    altirklar: {
      drow: { ad: 'Drow', en: 'Drow', irkBuyuleri: [[1, 'Dancing Lights', 'cantrip'], [3, 'Faerie Fire', '1/uzun dinlenme'], [5, 'Darkness', '1/uzun dinlenme']], irkBuyuYetenek: 'CHA',
        ozellikler: [['Üstün Karanlık Görüş', 'Karanlık görüş 120 ft.'], ['Drow Soyu', 'Dancing Lights; 3. seviyede Faerie Fire, 5. seviyede Darkness. Büyüler uzun dinlenmede 1 kez yuvasız, ayrıca yuvayla yapılır.']] },
      high: { ad: 'Yüksek Elf', en: 'High Elf', irkBuyuleri: [[1, 'Prestidigitation', 'cantrip'], [3, 'Detect Magic', '1/uzun dinlenme'], [5, 'Misty Step', '1/uzun dinlenme']], irkBuyuYetenek: 'INT',
        ozellikler: [['Yüksek Elf Soyu', 'Prestidigitation (uzun dinlenmede başka bir Büyücü cantrip\'iyle değiştirilebilir); 3. seviyede Detect Magic, 5. seviyede Misty Step.']] },
      wood: { ad: 'Orman Elfi', en: 'Wood Elf', hiz: 35, irkBuyuleri: [[1, 'Druidcraft', 'cantrip'], [3, 'Longstrider', '1/uzun dinlenme'], [5, 'Pass without Trace', '1/uzun dinlenme']], irkBuyuYetenek: 'WIS',
        ozellikler: [['Orman Elfi Soyu', 'Hız 35 ft; Druidcraft; 3. seviyede Longstrider, 5. seviyede Pass without Trace.']] },
    },
  },
  y_gnome: {
    ad: 'Gnom', en: 'Gnome', hiz: 30, boyut: 'Küçük', yetenekSecim: true,
    ozellikler: [
      ['Karanlık Görüş', '60 ft içinde karanlıkta görebilir.'],
      ['Gnom Kurnazlığı', 'Zekâ, Bilgelik ve Karizma kurtarmalarında avantaj.'],
    ],
    altirklar: {
      forest: { ad: 'Orman Gnomu', en: 'Forest Gnome', irkBuyuleri: [[1, 'Minor Illusion', 'cantrip'], [1, 'Speak with Animals', K24_PB]], irkBuyuYetenek: 'INT',
        ozellikler: [['Orman Gnomu Soyu', 'Minor Illusion bilir; Speak with Animals her zaman hazırdır ve yeterlilik bonusu kadar kez yuvasız yapılır.']] },
      rock: { ad: 'Kaya Gnomu', en: 'Rock Gnome', irkBuyuleri: [[1, 'Mending', 'cantrip'], [1, 'Prestidigitation', 'cantrip']], irkBuyuYetenek: 'INT',
        ozellikler: [['Kaya Gnomu Soyu', 'Mending ve Prestidigitation bilir; Prestidigitation ile 10 dakikada küçük mekanik aygıt yapar (en çok 3, 8 saat dayanır).']] },
    },
  },
  y_goliath: {
    ad: 'Goliath', en: 'Goliath', hiz: 35, boyut: 'Orta',
    ozellikler: [
      ['İri Biçim', '5. seviyede, bonus eylemle 10 dakika Büyük boya geçer: GÜÇ kontrollerinde avantaj, hız +10 ft (uzun dinlenmede 1 kez).'],
      ['Güçlü Yapı', 'Yakalanmış durumundan kurtulma zarlarında avantaj; taşıma kapasitesinde bir boy büyük sayılır.'],
    ],
    altirklar: {
      cloud: { ad: 'Bulut Devi Soyu', en: 'Cloud Goliath', ozellikler: [['Bulut Sıçrayışı', s => `Bonus eylem: gördüğün boş bir yere 30 ft ışınlan. ${s.pb} kez/uzun dinlenme.`]] },
      fire: { ad: 'Ateş Devi Soyu', en: 'Fire Goliath', ozellikler: [['Kavuran Ateş', s => `Saldırıyla vurup hasar verdiğinde +1d10 ateş hasarı. ${s.pb} kez/uzun dinlenme.`]] },
      frost: { ad: 'Buz Devi Soyu', en: 'Frost Goliath', ozellikler: [['Buz Ürpertisi', s => `Saldırıyla vurup hasar verdiğinde +1d6 soğuk hasarı; hedefin hızı sıradaki turunun başına dek 10 ft azalır. ${s.pb} kez/uzun dinlenme.`]] },
      hill: { ad: 'Tepe Devi Soyu', en: 'Hill Goliath', ozellikler: [['Yere Seren Darbe', s => `Büyük ya da daha küçük bir yaratığa vurup hasar verdiğinde onu yere serersin. ${s.pb} kez/uzun dinlenme.`]] },
      stone: { ad: 'Taş Devi Soyu', en: 'Stone Goliath', ozellikler: [['Taş Dayanıklılığı', s => `Hasar aldığında tepkiyle hasarı 1d12${s.mod.CON ? isaret(s.mod.CON) : ''} azalt. ${s.pb} kez/uzun dinlenme.`]] },
      storm: { ad: 'Fırtına Devi Soyu', en: 'Storm Goliath', ozellikler: [['Fırtına Gürlemesi', s => `60 ft içindeki bir yaratık sana hasar verince tepkiyle ona 1d8 gök gürültüsü hasarı. ${s.pb} kez/uzun dinlenme.`]] },
    },
  },
  y_halfling: {
    ad: 'Buçukluk', en: 'Halfling', hiz: 30, boyut: 'Küçük',
    ozellikler: [
      ['Cesur', 'Korkmuş durumundan kaçınma ve kurtulma zarlarında avantaj.'],
      ['Buçukluk Çevikliği', 'Kendinden en az bir boy büyük yaratıkların alanından geçebilir (orada duramaz).'],
      ['Şanslı', 'd20 testinde 1 gelirse zarı yeniden atar ve yeni sonucu kullanır.'],
      ['Doğuştan Sinsi', 'Kendinden en az bir boy büyük bir yaratığın arkasında bile Saklanma eylemi yapabilir.'],
    ],
    altirklar: K24_DUZ('Buçukluk', 'Halfling'),
  },
  y_human: {
    ad: 'İnsan', en: 'Human', hiz: 30, boyut: 'Orta', boySecim: true, serbestBeceri: 1,
    ozellikler: [
      ['Becerikli', 'Her uzun dinlenmenin sonunda Kahramanca İlham kazanır.'],
      ['Yetenekli', 'Seçtiği bir beceride yeterlilik.'],
      ['Çok Yönlü', 'Seçtiği bir köken hünerini alır.'],
    ],
    altirklar: K24_DUZ('İnsan', 'Human', { feat: true, kokenFeat: true }),
  },
  y_orc: {
    ad: 'Ork', en: 'Orc', hiz: 30, boyut: 'Orta',
    ozellikler: [
      ['Karanlık Görüş', '120 ft içinde karanlıkta görebilir.'],
      ['Adrenalin Patlaması', s => `Bonus eylemle Atılma; ${s.pb} geçici CP kazanır. ${s.pb} kez, kısa ya da uzun dinlenmede yenilenir.`],
      ['Amansız Dayanıklılık', '0 CP\'ye düşüp ölmediğinde 1 CP ile ayakta kalır (uzun dinlenmede 1 kez).'],
    ],
    altirklar: K24_DUZ('Ork', 'Orc'),
  },
  y_tiefling: {
    ad: 'Tiefling', en: 'Tiefling', hiz: 30, boyut: 'Orta', boySecim: true, yetenekSecim: true,
    ozellikler: [
      ['Karanlık Görüş', '60 ft içinde karanlıkta görebilir.'],
      ['Öte Dünya Havası', 'Thaumaturgy cantrip\'ini bilir.'],
    ],
    altirklar: {
      abyssal: { ad: 'Abis Mirası', en: 'Abyssal', irkBuyuYetenek: 'CHA', irkBuyuleri: [[1, 'Thaumaturgy', 'cantrip'], [1, 'Poison Spray', 'cantrip'], [3, 'Ray of Sickness', '1/uzun dinlenme'], [5, 'Hold Person', '1/uzun dinlenme']],
        ozellikler: [['Abis Mirası', 'Zehir hasarına direnç; Poison Spray; 3. seviyede Ray of Sickness, 5. seviyede Hold Person.']] },
      chthonic: { ad: 'Yeraltı Mirası', en: 'Chthonic', irkBuyuYetenek: 'CHA', irkBuyuleri: [[1, 'Thaumaturgy', 'cantrip'], [1, 'Chill Touch', 'cantrip'], [3, 'False Life', '1/uzun dinlenme'], [5, 'Ray of Enfeeblement', '1/uzun dinlenme']],
        ozellikler: [['Yeraltı Mirası', 'Nekrotik hasara direnç; Chill Touch; 3. seviyede False Life, 5. seviyede Ray of Enfeeblement.']] },
      infernal: { ad: 'Cehennem Mirası', en: 'Infernal', irkBuyuYetenek: 'CHA', irkBuyuleri: [[1, 'Thaumaturgy', 'cantrip'], [1, 'Fire Bolt', 'cantrip'], [3, 'Hellish Rebuke', '1/uzun dinlenme'], [5, 'Darkness', '1/uzun dinlenme']],
        ozellikler: [['Cehennem Mirası', 'Ateş hasarına direnç; Fire Bolt; 3. seviyede Hellish Rebuke, 5. seviyede Darkness.']] },
    },
  },
});
/* 2024: diller türden değil karakterden gelir — Ortak dil + seçilen iki dil */
Object.entries(IRKLAR).forEach(([k, v]) => { if (k.startsWith('y_')) { v.kural = '2024'; v.diller = ['Ortak']; v.ekDil = 2; } });

/* ---------------------------------------------------------------- KÖKEN HÜNERLERİ (origin feats) */
Object.assign(HUNERLER, {
  'alert 2024': { ad: 'Tetikte 2024', kural: '2024', aciklama: 'İnisiyatife yeterlilik bonusunu ekler; inisiyatif atıldıktan sonra sıranı gönüllü bir müttefikinle değiştirebilirsin.' },
  'crafter': { ad: 'Zanaatkâr', kural: '2024', aciklama: 'Üç zanaatkâr aletinde yeterlilik; büyüsüz eşyalarda %20 indirim; uzun dinlenmede ertesi güne kadar dayanan basit bir eşya yaparsın.' },
  'healer 2024': { ad: 'Şifacı 2024', kural: '2024', aciklama: 'Şifacı çantasının bir kullanımıyla 5 ft içindeki yaratık bir Can Zarı harcar; zar + senin yeterlilik bonusun kadar CP kazanır. İyileştirme zarlarında 1\'leri yeniden atarsın.' },
  'lucky 2024': { ad: 'Şanslı 2024', kural: '2024', aciklama: 'Yeterlilik bonusu kadar şans puanı (uzun dinlenmede yenilenir): kendi d20 testine avantaj ya da sana yapılan saldırıya dezavantaj verirsin.' },
  'musician': { ad: 'Müzisyen', kural: '2024', aciklama: 'Üç müzik aletinde yeterlilik; kısa ya da uzun dinlenme sonunda yeterlilik bonusu kadar müttefike Kahramanca İlham verirsin.' },
  'tavern brawler 2024': { ad: 'Meyhane Kavgacısı 2024', kural: '2024', aciklama: 'Silahsız vuruş 1d4 + GÜÇ, 1 gelen hasar zarı yeniden atılır; doğaçlama silahlarda yeterlilik; turda bir kez silahsız vuruşla vurunca hedefi 5 ft itersin.' },
});
const K24_KOKEN = ['alert 2024', 'crafter', 'healer 2024', 'lucky 2024', 'magic initiate', 'musician', 'savage attacker', 'skilled', 'tavern brawler 2024', 'tough'];
const K24_ESKI_HUNER = ['alert', 'healer', 'lucky', 'tavern brawler']; // 2024 sürümü olanlar
const K24_BUYU_CIRAGI = ['C', 'D', 'W'];
const k24FeatAd = k => k.replace(/\b\w/g, c => c.toUpperCase());
/* kurala göre seçilebilir hünerler */
function hunerListesi(ch, koken) {
  return Object.entries(HUNERLER).filter(([k, v]) => koken ? K24_KOKEN.includes(k) : K24(ch) ? !K24_ESKI_HUNER.includes(k) : !v.kural);
}

/* ---------------------------------------------------------------- GEÇMİŞLER
   [kimlik, ad, en, yetenekler, hüner, beceriler, araç, ekipman, ao, kişilik tablosu, büyü listesi] */
[
  ['acolyte', 'Rahip Yamağı', 'Acolyte', 'INT WIS CHA', 'magic initiate', 'insight religion', 'Hattat malzemeleri', 'Hattat malzemeleri, dua kitabı, kutsal sembol, 10 yaprak parşömen, cüppe', 8, 'acolyte', 'C'],
  ['artisan', 'Zanaatkâr', 'Artisan', 'STR DEX INT', 'crafter', 'investigation persuasion', 'Bir zanaatkâr aleti', 'Zanaatkâr aletleri, 2 kese, gezgin kıyafeti', 32, 'guildartisan'],
  ['charlatan', 'Şarlatan', 'Charlatan', 'DEX CON CHA', 'skilled', 'deception sleight', 'Sahtecilik kiti', 'Sahtecilik kiti, kostüm, şık kıyafetler', 15, 'charlatan'],
  ['criminal', 'Suçlu', 'Criminal', 'DEX CON INT', 'alert 2024', 'sleight stealth', 'Hırsız aletleri', '2 hançer, hırsız aletleri, levye, 2 kese, gezgin kıyafeti', 16, 'criminal'],
  ['entertainer', 'Sanatçı', 'Entertainer', 'STR DEX CHA', 'musician', 'acrobatics performance', 'Bir müzik aleti', 'Müzik aleti, 2 kostüm, ayna, parfüm, gezgin kıyafeti', 11, 'entertainer'],
  ['farmer', 'Çiftçi', 'Farmer', 'STR CON WIS', 'tough', 'animal nature', 'Marangoz aletleri', 'Orak, marangoz aletleri, şifacı çantası, demir tencere, kürek, gezgin kıyafeti', 30, 'folkhero'],
  ['guard', 'Muhafız', 'Guard', 'STR INT WIS', 'alert 2024', 'athletics perception', 'Bir oyun takımı', 'Mızrak, hafif arbalet, 20 arbalet oku, oyun takımı, kapaklı fener, kelepçe, sadak, gezgin kıyafeti', 12, 'soldier'],
  ['guide', 'Rehber', 'Guide', 'DEX CON WIS', 'magic initiate', 'stealth survival', 'Haritacı aletleri', 'Kısa yay, 20 ok, haritacı aletleri, uyku tulumu, sadak, çadır, gezgin kıyafeti', 3, 'outlander', 'D'],
  ['hermit', 'Münzevi', 'Hermit', 'CON WIS CHA', 'healer 2024', 'medicine religion', 'Şifalı ot kiti (Herbalism kit)', 'Asa, şifalı ot kiti, uyku tulumu, felsefe kitabı, lamba, 3 şişe yağ, gezgin kıyafeti', 16, 'hermit'],
  ['merchant', 'Tüccar', 'Merchant', 'CON INT CHA', 'lucky 2024', 'animal persuasion', 'Seyrüsefer aletleri', 'Seyrüsefer aletleri, 2 kese, gezgin kıyafeti', 22, 'guildartisan'],
  ['noble', 'Soylu', 'Noble', 'STR INT CHA', 'skilled', 'history persuasion', 'Bir oyun takımı', 'Oyun takımı, şık kıyafetler, parfüm', 29, 'noble'],
  ['sage', 'Bilge', 'Sage', 'CON INT WIS', 'magic initiate', 'arcana history', 'Hattat malzemeleri', 'Asa, hattat malzemeleri, tarih kitabı, 8 yaprak parşömen, cüppe', 8, 'sage', 'W'],
  ['sailor', 'Denizci', 'Sailor', 'STR DEX WIS', 'tavern brawler 2024', 'acrobatics perception', 'Seyrüsefer aletleri', 'Hançer, seyrüsefer aletleri, halat, gezgin kıyafeti', 20, 'sailor'],
  ['scribe', 'Kâtip', 'Scribe', 'DEX INT WIS', 'skilled', 'investigation perception', 'Hattat malzemeleri', 'Hattat malzemeleri, şık kıyafetler, lamba, 3 şişe yağ, 12 yaprak parşömen', 23, 'sage'],
  ['soldier', 'Asker', 'Soldier', 'STR DEX CON', 'savage attacker', 'athletics intimidation', 'Bir oyun takımı', 'Mızrak, kısa yay, 20 ok, oyun takımı, şifacı çantası, sadak, gezgin kıyafeti', 14, 'soldier'],
  ['wayfarer', 'Yolcu', 'Wayfarer', 'DEX WIS CHA', 'lucky 2024', 'insight stealth', 'Hırsız aletleri', '2 hançer, hırsız aletleri, oyun takımı, uyku tulumu, 2 kese, gezgin kıyafeti', 16, 'urchin'],
].forEach(([k, ad, en, yet, feat, bec, arac, ekipman, para, kisilik, liste]) => {
  ARKAPLANLAR['y_' + k] = { ad, en, kural: '2024', yetenekler: yet.split(' '), feat, featListe: liste || '', beceriler: bec.split(' '), araclar: [arac], ekDil: 0,
    ozellik: ['Köken Hüneri', `${HUNERLER[feat].ad}${liste ? ` (${{ C: 'Ruhban', D: 'Druid', W: 'Büyücü' }[liste]} listesi)` : ''}: ${HUNERLER[feat].aciklama}`], ekipman, para };
  if (typeof KISILIK_TABLOLARI !== 'undefined') KISILIK_TABLOLARI['y_' + k] = KISILIK_TABLOLARI[kisilik];
});

/* geçmişin yetenek artışı: ch.apBonus = { tur: '21' | '111', iki, bir } */
function apBonusHesapla(ch, ap) {
  const b = {}; if (!ap || !ap.yetenekler) return { b, tamam: true };
  const a = ch.apBonus || {};
  if (a.tur === '111') { ap.yetenekler.forEach(y => (b[y] = 1)); return { b, tamam: true }; }
  const iki = ap.yetenekler.includes(a.iki) ? a.iki : '', bir = ap.yetenekler.includes(a.bir) && a.bir !== iki ? a.bir : '';
  if (iki) b[iki] = 2; if (bir) b[bir] = 1;
  return { b, tamam: !!(iki && bir) };
}

/* ---------------------------------------------------------------- SİLAH USTALIĞI */
const USTALIK = {
  cleave: { ad: 'Yarma', aciklama: () => 'Vurunca, hedefin 5 ft yakınındaki ve erimindeki ikinci bir yaratığa da saldırı atabilirsin; vurursa silahın hasarı uygulanır (pozitif yetenek bonusu eklenmez). Turda bir kez.' },
  graze: { ad: 'Sıyırma', aciklama: (s, m) => `Iskalasan da hedef ${m === undefined ? 'yetenek değiştiricin kadar' : Math.max(0, m)} hasar alır (silahın hasar türü).` },
  nick: { ad: 'Çentik', aciklama: () => 'Hafif silahla yapılan ek saldırı, bonus eylem yerine Saldırı eyleminin içinde yapılır. Turda bir kez.' },
  push: { ad: 'İtme', aciklama: () => 'Vurunca, Büyük ya da daha küçük hedefi 10 ft uzağa itebilirsin.' },
  sap: { ad: 'Zayıflatma', aciklama: () => 'Vurunca, hedef sıradaki turunun başına dek yapacağı ilk saldırıda dezavantajlıdır.' },
  slow: { ad: 'Yavaşlatma', aciklama: () => 'Vurup hasar verince hedefin hızı sıradaki turunun başına dek 10 ft azalır (birikmez).' },
  topple: { ad: 'Devirme', aciklama: (s, m) => `Vurunca hedef ${m === undefined ? '' : `KZ ${8 + s.pb + m} `}DAY kurtarması atar; başaramazsa yere serilir.` },
  vex: { ad: 'Bunaltma', aciklama: () => 'Vurup hasar verince, sıradaki turunun sonuna dek aynı hedefe yapacağın ilk saldırı avantajlıdır.' },
};
const SILAH_USTALIK = {
  Club: 'slow', Dagger: 'nick', Greatclub: 'push', Handaxe: 'vex', Javelin: 'slow', 'Light hammer': 'nick', Mace: 'sap', Quarterstaff: 'topple', Sickle: 'nick', Spear: 'sap',
  'Light crossbow': 'slow', Dart: 'vex', Shortbow: 'vex', Sling: 'slow',
  Battleaxe: 'topple', Flail: 'sap', Glaive: 'graze', Greataxe: 'cleave', Greatsword: 'graze', Halberd: 'cleave', Lance: 'topple', Longsword: 'sap', Maul: 'topple', Morningstar: 'sap', Pike: 'push',
  Rapier: 'vex', Scimitar: 'nick', Shortsword: 'vex', Trident: 'topple', 'War pick': 'sap', Warhammer: 'push', Whip: 'slow',
  Blowgun: 'vex', 'Hand crossbow': 'vex', 'Heavy crossbow': 'push', Longbow: 'slow', Musket: 'slow', Pistol: 'vex',
};
/* 2024'te değişen silah değerleri */
const SILAH_2024 = { Trident: { zar: '1d8', ozl: ['thrown', 'versatile:1d10'] }, Lance: { zar: '1d10', ozl: ['heavy', 'reach', 'two-handed'] }, 'War pick': { ozl: ['versatile:1d10'] } };
function silahKural(w, ch) { return w && K24(ch) && SILAH_2024[w.id] ? Object.assign({}, w, SILAH_2024[w.id]) : w; }
const USTALIK_SAYI = { barbarian: [[1, 2], [4, 3], [10, 4]], fighter: [[1, 3], [4, 4], [10, 5], [16, 6]], paladin: [[1, 2]], ranger: [[1, 2]], rogue: [[1, 2]] };
function ustalikHesapla(ch, s) {
  s.ustalikSayi = 0; s.ustalik = []; s.ustalikAday = [];
  if (!K24(ch)) return;
  const kaynak = s.siniflar.filter(c => USTALIK_SAYI[c.id]); if (!kaynak.length) return;
  s.ustalikSayi = kaynak.reduce((t, c) => t + USTALIK_SAYI[c.id].reduce((n, [l, x]) => (c.sv >= l ? x : n), 0), 0);
  const yalnizYakin = kaynak.every(c => c.id === 'barbarian');
  s.ustalikAday = SILAHLAR.filter(w => (s.silahP.has(w.kat) || s.silahP.has(w.id)) && (!yalnizYakin || w.tur === 'melee')).map(w => w.id);
  s.ustalik = [...new Set((ch.ustalik || []).filter(id => s.ustalikAday.includes(id)))].slice(0, s.ustalikSayi);
}

/* ---------------------------------------------------------------- KURAL DEĞİŞTİRME (2014 ⇄ 2024) */
const K24_IRK = { dwarf: 'y_dwarf', elf: 'y_elf', halfling: 'y_halfling', human: 'y_human', dragonborn: 'y_dragonborn', gnome: 'y_gnome', halfelf: 'y_elf', halforc: 'y_orc', tiefling: 'y_tiefling' };
const K24_IRK_GERI = { y_dwarf: 'dwarf', y_elf: 'elf', y_halfling: 'halfling', y_human: 'human', y_dragonborn: 'dragonborn', y_gnome: 'gnome', y_orc: 'halforc', y_tiefling: 'tiefling', y_goliath: 'human', y_aasimar: 'human' };
const K24_AP = { folkhero: 'y_farmer', guildartisan: 'y_artisan', outlander: 'y_guide', urchin: 'y_wayfarer', custom: 'y_soldier' };
const K24_AP_GERI = { y_farmer: 'folkhero', y_artisan: 'guildartisan', y_guide: 'outlander', y_wayfarer: 'urchin', y_guard: 'soldier', y_merchant: 'guildartisan', y_scribe: 'sage' };
function kuralDegistir(ch, yeni) {
  const eskiAlt = ch.altirk;
  if (yeni === '2024') {
    ch.kural = '2024'; ch.irk = K24_IRK[ch.irk] || (IRKLAR[ch.irk] && IRKLAR[ch.irk].kural ? ch.irk : 'y_human');
    if (!ch.arkaplan.startsWith('y_')) ch.arkaplan = K24_AP[ch.arkaplan] || (ARKAPLANLAR['y_' + ch.arkaplan] ? 'y_' + ch.arkaplan : 'y_soldier');
  } else {
    ch.silahlar = (ch.silahlar || []).filter(id => !(SILAHLAR.find(w => w.id === id) || {}).k24);
    ch.kural = '2014'; ch.irk = K24_IRK_GERI[ch.irk] || (IRKLAR[ch.irk] && !IRKLAR[ch.irk].kural ? ch.irk : 'human');
    if (ch.arkaplan.startsWith('y_')) ch.arkaplan = K24_AP_GERI[ch.arkaplan] || (ARKAPLANLAR[ch.arkaplan.slice(2)] ? ch.arkaplan.slice(2) : 'soldier');
  }
  const A = IRKLAR[ch.irk].altirklar; ch.altirk = A[eskiAlt] ? eskiAlt : Object.keys(A)[0];
  ch.serbestBonus = []; ch.beceri.irk = []; ch.beceri.yedek = []; ch.irkCantrip = ''; ch.irkHuner = ''; ch.apBonus = { tur: '21', iki: '', bir: '' };
  apFeatAyarla(ch);
}
/* geçmiş Büyü Çırağı veriyorsa sınıf listesi sabittir */
function apFeatAyarla(ch) {
  const ap = ARKAPLANLAR[ch.arkaplan]; if (!ap || !ap.featListe) return;
  ch.hunerSecim = ch.hunerSecim || {}; const mi = ch.hunerSecim['magic initiate'];
  if (!mi || mi.liste !== ap.featListe) ch.hunerSecim['magic initiate'] = { liste: ap.featListe, yet: mi && mi.yet || '' };
}
