/* 5.5 (2024) büyüleri ve hünerleri. Metinler bu program için yazılmış kısa Türkçe özetlerdir.
   Büyü ve hüner adları iki sürümde ortaktır; surum24(true/false) kayıtları yerinde değiştirir, 2014'e dönünce özgün kayıt aynen geri gelir.
   hesapla(ch) her çağrıda karakterin sürümünü seçer. */
'use strict';

const B24_K1 = 'Konsantrasyon, 1 dakikaya kadar', B24_K10 = 'Konsantrasyon, 10 dakikaya kadar', B24_KS = 'Konsantrasyon, 1 saate kadar';
/* ---- yeni büyüler: ad|seviye|okul|sınıflar|yapılış|menzil|bileşen|süre|açıklama */
const BUYU_YENI24 = `
Elementalism|0|Tr|DSW|1 eylem|30 ft|V, S|Anında|Elementlere küçük bir dokunuş: hafif bir esinti, ince bir toz tabakası, zararsız kıvılcım ve renkli duman, serin bir sis ya da bir bardak su yaratırsın; ya da avuç içi kadar toprak, ateş, duman veya suya bir saatliğine kaba bir şekil verirsin.
Mind Sliver|0|En|SKW|1 eylem|60 ft|V|1 tur|Hedefin zihnine ince bir acı saplarsın: ZEK kurtarması, başarısızsa 1d6 psişik hasarı alır ve sıradaki turunun sonuna dek yapacağı ilk kurtarma zarından 1d4 düşer. Hasar 5., 11. ve 17. seviyede birer zar artar.
Sorcerous Burst|0|Ev|S|1 eylem|120 ft|V, S|Anında|Menzilli büyü saldırısı; isabette seçtiğin türde (asit, soğuk, ateş, yıldırım, zehir, psişik ya da gök gürültüsü) 1d8 büyü hasarı. Zarda 8 gelirse bir d8 daha atıp eklersin (en çok büyü yeteneği değiştiricin kadar ek zar). Hasar 5., 11. ve 17. seviyede birer zar artar.
Starry Wisp|0|Ev|BD|1 eylem|60 ft|V, S|Anında|Bir ışık zerresi fırlatırsın: menzilli büyü saldırısı, isabette 1d8 ışıma hasarı. Hedef sıradaki turunun sonuna dek 10 ft loş ışık saçar ve görünmezlikten yararlanamaz. Hasar 5., 11. ve 17. seviyede birer zar artar.
Thunderclap|0|Ev|BDSKW|1 eylem|Kendisi (5 ft yarıçap)|S|Anında|100 ft'ten duyulan bir patlama: 5 ft içindeki diğer her yaratık DAY kurtarması yapar, başarısızsa 1d6 gök gürültüsü hasarı alır. Hasar 5., 11. ve 17. seviyede birer zar artar.
Toll the Dead|0|Ne|CKW|1 eylem|60 ft|V, S|Anında|Hedefin çevresinde bir ölüm çanı çalar: BİL kurtarması, başarısızsa 1d8 nekrotik hasarı; hedefin CP'si eksikse zar d12 olur. Hasar 5., 11. ve 17. seviyede birer zar artar.
Word of Radiance|0|Ev|C|1 eylem|Kendisi (5 ft yarıçap)|V, M (bir güneş simgesi)|Anında|Yakıcı bir ışık yayılır: 5 ft içinde seçtiğin yaratıklar DAY kurtarması yapar, başarısız olan 1d6 ışıma hasarı alır. Hasar 5., 11. ve 17. seviyede birer zar artar.
Divine Smite|1|Ev|P|1 bonus eylem (isabetten hemen sonra)|Kendisi|V|Anında|Yakın silah ya da silahsız vuruşun isabet ettiği anda: hedef ek 2d8 ışıma hasarı alır (iblis ya da ölümsüzse +1d8). Saldırının hasar satırındaki "İlahi Darbe" düğmesi aynı işi yapar. Yüksek seviye: +1d8/seviye.
Ice Knife|1|Co|DSW|1 eylem|60 ft|S, M (bir damla su ya da buz parçası)|Anında|Menzilli büyü saldırısıyla bir buz parçası fırlatırsın; isabette 1d10 delme hasarı. Tutsa da tutmasa da parça patlar: hedef ve 5 ft yakınındakiler ÇEV kurtarması yapar, başarısız olan 2d6 soğuk hasarı alır. Yüksek seviye: soğuk hasarı +1d6/seviye.
Arcane Vigor|2|Ab|SW|1 bonus eylem|Kendisi|V, S|Anında|Harcanmamış can zarlarından en çok ikisini atar, toplam + büyü yeteneği değiştiricin kadar CP kazanırsın; atılan zarlar harcanır. Yüksek seviye: her seviye için bir can zarı daha.
Dragon's Breath|2|Tr|SW|1 bonus eylem|Dokunma|V, S, M (bir acı biber)|${B24_K1}|Gönüllü birine ejder nefesi verirsin (asit, soğuk, ateş, yıldırım ya da zehir). Süre boyunca eylemle 15 ft koni üfler: ÇEV kurtarması, başarısızsa 3d6 nefes hasarı (başarılıysa yarısı). Yüksek seviye: +1d6/seviye.
Mind Spike|2|Di|SKW|1 eylem|120 ft|S|${B24_KS}|Hedefin zihnine psişik güçle dalarsın: BİL kurtarması, başarısızsa 3d8 psişik hasarı (başarılıysa yarısı). Kurtaramayanın yerini büyü boyunca bilirsin; senden gizlenemez, görünmezliği sana karşı işe yaramaz. Yüksek seviye: +1d8/seviye.
Shining Smite|2|Tr|P|1 bonus eylem (isabetten hemen sonra)|Kendisi|V|${B24_K1}|Yakın silah ya da silahsız vuruşun isabet ettiği anda: hedef ek 2d6 ışıma hasarı alır; büyü boyunca 5 ft parlak ışık saçar, ona yapılan saldırılar avantajlıdır ve görünmezlikten yararlanamaz. Yüksek seviye: +1d6/seviye.
Summon Beast|2|Co|DR|1 eylem|90 ft|V, S, M (200 altınlık yaldızlı meşe palamudu)|${B24_KS}|Hava, kara ya da su hayvanı biçiminde bir ruh çağırırsın; senden hemen sonra oynar ve sözlü emirlerine uyar. Değerleri yuva seviyesiyle artar; saldırıları zar panelinde düğme olarak çıkar.
Summon Fey|3|Co|DRKW|1 eylem|90 ft|V, S, M (300 altınlık yaldızlı çiçek)|${B24_KS}|Öfkeli, Neşeli ya da Hilekâr bir peri ruhu çağırırsın; senden hemen sonra oynar, emirlerine uyar ve bonus eylemle 30 ft ışınlanır. Değerleri yuva seviyesiyle artar; saldırıları zar panelinde düğme olarak çıkar.
Summon Undead|3|Ne|KW|1 eylem|90 ft|V, S, M (300 altınlık yaldızlı kafatası)|${B24_KS}|Hayalet, Çürümüş ya da İskelet biçiminde bir ölümsüz ruh çağırırsın; senden hemen sonra oynar ve emirlerine uyar. Değerleri yuva seviyesiyle artar; saldırıları zar panelinde düğme olarak çıkar.
Charm Monster|4|En|BDSKW|1 eylem|30 ft|V, S|1 saat|Herhangi türden bir yaratık BİL kurtarması yapar (sen ya da dostların onunla savaşıyorsa avantajlı); başarısızsa büyülenir ve sana dostça davranır. Sen ya da dostların ona zarar verirse biter; bitince büyülendiğini anlar. Yüksek seviye: her seviye için bir hedef daha.
Fount of Moonlight|4|Ev|BD|1 eylem|Kendisi|V, S|${B24_K10}|Ay ışığına bürünürsün: 20 ft parlak ışık, ışımaya direnç ve yakın dövüş isabetlerinde 2d6 ışıma hasarı eklenir. Sana 60 ft içinden hasar verene tepkiyle parlarsın; DAY ile kurtulamazsa sıradaki turunun sonuna dek kör olur.
Summon Aberration|4|Co|KW|1 eylem|90 ft|V, S, M (400 altınlık kavanozda dokunaç ve göz)|${B24_KS}|Gözcü, Zihin Yiyen ya da Balçık biçiminde bir sapkın ruh çağırırsın; senden hemen sonra oynar ve emirlerine uyar. Değerleri yuva seviyesiyle artar; saldırıları zar panelinde düğme olarak çıkar.
Summon Construct|4|Co|W|1 eylem|90 ft|V, S, M (400 altınlık kilitli kutu)|${B24_KS}|Kil, Metal ya da Taş bir yapı ruhu çağırırsın; senden hemen sonra oynar ve emirlerine uyar. Değerleri yuva seviyesiyle artar; saldırıları zar panelinde düğme olarak çıkar.
Summon Elemental|4|Co|DRW|1 eylem|90 ft|V, S, M (400 altınlık hava, kül, taş ve su şişesi)|${B24_KS}|Hava, Toprak, Ateş ya da Su ruhu çağırırsın; senden hemen sonra oynar ve emirlerine uyar. Değerleri yuva seviyesiyle artar; saldırıları zar panelinde düğme olarak çıkar.
Vitriolic Sphere|4|Ev|SW|1 eylem|150 ft|V, S, M (bir damla safra)|Anında|Bir asit küresi 20 ft yarıçapında patlar: ÇEV kurtarması, başarısızsa 10d4 asit hasarı, başarılıysa yarısı. Kurtaramayan, sıradaki turunun sonunda bir kez daha asit (5d4) alır. Yüksek seviye: ilk hasar +2d4/seviye.
Jallarzi's Storm of Radiance|5|Ev|KW|1 eylem|120 ft|V, S, M (bir tutam fosfor)|${B24_K1}|10 ft yarıçaplı, 40 ft yüksek bir ışık ve gürültü fırtınası; içindekiler kör ve sağırdır, sözlü büyü yapamaz. Fırtına belirince, alana girince ya da turunu orada bitirince (turda bir kez) DAY kurtarması: başarısızsa 2d10 ışıma ve 2d10 gök gürültüsü hasarı, başarılıysa yarısı. Yüksek seviye: iki hasar da +1d10/seviye.
Steel Wind Strike|5|Co|RW|1 eylem|30 ft|S, M (en az 1 gümüşlük yakın dövüş silahı)|Anında|Silahını savurup kaybolursun: en çok beş yaratığın her birine ayrı yakın dövüş büyü saldırısı, isabette 6d10 güç hasarı. Sonra hedeflerden birinin 5 ft yanında belirebilirsin.
Summon Celestial|5|Co|CP|1 eylem|90 ft|V, S, M (500 altınlık yaldızlı kutsal emanet)|${B24_KS}|Öç Alıcı ya da Savunucu biçiminde göksel bir ruh çağırırsın; senden hemen sonra oynar ve emirlerine uyar. Günde bir kez dokunarak 2d8 + yuva seviyesi CP iyileştirir. Saldırıları zar panelinde düğme olarak çıkar.
Summon Dragon|5|Co|W|1 eylem|60 ft|V, S, M (500 altınlık ejder resimli nesne)|${B24_KS}|Bir ejder ruhu çağırırsın; senden hemen sonra oynar, emirlerine uyar ve seninle bir hasar direncini paylaşır. Her saldırısında yuva seviyesinin yarısı kadar vurur ve nefesini kullanır. Saldırıları zar panelinde düğme olarak çıkar.
Synaptic Static|5|En|BSKW|1 eylem|120 ft|V, S|Anında|20 ft yarıçaplı bir psişik patlama: ZEK kurtarması, başarısızsa 8d6 psişik hasarı (başarılıysa yarısı). Kurtaramayan 1 dakika boyunca saldırı, yetenek kontrolü ve konsantrasyon zarlarından 1d6 düşer; her turunun sonunda ZEK ile yeniden dener.
Yolande's Regal Presence|5|En|BW|1 eylem|Kendisi (10 ft yarıçap)|V, S, M (minik bir taç)|${B24_K1}|Çevrene heybetli bir hava yayılır; seçtiklerin alana girince ya da turunu orada bitirince (turda bir kez) BİL kurtarması yapar: başarısızsa 4d6 psişik hasarı alır, yere düşer ve onu 10 ft itebilirsin; başarılıysa yarı hasar. Yüksek seviye: +1d6/seviye.
Summon Fiend|6|Co|KW|1 eylem|90 ft|V, S, M (600 altınlık kanlı kutu)|${B24_KS}|Zebani, Şeytan ya da Yugoloth biçiminde bir iblis ruhu çağırırsın; senden hemen sonra oynar ve emirlerine uyar. Değerleri yuva seviyesiyle artar; saldırıları zar panelinde düğme olarak çıkar.
Tasha's Bubbling Cauldron|6|Co|KW|1 eylem|5 ft|V, S, M (500 altınlık yaldızlı kepçe)|10 dakika|Fokurdayan bir kazan belirir; büyü yeteneği değiştiricin kadar yaratık bonus eylemle birer iksir çeker. Yaygın ya da az bulunur bir iksir türü seçersin; içilmeyen iksirler süre bitince kaybolur.
Power Word Fortify|7|En|BC|1 eylem|60 ft|V|Anında|Gördüğün en çok altı yaratığa toplam 120 geçici CP'yi dilediğin gibi paylaştırırsın.
Befuddlement|8|En|BDKW|1 eylem|150 ft|V, S, M (üzerinde halka olmayan bir anahtarlık)|Anında|Bir yaratığın zihnini parçalarsın: ZEK kurtarması, başarısızsa 10d12 psişik hasarı alır, büyü yapamaz ve Büyü eylemi kullanamaz; başarılıysa yarı hasar. 30 günde bir yeniden dener; Greater Restoration, Heal ya da Wish de bitirir.
`.trim().split('\n').map(x => x.split('|'));

/* ---- değişen büyüler: ad|sınıflar|okul|yapılış|menzil|bileşen|süre|açıklama (boş alan: 2014 ile aynı) */
const BUYU_DEGISEN24 = `
Acid Splash||Ev|||||Seçtiğin noktada 5 ft yarıçaplı bir asit baloncuğu patlar; içindeki her yaratık ÇEV kurtarması yapar, başarısız olan 1d6 asit hasarı alır. Hasar 5., 11. ve 17. seviyede birer zar artar.
Blade Ward||||||${B24_K1}|Büyü sürerken sana saldıran her yaratık saldırı zarından 1d4 düşer.
Chill Touch||||Dokunma||Anında|Mezar soğuğuyla dokunursun: yakın dövüş büyü saldırısı, isabette 1d10 nekrotik hasarı; hedef sıradaki turunun sonuna dek CP kazanamaz. Hasar 5., 11. ve 17. seviyede birer zar artar.
Dancing Lights||Il|||V, S, M (bir parça fosfor)
Friends||||10 ft|||Bir yaratık BİL kurtarması yapar; başarısızsa büyü boyunca büyülenir. İnsansı değilse, seninle savaşıyorsa ya da son 24 saatte bu büyüyü ona yaptıysan kendiliğinden kurtulur. Hedef hasar alırsa ya da sen saldırır, hasar verir veya birini kurtarmaya zorlarsan biter; bitince büyülendiğini anlar.
Guidance|||||||Gönüllü birine dokunur ve bir beceri seçersin; büyü sürdükçe o beceriyle yaptığı her kontrole 1d4 ekler.
Message|BDSW
Poison Spray||Ne||30 ft|||Zehirli bir sis püskürtürsün: menzilli büyü saldırısı, isabette 1d12 zehir hasarı. Hasar 5., 11. ve 17. seviyede birer zar artar.
Produce Flame|||1 bonus eylem||||Elinde 20 ft parlak, 20 ft loş ışık saçan bir alev belirir. Sürdükçe eylemle 60 ft'e fırlatırsın: menzilli büyü saldırısı, isabette 1d8 ateş hasarı (alev elinde kalır). Hasar 5., 11. ve 17. seviyede birer zar artar.
Resistance|||||||Gönüllü birine dokunur ve bir hasar türü seçersin (güç ve psişik hariç); büyü sürdükçe turda bir kez o türden aldığı hasar 1d4 azalır.
Shillelagh||||Kendisi|V, S, M (ökseotu)||Tuttuğun sopa ya da asa büyülenir: yakın saldırı ve hasarında GÜÇ yerine büyü yeteneğini kullanır, hasarını istersen güç türünde yaparsın. Hasar zarı d8; 5. seviyede d10, 11. seviyede d12, 17. seviyede 2d6 olur.
Spare the Dying|CD|||15 ft|||0 CP'de olan ama ölmemiş bir yaratık dengeye gelir. Menzil 5., 11. ve 17. seviyede ikiye katlanır (30, 60, 120 ft).
True Strike||||Kendisi|S, M (yeterli olduğun, en az 1 bakırlık bir silah)|Anında|Tuttuğun silahla bir saldırı yaparsın; saldırı ve hasarda büyü yeteneğini kullanır, hasarı istersen ışıma yaparsın. 5. seviyede 1d6, 11'de 2d6, 17'de 3d6 ışıma eklenir. Saldırılar listesinde hazır satırı vardır.
Vicious Mockery|||||||Gördüğün ya da duyduğun birine büyülü hakaretler savurursun; BİL kurtarmasında başarısız olursa 1d6 psişik hasarı alır ve sıradaki turunun sonuna dek yaptığı ilk saldırı dezavantajlı olur. Hasar 5., 11. ve 17. seviyede birer zar artar.
Armor of Agathys|||1 bonus eylem
Bane|BCK
Color Spray|BSW||||V, S, M (bir tutam renkli kum)|Anında|15 ft'lik konideki her yaratık DAY kurtarması yapar; başarısızsa sıradaki turunun sonuna dek kör olur.
Command|BCP|||||Anında|Bir yaratığa tek kelimelik emir verirsin: Yaklaş, Bırak, Kaç, Yere Kapan ya da Dur. BİL kurtarması yapar; tutmazsa sıradaki turunda emre uyar. Yüksek seviye: 1. üstündeki her seviye için bir hedef daha.
Cure Wounds||Ab|||||Dokunduğun yaratık 2d8 + büyü yeteneği değiştiricin kadar CP kazanır. Yüksek seviye: +2d8/seviye.
Detect Magic|BCDPRSKW
Divine Favor||Tr||||1 dakika
Entangle|DR
Ensnaring Strike|||1 bonus eylem (isabetten hemen sonra)||||Silahla isabet ettiğin anda hedefin çevresinde sarmaşıklar belirir: GÜÇ kurtarması (Büyük ya da iriyse avantajlı), başarısızsa kısıtlanır ve her turunun başında 1d6 delme alır. Hedef ya da ona erişen biri eylemle Atletizm (büyü KZ'sine karşı) ile çözer. Yüksek seviye: +1d6/seviye.
Goodberry||Co||Kendisi||24 saat|Elinde 10 büyülü meyve belirir; bir yaratık bonus eylemle bir meyve yiyerek 1 CP kazanır ve bir günlük besinini alır. Yenmeyen meyveler süre bitince kaybolur.
Grease|SW
Hail of Thorns|||1 bonus eylem (isabetten hemen sonra)|||Anında|Menzilli silahla isabet ettiğin anda diken yağmuru patlar: hedef ve 5 ft yakınındaki her yaratık ÇEV kurtarması yapar, başarısız olan 1d10 delme hasarı, başarılı olan yarısını alır. Yüksek seviye: +1d10/seviye.
Healing Word||Ab|||||Menzildeki bir yaratık 2d4 + büyü yeteneği değiştiricin kadar CP kazanır. Yüksek seviye: +2d4/seviye.
Hex|||||||Bir yaratığı lanetlersin: ona her saldırı isabetinde ek 1d6 nekrotik hasar verirsin ve seçtiğin yetenekle yaptığı kontroller dezavantajlı olur. Hedef 0 CP'ye düşerse sonraki bir turunda bonus eylemle laneti başkasına aktarırsın. Yüksek seviye: 2. seviyede 4 saat, 3.–4. seviyede 8 saat, 5. ve üstünde 24 saat sürer.
Hunter's Mark|||||||Bir yaratığı av olarak işaretlersin: ona her saldırı isabetinde ek 1d6 güç hasarı verirsin; onu bulmak için Algı ve Hayatta Kalma kontrollerin avantajlıdır. Hedef 0 CP'ye düşerse bonus eylemle işareti aktarırsın. Yüksek seviye: 3.–4. seviyede 8 saat, 5. ve üstünde 24 saat sürer.
False Life||||||Anında|2d4 + 4 geçici CP kazanırsın. Yüksek seviye: 1. üstündeki her seviye için 5 geçici CP daha.
Inflict Wounds|||||||Dokunduğun yaratık DAY kurtarması yapar; başarısızsa 2d10 nekrotik hasarı, başarılıysa yarısı. Yüksek seviye: +1d10/seviye.
Jump|||1 bonus eylem||||Gönüllü biri süre boyunca her turunda bir kez, 10 ft hareket harcayarak 30 ft'e kadar atlar. Yüksek seviye: her seviye için bir hedef daha.
Protection from Evil and Good|CDPKW||||V, S, M (en az 25 altın değerinde bir şişe kutsal su; tüketilir)
Ray of Sickness|||||||Hastalıklı bir ışın: menzilli büyü saldırısı, isabette 2d8 zehir hasarı; hedef sıradaki turunun sonuna dek zehirlenmiş olur (kurtarma yok). Yüksek seviye: +1d8/seviye.
Searing Smite|||1 bonus eylem (isabetten hemen sonra)|||1 dakika|Yakın silah ya da silahsız vuruşun isabet ettiği anda: ek 1d6 ateş hasarı. Hedef yanar: her turunun başında 1d6 ateş alır, sonra DAY kurtarması yapar; başarırsa alevler söner. Yüksek seviye: tüm hasar +1d6/seviye.
Sleep||||60 ft|V, S, M (bir tutam kum ya da gül yaprağı)|${B24_K1}|5 ft yarıçaplı alanda seçtiğin yaratıklar BİL kurtarması yapar; başarısızsa sıradaki turunun sonuna dek etkisiz kalır. O anda yeniden dener; yine tutmazsa büyü boyunca uyur. Hasar alınca ya da 5 ft yanındaki biri eylemle sarsınca uyanır. Uyumayan ya da yorgunluğa bağışık yaratıklar kendiliğinden kurtarır.
Speak with Animals|BDRK
Tasha's Hideous Laughter|BKW||||V, S, M (bir turta ve bir tüy)||Gördüğün bir yaratık BİL kurtarması yapar; başarısızsa kahkahalarla yere düşer, etkisiz hale gelir ve kalkamaz. Her turunun sonunda ve hasar aldığında yeniden dener (hasarda avantajlı). Yüksek seviye: 1. üstündeki her seviye için bir hedef daha.
Thunderous Smite|||1 bonus eylem (isabetten hemen sonra)|||Anında|Yakın silah ya da silahsız vuruşun isabet ettiği anda, 300 ft'ten duyulan bir gürlemeyle: ek 2d6 gök gürültüsü hasarı. Hedef GÜÇ kurtarması yapar; başarısızsa senden 10 ft itilir ve yere düşer. Yüksek seviye: +1d6/seviye.
Witch Bolt||||60 ft|||Bir yaratığa menzilli büyü saldırısı; isabette 2d12 yıldırım hasarı. Sonraki turlarında bonus eylemle ona kendiliğinden 1d12 yıldırım hasarı verirsin (ilk saldırı ıskalasa da). Hedef menzilden çıkar ya da tam siper alırsa biter. Yüksek seviye: ilk hasar +1d12/seviye.
Wrathful Smite||Ne|1 bonus eylem (isabetten hemen sonra)|||1 dakika|Yakın silah ya da silahsız vuruşun isabet ettiği anda: ek 1d6 nekrotik hasarı. Hedef BİL kurtarması yapar; başarısızsa senden korkar ve her turunun sonunda yeniden dener. Yüksek seviye: +1d6/seviye.
Chromatic Orb|||||||Seçtiğin türde (asit, soğuk, ateş, yıldırım, zehir veya gök gürültüsü) bir küre fırlatırsın: menzilli büyü saldırısı, isabette 3d8 hasar. İki ya da daha çok zar aynı gelirse küre 30 ft içindeki başka bir hedefe sıçrar (yeni saldırı); sıçrama sayısı en çok yuva seviyesi. Yüksek seviye: +1d8/seviye.
Aid|BCDPR
Augury|CDW
Barkskin|||1 bonus eylem|||1 saat|Gönüllü bir yaratığın derisi kabuk gibi sertleşir; büyü boyunca ZS'si 17'nin altındaysa 17 sayılır.
Blindness/Deafness||Tr||120 ft
Cloud of Daggers|||||||5 ft'lik küp şeklinde dönen hançerler: alan bir yaratığın üstünde belirince ya da yaratık alana girince ya da turunu orada bitirince (turda bir kez) 4d4 kesme hasarı alır. Sonraki turlarda eylemle küpü 30 ft taşırsın. Yüksek seviye: +2d4/seviye.
Continual Flame|CDW
Cordon of Arrows||||Dokunma|||Yere sapladığın dört ok, 30 ft içine giren ya da turunu orada bitiren yaratıklara tek tek fırlar: ÇEV kurtarması, başarısızsa 2d4 delme hasarı. Seçtiklerini etkilemez. Yüksek seviye: her seviye için iki ok daha.
Enhance Ability|BCDRSW||||||Dokunduğun yaratık, seçtiğin yetenekle (DAY hariç) yaptığı kontrollerde avantajlı olur. Yüksek seviye: her seviye için bir hedef daha; her birine ayrı yetenek seçebilirsin.
Enlarge/Reduce|BDSW
Enthrall||||||${B24_K1}|Dikkat dağıtan sözler söylersin: gördüğün seçtiğin yaratıklar BİL kurtarması yapar (seninle ya da dostlarınla savaşanlar kendiliğinden kurtulur). Başarısız olanların BİL (Algı) kontrolleri ve pasif Algısı büyü boyunca 10 düşer.
Find Steed|||1 eylem||||Göksel, peri ya da iblis türünde, Büyük boyda sadık bir binek çağırırsın; seninle aynı inisiyatifte, denetimli binek olarak oynar. Değerleri yuva seviyesiyle artar (ZS 10 + seviye, CP 5 + 10 × seviye); 4. seviyeden itibaren uçar. 0 CP'ye düşünce ya da sen ölünce kaybolur.
Flame Blade|DS||||||Boş elinde alevden bir kılıç belirir (10 ft parlak, 10 ft loş ışık). Eylemle yakın dövüş büyü saldırısı yaparsın: isabette 3d6 ateş hasarı + büyü yeteneği değiştiricin. Bırakırsan kaybolur, bonus eylemle geri getirirsin. Yüksek seviye: +1d6/seviye.
Flaming Sphere|DSW||||V, S, M (bir top balmumu)
Gentle Repose|CPW||||V, S, M (2 bakır sikke, tüketilir)
Gust of Wind|DRSW
Lesser Restoration|||1 bonus eylem
Magic Weapon|PRSW|||||1 saat|Büyülü olmayan bir silah büyülü olur; saldırı ve hasar zarlarına +1. Yeniden yaparsan öncekinde biter. Yüksek seviye: 3.–5. seviyede +2, 6. seviye ve üstünde +3.
Mirror Image|BSKW||||||Üç yanıltıcı kopyan belirir. Bir saldırı sana isabet edince kalan her kopya için 1d6 atarsın; herhangi biri 3 ya da üstüyse isabet bir kopyaya gider ve o kopya yok olur. Üçü de bitince büyü sona erer. Kör, kör görüşlü ya da gerçek görüşlü saldıran etkilenmez.
Moonbeam|||||V, S, M (bir ay tohumu bitkisi yaprağı)||5 ft yarıçaplı, 40 ft yüksek bir ay ışığı sütunu: belirince, üstüne taşınınca, alana girince ya da turunu orada bitirince (turda bir kez) DAY kurtarması; başarısızsa 2d10 ışıma hasarı, başarılıysa yarısı. Şekil değiştirmiş olan asıl biçimine döner. Eylemle 60 ft taşınır. Yüksek seviye: +1d10/seviye.
Phantasmal Force|||||||Hedef ZEK kurtarması yapar; başarısızsa yalnızca onun algıladığı, 10 ft küpe sığan gerçekçi bir yanılsama yaratılır ve onu gerçek sanar. Tehlikeli bir yanılsama her turunda ona 2d8 psişik hasarı verebilir. Hedef Araştırma kontrolüyle (büyü KZ'si) gerçeği anlar.
Prayer of Healing|CP|Ab||30 ft|||En çok beş yaratık, yapılış boyunca menzilde kalırsa kısa dinlenmenin yararlarını görür ve 2d8 CP kazanır. Uzun dinlenmeye dek aynı kişiyi yeniden etkilemez. Yüksek seviye: +1d8/seviye.
Ray of Enfeeblement|||||||Hedef DAY kurtarması yapar. Tutarsa sıradaki turunun başına dek ilk saldırısı dezavantajlı olur. Tutmazsa büyü boyunca GÜÇ ile yaptığı d20 testleri dezavantajlıdır ve verdiği her hasardan 1d8 düşer; her turunun sonunda yeniden dener.
Shatter|BSW||||||10 ft yarıçaplı alandaki yaratıklar DAY kurtarması yapar, başarısızsa 3d8 gök gürültüsü hasarı (başarılıysa yarısı). Yapı türü yaratıklar dezavantajlıdır; taşınmayan sihirsiz nesneler de hasar alır. Yüksek seviye: +1d8/seviye.
Spiritual Weapon||||||${B24_K1}|Havada süzülen ruhani bir silah belirir ve 5 ft yakınındaki birine yakın dövüş büyü saldırısı yapar: 1d8 + büyü yeteneği değiştiricisi güç hasarı. Sonraki turlarda bonus eylemle 20 ft taşıyıp tekrar saldırırsın. Yüksek seviye: her seviye için +1d8.
Warding Bond|CP
Web|||||||20 ft'lik küp yapışkan ağla dolar; zorlu arazidir ve görüş kısmen kapalıdır. Alana giren ya da turunu orada başlatan ÇEV kurtarması yapar, başarısızsa ağdayken kısıtlanır; eylemle Atletizm (büyü KZ'sine karşı) ile kurtulur. Ağlar yanıcıdır: yanan küpte tura başlayan 2d4 ateş alır.
Aura of Vitality|CDP|Ab||||${B24_K1}|30 ft'lik bir aura yayılır; büyüyü yapınca ve sonraki her turunun başında auradaki bir yaratığa (kendin dahil) 2d6 CP verebilirsin.
Blinding Smite|||1 bonus eylem (isabetten hemen sonra)|||1 dakika|Yakın silah ya da silahsız vuruşun isabet ettiği anda: ek 3d8 ışıma hasarı. Hedef DAY kurtarması yapar; başarısızsa kör olur ve her turunun sonunda yeniden dener. Yüksek seviye: +1d8/seviye.
Blink|||||||Her turunun sonunda 1d6 atarsın; 4–6 gelirse sıradaki turunun başına dek Eterik Düzlem'e geçersin. Dönünce ayrıldığın yerin 10 ft yakınında görebildiğin boş bir noktada belirirsin.
Conjure Animals||||||${B24_K10}|Hayvan biçimli, Büyük boyda bir ruh sürüsü belirir; hareket ederken onu 30 ft taşırsın. Sürü bir yaratığın 10 ft yarıçapına girince, yaratık o alana girince ya da turunu orada bitirince (turda bir kez) ÇEV kurtarması: başarısızsa 3d10 kesme hasarı. Sürünün 5 ft yanındayken GÜÇ kurtarmaların avantajlıdır. Yüksek seviye: +1d10/seviye.
Conjure Barrage|||||||Bir silahı ya da oku çoğaltıp 60 ft'lik koniye savurursun; seçtiğin yaratıklar ÇEV kurtarması yapar, başarısızsa 5d8 güç hasarı (başarılıysa yarısı). Yüksek seviye: +1d8/seviye.
Counterspell||||||Anında|Tepkiyle büyü yapan birini durdurmaya çalışırsın: o yaratık DAY kurtarması yapar (senin büyü KZ'n). Tutmazsa büyüsü boşa gider ve eylemi harcanır; yuva kullandıysa yuvası geri kalır. Kullandığın yuvanın seviyesi sonucu değiştirmez.
Dispel Magic|BCDPRSKW
Elemental Weapon|DPR
Hunger of Hadar|||||||20 ft yarıçaplı, büyülü karanlıkla dolu bir boşluk açılır; alan zorlu arazidir ve içindekiler kördür. Turunu içinde başlatan 2d6 soğuk hasarı alır; turunu içinde bitiren ÇEV kurtarması yapar, başarısızsa 2d6 asit hasarı alır. Yüksek seviye: ikisinden biri +1d6/seviye.
Lightning Arrow|||1 bonus eylem (isabet ya da ıskadan hemen sonra)|||Anında|Menzilli silah saldırının ardından: silahın hasarı yerine hedef 4d8 yıldırım alır (ıskada yarısı). Sonra hedef ve 10 ft yakınındaki her yaratık ÇEV kurtarması yapar, başarısızsa 2d8 yıldırım hasarı, başarılıysa yarısı. Yüksek seviye: iki hasar da +1d8/seviye.
Magic Circle|CPKW||||V, S, M (en az 100 altın değerinde, tüketilen tuz ve gümüş tozu)||10 ft yarıçaplı, 20 ft yüksek bir silindir. Seçtiğin türler (göksel, elemental, peri, iblis ya da ölümsüz) isteyerek içeri giremez; ışınlanarak ya da düzlem değiştirerek girmek için önce KAR ile kurtulmaları gerekir. İçeridekilere saldırıları dezavantajlıdır, onları büyüleyemez, korkutamaz ve ele geçiremezler. İstersen ters çevirip içeridekini hapsedersin. Yüksek seviye: 3. üstündeki her seviye için süre +1 saat.
Mass Healing Word|BC|Ab|||||Menzildeki en çok altı yaratık 2d4 + büyü yeteneği değiştiricin kadar CP kazanır. Yüksek seviye: +1d4/seviye.
Meld into Stone|CDR||||||Taşıdıklarınla birlikte bir taşın içine girersin; dışarıdan algılanmazsın ve içerideyken kendine büyü yapabilirsin. 5 ft hareketle çıkarsın. Taş kısmen yıkılırsa 6d6, tümüyle yok olursa 50 güç hasarı alıp yere düşerek dışarı atılırsın.
Stinking Cloud|||||V, S, M (çürük bir yumurta)||20 ft yarıçaplı bir pis koku bulutu yayılır; içinde görüş tümüyle kapalıdır. Turuna içinde başlayan DAY kurtarması yapar; başarısızsa o turun sonuna dek zehirlenmiş olur, eylem ve bonus eylem kullanamaz. Kuvvetli rüzgâr bulutu dağıtır.
Plant Growth
Revivify|CDPR|Ne
Sending||Di||||Anında
Slow|BSW||||||40 ft'lik küpte seçtiğin en çok altı yaratık BİL kurtarması yapar; başarısızsa hızı yarıya iner, ZS'si ve ÇEV kurtarmaları 2 düşer, tepki kullanamaz, turunda ya eylem ya bonus eylem yapar ve Saldırı eyleminde tek saldırısı olur. El hareketi isteyen büyüleri %25 olasılıkla boşa gider. Her turunun sonunda yeniden dener.
Speak with Dead|BCW
Spirit Guardians|||||V, S, M (bir dua parşömeni)||Etrafında koruyucu ruhlar döner; seçtiklerin dışındakilerin hızı alanda yarıya iner. Alan üstüne gelince, alana girince ya da turunu orada bitirince (turda bir kez) BİL kurtarması: başarısızsa 3d8 ışıma (iyi/tarafsız) ya da nekrotik (kötü) hasar, başarılıysa yarısı. Yüksek seviye: +1d8/seviye.
Vampiric Touch|SKW
Wind Wall|||||V, S, M (bir yelpaze ve bir tüy)||50 ft uzunluğa kadar güçlü bir rüzgâr duvarı: belirdiğinde alandakiler GÜÇ kurtarması yapar, başarısızsa 4d8 ezme hasarı, başarılıysa yarısı. Sisi ve gazı uzak tutar; yay ve arbalet oklarını saptırır; Küçük uçan yaratıklar geçemez.
Aura of Life|CP
Aura of Purity|CP||||||Aura içindeyken sen ve dostların zehir hasarına direnç kazanır; kör, büyülenmiş, sağır, korkmuş, felçli, zehirlenmiş ya da sersemlemiş olmamak ve bunları bitirmek için yapılan kurtarmalarda avantaj alır.
Banishment||||30 ft|V, S, M (beş köşeli yıldız biçiminde bir tılsım)||Hedef KAR kurtarması yapar; başarısızsa zararsız bir yarı düzleme gider ve orada etkisiz kalır. Büyü bitince eski yerine döner; sapkın, göksel, elemental, peri ya da iblis ise ve büyü tam 1 dakika sürerse dönmez, kendi türüne uygun bir düzleme gider. Yüksek seviye: 4. üstündeki her seviye için bir hedef daha.
Confusion|||||||10 ft yarıçaplı alandaki yaratıklar BİL kurtarması yapar; tutmayan bonus eylem ve tepki kullanamaz ve her turunun başında 1d10 atıp ne yapacağını belirler (hareketsiz, rastgele yön, rastgele saldırı ya da serbest). Turunun sonunda yeniden dener. Yüksek seviye: her seviye için yarıçap 5 ft artar.
Conjure Minor Elementals|||1 eylem|Kendisi (15 ft yarıçap)||${B24_K10}|Etrafında element ruhları döner: 15 ft içindeki bir yaratığa her saldırı isabetinde ek 2d8 element hasarı verirsin (asit, soğuk, ateş ya da yıldırım). Alan düşmanların için zorlu arazidir. Yüksek seviye: +1d8/seviye.
Conjure Woodland Beings||||Kendisi (10 ft yarıçap)|V, S|${B24_K10}|Etrafında doğa ruhları döner: alan bir yaratığın üstüne gelince, yaratık girince ya da turunu orada bitirince (turda bir kez) BİL kurtarması; başarısızsa 5d8 güç hasarı, başarılıysa yarısı. Büyü sürerken bonus eylemle Geri Çekilme yaparsın. Yüksek seviye: +1d8/seviye.
Divination|CDW||||V, S, M (en az 25 altınlık tütsü, tüketilir)||Bir tanrıya ya da hizmetkârına önümüzdeki 7 gün içindeki belirli bir amaç, olay ya da iş için tek soru sorarsın; doğru yanıt kısa bir söz ya da gizemli bir dize olabilir. Uzun dinlenmeden önceki her ek kullanımda yanıt alamama olasılığı %25 artar.
Dominate Beast|DRS
Evard's Black Tentacles|||||V, S, M (bir dokunaç)||20 ft karelik alan siyah dokunaçlarla dolar ve zorlu arazi olur. Büyü yapılınca, alana girince ya da turunu orada bitirince (turda bir kez) GÜÇ kurtarması; başarısızsa 3d6 ezme hasarı alır ve kısıtlanır. Eylemle Atletizm (büyü KZ'sine karşı) ile kurtulur.
Fire Shield|DSW
Giant Insect||Co||60 ft||${B24_K10}|Dev bir kırkayak, örümcek ya da yaban arısı çağırırsın; senden hemen sonra oynar ve emirlerine uyar. ZS 11 + yuva seviyesi, CP 30 (4. seviyenin üstündeki her seviye için +10); yuva seviyesinin yarısı kadar saldırır.
Grasping Vine||||60 ft|||Yerden bir asma fışkırır: 30 ft içindeki birine yakın dövüş büyü saldırısı, isabette 4d8 ezme hasarı ve hedef asmaya 30 ft çekilir; Devasa ya da daha küçükse yakalanır. Sonraki turlarda bonus eylemle yinelersin. Yüksek seviye: her seviye için bir yaratık daha tutabilir.
Ice Storm|||||V, S, M (bir eldiven)||20 ft yarıçaplı, 40 ft yüksek silindire dolu yağar: ÇEV kurtarması, başarısızsa 2d10 ezme ve 4d6 soğuk hasar, başarılıysa yarısı. Alan sıradaki turunun sonuna dek zorlu arazi olur. Yüksek seviye: ezme hasarı +1d10/seviye.
Otiluke's Resilient Sphere||Ab|||V, S, M (cam bir küre)
Otto's Irresistible Dance|||||||Hedef BİL kurtarması yapar; başarısızsa büyülenir ve yerinde dans eder: hareketi biter, ÇEV kurtarmaları ile saldırıları dezavantajlı, ona saldırılar avantajlıdır; turunda eylemiyle yeniden kurtarma atabilir. Başarılıysa yalnızca sıradaki turunun sonuna dek dans eder, büyülenmez.
Phantasmal Killer|BW||||||Hedefin en derin korkusu canlanır: BİL kurtarması, başarısızsa 4d10 psişik hasarı alır ve büyü boyunca saldırı ile yetenek kontrolleri dezavantajlı olur; başarılıysa yarı hasar alır ve büyü biter. Her turunun sonunda yeniden dener; tutmazsa hasarı yine alır. Yüksek seviye: +1d10/seviye.
Polymorph|||||||Bir yaratığı hayvana dönüştürürsün (gönülsüzse BİL kurtarması). Biçimin zorluk derecesi hedefin zorluk derecesini ya da seviyesini geçemez. Hedef biçimin CP'si kadar geçici CP alır; bu geçici CP bitince büyü sona erer. Kişiliğini ve kendi CP'sini korur.
Staggering Smite||En|1 bonus eylem (isabetten hemen sonra)|||Anında|Yakın silah ya da silahsız vuruşun isabet ettiği anda: ek 4d6 psişik hasarı. Hedef BİL kurtarması yapar; başarısızsa senin sıradaki turunun sonuna dek sersemler. Yüksek seviye: +1d6/seviye.
Stoneskin||Tr|||||Gönüllü bir yaratık büyü boyunca ezme, delme ve kesme hasarına direnç kazanır.
Animate Objects|||||||Büyü yeteneği değiştiricin kadar sihirsiz nesneyi canlandırırsın (Büyük 2, Devasa 3 nesne sayılır). Senden hemen sonra oynar; bonus eylemle 500 ft içindekilere emir verirsin. Vuruşları Orta ve küçük 1d4 + 3, Büyük 2d6 + 3 + değiştiricin, Devasa 2d12 + 3 + değiştiricin güç. Yüksek seviye: vuruş zarları artar.
Banishing Smite||Co|1 bonus eylem (isabetten hemen sonra)||||Yakın silah ya da silahsız vuruşun isabet ettiği anda: ek 5d10 güç hasarı. Hedef 50 ya da daha az CP'ye düşerse KAR kurtarması yapar; tutmazsa büyü boyunca zararsız bir yarı düzleme gider ve orada etkisiz kalır.
Bigby's Hand|SW||||||Büyük bir güç eli yaratırsın (ZS 20, CP'si senin en yüksek CP'n kadar). Büyüyü yaparken ve sonra bonus eylemle 60 ft taşıyıp kullanırsın: yumruk (yakın dövüş büyü saldırısı, 5d8 güç hasarı), itme, kavrama (ezince 4d6 + değiştiricin) ya da siper olma. Yüksek seviye: yumruk +2d8, kavrama +2d6 her seviye.
Circle of Power|CPW
Commune|C||||V, S, M (tütsü)||Bir tanrı ya da temsilcisiyle bağ kurup büyü bitmeden evet/hayır ile yanıtlanan üç soru sorarsın (ritüel olarak yapılabilir). Uzun dinlenmeden önceki her ek kullanımda yanıt alamama olasılığı %25 birikerek artar.
Cone of Cold|DSW
Conjure Elemental|||1 eylem|60 ft|V, S|${B24_K10}|Büyük boyda bir element ruhu belirir (hava yıldırım, toprak gök gürültüsü, ateş, su soğuk). 5 ft yakınında tura başlayan ya da içine giren biri ÇEV kurtarması yapar; başarısızsa 8d8 element hasarı alır ve kısıtlanır. Kısıtlı hedef her turunun başında yeniden dener, tutmazsa 4d8 daha alır. Yüksek seviye: +1d8/seviye.
Conjure Volley|||||V, S, M (en az 1 bakır değerinde yakın dövüş ya da menzilli bir silah)||Silahının yüzlerce hayaleti 40 ft yarıçaplı, 20 ft yüksek silindire yağar: seçtiğin yaratıklar ÇEV kurtarması yapar, başarısızsa 8d8 güç hasarı, başarılıysa yarısı.
Contagion|||||||Dokunduğun yaratık DAY kurtarması yapar; başarısızsa 11d8 nekrotik hasarı alır ve zehirlenmiş olur, seçtiğin bir yeteneğin kurtarmalarında dezavantajlıdır. Her turunun sonunda yeniden dener: üç başarıda biter, üç başarısızlıkta 7 gün sürer.
Flame Strike|||||||10 ft yarıçaplı, 40 ft yüksek bir ilahi ateş sütunu iner: ÇEV kurtarması, başarısızsa 5d6 ateş ve 5d6 ışıma hasarı, başarılıysa yarısı. Yüksek seviye: iki hasar da +1d6/seviye.
Greater Restoration|BCDPR
Hallow||Ab|||V, S, M (en az 1000 altınlık tütsü, tüketilir)||60 ft'e kadar yarıçaplı bir alanı kutsar ya da lanetlersin: seçtiğin türlerden (sapkın, göksel, elemental, peri, iblis, ölümsüz) yaratıklar alana isteyerek giremez; içeridekiler onlarca büyülenmez, korkutulmaz, ele geçirilmez. Ayrıca alana cesaret, karanlık, gün ışığı, sessizlik, korku ya da bir türe direnç/zayıflık gibi ek bir etki bağlarsın.
Mass Cure Wounds||Ab|||||30 ft yarıçaplı alandaki en çok altı yaratık 5d8 + büyü yeteneği değiştiricin kadar CP kazanır. Yüksek seviye: +1d8/seviye.
Mislead|BKW||||||Görünmez olursun ve bulunduğun yerde yanılsama bir kopyan belirir; saldırı zarı atınca, hasar verince ya da büyü yapınca görünmezliğin biter. Eylemle kopyayı hızının iki katına kadar yürütüp konuşturursun; onun gözünden görür, kulağından duyarsın.
Planar Binding|BCDKW
Rary's Telepathic Bond|BW||||V, S, M (iki yumurta)
Cloudkill|||||||20 ft yarıçaplı zehirli bir sis yayılır ve alanda görüşü tümüyle kapatır; her turunun başında senden 10 ft uzaklaşır. Sis üstüne gelince, içine girince ya da turunu orada bitirince (turda bir kez) DAY kurtarması: başarısızsa 5d8 zehir hasarı, başarılıysa yarısı. Yüksek seviye: +1d8/seviye.
Reincarnate||Ne|||||En çok 10 gün önce ölmüş bir insansıya yeni bir beden yaratırsın; türü 1d10 ile belirlenir (ya da DM seçer). Anılarını ve yeteneklerini korur, yeni türünün özelliklerini kazanır.
Teleportation Circle|BSKW||||V, M (en az 50 altınlık nadir mürekkep, tüketilir)||Yere bir ışınlanma çemberi çizer ve onu dizilimini bildiğin kalıcı bir çembere bağlarsın; çemberden geçen herkes hedef çemberin yanına ışınlanır. Aynı yerde 365 gün her gün yapılırsa çember kalıcı olur.
Circle of Death|||||||60 ft yarıçaplı bir küreye ölüm enerjisi yayılır: DAY kurtarması, başarısızsa 8d8 nekrotik hasarı, başarılıysa yarısı. Yüksek seviye: +2d8/seviye.
Conjure Fey|D||1 eylem|60 ft||${B24_K10}|Orta boyda bir peri ruhu belirir ve 5 ft yakınındaki birine saldırır: yakın dövüş büyü saldırısı, isabette 3d12 + büyü yeteneği değiştiricin psişik hasar ve hedef sıradaki turunun başına dek korkar. Sonraki turlarda bonus eylemle ruhu 30 ft ışınlayıp yeniden saldırtırsın. Yüksek seviye: +1d12/seviye.
Contingency||Ab|||V, S, M (en az 1.500 altın değerinde, mücevher kakmalı kendi heykelciğin)
Drawmij's Instant Summons
Flesh to Stone|DSW||||V, S, M (bir kokatris tüyü)||Hedef DAY kurtarması yapar; başarısızsa kısıtlanır, tutarsa yalnız sıradaki turunun başına dek hızı 0 olur (yapılar kendiliğinden kurtulur). Kısıtlı hedef her turunun sonunda yeniden dener: üç başarı büyüyü bitirir, üç başarısızlık onu taşa çevirir. Konsantrasyonu 1 dakika tamamlarsan taşlaşma kalıcı olur.
Harm|||||||Ölümcül bir hastalık salarsın: hedef DAY kurtarması yapar; başarısızsa 14d6 nekrotik hasar alır ve azami CP'si aldığı hasar kadar düşer (en az 1 kalır), başarılıysa yalnız yarı hasar alır.
Blade Barrier|||||||Dönen büyülü bıçaklardan bir duvar (100 ft'e kadar düz ya da 60 ft çaplı halka, 20 ft yüksek, 5 ft kalın): dörtte üç siper sağlar, alanı zorlu arazidir. Duvara giren ya da turunu içinde bitiren yaratık ÇEV kurtarması yapar; başarısızsa 6d10 güç hasarı, başarılıysa yarısı.
Heal||Ab|||||Hedef 70 CP iyileşir; kör, sağır ve zehirlenmiş durumları sona erer. Yüksek seviye: her seviye için +10 CP.
Heroes' Feast|BCD|||Kendisi|||Yanında görkemli bir sofra belirir; yemek 1 saat sürer, en çok on iki yaratık yararlanır. 24 saat boyunca zehir hasarına dirençli, korkmaya ve zehirlenmeye bağışık olurlar; azami CP'leri 2d10 artar ve o kadar CP kazanırlar.
Mass Suggestion|BSW||||V, M (bir yılan dili)||Seni duyup anlayan en çok on iki yaratığa 25 kelimeyi geçmeyen, yapılabilir ve onlara açıkça zarar vermeyen bir öneride bulunursun. BİL kurtarması yaparlar; başarısız olan büyülenir ve öneriye uyar. Sen ya da dostların birine hasar verirse onda biter. Yüksek seviye: 7. seviyede 10 gün, 8. seviyede 30 gün, 9. seviyede 366 gün.
Otiluke's Freezing Sphere|SW
Sunbeam|CDSW||||||60 ft uzunluk ve 5 ft genişlikte bir ışın: çizgideki her yaratık DAY kurtarması yapar; başarısızsa 6d8 ışıma hasarı alır ve senin sıradaki turunun başına dek kör olur, başarılıysa yarı hasar alır. Sonraki turlarda eylemle yeni ışın yaparsın; üzerindeki parıltı 30 ft parlak, 30 ft loş gün ışığı saçar.
Conjure Celestial|||1 eylem|||${B24_K10}|10 ft yarıçaplı, 40 ft yüksek bir ışık sütunu; hareket ederken 30 ft taşırsın. İçindeki her yaratığa (turda bir kez) şifa (4d12 + değiştiricin CP) ya da yakıcı ışık seçersin: ÇEV kurtarması, başarısızsa 6d12 ışıma hasarı, başarılıysa yarısı. Yüksek seviye: +1d12/seviye.
Etherealness||Co
Forcecage||||||${B24_KS}
Mordenkainen's Sword||||90 ft|||Güçten bir kılıç belirir ve 5 ft yakınındaki birine saldırır: yakın dövüş büyü saldırısı, isabette 4d12 + büyü yeteneği değiştiricin güç hasarı. Sonraki turlarda bonus eylemle 30 ft taşıyıp yeniden saldırırsın.
Prismatic Spray|BSW||||||Konideki her yaratık ÇEV kurtarması yapar ve 1d8 ile rengi belirlenir: Kırmızı ateş, Turuncu asit, Sarı yıldırım, Yeşil zehir, Mavi soğuk (12d6, başarılıysa yarısı). Çivit: kısıtlanır, taşlaşma başlar. Mor: kör olur, başka düzleme gidebilir. 8 ise iki kez atılır.
Symbol|BCDW||||V, S, M (en az 1.000 altın değerinde, büyüyle tüketilen elmas tozu)||Yüzeye ya da nesneye gizli bir glif çizersin; BİL (Algı) ile büyü KZ'ne karşı fark edilir. Belirlediğin koşulda 60 ft yarıçapı 10 dakika etkiler; her yaratık turda bir kez kurtarma atar. Ölüm: DAY, 10d10 nekrotik (tutarsa yarı). Acı: DAY, 1 dakika etkisiz. Uyumsuzluk, Korku ve Sersemletme: BİL, 1 dakika. Uyku: BİL, 10 dakika bilinçsiz.
Animal Shapes||||||24 saat|Menzildeki istediğin kadar gönüllü yaratık ZD 4 ya da altı, Büyük ya da daha küçük bir hayvana dönüşür. Kendi CP'lerini korur, ilk biçimin CP'si kadar geçici CP kazanırlar; büyü yapamazlar. Sonraki turlarda eylemle biçimleri değiştirirsin; hedef bonus eylemle kendi dönüşümünü bitirir.
Antipathy/Sympathy|BDW||||V, S, M (sirke ve bal karışımı)||Devasa ya da daha küçük bir yaratık ya da nesneyi ve bir yaratık türünü seçersin. O türden biri hedefe 120 ft yaklaşınca BİL kurtarması yapar. Antipati: başarısız olan korkar ve hareketiyle uzaklaşır. Sempati: başarısız olan büyülenir ve hedefe yaklaşır, 5 ft içindeyken ayrılamaz. Turunu 120 ft'ten uzakta bitiren yeniden dener; kurtulan 1 dakika bağışıktır.
Demiplane|SKW
Earthquake||Tr|||V, S, M (çatlamış bir kaya)||100 ft yarıçaplı alanda yer sarsılır ve zorlu arazi olur: büyüyü yapınca ve her turunun sonunda yerdekiler ÇEV kurtarması yapar, tutmayan yere düşer ve konsantrasyonu bozulur. Yarıklar açılabilir; yapılar her seferinde 50 ezme alır ve çökebilir (çökenin yanındakilere 12d6, ÇEV ile yarı).
Glibness||En
Incendiary Cloud|DSW
Power Word Stun|||||||Hedefin 150 ya da daha az CP'si varsa kurtarma olmadan sersemler; her turunun sonunda DAY kurtarması ile kurtulur. CP'si daha çoksa sıradaki turunun başına dek hızı 0 olur.
Sunburst|CDSW||||V, S, M (bir parça güneş taşı)||60 ft yarıçaplı parlak bir ışık patlar: DAY kurtarması, başarısızsa 12d6 ışıma hasarı alır ve 1 dakika kör olur, başarılıysa yarı hasar alır. Kör olan her turunun sonunda yeniden dener. Alandaki büyülü karanlık dağılır.
Gate|CSKW
Mass Heal||Ab|||||Gördüğün yaratıklar arasında paylaştırdığın toplam 700 CP'ye kadar iyileştirirsin. İyileşenlerin kör, sağır ve zehirlenmiş durumları da sona erer.
Power Word Heal|BC|En||60 ft|||Gördüğün bir yaratık tüm CP'sini geri kazanır; büyülenmiş, korkmuş, felçli, zehirlenmiş ve sersemlemiş durumları biter. Yerdeyse tepkisiyle ayağa kalkar.
Power Word Kill|||||||Hedefin 100 ya da daha az CP'si varsa kurtarma olmadan ölür. Daha çoksa 12d12 psişik hasarı alır.
Prismatic Wall|BW||||||Yedi renkli katmandan oluşan parlak bir duvar ya da küre yaratırsın. 20 ft yakınına gelen ya da orada tura başlayan DAY kurtarması yapar; başarısızsa 1 dakika kör olur. İçinden geçen her katman için ÇEV kurtarması atar: ilk beş renk ateş, asit, yıldırım, zehir ve soğuk (12d6, başarılıysa yarısı), çivit taşlaştırır, mor kör eder ve başka düzleme gönderir.
Storm of Vengeance||||1 mil|||300 ft yarıçaplı dev bir fırtına bulutu belirir: altındakiler DAY kurtarması yapar, başarısızsa 2d6 gök gürültüsü hasarı alır ve sağır olur. Sonraki turlar: 2. asit yağmuru (4d6), 3. altı yıldırım (10d6, ÇEV ile yarısı), 4. dolu (2d6 ezme), 5–10. dondurucu rüzgâr (1d6 soğuk).
Tsunami||||1 mil|||300 ft uzunluk ve yükseklikte, 50 ft kalınlıkta bir su duvarı belirir. İçindekiler GÜÇ kurtarması yapar: başarısızsa 6d10 ezme hasarı, başarılıysa yarısı. Duvar her turunun başında 50 ft ilerler; yakaladıkları GÜÇ kurtarmasını geçemezse 5d10 alır ve bu hasar her tur 1d10 azalır.
Weird|KW||||||30 ft yarıçaplı alanda seçtiğin yaratıklar BİL kurtarması yapar; başarısızsa 10d10 psişik hasarı alır ve korkar, başarılıysa yarı hasar alır. Korkan her turunun sonunda yeniden dener; tutmazsa 5d10 psişik daha alır.
Light|||||||Dokunduğun, kimsenin taşımadığı Büyük ya da daha küçük bir nesne 20 ft parlak, ardından 20 ft loş ışık saçar; rengini sen seçersin. Üstü örtülünce ışık kesilir; büyüyü yeniden yaparsan önceki söner.
Animal Friendship|||||||Gördüğün bir hayvan BİL kurtarması yapar; başarısızsa süre boyunca büyülenir. Sen ya da bir dostun ona zarar verirse büyü biter. Yüksek seviye: 1. üstündeki her seviye için bir hayvan daha.
Dissonant Whispers|||||||Bir yaratık BİL kurtarması yapar; başarısız olursa 3d6 psişik hasar alır ve varsa tepkisini kullanıp en güvenli yoldan senden olabildiğince uzaklaşır. Başarılı olursa yarı hasar alır. Yüksek seviye: 1. üstündeki her seviye için +1d6.
Shocking Grasp|||||||Yakın dövüş büyü saldırısı; isabette 1d8 yıldırım hasarı verir ve hedef sıradaki turunun başına dek fırsat saldırısı yapamaz. Hasar 5., 11. ve 17. seviyede birer zar artar.
Thaumaturgy|||||||Küçük bir doğaüstü belirti yaratırsın: sesin 1 dakika üç kat gür çıkar (bu sırada KAR (Gözdağı) kontrollerinde avantaj), alevler oynar, yer zararsızca titrer, ani bir ses duyulur, kilitsiz kapı ya da pencere çarpar ya da gözlerin değişir. Aynı anda en çok üç 1 dakikalık etki sürer.
Charm Person|||||||Görebildiğin bir insansı BİL kurtarması yapar (sen ya da dostların onunla savaşıyorsa avantajlı); başarısız olursa büyülenir ve sana dostça davranır. Sen ya da dostların ona zarar verirse biter; bitince büyülendiğini anlar. Yüksek seviye: 1. üstündeki her seviye için bir hedef daha.
Alter Self|||||||Bedenini değiştirirsin, üç seçenekten biri: suya uyum (suda nefes, hızın kadar yüzme hızı), görünüşünü değiştirme ya da doğal silahlar (silahsız vuruşun 1d6 kesme, delme ya da ezme verir; saldırı ve hasarında büyü yeteneğini kullanırsın). Süre boyunca eylemle seçeneği değiştirebilirsin.
Animal Messenger|||||||Minik bir hayvan 25 kelimeye kadar bir mesajı tarif ettiğin kişiye götürür; istemezse KAR kurtarması yapar (ZD'si 0 değilse kendiliğinden kurtulur). 24 saatte yaklaşık 25 mil, uçuyorsa 50 mil gider. Yüksek seviye: 2. üstündeki her seviye için süre 48 saat uzar.
Arcane Lock||||||Dağıtılana kadar|Bir kapıyı, pencereyi, sandığı ya da kapağı büyüyle kilitlersin; sihirsiz hiçbir yolla açılmaz. Sen ve belirlediğin kişiler serbestçe açar; istersen 5 ft yakınında söylenince kilidi 1 dakika kaldıran bir parola koyarsın.
Calm Emotions|||||||20 ft yarıçaplı alandaki her insansı KAR kurtarması yapar; kurtaramayan her biri için seçersin: ya büyülenmeye ve korkuya bağışık olur (varsa bastırılır) ya da seçtiğin yaratıklara düşmanlığını bırakır (kendisi ya da dostları hasar alınca biter).
Darkvision|||||V, S, M (kurutulmuş bir havuç)||Dokunduğun gönüllü bir yaratık büyü boyunca 150 ft karanlık görüş kazanır.
Invisibility|||||||Dokunduğun yaratık ve taşıdıkları görünmez olur. Hedef saldırı zarı atınca, hasar verince ya da büyü yapınca hemen biter. Yüksek seviye: 2. üstündeki her seviye için bir hedef daha.
Rope Trick|||||V, S, M (bir parça ip)||Dokunduğun ip dimdik olana ya da tavana değene dek yükselir; ucunda 3 × 5 ft'lik görünmez bir geçit boyut dışı bir alana açılır. Sekiz Orta ya da daha küçük yaratık sığar; ip içeri çekilebilir. Saldırı ve büyüler geçemez, içeridekiler dışarıyı görür. Büyü bitince içindekiler düşer.
Suggestion|||||V, M (bir damla bal)||Seni duyup anlayan bir yaratığa en çok 25 kelimelik, yapılabilir ve ona ya da dostlarına açıkça zarar vermeyen bir öneride bulunursun. BİL kurtarması yapar; başarısızsa büyülenir ve öneriyi elinden geldiğince uygular. Sen ya da dostların ona hasar verirse ya da iş bitince büyü biter.
Clairvoyance|||||||Menzildeki bildiğin ya da belirgin bir yerde (bir kapının arkası gibi) görünmez bir algılayıcı yaratırsın; onun üzerinden görür ya da duyarsın. Bonus eylemle ikisi arasında geçersin.
Gaseous Form|||||V, S, M (bir parça tül)||Gönüllü bir yaratık taşıdıklarıyla sise dönüşür: yalnız 10 ft uçma hızı vardır ve havada asılı kalır; ezme, delme ve kesme hasarına direnç, yere düşmeye bağışıklık, GÜÇ, ÇEV ve DAY kurtarmalarında avantaj. Dar aralıklardan geçer; konuşamaz, saldıramaz, büyü yapamaz. 0 CP'de ya da eylemle biter.
Sleet Storm|||||V, S, M (minyatür bir şemsiye)||20 ft yarıçaplı, 40 ft yüksek alana sulu sepken yağar: görüş tümüyle kapanır, zemin zorlu arazi olur, açık alevler söner. Alana turda ilk kez giren ya da turuna orada başlayan ÇEV kurtarması yapar; başarısızsa yere düşer ve konsantrasyonunu kaybeder.
Water Walk|||||||En çok on gönüllü yaratık su, asit, çamur, kar ya da lav gibi sıvı yüzeylerde katı zemindeymiş gibi yürür (lavın sıcaklığı yine yakar). Yüzeyden sıvının içine ya da dışına geçmek bonus eylem ister; sıvıya düşen yüzeyden geçip batar.
Bestow Curse|||||||Dokunduğun yaratık BİL kurtarması yapar; başarısızsa lanetlenir, etkiyi sen seçersin: bir yeteneğin kontrol ve kurtarmalarında dezavantaj; sana saldırılarında dezavantaj; her turunun başında BİL ile kurtulamazsa o tur yalnız Kaçınma eylemi; ya da saldırın veya büyün ona hasar verince ek 1d8 nekrotik hasar. Yüksek seviye: 4. seviyede 10 dakika; konsantrasyonsuz olarak 5. seviyede 8 saat, 7. seviyede 24 saat, 9. seviyede dağıtılana dek.
Arcane Eye|||||||Havada süzülen, görünmez ve zarar görmeyen bir göz yaratırsın; her yöne bakar, 30 ft karanlık görüşü vardır ve gördüklerini sana aktarır. Bonus eylemle 30 ft taşırsın; katı engelden geçemez ama 1 inçlik aralıktan sızar.
Blight|||||||Hedefin yaşam özünü kurutursun: DAY kurtarması, başarısızsa 8d8 nekrotik hasar, başarılıysa yarısı. Bitki türü yaratık kendiliğinden başarısız olur; yaratık olmayan sihirsiz bir bitki doğrudan kurur. Yüksek seviye: +1d8/seviye.
Freedom of Movement|||||||Gönüllü yaratık zorlu araziden etkilenmez; büyü ve büyülü etkiler hızını düşüremez, onu felç edemez ya da kısıtlayamaz. Hızı kadar yüzme hızı olur; 5 ft hareketle kelepçe ya da yakalanma gibi sihirsiz bağlardan kendiliğinden kurtulur. Yüksek seviye: 4. üstündeki her seviye için bir hedef daha.
Locate Creature|||||||1000 ft içindeki tanıdığın bir yaratığın ya da daha önce yakından gördüğün türden en yakın yaratığın yönünü ve hareketini sezersin. Başka biçime girmişse bulunmaz; aradaki herhangi bir kurşun tabaka büyüyü engeller.
Leomund's Secret Chest||||||Dağıtılana kadar|Sandığı ve içindekileri Eterik Düzlem'e saklarsın; minyatür kopyaya dokunup eylemle 5 ft yakınına çağırır ya da yeniden gönderirsin. 60 günden sonra her gün büyünün bitme olasılığı %5 artar; kopya yok edilirse de biter.
Mordenkainen's Faithful Hound|||||V, S, M (gümüş bir düdük)||Yalnız senin gördüğün hayalet bir bekçi köpeği belirir; 30 ft gerçek görüşü vardır ve parola söylemeden 30 ft'e yaklaşan Küçük ya da daha büyük yaratığa havlar. Her turunun başında 5 ft yakınındaki bir düşmanı ısırır: ÇEV kurtarması, başarısızsa 4d8 güç hasarı. Eylemle 30 ft taşırsın; aranız 300 ft'i geçerse biter.
Contact Other Plane|||||||Başka düzlemdeki bilge bir varlıkla bağ kurarsın. KZ 15 ZEK kurtarması atarsın: tutarsa tek kelimeyle yanıtlanan beş soru sorarsın; başarısızsa 6d6 psişik hasar alır ve uzun dinlenmeye dek etkisiz kalırsın (Greater Restoration bitirir).
Dispel Evil and Good|||||V, S, M (toz hâlinde gümüş ve demir)||Göksel, elemental, peri, iblis ve ölümsüzlerin sana saldırıları dezavantajlıdır. Eylemle büyüyü erken bitirip şunlardan birini yaparsın: dokunduğun birini bu türlerin büyülemesinden, korkutmasından ya da ele geçirmesinden kurtarırsın; ya da 5 ft yakınındaki bu türden biri KAR kurtarması yapar, başarısızsa kendi düzlemine döner.
Hold Monster|||||||Bir yaratık BİL kurtarması yapar; başarısızsa felç olur. Her turunun sonunda yeniden dener. Yüksek seviye: 5. üstündeki her seviye için bir hedef daha.
Telekinesis|||||||Zihninle yaratık ya da nesne oynatırsın; sonraki turlarda eylemle sürdürür ya da hedef değiştirirsin. Devasa ya da daha küçük yaratık GÜÇ kurtarması yapar: başarısızsa 30 ft taşınır ve sıradaki turunun sonuna dek kısıtlanır (havada asılı kalabilir). Devasa ya da daha küçük nesneyi 30 ft taşırsın; biri tutuyorsa o da aynı kurtarmayı yapar.
Guards and Wards|||1 saat||V, S, M (en az 10 altın değerinde gümüş bir çubuk)||En fazla 2.500 ft² alanı korursun: koridorlar sisle dolar, kapılar büyüyle kilitlenir, merdivenler ağla kaplanır, yol ayrımları yanıltıcı olur. Ayrıca Dancing Lights, Magic Mouth, Stinking Cloud, Gust of Wind ya da Suggestion gibi bir etki yerleştirirsin. Aynı yere 365 gün her gün yapılırsa dağıtılana dek kalır.
Eyebite|||||||60 ft içindeki bir yaratık BİL kurtarması yapar; başarısızsa seçtiğin etkiye uğrar: Uyku (bilinçsiz; hasar alınca ya da sarsılınca uyanır), Panik (korkar, her turunda Atılma ile senden kaçar) ya da Hastalık (zehirlenir). Sonraki turlarda eylemle başka birini hedeflersin; kurtulan yeniden hedef olmaz.
Wind Walk|||||V, S, M (bir mum)||Sen ve en çok on gönüllü yaratık bulut biçimine girersiniz: 300 ft uçma hızı (havada asılı kalır), ezme, delme ve kesme hasarına direnç, yere düşmeye bağışıklık. Yalnız Atılma ya da eski biçime dönme eylemi yapılır; dönüş 1 dakika sürer ve bu sırada sersemlemiş kalırsınız.
Plane Shift|||||||Sen ve el ele tutuşan en çok sekiz gönüllü yaratık başka bir varoluş düzlemine geçersiniz; genel bir hedef söylersin, tam yeri DM belirler. O düzlemdeki bir ışınlanma çemberinin işaretlerini biliyorsan doğrudan oraya varırsın.
Project Image|||||||Daha önce gördüğün bir yerde kendinin elle tutulmaz bir kopyasını yaratırsın; onun gözünden görür, kulağından duyarsın. Eylemle 60 ft yürütür, konuşturur ve davrandırırsın. Hasar alırsa kaybolur ve büyü biter; ZEK (Araştırma) kontrolünde büyü KZ'ni geçen yanılsamayı anlar.
Simulacrum|||||V, S, M (en az 1.500 altın değerinde, büyüyle tüketilen yakut tozu)||10 ft yakınındaki bir hayvan ya da insansının kar ve buzdan kopyasını yaratırsın: yapı türündedir, azami CP'si aslın yarısıdır, sana dosttur ve emirlerine uyar. Seviye atlayamaz, kısa ya da uzun dinlenme yapamaz, bu büyüyü yapamaz; onarımı CP başına 100 altındır. 0 CP'de erir. Yeniden yaparsan önceki yok olur.
Holy Aura|||||V, S, M (en az 1.000 altın değerinde bir kutsal emanet kutusu)||30 ft içindeki seçtiğin yaratıklar tüm kurtarma zarlarında avantajlıdır ve onlara saldırılar dezavantajlıdır. Bir iblis ya da ölümsüz onlara yakın dövüşte isabet ederse DAY kurtarması yapar; başarısızsa kendi sıradaki turunun sonuna dek kör olur.
Maze|||||||Hedefi kurtarma zarı olmadan bir yarı düzlem labirentine gönderirsin. Eylemle (İnceleme) KZ 20 ZEK (Araştırma) kontrolü yapar; başarırsa kaçar ve büyü biter. Büyü bitince ayrıldığı yere döner.
Shapechange|||||||Daha önce gördüğün, ZD'si seviyeni geçmeyen bir yaratığa dönüşürsün (yapı ve ölümsüz olmaz). Kendi CP'ni, ZEK, BİL, KAR değerlerini, yeterliliklerini ve büyü yapma özelliğini korursun; ilk biçimin CP'si kadar geçici CP kazanırsın. Eylemle başka biçime geçersin.
True Polymorph|||||||Bir yaratığı başka yaratığa ya da nesneye, sihirsiz bir nesneyi yaratığa dönüştürürsün; istemeyen hedef BİL kurtarması ile kurtulur. Yeni yaratığın ZD'si hedefin ZD'sini ya da seviyesini geçemez; hedef kendi CP'sini korur ve yeni biçimin CP'si kadar geçici CP alır. Konsantrasyonu 1 saat tamamlarsan dağıtılana dek kalır.
Find Familiar|||||V, S, M (en az 10 altın değerinde yanan tütsü; tüketilir)||Yarasa, kedi, baykuş, kuzgun gibi ZD 0 bir hayvan biçiminde (göksel, peri ya da iblis) bir ruh hizmetine girer; kendi inisiyatifiyle oynar, saldıramaz. 100 ft içinde telepatik konuşursunuz; bonus eylemle sıradaki turunun başına dek onun duyularını kullanırsın. Dokunma büyülerini kendi tepkisiyle o iletebilir.
Beast Sense|||||||Gönüllü bir hayvana dokunursun; büyü boyunca kendi duyularının yanında onun duyularıyla da algılarsın ve özel duyularından yararlanırsın.
Telepathy||Di|||||Tanıdığın gönüllü bir yaratıkla telepatik bağ kurarsın; birbirinize kelimeler, görüntüler, sesler ve başka duyusal iletiler gönderirsiniz, o da seni tanır ve anlar. Aynı düzlemde olmadığınız anda büyü biter.
Swift Quiver||||Kendisi|V, S, M (en az 1 altın değerinde bir sadak)||Büyüyü yapınca ve sonraki her turunda bonus eylemle, ok ya da arbalet oku atan bir silahla iki saldırı yaparsın. Okları sadak yaratır; atılan her ok hemen sonra yok olur.
Compelled Duel|||||||Bir yaratık BİL kurtarması yapar; başarısızsa senden başkasına saldırırken dezavantajlıdır ve isteyerek senden 30 ft'ten fazla uzaklaşamaz. Sen başkasına saldırır ya da başka bir düşmana büyü yaparsan, bir dostun ona hasar verirse ya da turunu ondan 30 ft'ten uzakta bitirirsen büyü biter.
Crown of Madness|||||||Bir insansı BİL kurtarması yapar (başka türler kendiliğinden kurtulur); başarısızsa büyülenir. Her turunda hareketinden önce, eylemiyle senin seçtiğin ve kendisi olmayan bir yaratığa yakın dövüş saldırısı yapar; seçmezsen ya da erişemezse dilediğince davranır. Sürdürmek için sonraki turlarında eylem harcarsın. Her turunun sonunda yeniden dener.
Crusader's Mantle|||||||Çevrene kutsal bir aura yayılır; içindeyken sen ve dostların silah ya da silahsız vuruş isabetinde ek 1d4 ışıma hasarı verirsiniz.
Feign Death|||||||Gönüllü bir yaratığı ölü gibi gösterirsin: kör ve etkisiz olur, hızı 0 olur; psişik dışındaki tüm hasarlara direnci ve Zehirlenmiş durumuna bağışıklığı vardır. Dokununca ya da eylemle erkenden bitirirsin.
Tasha's Bubbling Cauldron|||||||Fokurdayan bir kazan belirir; sen ya da bir dostun bonus eylemle elini uzatıp birer iksir alır, toplam sayı büyü yeteneği değiştiricin kadardır (en az 1). Yaygın ya da az bulunur bir iksir türü seçersin. Sonuncusu alınınca kazan yok olur; alınmayan iksirler büyüyü yeniden yapınca kaybolur.
Astral Projection||||||Dağıtılana kadar
Raise Dead|||||||En çok 10 gün önce ölmüş, ölümsüz olmayan bir yaratığı ruhu istekliyse 1 CP ile hayata döndürürsün; üzerindeki zehirler etkisini yitirir, ölümcül yaralar kapanır ama eksik uzuvlar geri gelmez. Hedef d20 testlerinde -4 ceza alır; ceza her uzun dinlenmede 1 azalır.
Resurrection|||||||En çok yüz yıl önce ölmüş, yaşlılıktan ölmemiş ve ölümsüz olmayan bir yaratığı tam CP ile diriltirsin; zehirler etkisini yitirir, kayıp uzuvlar geri gelir. Hedef d20 testlerinde -4 ceza alır; ceza her uzun dinlenmede 1 azalır.
Imprisonment|||||V, S, M (hedefin en az 5.000 altın değerinde bir heykelciği)||Hedef BİL kurtarması yapar; başarılıysa bu büyüne 24 saat bağışık olur, başarısızsa seçtiğin biçimde hapsolur. Gömülme, Zincirlenme (kısıtlanmış), Korunaklı Hücre, Minyatür Hapis ya da Uyku (bilinçsiz). Hapisteyken yaşlanmaz, yemez, ışınlanamaz ve kehanetle bulunamaz. Belirlediğin koşul gerçekleşince ya da 9. seviye yuvayla yapılan Dispel Magic ile kurtulur.
Haste|||||||Gönüllü bir yaratığın hızı iki katına çıkar, ZS'si +2 olur, ÇEV kurtarmalarında avantaj kazanır ve her turunda bir ek eylem alır: tek silah saldırılı Saldırı, Atılma, Geri Çekilme, Saklanma ya da Kullanma. Büyü bitince sıradaki turunun sonuna dek etkisiz kalır ve hızı 0 olur.
Dream|||||V, S, M (bir avuç kum)||Aynı düzlemdeki tanıdığın bir yaratığın rüyasına sen ya da gönüllü bir haberci girersiniz; haberci büyü boyunca etkisizdir ve hızı 0 olur. Uyuyanla konuşur, düş ortamını biçimlendirirsin. Korkunç olmayı seçersen mesaj en çok on kelimedir ve hedef BİL kurtarması yapar; başarısızsa o dinlenmeden yararlanamaz ve uyanınca 3d6 psişik hasar alır.
Foresight|||||||Dokunduğun gönüllü yaratık yakın geleceği görür: tüm d20 testlerinde avantaj kazanır, ona yapılan saldırılar dezavantajlıdır. Büyüyü yeniden yaparsan önceki biter.
Leomund's Tiny Hut|||||||Çevrende hareketsiz bir güç kubbesi oluşur. Yaparken içeride olanlar serbestçe girip çıkar, diğer yaratık ve nesneler geçemez; 3. seviye ve altı büyüler kubbeden geçemez, etkileri içeri uzanamaz. İçerisi kuru ve ılıktır; içeriyi loş ya da karanlık yapabilirsin. Sen çıkarsan büyü biter.
Pass without Trace||||Kendisi (30 ft yayılım)|V, S, M (yakılmış ökseotu külü)||Çevrende 30 ft'lik gizleyici bir aura yayılır; sen ve seçtiğin yaratıklar içindeyken ÇEV (Gizlilik) kontrollerine +10 alır ve iz bırakmaz.
Detect Thoughts|||||||Eylemle iki şeyden birini yaparsın: 30 ft içindeki düşünen yaratıkların varlığını sezersin ya da gördüğün birinin yüzeysel düşüncelerini okursun. Sonraki turda eylemle daha derine inersen hedef BİL kurtarması yapar; başarısızsa aklını, duygularını ve onu meşgul eden şeyi öğrenirsin, başarılıysa büyü biter. Hedef, zihnine girildiğini anlar.
Plant Growth|||||||1 eylemle: 100 ft yarıçaptaki bitkiler aşırı gür hale gelir; alanda her 1 ft hareket 4 ft harcar (belirlediğin kısımlar hariç). 8 saatle: yarım mil yarıçaptaki bitkiler 365 gün boyunca iki kat verimli olur.
Glyph of Warding|||||V, S, M (en az 200 altın değerinde, tüketilen elmas tozu)||Bir yüzeye ya da kapatılabilir bir nesneye gizli bir glif çizersin; BİL (Algı) ile büyü KZ'ne karşı fark edilir. Tetiklenince ya 20 ft yarıçapta patlar (ÇEV kurtarması; başarısızsa seçtiğin türde 5d8 hasar, başarılıysa yarısı) ya da içine saklanan 3. seviye veya altı bir büyüyü salar. Yüksek seviye: patlama +1d8/seviye; saklanan büyünün seviyesi de artabilir.
Divine Word|||||||Seçtiğin yaratıklar KAR kurtarması yapar; başarısız olan CP'sine göre etkilenir. 0–20: ölür. 21–30: 1 saat kör, sağır ve sersem. 31–40: 10 dakika kör ve sağır. 41–50: 1 dakika sağır. CP'si ne olursa olsun başarısız göksel, elemental, peri ve iblisler kendi düzlemine gönderilir ve 24 saat dönemez.
Modify Memory|||||||Hedef BİL kurtarması yapar (savaşıyorsan avantajlı); başarısızsa büyülenir ve etkisiz kalır ama seni duyar. Son 24 saatteki en çok 10 dakikalık bir anısını siler, netleştirir, değiştirir ya da yenisini koyarsın; hasar alırsa ya da başka büyüye hedef olursa anı değişmeden biter. Yüksek seviye: 6. seviyede son 7 gün, 7. seviyede 30 gün, 8. seviyede 365 gün, 9. seviyede herhangi bir zaman.
Dominate Person|||||||Bir insansı BİL kurtarması yapar (savaşıyorsan avantajlı); başarısızsa büyülenir. Aynı düzlemdeyken ona eylem harcamadan telepatik komut verirsin ve elinden geldiğince uyar; tepkisini kullandırmak senin de tepkini harcar. Hasar aldıkça yeniden dener. Yüksek seviye: 6. seviyede 10 dakika, 7. seviyede 1 saat, 8+ seviyede 8 saat konsantrasyon.
Melf's Acid Arrow|||||V, S, M (toz ravent yaprağı)
Antimagic Field|||||V, S, M (demir talaşı)
Bless|||||V, S, M (en az 5 altın değerinde bir kutsal sembol)
Chain Lightning|||||V, S, M (üç gümüş iğne)
Clone|||||V, S, M (en az 1.000 altın değerinde, büyüyle tüketilen bir elmas ve en az 2.000 altın değerinde, kopyayı alacak büyüklükte mühürlenebilir bir kap)
Control Weather|||||V, S, M (yanan tütsü)
Creation|||||V, S, M (bir resim fırçası)
Darkness|||||V, M (yarasa kürkü ve bir parça kömür)
Fear|||||V, S, M (beyaz bir tüy)
Find the Path|||||V, S, M (en az 100 altın değerinde kehanet araçları, ör. kartlar ya da rünler)
Forbiddance|||||V, S, M (en az 1.000 altın değerinde yakut tozu)
Globe of Invulnerability|||||V, S, M (bir cam boncuk)
Hallucinatory Terrain|||||V, S, M (bir mantar)
Hypnotic Pattern|||||S, M (bir tutam konfeti)
Identify|||||V, S, M (en az 100 altın değerinde bir inci)
Insect Plague|||||V, S, M (bir çekirge)
Levitate|||||V, S, M (metal bir yay)
Lightning Bolt|||||V, S, M (biraz kürk ve kristal bir çubuk)
Magic Mouth|||||V, S, M (en az 10 altın değerinde, tüketilen yeşim tozu)
Mordenkainen's Magnificent Mansion|||||V, S, M (en az 15 altın değerinde minyatür bir kapı)
Move Earth|||||V, S, M (minyatür bir kürek)
Mordenkainen's Private Sanctum|||||V, S, M (ince bir kurşun levha)
Programmed Illusion|||||V, S, M (en az 25 altın değerinde yeşim tozu)
Regenerate|||||V, S, M (bir dua çarkı)
Sanctuary|||||V, S, M (bir ayna kırığı)
See Invisibility|||||V, S, M (bir tutam talk pudrası)
Sequester|||||V, S, M (en az 5.000 altın değerinde, büyüyle tüketilen mücevher tozu)
Shield of Faith|||||V, S, M (bir dua parşömeni)
Spike Growth|||||V, S, M (yedi diken)
True Resurrection|||||V, S, M (en az 25.000 altın değerinde, büyüyle tüketilen elmaslar)
True Seeing|||||V, S, M (en az 25 altın değerinde, büyüyle tüketilen mantar tozu)
Wall of Fire|||||V, S, M (bir parça odun kömürü)
Wall of Force|||||V, S, M (bir cam kırığı)
`.trim().split('\n').map(x => x.split('|'));

/* ritüel olanlar ve 5.5'te listeden çıkanlar */
const BUYU_RITUEL24 = ["Drawmij's Instant Summons"], BUYU_CIKAN24 = ['Branding Smite', 'Feeblemind'];
/* isabetten sonra yapılan darbeler: hasar kurtarmaya bağlı değildir, kurtarma yalnızca ek etki içindir */
const BUYU_DARBE24 = ['Divine Smite', 'Searing Smite', 'Thunderous Smite', 'Wrathful Smite', 'Shining Smite', 'Blinding Smite', 'Staggering Smite', 'Banishing Smite', 'Ensnaring Strike'];
const BUYU_MOD24 = { 'Flame Blade': 'ateş', "Mordenkainen's Sword": 'güç', 'Conjure Fey': 'psişik' }; // hasara büyü yeteneği eklenenler
/* çağrılan ruhlar: s = yuva seviyesi, a = büyü saldırısı, k = büyü KZ. sal: [ad, hasar, tür, menzil, kurtarma?] */
const CAGRI24 = {
  'Summon Beast': s => ({ zs: 11 + s, cp: `${30 + 5 * (s - 2)} (hava: ${20 + 5 * (s - 2)})`, hiz: '30 ft; hava 60 ft uçar, kara 30 ft tırmanır, su 30 ft yüzer', sal: [['Parçalama', `1d8+${4 + s}`, 'delme', 'melee']] }),
  'Summon Fey': s => ({ zs: 12 + s, cp: 30 + 10 * (s - 3), hiz: '30 ft, uçma 30 ft', sal: [['Peri Bıçağı', `2d6+${3 + s}`, 'güç', 'melee']] }),
  'Summon Undead': s => ({ zs: 11 + s, cp: `${30 + 10 * (s - 3)} (iskelet: ${20 + 10 * (s - 3)})`, hiz: '30 ft; hayalet 40 ft uçar', sal: [['Ölüm Dokunuşu (Hayalet)', `1d8+${3 + s}`, 'nekrotik', 'melee'], ['Mezar Oku (İskelet)', `2d4+${3 + s}`, 'nekrotik', 'ranged'], ['Çürük Pençe (Çürümüş)', `1d6+${3 + s}`, 'kesme', 'melee']] }),
  'Summon Aberration': s => ({ zs: 11 + s, cp: 40 + 10 * (s - 4), hiz: '30 ft; gözcü 30 ft uçar', sal: [['Göz Işını (Gözcü)', `1d8+${3 + s}`, 'psişik', 'ranged'], ['Psişik Çarpma (Zihin Yiyen)', `1d8+${3 + s}`, 'psişik', 'melee'], ['Pençe (Balçık)', `1d10+${3 + s}`, 'kesme', 'melee']] }),
  'Summon Construct': s => ({ zs: 13 + s, cp: 40 + 15 * (s - 4), hiz: '30 ft', sal: [['Çarpma', `1d8+${4 + s}`, 'ezme', 'melee']] }),
  'Summon Elemental': s => ({ zs: 11 + s, cp: 50 + 10 * (s - 4), hiz: '40 ft; hava 40 ft uçar, su 40 ft yüzer, toprak 40 ft kazar', sal: [['Çarpma (Hava)', `1d10+${4 + s}`, 'yıldırım', 'melee'], ['Çarpma (Toprak)', `1d10+${4 + s}`, 'ezme', 'melee'], ['Çarpma (Ateş)', `1d10+${4 + s}`, 'ateş', 'melee'], ['Çarpma (Su)', `1d10+${4 + s}`, 'soğuk', 'melee']] }),
  'Summon Celestial': s => ({ zs: `${11 + s} (Savunucu ${13 + s})`, cp: 40 + 10 * (s - 5), hiz: '30 ft, uçma 40 ft', sal: [['Işıltılı Yay (Öç Alıcı)', `2d6+${2 + s}`, 'ışıma', 'ranged'], ['Işıltılı Topuz (Savunucu)', `1d10+${3 + s}`, 'ışıma', 'melee']] }),
  'Summon Dragon': s => ({ zs: 14 + s, cp: 50 + 10 * (s - 5), hiz: '30 ft, uçma 60 ft', sal: [['Parçalama', `1d6+${4 + s}`, 'delme', 'melee'], ['Nefes (30 ft koni)', '2d6', 'nefes', 'melee', 'DEX']] }),
  'Summon Fiend': s => ({ zs: 12 + s, cp: `Zebani ${50 + 15 * (s - 6)}, Şeytan ${40 + 15 * (s - 6)}, Yugoloth ${60 + 15 * (s - 6)}`, hiz: '40 ft; Şeytan 60 ft uçar', sal: [['Isırık (Zebani)', `1d12+${3 + s}`, 'nekrotik', 'melee'], ['Pençe (Yugoloth)', `1d8+${3 + s}`, 'kesme', 'melee'], ['Ateşli Vuruş (Şeytan)', `2d6+${3 + s}`, 'ateş', 'ranged']] }),
};
Object.keys(CAGRI24).forEach(k => { const f = CAGRI24[k]; CAGRI24[k] = s => Object.assign({ n: Math.max(1, Math.floor(s / 2)) }, f(s)); });

/* ---------------------------------------------------------------- HÜNERLER (2024)
   Kendi satırı olan 2014 hünerleri yerinde değişir; kural: '2024' olanlar yalnızca 5.5 karakterlerinde listelenir. */
const HUNER_TUM = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'], HUNER_ZIHIN = ['INT', 'WIS', 'CHA'], HUNER_GC = ['STR', 'DEX'];
const HUNER_DEGISEN24 = {
  'actor': { aciklama: '+1 KAR. Kılık değiştirmişken Aldatma ve Gösteri kontrollerinde avantaj; bir sesi taklit edersin (dinleyen, 8 + KAR + yeterlilik bonusuna karşı Sezgi ile anlar).' },
  'athlete': { aciklama: '+1 GÜÇ veya ÇEV. Tırmanma hızın yürüme hızına eşit; yerden 5 ft hareketle kalkarsın; 5 ft koşuyla uzun/yüksek atlarsın.' },
  'charger': { artis: HUNER_GC, aciklama: '+1 GÜÇ veya ÇEV. Atılmada hızın +10 ft. Hedefe doğru en az 10 ft düz ilerleyip vurursan turda bir kez +1d8 hasar ya da 10 ft itme.' },
  'crossbow expert': { artis: ['DEX'], aciklama: '+1 ÇEV. Arbaletlerde doldurma yok sayılır; 5 ft içinde arbalet saldırısı dezavantajsız; Hafif özellikli arbaletle (el arbaleti) yapılan ek saldırının hasarına yetenek değiştiricin eklenir.' },
  'defensive duelist': { artis: ['DEX'], aciklama: '+1 ÇEV. Çevik silah tutarken bir yakın saldırı isabet ederse tepkiyle ZS\'ye yeterlilik bonusunu ekle; sıradaki turunun başına dek yakın saldırılara karşı sürer.' },
  'dual wielder': { artis: HUNER_GC, aciklama: '+1 GÜÇ veya ÇEV. Hafif silahla saldırınca bonus eylemle iki elli olmayan başka bir yakın silahla bir saldırı daha; iki silahı birden çeker ya da kaldırırsın.' },
  'durable': { aciklama: '+1 DAY. Ölüm kurtarmalarında avantaj; bonus eylemle bir Can Zarı harcayıp zar kadar iyileşirsin.' },
  'elemental adept': { artis: HUNER_ZIHIN, aciklama: '+1 ZEK, BİL veya KAR. Büyülerin seçtiğin türde direnci yok sayar; o türün hasar zarlarında 1\'ler 2 sayılır.' },
  'grappler': { artis: HUNER_GC, aciklama: '+1 GÜÇ veya ÇEV. Turda bir kez silahsız vuruşla hem hasar verir hem yakalarsın; yakaladığın yaratığa saldırıda avantaj; senin boyundaki ya da daha küçük birini taşırken yavaşlamazsın.' },
  'great weapon master': { artis: ['STR'], aciklama: '+1 GÜÇ. Turundaki Saldırı eyleminde ağır silahla vurunca hasara yeterlilik bonusunu ekle. Yakın silahla kritik vurunca ya da birini 0 CP\'ye düşürünce bonus eylemle aynı silahla bir saldırı.' },
  'heavily armored': { artis: ['STR', 'CON'], aciklama: '+1 GÜÇ veya DAY. Ağır zırh yeterliliği.' },
  'heavy armor master': { artis: ['STR', 'CON'], aciklama: '+1 GÜÇ veya DAY. Ağır zırhtayken saldırılardan gelen ezme/delme/kesme hasarı yeterlilik bonusun kadar azalır.' },
  'inspiring leader': { artis: ['WIS', 'CHA'], aciklama: '+1 BİL veya KAR. Kısa ya da uzun dinlenme sonunda 6 kişiye seviye + artırdığın yeteneğin değiştiricisi kadar geçici CP.' },
  'keen mind': { aciklama: '+1 ZEK. Arkana, Tarih, Araştırma, Doğa ya da Din becerilerinden birinde yeterlilik (varsa uzmanlık); İnceleme eylemini bonus eylemle yaparsın.' },
  'lightly armored': { zirh: ['light', 'shield'], aciklama: '+1 GÜÇ veya ÇEV. Hafif zırh ve kalkan yeterliliği.' },
  'mage slayer': { artis: HUNER_GC, aciklama: '+1 GÜÇ veya ÇEV. Hasar verdiğin yaratık konsantrasyon kurtarmasında dezavantajlı; ZEK, BİL ya da KAR kurtarmasını tutturamazsan başarılı sayabilirsin (kısa dinlenmede bir kez).' },
  'medium armor master': { artis: HUNER_GC, aciklama: '+1 GÜÇ veya ÇEV. Orta zırhta ÇEV\'den en çok +3 eklenir.' },
  'moderately armored': { zirh: ['medium'], aciklama: '+1 GÜÇ veya ÇEV. Orta zırh yeterliliği.' },
  'mounted combatant': { artis: ['STR', 'DEX', 'WIS'], aciklama: '+1 GÜÇ, ÇEV veya BİL. Binekteyken bineğinin 5 ft yanındaki, ondan küçük bineksiz hedeflere avantaj; bineğin ÇEV kurtarmasında kaçınma kazanır; bineğine gelen isabeti üstüne alabilirsin.' },
  'observant': { aciklama: '+1 ZEK veya BİL. Sezgi, Araştırma ya da Algı becerilerinden birinde yeterlilik (varsa uzmanlık); Arama eylemini bonus eylemle yaparsın.' },
  'polearm master': { artis: HUNER_GC, aciklama: '+1 GÜÇ veya ÇEV. Asa, mızrak ya da ağır ve uzun erimli silahla saldırınca bonus eylemle sap ucu (1d4 ezme); erimine giren yaratığa tepkiyle saldırı.' },
  'resilient': { aciklama: 'Kurtarma yeterliliğin olmayan bir yetenekte +1 ve o yeteneğin kurtarma zarında yeterlilik.' },
  'ritual caster': { artis: HUNER_ZIHIN, aciklama: '+1 ZEK, BİL veya KAR. Yeterlilik bonusun kadar 1. seviye ritüel büyüsü her zaman hazır; uzun dinlenmede bir kez bir ritüeli ek süre harcamadan yaparsın.' },
  'savage attacker': { aciklama: 'Turda bir kez silahla vurunca hasar zarlarını iki kez atıp istediğini alırsın.' },
  'sentinel': { artis: HUNER_GC, aciklama: '+1 GÜÇ veya ÇEV. 5 ft yanındaki biri Geri Çekilir ya da senden başkasına vurursa fırsat saldırısı yaparsın; fırsat saldırısıyla vurduğunun hızı o tur 0 olur.' },
  'sharpshooter': { artis: ['DEX'], aciklama: '+1 ÇEV. Menzilli silahta yarım ve dörtte üç siper yok sayılır; 5 ft içinde ve uzun menzilde dezavantaj yok.' },
  'shield master': { artis: ['STR'], aciklama: '+1 GÜÇ. Turda bir kez yakın silah isabetinden sonra kalkanla it: GÜÇ kurtarması, başarısızsa 5 ft itilir ya da yere düşer. Yarı hasarlı ÇEV kurtarmasını tutturunca tepkiyle hiç hasar almazsın.' },
  'skulker': { artis: ['DEX'], aciklama: '+1 ÇEV. 10 ft kör görüş; savaşta Gizlilik kontrollerinde avantaj; gizliyken ıskalayan saldırın yerini belli etmez.' },
  'spell sniper': { artis: HUNER_ZIHIN, aciklama: '+1 ZEK, BİL veya KAR. Saldırı büyülerin yarım ve dörtte üç siperi yok sayar, 5 ft içinde dezavantaj almaz; en az 10 ft menzillilerin menzili +60 ft.' },
  'war caster': { artis: HUNER_ZIHIN, aciklama: '+1 ZEK, BİL veya KAR. Konsantrasyon kurtarmalarında avantaj; fırsat saldırısı yerine büyü yapabilirsin; ellerin doluyken hareket bileşenini yaparsın.' },
  'weapon master': { aciklama: '+1 GÜÇ veya ÇEV. Yeterli olduğun bir silah türünün ustalık özelliğini kullanırsın; uzun dinlenmede değiştirebilirsin.' },
};
const EPIK = m => ({ artis: HUNER_TUM, epik: true, aciklama: '+1 bir yetenek (en çok 30). ' + m });
Object.entries({
  'chef': { ad: 'Aşçı', artis: ['CON', 'WIS'], aciklama: '+1 DAY veya BİL. Aşçı aletlerinde yeterlilik; kısa dinlenmede can zarı harcayan dostların +1d8 CP; yeterlilik bonusu kadar ikram, yiyene bonus eylemle o kadar geçici CP.' },
  'crusher': { ad: 'Ezici', artis: ['STR', 'CON'], aciklama: '+1 GÜÇ veya DAY. Turda bir kez ezme hasarı verince hedefi 5 ft itersin; ezme hasarıyla kritikten sonra sıradaki turunun başına dek ona saldırılar avantajlı.' },
  'fey-touched': { ad: 'Peri Dokunuşlu', artis: HUNER_ZIHIN, aciklama: '+1 ZEK, BİL veya KAR. Misty Step ve 1. seviye bir kehanet ya da büyüleme büyüsü her zaman hazır; her biri uzun dinlenmede bir kez yuvasız.' },
  'martial weapon training': { ad: 'Savaş Silahı Eğitimi', artis: HUNER_GC, aciklama: '+1 GÜÇ veya ÇEV. Savaş silahlarında yeterlilik.' },
  'piercer': { ad: 'Delici', artis: HUNER_GC, aciklama: '+1 GÜÇ veya ÇEV. Turda bir kez delme hasarının bir zarını yeniden atarsın; delme hasarıyla kritikte bir hasar zarı daha eklenir.' },
  'poisoner': { ad: 'Zehirci', artis: ['DEX', 'INT'], aciklama: '+1 ÇEV veya ZEK. Zehir hasarın direnci yok sayar; zehirci kitinde yeterlilik. Yeterlilik bonusu kadar doz hazırlarsın; bonus eylemle silaha sürülür: DAY kurtarması, başarısızsa 2d8 zehir ve sıradaki turunun sonuna dek Zehirlenmiş.' },
  'shadow-touched': { ad: 'Gölge Dokunuşlu', artis: HUNER_ZIHIN, aciklama: '+1 ZEK, BİL veya KAR. Invisibility ve 1. seviye bir illüzyon ya da ölü büyüsü okulundan büyü her zaman hazır; her biri uzun dinlenmede bir kez yuvasız.' },
  'skill expert': { ad: 'Beceri Uzmanı', artis: HUNER_TUM, aciklama: '+1 bir yetenek. Bir beceride yeterlilik ve yeterli olduğun bir beceride uzmanlık.' },
  'slasher': { ad: 'Kesici', artis: HUNER_GC, aciklama: '+1 GÜÇ veya ÇEV. Turda bir kez kesme hasarı verdiğin yaratığın hızı sıradaki turunun başına dek 10 ft azalır; kesme hasarıyla kritikte o süre saldırıları dezavantajlı olur.' },
  'speedy': { ad: 'Süratli', artis: ['DEX', 'CON'], aciklama: '+1 ÇEV veya DAY. Hız +10 ft; Atılmada zorlu arazi yavaşlatmaz; sana yapılan fırsat saldırıları dezavantajlı.' },
  'telekinetic': { ad: 'Telekinetik', artis: HUNER_ZIHIN, aciklama: '+1 ZEK, BİL veya KAR. Görünmez yapabildiğin, +30 ft menzilli Mage Hand; bonus eylemle 30 ft içindeki birini GÜÇ kurtarması yapamazsa 5 ft iter ya da çekersin.' },
  'telepathic': { ad: 'Telepatik', artis: HUNER_ZIHIN, aciklama: '+1 ZEK, BİL veya KAR. 60 ft içindekilere zihinden konuşursun; Detect Thoughts her zaman hazır, uzun dinlenmede bir kez yuvasız.' },
  'boon of combat prowess': Object.assign({ ad: 'Savaş Hüneri Nimeti' }, EPIK('Turda bir kez ıskalayan saldırını isabet sayarsın.')),
  'boon of dimensional travel': Object.assign({ ad: 'Boyut Yolculuğu Nimeti' }, EPIK('Saldırı ya da Büyü eyleminden hemen sonra 30 ft ışınlanabilirsin.')),
  'boon of energy resistance': Object.assign({ ad: 'Enerji Direnci Nimeti' }, EPIK('Seçtiğin iki enerji türüne direnç (uzun dinlenmede değişir). O türden hasar alınca tepkiyle 60 ft içindeki birine yönlendir: ÇEV kurtarması, başarısızsa 2d12 + DAY.')),
  'boon of fate': Object.assign({ ad: 'Kader Nimeti' }, EPIK('60 ft içinde birinin d20 testine 2d4 ekler ya da çıkarırsın; inisiyatif atınca ya da dinlenince yenilenir.')),
  'boon of fortitude': Object.assign({ ad: 'Metanet Nimeti' }, EPIK('En yüksek CP\'n +40; iyileştiğinde turda bir kez DAY değiştiricin kadar daha CP alırsın.')),
  'boon of irresistible offense': Object.assign({ ad: 'Karşı Konulmaz Hücum Nimeti' }, EPIK(''), { artis: HUNER_GC, aciklama: '+1 GÜÇ veya ÇEV (en çok 30). Ezme, delme ve kesme hasarın direnci yok sayar; saldırıda doğal 20 gelince artırdığın yeteneğin puanı kadar ek hasar.' }),
  'boon of recovery': Object.assign({ ad: 'Toparlanma Nimeti' }, EPIK('0 CP\'ye düşeceğin zaman 1 CP\'de kalıp en yüksek CP\'nin yarısı kadar iyileşirsin (uzun dinlenmede bir kez); ayrıca bonus eylemle harcanan on adet d10\'luk şifa havuzu.')),
  'boon of skill': Object.assign({ ad: 'Beceri Nimeti' }, EPIK('Tüm becerilerde yeterlilik ve bir beceride uzmanlık.')),
  'boon of speed': Object.assign({ ad: 'Sürat Nimeti' }, EPIK('Hız +30 ft; bonus eylemle Geri Çekilirsin ve bu, yakalanmış durumunu da bitirir.')),
  'boon of spell recall': Object.assign({ ad: 'Büyü Hatırlama Nimeti' }, EPIK('1.–4. seviye yuvayla büyü yapınca 1d4 at; yuvanın seviyesi gelirse yuva harcanmaz.'), { artis: HUNER_ZIHIN, buyucu: true }),
  'boon of the night spirit': Object.assign({ ad: 'Gece Ruhu Nimeti' }, EPIK('Loş ışık ya da karanlıkta bonus eylemle görünmez olursun (eylem, bonus eylem ya da tepkiye dek); oradayken psişik ve ışıma dışındaki tüm hasarlara direnç.')),
  'boon of truesight': Object.assign({ ad: 'Gerçek Görüş Nimeti' }, EPIK('60 ft gerçek görüş.')),
}).forEach(([k, v]) => { HUNERLER[k] = Object.assign({ kural: '2024' }, v); });
/* 5.5'te olmayan 2014 hünerleri ve karşılıkları */
K24_ESKI_HUNER.push('dungeon delver', 'linguist', 'martial adept', 'mobile');
const HUNER_ESLE24 = { alert: 'alert 2024', healer: 'healer 2024', lucky: 'lucky 2024', 'tavern brawler': 'tavern brawler 2024', mobile: 'speedy' };
/* hüner içi seçimler: [alan, kaç tane, etiket, seçenekler] */
const HS24_BEC = L => () => L.map(b => [b, BECERILER[b].ad]);
const HS24_BUYU = (okullar, rit) => () => BUYULER.filter(b => b.seviye === 1 && (rit ? b.ritual : okullar.includes(b.okul))).map(b => [b.ad, b.ad]);
const HUNER_SECIM24 = {
  'skill expert': [['beceri', () => 1, 'Yeterlilik', HS24_BEC(TUM_BECERILER)], ['uzman', () => 1, 'Uzmanlık', HS24_BEC(TUM_BECERILER)]],
  'boon of skill': [['uzman', () => 1, 'Uzmanlık', HS24_BEC(TUM_BECERILER)]],
  'keen mind': [['bilgi', () => 1, 'Beceri', HS24_BEC(['arcana', 'history', 'investigation', 'nature', 'religion'])]],
  'observant': [['bilgi', () => 1, 'Beceri', HS24_BEC(['insight', 'investigation', 'perception'])]],
  'weapon master': [['ustalik', () => 1, 'Ustalık silahı', () => Object.keys(SILAH_USTALIK).map(id => { const w = SILAHLAR.find(x => x.id === id); return [id, `${w ? w.ad : id} (${USTALIK[SILAH_USTALIK[id]].ad})`]; })]],
  'ritual caster': [['rituel', s => s.pb, 'Ritüel büyüleri', HS24_BUYU('', true)]],
  'fey-touched': [['buyu24', () => 1, '1. seviye kehanet/büyüleme büyüsü', HS24_BUYU(['Di', 'En'])]],
  'shadow-touched': [['buyu24', () => 1, '1. seviye illüzyon/ölü büyüsü', HS24_BUYU(['Il', 'Ne'])]],
};

/* ---------------------------------------------------------------- SÜRÜM DEĞİŞTİRME (yerinde) */
const SURUM24 = { k24: false, hazir: false, geri: [], ileri: [] };
{
  const kayitB = (ad, sv, okul, siniflar) => ({ ad, seviye: sv, okul, siniflar, ritual: false, kons: false });
  BUYU_YENI24.forEach(([ad, sv, okul, sn, ...d]) => { const b = kayitB(ad, +sv, okul, sn); b.kons = /konsantrasyon/i.test(d[3]); b.kural = '2024'; BUYU_BUL[ad] = b; BUYU_DETAY[ad] = d; });
}
/* ilk çağrıda: her değişikliğin eski ve yeni değerini hazırlar (sonraki dosyaların tabloları da bu sırada yüklenmiş olur) */
/* Savaş Ustası manevralarının 5.5'te değişen alanları (surum24 ile yerinde değişir) */
const MANEVRA_DEGISEN24 = {
  commander: { aciklama: 'Saldırı eyleminde saldırılarından birinin yerine: seni görebilen ya da duyabilen gönüllü bir müttefik tepkisiyle hemen bir silah saldırısı ya da silahsız vuruş yapar ve isabet ederse hasarına üstünlük zarını ekler. Bonus eylem harcamaz.' },
  evasive: { eko: 'b', aciklama: 'Bonus eylemle Geri Çekilme yaparsın; üstünlük zarını atar ve sıradaki turunun başına dek ZS\'ne eklersin.' },
  lunging: { eko: 'b', etki: 'bonus eylemle Atılma yaptın; bu tur Saldırı eylemindeki yakın saldırıdan hemen önce düz çizgide en az 5 ft ilerlediysen hasara eklenir', aciklama: 'Bonus eylemle Atılma yaparsın. Bu tur, düz çizgide en az 5 ft ilerledikten hemen sonra Saldırı eyleminle yakın dövüşte vurursan hasara üstünlük zarını ekle.' },
  parry: { aciklama: 'Bir yaratık yakın dövüş saldırısıyla sana hasar verince tepkinle hasarı üstünlük zarı + GÜÇ ya da ÇEV (yüksek olan) kadar azalt.' },
  precision: { aciklama: 'Bir saldırı zarın ıskalayınca üstünlük zarını ekle; ıskayı isabete çevirebilir.' },
  rally: { aciklama: 'Bonus eylemle 30 ft içindeki, seni görebilen ya da duyabilen bir müttefike üstünlük zarı + savaşçı seviyenin yarısı kadar geçici CP ver.' },
};
function surum24Hazirla() {
  const S = SURUM24; S.hazir = true;
  const koy = (o, k, yeni) => { const vardi = Object.prototype.hasOwnProperty.call(o, k), eski = o[k]; S.ileri.push(() => { o[k] = yeni; }); S.geri.push(() => { if (vardi) o[k] = eski; else delete o[k]; }); };
  BUYU_DEGISEN24.forEach(([ad, sn, okul, ...d]) => {
    const b = BUYU_BUL[ad], e = BUYU_DETAY[ad]; if (!b || !e) { console.warn('5.5 büyüsü bulunamadı:', ad); return; }
    if (sn) koy(b, 'siniflar', sn); if (okul) koy(b, 'okul', okul);
    if (d.some(Boolean)) { const y = e.map((x, i) => d[i] || x); koy(BUYU_DETAY, ad, y); const k = /konsantrasyon/i.test(y[3]); if (k !== b.kons) koy(b, 'kons', k); }
  });
  BUYU_RITUEL24.forEach(ad => koy(BUYU_BUL[ad], 'ritual', true));
  Object.entries(MANEVRA_DEGISEN24).forEach(([id, v]) => Object.entries(v).forEach(([a, x]) => koy(MANEVRALAR[id], a, x)));
  Object.entries(HUNER_DEGISEN24).forEach(([k, v]) => Object.entries(v).forEach(([a, x]) => koy(HUNERLER[k], a, x)));
  // liste sırası: seviye, sonra ad
  const eskiL = BUYULER.slice(); const yeniL = eskiL.filter(b => !BUYU_CIKAN24.includes(b.ad)).concat(BUYU_YENI24.map(x => BUYU_BUL[x[0]])).sort((a, b) => a.seviye - b.seviye || a.ad.localeCompare(b.ad));
  const diz = L => () => { BUYULER.length = 0; L.forEach(b => BUYULER.push(b)); }; S.ileri.push(diz(yeniL)); S.geri.push(diz(eskiL));
  if (typeof CANTRIP_SALDIRI !== 'undefined') Object.entries({
    'Chill Touch': { tip: 'atak', zar: 'd10', tur: 'nekrotik', menzil: 'dokunma' }, 'Poison Spray': { tip: 'atak', zar: 'd12', tur: 'zehir', menzil: '30 ft' }, 'Produce Flame': { tip: 'atak', zar: 'd8', tur: 'ateş', menzil: '60 ft' },
    'Acid Splash': { tip: 'DEX', zar: 'd6', tur: 'asit', menzil: '60 ft, 5 ft yarıçap' }, 'Vicious Mockery': { tip: 'WIS', zar: 'd6', tur: 'psişik', menzil: '60 ft' },
    'Starry Wisp': { tip: 'atak', zar: 'd8', tur: 'ışıma', menzil: '60 ft' }, 'Sorcerous Burst': { tip: 'atak', zar: 'd8', tur: 'büyü', menzil: '120 ft, tür senin; 8 gelirse bir d8 daha' }, 'Mind Sliver': { tip: 'INT', zar: 'd6', tur: 'psişik', menzil: '60 ft, sıradaki kurtarması −1d4' },
    'Thunderclap': { tip: 'CON', zar: 'd6', tur: 'gök gürültüsü', menzil: 'çevrende 5 ft' }, 'Word of Radiance': { tip: 'CON', zar: 'd6', tur: 'ışıma', menzil: 'çevrende 5 ft' }, 'Toll the Dead': { tip: 'WIS', zar: 'd8', tur: 'nekrotik', menzil: '60 ft, CP\'si tam hedef' },
  }).forEach(([k, v]) => koy(CANTRIP_SALDIRI, k, v));
  if (typeof TP_SIFA !== 'undefined') Object.entries({
    'Cure Wounds': { n: 2, zar: 8, mod: true, max: 1, yukZar: 2 }, 'Healing Word': { n: 2, zar: 4, mod: true, max: 1, yukZar: 2 }, 'Mass Healing Word': { n: 2, zar: 4, mod: true, max: 6 },
    'Mass Cure Wounds': { n: 5, zar: 8, mod: true, max: 6 }, 'Prayer of Healing': { n: 2, zar: 8, max: 5 },
  }).forEach(([k, v]) => koy(TP_SIFA, k, v));
  if (typeof ALAN_HASAR !== 'undefined') {
    ['Spirit Guardians', 'Moonbeam', 'Cloud of Daggers', 'Cloudkill'].forEach(k => koy(ALAN_HASAR, k, Object.assign({}, ALAN_HASAR[k], { zaman: 'son' })));
    koy(ALAN_HASAR, "Evard's Black Tentacles", Object.assign({}, ALAN_HASAR["Evard's Black Tentacles"], { zaman: 'son', yet: 'STR' }));
    koy(ALAN_HASAR, 'Conjure Animals', { zaman: 'son', yet: 'DEX', mod: 'yok', secici: true }); koy(ALAN_HASAR, 'Conjure Woodland Beings', { zaman: 'son', yet: 'WIS', mod: 'yari', secici: true });
    koy(ALAN_HASAR, "Jallarzi's Storm of Radiance", { zaman: 'son', yet: 'CON', mod: 'yari' }); koy(ALAN_HASAR, "Yolande's Regal Presence", { zaman: 'son', yet: 'WIS', mod: 'yari', secici: true });
  }
}
function surum24(k24) {
  k24 = !!k24; if (SURUM24.k24 === k24) return; if (!SURUM24.hazir) surum24Hazirla();
  SURUM24.k24 = k24; (k24 ? SURUM24.ileri : SURUM24.geri).forEach(f => f());
}
/* açıklamadan okunan etkiye 5.5 düzeltmeleri */
function buyuEtki24(ad, sv, R) {
  if (!SURUM24.k24) return R; const fark = Math.max(0, (sv || 0) - ((BUYU_BUL[ad] || {}).seviye || 0));
  if (BUYU_DARBE24.includes(ad)) return Object.assign(R, { zarKesin: ad === 'Ensnaring Strike' ? '' : R.zar, zar: '', yari: false });
  if (ad === 'Storm of Vengeance') return Object.assign(R, { yari: false });
  if (ad === 'Contagion') return Object.assign(R, { durumlar: ['Zehirlenmiş'], tekrar: false }); // üç başarı / üç başarısızlık: DM izler
  if (ad === 'Ice Knife') return Object.assign(R, { zar: `${2 + fark}d6 soğuk`, ekSaldiri: '1d10 delme' });
  if (ad === 'Lightning Arrow') return Object.assign(R, { zar: `${2 + fark}d8 yıldırım`, zarOnce: `${4 + fark}d8 yıldırım` });
  if (ad === "Mordenkainen's Sword") return Object.assign(R, { zar: '4d12 güç' });
  if (ad === 'Conjure Fey') return Object.assign(R, { zar: `${3 + fark}d12 psişik`, durumlar: [] });
  if (ad === 'Flame Strike') return Object.assign(R, { zar: `${5 + fark}d6 ateş & ${5 + fark}d6 ışıma` });
  if (ad === "Jallarzi's Storm of Radiance") return Object.assign(R, { zar: `${2 + fark}d10 ışıma & ${2 + fark}d10 gök gürültüsü` });
  return R;
}

/* ---------------------------------------------------------------- HÜNER ETKİLERİ (motor buradan çağırır; yalnızca 5.5) */
const HS24 = (ch, k, alanAd, n) => (((ch.hunerSecim || {})[k] || {})[alanAd] || []).slice(0, n === undefined ? 1 : n).filter(Boolean);
/* kaynak: beceri → [kaynaklar]; dönen küme uzmanlık verilen becerilerdir */
function hunerBeceri24(ch, s, kaynak) {
  const U = new Set(); const ver = b => { (kaynak[b] = kaynak[b] || []).length || kaynak[b].push('Hüner'); };
  if (s.huner('skill expert')) HS24(ch, 'skill expert', 'beceri').forEach(ver);
  if (s.huner('boon of skill')) TUM_BECERILER.forEach(ver);
  ['keen mind', 'observant'].forEach(k => { if (s.huner(k)) HS24(ch, k, 'bilgi').forEach(b => { if (kaynak[b]) U.add(b); else ver(b); }); });
  ['skill expert', 'boon of skill'].forEach(k => { if (s.huner(k)) HS24(ch, k, 'uzman').forEach(b => { if (kaynak[b]) U.add(b); else s.uyarilar.push(`${HUNERLER[k].ad}: uzmanlık seçilen ${BECERILER[b].ad} becerisinde yeterlilik yok.`); }); });
  return U;
}
function hunerYet24(s, k) { const h = s.hunerler.find(x => x.anahtar === k); return h && h.yet; }
function hunerBuyu24(ch, s, L) {
  const blok = (k, cantrip, buyular, not) => {
    if (!s.huner(k)) return; const h = HUNERLER[k], yet = hunerYet24(s, k) || h.artis[0]; const kay = { ad: 'Hüner', yetenek: yet };
    const ib = buyular.filter(a => BUYU_BUL[a]).map(a => ({ ad: a, not, kaynak: kay })), C = cantrip.map(a => ({ ad: a, kaynak: kay, etiket: 'Hüner' })); if (!ib.length && !C.length) return;
    L.push({ irkBuyuleri: ib, cantripler: C, seviyeli: ib.map(x => ({ ad: x.ad, hazir: true, etiket: 'Hüner', not })), yuvalar: [], pakt: null, sadeceIrk: true, yetenek: yet, mod: s.mod[yet], sinifAd: h.ad, dc: 8 + s.pb + s.mod[yet], atak: s.pb + s.mod[yet] });
  };
  const bir = 'uzun dinlenmede 1 kez yuvasız';
  blok('fey-touched', [], ['Misty Step', ...HS24(ch, 'fey-touched', 'buyu24')], bir);
  blok('shadow-touched', [], ['Invisibility', ...HS24(ch, 'shadow-touched', 'buyu24')], bir);
  blok('telepathic', [], ['Detect Thoughts'], bir);
  blok('telekinetic', ['Mage Hand'], [], '');
  blok('ritual caster', [], HS24(ch, 'ritual caster', 'rituel', s.pb), 'her zaman hazır');
}
function hunerKaynak24(ch, s) {
  const L = s.kaynaklar, ekle = (id, ad, max, yenilenme, not, ek) => L.push(Object.assign({ id, ad, max, yenilenme, not: not || '' }, ek || {})); const M = s.mod;
  const bedava = (k, id, adlar) => { if (s.huner(k)) adlar.forEach((ad, i) => ekle(id + 'ab'[i], `Yuvasız ${ad}`, 1, 'uzun', HUNERLER[k].ad, { buyu: ad })); };
  bedava('fey-touched', 'peridokunus', ['Misty Step', ...HS24(ch, 'fey-touched', 'buyu24')]); bedava('shadow-touched', 'golgedokunus', ['Invisibility', ...HS24(ch, 'shadow-touched', 'buyu24')]); bedava('telepathic', 'telepatik', ['Detect Thoughts']);
  if (s.huner('ritual caster')) ekle('hizliritual', 'Hızlı Ritüel', 1, 'uzun', 'bir ritüeli ek süre harcamadan yap');
  if (s.huner('mage slayer')) ekle('zihinkalkan', 'Korunan Zihin (Büyücü Avcısı)', 1, 'kisa', 'başarısız ZEK/BİL/KAR kurtarmasını başarılı say');
  if (s.huner('chef')) ekle('ikram', 'Aşçının İkramı', s.pb, 'uzun', `${s.pb} geçici CP`, { eko: 'b', zar: String(s.pb), sifa: 'gecici' });
  if (s.huner('poisoner')) { const kz = 8 + s.pb + M[hunerYet24(s, 'poisoner') || 'DEX']; ekle('zehirdoz', 'Zehir Dozu', s.pb, 'uzun', `KZ ${kz} DAY, 2d8 zehir`, { eko: 'b', zar: '2d8', hasar: 'zehir', kur: { yet: 'CON', kz, durum: 'Zehirlenmiş' }, aciklama: 'Silaha sürülen doz bir sonraki isabette işler; başarısız olan hasar alır ve sıradaki turunun sonuna dek Zehirlenmiş olur.' }); }
  if (s.huner('boon of recovery')) { ekle('sondurus', 'Son Direniş', 1, 'uzun', `0 CP yerine 1 + ${Math.floor(s.hp / 2)}`, { zar: String(1 + Math.floor(s.hp / 2)), sifa: 'ben', aciklama: '0 CP\'ye düşeceğin anda 1 CP\'de kalır, en yüksek CP\'nin yarısı kadar iyileşirsin.' }); ekle('canlilikhavuz', 'Canlılık Havuzu (d10)', 10, 'uzun', 'd10 CP', { eko: 'b', zar: '1d10', sifa: 'ben', coklu: true }); }
  if (s.huner('boon of fate')) ekle('kader', 'Kader Nimeti', 1, 'kisa', '±2d4', { zar: '2d4', aciklama: 'Bir d20 testine ekle ya da çıkar; inisiyatif atınca da yenilenir.' });
}
/* silah gerektiren cantripler: True Strike ve Shillelagh kendi saldırı satırını alır; Toll the Dead yaralı hedefte d12 */
function saldiri24(ch, s) {
  const sv = s.toplamSeviye, kat = sv >= 17 ? 3 : sv >= 11 ? 2 : sv >= 5 ? 1 : 0; const bul = ad => { for (const b of s.tumBuyu) { const c = b.cantripler.find(x => x.ad === ad); if (c) return s.mod[(c.kaynak && c.kaynak.yetenek) || b.yetenek] || 0; } return null; };
  const silahli = s.saldirilar.filter(a => (a.tip === 'melee' || a.tip === 'ranged') && SILAHLAR.some(w => w.id === a.en) && !/\(bonus\)/.test(a.ad));
  const cevir = (a, m, zar) => { const w = SILAHLAR.find(x => x.id === a.en); const esk = /^(\d+d\d+|\d+)([+−-]\d+)?\s*(.*)$/.exec(a.hasar); if (!esk) return null; const yet = w.tur === 'ranged' ? 'DEX' : w.ozl.includes('finesse') && s.mod.DEX > s.mod.STR ? 'DEX' : 'STR';
    const fark = m - s.mod[yet]; const bon = (esk[2] ? +esk[2].replace('−', '-') : 0) + fark; return Object.assign({}, a, { guc: '', atak: a.atak + fark, hasar: `${zar || esk[1]}${bon ? (bon > 0 ? '+' : '−') + Math.abs(bon) : ''} ${esk[3]}` }); };
  const ts = bul('True Strike'); if (ts !== null) silahli.forEach(a => { const x = cevir(a, ts); if (x) s.saldirilar.push(Object.assign(x, { ad: 'True Strike: ' + a.ad, not: `cantrip, büyü yeteneğiyle${kat ? ` · isabette +${kat}d6 ışıma` : ''}, hasarı ışıma olabilir`, ts24: kat })); });
  const sh = bul('Shillelagh'); if (sh !== null) silahli.filter(a => ['Club', 'Quarterstaff'].includes(a.en)).forEach(a => { const x = cevir(a, sh, ['1d8', '1d10', '1d12', '2d6'][kat]); if (x) s.saldirilar.push(Object.assign(x, { ad: 'Shillelagh: ' + a.ad, not: 'bonus eylemle büyüle, 1 dk; hasarı güç olabilir' + (a.not ? ' · ' + a.not : '') })); });
  const td = s.saldirilar.find(a => a.en === 'Toll the Dead'); if (td) s.saldirilar.push(Object.assign({}, td, { ad: 'Toll the Dead (yaralı hedef)', hasar: td.hasar.replace('d8', 'd12'), not: 'cantrip, 60 ft, CP\'si eksik hedef' }));
}
/* hüner ön koşulları: genel hünerler 4., epik nimetler 19. seviye */
/* 5.5 hüner ön koşulları (4. seviye şartı ayrıca denetlenir) */
const HUNER_ON24 = {
  'heavily armored': { zirh: 'medium' }, 'moderately armored': { zirh: 'light' }, 'heavy armor master': { zirh: 'heavy' }, 'medium armor master': { zirh: 'medium' }, 'shield master': { zirh: 'shield' },
  'elemental adept': { buyu: true }, 'spell sniper': { buyu: true }, 'war caster': { buyu: true }, 'boon of spell recall': { buyu: true },
  'actor': { yet: ['CHA'] }, 'great weapon master': { yet: ['STR'] }, 'keen mind': { yet: ['INT'] }, 'observant': { yet: ['INT', 'WIS'] }, 'inspiring leader': { yet: ['WIS', 'CHA'] }, 'ritual caster': { yet: HUNER_ZIHIN }, 'speedy': { yet: ['DEX', 'CON'] },
};
['athlete', 'charger', 'dual wielder', 'grappler', 'polearm master', 'sentinel'].forEach(k => { HUNER_ON24[k] = { yet: HUNER_GC }; });
['crossbow expert', 'defensive duelist', 'sharpshooter', 'skulker'].forEach(k => { HUNER_ON24[k] = { yet: ['DEX'] }; });
function hunerOn24Metin(k) {
  const o = HUNER_ON24[k], ad = { STR: 'GÜÇ', DEX: 'ÇEV', CON: 'DAY', INT: 'ZEK', WIS: 'BİL', CHA: 'KAR' };
  return o.yet ? o.yet.map(y => ad[y] + ' 13').join(' veya ') : o.zirh ? { light: 'hafif zırh', medium: 'orta zırh', heavy: 'ağır zırh', shield: 'kalkan' }[o.zirh] + ' yeterliliği' : 'büyü yapabilme özelliği';
}
Object.keys(HUNER_ON24).forEach(k => { const h = HUNER_DEGISEN24[k] || HUNERLER[k]; if (h.aciklama) h.aciklama += ` Ön koşul: ${hunerOn24Metin(k)}.`; else console.warn('5.5 hüner metni yok:', k); });
function hunerDenetle24(ch, s) {
  const elle = (ch.hunerler || '').split('\n').map(x => x.trim()).filter(Boolean).map(hunerCoz).filter(h => h.h); const e = elle.filter(h => h.h.epik); const say = {};
  elle.forEach(h => { say[h.anahtar] = (say[h.anahtar] || 0) + 1; });
  if (e.length && s.siniflar.every(c => c.sv < 19)) s.uyarilar.push(`${e[0].h.ad}: epik nimet için bir sınıfta 19. seviye gerekir.`);
  else if (e.length > s.siniflar.filter(c => c.sv >= 19).length) s.uyarilar.push('Yalnızca bir epik nimet alınabilir (19. seviye).');
  Object.entries(say).forEach(([k, n]) => { if (n > 1 && !['magic initiate', 'skilled', 'elemental adept'].includes(k)) s.uyarilar.push(`${HUNERLER[k].ad} hüneri birden fazla kez alınamaz.`); });
  elle.filter(h => K24_ESKI_HUNER.includes(h.anahtar)).forEach(h => s.uyarilar.push(`${h.h.ad} 5.5'te yok${HUNER_ESLE24[h.anahtar] ? `; karşılığı ${HUNERLER[HUNER_ESLE24[h.anahtar]].ad}` : ''}.`));
  const koken = s.siniflar.reduce((n, c) => n + c.sv, 0) < 4 && elle.find(h => !h.h.epik && !K24_KOKEN.includes(h.anahtar) && !K24_ESKI_HUNER.includes(h.anahtar));
  if (koken) s.uyarilar.push(`${koken.h.ad}: genel hünerler 4. seviyeden önce alınamaz.`);
  const buyucu = (s.tumBuyu || []).some(b => (b.yuvalar || []).length || b.pakt || (b.cantripler || []).length || (b.seviyeli || []).length || b.cantripSayisi);
  elle.forEach(h => {
    const o = HUNER_ON24[h.anahtar]; if (!o) return;
    const tamam = o.yet ? o.yet.some(y => s.puan[y] >= 13) : o.zirh ? !s.zirhP || s.zirhP.has(o.zirh) : buyucu;
    if (!tamam) s.uyarilar.push(`${h.h.ad}: ${hunerOn24Metin(h.anahtar)} gerekir.`);
  });
}

/* ---- sürüm değişince büyü seçimleri ve hünerler de ayrı saklanır */
K24_SAKLA.push('hunerler');
const BUYU_ESLE24 = { 'Branding Smite': 'Shining Smite', Feeblemind: 'Befuddlement' };
{ const _kb = kuralDegistir; kuralDegistir = function (ch, yeni) {
  const eski = ch.kural || '2014'; if (eski === yeni) return; const kop = x => JSON.parse(JSON.stringify(x || {}));
  const al = { sinif: ch.sinif, b: kop(ch.buyuler), ek: (ch.ekSiniflar || []).map(e => ({ sinif: e.sinif, b: kop(e.buyuler) })) }; const once = ((ch.kuralYedek || {})[yeni] || {})._buyu;
  const ilk = !(ch.kuralYedek && ch.kuralYedek[yeni] && ch.kuralYedek[yeni]._sinif === ch.sinif && ch.kuralYedek[yeni].hunerler !== undefined);
  _kb.apply(this, arguments); ch.kuralYedek[eski]._buyu = al; surum24(yeni === '2024');
  if (ilk) {
    const E = yeni === '2024' ? HUNER_ESLE24 : Object.fromEntries(Object.entries(HUNER_ESLE24).map(([a, b]) => [b, a]));
    ch.hunerler = (ch.hunerler || '').split('\n').map(x => x.trim()).filter(Boolean).map(x => { const h = hunerCoz(x); return E[h.anahtar] ? k24FeatAd(E[h.anahtar]) : x; }).filter(x => { const h = hunerCoz(x).h; return !h || yeni === '2024' || !h.kural; }).join('\n');
  }
  // yeni sürümün listesinde olmayan büyüler seçimden düşer (eski seçim yedekte durur)
  const suz = (B, sinif, altsinif) => { const S = sinifTablo(ch)[sinif] || {}, A = (S.altsiniflar || {})[altsinif] || {}; const h = (S.buyu || A.buyu || {}).liste; const Y = kop(B); Object.keys(BUYU_ESLE24).forEach(a => { const [x, y] = yeni === '2024' ? [a, BUYU_ESLE24[a]] : [BUYU_ESLE24[a], a]; if (Y[x] && !Y[y]) Y[y] = Y[x]; }); Object.keys(Y).forEach(ad => { const b = BUYU_BUL[ad]; if (!b || !BUYULER.includes(b) || (h && !b.siniflar.includes(h))) delete Y[ad]; }); return Y; };
  ch.buyuler = once && once.sinif === ch.sinif ? kop(once.b) : suz(ch.buyuler, ch.sinif, ch.altsinif);
  (ch.ekSiniflar || []).forEach((e, i) => { const o = once && once.ek[i]; e.buyuler = o && o.sinif === e.sinif ? kop(o.b) : suz(e.buyuler, e.sinif, e.altsinif); });
}; }
