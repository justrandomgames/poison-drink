// Scene layout, portrait only: canopy on top, the bar with its 6 drinks (2 rows of 3) in the middle,
// the pool at the bottom. The bar and drinks keep their size; on short screens the canopy and the
// pool give up height instead. `sceneLayout` is pure so it can be tested; `fitScene` applies it.

export const COLS = 3;
export const ROWS = 2;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const MIN_CANOPY = 44;
export const MIN_POOL = 56;
const CANOPY_ASPECT = 3.2; // the canopy art's width ÷ height, before cropping
const BACK_SCALE = 0.9; // the back row sits further away, so it's drawn a little smaller

/**
 * Sizes and positions for a scene `width` × `height` CSS pixels.
 * Returns the drink size, the three zone heights, and each slot's box (left, top, size) inside the
 * bar zone. Slots are numbered row by row: 0–2 the back row, 3–5 the front row.
 */
export function sceneLayout(width, height) {
  const barW = Math.min(width - 16, 440);
  // Drinks: three across, at most 118px, and small enough that the canopy and pool keep their minimums.
  const byWidth = (barW * 0.92) / COLS;
  const byHeight = (height - MIN_CANOPY - MIN_POOL) / 2.3;
  const drink = Math.floor(clamp(Math.min(byWidth, byHeight, 118), 44, 118));

  const back = Math.round(drink * BACK_SCALE);
  const backBase = back + 4; // bottom edge of the back row
  const frontBase = backBase + Math.round(drink * 0.92); // the front row overlaps the back row by a sliver
  // The bar top (an ellipse) spans from a little above the back row's base to below the front row's.
  const ellipseTop = backBase - Math.round(drink * 0.42);
  const ellipseH = frontBase + Math.round(drink * 0.32) - ellipseTop;
  const barH = ellipseTop + ellipseH;

  const xs = [0.19, 0.5, 0.81].map((f) => Math.round((width - barW) / 2 + barW * f));
  const slots = [];
  for (let row = 0; row < ROWS; row++) {
    const size = row === 0 ? back : drink;
    const base = row === 0 ? backBase : frontBase;
    // Back row drinks spread a little less than the front row, for perspective.
    const spread = row === 0 ? 0.9 : 1;
    for (let col = 0; col < COLS; col++) {
      const cx = width / 2 + (xs[col] - width / 2) * spread;
      slots.push({ left: Math.round(cx - size / 2), top: base - size, size, row });
    }
  }

  const rest = Math.max(0, height - barH);
  const canopy = Math.round(clamp(rest * 0.38, MIN_CANOPY, width / CANOPY_ASPECT));
  const pool = Math.max(rest - canopy, 0);
  return {
    drink, canopy, bar: barH, pool, slots,
    ellipse: { left: Math.round((width - barW) / 2), top: ellipseTop, width: Math.round(barW), height: ellipseH },
  };
}

/** Measure the scene element, lay it out, and set CSS variables and slot positions. */
export function fitScene(scene) {
  const { width, height } = scene.getBoundingClientRect();
  const L = sceneLayout(width, height);
  const s = scene.style;
  s.setProperty('--drink', `${L.drink}px`);
  s.setProperty('--canopy-h', `${L.canopy}px`);
  s.setProperty('--bar-h', `${L.bar}px`);
  s.setProperty('--pool-h', `${L.pool}px`);
  s.setProperty('--ellipse-l', `${L.ellipse.left}px`);
  s.setProperty('--ellipse-t', `${L.ellipse.top}px`);
  s.setProperty('--ellipse-w', `${L.ellipse.width}px`);
  s.setProperty('--ellipse-h', `${L.ellipse.height}px`);
  return L;
}
