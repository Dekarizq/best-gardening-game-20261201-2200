// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. Screens:
// title, play, game over.
//
// ?seed=N fixes the garden. ?shot=start|play|season|over (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a headless screenshot.
import { VIEW_W, VIEW_H } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  const cssW = Math.floor(VIEW_W * scale);
  const cssH = Math.floor(VIEW_H * scale);
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const world = createWorld(createRandom(seed));
const audio = createAudio();

function playSound(ev) {
  if (ev === 'plant') audio.plant();
  else if (ev === 'water') audio.water();
  else if (ev === 'harvest') audio.harvest();
  else if (ev === 'squash') audio.squash();
  else if (ev === 'weed') audio.weed();
  else if (ev === 'heart') audio.heart();
  else if (ev === 'day') audio.day();
  else if (ev === 'season') audio.season();
  else if (ev === 'over') audio.over();
  else if (ev === 'click') audio.click();
  else if (ev === 'muted') audio.setMuted(true);
  else if (ev === 'unmuted') audio.setMuted(false);
}

function runShot(name) {
  status.style.display = 'none';
  const scene = stageShot(name, world);
  if (!scene) { window.__shotReady = true; return; }
  world.state.screen = scene.screen;
  world.state.time = 1.2;
  let painted = 0;
  function paint() {
    render(ctx, world);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  canvas.addEventListener('mousedown', () => audio.unlock());

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      world.step(STEP, input);
      for (const ev of world.drainEvents()) playSound(ev);
      accumulator -= STEP;
    }
    render(ctx, world);
    const s = world.state;
    status.textContent = s.screen === SCREEN_PLAY
      ? `Score ${s.score}, ${s.hearts} hearts, ${s.dayTime.toFixed(0)}s into the day.`
      : s.screen === SCREEN_TITLE
        ? 'Sunroot Garden — click to plant.'
        : s.screen === SCREEN_OVER
          ? `Season over — final score ${s.score}.`
          : s.screen;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
