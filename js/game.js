// Poison Drink rules. Pure functions over plain objects: no DOM, no timers, no storage.
// Every function returns a new object rather than mutating, so state can be saved and tested easily.
// The random-number generator is passed in, so tests can control it.

export const DRINKS = ['pineapple', 'lime', 'pink', 'blue', 'coconut', 'sunset']; // the drink designs
export const COUNT = 12; // drinks on the bar, in two tiers of six
export const TYPES = 3; // designs in a round, picked at random
export const PER_TYPE = COUNT / TYPES; // drinks of each design; must stay even (see newRound)
export const ROUNDS = 3;
export const SHUFFLE_STEPS = 16; // steps in the shuffle; a step swaps up to three pairs at once

export const other = (player) => 1 - player;
const randInt = (rng, n) => Math.floor(rng() * n);
const pickOut = (rng, list) => list.splice(randInt(rng, list.length), 1)[0];

/** A random ordering of `items` (Fisher–Yates). */
export function shuffled(rng, items) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(rng, i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A list of `count` swaps of two different positions. */
export function makeSwaps(rng, size, count) {
  return Array.from({ length: count }, () => {
    const a = randInt(rng, size);
    const b = (a + 1 + randInt(rng, size - 1)) % size; // any position except a
    return [a, b];
  });
}

/**
 * The shuffle for drinks laid out as `drinks` (a design per position) when the one at `poisonedAt`
 * is poisoned: `count` steps of up to three swaps, done at the same time, that never share a position.
 * The first two steps are single swaps, so it starts gently.
 * Following the poisoned drink only matters among the drinks that look like it, so every step swaps
 * two of those lookalikes, picked evenly from all of them: the poisoned one moves in half of those
 * swaps, and nothing tells it apart from the others except where it went. The other swaps are anywhere.
 */
export function makeShuffle(rng, drinks, poisonedAt, count = SHUFFLE_STEPS) {
  const look = drinks[poisonedAt];
  let row = [...drinks];
  return Array.from({ length: count }, (_, k) => {
    const free = [...row.keys()];
    const alike = free.filter((i) => row[i] === look);
    const a = pickOut(rng, alike);
    const b = pickOut(rng, alike);
    const step = [[a, b]];
    const want = k < 2 ? 1 : 1 + (rng() < 0.75 ? 1 : 0) + (rng() < 0.45 ? 1 : 0);
    const rest = free.filter((i) => i !== a && i !== b);
    while (step.length < want) step.push([pickOut(rng, rest), pickOut(rng, rest)]);
    row = applySwaps(row, [step]);
    return step;
  });
}

/** The order you get by doing the swaps one after another. Takes swaps, or shuffle steps. */
export function applySwaps(items, swaps) {
  const a = [...items];
  for (const [i, j] of swaps.flatMap((s) => (typeof s[0] === 'number' ? [s] : s))) [a[i], a[j]] = [a[j], a[i]];
  return a;
}

/** Where the drink standing at `position` ends up after the shuffle. */
export const follow = (position, size, shuffle) => applySwaps([...Array(size).keys()], shuffle).indexOf(position);

/** The design at each position: as laid out while the flamingo works, and after the shuffle once sipping starts. */
export const drinksNow = (round) => (round.phase === 'poisoning' ? round.drinks : applySwaps(round.drinks, round.shuffle));

/** The designs in a round, in the order they first appear. */
export const designsOf = (round) => [...new Set(round.drinks)];

/**
 * A new round: three designs picked at random (not exactly last round's three, if given), four
 * drinks of each, in a random order. The flamingo poisons the drink at `poisonedAt` where everyone
 * can see, then the drinks shuffle. `poison` is where it ends up: players who follow the shuffle
 * know it, and that's the game.
 * Every design comes in an even number. Everyone can see which design was poisoned, so the drinks
 * of the other designs are safe sips; with an even number of those and of the lookalikes, the first
 * sipper is no worse off than the second when players guess (PRD section 7).
 */
export function newRound(rng, starter, lastDesigns = null, count = COUNT) {
  const per = count / TYPES;
  if (!Number.isInteger(per) || per % 2 !== 0) {
    throw new Error('Each design must come in an even number, or the first sipper is at a disadvantage');
  }
  let designs;
  do designs = shuffled(rng, DRINKS).slice(0, TYPES);
  while (lastDesigns && designs.every((d) => lastDesigns.includes(d)));
  const drinks = shuffled(rng, designs.flatMap((d) => Array(per).fill(d)));
  const poisonedAt = randInt(rng, count);
  const shuffle = makeShuffle(rng, drinks, poisonedAt);
  return {
    drinks, // the design at each position before the shuffle (drinksNow gives them after)
    poisonedAt, // the position the flamingo poisons, in view, before the shuffle
    shuffle,
    poison: follow(poisonedAt, count, shuffle), // position after the shuffle
    sipped: Array(count).fill(null), // who sipped each position (player index), or null
    starter,
    turn: starter,
    phase: 'poisoning', // poisoning (the flamingo, then the shuffle) → sipping → over
    loser: null,
  };
}

/** The flamingo's animation has finished (or was skipped on resume): sipping starts. */
export function startSipping(round) {
  if (round.phase !== 'poisoning') return round;
  return { ...round, phase: 'sipping' };
}

export const drinksLeft = (round) => round.sipped.filter((s) => s === null).length;

/**
 * The current player sips the drink at `position`.
 * Outcomes: 'safe' (turn passes), 'already' (someone already sipped it: nothing changes, same
 * player goes again; round.sipped[position] says who), 'poisoned' (the sipper loses the round).
 */
export function sip(round, position) {
  if (round.phase !== 'sipping') throw new Error('Not sipping');
  if (!Number.isInteger(position) || position < 0 || position >= round.sipped.length) throw new Error('No drink there');
  if (round.sipped[position] !== null) return { round, outcome: 'already' };

  const p = round.turn;
  const sipped = round.sipped.map((s, i) => (i === position ? p : s));
  if (position === round.poison) {
    return { round: { ...round, sipped, phase: 'over', loser: p }, outcome: 'poisoned' };
  }
  return { round: { ...round, sipped, turn: other(p) }, outcome: 'safe' };
}

// ---- Match: 3 rounds, all played. The first sipper is random, then switches each round. ----
// Known tilt (PRD, 2026-12-06): players who follow the shuffle avoid the poison, and with 11 safe
// drinks the second sipper is the one left with it. Robert and Arthur chose this on purpose.

export function newMatch(rng, players) {
  const starter = rng() < 0.5 ? 0 : 1;
  return {
    players, // [{ name, icon }, { name, icon }]
    score: [0, 0],
    history: [], // winner of each finished round, for the round dots
    roundNumber: 1,
    round: newRound(rng, starter),
    stage: 'rounds', // rounds → finished (a bonus game will slot in after finished)
    winner: null,
  };
}

/** Call once a round is over: scores it, then starts the next round or finishes the match. */
export function recordRound(match, rng) {
  const { round } = match;
  if (match.stage !== 'rounds' || round.phase !== 'over') throw new Error('Round not over');
  const winner = other(round.loser);
  const score = match.score.map((s, i) => (i === winner ? s + 1 : s));
  const history = [...match.history, winner];

  if (match.roundNumber < ROUNDS) {
    return {
      ...match,
      score,
      history,
      roundNumber: match.roundNumber + 1,
      round: newRound(rng, other(round.starter), designsOf(round)),
    };
  }
  // Three rounds with one point each can't tie.
  return { ...match, score, history, stage: 'finished', winner: score[0] > score[1] ? 0 : 1 };
}

/**
 * Checks a saved match before resuming it, and upgrades older saved shapes. Throws if it can't be
 * resumed, so the app can start fresh and keep the players.
 * Shape 1 (before 2026-12-06): six different drinks (`drinks`, `from`) and a hidden poison.
 * Shape 2 (2026-12-06): six drinks of one `design`.
 * A round in progress restarts under today's rules, keeping the score. A finished round keeps its
 * result, shown with all twelve drinks in its design.
 */
export function upgradeMatch(match, rng = Math.random) {
  let r = match?.round;
  const shape1 = r && !r.design && Array.isArray(r.drinks) && r.drinks.length === 6 && 'from' in r;
  if (r && (r.design || shape1)) {
    const design = r.design ?? r.drinks[r.poison];
    r = r.phase === 'over'
      ? { drinks: Array(COUNT).fill(design), poisonedAt: r.poison, shuffle: [], poison: r.poison,
        sipped: [...r.sipped, ...Array(COUNT - r.sipped.length).fill(null)],
        starter: r.starter, turn: r.turn, phase: 'over', loser: r.loser }
      : newRound(rng, r.starter);
    match = { ...match, round: r };
  }
  const n = r?.sipped?.length;
  const ok = Array.isArray(match.players) && match.players.length === 2
    && Array.isArray(match.score) && match.score.length === 2
    && Array.isArray(match.history) && match.history.length === match.score[0] + match.score[1]
    && n === COUNT && Array.isArray(r.drinks) && r.drinks.length === n && r.drinks.every((d) => DRINKS.includes(d))
    && Number.isInteger(r.poisonedAt) && r.poisonedAt >= 0 && r.poisonedAt < n
    && Array.isArray(r.shuffle)
    && Number.isInteger(r.poison) && r.poison >= 0 && r.poison < n
    && ['poisoning', 'sipping', 'over'].includes(r.phase)
    && [0, 1].includes(r.turn) && [0, 1].includes(r.starter)
    && ['rounds', 'finished'].includes(match.stage);
  if (!ok) throw new Error('Saved match has an unknown shape');
  return match;
}
