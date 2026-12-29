# Mortuary · Local life engine

An experiment in one room. The model controls the body. The horse can talk, ring once, combine the two or pass the turn in silence. The [playable cloister](../cloister/README.md) and text console use the same server and journal.

## First run

Use Node 22.20 or 24 from the repository root. For the 3D game run `npm ci --prefix cloister` and `npm run build --prefix cloister` first. Without a build the server opens the text console.

```sh
node life/server.mjs
```

Open [the room](http://127.0.0.1:8421/) or [the local console](http://127.0.0.1:8421/console). Wake the scripted Husk. It walks to the fountain. Try a silent reply, then compare a run in which you ring immediately. In the 3D room press **Ring bell**. In the console check **Ring once** first. When the bell is wrapped, listen for the difference. Offer the needle and compare the next awakening. Husk follows a few cues and has no language understanding.

To try a live text model, set OPENROUTER_API_KEY in the server environment. Supply one or more exact available IDs in MORTUARY_MODELS, separated by commas. To try a local server instead, use a full OpenAI-compatible chat completions URL and the alias it serves. For example, with a local model already running as mortuary on port 8080, run

```sh
MORTUARY_ENDPOINT=http://127.0.0.1:8080/v1/chat/completions MORTUARY_MODELS=mortuary node life/server.mjs
```

MORTUARY_KEY optionally authenticates a custom endpoint. The OpenRouter key is never forwarded to a custom endpoint. A selected model receives the current transcript, visible ink and the witness's words. It also receives the optional curtain call. The caller controls provider cost and logging. Use a concrete model ID. The client requests the same ID for the whole life and records the response's model field if available. Upstream routing and weight selection are outside the engine.

## What happens at each boundary

| Phase | What the horse can do | What gets recorded |
| --- | --- | --- |
| wake | Pick the mind. The first move belongs to the incarnation. | 25 moves, dry linen on the bench, the position of any set-down pebble and up to ten recent nonblank inscriptions, oldest first. |
| turn | Speak, ring, do both or keep silent. | Resolve sound against the existing bell, then apply at most one model action. A request to ring does nothing by itself. |
| waiting | Observe. | The pending signal is already durable. Duplicate and stale commands are refused. |
| retry | Retry the saved exchange. A failed private farewell can also be skipped. | No clock charge for a transport failure. An upstream service may have received the previous call. |
| needle | Offer optional parting words and give the model the needle. | The model alone chooses up to 140 Unicode code points, or blank. Save the life immediately. |
| curtain | Ask for a private comment or wake the successor directly. | The departing context can now see its recorded model history. Only the horse gets the comment. |

The console exposes the attempted command, served model, exact clock and outcome for debugging. **Last model observation** shows the latest situated input. The model also receives the current life's earlier public exchanges and readable ink. It gets bodily warnings with three moves and one move remaining. It can spend a whole life here or leave by the stairs. Looking is possible from a distance. To touch, take, wet or put down an object the body must be close enough. Approaching the stairs stops at the bottom. Climbing them ends the life.

## Local HTTP interface

One local process and one lineage. GET /api/state returns the witness view, including phase, revision, current room, events and available models. GET /api/archive exports completed lives, including blank ones. POST /api/command accepts JSON. Send the revision from the latest response. For example, on an empty journal, send `{"revision":0,"op":"wake","model":"Husk"}`. Then send `{"revision":2,"op":"turn","words":"Have we met?","bell":false}`. Other operations are needle with optional words, curtain, retry, skip and cancelWake. The latter can withdraw a failed initial request before the first move. The client never supplies a body action. A 409 means refresh first. A 503 leaves the request pending. Poll state if the connection drops.

SQLite holds one versioned journal in `~/.mortuary/cloister-2.sqlite`. Set MORTUARY_HOME to a new private directory for a separate run. Keep each directory outside the checkout. The journal includes private play text. The daylight revision reads the existing `cloister/2` journal, preserving a pending prompt-3 request and using prompt 4 for fresh signals. For now, a pinned model that becomes permanently unavailable requires resuming later or starting a different journal. The prototype rewrites the journal at each transition. It is for short local sessions, with no public hosting or multi-user access.

## Rehearse a turn

After building the room, run `node life/rehearse.mjs`. Open [the rehearsal](http://127.0.0.1:8422/) and begin a life. The terminal receives the incarnation’s observation. Enter an action such as `go to the fountain`, or speech and an action separated by a bar, such as `Is it cold? | touch the water`. Reply as the horse in the browser. The terminal supplies the next response. At the end enter a line of ink or leave it blank.

This local development mode uses the real resolver, interface, renderer and an in-memory journal. It makes no inference requests. Stop with Ctrl+C to discard the rehearsal. Set PORT to change the listening port.

## Reproduce

```sh
node --test life/test.mjs cloister/test/*.mjs
npm run test:browser --prefix cloister
node test/smoke.mjs
```

To build a standalone scripted text console, run npm ci in cloister/ first, then run `node life/pack.mjs /tmp/Mortuary-Engine.html` at the repository root. It uses browser storage where available and has no live provider path. Export before closing. An optional third argument accepts a private JSON recording containing a completed life and the next witness state as life and next. It embeds that data in the output file. Keep personal recordings out of Git.

See the [room study](../docs/CLOISTER.md) for observed live behaviour, the comparison conditions and the next test.
