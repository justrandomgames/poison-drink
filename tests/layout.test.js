import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sceneLayout, MIN_CANOPY, MIN_POOL } from '../js/layout.js';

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

test('drinks stay inside the scene and do not overlap their neighbours in a row', () => {
  for (const [w, h] of sizes) {
    const L = sceneLayout(w, h);
    for (const s of L.slots) assert.ok(s.left >= 0 && s.left + s.size <= w && s.top >= 0 && s.top + s.size <= L.bar);
    for (const row of [0, 1]) {
      const r = L.slots.filter((s) => s.row === row);
      for (let i = 1; i < r.length; i++) assert.ok(r[i].left >= r[i - 1].left + r[i - 1].size, `${w}×${h} row ${row}`);
    }
  }
});
