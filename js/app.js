// Poison Drink: screens, input and animation. Rules live in game.js; this file only renders them.

import { ICONS, ICON_NAMES, RANDOM_GLYPH } from './icons.js';
import { DRINK_NAMES, FLAMINGO, ALL_ART, SCENE_FILES, drinkSrc } from './drinks.js';
import { ROUNDS, other, newMatch, startSipping, drinksLeft, drinksNow, sip, recordRound, upgradeMatch } from './game.js';
import { fitScene } from './layout.js';
import { animateSwaps } from './shuffle.js';
import { celebrate, stopEffects } from './effects.js';
import { load, save } from './storage.js';

const app = document.getElementById('app');
const toastEl = document.getElementById('toast');

// ---------- State ----------
let setup = { players: [{ name: '', icon: 'cat' }, { name: '', icon: 'dog' }] };
let match = null;
let busy = false; // true while an animation plays; taps are ignored
let modalOpen = false;
let layout = null; // the scene's current sceneLayout()
let slotEls = []; // the drink element standing at each position

const persist = () => save({ setup, match });

// ---------- Helpers ----------
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const nameOf = (p) => match.players[p].name;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const speed = (ms) => (reducedMotion() ? Math.round(ms * 0.3) : ms);

function tile(icon, extraClass = '') {
  return `<span class="tile ${extraClass}"><svg viewBox="0 0 256 256" aria-hidden="true">${ICONS[icon] ?? ''}</svg></span>`;
}

let toastTimer = null;
function toast(text, ms = 1700) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
}

function setScreen(html) {
  closeModal();
  toastEl.classList.remove('show');
  layout = null;
  slotEls = [];
  app.innerHTML = html;
  app.scrollTop = 0;
}

// ---------- Art preloading ----------
// Every image is downloaded and decoded before the first round, so nothing pops in late (the
// poisoned drinks above all). The Image objects stay referenced, which keeps them in memory.
const artLoads = new Map(); // src → Promise<boolean>
let artReady = false;

function preloadArt() {
  const all = ALL_ART.map((src) => {
    if (!artLoads.has(src)) {
      const img = new Image();
      img.src = src;
      artLoads.set(src, img.decode().then(() => true, () => false).then((ok) => { img.dataset.ok = ok; return ok; }));
    }
    return artLoads.get(src);
  });
  // The scene's CSS fallbacks stay on until its photos have loaded.
  Promise.all(SCENE_FILES.map((s) => artLoads.get(s))).then((oks) => {
    if (oks.every(Boolean)) document.documentElement.classList.add('art-ok');
  });
  return Promise.all(all).then(() => { artReady = true; });
}

/** Resolves when the art is ready, or after 10 s on a bad connection. */
const artOrTimeout = () => Promise.race([preloadArt(), wait(10_000)]);

// ---------- Setup ----------
function showSetup() {
  stopEffects();
  const panel = (p) => {
    const player = setup.players[p];
    const icons = ICON_NAMES.map((name) => `
      <button class="icon-choice" data-action="icon" data-player="${p}" data-icon="${name}"
        aria-pressed="${player.icon === name}" aria-label="${name.replace(/-/g, ' ')}">${tile(name)}</button>`).join('');
    const random = `
      <button class="icon-choice icon-random" data-action="icon-random" data-player="${p}" aria-label="Random icon">
        <span class="tile"><svg viewBox="0 0 256 256" aria-hidden="true">${RANDOM_GLYPH}</svg></span></button>`;
    return `
      <section class="player-panel p${p}">
        <h2>Player ${p + 1}</h2>
        <input class="name-input" data-player="${p}" type="text" maxlength="12" autocomplete="off"
          autocapitalize="words" spellcheck="false" placeholder="Player ${p + 1}'s name"
          aria-label="Player ${p + 1} name" value="${esc(player.name)}">
        <div class="icon-grid" role="group" aria-label="Player ${p + 1} icon">${random}${icons}</div>
      </section>`;
  };
  setScreen(`
    <div class="screen setup">
      <h1 class="title"><span class="t-pink">Poison</span> <span class="t-purple">Drink</span></h1>
      <p class="subtitle">Watch the flamingo poison a drink, follow it through the shuffle, and don't sip it!</p>
      <div class="players">${panel(0)}${panel(1)}</div>
      <div class="setup-footer"><button class="btn btn-green" data-action="start">Start</button></div>
    </div>`);
  app.querySelectorAll('.icon-choice[aria-pressed="true"]').forEach((b) => b.scrollIntoView({ block: 'nearest', inline: 'center' }));
}

function selectIcon(p, icon) {
  setup.players[p].icon = icon;
  const grid = app.querySelectorAll('.icon-grid')[p];
  grid.querySelectorAll('.icon-choice[data-icon]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.icon === icon)));
  readNames();
  persist();
  return grid.querySelector(`.icon-choice[data-icon="${icon}"]`);
}

/** Picks a random icon other than this player's current one and the other player's. */
function randomIcon(p, button) {
  const taken = [setup.players[p].icon, setup.players[1 - p].icon];
  const choices = ICON_NAMES.filter((n) => !taken.includes(n));
  const chosen = selectIcon(p, choices[Math.floor(Math.random() * choices.length)]);
  button.querySelector('.tile').animate(
    [{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(-20deg) scale(0.85)' }, { transform: 'rotate(360deg) scale(1)' }],
    { duration: 450, easing: 'ease-out' },
  );
  chosen.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  chosen.querySelector('.tile').animate(
    [{ transform: 'scale(0.6)' }, { transform: 'scale(1.15)', offset: 0.7 }, { transform: 'scale(1)' }],
    { duration: 380, delay: 200, easing: 'ease-out' },
  );
}

function readNames() {
  app.querySelectorAll('.name-input').forEach((input) => {
    setup.players[Number(input.dataset.player)].name = input.value.trim();
  });
}

function playersForMatch() {
  return setup.players.map((p, i) => ({ name: p.name || `Player ${i + 1}`, icon: p.icon }));
}

function startMatch() {
  match = newMatch(Math.random, playersForMatch());
  persist();
  preloadArt();
  showRoundIntro();
}

// ---------- Cover screens ----------
function cover({ player = null, kicker = '', title, text = '', button, action, disabled = false }) {
  const cls = player === null ? 'neutral' : `p${player}`;
  setScreen(`
    <div class="screen cover ${cls}">
      ${player === null ? '' : tile(match.players[player].icon)}
      ${kicker ? `<p class="kicker">${kicker}</p>` : ''}
      <h1>${title}</h1>
      ${text ? `<p>${text}</p>` : ''}
      <button class="btn" data-action="${action}" ${disabled ? 'disabled' : ''}>${button}</button>
    </div>`);
}

const roundLabel = () => `Round ${match.roundNumber} of ${ROUNDS}`;

function showRoundIntro() {
  const p = match.round.starter;
  const ready = artReady;
  cover({
    player: p,
    kicker: roundLabel(),
    title: `${esc(nameOf(p))} sips first`,
    text: "Watch the flamingo poison a drink, then follow it through the shuffle!",
    button: ready ? "Let's go" : 'Mixing the drinks…',
    action: 'go',
    disabled: !ready,
  });
  if (!ready) {
    artOrTimeout().then(() => {
      const btn = app.querySelector('[data-action="go"]');
      if (!btn) return;
      btn.disabled = false;
      btn.textContent = "Let's go";
    });
  }
}

function showResumeCover() {
  const p = match.round.turn;
  cover({
    player: p,
    kicker: 'Welcome back',
    title: `${esc(nameOf(p))}'s turn`,
    text: `${roundLabel()}, right where you left off. The poisoned drink hasn't moved.`,
    button: 'Keep playing',
    action: 'board',
  });
}

// ---------- Top bar ----------
function bannerHtml() {
  const r = match.round;
  if (r.phase === 'poisoning') return `<div class="banner">${bannerNote ?? 'Watch the flamingo…'}</div>`;
  if (r.phase === 'over') return `<div class="banner p${r.loser}">${esc(nameOf(r.loser))} got the poisoned drink!</div>`;
  const last = drinksLeft(r) === 1 ? ' Only one drink left… gulp.' : '';
  return `<div class="banner p${r.turn}">${esc(nameOf(r.turn))}'s turn.${last}</div>`;
}

function dotsHtml() {
  return `<span class="dots" aria-label="${roundLabel()}">${Array.from({ length: ROUNDS }, (_, k) => {
    const won = match.history[k];
    const cls = won === undefined ? (k === match.roundNumber - 1 && match.stage === 'rounds' ? 'now' : '') : `won${won}`;
    return `<span class="dot ${cls}"></span>`;
  }).join('')}</span>`;
}

function chip(p) {
  const r = match.round;
  const active = r.phase === 'sipping' && r.turn === p;
  return `
    <div class="chip p${p} ${active ? 'active' : ''}">
      ${tile(match.players[p].icon)}
      <span class="chip-text"><span class="chip-name">${esc(nameOf(p))}</span><span class="chip-score">${match.score[p]}</span></span>
    </div>`;
}

function hudHtml() {
  return `${chip(0)}
    <div class="mid">${dotsHtml()}<button class="menu-btn" data-action="menu" aria-label="Menu">•••</button></div>
    ${chip(1)}
    ${bannerHtml()}`;
}

function updateHud() {
  const hud = app.querySelector('.hud');
  if (hud) hud.innerHTML = hudHtml();
}

// ---------- The scene ----------
function drinkButton(pos, id) {
  const r = match.round;
  const sipped = r.sipped[pos] !== null;
  const where = `${pos < 6 ? 'back' : 'front'} row, ${(pos % 6) + 1} from the left`;
  // Only the .hit area inside takes taps: the picture's see-through margins overlap the neighbours'.
  return `<button class="drink${sipped ? ' sipped' : ''}" data-action="drink" data-id="${id}" data-pos="${pos}"
      aria-label="${esc(DRINK_NAMES[id])}, ${sipped ? `sipped by ${esc(nameOf(r.sipped[pos]))}` : where}">
      <img src="${drinkSrc(id)}" alt="" draggable="false"><span class="hit"></span></button>`;
}

/** Draw the game screen: the bar, with the round's twelve drinks in two tiers. */
function showGame() {
  setScreen(`
    <div class="screen game">
      <div class="scene ${artReady ? '' : 'loading'}">
        <div class="wall"></div>
        <div class="pole"></div>
        <div class="shelf"></div>
        <div class="canopy"></div>
        <div class="counter"></div>
        <div class="water"></div>
        <img class="flamingo" src="${FLAMINGO.float}" alt="" draggable="false">
        ${drinksNow(match.round).map((id, pos) => drinkButton(pos, id)).join('')}
      </div>
      <header class="hud">${hudHtml()}</header>
    </div>`);
  const scene = app.querySelector('.scene');
  slotEls = [...scene.querySelectorAll('.drink')];
  relayoutNow();
  if (!artReady) artOrTimeout().then(() => scene.classList.remove('loading'));
}

function placeDrink(el, slot) {
  el.style.left = `${slot.left}px`;
  el.style.top = `${slot.top}px`;
  el.style.width = `${slot.size}px`;
  el.style.height = `${slot.size}px`;
  el.classList.toggle('front', slot.row === 1);
}

/**
 * The flamingo's spot in the pool, and its spot leaning over drink `pos` (default: the middle of the
 * front tier). At home it floats close to you, in the bottom right corner, partly out of the picture,
 * with its head just over the counter's edge.
 */
function flamingoSpots(pos = null) {
  const L = layout;
  const scene = app.querySelector('.scene');
  const { width, height } = scene.getBoundingClientRect();
  const inset = parseFloat(getComputedStyle(scene).paddingLeft) || 0;
  const size = Math.round(Math.max(96, Math.min(L.drink * 1.35, height * 0.55, 260)));
  const slot = L.slots[pos ?? 8];
  return {
    size,
    // The float picture's head starts 22% down from its top.
    home: { left: width - inset - size * 0.92, top: Math.max(L.counterTop - size * 0.3, height - size * 0.78) },
    bar: {
      // It faces left, and leaning, its beak's tip is about 9% in from the left and 47% down:
      // it goes to the top of the drink's glass.
      left: Math.max(-size * 0.05, Math.min(width - size, slot.left + slot.size / 2 - size * 0.09)),
      top: slot.top + slot.size * 0.3 - size * 0.47,
    },
  };
}

function placeFlamingo(spot) {
  const fl = app.querySelector('.flamingo');
  const { size } = flamingoSpots();
  fl.style.width = `${size}px`;
  fl.style.height = `${size}px`;
  fl.style.left = `${spot.left}px`;
  fl.style.top = `${spot.top}px`;
}

let relayoutPending = false;
function relayoutNow() {
  const scene = app.querySelector('.scene');
  if (!scene) return;
  if (busy) { relayoutPending = true; return; }
  layout = fitScene(scene);
  slotEls.forEach((el, pos) => placeDrink(el, layout.slots[pos]));
  placeFlamingo(flamingoSpots().home);
}

function lock(locked) {
  busy = locked;
  app.querySelector('.scene')?.classList.toggle('locked', locked);
  if (!locked && relayoutPending) { relayoutPending = false; relayoutNow(); }
}

/** Move an element between two { left, top } spots, bobbing like it's paddling. */
function paddle(el, from, to, ms) {
  const frames = [];
  const steps = 8;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const ease = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    frames.push({
      left: `${from.left + (to.left - from.left) * ease}px`,
      top: `${from.top + (to.top - from.top) * ease - Math.sin(t * Math.PI * 4) * 3}px`,
      transform: `rotate(${Math.sin(t * Math.PI * 4) * 5}deg)`,
    });
  }
  return el.animate(frames, { duration: speed(ms), fill: 'forwards' }).finished.then(() => {
    el.style.left = `${to.left}px`;
    el.style.top = `${to.top}px`;
    el.getAnimations().forEach((a) => a.cancel());
  });
}

function sparkles(count, area, ms) {
  const scene = app.querySelector('.scene');
  const out = [];
  for (let i = 0; i < count; i++) {
    const s = document.createElement('span');
    s.className = 'sparkle';
    const size = 10 + Math.random() * 16;
    s.style.width = `${size}px`;
    s.style.height = `${size}px`;
    s.style.left = `${area.left + Math.random() * (area.width - size)}px`;
    s.style.top = `${area.top + Math.random() * (area.height - size)}px`;
    scene.append(s);
    out.push(s.animate(
      [{ opacity: 0, transform: 'scale(0.2) rotate(0)' }, { opacity: 1, transform: 'scale(1) rotate(45deg)', offset: 0.4 }, { opacity: 0, transform: 'scale(0.3) rotate(90deg)' }],
      { duration: speed(ms * (0.5 + Math.random() * 0.5)), delay: speed(Math.random() * ms * 0.5), fill: 'both' },
    ).finished.then(() => s.remove(), () => s.remove()));
  }
  return Promise.all(out);
}

let bannerNote = null; // replaces the poisoning banner while the shuffle plays

/** The shuffle starts gently and speeds up: about 4 seconds in all. */
const shuffleStepMs = (k) => speed(Math.max(165, 430 - k * 24));

/**
 * Everyone watches: the flamingo paddles up to one drink, leans over, and poisons it (it fizzes
 * purple, then the fizz sinks in and it looks like the others again). The flamingo paddles home and
 * the drinks shuffle, faster and faster. Players who follow the poisoned drink can avoid it.
 * The animation shows exactly the swaps the rules apply (round.shuffle).
 */
async function poisonSequence() {
  const r = match.round;
  const fl = app.querySelector('.flamingo');
  lock(true);
  bannerNote = null;
  updateHud();
  await wait(speed(500));
  // The drink stays in front of the flamingo, so everyone sees which one it poisons.
  const target = slotEls[r.poisonedAt];
  target.style.zIndex = 8;
  let spots = flamingoSpots(r.poisonedAt);
  await paddle(fl, spots.home, spots.bar, 1300);
  fl.src = FLAMINGO.lean;
  await fl.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-10deg) translateY(5%)' }, { transform: 'rotate(0)' }], { duration: speed(600) }).finished;

  // The poison goes in.
  const img = target.querySelector('img');
  const s = layout.slots[r.poisonedAt];
  img.src = drinkSrc(r.drinks[r.poisonedAt], true);
  target.classList.add('poisoned');
  bubbles(target);
  await Promise.all([
    sparkles(14, { left: s.left - 10, top: s.top - 10, width: s.size + 20, height: s.size + 20 }, 1100),
    img.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: speed(600) }).finished,
  ]);
  fl.src = FLAMINGO.smug;
  await wait(speed(1100));
  // The fizz sinks in: from here it looks just like the others.
  await img.animate([{ opacity: 1 }, { opacity: 0.2 }], { duration: speed(350), fill: 'forwards' }).finished;
  img.src = drinkSrc(r.drinks[r.poisonedAt]);
  target.classList.remove('poisoned');
  await img.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: speed(350), fill: 'forwards' }).finished;
  img.getAnimations().forEach((a) => a.cancel());

  fl.src = FLAMINGO.float;
  spots = flamingoSpots(r.poisonedAt);
  await paddle(fl, spots.bar, spots.home, 1000);
  target.style.zIndex = '';

  bannerNote = 'Keep your eye on the poisoned drink!';
  updateHud();
  await wait(speed(700));
  slotEls = await animateSwaps(slotEls, layout.slots, r.shuffle, { stepMs: shuffleStepMs, place: placeDrink });
  slotEls.forEach((el, pos) => { el.dataset.pos = pos; });
  bannerNote = null;

  match = { ...match, round: startSipping(match.round) };
  persist();
  updateHud();
  lock(false);
}

// ---------- Sipping ----------
function sipAnimation(el) {
  return el.querySelector('img').animate(
    [
      { transform: 'rotate(0) translateY(0)' },
      { transform: 'rotate(-13deg) translateY(-6%)', offset: 0.3 },
      { transform: 'rotate(-9deg) translateY(-6%)', offset: 0.45 },
      { transform: 'rotate(-14deg) translateY(-6%)', offset: 0.6 },
      { transform: 'rotate(-9deg) translateY(-6%)', offset: 0.75 },
      { transform: 'rotate(0) translateY(0)' },
    ],
    { duration: speed(750), easing: 'ease-in-out' },
  ).finished;
}

function shake(el) {
  el.querySelector('img').animate(
    [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }],
    { duration: 320 },
  );
}

function bubbles(el, count = 12) {
  const scene = app.querySelector('.scene');
  const box = el.getBoundingClientRect();
  const sc = scene.getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const b = document.createElement('span');
    b.className = 'bubble';
    const size = 5 + Math.random() * 9;
    b.style.width = `${size}px`;
    b.style.height = `${size}px`;
    b.style.left = `${box.left - sc.left + box.width * (0.3 + Math.random() * 0.4)}px`;
    b.style.top = `${box.top - sc.top + box.height * 0.25}px`;
    scene.append(b);
    b.animate(
      [{ transform: 'translate(0, 0) scale(0.4)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(${(Math.random() - 0.5) * 50}px, ${-40 - Math.random() * 50}px) scale(1)`, opacity: 0 }],
      { duration: speed(900 + Math.random() * 700), delay: speed(Math.random() * 900), fill: 'both' },
    ).finished.then(() => b.remove(), () => b.remove());
  }
}

/** The poisoned drink swaps to its fizzing image, and the flamingo looks smug. */
async function revealPoison(el, animate = true) {
  const img = el.querySelector('img');
  img.src = drinkSrc(el.dataset.id, true);
  el.classList.add('poisoned');
  const fl = app.querySelector('.flamingo');
  fl.src = FLAMINGO.smug;
  if (!animate) return;
  bubbles(el);
  await Promise.all([
    img.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(0.95)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: speed(650) }).finished,
    fl.animate([{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-14%) scale(1.08)' }, { transform: 'translateY(0) scale(1)' }], { duration: speed(600), easing: 'ease-out' }).finished,
  ]);
  bubbles(el, 8);
}

async function onDrink(el) {
  if (busy || modalOpen) return;
  const r = match.round;
  if (r.phase !== 'sipping') return;
  const pos = Number(el.dataset.pos);
  const res = sip(r, pos);
  if (res.outcome === 'already') {
    shake(el);
    toast(`${nameOf(r.sipped[pos])} already sipped that one, try another.`);
    return;
  }
  match = { ...match, round: res.round };
  persist();
  lock(true);
  await sipAnimation(el);
  if (res.outcome === 'safe') {
    el.classList.add('sipped');
    toast(`Phew! ${nameOf(r.turn)}'s safe.`);
    updateHud();
    lock(false);
    return;
  }
  updateHud();
  await revealPoison(el);
  await wait(speed(900));
  lock(false);
  showRoundOver(true);
}

// ---------- Round over ----------
function showRoundOver(party) {
  const r = match.round;
  const loser = r.loser;
  const winner = other(loser);
  const last = match.roundNumber === ROUNDS;
  const score = match.score.map((s, i) => (i === winner ? s + 1 : s));
  openModal(`
    <div class="modal p${winner}">
      ${tile(match.players[winner].icon)}
      <h2>${esc(nameOf(loser))} got the poisoned drink! Blech!</h2>
      <p class="winner">${esc(nameOf(winner))} wins the round!</p>
      <div class="mini-score"><span class="s0">${esc(nameOf(0))} ${score[0]}</span> – <span class="s1">${score[1]} ${esc(nameOf(1))}</span></div>
      <button class="btn btn-primary" data-action="next-round">${last ? 'See results' : 'Next round'}</button>
    </div>`, { low: true }); // low on the screen, so the fizzing drink stays in view
  if (party) celebrate();
}

function nextRound() {
  if (match.round.phase !== 'over') return;
  stopEffects();
  match = recordRound(match, Math.random);
  persist();
  if (match.stage === 'rounds') showRoundIntro();
  else showResults(true);
}

// ---------- Results ----------
/** Where the bonus game will go once it's decided (PRD open questions 1–3). Empty for now. */
const bonusOffer = () => '';

function showResults(party) {
  const w = match.winner;
  setScreen(`
    <div class="screen results p${w}">
      <div class="results-art">
        ${tile(match.players[w].icon)}
        <img class="results-flamingo" src="${FLAMINGO.smug}" alt="">
      </div>
      <div class="results-text">
        <h1>${esc(nameOf(w))} wins!</h1>
        <div class="final-score"><span class="s0">${match.score[0]}</span> – <span class="s1">${match.score[1]}</span></div>
        ${dotsHtml()}
        ${bonusOffer()}
        <div class="btn-row"><button class="btn btn-green" data-action="again">Play again</button></div>
        <button class="btn btn-ghost" data-action="to-setup">New players</button>
      </div>
    </div>`);
  if (party) celebrate();
}

// ---------- Menu & modal ----------
function openModal(html, { low = false } = {}) {
  closeModal();
  const wrap = document.createElement('div');
  wrap.className = `modal-backdrop${low ? ' low' : ''}`;
  wrap.innerHTML = html;
  wrap.addEventListener('click', onClick);
  document.body.append(wrap);
  modalOpen = true;
  wrap.querySelector('button')?.focus({ preventScroll: true });
}

function closeModal() {
  document.querySelectorAll('.modal-backdrop').forEach((m) => m.remove());
  modalOpen = false;
}

function showMenu() {
  if (busy) return;
  openModal(`
    <div class="modal">
      <h2>Paused</h2>
      <p>${roundLabel()}</p>
      <button class="btn btn-primary" data-action="menu-close">Keep playing</button>
      <button class="btn btn-plain" data-action="menu-restart">Restart match</button>
      <button class="btn btn-plain" data-action="to-setup">New players</button>
    </div>`);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && match) persist();
});

// ---------- Events ----------
function onClick(e) {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  switch (btn.dataset.action) {
    case 'icon': selectIcon(Number(btn.dataset.player), btn.dataset.icon); break;
    case 'icon-random': randomIcon(Number(btn.dataset.player), btn); break;
    case 'start': readNames(); startMatch(); break;
    case 'to-setup': stopEffects(); match = null; persist(); showSetup(); break;
    case 'go': showGame(); poisonSequence(); break;
    case 'board': showGame(); break;
    case 'drink': onDrink(btn); break;
    case 'next-round': nextRound(); break;
    case 'again': stopEffects(); startMatch(); break;
    case 'menu': showMenu(); break;
    case 'menu-close': closeModal(); break;
    case 'menu-restart': startMatch(); break;
    default: break;
  }
}

app.addEventListener('click', onClick);
document.addEventListener('touchstart', () => {}, { passive: true }); // lets :active press styles work on iOS
app.addEventListener('input', (e) => {
  if (e.target.matches('.name-input')) setup.players[Number(e.target.dataset.player)].name = e.target.value.trim();
});
app.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches('.name-input')) e.target.blur();
});

let resizeFrame = null;
window.addEventListener('resize', () => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(relayoutNow);
});

// ---------- Start ----------
function resume() {
  if (match.stage === 'finished') return showResults(false);
  const r = match.round;
  if (r.phase === 'over') {
    // Re-show the finished round: the poisoned drink fizzing, the smug flamingo, the result.
    showGame();
    revealPoison(slotEls[r.poison], false);
    return showRoundOver(false);
  }
  // The app closed during the flamingo or the shuffle: show it all again from the start. Nothing in it
  // is secret, and players need to see it to follow the poisoned drink.
  if (r.phase === 'poisoning') return showRoundIntro();
  return showResumeCover();
}

function start() {
  const saved = load();
  if (saved?.setup?.players?.length === 2) setup = saved.setup;
  try {
    if (saved?.match) {
      match = upgradeMatch(saved.match);
      preloadArt();
      resume();
    } else {
      showSetup();
    }
  } catch (err) {
    // A saved game we can't resume (for example from an older version): start fresh, keep the players.
    console.error('Could not resume saved game', err);
    match = null;
    persist();
    if (saved?.setup?.players?.length === 2) startMatch();
    else showSetup();
  }
  document.documentElement.dataset.ready = '1';
}

start();

if ('serviceWorker' in navigator && !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
  const precache = (worker) => worker?.postMessage({ type: 'precache', urls: ALL_ART });
  navigator.serviceWorker.register('sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then((reg) => precache(reg.active))
    .catch(() => {});
  // After an update the new worker takes over (and deletes the old cache), so ask it to cache the art too.
  navigator.serviceWorker.addEventListener('controllerchange', () => precache(navigator.serviceWorker.controller));
}
