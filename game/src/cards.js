// Card, relic and potion data for Ember Deck.
// A card definition is plain numbers; combat.js interprets the fields:
//   dmg/hits  damage per hit and how many hits (aoe: hits every enemy)
//   block     block gained        draw     cards drawn
//   energy    energy gained       burn     burn stacks applied
//   vuln/weak status applied      strength permanent strength (powers)
//   ward      block every turn    heal     HP restored
//   special   named one-off effect handled in combat.js
//   up        the upgraded numbers, merged over the base at a rest site

export const CARD_LIBRARY = {
  // --- starter deck ---
  strike:    { name: 'Strike',        cost: 1, type: 'attack', rarity: 'starter', icon: '⚔', dmg: 6,  up: { dmg: 9 } },
  defend:    { name: 'Defend',        cost: 1, type: 'skill',  rarity: 'starter', icon: '⛨', block: 5, up: { block: 8 } },
  kindle:    { name: 'Kindle',        cost: 1, type: 'skill',  rarity: 'starter', icon: '♨', burn: 4, up: { burn: 6 } },
  quickstep: { name: 'Quickstep',     cost: 1, type: 'skill',  rarity: 'starter', icon: '»', draw: 2, up: { draw: 3 } },

  // --- common ---
  cinderCut: { name: 'Cinder Cut',    cost: 1, type: 'attack', rarity: 'common', icon: '⚔', dmg: 7, burn: 1, up: { dmg: 10, burn: 2 } },
  ironGuard: { name: 'Iron Guard',    cost: 1, type: 'skill',  rarity: 'common', icon: '⛨', block: 8, up: { block: 11 } },
  twinSpark: { name: 'Twin Sparks',   cost: 1, type: 'attack', rarity: 'common', icon: '✦', dmg: 4, hits: 2, up: { dmg: 5 } },
  ashPommel: { name: 'Ash Pommel',    cost: 1, type: 'attack', rarity: 'common', icon: '⚔', dmg: 5, draw: 1, up: { dmg: 8 } },
  smokeVeil: { name: 'Smoke Veil',    cost: 1, type: 'skill',  rarity: 'common', icon: '☁', weak: 2, up: { weak: 3 } },
  crackArmor:{ name: 'Crack Armor',   cost: 1, type: 'skill',  rarity: 'common', icon: '⌁', vuln: 2, up: { vuln: 3 } },
  fanFlames: { name: 'Fan the Flames',cost: 1, type: 'skill',  rarity: 'common', icon: '♨', burn: 3, aoe: true, up: { burn: 4 } },
  sidestep:  { name: 'Sidestep',      cost: 0, type: 'skill',  rarity: 'common', icon: '»', block: 4, up: { block: 6, draw: 1 } },
  heavySlam: { name: 'Coal Slam',     cost: 2, type: 'attack', rarity: 'common', icon: '⬣', dmg: 14, up: { dmg: 19 } },
  secondWind:{ name: 'Second Wind',   cost: 1, type: 'skill',  rarity: 'common', icon: '✚', heal: 5, exhaust: true, up: { heal: 8 } },

  // --- uncommon ---
  flameWave: { name: 'Flame Wave',    cost: 2, type: 'attack', rarity: 'uncommon', icon: '≋', dmg: 8, aoe: true, up: { dmg: 11 } },
  shieldBash:{ name: 'Shield Bash',   cost: 1, type: 'attack', rarity: 'uncommon', icon: '⛨', special: 'blockDamage', up: { bonus: 4 } },
  ignite:    { name: 'Ignite',        cost: 1, type: 'skill',  rarity: 'uncommon', icon: '♨', special: 'doubleBurn', up: { burn: 3 } },
  stoke:     { name: 'Stoke the Fire',cost: 1, type: 'power',  rarity: 'uncommon', icon: '▲', strength: 2, up: { strength: 3 } },
  emberWard: { name: 'Ember Ward',    cost: 2, type: 'power',  rarity: 'uncommon', icon: '◈', ward: 3, up: { ward: 4 } },
  barrage:   { name: 'Spark Barrage', cost: 2, type: 'attack', rarity: 'uncommon', icon: '✦', dmg: 4, hits: 3, up: { dmg: 5 } },
  kindledBlades:{ name: 'Kindled Blades', cost: 1, type: 'attack', rarity: 'uncommon', icon: '⚔', dmg: 5, special: 'burnBonus', up: { dmg: 8 } },
  deepBreath:{ name: 'Deep Breath',   cost: 1, type: 'skill',  rarity: 'uncommon', icon: '»', draw: 3, exhaust: true, up: { draw: 4 } },
  bulwark:   { name: 'Bulwark',       cost: 2, type: 'skill',  rarity: 'uncommon', icon: '⬣', block: 16, up: { block: 21 } },
  rushSparks:{ name: 'Rush of Sparks',cost: 0, type: 'skill',  rarity: 'uncommon', icon: '⚡', energy: 1, exhaust: true, up: { energy: 2 } },

  // --- rare ---
  pyreStrike:{ name: 'Pyre Strike',   cost: 2, type: 'attack', rarity: 'rare', icon: '♨', dmg: 10, special: 'pyreBonus', up: { dmg: 14 } },
  tradeAshes:{ name: 'Trade Ashes',   cost: 0, type: 'skill',  rarity: 'rare', icon: '☠', special: 'bloodPrice', draw: 2, energy: 1, exhaust: true, up: { draw: 3 } },
  phoenixHeart:{ name: 'Phoenix Heart', cost: 3, type: 'skill', rarity: 'rare', icon: '✚', heal: 12, exhaust: true, up: { heal: 18 } },
  fallingStar:{ name: 'Falling Star', cost: 3, type: 'attack', rarity: 'rare', icon: '★', dmg: 18, burn: 3, aoe: true, up: { dmg: 24, burn: 4 } },
  inferno:   { name: 'Inferno',       cost: 2, type: 'power',  rarity: 'rare', icon: '♨', special: 'inferno', up: { burn: 2 } },
};

export const STARTER_DECK = [
  'strike', 'strike', 'strike', 'strike',
  'defend', 'defend', 'defend', 'defend',
  'kindle', 'quickstep',
];

export const DRAFT_POOL = Object.keys(CARD_LIBRARY)
  .filter((id) => CARD_LIBRARY[id].rarity !== 'starter');

// A deck entry is { id, upgraded }. cardDef resolves the numbers to play with.
export function cardDef(entry) {
  const base = CARD_LIBRARY[entry.id];
  if (!entry.upgraded || !base.up) return { ...base, id: entry.id, upgraded: false };
  return { ...base, ...base.up, id: entry.id, upgraded: true };
}

export function cardNeedsTarget(def) {
  if (def.aoe) return false;
  return def.type === 'attack' || def.burn > 0 || def.vuln > 0 || def.weak > 0
    || def.special === 'doubleBurn';
}

export function describeCard(def) {
  const lines = [];
  if (def.special === 'blockDamage') lines.push(`Deal damage equal to your Block${def.bonus ? ` + ${def.bonus}` : ''}.`);
  else if (def.dmg) lines.push(`Deal ${def.dmg} damage${def.hits > 1 ? ` ${def.hits} times` : ''}${def.aoe ? ' to ALL enemies' : ''}.`);
  if (def.special === 'burnBonus') lines.push('+2 damage per Burn on the target.');
  if (def.special === 'pyreBonus') lines.push('If the target is Burning, deal 8 more.');
  if (def.special === 'doubleBurn') lines.push('Double the Burn on an enemy.');
  if (def.special === 'bloodPrice') lines.push('Lose 3 HP.');
  if (def.special === 'inferno') lines.push('At the start of your turn, apply 1 Burn to ALL enemies.');
  if (def.burn) lines.push(`Apply ${def.burn} Burn${def.aoe && !def.dmg ? ' to ALL enemies' : ''}.`);
  if (def.vuln) lines.push(`Apply ${def.vuln} Vulnerable.`);
  if (def.weak) lines.push(`Apply ${def.weak} Weak.`);
  if (def.block) lines.push(`Gain ${def.block} Block.`);
  if (def.strength) lines.push(`Gain ${def.strength} Strength.`);
  if (def.ward) lines.push(`Gain ${def.ward} Block at the start of each turn.`);
  if (def.draw) lines.push(`Draw ${def.draw} card${def.draw > 1 ? 's' : ''}.`);
  if (def.energy) lines.push(`Gain ${def.energy} Energy.`);
  if (def.heal) lines.push(`Heal ${def.heal} HP.`);
  if (def.exhaust) lines.push('Exhaust.');
  return lines.join(' ');
}

export const RELICS = {
  emberHeart:  { name: 'Ember Heart',   icon: '♥', text: '+10 max HP, heal 10 now.' },
  brassBell:   { name: 'Brass Bell',    icon: '♪', text: '+1 Energy on the first turn of each fight.' },
  stoneSkin:   { name: 'Stone Skin',    icon: '⬣', text: 'Start each fight with 8 Block.' },
  greedyIdol:  { name: 'Greedy Idol',   icon: '◉', text: 'Enemies drop 50% more gold.' },
  sharpFlint:  { name: 'Sharp Flint',   icon: '⌁', text: 'Your attacks deal +1 damage.' },
  phoenixFeather:{ name: 'Phoenix Feather', icon: '✦', text: 'The first time you would die, revive at 20 HP.' },
  warmCoal:    { name: 'Warm Coal',     icon: '♨', text: 'Start each fight: apply 3 Burn to a random enemy.' },
  luckyCoin:   { name: 'Lucky Coin',    icon: '◎', text: 'Draft rewards offer a 4th card choice.' },
};

export const POTIONS = {
  healPotion:   { name: 'Ember Tonic',  icon: '✚', text: 'Heal 12 HP.', price: 35 },
  energyPotion: { name: 'Spark Draught', icon: '⚡', text: 'Gain 2 Energy this turn.', price: 30 },
  blockPotion:  { name: 'Stonebrew',    icon: '⛨', text: 'Gain 14 Block.', price: 30 },
};
