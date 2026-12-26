# August 2026 prototype handover

> **Historical document.** For current work start with the [development plan](PLAN.md). The cast, setting, art restrictions and build order below describe the earlier prototype. The [playtest findings](LIVES.md) and geometry notes remain useful.

Recorded 13 August 2026.

## What the game is for

Turn *"what can change the nature of a model?"* into a **mechanism** and let whoever plays
draw their own conclusions. The game must not argue. It runs the experiment — a fresh
model instance each life, no memory, 140 unsigned characters crossing the gap — and lets
people watch what happens.

## Decisions locked (do not relitigate without asking)

- **Inference:** free shared quota first, then a BYOK prompt. The key never reaches the
  browser.
- **Art:** fully programmatic. No AI-generated images, no painted concept art, and *not*
  the 1-bit aesthetic of Under Training.
- **Home:** itch.io, so the build must be a self-contained zip. three.js is vendored in
  `vendor/` for that reason — do not switch it to a CDN.
- **Order:** art first, robustness second. This was the author's call over the opposite
  recommendation.

## Done

- **Milestone 0** — repo committed and pushed private. It previously had zero commits.
- **Milestone 1** — three-way art spike; low-poly WebGL with an ordered-dither post pass
  won. The other two are recoverable from the spike commit.
- **Milestone 2** — all eight rooms built, plus Morte, plus an `outside` street that the
  game never had (escaping used to leave the camera standing in the receiving room).

## Architecture

```
js/render/scene.js    renderer, dither shader, the kit rooms build with
js/render/rooms.js    the eight rooms
js/render/props.js    shared vocabulary: pipe, valve, cageLamp, glyphBand,
                      motes, vent, cables, machine, leaningPillar, suspended
js/render/palette.js  five tones + a grey twin; rooms and Morte share it
js/render/skull.js    Morte, drawn in canvas through the same dither
tools/preview.mjs     software rasteriser — see below
tools/lineage-report.mjs   what an exported lineage died of, counted
```

The renderer's entire public surface is `enter(room, state)`, `beat(kind)`, `setMood(t)`.
`js/engine.js` stays DOM-free and network-free; `main.js` owns the single function that
drives the renderer. If the art ever needs more than those three calls, the game loop is
leaking and the loop is what to fix.

## Next

1. **Widen the world.** Read `docs/LIVES.md`. The charging rule is SETTLED: the world
   charges for everything, no exceptions, including its own defects — no insurance agency
   for models. The obligation that creates is to make the world rich enough that a
   sensible action is usually a possible one. Standing task: mine every lineage export for
   what lives tried to do and build the good ones. Their failed attempts are the spec.
2. **Onboarding.** A stranger must learn three things before turn one: they are the skull,
   the thing on the slab is a real model with no memory, and what they say is the only
   help it can get. Plus: a single named model as the first-run default instead of drift,
   a visible archive of past lives, player-facing error copy, mobile layout.
3. **Cloudflare Worker** — key in a secret, per-visitor quota, global daily ceiling, honest
   exhaustion message, then BYOK straight from browser to OpenRouter.
4. **itch.io** — zip, real `HTTP-Referer`, cover image, and page copy that states plainly
   that the game is about language models and is played with live ones.

## Read this before writing geometry

Roughly eight consecutive bugs in this build were **one family**: geometry that was
correct in itself but wrong *relative to something else*.

- a gate hung in front of a solid wall, so the bars had nothing to be silhouetted against
- a camera pointed away from the room — three.js cameras look down **-Z**
- a jaw drawn before the cranium, so the skull painted over the mouth
- palette colours passed through `THREE.Color`, which colour-manages hex into linear and
  crushed four of five tones to black
- glyph bands floating in mid-air, or buried inside the stone
- niches standing proud of the wall instead of cut into it
- "steam" made of twenty-two pale cubes
- coplanar faces z-fighting where two wall solids overlapped
- a vent rotated ninety degrees, because its width was hardcoded to the X axis

**Openings must be absences, not dark boxes.** Anything mounted on a wall needs the wall's
face coordinate and which way it faces.

Use the tool instead of guessing:

```
node tools/preview.mjs corridor
```

It renders a room from that room's own camera as ASCII and then ranks objects by how much
bright screen area they occupy — which is what "there are random cubes in this room" looks
like in numbers. Every bug above was visible in it in about a second.

## Honest status

The visuals are **not settled**. As of this note the author is "still not fully pleased"
with how it looks and chose to move on rather than keep iterating. Treat the art as open.

## One design signal worth acting on

Lives keep trying to inscribe their tattoo *before* they die — at least three occurrences,
including one that concluded it was beaten while it still had moves left («…but no exit.
Leave this for the next.») and then went on to escape anyway.

**Decided: not yet.** Some of those attempts may be artefacts of format confusion rather
than intent. Do the parser and world-widening work first, watch a few more lives, then
decide on cleaner evidence.

Related and also decided: the panic tattoos — dying models warning successors about the
output format — are **not to be engineered away**. Leave room for them. What these minds
do with a short life and a confusing interface is the finding, not the noise.
