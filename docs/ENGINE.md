# Simulation and model interface

[Development plan](PLAN.md) · [Game design](DESIGN.md) · [Art and sound](ART.md)

## Playable room · 27 December

[Run the cloister](../cloister/README.md) or use the [local API and text console](../life/README.md). The rest of this brief describes the earlier build and proposals for later work.

- [Room and protocol](../life/room.ts) use the existing cloister resolver for linen and bell facts. The first life begins in the cloister. Walking up the stairs is terminal. The horse is never a body controller.
- [Life engine](../life/engine.ts) builds the model request from a fresh projection each turn. Speech and one movement are separate. Plain SAY and DO lines are the only play protocol. Malformed input still consumes a turn. INK and LAST apply only after the ending.
- [Model adapters](../life/minds.ts) implement the Husk and chat completions. [Local server](../life/server.mjs) owns provider access and SQLite. [Tests](../life/test.mjs) exercise both the simulation and the HTTP boundary. The [portable game](../cloister/router.ts) can also request named free models directly from OpenRouter with a key held in page memory. The Husk works offline. A saved live context requests the key again on the next exchange. The browser journal and SQLite are separate.
- Unlike the original browser build, this experiment exposes exactly the latest ten non-empty inscriptions to a successor, keeps no physical traces, and never carries over an earlier conversation. Older exports remain separate. Save version cloister/1 uses prompt and protocol version 1.
- A failed opening request can be withdrawn via `cancelWake` only before a first move exists. A started life keeps its selected model. The parser permits whitespace between public fields and one folded SAY sentence followed by DO. Both forms appeared in the first live UI trial. The Nemotron 3.5 adapter requests reasoning effort none on OpenRouter after a 1,024-token reply budget yielded no public text.
- The [room menus](../cloister/play.ts) submit witness input and show every public attempt, including rejections. The renderer plays a new bell signal before moving the linen. Reload restores a pose without replaying the strike. The private book resides in the client. Opening it, looking or changing camera does not generate a model request.

Native tool calls, model drift, travelling to other rooms, and recognition remain open. A live trial exposed a compound noun the original parser missed. Keep the horse skull case alongside future regression tests.

## Source map

| Current file | What it does | First change to consider |
| --- | --- | --- |
| [world.js](../js/world.js) | Eight rooms, item aliases, self, escape endings and private skull brief | Separate observable facts, hidden conditions and witness-only text. Give locations and objects stable IDs. |
| [engine.js](../js/engine.js) | DOM-free Life, command parser, state changes, turn charge, ending | Keep resolution independent of rendering and inference. Resolve once and return consequences for both views. |
| [incarnation.js](../js/incarnation.js) | Prompts, SAY/DO parser, OpenRouter calls, model selection, scripted Husk | Separate transport, reply normalization and access to the world. Add a slice-specific Husk route. |
| [main.js](../js/main.js) | Human controls, message history, room changes, inscription and curtain call | Keep one orchestrator. Send a fresh observation every turn. Stop defaulting to drift when the free pool loads. |
| [lineage.js](../js/lineage.js) | Local storage, export, reset and all non-empty tattoos | Separate archived lives from the bounded view of the skin. |
| [scene.js](../js/render/scene.js), [rooms.js](../js/render/rooms.js), [skull.js](../js/render/skull.js) | Three.js scenes, dither pass and canvas skull | Keep room entry, beats and mood. Pass resolved object changes to presentation without feeding animation state back into the rules. |

The implemented build is plain JavaScript with a vendored Three.js r169. The proposed browser stack is TypeScript for the simulation and adapters, Three.js/WebGL with GLSL for the scene, Web Audio, and Blender to GLB for assets. Start at the observation and action boundary. Avoid making an all-at-once port a prerequisite for playing the first room. If a build step is added, document it in the README and bundle dependencies locally.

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
