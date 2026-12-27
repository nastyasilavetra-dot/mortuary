# Western Cloister · Playable Study IV

Build from this directory with Node 24, then run the local server.

```sh
npm ci
npm test
npm run build
node ../life/server.mjs
```

Open [the game](http://127.0.0.1:8421/). The server reads the built page at startup. Restart after rebuilding. The [model setup](../life/README.md) adds live text models to the incarnation menu. The 3D room and the server's /console read the same local journal.

## Portable game

Open dist/game.html by itself (download **Mortuary-Live.html**) in a WebGL 2 browser. The room, shaders and engine are embedded. The portable file and `npm run dev` use browser storage where available. Keep the file in the same place, use one tab and export before closing. Each file can have a separate journal.

- Choose **Husk** for offline play. No account required.
- Choose **OpenRouter…** under **Incarnation** to fetch named free text models. Choose one, enter a [limited OpenRouter key](https://openrouter.ai/settings/keys) in the game, press **Use model**, then **Start**. The game sends each turn directly to OpenRouter. The key is held in page memory and excluded from the journal and export. Reloading or leaving clears it. The next live request asks for it again. The provider receives your words, scene descriptions, the current transcript and readable ink. Private farewells go only to the departing context.
- A transport failure preserves the request. Retry it, or use **Choose another model** if the first request failed before any move. A life in progress keeps its original model. If it becomes unavailable, resume later. The server version still uses its own configured model list and credentials.
- Opening the model picker requests the public catalogue without a key. When unavailable it offers three known free IDs. The selection excludes automatic routers and paid routes. No key belongs in the game source.

## Play two lives

1. Read **What the horse knows**. This is an original brief for the new setting, following the structure of the first demo. **Records** opens it at any point, with separate sections for this life, readable tattoos and past lives. All pages are immediately available.
2. Choose Husk and press **Start**. The incarnation gets a scene, its readable ink and a silent horse. It examines the fountain. Look for one jet landing on a pebble outside the rim.
3. Drag to look and double-click to centre. Switch between **Eyes** and **Shoulder** with V or the controls, even during motion. Pause affects only the courtyard. The horse does not travel. Neither the camera nor reading advances the clock.
4. Leave the field blank for **Silence**, or type and choose **Speak**. **Ring once** adds a strike to the next submitted signal. The button then reads **Ring bell** or **Speak & ring**. Try ringing while the cloth is in hand. The clear sound precedes the wrap. When the Husk says “Try it now”, keep silent. The horse sees its failed attempt to ring, both in the room and in **Read this life**.
5. At the stairs, offer optional parting words and **Offer the needle**. Read the inscription and optionally request a private last word. **Next life** wakes a fresh context. On this run, ring when asked instead. Compare the two inscriptions and open **Past lives** to export both, including failures and private words.

The Husk follows a script with a few branches. A live model chooses its own path. The 25-move limit, shared rules, clock and inscription procedure are identical.

## Pigments

The three original 768 px WebP paintings ship with the room. No Blender scene, drawing library or Python runtime is needed to play. In the shader, limestone uses room coordinates on batched masonry. The cranium and jaw each carry the ivory wash in their own local coordinates. The linen follows UVs, including when the strip gathers. A small normal perturbation follows the pigment. The remaining screen-space hatch and ink bands unify the lighting.

To repaint, use NumPy, Pillow and an external checkout of [cloveric/claude-drawing-skill](https://github.com/cloveric/claude-drawing-skill) (MIT). The generator imports its watercolour routines. The reference scene supplied no artwork or data to the build. Run from this directory and review the output before committing.

```sh
PYTHONPATH=/path/to/claude-drawing-skill/lib python3 paint/washes.py
```

The library file blob IDs used in this study were `7f2351560bb462b1b1ac82deab132366bcadc111` (core.py) and `e2ce19a72d1666661cecb505128ad661f6959334` (watercolor.py).

## Current limits

One bench, one linen strip, one bell. The stairs end a life. The fountain can be examined. Neither has a traversal animation. The blue robe and hand are staging proxies. The forearm markings are placeholders. Motion uses poses and cloth variants, with no collision or fabric simulation. The Web Audio bell uses a short set of decaying partials. No audio files or music.

[world.ts](world.ts) holds the state and rules, [client.ts](client.ts) selects the journal, [play.ts](play.ts) runs the menus and records, [main.ts](main.ts) drives views, motion and audio, [actors.ts](actors.ts) handles the two figures and [architecture.ts](architecture.ts), [court.ts](court.ts) and [drawing.ts](drawing.ts) build the scene and print shader. Three.js r180 is isolated from the old renderer.

[horse.glb](horse.glb) is a 19,813-triangle derivative of the project's [horse study](../docs/ART.md#horse-study). Blender 4.3 decimation at 0.19 on both objects retained the jaw pivot and vertex colours. Keep the original high-resolution source for future work. The project owner's Tripo generation terms still need checking before a packaged public release.
