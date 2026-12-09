# O Tannenbonk

Day 9 of [Advent of AI Slop](https://advent-of-slop.quesma.com): "Feline havoc".

Live: https://gkapusta.github.io/advent-of-slop-09-feline-havoc/

![A cat made of text stretches up a Christmas tree made of text while headlights sweep the wall](public/preview.png)

You are the cat. The humans are out until 18:00. The room, the tree and you are all made of monospace characters,
and the characters obey physics.

- The cat's face follows the pointer (or your finger). Its body stretches as far as it has to. The longer the cat,
  the slower and wobblier it gets.
- Ornaments are glyphs on strings: `o`, `O`, `@`, bells `&`, candy canes `J`, snowmen `8`, and the star `*`. A
  slow touch makes them swing. A fast sideways swat knocks them loose. Big ones need more than one.
- What falls knocks what it passes. Glass breaks into punctuation and stays on the floor.
- The tree sways when the cat moves through it. Push it in time with its own swing and it goes over.
- Headlights on the wall mean the car is back. Then keys, then the light switch.

A round is 60 seconds. If nothing is left on the tree, the humans turn up early.

## Sources

No external data, pictures, sounds or fonts. Everything on screen is text drawn on a canvas in the monospace font
of the device. The sounds are synthesised in the browser.

## How it was made

- Model: Claude Fable 5.2.
- Agent: Claude Code.
- Tokens used: not recorded.

The task of the day: you are the cat, knock off as many ornaments as you can before the humans come home. The
agent proposed the text room with real physics and the stretching cat, wrote the simulation, the drawing and the
sounds in one session, and tuned the difficulty with scripted pointer paths in headless Chrome at desktop and
phone sizes. No person played it before it was published.

## Development

Vite and TypeScript, no runtime dependencies.

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm build
```

For testing: `?secs=20` sets the length of a round.

The physics is in `src/sim.ts`, the drawing in `src/render.ts`, the sounds in `src/sound.ts`, the round in
`src/main.ts`. Every push to `main` publishes the page on GitHub Pages. Details for agents:
[AGENTS.md](AGENTS.md).
