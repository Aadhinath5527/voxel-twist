// The screenshot scenes behind ?shot=start|play|end. Each one seeds the real game and sets the
// state the rules would reach by playing: lanterns lit, the lamp run low, a run just ended. The
// renderer then draws them as it draws any frame, so a shot is the game and not a drawing of it.
import { MODE_LOST, MODE_PLAY, MODE_TITLE } from './game.js';
import { LAMP, WARDSTONE, WORLD } from './config.js';

function buildAndLight(game, site) {
  for (const [x, y] of site.sockets) game.world.place(x, y, WARDSTONE);
  game.world.lightSite(site);
}

/** Put the keeper on the floor of a site's chamber, a few tiles off the plinth. */
function standAt(game, site, side = -3) {
  game.player.spawn(site.x + side, site.floor);
  game.follow(1);
}

const depthOf = (game, site) => site.floor - WORLD.homeFloor;

export function stageShot(name, game) {
  game.reset();
  const { run, world } = game;
  const sites = world.state.sites;

  if (name === 'play') {
    buildAndLight(game, sites[0]);
    buildAndLight(game, sites[1]);
    // The keeper stands beside the lit pillar, with the chamber's ember vein in the same light.
    standAt(game, sites[1], -4);
    Object.assign(run, {
      mode: MODE_PLAY,
      fuel: 54,
      embers: 3,
      collected: 19,
      wardstones: 7,
      pillars: 2,
      depth: depthOf(game, sites[1]),
      maxDepth: depthOf(game, sites[1]),
      message: 'Ember to the flame — +26 lamp',
      messageTime: 2.2,
    });
    return 0;
  }

  if (name === 'end') {
    buildAndLight(game, sites[0]);
    buildAndLight(game, sites[1]);
    buildAndLight(game, sites[2]);
    standAt(game, sites[3], 2);
    const depth = depthOf(game, sites[3]);
    Object.assign(run, {
      mode: MODE_LOST,
      fuel: 0,
      embers: 1,
      collected: 31,
      wardstones: 4,
      pillars: 3,
      depth,
      maxDepth: depth,
    });
    return 0;
  }

  run.mode = MODE_TITLE;
  run.fuel = LAMP.start;
  standAt(game, { x: world.state.home.x, floor: world.state.home.floor }, 0);
  return 0;
}
