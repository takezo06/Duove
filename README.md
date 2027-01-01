<p align="center">
  <img src="https://raw.githubusercontent.com/takezo06/duove/main/frontend/public/tab-icon.svg" alt="Duove logo" width="80" height="80" />
</p>

<h1 align="center">Duove</h1>

<p align="center">
  <em>A shared journal for two.</em><br/>
  Love letters, a daily question, cravings, cycle tracking and contraception, in one private space for a couple.
</p>

<p align="center">
  <a href="https://duove.vercel.app">duove.vercel.app</a>
</p>

---

## Features

### Love letters
- Write a letter to your partner. It arrives sealed, and only the person it was written to can open it.
- Add a bouquet of up to 12 stems in a wrap you pick. Each flower carries a meaning, and you both see the same arrangement.
- Tuck a photo into the flowers. Photos shrink to a square on your device and live in a private bucket behind short-lived signed links.
- Room for about 20,000 words (120,000 characters), and an unfinished letter is still there if you close the window.
- Attach a Spotify song that plays inside the letter (only after you allow Spotify in the cookie settings).
- The letters page is a desk: the latest letter is open, recent letters sit beside it, and every letter is kept in an envelope box that loads as you scroll.
- Every letter from your partner opens from its envelope. One you've already read stays shut for a moment, then opens by itself (tap it to skip the wait).
- Letters you've loaded can be read offline (the newest ones, if they'd overfill the browser's storage).

### Daily question
- One question a day for both of you, drawn from 210+ questions across relationship categories. You can bias it toward a category you like, or skip a question nobody has answered yet.
- Each new question is dealt like a card: the pile squares up and the question is cut out and dropped on top.
- Answers stay face down until you've both answered, then they're revealed together. The backend enforces this, so a partner's answer can't be read early.
- A history page with everything you've answered together.

### Cravings
- Share what you need: food, an activity, or emotional support.
- Your partner can mark a craving fulfilled. The board updates live.

### Cycle tracker and contraception
- Log periods, symptoms and moods. Predictions show the next period as a window of likely days, based on how much your recent cycles vary.
- An optional usual cycle and period length, and positive ovulation tests, sharpen predictions while there's little history.
- Whoever has periods can share their cycle with their partner, or keep it private. Someone without periods can say so and never see cycle features.
- A contraception page for the method in use: pills by type and pack, patch, ring, shot, implant, IUDs, barrier methods and fertility awareness, with today's job and the next date. Methods you log by day get a month calendar: tap a day to see or fix it, go back to your first log, or look 3 months ahead. It's general information, not medical advice.

### Push notifications
- Get a notification when your partner writes a letter, adds or fulfils a craving, answers today's question, reveals both answers, or accepts your invite.
- Notifications only say who did what ("Mika sent you a letter"), never what was written. Tapping one opens the right page.
- A Notifications tile in Profile turns them on for this device and has a switch per event. The switches are saved on the server, so they follow you across devices.
- Permission is only asked after a tap. On iPhone, Duove explains how to add it to the Home Screen first, since iOS only allows web push there.
- Signing out removes that device's subscription.

### The rest
- **Dashboard:** a bento grid with your year together, today's question, cravings, the cycle phase and your newest letter. Each card fills in as its data arrives.
- **Celebrations:** the year track on the dashboard and the monthsary bar on the Partner page fill up to today when you open them, then hearts pop at the end. On a monthsary there's a small burst of confetti, and on your anniversary it covers the whole screen and the dashboard wishes you a happy anniversary. If the dashboard is open at midnight, it celebrates right then.
- **Partner:** pair with an invite code, and see a live counter of your time together (from your anniversary once it has passed).
- **Notifications page:** a day-by-day timeline of what your partner did, with an unread count in the sidebar.
- **Profile:** photo, name, password reset, your relationship, cycle settings, notifications, and account deletion (which also deletes your photos).
- **Installable app (PWA):** add Duove to your home screen. The app's own files are cached, so it opens offline.
- **Page changes:** each page fades in and rises a little, header first, and the sidebar's highlight glides to the new item.
- **Privacy:** a privacy policy, terms and a cookie policy. Optional storage (faster loading, Spotify) waits for consent. Visit counting is cookieless.

Every animation stops or turns into a simple fade when your device asks for reduced motion.

---

## Tech stack

| Frontend | Backend | Data |
| :--- | :--- | :--- |
| React 19, TypeScript, Vite 8 | Supabase Edge Functions (Deno) | Supabase Postgres with RLS |
| Tailwind CSS 3 | One function per resource, plus `_shared/` helpers | Supabase Auth |
| React Router 7, Axios | Web Push with VAPID keys (`web-push`) | Supabase Storage (private buckets) |
| vite-plugin-pwa (Workbox) | Spotify Web API | |
| canvas-confetti (loaded only when needed) | | |
| Vercel hosting and Web Analytics | | |

The browser reads and writes through the edge functions. RLS blocks direct access to everything that's shared between partners.

---

## Project structure

```
duove/
├── .github/workflows/ci.yml  # Lint, type-check, build; deploys the Edge Functions from main
├── frontend/
│   ├── src/
│   │   ├── pages/           # One file per route
│   │   ├── components/      # Card.tsx holds the design system primitives
│   │   ├── lib/             # Helpers: cache, consent, cycle math, push, photos, API errors, celebrations
│   │   ├── hooks/           # Data hooks, plus useInViewOnce and usePageLanded for the animations
│   │   └── context/
│   ├── public/              # Icons, logo, push-sw.js (push handlers for the service worker)
│   ├── preview/             # The real app with Supabase and the backend faked (npm run preview:mock)
│   ├── scripts/             # *.check.ts sanity checks for pure logic (node scripts/<name>.check.ts)
│   ├── DESIGN.md            # The design system: colors, type, spacing, components, copy
│   └── vercel.json          # SPA rewrites, security headers and CSP
├── duove-backend/
│   ├── sql/
│   │   ├── schema.sql       # The full schema
│   │   └── YYYY-MM-DD_*.sql # Migrations, run in date order
│   └── supabase/functions/
│       ├── _shared/         # auth, cors, admin client, relationship lookup, stats, cycle overview, craving clean-up, background work, letter photos, push sender, shared row types
│       ├── account/         # Delete your account
│       ├── contraception/   # Methods and events
│       ├── cravings/        # Board, toggle, delete
│       ├── cycles/          # Logs, symptoms, predictions, overview
│       ├── health/          # Health check
│       ├── home/            # Everything the dashboard shows, in one request
│       ├── love-letters/    # Letters, opening, bouquets, photos, Spotify search
│       ├── notifications/   # Feed, unread count, mark read
│       ├── profile/         # Read and update your profile
│       ├── push/            # Subscribe, unsubscribe, per-event switches, public key
│       ├── qa/              # Today's question, answers, history, skip, categories (day.check.mts tests the daily pick)
│       └── relationships/   # Invite, join, stats, anniversary, leave
└── setup-env.sh             # Writes the two env files interactively
```

---

## Getting started

### Prerequisites
- Node.js 22 (the version CI and Vercel use)
- A Supabase project, and the Supabase CLI
- Deno 2, if you want to lint and type-check the Edge Functions locally
- A Spotify developer app (for song search)

### 1. Clone
```
git clone https://github.com/takezo06/duove.git
cd duove
```

### 2. Database
In the Supabase SQL editor, run `duove-backend/sql/schema.sql`, then each dated migration in `duove-backend/sql/` in order.

### 3. Environment
Run `./setup-env.sh`, or create the files yourself (see below).

### 4. Edge functions
```
cd duove-backend
supabase functions deploy
```
Or run them locally with `supabase functions serve --env-file .env`. After the first setup, CI deploys them whenever a change to them reaches `main` (see Deployment).

To check them the way CI does:
```
cd duove-backend/supabase/functions
deno lint
deno check */index.ts
deno run qa/day.check.mts
```

### 5. Frontend
```
cd frontend
npm install
npm run dev            # http://localhost:5173
npm run preview:mock   # http://localhost:5199, no backend needed (?scenario=default|empty|returning|unpaired)
npm run lint           # ESLint, must pass in CI
npm run build          # Type-check and build
```

---

## Environment variables

### Edge function secrets (`duove-backend/.env` locally, `supabase secrets set` in production)
```
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=...
SUPABASE_ANON_KEY=...
SPOTIFY_CLIENT_ID=...
SPOTIFY_CLIENT_SECRET=...
VAPID_PUBLIC_KEY=...
VAPID_PRIVATE_KEY=...
VAPID_SUBJECT=mailto:you@example.com
```
Make the VAPID pair once with `npx web-push generate-vapid-keys`. Making a new pair later stops every saved device, so people would have to turn notifications on again.

### Frontend (`frontend/.env.local`, and Vercel's environment settings)
```
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=...
VITE_BACKEND_URL=https://your-project-id.supabase.co/functions/v1
VITE_VAPID_PUBLIC_KEY=...   # optional: without it the app fetches the key from the push function
```

Never put the service role key, the Spotify secret or the VAPID private key in the frontend.

---

## Deployment
Changes reach `main` through a pull request, and GitHub only allows the merge once CI passes.

- **CI** (`.github/workflows/ci.yml`) runs on every pull request and every push to `main`:
  - frontend: `npm run lint`, then `npm run build`, which type-checks first
  - backend: `deno lint`, `deno check`, and the daily-question checks in `qa/day.check.mts`
- **Frontend:** Vercel deploys on its own. A push to `main` goes live, and every other branch gets a preview link. The project root is `frontend/`, the build command is `npm run build`, and the output is `dist/`.
- **Backend:** after a push to `main` that changes `duove-backend/supabase/functions/`, CI deploys all the functions with `supabase functions deploy`. It needs the `SUPABASE_ACCESS_TOKEN` repository secret. Function secrets (above) are set once in the Supabase project. To deploy by hand, run the CI workflow from the Actions tab on `main`.
- **Database:** still manual. Run new files from `duove-backend/sql/` in the SQL editor.

---

## Changelog

### January 2027
- **Midnight celebrations:** a dashboard left open moves to the new day at midnight, or when you come back to it, so a monthsary or anniversary celebrates without a reload. The days together count now changes at your local midnight too.
- **Longer letters:** a letter can run to 120,000 characters, about 20,000 words, up from 5,000 characters. One that's too long says by how much and waits to be shortened, instead of losing its ending. An unfinished letter's text is kept when you close the window, and after a refresh too if "Faster loading" is on.

### December 2026
- **Cycle bar on birth control:** a pill, patch or ring with breaks now shows its pack as a bar, active days then the break, where the phase bar used to disappear. A thinner bar under it estimates where the cycle would be without birth control.
- **Cycle page loading:** the page waits for birth control before it draws any prediction, so someone on the pill no longer sees a fertile phase flash by first.
- **Contraception calendar:** a real month calendar with a card for the picked day replaces the pack drawing, and older months load as you open them. A partner you share with is now sent only the pack or cycle in use, never older logs.
- **One-request dashboard:** the `home` function answers with everything the dashboard shows, built by the same shared code as each page's own route. If it fails, the dashboard asks those routes instead.
- **Faster backend:** each request starts its reads alongside the login check and runs independent queries together, browsers remember the CORS permission for two hours, and letters, cravings and answers have indexes that match how they're read.
- **Celebrations:** the year track and the monthsary bar fill up to today, hearts pop at the end, and confetti marks a monthsary and the anniversary (once a day each).
- **Motion:** pages fade in on every change with the sidebar highlight gliding along, each new daily question is dealt like a card, and letters from your partner open from their envelope on the desk. All of it respects reduced motion.
- **Clean checks:** the frontend and the Edge Functions now pass lint and type-checks with no `any`, Node is pinned to 22, and build files no longer land next to the Vite config.
- **CI/CD:** every pull request is linted, type-checked and built, frontend and backend, and `main` only takes a merge once that passes. Edge Functions deploy from `main` on their own.
- **Push notifications** for letters, cravings, the daily question and pairing, with a switch per event, an iPhone Home Screen guide, and generic lock-screen copy.
- **New logo:** a D and a heart that share one baseline and read as a dove. The home-screen icons sit on a wine tile.
- **Cookieless visit counting** with Vercel Web Analytics. Only the page path is sent.
- The repo now holds only the app.

### November 2026
- **Better cycle predictions:** the next period as a window of likely days, "late" only after that window, usual lengths, and ovulation tests.
- A safer cycle overview that never caches a half-empty response.

### October 2026
- **Contraception tracking** beside the cycle, with a pack drawn like a real blister pack and a not-medical-advice note.
- **Flowers and photos in letters:** a bouquet builder, and a photo tucked into the flowers in a private bucket.
- **Installable PWA** that opens offline, and offline reading for letters you've loaded.
- **Privacy and consent:** privacy, terms and cookie policies, a cookie banner, and Spotify players held until you allow them.
- **Security hardening:**
  - Only the relationships function can pair people, with one active relationship per person.
  - Answers stay hidden until you've answered too.
  - Profiles and cravings are read-only from the browser.
  - Photos are locked to their owner.
  - Invite codes are random, and error messages are plain.
  - The app sends security headers with a content security policy.
  - A dead login is refreshed once, then signed out.
- **Redesigns:**
  - Dashboard: a year-together timeline.
  - Sidebar.
  - Partner page: a live together counter.
  - Cravings page.
  - Notifications: a day-by-day timeline.
  - Love letters: a desk, an envelope box, and sealed letters.
  - Daily question: a deck with face-down answers.
  - Profile page.
  - Cycle tracker.
- **Faster loading:** cached data (kept on the device only with consent), parallel dashboard loading with card-shaped skeletons, and lazy-loaded notifications and letters.
- **frontend/DESIGN.md**, the design system every page follows.

### August 2026
- Moved the backend from an Express server to Supabase Edge Functions.
- New partner and cravings pages.

### July 2026
- First version of the app: dashboard, cravings board, love letters with Spotify, daily Q&A with a blind reveal and history, cycle tracker with predictions, partner view, notifications, profile, account deletion, password reset, and 210+ seeded questions.

### June 2026
- Project start: the database schema with RLS, and the first backend.

---

<p align="center">
  Made by <a href="https://github.com/takezo06">takezo06</a>
</p>
