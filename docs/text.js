// Alla texter på svenska och engelska.
let lang = 'sv'; try { lang = localStorage.getItem('cinderwyrm-lang') || (/^(sv|nb|nn|da)/i.test(navigator.language) ? 'sv' : 'en'); } catch { }
export const getLang = () => lang;
export const setLang = l => { lang = l; document.documentElement.lang = l; try { localStorage.setItem('cinderwyrm-lang', l); } catch { } };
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
  egg: [['Kläck ett ägg', 'En drakunge som slåss vid din sida och försvarar nästet mot tjuvar.'], ['Hatch an egg', 'A wyrmling that fights beside you and defends the nest from thieves.']],
  hearth: [['Varm härd', 'Du läker snabbare i nästet.'], ['Warm hearth', 'You heal faster in the nest.']],
  wall: [['Taggmur', 'Skadar tjuvar vid nästet, och de får med sig mindre guld.'], ['Spike wall', 'Hurts thieves at the nest, and they carry off less gold.']],
  guard: [['Nästvakter', 'Bågskyttar som skjuter på alla som kommer nära.'], ['Nest guards', 'Archers that shoot anyone who comes close.']],
  troops: [['Köp förstärkningar', 'En stor styrka marscherar direkt på alla tre vägar.'], ['Buy reinforcements', 'A large force marches at once on all three roads.']],
  repair: [['Laga försvaret', 'Bygger upp era torn och lagar en del av borgen.'], ['Repair defences', 'Rebuilds your towers and mends part of the castle.']],
});
export const CHIEF = i => [['Rigga Järnkrok', 'Rigga Ironhook'], ['Halvard Enögd', 'One-Eyed Halvard'], ['Tysta Vera', 'Silent Vera'], ['Bröderna Garm', 'The Brothers Garm'], ['Askmor', 'Mother Ash'], ['Ulv Drakben', 'Ulv Dragonbone']][i][lang === 'sv' ? 0 : 1];
export const REALM = pick({
  green: [['Grönmark', 'Skuggdraken', 'Du kläcktes i askan efter ett krig som ingen minns början på. Nu brinner Grönmark igen, och en annan drake har redan valt sin sida.'], ['Greenmark', 'The Shadow Dragon', 'You hatched in the ashes of a war no one remembers starting. Greenmark burns again, and another dragon has already picked a side.']],
  snow: [['Frostfjäll', 'Bergjätten', 'Trummorna har väckt något under isen. Bergjätten går rakt mot borgen, och ingen mur har stoppat den.'], ['Frostfell', 'The Mountain Giant', 'The drums woke something beneath the ice. The Mountain Giant walks straight for the castle, and no wall has ever stopped it.']],
  desert: [['Solöken', 'Drakjägarkungen', 'Här säljs drakfjäll på torget. Drakjägarkungen saknar bara ett rött skinn i sin samling.'], ['Sunwaste', 'The Hunter King', 'Dragon scales are sold in the market here. The Hunter King lacks only one hide in his collection.']],
  isles: [['Skärvhavet', 'Sjöormen', 'Skeppen som skulle föra hem soldaterna kom aldrig fram. Något stort vänder sig i djupet.'], ['Shardsea', 'The Sea Serpent', 'The ships meant to carry the soldiers home never arrived. Something vast is turning in the deep.']],
  volcano: [['Askberget', 'Askkejsaren', 'Alla krig började här, med den första draken. Askkejsaren vaktar elden du föddes ur, och den lämnar inte ifrån sig den.'], ['Ashmount', 'The Ash Emperor', 'Every war began here, with the first dragon. The Ash Emperor guards the fire you were born from, and will not give it up.']],
});
export const twist = k => ({ green: '', snow: L('Kylan gör alla trupper långsammare.', 'The cold slows all troops.'), desert: L('Drakjägarna är på jakt oftare här.', 'Dragon hunters are on the prowl more often here.'), isles: L('Smala vägar med vatten överallt.', 'Narrow roads with water everywhere.'), volcano: L('Vulkanen regnar lava. Håll dig borta från de röda ringarna.', 'The volcano rains lava. Stay clear of the red rings.') })[k];
