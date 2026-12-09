// Feedback sounds synthesized with Web Audio (no files, no network) plus vibration on phones that support it.
// One switch for both: the user's "Sons e vibração" setting (FeedbackPrefs sets it on every screen).

export type Fx = "tap" | "toggleOn" | "toggleOff" | "correct" | "wrong" | "finish" | "perfect" | "achievement" | "levelUp" | "streak";

let enabled = true;
let ctx: AudioContext | null = null;
let out: AudioNode | null = null;

export function setFxEnabled(on: boolean) {
  enabled = on;
}

/** Master chain: soft low-pass and a short, quiet echo so tones sound round instead of beepy. */
function audio() {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  if (!ctx) {
    ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = 0.9;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 5200;
    const delay = ctx.createDelay();
    delay.delayTime.value = 0.11;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.18;
    const wet = ctx.createGain();
    wet.gain.value = 0.22;
    master.connect(lp).connect(ctx.destination);
    lp.connect(delay).connect(feedback).connect(delay);
    delay.connect(wet).connect(ctx.destination);
    out = master;
  }
  if (ctx.state === "suspended") void ctx.resume();
  return { ctx, out: out! };
}

type Note = { f: number; at?: number; dur?: number; type?: OscillatorType; gain?: number; glide?: number };

function notes(list: Note[]) {
  const a = audio();
  if (!a) return;
  const t0 = a.ctx.currentTime + 0.005;
  for (const n of list) {
    const start = t0 + (n.at ?? 0);
    const dur = n.dur ?? 0.14;
    const peak = n.gain ?? 0.09;
    const o = a.ctx.createOscillator();
    const g = a.ctx.createGain();
    o.type = n.type ?? "sine";
    o.frequency.setValueAtTime(n.f, start);
    if (n.glide) o.frequency.exponentialRampToValueAtTime(n.glide, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(peak, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g).connect(a.out);
    o.start(start);
    o.stop(start + dur + 0.02);
  }
}

/** Bell-ish tone: a fundamental plus a quiet octave-and-a-fifth partial. */
const bell = (f: number, at = 0, dur = 0.35, gain = 0.08): Note[] => [
  { f, at, dur, gain, type: "sine" },
  { f: f * 3, at, dur: dur * 0.5, gain: gain * 0.18, type: "sine" },
];

// Pentatonic steps above C6: each answer in a streak rings one step higher.
const COMBO = [1047, 1175, 1319, 1568, 1760, 2093];

const SOUNDS: Record<Fx, (o: { combo?: number }) => Note[]> = {
  tap: () => [{ f: 1800, dur: 0.035, gain: 0.025, type: "triangle", glide: 1200 }],
  toggleOn: () => [{ f: 660, dur: 0.07, gain: 0.05, type: "triangle" }, { f: 990, at: 0.06, dur: 0.09, gain: 0.05, type: "triangle" }],
  toggleOff: () => [{ f: 880, dur: 0.07, gain: 0.04, type: "triangle" }, { f: 587, at: 0.06, dur: 0.09, gain: 0.04, type: "triangle" }],
  correct: ({ combo = 1 }) => {
    const top = COMBO[Math.min(COMBO.length - 1, Math.max(0, combo - 1))];
    return [...bell(top * 0.75, 0, 0.18, 0.07), ...bell(top, 0.07, 0.3, 0.08)];
  },
  wrong: () => [
    { f: 196, dur: 0.18, gain: 0.08, type: "triangle", glide: 147 },
    { f: 185, at: 0.12, dur: 0.22, gain: 0.06, type: "triangle", glide: 131 },
  ],
  finish: () => [523, 659, 784, 1047].flatMap((f, i) => bell(f, i * 0.09, 0.45, 0.07)),
  perfect: () => [...[523, 659, 784, 1047, 1319].flatMap((f, i) => bell(f, i * 0.08, 0.5, 0.07)), ...bell(1568, 0.5, 0.9, 0.06)],
  achievement: () => [...bell(1319, 0, 0.5, 0.07), ...bell(1760, 0.12, 0.5, 0.07), ...bell(2637, 0.24, 0.9, 0.05)],
  levelUp: () => [392, 523, 659, 784, 1047].flatMap((f, i) => [{ f, at: i * 0.07, dur: 0.22, gain: 0.05, type: "triangle" as const }, ...bell(f * 2, i * 0.07 + 0.02, 0.3, 0.03)]),
  streak: () => [{ f: 220, dur: 0.5, gain: 0.05, type: "sawtooth", glide: 880 }, ...bell(1175, 0.35, 0.6, 0.06)],
};

const HAPTICS: Partial<Record<Fx, number[]>> = {
  toggleOn: [8],
  toggleOff: [8],
  correct: [14],
  wrong: [40, 40, 40],
  finish: [20, 60, 40],
  perfect: [20, 50, 20, 50, 60],
  achievement: [15, 40, 15],
  levelUp: [30, 50, 30, 50, 90],
  streak: [60],
};

/** Plays a feedback sound and vibrates, unless the user turned feedback off. */
export function fx(name: Fx, opts: { combo?: number } = {}) {
  if (!enabled || typeof window === "undefined" || document.hidden) return;
  try {
    notes(SOUNDS[name](opts));
  } catch {
    // Audio can be blocked until the first user gesture; feedback is optional.
  }
  const h = HAPTICS[name];
  if (h && "vibrate" in navigator) navigator.vibrate(h);
}
