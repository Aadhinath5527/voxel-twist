// Every tuning number of Lanternfall in one place: the cave's size, its block kinds, the lamp's
// burn, the light each thing gives, the keeper's body and the pace of breaking blocks. Tiles are
// the unit of length; seconds the unit of time. One tile reads as one metre of depth.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface, in pixels; the canvas is scaled to the window. */
export const VIEW = { width: 1280, height: 720 };
/** One tile on screen, in pixels. */
export const TILE = 32;

/**
 * The cave, in tiles: one shaft of it, wide and deep. Floors are the first solid row. The five
 * plinths sit ten floors apart, so the whole descent is 64 m below the hearth: short enough that a
 * careful keeper walks it, deep enough that the lamp has to be fed on the way.
 */
export const WORLD = {
  width: 104,
  height: 88,
  homeX: 50,
  homeFloor: 10,
  /** The floor row of each lantern site, in order: each one deeper than the last. */
  pillarFloors: [34, 44, 54, 64, 74],
};

export const AIR = 0;
export const HUSHROCK = 1;
export const EMBER = 2;
export const WARDSTONE = 3;
export const LANTERN = 4;
export const UNDERSTONE = 5;
export const PLINTH = 6;

/**
 * Each block kind: its name, its flat colour, whether it is solid, whether it can be broken, and
 * the extra tones the renderer uses. Nothing here is borrowed: hushrock swallows sound, ember holds
 * a coal of rose light, wardstone is what the keeper raises.
 */
export const BLOCKS = [
  { name: 'Air', color: null, solid: false, breakable: false },
  { name: 'Hushrock', color: '#242b38', solid: true, breakable: true, edge: '#1a202b', fleck: '#303a4b' },
  { name: 'Ember', color: '#3a1226', solid: true, breakable: true, glow: '#ff4f8b', core: '#ffe2ec' },
  { name: 'Wardstone', color: '#8d97aa', solid: true, breakable: true, edge: '#6d7587' },
  { name: 'Lantern', color: '#ffd08a', solid: true, breakable: false, glow: '#ffb347' },
  { name: 'Understone', color: '#0b0e14', solid: true, breakable: false },
  { name: 'Cold Plinth', color: '#2f3f4c', solid: true, breakable: false, rim: '#7fe3c0' },
];

/**
 * The lamp: what it holds, how fast it burns, and what light is worth. The burn leaves a keeper
 * who never stands still a little over two minutes on the starting fill; an ember broken and then
 * carried back to a lantern pays far more than the walk to it costs.
 */
export const LAMP = {
  max: 100,
  start: 100,
  /** Fuel lost per second while the run runs. */
  drain: 0.8,
  /** Fuel an ember gives the moment it is broken out of the rock. */
  spark: 8,
  /** Fuel an ember gives when it is carried back to a lit lantern. */
  ember: 26,
  /** Fuel a newly lit pillar gives, as its wick catches. */
  lighting: 30,
};

/**
 * Light radii, in pixels at the world's scale; the lamp's shrinks as the fuel runs out. Ember
 * carries a wide, faint halo so its glimmer reaches past the lamp's own pool of light.
 */
export const LIGHT = {
  lampFull: 360,
  lampLow: 140,
  hearth: 300,
  lantern: 270,
  ember: 96,
  emberHalo: 300,
};

/** How dark the unlit cave is drawn: 1 is black, 0 is daylight. */
export const DARKNESS = 0.965;

/**
 * The keeper: a small body that walks, jumps, digs and reaches. `step` is the rise they walk up
 * without jumping, so the stair out of the cave is walked and not hopped.
 */
export const PLAYER = { width: 0.75, height: 1.7, speed: 6, jump: 11.6, gravity: 32, reach: 5, step: 1.05 };

/** Lantern pillars: three wardstones stacked on a plinth, then one ember to wake it. */
export const PILLAR = { stones: 3, reach: 3.4 };

/** How many lanterns light the cave and end the run. */
export const PILLARS_TO_WIN = 5;

/** Breaking blocks: hold the button and one block falls per dig tick, at this cadence. */
export const DIG = { every: 0.12 };

/** A line stays readable for `time` seconds; a newer one waits rather than cutting it short. */
export const MESSAGE = { time: 2.2, hold: 0.9 };

/** Score = depth in metres + embers gathered × this: light weighs about as much as depth. */
export const SCORE = { ember: 4 };

export const BEST_KEY = 'lanternfall-best';
