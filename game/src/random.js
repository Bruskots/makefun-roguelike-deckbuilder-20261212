// Seeded random helpers: one run, one seed, fully reproducible shuffles.

export function makeRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function next() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export function randInt(rng, low, high) {
  return low + Math.floor(rng() * (high - low + 1));
}

export function chance(rng, probability) {
  return rng() < probability;
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function shuffled(rng, list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function weightedPick(rng, entries) {
  // entries: [[weight, value], ...]
  const total = entries.reduce((sum, [w]) => sum + w, 0);
  let roll = rng() * total;
  for (const [weight, value] of entries) {
    roll -= weight;
    if (roll <= 0) return value;
  }
  return entries[entries.length - 1][1];
}
