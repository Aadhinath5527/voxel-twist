// The lamp-keeper: a small body that walks, jumps and falls through the block grid, stopped by
// solid cells on each axis in turn, standing on the floor of a chamber. A rise of one tile is a
// step they walk up, so the stair is walked; taller than that is a wall. Also the reach test for
// which cell the mouse points at and the overlap test that keeps a block out of their own body.
import { PLAYER } from './config.js';

export function createPlayer(world) {
  const body = { x: 0, y: 0, vx: 0, vy: 0, onGround: false, facing: 1 };

  /** Stand on the floor row `floor` at column `x`. */
  function spawn(x, floor) {
    body.x = x + 0.5 - PLAYER.width / 2;
    body.y = floor - PLAYER.height - 0.001;
    body.vx = 0;
    body.vy = 0;
    body.onGround = true;
    body.facing = 1;
  }

  function blocked(x, y) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + PLAYER.width - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy)) return true;
    return false;
  }

  /** Advance one step with `move` (-1, 0, 1) and `jump`. */
  function update(dt, move, jump) {
    body.vx = move * PLAYER.speed;
    if (move !== 0) body.facing = move;
    if (jump && body.onGround) body.vy = -PLAYER.jump;
    body.vy = Math.min(body.vy + PLAYER.gravity * dt, 30);

    const nx = body.x + body.vx * dt;
    if (!blocked(nx, body.y)) body.x = nx;
    else if (body.onGround && !blocked(nx, body.y - PLAYER.step)) {
      // A one-tile rise is a step, not a wall: lift over it and keep walking, as up a stair.
      body.y -= PLAYER.step;
      body.x = nx;
    } else body.vx = 0;

    const ny = body.y + body.vy * dt;
    body.onGround = false;
    if (!blocked(body.x, ny)) body.y = ny;
    else {
      if (body.vy > 0) {
        body.y = Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001;
        body.onGround = true;
      } else body.y = Math.ceil(ny);
      body.vy = 0;
    }
    // A wardstone placed at the keeper's feet can never trap them: rise out of it.
    for (let tries = 0; tries < 3 && blocked(body.x, body.y); tries += 1) body.y -= 1;
  }

  /** Where the keeper's lamp is held, in tiles (the light source). */
  const lamp = () => ({ x: body.x + PLAYER.width / 2 + body.facing * 0.42, y: body.y + 0.95 });

  /** Whether a cell is within reach of the keeper's middle. */
  function reaches(cx, cy) {
    return Math.hypot(cx + 0.5 - (body.x + PLAYER.width / 2), cy + 0.5 - (body.y + PLAYER.height / 2)) <= PLAYER.reach;
  }

  /** Whether a cell overlaps the keeper's box (no placing a block inside yourself). */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  return { body, spawn, update, lamp, reaches, overlaps };
}
