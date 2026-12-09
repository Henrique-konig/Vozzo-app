// Browser text-to-speech fallback, used only when there is no generated audio file.
// Without picking a voice, some phones read English with the Portuguese voice; choose one that matches the language.

function voiceFor(accent: string): SpeechSynthesisVoice | undefined {
  const all = speechSynthesis.getVoices();
  const norm = (l: string) => l.replace("_", "-").toLowerCase();
  const want = norm(accent);
  return all.find((v) => norm(v.lang) === want) ?? all.find((v) => norm(v.lang).startsWith(want.slice(0, 2)));
}

export function speak(text: string, accent: string, rate = 0.9) {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = accent;
  u.rate = rate;
  const v = voiceFor(accent);
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}
