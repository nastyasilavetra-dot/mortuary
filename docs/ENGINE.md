# Simulation and model interface

[Development plan](PLAN.md) · [Game design](DESIGN.md) · [Art and sound](ART.md)

## Playable room · 29 December

[Run the cloister](../cloister/README.md) or use the [local API and text console](../life/README.md). The rest of this brief describes the earlier build and proposals for later work.

The [room](../life/room.ts) resolves one public attempt against the [state](../cloister/world.ts). A body is at the bench, by the fountain or at the foot of the stairs. The floor plan, paths and poses live in the renderer. Looking across the room never grants reach. The hand can carry at most one item. The linen has a location and a wetness flag. The pebble has one location. Bell damping and the ticking water are derived facts.

The [life engine](../life/engine.ts) uses save version `cloister/2`, prompt 4 and protocol 1. The portable build keeps the same storage key, `mortuary-3d-cloister-2`. A pending prompt-3 request rebuilds the old wording on Retry. The first fresh signal tags the earlier moves with their prompt version and starts using the new description. Each new move records its exact observation and version. The eight-room prototype has its own journal.

The model and the human account now share a description of the sky and the stone hand. Looking through the opening, pointing to the thumb and examining the sun each cost one move. Walking to the opening stops at the first tread. Walking through it or climbing the stairs ends this life. An unreachable touch spends the move and leaves the position alone. The resolver distinguishes the incarnation's own thumb from the monument.

A new life begins with only its own empty history, the latest ten nonblank unsigned marks and the current physical scene. A pebble left on a surface remains there. A carried one resets under the water. No speaker names, private brief, earlier voices, model IDs or farewell enter the new play prompt.

SAY and DO are the public protocol. INK and LAST are available only after an ending. One reply costs one move even if malformed, empty or refused. The compact history separates words, sound, attempted action and result. The current observation includes the latest consequence, repeated attempts and bodily warnings. See [the trial notes](CLOISTER.md) for the observations that led to these changes.

The [adapters](../life/minds.ts) serve Husk and chat completions. The [server](../life/server.mjs) uses SQLite. The [portable game](../cloister/router.ts) uses a separate browser journal and can reach named free endpoints with a key held in page memory. A failed opening may be withdrawn via `cancelWake` only before any public turn. The original model stays pinned after that. The [rehearsal](../life/rehearse.mjs) substitutes terminal input and an in-memory journal without changing the normal horse controls.

A human signal is durable before inference. Audio uses the state before the model answers. The [interface](../cloister/play.ts) shows the attempt, including a refusal, and presents its consequence with the resolved motion. Reloading rebuilds the pose directly. Motion, sound, reading and viewing preferences have no simulation authority.

Native model tools, drift, room transitions and recognition remain open. The following source map refers to the original prototype.

## Source map

| Current file | What it does | First change to consider |
| --- | --- | --- |
| [world.js](../js/world.js) | Eight rooms, item aliases, self, escape endings and private skull brief | Separate observable facts, hidden conditions and witness-only text. Give locations and objects stable IDs. |
| [engine.js](../js/engine.js) | DOM-free Life, command parser, state changes, turn charge, ending | Keep resolution independent of rendering and inference. Resolve once and return consequences for both views. |
| [incarnation.js](../js/incarnation.js) | Prompts, SAY/DO parser, OpenRouter calls, model selection, scripted Husk | Separate transport, reply normalization and access to the world. Add a slice-specific Husk route. |
| [main.js](../js/main.js) | Human controls, message history, room changes, inscription and curtain call | Keep one orchestrator. Send a fresh observation every turn. Stop defaulting to drift when the free pool loads. |
| [lineage.js](../js/lineage.js) | Local storage, export, reset and all non-empty tattoos | Separate archived lives from the bounded view of the skin. |
| [scene.js](../js/render/scene.js), [rooms.js](../js/render/rooms.js), [skull.js](../js/render/skull.js) | Three.js scenes, dither pass and canvas skull | Keep room entry, beats and mood. Pass resolved object changes to presentation without feeding animation state back into the rules. |

The eight-room prototype uses plain JavaScript and a vendored Three.js r169. The Western Cloister uses TypeScript, Three.js r180, WebGL 2 with GLSL, Web Audio and a local GLB for the skull. Vite builds the room and the packer embeds its assets in a single HTML file. The [build instructions](../cloister/README.md) cover both browser modes.

## Smallest object model

The [first study](../cloister/world.ts) uses four properties. Portable permits pickup, wearable permits wearing, surface permits putting an item on it, and actions lists particular interactions. An empty list means no special action. Generic rules like putting something on a bench can still apply. Keep the list short. Add another property when we actually need to share a rule across objects.

The cloth has exactly one current location among bench, hand, wrist and bell. This is mutable state. The material, sound and view derive the relevant behaviour from that location. No separate worn, held or muffled flags. The following example describes a possible later expansion to two bells and live models.

## One turn from both sides

The simulation owns the facts. Build a short, situated description for the incarnation and a rendered scene for the witness from the same facts. A text model never has to navigate pixels. Neither the rendering engine nor a second narrator decides whether an action succeeded.

Example observation after the life has picked up linen. Any counts, object names and prose here are test data.

> Western Cloister. You carry a strip of linen. Behind you is the chapel. The gallery opens into the garden ahead. Rainwater drips through the stone. Something scratches beneath the floor. The horse draws close. Two brass bells hang beneath its cheek, one smaller than the other.

One possible text response, using the existing syntax.

```text
SAY: Would you ring that one again?
DO: wrap the linen around the smaller bell
```

A tool-capable model could instead submit the equivalent structured choice. Both paths should normalize to one intent.

```json
{
  "say": "Would you ring that one again?",
  "action": { "verb": "use", "item": "linen", "target": "small_bell", "method": "wrap" }
}
```

1. Check that the life holds the linen and can reach the smaller bell. A horse at the far end of the gallery changes the result.
2. On success, move the linen from the hand to the bell and mark that bell muffled. Charge one turn. The human sees the hand, the cloth and the change to the bell.
3. Report what the life can sense. The linen is wound around the bell. The request to ring it has reached the human. The request alone produces no strike.
4. If the human rings that bell on the next exchange, play the damped sound and describe a short, dull knock. The other bell rings freely. If the human does nothing, do not manufacture an answer.
5. If the attempt failed, report why, leave both objects unchanged and charge the same turn. An animation failure cannot change either result.

This one case tests object identity, possession, reach, speech, human discretion, changing sound, the turn budget and agreement between media.

## Turns and information

**Perception.** Each turn include current location, exits a character can perceive, carried objects, nearby details and changes, the previous result, relevant sounds or touch, and the witness's observable action. Include bodily warnings at the agreed thresholds. The player can see the exact clock. Test whether the model needs an exact count every turn. Avoid exposing the global map, hidden items, puzzle flags, future consequences, private notes or model IDs.

**Action space.** Start with move, look/examine, take, put, open, use one thing on another, touch, listen, gesture and wait. Speech is separate. Support specific human phrasings gathered from [actual attempts](LIVES.md), including turning a page, proceeding downstairs, running to an exit, pressing, pulling and inserting. Map equivalent words to a shared operation. Keep inscription in the ending phase. Offer enough vocabulary to act without disclosing which object solves a problem.

**Transport.** Make plain text the reference path. Native tool calls are optional. Accept at most one world action per reply, with no free chain of calls. Provide the same perceptible information on both paths. Keep model selection behind an adapter so adding another text provider does not require scene code. Use a specific available model for a pinned life. A routing service that can switch models is a different mode. Record both the request and the model actually returned where known.

**Resolution.** A completed model turn spends one move even if it contains only speech, a malformed action, an impossible action or no usable action. Separate a provider outage with no completion from a model that spent its output budget. The former can retry the pending request without duplicating the witness line or advancing the clock. A completed turn with no useful output still counts. Never execute provider boilerplate, template echoes, private reasoning or a tattoo as an action. Do not turn private reasoning into speech. The current adapter's reasoning fallback and empty-response retries need review here.

**Time.** Block duplicate submissions while a request is pending. Idle movement, sound, network delay, human deliberation and camera cuts consume no moves. If an incidental bell can be heard by the life, resolve it once at a turn boundary and log it. Frame rate must never decide what the model heard.

## State and records

| Lifetime | Suggested contents |
| --- | --- |
| Authored world | Locations and exits, object definitions, sensory descriptions, valid interactions, scene anchors and the private witness brief. |
| Current life | Location, accessible objects, inventory, flags, turns spent, events, current conversation and selected model policy. |
| Lineage | Ordered completed lives, unsigned ink, terminal outcome, served models, approved minor traces, human archive and version metadata. |
| Presentation | Camera, jaw angle, animation time, audio nodes, hover state and accessibility preferences. Disposable on reload. |

The prototype stores JSON at `mortuary-lineage-v1` in localStorage. Preserve existing exports. Use a distinct version or a tested migration before changing the shape. Preserve order and blank lives in the archive. Derive readable ink by filtering blanks before taking the recent window. Keep text verbatim within the character budget, without author labels or interpretation. A legacy tattoo may refer to a place that no longer exists. Keep the original archive intact and start comparative tests with a clean lineage or an explicitly selected copy.

Record each turn's observation, witness input, public reply, attempted action, normalized intent if any, outcome code, state changes, cost and served model. Record build, prompt and protocol versions. Log random outcomes that affect the scene. This is enough to inspect an attempt without collecting private reasoning or provider keys. Keep technical errors out of the fiction.

At death, write the completed life exactly once before the optional curtain call. A failed last word must not lose the tattoo. Create the next context from scratch. Pass only the agreed [inheritance channels](DESIGN.md#what-crosses-a-death). Treat quoted text as in-world testimony. Never add the archive or a witness's private brief to a successor's prompt.

## Tests to add

| Case | Expected result |
| --- | --- |
| Same action via text, native tool and scripted Husk | Identical cost and world state. No browser, audio device or live key required for resolution. |
| Speech alone, nonsense, template echo, wrong direction, unknown verb, exhausted completion | Each spends exactly one move. No invented action. A failed move leaves the location unchanged. |
| One request retried after a network failure, duplicate click | One witness input and at most one resolved turn. Pinned model does not silently change. |
| Hidden item named before discovery, unreachable bell, two similar objects | No remote manipulation or hidden inventory leak. The smaller bell can be addressed independently. |
| Budget reaches three, one and zero, or departure uses the last move | Warnings appear once. Exactly one ending and one opportunity to inscribe. |
| Zero, nine, ten and seventeen inscriptions with blank lives interleaved | Chronological, unsigned recent ink includes at least the latest ten when present. Full export remains intact. |
| Two lives, one decoy secret in each private channel | Successor sees ink and any allowed trace. Prior dialogue, model names, last words, private notes and flags are absent unless deliberately quoted in play. |
| Reload after death, timeout during curtain call, export an older save | No lost or duplicated life, no silent overwrite of the prototype lineage. |

The current [smoke test](../test/smoke.mjs) covers the original route and some inheritance. Keep a baseline while adding the new tests. [lineage-report.mjs](../tools/lineage-report.mjs) matches old English phrases. Use structured outcome codes for new builds so a prose edit cannot make failures disappear from the statistics.

## Distribution boundary

The prototype can run locally with a developer key or with the offline Husk. A public build must exclude local config and secrets. The earlier release plan was a Cloudflare Worker with a protected shared key, per-visitor quota and a global daily ceiling, then an explicit bring-your-own-key option when exhausted. Recheck that plan before release. The self-contained itch.io package includes code, models and media. Live inference still requires a network connection. Asset-generation services have no runtime role.
