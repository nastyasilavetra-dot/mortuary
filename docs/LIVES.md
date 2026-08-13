# What 13 lives actually died of

Measured from an exported lineage (10 model-driven lives, 3 Husk, 209 turns), with
`node tools/lineage-report.mjs <lineage.json>`. Re-run it after any change here; the
number to watch is the share of turns spent on nothing.

**27% of all turns went on nothing.** The rule about who pays for that is settled — see
below — and it is not the one this file first assumed.

| what happened | turns |
|---|---|
| reply contained no usable action at all | 16 |
| tried to walk through a wall | 15 |
| action not understood by the parser | 13 |
| referred to something not in the room | 10 |
| tried to take/open something that can't be | 2 |
| tried the gate without the key | 1 |

Of these, only a small slice is unambiguously the game's defect: **3 turns** spent
executing a provider's moderation watermark (`User Safety: safe`) that got past the
scrubber, **2** spent on the model echoing our own format template back at us, and **~8**
on verbs the parser lacks (`turn the page of the ledger` is correctly formatted and
perfectly clear). Around **13 of 57**. The rest — producing no action, walking into walls,
believing it is somewhere it isn't — is the model, and whether the world should forgive
that is the open question.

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

## The rule, settled

**The world charges for everything. There are no exceptions, including for its own
defects.** A reply that produces no action spends a move. A reply eaten by 813 words of
reasoning spends a move. An action the parser has no verb for spends a move. The turn
budget IS the mortality — it stands in for a context limit — and a mind that spends its
output thinking instead of acting has spent that part of its life, which the game should
record rather than forgive.

The author's framing, which decides it: *"They can still make stupid decisions. I don't
think we need to be an insurance agency for them."*

Forgiveness would flatten every model toward equal competence — a weak one would get
unlimited retries until something parsed, and its 25 moves would become 25 *successful*
moves, which is not a life.

**But the world owes them room to act.** The obligation this creates is the opposite of
leniency: if the Mortuary is going to charge for everything, it must be rich enough that a
sensible action is usually a possible one. So the standing task is not to soften the
penalty but to widen the world:

> **Mine every lineage export for what lives TRIED to do, and build the good ones.**
> `turn the page of the ledger`, `run to the gate`, `proceed downstairs`, `press the key
> into the eye-shaped keyhole` — these are not errors, they are a specification, written
> by the only authors who matter here. Each export is a list of the affordances the world
> is missing. Add verbs, add objects, add responses; then charge full price for
> everything, without apology.

## The work

1. **Widen the world from the logs.** The standing task above: harvest attempted actions
   and objects from every export, implement the sensible ones. Start with turn, run,
   proceed, push, pull, insert, "use X on Y", and the eye-shaped keyhole as a thing that
   can actually be used.
2. **Stop executing our own scaffolding.** Moderation watermarks and echoed format
   templates must never become *actions* — not to refund the turn, which is still spent,
   but because running a provider's watermark as a move is the game hallucinating, not the
   model choosing.
3. **Restate the exits every turn**, as a short line the life always sees. Most of the 15
   movement failures follow from exits appearing once in prose and never again.
4. **Give the life a one-line state header**: where it is, what it carries. It is asked to
   hold a map in a context it cannot re-read.
5. **Swallow API errors**; retry quietly rather than printing them into the fiction.

## The thing to be careful about

Two of the first four tattoos ever written were dying models warning their successors
about the output format. The game has been selecting for panic about its own interface,
because the lives most confused by the format had the least time left to learn anything
else.

The first draft of this file treated that as noise to engineer away. It is at least as
likely to be the finding: these minds, given a short life and an interface, spend their
inheritance warning the next one about the interface. Smoothing the interface changes what
gets written on the skin — which may be right, but it is a decision about what the
experiment is for, not a cleanup. Lineages from before and after are not the same kind of
evidence. Keep the old exports.
