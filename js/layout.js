// Scene layout, landscape: you're in the pool, looking at a swim-up bar at eye level. From the top:
// the striped umbrella canopy (the top bar sits on it), the bar's back wall, the back tier of six
// drinks standing on a raised shelf, the front tier of six standing on the counter, the counter's
// front, and the pool water where the flamingo floats.
// The drinks get as big as the screen allows; the canopy, counter and water take only what's left.
// `sceneLayout` is pure so it can be tested; `fitScene` applies it.

export const PER_ROW = 6;
export const ROWS = 2;
export const COUNT = PER_ROW * ROWS;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const MIN_CANOPY = 52; // room for the top bar, which sits on the canopy
export const MIN_COUNTER = 26;
export const MIN_WATER = 44;
export const MAX_DRINK = 190;
export const MIN_DRINK = 56;
const SIDE = 10; // space between the screen's safe edge and the drinks
// The drink art is a square with margins: 5% under the glass, about 5% over the straws, and at least
// 10% at each side (the widest glass is 79% of the picture). So:
const SINK = 0.05; // each drink sinks this far into its shelf, to stand on it
const OVERLAP = 0.09; // a back drink's picture overlaps the top of the front drink's, margin on margin
const PITCH = 0.84; // drinks stand this far apart (centre to centre), as a share of their size
const TUCK = 0.05; // a back drink's straw may tuck under the canopy's scallops this far

/**
 * Sizes and positions for a scene `width` × `height` CSS pixels, with `inset` px of safe area on each
 * side (the notch, in landscape). Returns the drink size, the zone edges (y), and each slot's box
 * (left, top, size, row). Slots 0–5 are the back tier and 6–11 the front, each left to right.
 */
export function sceneLayout(width, height, inset = 0) {
  const rowW = Math.max(0, width - 2 * (inset + SIDE));
  const pitchMax = rowW / PER_ROW;
  const byWidth = (pitchMax - 1) / PITCH; // 1px to spare for rounding
  // From the canopy's edge down: the back drink (less what tucks under the canopy), the front drink
  // (less the overlap), less what the front drink sinks into the counter.
  const stack = 2 - OVERLAP - SINK - TUCK;
  const byHeight = (height - MIN_CANOPY - MIN_COUNTER - MIN_WATER) / stack;
  const drink = Math.floor(clamp(Math.min(byWidth, byHeight, MAX_DRINK), MIN_DRINK, MAX_DRINK));

  // Spare height goes to the water, the counter and the canopy, up to a natural size each; whatever is
  // left shows more of the back wall between the canopy and the back tier.
  let spare = Math.max(0, Math.round(height) - Math.ceil(drink * stack) - MIN_CANOPY - MIN_COUNTER - MIN_WATER);
  const grow = (min, natural) => { const add = Math.min(spare, Math.max(0, Math.round(natural) - min)); spare -= add; return min + add; };
  const water = grow(MIN_WATER, height * 0.2);
  const counter = grow(MIN_COUNTER, height * 0.1);
  const canopy = grow(MIN_CANOPY, height * 0.18);

  const waterTop = Math.round(height - water);
  const counterTop = waterTop - counter; // y of the front counter's top edge, where the front tier stands
  const frontBase = counterTop + Math.round(drink * SINK); // bottom edge of each front drink's box
  const frontTop = frontBase - drink;
  const backBase = frontTop + Math.round(drink * OVERLAP);
  const backTop = backBase - drink;
  const shelfTop = backBase - Math.round(drink * SINK); // the raised shelf the back tier stands on

  const pitch = Math.min(pitchMax, drink * 1.1); // on wide screens, spread out a little, no more
  const rowLeft = (width - pitch * PER_ROW) / 2;
  const slots = Array.from({ length: COUNT }, (_, i) => {
    const row = i < PER_ROW ? 0 : 1;
    const cx = rowLeft + pitch * ((i % PER_ROW) + 0.5);
    return { left: Math.round(cx - drink / 2), top: row === 0 ? backTop : frontTop, size: drink, row };
  });

  return { drink, pitch: Math.round(pitch), canopy, shelfTop, counterTop, counter, waterTop, water, backTop, frontTop, slots };
}

/** Measure the scene element, lay it out, and set its CSS variables. */
export function fitScene(scene) {
  const { width, height } = scene.getBoundingClientRect();
  // The scene's side padding is the notch's safe area (see .scene in styles.css), already in px here.
  const inset = parseFloat(getComputedStyle(scene).paddingLeft) || 0;
  const L = sceneLayout(width, height, inset);
  const s = scene.style;
  s.setProperty('--drink', `${L.drink}px`);
  s.setProperty('--canopy-h', `${L.canopy}px`);
  s.setProperty('--shelf-top', `${L.shelfTop}px`);
  s.setProperty('--counter-top', `${L.counterTop}px`);
  s.setProperty('--counter-h', `${L.counter}px`);
  s.setProperty('--water-top', `${L.waterTop}px`);
  s.setProperty('--row-top', `${L.backTop}px`);
  return L;
}
