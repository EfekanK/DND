/* DM paneli turu: gerçek düğmeleri sırayla ışıklandırır, ne işe yaradığını ve nereden yapıldığını anlatır.
   Yalnızca sekme ve pencere açar; oyun verisine dokunmaz. Kaldığı adım dm.turAdim'da durur. */
'use strict';

/* adım: b başlık · m metin · h hedef seçicileri (virgüllü: hepsi birden; dizi: ilk bulunan) · s sekme · p üst pencere · g haritanın solundaki araç grubu · k karşılaşma sekmesi · d açılacak <details> */
const TUR_BOLUM = [
  ['🚀', 'Başlangıç', [
    { b: 'Panelin beş sekmesi', m: '<b>Grup</b> oyuncuların durumu, <b>Savaş Masası</b> harita ve savaş, <b>Yaratıklar</b> canavar kitabı, <b>Araçlar</b> ganimet ve NPC üretici, <b>Kampanya</b> not defterinizdir. Oyunun çoğu Savaş Masası\'nda geçer.', h: '#sekmeler > .sekme' },
    { b: 'Hangi kurallarla oynuyorsunuz?', m: 'Kampanyaya başlamadan <b>2014</b> ya da <b>5.5 (2024)</b> seçin. Yaratıklar, durumlar ve tur kuralları buna göre değişir; öbür sürümle yapılmış karakterlerde uyarı çıkar.', h: '[data-dm-kural]' },
    { b: 'Oyuncuları çağırın', m: 'Bu düğmeye basın, <b>Oturumu başlat</b> deyin ve çıkan bağlantıyı oyunculara gönderin. Hesap gerekmez. Katılan oyuncunun kartı Grup sekmesine kendiliğinden gelir, haritayı kendi ekranında görür.', h: '.es-dugme' },
    { b: 'Zar ve zar kaydı', m: 'Zarlarınızı <b>🎲 Zar at</b> ile atın. Üstünden avantaj ya da dezavantaj seçilir; <b>Gizli atış</b> açıkken sonucu yalnızca siz görürsünüz. Oyuncuların attıkları da bu listeye düşer.', h: '#zar-kaydi' }
  ]],
  ['👥', 'Grubu yönetmek', [
    { b: 'Oyuncu eklemek', m: 'Çevrimiçi oynarken bir şey yapmanız gerekmez. İnternetsiz oynuyorsanız oyuncunun verdiği dosyayı ya da bu tarayıcıda kayıtlı bir karakteri buradan ekleyin.', s: 'grup', h: '[data-eylem="ice"], [data-eylem="ktListe"]' },
    { b: 'Oyuncu kartı', m: 'Her oyuncunun bir kartı olur. Miktarı yazıp <b>Hasar</b> ya da <b>İyileş</b> deyin. <b>＋ Durum</b> ile Zehirlenmiş, Yerde gibi durumları verin. Büyü yuvaları, ilham ve yalnızca sizin gördüğünüz not da karttadır.', s: 'grup', h: ['.dm-kart', '.sd-basla'], bos: 'Henüz oyuncu yok; ilk oyuncu gelince kartı burada açılır.' },
    { b: 'Herkese birden', m: 'Bütün grup için tek seferde beceri ya da kurtarma zarı atın, zarı oyuncunun kendisinden isteyin veya kısa / uzun dinlenme verin.', s: 'grup', h: ['.dm-arac', '.sd-basla'], bos: 'Bu düğmeler ilk oyuncu gelince görünür.' }
  ]],
  ['🗺', 'Haritayı hazırlamak', [
    { b: 'Harita koymak', m: '<b>🖼 Harita resmi yükle</b> ile kendi resminizi koyun ya da <b>🏰 Rastgele zindan</b> ile hazır bir zindan ürettirin; duvarları ve kapıları da gelir.', s: 'masa', p: 'harita', h: '.masa-pop-harita' },
    { b: 'Kareleri oturtmak', m: 'Resmin kendi kareleri varsa <b>📐 Izgarayı oturt</b> deyip resimdeki kareleri işaretleyin; jetonlar tam karelere oturur. Kareler zaten uyuyorsa bu adımı geçin.', s: 'masa', p: 'harita', d: '[data-izo]', h: '[data-izo]' },
    { b: 'Oyunculara göstermek', m: 'Bu kutu işaretliyken oyuncular haritayı görür. Hazırlık yaparken kapatın, hazır olunca açın.', s: 'masa', p: 'harita', h: '[data-hr-ayar="paylas"]', ust: 'label' },
    { b: 'Sahneler', m: 'Her sekme ayrı bir haritadır: köy, orman, zindan… <b>＋ Yeni sahne</b> şu ankini kaydedip boş bir sahne açar, sekmeye basınca o sahneye geçilir. <b>⚙</b> ile oyuncular eski haritadayken yeni sahneyi arkada hazırlayabilirsiniz.', s: 'masa', h: '.sh-sekmeler' },
    { b: 'Sis, duvar ve kapı', m: '<b>🌫 Savaş sisi</b> açıkken oyuncular yalnızca karakterlerinin gördüğü yeri görür. <b>🧱 Duvar ve kapı</b> ile çizdiğiniz duvarlar görüşü keser; kapıya tıklayınca açılıp kapanır.', s: 'masa', g: 'gor', h: ['.hx-alt', '[data-hxg="gor"]'] },
    { b: 'Eşya, not ve merdiven', m: 'Haritaya sandık, çadır gibi eşyalar, üstüne bilgi yazabileceğiniz <b>📌 not iğnesi</b> ve başka sahneye götüren <b>🪜 merdiven</b> koyun.', s: 'masa', g: 'koy', h: ['.hx-alt', '[data-hxg="koy"]'] },
    { b: 'Taşımak, çizmek, ölçmek', m: '<b>✋ Taşı</b> açıkken jetonları sürükleyin; boş yerden tutunca harita kayar. <b>✏ Çiz</b> kalemdir. <b>📏 Ölç</b> ile uzaklığa, küre ve koni gibi alanlara bakarsınız.', s: 'masa', h: '.hx-arac [data-mod=""], [data-hxg="ciz"], [data-hxg="olc"]' }
  ]],
  ['⚔', 'Savaşı oynatmak', [
    { b: 'Yaratıkları seçmek', m: '<b>1 · Hazırla</b> sekmesinde yaratığı arayıp tıklayın, sayısını <b>− / +</b> ile ayarlayın. Altta gruba ne kadar zor geleceği yazar. Uğraşmak istemezseniz <b>🎲 Benim için seç</b>. Hazır olunca <b>⚔ Savaşa sok</b>: jetonlar haritaya, adlar sıra listesine gelir.', s: 'masa', p: 'hazir', k: 'hazirla', h: '.masa-pop-hazir' },
    { b: 'Sıra listesi', m: '<b>⚔ Oyuncu inisiyatifi</b> oyuncuları da sıraya sokar. Bir ada basınca o kişi hedef seçilir; haritadaki jetonuna basmak da aynı işi görür.', s: 'masa', h: '.masa-sol .masa-kutu' },
    { b: 'Turu ilerletmek', m: 'Sırası gelenin işi bitince <b>Sıradaki ▶</b> deyin. Oyuncular kendi ekranında sıranın onlara geldiğini görür. Yanlış bastıysanız <b>◀</b> geri götürür.', s: 'masa', h: '.masa-ust [data-eylem]' },
    { b: 'Yaratıkla saldırmak', m: 'Sıra yaratıktayken hedefi seçip saldırı düğmesine basın; isabet ederse hasar kendiliğinden düşer. Büyü için adını yazıp <b>✨ Yap</b> deyin. Oyuncular saldırılarını kendi ekranından atar.', s: 'masa', h: ['.masa-sp', '.masa-sol', '.masa-sol .masa-kutu'], bos: 'Saldırı düğmeleri savaş başlayınca burada, sıra listesinin altında çıkar.' },
    { b: 'Jetonlar', m: 'Jetonun boyutunu ve resmini değiştirin, oyunculardan gizleyin, ışık verin, kilitleyin ya da çoğaltın. Savaşa girmeyen köylü gibi bir <b>NPC jetonu</b> da en alttan konur.', s: 'masa', p: 'jeton', h: '.masa-pop-jeton' },
    { b: 'Savaşı bitirmek', m: '<b>⚙ Savaş seçenekleri</b> içindeki <b>🏁 Savaşı bitir</b> özeti açar; TP ve ganimeti oradan dağıtırsınız. Sürpriz kontrolü ve aynı tür yaratıkları tek sırada oynatma da buradadır.', s: 'masa', d: '.masa-diger .masa-alt', h: ['.masa-diger', '.masa-sol .masa-kutu'], bos: 'Bu satır savaş sürerken listenin altında çıkar.' }
  ]],
  ['🎭', 'Oyun sırasında', [
    { b: 'Oyuncudan zar istemek', m: 'Örneğin herkesten Algı isteyin: istek oyuncunun ekranına gelir, zarı kendisi atar, sonuç size düşer.', s: 'masa', h: '.masa-cd[data-zi]' },
    { b: 'Saat, hava ve ses', m: 'Buradan zamanı ilerletin, yağmur ya da kar yağdırın, geceyi getirin. Meyhane, orman, zindan gibi <b>ortam sesleri</b> de aynı pencerededir. Yanındaki 🔊 yalnızca sizin cihazınızın sesini ayarlar.', s: 'masa', h: '[data-hx="zaman"], [data-os="ac"]' },
    { b: 'Yanlışı geri almak', m: 'Haritada yaptığınız son değişikliği geri alır: jeton taşıma, çizim, duvar, sis. Klavyede <b>Ctrl+Z</b>.', s: 'masa', h: '.masa-cd[data-ga]' }
  ]],
  ['📚', 'Hazırlık ve kayıt', [
    { b: 'Yaratık kitabı', m: 'Soldan arayıp seçin; özellikleri ve saldırıları sağda açılır, düğmelerinden zar atılır. Listede yoksa en alttaki <b>➕ Kendi yaratığını ekle</b> ile yenisini yapın.', s: 'yaratik', h: ['.y-sol', '#uygulama main'] },
    { b: 'Araçlar', m: 'Ganimet, NPC ve isim üretin; <b>📺 Oyunculara göster</b> ile mektup ya da resim açın; yolculukta rastgele karşılaşma atın. Oturum günlüğü de bu sekmededir.', s: 'araclar', h: '.dm-duzen > :first-child' },
    { b: 'Kampanya defteri', m: 'Yerleri, kişileri, görevleri ve sırları burada tutun. Paylaştığınız kayıtların oyunculara yazdığınız kısmı onlarda da görünür; DM notunuz hiç gitmez.', s: 'defter', h: '.dm-duzen > :first-child' },
    { b: 'Yedek almayı unutmayın', m: 'Her şey bu tarayıcıda saklanır. Arada bir Grup sekmesinde bu düğmeye basıp <b>💾 Tüm verileri yedekle</b> deyin: karakterler, sahneler ve notlar tek dosyaya iner.', s: 'grup', h: '[data-eylem="ktListe"]' }
  ]]
];
const TUR_ADIM = TUR_BOLUM.flatMap(([ik, ad, L], b) => L.map(a => ({ ...a, bol: b, bolAd: `${ik} ${ad}` })));
const TUR = { i: -1, acilan: null };
const turAcik = () => TUR.i >= 0;
const turGorunen = s => [...document.querySelectorAll(s)].filter(e => e.offsetWidth && e.offsetHeight);
function turHedef(a) {
  for (const s of [].concat(a.h)) { let L = turGorunen(s); if (a.ust) L = L.map(e => e.closest(a.ust) || e); if (L.length) return { L, yedek: Array.isArray(a.h) && s !== a.h[0] }; }
  return { L: [], yedek: true };
}
/* "neyi nereden": Savaş Masası → 📋 Karşılaşma */
const TUR_SEKME = { grup: '👥 Grup', masa: '⚔ Savaş Masası', yaratik: '🐉 Yaratıklar', araclar: '📜 Araçlar', defter: '📖 Kampanya' }, TUR_GRUP = { gor: '👁 Görüş', koy: '📦 Yerleştir' };
const turYol = a => [TUR_SEKME[a.s], a.p && MASA_POP[a.p].slice(0, 2).join(' '), TUR_GRUP[a.g]].filter(Boolean).join(' → ');
function turGrupKapat() { const a = document.querySelector('.hx-arac [data-mod=""]'); if (document.querySelector('.hx-alt') && a) a.click(); }
/* adımın anlattığı sekmeyi ve pencereyi açar */
function turHazirla(a, once) {
  if (TUR.acilan) { const d = document.querySelector(TUR.acilan); const k = d && d.closest('details'); if (k) k.open = false; TUR.acilan = null; }
  let yenile = false;
  if (a.s && dm.sekme !== a.s) { dm.sekme = a.s; dm.masaPop = a.p || ''; yenile = true; }
  if (a.k && dm.karsSekme !== a.k) { dm.karsSekme = a.k; yenile = true; }
  if (yenile) { dmKaydet(); ciz(); window.scrollTo(0, 0); }
  if (dm.sekme === 'masa' && (dm.masaPop || '') !== (a.p || '')) masaPopAc(a.p || '');
  if (once && once.g && once.g !== a.g) turGrupKapat();
  if (a.g && !turGorunen('.hx-alt').length) { const b = document.querySelector(`[data-hxg="${a.g}"]`); if (b) b.click(); }
  if (a.d) { const e = document.querySelector(a.d), k = e && e.closest('details'); if (k && !k.open) { k.open = true; TUR.acilan = a.d; } }
  const { L } = turHedef(a); if (L[0]) { const r = L[0].getBoundingClientRect(); if (innerWidth <= 820 || r.top < 0 || r.top > innerHeight - 60) L[0].scrollIntoView({ block: innerWidth <= 820 ? 'start' : 'nearest' }); if (innerWidth <= 820 && L[0].getBoundingClientRect().top < 40) window.scrollBy(0, -60); }
}
function turGit(i) {
  if (i >= TUR_ADIM.length) return turBitir(true);
  const once = TUR_ADIM[TUR.i]; TUR.i = Math.max(0, i); dm.turAdim = TUR.i; dmKaydet();
  turHazirla(TUR_ADIM[TUR.i], once); turCiz(); turYerles();
}
function turBasla(i) { if (dm.deneme) { alert('Öğretici açık. Tur için önce karttaki "Bitir" düğmesine basın.'); return; } masaPopAc(''); setTimeout(() => turGit(i || 0), 30); }
function turKapat() {
  const a = TUR_ADIM[TUR.i]; TUR.i = -1; ['tur-isik', 'tur-kart'].forEach(k => { const e = document.getElementById(k); if (e) e.remove(); });
  if (a) { if (a.g) turGrupKapat(); if (TUR.acilan) { const d = document.querySelector(TUR.acilan), k = d && d.closest('details'); if (k) k.open = false; TUR.acilan = null; } if (dm.masaPop) masaPopAc(''); }
}
function turBitir(son) { turKapat(); if (son) { dm.turAdim = 0; dm.masaIpucuKapali = true; dm.sekme = 'masa'; dm.masaPop = 'yardim'; dmKaydet(); ciz(); esBildirimGoster('🎉 Tur bitti. Öğretici ile bir oturumu oynayarak alıştırma yapabilirsiniz.'); } }
function turCiz() {
  let e = document.getElementById('tur-kart'); const a = TUR_ADIM[TUR.i], n = TUR_ADIM.length;
  if (!e) { const h = document.createElement('div'); h.id = 'tur-isik'; document.body.appendChild(h); e = document.createElement('section'); e.id = 'tur-kart'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'DM paneli turu'); document.body.appendChild(e); }
  const { yedek } = turHedef(a);
  e.innerHTML = `<header><small>${a.bolAd}</small><small>${TUR.i + 1} / ${n}</small><button type="button" data-tur="kapat" title="Turu kapat (Esc)" aria-label="Turu kapat">✕</button></header><i class="tur-cubuk"><b style="width:${(TUR.i + 1) / n * 100}%"></b></i>
    <h4>${a.b}</h4>${a.s ? `<p class="tur-yol">📍 ${turYol(a)}</p>` : ''}<p>${a.m}</p>${yedek && a.bos ? `<p class="tur-bos">${a.bos}</p>` : ''}
    <footer><button type="button" class="dugme kucuk" data-tur="geri"${TUR.i ? '' : ' disabled'}>← Geri</button><button type="button" class="dugme kucuk ana" data-tur="ileri">${TUR.i === n - 1 ? 'Bitir ✓' : 'İleri →'}</button></footer>`;
  const b = e.querySelector('[data-tur="ileri"]'); if (b) b.focus({ preventScroll: true });
}
/* ışık hedefin çevresine, kart yanına konur; sayfa yeniden çizilse de yerini bulur */
function turYerles() {
  const isik = document.getElementById('tur-isik'), k = document.getElementById('tur-kart'); if (!turAcik() || !isik || !k) return;
  const { L } = turHedef(TUR_ADIM[TUR.i]); const q = k.getBoundingClientRect(), o = q.width / (k.offsetWidth || 1) || 1, W = innerWidth, H = innerHeight, tel = W <= 820;
  isik.classList.toggle('yok', !L.length); let r = null;
  if (L.length) {
    const R = L.map(e => e.getBoundingClientRect()); r = { l: Math.max(4, Math.min(...R.map(x => x.left)) - 5), t: Math.max(4, Math.min(...R.map(x => x.top)) - 5), r: Math.min(W - 4, Math.max(...R.map(x => x.right)) + 5), b: Math.min(H - 4, Math.max(...R.map(x => x.bottom)) + 5) };
    Object.assign(isik.style, { left: r.l / o + 'px', top: r.t / o + 'px', width: Math.max(0, r.r - r.l) / o + 'px', height: Math.max(0, r.b - r.t) / o + 'px' });
  }
  let x = (W - q.width) / 2, y = (H - q.height) / 2;
  if (tel) y = r && (r.t + r.b) / 2 > H / 2 && r.t > q.height + 12 ? 8 : H - q.height - 8;
  else if (r) {
    const ox = Math.max(8, Math.min(W - q.width - 8, (r.l + r.r - q.width) / 2)), oy = Math.max(8, Math.min(H - q.height - 8, (r.t + r.b - q.height) / 2)), B = 12;
    if (r.b + B + q.height < H) [x, y] = [ox, r.b + B]; else if (r.r + B + q.width < W) [x, y] = [r.r + B, oy]; else if (r.l - B - q.width > 0) [x, y] = [r.l - B - q.width, oy]; else if (r.t - B - q.height > 0) [x, y] = [ox, r.t - B - q.height]; else [x, y] = [W - q.width - 16, H - q.height - 16];
  }
  k.style.left = x / o + 'px'; k.style.top = y / o + 'px';
}
setInterval(() => { if (turAcik()) turYerles(); }, 250);
addEventListener('resize', turYerles);
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('button[data-tur]'); if (!b) return; const v = b.dataset.tur;
  /* olay bitsin: "dışarı tıklayınca kapanan" menüler yeni adımın penceresini kapatmasın */
  setTimeout(() => { if (v === 'kapat') turKapat(); else if (v === 'geri') turGit(TUR.i - 1); else if (v === 'ileri') turGit(TUR.i + 1); else turBasla(+v || 0); }, 0);
});
addEventListener('keydown', e => {
  if (!turAcik() || e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName)) return;
  const f = { Escape: turKapat, ArrowRight: () => turGit(TUR.i + 1), ArrowLeft: () => turGit(TUR.i - 1) }[e.key]; if (!f) return;
  e.preventDefault(); e.stopImmediatePropagation(); f();
}, true);

/* ❓ Yardım penceresi: turun bölümleri; istenen konuya doğrudan gidilir */
masaYardimHTML = function () {
  let i = 0; const kal = +dm.turAdim || 0;
  return `<p class="tur-giris">Tur, düğmeleri tek tek gösterip ne işe yaradıklarını anlatır. Hiçbir şeyi değiştirmez, istediğiniz an kapatabilirsiniz.</p>
    <p class="tur-bas"><button type="button" class="dugme ana" data-tur="${kal}">${kal ? `▶ Kaldığınız yerden sürdürün (${kal + 1} / ${TUR_ADIM.length})` : `▶ Turu başlat (${TUR_ADIM.length} adım)`}</button>${kal ? ' <button type="button" class="dugme" data-tur="0">Baştan başla</button>' : ''}</p>
    <div class="tur-konular">${TUR_BOLUM.map(([ik, ad, L]) => `<section><h4>${ik} ${ad}</h4>${L.map(a => `<button type="button" data-tur="${i++}">${a.b}</button>`).join('')}</section>`).join('')}</div>
    <p class="masa-yardim-alt"><button type="button" class="dugme kucuk" data-dn="${dm.deneme ? 'bitir' : 'basla'}">🎭 ${dm.deneme ? 'Öğreticiyi bitir' : 'Öğreticiyi başlat'}</button> <button type="button" class="dugme kucuk" data-kisayol>⌨ Kısayollar</button> <a class="dugme kucuk" href="kilavuz.html" target="_blank" rel="noopener">❓ Ayrıntılı kılavuz</a></p>`;
};
{ const _sb = sadeDmBasla; sadeDmBasla = function () { return _sb.apply(this, arguments).replace('</ol>', '</ol><p class="sd-diger">Panelde neyin nerede olduğunu görmek için: <button type="button" class="dugme kucuk ana" data-tur="0">🎓 Paneli adım adım göster</button></p>'); }; }
if (dm.sekme) ciz();
