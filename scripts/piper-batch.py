"""Synthesizes many lines with one Piper voice loaded once (much faster than one process per line).

Usage: python3 scripts/piper-batch.py <model.onnx> <jobs.json> <out_dir>
jobs.json = {"<hash>": "<text>", ...}; writes <out_dir>/<hash>.mp3.
Clarity for learners: 22 kHz, ~10% slower, steadier prosody, 0.25 s of lead-in silence
(phones and Bluetooth often clip the first syllable), loudness normalized, 48 kbps mono.
"""
import json, os, subprocess, sys, tempfile, wave
from piper import PiperVoice, SynthesisConfig

model, jobs_path, out_dir = sys.argv[1:4]
voice = PiperVoice.load(model)
cfg = SynthesisConfig(length_scale=1.1, noise_scale=0.5, noise_w_scale=0.6)
jobs = json.load(open(jobs_path))
FILTER = "adelay=250:all=1,apad=pad_dur=0.2,highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=11"

with tempfile.TemporaryDirectory() as tmp:
    for n, (h, text) in enumerate(jobs.items(), 1):
        wav = os.path.join(tmp, "x.wav")
        with wave.open(wav, "wb") as w:
            voice.synthesize_wav(text, w, syn_config=cfg)
        subprocess.run(
            ["ffmpeg", "-loglevel", "error", "-y", "-i", wav, "-af", FILTER, "-ar", "22050", "-ac", "1", "-b:a", "48k", os.path.join(out_dir, f"{h}.mp3")],
            check=True,
        )
        if n % 200 == 0:
            print(f"  {os.path.basename(out_dir)}: {n}/{len(jobs)}", flush=True)
