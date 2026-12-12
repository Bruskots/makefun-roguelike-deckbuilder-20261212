// Enemy roster for Ember Deck. Each enemy cycles a move pattern; the next
// move is shown above it as an intent so the player can plan around it.
// Move kinds: attack (dmg x hits), defend (block), buff (strength),
// debuff (weak/vuln on the player), burn (burn on the player).

export const ENEMIES = {
  ashImp: {
    name: 'Ash Imp', glyph: '♟', hp: [22, 28], gold: [12, 20], tier: 1,
    blurb: 'A soot sprite with a stolen poker.',
    moves: [
      { kind: 'attack', dmg: 5 },
      { kind: 'attack', dmg: 4, hits: 2 },
      { kind: 'defend', block: 6 },
    ],
  },
  cinderHound: {
    name: 'Cinder Hound', glyph: '♞', hp: [30, 37], gold: [14, 22], tier: 1,
    blurb: 'It fetches burning sticks. And ankles.',
    moves: [
      { kind: 'attack', dmg: 7 },
      { kind: 'buff', strength: 2 },
      { kind: 'attack', dmg: 5, hits: 2 },
    ],
  },
  smokeWraith: {
    name: 'Smoke Wraith', glyph: '♝', hp: [26, 33], gold: [16, 26], tier: 2,
    blurb: 'Half a face, all of a grudge.',
    moves: [
      { kind: 'debuff', weak: 2 },
      { kind: 'attack', dmg: 8 },
      { kind: 'attack', dmg: 7 },
      { kind: 'defend', block: 9 },
    ],
  },
  rustGolem: {
    name: 'Rust Golem', glyph: '♜', hp: [38, 46], gold: [20, 30], tier: 2,
    blurb: 'Slow, patient, mostly elbows.',
    moves: [
      { kind: 'defend', block: 12 },
      { kind: 'attack', dmg: 10 },
      { kind: 'attack', dmg: 6, hits: 2 },
    ],
  },
  coalBrute: {
    name: 'Coal Brute', glyph: '♟', hp: [52, 64], gold: [24, 36], tier: 3,
    blurb: 'It arm-wrestles furnaces for fun.',
    moves: [
      { kind: 'attack', dmg: 10 },
      { kind: 'buff', strength: 3 },
      { kind: 'attack', dmg: 12 },
      { kind: 'defend', block: 10 },
    ],
  },
  glassSpider: {
    name: 'Glass Spider', glyph: '♞', hp: [44, 54], gold: [22, 34], tier: 3,
    blurb: 'Eight legs, all of them sharp.',
    moves: [
      { kind: 'attack', dmg: 4, hits: 3 },
      { kind: 'debuff', vuln: 2 },
      { kind: 'attack', dmg: 11 },
    ],
  },
  furnaceKnight: {
    name: 'Furnace Knight', glyph: '♜', hp: [70, 80], gold: [45, 65], tier: 4, elite: true,
    blurb: 'Sworn to guard a door that burned down years ago.',
    moves: [
      { kind: 'attack', dmg: 12 },
      { kind: 'defend', block: 16 },
      { kind: 'attack', dmg: 6, hits: 3 },
      { kind: 'buff', strength: 2 },
    ],
  },
  pyreWarden: {
    name: 'The Pyre Warden', glyph: '♛', hp: [118, 118], gold: [120, 120], tier: 5, boss: true,
    blurb: 'Keeper of the last fire. It does not share.',
    moves: [
      { kind: 'attack', dmg: 14 },
      { kind: 'debuff', weak: 2 },
      { kind: 'attack', dmg: 6, hits: 3 },
      { kind: 'defend', block: 18 },
      { kind: 'buff', strength: 2 },
      { kind: 'attack', dmg: 17 },
    ],
  },
};

export function intentLabel(move, strength) {
  switch (move.kind) {
    case 'attack': {
      const per = move.dmg + (strength || 0);
      return { icon: '⚔', text: move.hits > 1 ? `${per}×${move.hits}` : `${per}`, label: 'Attack' };
    }
    case 'defend': return { icon: '⛨', text: `${move.block}`, label: 'Defend' };
    case 'buff': return { icon: '▲', text: `+${move.strength}`, label: 'Buff' };
    case 'debuff': return { icon: '▼', text: move.weak ? `Weak ${move.weak}` : `Vuln ${move.vuln}`, label: 'Debuff' };
    case 'burn': return { icon: '♨', text: `Burn ${move.burn}`, label: 'Burn' };
    default: return { icon: '?', text: '', label: '?' };
  }
}

// Which enemies can appear on a floor, and whether a second one joins.
export function encounterForFloor(rng, floor, nodeType) {
  if (nodeType === 'boss') return ['pyreWarden'];
  if (nodeType === 'elite') return floor >= 7 ? ['furnaceKnight', 'ashImp'] : ['furnaceKnight'];
  const pool = floor <= 2 ? ['ashImp', 'cinderHound']
    : floor <= 5 ? ['ashImp', 'cinderHound', 'smokeWraith', 'rustGolem']
    : ['smokeWraith', 'rustGolem', 'coalBrute', 'glassSpider', 'cinderHound'];
  const first = pool[Math.floor(rng() * pool.length)];
  const pairChance = floor <= 2 ? 0 : floor <= 5 ? 0.22 : 0.35;
  if (rng() < pairChance) {
    const small = ['ashImp', 'cinderHound', 'smokeWraith'];
    return [first, small[Math.floor(rng() * small.length)]];
  }
  return [first];
}
