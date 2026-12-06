import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sceneLayout, COUNT, MIN_CANOPY, MIN_COUNTER, MIN_WATER } from '../js/layout.js';

// Landscape phones: [width, height, notch inset]. 812×375 full screen and 812×330 in Safari with its
// toolbar (iPhone X class, notch 47), 667×375 and 667×320 (iPhone SE), and a big phone and a tablet.
const sizes = [[812, 375, 47], [812, 330, 47], [667, 375, 0], [667, 320, 0], [932, 430, 59], [1024, 768, 0]];

// The part of a drink's box that takes taps (see .drink .hit in styles.css): the glass, not the margins.
const HIT = { top: 0.06, side: 0.08, bottom: 0.04 };
const hit = (s) => ({ left: s.left + s.size * HIT.side, right: s.left + s.size * (1 - HIT.side), top: s.top + s.size * HIT.top, bottom: s.top + s.size * (1 - HIT.bottom) });

test('drinks are big touch targets, and the zones fill the scene in order', () => {
  for (const [w, h, inset] of sizes) {
    const L = sceneLayout(w, h, inset);
    const at = `${w}×${h}`;
    assert.ok(L.drink >= 100, `${at}: drink ${L.drink}`);
    assert.ok(L.canopy >= MIN_CANOPY && L.counter >= MIN_COUNTER && L.water >= MIN_WATER, at);
    assert.equal(L.counterTop + L.counter, L.waterTop, at);
    assert.equal(L.waterTop + L.water, h, at);
    assert.ok(L.backTop >= L.canopy - L.drink * 0.05 - 1, `${at}: the back tier hangs below the canopy`);
    assert.ok(L.shelfTop < L.counterTop, at);
  }
});

test('the drinks are bigger than one row of six was, on every phone', () => {
  // One row of six, before the second 2026-12-06 change: 108 at 812×375, 100 at 667×320, 124 at 932×430.
  assert.ok(sceneLayout(812, 375, 47).drink >= 125);
  assert.ok(sceneLayout(667, 320, 0).drink >= 105);
  assert.ok(sceneLayout(932, 430, 59).drink >= 145);
});

test('two tiers of six, inside the safe area, standing on their shelves, with taps that never overlap', () => {
  for (const [w, h, inset] of sizes) {
    const L = sceneLayout(w, h, inset);
    const at = `${w}×${h}`;
    assert.equal(L.slots.length, COUNT);
    assert.deepEqual(L.slots.map((s) => s.row), [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1]);
    for (const s of L.slots) {
      const b = hit(s);
      assert.ok(b.left >= inset && b.right <= w - inset, `${at}: ${s.left}`);
      const base = s.top + s.size;
      if (s.row === 1) assert.ok(base > L.counterTop && base < L.counterTop + L.counter, `${at}: front base`);
      else assert.ok(base > L.shelfTop && base < L.frontTop + s.size * 0.2, `${at}: back base`);
    }
    for (let i = 0; i < COUNT; i++) {
      for (let j = i + 1; j < COUNT; j++) {
        const a = hit(L.slots[i]);
        const b = hit(L.slots[j]);
        const apart = a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
        assert.ok(apart, `${at}: drinks ${i} and ${j} overlap`);
      }
    }
  }
});
