// Turn-based combat: energy, hand, intents, status effects.
// Every action returns a list of effects ({target, text, kind}) so the
// controller can float damage numbers and play sounds after rendering.

import { cardDef, cardNeedsTarget } from './cards.js';
import { ENEMIES, encounterForFloor } from './enemies.js';
import { pick, randInt, shuffled } from './random.js';

export function startCombat(run, nodeType) {
  const enemyIds = encounterForFloor(run.rng, run.floor + 1, nodeType);
  const enemies = enemyIds.map((id) => spawnEnemy(run, id));
  const combat = {
    nodeType,
    enemies,
    drawPile: shuffled(run.rng, run.deck.map((e) => ({ ...e }))),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    energy: 3,
    maxEnergy: 3,
    turn: 1,
    playerBlock: run.relics.includes('stoneSkin') ? 8 : 0,
    playerWeak: 0,
    playerVuln: 0,
    strength: 0,
    ward: 0,
    inferno: 0,
    log: nodeType === 'boss' ? 'The Pyre Warden rises. End this.' : 'Enemies approach!',
    over: false,
  };
  if (run.relics.includes('brassBell')) combat.energy += 1;
  if (run.relics.includes('warmCoal') && enemies.length) {
    pick(run.rng, enemies).burn += 3;
  }
  run.combat = combat;
  drawCards(run, 5);
  return combat;
}

function spawnEnemy(run, id) {
  const def = ENEMIES[id];
  const hp = randInt(run.rng, def.hp[0], def.hp[1]);
  return {
    id, name: def.name, glyph: def.glyph, blurb: def.blurb,
    hp, maxHp: hp, block: 0, burn: 0, vuln: 0, weak: 0, strength: 0,
    moves: def.moves, moveIndex: randInt(run.rng, 0, def.moves.length - 1),
    gold: randInt(run.rng, def.gold[0], def.gold[1]),
    boss: !!def.boss, elite: !!def.elite,
  };
}

export function currentIntent(enemy) {
  return enemy.moves[enemy.moveIndex % enemy.moves.length];
}

export function livingEnemies(combat) {
  return combat.enemies.filter((e) => e.hp > 0);
}

export function drawCards(run, count) {
  const combat = run.combat;
  for (let i = 0; i < count; i++) {
    if (combat.hand.length >= 10) break;
    if (!combat.drawPile.length) {
      if (!combat.discardPile.length) break;
      combat.drawPile = shuffled(run.rng, combat.discardPile);
      combat.discardPile = [];
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

// Damage after Strength / Weak / Vulnerable, before Block.
function modifiedDamage(base, attackerWeak, defenderVuln) {
  let dmg = base;
  if (attackerWeak > 0) dmg = Math.floor(dmg * 0.75);
  if (defenderVuln > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

function damageEnemy(run, enemy, rawDmg, fx) {
  const dealt = Math.max(0, rawDmg - enemy.block);
  enemy.block = Math.max(0, enemy.block - rawDmg);
  enemy.hp = Math.max(0, enemy.hp - dealt);
  run.stats.damageDealt += dealt;
  const index = run.combat.enemies.indexOf(enemy);
  fx.push({ target: `enemy-${index}`, text: dealt > 0 ? `-${dealt}` : 'Blocked', kind: dealt >= 14 ? 'big' : 'dmg' });
  if (enemy.hp <= 0) fx.push({ target: `enemy-${index}`, text: 'SLAIN', kind: 'slain' });
  return dealt;
}

export function damagePlayer(run, rawDmg, fx) {
  const combat = run.combat;
  const dealt = Math.max(0, rawDmg - combat.playerBlock);
  combat.playerBlock = Math.max(0, combat.playerBlock - rawDmg);
  run.hp -= dealt;
  fx.push({ target: 'player', text: dealt > 0 ? `-${dealt}` : 'Blocked', kind: dealt >= 14 ? 'big' : 'hurt' });
  if (run.hp <= 0 && run.relics.includes('phoenixFeather') && !run.featherUsed) {
    run.featherUsed = true;
    run.hp = 20;
    fx.push({ target: 'player', text: 'REVIVED!', kind: 'heal' });
    combat.log = 'The Phoenix Feather burns — you rise at 20 HP!';
  }
  return dealt;
}

export function playCard(run, handIndex, targetIndex) {
  const combat = run.combat;
  const entry = combat.hand[handIndex];
  if (!entry || combat.over) return { ok: false, fx: [] };
  const def = cardDef(entry);
  if (def.cost > combat.energy) return { ok: false, reason: 'Not enough Energy', fx: [] };
  const living = livingEnemies(combat);
  let target = null;
  if (cardNeedsTarget(def)) {
    target = combat.enemies[targetIndex];
    if (!target || target.hp <= 0) target = living[0];
    if (!target) return { ok: false, fx: [] };
  }

  combat.energy -= def.cost;
  combat.hand.splice(handIndex, 1);
  const fx = [];
  const flint = run.relics.includes('sharpFlint') ? 1 : 0;
  const targets = def.aoe ? living : target ? [target] : [];

  if (def.special === 'bloodPrice') damagePlayer(run, 3, fx);
  if (def.special === 'doubleBurn' && target) {
    target.burn = target.burn * 2 + (def.burn || 0);
    fx.push({ target: `enemy-${combat.enemies.indexOf(target)}`, text: `Burn ${target.burn}`, kind: 'burn' });
  }
  if (def.dmg || def.special === 'blockDamage') {
    for (const enemy of targets) {
      let perHit = def.special === 'blockDamage'
        ? combat.playerBlock + (def.bonus || 0)
        : def.dmg + combat.strength + flint;
      if (def.special === 'burnBonus') perHit += enemy.burn * 2;
      if (def.special === 'pyreBonus' && enemy.burn > 0) perHit += 8;
      const hits = def.hits || 1;
      for (let h = 0; h < hits && enemy.hp > 0; h++) {
        damageEnemy(run, enemy, modifiedDamage(perHit, combat.playerWeak, enemy.vuln), fx);
      }
    }
  }
  for (const enemy of targets) {
    if (enemy.hp <= 0) continue;
    const at = `enemy-${combat.enemies.indexOf(enemy)}`;
    if (def.burn && def.special !== 'doubleBurn') {
      enemy.burn += def.burn;
      fx.push({ target: at, text: `+${def.burn} Burn`, kind: 'burn' });
    }
    if (def.vuln) { enemy.vuln += def.vuln; fx.push({ target: at, text: `Vuln ${enemy.vuln}`, kind: 'status' }); }
    if (def.weak) { enemy.weak += def.weak; fx.push({ target: at, text: `Weak ${enemy.weak}`, kind: 'status' }); }
  }
  if (def.block) {
    combat.playerBlock += def.block;
    fx.push({ target: 'player', text: `+${def.block} Block`, kind: 'block' });
  }
  if (def.strength) {
    combat.strength += def.strength;
    fx.push({ target: 'player', text: `+${def.strength} Strength`, kind: 'status' });
  }
  if (def.ward) combat.ward += def.ward;
  if (def.special === 'inferno') combat.inferno += 1 + (def.burn || 0);
  if (def.energy) combat.energy += def.energy;
  if (def.heal) {
    const healed = Math.min(def.heal, run.maxHp - run.hp);
    run.hp += healed;
    fx.push({ target: 'player', text: `+${healed} HP`, kind: 'heal' });
  }
  if (def.draw) drawCards(run, def.draw);

  if (def.exhaust || def.type === 'power') combat.exhaustPile.push(entry);
  else combat.discardPile.push(entry);
  combat.log = `You play ${def.name}${entry.upgraded ? '+' : ''}.`;
  checkCombatEnd(run);
  return { ok: true, fx, def };
}

export function checkCombatEnd(run) {
  const combat = run.combat;
  if (!combat) return null;
  if (run.hp <= 0) { combat.over = true; return 'defeat'; }
  if (livingEnemies(combat).length === 0) { combat.over = true; return 'victory'; }
  return null;
}

// One enemy acts. Returns its effects so the controller can pace the turn.
export function enemyAct(run, enemy) {
  const combat = run.combat;
  const fx = [];
  const at = `enemy-${combat.enemies.indexOf(enemy)}`;
  if (enemy.hp <= 0) return fx;

  if (enemy.burn > 0) {
    // Burn ignores Block: it is already inside the armor.
    const burnDmg = enemy.burn;
    enemy.burn -= 1;
    enemy.hp = Math.max(0, enemy.hp - burnDmg);
    run.stats.damageDealt += burnDmg;
    fx.push({ target: at, text: `-${burnDmg} burn`, kind: 'burn' });
    if (enemy.hp <= 0) fx.push({ target: at, text: 'SLAIN', kind: 'slain' });
    combat.log = `${enemy.name} burns for ${burnDmg}.`;
    if (enemy.hp <= 0) return fx;
  }

  const move = currentIntent(enemy);
  enemy.moveIndex += 1;
  if (move.kind === 'attack') {
    const perHit = move.dmg + enemy.strength;
    const hits = move.hits || 1;
    for (let h = 0; h < hits; h++) {
      damagePlayer(run, modifiedDamage(perHit, enemy.weak, combat.playerVuln), fx);
    }
    combat.log = `${enemy.name} attacks for ${perHit}${hits > 1 ? ` × ${hits}` : ''}!`;
  } else if (move.kind === 'defend') {
    enemy.block += move.block;
    fx.push({ target: at, text: `+${move.block} Block`, kind: 'block' });
    combat.log = `${enemy.name} braces behind ${move.block} Block.`;
  } else if (move.kind === 'buff') {
    enemy.strength += move.strength;
    fx.push({ target: at, text: `+${move.strength} Strength`, kind: 'status' });
    combat.log = `${enemy.name} grows stronger!`;
  } else if (move.kind === 'debuff') {
    if (move.weak) combat.playerWeak += move.weak;
    if (move.vuln) combat.playerVuln += move.vuln;
    fx.push({ target: 'player', text: move.weak ? `Weak ${combat.playerWeak}` : `Vuln ${combat.playerVuln}`, kind: 'status' });
    combat.log = `${enemy.name} hexes you.`;
  }
  return fx;
}

export function beginPlayerTurn(run) {
  const combat = run.combat;
  combat.turn += 1;
  run.stats.turnsTaken += 1;
  combat.playerBlock = combat.ward;
  combat.energy = combat.maxEnergy;
  if (combat.inferno > 0) {
    for (const enemy of livingEnemies(combat)) enemy.burn += combat.inferno;
  }
  // Statuses tick down at the start of the player's turn.
  combat.playerWeak = Math.max(0, combat.playerWeak - 1);
  combat.playerVuln = Math.max(0, combat.playerVuln - 1);
  for (const enemy of combat.enemies) {
    enemy.weak = Math.max(0, enemy.weak - 1);
    enemy.vuln = Math.max(0, enemy.vuln - 1);
    enemy.block = 0;
  }
  drawCards(run, 5);
  combat.log = `Turn ${combat.turn}. Your move.`;
}

export function discardHand(run) {
  const combat = run.combat;
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
}

export function usePotion(run, potionIndex) {
  const combat = run.combat;
  const id = run.potions[potionIndex];
  if (!id) return { ok: false, fx: [] };
  run.potions.splice(potionIndex, 1);
  const fx = [];
  if (id === 'healPotion') {
    const healed = Math.min(12, run.maxHp - run.hp);
    run.hp += healed;
    fx.push({ target: 'player', text: `+${healed} HP`, kind: 'heal' });
  } else if (id === 'energyPotion' && combat) {
    combat.energy += 2;
    fx.push({ target: 'player', text: '+2 Energy', kind: 'status' });
  } else if (id === 'blockPotion' && combat) {
    combat.playerBlock += 14;
    fx.push({ target: 'player', text: '+14 Block', kind: 'block' });
  }
  return { ok: true, fx };
}
