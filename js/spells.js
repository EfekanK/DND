/* Büyü listesi (PHB/SRD büyü adları, seviye, okul ve sınıf listeleri).
   Sınıf kodları: B=Ozan, C=Ruhban, D=Druid, P=Paladin, R=Korucu, S=Efsuncu, K=Warlock, W=Büyücü */
'use strict';

const BUYU_HAM = [
  // 0. seviye (cantrip)
  `Acid Splash/Co/SW; Blade Ward/Ab/BSKW; Chill Touch/Ne/SKW; Dancing Lights/Ev/BSW; Druidcraft/Tr/D; Eldritch Blast/Ev/K;
   Fire Bolt/Ev/SW; Friends/En/BSKW; Guidance/Di/CD; Light/Ev/BCSW; Mage Hand/Co/BSKW; Mending/Tr/BCDSW; Message/Tr/BSW;
   Minor Illusion/Il/BSKW; Poison Spray/Co/DSKW; Prestidigitation/Tr/BSKW; Produce Flame/Co/D; Ray of Frost/Ev/SW;
   Resistance/Ab/CD; Sacred Flame/Ev/C; Shillelagh/Tr/D; Shocking Grasp/Ev/SW; Spare the Dying/Ne/C; Thaumaturgy/Tr/C;
   Thorn Whip/Tr/D; True Strike/Di/BSKW; Vicious Mockery/En/B`,
  // 1
  `Alarm/Ab/RW; Animal Friendship/En/BDR; Armor of Agathys/Ab/K; Arms of Hadar/Co/K; Bane/En/BC; Bless/En/CP; Burning Hands/Ev/SW;
   Charm Person/En/BDSKW; Chromatic Orb/Ev/SW; Color Spray/Il/SW; Command/En/CP; Compelled Duel/En/P; Comprehend Languages/Di/BSKW;
   Create or Destroy Water/Tr/CD; Cure Wounds/Ev/BCDPR; Detect Evil and Good/Di/CP; Detect Magic/Di/BCDPRSW;
   Detect Poison and Disease/Di/CDPR; Disguise Self/Il/BSW; Dissonant Whispers/En/B; Divine Favor/Ev/P; Ensnaring Strike/Co/R;
   Entangle/Co/D; Expeditious Retreat/Tr/SKW; Faerie Fire/Ev/BD; False Life/Ne/SW; Feather Fall/Tr/BSW; Find Familiar/Co/W;
   Fog Cloud/Co/DRSW; Goodberry/Tr/DR; Grease/Co/W; Guiding Bolt/Ev/C; Hail of Thorns/Co/R; Healing Word/Ev/BCD; Hellish Rebuke/Ev/K;
   Heroism/En/BP; Hex/En/K; Hunter's Mark/Di/R; Identify/Di/BW; Illusory Script/Il/BKW; Inflict Wounds/Ne/C; Jump/Tr/DRSW;
   Longstrider/Tr/BDRW; Mage Armor/Ab/SW; Magic Missile/Ev/SW; Protection from Evil and Good/Ab/CPKW; Purify Food and Drink/Tr/CDP;
   Ray of Sickness/Ne/SW; Sanctuary/Ab/C; Searing Smite/Ev/P; Shield/Ab/SW; Shield of Faith/Ab/CP; Silent Image/Il/BSW; Sleep/En/BSW;
   Speak with Animals/Di/BDR; Tasha's Hideous Laughter/En/BW; Tenser's Floating Disk/Co/W; Thunderous Smite/Ev/P; Thunderwave/Ev/BDSW;
   Unseen Servant/Co/BKW; Witch Bolt/Ev/SKW; Wrathful Smite/Ev/P`,
  // 2
  `Aid/Ab/CP; Alter Self/Tr/SW; Animal Messenger/En/BDR; Arcane Lock/Ab/W; Augury/Di/C; Barkskin/Tr/DR; Beast Sense/Di/DR;
   Blindness/Deafness/Ne/BCSW; Blur/Il/SW; Branding Smite/Ev/P; Calm Emotions/En/BC; Cloud of Daggers/Co/BSKW; Continual Flame/Ev/CW;
   Cordon of Arrows/Tr/R; Crown of Madness/En/BSKW; Darkness/Ev/SKW; Darkvision/Tr/DRSW; Detect Thoughts/Di/BSW;
   Enhance Ability/Tr/BCDS; Enlarge/Reduce/Tr/SW; Enthrall/En/BK; Find Steed/Co/P; Find Traps/Di/CDR; Flame Blade/Ev/D;
   Flaming Sphere/Co/DW; Gentle Repose/Ne/CW; Gust of Wind/Ev/DSW; Heat Metal/Tr/BD; Hold Person/En/BCDSKW; Invisibility/Il/BSKW;
   Knock/Tr/BSW; Lesser Restoration/Ab/BCDPR; Levitate/Tr/SW; Locate Animals or Plants/Di/BDR; Locate Object/Di/BCDPRW;
   Magic Mouth/Il/BW; Magic Weapon/Tr/PW; Melf's Acid Arrow/Ev/W; Mirror Image/Il/SKW; Misty Step/Co/SKW; Moonbeam/Ev/D;
   Nystul's Magic Aura/Il/W; Pass without Trace/Ab/DR; Phantasmal Force/Il/BSW; Prayer of Healing/Ev/C; Protection from Poison/Ab/CDPR;
   Ray of Enfeeblement/Ne/KW; Rope Trick/Tr/W; Scorching Ray/Ev/SW; See Invisibility/Di/BSW; Shatter/Ev/BSKW; Silence/Il/BCR;
   Spider Climb/Tr/SKW; Spike Growth/Tr/DR; Spiritual Weapon/Ev/C; Suggestion/En/BSKW; Warding Bond/Ab/C; Web/Co/SW; Zone of Truth/En/BCP`,
  // 3
  `Animate Dead/Ne/CW; Aura of Vitality/Ev/P; Beacon of Hope/Ab/C; Bestow Curse/Ne/BCW; Blinding Smite/Ev/P; Blink/Tr/SW;
   Call Lightning/Co/D; Clairvoyance/Di/BCSW; Conjure Animals/Co/DR; Conjure Barrage/Co/R; Counterspell/Ab/SKW;
   Create Food and Water/Co/CP; Crusader's Mantle/Ev/P; Daylight/Ev/CDPRS; Dispel Magic/Ab/BCDPSKW; Elemental Weapon/Tr/P;
   Fear/Il/BSKW; Feign Death/Ne/BCDW; Fireball/Ev/SW; Fly/Tr/SKW; Gaseous Form/Tr/SKW; Glyph of Warding/Ab/BCW; Haste/Tr/SW;
   Hunger of Hadar/Co/K; Hypnotic Pattern/Il/BSKW; Leomund's Tiny Hut/Ev/BW; Lightning Arrow/Tr/R; Lightning Bolt/Ev/SW;
   Magic Circle/Ab/CKPW; Major Image/Il/BSKW; Mass Healing Word/Ev/C; Meld into Stone/Tr/CD; Nondetection/Ab/BRW; Phantom Steed/Il/W;
   Plant Growth/Tr/BDR; Protection from Energy/Ab/CDRSW; Remove Curse/Ab/CPKW; Revivify/Co/CP; Sending/Ev/BCW; Sleet Storm/Co/DSW;
   Slow/Tr/SW; Speak with Dead/Ne/BC; Speak with Plants/Tr/BDR; Spirit Guardians/Co/C; Stinking Cloud/Co/BSW; Tongues/Di/BCSKW;
   Vampiric Touch/Ne/KW; Water Breathing/Tr/DRSW; Water Walk/Tr/CDRS; Wind Wall/Ev/DR`,
  // 4
  `Arcane Eye/Di/W; Aura of Life/Ab/P; Aura of Purity/Ab/P; Banishment/Ab/CPSKW; Blight/Ne/DSKW; Compulsion/En/B; Confusion/En/BDSW;
   Conjure Minor Elementals/Co/DW; Conjure Woodland Beings/Co/DR; Control Water/Tr/CDW; Death Ward/Ab/CP; Dimension Door/Co/BSKW;
   Divination/Di/C; Dominate Beast/En/DS; Evard's Black Tentacles/Co/W; Fabricate/Tr/W; Fire Shield/Ev/W; Freedom of Movement/Ab/BCDR;
   Giant Insect/Tr/D; Grasping Vine/Co/DR; Greater Invisibility/Il/BSW; Guardian of Faith/Co/C; Hallucinatory Terrain/Il/BDKW;
   Ice Storm/Ev/DSW; Leomund's Secret Chest/Co/W; Locate Creature/Di/BCDPRW; Mordenkainen's Faithful Hound/Co/W;
   Mordenkainen's Private Sanctum/Ab/W; Otiluke's Resilient Sphere/Ev/W; Phantasmal Killer/Il/W; Polymorph/Tr/BDSW;
   Staggering Smite/Ev/P; Stone Shape/Tr/CDW; Stoneskin/Ab/DRSW; Wall of Fire/Ev/DSW`,
  // 5
  `Animate Objects/Tr/BSW; Antilife Shell/Ab/D; Awaken/Tr/BD; Banishing Smite/Ab/P; Bigby's Hand/Ev/W; Circle of Power/Ab/P;
   Cloudkill/Co/SW; Commune/Di/C; Commune with Nature/Di/DR; Cone of Cold/Ev/SW; Conjure Elemental/Co/DW; Conjure Volley/Co/R;
   Contact Other Plane/Di/KW; Contagion/Ne/CD; Creation/Il/SW; Destructive Wave/Ev/P; Dispel Evil and Good/Ab/CP;
   Dominate Person/En/BSW; Dream/Il/BKW; Flame Strike/Ev/C; Geas/En/BCDPW; Greater Restoration/Ab/BCD; Hallow/Ev/C;
   Hold Monster/En/BSKW; Insect Plague/Co/CDS; Legend Lore/Di/BCW; Mass Cure Wounds/Co/BCD; Mislead/Il/BW; Modify Memory/En/BW;
   Passwall/Tr/W; Planar Binding/Ab/BCDW; Raise Dead/Ne/BCP; Rary's Telepathic Bond/Di/W; Reincarnate/Tr/D; Scrying/Di/BCDKW;
   Seeming/Il/BSW; Swift Quiver/Tr/R; Telekinesis/Tr/SW; Teleportation Circle/Co/BSW; Tree Stride/Co/DR; Wall of Force/Ev/W;
   Wall of Stone/Ev/DSW`,
  // 6
  `Arcane Gate/Co/SKW; Blade Barrier/Ev/C; Chain Lightning/Ev/SW; Circle of Death/Ne/SKW; Conjure Fey/Co/DK; Contingency/Ev/W;
   Create Undead/Ne/CKW; Disintegrate/Tr/SW; Drawmij's Instant Summons/Co/W; Eyebite/Ne/BSKW; Find the Path/Di/BCD;
   Flesh to Stone/Tr/KW; Forbiddance/Ab/C; Globe of Invulnerability/Ab/SW; Guards and Wards/Ab/BW; Harm/Ne/C; Heal/Ev/CD;
   Heroes' Feast/Co/CD; Magic Jar/Ne/W; Mass Suggestion/En/BSKW; Move Earth/Tr/DSW; Otiluke's Freezing Sphere/Ev/W;
   Otto's Irresistible Dance/En/BW; Planar Ally/Co/C; Programmed Illusion/Il/BW; Sunbeam/Ev/DSW; Transport via Plants/Co/D;
   True Seeing/Di/BCSKW; Wall of Ice/Ev/W; Wall of Thorns/Co/D; Wind Walk/Tr/D; Word of Recall/Co/C`,
  // 7
  `Conjure Celestial/Co/C; Delayed Blast Fireball/Ev/SW; Divine Word/Ev/C; Etherealness/Tr/BCSKW; Finger of Death/Ne/SKW;
   Fire Storm/Ev/CDS; Forcecage/Ev/BKW; Mirage Arcane/Il/BDW; Mordenkainen's Magnificent Mansion/Co/BW; Mordenkainen's Sword/Ev/BW;
   Plane Shift/Co/CDSKW; Prismatic Spray/Ev/SW; Project Image/Il/BW; Regenerate/Tr/BCD; Resurrection/Ne/BC; Reverse Gravity/Tr/DSW;
   Sequester/Tr/W; Simulacrum/Il/W; Symbol/Ab/BCW; Teleport/Co/BSW`,
  // 8
  `Animal Shapes/Tr/D; Antimagic Field/Ab/CW; Antipathy/Sympathy/En/DW; Clone/Ne/W; Control Weather/Tr/CDW; Demiplane/Co/KW;
   Dominate Monster/En/BSKW; Earthquake/Ev/CDS; Feeblemind/En/BDKW; Glibness/Tr/BK; Holy Aura/Ab/C; Incendiary Cloud/Co/SW;
   Maze/Co/W; Mind Blank/Ab/BW; Power Word Stun/En/BSKW; Sunburst/Ev/DSW; Telepathy/Ev/W; Tsunami/Co/D`,
  // 9
  `Astral Projection/Ne/CKW; Foresight/Di/BDKW; Gate/Co/CSW; Imprisonment/Ab/KW; Mass Heal/Co/C; Meteor Swarm/Ev/SW;
   Power Word Heal/Ev/B; Power Word Kill/En/BSKW; Prismatic Wall/Ab/W; Shapechange/Tr/DW; Storm of Vengeance/Co/D; Time Stop/Tr/SW;
   True Polymorph/Tr/BKW; True Resurrection/Ne/CD; Weird/Il/W; Wish/Co/SW`,
];

/* Ritüel olarak yapılabilen büyüler */
const RITUELLER = new Set(['Alarm', 'Comprehend Languages', 'Detect Magic', 'Detect Poison and Disease', 'Find Familiar', 'Identify',
  'Illusory Script', 'Purify Food and Drink', "Tenser's Floating Disk", 'Unseen Servant', 'Speak with Animals', 'Animal Messenger',
  'Augury', 'Beast Sense', 'Gentle Repose', 'Locate Animals or Plants', 'Magic Mouth', 'Silence', 'Feign Death', "Leomund's Tiny Hut",
  'Meld into Stone', 'Phantom Steed', 'Water Breathing', 'Water Walk', 'Divination', 'Commune', 'Commune with Nature',
  'Contact Other Plane', "Rary's Telepathic Bond", 'Forbiddance']);

/* Konsantrasyon gerektirenlerden sık kullanılanlar (sayfada K işareti için) */
const KONSANTRASYON = new Set(['Bless', 'Bane', 'Faerie Fire', 'Hex', "Hunter's Mark", 'Shield of Faith', 'Entangle', 'Fog Cloud', 'Heroism',
  'Detect Magic', 'Detect Evil and Good', 'Detect Poison and Disease', 'Divine Favor', 'Compelled Duel', 'Ensnaring Strike', 'Searing Smite',
  'Thunderous Smite', 'Wrathful Smite', "Tasha's Hideous Laughter", 'Witch Bolt', 'Expeditious Retreat', 'Protection from Evil and Good',
  'Barkskin', 'Blur', 'Darkness', 'Detect Thoughts', 'Enhance Ability', 'Enlarge/Reduce', 'Flame Blade', 'Flaming Sphere', 'Heat Metal',
  'Hold Person', 'Invisibility', 'Levitate', 'Magic Weapon', 'Moonbeam', 'Pass without Trace', 'Phantasmal Force', 'Ray of Enfeeblement',
  'See Invisibility', 'Silence', 'Spider Climb', 'Spike Growth', 'Suggestion', 'Web', 'Cloud of Daggers', 'Crown of Madness', 'Branding Smite',
  'Beast Sense', 'Alter Self', 'Blindness/Deafness', 'Calm Emotions', 'Bestow Curse', 'Call Lightning', 'Conjure Animals', 'Fear', 'Fly',
  'Gaseous Form', 'Haste', 'Hypnotic Pattern', 'Major Image', 'Slow', 'Sleet Storm', 'Spirit Guardians', 'Stinking Cloud', 'Vampiric Touch',
  'Wind Wall', 'Hunger of Hadar', "Crusader's Mantle", 'Elemental Weapon', 'Aura of Vitality', 'Blinding Smite', 'Banishment', 'Blight',
  'Confusion', 'Dominate Beast', 'Greater Invisibility', 'Polymorph', 'Stoneskin', 'Wall of Fire', 'Fire Shield', 'Hold Monster', 'Cloudkill',
  'Cone of Cold', 'Dominate Person', 'Telekinesis', 'Wall of Force', 'Wall of Stone', 'Insect Plague', 'Animate Objects', 'Conjure Elemental',
  'Scrying', 'Bigby\'s Hand', 'Mass Suggestion', 'Eyebite', 'Disintegrate', 'Globe of Invulnerability', 'True Seeing', 'Wall of Ice',
  'Mordenkainen\'s Sword', 'Reverse Gravity', 'Dominate Monster', 'Shapechange', 'True Polymorph', 'Foresight', 'Ice Storm', 'Grasping Vine',
  'Conjure Woodland Beings', 'Conjure Minor Elementals', 'Staggering Smite', 'Evard\'s Black Tentacles', 'Phantasmal Killer']);

const BUYULER = [];
BUYU_HAM.forEach((blok, seviye) => {
  blok.split(';').map(x => x.trim()).filter(Boolean).forEach(kayit => {
    const parca = kayit.split('/');
    const siniflar = parca.pop();
    const okul = parca.pop();
    const ad = parca.join('/');
    BUYULER.push({ ad, seviye, okul, siniflar, ritual: RITUELLER.has(ad), kons: KONSANTRASYON.has(ad) });
  });
});
const BUYU_BUL = Object.fromEntries(BUYULER.map(b => [b.ad, b]));

/* Büyü ayrıntıları: ad -> [yapılış, menzil, bileşen, süre, açıklama] (spelldesc_*.js dosyalarında doldurulur) */
const BUYU_DETAY = {};
