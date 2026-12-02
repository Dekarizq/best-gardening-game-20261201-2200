// Keyboard and mouse input, kept apart from the world so the play-test can
// drive the game with a fake input of the same shape.

// Input owns the pointer position (in logical canvas coordinates), the queue
// of clicks the world has not acted on yet, held keys, and the gardener's
// movement axis. The world polls it once per step.
export function createInput(canvas) {
  const input = {
    mouse: { x: 640, y: 360, inside: false },
    clicks: [],
    keys: new Set(),
    pressed: new Set(),
    muted: false,
    // Movement axis from WASD / arrow keys: -1, 0 or 1 on each axis.
    axis() {
      const k = this.keys;
      const x = (k.has('arrowright') || k.has('d') ? 1 : 0) - (k.has('arrowleft') || k.has('a') ? 1 : 0);
      const y = (k.has('arrowdown') || k.has('s') ? 1 : 0) - (k.has('arrowup') || k.has('w') ? 1 : 0);
      return { x, y, active: x !== 0 || y !== 0 };
    },
    // One-shot actions the world checks each step: 'act' (Space / Enter),
    // 'restart' (R), 'seed1'..'seed3', 'mute' (M). takeAction consumes them.
    takeAction(name) {
      if (!this.pressed.has(name)) return false;
      this.pressed.delete(name);
      return true;
    },
    takeClickWorld() {
      return this.clicks.shift() ?? null;
    },
  };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    input.mouse.x = p.x; input.mouse.y = p.y; input.mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => { input.mouse.inside = false; });
  canvas.addEventListener('mousedown', (event) => {
    const p = toLogical(event);
    input.mouse.x = p.x; input.mouse.y = p.y;
    input.clicks.push({ x: p.x, y: p.y, button: event.button });
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    input.keys.add(key);
    if (key === ' ') input.pressed.add('act');
    if (key === 'enter') input.pressed.add('act');
    if (key === 'r') input.pressed.add('restart');
    if (key === 'm') input.pressed.add('mute');
    if (key === '1') input.pressed.add('seed1');
    if (key === '2') input.pressed.add('seed2');
    if (key === '3') input.pressed.add('seed3');
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => input.keys.clear());

  return input;
}
