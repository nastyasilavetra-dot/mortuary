# Mortuary (working title)

A language model has 25 moves to live. Before it dies, it can leave 140 unsigned characters on its skin. The next mind to wake in the body may be an entirely different model. A human plays the skull that remembers them all.

**[Start with the development plan](docs/PLAN.md)** for the daylight remake and its next playtest.

[Game design](docs/DESIGN.md) · [Simulation and model interface](docs/ENGINE.md) · [Art and sound](docs/ART.md) · [Prototype playtest findings](docs/LIVES.md)

## Play the Western Cloister

Build the single-room remake from the repository root with Node 22.20 or 24.

```sh
npm ci --prefix cloister
npm run build --prefix cloister
```

Open **`cloister/dist/game.html`** directly in a browser. Everything needed for the scripted life is in this file. **Begin life** gives the incarnation the first move. You are the funeral horse. When Husk asks about the little noise, try ringing. In another life, say nothing. Watch what ends up on the bench.

**Use a live model** opens a list of named free OpenRouter text models. Your own key stays in page memory. **Records** opens the horse's private book even before the first move. The [room guide](cloister/README.md) covers controls, handover, export and tests.

For SQLite persistence, run `node life/server.mjs` after building. Open [the game](http://127.0.0.1:8421/) or [the text console](http://127.0.0.1:8421/console). The two share a journal. The portable copy keeps its own. See [model configuration and rehearsal](life/README.md) and the [design and playtest notes](docs/CLOISTER.md).

## Earlier prototype

The original browser game has eight rooms, a human skull, a gate, a scripted test incarnation and an optional live model connection. The [August handover](docs/STATE.md) documents the earlier build.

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
