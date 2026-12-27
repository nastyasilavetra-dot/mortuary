# Mortuary (working title)

A language model has 25 moves to live. Before it dies, it can leave 140 unsigned characters on its skin. The next mind to wake in the body may be an entirely different model. A human plays the skull that remembers them all.

**[Start with the development plan](docs/PLAN.md)** for the daylight remake, the next task and the one-week playable slice.

[Game design](docs/DESIGN.md) · [Simulation and model interface](docs/ENGINE.md) · [Art and sound](docs/ART.md) · [Prototype playtest findings](docs/LIVES.md)

[Run the life console](life/README.md) with Node 24 using `node life/server.mjs`. Test two lives, pinned text models, intentional signals and private farewells without a renderer.

[Run the Western Cloister study](cloister/README.md) to test the two horse views and a single interaction. It uses a scripted life.

## What runs today

This checkout contains the earlier browser prototype. It has eight rooms, a human skull, a gate, a scripted test incarnation and an optional live model connection. The new funerary setting, horse witness and daylight scenes are planned work. The [August handover](docs/STATE.md) documents the earlier build.

Speak as the skull or choose silence. The incarnation decides what to do, and even a failed attempt costs a move. At the end it can leave a tattoo and a separate private last word. A lineage lives in the current browser's local storage and can be exported as JSON.

## Running the prototype

From the repository root, serve the static files locally.

```sh
python3 -m http.server 8420 --bind 127.0.0.1
```

Open [localhost:8420](http://127.0.0.1:8420) and wake the Husk for a scripted run. No API key or build step is needed. For local live testing, copy [js/config.example.js](js/config.example.js) to `js/config.local.js` and configure an available OpenRouter model and key. The prototype reads that file in the browser. Keep it out of commits, shared servers and release packages.

With a recent Node.js version (tested with Node 24), check the life loop and inspect a room.

```sh
node test/smoke.mjs
node tools/preview.mjs corridor
```

For a local prototype export, run `node tools/lineage-report.mjs path/to/lineage.json`. The report depends on the original response wording. See the [source map](docs/ENGINE.md#source-map) for the code layout.
