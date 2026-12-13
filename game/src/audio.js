// audio.js — suara prosedural WebAudio: air danau, plip pelampung, cipratan,
// klik reel, dan petik pentatonik senja. Tanpa berkas suara sama sekali.

let ctx = null;
let master = null;
let padTimer = 0;

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startWaterLap();
}

function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

// Desis air pelan yang naik-turun seperti ombak kecil menyentuh perahu.
function startWaterLap() {
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(3);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = 0.035;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.018;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  source.connect(filter); filter.connect(gain); gain.connect(master);
  source.start(); lfo.start();
}

function tone(freq, { type = 'sine', dur = 0.25, gain = 0.16, slideTo = null, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env); env.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function splashNoise({ dur = 0.35, gain = 0.2, freq = 1400 } = {}) {
  if (!ctx) return;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(dur + 0.1);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
  const env = ctx.createGain();
  const t0 = ctx.currentTime;
  env.gain.setValueAtTime(gain, t0);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  source.connect(filter); filter.connect(env); env.connect(master);
  source.start(t0);
}

export const sfx = {
  castWhoosh() { splashNoise({ dur: 0.28, gain: 0.06, freq: 900 }); },
  plip() { tone(620, { dur: 0.14, gain: 0.14, slideTo: 240 }); splashNoise({ dur: 0.12, gain: 0.05, freq: 2000 }); },
  nibble() { tone(880, { dur: 0.07, gain: 0.05 }); },
  bite() { tone(1180, { type: 'triangle', dur: 0.16, gain: 0.18 }); tone(1560, { type: 'triangle', dur: 0.2, gain: 0.14, delay: 0.07 }); },
  hookSet() { splashNoise({ dur: 0.3, gain: 0.22, freq: 1100 }); tone(300, { dur: 0.18, gain: 0.12, slideTo: 520 }); },
  reelClick() { tone(2100, { type: 'square', dur: 0.03, gain: 0.025 }); },
  lineSnap() { tone(1600, { type: 'sawtooth', dur: 0.22, gain: 0.12, slideTo: 200 }); },
  splashBig() { splashNoise({ dur: 0.55, gain: 0.3, freq: 800 }); },
  coin() { tone(1320, { type: 'triangle', dur: 0.12, gain: 0.12 }); tone(1760, { type: 'triangle', dur: 0.22, gain: 0.12, delay: 0.08 }); },
  buy() { sfx.coin(); tone(990, { type: 'triangle', dur: 0.18, gain: 0.1, delay: 0.16 }); },
  deny() { tone(220, { type: 'triangle', dur: 0.2, gain: 0.12, slideTo: 170 }); },
  catchJingle(rare) {
    const notes = rare ? [659, 784, 988, 1319, 1568] : [523, 659, 784, 1047];
    notes.forEach((n, i) => tone(n, { type: 'triangle', dur: 0.34, gain: 0.15, delay: i * 0.09 }));
  },
  dayWin() { [392, 523, 659, 784, 1047].forEach((n, i) => tone(n, { type: 'triangle', dur: 0.5, gain: 0.14, delay: i * 0.13 })); },
  dayLose() { [392, 330, 262].forEach((n, i) => tone(n, { type: 'triangle', dur: 0.5, gain: 0.12, delay: i * 0.18 })); },
};

// Petik pentatonik pelan sesekali, seperti gamelan jauh di seberang danau.
const PENTA = [262, 294, 330, 392, 440, 523, 587];
export function tickAmbientPad(dt, rng) {
  if (!ctx) return;
  padTimer -= dt;
  if (padTimer > 0) return;
  padTimer = 2.6 + rng.next() * 3.4;
  const note = PENTA[Math.floor(rng.next() * PENTA.length)];
  tone(note, { type: 'triangle', dur: 1.6, gain: 0.045 });
  tone(note * 2, { dur: 0.9, gain: 0.016 });
}
