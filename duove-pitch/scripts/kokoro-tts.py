# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = ["kokoro>=0.9.4", "soundfile", "numpy", "pip"]
# ///
"""Speak a script with Kokoro (Apache 2.0, runs locally) and save word timings.

One line of the script is one beat; Kokoro speaks each line on its own and a short
breath goes between them.

Usage: uv run scripts/kokoro-tts.py "<script>" <out.wav> <out.json> [voice] [speed]

Words can carry their own pronunciation in Kokoro's link syntax, [Duove](/dˈuOv/):
the link text is what the timings (and so the captions) show, the phonemes are what is said.
"""
import json
import sys

import numpy as np
import soundfile as sf
from kokoro import KPipeline

SAMPLE_RATE = 24000
GAP = 0.35

text, wav_path, json_path = sys.argv[1], sys.argv[2], sys.argv[3]
voice = sys.argv[4] if len(sys.argv) > 4 else "af_heart"
speed = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0

pipeline = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M")

chunks, words, offset = [], [], 0.0
for result in pipeline(text, voice=voice, speed=speed, split_pattern=r"\n+"):
    audio = result.audio.cpu().numpy() if hasattr(result.audio, "cpu") else np.asarray(result.audio)
    for t in result.tokens or []:
        # punctuation comes as its own token; only real words get a timing
        if t.start_ts is None or t.end_ts is None or not any(c.isalnum() for c in t.text):
            continue
        words.append({"word": t.text, "start": round(offset + t.start_ts, 3), "end": round(offset + t.end_ts, 3)})
    chunks.append(audio)
    offset += len(audio) / SAMPLE_RATE
    # a short breath between beats (one beat per line) gives each scene change room to land
    chunks.append(np.zeros(int(GAP * SAMPLE_RATE), dtype=audio.dtype))
    offset += GAP

full = np.concatenate(chunks[:-1])  # no breath after the last line
sf.write(wav_path, full, SAMPLE_RATE)
with open(json_path, "w") as f:
    json.dump({"duration": round(len(full) / SAMPLE_RATE, 3), "words": words}, f, indent=2)
print(f"{len(words)} words, {len(full) / SAMPLE_RATE:.2f}s")
