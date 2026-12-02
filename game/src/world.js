// Sunroot Garden — the world: beds, crops, pests, days and seasons.
// Pure logic: it steps from an input of the same shape the browser input
// and the headless play-test both provide, and it owns no drawing or sound
// beyond the events it returns (the caller plays them).

import {
  COLS, ROWS, PLOT_W, PLOT_H, GRID_X, GRID_Y, PLOT_GAP,
  DAY_SECONDS, DAYS_PER_SEASON, MAX_HEARTS,
  TANK_MAX, WATER_COST, TANK_TRICKLE_PER_SEC, WELL_REFILL, WELL_COOLDOWN_SEC,
  RIPE_ROT_SECONDS, PEST_EAT_SECONDS, COMBO_WINDOW_SEC,
  CROPS, CROP_ORDER, SEASONS,
  PEST_FIRST_SEC, PEST_INTERVAL_SEC, WEED_FIRST_SEC, WEED_INTERVAL_SEC,
  WEED_SEED_CHANCE, PEST_SQUASH_POINTS, WEED_PULL_POINTS,
  HEART_EVERY_HARVESTS,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const GARDENER_SPEED = 430;
// Wet soil keeps growing a crop for this long after a watering.
export const WET_SECONDS = 6;
// Wet growth, in waterings' worth per second, while the soil is wet.
export const WET_GROWTH_PER_SEC = 0.12;
// The well sits to the right of the beds.
export const WELL = { x: 1180, y: 300, r: 52 };

export function plotRect(col, row) {
  return {
    x: GRID_X + col * (PLOT_W + PLOT_GAP),
    y: GRID_Y + row * (PLOT_H + PLOT_GAP),
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function plotCenter(col, row) {
  const r = plotRect(col, row);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function plotAt(x, y) {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const r = plotRect(col, row);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return { col, row };
    }
  }
  return null;
}

function freshState() {
  const plots = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      plots.push({ col, row, crop: null, points: 0, wet: 0, pest: null, weed: false, ripeAge: 0 });
    }
  }
  const seeds = {};
  for (const key of CROP_ORDER) seeds[key] = CROPS[key].seeds;
  return {
    screen: SCREEN_TITLE,
    score: 0,
    hearts: MAX_HEARTS,
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    seasonIndex: 0,
    day: 1,
    dayTime: 0,
    totalDays: 1,
    tank: TANK_MAX,
    wellCooldown: 0,
    seeds,
    selectedCrop: 'sunberry',
    harvests: 0,
    planted: 0,
    squashed: 0,
    weedsPulled: 0,
    plots,
    floaters: [],
    particles: [],
    gardener: { x: 640, y: 620, tx: 640, ty: 620, face: 1, walking: false, act: 0 },
    pestTimer: PEST_FIRST_SEC,
    weedTimer: WEED_FIRST_SEC,
    rainAt: -1,
    rainTimer: 0,
    raining: false,
    banner: '',
    bannerLife: 0,
    message: '',
    messageLife: 0,
    time: 0,
    over: false,
    muted: false,
  };
}

export function createWorld(random) {
  const state = freshState();
  const events = [];

  function season() {
    return SEASONS[state.seasonIndex % SEASONS.length];
  }
  function featuredCrop() {
    return season().featured;
  }
  function stageOf(plot) {
    if (!plot.crop) return -1;
    const need = CROPS[plot.crop].points;
    const p = plot.points / need;
    if (p <= 0) return 0;
    if (p < 0.4) return 1;
    if (p < 1) return 2;
    return 3;
  }
  function addFloater(x, y, text, color) {
    state.floaters.push({ x, y, text, life: 1.2, color: color || '#ffd94a' });
  }
  function say(text, life) {
    state.message = text;
    state.messageLife = life || 2.2;
  }
  function banner(text, life) {
    state.banner = text;
    state.bannerLife = life || 2.6;
  }
  function loseHeart(reason) {
    if (state.over) return;
    state.hearts -= 1;
    events.push('heart');
    banner(reason, 2.4);
    if (state.hearts <= 0) {
      state.hearts = 0;
      state.over = true;
      state.screen = SCREEN_OVER;
      events.push('over');
    }
  }
  function gainHeart() {
    if (state.hearts < MAX_HEARTS) {
      state.hearts += 1;
      addFloater(state.gardener.x, state.gardener.y - 50, '+1 ♥', '#ff6b81');
    }
  }

  function plant(plot) {
    const key = state.selectedCrop;
    if (state.seeds[key] <= 0) {
      say(`No ${CROPS[key].name} seeds left — harvest to earn more!`, 2);
      return;
    }
    state.seeds[key] -= 1;
    plot.crop = key;
    plot.points = 0;
    plot.wet = 0;
    plot.ripeAge = 0;
    state.planted += 1;
    events.push('plant');
    const c = plotCenter(plot.col, plot.row);
    addFloater(c.x, c.y - 30, CROPS[key].name, '#ffffff');
  }

  function water(plot) {
    if (state.tank < WATER_COST) {
      say('The can is empty — click the well to refill!', 2);
      return;
    }
    state.tank -= WATER_COST;
    plot.points += 1;
    plot.wet = WET_SECONDS;
    events.push('water');
    const c = plotCenter(plot.col, plot.row);
    for (let i = 0; i < 10; i++) {
      state.particles.push({
        x: state.gardener.x + 26, y: state.gardener.y - 18,
        tx: c.x + (random.next() - 0.5) * 70, ty: c.y + (random.next() - 0.5) * 40,
        life: 0.45, max: 0.45, kind: 'drop',
      });
    }
  }

  function harvest(plot) {
    const crop = CROPS[plot.crop];
    const featured = plot.crop === featuredCrop();
    let value = crop.value * (featured ? 2 : 1);
    if (state.comboTimer > 0) state.combo += 1;
    else state.combo = 1;
    state.comboTimer = COMBO_WINDOW_SEC;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const mult = Math.min(state.combo, 5);
    value *= mult;
    state.score += value;
    state.harvests += 1;
    state.seeds[plot.crop] += 1;
    events.push('harvest');
    const c = plotCenter(plot.col, plot.row);
    addFloater(c.x, c.y - 30, `+${value}${featured ? ' ★' : ''}`, featured ? '#ffd94a' : '#ffffff');
    for (let i = 0; i < 8; i++) {
      state.particles.push({
        x: c.x, y: c.y,
        tx: c.x + (random.next() - 0.5) * 90, ty: c.y - 20 - random.next() * 50,
        life: 0.6, max: 0.6, kind: 'spark',
      });
    }
    plot.crop = null;
    plot.points = 0;
    plot.wet = 0;
    plot.ripeAge = 0;
    if (state.harvests % HEART_EVERY_HARVESTS === 0) gainHeart();
  }

  function squashPest(plot) {
    plot.pest = null;
    state.squashed += 1;
    state.score += PEST_SQUASH_POINTS;
    events.push('squash');
    const c = plotCenter(plot.col, plot.row);
    addFloater(c.x, c.y - 30, `+${PEST_SQUASH_POINTS}`, '#ffb3c0');
  }

  function pullWeed(plot) {
    plot.weed = false;
    state.weedsPulled += 1;
    state.score += WEED_PULL_POINTS;
    events.push('weed');
    if (random.next() < WEED_SEED_CHANCE) {
      const key = random.pick(CROP_ORDER);
      state.seeds[key] += 1;
      say(`A weed hid a ${CROPS[key].name} seed!`, 2);
    }
  }

  function actOnPlot(plot) {
    if (state.screen !== SCREEN_PLAY) return;
    const g = state.gardener;
    const c = plotCenter(plot.col, plot.row);
    g.tx = c.x; g.ty = c.y + 62;
    g.act = 0.25;
    if (plot.pest) { squashPest(plot); return; }
    if (plot.weed) { pullWeed(plot); return; }
    if (plot.crop) {
      if (stageOf(plot) === 3) harvest(plot);
      else water(plot);
      return;
    }
    plant(plot);
  }

  function spawnPest() {
    const candidates = state.plots.filter((p) => p.crop && !p.pest && stageOf(p) < 3);
    const ripe = state.plots.filter((p) => p.crop && !p.pest && stageOf(p) === 3);
    const pool = candidates.length ? candidates : ripe;
    if (!pool.length) return;
    const plot = random.pick(pool);
    plot.pest = { age: 0 };
  }

  function spawnWeed() {
    const candidates = state.plots.filter((p) => !p.crop && !p.weed);
    if (!candidates.length) return;
    random.pick(candidates).weed = true;
  }

  function scheduleRain() {
    state.rainAt = DAY_SECONDS * (0.35 + random.next() * 0.45);
  }

  function endDay() {
    state.dayTime = 0;
    state.totalDays += 1;
    state.score += 25;
    const feat = featuredCrop();
    state.seeds[feat] += 1;
    state.pestTimer = PEST_FIRST_SEC;
    state.weedTimer = WEED_FIRST_SEC;
    scheduleRain();
    if (state.day >= DAYS_PER_SEASON) {
      state.day = 1;
      state.seasonIndex = (state.seasonIndex + 1) % SEASONS.length;
      state.seeds[featuredCrop()] += 2;
      banner(`${season().name} arrives — ${CROPS[featuredCrop()].name} pays double now!`, 3);
      events.push('season');
    } else {
      state.day += 1;
      banner(`Day ${state.day} of ${season().name} — +25 day bonus`, 2.4);
      events.push('day');
    }
  }

  function reset() {
    const fresh = freshState();
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, fresh);
    scheduleRain();
  }

  function step(dt, input) {
    state.time += dt;
    if (state.bannerLife > 0) state.bannerLife -= dt;
    if (state.messageLife > 0) state.messageLife -= dt;
    for (const f of state.floaters) f.life -= dt;
    state.floaters = state.floaters.filter((f) => f.life > 0);
    for (const p of state.particles) p.life -= dt;
    state.particles = state.particles.filter((p) => p.life > 0);
    if (state.wellCooldown > 0) state.wellCooldown -= dt;

    if (input.takeAction('mute')) {
      state.muted = !state.muted;
      events.push(state.muted ? 'muted' : 'unmuted');
    }
    for (let i = 0; i < CROP_ORDER.length; i++) {
      if (input.takeAction(`seed${i + 1}`)) {
        state.selectedCrop = CROP_ORDER[i];
        events.push('click');
      }
    }

    if (state.screen === SCREEN_TITLE) {
      const click = input.takeClickWorld();
      if (click || input.takeAction('act')) {
        state.screen = SCREEN_PLAY;
        scheduleRain();
        events.push('day');
        say('Plant a seed, water it, harvest when ripe!', 3);
      }
      return;
    }

    if (state.screen === SCREEN_OVER) {
      const click = input.takeClickWorld();
      if (click || input.takeAction('restart') || input.takeAction('act')) {
        reset();
        state.screen = SCREEN_PLAY;
        scheduleRain();
        events.push('click');
      }
      return;
    }

    // --- playing ---
    const g = state.gardener;
    if (g.act > 0) g.act -= dt;
    const axis = input.axis();
    if (axis.active) {
      const len = Math.hypot(axis.x, axis.y) || 1;
      g.x += (axis.x / len) * GARDENER_SPEED * dt;
      g.y += (axis.y / len) * GARDENER_SPEED * dt;
      g.face = axis.x !== 0 ? Math.sign(axis.x) : g.face;
      g.walking = true;
    } else {
      const dx = g.tx - g.x;
      const dy = g.ty - g.y;
      const d = Math.hypot(dx, dy);
      if (d > 6) {
        g.x += (dx / d) * GARDENER_SPEED * dt;
        g.y += (dy / d) * GARDENER_SPEED * dt;
        g.face = dx !== 0 ? Math.sign(dx) : g.face;
        g.walking = true;
      } else {
        g.walking = false;
      }
    }
    g.x = Math.max(40, Math.min(1240, g.x));
    g.y = Math.max(120, Math.min(700, g.y));

    let click;
    while ((click = input.takeClickWorld())) {
      const hit = plotAt(click.x, click.y);
      if (hit) {
        const plot = state.plots[hit.row * COLS + hit.col];
        actOnPlot(plot);
        continue;
      }
      const wd = Math.hypot(click.x - WELL.x, click.y - WELL.y);
      if (wd <= WELL.r + 10) {
        if (state.wellCooldown <= 0) {
          state.tank = WELL_REFILL;
          state.wellCooldown = WELL_COOLDOWN_SEC;
          events.push('water');
          say('Can refilled at the well!', 1.6);
        } else {
          say('The well needs a moment…', 1.4);
        }
        continue;
      }
      g.tx = click.x;
      g.ty = click.y;
    }
    if (input.takeAction('act')) {
      let best = null;
      let bd = Infinity;
      for (const plot of state.plots) {
        const c = plotCenter(plot.col, plot.row);
        const d = Math.hypot(c.x - g.x, c.y - g.y);
        if (d < bd) { bd = d; best = plot; }
      }
      if (best && bd < 130) actOnPlot(best);
    }

    // Day clock, rain and the calendar.
    state.dayTime += dt;
    if (state.raining) {
      state.rainTimer -= dt;
      state.tank = Math.min(TANK_MAX, state.tank + 12 * dt);
      for (const plot of state.plots) if (plot.crop) plot.wet = Math.max(plot.wet, 1);
      if (state.rainTimer <= 0) {
        state.raining = false;
        say('The rain passed — the soil stays wet.', 2);
      }
    } else if (state.rainAt > 0 && state.dayTime >= state.rainAt) {
      state.raining = true;
      state.rainTimer = 5;
      state.rainAt = -1;
      banner('Rain! Free water for the beds ☔', 2);
      events.push('day');
    }
    if (state.dayTime >= DAY_SECONDS) endDay();

    // Water trickles back into the can.
    state.tank = Math.min(TANK_MAX, state.tank + TANK_TRICKLE_PER_SEC * dt);

    // Growth, rot, pests and weeds.
    for (const plot of state.plots) {
      if (plot.crop) {
        if (plot.wet > 0) {
          plot.wet -= dt;
          plot.points = Math.min(CROPS[plot.crop].points, plot.points + WET_GROWTH_PER_SEC * dt);
        }
        if (stageOf(plot) === 3) {
          plot.ripeAge += dt;
          if (plot.ripeAge >= RIPE_ROT_SECONDS) {
            const name = CROPS[plot.crop].name;
            plot.crop = null; plot.points = 0; plot.wet = 0; plot.ripeAge = 0;
            loseHeart(`A ${name} rotted on the vine!`);
            if (state.over) return;
          }
        }
        if (plot.pest) {
          plot.pest.age += dt;
          if (plot.pest.age >= PEST_EAT_SECONDS) {
            const name = CROPS[plot.crop].name;
            plot.crop = null; plot.points = 0; plot.wet = 0; plot.ripeAge = 0; plot.pest = null;
            loseHeart(`Aphids ate your ${name}!`);
            if (state.over) return;
          }
        }
      }
    }
    state.pestTimer -= dt;
    if (state.pestTimer <= 0) {
      spawnPest();
      state.pestTimer = PEST_INTERVAL_SEC * (0.8 + random.next() * 0.5);
    }
    state.weedTimer -= dt;
    if (state.weedTimer <= 0) {
      spawnWeed();
      state.weedTimer = WEED_INTERVAL_SEC * (0.8 + random.next() * 0.5);
    }
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
  }

  function drainEvents() {
    const out = events.slice();
    events.length = 0;
    return out;
  }

  return {
    state,
    step,
    reset,
    actOnPlot,
    plotAt,
    stageOf,
    season,
    featuredCrop,
    drainEvents,
  };
}
