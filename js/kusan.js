/* Envanterden kuşanma: zırh (ch.zirh), kalkan (ch.kalkan) ve silahlar (ch.silahlar) kuşanılanlardır;
   çantadakiler ch.ekipman satırlarıdır. Kuşanınca satır çantadan çıkar, çıkarınca geri döner. */
'use strict';

const kuKucuk = t => String(t || '').toLocaleLowerCase('tr-TR').replace(/\s*\([^)]*\)\s*$/, '').trim();
/* çanta satırı kuşanılabilir mi → { tur: 'zirh' | 'kalkan' | 'silah', v, adet } */
function ksBul(ch, satir) {
  if (/^[✨+]/.test(String(satir).trim())) return null;
  const a = satirAdet(satir), ad = kuKucuk(a.ad), es = x => kuKucuk(x.ad) === ad || kuKucuk(x.id) === ad;
  if (ad === 'kalkan' || ad === 'shield') return { tur: 'kalkan', adet: a.adet };
  const z = ZIRHLAR.find(x => x.id !== 'none' && es(x)); if (z) return { tur: 'zirh', v: z, adet: a.adet };
  const w = SILAHLAR.find(x => (!x.k24 || K24(ch)) && es(x)); return w ? { tur: 'silah', v: w, adet: a.adet } : null;
}
/* fırlatılan ve hafif silahlarda "4 Cirit" / "2 Hançer" satırı elde kaç tane olduğunu söyler; kuşanınca durur */
const ksSayili = (w, adet) => adet > 1 && (w.ozl || []).some(o => /^(thrown|light)/.test(o));
const ksCantadaSayili = (ch, w) => ozEkipmanSatirlari(ch).some(x => { const a = satirAdet(x); return kuKucuk(a.ad) === kuKucuk(w.ad) && ksSayili(w, a.adet); });
function ksCantaya(ch, ad) {
  const L = ozEkipmanSatirlari(ch), i = L.findIndex(x => kuKucuk(satirAdet(x).ad) === kuKucuk(ad));
  if (i < 0) L.push(ad); else { const a = satirAdet(L[i]); L[i] = `${a.adet + 1} ${a.ad}`; }
  ch.ekipman = L.join('\n');
}
/* savaşta kalkan bir eylemdir, zırh dakikalar sürer; silah serbesttir. Vazgeçilirse false */
const KS_SURE = { light: ['1 dakika', '1 dakika'], medium: ['5 dakika', '1 dakika'], heavy: ['10 dakika', '5 dakika'] };
function ksIzin(tur, zirh, cikar) {
  const c = typeof dm === 'undefined' && typeof tpBaglam === 'function' ? tpBaglam() : null; if (!c || typeof ekoZorunlu !== 'function' || !ekoZorunlu()) return true;
  if (tur === 'kalkan') { const ne = cikar ? 'kalkanı bırakma' : 'kalkanı takma'; if (!ekoIzin(c, 'e', ne)) return false; ekoHarca(c, 'e', ne); return true; }
  if (tur === 'zirh') return confirm(`${zirh.ad} ${cikar ? 'çıkarmak' : 'giymek'} ${KS_SURE[zirh.tur][cikar ? 1 : 0]} sürer, savaşın ortasında yetişmez.\nDM izin verdiyse Tamam'a bas.`);
  return true;
}
function ksKusan(ch, i) {
  const L = ozEkipmanSatirlari(ch), b = L[i] !== undefined && ksBul(ch, L[i]); if (!b) return false;
  if (b.tur === 'kalkan' && ch.kalkan) return false;
  if (b.tur === 'silah' && (ch.silahlar || []).includes(b.v.id)) return false;
  if (!ksIzin(b.tur, b.v)) return false;
  if (!(b.tur === 'silah' && ksSayili(b.v, b.adet))) ozSatirAzalt(ch, i);
  if (b.tur === 'kalkan') ch.kalkan = true;
  else if (b.tur === 'silah') ch.silahlar = [...(ch.silahlar || []), b.v.id];
  else { const eski = ZIRHLAR.find(z => z.id === ch.zirh && z.id !== 'none'); ch.zirh = b.v.id; if (eski) ksCantaya(ch, eski.ad); }
  return true;
}
/* ne: 'zirh' | 'kalkan' | 'silah:<id>' */
function ksCikar(ch, ne) {
  if (ne === 'kalkan') { if (!ch.kalkan || !ksIzin('kalkan', null, true)) return false; ch.kalkan = false; ksCantaya(ch, 'Kalkan'); return true; }
  if (ne === 'zirh') { const z = ZIRHLAR.find(x => x.id === ch.zirh && x.id !== 'none'); if (!z || !ksIzin('zirh', z, true)) return false; ch.zirh = 'none'; ksCantaya(ch, z.ad); return true; }
  const id = ne.slice(6), w = SILAHLAR.find(x => x.id === id); if (!w || !(ch.silahlar || []).includes(id)) return false;
  ch.silahlar = ch.silahlar.filter(x => x !== id);
  if (!ksCantadaSayili(ch, w)) ksCantaya(ch, w.ad);
  return true;
}
/* sayfadaki ekipman listesinin düğmeleri; k: { cikar: 'zirh' } ya da { satir: i, ad } */
function ksDugme(ch, s, k) {
  if (k.cikar) return ` <button type="button" class="oyun-only s-sarf s-kusanili" data-ks-cikar="${esc(k.cikar)}" title="Kuşanılı. Tıkla: çıkar, çantaya koy">✓ Çıkar</button>`;
  const b = ksBul(ch, k.ad); if (!b) return '';
  if ((b.tur === 'kalkan' && ch.kalkan) || (b.tur === 'silah' && (ch.silahlar || []).includes(b.v.id))) return '';
  const yet = b.tur === 'silah' || !s.zirhP || s.zirhP.has(b.tur === 'kalkan' ? 'shield' : b.v.tur) ? '' : ' ⚠ yeterliliğin yok';
  return ` <button type="button" class="oyun-only s-sarf s-kusan" data-ks-kusan="${k.satir}" title="${b.tur === 'silah' ? 'Eline al: saldırılarına eklenir' : b.tur === 'kalkan' ? 'Tak: ZS +2' : 'Giy: ' + (ch.zirh && ch.zirh !== 'none' ? 'üstündeki zırh çantaya döner' : 'ZS değişir')}${yet}">Kuşan</button>`;
}
/* iki elli silahla saldırırken kalkan takılı olamaz; oyuncu yine de derse o silah için bir daha sorulmaz */
const KS_IKI = new Set();
function ksIkiEl(c, ad) {
  if (!c.ch.kalkan) { KS_IKI.clear(); return true; }
  const a = (hesapla(c.ch).saldirilar || []).find(x => x.ad === ad), w = a && SILAHLAR.find(x => x.id === a.en);
  if (!w || !w.ozl.includes('two-handed') || KS_IKI.has(w.id)) return true;
  if (!confirm(`${w.ad} iki el ister ama kalkanın takılı.\nKalkanı Ekipman bölümündeki "Çıkar" ile bırakabilirsin (savaşta 1 eylem).\n\nYine de saldırılsın mı?`)) return false;
  KS_IKI.add(w.id); return true;
}
/* yeterliliksiz zırhla büyü yapılamaz; DM izin verdiyse o zırh için bir daha sorulmaz */
let ksBuyuOk = '';
function ksBuyuIzin(c) {
  const z = c ? hesapla(c.ch).zirhCeza || '' : ''; if (!z) { ksBuyuOk = ''; return true; } const anah = z + '|' + (c.ch.esId || c.ch.ad || ''); if (ksBuyuOk === anah) return true;
  if (!confirm(`${z} için yeterliliğin yok: bunu taşırken büyü yapamazsın.\nEkipman bölümündeki "Çıkar" ile çıkarabilirsin.\n\nDM izin verdiyse Tamam'a bas.`)) return false;
  ksBuyuOk = anah; return true;
}
/* sayfadaki tıklama; değişiklik olduysa true */
function ksTik(ch, t) {
  ksBuyuOk = '';
  const a = t.closest && t.closest('[data-ks-kusan]'), b = t.closest && t.closest('[data-ks-cikar]');
  return a ? ksKusan(ch, +a.dataset.ksKusan) : b ? ksCikar(ch, b.dataset.ksCikar) : false;
}
