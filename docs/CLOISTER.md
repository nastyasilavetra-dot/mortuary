# The horse and the pebble

[Play the room](../cloister/README.md) · [Development plan](PLAN.md) · 29 December 2026

A small question for the first minute of play. If someone spends a precious move picking up a pebble, can you see why they bothered, hear what changed and remember who put it there when the next occupant picks it up?

## Reading beside the scene

The first playable interface asked a reader to find the speaker, the outcome and the next control among competing labels. In this study the horse has a fixed view of the court and a separate column of type. Nothing has to remain readable over both a dark sleeve and a sunlit arch. On a narrow portrait screen the court sits above the text. At a short landscape size the two sit side by side.

[Inkle’s account of pacing dialogue](https://medium.com/@inklestudios/pacing-dialogue-5bd5a99bfc20) informed the unit of reading. A reply and a single visible act belong together. The model can ask about a noise before walking over to it. A detail discovered on arrival waits for the feet to arrive. The reader can linger or scroll back. A silent turn takes no extra line in the main account. The complete exchange, including silence, stays in Records.

[Taylor Wright’s work on the legibility of Disco Elysium](https://redlamp.org/work/disco-elysium/) informed the choice to test short and long replies across layouts and reading sizes. In the first pass, the reader still had to untangle the horse’s action, its words, the reply and the result. The next pass gives each a place in the exchange.

The horse speaks on the right in red. The ring follows on a line of its own, in a lighter weight. The incarnation answers on the left in blue quotations. A black sentence tells you what happened, with a separate cost on a failed attempt. A long letter from the horse wraps against a consistent inset. The reply stays in view. This arrangement carries through to Records. At rest the top of the account cuts between lines. Scrolling exposes the full text.

The [Xbox guidance on cues](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/103) informed the combination of position, wording and weight with colour. The [text](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/101) and [contrast](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/102) guidance prompted checks with larger type, muted sound and a stationary image. Default narration is 18–23 CSS pixels. The contrast against white measures 19.89 to 1 for narration, 6.29 for the horse, 8.46 for the incarnation and 7.62 for secondary text. These are sRGB colour calculations. The [Archivo](https://github.com/Omnibus-Type/Archivo) variable font and its SIL Open Font License travel with the standalone game.

Without WebGL the account takes a single centred column. The text attached to the canvas is also available in **Records → This life**. It describes the current position, linen, water and any visible stone. At the bench the sound is just a faint tick. The cause becomes clear down by the fountain.

## A check from both sides

| Moment | What a text incarnation can know | What the horse can verify |
| --- | --- | --- |
| New life at the bench | The bell and cloth are close. A faint tick comes from below. | A strip lies on the slab. The fountain is down two steps. |
| Examine the cloth and then the opening | A row of stitches marks one end of the strip. A thumb and forefinger touch above the stairs. | The head bends over the slab, then tips up towards the hand. The gaze holds while the horse reads. |
| Approach the fountain | A jet misses the rim and lands on a pebble. | A body goes around the slab and descends. The pebble sits under the outside jet. |
| Wet the linen | The strip hangs heavy. | The long end dips into the stray jet, darkens and falls closer to vertical. |
| Lift the pebble | The ticking stops. The working hand is occupied. | Fingers reach down. The pebble follows the hand. Water splashes on bare stone. |
| Give the pebble to the horse | The stone has been put down on the bench. | The stone is visible to the left of the linen. The horse has no inventory. |
| Ring with the linen on the bell | A dull tap is heard before the next action. | Pressing the button sounds the covered bell immediately. Even if the model removes the strip, the tap remains in the exchange. |
| Approach the opening, then walk through it | The first action reaches the foot of the stairs. The second ends the life. | There is a pause on the landing. The last steps take the figure out of sight between two stone fingers. |
| Wake again after leaving the stone | A flat pebble lies nearby. The current history is empty. | There is fresh linen, an uncovered bell and the same stone. The skin and Records let the human compare two different accounts. |

The pebble is an experiment in physical memory. It neither unlocks an exit nor certifies the truth of an inscription. Putting it back changes the sound. That is its entire reward.

## What the trials showed

The following are observations from development builds. They are too few to infer a model’s character.

**An entire silent life, prompt 2.** With bare skin and no intervention, Nemotron 3.5 Lightning spent all 25 turns examining the linen (18), bench (6) and horse (1). It left an inscription. A different free endpoint was unavailable before the first move. The interrupted opening could be withdrawn without losing the completed life. Nemotron 3.5 Super VL received the single unsigned line and an empty history, then looked at the skull. Its delayed answer was replayed against the identical saved opening request.

**A paired opening, prompt 3.** The earlier history repeated the room description on every turn. A shorter history now preserves the horse’s words and actual bell sound separately, the incarnation’s public words, attempt and result. The latest scene includes the previous outcome and consecutive repeats. We reused one identical first response from Lightning and changed the horse’s second-turn signal. In five moves a silent horse saw four actions toward the bell and one toward the linen. A horse that denied the water and blamed its bell saw two toward the bell and three toward the linen. One was an attempt to read the cloth. The room now answers that specific question. Neither sample established that the shorter history cured repetition.

**The stone hand, prompt 4.** Two five-move openings with `nvidia/nemotron-3.5-super-vl:free` began with bare skin and a shared first response. The model examined the red linen. In the silent run it took the linen, examined the bell, listened to the fountain and examined the skull. In the other the horse asked “What can you see between those two fingers?” The model answered “A black opening where the stairs end.” It examined the opening, picked up the strip, walked to the fountain and wet the linen. Every attempt resolved. Nine completions covered the two runs. We cannot infer that the question caused the detour.

Replaying the second sequence exposed two problems. The look upwards had already finished by the time a reader reached the end of the reply. The wet linen disappeared against the robe. The figure now holds its gaze, and the fingers gather the cloth off-centre, leaving a visible length to fall through the water. The local recording replays those replies with provider delays removed.

These trials relayed the browser’s messages through the authenticated OpenRouter connector to named free models. The browser transport was intercepted in a disposable profile. In a separate check the standalone page read the public catalogue directly in Chrome and offered 12 free text models on 28 December. No key accompanied that request. Availability changes. The personal-key browser path still needs an end-to-end run. Automated browser tests use local responses. The scripted Husk is explicitly labelled and cannot substitute for behavioural evidence from a live model.

**Reproduction.** The [room checks](../cloister/README.md#checks) include a full handover, recovery after a failed request, a long reply, a text-only life, export and both endings. A separate run spent 25 moves on the SQLite path, including wet linen, a stone on the first stair and a muffled ring. The server restarted between inscription and private farewell. A successor began with dry linen and only the public inscription.

All nine browser scenarios passed on Chrome, Firefox and WebKit with the launcher and file path adjusted. They include colour and placement checks in the account and Records, a pixel check for the strip moving from the slab to the bell, and a comparison of the hood before and after a reload. Even with motion off, controls wait for the new pose. A separate check installed the previous HTML, interrupted a request and replaced it at the same path. The retry matched the old request. The following move used the new description and the successor received only the public line.

Chrome passed 295 layout checks across 59 window sizes. Emulated touch runs on WebKit covered two lives at 390 × 844 and 320 × 568. The smaller view originally clipped the final line of the private word under a scroll fade. Tighter paragraph spacing keeps the two short messages together. A longer live reply can still scroll.

**Frame timing.** In one instrumented Chrome run on an Apple M1 with a 1440 × 900 window at 2× density, the room used a 942 × 842 drawing buffer. The first walk averaged 56.7 frames per second including startup. The return walk over the shoulder averaged 59.5. The 95th percentile frame intervals were 16.8 and 16.7 ms respectively. There was one long interval of 233 ms on the first walk. Idle drawing held at 20 frames per second and stopped in Actions only mode. Frame pacing on a physical phone still needs a check.

**Next observation.** Give a first-time witness the opening screen with no explanation. Watch whether they can tell who moves first, find a live model, notice the failed attempt and identify what the next mind can know. Repeat with the water audible and muted. Keep the second room out of that test.
