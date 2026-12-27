# Mortuary · Development plan

**27 December 2026 · First playable cloister · First playable slice in seven days**

A model wakes on a slab with someone else's advice written on its arms. It can spend its short life trying to leave, asking the horse questions, or investigating a noise under the floor. At the end it has 140 characters to tell the next occupant of the body whatever it thinks was worth knowing. The horse has been there for every life. A human plays the horse.

**The first thing to prove is the handover.** Can we watch one model spend a scarce turn on something unexpected, see what it chooses to write, and then watch a different model decide what to make of it? A beautiful room and a working escape route alone won't tell us that.

## Where to resume

| Status | Evidence or next move |
| --- | --- |
| Working prototype | [Baseline at 3a64d0b](https://github.com/nastyasilavetra-dot/mortuary/tree/3a64d0b2eb6e199f610fa226690df07baa766316). Eight rooms, an outside scene, a scripted Husk, live OpenRouter path, life cycle and local lineage. The old cast and setting are being retired. |
| Western Cloister II · 26 December | [Second room study](https://github.com/nastyasilavetra-dot/mortuary/tree/b37d765ce5a8512f595ce7bbe2be18490779e449/cloister) in [PR 2](https://github.com/nastyasilavetra-dot/mortuary/pull/2). Revised the same room with a bare interior, painted stone, bone and linen, and a reverse over the incarnation's shoulder. [First version](https://github.com/nastyasilavetra-dot/mortuary/tree/75e5678e5bec9115737b70efac9ae80cd5866a26/cloister) retained for comparison. |
| [Playable Western Cloister IV](../cloister/README.md) · 27 December | [PR 3](https://github.com/nastyasilavetra-dot/mortuary/pull/3) integrates Study IV's open arcade, fountain, ink and both witness views with the [life engine](../life/README.md). Build and run from the root as in the [README](../README.md). Mortuary-Live.html runs the Husk offline or named free models through an in-game OpenRouter picker. The local server uses configured text models and SQLite. |
| Player decisions | Start is silent. The model sees the world and moves first. The horse sees each public attempt and its result, including failures. The private World brief, current transcript, tattoos and full archive are available immediately. Defer gradual disclosure. |
| Checks | Baseline smoke, strict TypeScript and 14 engine and room tests passed. Played two offline lives plus a successor in Chromium, checked both cameras, the fountain against the observation, silence, refusals, ringing before wrapping, muffled ringing, export and mobile layout. Tested the 3D client with a local provider double, interrupted inference, reload, retry and a different successor. Relayed two browser turns through the authenticated OpenRouter connector to Nemotron 3.5 Lightning. Its attempt to examine the linen by location is now covered by a regression test. Verified the public model catalogue separately. A direct browser request with a personal key remains untested. |
| Next | Run a full handover with two named models through the 3D menu. Compare a silent horse with a misleading one. Check whether the human can follow long exchanges and identify a charged failed attempt without leaving the scene. |
| Later | Decide how to stage departure and recognition. Add places and objects as needed. Keep the two camera positions. |

Read the relevant brief before picking up a task.

- [Game design and world](DESIGN.md) owns the roles, rules, inheritance, places and unresolved design questions.
- [Simulation and model interface](ENGINE.md) owns state, information boundaries, turn resolution, persistence and tests.
- [Art, movement and sound](ART.md) owns the visual direction, camera, asset pipeline and scene checks.
- [Thirteen lives](LIVES.md) records what happened in the prototype. [August handover](STATE.md) is historical. Its geometry notes are still useful.

**How to read the briefs.** A decision is a constraint. A working choice is the proposed way to build this slice and can change with evidence. Examples give us things to test. They do not establish new lore, a compulsory puzzle or a production quota.

## Decisions to carry into every task

- The model is the protagonist. A human witness can help, ignore, mock or mislead it. Only the model chooses the body's actions.
- Each life starts in a fresh context. Keep the short budget, costly mistakes, unsigned inscriptions, at least ten recent readable entries when available, and a separate human archive.
- A text-only model can play the entire game. A sighted observer should see and hear the consequences of the same actions. No vision dependency.
- Build an original funerary world. Begin in daylight. Use the moodboard freely as aesthetic direction. The old programmatic-only art restriction has been retired.
- One week buys a small, responsive piece of that world. Budget for reuse of existing work. No additional paid services are required by the plan.

## Seven-day build order

Working schedule counted from implementation kickoff. Each row ends in something another person can run or inspect.

| Day | Work and dependencies | Exit check |
| --- | --- | --- |
| D1 | Run the [baseline commands](../README.md#running-the-prototype). Agree on the [one-turn example](ENGINE.md#one-turn-from-both-sides). Build one daylight cloister shot with a moving body fragment, horse and bell. Use placeholders where necessary. | A scripted action wraps linen round a bell. The next observation, visible cloth and muffled strike agree. Capture a normal-size frame and the turn record. |
| D2 | Connect the life loop to that scene. Implement the text path, one pinned model, speech and silence, a deliberate bell signal and the clock. Script a short test life too. | A text model acts in the scene. A failed attempt costs one move. Muting or skipping animation changes no outcome. |
| D3 | Join the Chapel of Waking to the cloister. Add wake, decline, death, inscription, curtain call and a second awakening. Preserve export. | Two consecutive Husk lives demonstrate inheritance and isolation. A reload after death recovers the lineage. |
| D4 | Write the [room interactions](DESIGN.md#one-week-geography), an optional way out, a recognition encounter and one irrelevant persistent detail. Add the other two locations only if the first pair works. | A direct departure and a life spent exploring can both end and pass on ink. Ignoring the encounter never blocks a successor. |
| D5 | Compose final shots for the chosen rooms. Replace the most visible placeholders, check the hinge, add small gestures, a distinct damped sound, readable body details and text. | A first-time observer understands who acts, what changed and how to reply or be silent. Verify at play size with sound off as well. |
| D6 | Run the [comparison sessions](#what-to-watch-in-playtests). Triage failed intents, missing world responses and misleading art. Test slow or failed inference. | Record concrete examples against the build and prompt version. Implement the highest-value missing interaction and add a regression case. |
| D7 | Freeze content, exercise both endings and a successor, verify the offline Husk and live path, package the browser build and write the handover. | Another person can run the slice from the package and reproduce the checks below. Record untested cases explicitly. |

**If time slips**, fold belongings into the chapel and defer the garden. Cut extra NPCs, new drift controls, detailed decoration and additional camera coverage before cutting the second life, a real detour or the text-only path. If live inference is unavailable, label the result a scripted preview and keep the live test open.

## What to watch in playtests

Run at least one pair of consecutive lives with different pinned models if available. For a separate comparison, start from copies of the same skin with the same opening and silent witness. Then vary one thing, such as a misleading remark. A drifting life is an optional comparison. Keep the selected and actually served models distinct in the record.

Look for a turn where a life gives up time to investigate something, asks the horse a question, changes course after a reply, or tests an inherited claim. Note the exact observation, attempted action, cost, result, inscription and successor's response. Record indifference and silence too. A small sample tells us what happened in these lives. It cannot establish a model's personality.

The original [playtest report](LIVES.md) found 57 unproductive turns in 209. Separate an interesting mistake from an action the world should have understood. A model that spends its final turn listening has made a choice. Treating every turn away from the exit as a failure would erase the behaviour we came to see.

## Slice acceptance

- [ ] A new observer can identify the live model or scripted fallback, their own role, and what death passes on before the first move.
- [ ] At least two connected places support a short route and an optional investigation. Both have visible consequences and equivalent textual evidence.
- [ ] Time can expire or a life can leave. Both reach the final inscription and optional private last word. A fresh successor can act on or ignore what was written.
- [ ] Tests cover charged failures, hidden knowledge, at least ten readable tattoos, persistence, and archive export. See [test cases](ENGINE.md#tests-to-add).
- [ ] Inspect the same turn in a human view and a model observation. Verify a real text-only session in addition to the Husk.
- [ ] The packaged slice uses original names, art and writing. It includes all static dependencies, no private credentials, and documented live inference requirements.

## After the slice

Use the exported attempts to choose the next objects and locations. Then consider deeper recognition rituals, more bodily access to older writing, additional observers' gestures, wider model support and the long geography in [Design](DESIGN.md). Public distribution work includes quota protection, a tested key fallback, mobile layout and an itch.io upload. Vision experiments can wait.

## Keeping this usable across chats

Update **Where to resume** and the relevant brief in the same change as the work. Record the date, what ran, the result, the next runnable task and any unresolved decision. A new chat should be able to start there. Link to the relevant commit or PR and give a stable asset filename. Keep private transcripts, account details and credentials out of this public repository.

When an experiment changes what a life can perceive or inherit, record the old and new behaviour, version the change and preserve earlier exports. Use Git history for superseded plans.
