// Run state: the player, the 10-floor map, and reward generation.

import { makeRng, pick, randInt, shuffled, weightedPick } from './random.js';
import { CARD_LIBRARY, DRAFT_POOL, POTIONS, RELICS, STARTER_DECK } from './cards.js';

export const TOTAL_FLOORS = 10;

export const NODE_INFO = {
  fight: { icon: '⚔', label: 'Fight', hint: 'Win gold and draft a card' },
  elite: { icon: '♜', label: 'Elite', hint: 'Hard fight, guaranteed relic' },
  rest:  { icon: '✚', label: 'Rest', hint: 'Heal, or upgrade a card' },
  shop:  { icon: '◉', label: 'Shop', hint: 'Buy cards, relics, potions' },
  event: { icon: '?', label: 'Event', hint: 'A strange choice awaits' },
  boss:  { icon: '♛', label: 'BOSS', hint: 'The Pyre Warden. End the run.' },
};

export function newRun(seed) {
  const rng = makeRng(seed);
  const run = {
    seed,
    rng,
    screen: 'title',
    floor: 0, // floors completed; next node is floor + 1
    hp: 70,
    maxHp: 70,
    gold: 75,
    deck: STARTER_DECK.map((id) => ({ id, upgraded: false })),
    relics: [],
    potions: [],
    map: generateMap(rng),
    combat: null,
    reward: null,
    shop: null,
    event: null,
    message: '',
    stats: { fightsWon: 0, cardsDrafted: 0, goldEarned: 0, damageDealt: 0, turnsTaken: 0 },
    featherUsed: false,
    showDeck: false,
    showHelp: false,
    busy: false,
    selectedCard: -1,
  };
  return run;
}

// Each floor offers 3 branching nodes (floor 10 is the boss alone).
// Floors 1 is always fights; a rest and a shop are seeded mid-run so a
// run never starves for healing or spending.
export function generateMap(rng) {
  const floors = [];
  for (let floor = 1; floor <= TOTAL_FLOORS; floor++) {
    if (floor === TOTAL_FLOORS) {
      floors.push([{ type: 'boss', done: false }]);
      continue;
    }
    if (floor === 1) {
      floors.push(['fight', 'fight', 'fight'].map((type) => ({ type, done: false })));
      continue;
    }
    const nodes = [];
    for (let i = 0; i < 3; i++) {
      const type = weightedPick(rng, [
        [46, 'fight'],
        [floor >= 4 ? 13 : 0, 'elite'],
        [15, 'rest'],
        [13, 'shop'],
        [13, 'event'],
      ]);
      nodes.push({ type, done: false });
    }
    if (floor === 5 && !nodes.some((n) => n.type === 'rest')) nodes[1].type = 'rest';
    if (floor === 7 && !nodes.some((n) => n.type === 'shop')) nodes[2].type = 'shop';
    if (floor === 9 && !nodes.some((n) => n.type === 'rest')) nodes[0].type = 'rest';
    floors.push(nodes);
  }
  return floors;
}

export function rollDraftChoices(run, count, rarityBoost) {
  const choices = [];
  const seen = new Set();
  let guard = 0;
  while (choices.length < count && guard++ < 200) {
    const rarity = weightedPick(run.rng, rarityBoost
      ? [[38, 'common'], [40, 'uncommon'], [22, 'rare']]
      : [[58, 'common'], [32, 'uncommon'], [10, 'rare']]);
    const pool = DRAFT_POOL.filter((id) => CARD_LIBRARY[id].rarity === rarity && !seen.has(id));
    if (!pool.length) continue;
    const id = pick(run.rng, pool);
    seen.add(id);
    choices.push({ id, upgraded: false });
  }
  return choices;
}

export function rollRelic(run) {
  const owned = new Set(run.relics);
  const pool = Object.keys(RELICS).filter((id) => !owned.has(id));
  return pool.length ? pick(run.rng, pool) : null;
}

export function grantRelic(run, relicId) {
  if (!relicId || run.relics.includes(relicId)) return;
  run.relics.push(relicId);
  if (relicId === 'emberHeart') {
    run.maxHp += 10;
    run.hp = Math.min(run.maxHp, run.hp + 10);
  }
}

export function rollShop(run) {
  const cards = rollDraftChoices(run, 4, true).map((entry) => ({
    entry,
    price: { common: 45, uncommon: 70, rare: 110 }[CARD_LIBRARY[entry.id].rarity]
      + randInt(run.rng, -8, 12),
    sold: false,
  }));
  const relicId = rollRelic(run);
  const potionIds = shuffled(run.rng, Object.keys(POTIONS)).slice(0, 2);
  return {
    cards,
    relic: relicId ? { id: relicId, price: 150, sold: false } : null,
    potions: potionIds.map((id) => ({ id, price: POTIONS[id].price, sold: false })),
    removePrice: 75,
    removed: false,
  };
}

export const EVENTS = [
  {
    id: 'shrine',
    title: 'A Shrine of Cold Ash',
    text: 'An old shrine, still warm. Something glints in the ash: a relic, half-buried. Taking it feels like a trade.',
    choices: [
      { label: 'Take the relic (lose 8 HP)', effect: 'shrineRelic' },
      { label: 'Pray instead (heal 10 HP)', effect: 'heal10' },
      { label: 'Walk away', effect: 'nothing' },
    ],
  },
  {
    id: 'gambler',
    title: 'The Ember Gambler',
    text: 'A hooded figure shuffles three cups. "Fifty gold says you cannot find the coal. Double or nothing, friend."',
    choices: [
      { label: 'Bet 50 gold (50%: win 110)', effect: 'gamble' },
      { label: 'Decline politely', effect: 'nothing' },
    ],
  },
  {
    id: 'forge',
    title: 'An Abandoned Forge',
    text: 'The bellows still work. You could reforge one of your cards into something sharper — or melt the scrap down for gold.',
    choices: [
      { label: 'Upgrade a random card', effect: 'upgradeRandom' },
      { label: 'Melt the scrap (+70 gold)', effect: 'gold70' },
    ],
  },
  {
    id: 'well',
    title: 'The Wishing Well',
    text: 'The water is black and perfectly still. Your reflection is holding a card you do not own.',
    choices: [
      { label: 'Reach in (gain a rare card, lose 6 HP)', effect: 'wellCard' },
      { label: 'Toss in 30 gold (heal 16 HP)', effect: 'wellHeal' },
      { label: 'Leave it be', effect: 'nothing' },
    ],
  },
];

export function rollEvent(run) {
  return pick(run.rng, EVENTS);
}
