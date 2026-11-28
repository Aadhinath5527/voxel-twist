// The cave: one block grid, dug out of solid hushrock as a winding stair that walks down to five
// chambers. It knows how to read and write cells, what can be broken or placed, where the lantern
// sites and their sockets are, and how to wake one. Every chamber keeps a vein of ember bedded in
// its wall, and rock opened by the keeper's pick can uncover more, so the lamp always has food.
import { AIR, BLOCKS, EMBER, HUSHROCK, LANTERN, PLINTH, UNDERSTONE, WARDSTONE, WORLD } from './config.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** How often a face of rock opened by a broken block turns out to hold a coal. */
const REVEAL_CHANCE = 0.08;

export function createWorld(random) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  const state = {
    cells,
    sites: [],
    lanterns: [],
    /** socket cell index -> the site it belongs to */
    socketSite: new Map(),
    home: { x: WORLD.homeX, floor: WORLD.homeFloor },
  };

  const index = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : UNDERSTONE);
  const set = (x, y, id) => {
    if (inside(x, y)) cells[index(x, y)] = id;
  };
  const solid = (x, y) => BLOCKS[get(x, y)].solid;
  const exposed = (x, y) => get(x - 1, y) === AIR || get(x + 1, y) === AIR || get(x, y - 1) === AIR || get(x, y + 1) === AIR;

  function carve(x0, y0, cw, ch) {
    const x1 = Math.min(w - 2, x0 + cw);
    const y1 = Math.min(h - 3, y0 + ch);
    for (let y = Math.max(2, y0); y < y1; y += 1) for (let x = Math.max(2, x0); x < x1; x += 1) cells[index(x, y)] = AIR;
  }

  /**
   * One step of the winding stair: four tiles wide and five tall, its floor at `floor`. The rise
   * between steps is a single tile, which is a step the keeper walks up rather than a wall.
   */
  function stairStep(x, floor) {
    carve(x - 2, floor - 5, 4, 5);
  }

  function stairwell(fromFloor, toFloor, fromX, towardsX) {
    let x = clamp(fromX, 8, w - 9);
    let dir = towardsX >= fromX ? 1 : -1;
    for (let floor = fromFloor; floor <= toFloor; floor += 1) {
      x += dir;
      if (x > w - 9) {
        x = w - 9;
        dir = -1;
      } else if (x < 8) {
        x = 8;
        dir = 1;
      }
      stairStep(x, floor);
    }
    return x;
  }

  function corridor(x0, x1, floor) {
    const a = Math.min(x0, x1);
    const b = Math.max(x0, x1);
    carve(a, floor - 4, b - a + 1, 4);
  }

  function scatterEmbers() {
    for (let y = 12; y < h - 4; y += 1) {
      for (let x = 2; x < w - 2; x += 1) {
        if (get(x, y) !== HUSHROCK || !exposed(x, y)) continue;
        if (random() < 0.05) set(x, y, EMBER);
      }
    }
  }

  /**
   * Three embers bedded in a chamber's wall, or in its floor when the stair has cut that wall
   * through: every chamber the keeper reaches holds a vein, so no descent runs out of light.
   */
  function emberVein(cx, floor, wall = 8) {
    const rows = [floor - 1, floor - 2, floor - 3];
    for (const col of [cx - wall, cx + wall]) {
      if (rows.every((y) => get(col, y) === HUSHROCK)) {
        for (const y of rows) set(col, y, EMBER);
        return;
      }
    }
    for (let i = 0; i < 3; i += 1) set(cx - 5 + i, floor, EMBER);
  }

  function generate() {
    cells.fill(HUSHROCK);
    state.sites.length = 0;
    state.lanterns.length = 0;
    state.socketSite.clear();
    state.home = { x: WORLD.homeX, floor: WORLD.homeFloor };

    // The cave's own walls: nothing gets out of understone, and no stair breaks through it.
    for (let y = 0; y < h; y += 1) {
      set(0, y, UNDERSTONE);
      set(1, y, UNDERSTONE);
      set(w - 2, y, UNDERSTONE);
      set(w - 1, y, UNDERSTONE);
    }
    for (let x = 0; x < w; x += 1) {
      set(x, 0, UNDERSTONE);
      set(x, 1, UNDERSTONE);
      for (let y = h - 3; y < h; y += 1) set(x, y, UNDERSTONE);
    }

    const homeFloor = WORLD.homeFloor;
    carve(WORLD.homeX - 9, homeFloor - 8, 19, 8);
    const hearth = { x: WORLD.homeX + 7, y: homeFloor - 1, kind: 'hearth' };
    set(hearth.x, hearth.y, LANTERN);
    state.lanterns.push(hearth);
    emberVein(WORLD.homeX, homeFloor, 10);

    // Five chambers, alternating across the cave, joined by a stair that always winds down.
    const sides = [0.74, 0.26, 0.68, 0.32, 0.5];
    let prevX = WORLD.homeX;
    let prevFloor = homeFloor;
    WORLD.pillarFloors.forEach((floor, id) => {
      const cx = clamp(Math.round(w * sides[id] + (random() - 0.5) * 8), 16, w - 17);
      const outX = clamp(prevX + (cx > prevX ? 10 : -10), 8, w - 9);
      corridor(prevX, outX, prevFloor);
      const endX = stairwell(prevFloor + 1, floor, outX, cx);
      corridor(endX, cx, floor);
      carve(cx - 7, floor - 7, 15, 7);

      set(cx, floor - 1, PLINTH);
      const sockets = [
        [cx, floor - 2],
        [cx, floor - 3],
        [cx, floor - 4],
      ];
      const site = { id, x: cx, floor, sockets, lit: false };
      state.sites.push(site);
      for (const [sx, sy] of sockets) state.socketSite.set(index(sx, sy), site);
      emberVein(cx, floor);
      prevX = cx;
      prevFloor = floor;
    });

    scatterEmbers();
  }

  /** A freshly uncovered face of rock may hold a coal: the cave gives up light as it is opened. */
  function revealNear(x, y) {
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      if (get(nx, ny) === HUSHROCK && exposed(nx, ny) && random() < REVEAL_CHANCE) set(nx, ny, EMBER);
    }
  }

  /** Remove a block. Returns the block that was there, or AIR when it cannot be broken. */
  function dig(x, y) {
    const id = get(x, y);
    if (!inside(x, y) || !BLOCKS[id].breakable) return AIR;
    set(x, y, AIR);
    if (id === HUSHROCK) revealNear(x, y);
    return id;
  }

  /** Put a block in an empty cell; false when the cell is taken or outside the cave. */
  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    set(x, y, id);
    return true;
  }

  const siteForSocket = (x, y) => state.socketSite.get(index(x, y));

  const siteReady = (site) => site.sockets.every(([x, y]) => get(x, y) !== AIR);

  /** Wake a site: its plinth and three wardstones become one lantern, and the cave remembers its light. */
  function lightSite(site) {
    if (site.lit || !siteReady(site)) return false;
    site.lit = true;
    set(site.x, site.floor - 1, LANTERN);
    for (const [x, y] of site.sockets) set(x, y, LANTERN);
    state.lanterns.push({ x: site.x, y: site.floor - 2, kind: 'lantern' });
    return true;
  }

  /** The unlit site whose sockets are within `reach` tiles of a point, if any. */
  function siteNear(px, py, reach) {
    let best = null;
    let bestGap = reach;
    for (const site of state.sites) {
      if (site.lit) continue;
      const gap = Math.hypot(site.x + 0.5 - px, site.floor - 2.5 - py);
      if (gap <= bestGap) {
        bestGap = gap;
        best = site;
      }
    }
    return best;
  }

  generate();
  return { state, get, set, solid, dig, place, siteForSocket, siteReady, lightSite, siteNear, generate, width: w, height: h };
}
