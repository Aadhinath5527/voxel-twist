// Drawing: the lit part of the cave, the keeper and their lamp, the dark pressed back around every
// flame, the HUD (fuel, embers, lanterns, depth) and the title, pause, win and lost screens. The
// whole cave is painted first and the dark laid over it, with each light rubbed out of that dark.
import { AIR, BLOCKS, DARKNESS, EMBER, HUSHROCK, LANTERN, LAMP, LIGHT, PILLARS_TO_WIN, PLINTH, PLAYER, SCORE, TILE, UNDERSTONE, VIEW, WARDSTONE } from './config.js';
import { MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const AMBER = '#ffc178';
const FLAME = '#ffe3b3';
const MINT = '#8fe6c6';
const DIM = '#8b93a6';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

export function formatDepth(metres) {
  return `${Math.max(0, Math.round(metres))} m`;
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');
  const dark = document.createElement('canvas');
  dark.width = VIEW.width;
  dark.height = VIEW.height;
  const dctx = dark.getContext('2d');
  let clock = 0;

  function panel(x, y, w, h) {
    g.fillStyle = 'rgba(8,11,17,0.72)';
    g.beginPath();
    g.roundRect(x, y, w, h, 10);
    g.fill();
    g.strokeStyle = 'rgba(255,214,150,0.16)';
    g.lineWidth = 1;
    g.stroke();
  }

  function blockColor(id) {
    return BLOCKS[id].color;
  }

  function drawTiles(game) {
    const { world, camera } = game;
    const x0 = Math.max(0, Math.floor(camera.x / TILE));
    const y0 = Math.max(0, Math.floor(camera.y / TILE));
    const x1 = Math.min(world.width - 1, x0 + VIEW.width / TILE + 1);
    const y1 = Math.min(world.height - 1, y0 + VIEW.height / TILE + 1);

    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        // Lantern cells are a pillar's footprint; the structure itself is drawn in drawLanterns.
        if (id === AIR || id === LANTERN) continue;
        const sx = Math.round(x * TILE - camera.x);
        const sy = Math.round(y * TILE - camera.y);
        const tone = BLOCKS[id];

        if (id === HUSHROCK || id === UNDERSTONE) {
          g.fillStyle = tone.color;
          g.fillRect(sx, sy, TILE, TILE);
          if (id === HUSHROCK) {
            // A fleck of pale rock, so a wall reads as stone and not as a flat card.
            if ((x * 13 + y * 7) % 3 === 0) {
              g.fillStyle = tone.fleck;
              g.fillRect(sx + 6 + ((x * 5) % 12), sy + 8 + ((y * 9) % 12), 3, 3);
            }
            if (world.get(x, y - 1) === AIR) {
              g.fillStyle = 'rgba(140,160,190,0.10)';
              g.fillRect(sx, sy, TILE, 3);
            }
          } else if (world.get(x, y - 1) === AIR) {
            g.fillStyle = 'rgba(120,140,170,0.10)';
            g.fillRect(sx, sy, TILE, 2);
          }
          g.strokeStyle = 'rgba(0,0,0,0.22)';
          g.lineWidth = 1;
          g.strokeRect(sx + 0.5, sy + 0.5, TILE - 1, TILE - 1);
        } else if (id === EMBER) {
          const cx = sx + TILE / 2;
          const cy = sy + TILE / 2;
          const beat = 0.86 + 0.14 * Math.sin(clock * 3.1 + x * 0.9 + y * 1.7);
          // Rose light, far wider than the block and pulsing: nothing in the cave shares its colour.
          const halo = g.createRadialGradient(cx, cy, 1, cx, cy, TILE * 2.2 * beat);
          halo.addColorStop(0, 'rgba(255,96,158,0.40)');
          halo.addColorStop(0.35, 'rgba(255,70,140,0.16)');
          halo.addColorStop(1, 'rgba(255,60,130,0)');
          g.fillStyle = halo;
          g.beginPath();
          g.arc(cx, cy, TILE * 2.2 * beat, 0, Math.PI * 2);
          g.fill();

          g.fillStyle = blockColor(id);
          g.fillRect(sx, sy, TILE, TILE);
          // Cracks through a rose-lit face, so it reads as coal and not as a coloured tile.
          g.strokeStyle = 'rgba(255,120,168,0.55)';
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(sx + 7, sy + 26);
          g.lineTo(sx + 13, sy + 15);
          g.lineTo(sx + 12, sy + 6);
          g.moveTo(sx + 13, sy + 15);
          g.lineTo(sx + 25, sy + 10);
          g.stroke();

          const core = g.createRadialGradient(cx, cy + 1, 0.5, cx, cy + 1, TILE * 0.55 * beat);
          core.addColorStop(0, tone.core);
          core.addColorStop(0.45, 'rgba(255,105,152,0.88)');
          core.addColorStop(1, 'rgba(255,80,130,0)');
          g.fillStyle = core;
          g.beginPath();
          g.arc(cx, cy + 1, TILE * 0.55 * beat, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = 'rgba(0,0,0,0.35)';
          g.strokeRect(sx + 0.5, sy + 0.5, TILE - 1, TILE - 1);
        } else if (id === WARDSTONE) {
          g.fillStyle = blockColor(id);
          g.fillRect(sx, sy, TILE, TILE);
          g.fillStyle = '#a3adc0';
          g.fillRect(sx + 1, sy + 1, TILE - 2, 5);
          g.fillStyle = 'rgba(20,26,36,0.28)';
          g.fillRect(sx + 1, sy + TILE - 6, TILE - 2, 5);
          g.strokeStyle = 'rgba(16,20,28,0.55)';
          g.lineWidth = 1;
          g.strokeRect(sx + 0.5, sy + 0.5, TILE - 1, TILE - 1);
        } else if (id === PLINTH) {
          g.fillStyle = blockColor(id);
          g.fillRect(sx, sy, TILE, TILE);
          g.fillStyle = 'rgba(143,230,198,0.22)';
          g.fillRect(sx + 4, sy + 3, TILE - 8, 2);
          g.strokeStyle = 'rgba(143,230,198,0.55)';
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(sx + TILE / 2, sy + 10);
          g.lineTo(sx + TILE - 9, sy + TILE / 2);
          g.lineTo(sx + TILE / 2, sy + TILE - 10);
          g.lineTo(sx + 9, sy + TILE / 2);
          g.closePath();
          g.stroke();
          g.strokeStyle = 'rgba(0,0,0,0.35)';
          g.strokeRect(sx + 0.5, sy + 0.5, TILE - 1, TILE - 1);
        }
      }
    }
  }

  /**
   * Every lantern in the cave as one structure: iron cap, one tall glass body, one flame, one base.
   * A site still waiting is drawn as the same silhouette in cold dashed light, its three stones
   * filling the body from the base up, so the twist is a lantern being built and not three blocks.
   */
  function drawLanterns(game) {
    const { world, camera } = game;
    for (const site of world.state.sites) {
      if (site.lit) continue;
      const placed = site.sockets.filter(([x, y]) => world.get(x, y) !== AIR).length;
      drawGhostLantern(site, placed, camera);
    }
    for (const lantern of world.state.lanterns) {
      if (lantern.kind === 'hearth') drawHearthLantern(lantern, camera);
    }
    for (const site of world.state.sites) {
      if (site.lit) drawPillarLantern(site, camera);
    }
  }

  /** The ironwork and one flame of a lit pillar, spanning the four cells it fills. */
  function drawPillarLantern(site, camera) {
    const cx = (site.x + 0.5) * TILE - camera.x;
    const bottom = site.floor * TILE - camera.y;
    const top = bottom - TILE * 4;
    const beat = 0.9 + 0.1 * Math.sin(clock * 6.3 + site.x);

    // The pool of light on the floor, before the ironwork.
    const pool = g.createRadialGradient(cx, bottom - TILE * 0.2, 2, cx, bottom - TILE * 0.2, TILE * 2.4);
    pool.addColorStop(0, 'rgba(255,196,120,0.34)');
    pool.addColorStop(0.55, 'rgba(255,150,70,0.11)');
    pool.addColorStop(1, 'rgba(255,130,60,0)');
    g.fillStyle = pool;
    g.beginPath();
    g.arc(cx, bottom - TILE * 0.2, TILE * 2.4, 0, Math.PI * 2);
    g.fill();

    // Glass body, tapered, brightest through the middle.
    const glassTop = top + 14;
    const glassBottom = bottom - 21;
    const body = g.createLinearGradient(cx - 15, 0, cx + 15, 0);
    body.addColorStop(0, 'rgba(255,168,96,0.55)');
    body.addColorStop(0.5, `rgba(255,${Math.round(206 + 30 * beat)},150,0.92)`);
    body.addColorStop(1, 'rgba(255,150,80,0.55)');
    g.fillStyle = body;
    g.beginPath();
    g.moveTo(cx - 15, glassTop);
    g.lineTo(cx + 15, glassTop);
    g.lineTo(cx + 12, glassBottom);
    g.lineTo(cx - 12, glassBottom);
    g.closePath();
    g.fill();

    // Ironwork: ring, crown, cap plate, mullions and base, so it is one lantern and not four cells.
    g.fillStyle = '#1d232e';
    g.fillRect(cx - 21, top + 7, 42, 7);
    g.fillRect(cx - 14, top + 1, 28, 6);
    g.fillRect(cx - 23, bottom - 18, 46, 18);
    g.fillStyle = '#2b333f';
    g.fillRect(cx - 19, bottom - 21, 38, 4);
    g.strokeStyle = '#39424f';
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(cx, top - 5, 7, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = 'rgba(24,29,38,0.85)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(cx - 6, glassTop + 1);
    g.lineTo(cx - 5, glassBottom);
    g.moveTo(cx + 6, glassTop + 1);
    g.lineTo(cx + 5, glassBottom);
    g.stroke();

    // One flame, low in the glass, with a white heart that breathes.
    const flameY = glassBottom - 13;
    const h = 17 * beat;
    const fire = g.createRadialGradient(cx, flameY, 1, cx, flameY, 21 * beat);
    fire.addColorStop(0, 'rgba(255,246,214,0.95)');
    fire.addColorStop(0.45, 'rgba(255,186,96,0.5)');
    fire.addColorStop(1, 'rgba(255,140,60,0)');
    g.fillStyle = fire;
    g.beginPath();
    g.arc(cx, flameY, 21 * beat, 0, Math.PI * 2);
    g.fill();
    // Pale outside, amber inside, white heart: the flame separates from the amber glass around it.
    g.fillStyle = '#ffeec2';
    g.beginPath();
    g.moveTo(cx, flameY - h);
    g.quadraticCurveTo(cx + 6.5 * beat, flameY + 1, cx, flameY + h * 0.55);
    g.quadraticCurveTo(cx - 6.5 * beat, flameY + 1, cx, flameY - h);
    g.fill();
    g.fillStyle = FLAME;
    g.beginPath();
    g.moveTo(cx, flameY - h * 0.62);
    g.quadraticCurveTo(cx + 3.6 * beat, flameY + 2, cx, flameY + h * 0.5);
    g.quadraticCurveTo(cx - 3.6 * beat, flameY + 2, cx, flameY - h * 0.62);
    g.fill();
    g.fillStyle = '#fffdf4';
    g.beginPath();
    g.arc(cx, flameY + 1, 2.6, 0, Math.PI * 2);
    g.fill();
    // The wick cup it sits in, and the iron rim closing the glass above it.
    g.fillStyle = '#1d232e';
    g.fillRect(cx - 4, flameY + 8, 8, 3);
  }

  /** The home flame: a smaller lantern of the same family, standing on its hearth cell. */
  function drawHearthLantern(lantern, camera) {
    const cx = (lantern.x + 0.5) * TILE - camera.x;
    const bottom = (lantern.y + 1) * TILE - camera.y;
    const top = bottom - TILE * 1.9;
    const beat = 0.9 + 0.1 * Math.sin(clock * 7.1 + lantern.x);
    const body = g.createLinearGradient(cx - 11, 0, cx + 11, 0);
    body.addColorStop(0, 'rgba(255,168,96,0.55)');
    body.addColorStop(0.5, `rgba(255,${Math.round(206 + 30 * beat)},150,0.92)`);
    body.addColorStop(1, 'rgba(255,150,80,0.55)');
    g.fillStyle = body;
    g.fillRect(cx - 11, top + 8, 22, bottom - 26 - (top + 8));
    g.fillStyle = '#1d232e';
    g.fillRect(cx - 16, top + 3, 32, 6);
    g.fillRect(cx - 18, bottom - 19, 36, 19);
    g.fillStyle = '#2b333f';
    g.fillRect(cx - 14, bottom - 22, 28, 3);
    g.strokeStyle = '#39424f';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(cx, top - 4, 6, 0, Math.PI * 2);
    g.stroke();
    const flameY = bottom - 30;
    g.fillStyle = FLAME;
    g.beginPath();
    g.moveTo(cx, flameY - 12 * beat);
    g.quadraticCurveTo(cx + 5.5 * beat, flameY + 1, cx, flameY + 7 * beat);
    g.quadraticCurveTo(cx - 5.5 * beat, flameY + 1, cx, flameY - 12 * beat);
    g.fill();
    g.fillStyle = '#fff7e2';
    g.beginPath();
    g.arc(cx, flameY + 1, 2.2, 0, Math.PI * 2);
    g.fill();
  }

  /** A lantern still being built: dashed silhouette, cold light, stones filling from the base. */
  function drawGhostLantern(site, placed, camera) {
    const cx = (site.x + 0.5) * TILE - camera.x;
    const bottom = site.floor * TILE - camera.y;
    const top = bottom - TILE * 4;
    const ready = placed >= 3;
    const pulse = 0.5 + 0.5 * Math.sin(clock * 2.6 + site.id);
    g.save();
    g.setLineDash(ready ? [] : [7, 5]);
    g.lineWidth = ready ? 2.2 : 1.6;
    g.strokeStyle = ready ? `rgba(255,201,128,${0.55 + 0.4 * pulse})` : `rgba(143,230,198,${0.3 + 0.18 * pulse})`;
    g.beginPath();
    g.moveTo(cx - 15, top + 14);
    g.lineTo(cx + 15, top + 14);
    g.lineTo(cx + 12, bottom - 21);
    g.lineTo(cx + 23, bottom - 21);
    g.lineTo(cx + 23, bottom - 3);
    g.lineTo(cx - 23, bottom - 3);
    g.lineTo(cx - 23, bottom - 21);
    g.lineTo(cx - 12, bottom - 21);
    g.closePath();
    g.stroke();

    const fillH = TILE * 3 * (placed / 3);
    if (fillH > 0) {
      g.fillStyle = ready ? 'rgba(255,190,110,0.24)' : 'rgba(255,190,110,0.15)';
      g.fillRect(cx - 12, bottom - 21 - fillH, 24, fillH);
    }
    for (let i = 0; i < 3; i += 1) {
      const y = bottom - 21 - TILE * 0.92 * (i + 0.5);
      g.beginPath();
      g.moveTo(cx - 18, y);
      g.lineTo(cx - 13, y);
      g.moveTo(cx + 13, y);
      g.lineTo(cx + 18, y);
      g.stroke();
    }
    g.restore();
  }

  function drawKeeper(game) {
    const b = game.player.body;
    const px = b.x * TILE - game.camera.x;
    const py = b.y * TILE - game.camera.y;
    const bw = PLAYER.width * TILE;
    const bh = PLAYER.height * TILE;

    // The cloak: a dark shape with a hood, so the keeper is a silhouette against their own lamp.
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath();
    g.ellipse(px + bw / 2, py + bh + 2, bw * 0.55, 4, 0, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = '#14343a';
    g.beginPath();
    g.moveTo(px + 2, py + bh - 2);
    g.lineTo(px + bw - 2, py + bh - 2);
    g.lineTo(px + bw - 4, py + bh * 0.36);
    g.quadraticCurveTo(px + bw / 2, py + bh * 0.16, px + 4, py + bh * 0.36);
    g.closePath();
    g.fill();

    g.fillStyle = '#0d2226';
    g.beginPath();
    g.arc(px + bw / 2, py + bh * 0.3, bw * 0.34, Math.PI, 0);
    g.fill();
    g.fillStyle = '#e8c9a2';
    g.fillRect(px + bw / 2 - 3, py + bh * 0.27, 6, 5);

    // The lamp on its hook, out on the side the keeper faces.
    const lamp = game.player.lamp();
    const lx = lamp.x * TILE - game.camera.x;
    const ly = lamp.y * TILE - game.camera.y;
    g.strokeStyle = '#2a2f38';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(px + bw / 2, py + bh * 0.5);
    g.lineTo(lx, ly - 8);
    g.stroke();
    g.fillStyle = '#3a2a1c';
    g.fillRect(lx - 6, ly - 7, 12, 14);
    g.fillStyle = FLAME;
    g.fillRect(lx - 3.5, ly - 4, 7, 8);
  }

  /** Every light in view: the held lamp, each lit lantern, and the embers close enough to shine. */
  function lightSources(game) {
    const { world, camera, player, run } = game;
    const lamp = player.lamp();
    const strength = game.lampStrength();
    const low = run.fuel / LAMP.max < 0.28 ? 1 : 0;
    const flicker = 1 + 0.018 * Math.sin(clock * 9.3) + low * 0.05 * Math.sin(clock * 27);
    const sources = [
      {
        x: lamp.x * TILE - camera.x,
        y: lamp.y * TILE - camera.y,
        r: lerp(LIGHT.lampLow, LIGHT.lampFull, strength) * flicker,
      },
    ];
    for (const lantern of world.state.lanterns) {
      sources.push({
        x: (lantern.x + 0.5) * TILE - camera.x,
        y: (lantern.y + 0.5) * TILE - camera.y,
        r: (lantern.kind === 'hearth' ? LIGHT.hearth : LIGHT.lantern) * (0.97 + 0.03 * Math.sin(clock * 7 + lantern.x)),
      });
    }
    const px = player.body.x + PLAYER.width / 2;
    const py = player.body.y + PLAYER.height / 2;
    const x0 = Math.floor(camera.x / TILE) - 1;
    const y0 = Math.floor(camera.y / TILE) - 1;
    for (let y = y0; y < y0 + VIEW.height / TILE + 2; y += 1) {
      for (let x = x0; x < x0 + VIEW.width / TILE + 2; x += 1) {
        if (world.get(x, y) !== EMBER) continue;
        if (Math.hypot(x + 0.5 - px, y + 0.5 - py) > 16) continue;
        const beat = 0.88 + 0.12 * Math.sin(clock * 3.1 + x * 0.9 + y * 1.7);
        const ex = (x + 0.5) * TILE - camera.x;
        const ey = (y + 0.5) * TILE - camera.y;
        sources.push({ x: ex, y: ey, r: LIGHT.ember * beat, ember: true });
        // A wide, faint halo: enough to see the glow before the keeper walks into it.
        sources.push({ x: ex, y: ey, r: LIGHT.emberHalo * beat, ember: true, alpha: 0.32 });
      }
    }
    return sources;
  }

  function drawDarkness(sources) {
    dctx.globalCompositeOperation = 'source-over';
    dctx.clearRect(0, 0, VIEW.width, VIEW.height);
    dctx.fillStyle = `rgba(4,5,10,${DARKNESS})`;
    dctx.fillRect(0, 0, VIEW.width, VIEW.height);
    dctx.globalCompositeOperation = 'destination-out';
    for (const s of sources) {
      const a = s.alpha ?? 1;
      const grad = dctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
      grad.addColorStop(0, `rgba(0,0,0,${a})`);
      grad.addColorStop(0.5, `rgba(0,0,0,${0.92 * a})`);
      grad.addColorStop(0.82, `rgba(0,0,0,${0.42 * a})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = grad;
      dctx.beginPath();
      dctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      dctx.fill();
    }
    dctx.globalCompositeOperation = 'source-over';
    g.drawImage(dark, 0, 0);
  }

  function drawGlow(sources) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (const s of sources) {
      if (s.alpha !== undefined) continue;
      const radius = s.r * (s.ember ? 1.6 : 1.05);
      const grad = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, radius);
      if (s.ember) {
        grad.addColorStop(0, 'rgba(255,110,166,0.16)');
        grad.addColorStop(0.55, 'rgba(255,80,140,0.07)');
        grad.addColorStop(1, 'rgba(255,60,120,0)');
      } else {
        grad.addColorStop(0, 'rgba(255,200,110,0.16)');
        grad.addColorStop(0.55, 'rgba(255,150,70,0.05)');
        grad.addColorStop(1, 'rgba(255,120,40,0)');
      }
      g.fillStyle = grad;
      g.beginPath();
      g.arc(s.x, s.y, radius, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  }

  /**
   * The glimmer of every ember in view, drawn over the dark: a small pulsing coal with a soft rose
   * halo, faint at the far edge and bright when the keeper is near, so ember is found by eye.
   */
  function drawEmberGlimmers(game) {
    const { world, camera, player } = game;
    const px = player.body.x + PLAYER.width / 2;
    const py = player.body.y + PLAYER.height / 2;
    const x0 = Math.max(0, Math.floor(camera.x / TILE) - 1);
    const y0 = Math.max(0, Math.floor(camera.y / TILE) - 1);
    const x1 = Math.min(world.width - 1, x0 + VIEW.width / TILE + 2);
    const y1 = Math.min(world.height - 1, y0 + VIEW.height / TILE + 2);
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        if (world.get(x, y) !== EMBER) continue;
        const dist = Math.hypot(x + 0.5 - px, y + 0.5 - py);
        if (dist > 26) continue;
        const sx = (x + 0.5) * TILE - camera.x;
        const sy = (y + 0.5) * TILE - camera.y;
        const beat = 0.8 + 0.2 * Math.sin(clock * 3.1 + x * 0.9 + y * 1.7);
        const near = clamp(1.15 - dist / 22, 0.22, 1);
        const halo = g.createRadialGradient(sx, sy, 0, sx, sy, 26 * beat);
        halo.addColorStop(0, `rgba(255,140,180,${0.30 * near})`);
        halo.addColorStop(0.4, `rgba(255,90,150,${0.12 * near})`);
        halo.addColorStop(1, 'rgba(255,70,130,0)');
        g.fillStyle = halo;
        g.beginPath();
        g.arc(sx, sy, 26 * beat, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = `rgba(255,${Math.round(170 + 50 * near)},200,${0.55 * near + 0.15})`;
        g.beginPath();
        g.arc(sx, sy, 2.4 + 1.4 * near * beat, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();
  }

  function drawHud(game) {
    const { run, world } = game;
    const fuel = clamp(run.fuel / LAMP.max, 0, 1);
    const low = fuel < 0.3;

    panel(24, 22, 330, 96);
    g.textAlign = 'left';
    g.fillStyle = DIM;
    g.font = `600 11px ${SANS}`;
    g.fillText('LAMP FUEL', 44, 44);
    // What the fuel actually buys, in the one unit a player can plan with.
    g.textAlign = 'right';
    g.fillStyle = low ? '#ff9a7a' : '#c9d2e2';
    g.font = `600 12px ${SANS}`;
    g.fillText(`≈ ${Math.round(game.lampSeconds())} s`, 332, 44);
    g.textAlign = 'left';
    g.fillStyle = 'rgba(255,255,255,0.08)';
    g.beginPath();
    g.roundRect(44, 52, 288, 13, 6);
    g.fill();
    const barColor = low ? (Math.sin(clock * 8) > 0 ? '#ff7f52' : '#e2603a') : '#ffc178';
    g.fillStyle = barColor;
    g.beginPath();
    g.roundRect(44, 52, Math.max(4, 288 * fuel), 13, 6);
    g.fill();
    g.fillStyle = low ? '#ffd9c9' : '#fff0d4';
    g.beginPath();
    g.roundRect(45, 53, Math.max(2, 286 * fuel), 4, 2);
    g.fill();

    // The carried embers, as a row of coals, and the stones waiting to be stacked.
    g.fillStyle = DIM;
    g.font = `600 11px ${SANS}`;
    g.fillText('EMBERS', 44, 96);
    g.fillStyle = AMBER;
    g.font = `bold 18px ${SANS}`;
    g.fillText(String(run.embers), 112, 98);
    for (let i = 0; i < Math.min(5, run.embers); i += 1) {
      g.beginPath();
      g.arc(142 + i * 13, 92, 3.4, 0, Math.PI * 2);
      g.fillStyle = '#ff6f9c';
      g.fill();
    }
    g.fillStyle = DIM;
    g.font = `600 11px ${SANS}`;
    g.fillText('WARDSTONE', 222, 96);
    g.textAlign = 'right';
    g.fillStyle = '#e8ecf4';
    g.font = `bold 18px ${SANS}`;
    g.fillText(String(run.wardstones), 332, 98);

    // Right panel: three readings and the next plinth, all inside the frame.
    panel(VIEW.width - 300, 22, 276, 150);
    const rows = [
      ['LANTERNS', `${run.pillars} / ${PILLARS_TO_WIN}`],
      ['DEPTH', formatDepth(run.maxDepth)],
      ['SCORE', String(game.score())],
    ];
    rows.forEach(([label, value], i) => {
      g.textAlign = 'left';
      g.fillStyle = DIM;
      g.font = `600 11px ${SANS}`;
      g.fillText(label, VIEW.width - 280, 48 + i * 30);
      g.textAlign = 'right';
      g.fillStyle = i === 0 ? AMBER : '#e8ecf4';
      g.font = `bold 17px ${SANS}`;
      g.fillText(value, VIEW.width - 44, 49 + i * 30);
    });
    const next = world.state.sites.find((site) => !site.lit);
    if (next) {
      g.textAlign = 'left';
      g.fillStyle = 'rgba(255,193,120,0.62)';
      g.font = `12px ${SANS}`;
      g.fillText(`Next plinth ${formatDepth(next.floor - world.state.home.floor)} deep`, VIEW.width - 280, 148);
    }

    // The word over the keeper: what the plinth still wants.
    const b = game.player.body;
    const site = world.siteNear(b.x + PLAYER.width / 2, b.y + PLAYER.height / 2, 4.2);
    if (site) {
      const px = b.x * TILE - game.camera.x + (PLAYER.width * TILE) / 2;
      const py = b.y * TILE - game.camera.y - 18;
      const ready = world.siteReady(site);
      const label = site.lit ? '' : ready ? (run.embers > 0 ? 'E  light the lantern' : 'Bring an ember') : 'Stack three wardstones';
      if (label) {
        g.textAlign = 'center';
        g.font = `600 14px ${SANS}`;
        const w = g.measureText(label).width + 22;
        g.fillStyle = 'rgba(6,9,14,0.78)';
        g.beginPath();
        g.roundRect(px - w / 2, py - 20, w, 26, 7);
        g.fill();
        g.fillStyle = ready ? AMBER : MINT;
        g.fillText(label, px, py - 2);
      }
    }

    if (run.messageTime > 0 && run.message) {
      const alpha = clamp(run.messageTime / 0.6, 0, 1);
      g.textAlign = 'center';
      g.font = `600 17px ${SANS}`;
      // A plate under the words so a bright ember behind them cannot wash them out.
      const w = g.measureText(run.message).width + 34;
      g.fillStyle = `rgba(4,6,11,${0.66 * alpha})`;
      g.beginPath();
      g.roundRect(VIEW.width / 2 - w / 2, 125, w, 29, 8);
      g.fill();
      g.fillStyle = `rgba(255,226,186,${alpha})`;
      g.fillText(run.message, VIEW.width / 2, 146);
    }

    g.textAlign = 'center';
    g.font = `12px ${SANS}`;
    g.fillStyle = 'rgba(155,166,186,0.55)';
    g.fillText('A / D walk   W or Space jump   hold left click to break   right click place   E light', VIEW.width / 2, VIEW.height - 20);
  }

  /**
   * A quiet chevron on the rim of the lamp's own light, angled at the next cold plinth, with its
   * depth beside it: direction without a minimap, and only ever at the edge of what is lit.
   */
  function drawPlinthArrow(game) {
    const { world, camera, player } = game;
    const next = world.state.sites.find((site) => !site.lit);
    if (!next) return;
    const lamp = player.lamp();
    const lx = lamp.x * TILE - camera.x;
    const ly = lamp.y * TILE - camera.y;
    const dx = (next.x + 0.5) * TILE - camera.x - lx;
    const dy = (next.floor - 2.5) * TILE - camera.y - ly;
    const dist = Math.hypot(dx, dy) || 1;
    const radius = Math.max(120, lerp(LIGHT.lampLow, LIGHT.lampFull, game.lampStrength()) * 0.9);
    const angle = Math.atan2(dy, dx);
    const ax = clamp(lx + (dx / dist) * radius, 64, VIEW.width - 64);
    const ay = clamp(ly + (dy / dist) * radius, 64, VIEW.height - 64);
    const pulse = 0.62 + 0.22 * Math.sin(clock * 2.2);
    g.save();
    g.globalAlpha = pulse;
    g.fillStyle = world.siteReady(next) ? AMBER : MINT;
    g.translate(ax, ay);
    g.rotate(angle);
    g.beginPath();
    g.moveTo(11, 0);
    g.lineTo(-6, -7);
    g.lineTo(-2, 0);
    g.lineTo(-6, 7);
    g.closePath();
    g.fill();
    g.restore();
    const label = formatDepth(next.floor - world.state.home.floor);
    // The distance sits just off the chevron's shoulder, never on top of it.
    const lx2 = ax + Math.cos(angle) * 16;
    const ly2 = ay + Math.sin(angle) * 16 + (Math.sin(angle) > 0 ? -14 : 14);
    g.save();
    g.globalAlpha = pulse;
    g.textAlign = 'center';
    g.font = `600 11px ${SANS}`;
    const lw = g.measureText(label).width + 12;
    g.fillStyle = 'rgba(4,6,11,0.6)';
    g.beginPath();
    g.roundRect(lx2 - lw / 2, ly2 - 8, lw, 16, 5);
    g.fill();
    g.fillStyle = MINT;
    g.fillText(label, lx2, ly2 + 4);
    g.restore();
  }

  function embers(count, phase) {
    for (let i = 0; i < count; i += 1) {
      const seed = i * 12.9898 + phase;
      const x = ((Math.sin(seed) * 0.5 + 0.5) * VIEW.width + clock * (9 + (i % 5) * 4)) % VIEW.width;
      const y = VIEW.height - ((clock * (12 + (i % 7) * 6) + i * 137) % (VIEW.height + 120));
      const r = 1 + (i % 3) * 0.8;
      g.fillStyle = `rgba(255,${150 + (i % 4) * 20},${70 + (i % 5) * 14},${0.20 + (i % 3) * 0.09})`;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
  }

  function drawTitle(game, best) {
    const grad = g.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, 'rgba(3,4,8,0.72)');
    grad.addColorStop(0.55, 'rgba(3,4,8,0.58)');
    grad.addColorStop(1, 'rgba(3,4,8,0.9)');
    g.fillStyle = grad;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    embers(36, 0.7);

    g.textAlign = 'center';
    const pulse = 0.82 + 0.18 * Math.sin(clock * 2.1);
    g.save();
    g.shadowColor = 'rgba(255,170,80,0.55)';
    g.shadowBlur = 34;
    g.fillStyle = '#ffd9a2';
    g.font = `bold 92px ${SERIF}`;
    g.fillText('Lanternfall', VIEW.width / 2, 272);
    g.restore();

    g.fillStyle = 'rgba(255,214,160,0.72)';
    g.font = `italic 20px ${SERIF}`;
    g.fillText('The cave eats light. You are the last lamp that answers it.', VIEW.width / 2, 320);

    g.fillStyle = '#e9edf5';
    g.font = `600 21px ${SANS}`;
    g.fillText('Break ember to feed your lamp, stack three wardstones into a lantern pillar, and light it.', VIEW.width / 2, 392);
    g.fillStyle = 'rgba(200,210,226,0.78)';
    g.font = `15px ${SANS}`;
    g.fillText('Five lanterns, each one deeper. The dark is patient; your fuel is not.', VIEW.width / 2, 422);

    g.fillStyle = DIM;
    g.font = `13px ${SANS}`;
    g.fillText('A / D walk    W or Space jump    left click break    right click place    E light the pillar', VIEW.width / 2, 476);

    g.fillStyle = `rgba(255,193,120,${pulse})`;
    g.font = `600 22px ${SANS}`;
    g.fillText('Press Space to begin', VIEW.width / 2, 552);

    if (best > 0) {
      g.fillStyle = 'rgba(160,172,192,0.7)';
      g.font = `14px ${SANS}`;
      g.fillText(`Furthest run: ${best}`, VIEW.width / 2, 588);
    }
  }

  function drawLost(game, best) {
    const bd = game.breakdown();
    g.fillStyle = 'rgba(3,4,8,0.86)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    g.textAlign = 'center';
    // The cause is the headline, once; what follows is only the count of the run.
    g.fillStyle = '#e78a6b';
    g.font = `bold 58px ${SERIF}`;
    g.fillText('The dark takes you', VIEW.width / 2, 216);

    g.fillStyle = AMBER;
    g.font = `bold 76px ${SANS}`;
    g.fillText(String(bd.total), VIEW.width / 2, 336);
    g.fillStyle = DIM;
    g.font = `600 12px ${SANS}`;
    g.fillText('SCORE', VIEW.width / 2, 360);
    g.fillStyle = '#d7dde8';
    g.font = `17px ${SANS}`;
    g.fillText(`${formatDepth(bd.depth)} deep  +  ${bd.embers} embers × ${SCORE.ember} = ${bd.emberPoints}`, VIEW.width / 2, 402);
    g.fillStyle = 'rgba(180,192,210,0.75)';
    g.font = `15px ${SANS}`;
    g.fillText(`${game.run.pillars} of ${PILLARS_TO_WIN} lanterns lit`, VIEW.width / 2, 432);

    g.fillStyle = '#ffd9a2';
    g.font = `600 21px ${SANS}`;
    g.fillText('Press Space to try this cave again', VIEW.width / 2, 500);
    g.fillStyle = 'rgba(200,210,226,0.8)';
    g.font = `600 16px ${SANS}`;
    g.fillText('N for a new cave', VIEW.width / 2, 534);
    if (best > 0) {
      g.fillStyle = 'rgba(160,172,192,0.7)';
      g.font = `14px ${SANS}`;
      g.fillText(`Best ${best}`, VIEW.width / 2, 570);
    }
  }

  function drawWon(game, best) {
    const bd = game.breakdown();
    g.fillStyle = 'rgba(3,5,8,0.82)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    embers(28, 2.2);
    g.textAlign = 'center';
    g.fillStyle = '#ffd9a2';
    g.font = `bold 62px ${SERIF}`;
    g.fillText('The cave holds its breath', VIEW.width / 2, 214);
    g.fillStyle = 'rgba(200,210,226,0.78)';
    g.font = `17px ${SANS}`;
    g.fillText('Five lanterns burn down five chambers, and the dark keeps its distance.', VIEW.width / 2, 256);
    g.fillStyle = AMBER;
    g.font = `bold 72px ${SANS}`;
    g.fillText(String(bd.total), VIEW.width / 2, 356);
    g.fillStyle = DIM;
    g.font = `600 12px ${SANS}`;
    g.fillText('SCORE', VIEW.width / 2, 380);
    g.fillStyle = '#d7dde8';
    g.font = `17px ${SANS}`;
    g.fillText(`${formatDepth(bd.depth)} deep  +  ${bd.embers} embers × ${SCORE.ember} = ${bd.emberPoints}`, VIEW.width / 2, 420);

    g.fillStyle = '#ffd9a2';
    g.font = `600 21px ${SANS}`;
    g.fillText('Press Space to walk this cave again', VIEW.width / 2, 494);
    g.fillStyle = 'rgba(200,210,226,0.8)';
    g.font = `600 16px ${SANS}`;
    g.fillText('N for a new cave', VIEW.width / 2, 528);
    if (best > 0) {
      g.fillStyle = 'rgba(160,172,192,0.7)';
      g.font = `14px ${SANS}`;
      g.fillText(`Best ${best}`, VIEW.width / 2, 562);
    }
  }

  /** Paint the whole frame for `game` in its mode; `best` is the best score kept (0 for none). */
  function draw(game, mouse, best) {
    clock = performance.now() / 1000;
    g.fillStyle = '#04050a';
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    drawTiles(game);
    drawLanterns(game);
    drawKeeper(game);

    const sources = lightSources(game);
    drawDarkness(sources);
    // Glimmers and the next-plinth chevron sit over the dark: they are meant to be seen in it.
    drawEmberGlimmers(game);
    drawGlow(sources);
    if (game.run.mode === MODE_PLAY) drawPlinthArrow(game);

    const { run } = game;
    if (run.mode === MODE_PLAY) {
      const cell = game.cellAt(mouse.x, mouse.y);
      if (game.player.reaches(cell.x, cell.y)) {
        g.strokeStyle = 'rgba(255,222,180,0.75)';
        g.lineWidth = 2;
        g.strokeRect(cell.x * TILE - game.camera.x + 1, cell.y * TILE - game.camera.y + 1, TILE - 2, TILE - 2);
      }
      drawHud(game);
    } else if (run.mode === MODE_PAUSED) {
      drawHud(game);
      g.fillStyle = 'rgba(3,4,8,0.7)';
      g.fillRect(0, 0, VIEW.width, VIEW.height);
      g.textAlign = 'center';
      g.fillStyle = '#ffd9a2';
      g.font = `bold 44px ${SERIF}`;
      g.fillText('The lamp waits', VIEW.width / 2, 350);
      g.fillStyle = DIM;
      g.font = `16px ${SANS}`;
      g.fillText('Press P to go on', VIEW.width / 2, 388);
    } else if (run.mode === MODE_TITLE) {
      drawTitle(game, best);
    } else if (run.mode === MODE_LOST) {
      drawLost(game, best);
    } else if (run.mode === MODE_WON) {
      drawWon(game, best);
    }
  }

  return { draw };
}
