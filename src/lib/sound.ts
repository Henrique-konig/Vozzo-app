// Tiny synthesized feedback sounds (Web Audio) — no audio files, no network.
let ctx: AudioContext | null = null;

function tone(freqs: number[], duration = 0.12, type: OscillatorType = "sine", gain = 0.08) {
  if (typeof window === "undefined") return;
  ctx ??= new AudioContext();
  const t0 = ctx.currentTime;
  freqs.forEach((f, i) => {
    const o = ctx!.createOscillator();
    const g = ctx!.createGain();
    o.type = type;
    o.frequency.value = f;
    const start = t0 + i * duration * 0.8;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(gain, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    o.connect(g).connect(ctx!.destination);
    o.start(start);
    o.stop(start + duration);
  });
}

export const sounds = {
  correct: () => tone([660, 990], 0.14, "triangle"),
  wrong: () => tone([220, 180], 0.16, "sawtooth", 0.04),
  finish: () => tone([523, 659, 784, 1047], 0.16, "triangle"),
};
