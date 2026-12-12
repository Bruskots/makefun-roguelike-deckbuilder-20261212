// Rendering: pure functions from run state to HTML strings.
// The controller (main.js) owns events; buttons carry data-action names.

import { POTIONS, RELICS, cardDef, describeCard } from './cards.js';
import { currentIntent, livingEnemies } from './combat.js';
import { intentLabel } from './enemies.js';
import { NODE_INFO, TOTAL_FLOORS } from './state.js';
import { soundEnabled } from './audio.js';

export function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

export function cardHtml(entry, options = {}) {
  const def = cardDef(entry);
  const classes = ['card', def.type, `rarity-${def.rarity}`];
  if (options.selected) classes.push('selected');
  if (options.unaffordable) classes.push('unaffordable');
  const attrs = options.action
    ? `data-action="${options.action}" data-index="${options.index}"`
    : '';
  const disabled = options.disabled ? 'disabled' : '';
  return `<button class="${classes.join(' ')}" ${attrs} ${disabled}
      title="${escapeHtml(def.name)} — ${escapeHtml(describeCard(def))}">
    <span class="card-cost">${def.cost}</span>
    ${options.keyHint ? `<span class="card-key">${options.keyHint}</span>` : ''}
    <span class="card-name">${escapeHtml(def.name)}${entry.upgraded ? '+' : ''}</span>
    <span class="card-icon">${def.icon}</span>
    <span class="card-type">${def.type}</span>
    <span class="card-text">${escapeHtml(describeCard(def))}</span>
    <span class="card-rarity">${def.rarity === 'starter' ? '' : def.rarity}</span>
  </button>`;
}

function topBar(run) {
  const relics = run.relics.map((id) =>
    `<span class="relic-chip" title="${escapeHtml(RELICS[id].name)}: ${escapeHtml(RELICS[id].text)}">${RELICS[id].icon} ${escapeHtml(RELICS[id].name)}</span>`).join('');
  const potions = run.potions.map((id, i) =>
    `<button class="potion-btn" data-action="potion" data-index="${i}"
       title="${escapeHtml(POTIONS[id].name)}: ${escapeHtml(POTIONS[id].text)}">${POTIONS[id].icon} ${escapeHtml(POTIONS[id].name)}</button>`).join('');
  return `<div class="topbar">
    <span class="brand">♨ EMBER DECK</span>
    <span class="stat"><span class="hp-heart">♥</span> ${run.hp}/${run.maxHp} HP</span>
    <span class="stat"><span class="gold-coin">◉</span> ${run.gold} gold</span>
    <span class="stat">Floor ${Math.min(run.floor + 1, TOTAL_FLOORS)}/${TOTAL_FLOORS}</span>
    <span class="relic-row">${relics}</span>
    ${potions}
    <span class="spacer"></span>
    <button class="small-btn" data-action="deck">🂠 Deck (${run.deck.length}) [D]</button>
    <button class="small-btn" data-action="sound">${soundEnabled() ? '♪ Sound on' : '♪ Sound off'}</button>
  </div>`;
}

function titleScreen(run) {
  const help = run.showHelp ? `<div class="panel help-box">
    <h2>How to play</h2>
    <ul>
      <li>Climb <b>10 floors</b>. Each floor, pick a node: <b>⚔ Fight</b>, <b>♜ Elite</b>, <b>✚ Rest</b>, <b>◉ Shop</b> or <b>? Event</b>. Floor 10 is the <b>♛ Pyre Warden</b>.</li>
      <li>In combat you have <b>3 Energy</b> and draw <b>5 cards</b> each turn. Click a card to play it; attack cards then ask for a target when two enemies stand.</li>
      <li>The badge above each enemy is its <b>intent</b> — exactly what it will do next. Block the big hits, burn the armored ones.</li>
      <li><b>Burn</b> ticks down each enemy turn, <b>Vulnerable</b> takes +50% damage, <b>Weak</b> deals −25%, <b>Block</b> absorbs damage and resets each turn.</li>
      <li>Win fights to <b>draft 1 of 3 cards</b>, collect <b>relics</b> from elites, rest to heal or upgrade, and spend gold in shops.</li>
      <li>Keys: <kbd>1</kbd>–<kbd>9</kbd> play a card, <kbd>E</kbd>/<kbd>Space</kbd> end turn, <kbd>D</kbd> deck, <kbd>M</kbd> map, <kbd>Esc</kbd> cancel.</li>
    </ul>
  </div>` : '';
  return `<div class="title-wrap">
    <div class="title-flame">♨</div>
    <h1 class="title-name">EMBER DECK</h1>
    <p class="title-tag">A roguelike deckbuilder. Climb ten floors of a burning tower,
      draft a deck from the ashes, read every enemy's intent — and face the Pyre Warden.</p>
    <div class="title-buttons">
      <button class="big-btn" data-action="start">▶ Start the climb</button>
      <button class="ghost-btn" data-action="help">${run.showHelp ? 'Hide help' : 'How to play'}</button>
    </div>
    ${help}
  </div>`;
}

function mapScreen(run) {
  const rows = run.map.map((nodes, floorIndex) => {
    const floor = floorIndex + 1;
    const isNext = floor === run.floor + 1;
    const cells = nodes.map((node, nodeIndex) => {
      const info = NODE_INFO[node.type];
      const classes = ['map-node'];
      if (node.done) classes.push('done');
      if (isNext && !node.done) classes.push('available');
      if (node.type === 'boss') classes.push('boss-node');
      const attrs = isNext && !node.done
        ? `data-action="node" data-index="${nodeIndex}"` : 'disabled';
      return `<button class="${classes.join(' ')}" ${attrs} title="${escapeHtml(info.hint)}">
        <span class="node-icon">${info.icon}</span>
        <span class="node-label">${info.label}</span>
      </button>`;
    }).join('');
    return `<div class="map-floor">
      <div class="map-floor-label">${floor === TOTAL_FLOORS ? '♛ Boss' : `Floor ${floor}`}</div>
      <div class="map-nodes">${cells}</div>
    </div>`;
  }).reverse().join('');
  return `${topBar(run)}
    <div class="map-head">
      <h1>Choose your path — Floor ${run.floor + 1}</h1>
      <p>Every road climbs. Fights draft cards, elites drop relics, rest heals or upgrades.</p>
    </div>
    <div class="map-board">${rows}</div>`;
}

function statusChips(fighter, isPlayer, combat) {
  const chips = [];
  const block = isPlayer ? combat.playerBlock : fighter.block;
  if (block > 0) chips.push(`<span class="status-chip block">⛨ Block ${block}</span>`);
  if (!isPlayer && fighter.burn > 0) chips.push(`<span class="status-chip burn">♨ Burn ${fighter.burn}</span>`);
  const vuln = isPlayer ? combat.playerVuln : fighter.vuln;
  const weak = isPlayer ? combat.playerWeak : fighter.weak;
  const strength = isPlayer ? combat.strength : fighter.strength;
  if (vuln > 0) chips.push(`<span class="status-chip vuln">▼ Vulnerable ${vuln}</span>`);
  if (weak > 0) chips.push(`<span class="status-chip weak">▼ Weak ${weak}</span>`);
  if (strength > 0) chips.push(`<span class="status-chip strength">▲ Strength ${strength}</span>`);
  if (isPlayer && combat.ward > 0) chips.push(`<span class="status-chip block">◈ Ward ${combat.ward}</span>`);
  return `<div class="status-row">${chips.join('')}</div>`;
}

function hpBar(hp, maxHp) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar"><div class="hpbar-fill" style="width:${pct}%"></div>
    <div class="hpbar-text">♥ ${hp} / ${maxHp}</div></div>`;
}

function combatScreen(run) {
  const combat = run.combat;
  const targeting = run.selectedCard >= 0;
  const enemies = combat.enemies.map((enemy, index) => {
    const intent = intentLabel(currentIntent(enemy), enemy.strength);
    const dead = enemy.hp <= 0;
    const classes = ['fighter', 'enemy-fighter'];
    if (enemy.boss) classes.push('boss');
    if (dead) classes.push('dead');
    if (targeting && !dead) classes.push('targetable');
    return `<div class="${classes.join(' ')}" id="fighter-enemy-${index}"
        ${targeting && !dead ? `data-action="enemy" data-index="${index}"` : ''}>
      ${dead ? '<span class="intent-badge debuff">Slain</span>'
        : `<span class="intent-badge ${currentIntent(enemy).kind}">${intent.icon} ${intent.text}
             <span class="intent-label">${intent.label} next</span></span>`}
      <span class="glyph">${enemy.glyph}</span>
      <div class="fighter-name">${escapeHtml(enemy.name)}${enemy.elite ? ' ♜' : ''}</div>
      <div class="fighter-blurb">${escapeHtml(enemy.blurb)}</div>
      ${hpBar(enemy.hp, enemy.maxHp)}
      ${statusChips(enemy, false, combat)}
    </div>`;
  }).join('');

  const hand = combat.hand.map((entry, index) => {
    const def = cardDef(entry);
    return cardHtml(entry, {
      action: 'card', index,
      keyHint: index + 1,
      selected: run.selectedCard === index,
      unaffordable: def.cost > combat.energy,
      disabled: run.busy,
    });
  }).join('');

  const targetHint = targeting
    ? 'Choose a target — click an enemy (Esc to cancel)'
    : combat.log;

  return `${topBar(run)}
  <div class="arena" id="arena">
    <div class="fighter player-fighter" id="fighter-player">
      <span class="intent-badge buff">⚡ ${combat.energy} Energy <span class="intent-label">turn ${combat.turn}</span></span>
      <span class="glyph">♙</span>
      <div class="fighter-name">The Ember Keeper</div>
      <div class="fighter-blurb">Deck of ${run.deck.length} cards, ${run.relics.length} relics</div>
      ${hpBar(run.hp, run.maxHp)}
      ${statusChips(null, true, combat)}
    </div>
    ${enemies}
    <div class="fx-layer" id="fx-layer"></div>
  </div>
  <div class="combat-log">${escapeHtml(targetHint)}</div>
  <div class="hand-zone">
    <div class="energy-orb"><span class="energy-num">${combat.energy}/${combat.maxEnergy}</span>
      <span class="energy-label">ENERGY</span></div>
    <div class="pile-count"><span class="pile-icon">🂠</span>Draw pile<br><b>${combat.drawPile.length}</b></div>
    <div class="hand">${hand || '<p style="font-size:20px;color:var(--muted)">Hand empty — end your turn.</p>'}</div>
    <div class="pile-count"><span class="pile-icon">🂡</span>Discard<br><b>${combat.discardPile.length}</b></div>
    <button class="end-turn-btn" data-action="endTurn" ${run.busy ? 'disabled' : ''}>
      End Turn ▶<span class="key-hint">[E] ${livingEnemies(combat).length} ${livingEnemies(combat).length === 1 ? 'enemy acts' : 'enemies act'} next</span>
    </button>
  </div>`;
}

function rewardScreen(run) {
  const reward = run.reward;
  const cards = reward.choices.map((entry, index) =>
    cardHtml(entry, { action: 'draft', index })).join('');
  const relic = reward.relicId
    ? `<div style="text-align:center;margin-top:16px"><span class="relic-offer">
        ${RELICS[reward.relicId].icon} Relic claimed: <b>${escapeHtml(RELICS[reward.relicId].name)}</b>
        — ${escapeHtml(RELICS[reward.relicId].text)}</span></div>` : '';
  const potion = reward.potionId
    ? `<div class="reward-banner">+ ${POTIONS[reward.potionId].icon} ${escapeHtml(POTIONS[reward.potionId].name)} potion</div>` : '';
  return `${topBar(run)}
    <div class="center-head">
      <h1>⚔ Victory!</h1>
      <p>Floor ${run.floor} cleared. Draft <b>1 of ${reward.choices.length}</b> cards into your deck (${run.deck.length} cards).</p>
    </div>
    <div class="reward-banner">+ ${reward.gold} gold${reward.heal ? ` · + ${reward.heal} HP recovered` : ''}</div>
    ${relic}${potion}
    <div class="choice-row">${cards}</div>
    <div style="text-align:center">
      <button class="ghost-btn" data-action="skipDraft">Skip — take 15 gold instead</button>
    </div>`;
}

function restScreen(run) {
  if (run.restMode === 'upgrade') {
    const cards = run.deck.map((entry, index) => cardHtml(entry, {
      action: 'restUpgradeCard', index, disabled: entry.upgraded,
    })).join('');
    return `${topBar(run)}
      <div class="center-head"><h1>✚ Rest — upgrade a card</h1>
      <p>Pick one card to upgrade permanently. Upgraded cards gain a + and bigger numbers.</p></div>
      <div class="deck-grid">${cards}</div>
      <div style="text-align:center"><button class="ghost-btn" data-action="restBack">← Back</button></div>`;
  }
  const healAmount = Math.floor(run.maxHp * 0.3);
  return `${topBar(run)}
    <div class="center-head"><h1>✚ A quiet landing</h1>
    <p>The fire crackles low. Floor ${run.floor} is behind you; the tower is not done with you.</p></div>
    <div class="choice-row">
      <button class="ware-box" data-action="restHeal">
        <span class="ware-icon">♥</span><span class="ware-name">Rest</span>
        <span>Heal ${healAmount} HP (${run.hp}/${run.maxHp})</span>
      </button>
      <button class="ware-box" data-action="restUpgrade">
        <span class="ware-icon">▲</span><span class="ware-name">Sharpen</span>
        <span>Upgrade one card in your deck</span>
      </button>
    </div>`;
}

function shopScreen(run) {
  const shop = run.shop;
  if (run.shopMode === 'remove') {
    const cards = run.deck.map((entry, index) =>
      cardHtml(entry, { action: 'shopRemoveCard', index })).join('');
    return `${topBar(run)}
      <div class="center-head"><h1>◉ Remove a card — ${shop.removePrice} gold</h1>
      <p>Thinner decks draw their best cards more often. Pick one to burn.</p></div>
      <div class="deck-grid">${cards}</div>
      <div style="text-align:center"><button class="ghost-btn" data-action="shopBack">← Back to shop</button></div>`;
  }
  const cardWares = shop.cards.map((ware, index) => `<div class="shop-item">
      ${cardHtml(ware.entry, {})}
      <div class="price-tag">${ware.sold ? 'Sold' :
        `<button data-action="shopBuyCard" data-index="${index}" ${run.gold < ware.price ? 'disabled' : ''}>Buy · ◉ ${ware.price}</button>`}
      </div></div>`).join('');
  const relicWare = shop.relic ? `<div class="ware-box">
      <span class="ware-icon">${RELICS[shop.relic.id].icon}</span>
      <span class="ware-name">${escapeHtml(RELICS[shop.relic.id].name)}</span>
      <span>${escapeHtml(RELICS[shop.relic.id].text)}</span>
      <div class="price-tag">${shop.relic.sold ? 'Sold' :
        `<button data-action="shopBuyRelic" ${run.gold < shop.relic.price ? 'disabled' : ''}>Buy · ◉ ${shop.relic.price}</button>`}
      </div></div>` : '';
  const potionWares = shop.potions.map((ware, index) => `<div class="ware-box">
      <span class="ware-icon">${POTIONS[ware.id].icon}</span>
      <span class="ware-name">${escapeHtml(POTIONS[ware.id].name)}</span>
      <span>${escapeHtml(POTIONS[ware.id].text)}</span>
      <div class="price-tag">${ware.sold ? 'Sold' :
        `<button data-action="shopBuyPotion" data-index="${index}" ${run.gold < ware.price || run.potions.length >= 2 ? 'disabled' : ''}>Buy · ◉ ${ware.price}</button>`}
      </div></div>`).join('');
  return `${topBar(run)}
    <div class="center-head"><h1>◉ The Ash Merchant</h1>
    <p>"Everything must go. Especially you, upward." You have <b>${run.gold} gold</b>.</p></div>
    <div class="shop-grid">${cardWares}</div>
    <div class="shop-grid">${relicWare}${potionWares}
      <div class="ware-box">
        <span class="ware-icon">✕</span><span class="ware-name">Card Removal</span>
        <span>Burn one card from your deck forever.</span>
        <div class="price-tag">${shop.removed ? 'Used' :
          `<button data-action="shopRemove" ${run.gold < shop.removePrice ? 'disabled' : ''}>Remove · ◉ ${shop.removePrice}</button>`}
        </div>
      </div>
    </div>
    <div style="text-align:center"><button class="big-btn" data-action="leaveShop">Leave shop ▶</button></div>`;
}

function eventScreen(run) {
  const event = run.event;
  const choices = event.choices.map((choice, index) =>
    `<button class="ghost-btn" data-action="eventChoice" data-index="${index}">${escapeHtml(choice.label)}</button>`).join('');
  return `${topBar(run)}
    <div class="center-head"><h1>? ${escapeHtml(event.title)}</h1></div>
    <p class="event-text">${escapeHtml(event.text)}</p>
    ${run.message ? `<div class="reward-banner">${escapeHtml(run.message)}</div>` : ''}
    <div class="event-choices">${run.message
      ? '<button class="big-btn" data-action="eventDone">Continue ▶</button>' : choices}</div>`;
}

function endScreen(run) {
  const victory = run.screen === 'victory';
  const s = run.stats;
  const boxes = [
    [run.floor, 'floors cleared'],
    [s.fightsWon, 'fights won'],
    [s.cardsDrafted, 'cards drafted'],
    [run.deck.length, 'cards in final deck'],
    [s.damageDealt, 'damage dealt'],
    [s.goldEarned, 'gold earned'],
  ].map(([num, label]) => `<div class="stat-box"><div class="stat-num">${num}</div>
    <div class="stat-label">${label}</div></div>`).join('');
  return `<div class="end-wrap">
    <div class="title-flame">${victory ? '♛' : '☠'}</div>
    <h1 class="end-title ${victory ? 'victory' : 'defeat'}">${victory ? 'THE FIRE IS YOURS' : 'THE EMBER DIES'}</h1>
    <p class="end-sub">${victory
      ? 'The Pyre Warden crumbles to ash. You carry the last fire down the tower.'
      : `You fell on floor ${run.floor + 1} of ${TOTAL_FLOORS}. The tower keeps your deck — draft wiser next run.`}</p>
    <div class="stats-grid">${boxes}</div>
    <div><button class="big-btn" data-action="restart">↻ New run</button></div>
  </div>`;
}

function deckOverlay(run) {
  const sorted = run.deck.slice().sort((a, b) =>
    cardDef(a).cost - cardDef(b).cost || cardDef(a).name.localeCompare(cardDef(b).name));
  const cards = sorted.map((entry) => cardHtml(entry, {})).join('');
  return `<div class="overlay"><div class="overlay-inner">
    <div class="center-head"><h1>🂠 Your deck — ${run.deck.length} cards</h1>
    <p>Drafted cards, upgrades and removals shape every run differently.</p></div>
    <div class="deck-grid">${cards}</div>
    <div style="text-align:center"><button class="big-btn" data-action="closeDeck">Close [D]</button></div>
  </div></div>`;
}

export function renderApp(run) {
  let html;
  switch (run.screen) {
    case 'title': html = titleScreen(run); break;
    case 'map': html = mapScreen(run); break;
    case 'combat': html = combatScreen(run); break;
    case 'reward': html = rewardScreen(run); break;
    case 'rest': html = restScreen(run); break;
    case 'shop': html = shopScreen(run); break;
    case 'event': html = eventScreen(run); break;
    case 'victory': case 'defeat': html = endScreen(run); break;
    default: html = titleScreen(run);
  }
  if (run.showDeck && run.screen !== 'title') html += deckOverlay(run);
  if (run.toast) html += `<div class="toast">${escapeHtml(run.toast)}</div>`;
  return html;
}
