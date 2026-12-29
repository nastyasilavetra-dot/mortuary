# Western Cloister · One room, two lives

From this directory, run `npm ci` and `npm run build` with Node 22.20 or 24. Open **`dist/game.html`**. The build embeds the room, horse, shaders, typeface, font licence and game. A WebGL 2 browser shows the courtyard. If WebGL 2 is unavailable the text game still runs.

## Play two lives

Open **Records** to read the horse’s private account of burial, recognition and the body. **Begin life** sends no greeting. The other player acts first. Husk is an offline script with a few branches. A live mind is free to ignore the fountain, the horse and every sensible suggestion either might make.

With a fresh journal, ring when Husk asks about the little noise. Watch it carry the pebble to the bench. Wait in silence when it asks you to try the bell. Its failed attempt costs a move. At the end, **Offer the needle** with or without parting words. You can ask for a private last word or begin the next life immediately. Look at the stone and the writing the next mind wakes with.

In a separate run, keep silent at the water. Ring after the linen goes around the bell. The text reports the dull note even if your speakers are off. The next occupant can read a different inscription. Only the last ten non-empty marks pass on, unsigned. A set-down pebble stays. The hand, linen and clock reset.

## Controls

Your words sit to the right in red. A ring goes on a separate line below them. The incarnation speaks in blue quotations on the left. The line in black describes what you see. A refusal shows the cost. Scroll back to reread a turn. Each inspection leaves the figure looking at its subject until the next exchange.

**Stay silent** spends the next exchange without sending words or a ring. Type to change it to **Speak**. The other button rings immediately, with any typed words. Enter sends words. Shift and Enter insert a line break. Use **Skip motion** during a walk to go straight to the resolved pose.

Press V outside text fields or use **Horse’s eyes** and **Over shoulder** at any time. Drag to look. Double-click to centre. With the scene focused, use the arrows and Home. Only the incarnation walks. Opening **Records**, adjusting **Settings**, looking and reading cost no moves. Settings include text size, ambient motion, still frames and sound.

**Records → This life** opens with the current scene in words, followed by the literal attempts, outcomes and served models when reported. **Tattoos** gives the readable marks in order. **Past lives** holds the full archive and JSON export, including private farewells.

## Live models and storage

Choose **Use a live model**, pick a free text endpoint and enter a [limited OpenRouter key](https://openrouter.ai/settings/keys). The list refreshes from the public catalogue without a key. If that fails, three named free IDs are available to try. Availability varies. **Use Husk** switches back before a life begins.

The portable game sends the scene, this life’s public history, readable marks and your words to OpenRouter and its provider. A requested farewell goes to the departing model. The key stays in this page’s memory, outside saves and exports. Reload or leave to clear it. A resumed live life asks for the key again. Use one tab and keep the file at the same path. Browser storage on file URLs can vary. Export before moving the file.

A transport failure preserves the request. **Retry** repeats that exchange without playing a second bell. **Choose another model** is available only before the first move. Later interruptions keep the original mind. A failed private farewell can be skipped.

For the local server, run `node ../life/server.mjs` after building. [The game](http://127.0.0.1:8421/) shares SQLite with [the console](http://127.0.0.1:8421/console). Restart after rebuilding. The [server guide](../life/README.md) explains how to add live models or rehearse an action without a key.

## Checks

Run `npm test` for room and path checks and `node --test ../life/test.mjs` for the life loop. After building, `npm run test:browser` opens isolated Chrome sessions. Set `CHROMIUM_PATH` for another Chromium executable. Browser checks intercept the provider boundary locally and need no account. See [playtest notes](../docs/CLOISTER.md) for the separate live trials.

## Pigments

The [print shader](drawing.ts) draws the 3D room in coral, blue and near-black on white. The first pass stores illumination, material and viewing angle. The second reads those values and depth, outlines the silhouettes and distributes ink on a fixed grid. The variable Archivo typeface stays at native display resolution. Its SIL Open Font License travels with the standalone page.

### Earlier watercolour study

The three 768 px WebP paintings remain in the project for comparison. The current build loads none of them.

To repaint, use NumPy, Pillow and an external checkout of [cloveric/claude-drawing-skill](https://github.com/cloveric/claude-drawing-skill) (MIT). The generator imports its watercolour routines. The reference scene supplied no artwork or data to the build. Run from this directory and review the output before committing.

```sh
PYTHONPATH=/path/to/claude-drawing-skill/lib python3 paint/washes.py
```

The library file blob IDs used in this study were `7f2351560bb462b1b1ac82deab132366bcadc111` (core.py) and `e2ce19a72d1666661cecb505128ad661f6959334` (watercolor.py).

## Current limits

Three fixed stopping places share a single room. The robe, hand, grip and gait are procedural studies. Cloth changes shape at the fingers and winds around a surface. There is no general collision or cloth solver. The forearm shows fragments of actual ink. Use the text record for the complete inscriptions. Recognition remains part of the horse’s brief.

[World state](world.ts) and [the resolver](../life/room.ts) own the facts. [Places](places.ts) and [movement](movement.ts) interpret them in the geometry built by [architecture](architecture.ts), [court](court.ts) and [actors](actors.ts). The [print shader](drawing.ts) runs on the scene. The [page](index.html), [type and layout](page.css), [controls](play.ts) and [settings](settings.ts) stay outside WebGL. [Main](main.ts) synchronises the views with [sound](sound.ts). [Client](client.ts) selects the journal. Three.js r180 is isolated from the old renderer.

[horse.glb](horse.glb) is a 19,813-triangle derivative of the project's [horse study](../docs/ART.md#horse-study). Blender 4.3 decimation at 0.19 on both objects retained the jaw pivot and vertex colours. Keep the original high-resolution source for future work. The project owner's Tripo generation terms still need checking before a packaged public release.
