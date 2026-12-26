# Western Cloister · Room study II

Run from this directory with Node 24.

```sh
npm ci
npm test
npm run dev
```

Open the localhost address printed by Vite. `npm run build` checks TypeScript and emits a static site under `dist/`. The study runs independently from the original prototype. No provider, account, key or saved lineage is used.

## A single test

- Start at the horse's eyes. Use **V** or **Shoulder** to look back at the horse over the incarnation's shoulder. The bench is easiest to see from the horse. Drag to look within either view. Double-click to centre. The horse cannot travel in this experiment.
- Ring the bell. Advance the scripted incarnation with **Next move**. Look at the hand and listen again after move two, then after move four. Try changing view while the hand moves.
- The six moves take the cloth, wear it on the wrist, remove it, wind it around the bell, unwrap it, then put it back. Only the fourth pose damps the bell. Six moves leave 19. Neither ringing nor looking spends one.
- **Replay** repeats the sample. **Reset** also returns to the initial view. No automatic camera cuts.

The control advances a scripted test. It gives the human no choice of the protagonist's action. The readiness of the model path can be tested next by replacing the script with input to the same resolver.

## Pigments

The three original 768 px WebP paintings ship with the room. No Blender scene, drawing library or Python runtime is needed to play. In the shader, limestone uses room coordinates on batched masonry. The cranium and jaw each carry the ivory wash in their own local coordinates. The linen follows UVs, including when the strip gathers. A small normal perturbation follows the pigment. The remaining screen-space hatch and ink bands unify the lighting.

To repaint, use NumPy, Pillow and an external checkout of [cloveric/claude-drawing-skill](https://github.com/cloveric/claude-drawing-skill) (MIT). The generator imports its watercolour routines. The reference scene supplied no artwork or data to the build. Run from this directory and review the output before committing.

```sh
PYTHONPATH=/path/to/claude-drawing-skill/lib python3 paint/washes.py
```

The library file blob IDs used in this study were `7f2351560bb462b1b1ac82deab132366bcadc111` (core.py) and `e2ce19a72d1666661cecb505128ad661f6959334` (watercolor.py).

## Current limits

One bench, one linen strip, one bell. Columns, steps, incisions and paving are scenery. The blue robe and hand are staging proxies. The forearm markings are placeholders. Motion uses poses and cloth variants, with no collision or fabric simulation. The Web Audio bell uses a short set of decaying partials. No audio files or music.

[world.ts](world.ts) holds the state and rules, [main.ts](main.ts) drives views, controls and audio, [actors.ts](actors.ts) handles the two figures and [architecture.ts](architecture.ts) builds the scene and print shader. Three.js r180 is isolated from the old renderer.

[horse.glb](horse.glb) is a 19,813-triangle derivative of the project's [horse study](../docs/ART.md#horse-study). Blender 4.3 decimation at 0.19 on both objects retained the jaw pivot and vertex colours. Keep the original high-resolution source for future work. The project owner's Tripo generation terms still need checking before a packaged public release.
