// Procedural WebAudio sounds: no audio files, every effect is a few
// oscillators shaped in code, so the game stays offline and tiny.

// The garden's sounds: plant pops, water splashes, harvest chimes, pest
// squishes, the day bell and the game-over descent. Created lazily on the
// first user gesture (browsers block audio before one) and silent when muted.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, when, slideTo) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol || 0.5, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, when, filterFreq) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + (when || 0);
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.3, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    setMuted(m) { muted = m; },
    isMuted() { return muted; },
    plant() { ensure(); tone(320, 0.12, 'triangle', 0.5, 0, 520); },
    water() { ensure(); noise(0.35, 0.35, 0, 900); tone(180, 0.2, 'sine', 0.15, 0.02, 120); },
    harvest() {
      ensure();
      tone(523, 0.12, 'sine', 0.5, 0);
      tone(659, 0.12, 'sine', 0.5, 0.07);
      tone(784, 0.2, 'sine', 0.55, 0.14);
    },
    squash() { ensure(); tone(220, 0.1, 'square', 0.3, 0, 60); noise(0.08, 0.25, 0, 600); },
    weed() { ensure(); noise(0.15, 0.3, 0, 500); tone(140, 0.1, 'triangle', 0.3, 0, 90); },
    heart() { ensure(); tone(392, 0.15, 'sine', 0.5, 0); tone(311, 0.25, 'sine', 0.5, 0.12); },
    day() { ensure(); tone(880, 0.3, 'sine', 0.4, 0); tone(1174, 0.4, 'sine', 0.35, 0.15); },
    season() {
      ensure();
      tone(523, 0.15, 'triangle', 0.4, 0);
      tone(659, 0.15, 'triangle', 0.4, 0.12);
      tone(784, 0.15, 'triangle', 0.4, 0.24);
      tone(1046, 0.35, 'triangle', 0.45, 0.36);
    },
    over() {
      ensure();
      tone(392, 0.25, 'sine', 0.5, 0);
      tone(330, 0.25, 'sine', 0.5, 0.22);
      tone(262, 0.5, 'sine', 0.5, 0.44);
    },
    click() { ensure(); tone(600, 0.05, 'triangle', 0.25); },
  };
}
