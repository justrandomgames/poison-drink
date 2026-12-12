// Poison Drink rules. Pure functions over plain objects: no DOM, no timers, no storage.
// Every function returns a new object rather than mutating, so state can be saved and tested easily.
// The random-number generator is passed in, so tests can control it.

// The twelve drink designs. Each round puts six different ones on the bar.
export const DRINKS = [
  'pineapple', 'lime', 'pink', 'blue', 'coconut', 'sunset',
  'watermelon', 'strawberry', 'rainbow', 'tea', 'cream', 'orange',
];
export const COUNT = 6; // drinks on the bar; must stay even
export const ROUNDS = 3;
export const SHUFFLE_SWAPS = 6; // how many swaps the decorative shuffle animates

export const other = (player) => 1 - player;
const randInt = (rng, n) => Math.floor(rng() * n);

/** `count` different drink designs, in random order (the first `count` of a Fisher–Yates shuffle). */
export function pickDrinks(rng, count = COUNT) {
  const a = [...DRINKS];
  for (let i = 0; i < count; i++) {
    const j = i + randInt(rng, a.length - i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, count);
}

/** A list of `count` swaps of two different positions, for the shuffle animation. */
export function makeSwaps(rng, size, count) {
  return Array.from({ length: count }, () => {
    const a = randInt(rng, size);
    const b = (a + 1 + randInt(rng, size - 1)) % size; // any position except a
    return [a, b];
  });
}

/** The order you get by doing the swaps one after another. */
export function applySwaps(items, swaps) {
  const a = [...items];
  for (const [i, j] of swaps) [a[i], a[j]] = [a[j], a[i]];
  return a;
}

/**
 * A new round. The drinks start in the order `from` (six designs from pickDrinks) and shuffle into
 * `drinks`. The shuffle is only decoration: the poisoned position is picked on its own, uniformly,
 * so watching the shuffle tells you nothing.
 */
export function newRound(rng, from, starter) {
  if (from.length % 2 !== 0) throw new Error('The number of drinks must be even, or the first sipper is at a disadvantage');
  const shuffle = makeSwaps(rng, from.length, SHUFFLE_SWAPS);
  return {
    from: [...from], // order before the shuffle, for the animation
    drinks: applySwaps(from, shuffle), // drink id at each position after the shuffle
    poison: randInt(rng, from.length), // position index; never shown before it's sipped
    sipped: from.map(() => null), // who sipped each position (player index), or null
    starter,
    turn: starter,
    shuffle,
    phase: 'poisoning', // poisoning (the flamingo's animation) → sipping → over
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
  if (!Number.isInteger(position) || position < 0 || position >= round.drinks.length) throw new Error('No drink there');
  if (round.sipped[position] !== null) return { round, outcome: 'already' };

  const p = round.turn;
  const sipped = round.sipped.map((s, i) => (i === position ? p : s));
  if (position === round.poison) {
    return { round: { ...round, sipped, phase: 'over', loser: p }, outcome: 'poisoned' };
  }
  return { round: { ...round, sipped, turn: other(p) }, outcome: 'safe' };
}

// ---- Match: 3 rounds, all played. The first sipper is random, then switches each round. ----

export function newMatch(rng, players) {
  const starter = rng() < 0.5 ? 0 : 1;
  return {
    players, // [{ name, icon }, { name, icon }]
    score: [0, 0],
    history: [], // winner of each finished round, for the round dots
    roundNumber: 1,
    round: newRound(rng, pickDrinks(rng), starter),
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
      round: newRound(rng, pickDrinks(rng), other(round.starter)), // six new drinks each round
    };
  }
  // Three rounds with one point each can't tie.
  return { ...match, score, history, stage: 'finished', winner: score[0] > score[1] ? 0 : 1 };
}

/**
 * Checks a saved match before resuming it, and upgrades older saved shapes. Throws if it can't be
 * resumed, so the app can start fresh and keep the players.
 * The landscape versions (2026-12-06, one design per round or twelve drinks on two tiers) saved
 * rounds without `from`. A finished one keeps its loser, so the score stays right; one still being
 * played starts over with new drinks and the same first sipper.
 */
export function upgradeMatch(match, rng = Math.random) {
  let r = match?.round;
  if (r && !('from' in r) && [0, 1].includes(r.starter)) {
    if (r.phase === 'over' && [0, 1].includes(r.loser)) {
      const from = pickDrinks(rng);
      const poison = randInt(rng, COUNT);
      r = {
        from, drinks: [...from], poison, sipped: from.map((_, i) => (i === poison ? r.loser : null)),
        starter: r.starter, turn: r.loser, shuffle: [], phase: 'over', loser: r.loser,
      };
    } else {
      r = newRound(rng, pickDrinks(rng), r.starter);
    }
    match = { ...match, round: r };
  }
  const n = r?.drinks?.length;
  const ok = Array.isArray(match.players) && match.players.length === 2
    && Array.isArray(match.score) && match.score.length === 2
    && Array.isArray(match.history) && match.history.length === match.score[0] + match.score[1]
    && n === COUNT && r.drinks.every((d) => DRINKS.includes(d))
    && Array.isArray(r.from) && r.from.length === n
    && Array.isArray(r.sipped) && r.sipped.length === n
    && Number.isInteger(r.poison) && r.poison >= 0 && r.poison < n
    && ['poisoning', 'sipping', 'over'].includes(r.phase)
    && [0, 1].includes(r.turn) && [0, 1].includes(r.starter)
    && ['rounds', 'finished'].includes(match.stage);
  if (!ok) throw new Error('Saved match has an unknown shape');
  return match;
}
