// Deterministic staged scenes for screenshots: ?shot=start|play|season|over
// (with &seed=N) paints one scene instead of running the loop, twice, then
// sets window.__shotReady so a headless browser can capture it.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { plotCenter } from './world.js';

function stage(world, setup, screen) {
  const s = world.state;
  setup(s, world);
  return { screen: screen || SCREEN_PLAY, best: 4800 };
}

function plantAt(world, col, row, crop, points) {
  const s = world.state;
  const plot = s.plots[row * 6 + col];
  plot.crop = crop;
  plot.points = points;
  plot.wet = points > 0 && points < 6 ? 4 : 0;
  plot.ripeAge = 0;
  return plot;
}

export function stageShot(name, world) {
  const s = world.state;
  if (name === 'start') {
    return stage(world, (st) => {
      st.score = 0; st.hearts = 3; st.day = 1; st.seasonIndex = 0; st.dayTime = 6;
      st.tank = 100; st.seeds = { sunberry: 5, moonmelon: 3, goldpumpkin: 2 };
      st.message = ''; st.messageLife = 0;
      plantAt(world, 0, 0, 'sunberry', 2);
      plantAt(world, 1, 0, 'sunberry', 1);
      plantAt(world, 2, 0, 'moonmelon', 2);
      plantAt(world, 4, 1, 'sunberry', 0);
      plantAt(world, 1, 2, 'goldpumpkin', 3);
      s.gardener.x = 500; s.gardener.y = 480; s.gardener.tx = 500; s.gardener.ty = 480;
    }, SCREEN_TITLE);
  }
  if (name === 'play') {
    return stage(world, (st, w) => {
      st.score = 1250; st.hearts = 3; st.day = 2; st.seasonIndex = 1; st.dayTime = 24;
      st.tank = 64; st.harvests = 9; st.combo = 3; st.comboTimer = 2.5;
      st.seeds = { sunberry: 4, moonmelon: 2, goldpumpkin: 2 };
      plantAt(w, 0, 0, 'sunberry', 2);
      plantAt(w, 1, 0, 'sunberry', 1);
      plantAt(w, 2, 0, 'moonmelon', 4);
      plantAt(w, 3, 0, 'moonmelon', 3);
      plantAt(w, 4, 0, 'goldpumpkin', 6);
      plantAt(w, 0, 1, 'sunberry', 0);
      plantAt(w, 1, 1, 'goldpumpkin', 4);
      plantAt(w, 3, 1, 'moonmelon', 2);
      plantAt(w, 5, 1, 'sunberry', 2);
      plantAt(w, 2, 2, 'sunberry', 2);
      plantAt(w, 4, 2, 'goldpumpkin', 1);
      const pestPlot = s.plots[1 * 6 + 2];
      pestPlot.pest = { age: 2 };
      const weedPlot = s.plots[2 * 6 + 0];
      weedPlot.weed = true;
      const c = plotCenter(2, 0);
      s.floaters.push({ x: c.x, y: c.y - 30, text: '+240 ★', life: 99, color: '#ffd94a' });
      s.gardener.x = 480; s.gardener.y = 470; s.gardener.tx = 480; s.gardener.ty = 470; s.gardener.act = 0.2;
      for (let i = 0; i < 6; i++) {
        s.particles.push({ x: 500, y: 440, tx: c.x, ty: c.y, life: 99, max: 0.45, kind: 'drop' });
      }
      st.message = 'Summer doubles Moonmelon — plant it now!'; st.messageLife = 99;
    });
  }
  if (name === 'season') {
    return stage(world, (st, w) => {
      st.score = 4860; st.hearts = 2; st.day = 1; st.seasonIndex = 2; st.dayTime = 8;
      st.tank = 82; st.harvests = 31; st.combo = 0; st.comboTimer = 0;
      st.seeds = { sunberry: 6, moonmelon: 4, goldpumpkin: 3 };
      plantAt(w, 0, 0, 'goldpumpkin', 6);
      plantAt(w, 1, 0, 'goldpumpkin', 5);
      plantAt(w, 2, 0, 'moonmelon', 4);
      plantAt(w, 3, 0, 'sunberry', 2);
      plantAt(w, 4, 0, 'goldpumpkin', 6);
      plantAt(w, 5, 0, 'sunberry', 1);
      plantAt(w, 0, 1, 'moonmelon', 4);
      plantAt(w, 2, 1, 'goldpumpkin', 3);
      plantAt(w, 3, 1, 'sunberry', 2);
      plantAt(w, 5, 1, 'moonmelon', 1);
      plantAt(w, 1, 2, 'sunberry', 2);
      plantAt(w, 4, 2, 'goldpumpkin', 2);
      s.plots[1 * 6 + 4].pest = { age: 3 };
      s.plots[2 * 6 + 3].weed = true;
      s.raining = true; s.rainTimer = 99;
      s.banner = 'Autumn arrives — Goldpumpkin pays double now!'; s.bannerLife = 99;
      s.gardener.x = 700; s.gardener.y = 500; s.gardener.tx = 700; s.gardener.ty = 500;
      st.message = ''; st.messageLife = 0;
    });
  }
  if (name === 'over') {
    return stage(world, (st, w) => {
      st.score = 7320; st.hearts = 0; st.day = 3; st.seasonIndex = 1; st.dayTime = 31;
      st.harvests = 48; st.bestCombo = 4; st.squashed = 12; st.planted = 57;
      st.tank = 30; st.seeds = { sunberry: 2, moonmelon: 1, goldpumpkin: 0 };
      plantAt(w, 0, 0, 'sunberry', 2);
      plantAt(w, 2, 0, 'moonmelon', 3);
      plantAt(w, 4, 0, 'goldpumpkin', 4);
      plantAt(w, 1, 1, 'sunberry', 1);
      plantAt(w, 3, 2, 'moonmelon', 2);
      s.plots[0 * 6 + 3].weed = true;
      s.gardener.x = 620; s.gardener.y = 500; s.gardener.tx = 620; s.gardener.ty = 500;
      st.message = ''; st.messageLife = 0;
    }, SCREEN_OVER);
  }
  return null;
}
