import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sceneLayout, MIN_CANOPY, MIN_COUNTER, MIN_WATER, MIN_DRINK } from '../js/layout.js';

// Landscape phones: [width, height, notch inset]. 812×375 full screen and 812×330 in Safari with its
// toolbar (iPhone X class, notch 47), 667×375 and 667×320 (iPhone SE), and a big phone and a tablet.
const sizes = [[812, 375, 47], [812, 330, 47], [667, 375, 0], [667, 320, 0], [932, 430, 59], [1024, 768, 0]];

test('drinks are big touch targets, and the zones fill the scene in order', () => {
  for (const [w, h, inset] of sizes) {
    const L = sceneLayout(w, h, inset);
    const at = `${w}×${h}`;
    assert.ok(L.drink >= MIN_DRINK && L.drink >= 80, `${at}: drink ${L.drink}`);
    assert.ok(L.canopy >= MIN_CANOPY && L.counter >= MIN_COUNTER && L.water >= MIN_WATER, at);
    assert.equal(L.counterTop + L.counter, L.waterTop, at);
    assert.equal(L.waterTop + L.water, h, at);
    assert.ok(L.rowTop >= L.canopy, `${at}: the drinks hang below the canopy`);
  }
});

test('on a short screen the other zones shrink, and the drinks keep their size', () => {
  const tall = sceneLayout(812, 375, 47);
  const short = sceneLayout(812, 330, 47);
  assert.equal(short.drink, tall.drink);
  assert.ok(short.water + short.counter + short.canopy < tall.water + tall.counter + tall.canopy);
});

test('one row of six, inside the safe area, without overlapping, standing on the counter', () => {
  for (const [w, h, inset] of sizes) {
    const L = sceneLayout(w, h, inset);
    assert.equal(L.slots.length, 6);
    for (const s of L.slots) {
      assert.ok(s.left >= inset && s.left + s.size <= w - inset, `${w}×${h}: ${s.left}`);
      assert.ok(s.top + s.size > L.counterTop && s.top + s.size < L.counterTop + L.counter, `${w}×${h}: base`);
    }
    for (let i = 1; i < 6; i++) assert.ok(L.slots[i].left >= L.slots[i - 1].left + L.slots[i - 1].size, `${w}×${h} ${i}`);
  }
});
