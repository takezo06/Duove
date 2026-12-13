# Duove launch video

A 22-second, 60fps, 1080x1350 LinkedIn video for Duove, made with [Remotion](https://remotion.dev).
Everything in it is free to use commercially: the voice is [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M)
(Apache 2.0, runs on your machine) and the music is generated in code.

## Make it

Needs Node 20+, [uv](https://docs.astral.sh/uv/) and ffmpeg.

```sh
npm install
npm run voice -- "$(cat script.txt)"   # public/voiceover.mp3 + public/voiceover-timestamps.json
npm run music                          # public/music.mp3, as long as the voice + the outro
npm run typecheck
npm run render                         # out/linkedin-pitch.mp4
```

`npm run studio` opens a live preview.

## How it fits together

- `script.txt` is the voiceover, one beat per line (hook, letter demo, bento, call to action).
  Kokoro leaves a short breath between lines.
- `src/timing.ts` turns the word timestamps into frames (`Math.round(seconds * 60)`). Every scene change,
  click and word reveal is tied to the word it lands on, so a new voiceover re-times the video by itself.
  If you change the script, keep the words `timing.ts` looks for, or update it.
- `src/app/` holds exact copies of the app's own components (`Card.tsx`, the bouquet, craving
  categories), so the screens in the video match Duove. Re-copy them from `frontend/src` when the app changes.
- Sound effects are optional: put `whoosh.mp3` and `click.mp3` in `public/sfx/` and they play on the
  transitions and the click.
- `linkedin-caption.md` is the post text, with the studies the video cites.
