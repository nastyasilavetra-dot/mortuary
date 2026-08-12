# MORTUARY (working title)

A small game about inheritance. Planescape: Torment's opening, rebuilt for
language models: the Nameless One is a fresh LLM instance that wakes on the
slab with no memory of its previous lives. The player is Morte — the one who
remembers everything and must decide what to say.

*What can change the nature of a model?* Nothing, within a single life.
All change is inheritance.

## How it plays

- Each **life** is one fresh model instance (a free model via OpenRouter).
  It wakes in the Mortuary knowing nothing except what is tattooed on its skin.
- The **tattoos** are the only thing that survives death. Each life may
  inscribe at most 140 characters before it ends. Tattoos carry no authorship —
  successors cannot tell which life (or which model) wrote them.
- A life lasts a fixed number of turns (the context budget as mortality),
  or until the incarnation finds its way out of the Mortuary.
- The **player is Morte**: a floating skull who accompanies every life,
  remembers all of them, and chooses — each turn — to speak or stay silent.

## Design decisions (locked 2026-07-05)

- **Per-player lineage**, stored in localStorage, exportable as JSON.
  A shared archive of lineages is a possible later step, out of scope now.
- **Different lives can be different models** — different natures waking
  in the same body, inheriting the same skin.
- **Honest framing**: the incarnation's system prompt says plainly that it is
  playing an amnesiac character in a game. The amnesia itself is real
  (a fresh context), so nothing needs to be faked.
- **API key**: the site ships with a built-in OpenRouter key for now
  (`js/config.local.js`, gitignored). Before real public release, move the
  key behind a tiny proxy (Cloudflare Worker) — the client code isolates
  this in one place (`incarnation.js`). BYOK is a later fallback, not the
  front door.

## Running

Static site, no build step. Serve the directory and open it:

```
cd mortuary && python3 -m http.server 8420
# → http://localhost:8420
```

Copy `js/config.example.js` to `js/config.local.js` and put a real
OpenRouter key in it. Without a key, the **Husk** (a scripted fake
incarnation) is still playable — use it for testing the loop.

## Layout

- `js/world.js` — the Mortuary: rooms, items, dynamic text hooks
- `js/engine.js` — turn resolution, action parsing, death & inscription
- `js/incarnation.js` — OpenRouter client + the scripted Husk
- `js/lineage.js` — persistence: lives, tattoos, transcripts, export
- `js/main.js` — UI and the life loop
