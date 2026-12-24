// audio.js — tiny WebAudio chimes and a soft wind pad; silent until the first key or click.
let ctx = null, master = null, muted = false;

export function wakeAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    startWindPad();
  } catch { ctx = null; }
}
function startWindPad() { // two detuned sines breathing slowly under everything
  const g = ctx.createGain(); g.gain.value = 0.035; g.connect(master);
  for (const f of [196, 294.5]) {
    const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f; o.connect(g); o.start();
  }
  const lfo = ctx.createOscillator(), depth = ctx.createGain();
  lfo.frequency.value = 0.07; depth.gain.value = 0.018;
  lfo.connect(depth); depth.connect(g.gain); lfo.start();
}
function tone(freq, at, dur, type = "sine", vol = 0.16) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
export const sfx = {
  pickup: () => { tone(659, 0, 0.22); tone(988, 0.09, 0.3); },
  deliver: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.42, "triangle", 0.18)); },
  shard: () => { tone(1319, 0, 0.28, "sine", 0.12); tone(1760, 0.07, 0.34, "sine", 0.09); },
  board: () => tone(392, 0, 0.18, "triangle", 0.14),
  splash: () => tone(220, 0, 0.16, "sine", 0.06),
  ui: () => tone(880, 0, 0.09, "sine", 0.07),
};
export function toggleMute() { muted = !muted; return muted; }
export const isMuted = () => muted;
