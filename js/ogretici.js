/* Oyuncu macerası: DM paneliyle aynı hikâye bu kez oyuncunun gözünden. Hikâyeyi kart anlatır, oyuncu kendi ekranındaki düğmelerle oynar.
   Karşı tarafta görünmez bir çerçevede gerçek DM paneli çalışır (ogretici_dm.js); iletiler PeerJS yerine postMessage ile gider.
   Hazır kahramanla oynanır: kullanıcının karakteri, notları ve ayarları başlarken kenara konur, bitince aynen geri gelir. Hiçbir şey kaydedilmez. */
'use strict';
const OG = { acik: false, adim: 0, b: {}, tik: new Set(), gor: '' };
/* yalnızca oyuncu paketinde DM paneli yoktur; o zaman macera da gösterilmez */
const ogVar = () => !!document.querySelector('a[href="dm.html"]');
const ogQ = s => [...document.querySelectorAll(s)].find(e => e.offsetWidth && e.offsetHeight && !e.closest('[hidden]') && (!e.checkVisibility || e.checkVisibility({ visibilityProperty: true }))) || null;
const ogHedef = /^https?:$/.test(location.protocol) ? location.origin : '*';
const ogYolla = v => { const f = OG.cerceve; if (f && f.contentWindow) f.contentWindow.postMessage(Object.assign({ og: 1 }, v), ogHedef); };
const ogKom = (ad, v) => ogYolla(Object.assign({ t: 'kom', ad }, v));

/* ---------- başla / bitir */
function ogBasla() {
  if (OG.acik) return;
  if (ES.durum === 'acik' || ES.durum === 'baglaniyor' || esAyarOku().aktif) { alert('Şu an bir oyuna bağlısın. Öğretici için önce oturumdan ayrıl.'); return; }
  OG.yedek = { ch, aktifId, kayitKapali, oyun: document.body.classList.contains('onizleme'), y: window.scrollY, on: { liste: ON.liste, sec: ON.sec, ara: ON.ara, filtre: ON.filtre }, oz: { gecmis: OZ.gecmis, hedefler: OZ.hedefler, bekleyen: OZ.bekleyen, mod: OZ.mod }, tp: TP.kartlar, es: { ozm: ES.ozm, eller: ES.eller, defter: ES.defter, masa: ES.masa, oyO: ES.oyO }, hr: { resim: HR.resim, id: HR.resimId } };
  OG.acik = true; OG.adim = -1; document.getElementById('modal').hidden = true; const p = document.getElementById('es-panel'); if (p) p.hidden = true;
  const f = OG.cerceve = document.createElement('iframe'); f.id = 'og-dm'; f.tabIndex = -1; f.title = 'Deneme masası'; f.setAttribute('aria-hidden', 'true'); f.src = 'dm.html#oyuncu-macera'; document.body.appendChild(f);
  OG.bekle = setTimeout(() => { if (OG.adim < 0) { ogBitir(); alert('Öğretici açılamadı. Sayfayı yenileyip yeniden dene.'); } }, 30000);
  OG.saat = setInterval(ogTik, 250); ogCiz();
}
function ogHazir(v) {
  clearTimeout(OG.bekle); OG.borka = v.borka; kayitKapali = true; ch = Object.assign(yeniKarakter(), v.ch); OG.kim = ch.esId;
  ON.liste = []; ON.sec = ''; ON.ara = ''; ON.filtre = ''; Object.assign(OZ, { gecmis: [], hedefler: [], bekleyen: {}, mod: 'normal' }); TP.kartlar = []; Object.assign(ES, { ozm: { L: [], yeni: 0 }, eller: [], defter: [], masa: [], oyO: null, ini: null, grup: null, harita: null, hata: '', kuralHata: null });
  ES.conn = { open: true, send: m => { if (m.t === 'isaret' || m.t === 'ozel' || m.t === 'dinlenme' || m.t === 'siraBitti' || m.t === 'kat') OG.tik.add(m.t); ogYolla({ t: 'm', m: JSON.parse(JSON.stringify(m)) }); }, close() { /* yok */ } };
  ES.durum = 'acik'; ES.kod = 'MACERA'; ES.son = { ch: JSON.stringify(ch) }; esZamanlayici();
  document.body.classList.add('onizleme'); ogOyunSayfasi(); ciz(true); ES.conn.send({ t: 'katil', ch }); esArayuz(); window.scrollTo(0, 0); OG.adim = 0; ogAdimBasla(); ogCiz();
}
/* sayfa yenilenirse kendi karakterinin formu eskisi gibi açılsın */
function ogOyunSayfasi() { setTimeout(() => { try { sessionStorage.setItem('dnd_oyunsayfasi', OG.acik && OG.yedek && !OG.yedek.oyun ? '' : document.body.classList.contains('onizleme') ? '1' : ''); } catch (e) { /* yok */ } }, 50); }
function ogBitir() {
  if (!OG.acik) return; const Y = OG.yedek; OG.acik = false; clearInterval(OG.saat); clearTimeout(OG.bekle); if (OG.cerceve) OG.cerceve.remove(); OG.cerceve = null;
  ['dn-kart', 'dn-isaret', 'es-elden'].forEach(id => { const e = document.getElementById(id); if (e) e.remove(); }); document.querySelectorAll('.dn-kilavuz').forEach(e => e.remove()); ES.elAcik = null;
  const p = document.getElementById('es-panel'); if (p) { p.hidden = true; p.classList.remove('on-panel'); } ES.panelNot = ES.panelDefter = false; document.getElementById('modal').hidden = true;
  if (OG.adim >= 0) {
    clearTimeout(onKaydet._z); Object.assign(ON, Y.on); Object.assign(OZ, Y.oz); TP.kartlar = Y.tp; tpCiz(); const po = document.getElementById('hr-oy'); if (po) { po.hidden = true; po.classList.remove('mini'); }
    Object.assign(ES, Y.es, { conn: null, durum: 'kapali', hata: '', ini: null, grup: null, harita: null, son: {}, kod: '', cizBekle: false }); HR.resim = Y.hr.resim; HR.resimId = Y.hr.id; HR.bekleyen = {}; if (HR.oyKok) { HR.oyKok._g = null; HR.oyKok._mod = ''; }
    /* macera sürerken başka bir karakter açıldıysa o kalır */
    if (kayitKapali && ch.esId === OG.kim) { ch = Y.ch; aktifId = Y.aktifId; kayitKapali = Y.kayitKapali; }
    document.body.classList.toggle('onizleme', Y.oyun); ogOyunSayfasi(); document.title = document.title.replace(/^🔔 /, ''); ciz(true); esArayuz(); window.scrollTo(0, Y.y);
  }
  OG.yedek = null;
}
window.addEventListener('message', e => {
  if (!OG.acik || !OG.cerceve || e.source !== OG.cerceve.contentWindow || !e.data || e.data.og !== 1) return; const v = e.data;
  if (v.t === 'acildi') { if (OG.adim < 0) ogYolla({ t: 'kur', kural: ch.kural || '2014' }); }
  else if (v.t === 'hazir') { if (OG.adim < 0) ogHazir(v); }
  else if (v.t === 'hata') { ogBitir(); alert('Öğretici kurulamadı.'); }
  else if (v.t === 'm' && OG.adim >= 0) { if (!kayitKapali || ch.esId !== OG.kim) { ogBitir(); return; } esOyuncuMesaj(v.m); ogGor(); }
});
/* macera sürerken notlar kaydedilmez; başka karakter açılırsa ya da gerçek oyuna katılınırsa macera kapanır */
{ const _k = onKaydet; onKaydet = function () { return OG.acik ? undefined : _k.apply(this, arguments); }; onKaydet._z = _k._z; }
{ const _y = yeniKayit; yeniKayit = function () { ogBitir(); return _y.apply(this, arguments); }; const _e = kutuphaneEylem; kutuphaneEylem = function () { ogBitir(); return _e.apply(this, arguments); }; }
{ const _k = esOyuncuKatil; esOyuncuKatil = function () { ogBitir(); return _k.apply(this, arguments); }; const _a = esOyuncuAyril; esOyuncuAyril = function () { if (OG.acik) { ogBitir(); return; } return _a.apply(this, arguments); }; }

/* ---------- adımlar: DM panelindekiyle aynı alanlar (deneme.js) */
const ogSira = () => ES.ini ? `${ES.ini.tur}:${ES.ini.sira}` : '';
const ogBen = () => ES.harita && ES.harita.jetonlar.find(j => j.esId === ch.esId) || null;
const ogYakin = (x, y, n = 1) => { const j = ogBen(); return !!j && !HR.bekleyen[j.ad] && Math.max(Math.abs(j.x - x), Math.abs(j.y - y)) <= n; };
const ogHaritaAcik = () => { const p = document.getElementById('hr-oy'); return !!p && !p.hidden && !p.classList.contains('mini'); };
const ogJeton = ad => { const d = HR.oyKok && HR.oyKok._d; return d ? [...HR.oyKok.querySelectorAll('.hr-jeton')].find(e => { const j = d.jetonlar[+e.dataset.i]; return j && j.ad === ad; }) || null : null; };
/* haritada yapılacak iş: harita kapalıysa önce onu açtır */
const ogHarita = f => () => ogHaritaAcik() ? (HR.oyKok._mod ? ogQ('#hr-oy .hx-arac [data-mod=""]') : f ? f() : null) : ogQ('.sv-harita-buyut') || ogQ('[data-es="harita"]');
const ogSayfada = f => () => ogHaritaAcik() ? ogQ('[data-hroy="kapat"]') : f();
const ogKart = () => ogQ('#tp-kartlar .tp-kart:not(.bitti)');
const ogCanTam = () => { const o = ch.oyun || {}, m = hesapla(ch).hp; return o.hp === '' || o.hp == null || +o.hp >= m; };
const ogIksir = () => /İyileşme iksiri/.test(ch.ekipman || '');
/* zar paneli telefonda küçülmüş olabilir */
const ogZar = q => ogSayfada(() => ogQ('#zar-panel ' + q) || ogQ('#zar-panel.kucuk .zp-bas'));
const ogArac = q => ogQ('#onizleme-araclar ' + q) || ogQ('#onizleme-araclar [data-tel-menu]');
/* yardımcı hayvanın haritadaki jetonu */
const ogBaykus = () => ((ES.harita || {}).jetonlar || []).find(j => j.yoldas && j.sahip === ch.esId) || null;
const OG_ADIM = [
  { b: 'Başlangıç', a: "Söğütlü'nün kayıp değirmencisi", o: () => `Söğütlü köyünün değirmencisi Rüstem üç gündür kayıp. Hancı Nazlı, tepedeki terk edilmiş karakolda bir ışık görmüş. Sen <b>${esc(ch.ad)}</b>, genç bir büyücüsün; yanında kalkanıyla <b>${esc(OG.borka)}</b> var. Köylüler keseyi masaya bırakıyor: “Onu bulun, kese sizin.”`, dev: 'Masaya otur', m: 'Bu macerada DM benim: hikâyeyi ben anlatacağım, canavarları ben oynatacağım. Sen yalnızca kendi kahramanını oynayacaksın. <b>Turuncu çerçeve</b> nereye basacağını gösterir. Kendi karakterine dokunulmaz.' },

  { b: '1. bölüm: Tepedeki ışık', a: 'Oyun sayfanı tanı', o: 'Yola çıkmadan heybeni son kez yokluyorsun: asan, arbaletin, büyü kitabın… Her şey yerinde.', dev: 'Hazırım', m: 'Burası <b>oyun sayfan</b>. Canın, zırhın, becerilerin ve eşyaların kâğıtta; saldırıların ve büyülerin düğme düğme hazır. Bir beceriye ya da saldırıya tıklarsan zarı atılır, istersen şimdi dene.', i: ogSayfada(() => ogQ('#savas-bar .sv-ust') || ogQ('#sayfa-git')) },
  { b: '1. bölüm: Tepedeki ışık', a: 'Avantajla zar at', o: 'Ağaçların arasına sessizce süzülüyorsun. Yağmurun sesi adımlarını örtüyor.', bas: () => { OZ.mod = 'normal'; ozPanel(); }, m: 'DM “avantajlı at” derse önce zar panelinde <b>Avantaj</b> seç, sonra kâğıdında <b>Gizlilik</b> becerisine tıkla: iki d20 atılır, yükseği sayılır; sonra seçim kendiliğinden Normal’e döner. Aynı panelde serbest zarlar ve 🎨 zar rengin de var.', t: () => OG.tik.has('avKontrol'), i: () => OZ.mod === 'avantaj' ? ogSayfada(() => ogQ('#sayfa [data-r-ad="Gizlilik"]'))() : ogZar('[data-oz-mod="avantaj"]')(), g: () => {}, bit: () => { OZ.mod = 'normal'; ozPanel(); } },
  { b: '1. bölüm: Tepedeki ışık', a: 'DM zar istiyor', o: 'Tepeye varmadan yağmur bastırıyor. Patikanın kenarında çamur garip biçimde ezilmiş; biri buradan geçmiş, hem de az önce…', bas: () => { ogKom('hava'); ogKom('zar', { ne: 'b:perception', kz: 12, not: 'Çamurda taze izler var.' }); }, m: 'DM senden <b>Algı</b> zarı istedi. Ekrana gelen kartta <b>🎲 At</b> düğmesine bas; bonusun kendiliğinden eklenir.', t: () => TP.kartlar.some(k => k.tur === 'iste' && k.bitti), i: () => ogQ('#tp-kartlar [data-tp-sec="at"]'), bit: () => { const k = TP.kartlar.find(k => k.tur === 'iste'); OG.algi = !!k && / · başarılı/.test(k.sonuc || ''); } },
  { b: '1. bölüm: Tepedeki ışık', a: 'Haritayı aç', o: () => OG.algi === false ? 'Yağmur izleri çoktan bozmuş; kimin geçtiğini seçemiyorsun. İleride taş bir yapı, aralığından sızan turuncu bir ışık…' : 'Küçük, çıplak ayak izleri! En az üç goblin, aralarında sürüklenen ağır bir yük varmış. İzler ışığı yanan karakola gidiyor.', m: 'DM haritayı seninle paylaşıyor. Büyük görmek için <b>haritayı aç</b>. Boş yeri sürükleyerek kaydırır, tekerlekle ya da iki parmakla yakınlaştırırsın.', t: ogHaritaAcik, i: ogHarita() },
  { b: '1. bölüm: Tepedeki ışık', a: 'Jetonunu yürüt', o: () => `${esc(OG.borka)} fısıldıyor: “Ben önden giderim, sen kapıyı kolla.” Çamura basmamaya çalışarak ağaçların arasından ilerliyorsun.`, bas: () => ogKom('yaklas'), m: 'Yuvarlak jetonlardan <b>çerçeveli olan sensin</b>. Onu işaretli kareye <b>sürükle</b>; kaç ft yürüdüğün yazar. Yalnızca kendi jetonunu oynatabilirsin.', t: () => ogYakin(8, 8), i: ogHarita(() => ogJeton(ch.ad)), k: () => [8, 8] },
  { b: '1. bölüm: Tepedeki ışık', a: 'Yardımcı hayvanını çağır', o: 'Avucundaki mangal külü üflenince kıvılcımlar kanat biçimini alıyor. Omzuna konan baykuş başını yana eğip sana bakıyor.', bas: () => { YJ.tur = 'familiar'; }, m: 'Find Familiar büyüsüyle bir <b>yardımcı hayvan</b> çağırırsın. Haritada <b>🐾 Yoldaş</b> düğmesine bas, listeden <b>Baykuş</b> seç, istersen ad ver ve <b>＋ Ekle ve haritaya koy</b> de. Hayvan yoldaş ve binek de böyle eklenir.', t: () => (ch.yoldaslar || []).length > 0 && !!ogBaykus(), i: ogHarita(() => (ch.yoldaslar || []).length ? null : (z => z && z.value !== 'Baykuş' && [...z.options].some(o => o.value === 'Baykuş') ? z : null)(ogQ('#hr-oy [data-yj-yad]')) || ogQ('#hr-oy [data-yj="ekle"]') || ogQ('#hr-oy [data-yj="ac"]')), g: () => { if (!(ch.yoldaslar || []).length) { ch.yoldaslar = [{ tur: 'familiar', yad: 'Baykuş', ad: '', harita: true }]; esOyuncuTik(); } } },
  { b: '1. bölüm: Tepedeki ışık', a: 'Baykuşu keşfe gönder', o: 'Baykuş tek kanat sesi çıkarmadan havalanıyor; ağaçların üstünden karakola süzülüyor.', m: 'Baykuşun jetonunu da <b>sen oynatırsın</b>: onu işaretli kareye <b>sürükle</b>. Savaş sisinde onun gördüğü yer sana da açılır; yürüyüşü senin hareketinden düşmez.', t: () => { const j = ogBaykus(); return !!j && !HR.bekleyen[j.ad] && Math.max(Math.abs(j.x - 9), Math.abs(j.y - 4)) <= 1; }, i: ogHarita(() => { const j = ogBaykus(); return j && ogJeton(j.ad); }), k: () => [9, 4], g: () => {} },
  { b: '1. bölüm: Tepedeki ışık', a: 'Mesafeyi ölç', o: 'Kapının altından ışık sızıyor. İçeriden boğuk bir kıkırdama geliyor, sonra birden kesiliyor. Buradan bir büyü yetişir mi?', m: 'Haritanın solundaki <b>📏 Ölç</b> düğmesine bas ve jetonundan kapıya doğru <b>sürükle</b>. Ateş Oku (Fire Bolt) 120 ft gider.', t: () => OG.tik.has('olc'), i: () => ogHaritaAcik() ? (HR.oyKok._mod === 'olc' ? null : ogQ('#hr-oy [data-hxg="olc"]')) : ogHarita()(), c: [8.5, 8.5, 11, 8] },
  { b: '1. bölüm: Tepedeki ışık', a: 'Planı çiz', o: () => `${esc(OG.borka)} omuz silkiyor: “Büyücü, planın varsa göster.”`, m: '<b>✏ Çiz</b> düğmesine bas ve haritaya bir ok ya da çizgi karala. Masadaki herkes görür; aynı menüde renkler ve <b>🧽 Silgi</b> var.', t: () => OG.tik.has('ciz'), i: () => ogHaritaAcik() ? (HR.oyKok._mod === 'kalem' ? null : ogQ('#hr-oy [data-hx="mod"][data-mod="kalem"]') || ogQ('#hr-oy [data-hxg="ciz"]')) : ogHarita()(), c: [6, 10, 10, 9.5], g: () => {}, yoksa: true },
  { b: '1. bölüm: Tepedeki ışık', a: 'Arkadaşına yeri göster', o: () => `${esc(OG.borka)} kaşlarını kaldırıp sana bakıyor: “Buradan mı?”`, m: 'Haritada işaretli kareye <b>basılı tut</b> (yarım saniye). Orada herkesin gördüğü bir halka çıkar; konuşmadan yer göstermenin en kolay yolu.', t: () => OG.tik.has('isaret'), i: ogHarita(), k: () => [10, 8], bit: () => ogKom('kapi') },

  { b: '2. bölüm: Pusu', a: 'Savaş!', o: 'Paslı menteşeler çığlık atıyor, kapı ardına kadar açılıyor. Ocağın önünde devrilmiş iki tabure, henüz soğumamış bir tencere… “ŞİMDİ!” diye bir ses yırtıyor sessizliği ve gölgelerden goblinler fırlıyor. Bu bir pusu!', bas: () => { OG.bk0 = ''; setTimeout(() => { if (OG.acik) ogKom('savas1'); }, 900); }, koc: true, sav: 1, t: () => OG.savasGoruldu && !ES.ini, g: () => ogKom('savasBit') },
  { b: '2. bölüm: Pusu', a: 'Yaranı sar', o: () => `Son yankı da taş duvarlarda sönüyor. ${esc(OG.borka)} kesesinden küçük kırmızı bir şişe çıkarıp sana uzatıyor: “İç şunu, yüzün bembeyaz.”`, bas: () => { OG.iksirGeldi = false; ogKom('iksir'); }, m: 'Çantana bir <b>İyileşme iksiri</b> eklendi. Eşyalarının arasından ona bas: zar atılır, canın artar, şişe listeden düşer.', t: () => OG.iksirGeldi && !ogIksir(), i: ogSayfada(() => ogIksir() ? ogEsya() : null), g: () => { ch.ekipman = (ch.ekipman || '').replace(/\n?İyileşme iksiri/, ''); } },

  { b: '2. bölüm: Pusu', serbest: true, a: 'Soluklan', o: () => `${esc(OG.borka)} kapıyı masayla destekliyor. Ocağın başına çöküyorsunuz; bir saat boyunca yalnızca yağmurun sesi var.`, m: '<b>☕ Kısa dinlenme</b> düğmesine bas; istersen <b>can zarı</b> harcayarak iyileş, sonra pencereyi kapat. Kısa dinlenmede yenilenen sınıf yetenekleri de geri gelir.', t: () => OG.tik.has('dinlenme') && document.getElementById('modal').hidden, i: () => { const m = document.getElementById('modal'); return !m.hidden ? (OG.tik.has('dinlenme') ? ogQ('#modal .modal-kapat') : null) : ogSayfada(() => ogArac('[data-eylem="kisa"]'))(); }, g: () => {} },
  { b: '2. bölüm: Pusu', a: 'Sınıf yeteneğini kullan', o: 'Büyü kitabını dizlerine açıyorsun. Satırlar tanıdık; harcadığın güç parmak uçlarına ağır ağır geri sızıyor.', bas: () => { const o = ch.oyun = ch.oyun || {}; o.yuva = o.yuva || {}; if (!o.yuva[1]) o.yuva[1] = 1; if (o.kaynak) delete o.kaynak.toparlanma; ciz(true); }, m: 'Her sınıfın kendine özgü yetenekleri zar panelinde düğme olur: barbarın öfkesi, savaşçının ikinci soluğu, ruhbanın İlahi Kanalı… Büyücününki <b>Arkana Toparlanması</b>: bas, harcadığın <b>büyü yuvaları</b> geri gelsin.', t: () => +(((ch.oyun || {}).kaynak || {}).toparlanma || 0) > 0, i: ogSayfada(() => ogBar('[data-yk="kullan:toparlanma"]') || ogQ('[data-yk="kullan:toparlanma"]') || ogQ('#zar-panel.kucuk .zp-bas')), g: () => {}, yoksa: true },

  { b: '3. bölüm: Bodrum', a: 'DM sana bir şey gösteriyor', o: 'Arka odadaki sandıkta mumla kapatılmış, ağır bir şey var. Kapağı kaldırıyorsun…', bas: () => ogKom('muhur'), m: 'DM\'in gösterdiği yazı ve resimler ekranının ortasında açılır. Oku, sonra <b>×</b> ile kapat.', t: () => OG.elGoruldu && !ES.elAcik, i: () => ogQ('#es-elden [data-el-kapat]') },
  { b: '3. bölüm: Bodrum', a: 'Öğrendiklerine bak', o: 'Mührü cebine koyarken Nazlı\'nın anlattıklarını aklından geçiriyorsun. Neydi değirmencinin adı?', m: 'DM\'in paylaştığı kişiler, görevler ve gösterdikleri <b>📖 Bildiklerimiz</b> içinde birikir. Aç, bak, <b>×</b> ile kapat.', t: () => OG.tik.has('defter') && !ogQ('#es-panel'), i: () => ogQ('#es-panel .es-kapat') || ogSayfada(() => ogQ('[data-es="defter"]'))(), g: () => {} },
  { b: '3. bölüm: Bodrum', serbest: true, a: 'Büyüyü sez', o: 'Mühür avucunda hafifçe titreşiyor. Metalin içinde bir şey uyuyor gibi. Büyülü mü?', bas: () => { (ch.oyun = ch.oyun || {}).kons = ''; }, m: '<b>✨ Detect Magic</b> büyüsünü yap: savaşta olmadığın için pencerede <b>Ritüel olarak</b> seçersen yuva harcamazsın. Bu bir <b>konsantrasyon</b> büyüsü: aynı anda yalnızca bir tane sürdürülür ve hasar alırsan kart çıkıp kurtarma zarı ister.', t: () => (ch.oyun || {}).kons === 'Detect Magic', i: () => ogQ('#modal [data-oz-buyu="Detect Magic"][data-oz-yuva="ritual"]') || ogQ('#modal [data-oz-buyu="Detect Magic"]') || ogSayfada(() => ogBar('[data-buyu-yap="Detect Magic"]') || ogQ('#sayfa [data-buyu-yap="Detect Magic"]'))(), g: () => {}, yoksa: true },
  { b: '3. bölüm: Bodrum', a: 'Merdivene yürü', o: 'Sandığın yanında taş basamaklar karanlığa iniyor. Aşağıdan nemli bir hava… ve zayıf bir inleme geliyor.', bas: () => ogKom('arka'), m: 'Haritayı aç ve jetonunu <b>🪜 merdivenin yanına</b> sürükle. Duvarların içinden geçemezsin; site yolu kendisi denetler.', t: () => ogYakin(19, 4), i: ogHarita(() => ogJeton(ch.ad)), k: () => [18, 5] },
  { b: '3. bölüm: Bodrum', a: 'Aşağı in', o: 'Basamaklar ıslak. Bir elin duvarda, öteki asanda…', m: '<b>🪜 Merdivene tıkla</b> ve <b>🪜 Buradan geç</b> de. Yanındaysan DM\'i beklemeden geçersin.', t: () => !!ES.harita && ES.harita.resimId === 'dn-bodrum', i: ogHarita(() => ogQ('#hr-oy [data-kat-oy]') || ogQ('#hr-oy .hr-igne')), g: () => ogKom('in'), bit: () => ogKom('in') },
  { b: '3. bölüm: Bodrum', a: 'Kemikler kıpırdıyor', o: () => `${esc(OG.borka)} meşalesini kaldırıyor. Işık salonun ortasındaki kemik yığınına vuruyor; kemikler önce titriyor, sonra birbirine tutunarak ayağa kalkıyor. Boş göz çukurlarında soluk mavi bir alev…`, bas: () => { setTimeout(() => { if (OG.acik) ogKom('savas2'); }, 1500); }, koc: true, sav: 2, t: () => OG.savasGoruldu && !ES.ini, g: () => ogKom('savasBit') },
  { b: '3. bölüm: Bodrum', a: 'DM\'e gizlice yaz', o: () => `Kemikler takırdayarak dağılıyor. Aralarında küçük bir yüzük parlıyor. ${esc(OG.borka)} henüz görmedi…`, m: '<b>✉ DM\'e yaz</b> düğmesine bas, ne yaptığını yaz (ör. “Yüzüğü cebime atıyorum”) ve <b>Gönder</b>. Bunu masadakiler görmez, yalnızca DM okur.', t: () => OG.tik.has('ozel'), i: () => { const q = ogQ('#ozm-metin'); return q ? (q.value.trim() ? ogQ('[data-ozm="gonder"]') : q) : ogSayfada(() => ogQ('[data-ozm="ac"]'))(); }, bit: () => ogKom('yanit') },

  { b: '3. bölüm: Bodrum', a: 'Yüzük ısırıyor', o: 'Yüzüğü parmağına geçirir geçirmez incecik bir iğne etine saplanıyor. Kolun uyuşuyor, gözlerin sulanıyor.', bas: () => { (ch.oyun = ch.oyun || {}).kons = ''; }, m: 'Savaş dışındaki hasarı kendin işlersin. Can kutusunun altında miktara <b>2</b> yaz ve <b>− Hasar</b> de. Canın 0 olursa aynı yerde <b>ölüm kurtarması</b> atarsın.', t: () => OG.tik.has('hasar'), i: ogSayfada(() => { const q = ogQ('#sayfa [data-hp-miktar]'); return q && !(+q.value > 0) ? q : ogQ('#sayfa [data-oyun="hasar"]'); }), g: () => {} },
  { b: '3. bölüm: Bodrum', a: 'Zehirlendin', o: 'Midende tuhaf bir sıcaklık. Yazılar iki tane görünüyor.', bas: () => { ch.oyun.durumlar = []; OZ.ekAcik = true; ozPanel(); }, m: 'Zar panelindeki <b>Durum</b> bölümünden <b>Zehirlenmiş</b> seç. Bundan sonra saldırı ve beceri zarların kendiliğinden <b>dezavantajlı</b> atılır; DM de durumunu görür. Geçince üstüne tıklayıp kaldırırsın.', t: () => ((ch.oyun || {}).durumlar || []).length > 0, i: ogZar('[data-oz-durum-ekle]'), g: () => {}, bit: () => { setTimeout(() => { if (OG.acik) { ch.oyun.durumlar = []; ciz(true); ozPanel(); } }, 5000); }, yoksa: true },
  { b: '3. bölüm: Bodrum', a: 'Eşyanı kaydet', o: () => `${esc(OG.borka)} zehri emip tükürüyor. “Bir daha tanımadığın yüzüğü takma.” Uyuşukluk yavaşça geçiyor; yüzüğü kesene atıyorsun.`, bas: () => { OG.esya0 = ch.ekipman || ''; }, m: 'Ekipman kutusunun altındaki satıra <b>Kartallı yüzük</b> yaz ve <b>Ekle</b> de. Altın ve gümüşün de hemen yanında; DM ganimet dağıtınca kendiliğinden artar.', t: () => (ch.ekipman || '').length > (OG.esya0 || '').length, i: ogSayfada(() => { const q = ogQ('#sayfa [data-yeni-esya]'); return q && !q.value.trim() ? q : ogQ('#sayfa [data-esya-ekle]'); }), g: () => {} },

  { b: 'Son: Hücredeki adam', serbest: true, a: 'Uzun uzun dinlen', o: 'Salonun ucundaki demir kapı gıcırdayarak açılıyor. Unlu önlüğü çamur içinde, zayıf bir adam: “Ben Rüstem… değirmenci.” Titriyor; bu gece yola çıkamaz. Ateşi yakıp sırayla nöbet tutuyorsunuz.', bas: () => ogKom('rustem'), m: '<b>🌙 Uzun dinlenme</b> düğmesine bas: canın, büyü yuvaların ve sınıf yeteneklerin yenilenir.', t: () => OG.tik.has('dinlenme') && document.getElementById('modal').hidden, i: () => { const m = document.getElementById('modal'); return !m.hidden ? (OG.tik.has('dinlenme') ? ogQ('#modal .modal-kapat') : null) : ogSayfada(() => ogArac('[data-eylem="uzun"]'))(); }, g: () => {} },
  { b: 'Son: Hücredeki adam', serbest: true, a: 'Seviye atla', o: 'Sabaha karşı kitabındaki bir satır birden anlam kazanıyor. Dün geceki sen değilsin artık.', bas: () => { ch.xp = '2700'; ciz(true); }, m: 'DM tecrübe puanı verdi, <b>4. seviyeye</b> yetiyor! <b>← Karakteri düzenle</b> de, sonra <b>⬆ Seviye atla</b>. Can artışını ve yetenek puanını seç, alttaki düğmeyle onayla. Kendi karakterini de bu sayfada düzenlersin.', t: () => hesapla(ch).toplamSeviye >= 4 && document.getElementById('modal').hidden, i: () => ogQ('#modal [data-sa="y1"]') && !ogQ('#modal [data-sa="y1"]').value ? ogQ('#modal [data-sa="y1"]') : ogQ('#modal [data-sa-eylem="uygula"]:not([disabled])') || (hesapla(ch).toplamSeviye >= 4 ? ogQ('#modal .sa-dugmeler [data-eylem="kapat"]') : null) || ogSayfada(() => document.body.classList.contains('onizleme') ? ogArac('[data-eylem="geri"]') : ogQ('[data-eylem="seviyeAtla"]'))(), g: () => {}, bit: () => { document.body.classList.add('onizleme'); ogOyunSayfasi(); ciz(true); window.scrollTo(0, 0); } },
  { b: 'Son: Hücredeki adam', a: 'Kendine not al', o: '“Mührü arıyorlardı,” diye fısıldıyor Rüstem. “Geçidin bekçisi… uyanmasın diye.” Bunu unutmasan iyi olur.', m: '<b>📝 Notlarım → ＋ Yeni not</b> deyip bir başlık yaz (ör. “Geçidin bekçisi”). Notların bu tarayıcıda kalır; istersen DM ile paylaşırsın. Buradaki deneme notu macera bitince silinir.', t: () => ON.liste.some(x => (x.baslik || '').trim().length > 2) && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName) || ON.liste.some(x => (x.baslik || '').trim().length > 2) && !ogQ('#es-panel'), i: () => { const q = ogQ('#es-panel [data-on="baslik"]'); return q ? (q.value.trim().length > 2 ? ogQ('#es-panel .es-kapat') : q) : ogQ('[data-on-eylem="yeni"]') || ogSayfada(() => ogQ('#onizleme-araclar .on-dugme') || ogQ('#onizleme-araclar [data-tel-menu]'))(); } }
];
const OG_SON = () => `Şafak sökerken ${esc(OG.borka)} ile Rüstem'i aranıza almış, köy meydanına giriyorsun. Çan bir kez, sonra bir kez daha çalıyor. Hancı Nazlı en iyi fıçısını açıyor. Cebindeki yüzük ise hâlâ sıcak…`;
/* alt bardaki düğme; kapalı bir menüdeyse önce o menünün düğmesi */
const ogBar = q => ogQ('#savas-bar ' + q) || (svAcik() && document.getElementById('savas-bar') && ogGorunur(svAcan(q))) || null;
const ogGorunur = e => (e && e.offsetWidth ? e : null);
const ogEsya = () => { const L = [...document.querySelectorAll('#savas-bar [data-sarf]')].filter(b => /iksir/i.test(b.textContent)), a = L.find(b => b.offsetWidth) || (L[0] && ogGorunur(svAcan(`[data-sarf="${L[0].dataset.sarf}"]`))); if (a) return a; return [...document.querySelectorAll('#sayfa [data-sarf]')].find(b => /iksir/i.test((b.closest('li') || b).textContent) && b.offsetWidth) || null; };

/* savaş koçu: sıra kimde, oyuncu ne yapmalı */
function ogKoc() {
  const I = ES.ini, x = I && I.liste[I.sira]; if (!x) return { m: OG.savasGoruldu ? 'Savaş bitiyor…' : 'Herkes inisiyatif atıyor…' };
  const kart = ogKart(), tehdit = kart && TP.kartlar.find(k => k.id === kart.dataset.tp);
  if (tehdit && tehdit.tur === 'saldiri') { const s = kart.querySelector('[data-tp-sec="shield"]'); return { m: s ? `<b>${esc(tehdit.v.kim)}</b> sana vurdu! Büyücüler son anda <b>🛡 Shield</b> büyüsünü yapabilir: ZS'n 5 artar ve saldırı boşa gidebilir. Kullan ya da kartı kapat.` : `<b>${esc(tehdit.v.kim)}</b> sana saldırdı. Zar ve hasar kartta; canın kendiliğinden düştü. Okuyunca kapat.`, i: () => s || kart.querySelector('[data-tp-sec="kapat"]') }; }
  if (kart) return { m: 'DM\'den bir kart geldi: oku ve bir seçenek seç ya da <b>×</b> ile kapat.', i: () => kart.querySelector('.tp-secenek button') || kart.querySelector('[data-tp-sec="kapat"]') };
  if (x.esId !== ch.esId) return { m: x.oyuncu ? `Sıra <b>${esc(x.ad)}</b> adlı arkadaşında. Hamlesini izle.` : `Sıra <b>${esc(x.ad)}</b> adlı yaratıkta; onu DM oynatıyor. Sana saldırırsa kart çıkar.` };
  const bek = document.querySelector('#zar-panel .zp-satir.yeni [data-oz-hasar]');
  if (bek && bek.offsetWidth) return { m: 'İsabet! Şimdi <b>🎲 Hasar at</b>; sonuç DM\'e gider ve hedefin canından düşer.', i: ogSayfada(() => bek) };
  const fz = ogQ('#modal [data-fz-at]'); if (fz) return { m: 'Mermiler hedefine dağıtılmış; istersen aralarında paylaştır. Sonra <b>🎲 Mermileri at</b>.', i: () => fz };
  const E = (ch.oyun || {}).eko; if (E && E.e >= (E.eMax || 1) && !(E.sk > 0)) return { m: 'Bu turdaki eylemini kullandın; sonucu zar kaydında. İstersen yürü, sonra <b>✔ Sıramı bitir</b> de.', i: ogSayfada(() => ogQ('[data-es="siraBitti"]') || ogQ('[data-eko="bitir"]') || ogQ('#zar-panel.kucuk .zp-bas')) };
  const D = I.liste.filter(z => !z.oyuncu && z.saglik !== 'düştü'), gor = new Set(((ES.harita || {}).jetonlar || []).map(j => j.ad)), ben = ogBen(), uz = z => { const j = ben && ES.harita.jetonlar.find(q => q.ad === z.ad); return j ? Math.max(Math.abs(j.x - ben.x), Math.abs(j.y - ben.y)) : 99; };
  const h = D.filter(z => gor.has(z.ad)).sort((a, b) => uz(a) - uz(b))[0] || D[0]; if (!h) return { m: 'Düşman kalmadı.' };
  const secili = OZ.hedefler.length === 1 && D.some(z => z.ad === OZ.hedefler[0]) ? OZ.hedefler[0] : '';
  if (!secili) { const yanlis = OZ.hedefler.find(a => a !== h.ad); if (yanlis) return { m: `Hedefin <b>${esc(yanlis)}</b> olarak kalmış. Bırakmak için ona yeniden tıkla.`, i: () => ogHedefEl(yanlis) }; return { m: `Sıra sende! Önce hedefini seç: <b>${esc(h.ad)}</b> adına ya da haritadaki jetonuna <b>tıkla</b>.`, i: () => ogHedefEl(h.ad) }; }
  const iki = (OG_ADIM[OG.adim] || {}).sav === 2, tur = +I.tur || 1, dugme = q => ogSayfada(() => ogBar(q) || ogQ('#sayfa ' + q)), hJ = ES.harita && ES.harita.jetonlar.find(q => q.ad === secili), bk = ogBaykus();
  /* ikinci savaşın ilk turu: yanına yürüyüp hançerle vurmak */
  if (iki && tur === 1 && hJ && ben) {
    const u = Math.max(Math.abs(hJ.x - ben.x), Math.abs(hJ.y - ben.y)), yer = u > 1 && ogYanKare(hJ, ben), y = yer ? Math.max(Math.abs(yer[0] - ben.x), Math.abs(yer[1] - ben.y)) : 0;
    if (u <= 1) return { m: `Yanındasın! Bu kez <b>yakın dövüş</b>: <b>⚔ Hançer</b> düğmesine bas. İsabet ederse ardından hasar zarını atarsın.`, i: dugme('[data-r-ad="Hançer"]') };
    if (yer && y * 5 + (+(E || {}).ft || 0) <= 30) return { m: `Yakın dövüş için yanına gitmelisin: jetonunu <b>işaretli kareye sürükle</b> (${y * 5} ft; bir turda 30 ft yürürsün).`, i: ogHarita(() => ogJeton(ch.ad)), k: () => yer };
  }
  /* ilk savaşın ikinci turu: baykuş dikkat dağıtır, avantajla arbalet */
  if (!iki && tur === 2) {
    if (bk && hJ) { if (!OG.bk0) { OG.bk0 = bk.x + ',' + bk.y; OG.bkAn = Date.now(); } const yer = ogYanKare(hJ, bk); if (yer && OG.bk0 === bk.x + ',' + bk.y && Date.now() - OG.bkAn < 40000 && Math.max(Math.abs(hJ.x - bk.x), Math.abs(hJ.y - bk.y)) > 1) return { m: `Baykuşun da oynasın: onu <b>${esc(secili)}</b> yanındaki <b>işaretli kareye sürükle</b>. Saldıramaz ama <b>Yardım</b> edip düşmanın dikkatini dağıtır.`, i: ogHarita(() => ogJeton(bk.ad)), k: () => yer }; }
    if (OZ.mod !== 'avantaj') return { m: 'Baykuş düşmanın yüzüne kanat çırpıyor: sıradaki saldırın <b>avantajlı</b>. Zar panelinden <b>Avantaj</b> seç.', i: ogZar('[data-oz-mod="avantaj"]') };
    return { m: 'Şimdi silahınla vur: <b>🏹 Hafif arbalet</b>. Silahlar büyü yuvası harcamaz.', i: dugme('[data-r-ad="Hafif arbalet"]') };
  }
  if (tur === (iki ? 3 : 4)) return { m: 'Sıkıştıysan saldırmak zorunda değilsin. <b>🛡 Kaçın</b> de: sıran gelene kadar sana yapılan saldırılar dezavantajlı olur. <b>Geri çekil</b>, <b>Yardım</b> ve <b>Saklan</b> da yanında.', i: ogSayfada(() => ogBar('[data-sv-eylem="kacin"]') || ogQ('[data-sv-eylem="kacin"]') || ogQ('#zar-panel.kucuk .zp-bas')) };
  const isin = iki && tur === 2 && ozYuvalar(ch, hesapla(ch), 2).some(z => z.kul < z.max) && (ogQ('[data-buyu-yap="Scorching Ray"]') || document.querySelector('#modal [data-oz-buyu="Scorching Ray"]'));
  const fuze = !isin && tur % 2 === 1 && tur > 1 && ogYuva(), ad = isin ? 'Scorching Ray' : fuze ? 'Magic Missile' : 'Fire Bolt', mo = !document.getElementById('modal').hidden && document.querySelector(`#modal [data-oz-buyu="${ad}"]`);
  if (mo && mo.offsetWidth) return { m: isin ? 'Bu büyü <b>2. seviye yuva</b> ister. Seç; üç ışın ayrı ayrı atılır.' : 'Hangi yuvayla? <b>1. seviye</b> yeter; büyük yuva daha çok mermi atar.', i: () => mo };
  return { m: isin ? `Hedefin <b>${esc(secili)}</b>. Daha güçlü bir büyü: <b>✨ Scorching Ray</b> üç ateş ışını atar, her birinin zarı ayrıdır.` : fuze ? `Hedefin <b>${esc(secili)}</b>. Bu kez <b>✨ Magic Missile</b> dene: ıskalamaz ama bir <b>büyü yuvası</b> harcar.` : `Hedefin <b>${esc(secili)}</b>. <b>🪄 Fire Bolt</b> düğmesine bas: d20 atılır, ZS ile DM karşılaştırır. Bu bir cantrip; sınırsız kullanırsın.`, i: ogSayfada(() => ogBar(`[data-buyu-yap="${ad}"]`) || ogQ(`#sayfa [data-buyu-yap="${ad}"]`)) };
}
/* hedefin yanındaki, boş ve bana en yakın kare */
function ogYanKare(h, ben) { const J = new Set(ES.harita.jetonlar.filter(j => !j.yoldas || j !== ben).map(j => j.x + ',' + j.y)); let e = null; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = h.x + a, y = h.y + b; if (J.has(x + ',' + y)) continue; const u = Math.hypot(x - ben.x, y - ben.y); if (!e || u < e.u) e = { u, p: [x, y] }; } return e && e.p; }
const ogYuva = () => { const y = ozYuvalar(ch, hesapla(ch), 1); return y.some(z => z.kul < z.max); };
const ogHedefEl = ad => { const a = CSS.escape(ad); return ogHaritaAcik() ? ogJeton(ad) : ogQ(`#sv-sira [data-ad="${a}"]`) || ogQ(`#es-ini-yan [data-ad="${a}"]`) || ogQ(`.oz-hedefler [data-ad="${a}"]`) || ogQ('[data-es="harita"]'); };

/* ---------- ilerleme */
function ogAdimBasla() { OG.tik = new Set(); OG.savasGoruldu = false; OG.elGoruldu = false; const A = OG_ADIM[OG.adim]; try { if (A && A.bas) A.bas(); } catch (e) { console.error(e); } }
function ogIlerle(gec) {
  const A = OG_ADIM[OG.adim]; if (!A) return; try { if (gec && A.g) A.g(); if (A.bit) A.bit(); } catch (e) { console.error(e); }
  document.getElementById('modal').hidden = true; if (gec) { const p = document.getElementById('es-panel'); if (p) p.hidden = true; if (ES.elAcik) esEldenKapat(); TP.kartlar.forEach(k => { k.kapali = true; }); tpCiz(); }
  if (HR.oyKok) { HR.oyKok._mod = ''; HR.oyKok._alt = ''; hxPanelKapat(HR.oyKok); hxCiz(HR.oyKok); }
  OG.adim++; ogAdimBasla(); ogCiz();
}
const ogGor = () => { if (ES.ini) OG.savasGoruldu = true; if (ES.elAcik) OG.elGoruldu = true; if (ogIksir()) OG.iksirGeldi = true; };
function ogTik() {
  if (!OG.acik) return; if (OG.adim < 0) { ogCiz(); return; } if (!kayitKapali || ch.esId !== OG.kim) { ogBitir(); return; }
  ogGor(); const A = OG_ADIM[OG.adim]; try { if (A && A.t && A.t()) { ogIlerle(); return; } if (A && A.yoksa && A.i) { if (A.i() || A.c && ogHaritaAcik()) OG.yokAn = 0; else if (!OG.yokAn) OG.yokAn = Date.now(); else if (Date.now() - OG.yokAn > 5000) { OG.yokAn = 0; ogIlerle(true); return; } } } catch (e) { /* yok */ } ogCiz();
}
document.addEventListener('click', e => { if (OG.acik && e.target.closest && e.target.closest('[data-es="defter"]')) OG.tik.add('defter');
  if (!OG.acik || !e.target.closest) return; if (e.target.closest('#sayfa [data-r-tur="kontrol"]') && OZ.mod === 'avantaj') OG.tik.add('avKontrol'); if (e.target.closest('[data-oyun="hasar"]') && +(document.querySelector('#sayfa [data-hp-miktar]') || {}).value > 0) OG.tik.add('hasar'); }, true);
{ let bas = null; document.addEventListener('pointerdown', e => { bas = OG.acik && HR.oyKok && ['olc', 'kalem'].includes(HR.oyKok._mod) && e.target.closest && e.target.closest('.hr-alan') && !e.target.closest('.hx-arac, .hx-panel') ? [e.clientX, e.clientY] : null; }, true); window.addEventListener('pointerup', e => { if (bas && Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) > 30) OG.tik.add(HR.oyKok._mod === 'olc' ? 'olc' : 'ciz'); bas = null; }, true); }

/* ---------- kart ve işaret */
function ogCiz() {
  let e = document.getElementById('dn-kart'); if (!OG.acik) return; if (!e) { e = document.createElement('div'); e.id = 'dn-kart'; e.className = 'og'; e.setAttribute('role', 'status'); document.body.appendChild(e); }
  if (OG.adim < 0) { const h = '<div class="dn-ust"><b>🎭 Öğretici</b></div><div class="dn-ic"><h4>Masa kuruluyor…</h4><p>Harita, zarlar ve canavarlar hazırlanıyor.</p></div><div class="dn-alt"><button type="button" class="dugme kucuk" data-og="bitir">Vazgeç</button></div>'; if (e._h !== h) { e._h = h; e.innerHTML = h; } return; }
  const A = OG_ADIM[OG.adim], n = OG_ADIM.length, K = A && A.koc ? ogKoc() : null; OG.koc = K; const o0 = A ? (A.koc && ES.ini && (+ES.ini.tur || 1) > 1 ? '' : A.o) : OG_SON, o = typeof o0 === 'function' ? o0() : o0, B = A ? OG_ADIM.filter(z => z.b === A.b) : [];
  /* aranan düğme alt barda kapalı bir menüdeyse önce o menü söylenir */
  const acB = A && !A.dev ? ogNereye(K || A) : null, mAc = acB && acB.matches('[data-sv-ac]') ? `Önce alt çubukta <b>${esc(acB.querySelector('.sv-ad').textContent)}</b> menüsünü aç. ` : '';
  const h = `<div class="dn-ust"><b>🎭 ${A ? A.b : 'Son'}</b>${o ? '<button type="button" class="dugme kucuk dn-ac" title="Hikâyeyi oku">📖 Hikâye</button>' : ''}<small>${A ? `${B.indexOf(A) + 1} / ${B.length}` : ''}</small></div><i class="dn-cubuk"><b style="width:${OG.adim / n * 100}%"></b></i>
    <div class="dn-ic"><h4>${A ? A.a : 'Macera bitti, artık hazırsın'}${A && A.koc && ES.ini ? ` · Tur ${+ES.ini.tur || 1}` : ''}</h4>${o ? `<blockquote class="dn-oku"><small>🛡 DM anlatıyor</small>${o}</blockquote>` : ''}<p>${A && !A.dev ? '<b class="dn-is">Şimdi:</b> ' : ''}${mAc}${A ? (K ? K.m : A.m) : 'Gerçek oyunda da her şey böyle: DM sana bir <b>davet bağlantısı</b> gönderir, tıklayınca bu sayfa açılır. Kâğıdını <b>📁 Dosya</b> menüsünden PDF olarak indirir ya da dosyaya kaydedersin. Şimdi kendi kahramanını yap ya da var olana dön.'}</p></div>
    <div class="dn-alt">${A ? `${A.dev ? '' : `<button type="button" class="dugme kucuk" data-og="atla">${A.koc ? 'Savaşı geç' : 'Adımı geç'}</button>`}<button type="button" class="dugme kucuk" data-og="bitir">Bitir</button>${A.dev ? `<button type="button" class="dugme kucuk ana" data-og="ileri">${A.dev}</button>` : ''}` : '<button type="button" class="dugme kucuk" data-og="bitir">Sayfama dön</button><button type="button" class="dugme kucuk ana" data-og="yeni">✚ Karakterimi yap</button>'}</div>`;
  if (e._h !== h) { e._h = h; e.innerHTML = h; } ogIsaret(A, K);
}
/* işaretlenecek düğme; açık kalan bir pencere onu örtüyorsa pencerenin × düğmesi */
function ogNereye(kaynak) {
  let b = null; try { b = kaynak && kaynak.i ? kaynak.i() : null; } catch (er) { /* yok */ }
  if (kaynak && !kaynak.dev && !(OG.adim >= 0 && OG_ADIM[OG.adim].serbest)) for (const [p, x] of [['#modal', '.modal-kapat'], ['#es-elden', '[data-el-kapat]'], ['#es-panel', '.es-kapat']]) { const q = ogQ(p), k = q && !(b && q.contains(b)) && ogQ(p + ' ' + x); if (k) return k; }
  return b;
}
function ogIsaret(A, K) {
  let r = document.getElementById('dn-isaret'); const kaynak = A ? K || A : null, P0 = HR.oyKok, s = ogHaritaAcik() && P0 && P0.isConnected && P0.querySelector('.hr-sahne'); const b = ogNereye(kaynak);
  if (!b) { if (r) r.hidden = true; } else {
    const key = OG.adim + b.outerHTML.slice(0, 70); if (OG.gor !== key) { OG.gor = key; const q = b.getBoundingClientRect(); if (q.top < 50 || q.bottom > innerHeight - 10 || q.left < 0 || q.right > innerWidth) b.scrollIntoView({ block: 'center', inline: 'center' }); }
    if (!r) { r = document.createElement('div'); r.id = 'dn-isaret'; document.body.appendChild(r); } r.hidden = false; r.style.width = '100px'; const o = r.getBoundingClientRect().width / 100 || 1, q = b.getBoundingClientRect();
    Object.assign(r.style, { left: (q.left - 4) / o + 'px', top: (q.top - 4) / o + 'px', width: (q.width + 8) / o + 'px', height: (q.height + 8) / o + 'px' });
  }
  let g = document.querySelector('.dn-kilavuz'); const jet = b && b.classList.contains('hr-jeton'), c = s && !b && kaynak && kaynak.c, k = s && kaynak && kaynak.k && (!b || jet) ? kaynak.k() : null;
  if (!c && !k) { if (g) g.remove(); } else {
    if (!g || g.parentNode !== s) { if (g) g.remove(); s.insertAdjacentHTML('beforeend', '<svg class="dn-kilavuz" xmlns="http://www.w3.org/2000/svg"></svg>'); g = s.lastElementChild; }
    const d = ES.harita || {}, P = Math.max(10, +d.hucre || 50), X = v => (+d.ox || 0) + v * P, Y = v => (+d.oy || 0) + v * P, h = c ? `<line x1="${X(c[0])}" y1="${Y(c[1])}" x2="${X(c[2])}" y2="${Y(c[3])}"/><circle cx="${X(c[0])}" cy="${Y(c[1])}" r="${P / 5}"/><circle cx="${X(c[2])}" cy="${Y(c[3])}" r="${P / 5}"/>` : `<rect x="${X(k[0]) + 2}" y="${Y(k[1]) + 2}" width="${P - 4}" height="${P - 4}" rx="6"/>`;
    if (g._h !== h) { g._h = h; g.innerHTML = h; }
  }
  kartYerlestir(document.getElementById('dn-kart'), [b ? r : null, ...(g && g.isConnected ? g.children : [])], OG.adim + '|' + (b ? OG.gor : 'harita'));
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-og]'); if (!b) return; const is = b.dataset.og;
  if (is === 'basla') { sadeYaz('dnd_hosgeldin', '1'); ogBasla(); } else if (is === 'atla') ogIlerle(true); else if (is === 'ileri') ogIlerle(); else if (is === 'bitir') ogBitir(); else if (is === 'yeni') { ogBitir(); hizliAc(); }
});

/* ---------- giriş yerleri: karşılama, oturuma katılma penceresi */
{ const _k = sadeKarsila; sadeKarsila = function () { const r = _k.apply(this, arguments); if (ogVar() && !SADE.oda) { const s = document.querySelector('#modal .sd-secimler [data-sd="form"]'); if (s) s.insertAdjacentHTML('beforebegin', '<button type="button" class="sd-sec" data-og="basla"><span aria-hidden="true">🎭</span><b>Önce nasıl oynandığını göreyim</b><small>20 dakikalık bir macera; DM\'i site oynatır, hazır kahramanla oynarsın.</small></button>'); } return r; }; }
{ const _p = esPanelHTML; esPanelHTML = function () { const h = _p.apply(this, arguments); return ogVar() && !ES.dmMi && ES.durum !== 'acik' && !OG.acik ? h + '<p class="es-not og-satir">Daha önce oynamadın mı? <button type="button" class="dugme kucuk" data-og="basla">🎭 Öğretici</button></p>' : h; }; }
window.addEventListener('DOMContentLoaded', () => { const y = document.querySelector('#araclar [data-eylem="onizle"]'); if (y && ogVar()) y.closest('.ag').insertAdjacentHTML('beforeend', '<button type="button" class="dugme" data-og="basla" title="Kısa bir macerayla oyuncu ekranını öğren; DM\'i site oynatır">🎭 Öğretici</button>'); });
