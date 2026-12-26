# Western Cloister · First room study

Run from this directory with Node 24.

```sh
npm ci
npm test
npm run dev
```

Open the localhost address printed by Vite. `npm run build` checks TypeScript and emits a static site under `dist/`. The study runs independently from the original prototype. No provider, account, key or saved lineage is used.

## A single test

- Start at the horse's eyes. Use **V** or **Beside** to look from just beside and forward of the skull. Drag to look within either view. Double-click to centre. Both positions belong to the same horse. The horse cannot travel in this experiment.
- Ring the bell. Advance the scripted incarnation with **Next move**. Look at the hand and listen again after move two, then after move four. Try changing view while the hand moves.
- The six moves take the cloth, wear it on the wrist, remove it, wind it around the bell, unwrap it, then put it back. Only the fourth pose damps the bell. Six moves leave 19. Neither ringing nor looking spends one.
- **Replay** repeats the sample. **Reset** also returns to the initial view. No automatic camera cuts.

The control advances a scripted test. It gives the human no choice of the protagonist's action. The readiness of the model path can be tested next by replacing the script with input to the same resolver.

## Current limits

One bench, one linen strip, one bell. Columns, plants, trees and paving are scenery. The blue robe and hand are staging proxies. The forearm markings are placeholders. Motion uses poses and cloth variants, with no collision or fabric simulation. The Web Audio bell uses a short set of decaying partials. No audio files or music.

[world.ts](world.ts) holds the state and rules, [main.ts](main.ts) drives views, controls and audio, [actors.ts](actors.ts) handles the two figures and [architecture.ts](architecture.ts) builds the scene and print shader. Three.js r180 is isolated from the old renderer.

[horse.glb](horse.glb) is a 19,813-triangle derivative of the project's [horse study](../docs/ART.md#horse-study). Blender 4.3 decimation at 0.19 on both objects retained the jaw pivot and vertex colours. Keep the original high-resolution source for future work. The project owner's Tripo generation terms still need checking before a packaged public release.
