/* Oyuncu macerasının DM tarafı. index.html bu paneli görünmez bir çerçevede (#oyuncu-macera) açar; kurallar, zarlar, sis ve hasar gerçek panel koduyla işler,
   DM'in yapacağı işleri bu betik yapar. Çerçevede kayıt bellekte tutulur (dm.html başı), kullanıcının kendi DM verisine dokunulmaz.
   Normal açılışta hiçbir şey yapmaz. */
'use strict';
if (window.OYUNCU_MACERA) {
  const OD = { sav: false, an: '', t: 0, kapi: false };
  const hedef = /^https?:$/.test(location.protocol) ? location.origin : '*';
  const yolla = v => window.parent.postMessage(Object.assign({ og: 1 }, v), hedef);
  const conn = { open: true, peer: 'oyuncu', send: m => yolla({ t: 'm', m }), close() { /* yok */ } };
  window.alert = () => {}; window.confirm = () => true; window.prompt = () => null; ZG.ayar.kapali = true; OS.ayar.acik = false;
  const oyuncu = () => dm.karakterler[1], borka = () => dm.karakterler[0];
  const bildir = metin => esGonder(conn, { t: 'bildirim', metin });
  const yenile = () => { dmKaydet(); ciz(); if (HR.dmKok) hrDmYenile(); ES.cizBekle = true; };
  const yuru = async (ad, L) => { for (const q of L) { hrDm().konum[ad] = q; hrDmYenile(); await new Promise(r => setTimeout(r, 220)); } dmKaydet(); };
  const defter = [];
  /* oyuncu ilk oynasın: listenin başına alınır */
  function siraKur() {
    const L = dm.ini.liste, i = L.findIndex(x => x.kid === oyuncu().id); if (i < 0) return; const x = L.splice(i, 1)[0]; x.deger = Math.max(+x.deger || 0, ...L.map(z => (+z.deger || 0) + 1)); L.unshift(x);
    dm.ini.sira = 0; dm.ini.tur = 1; OD.sav = true; OD.an = ''; DN.vurdu = ''; yenile();
  }
  function kur(kural) {
    dm.kural = kural === '2024' ? '2024' : '2014'; dmKuralUygula(); dnBasla(); if (!dm.deneme) { yolla({ t: 'hata' }); return; }
    while (DN_ADIM[dm.deneme.adim] && (!DN_ADIM[dm.deneme.adim].b.includes('bölüm'))) dnIlerle(true);
    dm.deneme.adim = DN_ADIM.length; dm.deneme.oto = false; dm.esZarGoster = true;
    const c = oyuncu().ch; c.esId = 'og-oyuncu'; c.oyuncu = ''; hrDm().isaretler = [];
    ES.peer = { destroyed: false, destroy() { /* yok */ } }; ES.durum = 'acik'; ES.kod = dm.esOda = 'MACERA'; ES.baglantilar.set('oyuncu', { conn, esId: null }); esZamanlayici(); yenile();
    yolla({ t: 'hazir', ch: JSON.parse(JSON.stringify(c)), borka: borka().ch.ad });
  }
  const KOM = {
    hava() { hrDm().hava = 'yagmur'; yenile(); },
    zar(v) { const k = oyuncu(), I = { ne: v.ne, kz: v.kz, goster: true, mod: 'normal', not: v.not, id: 'zi' + Date.now().toString(36), kisi: [{ kid: k.id, esId: k.ch.esId, ad: k.ch.ad, sonuc: null }] }; ZI.istek = [I]; ziYolla(I, I.kisi[0]); },
    async yaklas() { await yuru(borka().ch.ad, [[6, 7], [7, 7], [8, 7], [9, 7], [10, 7]]); },
    async kapi() { const d = dnKapi(); if (d) { d.a = true; dvDegisti(hrDm()); } yenile(); await yuru(borka().ch.ad, [[11, 7], [12, 7]]); },
    savas1() { const g = bkListe().slice(0, 3); g.forEach(x => { x.hp = x.maxhp = 11; }); grupIni(); bkSok(g.map(x => x.ad)); siraKur(); },
    savasBit() { dnToparla(); dnSavasKapat(); OD.sav = false; yenile(); },
    iksir() { const c = oyuncu().ch; c.ekipman = (c.ekipman ? c.ekipman + '\n' : '') + 'İyileşme iksiri'; const h = mevcutHP(oyuncu(), hesaplaK(oyuncu())), en = hesaplaK(oyuncu()).hp; if (h > en - 4) hpDegistir(oyuncu(), h - (en - 4), 'hasar'); kayitEkle({ kim: borka().ch.ad, ne: `🎁 ${c.ad} adlı kahramana İyileşme iksiri verdi`, detay: '', toplam: '🎁', oyuncu: true }); yenile(); bildir('🎁 İyileşme iksiri ekipmanına eklendi'); },
    muhur() {
      esGonder(conn, { t: 'elden', id: 'og-muhur', baslik: 'Kartallı mühür', metin: 'Avuç içi kadar, kararmış gümüşten bir mühür. Üzerinde kanatlarını açmış bir kartal, altında yarısı silinmiş bir yazı var: “…geçidin bekçisi”.\n\nKöyde böyle bir arma gören olmamış.' });
      defter.push({ tur: 'gorev', ad: 'Değirmenci Rüstem', acik: 'Üç gündür kayıp. Son görüldüğü yer tepedeki eski karakol.', durum: 'aktif', g: '' }, { tur: 'npc', ad: 'Hancı Nazlı', acik: 'Karakoldaki ışığı ilk o gördü. Bulana bir kese altın ve en iyi fıçısı.', durum: '', g: '' }); esGonder(conn, { t: 'defter', liste: defter });
    },
    async arka() { await yuru(borka().ch.ad, [[14, 6], [16, 5], [17, 5]]); },
    in() {
      const n = dnIgn(true).find(z => z.git), S = shListe().find(s => s.id === 'dn-s2'); if (dm.sahneAktif === 'dn-s2') return; if (!n) return;
      katTasi(hrDmJetonlar().filter(j => j.oyuncu).map(hsKimlik), [], 'dn-s1', n.git); shGec(S); const H = hrDm(); H.jetonIsik = Object.assign({}, H.jetonIsik, { [borka().ch.ad]: 'mesale' }); HS.gorA = ''; yenile();
    },
    savas2() { dm.ini = { liste: [], sira: 0, tur: 1, sureler: [] }; const y = yaratikBul('İskelet'); dm.ini.liste.push({ ad: 'İskelet', deger: 10, bonus: yIni(y), hp: 26, maxhp: 26, zs: y.zs, not: '', yad: 'İskelet', durumlar: [] }); dnKonum('İskelet', 18, 10); dnKonum(borka().ch.ad, 16, 9); grupIni(); siraKur(); },
    yanit() { setTimeout(() => esGonder(conn, { t: 'ozel', m: 'Yüzüğü kimse görmeden cebine attın. İçinde aynı kartal kazılı… ve parmağında hafifçe ısınıyor.', z: ozmSaat() }), 1500); },
    rustem() { const d = (hrDm().duvarlar || []).find(d => d.id === 'dn-hucre'); if (d) { d.a = true; dvDegisti(hrDm()); } npcJetonKoy('Rüstem'); const n = (hrDm().npcJeton || [])[0]; if (n) dnKonum(n.ad, 7, 10); yenile(); }
  };
  /* sırası gelen Borka ya da yaratık kendisi oynar; oyuncu düşerse Borka iksir içirir (macera yarıda kalmaz) */
  setInterval(() => {
    if (!OD.sav || !dm.deneme) return; const I = dm.ini, x = I.liste[I.sira]; if (!x) return;
    [oyuncu(), borka()].forEach((k, i) => { if (k && mevcutHP(k, hesaplaK(k)) <= 0) { hpDegistir(k, 8, 'iyiles'); bildir(i ? `💖 ${k.ch.ad} yere düştü; sen yetişip iksir içirdin (8 CP).` : '💖 Gözlerin karardı… Borka dudaklarına bir iksir dayadı: 8 CP ile kendine geldin.'); yenile(); } });
    if (!dnGob().length) { OD.sav = false; setTimeout(() => { dnSavasKapat(); yenile(); }, 1600); return; }
    if (DN.mesgul || x.kid === oyuncu().id) { OD.an = ''; return; }
    if (OD.an !== dnSira() + DN.vurdu) { OD.an = dnSira() + DN.vurdu; OD.t = Date.now(); return; }
    const g = Date.now() - OD.t;
    if (DN.vurdu !== dnSira() && dnCan(x) > 0) { if (g > 900) dnOyna(); return; }
    /* saldırı oyuncuya geldiyse tepki kartına bakması beklenir */
    const kart = Object.values(TP.bekleyen).some(p => p.tur === 'saldiri' && p.isabet && Date.now() - (p.zaman || 0) < 45000);
    if (g > (dnCan(x) <= 0 ? 300 : 1500) && !kart) { iniIlerle(); yenile(); }
  }, 250);
  window.addEventListener('message', e => {
    if (e.source !== window.parent || !e.data || e.data.og !== 1) return; const v = e.data;
    try { if (v.t === 'kur') kur(v.kural); else if (v.t === 'm' && dm.deneme) esDmMesaj(conn, v.m); else if (v.t === 'kom' && dm.deneme && KOM[v.ad]) KOM[v.ad](v); } catch (er) { console.error(er); }
  });
  window.addEventListener('load', () => setTimeout(() => yolla({ t: 'acildi' }), 60));
}
