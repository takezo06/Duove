# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "soundfile"]
# ///
"""An original music bed, written in code so it is free of anyone's copyright.

Soft chords, a slow plucked arpeggio and a quiet heartbeat at 84 BPM. It is long enough
for the voiceover plus the outro hold, and rings out on its last chord.

Usage: uv run scripts/make-music.py [seconds]   (default: the voiceover length + 2s)
Writes public/music.mp3.
"""
import json
import subprocess
import sys

import numpy as np
import soundfile as sf

SR = 48000
BPM = 84
BEAT = 60 / BPM
BAR = 4 * BEAT

if len(sys.argv) > 1:
    seconds = float(sys.argv[1])
else:
    seconds = json.load(open("public/voiceover-timestamps.json"))["duration"] + 2.0
n = int((seconds + 2.5) * SR)  # room for the last chord to ring out
L = np.zeros(n)
R = np.zeros(n)


def hz(midi: float) -> float:
    return 440.0 * 2 ** ((midi - 69) / 12)


def add(buf, start_s, sig):
    i = int(start_s * SR)
    if i >= len(buf):
        return
    sig = sig[: len(buf) - i]
    buf[i : i + len(sig)] += sig


# Fmaj9, Am7, Dm9, Bbmaj9: warm, a little hopeful
CHORDS = [
    [53, 60, 64, 67, 69],
    [57, 60, 64, 67, 71],
    [50, 57, 60, 64, 65],
    [46, 57, 60, 62, 65],
]


def pad(notes, dur):
    t = np.arange(int((dur + 1.2) * SR)) / SR
    env = np.minimum(t / 0.7, 1.0) * np.where(t < dur, 1.0, np.exp(-(t - dur) / 0.45))
    sig = np.zeros_like(t)
    for m in notes:
        for cents in (-4, 4):
            f = hz(m) * 2 ** (cents / 1200)
            sig += np.sin(2 * np.pi * f * t) + 0.18 * np.sin(4 * np.pi * f * t)
    return 0.035 * env * sig


def pluck(m, dur=0.9):
    t = np.arange(int(dur * SR)) / SR
    f = hz(m)
    env = np.exp(-t / 0.28) * np.minimum(t / 0.004, 1.0)
    return 0.11 * env * (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.08 * np.sin(6 * np.pi * f * t))


def thump(amp):
    t = np.arange(int(0.35 * SR)) / SR
    f = 52 + 38 * np.exp(-t / 0.03)  # the pitch drops like a heartbeat
    phase = 2 * np.pi * np.cumsum(f) / SR
    return amp * np.sin(phase) * np.exp(-t / 0.09)


bars = int(np.ceil(seconds / BAR))
for b in range(bars):
    start = b * BAR
    chord = CHORDS[b % len(CHORDS)]
    p = pad(chord, BAR)
    add(L, start, p)
    add(R, start, p)
    # the arpeggio comes in after the first bar (once the hook has landed)
    if b >= 1:
        up = [m + 12 for m in chord[1:]] + [chord[2] + 24]
        for k in range(8):
            note = up[[0, 1, 2, 3, 4, 3, 2, 1][k]]
            sig = pluck(note) * (0.8 if k % 2 else 1.0)
            pan = 0.35 if k % 2 else -0.35
            add(L, start + k * BEAT / 2, sig * (1 - pan) / 1.35)
            add(R, start + k * BEAT / 2, sig * (1 + pan) / 1.35)
    # a quiet lub-dub on each bar from the second one
    if b >= 1:
        for beat in (0, 2):
            for off, amp in ((0, 0.5), (0.2, 0.3)):
                s = thump(amp)
                add(L, start + beat * BEAT + off, s)
                add(R, start + beat * BEAT + off, s)

# the last chord rings out
end = bars * BAR
if end < n / SR:
    p = pad(CHORDS[bars % len(CHORDS)], 0.4)
    add(L, end, p)
    add(R, end, p)

# a small room: a few early echoes, wider on the right
for buf, delays in ((L, (0.031, 0.067, 0.113)), (R, (0.043, 0.079, 0.131))):
    dry = buf.copy()
    for k, d in enumerate(delays):
        i = int(d * SR)
        buf[i:] += dry[:-i] * (0.28 / (k + 1))

# one-pole low-pass: keep it soft and behind the voice
for buf in (L, R):
    a = np.exp(-2 * np.pi * 5200 / SR)
    y = 0.0
    out = np.empty_like(buf)
    for i, x in enumerate(buf):
        y = (1 - a) * x + a * y
        out[i] = y
    buf[:] = out

mix = np.stack([L, R], axis=1)
mix /= np.max(np.abs(mix)) / 0.89  # about -1 dBFS
sf.write("out/music.wav", mix, SR)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "out/music.wav", "-b:a", "192k", "public/music.mp3"], check=True)
print(f"Saved public/music.mp3 ({n / SR:.1f}s)")
