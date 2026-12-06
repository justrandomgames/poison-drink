import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DRINKS, COUNT, ROUNDS, SHUFFLE_STEPS, makeSwaps, makeShuffle, applySwaps, follow, newRound, startSipping, drinksLeft, sip,
  newMatch, recordRound, upgradeMatch,
} from '../js/game.js';

const players = [{ name: 'Arthur', icon: 'cat' }, { name: 'Robert', icon: 'dog' }];

/** A small seeded generator (mulberry32), so failures can be reproduced. */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A round ready for sipping with the poison at a known position. */
function roundWithPoison(poison, starter = 0) {
  return { ...startSipping(newRound(seeded(1), starter)), poison };
}

/** Sip every position in order, asserting each sip is safe. */
function sipSafely(round, positions) {
  let r = round;
  for (const pos of positions) {
    const res = sip(r, pos);
    assert.equal(res.outcome, 'safe', `position ${pos}`);
    r = res.round;
  }
  return r;
}

test('a new round: six drinks of one design, a visible poisoning, then the shuffle', () => {
  const r = newRound(seeded(7), 1);
  assert.ok(DRINKS.includes(r.design));
  assert.equal(r.sipped.length, COUNT);
  assert.equal(r.shuffle.length, SHUFFLE_STEPS);
  assert.equal(r.poison, follow(r.poisonedAt, COUNT, r.shuffle), 'the poison is where the poisoned drink ends up');
  assert.equal(r.phase, 'poisoning');
  assert.equal(r.turn, 1);
  assert.equal(r.starter, 1);
  assert.deepEqual(r.sipped, [null, null, null, null, null, null]);
  assert.throws(() => sip(r, 0), /Not sipping/);
  assert.equal(startSipping(r).phase, 'sipping');
});

test('the shuffle: 14 steps of one or two swaps; two swaps in a step never share a drink', () => {
  const rng = seeded(13);
  let doubles = 0;
  for (let n = 0; n < 500; n++) {
    const steps = makeShuffle(rng, COUNT);
    assert.equal(steps.length, SHUFFLE_STEPS);
    steps.forEach((step, k) => {
      assert.ok(step.length === 1 || step.length === 2);
      if (k < 2) assert.equal(step.length, 1, 'it starts gently');
      const all = step.flat();
      assert.equal(new Set(all).size, all.length);
      if (step.length === 2) doubles++;
    });
  }
  assert.ok(doubles > 500 * 4, `double steps: ${doubles}`);
});

test('following a drink through the shuffle matches applying it to the whole row', () => {
  const rng = seeded(17);
  for (let n = 0; n < 500; n++) {
    const steps = makeShuffle(rng, COUNT);
    const row = applySwaps(['a', 'b', 'c', 'd', 'e', 'f'], steps);
    for (let p = 0; p < COUNT; p++) assert.equal(row[follow(p, COUNT, steps)], 'abcdef'[p]);
  }
});

test('every swap exchanges two different positions', () => {
  const rng = seeded(3);
  for (let n = 0; n < 2000; n++) {
    for (const [a, b] of makeSwaps(rng, 6, 4)) {
      assert.ok(a >= 0 && a < 6 && b >= 0 && b < 6 && a !== b);
    }
  }
});

test('an odd number of drinks is refused: it would tilt the odds against the first sipper', () => {
  assert.throws(() => newRound(seeded(1), 0, null, 5), /even/);
});

test('a safe sip records the sipper and switches the turn', () => {
  const r = roundWithPoison(5, 0);
  const res = sip(r, 2);
  assert.equal(res.outcome, 'safe');
  assert.equal(res.round.sipped[2], 0);
  assert.equal(res.round.turn, 1);
  assert.equal(res.round.phase, 'sipping');
  assert.equal(drinksLeft(res.round), 5);
});

test('an already-sipped drink keeps the turn and changes nothing, whoever sipped it', () => {
  let r = roundWithPoison(5, 0);
  r = sip(r, 2).round; // Player 1 sips 2; now Player 2's turn
  const again = sip(r, 2); // Player 2 taps the drink Player 1 sipped
  assert.equal(again.outcome, 'already');
  assert.equal(again.round, r);
  assert.equal(again.round.sipped[2], 0, 'the round says who sipped it, for the message');

  r = sip(r, 3).round; // Player 2 sips 3; Player 1's turn
  const own = sip(r, 2); // Player 1 taps their own sipped drink
  assert.equal(own.outcome, 'already');
  assert.equal(own.round.turn, 0);
});

test('a poisoned sip sets the loser and ends the round', () => {
  let r = roundWithPoison(4, 1);
  r = sipSafely(r, [0]); // Player 2 safe; Player 1's turn
  const res = sip(r, 4);
  assert.equal(res.outcome, 'poisoned');
  assert.equal(res.round.loser, 0);
  assert.equal(res.round.phase, 'over');
  assert.equal(res.round.sipped[4], 0);
  assert.throws(() => sip(res.round, 1), /Not sipping/);
});

test('the last drink: after five safe sips, the sixth is the poisoned one, and the player still taps it', () => {
  for (let poison = 0; poison < 6; poison++) {
    let r = roundWithPoison(poison, 0);
    const safe = [0, 1, 2, 3, 4, 5].filter((p) => p !== poison);
    r = sipSafely(r, safe);
    assert.equal(drinksLeft(r), 1);
    assert.equal(r.phase, 'sipping', 'not decided until the tap');
    assert.equal(r.turn, 1, 'five safe sips from Player 1 leave Player 2 with the last drink');
    const res = sip(r, poison);
    assert.equal(res.outcome, 'poisoned');
    assert.equal(res.round.loser, 1);
  }
});

test('the poison is always a valid position, and never a sipped one while sipping goes on', () => {
  const rng = seeded(11);
  for (let n = 0; n < 2000; n++) {
    let r = startSipping(newRound(rng, n % 2));
    assert.ok(Number.isInteger(r.poison) && r.poison >= 0 && r.poison < DRINKS.length);
    while (r.phase === 'sipping') {
      assert.equal(r.sipped[r.poison], null);
      const open = r.sipped.map((s, i) => (s === null ? i : -1)).filter((i) => i >= 0);
      r = sip(r, open[Math.floor(rng() * open.length)]).round;
    }
    assert.equal(r.sipped[r.poison], r.loser);
  }
});

test('the first sipper is random in round 1, then switches each round (A, B, A)', () => {
  const rng = seeded(5);
  const starters = new Set();
  for (let n = 0; n < 200; n++) {
    let m = newMatch(rng, players);
    const order = [m.round.starter];
    starters.add(m.round.starter);
    for (let k = 1; k < ROUNDS; k++) {
      m = { ...m, round: { ...m.round, phase: 'over', loser: 0 } };
      m = recordRound(m, rng);
      order.push(m.round.starter);
      assert.equal(m.round.turn, m.round.starter);
    }
    assert.deepEqual(order, [order[0], 1 - order[0], order[0]]);
  }
  assert.deepEqual([...starters].sort(), [0, 1], 'both players start some matches');
});

test('each round picks a random design, never the same as the round before', () => {
  const rng = seeded(9);
  const seen = new Set();
  for (let n = 0; n < 300; n++) {
    let m = newMatch(rng, players);
    seen.add(m.round.design);
    const before = m.round.design;
    m = recordRound({ ...m, round: { ...m.round, phase: 'over', loser: 1 } }, rng);
    assert.notEqual(m.round.design, before);
  }
  assert.deepEqual([...seen].sort(), [...DRINKS].sort(), 'every design comes up');
});

test('a match is exactly 3 rounds, all played, with a running score and no ties', () => {
  const rng = seeded(21);
  for (const losers of [[0, 0, 0], [1, 1, 1], [0, 1, 0], [1, 0, 0], [0, 0, 1]]) {
    let m = newMatch(rng, players);
    losers.forEach((loser, k) => {
      assert.equal(m.stage, 'rounds');
      assert.equal(m.roundNumber, k + 1);
      m = recordRound({ ...m, round: { ...m.round, phase: 'over', loser } }, rng);
    });
    assert.equal(m.stage, 'finished');
    assert.equal(m.score[0] + m.score[1], ROUNDS);
    const wins0 = losers.filter((l) => l === 1).length;
    assert.deepEqual(m.score, [wins0, ROUNDS - wins0]);
    assert.deepEqual(m.history, losers.map((l) => 1 - l));
    assert.equal(m.winner, wins0 >= 2 ? 0 : 1);
    assert.throws(() => recordRound(m, rng), /Round not over/);
  }
});

test('a round that is not over cannot be recorded', () => {
  const m = newMatch(seeded(2), players);
  assert.throws(() => recordRound(m, seeded(2)), /Round not over/);
});

test('fairness: with random play the first sipper loses 50% of 100,000 rounds (±1%)', () => {
  const rng = seeded(2026);
  const N = 100_000;
  let firstLoses = 0;
  for (let n = 0; n < N; n++) {
    let r = startSipping(newRound(rng, 0));
    while (r.phase === 'sipping') {
      const open = r.sipped.map((s, i) => (s === null ? i : -1)).filter((i) => i >= 0);
      r = sip(r, open[Math.floor(rng() * open.length)]).round;
    }
    if (r.loser === 0) firstLoses++;
  }
  const share = firstLoses / N;
  assert.ok(Math.abs(share - 0.5) < 0.01, `first sipper lost ${(share * 100).toFixed(2)}%`);
});

test('fairness: the flamingo poisons any drink equally often, and it ends up anywhere equally often', () => {
  const rng = seeded(77);
  const start = Array(6).fill(0);
  const end = Array(6).fill(0);
  const N = 60_000;
  for (let n = 0; n < N; n++) {
    const r = newRound(rng, 0);
    start[r.poisonedAt]++;
    end[r.poison]++;
  }
  for (const c of [...start, ...end]) assert.ok(Math.abs(c / N - 1 / 6) < 0.01, `${start} | ${end}`);
});

test('known tilt: if both players follow the shuffle perfectly, the second sipper always gets the poison', () => {
  // Logged in the PRD (2026-12-06). With 5 safe drinks the sips go 1st, 2nd, 1st, 2nd, 1st.
  const rng = seeded(31);
  for (let n = 0; n < 500; n++) {
    let r = startSipping(newRound(rng, n % 2));
    while (r.phase === 'sipping') {
      const open = r.sipped.map((s, i) => (s === null && i !== r.poison ? i : -1)).filter((i) => i >= 0);
      r = sip(r, open.length ? open[0] : r.poison).round;
    }
    assert.equal(r.loser, 1 - r.starter);
  }
});

test('saved matches: a good one resumes as is, and a broken one is refused', () => {
  const m = newMatch(seeded(4), players);
  const saved = JSON.parse(JSON.stringify(m));
  assert.deepEqual(upgradeMatch(saved), m);
  assert.throws(() => upgradeMatch({ ...saved, round: { ...saved.round, poison: 9 } }));
  assert.throws(() => upgradeMatch({ ...saved, round: { ...saved.round, design: 'cola' } }));
  assert.throws(() => upgradeMatch({ ...saved, round: { ...saved.round, sipped: [false, false, false, false, false, false].slice(1) } }));
  assert.throws(() => upgradeMatch({ players }));
});

test('saved matches from before 2026-12-06 (six different drinks) are upgraded, keeping the score', () => {
  const old = {
    players, score: [1, 0], history: [0], roundNumber: 2, stage: 'rounds', winner: null,
    round: { from: DRINKS, drinks: [...DRINKS].reverse(), poison: 2, sipped: [1, null, null, null, null, null], starter: 1, turn: 0, shuffle: [[0, 1]], phase: 'sipping', loser: null },
  };
  const up = upgradeMatch(JSON.parse(JSON.stringify(old)), seeded(3));
  assert.deepEqual(up.score, [1, 0]);
  assert.equal(up.roundNumber, 2);
  assert.equal(up.round.phase, 'poisoning', 'a round in progress starts again under the new rules');
  assert.equal(up.round.starter, 1);

  const over = upgradeMatch(JSON.parse(JSON.stringify({ ...old, round: { ...old.round, phase: 'over', loser: 0, sipped: [1, null, 0, null, null, null] } })));
  assert.equal(over.round.phase, 'over');
  assert.equal(over.round.loser, 0);
  assert.equal(over.round.design, DRINKS[3]);
});
