// scripts/generate-voice.mjs
// Free, local voiceover: Kokoro (Apache 2.0) speaks the script, then ffmpeg makes the mp3.
// Writes public/voiceover.mp3 and public/voiceover-timestamps.json ({ duration, words: [{ word, start, end }] }).
// One line of the script is one beat. Usage: node scripts/generate-voice.mjs "Line one.\nLine two."
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const VOICE = "af_heart"; // warm, natural; Kokoro's best-rated voice
const SPEED = "1.05";

// How words the model can't guess are said: shown as written in the captions, spoken as these phonemes
const PRONOUNCE = { Duove: "dˈuwʌv" }; // "DOO-wuv": duo + love

const scriptText = process.argv[2]?.replace(/\\n/g, "\n");
if (!scriptText) {
  console.error('Usage: node scripts/generate-voice.mjs "Your voiceover text"');
  process.exit(1);
}

const spoken = Object.entries(PRONOUNCE).reduce(
  (t, [word, ph]) => t.replace(new RegExp(`\\b${word}\\b`, "g"), `[${word}](/${ph}/)`),
  scriptText,
);

fs.mkdirSync("public", { recursive: true });
fs.mkdirSync("out", { recursive: true });
const wav = "out/voiceover.wav";
const json = "public/voiceover-timestamps.json";

execFileSync("uv", ["run", "scripts/kokoro-tts.py", spoken, wav, json, VOICE, SPEED], { stdio: "inherit" });
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", wav, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", "-b:a", "192k", "public/voiceover.mp3"]);

const { duration, words } = JSON.parse(fs.readFileSync(json, "utf8"));
console.log(`Saved public/voiceover.mp3 (${duration}s, ${words.length} words) + timestamps.`);
