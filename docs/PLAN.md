# Mortuary · Development plan

**29 December 2026 · Western Cloister · One-room playable slice**

A mind wakes beside a bench. Sometimes there is someone else’s handwriting on its arm. It can spend its short life leaving, asking the horse questions or investigating a small noise in the water. At the end it has 140 characters to tell the next occupant of the body whatever it thinks was worth knowing. The horse has been there for every life. A human plays the horse.

**The first thing to prove is the handover.** Can we watch one model spend a scarce turn on something unexpected, see what it chooses to write, and then watch a different model decide what to make of it? A beautiful room and a working escape route alone won't tell us that.

## Where to resume

Build [the Western Cloister](../cloister/README.md) with `npm ci --prefix cloister` and `npm run build --prefix cloister`. Open `cloister/dist/game.html` directly. The portable handoff is **Mortuary.html**. Keep it at the same path for an existing browser journal. In a new journal, begin with Husk. When it asks about the noise, type a reply and choose **Speak & ring**. This puts both voices, the sound and the visible action in one exchange. Stay silent through the bell experiment. Compare the inscription and the next awakening with [the recorded observations](CLOISTER.md).

| Area | Current position |
| --- | --- |
| Starting point | Local branch `work/cloister-presence` started at [56cc9dc](https://github.com/nastyasilavetra-dot/mortuary/tree/56cc9dc), the saved [pre-redesign snapshot](https://github.com/nastyasilavetra-dot/mortuary/tree/snapshot/cloister-live-before-ui-redesign) and [PR 3](https://github.com/nastyasilavetra-dot/mortuary/pull/3) head at review. [PR 1](https://github.com/nastyasilavetra-dot/mortuary/pull/1) and [PR 2](https://github.com/nastyasilavetra-dot/mortuary/pull/2) cover the plan and earlier studies. The [eight-room prototype](STATE.md) remains separate. |
| Interface | A white reading column beside the court. The horse's words and bell sit to the right in red, the incarnation speaks on the left in blue and the action follows in black. Position, quotation marks, wording and weight also carry the distinction. Records uses the same arrangement. |
| Room | Coral and blue with black shadows in hard daylight. A red sun and a stone hand above the stairs can be examined from any of the three places. The incarnation holds its gaze until the next choice. The long end of the cloth hangs from the fingers and falls differently when wet. The climb takes the figure through the opening. Both horse views work throughout. |
| Handover | Save `cloister/2`, prompt 4, protocol 1. A pending prompt-3 request retries with the old wording. The most recent ten nonblank marks survive unsigned. The set-down pebble is a physical memory experiment. Full history and private farewells belong to the human. |
| Evidence | 32 engine, room and route tests passed. All nine browser scenarios passed in Chrome, Firefox and WebKit. Checked 295 combinations of window size and state, both endings, the previous HTML's interrupted journal, a SQLite restart at farewell and the text layout without WebGL. The [playtests](CLOISTER.md) include paired five-move Nemotron openings with and without a question about the hand. |
| Next | Observe a first-time witness. Can they tell who said what after a combined reply and ring, identify what the figure is looking at and notice a failed move? Check whether they discover Records, the live selector and the surviving pebble. Repeat the hand question with a different model. A personal browser key and a physical phone remain untested. |

Keep the next iteration in this room. The [design brief](DESIGN.md) owns roles and inheritance, [simulation](ENGINE.md) owns the protocol and [art and sound](ART.md) owns the views and the printed scene. [Thirteen lives](LIVES.md) records earlier prototype behaviour. The original August [handover](STATE.md) is historical.

## Decisions to carry into every task

- The model is the protagonist. A human witness can help, ignore, mock or mislead it. Only the model chooses the body's actions.
- Each life starts in a fresh context. Keep the short budget, costly mistakes, unsigned inscriptions, at least ten recent readable entries when available, and a separate human archive.
- A text-only model can play the entire game. A sighted observer should see and hear the consequences of the same actions. No vision dependency.
- Build an original funerary world. Begin in daylight. Use the moodboard freely as aesthetic direction. The old programmatic-only art restriction has been retired.
- One week buys a small, responsive piece of that world. Budget for reuse of existing work. No additional paid services are required by the plan.

## Build order

The earlier [seven-day proposal](https://github.com/nastyasilavetra-dot/mortuary/blob/56cc9dc/docs/PLAN.md#seven-day-build-order) sketched multiple rooms. The current order is interface, spatial simulation, embodiment, first-room vocabulary, then systematic playtesting. A second room comes after that evidence. Recognition and witness testimony remain design questions. Neither is required to leave.

The foundation supports a standalone browser build, a SQLite server, an offline script, model adapters and a [local rehearsal](../life/README.md#rehearse-a-turn). To compare held poses without a key, rehearse `examine the linen`, `look between the fingers`, `take the linen`, `go to the fountain` and `wet the linen`. Compare the two views in full motion and with still frames.

## What to watch in playtests

Run at least one pair of consecutive lives with different pinned models if available. For a separate comparison, start from copies of the same skin with the same opening and silent witness. Then vary one thing, such as a misleading remark. A drifting life is an optional comparison. Keep the selected and actually served models distinct in the record.

Look for a turn where a life gives up time to investigate something, asks the horse a question, changes course after a reply, or tests an inherited claim. Note the exact observation, attempted action, cost, result, inscription and successor's response. Record indifference and silence too. A small sample tells us what happened in these lives. It cannot establish a model's personality.

The original [playtest report](LIVES.md) found 57 unproductive turns in 209. Separate an interesting mistake from an action the world should have understood. A model that spends its final turn listening has made a choice. Treating every turn away from the exit as a failure would erase the behaviour we came to see.

## Slice acceptance

| Check | Status |
| --- | --- |
| First-time reader can identify both roles, find a mind and explain inheritance | Screen and keyboard checks complete. Observe a new human next. |
| Travel and an optional investigation in one room | All six routes checked. The stone and water change together. |
| Departure, exhaustion, inscription, private word and successor | Exercised through the portable build and the local journal. |
| Refusals, privacy, ten marks, interruption recovery, archive export | Covered by [engine](../life/test.mjs), [room](../cloister/test) and [browser](../cloister/checks/browser.mjs) checks. |
| Human frame against a text-only request | Compared the stone hand, wet linen, water, gift and next awakening. Named free models received text through the connector in isolated runs. |
| Portable package | Embeds static assets. A live mind requires a connection and key. Check the original [horse asset terms](ART.md#horse-study) before public distribution. |

## After the slice

Use the exported attempts to choose the next objects and locations. Then consider deeper recognition rituals, more bodily access to older writing, additional observers' gestures, wider model support and the long geography in [Design](DESIGN.md). Public distribution work includes quota protection, a tested key fallback, mobile layout and an itch.io upload. Vision experiments can wait.

## Keeping this usable across chats

Update **Where to resume** and the relevant brief in the same change as the work. Record the date, what ran, the result, the next runnable task and any unresolved decision. A new chat should be able to start there. Link to the relevant commit or PR and give a stable asset filename. Keep private transcripts, account details and credentials out of this public repository.

When an experiment changes what a life can perceive or inherit, record the old and new behaviour, version the change and preserve earlier exports. Use Git history for superseded plans.
