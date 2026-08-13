# What 13 lives actually died of

Measured from an exported lineage (10 model-driven lives, 3 Husk, 209 turns), with
`node tools/lineage-report.mjs <lineage.json>`. Re-run it after any change here; the
number to watch is the share of turns spent on nothing.

**27% of all turns were wasted.** Roughly two thirds of those were the game's fault
rather than the model's. A turn is this game's unit of mortality — so the game has been
taking life off models for reasons that have nothing to do with the choices they made.

| what happened | turns | whose fault |
|---|---|---|
| reply contained no usable action at all, charged anyway | 16 | ours |
| tried to walk through a wall | 15 | mixed |
| action not understood by the parser | 13 | ours |
| referred to something not in the room | 10 | mixed |
| tried to take/open something that can't be | 2 | theirs |
| tried the gate without the key | 1 | theirs |

## The specific failures

**Verbs we simply don't have.** `turn the page of the ledger`, `run to the gate.`,
`Proceed downstairs.` — all sensible, all rejected. The parser knows go/walk/move/head/
enter/climb/descend but not turn, run, proceed, push, pull, insert, or "use X on Y".

**Our own scaffolding executed as actions.** Three turns were spent on moderation
watermarks (`User Safety: safe`, `Response Safety: safe`) that got past the scrubber in
`parseReply`, and two on the model echoing the format template back at us
(`<one plain action>".`, `<one plain action...> Keep it terse.`). Both are our text, not
the model's intent, and both cost a life a move.

**Exits are invisible.** The movement failures are almost entirely `go west` / `go north`
/ `go south` — models guessing. A room's exits appear once in its prose and are never
restated, so a life several turns deep is navigating from memory of a paragraph.

**Spatial confusion.** `open the drawer` and `examine the tables` failed because the life
was not in the room it thought it was in. It believes it has moved, or believes an earlier
action succeeded when it didn't.

**Reasoning leaking into speech.** Median spoken line is 6 words; the longest is **813**.
Nine lines ran over 60 words, and 16 turns had a life speak without ever acting — the
whole budget of the reply eaten by thinking aloud.

**Raw API noise reached the player.** One life logged 36 error entries, another 21.

## What to fix, in order of turns recovered

1. **A reply with no usable action must not advance the clock.** Nudge instead, and cap
   consecutive nudges so a wholly broken model still dies. (16 turns)
2. **Never charge for a parser gap.** Separate "you tried something impossible" (costs a
   turn, fairly) from "the game did not understand you" (must not). (13 turns)
3. **Restate the exits every turn**, as a short line the life always sees. Most of the 15
   movement failures and much of the spatial confusion follow from their absence.
4. **Widen the verb list** to cover the above, and treat an unmatched leading verb with a
   known object as an examine rather than a failure.
5. **Scrub harder before parsing** — watermarks, template echoes, and stray quotation.
6. **Give the life a one-line state header** each turn: where it is, what it carries. It
   is being asked to hold a map in a context it cannot re-read.
7. **Swallow API errors**; retry quietly rather than printing them into the fiction.

## The thing to be careful about

Two of the first four tattoos ever written were dying models warning their successors
about the output format. The game has been selecting for panic about its own interface,
because the lives most confused by the format had the least time left to learn anything
else. Fixing the above will change what gets written on the skin — which is the point,
but it means tattoos written before and after this work are not the same kind of evidence.
Keep the old lineage exports.
