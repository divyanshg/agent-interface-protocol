// Synthesizes soundtrack.wav (48k stereo) from the same timeline as the visuals.
// 120 bpm, C–G–Am–F. Beat grid is anchored so the drop lands on the AIP wordmark (6.1s).
import { readFileSync, writeFileSync } from "node:fs";

const TL = new Function("window", readFileSync("timeline.js", "utf8") + ";return window.TL")({});
const SR = 48000, N = Math.round(TL.duration * SR);
const bus = () => ({ L: new Float32Array(N), R: new Float32Array(N) });
const music = bus(), drums = bus(), fx = bus(), send = new Float32Array(N);
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

const BEAT = 0.5, OFF = 0.1, BAR = 4 * BEAT;          // beat n at OFF + n*BEAT
const DROP = 6.1, FINAL = TL.scenes[6], END_GROOVE = FINAL;
const beatT = (n) => OFF + n * BEAT;
const snap = (t) => beatT(Math.round((t - OFF) / BEAT));
const chords = [[48, 55, 60, 64], [43, 55, 59, 62], [45, 57, 60, 64], [41, 57, 60, 65]]; // C G Am F (root in bass)
const chordAt = (t) => chords[((Math.floor((t - OFF) / BAR) % 4) + 4) % 4];

let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
function add(b, t0, dur, fn, gain, pan = 0, wet = 0) {
  const s = Math.max(0, Math.floor(t0 * SR)), e = Math.min(N, Math.floor((t0 + dur) * SR));
  const gl = gain * Math.cos((pan + 1) * Math.PI / 4), gr = gain * Math.sin((pan + 1) * Math.PI / 4);
  for (let i = s; i < e; i++) { const v = fn((i - s) / SR, i); b.L[i] += v * gl; b.R[i] += v * gr; send[i] += v * gain * wet; }
}
const saw = (f, t, n = 10) => { let v = 0; for (let k = 1; k <= n && f * k < 16000; k++) v += Math.sin(2 * Math.PI * f * k * t) / k; return v * 0.6; };

// ---------- drums ----------
const kicks = [];
const kick = (t, g = 1) => { kicks.push(t); add(drums, t, 0.45, (x) => {
  const ph = 2 * Math.PI * (45 * x + (110 / 18) * (1 - Math.exp(-18 * x)));
  return Math.sin(ph) * Math.exp(-x * 7) + 0.3 * rnd() * Math.exp(-x * 300); }, 0.55 * g); };
const clap = (t) => { let p = 0; add(drums, t, 0.3, (x) => { const n = rnd(), hp = n - p; p = n;
  const bursts = [0, .011, .022].reduce((a, o) => a + (x >= o ? Math.exp(-(x - o) * 90) : 0), 0);
  return hp * (bursts * 0.6 + Math.exp(-x * 14) * 0.5); }, 0.16, 0.1, 0.25); };
const hat = (t, g) => { let p = 0; add(drums, t, 0.06, (x) => { const n = rnd(), hp = n - p; p = n; return hp * Math.exp(-x * 70); }, g, 0.3); };

// hook (0–3.6): tension — kick on 1 and 3, 8th hats
for (let n = 0; beatT(n) < 3.6; n++) { if (n % 2 === 0) kick(beatT(n), 0.7); hat(beatT(n) + BEAT / 2, 0.05); }
// reveal line (3.6–6.1): drums drop out, riser builds; a snare-roll feel in the last bar
for (let n = 0; beatT(n) < DROP; n++) { const t = beatT(n); if (t >= DROP - BAR) { hat(t, 0.06); hat(t + BEAT / 2, 0.06); } }
for (let k = 0; k < 16; k++) { const t = DROP - BAR + k * (BAR / 16); if (t >= DROP - BAR / 2) clap(t); }
// groove (drop → final wordmark)
for (let n = 0; beatT(n) < END_GROOVE - 0.01; n++) {
  const t = beatT(n); if (t < DROP) continue;
  kick(t);
  if (n % 2 === 1) clap(t);
  for (let s = 0; s < 4; s++) hat(t + s * BEAT / 4, s === 2 ? 0.08 : 0.04);
}
kick(FINAL, 1.2);

// ---------- music ----------
// bass: pumping 8ths on the chord root, from the start (filtered in the hook)
for (let n = 0; beatT(n) < FINAL; n++) for (const h of [0, 0.5]) {
  const t = beatT(n) + h * BEAT, root = chordAt(t)[0] - 12 + (h ? 12 : 0), f = hz(root);
  const bright = t < DROP ? 3 : 7;
  add(music, t, 0.24, (x) => saw(f, x, bright) * Math.exp(-x * 9), t < DROP ? 0.14 : 0.2, 0, 0.02);
}
// pad: supersaw-ish chords, quiet in the hook, full after the drop
for (let n = 0; beatT(n * 4) < FINAL; n++) {
  const t0 = beatT(n * 4), ch = chordAt(t0 + 0.01);
  const g = t0 < 3.6 ? 0.012 : t0 < DROP ? 0.02 : 0.03;
  ch.slice(1).forEach((m, j) => { for (const d of [0.996, 1, 1.004]) {
    const f = hz(m + 12) * d;
    add(music, t0, BAR, (x) => saw(f, x, 6) * Math.min(1, x / 0.03) * Math.min(1, (BAR - x) / 0.05), g, (j - 1) * 0.5, 0.35);
  } });
}
// arp: bright 16th plucks after the drop, climbing pattern
const pluck = (f) => (x) => (Math.sin(2 * Math.PI * f * x) + 0.5 * Math.sin(4 * Math.PI * f * x) + 0.25 * Math.sin(6 * Math.PI * f * x)) * Math.exp(-x * 14);
for (let k = 0; ; k++) {
  const t = DROP + k * BEAT / 4; if (t >= FINAL - 0.01) break;
  const ch = chordAt(t), pat = [1, 2, 3, 2, 1, 3, 2, 3], m = ch[pat[k % 8]] + 24 + (k % 16 >= 12 ? 12 : 0);
  add(music, t, 0.3, pluck(hz(m)), k % 4 === 0 ? 0.05 : 0.035, (k % 2 ? 0.35 : -0.35), 0.3);
}
// final chord: big sustained C major with a long tail
[48, 55, 60, 64, 67, 72].forEach((m, j) => { for (const d of [0.997, 1.003]) {
  const f = hz(m + (j < 2 ? 0 : 12)) * d;
  add(music, FINAL, TL.duration - FINAL, (x) => saw(f, x, 6) * Math.exp(-x * 0.9), 0.022, (j % 2 ? 0.4 : -0.4), 0.5);
} });
add(music, FINAL, 2.5, (x) => saw(hz(36), x, 4) * Math.exp(-x * 1.4), 0.22);

// ---------- fx ----------
const riser = (t0, dur, g) => { let lp = 0; add(fx, t0, dur, (x) => {
  const k = x / dur, c = 0.02 + 0.5 * k * k; lp += (rnd() - lp) * c;
  return (lp * 1.2 + 0.3 * Math.sin(2 * Math.PI * (200 * x + 600 * x * k))) * k * k; }, g, 0, 0.3); };
const impact = (t, g = 1) => { let lp = 0; add(fx, t, 2.2, (x) => { lp += (rnd() - lp) * 0.25;
  return Math.sin(2 * Math.PI * 50 * x) * Math.exp(-x * 4) + lp * 1.4 * Math.exp(-x * 2.2); }, 0.18 * g, 0, 0.5); };
const bell = (f) => (x) => Math.exp(-x * 3) * Math.sin(2 * Math.PI * f * x) + 0.3 * Math.exp(-x * 6) * Math.sin(2 * Math.PI * f * 2.76 * x);

riser(1.6, 2.0, 0.08);              // into "What if…"
impact(3.6, 0.5);
riser(DROP - BAR, BAR, 0.22);       // into the drop
impact(DROP, 1.2);
for (const t of TL.scenes.slice(2, 6)) impact(snap(t), 0.55);
riser(FINAL - BAR, BAR, 0.2);       // into the final wordmark
impact(FINAL, 1.3);
// approval: bright rising chime, snapped to the beat the visual uses
add(fx, TL.approveAt, 1.8, bell(hz(84)), 0.09, -0.1, 0.5);
add(fx, TL.approveAt + BEAT / 4, 1.8, bell(hz(91)), 0.09, 0.1, 0.5);
// agent steps: short in-key blips
for (const t of [...TL.agent.lines, ...TL.agent.results]) add(fx, t, 0.5, pluck(hz(chordAt(t)[3] + 24)), 0.05, 0.2, 0.4);
// typing ticks, tucked under the groove
for (const seg of TL.typing) for (let i = 0; i < seg.text.length; i++) {
  if (seg.text[i] === " ") continue; let p = 0;
  add(fx, seg.start + (i * seg.dur) / seg.text.length, 0.012, () => { const n = rnd(), hp = n - p; p = n; return hp; }, 0.012, rnd() * 0.3);
}

// ---------- mix ----------
// sidechain: duck music under every kick
const duck = new Float32Array(N).fill(1);
for (const t of kicks) { const s = Math.floor(t * SR); for (let i = 0; i < SR * 0.3 && s + i < N; i++) duck[s + i] = Math.min(duck[s + i], 0.35 + 0.65 * (i / (SR * 0.3)) ** 0.7); }

function reverb(input) {
  const out = new Float32Array(N);
  for (const [d, g] of [[1557, .8], [1617, .79], [1491, .81], [1422, .82]]) {
    const buf = new Float32Array(d); let p = 0, lp = 0;
    for (let i = 0; i < N; i++) { const y = buf[p]; lp = y * 0.6 + lp * 0.4; buf[p] = input[i] + lp * g; out[i] += y * 0.25; p = (p + 1) % d; }
  }
  for (const d of [225, 556]) { const buf = new Float32Array(d); let p = 0;
    for (let i = 0; i < N; i++) { const b = buf[p], y = -out[i] * 0.5 + b; buf[p] = out[i] + b * 0.5; out[i] = y; p = (p + 1) % d; } }
  return out;
}
const wetL = reverb(send), wetR = reverb(send.map((_, i) => send[Math.max(0, i - 480)]));

const L = new Float32Array(N), R = new Float32Array(N);
const fadeOut = (i) => Math.min(1, Math.max(0, (N - i) / (SR * 1.5)));
let peak = 0;
for (let i = 0; i < N; i++) {
  const g = fadeOut(i) * Math.min(1, i / (SR * 0.02));
  L[i] = Math.tanh((music.L[i] * duck[i] + drums.L[i] + fx.L[i] + wetL[i] * 0.6) * g * 1.6);
  R[i] = Math.tanh((music.R[i] * duck[i] + drums.R[i] + fx.R[i] + wetR[i] * 0.6) * g * 1.6);
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const norm = 0.89 / peak;
const wav = Buffer.alloc(44 + N * 4);
wav.write("RIFF", 0); wav.writeUInt32LE(36 + N * 4, 4); wav.write("WAVEfmt ", 8);
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22); wav.writeUInt32LE(SR, 24);
wav.writeUInt32LE(SR * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { wav.writeInt16LE(Math.round(L[i] * norm * 32767), 44 + i * 4); wav.writeInt16LE(Math.round(R[i] * norm * 32767), 46 + i * 4); }
writeFileSync("soundtrack.wav", wav);
console.log("soundtrack.wav", TL.duration + "s, pre-norm peak", peak.toFixed(3));
