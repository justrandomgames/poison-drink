// Poison Drink rules. Pure functions over plain objects: no DOM, no timers, no storage.
// Every function returns a new object rather than mutating, so state can be saved and tested easily.
// The random-number generator is passed in, so tests can control it.

export const DRINKS = ['pineapple', 'lime', 'pink', 'blue', 'coconut', 'sunset']; // the drink designs
export const COUNT = 6; // drinks on the bar; must stay even
export const ROUNDS = 3;
export const SHUFFLE_STEPS = 14; // steps in the shuffle; a step swaps one or two pairs at once
export const DOUBLE_SWAP = 0.55; // chance a step (after the first two) swaps two pairs at once

export const other = (player) => 1 - player;
const randInt = (rng, n) => Math.floor(rng() * n);

/** A list of `count` swaps of two different positions. */
export function makeSwaps(rng, size, count) {
  return Array.from({ length: count }, () => {
    const a = randInt(rng, size);
    const b = (a + 1 + randInt(rng, size - 1)) % size; // any position except a
    return [a, b];
  });
}

/**
 * The shuffle: `count` steps, each one or two swaps of different positions. Two swaps in one step
 * never share a position, so they can be animated at the same time.
 */
export function makeShuffle(rng, size, count = SHUFFLE_STEPS) {
  return Array.from({ length: count }, (_, k) => {
    const [first] = makeSwaps(rng, size, 1);
    if (k < 2 || size < 4 || rng() >= DOUBLE_SWAP) return [first];
    const rest = [...Array(size).keys()].filter((i) => !first.includes(i));
    const a = rest.splice(randInt(rng, rest.length), 1)[0];
    const b = rest[randInt(rng, rest.length)];
    return [first, [a, b]];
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

/**
 * A new round. Every drink is the same `design`, picked at random (not last round's, if given).
 * The flamingo poisons the drink at `poisonedAt` where everyone can see, then the drinks shuffle.
 * `poison` is where it ends up: players who follow the shuffle know it, and that's the game.
 */
export function newRound(rng, starter, lastDesign = null, count = COUNT) {
  if (count % 2 !== 0) throw new Error('The number of drinks must be even, or the first sipper is at a disadvantage');
  const designs = DRINKS.filter((d) => d !== lastDesign);
  const shuffle = makeShuffle(rng, count);
  const poisonedAt = randInt(rng, count);
  return {
    design: designs[randInt(rng, designs.length)],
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
// Known tilt (PRD, 2026-12-06): players who follow the shuffle avoid the poison, and with 5 safe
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
      round: newRound(rng, other(round.starter), round.design),
    };
  }
  // Three rounds with one point each can't tie.
  return { ...match, score, history, stage: 'finished', winner: score[0] > score[1] ? 0 : 1 };
}

/**
 * Checks a saved match before resuming it, and upgrades older saved shapes. Throws if it can't be
 * resumed, so the app can start fresh and keep the players.
 * Shape 1 (before 2026-12-06): six different drinks (`drinks`, `from`) and a hidden poison. A round
 * in progress restarts under today's rules, keeping the score; a finished round keeps its result.
 */
export function upgradeMatch(match, rng = Math.random) {
  let r = match?.round;
  if (r && !r.design && Array.isArray(r.drinks)) {
    r = r.phase === 'over'
      ? { design: r.drinks[r.poison], poisonedAt: r.poison, shuffle: [], poison: r.poison, sipped: r.sipped,
        starter: r.starter, turn: r.turn, phase: 'over', loser: r.loser }
      : newRound(rng, r.starter);
    match = { ...match, round: r };
  }
  const n = r?.sipped?.length;
  const ok = Array.isArray(match.players) && match.players.length === 2
    && Array.isArray(match.score) && match.score.length === 2
    && Array.isArray(match.history) && match.history.length === match.score[0] + match.score[1]
    && n === COUNT && DRINKS.includes(r.design)
    && Number.isInteger(r.poisonedAt) && r.poisonedAt >= 0 && r.poisonedAt < n
    && Array.isArray(r.shuffle)
    && Number.isInteger(r.poison) && r.poison >= 0 && r.poison < n
    && ['poisoning', 'sipping', 'over'].includes(r.phase)
    && [0, 1].includes(r.turn) && [0, 1].includes(r.starter)
    && ['rounds', 'finished'].includes(match.stage);
  if (!ok) throw new Error('Saved match has an unknown shape');
  return match;
}
