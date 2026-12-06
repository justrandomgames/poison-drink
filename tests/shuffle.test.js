import { test } from 'node:test';
import assert from 'node:assert/strict';
import { animateSwaps } from '../js/shuffle.js';
import { applySwaps, makeShuffle } from '../js/game.js';

// Stand-in elements: animate() finishes at once, and place() records where each one ended up.
const fakeEl = (id) => ({ id, style: {}, animate: () => ({ finished: Promise.resolve() }) });

test('the animated shuffle, two swaps at a time, leaves the drinks in the order the rules use', async () => {
  const ids = ['pineapple', 'lime', 'pink', 'blue', 'coconut', 'sunset'];
  const slots = ids.map((_, i) => ({ left: i * 10, top: 0, size: 10 }));
  let seed = 1;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let n = 0; n < 50; n++) {
    const swaps = makeShuffle(rng, 6);
    const placed = new Map();
    const els = ids.map(fakeEl);
    const out = await animateSwaps(els, slots, swaps, { stepMs: () => 0, place: (el, slot) => placed.set(el.id, slot.left / 10) });
    assert.deepEqual(out.map((e) => e.id), applySwaps(ids, swaps));
    for (const [id, pos] of placed) assert.equal(out[pos].id, id);
  }
});
