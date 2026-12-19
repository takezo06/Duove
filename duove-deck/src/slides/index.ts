import type { Slide } from "../deck/types";
import { Brand, Hook, Intro, Why } from "./opening";
import { Bento, Dashboard, Envelope, Letter, Research } from "./product";
import { Close, Lesson1, Lesson2, Lesson3, Lesson4, Lesson5, Lesson6, Lesson7, Lesson8, Recap } from "./build";

// The talk, in order. `notes` is what to say: one entry per click where the slide has several.
// The deck runs about 8 to 10 minutes at an easy pace, about 5 if you keep the lessons to a line each.
export const SLIDES: Slide[] = [
  {
    id: "hook",
    title: "Five apps",
    steps: 2,
    enter: "morph",
    exitMs: 550,
    notes: [
      "Think about where your relationship actually lives. Your period tracker, your notes, your music, your messages, your reminders. Five apps, and the message count keeps climbing.",
      "And some of it lives in none of them: a letter sitting in a drawer, a question you meant to ask and never did.",
    ],
    Render: Hook,
  },
  {
    id: "intro",
    title: "Hi, I'm Jed",
    steps: 1,
    enter: "morph",
    notes: [
      "Hi, I'm Jed. I'm a computer science student at UP Mindanao and tech lead of the AWS Student Builder Group there. This is a project I built for one person, and it ended up teaching me more than any course has.",
    ],
    Render: Intro,
  },
  {
    id: "why",
    title: "Why it exists",
    steps: 2,
    enter: "morph",
    notes: [
      "Here's how it started. I was broke, and my girlfriend deserved a gift. I couldn't afford something expensive.",
      "But I could build. So I built her one.",
    ],
    Render: Why,
  },
  {
    id: "brand",
    title: "Duove",
    steps: 1,
    enter: "morph",
    notes: ["It's called Duove: duo plus love, said DOO-wuv. A shared journal for two people."],
    Render: Brand,
  },
  {
    id: "dashboard",
    title: "The dashboard",
    steps: 2,
    enter: "whip",
    notes: [
      "Duove brings those scattered pieces together. Everything the two of you share lives on one dashboard: letters, a daily question, the cycle and cravings.",
      "Let me show you my favorite part: love letters.",
    ],
    Render: Dashboard,
  },
  {
    id: "letter",
    title: "A love letter",
    steps: 4,
    enter: "morph",
    exitMs: 250,
    notes: [
      "You write a love letter. A real one, with a heading and your own words.",
      "You attach your song, the one that's yours as a couple.",
      "You tuck in a photo.",
      "And you seal it with flowers. You pick every stem and the bouquet arranges itself around the photo.",
    ],
    Render: Letter,
  },
  {
    id: "envelope",
    title: "Arrives like mail",
    steps: 1,
    enter: "morph",
    notes: [
      "And it arrives like real mail: a sealed envelope with a wax seal, waiting until they're ready to open it. Expressing gratitude like this is one of the habits research links to stronger relationships.",
    ],
    Render: Envelope,
  },
  {
    id: "bento",
    title: "Daily rituals",
    steps: 4,
    enter: "whip",
    exitMs: 300,
    notes: [
      "Every day there's one question for the two of you to answer.",
      "Neither of you sees the other's answer until you've both replied. Then they turn over together. Opening up like this builds closeness.",
      "You can understand each other's cycle. Sharing is a choice, and when it's on, your partner knows what day it is without having to ask.",
      "And you share what you're craving, from takeout to a long hug after work. Your partner can pick one up and mark it done.",
    ],
    Render: Bento,
  },
  {
    id: "research",
    title: "Research",
    steps: 1,
    enter: "morph",
    notes: [
      "None of these features are random. A meta-analysis of 35 studies links small, everyday rituals like these to stronger couples. That shaped what I built.",
    ],
    Render: Research,
  },
  {
    id: "lesson-1",
    title: "Lesson 1: the user first",
    steps: 1,
    enter: "whip",
    notes: [
      "So, what did building it teach me? Eight things. First: start with the user, then the stack. Every feature maps to a habit from relationship research. When I had to choose what to build next, the evidence decided.",
    ],
    Render: Lesson1,
  },
  {
    id: "lesson-2",
    title: "Lesson 2: simple architecture",
    steps: 1,
    enter: "morph",
    notes: [
      "Second: keep the architecture simple. A React and TypeScript frontend, Supabase for Postgres, sign-in and realtime, and ten small edge functions as the only backend. Every input gets validated at that boundary before it touches the database.",
    ],
    Render: Lesson2,
  },
  {
    id: "lesson-3",
    title: "Lesson 3: versioned database",
    steps: 1,
    enter: "morph",
    notes: [
      "Third: version your database. Every schema change is a dated migration file, and they're all mirrored in one schema file. Any environment can be rebuilt from source.",
    ],
    Render: Lesson3,
  },
  {
    id: "lesson-4",
    title: "Lesson 4: design system",
    steps: 1,
    enter: "morph",
    notes: [
      "Fourth: build a design system before building more screens. One document for color, type, spacing and states, and a set of shared components. Everything you saw in this talk is made from those real components.",
    ],
    Render: Lesson4,
  },
  {
    id: "lesson-5",
    title: "Lesson 5: accessibility",
    steps: 1,
    enter: "morph",
    notes: [
      "Fifth: accessibility is a requirement, not a feature. Visible focus when you use a keyboard, a label on every icon button, reduced-motion support, and never using color as the only signal.",
    ],
    Render: Lesson5,
  },
  {
    id: "lesson-6",
    title: "Lesson 6: privacy",
    steps: 2,
    enter: "morph",
    notes: [
      "Sixth: privacy by design. Cycle tracking is about as sensitive as data gets. By default only you can see it.",
      "Sharing is something you turn on yourself. Add consent for anything stored on the device, and policies that say plainly what's collected and why.",
    ],
    Render: Lesson6,
  },
  {
    id: "lesson-7",
    title: "Lesson 7: realistic scenarios",
    steps: 1,
    enter: "morph",
    notes: [
      "Seventh: test against realistic scenarios. I built a mocked preview of the real app, so I could see every screen as a brand-new user, a returning one, or someone whose partner hasn't joined yet, without touching real data.",
    ],
    Render: Lesson7,
  },
  {
    id: "lesson-8",
    title: "Lesson 8: the launch",
    steps: 1,
    enter: "morph",
    notes: [
      "And eighth: treat the launch as part of the product. The launch video is code too: Remotion for the video, an open-source voice model running on my laptop, and music generated in code. Every cut lands on a word the voice says. It cost nothing.",
    ],
    Render: Lesson8,
  },
  {
    id: "recap",
    title: "Constraints drive creativity",
    steps: 1,
    enter: "morph",
    notes: [
      "If I had to put all eight into one line: constraints drive creativity. Having no budget pushed me to build, and building pushed me to learn.",
    ],
    Render: Recap,
  },
  {
    id: "close",
    title: "Start yours today",
    steps: 1,
    enter: "morph",
    notes: [
      "That's Duove, a shared journal for two. Scan the code to try it, and find me on LinkedIn or GitHub if you want to talk about any of it. Thank you!",
    ],
    Render: Close,
  },
];
