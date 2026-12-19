# Duove talk deck

A 16:9 slide deck for talking about Duove at meetups, community days and lightning talks. It has the launch video's
look and motion: the app's own components, word-by-word reveals, morphs between slides and whip-pans between sections.
It runs offline in any browser.

## Present

```sh
npm install
npm run present     # builds dist/index.html (one self-contained file) and opens it
```

- **Right arrow, Space, Page Down or a clicker** go forward; **left arrow or Page Up** go back. A click on the slide
  goes forward too.
- **F** toggles full screen. **P** opens the presenter window with your notes, the next click and a timer; drag it to
  your laptop screen. It can drive the deck too.
- **B** or **.** blacks out the screen. **Home** and **End** jump to the start and end.
- The address keeps your place (`#8.2` is slide 8, click 2), so a reload doesn't lose it.

`dist/index.html` works without internet: copy it onto a USB stick as a backup.

## For organizers

```sh
npm run pdf         # out/duove-deck.pdf, one page per click
```

## How it fits together

- `src/slides/index.ts` is the talk: every slide, its number of clicks, how it arrives (`morph` or `whip`) and
  the speaker notes.
- `src/slides/` holds the slides; `src/deck/` holds the engine (navigation, presenter sync, print view) and the shared
  motion (`motion.ts` has the video's spring).
- The slide is an 80 x 45rem canvas. The root font size follows the window, so it always fits, and the app's
  components come out at the 1.5x size the video used.
- Components, the bouquet, the craving categories and the **logo** come straight from `../frontend` (the `@app` and
  `@app-public` aliases), with no copies. Change `frontend/public/duove-logo.svg` and the deck follows: right away in
  `npm run dev`, or after the next `npm run present` for the offline file.
- Shared elements morph between slides when they have the same `layoutId` (the Love letters tile becomes the letter,
  the lesson dot glides, the last lesson lands in the recap).
