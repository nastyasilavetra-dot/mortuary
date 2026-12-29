# Art, movement and sound

[Development plan](PLAN.md) · [Game design](DESIGN.md) · [Simulation](ENGINE.md)

## Daylight in the Mortuary

The [playable room](../cloister/README.md) takes its direction from the December references, especially the two-colour court with its impossible staircase and the island of bent bodies. Give a 1990s dungeon zine the light of high noon. Leave broad areas of white. Cut the shadows down to black. A few bands of dots should describe the volume of a bone.

Build the strangeness into the silhouette. Three fingers curl over the palm of a red stone hand. The other two hold open the passage at the top of the stairs. The pillars end in joints and the shroud has been pulled through a loop in its own crown. Keep the customs practical. The place has to work as a mortuary.

Keep the cord clear of the finger and sun in the opening frame. The strip, bell and splash must all read at playing size. Leave daylight behind a head bent over the water. The most interesting thing in the room may turn out to be a pebble.

Set the title in heavy condensed Archivo and let the body text open out. Use a deeper red on the right for the horse and blue quotations on the left for the incarnation. The visible result follows in black. Keep the reading column flat white. Preserve both views during inference, movement and handover. The cream background, hatching and ornamental fittings belong to the earlier study.

## The horse owns both views

Default to the horse's eyes. The shrouded shoulder, hood and working arm fill the right edge at the bench. The figure becomes small enough to see head to hem as it crosses the room. Reverse over its shoulder to see the horse. Switch freely, including during motion. There are no other camera positions, scripted cuts or object close-ups.

The current room keeps the horse in one place. Looking and switching views cost no moves and have no meaning to the incarnation. The eye view hides the skull and simplifies the suspension cord. The reverse shows the skull and the witness's signal. The shoulder can hide work on the bench. Check that the short observation and the cloth around the bell agree in both shots. The shoulder follows the walking incarnation. Turning the camera does not signal anything.

## Playable room · 29 December

[The horse and the pebble](CLOISTER.md) records the reading choices and scene checks. Type stays on the page, outside the WebGL print. Use the same type family for controls, records and replies. Keep the count, model and horse’s next action readily available. No ornamental status marks are needed.

The [routes](../cloister/places.ts) bend around the slab and step down onto the lower court. [Body motion](../cloister/movement.ts) follows a resolved exchange. The incarnation holds a look until its next choice, long enough to read and glance back. A reload restores that pose. The robe follows the torso, the arm reaches its contact point and the linen gathers off-centre between the fingers. The wet end hangs closer to vertical. On departure the last steps carry the figure behind the thumb. The visible forearm uses fragments of the current ten lines, with the whole text in Records.

The footsteps, cloth, water and two states of the bell use Web Audio. The pebble changes the landing height of the stray jet and the sound at that spot. A witness signal plays immediately. A retry never strikes twice. **Actions only** holds ambient motion. **Still frames** goes directly to the resolved pose. The initial choice respects reduced motion.

## How the image is made

- **Space.** Stage the scene for both horse views. Build real geometry for floors, openings, steps, silhouettes that occlude actors and props that change hands. Use illustrated layers for distant gardens, architecture and sky. Inspect the view from each intended camera. A doorway needs a hole in the wall.
- **Characters.** Give the hero physical presence through movement and partial views. A hand, shoulder, footfall or reflection can carry an action. Keep the horse in the space with the protagonist. Use real pivots for the jaw and hanging fittings. Test a gesture before producing a full set of animations.
- **Light and colour.** Coral, blue and near-black on white. Reserve coral for the linen, hand and sun. The colour of the type serves a different purpose, identifying who spoke. Darken both colours for reading.
- **Print treatment.** The [shader](../cloister/drawing.ts) reads lighting, surface, viewing angle and depth. A fixed grid of dots mixes each ink with black or white. Keep the pattern stable in motion and check that the water, fingers and damp fabric remain separate in shadow. Keep controls and readable text out of the post-process.
- **Skin.** Place changing text on close-up surfaces from the same inscription data the model receives. Use a readable text alternative for long lines and unusual scripts. Avoid baking permanent English words into the body mesh.
- **Interface.** The scene occupies the human's attention. Keep speech, silence, deliberate signals, who is awake, remaining time and the private archive accessible. Keep technical diagnostics outside the scene. An observer should know when the game is waiting for them.

## Horse study

The observer is an elongated ivory funeral-horse skull with an articulated lower jaw. The recognisable silhouette comes first. The horse may look attentive, vain or entirely absent depending on angle and timing. It needs no glowing eye animation to explain its attitude.

**Asset status on 26 December 2026.** These files were made in a separate study and are saved with the project owner's files. The source files are outside the repository. A lighter derivative is in the [cloister study](../cloister/README.md). Locate by exact filename if you have access. A checkout alone can use a placeholder with separate cranium and jaw objects.

| File | Use |
| --- | --- |
| `Mortuary-Horse.html` | Standalone browser viewer with orbit, zoom, jaw control and Ink toggle. Compare the two treatments in motion. |
| `Mortuary-Ink.png` | Still of the experimental shader on the actual mesh. |
| `Mortuary-Horse.glb` | Simplified 104,289-triangle working mesh, separate Cranium and Mandible, ivory vertex colours. No animation clips. |
| `Mortuary-Horse-Source.zip` | Editable Horse.blend, original Tripo mesh, input reference, render, rebuild scripts and viewer shader sources. Also contains the asset-generation bridge code. Extract only what the game needs. |

The original Tripo H3.1 result used an open-jaw reference, editable parts and no textures. It had 24 pieces and 1,499,592 triangles. Much of the far side of the jaw was missing. The study mirrors the better side of both bones, simplifies the result and sets a provisional local X pivot. The viewer maps 0–14° opening to −8° through +6° relative to the authored pose. Check for intersections around the joint and small open edges. Try a lower-detail version at actual screen size before adopting this mesh for every shot.

The viewer uses Three.js r180. The prototype vendors r169. Use one compatible runtime and matching loader when bringing the asset into the scene. Ink lives in the viewer shader, separate from the GLB. Compare the imported result against the study and keep the source credit and licence record with any asset brought into the project.

**Fittings.** The single bell has a moving clapper and two audible states. The embroidered ribbon, extra bell and gold tooth are shelved. Keep the mouth of the bell visible so the horse can tell when the linen has covered it.

## Sound and agency

If a second bell is added, the two bells should be distinguishable by ear and by a short description. Give each a clear strike, resonant body and natural decay. Wrapping one changes its decay and attack. Check the result against quiet rain, cloth and the small sounds of movement. Test headphones, small speakers and muted playback.

An idle movement might occasionally provoke a very small involuntary ring. Try this after intentional signalling works. Keep its cause in the event record. Let the life hear the sound without telling it what the human meant. If players start treating silence as an unreliable control, remove incidental strikes from the first slice.

Use Web Audio for playback and spatial cues. Unlock audio on a human gesture. Describe consequential sounds to the incarnation even if the human has muted playback. Provide the observer with a visual or text equivalent. Start with environmental sound. A score is undecided.

## Originality and review

The remake needs its own character designs, customs, language, architecture and endings. Review the old world text, private brief, wake and death prose, model prompts, scripted replies, character art, interface labels, test strings and release copy together. Retire the borrowed human skull, faction and city names, cosmology and distinctive scenes. Changing the proper nouns alone leaves too much intact.

For each new asset record its source, author or generation method, edits, licence or permission and intended use before distribution. Do not ship the moodboard, raw generation bundles or credentials. Review the title again before public release.
