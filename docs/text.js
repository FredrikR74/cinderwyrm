// Alla texter.
const lang = 'en'; // spelet visas bara på engelska
export const getLang = () => lang;
import { full } from './genes.js';
export const L = (sv, en) => lang === 'sv' ? sv : en;
const pick = o => new Proxy(o, { get: (t, k) => t[k] && t[k][lang === 'sv' ? 0 : 1] });

export const CARD = pick({
  heat: [['Hetare låga', 'Elden gör 30 % mer skada.'], ['Hotter flame', 'Your breath deals 30% more damage.']],
  wide: [['Bredare eld', 'Eldkonen blir bredare och träffar fler.'], ['Wider breath', 'A wider cone that hits more enemies.']],
  reach: [['Längre låga', 'Elden når 20 % längre.'], ['Longer flame', 'Your breath reaches 20% further.']],
  lungs: [['Djupa lungor', 'Du orkar spruta eld 35 % längre.'], ['Deep lungs', 'Keep breathing fire 35% longer.']],
  scale: [['Tåliga fjäll', '35 mer hälsa och 12 % mindre skada.'], ['Tough scales', '35 more health and 12% less damage taken.']],
  wings: [['Snabbare vingar', 'Högre fart och snävare svängar.'], ['Swift wings', 'Fly faster and turn tighter.']],
  jaws: [['Rovkäftar', 'Dyk och svep gör mer skada, byten ger mer hälsa.'], ['Savage jaws', 'Dives and sweeps hit harder, prey heals more.']],
  roar: [['Skräckvrål', 'Fiender omkring dig tappar fattningen.'], ['Dread roar', 'Enemies around you lose their nerve.']],
  ember: [['Eldbest', '15 % hetare eld. Kraft: ett eldklot som exploderar.'], ['Ember beast', '15% hotter fire. Power: an exploding fireball.']],
  storm: [['Stormdrake', '12 % snabbare, elden blir blixtar som hoppar. Kraft: åsknedslag.'], ['Storm dragon', '12% faster, breath becomes chain lightning. Power: thunder strikes.']],
  frost: [['Frostorm', '15 % mer hälsa, elden blir frost som saktar ner. Kraft: frostvåg.'], ['Frost wyrm', '15% more health, breath becomes slowing frost. Power: frost nova.']],
  magma: [['Vulkanhjärta', 'Större eldklot, och elden slungar glöd som exploderar.'], ['Volcano heart', 'Bigger fireballs, and your breath flings exploding embers.']],
  tyrant: [['Rovtyrann', 'Dyk och svep gör 80 % mer skada och byten läker dig mycket mer.'], ['Tyrant', 'Dives and sweeps deal 80% more and prey heals you far more.']],
  thunder: [['Åskkung', 'Dubbelt så många nedslag och fler blixtar som hoppar.'], ['Thunder king', 'Twice the strikes and more chaining lightning.']],
  gale: [['Stormvinge', '18 % snabbare och dyket laddas nästan dubbelt så fort.'], ['Galewing', '18% faster and dives recharge almost twice as fast.']],
  winter: [['Vinterhärskare', 'Större frostvåg, och nedkylda fiender tar 50 % mer skada.'], ['Winter lord', 'Larger nova, and chilled enemies take 50% more damage.']],
  glacier: [['Glaciärpansar', '25 % mer hälsa och 20 % mindre skada.'], ['Glacier armour', '25% more health and 20% less damage taken.']],
});
export const SHOPT = pick({
  egg: [['Drakunge', 'Slåss vid din sida och vaktar nästet.'], ['Wyrmling', 'Fights beside you and guards the nest.']],
  hearth: [['Varm härd', 'Du läker snabbare i nästet.'], ['Warm hearth', 'You heal faster in the nest.']],
  armor: [['Smid pansar', '10 % mindre skada per del.'], ['Forge armour', '10% less damage per piece.']],
  rite: [['Blodsoffer', '15 % starkare eld resten av riket.'], ['Blood rite', '15% stronger breath for the rest of the realm.']],
  troops: [['Trupper', 'Förstärker alla tre vägar direkt.'], ['Reinforce', 'Troops to all three roads at once.']],
  repair: [['Laga', 'Reser era torn och lagar borgen lite.'], ['Repair', 'Raises your towers, mends the castle a bit.']],
});
export const CHIEF = i => [['Rigga Järnkrok', 'Rigga Ironhook'], ['Halvard Enögd', 'One-Eyed Halvard'], ['Tysta Vera', 'Silent Vera'], ['Bröderna Garm', 'The Brothers Garm'], ['Askmor', 'Mother Ash'], ['Ulv Drakben', 'Ulv Dragonbone']][i][lang === 'sv' ? 0 : 1];
export const REALM = pick({
  green: [['Grönmark', 'Skuggdraken', 'Du kläcktes i askan efter ett krig som ingen minns början på. Nu brinner Grönmark igen, och en annan drake har redan valt sin sida.'], ['Greenmark', 'The Shadow Dragon', 'You hatched in the ashes of a war no one remembers starting. Greenmark burns again, and another dragon has already picked a side.']],
  snow: [['Frostfjäll', 'Bergjätten', 'Trummorna har väckt något under isen. Bergjätten går rakt mot borgen, och ingen mur har stoppat den.'], ['Frostfell', 'The Mountain Giant', 'The drums woke something beneath the ice. The Mountain Giant walks straight for the castle, and no wall has ever stopped it.']],
  desert: [['Solöken', 'Drakjägarkungen', 'Här säljs drakfjäll på torget. Drakjägarkungen saknar bara ett rött skinn i sin samling.'], ['Sunwaste', 'The Hunter King', 'Dragon scales are sold in the market here. The Hunter King lacks only one hide in his collection.']],
  isles: [['Skärvhavet', 'Sjöormen', 'Skeppen som skulle föra hem soldaterna kom aldrig fram. Något stort vänder sig i djupet.'], ['Shardsea', 'The Sea Serpent', 'The ships meant to carry the soldiers home never arrived. Something vast is turning in the deep.']],
  volcano: [['Askberget', 'Askkejsaren', 'Alla krig började här, med den första draken. Askkejsaren vaktar elden du föddes ur, och den lämnar inte ifrån sig den.'], ['Ashmount', 'The Ash Emperor', 'Every war began here, with the first dragon. The Ash Emperor guards the fire you were born from, and will not give it up.']],
});
export const twist = k => ({ green: L('Ett stort rike med sju landskap att befria innan huvudborgen faller. Räkna med flera spelstunder.', 'A vast realm: free its lands before the capital can fall. Expect several sittings.'), snow: L('Kylan gör alla trupper långsammare.', 'The cold slows all troops.'), desert: L('Drakjägarna är på jakt oftare här.', 'Dragon hunters are on the prowl more often here.'), isles: L('Smala vägar med vatten överallt.', 'Narrow roads with water everywhere.'), volcano: L('Vulkanen regnar lava. Håll dig borta från de röda ringarna.', 'The volcano rains lava. Stay clear of the red rings.') })[k];

export const MODT = pick({
  night: [['Evig natt', 'Bågskyttar och torn ser dig på kortare håll.'], ['Endless night', 'Archers and towers spot you at shorter range.']],
  goldrush: [['Guldrus', 'Dubbelt så mycket guld, och dubbelt så många drakjägare.'], ['Gold rush', 'Twice the gold, and twice the dragon hunters.']],
  twins: [['Två herrar', 'När den första bossen faller kommer en till.'], ['Two masters', 'When the first boss falls, another arrives.']],
  hordes: [['Stora arméer', 'Båda sidor skickar fler trupper.'], ['Great armies', 'Both sides field more troops.']],
  mages: [['Magikernas krig', 'Varje trupp har magiker med sig.'], ['War of mages', 'Every warband brings mages.']],
  brittle: [['Spruckna murar', 'Alla byggnader tål mindre.'], ['Cracked walls', 'All buildings are weaker.']],
  wildlands: [['Vildmarken vaknar', 'Troll eller vyverner vaktar varje kista.'], ['The wilds awaken', 'Trolls or wyverns guard every chest.']],
  storm: [['Åskväder', 'Du flyger fortare i vinden, men blixten slår ner i de röda ringarna.'], ['Thunderstorm', 'The wind speeds you up, but lightning strikes the red rings.']],
  steel: [['Stålklädda', 'Soldaterna tål mycket mer.'], ['Clad in steel', 'Soldiers are far tougher.']],
  fog: [['Dimma', 'Ingen ser långt, inte heller bågskyttarna.'], ['Fog', 'No one sees far, archers included.']],
});
export const RELT = pick({
  ember: [['Glödhjärta', 'Dyk antänder marken framför dig.'], ['Emberheart', 'Dives set the ground ahead ablaze.']],
  gold: [['Guldblod', 'Varje mynt du plockar läker dig.'], ['Goldblood', 'Every coin you pick up heals you.']],
  fang: [['Blodtand', 'Du läker när du gör skada.'], ['Bloodfang', 'Dealing damage heals you.']],
  feather: [['Stormfjäder', '15 % snabbare, och dyket laddas fortare.'], ['Stormfeather', '15% faster, and dives recharge sooner.']],
  titan: [['Titanfjäll', '80 mer hälsa, men lite långsammare.'], ['Titan scale', '80 more health, but slightly slower.']],
  hunger: [['Hungersten', 'Varje fälld fiende ger dig ny eld.'], ['Hungerstone', 'Every kill refills some breath.']],
  horn: [['Krigshorn', 'Riket du slåss för får starkare trupper.'], ['War horn', 'The realm you fight for fields stronger troops.']],
  cutter: [['Kedjebrytare', 'Nät och harpuner biter inte på dig.'], ['Chainbreaker', 'Nets and harpoons cannot hold you.']],
  moon: [['Månägg', 'En gång per rike reser du dig när du borde ha stupat.'], ['Moon egg', 'Once per realm you rise when you should have fallen.']],
  greed: [['Girighetens mynt', '50 % mer guld, men du tar 15 % mer skada.'], ['Coin of greed', '50% more gold, but you take 15% more damage.']],
  glass: [['Glasöga', '40 % starkare eld, men 25 % mindre hälsa.'], ['Glass eye', '40% stronger breath, but 25% less health.']],
  clock: [['Timglas', 'Din kraft laddas en tredjedel fortare.'], ['Hourglass', 'Your power recharges a third faster.']],
  bane: [['Jättedräpare', '35 % mer skada mot bossar och byggnader.'], ['Giantbane', '35% more damage to bosses and buildings.']],
  thorn: [['Törnfjäll', 'Den närmaste fienden får skada när du träffas.'], ['Thorn scales', 'The nearest enemy is hurt when you are hit.']],
});
export const TRAITT = pick({
  thick: [['Tjockhudad', '30 mer hälsa'], ['Thick-skinned', '30 more health']], hot: [['Hetblodig', '12 % starkare eld'], ['Hot-blooded', '12% stronger breath']], swift: [['Snabbvingad', '8 % snabbare'], ['Swift-winged', '8% faster']],
  lungs: [['Djupandad', 'elden återhämtar sig fortare'], ['Deep-breathing', 'breath recovers faster']], greedy: [['Guldnäst', '25 % mer guld'], ['Gold-nosed', '25% more gold']], roar: [['Född vrålare', 'har skräckvrålet från början'], ['Born roarer', 'knows the dread roar from birth']],
  wise: [['Läraktig', '15 % mer erfarenhet'], ['Quick learner', '15% more experience']], mend: [['Snabbläkt', 'läker fort utanför strid'], ['Fast healer', 'heals quickly out of combat']], diver: [['Störtdykare', 'dyket laddas fortare'], ['Plunger', 'dives recharge faster']], hunter: [['Jägarnas skräck', '60 % mer skada mot drakjägare'], ['Hunters\' dread', '60% more damage to dragon hunters']],
});
const LOOKT = {
  coat: { black: ['svarta fjäll', 'black scales'], blood: ['blodröda fjäll', 'blood-red scales'], gold: ['gyllene fjäll', 'golden scales'], green: ['skogsgröna fjäll', 'forest-green scales'], bronze: ['bronsfjäll', 'bronze scales'], blue: ['mörkblå fjäll', 'dark blue scales'], silver: ['silverfjäll', 'silver scales'], brown: ['jordbruna fjäll', 'earth-brown scales'], white: ['benvita fjäll', 'bone-white scales'], wine: ['vinröda fjäll', 'wine-red scales'] },
  under: { same: null, cream: ['ljus buk', 'a pale belly'], ember: ['glödande buk', 'an ember belly'], ash: ['askgrå buk', 'an ash-grey belly'] },
  marks: { none: null, marked: ['tecknad hud', 'a patterned hide'] },
  horns: { sweep: ['svepande horn', 'swept horns'], ram: ['bagghorn', 'ram horns'], crown: ['hornkrona', 'a crown of horns'], antler: ['hjorthorn', 'antlers'], bull: ['tjurhorn', 'bull horns'], nose: ['noshorn', 'a nose horn'], stub: ['små hornknoppar', 'horn buds'] },
  snout: { classic: null, long: ['lång nos', 'a long snout'], short: ['trubbig nos', 'a blunt snout'], beak: ['näbb', 'a beak'] },
  teeth: { hidden: null, fangs: ['huggtänder', 'fangs'], under: ['underbett', 'an underbite'], jagged: ['krokodilgap', 'a crocodile grin'] },
  crest: { spikes: ['ryggtaggar', 'back spikes'], sail: ['ryggsegel', 'a back sail'], plates: ['ryggplåtar', 'back plates'], mane: ['man', 'a mane'], smooth: ['slät rygg', 'a smooth back'] },
  tail: { whip: ['pisksvans', 'a whip tail'], fan: ['pisksvans', 'a whip tail'], spade: ['spjutsvans', 'a spear tail'], thorns: ['taggsvans', 'a thorn tail'], scythe: ['liesvans', 'a scythe tail'], club: ['liesvans', 'a scythe tail'], fork: ['kluven svans', 'a forked tail'] },
  wings: { bat: null, swift: ['smala vingar', 'narrow wings'], broad: ['breda vingar', 'broad wings'], ragged: ['fransiga vingar', 'ragged wings'], round: ['rundade vingar', 'rounded wings'] },
  frill: { none: null, fan: ['kindfenor', 'cheek fins'], beard: ['skägg', 'a beard'], whiskers: ['käkspröt', 'jaw spines'] },
  finish: { scale: null, matte: null, metal: ['metallglans', 'a metal sheen'], pearl: ['pärlemorglans', 'a pearl sheen'] },
};
export const looks = q => { const d = full(q), i = lang === 'sv' ? 0 : 1, l = Object.keys(LOOKT).map(k => LOOKT[k][d[k][0]]?.[i]).filter(Boolean), t = l.length > 1 ? l.slice(0, -1).join(', ') + L(' och ', ' and ') + l.at(-1) : l[0]; return t[0].toUpperCase() + t.slice(1) + '.'; };
export const hidden = (q, n = 2) => { const d = full(q), i = lang === 'sv' ? 0 : 1; return Object.keys(LOOKT).filter(k => d[k][0] !== d[k][1]).map(k => LOOKT[k][d[k][1]]?.[i]).filter(Boolean).slice(0, n).join(L(' och ', ' and ')); };

// ---- det stora riket ----
export const REGT = pick({
  home: [['Hemmarken', 'Grönmark tillhör dig här'], ['The Homelands', 'Safe ground']],
  plains: [['Gyllenslätten', 'Järnriddaren Bror', 'Bränn arméns förråd'], ['The Golden Plains', 'Bror the Iron Knight', 'Burn the army\'s supplies']],
  forest: [['Mörkskogen', 'Spindelmodern', 'Bränn spindelbona'], ['The Darkwood', 'The Spider Mother', 'Burn the spider dens']],
  coast: [['Vrakkusten', 'Stormskriket', 'Sänk flottan i viken'], ['The Wreck Coast', 'Stormshriek', 'Sink the fleet in the bay']],
  marsh: [['Sorgträsket', 'Dimdrottningen', 'Fäll väktarna och krossa obeliskerna'], ['The Mourning Marsh', 'The Mist Queen', 'Slay the keepers and shatter the obelisks']],
  mine: [['Gruvbergen', 'Bergmalaren', 'För vagnarna genom passet'], ['The Mine Hills', 'The Grinder', 'Bring the wagons through the pass']],
  frost: [['Frostkammen', 'Rimgrimma', 'Tänd alla vårdkasar innan de slocknar'], ['The Frost Ridge', 'Rimegrim', 'Light every beacon before they die out']],
  heath: [['Askheden', 'Askfursten', 'Vinn duellen mot draken Rödskäran'], ['The Ash Heath', 'The Ash Prince', 'Win the duel with the dragon Redscythe']],
  capital: [['Huvudborgen', '', 'Riv tornen, bränn borgen och fäll härskaren'], ['The Capital', '', 'Raze the towers, burn the castle, slay the ruler']],
});
export const REGLORD = (k, i) => REGT[k][i];
export const DUELN = () => L('Rödskäran', 'Redscythe');
export const MUTT = pick({ swift: ['snabb', 'swift'], giant: ['jättelik', 'giant'], molten: ['glödande', 'molten'], leech: ['blodsugande', 'leeching'], armored: ['bepansrad', 'armoured'], split: ['delar sig', 'splitting'], storm: ['stormkallare', 'stormcaller'], frost: ['iskall', 'freezing'], volley: ['flerskytt', 'multishot'] });
export const UNITT = pick({ soldier: ['Krigare', 'Warrior'], archer: ['Bågskytt', 'Archer'], ballista: ['Ballista', 'Ballista'], mage: ['Magiker', 'Mage'], spider: ['Jättespindel', 'Giant spider'], harpy: ['Harpya', 'Harpy'], golem: ['Stengolem', 'Stone golem'], wraith: ['Gast', 'Wraith'], troll: ['Bergatroll', 'Mountain troll'], wyvern: ['Vild vyvern', 'Wild wyvern'], hunter: ['Drakjägare', 'Dragon hunter'] });
const FOE = [['Benknäckaren', 'Bonebreaker'], ['Gråtanden', 'Greytooth'], ['Skuggklon', 'Shadowclaw'], ['Askätaren', 'Asheater'], ['Den tomögde', 'Hollow-Eye'], ['Blodsången', 'Bloodsong'], ['Tornrivaren', 'Towerbane'], ['Kråkkungen', 'The Crow King'], ['Järnkäften', 'Ironmaw'], ['Nattvrålet', 'Nighthowl'], ['Likviskaren', 'Corpsewhisper'], ['Sotgastern', 'Sootfiend'], ['Klyvaren', 'The Cleaver'], ['Röda änkan', 'The Red Widow'], ['Domslutet', 'Doomfall'], ['Rostbroder', 'Rustbrother']];
export const foeName = u => FOE[(u.nm || 0) % FOE.length][lang === 'sv' ? 0 : 1];

// ---- föremålen ----
export const RARITY = pick([['Vanlig', 'Common'], ['Magisk', 'Magic'], ['Sällsynt', 'Rare'], ['Legendarisk', 'Legendary']]);
export const SLOTT = pick({ crown: ['Krona', 'Crown'], heart: ['Hjärta', 'Heart'], amulet: ['Amulett', 'Amulet'], wing: ['Vingar', 'Wings'], claw: ['Klor', 'Claws'], tail: ['Svans', 'Tail'] });
const KIND = { crown: [['Hornring', 'Horn ring'], ['Hornkrona', 'Horn crown'], ['Härskarkrona', 'Sovereign crown']], heart: [['Glödsten', 'Ember stone'], ['Eldhjärta', 'Fire heart'], ['Solhjärta', 'Sun heart']], amulet: [['Benamulett', 'Bone amulet'], ['Runamulett', 'Rune amulet'], ['Stjärnamulett', 'Star amulet']], wing: [['Läderspännen', 'Leather straps'], ['Vingstål', 'Wing steel'], ['Stormvingar', 'Storm wings']], claw: [['Järnklor', 'Iron claws'], ['Stålklor', 'Steel claws'], ['Drakbanans klor', 'Dragonbane claws']], tail: [['Svansring', 'Tail ring'], ['Svanspansar', 'Tail armour'], ['Titansvans', 'Titan tail']] };
const OF = { fire: ['glöd', 'embers'], hp: ['liv', 'life'], armor: ['järn', 'iron'], speed: ['vind', 'wind'], reach: ['horisonten', 'the horizon'], crit: ['vrede', 'wrath'], dive: ['falken', 'the falcon'], breath: ['långa lågor', 'long flames'], leech: ['blod', 'blood'], cool: ['iver', 'haste'], gold: ['girighet', 'greed'], xp: ['visdom', 'wisdom'], luck: ['lycka', 'fortune'] };
const LEG = [['Askviskaren', 'Ashwhisper'], ['Natthjärtat', 'Nightheart'], ['Kungadråparen', 'Kingslayer'], ['Den sista gryningen', 'The Last Dawn'], ['Sorgebrand', 'Griefblaze'], ['Världsätaren', 'Worldeater'], ['Drottningens löfte', 'The Queen\'s Oath'], ['Tusen askor', 'Thousand Ashes'], ['Evig hunger', 'Endless Hunger'], ['Himlarnas fall', 'Skyfall']];
export const itemName = it => { const i = lang === 'sv' ? 0 : 1; return it.r === 3 ? LEG[it.n % LEG.length][i] : KIND[it.s][it.l < 9 ? 0 : it.l < 20 ? 1 : 2][i] + (it.r ? (i ? ' of ' : ' av ') + OF[it.a[0][0]][i] : ''); };
const dec = v => lang === 'sv' ? String(v).replace('.', ',') : String(v);
export const affix = (k, v) => { v = dec(v); return ({ fire: L(`+${v} % eld`, `+${v}% fire`), hp: L(`+${v} hälsa`, `+${v} health`), armor: L(`${v} % mindre skada`, `${v}% less damage`), speed: L(`+${v} % fart`, `+${v}% speed`), reach: L(`+${v} % räckvidd`, `+${v}% reach`), crit: L(`+${v} % kritisk skada`, `+${v}% critical damage`), dive: L(`+${v} % dykskada`, `+${v}% dive damage`), breath: L(`+${v} % eldtid`, `+${v}% breath`), leech: L(`${v} % av skadan läker`, `${v}% of damage heals`), cool: L(`${v} % kortare väntan`, `${v}% shorter cooldowns`), gold: L(`+${v} % guld`, `+${v}% gold`), xp: L(`+${v} % erfarenhet`, `+${v}% experience`), luck: L(`+${v} % bättre byten`, `+${v}% better loot`) })[k]; };
