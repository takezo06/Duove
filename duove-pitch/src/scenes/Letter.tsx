import type { ReactNode } from "react";
import { AbsoluteFill, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Activity, ArrowRight, Check, Flower2, ImageIcon, Mails, MessageCircleQuestion, Music, Pizza, Play } from "lucide-react";
import { Avatar, Badge, CardHeader, Seal, iconClass, inset, primaryButton, surface } from "../app/components/Card";
import { Bouquet } from "../app/components/flowers/Bouquet";
import { FlowerIcon } from "../app/components/flowers/FlowerArt";
import { Polaroid } from "../app/components/flowers/Polaroid";
import { countLabel, counts, type Bouquet as BouquetValue, type FlowerId } from "../app/lib/bouquet";
import { categoryFor } from "../app/lib/cravingCategories";
import { AppScale, Cursor, Perspective, Source } from "../components/Stage";
import { SNAP, clamp01, ease, useCues } from "../timing";

// The dashboard and the letter are drawn at the app's own size and scaled up by this much
const SCALE = 1.6;
const DASH_TOP = 110;
// The Love letters tile's middle on screen (bottom-left tile of the 2 x 2 grid), where the cursor clicks
// and the camera zooms. App pixels: greeting 112 + gap 16 + tile 208 + gap 16 + half a tile 104 = 456 down,
// half a 292-wide column = 146 across.
const TARGET = { x: (1080 - 600 * SCALE) / 2 + 146 * SCALE, y: DASH_TOP + 456 * SCALE };

const STEMS: FlowerId[] = ["garden-rose", "peony", "garden-rose", "ranunculus", "sweet-pea", "garden-rose", "babys-breath"];
const BOUQUET: BouquetValue = { v: 1, stems: STEMS, wrap: "wine", seed: 20261213 };

// App-pixel heights of the letter's parts, for growing it and keeping it in frame
const LETTER_H = 268;
const SONG_H = 112;
const FLOWERS_H = 340;

const HEADING = "For the quiet mornings";
const MESSAGE = "Thank you for the tea you leave by my laptop every morning. I notice, every single time.";

// A dashboard tile as BentoGrid draws it (a card with header, body and an action row), fixed height
function Tile({ icon, title, badge, action, children }: { icon: ReactNode; title: string; badge?: ReactNode; action: string; children: ReactNode }) {
  return (
    <div className={`${surface} p-6 flex flex-col h-[208px]`}>
      <CardHeader icon={icon} title={title} badge={badge} />
      <div className="flex-1 mt-4">{children}</div>
      <span className="mt-5 pt-4 border-t border-neutral-800 flex items-center justify-between text-sm font-medium text-neutral-400">
        {action}
        <ArrowRight className="w-4 h-4" aria-hidden />
      </span>
    </div>
  );
}

function Dashboard({ tileIn, hot }: { tileIn: (i: number) => number; hot: number }) {
  const tile = (i: number, node: ReactNode) => {
    const s = tileIn(i);
    return (
      <div className={i === 0 ? "col-span-2" : undefined} style={{ opacity: Math.min(1, s * 1.4), transform: `translateY(${(1 - s) * 40}px) scale(${0.94 + s * 0.06})` }}>{node}</div>
    );
  };
  return (
    <div className="grid grid-cols-2 gap-4">
      {tile(
        0,
        <section className={`${surface} p-6 h-[112px] flex items-center gap-5`}>
          <div className="flex -space-x-4" style={{ transform: "scale(0.85)", transformOrigin: "left center" }}>
            <Avatar src={null} name="Maya" />
            <Avatar src={null} name="Leo" />
          </div>
          <div className="min-w-0 flex-1 -ml-4">
            <h1 className="text-2xl font-bold text-white">Good evening, Maya</h1>
            <p className="text-neutral-400 text-sm mt-1">
              Sunday, 13 December · <span className="text-white font-medium tabular-nums">312 days</span> with{" "}
              <span className="text-rose-400 font-semibold">Leo</span>
            </p>
          </div>
        </section>,
      )}
      {tile(
        1,
        <Tile icon={<MessageCircleQuestion className={iconClass} />} title="Daily question" badge={<Badge tone="rose">Your turn</Badge>} action="Answer now">
          <p className="text-lg font-semibold text-white leading-snug line-clamp-2">What made you smile today?</p>
        </Tile>,
      )}
      {tile(
        2,
        <Tile icon={<Activity className={iconClass} />} title="Cycle" badge={<Badge tone="neutral">Day 23</Badge>} action="Open tracker">
          <p className="flex items-center gap-2 text-lg font-semibold text-white leading-snug">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-300" />
            Luteal phase
          </p>
          <p className="text-sm text-neutral-400 mt-1">Period in 5 days</p>
        </Tile>,
      )}
      {tile(
        3,
        <div className={`rounded-2xl ${hot > 0 ? "ring-2 ring-rose-400/50 ring-offset-2 ring-offset-neutral-950" : ""}`}>
          <Tile icon={<Mails className={iconClass} />} title="Love letters" action="Write a letter">
            <p className="text-lg font-semibold text-white leading-snug line-clamp-2">“You make Mondays easy”</p>
            <p className="text-sm text-neutral-400 mt-1">
              from <span className="text-rose-400 font-semibold">Leo</span>
            </p>
          </Tile>
        </div>,
      )}
      {tile(
        4,
        <Tile icon={<Pizza className={iconClass} />} title="Cravings" badge={<Badge tone="rose">2 open</Badge>} action="See all cravings">
          <ul className="space-y-2">
            {[
              { cat: "Food", text: "Mango sticky rice" },
              { cat: "Activity", text: "Movie night, your pick" },
            ].map((c) => {
              const cat = categoryFor(c.cat);
              return (
                <li key={c.text} className="flex items-start gap-2.5 text-neutral-200 leading-snug">
                  <cat.icon className={`w-4 h-4 mt-0.5 shrink-0 ${cat.iconColor}`} />
                  <span className="line-clamp-1">{c.text}</span>
                </li>
              );
            })}
          </ul>
        </Tile>,
      )}
    </div>
  );
}

// The postage stamp in a letter's corner (LetterReader's Stamp): yours, so neutral
function Stamp() {
  return (
    <div className="w-14 h-16 shrink-0 -rotate-3 rounded-lg flex flex-col items-center justify-center outline-2 outline-dashed [outline-offset:-5px] bg-neutral-800 text-neutral-200 outline-neutral-600">
      <span className="text-xl font-bold leading-none">M</span>
      <span className="mt-1 text-xs font-medium tabular-nums">13 Dec</span>
    </div>
  );
}

const typed = (text: string, p: number) => text.slice(0, Math.round(text.length * clamp01(p)));

function LetterView({ typeHead, typeBody, song, songPlay, photo, stems, flowersIn, send }: { typeHead: number; typeBody: number; song: number; songPlay: number; photo: number; stems: number; flowersIn: number; send: number }) {
  const shown: BouquetValue = { ...BOUQUET, stems: STEMS.slice(0, stems) };
  const reveal = (s: number) => ({ opacity: Math.min(1, s * 1.4), transform: `translateY(${(1 - s) * 36}px)` });
  // a section takes no room until it arrives, then opens to its height, so the letter grows as it is written
  const grow = (s: number, h: number) =>
    s > 0.995 ? {} : { height: Math.max(0, s) * h, marginTop: Math.min(1, s) * 20, paddingTop: Math.min(1, s) * 20, overflow: "hidden" as const };
  const caret = <span className="inline-block w-0.5 h-5 bg-rose-400 align-middle ml-0.5" />;
  return (
    <article className={`${surface} p-6`}>
      <div className="flex items-start gap-4">
        <Stamp />
        <div className="min-w-0">
          <p className="text-sm text-neutral-400">
            You to <span className="text-rose-400 font-semibold">Leo</span> · 13 December 2026
          </p>
          <h2 className="mt-1 text-xl font-bold text-white leading-snug min-h-7">
            {typed(HEADING, typeHead)}
            {typeHead > 0 && typeHead < 1 && caret}
          </h2>
        </div>
      </div>

      <div className="mt-5 text-neutral-200 leading-relaxed min-h-[124px]">
        <p className="text-rose-400 font-semibold">Leo,</p>
        <p className="mt-2">
          {typed(MESSAGE, typeBody)}
          {typeBody > 0 && typeBody < 1 && caret}
        </p>
        <div className="mt-3 flex flex-col items-end" style={{ opacity: typeBody >= 1 ? 1 : 0 }}>
          <span className="w-10 h-px bg-rose-400/60" />
          <p className="mt-1 font-semibold text-white">Maya</p>
        </div>
      </div>

      <div className="mt-5 pt-5 border-t border-neutral-800" style={{ ...reveal(song), ...grow(song, SONG_H) }}>
        <CardHeader icon={<Music className={iconClass} />} title="The song you added" />
        <div className={`${inset} mt-3 flex items-center gap-4`}>
          <span className="w-10 h-10 shrink-0 rounded-full bg-rose-500 flex items-center justify-center">
            <Play className="w-4 h-4 text-white fill-white ml-0.5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-white font-medium">Kitchen Song</p>
            <p className="text-sm text-neutral-400">From Spotify</p>
            <div className="mt-2 h-1 rounded-full bg-neutral-700 overflow-hidden">
              <div className="h-full bg-rose-400 rounded-full" style={{ width: `${8 + songPlay * 30}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 pt-5 border-t border-neutral-800" style={{ ...reveal(flowersIn), ...grow(flowersIn, FLOWERS_H) }}>
        <CardHeader icon={<Flower2 className={iconClass} />} title="The flowers and photo you sent" />
        <div className="mt-2 grid grid-cols-2 gap-6 items-center">
          <Bouquet
            bouquet={shown}
            to="Leo"
            from="Maya"
            className="w-full aspect-square"
            tucked={
              <div style={{ opacity: Math.min(1, photo * 1.5), transform: `translateY(${(1 - photo) * -90}px)` }}>
                <Polaroid src={staticFile("letter-photo.svg")} alt="" compact />
              </div>
            }
          />
          <div>
            <ul className="space-y-3">
              {counts(shown.stems).map(({ id, n }) => (
                <li key={id} className="flex items-center gap-3">
                  <FlowerIcon id={id} className="w-8 h-8 shrink-0" />
                  <p className="min-w-0 text-white font-medium">{countLabel(id, n)}</p>
                </li>
              ))}
            </ul>
            <div className="mt-5" style={{ opacity: Math.min(1, send * 1.4), transform: `scale(${0.9 + send * 0.1})`, transformOrigin: "left center" }}>
              <span className={primaryButton}>
                <Check className="w-4 h-4" />
                Sealed and sent
              </span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

// The letter as Leo finds it (EnvelopeCard, closed): a wine envelope because it's from his partner,
// Maya's rose wax seal, the heading and what's inside. The seal stamps down on "mail".
function Envelope({ stamp }: { stamp: number }) {
  return (
    <div>
      <p className="mb-3 flex items-center gap-2 text-sm text-neutral-400">
        <Mails className={iconClass} />
        Leo's letters
      </p>
      <div className="relative w-full aspect-[3/2] rounded-xl">
        <span className="absolute inset-0 z-10 rounded-xl border bg-rose-950 border-rose-900" />
        <span className="absolute inset-x-px top-px h-[42%] z-20">
          <span className="absolute inset-0 rounded-t-xl overflow-hidden">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
              <polygon points="0,0 100,0 50,100" className="fill-rose-900" />
              <polyline points="0,0 50,100 100,0" fill="none" vectorEffect="non-scaling-stroke" className="stroke-rose-800" />
            </svg>
          </span>
        </span>
        <span
          className="absolute left-1/2 top-[42%] z-30"
          style={{ transform: `translate(-50%, -50%) scale(${(2.6 - stamp * 1.1) * (stamp > 0 ? 1 : 0)})`, opacity: Math.min(1, stamp * 2) }}
        >
          <Seal name="Maya" partner className="ring-4 ring-rose-950" />
        </span>
        <span className="absolute inset-x-0 bottom-0 z-20 p-4">
          <span className="block font-semibold text-white leading-snug">For the quiet mornings</span>
          <span className="mt-1 flex items-center gap-x-2 text-xs text-rose-200/80">
            <span>
              From <span className="text-rose-400 font-medium">Maya</span>
            </span>
            <span>·</span>
            <span>13 Dec</span>
            <span>·</span>
            <Music className="w-3.5 h-3.5" />
            <span>·</span>
            <Flower2 className="w-3.5 h-3.5" />
            <span>·</span>
            <ImageIcon className="w-3.5 h-3.5" />
            <span className="ml-auto" style={{ opacity: Math.min(1, stamp * 1.5) }}>
              <Badge tone="rose">New</Badge>
            </span>
          </span>
        </span>
      </div>
    </div>
  );
}

// Beat 2: "Duove brings it together. Write a love letter, attach your song, tuck in a photo, and seal it
// with flowers. It arrives like real mail."
// The dashboard drops into 3D place on "Duove", the cursor clicks Love letters on "Write", the camera
// zooms through the tile into a letter that types itself, then the song, the photo and the bouquet arrive
// on their words. On "arrives" the letter falls away and lands as Leo sees it: a sealed envelope.
// On the whip it pans out to the left with motion blur.
export function LetterScene({ whip }: { whip: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = useCues();
  if (frame < c.duove.start - 8 || whip >= 1) return null;

  const enter = spring({ frame: frame - (c.duove.start - 6), fps, config: SNAP });
  const tileIn = (i: number) => spring({ frame: frame - (c.duove.start - 4 + i * 4), fps, config: SNAP });

  // the cursor comes in on "together" and lands on the tile just before the click
  const move = ease(frame, c.together.start, c.click - 4);
  const from = { x: 980, y: 1200 };
  const cx = interpolate(move, [0, 1], [from.x, TARGET.x + 20]);
  const cy = interpolate(move, [0, 1], [from.y, TARGET.y + 10]) - Math.sin(move * Math.PI) * 120;
  const press = interpolate(frame, [c.click - 3, c.click, c.click + 6], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const ring = clamp01((frame - c.click) / 20);
  const cursorGone = clamp01((frame - c.click - 6) / 10);

  // zoom through the tile: no bounce on the camera
  const zoom = spring({ frame: frame - c.click, fps, config: { damping: 22, stiffness: 140, mass: 0.9 } });

  // the letter writes itself between "Write" and "attach"
  const typeStart = c.click + 10;
  const typeHead = clamp01((frame - typeStart) / 12);
  const typeBody = clamp01((frame - typeStart - 12) / Math.max(20, c.attach.start - typeStart - 14));
  const song = spring({ frame: frame - (c.attach.start - 3), fps, config: SNAP });
  const songPlay = clamp01((frame - c.song.start) / 120);
  // the wrap opens with the photo tucked in, then the flowers go in on "seal it with flowers"
  const flowersIn = spring({ frame: frame - (c.photo.start - 3), fps, config: SNAP });
  const photo = spring({ frame: frame - (c.photo.start + 6), fps, config: SNAP });
  const stemSpan = Math.max(STEMS.length * 3, c.flowers.end - c.seal.start);
  const stems = Math.max(0, Math.min(STEMS.length, Math.floor(((frame - c.seal.start + 2) / stemSpan) * STEMS.length) + 1));
  const send = spring({ frame: frame - (c.flowers.end - 4), fps, config: SNAP });

  // the camera keeps the growing letter in frame: high in the frame while it is short, pulled back a
  // little once the flowers arrive, never into the captions below 1060px
  const LETTER_SCALE = 1.5;
  const camS = 1 - clamp01(flowersIn) * 0.08;
  const h = (LETTER_H + 40 * Math.max(0, song) + SONG_H * Math.max(0, song) + 40 * Math.max(0, flowersIn) + FLOWERS_H * Math.max(0, flowersIn)) * LETTER_SCALE * camS;
  const letterTop = Math.max(1060 - h, Math.min(560 - h / 2, 190));

  // "It arrives like real mail": the letter falls back, the envelope drops in, the seal stamps on "mail"
  const away = spring({ frame: frame - (c.arrives.start - 6), fps, config: { damping: 20, stiffness: 150 } });
  const drop = spring({ frame: frame - (c.arrives.start - 2), fps, config: SNAP });
  const stamp = spring({ frame: frame - (c.mail.start - 4), fps, config: { damping: 12, stiffness: 260, mass: 0.7 } });

  // whip-pan out to the left, blurred along the move
  const whipX = -whip * 1400;

  return (
    <AbsoluteFill style={{ transform: `translateX(${whipX}px)`, filter: whip > 0 ? "url(#whip-blur)" : undefined }}>
      <Perspective>
        {zoom < 0.99 && (
          <AbsoluteFill
            style={{
              transformOrigin: `${TARGET.x}px ${TARGET.y}px`,
              transform: `scale(${1 + zoom * 2.4})`,
              opacity: 1 - zoom,
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                transformOrigin: "50% 60%",
                transform: `translate3d(0, ${(1 - enter) * 160}px, ${(1 - enter) * -900}px) rotateX(${(1 - enter) * 32}deg)`,
                opacity: Math.min(1, enter * 1.5),
              }}
            >
              <AppScale top={DASH_TOP} scale={SCALE}>
                <Dashboard tileIn={tileIn} hot={press > 0 || frame > c.click ? 1 : 0} />
              </AppScale>
            </div>
          </AbsoluteFill>
        )}

        {frame >= c.click && away < 0.99 && (
          <AbsoluteFill
            style={{
              transformOrigin: `${TARGET.x}px ${TARGET.y}px`,
              transform: `scale(${0.3 + zoom * 0.7}) translate3d(0, ${away * 260}px, ${-away * 900}px) rotateX(${away * 28}deg)`,
              opacity: Math.min(1, zoom * 1.6) * (1 - away),
              maskImage: "linear-gradient(to bottom, black 0, black 1040px, transparent 1110px)",
              WebkitMaskImage: "linear-gradient(to bottom, black 0, black 1040px, transparent 1110px)",
            }}
          >
            <div style={{ position: "absolute", inset: 0, transformOrigin: `50% ${letterTop}px`, transform: `scale(${camS})` }}>
              <AppScale top={letterTop} scale={LETTER_SCALE}>
                <LetterView typeHead={typeHead} typeBody={typeBody} song={song} songPlay={songPlay} photo={photo} stems={stems} flowersIn={flowersIn} send={send} />
              </AppScale>
            </div>
          </AbsoluteFill>
        )}

        {frame >= c.arrives.start - 2 && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              transform: `translateY(${(1 - drop) * -900}px) rotate(${(1 - drop) * -10}deg)`,
              opacity: Math.min(1, drop * 2),
            }}
          >
            <AppScale top={300} width={440} scale={1.7}>
              <Envelope stamp={stamp} />
            </AppScale>
          </div>
        )}
      </Perspective>

      {frame >= c.together.start && cursorGone < 1 && (
        <div style={{ opacity: 1 - cursorGone }}>
          <Cursor x={cx} y={cy} press={press} ring={ring} />
        </div>
      )}

      <Source claim="Gratitude" cite="Algoe, Gable & Maisel, 2010" show={spring({ frame: frame - (c.letter.start), fps, config: SNAP })} top={1092} />
    </AbsoluteFill>
  );
}

