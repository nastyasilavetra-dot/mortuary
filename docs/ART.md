# Art, movement and sound

[Development plan](PLAN.md) · [Game design](DESIGN.md) · [Simulation](ENGINE.md)

## Daylight in the Mortuary

Begin in daylight. The opening can be bright enough to see a pale repair in a slab or the uneven stitching on a cuff. Leave deep shade under the arches. Someone outside has hung red cloth to dry. Through a gap in the gallery the tops of trees move in the wind. A dead horse is looking at you.

Keep the slight gothic fantasy in proportions, materials and customs. The setting is a working funerary complex with paths, gardens, animals and people who know their trades. Avoid the surreal administrative office, generic black leather fantasy costume, uniformly gloomy corridors and polished photographic concept art.

The references are a moodboard. Take the deep space of an architectural print, the strange colour separation of an old illustration, the scale of ornament on a garment, the intimacy of a 1990s dungeon crawler. An object seen close up can fill the screen for a moment. None of this requires copying a composition, recreating a particular game interface or putting a retro filter on everything.

## First shot to build

**Working study · Western Cloister.** See the [linen and bell test](ENGINE.md#one-turn-from-both-sides).

1. Frame the walk at an angle. A near stone rib cuts into the frame. Beyond it, a readable stretch of floor leads towards the garden. Light reflected off wet stone separates the horse's lower jaw from the shadow behind it.
2. The incarnation's hand enters to examine the linen. A few lines of ink turn around the wrist and disappear from view. A close shot can give the human time to read the same words as the model.
3. The horse inclines its head. The smaller bell comes within reach. When the cloth goes round it, leave that change visible in the wider shot.
4. Hold long enough for the human to decide how to answer. Let a breeze or a drip continue while inference is pending. No new action is implied by the wait.

This is a staging proposal. Keep the composition if it makes movement, distance and choice legible. Move the camera or simplify the set if another column swallows the jaw.

## How the image is made

- **Space.** Compose a few deliberate views. Build real geometry for floors, openings, steps, silhouettes that occlude actors and props that change hands. Use illustrated layers for distant gardens, architecture and sky. Inspect the view from each intended camera. A doorway needs a hole in the wall.
- **Characters.** Give the hero physical presence through movement and partial views. A hand, shoulder, footfall or reflection can carry an action. Keep the horse in the space with the protagonist. Use real pivots for the jaw and hanging fittings. Test a gesture before producing a full set of animations.
- **Light and colour.** Start with dirty ivory, bottle green, tarnished silver, muted pinks and blue-grey shadow. Try saturated blue cloth and small deep reds where the eye should pause. Test a light exterior and a shaded interior with the same object.
- **Print treatment.** Start from the horse viewer's Ink mode. It uses bands of colour, dark contours, grain and directional marks. Preserve readable edges in motion. Compare coarse and subtle settings at actual play size. Watch for crawling speckles, crushed shadows and unreadable fingers. Keep controls and readable text out of the post-process.
- **Skin.** Place changing text on close-up surfaces from the same inscription data the model receives. Use a readable text alternative for long lines and unusual scripts. Avoid baking permanent English words into the body mesh.
- **Interface.** The scene occupies the human's attention. Keep speech, silence, deliberate signals, who is awake, remaining time and the private archive accessible. Keep technical diagnostics outside the scene. An observer should know when the game is waiting for them.

## Horse study

The observer is an elongated ivory funeral-horse skull with an articulated lower jaw. The recognisable silhouette comes first. The horse may look attentive, vain or entirely absent depending on angle and timing. It needs no glowing eye animation to explain its attitude.

**Asset status on 26 December 2026.** These files were made in a separate study and are saved with the project owner's files. They are not in this repository. Locate by exact filename if you have access. A checkout alone can use a placeholder with separate cranium and jaw objects.

| File | Use |
| --- | --- |
| `Mortuary-Horse.html` | Standalone browser viewer with orbit, zoom, jaw control and Ink toggle. Compare the two treatments in motion. |
| `Mortuary-Ink.png` | Still of the experimental shader on the actual mesh. |
| `Mortuary-Horse.glb` | Simplified 104,289-triangle working mesh, separate Cranium and Mandible, ivory vertex colours. No animation clips. |
| `Mortuary-Horse-Source.zip` | Editable Horse.blend, original Tripo mesh, input reference, render, rebuild scripts and viewer shader sources. Also contains the asset-generation bridge code. Extract only what the game needs. |

The original Tripo H3.1 result used an open-jaw reference, editable parts and no textures. It had 24 pieces and 1,499,592 triangles. Much of the far side of the jaw was missing. The study mirrors the better side of both bones, simplifies the result and sets a provisional local X pivot. The viewer maps 0–14° opening to −8° through +6° relative to the authored pose. Check for intersections around the joint and small open edges. Try a lower-detail version at actual screen size before adopting this mesh for every shot.

The viewer uses Three.js r180. The prototype vendors r169. Use one compatible runtime and matching loader when bringing the asset into the scene. Ink lives in the viewer shader, separate from the GLB. Compare the imported result against the study and keep the source credit and licence record with any asset brought into the project.

**Proposed later fittings.** Model two slightly different brass bells, clappers and suspension cords separately in Blender. Try a narrow ultramarine velvet ribbon with embroidered stars. A single gold tooth is an open joke pending a good close-up. None of these additions is required to test the existing jaw or shader. Use simple bell proxies in the first interaction.

## Sound and agency

Two bells should be distinguishable by ear and by a short description. Give each a clear strike, resonant body and natural decay. Wrapping one changes its decay and attack. Check the result against quiet rain, cloth and the small sounds of movement. Test headphones, small speakers and muted playback.

An idle movement might occasionally provoke a very small involuntary ring. Try this after intentional signalling works. Keep its cause in the event record. Let the life hear the sound without telling it what the human meant. If players start treating silence as an unreliable control, remove incidental strikes from the first slice.

Use Web Audio for playback and spatial cues. Unlock audio on a human gesture. Describe consequential sounds to the incarnation even if the human has muted playback. Provide the observer with a visual or text equivalent. Start with environmental sound. A score is undecided.

## Originality and review

The remake needs its own character designs, customs, language, architecture and endings. Review the old world text, private brief, wake and death prose, model prompts, scripted replies, character art, interface labels, test strings and release copy together. Retire the borrowed human skull, faction and city names, cosmology and distinctive scenes. Changing the proper nouns alone leaves too much intact.

For each new asset record its source, author or generation method, edits, licence or permission and intended use before distribution. Do not ship the moodboard, raw generation bundles or credentials. Review the title again before public release.
