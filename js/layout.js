// Scene layout, landscape: you're in the pool, looking at a swim-up bar at eye level. From the top:
// the striped umbrella canopy (the top bar sits on it), the bar's back wall, the six drinks in one row
// standing on the counter, the counter's front, and the pool water where the flamingo floats.
// The drinks keep their size; on short screens the canopy, counter and water give up height first.
// `sceneLayout` is pure so it can be tested; `fitScene` applies it.

export const COUNT = 6;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const MIN_CANOPY = 52; // room for the top bar, which sits on the canopy
export const MIN_COUNTER = 40;
export const MIN_WATER = 52;
export const MAX_DRINK = 124;
export const MIN_DRINK = 56;
const SIDE = 12; // space between the screen's safe edge and the row of drinks
const SINK = 0.05; // the drink art has a 5% margin under the glass; it sinks that far into the counter top

/**
 * Sizes and positions for a scene `width` × `height` CSS pixels, with `inset` px of safe area on each
 * side (the notch, in landscape). Returns the drink size, the zone edges (y), and each slot's box
 * (left, top, size). Slots are numbered left to right.
 */
export function sceneLayout(width, height, inset = 0) {
  const rowW = Math.max(0, width - 2 * (inset + SIDE));
  const byWidth = (rowW / COUNT) * 0.94;
  const byHeight = height - MIN_CANOPY - MIN_COUNTER - MIN_WATER - 8;
  const drink = Math.floor(clamp(Math.min(byWidth, byHeight, MAX_DRINK), MIN_DRINK, MAX_DRINK));

  // Spare height goes to the canopy, the counter and the water, up to a natural size each; whatever is
  // left shows more of the back wall between the canopy and the drinks.
  let spare = Math.max(0, Math.round(height) - drink - MIN_CANOPY - MIN_COUNTER - MIN_WATER);
  const grow = (min, natural) => { const add = Math.min(spare, Math.max(0, Math.round(natural) - min)); spare -= add; return min + add; };
  const water = grow(MIN_WATER, height * 0.22);
  const counter = grow(MIN_COUNTER, height * 0.17);
  const canopy = grow(MIN_CANOPY, height * 0.2);

  const counterTop = height - water - counter; // y of the counter's top edge, where the drinks stand
  const waterTop = height - water;
  const base = counterTop + Math.round(drink * SINK); // bottom edge of each drink's box
  const rowLeft = (width - rowW) / 2;
  const slots = Array.from({ length: COUNT }, (_, i) => {
    const cx = rowLeft + (rowW * (i + 0.5)) / COUNT;
    return { left: Math.round(cx - drink / 2), top: Math.round(base - drink), size: drink };
  });

  return { drink, canopy: Math.round(canopy), counterTop: Math.round(counterTop), counter: Math.round(counter), waterTop: Math.round(waterTop), water: Math.round(water), rowTop: Math.round(base - drink), slots };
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
  s.setProperty('--counter-top', `${L.counterTop}px`);
  s.setProperty('--counter-h', `${L.counter}px`);
  s.setProperty('--water-top', `${L.waterTop}px`);
  s.setProperty('--row-top', `${L.rowTop}px`);
  return L;
}
