// Boot and the one loop: input is read every frame, the game advances in fixed 1/60 s steps and
// the renderer paints what is there. Title, play, paused, won and lost screens. Space retries the
// cave the keeper died in; N rolls a new one.
//
// ?seed=N fixes the cave. ?shot=start|play|end (with &seed=N) stages that scene instead of running
// the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, EMBER, STEP, TILE, VIEW } from './config.js';
import { createGame, MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { ACTION_CONFIRM, ACTION_LIGHT, ACTION_NEW, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const game = createGame(seed);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function writeBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

// In a staged frame the aim sits on the nearest ember, so the shot shows the keeper about to dig one.
function shotAim() {
  const body = game.player.body;
  const from = { x: Math.floor(body.x + 0.375), y: Math.floor(body.y + 0.85) };
  let aim = null;
  let closest = 36;
  for (let y = from.y - 6; y <= from.y + 6; y += 1) {
    for (let x = from.x - 8; x <= from.x + 8; x += 1) {
      if (game.world.get(x, y) !== EMBER) continue;
      const gap = Math.hypot(x - from.x, y - from.y);
      if (gap < closest) {
        closest = gap;
        aim = { x, y };
      }
    }
  }
  if (aim === null) return { x: VIEW.width / 2 + 60, y: VIEW.height / 2 + 20 };
  return { x: (aim.x + 0.5) * TILE - game.camera.x, y: (aim.y + 0.5) * TILE - game.camera.y };
}

function runShot(name) {
  const best = stageShot(name, game);
  const mouse = shotAim();
  let painted = 0;
  function paint() {
    renderer.draw(game, mouse, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, VIEW);
  let best = readBest();
  let hinted = false;
  let accumulator = 0;
  let last = performance.now();

  function finish() {
    const score = game.score();
    if (score > best) {
      best = score;
      writeBest(best);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    const { run } = game;
    const between = run.mode === MODE_TITLE || run.mode === MODE_WON || run.mode === MODE_LOST;

    if (between && (actions & (ACTION_CONFIRM | ACTION_NEW)) !== 0) {
      // Space keeps the cave; N rolls a new one. Either way the lamp is refilled and the run starts.
      if (actions & ACTION_NEW) game.newCave();
      else game.reset();
      run.mode = MODE_PLAY;
      input.dropClicks();
      accumulator = 0;
      if (!hinted) {
        game.hint();
        hinted = true;
      }
    } else if (actions & ACTION_PAUSE && run.mode === MODE_PLAY) run.mode = MODE_PAUSED;
    else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && run.mode === MODE_PAUSED) run.mode = MODE_PLAY;

    let light = Boolean(actions & ACTION_LIGHT);
    while (accumulator >= STEP) {
      const clicks = input.takeClicks();
      const before = run.mode;
      game.step(STEP, { move: input.move(), jump: input.jump(), dig: clicks.dig, place: clicks.place, light, mouse: input.mouse });
      light = false;
      if (before === MODE_PLAY && run.mode !== MODE_PLAY && run.mode !== MODE_PAUSED) finish();
      accumulator -= STEP;
    }
    renderer.draw(game, input.mouse, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.run.mode === MODE_PLAY) game.run.mode = MODE_PAUSED;
  });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
