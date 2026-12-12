// Ember Deck controller: input, screen flow, effects, shot staging.

import { cardDef, cardNeedsTarget } from './cards.js';
import {
  beginPlayerTurn, checkCombatEnd, discardHand, enemyAct,
  livingEnemies, playCard, startCombat, usePotion,
} from './combat.js';
import { renderApp } from './render.js';
import {
  TOTAL_FLOORS, grantRelic, newRun, rollDraftChoices, rollEvent,
  rollRelic, rollShop,
} from './state.js';
import { playSound, toggleSound } from './audio.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
let run = newRun(Number(params.get('seed')) || (Date.now() % 2147483647));

function render() {
  app.innerHTML = renderApp(run);
}

function toast(text) {
  run.toast = text;
  render();
  setTimeout(() => { run.toast = ''; render(); }, 1600);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Float damage numbers over fighters after a re-render.
function spawnEffects(fx) {
  const layer = document.getElementById('fx-layer');
  const arena = document.getElementById('arena');
  if (!layer || !arena) return;
  const arenaBox = arena.getBoundingClientRect();
  fx.forEach((effect, i) => {
    const anchor = document.getElementById(`fighter-${effect.target}`);
    if (!anchor) return;
    const box = anchor.getBoundingClientRect();
    const span = document.createElement('span');
    span.className = `fx-float ${effect.kind}`;
    span.textContent = effect.text;
    span.style.left = `${box.left - arenaBox.left + box.width / 2 + (i % 3 - 1) * 34}px`;
    span.style.top = `${box.top - arenaBox.top + 46 + (i % 2) * 30}px`;
    span.style.animationDelay = `${i * 0.13}s`;
    layer.appendChild(span);
    setTimeout(() => span.remove(), 1500 + i * 130);
  });
  if (fx.some((e) => e.kind === 'big')) {
    arena.classList.add('shake');
    setTimeout(() => arena.classList.remove('shake'), 380);
  }
}

function soundForEffects(fx, fallback) {
  if (fx.some((e) => e.kind === 'big')) playSound('bigHit');
  else if (fx.some((e) => e.kind === 'hurt')) playSound('hurt');
  else if (fx.some((e) => e.kind === 'burn')) playSound('burn');
  else if (fx.some((e) => e.kind === 'dmg' || e.kind === 'slain')) playSound('hit');
  else if (fx.some((e) => e.kind === 'block')) playSound('block');
  else if (fallback) playSound(fallback);
}

function completeFloor() {
  run.floor += 1;
  run.combat = null;
  run.selectedCard = -1;
  run.screen = run.floor >= TOTAL_FLOORS ? 'victory' : 'map';
  if (run.screen === 'victory') playSound('win');
}

function afterCombatVictory() {
  const combat = run.combat;
  const nodeType = combat.nodeType;
  let gold = combat.enemies.reduce((sum, e) => sum + e.gold, 0);
  if (run.relics.includes('greedyIdol')) gold = Math.floor(gold * 1.5);
  if (nodeType === 'elite') gold += 25;
  run.gold += gold;
  run.stats.goldEarned += gold;
  run.stats.fightsWon += 1;

  if (nodeType === 'boss') {
    completeFloor();
    render();
    return;
  }
  const draftCount = run.relics.includes('luckyCoin') ? 4 : 3;
  const heal = Math.min(4, run.maxHp - run.hp);
  run.hp += heal;
  const reward = {
    gold,
    heal,
    choices: rollDraftChoices(run, draftCount, nodeType === 'elite'),
    relicId: null,
    potionId: null,
  };
  if (nodeType === 'elite') {
    reward.relicId = rollRelic(run);
    grantRelic(run, reward.relicId);
  }
  if (run.rng() < 0.35 && run.potions.length < 2) {
    reward.potionId = ['healPotion', 'energyPotion', 'blockPotion'][Math.floor(run.rng() * 3)];
    run.potions.push(reward.potionId);
  }
  run.floor += 1;
  run.reward = reward;
  run.combat = null;
  run.screen = 'reward';
  playSound('gold');
  render();
}

function checkEndAfterAction(fx) {
  const end = checkCombatEnd(run);
  if (end === 'defeat') {
    run.screen = 'defeat';
    playSound('lose');
    render();
    return true;
  }
  if (end === 'victory') {
    render();
    spawnEffects(fx);
    setTimeout(afterCombatVictory, 850);
    return true;
  }
  return false;
}

function tryPlayCard(handIndex, targetIndex) {
  if (run.busy || run.screen !== 'combat') return;
  const entry = run.combat.hand[handIndex];
  if (!entry) return;
  const def = cardDef(entry);
  if (def.cost > run.combat.energy) {
    toast(`Not enough Energy for ${def.name} (cost ${def.cost})`);
    return;
  }
  if (cardNeedsTarget(def) && livingEnemies(run.combat).length > 1 && targetIndex === undefined) {
    run.selectedCard = run.selectedCard === handIndex ? -1 : handIndex;
    playSound('click');
    render();
    return;
  }
  run.selectedCard = -1;
  const result = playCard(run, handIndex, targetIndex ?? 0);
  if (!result.ok) return;
  playSound('card');
  if (checkEndAfterAction(result.fx)) return;
  render();
  spawnEffects(result.fx);
  soundForEffects(result.fx);
}

async function endTurn() {
  if (run.busy || run.screen !== 'combat') return;
  run.busy = true;
  run.selectedCard = -1;
  playSound('turn');
  discardHand(run);
  render();
  await sleep(320);
  for (const enemy of run.combat.enemies) {
    if (enemy.hp <= 0) continue;
    const fx = enemyAct(run, enemy);
    render();
    spawnEffects(fx);
    soundForEffects(fx);
    await sleep(720);
    if (checkEndAfterAction(fx)) { run.busy = false; return; }
  }
  beginPlayerTurn(run);
  run.busy = false;
  render();
}

function enterNode(nodeIndex) {
  const node = run.map[run.floor][nodeIndex];
  if (!node || node.done) return;
  node.done = true;
  run.message = '';
  playSound('click');
  if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') {
    startCombat(run, node.type);
    run.screen = 'combat';
  } else if (node.type === 'rest') {
    run.restMode = null;
    run.screen = 'rest';
  } else if (node.type === 'shop') {
    run.shop = rollShop(run);
    run.shopMode = null;
    run.screen = 'shop';
  } else if (node.type === 'event') {
    run.event = rollEvent(run);
    run.screen = 'event';
  }
  render();
}

function resolveEvent(effect) {
  const rng = run.rng;
  switch (effect) {
    case 'shrineRelic': {
      run.hp = Math.max(1, run.hp - 8);
      const relicId = rollRelic(run);
      grantRelic(run, relicId);
      run.message = relicId ? `You pry out a relic and bleed for it (−8 HP).` : 'Only ash. (−8 HP)';
      break;
    }
    case 'heal10':
      run.hp = Math.min(run.maxHp, run.hp + 10);
      run.message = 'Warmth spreads through you. +10 HP.';
      break;
    case 'gamble':
      if (run.gold < 50) { run.message = 'You cannot cover the bet. The gambler shrugs.'; break; }
      if (rng() < 0.5) { run.gold += 60; run.stats.goldEarned += 110; run.message = 'The coal! You win 110 gold.'; playSound('gold'); }
      else { run.gold -= 50; run.message = 'Empty cup. −50 gold.'; }
      break;
    case 'upgradeRandom': {
      const plain = run.deck.filter((e) => !e.upgraded);
      if (plain.length) {
        const entry = plain[Math.floor(rng() * plain.length)];
        entry.upgraded = true;
        run.message = `The forge roars: ${cardDef(entry).name} upgraded!`;
      } else run.message = 'Every card already gleams.';
      break;
    }
    case 'gold70':
      run.gold += 70; run.stats.goldEarned += 70;
      run.message = 'The scrap melts into 70 gold.';
      playSound('gold');
      break;
    case 'wellCard': {
      run.hp = Math.max(1, run.hp - 6);
      const rare = rollDraftChoices(run, 1, true)[0];
      run.deck.push(rare);
      run.stats.cardsDrafted += 1;
      run.message = `Your reflection hands you ${cardDef(rare).name}. (−6 HP)`;
      break;
    }
    case 'wellHeal':
      if (run.gold < 30) { run.message = 'You have no 30 gold to toss.'; break; }
      run.gold -= 30;
      run.hp = Math.min(run.maxHp, run.hp + 16);
      run.message = 'The water tastes of rain. +16 HP.';
      break;
    default:
      run.message = 'You move on.';
  }
  render();
}

const actions = {
  start() { run.screen = 'map'; playSound('draft'); render(); },
  help() { run.showHelp = !run.showHelp; render(); },
  restart() {
    run = newRun((Date.now() % 2147483647) + Math.floor(Math.random() * 9999));
    run.screen = 'map';
    render();
  },
  sound() { toggleSound(); render(); },
  deck() { run.showDeck = !run.showDeck; render(); },
  closeDeck() { run.showDeck = false; render(); },
  node(index) { enterNode(index); },
  card(index) { tryPlayCard(index); },
  enemy(index) {
    if (run.selectedCard >= 0) tryPlayCard(run.selectedCard, index);
  },
  endTurn() { endTurn(); },
  potion(index) {
    if (run.screen !== 'combat' || run.busy) { toast('Potions are for combat.'); return; }
    const result = usePotion(run, index);
    render();
    spawnEffects(result.fx);
    playSound('draft');
  },
  draft(index) {
    const entry = run.reward.choices[index];
    if (entry) {
      run.deck.push(entry);
      run.stats.cardsDrafted += 1;
      playSound('draft');
    }
    run.reward = null;
    run.screen = 'map';
    render();
  },
  skipDraft() {
    run.gold += 15;
    run.stats.goldEarned += 15;
    run.reward = null;
    run.screen = 'map';
    playSound('gold');
    render();
  },
  restHeal() {
    run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
    playSound('draft');
    completeFloor();
    render();
  },
  restUpgrade() { run.restMode = 'upgrade'; render(); },
  restBack() { run.restMode = null; render(); },
  restUpgradeCard(index) {
    const entry = run.deck[index];
    if (!entry || entry.upgraded) return;
    entry.upgraded = true;
    playSound('draft');
    completeFloor();
    render();
  },
  shopBuyCard(index) {
    const ware = run.shop.cards[index];
    if (!ware || ware.sold || run.gold < ware.price) return;
    run.gold -= ware.price;
    ware.sold = true;
    run.deck.push(ware.entry);
    run.stats.cardsDrafted += 1;
    playSound('gold');
    render();
  },
  shopBuyRelic() {
    const ware = run.shop.relic;
    if (!ware || ware.sold || run.gold < ware.price) return;
    run.gold -= ware.price;
    ware.sold = true;
    grantRelic(run, ware.id);
    playSound('gold');
    render();
  },
  shopBuyPotion(index) {
    const ware = run.shop.potions[index];
    if (!ware || ware.sold || run.gold < ware.price || run.potions.length >= 2) return;
    run.gold -= ware.price;
    ware.sold = true;
    run.potions.push(ware.id);
    playSound('gold');
    render();
  },
  shopRemove() { run.shopMode = 'remove'; render(); },
  shopBack() { run.shopMode = null; render(); },
  shopRemoveCard(index) {
    if (run.gold < run.shop.removePrice) return;
    run.gold -= run.shop.removePrice;
    run.deck.splice(index, 1);
    run.shop.removed = true;
    run.shopMode = null;
    playSound('burn');
    render();
  },
  leaveShop() { run.shop = null; completeFloor(); render(); },
  eventChoice(index) { resolveEvent(run.event.choices[index].effect); },
  eventDone() { run.event = null; run.message = ''; completeFloor(); render(); },
};

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = actions[el.dataset.action];
  if (action) action(Number(el.dataset.index || 0));
});

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'd') { actions.deck(); return; }
  if (key === 'escape') {
    run.selectedCard = -1;
    run.showDeck = false;
    render();
    return;
  }
  if (key === 'm' && run.screen === 'combat') { toast('Finish this fight to see the map.'); return; }
  if (run.screen === 'title' && (key === 'enter' || key === ' ')) { actions.start(); return; }
  if (run.screen !== 'combat') return;
  if (key === 'e' || key === ' ') { event.preventDefault(); endTurn(); return; }
  const num = Number(key);
  if (num >= 1 && num <= 9) tryPlayCard(num - 1);
});

// --- screenshot staging: ?shot=combat|map|draft|boss renders a rich,
// deterministic mid-run state. Normal play never needs these params. ---
function stageShot(kind) {
  run = newRun(20261212);
  run.relics = ['emberHeart', 'sharpFlint'];
  run.maxHp = 80;
  run.hp = 63;
  run.gold = 187;
  run.potions = ['healPotion'];
  run.deck.push(
    { id: 'flameWave', upgraded: true }, { id: 'stoke', upgraded: false },
    { id: 'twinSpark', upgraded: true }, { id: 'bulwark', upgraded: false },
    { id: 'pyreStrike', upgraded: false }, { id: 'crackArmor', upgraded: true },
  );
  run.stats = { fightsWon: 5, cardsDrafted: 6, goldEarned: 320, damageDealt: 410, turnsTaken: 18 };

  if (kind === 'map') {
    run.floor = 5;
    run.map.forEach((nodes, i) => { if (i < 5) nodes[0].done = true; });
    run.screen = 'map';
  } else if (kind === 'draft') {
    run.floor = 6;
    run.reward = {
      gold: 64,
      choices: [
        { id: 'fallingStar', upgraded: false },
        { id: 'inferno', upgraded: false },
        { id: 'barrage', upgraded: true },
      ],
      relicId: 'warmCoal',
      potionId: 'energyPotion',
    };
    grantRelic(run, 'warmCoal');
    run.screen = 'reward';
  } else if (kind === 'boss') {
    run.floor = 9;
    run.hp = 58;
    startCombat(run, 'boss');
    run.combat.enemies[0].hp = 96;
    run.combat.enemies[0].burn = 5;
    run.combat.enemies[0].moveIndex = 5; // the 20-damage swing
    run.combat.hand = [
      { id: 'pyreStrike', upgraded: false }, { id: 'bulwark', upgraded: false },
      { id: 'kindle', upgraded: true }, { id: 'twinSpark', upgraded: true },
      { id: 'quickstep', upgraded: false },
    ];
    run.combat.log = 'The Pyre Warden winds up a crushing blow — Block or burn it down!';
    run.screen = 'combat';
  } else { // combat cover shot: two enemies, intents up, rich hand
    run.floor = 5;
    startCombat(run, 'fight');
    run.combat.enemies = [];
    startCombat(run, 'elite');
    const [knight] = run.combat.enemies;
    knight.hp = 64;
    knight.burn = 4;
    knight.vuln = 2;
    knight.moveIndex = 2; // 6x3 attack intent
    run.combat.enemies.push({
      id: 'ashImp', name: 'Ash Imp', glyph: '♟', blurb: 'A soot sprite with a stolen poker.',
      hp: 19, maxHp: 29, block: 0, burn: 2, vuln: 0, weak: 1, strength: 0,
      moves: [{ kind: 'attack', dmg: 4, hits: 2 }], moveIndex: 0,
      gold: 16, boss: false, elite: false,
    });
    run.combat.turn = 3;
    run.combat.energy = 3;
    run.combat.playerBlock = 8;
    run.combat.strength = 2;
    run.combat.hand = [
      { id: 'flameWave', upgraded: true }, { id: 'cinderCut', upgraded: false },
      { id: 'ironGuard', upgraded: false }, { id: 'ignite', upgraded: false },
      { id: 'twinSpark', upgraded: true },
    ];
    run.combat.log = 'Turn 3 — the Knight strikes 3 times next. Burn it, block it, or finish it.';
    run.screen = 'combat';
  }
  render();
}

const shot = params.get('shot');
if (shot) stageShot(shot);
else render();
