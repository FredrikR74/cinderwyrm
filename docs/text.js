// Every word the player sees. Voice: short, direct, a little grim.
import { full } from './genes.js';

export const CARD = {
  heat: ['Hotter Flames', '+30% fire damage.'], wide: ['Wider Breath', 'Your fire fans out and hits more enemies.'], reach: ['Long Flame', 'Your fire reaches 20% farther.'], lungs: ['Deep Lungs', 'Breathe fire 35% longer.'],
  scale: ['Hardened Scales', '+35 health. Take 12% less damage.'], wings: ['Swift Wings', 'Fly faster and turn tighter.'], jaws: ['Savage Bite', 'Dives hit harder, and every kill heals you more.'], roar: ['Terrifying Roar', 'Send nearby enemies running.'],
  ember: ['Ember Drake', '+15% fire damage. Power: hurl an exploding fireball.'], storm: ['Storm Drake', '12% faster. Your breath turns to chain lightning. Power: call down thunder.'], frost: ['Frost Wyrm', '+15% health. Your breath freezes and slows. Power: a wave of ice.'],
  magma: ['Heart of Magma', 'Bigger fireballs, and your breath spits exploding embers.'], tyrant: ['Tyrant', 'Dives deal 80% more damage, and kills heal you far more.'], thunder: ['Thunderlord', 'Twice as many lightning strikes, and longer chains.'],
  gale: ['Galewing', '18% faster, and Dive recharges almost twice as fast.'], winter: ['Winterlord', 'A bigger ice wave. Chilled enemies take 50% more damage.'], glacier: ['Glacial Armor', '+25% health. Take 20% less damage.'],
};
export const SHOPT = {
  egg: ['Hatch a Wyrmling', 'Fights at your side and grows up with you.'], hearth: ['Stoke the Hearth', 'Heal faster in your nest.'], armor: ['Forge Armor', 'Take 10% less damage per piece.'],
  rite: ['Blood Rite', '+15% fire damage until this realm is won.'], troops: ['Call Reinforcements', 'Send fresh troops down all three roads.'], repair: ['Rebuild', 'Raise fallen towers and patch up the castle.'],
};
export const CHIEF = i => ['Ragna Ironhook', 'Halvard One-Eye', 'Silent Vera', 'The Garm Brothers', 'Mother Ash', 'Ulf Dragonbone'][i];
export const REALM = {
  green: ['Greenmark', 'The Shadow Dragon', 'You hatched in the ashes of a war nobody remembers starting. Greenmark is burning again, and another dragon has already chosen a side.'],
  snow: ['Frostfell', 'The Mountain Giant', 'The war drums woke something under the ice. Now the Mountain Giant is marching on the castle, and no wall has ever stopped it.'],
  desert: ['Sunwaste', 'The Hunter King', 'They sell dragon scales in the market here. The Hunter King has one of every color. Except yours.'],
  isles: ['Shardsea', 'The Sea Serpent', 'The ships that were meant to bring the soldiers home never made it. Something huge is moving in the deep.'],
  volcano: ['Ashmount', 'The Ash Emperor', 'Every war began here, with the first dragon. The Ash Emperor guards the fire you were born from, and he won\'t give it up.'],
};
export const twist = k => ({ green: 'A huge realm. Free its lands one by one, then storm the castle.', snow: 'The cold slows every soldier.', desert: 'Dragon hunters strike more often here.', isles: 'Narrow roads, deep water on every side.', volcano: 'It rains lava. Stay out of the red circles.' })[k];
export const MODT = {
  night: ['Endless Night', 'Archers and towers can\'t see as far.'], goldrush: ['Gold Rush', 'Twice the gold, twice the dragon hunters.'], twins: ['Two Masters', 'Kill the first boss and a second one shows up.'], hordes: ['Great Armies', 'Both sides send more troops.'],
  mages: ['War of the Mages', 'Every warband brings a mage.'], brittle: ['Crumbling Walls', 'All buildings are weaker.'], wildlands: ['Beasts Awake', 'A troll or wyvern guards every chest.'], storm: ['Thunderstorm', 'You fly faster, but lightning strikes inside the red circles.'],
  steel: ['Clad in Steel', 'Soldiers are much tougher.'], fog: ['Thick Fog', 'Nobody can see far, archers included.'],
};
export const RELT = {
  ember: ['Emberheart', 'Dives set the ground on fire.'], gold: ['Goldblood', 'Every coin you pick up heals you.'], fang: ['Bloodfang', 'Dealing damage heals you.'], feather: ['Stormfeather', '15% faster, and Dive recharges sooner.'], titan: ['Titan Scale', '+80 health, but slightly slower.'],
  hunger: ['Hungerstone', 'Every kill restores some breath.'], horn: ['War Horn', 'Your allies fight harder.'], cutter: ['Chainbreaker', 'Nets and harpoons can\'t hold you.'], moon: ['Moon Egg', 'Once per realm, you rise again instead of falling.'], greed: ['Coin of Greed', '+50% gold, but you take 15% more damage.'],
  glass: ['Glass Eye', '+40% fire damage, but 25% less health.'], clock: ['Hourglass', 'Your power recharges a third faster.'], bane: ['Giantbane', '+35% damage to bosses and buildings.'], thorn: ['Thornscale', 'Whoever is nearest gets hurt when you do.'],
};
export const TRAITT = {
  thick: ['Thick-skinned', '+30 health'], hot: ['Hot-blooded', '+12% fire damage'], swift: ['Swift', '8% faster'], lungs: ['Deep breather', 'breath recovers faster'], greedy: ['Greedy', '+25% gold'], roar: ['Born to roar', 'starts with Terrifying Roar'],
  wise: ['Quick learner', '+15% experience'], mend: ['Fast healer', 'heals quickly out of combat'], diver: ['Diver', 'Dive recharges faster'], hunter: ['Hunter\'s bane', '+60% damage to dragon hunters'],
};
const LOOKT = {
  coat: { black: 'black scales', blood: 'blood-red scales', gold: 'golden scales', green: 'forest-green scales', bronze: 'bronze scales', blue: 'midnight-blue scales', silver: 'silver scales', brown: 'earth-brown scales', white: 'bone-white scales', wine: 'wine-red scales' },
  under: { cream: 'a pale belly', ember: 'a glowing belly', ash: 'an ash-gray belly' }, marks: { marked: 'a patterned hide' },
  horns: { sweep: 'swept-back horns', ram: 'ram\'s horns', crown: 'a crown of horns', antler: 'antlers', bull: 'bull\'s horns', nose: 'a horned nose', stub: 'budding horns' },
  snout: { long: 'a long snout', short: 'a blunt snout', beak: 'a beak' }, teeth: { fangs: 'long fangs', under: 'an underbite', jagged: 'a crocodile grin' },
  crest: { spikes: 'a spiked back', sail: 'a sail on its back', plates: 'armored plates', mane: 'a mane', smooth: 'a smooth back' },
  tail: { whip: 'a whip tail', fan: 'a whip tail', spade: 'a spear tail', thorns: 'a thorned tail', scythe: 'a scythe tail', club: 'a scythe tail', fork: 'a forked tail' },
  wings: { swift: 'narrow wings', broad: 'broad wings', ragged: 'ragged wings', round: 'rounded wings' }, frill: { fan: 'cheek fins', beard: 'a beard', whiskers: 'jaw spines' }, finish: { metal: 'a metallic sheen', pearl: 'a pearly sheen' },
};
export const looks = q => { const d = full(q), l = Object.keys(LOOKT).map(k => LOOKT[k][d[k][0]]).filter(Boolean), t = l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0]; return t[0].toUpperCase() + t.slice(1) + '.'; };
export const hidden = (q, n = 2) => { const d = full(q); return Object.keys(LOOKT).filter(k => d[k][0] !== d[k][1]).map(k => LOOKT[k][d[k][1]]).filter(Boolean).slice(0, n).join(' and '); };

// ---- the big realm ----
// name, lord, what to do, how the task is counted, what the side camps are
export const REGT = {
  home: ['Homelands', '', '', '', 'Burn the raider camps'],
  plains: ['Golden Plains', 'Ser Brannoc', 'Destroy the supply depots', 'They\'re packed with powder. Throw a boulder at one!', 'Burn the war camps'],
  forest: ['Darkwood', 'The Broodmother', 'Collapse the spider dens', 'Fire barely scratches them. Dive to cave them in.', 'Clear the harpy roosts'],
  coast: ['Wreck Coast', 'Stormshriek', 'Sink the war fleet', 'Their cannons are on the sides. Attack from behind!', 'Burn the raider camps'],
  marsh: ['Mourning Marsh', 'The Mist Queen', 'Kill the dragon Redscythe', 'She rules the fog, and no one reaches the fort while she lives.', 'Burn the witch camps'],
  mine: ['Ironhills', 'The Grinder', 'Escort the siege wagons', 'Walk them through the pass and they\'ll break the gate.', 'Burn the war camps'],
  frost: ['Frostridge', 'Old Rimejaw', 'Light every beacon', 'Each one burns for a minute. Be quick!', 'Clear the harpy roosts'],
  heath: ['Ashen Heath', 'The Ash Prince', 'Shatter the obelisks', 'Fire can\'t touch them. Fly close and lure their own lightning into them.', 'Burn the cult camps'],
  capital: ['Capital', '', '', '', 'Burn the war camps'],
};
// Det man får för gott när ett landskap blir fritt
export const GIFT = {
  plains: ['Powder Boulders', 'Boulders you throw explode in a wide blast.'], forest: ['Silkwing', 'Your dive slows every enemy around you.'], coast: ['Seahawk', 'Your dive is ready much sooner.'], marsh: ['Mistform', 'When you\'re nearly dead, you turn to mist and can\'t be hurt for 3 seconds.'],
  mine: ['Earthshaker', 'Diving into an enemy sends out a shockwave.'], frost: ['Cold Snap', 'Staggering a boss freezes nearby enemies and keeps it down longer.'], heath: ['Wildfire', 'Enemies you kill can burst into flames.'],
};
export const GRIP = { depot: 'Throw a boulder at it', den: 'Dive into it', ship: 'Attack from behind', obelisk: 'Lure its lightning into it' };
export const DUELN = () => 'Redscythe';
export const SITET = { depot: 'Supply Depot', den: 'Spider Den', obelisk: 'Obelisk', ship: 'Warship', beacon: 'Frozen Beacon', camp: 'Enemy Camp', roost: 'Harpy Roost' };
export const MUTT = { swift: 'Swift', giant: 'Giant', molten: 'Molten', leech: 'Vampiric', armored: 'Armored', split: 'Splits when killed', storm: 'Stormcaller', frost: 'Freezing', volley: 'Triple shot' };
export const UNITT = { soldier: 'Warrior', archer: 'Archer', ballista: 'Ballista', mage: 'Mage', spider: 'Giant Spider', harpy: 'Harpy', golem: 'Stone Golem', wraith: 'Wraith', troll: 'Mountain Troll', wyvern: 'Wild Wyvern', hunter: 'Dragon Hunter' };
const FOE = ['Bonebreaker', 'Greytooth', 'Shadowclaw', 'Asheater', 'Hollow-Eye', 'Bloodsong', 'Towerbane', 'The Crow King', 'Ironmaw', 'Nighthowl', 'Corpsewhisper', 'Sootfiend', 'The Cleaver', 'The Red Widow', 'Doomfall', 'Rustbrother'];
export const foeName = u => FOE[(u.nm || 0) % FOE.length];

// ---- gear ----
export const RARITY = ['Common', 'Magic', 'Rare', 'Legendary'];
export const SLOTT = { crown: 'Crown', heart: 'Heart', amulet: 'Amulet', wing: 'Wings', claw: 'Claws', tail: 'Tail' };
const KIND = { crown: ['Horn Ring', 'Horned Crown', 'Sovereign Crown'], heart: ['Ember Stone', 'Fireheart', 'Sunheart'], amulet: ['Bone Amulet', 'Rune Amulet', 'Star Amulet'], wing: ['Leather Wingstraps', 'Steel Wingblades', 'Storm Wingblades'], claw: ['Iron Talons', 'Steel Talons', 'Dragonbane Talons'], tail: ['Tail Ring', 'Tail Guard', 'Titan Tail'] };
const OF = { fire: 'Embers', hp: 'the Bear', armor: 'Iron', speed: 'the Wind', reach: 'the Horizon', crit: 'Wrath', dive: 'the Falcon', breath: 'the Bellows', leech: 'Blood', cool: 'Haste', gold: 'Greed', xp: 'Wisdom', luck: 'Fortune' };
const LEG = ['Ashwhisper', 'Nightheart', 'Kingslayer', 'Last Dawn', 'Griefblaze', 'Worldeater', 'The Queen\'s Oath', 'Thousand Ashes', 'Endless Hunger', 'Skyfall'];
export const itemName = it => it.r === 3 ? LEG[it.n % LEG.length] : KIND[it.s][it.l < 9 ? 0 : it.l < 20 ? 1 : 2] + (it.r ? ' of ' + OF[it.a[0][0]] : '');
export const affix = (k, v) => ({ fire: `+${v}% fire damage`, hp: `+${v} health`, armor: `${v}% less damage taken`, speed: `+${v}% speed`, reach: `+${v}% range`, crit: `+${v}% to all damage`, dive: `+${v}% dive damage`, breath: `+${v}% breath`, leech: `Heal for ${v}% of damage dealt`, cool: `${v}% faster recharge`, gold: `+${v}% gold`, xp: `+${v}% experience`, luck: `+${v}% better loot` })[k];
export const STATT = { fire: 'Fire damage', hp: 'Health', guard: 'Damage blocked', speed: 'Speed', reach: 'Range', dive: 'Dive damage', breath: 'Breath time', cool: 'Power recharge', leech: 'Life steal', gold: 'Bonus gold', xp: 'Bonus experience', luck: 'Better loot' };

export const STAGET = ['Wyrmling', 'Young Drake', 'Adult Drake'];
export const ROLET = {
  guardian: ['Guardian', 'Built like a wall. Soaks up a quarter of every hit you take.', 'As an adult, blocks one big hit completely.'],
  hunter: ['Hunter', 'Fast and vicious. Goes after archers and ballistas first.', 'As an adult, dives on its prey.'],
  mystic: ['Mystic', 'Glows with old magic. Slowly heals you and slows enemies down.', 'As an adult, patches you up when you\'re badly hurt.'],
};
