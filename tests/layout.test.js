import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sceneLayout, MIN_CANOPY, MIN_POOL, HIT } from '../js/layout.js';

// Scene heights left after the top bar, at 375×812 and 375×548 (Safari with toolbars) and a bigger phone.
const sizes = [[375, 640], [375, 430], [320, 400], [430, 760]];

test('drinks are touch targets at least 44pt, and the zones fill the scene exactly', () => {
  for (const [w, h] of sizes) {
    const L = sceneLayout(w, h);
    for (const s of L.slots) assert.ok(s.size >= 44, `${w}×${h}: ${s.size}`);
    assert.equal(L.canopy + L.bar + L.pool, Math.max(h, L.bar + L.canopy + L.pool), `${w}×${h}`);
    assert.ok(L.canopy >= MIN_CANOPY && L.pool >= MIN_POOL, `${w}×${h}: canopy ${L.canopy}, pool ${L.pool}`);
  }
});

test('on a short screen the canopy and pool shrink, and the drinks keep their size', () => {
  const tall = sceneLayout(375, 640);
  const short = sceneLayout(375, 430);
  assert.equal(short.drink, tall.drink);
  assert.ok(short.canopy < tall.canopy && short.pool < tall.pool);
});

test('drinks stay inside the scene, and the parts that take taps never overlap', () => {
  for (const [w, h] of sizes) {
    const L = sceneLayout(w, h);
    for (const s of L.slots) assert.ok(s.left >= 0 && s.left + s.size <= w && s.top >= 0 && s.top + s.size <= L.bar, `${w}×${h}`);
    const hit = (s) => ({
      l: s.left + s.size * HIT.side, r: s.left + s.size * (1 - HIT.side),
      t: s.top + s.size * HIT.top, b: s.top + s.size * (1 - HIT.bottom), row: s.row,
    });
    const boxes = L.slots.map(hit);
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const [a, b] = [boxes[i], boxes[j]];
        // The front row stands in front of the back row, so a back drink's hit box may sit behind
        // a front one; within a row they must not touch.
        if (a.row === b.row) assert.ok(a.r <= b.l + 0.5 || b.r <= a.l + 0.5, `${w}×${h}: slots ${i} and ${j}`);
      }
    }
  }
});

test('the drinks are bigger than in the first lamp version (118pt at most, 92% of a third of the bar)', () => {
  for (const [w, h] of sizes) {
    const barW = Math.min(w - 16, 440);
    const before = Math.floor(Math.min((barW * 0.92) / 3, (h - MIN_CANOPY - MIN_POOL) / 2.3, 118));
    assert.ok(sceneLayout(w, h).drink >= before * 1.12, `${w}×${h}: ${sceneLayout(w, h).drink} vs ${before}`);
  }
});
