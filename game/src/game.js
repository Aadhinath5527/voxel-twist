// The rules of a run: the cave and the keeper, the lamp's fuel, the embers carried and broken,
// wardstones raised into a lantern pillar, how deep the keeper has gone, and how a run ends (five
// lanterns lit, or the dark drinking the last of the lamp). One step burns the lamp, carries
// embers back to the nearest lantern, walks and digs the keeper, lights what is ready and places.
//
// A run keeps its cave: reset() rebuilds the same seed, so a keeper retries the layout they died
// in. newCave() rolls a fresh seed and a fresh cave.
import { AIR, DIG, EMBER, HUSHROCK, LAMP, LIGHT, MESSAGE, PILLAR, PILLARS_TO_WIN, PLAYER, SCORE, TILE, VIEW, WARDSTONE, WORLD } from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { createRandom } from './random.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

export function createGame(seed) {
  const camera = { x: 0, y: 0 };
  const run = {
    mode: MODE_TITLE,
    time: 0,
    fuel: LAMP.start,
    embers: 0,
    collected: 0,
    wardstones: 6,
    pillars: 0,
    depth: 0,
    maxDepth: 0,
    message: '',
    messageTime: 0,
    pending: [],
    deposit: 0,
    brimful: false,
    mined: false,
    digTimer: 0,
    score: 0,
  };

  const game = {
    world: null,
    player: null,
    camera,
    run,
    lights: LIGHT,
    reset,
    newCave,
    step,
    follow,
    cellAt,
    digAt,
    placeAt,
    tryLight,
    hint,
  };

  let caveSeed = seed | 0;

  /** Build a cave from `caveSeed` and stand the keeper on the hearth floor. */
  function reset(fresh = false) {
    // The first build keeps the seed it was given; only a new cave rolls another one.
    if (fresh) caveSeed = (Math.random() * 4294967296) | 0;
    game.world = createWorld(createRandom(caveSeed));
    game.player = createPlayer(game.world);
    Object.assign(run, {
      mode: MODE_TITLE,
      time: 0,
      fuel: LAMP.start,
      embers: 0,
      collected: 0,
      wardstones: 6,
      pillars: 0,
      depth: 0,
      maxDepth: 0,
      message: '',
      messageTime: 0,
      deposit: 0,
      brimful: false,
      mined: false,
      digTimer: 0,
      score: 0,
    });
    run.pending.length = 0;
    game.player.spawn(WORLD.homeX, WORLD.homeFloor);
    follow(1);
  }

  /** Roll a new cave and rebuild everything for it. */
  function newCave() {
    reset(true);
  }

  /** Say a line once. One still showing is not cut off: the new line waits behind it. */
  function say(text) {
    if (run.message === text) return;
    if (run.pending.includes(text)) return;
    if (run.message !== '' && run.messageTime > MESSAGE.hold) {
      if (run.pending.length < 4) run.pending.push(text);
      return;
    }
    run.message = text;
    run.messageTime = MESSAGE.time;
  }

  /** One line at a time: the current fades out, then the next waiting line takes its place. */
  function tickMessage(dt) {
    if (run.messageTime > 0) {
      run.messageTime = Math.max(0, run.messageTime - dt);
      if (run.messageTime === 0) run.message = '';
    } else if (run.pending.length > 0) {
      run.message = run.pending.shift();
      run.messageTime = MESSAGE.time;
    }
  }

  /** The one hint of a first run: what the lamp eats. */
  function hint() {
    run.pending.length = 0;
    run.message = 'Break ember to feed your lamp';
    run.messageTime = 4.6;
  }

  /** Ease the camera toward the keeper, kept inside the cave. */
  function follow(rate) {
    const b = game.player.body;
    const tx = (b.x + PLAYER.width / 2) * TILE - VIEW.width / 2;
    const ty = (b.y + PLAYER.height / 2) * TILE - VIEW.height / 2;
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
    camera.x = Math.max(0, Math.min(game.world.width * TILE - VIEW.width, camera.x));
    camera.y = Math.max(0, Math.min(game.world.height * TILE - VIEW.height, camera.y));
  }

  function cellAt(px, py) {
    return { x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) };
  }

  const feetRow = () => Math.floor(game.player.body.y + PLAYER.height);
  const depthNow = () => Math.max(0, feetRow() - WORLD.homeFloor);

  /** Depth plus light: both halves of the score are worth roughly the same. */
  const score = () => Math.round(run.maxDepth) + run.collected * SCORE.ember;

  const breakdown = () => ({
    depth: Math.round(run.maxDepth),
    embers: run.collected,
    emberPoints: run.collected * SCORE.ember,
    total: score(),
  });

  /** How much light the held lamp gives, 0 to 1, for the renderer. */
  const lampStrength = () => 0.35 + 0.65 * Math.min(1, run.fuel / LAMP.max);

  /** Whole seconds the lamp holds at the current burn, for the HUD. */
  const lampSeconds = () => Math.max(0, run.fuel / LAMP.drain);

  /** The nearest lit lantern within reach of the keeper's body, or null. */
  function lanternNear(radius = 1.9) {
    const px = game.player.body.x + PLAYER.width / 2;
    const py = game.player.body.y + PLAYER.height / 2;
    for (const lantern of game.world.state.lanterns) {
      if (Math.hypot(lantern.x + 0.5 - px, lantern.y + 0.5 - py) <= radius) return lantern;
    }
    return null;
  }

  // The readings below are declared after the object that carries them, so they attach here.
  Object.assign(game, { score, breakdown, lampStrength, lampSeconds, lanternNear });

  function digAt(cx, cy) {
    if (!game.player.reaches(cx, cy)) {
      say('Too far to reach');
      return false;
    }
    const id = game.world.get(cx, cy);
    if (id === AIR) return false;
    const dug = game.world.dig(cx, cy);
    if (dug === AIR) {
      say('Only the dark gives way here');
      return false;
    }
    if (dug === EMBER) {
      run.embers += 1;
      run.collected += 1;
      run.fuel = Math.min(LAMP.max, run.fuel + LAMP.spark);
      say(`Ember broken — +${LAMP.spark} lamp, carry it to a lantern`);
    } else {
      run.wardstones = Math.min(99, run.wardstones + 1);
      if (!run.mined) {
        run.mined = true;
        say('Hushrock cracks into wardstone — three raise a pillar');
      }
    }
    return true;
  }

  function placeAt(cx, cy) {
    if (run.wardstones <= 0) {
      say('No wardstone left — break hushrock for more');
      return false;
    }
    if (!game.player.reaches(cx, cy)) {
      say('Too far to place a stone');
      return false;
    }
    if (game.player.overlaps(cx, cy)) {
      say('Not where you are standing');
      return false;
    }
    if (!game.world.place(cx, cy, WARDSTONE)) {
      say('Something already holds that cell');
      return false;
    }
    run.wardstones -= 1;
    const site = game.world.siteForSocket(cx, cy);
    if (site && game.world.siteReady(site)) say('The pillar stands — press E to wake it');
    return true;
  }

  function tryLight() {
    const b = game.player.body;
    const site = game.world.siteNear(b.x + PLAYER.width / 2, b.y + PLAYER.height / 2, PILLAR.reach);
    if (!site) {
      say('Stand at a cold plinth to raise a lantern');
      return false;
    }
    if (!game.world.siteReady(site)) {
      say(`Three wardstones, stacked: ${site.sockets.filter(([x, y]) => game.world.get(x, y) !== AIR).length} of 3`);
      return false;
    }
    if (run.embers < 1) {
      say('An ember to wake it — break one from the rock');
      return false;
    }
    if (!game.world.lightSite(site)) return false;
    run.embers -= 1;
    run.pillars += 1;
    run.fuel = Math.min(LAMP.max, run.fuel + LAMP.lighting);
    if (run.pillars >= PILLARS_TO_WIN) {
      run.mode = MODE_WON;
      run.score = score();
      run.message = '';
      run.messageTime = 0;
      run.pending.length = 0;
    } else {
      say(`Lantern ${run.pillars} of ${PILLARS_TO_WIN} lit — +${LAMP.lighting} lamp`);
    }
    return true;
  }

  /** Standing at a lit lantern feeds it, one ember at a time; a lamp already full says so once. */
  function carry(dt) {
    if (!lanternNear() || run.embers <= 0) {
      run.deposit = 0;
      run.brimful = false;
      return;
    }
    // An ember is only given up when the lamp has room for all of it: no ember burned for nothing.
    if (run.fuel > LAMP.max - LAMP.ember - 0.001) {
      if (!run.brimful) {
        run.brimful = true;
        say('The lamp is nearly full — keep that ember for the dark ahead');
      }
      return;
    }
    run.brimful = false;
    run.deposit += dt;
    if (run.deposit >= 0.18) {
      run.deposit = 0;
      run.embers -= 1;
      run.fuel = Math.min(LAMP.max, run.fuel + LAMP.ember);
      say(`Ember to the flame — +${LAMP.ember} lamp`);
    }
  }

  /** Holding the mouse breaks one block per dig tick; a place is a single press. */
  function work(dt, controls) {
    const cell = cellAt(controls.mouse.x, controls.mouse.y);
    run.digTimer = Math.max(0, run.digTimer - dt);
    if (controls.dig) {
      if (run.digTimer <= 0) {
        digAt(cell.x, cell.y);
        run.digTimer = DIG.every;
      }
    } else run.digTimer = 0;
    if (controls.place) placeAt(cell.x, cell.y);
  }

  /** One step of play. */
  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) return;
    run.time += dt;
    tickMessage(dt);
    run.fuel = Math.max(0, run.fuel - LAMP.drain * dt);
    if (run.fuel <= 0) {
      run.fuel = 0;
      run.mode = MODE_LOST;
      run.score = score();
      run.message = '';
      run.messageTime = 0;
      run.pending.length = 0;
      return;
    }

    game.player.update(dt, controls.move, controls.jump);
    run.depth = depthNow();
    run.maxDepth = Math.max(run.maxDepth, run.depth);

    carry(dt);
    if (controls.light) tryLight();
    work(dt, controls);
    follow(0.12);
  }

  reset();
  return game;
}
