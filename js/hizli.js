/* Yeni karakter penceresi (hızlı karakter): sınıfı seç, gerisini program doldursun (2014 ve 5.5).
   - HZ_SINIF: her sınıf için önerilen yetenek sırası, tür, geçmiş, beceri, ekipman ve seçim tercihleri
   - hizliKarakter({ kural, sinif, seviye, altsinif, tur, ad }) → oynanmaya hazır karakter
   Doldurma genel bir döngüdür: hesapla() neyin kaç tane seçileceğini söyler, tercihler uygun değilse listedeki ilk uygun seçenek alınır.
   Bu yüzden bütün tür / alt sınıf / seviye birleşimlerinde çalışır (eksikSecimler boş kalmalı). */
'use strict';

/* y: yetenek önceliği · t14/t24: tür · g14/g24: geçmiş · a14/a24: geçmişin +2 / +1'i (5.5) · alt: önerilen alt sınıf · bs14: 2014 ekipman seçimleri { grup: seçenek }, sil: silah seçimleri */
const HZ_SINIF = {
  barbarian: { ikon: '🪓', oz: 'Öfkelenir, en önde dövüşür, çok dayanır', kolay: 1, y: 'STR CON DEX WIS CHA INT', t14: 'halforc/standard', t24: 'y_orc/standard', g14: 'outlander', g24: 'y_farmer', a24: 'STR CON', alt14: 'berserker', alt24: 'berserker', bec: 'perception intimidation survival animal' },
  bard: { ikon: '🎵', oz: 'Müzikle büyü yapar, ekibi güçlendirir', y: 'CHA DEX CON WIS INT STR', t14: 'halfelf/standard', t24: 'y_human/standard', g14: 'entertainer', g24: 'y_entertainer', a24: 'CHA DEX', alt14: 'lore', alt24: 'lore', bec: 'persuasion deception perception insight stealth investigation', bs: { 1: 1 } },
  cleric: { ikon: '✨', oz: 'İyileştirir, korur, kutsal ışıkla vurur', y: 'WIS CON STR CHA DEX INT', t14: 'dwarf/hill', t24: 'y_dwarf/standard', g14: 'acolyte', g24: 'y_acolyte', a24: 'WIS CHA', alt14: 'life', alt24: 'life', bec: 'medicine persuasion history insight' },
  druid: { ikon: '🌿', oz: 'Doğa büyüleri yapar, hayvana dönüşür', y: 'WIS CON DEX INT CHA STR', t14: 'elf/wood', t24: 'y_elf/wood', g14: 'hermit', g24: 'y_hermit', a24: 'WIS CON', alt14: 'moon', alt24: 'moon', bec: 'nature perception insight survival animal' },
  fighter: { ikon: '⚔️', oz: 'Her silahı kullanır, sade ve güçlü', kolay: 1, y: 'STR CON DEX WIS CHA INT', t14: 'human/standard', t24: 'y_human/standard', g14: 'soldier', g24: 'y_soldier', a24: 'STR CON', alt14: 'champion', alt24: 'champion', bec: 'perception survival insight acrobatics', sil: { '1.0.0': 'Longsword' }, stil14: 'dueling', stil24: 'gwf' },
  monk: { ikon: '👊', oz: 'Yumrukla dövüşür, çok hızlıdır', y: 'DEX WIS CON STR INT CHA', t14: 'elf/wood', t24: 'y_human/standard', g14: 'hermit', g24: 'y_sailor', a24: 'DEX WIS', alt14: 'openhand', alt24: 'openhand', bec: 'stealth acrobatics insight athletics' },
  paladin: { ikon: '🛡️', oz: 'Zırhlı kutsal savaşçı, darbeleri ağırdır', y: 'STR CHA CON WIS DEX INT', t14: 'dragonborn/standard', t24: 'y_dragonborn/standard', g14: 'noble', g24: 'y_noble', a24: 'STR CHA', alt14: 'devotion', alt24: 'devotion', bec: 'athletics intimidation insight religion', sil: { '0.0.0': 'Longsword' }, stil14: 'dueling', stil24: 'dueling', ejder: 'Gold' },
  ranger: { ikon: '🏹', oz: 'Okçu ve iz sürücü, biraz doğa büyüsü', y: 'DEX WIS CON STR INT CHA', t14: 'elf/wood', t24: 'y_elf/wood', g14: 'outlander', g24: 'y_guide', a24: 'DEX WIS', alt14: 'hunter', alt24: 'hunter', bec: 'perception stealth survival nature insight investigation', stil14: 'archery', stil24: 'archery', ust: 'Longbow Shortsword' },
  rogue: { ikon: '🗡️', oz: 'Gizlenir, kilit açar, arkadan vurur', kolay: 1, y: 'DEX CON WIS INT CHA STR', t14: 'halfling/lightfoot', t24: 'y_halfling/standard', g14: 'criminal', g24: 'y_criminal', a24: 'DEX CON', alt14: 'thief', alt24: 'thief', bec: 'perception acrobatics investigation persuasion insight stealth sleight', uz: 'stealth perception sleight acrobatics investigation', ust: 'Shortsword Shortbow' },
  sorcerer: { ikon: '🔥', oz: 'Doğuştan büyücü, güçlü saldırı büyüleri', y: 'CHA CON DEX WIS INT STR', t14: 'tiefling/standard', t24: 'y_tiefling/infernal', g14: 'charlatan', g24: 'y_merchant', a24: 'CHA CON', alt14: 'draconic', alt24: 'draconic', bec: 'arcana insight intimidation persuasion', ejder: 'Red' },
  warlock: { ikon: '👁️', oz: 'Gizemli bir varlıkla anlaşmalı büyücü', y: 'CHA CON DEX WIS INT STR', t14: 'halfelf/standard', t24: 'y_tiefling/chthonic', g14: 'charlatan', g24: 'y_charlatan', a24: 'CHA CON', alt14: 'fiend', alt24: 'fiend', bec: 'arcana investigation intimidation history', sil: { '3.0.1': 'Quarterstaff' } },
  wizard: { ikon: '📖', oz: 'En geniş büyü kitabı, kırılgan ama çok yönlü', y: 'INT DEX CON WIS CHA STR', t14: 'elf/high', t24: 'y_elf/high', g14: 'sage', g24: 'y_sage', a24: 'INT CON', alt14: 'evocation', alt24: 'evocation', bec: 'investigation insight arcana history', uz: 'arcana investigation history' },
};
/* büyü tercihleri: liste harfi → seviye → önce alınacaklar (o sürümde olmayanlar atlanır) */
const HZ_BUYU = {
  B: ['Vicious Mockery|Minor Illusion|Mage Hand|Light', "Healing Word|Faerie Fire|Dissonant Whispers|Tasha's Hideous Laughter|Heroism|Thunderwave|Sleep", 'Invisibility|Suggestion|Shatter|Hold Person|Lesser Restoration|Heat Metal', "Hypnotic Pattern|Dispel Magic|Fear|Leomund's Tiny Hut|Major Image", 'Greater Invisibility|Dimension Door|Polymorph|Confusion', 'Mass Cure Wounds|Hold Monster|Greater Restoration|Animate Objects', "Otto's Irresistible Dance|Mass Suggestion", 'Teleport|Regenerate|Forcecage', 'Power Word Stun|Dominate Monster', 'Foresight|Power Word Kill'],
  C: ['Sacred Flame|Guidance|Light|Thaumaturgy|Toll the Dead', 'Cure Wounds|Healing Word|Bless|Guiding Bolt|Shield of Faith|Sanctuary|Command', 'Spiritual Weapon|Aid|Lesser Restoration|Hold Person|Silence|Prayer of Healing', 'Spirit Guardians|Revivify|Dispel Magic|Mass Healing Word|Beacon of Hope', 'Banishment|Death Ward|Guardian of Faith|Freedom of Movement', 'Mass Cure Wounds|Flame Strike|Greater Restoration|Raise Dead', 'Heal|Blade Barrier|Harm', 'Fire Storm|Regenerate|Resurrection', 'Holy Aura|Antimagic Field', 'Mass Heal|Gate'],
  D: ['Produce Flame|Guidance|Shillelagh|Thorn Whip|Starry Wisp', 'Entangle|Healing Word|Faerie Fire|Goodberry|Cure Wounds|Thunderwave', 'Moonbeam|Spike Growth|Pass without Trace|Heat Metal|Lesser Restoration|Flaming Sphere', 'Call Lightning|Conjure Animals|Dispel Magic|Sleet Storm|Plant Growth', 'Polymorph|Wall of Fire|Ice Storm|Conjure Woodland Beings', 'Mass Cure Wounds|Greater Restoration|Conjure Elemental|Wall of Stone', "Heal|Sunbeam|Heroes' Feast", 'Fire Storm|Regenerate|Reverse Gravity', 'Sunburst|Earthquake', 'Foresight|Shapechange'],
  P: ['', 'Bless|Divine Favor|Cure Wounds|Shield of Faith|Command|Thunderous Smite|Searing Smite|Heroism', 'Aid|Lesser Restoration|Find Steed|Magic Weapon', "Revivify|Crusader's Mantle|Dispel Magic|Aura of Vitality", 'Death Ward|Banishment|Aura of Life', 'Destructive Wave|Circle of Power|Banishing Smite'],
  R: ['', "Hunter's Mark|Cure Wounds|Goodberry|Ensnaring Strike|Hail of Thorns|Fog Cloud", 'Pass without Trace|Spike Growth|Lesser Restoration|Silence', 'Lightning Arrow|Conjure Animals|Revivify|Conjure Barrage', 'Freedom of Movement|Stoneskin|Conjure Woodland Beings', 'Swift Quiver|Conjure Volley|Tree Stride'],
  S: ['Fire Bolt|Mage Hand|Prestidigitation|Ray of Frost|Light|Minor Illusion|Shocking Grasp', 'Shield|Magic Missile|Burning Hands|Mage Armor|Chromatic Orb|Sleep|Thunderwave', 'Scorching Ray|Misty Step|Mirror Image|Web|Shatter|Hold Person|Suggestion', 'Fireball|Counterspell|Haste|Fly|Hypnotic Pattern|Lightning Bolt', 'Wall of Fire|Greater Invisibility|Polymorph|Dimension Door|Banishment', 'Cone of Cold|Hold Monster|Telekinesis|Animate Objects', 'Disintegrate|Chain Lightning|Sunbeam', 'Teleport|Delayed Blast Fireball|Finger of Death', 'Dominate Monster|Sunburst', 'Wish|Meteor Swarm'],
  K: ['Eldritch Blast|Mage Hand|Minor Illusion|Prestidigitation|Chill Touch', "Hex|Armor of Agathys|Hellish Rebuke|Charm Person|Arms of Hadar", 'Misty Step|Mirror Image|Invisibility|Hold Person|Suggestion|Darkness', 'Counterspell|Fly|Hypnotic Pattern|Fear|Hunger of Hadar|Dispel Magic', 'Dimension Door|Banishment|Blight', 'Hold Monster|Scrying|Dream', 'Circle of Death|Mass Suggestion|True Seeing|Eyebite', 'Finger of Death|Forcecage|Plane Shift', 'Dominate Monster|Power Word Stun', 'Foresight|True Polymorph'],
  W: ['Fire Bolt|Mage Hand|Prestidigitation|Light|Ray of Frost|Minor Illusion|Shocking Grasp|Message', "Shield|Magic Missile|Mage Armor|Detect Magic|Sleep|Find Familiar|Burning Hands|Thunderwave|Identify|Feather Fall|Tasha's Hideous Laughter|Disguise Self", 'Misty Step|Scorching Ray|Web|Mirror Image|Invisibility|Hold Person|Shatter|Suggestion', "Fireball|Counterspell|Fly|Haste|Dispel Magic|Hypnotic Pattern|Lightning Bolt|Leomund's Tiny Hut", 'Greater Invisibility|Polymorph|Dimension Door|Wall of Fire|Ice Storm|Banishment', "Cone of Cold|Wall of Force|Telekinesis|Hold Monster|Bigby's Hand", 'Disintegrate|Chain Lightning|Globe of Invulnerability|True Seeing', 'Teleport|Forcecage|Plane Shift|Delayed Blast Fireball', 'Maze|Sunburst|Mind Blank', 'Wish|Meteor Swarm|Time Stop|Foresight'],
};
/* sınıf içi seçimler: önce alınacaklar */
const HZ_SECIM = {
  totem: 'ayi', totemGorunum: 'kartal', totemUyum: 'ayi', yabanOfke: 'ayi', yabanYuz: 'baykus', yabanGuc: 'aslan', avciAv: 'kolos', avciSavunma: 'coklu coklu24 kacis', avciCoklu: 'yaylim', avciUstun: 'tekinsiz',
  gozdeDusman: 'olumsuz insansi iblis', gozdeArazi: 'orman dag altkaranlik', metabuyu: 'hizli ikiz guclu yukseltilmis dikkatli sessiz', pakt: 'kitap',
  cagri: 'pactTome agonizing repelling devilsight armor misty eldritchmind mask fiendish whispers ascendant master gaze oneshadows visions witchsight spear eldritchsight beguiling',
  disiplin: 'uyum dortgok atesyilani kuzeyruzgar anka zirvegongu', ilahiDuzen: 'koruyucu', kutsalVurus: 'ilahi', ilkelDuzen: 'bilge', elementOfke: 'guclu',
};
const HZ_SIRLAR = 'Fireball|Counterspell|Haste|Spirit Guardians|Revivify|Find Steed|Aura of Vitality|Misty Step|Shield|Healing Word|Fire Bolt|Eldritch Blast'.split('|');
const HZ_MANEVRA = 'precision trip riposte menacing pushing parry goading disarming rally'.split(' ');
const HZ_DIL = ['Elf dili', 'Cüce dili', 'Goblin dili', 'Ork dili', 'Dev dili', 'Ejder dili', 'Gnom dili', 'Buçukluk dili'];
const HZ_AD = {
  elf: ['Aelith', 'Sylvar', 'Naerin', 'Ithilar', 'Vaeris', 'Liriel', 'Thalen', 'Eryndel'], dwarf: ['Borgan', 'Dagna', 'Thrumli', 'Hildrun', 'Korvek', 'Brynna', 'Torgar', 'Runa'],
  halfling: ['Pip', 'Merla', 'Tobbin', 'Rosie', 'Fennel', 'Corwin', 'Lila', 'Dudo'], gnome: ['Fizzik', 'Nimba', 'Wrenn', 'Tilko', 'Zanna', 'Boddyn'], dragonborn: ['Arjhax', 'Korinth', 'Sorath', 'Vezera', 'Rhogar', 'Nyxra'],
  orc: ['Gorak', 'Shura', 'Thokk', 'Varga', 'Urzul', 'Morga'], tiefling: ['Kaelix', 'Nemora', 'Zariel', 'Morthos', 'Vexa', 'Damaris'], goliath: ['Aukan', 'Thalai', 'Vaunea', 'Keothi', 'Ilikan', 'Orilo'],
  aasimar: ['Seraphel', 'Aurien', 'Celios', 'Luminara', 'Ravan', 'Elyon'], human: ['Alaric', 'Mira', 'Doran', 'Selene', 'Kael', 'Ayla', 'Rowan', 'Elara'],
};

const hzRast = L => L[Math.floor(Math.random() * L.length)];
/* türe uygun rastgele ad; verilen ad tekrar gelmez */
function hizliAd(irk, haric) {
  const k = String(irk || '').replace(/^y_/, ''); const L = HZ_AD[{ halfelf: 'elf', halforc: 'orc' }[k] || k] || HZ_AD.human;
  /* kayıtlı karakterlerin ve oturumdaki grubun adları önerilmez */
  const D = new Set([haric]); try { kutuphaneOku().liste.forEach(g => D.add(g.ch.ad)); ((typeof ES !== 'undefined' && ES.grup) || []).forEach(g => D.add(g.ad)); } catch (e) { /* yok */ }
  const B = L.filter(a => !D.has(a)); return hzRast(B.length ? B : L.filter(a => a !== haric));
}
/* tür seçenekleri: [ 'irk/altirk', ad ] */
function hizliTurler(kural) {
  const yeni = kural === '2024';
  return Object.entries(IRKLAR).filter(([, v]) => !!v.kural === yeni).flatMap(([k, v]) => { const A = Object.entries(v.altirklar); return A.map(([a, x]) => [`${k}/${a}`, A.length > 1 ? `${v.ad}: ${x.ad}` : v.ad]); });
}

function hizliKarakter(sec) {
  const k24 = sec.kural === '2024', C = HZ_SINIF[sec.sinif], Y = C.y.split(' '), sv = sinirla(parseInt(sec.seviye) || 1, 1, 20);
  const ch = yeniKarakter(); surum24(k24);
  const T = sinifTablo({ kural: sec.kural })[sec.sinif];
  const [irk, altirk] = (sec.tur || (k24 ? C.t24 : C.t14)).split('/');
  const alt = T.altsiniflar[sec.altsinif] ? sec.altsinif : T.altsiniflar[k24 ? C.alt24 : C.alt14] ? (k24 ? C.alt24 : C.alt14) : Object.keys(T.altsiniflar)[0];
  Object.assign(ch, { kural: k24 ? '2024' : '2014', sinif: sec.sinif, seviye: sv, irk, altirk, arkaplan: k24 ? C.g24 : C.g14, altsinif: sv >= T.altSinifSeviye ? alt : '', yontem: 'standard', xp: String(TP_ESIK[sv - 1]) });
  ch.ad = String(sec.ad || '').trim() || hizliAd(irk);
  Y.forEach((y, i) => (ch.puanlar[y] = STANDART_DIZI[i]));
  const ap = ARKAPLANLAR[ch.arkaplan];
  if (k24) { const [iki, bir] = C.a24.split(' '); ch.apBonus = { tur: '21', iki, bir }; apFeatAyarla(ch); }
  const zihin = Y.find(y => ['INT', 'WIS', 'CHA'].includes(y));
  if (IRKLAR[irk].yetenekSecim) ch.turYetenek = zihin;
  if (IRKLAR[irk].ejderSoyu) ch.ejder = C.ejder || 'Red';
  const A = altirkGetir(ch);
  const sb = A.serbestBonus || IRKLAR[irk].serbestBonus; if (sb) ch.serbestBonus = Y.filter(y => !(sb.haric || []).includes(y)).slice(0, sb.adet);
  if (A.feat) ch.irkHuner = (k24 ? ['Alert 2024', 'Tough'] : ['Tough']).find(f => f.toLowerCase() !== ap.feat);

  /* yetenek artışları: önce ana yetenek; tek sayılar tamamlanır, 20 aşılmaz */
  for (let i = T.asi.filter(l => l <= sv).length; i > 0; i--) {
    for (let p = 0; p < 2; p++) {
      const s = hesapla(ch), bos = Y.filter(y => s.puan[y] < 20 && (ch.asi[y] || 0) < 20);
      const y = p === 0 ? bos[0] : bos.find(q => s.puan[q] % 2) || bos[0]; if (y) ch.asi[y] = (ch.asi[y] || 0) + 1;
    }
  }
  hzAltSecimler(ch, C, k24, zihin);
  hzEkipman(ch, C, k24);
  hzUstalik(ch, C);
  /* kişilik: program tablolarından */
  const K = KISILIK_TABLOLARI[ch.arkaplan] || KISILIK_TABLOLARI.custom; KISILIK_ALANLARI.forEach(([t, alanAd]) => { ch[alanAd] = hzRast(K[t]); });
  return ch;
}
/* alt seçimler: her adım bir sonrakinin hakkını değiştirebilir (ör. 5.5 Büyü Bilgesi bir cantrip daha verir), o yüzden döner. Yapılmış seçimler korunur. */
function hzAltSecimler(ch, C, k24, zihin) {
  const pay = (a, n) => { a = (a || []).filter(Boolean); return a.slice(0, n); };
  for (let tur = 0; tur < 8; tur++) {
    let s = hesapla(ch); const once = JSON.stringify(ch);
    hzBeceri(ch, C, s); s = hesapla(ch);
    if (s.stilListe && !s.stilListe.includes(ch.stil)) { const st = k24 ? C.stil24 : C.stil14; ch.stil = s.stilListe.includes(st) ? st : s.stilListe.includes('defense') ? 'defense' : s.stilListe[0]; }
    if (s.stilListe && s.altVar('fighter', 'champion') && s.sinifSv('fighter') >= (k24 ? 7 : 10) && !ch.stil2) ch.stil2 = ['defense', 'archery'].find(x => x !== ch.stil);
    if (s.altS && s.altS.ejderAtasi && !ch.ejderAtasi) ch.ejderAtasi = C.ejder || 'Red';
    if (s.altS && s.altS.araziSecimi && !ch.arazi) ch.arazi = araziTablo(ch).forest ? 'forest' : 'temperate';
    if (s.manevraSayi) ch.manevralar = pay([...new Set([...(ch.manevralar || []), ...HZ_MANEVRA, ...manevraListe(ch).map(x => x[0])])], s.manevraSayi);
    hzHuner(ch, C, s, zihin); s = hesapla(ch);
    hzBuyuler(ch, C, s); s = hesapla(ch);
    hzSecimler(ch, s); // büyülerden sonra: bazı çağrılar Eldritch Blast ister
    if (JSON.stringify(ch) === once) break;
  }
  const dil = hesapla(ch), var_ = String(ch.diller || '').split(',').map(x => x.trim()).filter(Boolean);
  ch.diller = [...var_, ...HZ_DIL.filter(d => !dil.dillerSabit.includes(d) && !var_.includes(d)).slice(0, Math.max(0, dil.ekDilSayisi - var_.length))].join(', ');
}
/* 5.5 silah ustalığı: önce eldeki silahlar */
function hzUstalik(ch, C) {
  { const s = hesapla(ch); if (s.ustalikSayi) ch.ustalik = [...new Set([...(ch.ustalik || []).filter(w => s.ustalikAday.includes(w)), ...(C.ust || '').split(' ').filter(w => ch.silahlar.includes(w) && s.ustalikAday.includes(w)), ...ch.silahlar.filter(w => s.ustalikAday.includes(w)), ...['Greataxe', 'Longsword', 'Longbow', 'Handaxe', 'Shortsword', 'Rapier'].filter(w => s.ustalikAday.includes(w)), ...s.ustalikAday])].slice(0, s.ustalikSayi); }
}

/* boş kalan beceri haklarını doldur: zaten sahip olunan beceri ikinci kez seçilmez */
function hzBeceri(ch, C, s) {
  const tercih = [...new Set([...C.bec.split(' '), 'perception', 'insight', 'stealth', 'investigation', 'athletics', ...TUM_BECERILER])];
  const doldur = (alan, n, liste) => {
    if (!n) return; const L = (ch.beceri[alan] = (ch.beceri[alan] || []).filter(Boolean).slice(0, n));
    while (L.length < n) { const v = hesapla(ch).beceriKaynak; const b = tercih.find(x => liste.includes(x) && !v[x] && !L.includes(x)); if (!b) break; L.push(b); }
  };
  if (s.ap.ozel) doldur('ozelArkaplan', 2, TUM_BECERILER);
  /* listesi dar olan önce seçer */
  const irkB = () => doldur('irk', s.irkBeceriSayisi, s.irkBeceriListe), dar = s.irkBeceriListe.length < s.sinif.beceriListesi.length;
  if (dar) irkB(); doldur('sinif', s.sinifBeceriSayisi, s.sinif.beceriListesi); if (!dar) irkB(); doldur('yedek', s.yedekSayisi, TUM_BECERILER);
  if (s.ekAltBeceri) doldur('ekAlt', s.ekAltBeceri.sayi, s.ekAltBeceri.liste);
  if (s.bilgiSayisi) doldur('bilgi', s.bilgiSayisi, ['arcana', 'history', 'nature', 'religion']);
  if (s.huner('skilled')) { const H = (ch.hunerSecim.skilled = ch.hunerSecim.skilled || {}); const L = (H.beceri = (H.beceri || []).filter(Boolean)); while (L.length < 3) { const v = hesapla(ch).beceriKaynak; const b = tercih.find(x => !v[x]); if (!b) break; L.push(b); } }
  if (s.uzmanlikSayisi) {
    const bilgin = s.k24 && ch.sinif === 'wizard' ? ['arcana', 'history', 'investigation', 'medicine', 'nature', 'religion'] : TUM_BECERILER;
    const v = hesapla(ch), zaten = new Set((ch.beceri.bilgi || [])), sira = [...(C.uz || C.bec).split(' '), ...tercih];
    ch.beceri.uzmanlik = [...new Set([...(ch.beceri.uzmanlik || []).filter(b => BECERILER[b]), ...sira])].filter(b => v.beceriKaynak[b] && bilgin.includes(b) && !zaten.has(b)).slice(0, s.uzmanlikSayisi);
  }
}
/* sınıf / alt sınıf seçimleri (totem, çağrı, metabüyü…) */
function hzSecimler(ch, s) {
  const K24k = s.k24;
  (s.secimGruplari || []).forEach(G => {
    const g = secGrup(G.id, K24k); const L = (ch.secimler[G.id] = G.secili.slice());
    const sira = [...new Set([...(HZ_SECIM[G.id] || '').split(' '), ...Object.keys(g.secenekler).filter(k => k !== 'lessons' && k !== 'bookancient'), ...Object.keys(g.secenekler)])];
    for (const k of sira) { if (L.length >= G.sayi) break; if (g.secenekler[k] && !L.includes(k) && !secimOnKosul(g.secenekler[k].on, s, ch)) L.push(k); }
  });
}
/* karakterin herhangi bir yoldan bildiği büyüler */
function hzBilinen(ch, s) {
  const V = new Set(Object.keys(ch.buyuler)); (s.tumBuyu || []).forEach(b => { b.cantripler.forEach(x => V.add(x.ad)); b.seviyeli.forEach(x => V.add(x.ad)); (b.herZaman || []).forEach(x => V.add(x.ad)); });
  return V;
}
const hzTercih = (harf, sv) => ((HZ_BUYU[harf] || [])[sv] || '').split('|').filter(Boolean);
function hzBul(harf, sv, V, suz) {
  const uygun = b => b && b.seviye === sv && !V.has(b.ad) && (!suz || suz(b));
  const t = hzTercih(harf, sv).find(a => uygun(BUYU_BUL[a]) && BUYU_BUL[a].siniflar.includes(harf)); if (t) return t;
  const y = BUYULER.find(b => b.siniflar.includes(harf) && uygun(b)); return y ? y.ad : '';
}
/* hüner içi seçimler ve tür / alt sınıf cantripleri */
function hzHuner(ch, C, s, zihin) {
  if (s.alt.irkCantrip && !ch.irkCantrip) ch.irkCantrip = hzBul(s.alt.irkCantrip.sinif, 0, new Set([...hzBilinen(ch, s), 'Fire Bolt', 'Mage Hand']));
  if (s.altS && s.altS.druidCantrip && !ch.druidCantrip) ch.druidCantrip = hzBul('D', 0, hzBilinen(ch, s));
  if (s.huner('magic initiate')) {
    const H = (ch.hunerSecim['magic initiate'] = ch.hunerSecim['magic initiate'] || {}); const harf = (H.liste = s.ap.featListe || H.liste || 'W');
    if (!H.yet) H.yet = zihin; const V = hzBilinen(ch, s); H.cantrip = (H.cantrip || []).filter(Boolean);
    while (H.cantrip.length < 2) { const a = hzBul(harf, 0, V); if (!a) break; V.add(a); H.cantrip.push(a); }
    if (!H.buyu) H.buyu = hzBul(harf, 1, V);
  }
}
/* büyüler: önce her seviyeden birer tane, sonra 1-5. seviyelerden sırayla */
function hzBuyuler(ch, C, s) {
  const b = s.buyu; const buyuGrup = (kitaptan, suzId) => Object.entries(s.buyuSecim || {}).forEach(([id, B]) => {
    const g = secGrup(id, s.k24); if (!!/^(ustalik|imza)/.test(id) !== kitaptan || (suzId && !suzId(id))) return;
    const L = (ch.secimler[id] = B.L.slice()); const V = hzBilinen(ch, s); let aday = [...new Set(g.aday(B.blok, ch))];
    const harf = B.blok.liste, on = kitaptan ? aday : [...HZ_SIRLAR, ...[...aday].filter(a => hzTercih(harf, BUYU_BUL[a].seviye).includes(a))];
    const enUst = id.startsWith('sirlar') ? [...aday].filter(a => Object.keys(HZ_BUYU).some(h => hzTercih(h, BUYU_BUL[a].seviye).includes(a))).sort((x, y) => BUYU_BUL[y].seviye - BUYU_BUL[x].seviye) : [];
    for (const a of [...on, ...enUst, ...aday]) { if (L.length >= B.n) break; if (aday.includes(a) && !L.includes(a) && (kitaptan || !V.has(a))) L.push(a); }
  });
  buyuGrup(false, id => id === 'sirlar'); // bilinen büyü hakkından düşer, o yüzden önce
  if (!b || b.sadeceIrk) return;
  s = hesapla(ch); const B = s.buyu, harf = B.liste; const V = hzBilinen(ch, s);
  /* 2014 Büyülü Şövalye ve Büyülü Düzenbaz büyülerini belli okullardan alır */
  const okul = !s.k24 && B.tur === 'third' ? (ch.sinif === 'fighter' ? ['Ab', 'Ev'] : ['En', 'Il']) : null; const suz = okul ? x => okul.includes(x.okul) : null;
  for (let n = (B.cantripSayisi || 0) - B.secimSay.cantrip; n > 0; n--) { const a = hzBul(harf, 0, V); if (!a) break; V.add(a); ch.buyuler[a] = { s: true }; }
  const kitap = B.hazirlik === 'spellbook', hak = kitap ? B.kitapSayisi : B.bilinenSayisi != null ? B.bilinenSayisi : B.hazirSayisi || 0; const var_ = kitap || B.bilinenSayisi != null ? B.secimSay.bilinen : B.secimSay.hazir;
  const ust = B.pakt ? B.pakt.seviye : B.maxSeviye, yeni = []; let kalan = hak - var_;
  for (let gec = 0; kalan > 0 && gec < 40; gec++) {
    let eklendi = false;
    for (let l = gec ? Math.min(gec > 12 ? 9 : 5, ust) : ust; l >= 1 && kalan > 0; l--) { const a = hzBul(harf, l, V, suz); if (!a) continue; V.add(a); ch.buyuler[a] = { s: true }; yeni.push(a); kalan--; eklendi = true; }
    if (!eklendi && gec > 12) break;
  }
  if (kitap) { let h = B.hazirSayisi - B.secimSay.hazir; [...yeni, ...Object.keys(ch.buyuler)].forEach(a => { const d = ch.buyuler[a]; if (h > 0 && BUYU_BUL[a].seviye && d.s && !d.h) { d.h = true; h--; } }); }
  s = hesapla(ch); buyuGrup(false, id => id !== 'sirlar'); s = hesapla(ch); buyuGrup(true);
}
/* başlangıç ekipmanı: normal "Seçilenleri envantere ekle" ile aynı kurallar */
function hzEkipman(ch, C, k24) {
  const d = bsDurum(ch); if (!k24) { d.g = Object.assign({}, C.bs, d.g); d.s = Object.assign({}, C.sil, d.s); }
  const s = hesapla(ch), L = bsSecilenler(ch, s);
  L.filter(x => !x.para).forEach(x => bsEnvantereKoy(ch, x.ad));
  ch.para.gp = (+ch.para.gp || 0) + L.reduce((t, x) => t + (x.para || 0), 0) + (+s.ap.para || 0);
  d.alindi = true;
}

/* ------------------------------------------------------------ PENCERE */
const HZ = { kural: '2014', sinif: 'fighter', seviye: 1, alt: '', tur: '', ad: '', ch: null };
function hizliAc() { HZ.kural = ch.kural || '2014'; HZ.alt = ''; HZ.tur = ''; HZ.ad = ''; hizliKur(); hizliCiz(); document.getElementById('modal').hidden = false; }
/* önizlemede görünen karakter aynen eklenir */
function hizliKur() { HZ.ch = hizliKarakter({ kural: HZ.kural, sinif: HZ.sinif, seviye: HZ.seviye, altsinif: HZ.alt, tur: HZ.tur, ad: HZ.ad }); }
function hizliOnizleme() {
  const c = HZ.ch, s = hesapla(c); const bu = [...new Set((s.tumBuyu || []).flatMap(b => [...b.cantripler, ...b.seviyeli].map(x => x.ad)))];
  const sat = (a, m) => (m ? `<div><dt>${a}</dt><dd>${m}</dd></div>` : '');
  return `<div class="hz-on" aria-live="polite"><div class="hz-on-ad"><input type="text" data-hz-adyaz value="${esc(c.ad)}" maxlength="40" aria-label="Karakterin adı" title="Kendi adını yazabilirsin"> <button type="button" class="dugme kucuk" data-hz-ad title="Başka bir ad öner">🎲 Başka ad</button></div>
    <p class="hz-on-kim">${esc(`${!s.alt.ad || s.alt.ad === 'Standart' ? s.irk.ad : s.alt.ad.toLocaleLowerCase('tr').includes(s.irk.ad.toLocaleLowerCase('tr')) ? s.alt.ad : `${s.irk.ad} (${s.alt.ad})`} · ${sinifYazi(s)} · ${s.ap.ad}`)}</p>
    <p class="hz-on-say"><span>❤ ${s.hp} CP</span><span>🛡 ZS ${s.zs}</span><span>👟 ${s.hiz} ft</span>${YETENEKLER.map(y => `<span>${YETENEK_KISA[y]} <b>${s.puan[y]}</b></span>`).join('')}</p>
    <dl>${sat('Saldırı', s.saldirilar.filter(a => a.en !== 'Unarmed' || c.sinif === 'monk').sort((a, b) => b.atak - a.atak).slice(0, 3).map(a => `${esc(a.ad)} ${isaret(a.atak)} (${esc(a.hasar)})`).join(', '))}
    ${sat('Beceri', Object.keys(s.beceriKaynak).map(b => esc(BECERILER[b].ad)).join(', '))}${sat('Büyü', bu.length ? esc(bu.slice(0, 8).join(', ')) + (bu.length > 8 ? ` ve ${bu.length - 8} tane daha` : '') : '')}</dl></div>`;
}
function hizliCiz() {
  const kural = HZ.kural, T = sinifTablo({ kural }), S = T[HZ.sinif], C = HZ_SINIF[HZ.sinif], alt = kural === '2024' ? C.alt24 : C.alt14, turler = hizliTurler(kural), tt = kural === '2024' ? C.t24 : C.t14;
  const oturumda = typeof ES !== 'undefined' && !ES.dmMi && ES.durum === 'acik'; // oturumda kuralı DM belirler
  const altVar = HZ.seviye >= S.altSinifSeviye;
  document.getElementById('modal-icerik').innerHTML = `<h3>✚ Yeni karakter</h3>
    <p class="modal-alt">Nasıl oynamak istediğini seç; gerisi senin için doldurulsun. Sonra istediğin her şeyi değiştirebilirsin.</p>
    <div class="hz-siniflar" role="group" aria-label="Sınıf">${Object.entries(HZ_SINIF).map(([k, v]) => `<button type="button" class="hz-sinif${k === HZ.sinif ? ' secili' : ''}" data-hz-sinif="${k}" aria-pressed="${k === HZ.sinif}"><span class="hz-ikon" aria-hidden="true">${v.ikon}</span><b>${esc(T[k].ad)}</b><small>${esc(v.oz)}</small>${v.kolay ? '<em>Yeni başlayana uygun</em>' : ''}</button>`).join('')}</div>
    <div class="hz-ayar"><label>Kurallar <select data-hz="kural"${oturumda ? ' disabled title="Bir oturuma bağlısın: kuralları DM belirler"' : ''}>${secenekler([['2014', '5e (2014)'], ['2024', '5.5 (2024)']], kural)}</select></label><label>Seviye <select data-hz="seviye">${secenekler(Array.from({ length: 20 }, (_, i) => [i + 1, i + 1]), HZ.seviye)}</select></label>
    <label>${kural === '2024' ? 'Tür' : 'Irk'} <select data-hz="tur">${secenekler([['', `Önerilen (${(turler.find(x => x[0] === tt) || [])[1]})`], ...turler], HZ.tur)}</select></label>
    <label>${esc(S.altSinifAd || 'Alt sınıf')} ${altVar ? `<select data-hz="alt">${secenekler([['', `Önerilen (${S.altsiniflar[alt].ad})`], ...Object.entries(S.altsiniflar).map(([k, v]) => [k, v.ad])], HZ.alt)}</select>` : `<select disabled><option>${S.altSinifSeviye}. seviyede seçilir</option></select>`}</label></div>
    ${hizliOnizleme()}
    <p class="hz-alt"><button type="button" class="dugme ana" data-hz-olustur>✔ ${esc(S.ad)} oluştur</button> <button type="button" class="dugme" data-hz-rastgele>🎲 Rastgele sınıf</button> <button type="button" class="dugme" data-hz-bos title="Boş form açılır; her şeyi kendin seçersin">✍ Kendim yapacağım</button> <small>Şu anki karakterin "Karakterlerim" listesinde kalır.</small></p>`;
  hesapla(ch); // önizleme öbür sürümdeyse büyü ve eşya listelerini açık karakterinkine geri al
}
/* yenilenince odak kaybolmasın */
function hizliYenile(sec) { hizliKur(); hizliCiz(); const e = sec && document.querySelector('#modal ' + sec); if (e) e.focus({ preventScroll: true }); }
function hizliOlustur() { const c = HZ.ch; if (HZ.ad) c.ad = HZ.ad; document.getElementById('modal').hidden = true; yeniKayit(c); window.scrollTo(0, 0); if (typeof sadeHazir === 'function') sadeHazir(); }
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-hz-sinif],[data-hz-olustur],[data-hz-rastgele],[data-hz-ad]'); if (!t) return;
  const sinifSec = k => { HZ.sinif = k; HZ.alt = ''; hizliYenile(`[data-hz-sinif="${k}"]`); };
  if (t.dataset.hzSinif) sinifSec(t.dataset.hzSinif);
  else if (t.matches('[data-hz-rastgele]')) sinifSec(hzRast(Object.keys(HZ_SINIF).filter(k => k !== HZ.sinif)));
  else if (t.matches('[data-hz-ad]')) { HZ.ad = ''; HZ.ch.ad = hizliAd(HZ.ch.irk, HZ.ch.ad); hizliCiz(); const b = document.querySelector('#modal [data-hz-ad]'); if (b) b.focus({ preventScroll: true }); }
  else hizliOlustur();
});
document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.hzAdyaz !== undefined) HZ.ad = e.target.value.trim(); });
document.addEventListener('change', e => { const t = e.target; if (!t.dataset || !t.dataset.hz) return; if (t.dataset.hz === 'kural') { HZ.tur = ''; HZ.alt = ''; } HZ[t.dataset.hz] = t.dataset.hz === 'seviye' ? +t.value : t.value; hizliYenile(`[data-hz="${t.dataset.hz}"]`); });
