// Sunroot Garden — everything the player sees, drawn on one canvas:
// the beds and their crops at every stage, the gardener with the watering
// can in hand, the well, the HUD (score, hearts, season calendar) and the
// seed and harvest inventory. No images: every sprite is code.

import {
  VIEW_W, VIEW_H, COLS, ROWS, PLOT_W, PLOT_H, GRID_X, GRID_Y, PLOT_GAP,
  DAY_SECONDS, TANK_MAX, CROPS, CROP_ORDER, SEASONS, SEASON_NAMES,
} from './config.js';
import { SCREEN_TITLE, SCREEN_OVER, plotRect, WELL } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || '700'} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function leaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size / 2.4, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One crop plant, drawn at its growth stage: seed dots, sprout, bush, ripe.
function drawCrop(ctx, crop, stage, cx, cy, t) {
  const sway = Math.sin(t * 1.6 + cx * 0.05) * 2;
  if (stage === 0) {
    ctx.fillStyle = '#5d3a1e';
    for (const [dx, dy] of [[-12, 4], [0, -2], [12, 5]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy + 18);
  ctx.quadraticCurveTo(cx + sway, cy, cx + sway, cy - 14 - stage * 8);
  ctx.stroke();
  if (stage === 1) {
    leaf(ctx, cx - 6, cy - 6, 16, -0.7, crop.leaf);
    leaf(ctx, cx + 6, cy - 8, 16, 0.7, crop.leaf);
    return;
  }
  leaf(ctx, cx - 14, cy + 2, 22, -0.9, crop.leaf);
  leaf(ctx, cx + 14, cy - 2, 22, 0.9, crop.leaf);
  leaf(ctx, cx - 4, cy - 12, 20, -0.3, crop.leaf);
  leaf(ctx, cx + 8, cy - 14, 20, 0.4, crop.leaf);
  if (stage === 2) {
    ctx.fillStyle = crop.color;
    ctx.globalAlpha = 0.85;
    for (const [dx, dy] of [[-10, -8], [10, -12], [0, -18]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return;
  }
  // Ripe: big glossy fruit in the crop's colour, with a shine.
  const fruits = crop.key === 'goldpumpkin'
    ? [[-14, -6, 15], [12, -10, 13]]
    : [[-13, -8, 10], [11, -12, 10], [0, -20, 9]];
  for (const [dx, dy, r] of fruits) {
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(cx + dx - r * 0.3, cy + dy - r * 0.35, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }
  if (crop.key === 'goldpumpkin') {
    ctx.strokeStyle = 'rgba(120,70,0,0.6)';
    ctx.lineWidth = 2;
    for (const [dx, dy, r] of fruits) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, r * 0.55, -0.6, 0.6);
      ctx.stroke();
    }
  }
}

function drawPest(ctx, cx, cy, t) {
  const bob = Math.sin(t * 6 + cx) * 2;
  ctx.fillStyle = '#2b2118';
  ctx.beginPath();
  ctx.ellipse(cx, cy + bob, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a3220';
  ctx.beginPath();
  ctx.arc(cx + 11, cy + bob, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = 2;
  for (const s of [-1, 0, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx - 4 + s * 6, cy + bob + 4);
    ctx.lineTo(cx - 8 + s * 6, cy + bob + 12);
    ctx.stroke();
  }
  ctx.fillStyle = '#ff5d5d';
  ctx.beginPath();
  ctx.arc(cx + 13, cy + bob - 2, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawWeed(ctx, cx, cy, t) {
  const sway = Math.sin(t * 2 + cy) * 2;
  ctx.strokeStyle = '#1f5c2e';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const [dx, h, lean] of [[-12, 26, -0.4], [-4, 34, -0.1], [5, 30, 0.15], [13, 24, 0.45]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, cy + 16);
    ctx.quadraticCurveTo(cx + dx + lean * 20 + sway, cy + 16 - h / 2, cx + dx + lean * 30 + sway, cy + 16 - h);
    ctx.stroke();
  }
}

// The gardener, always with the watering can in hand.
function drawGardener(ctx, g, t) {
  const bob = g.walking ? Math.abs(Math.sin(t * 10)) * 4 : Math.sin(t * 2) * 1.5;
  const x = g.x;
  const y = g.y - bob;
  const dir = g.face >= 0 ? 1 : -1;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, g.y + 16, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body: green apron overalls.
  ctx.fillStyle = '#3f7d4e';
  roundRect(ctx, x - 15, y - 18, 30, 32, 9);
  ctx.fill();
  ctx.fillStyle = '#7ec850';
  roundRect(ctx, x - 15, y - 18, 30, 12, 9);
  ctx.fill();
  // Head and straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, y - 28, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath();
  ctx.ellipse(x, y - 36, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 38, 11, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#b98a2e';
  ctx.fillRect(x - 11, y - 40, 22, 3);
  // Arm + watering can, tilted forward while watering.
  const tilt = g.act > 0 ? -0.55 : -0.15;
  const canX = x + dir * 22;
  const canY = y - 8;
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + dir * 10, y - 12);
  ctx.lineTo(canX - dir * 6, canY);
  ctx.stroke();
  ctx.save();
  ctx.translate(canX, canY);
  ctx.rotate(dir * tilt);
  ctx.fillStyle = '#4a90d9';
  roundRect(ctx, -13, -10, 26, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#3570ad';
  ctx.fillRect(-13, 6, 26, 4);
  ctx.strokeStyle = '#3570ad';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(12, -4);
  ctx.lineTo(26, -12);
  ctx.stroke();
  ctx.fillStyle = '#7ec8ff';
  ctx.beginPath();
  ctx.arc(27, -13, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWell(ctx, state, t) {
  const { x, y, r } = WELL;
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath();
  ctx.ellipse(x, y + r - 6, r + 8, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8d8578';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6f675c';
  ctx.beginPath();
  ctx.arc(x, y, r - 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f8fd2';
  ctx.beginPath();
  ctx.arc(x, y, r - 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(x - 10, y - 8, 12, 5, -0.4, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'WELL', x, y - r - 16, 15, '#4a3b28', 'center', '800');
  if (state.wellCooldown > 0) {
    text(ctx, `${Math.ceil(state.wellCooldown)}s`, x, y + r + 18, 14, '#7a6a55');
  } else {
    text(ctx, 'click: refill can', x, y + r + 18, 13, '#5d7d4e');
  }
  const shimmer = 0.5 + Math.sin(t * 2) * 0.5;
  ctx.fillStyle = `rgba(255,255,255,${0.15 + shimmer * 0.2})`;
  ctx.beginPath();
  ctx.arc(x + 8, y + 6, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawHud(ctx, state) {
  const s = state;
  ctx.fillStyle = '#2e4a2a';
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = '#3c5f36';
  ctx.fillRect(0, 60, VIEW_W, 4);
  // Hearts (lives) top-left.
  for (let i = 0; i < 3; i++) {
    const x = 34 + i * 34;
    const y = 32;
    ctx.fillStyle = i < s.hearts ? '#ff5d73' : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.bezierCurveTo(x - 12, y - 2, x - 7, y - 12, x, y - 4);
    ctx.bezierCurveTo(x + 7, y - 12, x + 12, y - 2, x, y + 8);
    ctx.fill();
  }
  text(ctx, `x${s.hearts}`, 128, 33, 16, '#ffffff', 'left');
  // Score top-centre.
  text(ctx, 'SCORE', 640, 18, 13, '#cfe8b8');
  text(ctx, String(s.score), 640, 42, 30, '#ffffff', 'center', '800');
  if (s.combo > 1) {
    text(ctx, `COMBO x${Math.min(s.combo, 5)}`, 800, 33, 18, '#ffd94a', 'left', '800');
  }
  // Season calendar top-right: four seasons, the current one lit, with
  // day pips beneath and the featured crop named.
  const season = SEASONS[s.seasonIndex % SEASONS.length];
  const cx = 1120;
  text(ctx, `${season.name.toUpperCase()} · DAY ${s.day}/4`, cx, 20, 15, '#ffffff', 'center', '800');
  const bw = 26;
  const gap = 6;
  const total = SEASON_NAMES.length * (bw + gap) - gap;
  let bx = cx - total / 2;
  for (let i = 0; i < SEASON_NAMES.length; i++) {
    const active = i === s.seasonIndex % SEASONS.length;
    ctx.fillStyle = active ? '#ffd94a' : 'rgba(255,255,255,0.22)';
    roundRect(ctx, bx, 32, bw, 16, 4);
    ctx.fill();
    text(ctx, SEASON_NAMES[i][0], bx + bw / 2, 41, 11, active ? '#2e4a2a' : '#ffffff', 'center', '800');
    bx += bw + gap;
  }
  text(ctx, `★ ${CROPS[season.featured].name} pays double`, cx, 58, 11, '#ffd94a');
  // Day progress bar under the HUD.
  const frac = Math.min(1, s.dayTime / DAY_SECONDS);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, 64, VIEW_W, 6);
  ctx.fillStyle = '#ffd94a';
  ctx.fillRect(0, 64, VIEW_W * frac, 6);
}

function drawInventory(ctx, state) {
  const y = 668;
  ctx.fillStyle = 'rgba(46,74,42,0.92)';
  roundRect(ctx, 16, y - 26, 1248, 52, 12);
  ctx.fill();
  let x = 44;
  text(ctx, 'SEEDS', x, y, 13, '#cfe8b8', 'left', '800');
  x += 62;
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const key = CROP_ORDER[i];
    const crop = CROPS[key];
    const selected = state.selectedCrop === key;
    ctx.fillStyle = selected ? 'rgba(255,217,74,0.25)' : 'rgba(255,255,255,0.08)';
    roundRect(ctx, x - 8, y - 20, 218, 40, 9);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#ffd94a';
      ctx.lineWidth = 2;
      roundRect(ctx, x - 8, y - 20, 218, 40, 9);
      ctx.stroke();
    }
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(x + 14, y, 9, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${i + 1} ${crop.name}`, x + 30, y - 7, 14, '#ffffff', 'left', '700');
    text(ctx, `${crop.desc} · x${state.seeds[key]}`, x + 30, y + 9, 11, '#cfe8b8', 'left');
    x += 230;
  }
  // Water tank.
  const tx = 830;
  text(ctx, 'WATER', tx, y - 8, 12, '#cfe8b8', 'left', '800');
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, tx, y + 2, 170, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#4a90d9';
  roundRect(ctx, tx, y + 2, 170 * (state.tank / TANK_MAX), 12, 6);
  ctx.fill();
  text(ctx, `${Math.round(state.tank)}`, tx + 180, y + 8, 13, '#ffffff', 'left');
  // Harvest basket.
  text(ctx, `HARVEST ${state.harvests}`, 1060, y, 16, '#ffffff', 'left', '700');
  text(ctx, state.muted ? 'M: sound off' : 'M: sound on', 1240, y, 11, '#cfe8b8', 'right');
}

function drawBeds(ctx, state, t) {
  for (const plot of state.plots) {
    const r = plotRect(plot.col, plot.row);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    ctx.fillStyle = plot.wet > 0 ? '#5d3a1e' : '#8a5a2b';
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.fillStyle = plot.wet > 0 ? '#4a2c15' : '#7a4d22';
    roundRect(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 9);
    ctx.fill();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(r.x + 10, r.y + (r.h / 4) * i);
      ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 4) * i);
      ctx.stroke();
    }
    if (plot.weed) drawWeed(ctx, cx, cy + 6, t);
    if (plot.crop) {
      const crop = CROPS[plot.crop];
      const stage = plot.crop
        ? (plot.points / crop.points <= 0 ? 0 : plot.points / crop.points < 0.4 ? 1 : plot.points / crop.points < 1 ? 2 : 3)
        : -1;
      drawCrop(ctx, crop, stage, cx, cy + 8, t);
      if (stage === 3) {
        const pulse = 0.6 + Math.sin(t * 4) * 0.4;
        ctx.strokeStyle = `rgba(255,217,74,${pulse})`;
        ctx.lineWidth = 3;
        roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 11);
        ctx.stroke();
        text(ctx, 'RIPE!', cx, r.y + 14, 12, '#ffd94a', 'center', '800');
      }
    }
    if (plot.pest) drawPest(ctx, cx + 18, cy - 12, t);
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const k = p.life / p.max;
    const x = p.tx + (p.x - p.tx) * k;
    const y = p.ty + (p.y - p.ty) * k;
    if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(126,200,255,${k})`;
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(255,217,74,${k})`;
      ctx.beginPath();
      ctx.arc(x, y, 4 * k + 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const f of state.floaters) {
    // Staged screenshots freeze a floater at life 99: clamp the rise so it
    // still paints at its anchor instead of flying off-screen.
    const risen = Math.max(0, Math.min(1.2, 1.2 - f.life)) * 40;
    ctx.globalAlpha = Math.min(1, f.life);
    text(ctx, f.text, f.x, f.y - risen, 18, f.color, 'center', '800');
    ctx.globalAlpha = 1;
  }
}

function drawRain(ctx, state, t) {
  ctx.strokeStyle = 'rgba(174,205,255,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 40; i++) {
    const x = ((i * 137 + t * 320) % 1400) - 60;
    const y = ((i * 89 + t * 520) % 760) - 20;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 8, y + 22);
    ctx.stroke();
  }
}

function drawTitle(ctx, state, t) {
  ctx.fillStyle = 'rgba(20,40,20,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'SUNROOT GARDEN', 640, 150, 64, '#ffffff', 'center', '800');
  text(ctx, 'Grow it. Water it. Harvest it before the aphids do.', 640, 205, 22, '#ffe9a8');
  const lines = [
    'Click a bed to plant the selected seed · click a crop to water it',
    'Click a ripe crop to harvest · click aphids to squash them, weeds to pull them',
    '1 / 2 / 3 choose seeds · WASD or arrows walk · Space acts · M mutes',
    'Each season doubles one crop — watch the calendar, plant what pays.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 300 + i * 34, 18, '#eaf6df'));
  const pulse = 0.65 + Math.sin(t * 3) * 0.35;
  ctx.fillStyle = `rgba(255,217,74,${pulse})`;
  roundRect(ctx, 490, 470, 300, 56, 14);
  ctx.fill();
  text(ctx, 'CLICK TO PLANT', 640, 499, 24, '#2e4a2a', 'center', '800');
  text(ctx, 'A complete gardening game · beds, seasons, pests and harvests', 640, 580, 15, '#cfe8b8');
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(20,30,20,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'SEASON OVER', 640, 190, 56, '#ffffff', 'center', '800');
  text(ctx, 'The garden rests — but the soil remembers.', 640, 240, 20, '#ffe9a8');
  text(ctx, 'FINAL SCORE', 640, 320, 15, '#cfe8b8');
  text(ctx, String(state.score), 640, 365, 54, '#ffd94a', 'center', '800');
  const season = SEASONS[state.seasonIndex % SEASONS.length];
  text(ctx, `Harvests ${state.harvests} · Best combo x${Math.min(state.bestCombo, 5)} · Pests squashed ${state.squashed}`, 640, 430, 18, '#ffffff');
  text(ctx, `Reached ${season.name}, Day ${state.day} · ${state.planted} seeds planted`, 640, 462, 18, '#ffffff');
  text(ctx, 'Click or press R to plant again', 640, 530, 18, '#cfe8b8');
}

export function render(ctx, world) {
  const s = world.state;
  const t = s.time;
  const season = SEASONS[s.seasonIndex % SEASONS.length];
  // Sky and ground in the season's palette.
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = season.ground;
  ctx.fillRect(0, 130, VIEW_W, VIEW_H - 130);
  // Fence along the top of the garden.
  ctx.fillStyle = '#a9804e';
  ctx.fillRect(60, 118, 1160, 8);
  for (let x = 70; x < 1240; x += 46) ctx.fillRect(x, 100, 8, 26);
  // Decorative flowers along the bottom edge.
  for (let i = 0; i < 12; i++) {
    const x = 40 + i * 106;
    const y = 636 + (i % 2) * 8;
    ctx.fillStyle = ['#ff8fb0', '#ffd94a', '#ffffff'][i % 3];
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  drawBeds(ctx, s, t);
  drawWell(ctx, s, t);
  drawGardener(ctx, s.gardener, t);
  drawParticles(ctx, s);
  if (s.raining) drawRain(ctx, s, t);
  drawHud(ctx, s);
  drawInventory(ctx, s);
  if (s.messageLife > 0 && s.screen !== SCREEN_TITLE) {
    ctx.font = '700 17px system-ui, sans-serif';
    const mw = ctx.measureText(s.message).width + 36;
    ctx.fillStyle = 'rgba(20,40,20,0.72)';
    roundRect(ctx, 640 - mw / 2, 78, mw, 34, 10);
    ctx.fill();
    text(ctx, s.message, 640, 96, 17, '#ffffff', 'center', '700');
  }
  if (s.bannerLife > 0) {
    ctx.fillStyle = 'rgba(20,40,20,0.72)';
    const w = 620;
    roundRect(ctx, 640 - w / 2, 150, w, 52, 12);
    ctx.fill();
    text(ctx, s.banner, 640, 177, 22, '#ffd94a', 'center', '800');
  }
  if (s.screen === SCREEN_TITLE) drawTitle(ctx, s, t);
  if (s.screen === SCREEN_OVER) drawGameOver(ctx, s);
}
