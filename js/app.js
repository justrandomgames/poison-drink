// Poison Drink: screens, input and animation. Rules live in game.js; this file only renders them.

import { ICONS, ICON_NAMES, RANDOM_GLYPH } from './icons.js';
import { DRINK_NAMES, FLAMINGO, ALL_ART, SCENE_FILES, drinkSrc } from './drinks.js';
import { ROUNDS, other, newMatch, startSipping, drinksLeft, sip, recordRound, upgradeMatch } from './game.js';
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
      <p class="subtitle">The flamingo poisoned one drink. Take turns sipping. Don't get it!</p>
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
    text: "The flamingo's about to poison a drink. Get ready to close your eyes!",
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
  if (r.phase === 'poisoning') return '<div class="banner">The flamingo is up to something…</div>';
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
/** A drink on the bar. A sipped one shows its empty glass. Only the glass (.hit) takes taps. */
function drinkButton(id, pos) {
  const sipped = match.round.sipped[pos] !== null;
  return `<button class="drink${sipped ? ' sipped' : ''}" data-action="drink" data-id="${id}" data-pos="${pos}"
      aria-label="${esc(DRINK_NAMES[id])}${sipped ? ', empty' : ''}">
      <img src="${drinkSrc(id, sipped ? 'empty' : '')}" alt="" draggable="false"><span class="hit"></span></button>`;
}

/**
 * Draw the game screen. With `order` the drinks stand in that order (the order before the shuffle,
 * while the flamingo is about to poison them); otherwise in the round's order.
 */
function showGame(order = match.round.drinks) {
  setScreen(`
    <div class="screen game">
      <header class="hud">${hudHtml()}</header>
      <div class="scene ${artReady ? '' : 'loading'}">
        <div class="canopy"></div>
        <div class="pole"></div>
        <div class="bar"><div class="bar-top"></div>${order.map(drinkButton).join('')}</div>
        <div class="pool"></div>
        <div class="cloud"></div>
        <img class="flamingo" src="${FLAMINGO.float}" alt="" draggable="false">
      </div>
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

/** The flamingo's spot in the pool, and its spot at the front of the bar. */
function flamingoSpots() {
  const L = layout;
  const scene = app.querySelector('.scene').getBoundingClientRect();
  const size = Math.round(Math.max(64, Math.min(L.drink * 1.35, 150, L.pool * 1.25 + 20)));
  const barTop = L.canopy;
  return {
    size,
    home: { left: scene.width - size - 8, top: scene.height - size - Math.max(4, (L.pool - size) * 0.35) },
    bar: { left: scene.width / 2 - size * 0.62, top: barTop + L.ellipse.top + L.ellipse.height - size * 0.78 },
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

const CLOSED_EYE = `<svg class="eyes-icon" viewBox="0 0 120 60" aria-hidden="true">
  <path d="M12 18 Q60 58 108 18" />
  <path d="M30 34 L22 48 M48 41 L45 56 M72 41 L75 56 M90 34 L98 48" />
</svg>`;
const EYES_READ_MS = 1800; // time to read "close your eyes" before the count starts
const EYES_COUNT = 5;

/**
 * Everyone closes their eyes and counts to five out loud; the screen goes dark too, so a peek shows
 * nothing. The counting is the cue to open (there's no sound), and the screen says "Open your eyes!"
 * at five. The count runs in real seconds, even with reduced motion, because it's paced to voices.
 */
function eyesClosed() {
  const el = document.createElement('div');
  el.className = 'eyes';
  el.setAttribute('role', 'status');
  el.innerHTML = `${CLOSED_EYE}
    <p class="eyes-title">Everybody close your eyes!</p>
    <p class="eyes-text">Count to five out loud. No peeking!</p>
    <p class="eyes-count" aria-hidden="true"></p>`;
  app.querySelector('.screen').append(el);
  const count = el.querySelector('.eyes-count');
  const shut = wait(EYES_READ_MS);
  const counted = (async () => {
    await shut;
    for (let n = 1; n <= EYES_COUNT; n++) {
      count.textContent = n;
      count.animate([{ transform: 'scale(1.4)', opacity: 0.4 }, { transform: 'scale(1)', opacity: 1 }], { duration: 300, easing: 'ease-out' });
      await wait(1000);
    }
  })();
  const open = async () => {
    el.classList.add('open');
    el.querySelector('.eyes-title').textContent = 'Open your eyes!';
    count.textContent = '';
    await wait(1100);
    await el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: 'forwards' }).finished;
    el.remove();
  };
  return { shut, counted, open };
}

/**
 * Everyone closes their eyes. In the dark, the flamingo paddles up, leans over, and a poison cloud
 * covers the whole bar. Eyes open on the sparkling cloud; the drinks shuffle as it clears, and the
 * flamingo paddles home. Which drink got the poison is never shown: it's picked in game.js,
 * independently of this animation.
 */
async function poisonSequence() {
  const r = match.round;
  const fl = app.querySelector('.flamingo');
  const cloud = app.querySelector('.cloud');
  lock(true);
  const eyes = eyesClosed();
  await eyes.shut;
  let spots = flamingoSpots();
  await paddle(fl, spots.home, spots.bar, 1100);
  fl.src = FLAMINGO.lean;
  await fl.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-8deg) translateY(4%)' }, { transform: 'rotate(0)' }], { duration: speed(500) }).finished;
  cloud.animate([{ opacity: 0 }, { opacity: 1 }], { duration: speed(400), fill: 'forwards' });
  fl.src = FLAMINGO.float;
  await eyes.counted;

  const sc = app.querySelector('.scene').getBoundingClientRect();
  const area = { left: 0, top: layout.canopy - 10, width: sc.width, height: layout.bar + 20 };
  await eyes.open();

  // The drinks shuffle where everyone can see, while the cloud clears.
  const fade = cloud.animate([{ opacity: 1 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { duration: speed(2200), fill: 'forwards' });
  const sparkling = sparkles(28, area, 1500);
  slotEls = await animateSwaps(slotEls, layout.slots, r.shuffle, { stepMs: speed(300), place: placeDrink });
  slotEls.forEach((el, pos) => { el.dataset.pos = pos; });
  await Promise.all([fade.finished, sparkling]);

  spots = flamingoSpots();
  await paddle(fl, spots.bar, spots.home, 900);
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
  img.src = drinkSrc(el.dataset.id, 'poison');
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
    // All gone: the glass is empty now.
    el.querySelector('img').src = drinkSrc(el.dataset.id, 'empty');
    el.classList.add('sipped');
    el.setAttribute('aria-label', `${DRINK_NAMES[el.dataset.id]}, empty`);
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
      ${tile(match.players[w].icon)}
      <h1>${esc(nameOf(w))} wins!</h1>
      <div class="final-score"><span class="s0">${match.score[0]}</span> – <span class="s1">${match.score[1]}</span></div>
      ${dotsHtml()}
      <img class="results-flamingo" src="${FLAMINGO.smug}" alt="">
      ${bonusOffer()}
      <div class="btn-row"><button class="btn btn-green" data-action="again">Play again</button></div>
      <button class="btn btn-ghost" data-action="to-setup">New players</button>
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
    case 'go': showGame(match.round.from); poisonSequence(); break;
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
  // Mid-round, or the app closed during the flamingo's animation: the poison was already picked,
  // so skip the animation and go straight to sipping.
  if (r.phase === 'poisoning') {
    match = { ...match, round: startSipping(r) };
    persist();
  }
  return showResumeCover();
}

function start() {
  const saved = load();
  if (saved?.setup?.players?.length === 2) setup = saved.setup;
  try {
    if (saved?.match) {
      match = upgradeMatch(saved.match, Math.random);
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
