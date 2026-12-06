// Animates the shuffle on elements standing in slots. What it shows is exactly what game.js applies:
// players follow the poisoned drink through it, so it must never cheat.

const isSwap = (s) => typeof s[0] === 'number';

/**
 * `els[i]` is the element standing in slot i, and `slots[i]` its box ({ left, top, size }).
 * `steps` is a list of steps; each step is a list of swaps [a, b] done at the same time (a bare
 * swap counts as a one-swap step). In a swap, the two elements hop past each other along arcs, one
 * over and one under. `stepMs` is a number, or a function of the step's index for a shuffle that
 * speeds up. Returns the elements in their new slots, in the order `applySwaps` in game.js gives.
 * `place(el, slot)` puts an element in a slot without animation.
 */
export async function animateSwaps(els, slots, steps, { stepMs = 300, lift = 0.45, place }) {
  const order = [...els];
  const box = (s) => ({ left: `${s.left}px`, top: `${s.top}px`, width: `${s.size}px`, height: `${s.size}px` });
  const mid = (from, to, dy) => ({
    left: `${(from.left + to.left) / 2}px`,
    top: `${(from.top + to.top) / 2 + dy}px`,
    width: `${(from.size + to.size) / 2}px`,
    height: `${(from.size + to.size) / 2}px`,
  });
  for (const [k, raw] of steps.entries()) {
    const step = isSwap(raw) ? [raw] : raw;
    const duration = typeof stepMs === 'function' ? stepMs(k) : stepMs;
    const opts = { duration, easing: 'ease-in-out' };
    const moves = step.map(([a, b], n) => {
      const ea = order[a];
      const eb = order[b];
      const sa = slots[a];
      const sb = slots[b];
      // Longer swaps hop higher; the second and third swaps of a step dip the other way, so the paths cross.
      const dist = Math.hypot(sa.left - sb.left, sa.top - sb.top) / sa.size;
      const reach = Math.min(1.4, 0.5 + dist * 0.3);
      const hop = Math.max(sa.size, sb.size) * lift * reach * (n === 0 ? 1 : -0.6);
      ea.style.zIndex = 9;
      eb.style.zIndex = 8;
      return Promise.all([
        ea.animate([box(sa), mid(sa, sb, -hop), box(sb)], opts).finished,
        eb.animate([box(sb), mid(sb, sa, hop * 0.35), box(sa)], opts).finished,
      ]).then(() => {
        place(ea, sb);
        place(eb, sa);
        ea.style.zIndex = '';
        eb.style.zIndex = '';
      });
    });
    await Promise.all(moves);
    for (const [a, b] of step) [order[a], order[b]] = [order[b], order[a]];
  }
  return order;
}
