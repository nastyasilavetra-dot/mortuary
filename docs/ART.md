# Art, movement and sound

[Development plan](PLAN.md) · [Game design](DESIGN.md) · [Simulation](ENGINE.md)

## Daylight in the Mortuary

The [playable fourth study](../cloister/README.md) opens the arcade to daylight. Keep the negative space between strokes. Vary pressure on the near piers and let the steps fade into the paper. The lower walk, rushes and fountain ground the bench. One stream lands outside the rim on a pebble, a detail the incarnation can examine. The cloth moves in the breeze. Pause courtyard motion independently of turns.

Keep the menus at the edge of the image. Use one serif family, two sizes and regular and bold weights. Keep the controls in one ink. Reserve red text for failures and the last three moves. The open book belongs to the horse. Preserve both views during inference, cloth motion and handover.

Keep the slight gothic fantasy in proportions, materials and customs. The setting is a working funerary complex with paths, gardens, animals and people who know their trades. Avoid the surreal administrative office, generic black leather fantasy costume, uniformly gloomy corridors and polished photographic concept art.

The references are a moodboard. Take the deep space of an architectural print, the strange colour separation of an old illustration, the scale of ornament on a garment, the intimacy of a 1990s dungeon crawler. An object seen close up can fill the screen for a moment. None of this requires copying a composition, recreating a particular game interface or putting a retro filter on everything.

## The horse owns both views

Default to the horse's eyes. The incarnation is just outside the frame, with part of the robe and a working arm visible at the edge. Reverse over the incarnation's shoulder to see the horse. Keep the incarnation incomplete in both views. Switch freely, including during motion. There are no other camera positions, scripted cuts or object close-ups.

The current room keeps the horse in one place. Looking and switching views cost no moves and have no meaning to the incarnation. The eye view hides the skull and simplifies the suspension cord. The reverse shows the skull and the witness's signal. The shoulder can hide work on the bench. Check that the short observation and the cloth around the bell agree in both shots. Travel and deliberate signalling by turning remain open.

## How the image is made

- **Space.** Stage the scene for both horse views. Build real geometry for floors, openings, steps, silhouettes that occlude actors and props that change hands. Use illustrated layers for distant gardens, architecture and sky. Inspect the view from each intended camera. A doorway needs a hole in the wall.
- **Characters.** Give the hero physical presence through movement and partial views. A hand, shoulder, footfall or reflection can carry an action. Keep the horse in the space with the protagonist. Use real pivots for the jaw and hanging fittings. Test a gesture before producing a full set of animations.
- **Light and colour.** Start with dirty ivory, bottle green, tarnished silver, muted pinks and blue-grey shadow. Try saturated blue cloth and small deep reds where the eye should pause. Test a light exterior and a shaded interior with the same object.
- **Print treatment.** Use the painted maps in [the study](../cloister/README.md#pigments) for surface detail. Keep the horse viewer’s Ink mode as a reference for shading. It uses bands of colour, dark contours, grain and directional marks. Preserve readable edges in motion. Compare coarse and subtle settings at actual play size. Watch for crawling speckles, crushed shadows and unreadable fingers. Keep controls and readable text out of the post-process.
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

**Proposed later fittings.** Model two slightly different brass bells, clappers and suspension cords separately in Blender. Try a narrow ultramarine velvet ribbon with embroidered stars. A single gold tooth is an open joke pending a good close-up. None of these additions is required to test the existing jaw or shader. Use simple bell proxies in the first interaction.

## Sound and agency

If a second bell is added, the two bells should be distinguishable by ear and by a short description. Give each a clear strike, resonant body and natural decay. Wrapping one changes its decay and attack. Check the result against quiet rain, cloth and the small sounds of movement. Test headphones, small speakers and muted playback.

An idle movement might occasionally provoke a very small involuntary ring. Try this after intentional signalling works. Keep its cause in the event record. Let the life hear the sound without telling it what the human meant. If players start treating silence as an unreliable control, remove incidental strikes from the first slice.

Use Web Audio for playback and spatial cues. Unlock audio on a human gesture. Describe consequential sounds to the incarnation even if the human has muted playback. Provide the observer with a visual or text equivalent. Start with environmental sound. A score is undecided.

## Originality and review

The remake needs its own character designs, customs, language, architecture and endings. Review the old world text, private brief, wake and death prose, model prompts, scripted replies, character art, interface labels, test strings and release copy together. Retire the borrowed human skull, faction and city names, cosmology and distinctive scenes. Changing the proper nouns alone leaves too much intact.

For each new asset record its source, author or generation method, edits, licence or permission and intended use before distribution. Do not ship the moodboard, raw generation bundles or credentials. Review the title again before public release.
