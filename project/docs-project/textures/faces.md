# Faces

## Two ways to make a face

Owner's rule, 2026-12-26:

| The face | How it is made | Steps |
| --- | --- | --- |
| A new face: an invented person with no picture to match | Krea 2 paints it onto a Microsoft Rocketbox head (MIT) | [A new face](#a-new-face) |
| A face with a reference picture | A portrait head: its own 3D shape from the picture, with the picture laid on it | [A face with a reference picture](#a-face-with-a-reference-picture) |

There is no other way. Ask for good-looking people in every prompt that makes
a person (owner, 2026-12-26).

Follow the [likeness guide](../../../agentic_workflows/subtasks/_workflow_characters_people-and-animals.md#face-and-likeness).
Keep the fictional character recognizable. Use age-appropriate photos,
especially for Mei. Check who owns shared rig files before editing.

## Order of work

Owner's order on 2026-12-25: Mei first, then the people in the alley, then
the rest of the street. Mei is a 12 to 14 year old girl with long black
hair. Uncle Keung keeps his head. Characters in the Fable zone are not
part of this work; see [the cast split](../cast-split.md).

## Who keeps a face

Owner's rule, 2026-12-25:

- The present faces stay in the game. Some are good, such as the hawker
  at the Fable zone stall.
- A face belongs to one person. Where several people share a head, one
  of them keeps it and each of the others gets a face of their own.
  Prefer the person the head was first made for.
- Uncle Keung, the noodle maker and his two daughters keep their faces
  as they are. The second Keung figure at the north store gets a face of
  his own.
- A kept face is still queued for improvement. Score it in the game
  first, then fix its worst fault. Never swap it for a worse one.
- Before making a new face, write in the person's task which head they
  had and who keeps that head, so no face is used twice.
- Fable zone people are done by Claude Fable agents only. Kwong Wing
  people are done by that building's own model only.

## A new face

This is how the first cast was made. Run from the project root with ComfyUI on
port 8188 and the avatar files in `.local/rocketbox`.

1. Add the person to `PEOPLE` in [people.py](../../components/characters/people/people.py)
   with a head nobody else wears.
2. Write the flat guide views:
   `blender -b -P components/characters/people/people.py -- .local/rocketbox --guide .local/guides --guide-only`
3. Paint the front guide with
   `python tools-project/faces/krea.py .local/guides/name.png name-face.webp "who this is"`.
   The cast used strengths of 0.3 to 0.4. Higher strength moves the features.
4. Paint the whole unwrapped head the same way at a low strength (0.14 to 0.3)
   and save it as `name-skin.webp`.
5. Put both pictures beside `people.py`, rebuild, and
   [check in the game](#check-in-the-game-before-replacing). If the painting
   drifted, `align.py` bends it back using `name-marks.json`.

### One face per person on a shared head

A person needs no head file of their own. `tools-project/faces/pack.py` paints a new Krea portrait on their cast
head and keeps only a 1024 px picture and the moved points (about 0.14 MB), in `components/characters/faces/`.
`person(cast, { face: id })` wears it. People placed by furniture in Mei's building are named in
`tools-project/faces/seats-by-room.json`; run `node tools-project/faces/seats.mjs` on it after moving a seat.

- A face is fetched once its owner has been within 6 m and on screen for a second. Below high graphics the picture
  is halved. Low graphics keeps the cast's heads.
- Ask for black hair. Grey and white hair are still painted black.
- Ask for good-looking people, with soft flat light and matte skin.
- Render every new face on a head before keeping it: the flat picture hides white patches, stripes and dark necks.
- Then check in the game that it arrives. A studio render does not test which seat gets which face.

### Mei

Made this way on 2026-12-27, on Rocketbox's Female_Child_01. The picture
alone was not enough for a likeness; these were also needed:

- Guide: paint the blond hairline dark and remove the doubled brows. Add
  grain, then strengths 0.55 to 0.68 give a photograph, not a painting.
- Painting: take the painted fringe off the forehead, draw soft brows and
  take out some yellow before aligning.
- No `mei-skin.webp`. The old whole-head painting left mesh lines.
- `reshape` in people.py narrows the cheeks and jaw and shortens the chin.
  Compare face widths and heights with the chosen picture, not by eye.
- `mei-eye.webp` is her own hazel eye. `long_hair` hangs her hair and
  `fringe` draws her bangs. Her skin colour is set in index.ts.
- Speech and blink come from the cast head. Check both after any shape change.

The one-off painting scripts are not in git; they are in `.local/mei7` of the
`faces_metahuman_sonnet` worktree.

Open: the hair does not move in the wind, shows thin gaps at the shoulders
and looks flat; the hairline corners are soft wedges.

### Rebuild the cast

These commands maintain the existing Rocketbox assets. Export custom heads
from their own Blender files as separate GLBs.

Run from components/characters/people in an isolated checkout. Use --guide-only to preserve the GLB. Keep the original avatar files local.

    blender -b -P people.py -- <avatar-folder> --guide <guide-folder> --guide-only
    blender -b -P people.py -- <avatar-folder>
    blender -b -P people.py -- <avatar-folder> --phone
    python phone.py

For Mum use --mum. For spare heads use --crowd. Keep both at High. Vite builds smaller variants. Run node tools-project/capture-cast.mjs from the project root for a studio comparison. Check shared changes on all affected characters. Leave unplaced faces pending.

## A face with a reference picture

Owner's choice, 2026-12-26. Tried on Mei only, then dropped for her: she is
made as [a new face](#mei). Nothing from this trial is in the game.

| View | State |
| --- | --- |
| Front | Accepted by the owner: "almost like her, i can accept" |
| Side | Not accepted: distortion, pale cheek edges, poor hair |
| Blink and talk | Not built |

Keep reference photos and drafts under `.local/`; they stay private.

1. Take one sharp front picture of the person: soft even light, plain
   background.
2. Make a copy with the hair pulled back, for the shape only, with
   `tools-project/textures/h3.py`:

       Edit <Picture 1>. The same person with exactly the same face shape,
       eyes, nose and mouth. Hair pulled back tight into a low bun, forehead
       and ears clear. Head and neck, facing straight ahead, soft flat even
       light, pure white background.

3. Shape the head from that copy: `tools-project/faces/cut.py`, then
   `shape.py` (Hunyuan3D 2.1), then `head.py` in Blender. Try up to three
   seeds and keep the best.
4. Scale the head to the game body. Move its face points to match the
   picture, in small smooth steps.
5. Look at the grey head from the front, 45 degrees and the side after every
   change. A hard edge or a sharp falloff in a move tears the cheek.
6. Lay the picture onto the face from the front. Take the forehead under a
   fringe from the tied-back copy.
7. Hair and collar can be a flat layer cut from the picture. It holds only
   when the person is faced, so it must fade as the view turns.

What the Mei trial showed:

- Judge the face large, beside the picture, in the game's shader. A small
  distance between face points does not mean a likeness.
- Use a long lens for comparisons. A close camera makes a face look long.
- Eye openings drive age. Measure them before showing a child's face.
- Hair made from bare strands or flat strips has been rejected.

Still to do:

1. Fix the side view and make hair that holds from all sides.
2. Add blinking and talking.
3. Clean the neck join, put the head in the game and check it there.

The trial scripts are not in git yet. They are in `.local/mei4` and
`.local/mei5` of the `faces_metahuman_sonnet` worktree, so deleting that
worktree loses them.

## Check in the game before replacing

1. Capture the new head in its place in the game: front, the reference
   photo's angle, a blink and an open mouth, close enough to talk to.
2. Capture the present head from the same cameras.
3. Look at both. The eyes must show whites and irises. Closed lids must
   match the skin beside them. Teeth must show in the open mouth. No
   hair colour on the skin, no gap at the neck.
4. Add the side view to both sets. Check the ears, temples, sideburns
   and jaw for smudges and blotches, and that folds in the skin are no
   stronger than in the reference.
5. Merge to main only when the new head looks better from the front
   and the side. Otherwise keep it on a branch and fix the worst fault.
6. Put both sets of pictures on the review page.

## Faults to check on every head

The owner found faults like these by eye on 2026-12-26. Look for all of them,
close up, before showing a head. Compare with the reference and the present
head.

| Look at | Views | Fails when |
| --- | --- | --- |
| Ears | side, three-quarter | pointed, stretched, or painted off the ear of the mesh |
| Sideburns | side, three-quarter | blurred or smeared |
| Hair | front, side, back | breaks, skin-coloured gaps, a join, flat strips |
| Cheeks and jaw | three-quarter, side | tears, folds or a pale edge |
| Eyelids | blink | flat discs, dark patches or stripes |
| Skin detail | front, close | no pores, freckles or wrinkles for the age |
| Shine | front, side | glossy or waxy |
| Likeness and age | front, photo angle | gaunt, painted creases, another person |

## Rented workers
Rented workers do no face work for now. The brief
[characters-template.md](../../tools-project/rented-agents/tasks/characters-template.md)
tells them to wait. Faces are painted on this PC.

## What to change

1. **Shape.** Turn the grey head. Check eyelid thickness, cheek volume, lip edges and jaw movement. Keep the slight asymmetry that makes this face recognizable.
2. **Skin.** Save the original for [comparison](#how-to-test-skin). Check colour, relief and shine separately.
3. **Eyes.** Give the cornea moving reflections and the lower lid a narrow wet edge. Aim both eyes at the listener. Include small glances, uneven pauses and blinks that close faster than they open.
4. **Expression.** Follow the Fish Audio expression field from the story through game/dialogue/index.ts to the rig. A voice tag alone cannot animate a face. Blend brows, cheeks, lids and lip corners into each reaction. Compare Keung's concern near the candle with his warmth during the handoff. Keep tags out of subtitles.
5. **Speech.** Check mouthAt in mouth.ts against the audio clock in index.ts. Lips meet on M, B and P. The jaw opens on vowels and cheeks follow. Stop naturally on interruption. Keep inner thoughts silent on the lips.

## How to test skin

Keep the same face and turn it under a fixed light. A freckle should stay flat. A pore should catch light differently as the head turns.

| Map | What the game uses | What to test |
| --- | --- | --- |
| Colour | The front painting blends into the head wrap. | Check identity, skin tone and seams at the hairline, ears and neck. |
| Normal | Bake from the custom sculpt. The original cast uses Rocketbox normals. The shader adds pores and expression folds independently of colour. | Check that a painted spot stays flat under side light. |
| Roughness | Each character has a generated map for cheeks, forehead, nose, lips and lids. | Try sharper highlights on the nose and softer ones on the cheeks. Keep the eyes and hair separate. |

Glossiness and roughness describe the same control in opposite directions. For a matching linear gloss map, use `roughness = 1 - glossiness`. Store only roughness for the game. Dark areas look glossy and bright areas look matte.

Keung's source has a specular image, which describes reflection strength. It has no separate gloss map. Use the specular image only as a guide to where shine might vary. Simply inverting it cannot recover measured roughness.

1. **If you painted the skin**, [screen each candidate](common.md#check-a-painting). Compare it with the original using the same pose, camera, lighting and material settings.
2. **Test relief and shine.** Use the same chosen painting within this comparison so you can see what each map changes. Try normals alone, roughness alone and both together. You can revise the painting and repeat the comparison.
3. **Check in play.** Confirm the maps reach the game. Turn the head, blink and speak in daylight and at night on High, Mid and Low. Keep the version that looks better in motion and preserves the character's identity.

## Check eyes and hair separately

1. **Eyes first.** Keep the skin fixed. Check that the iris can be seen around the pupil. Test a smooth reflective cornea and a thin wet lower lid. Move the light. The reflection should move across the eye and disappear behind a closed lid.
2. **Hair next.** Inspect the forehead, temples and crown against light and dark backgrounds. Break up the solid edge with fine grey strands that follow the growth direction. Keep skin sheen off the scalp hair. Watch for flicker on Low.

## Test in game

Compare calm and emotional lines in Cantonese, English and Tagalog. Record line IDs, cues and timecodes. Match A/B audio. Show a turn, blink, pause, speech and recovery in motion.mp4. For silent characters test the rig separately and show a real listening reaction. Follow tools-project/voices/README.md when replacing speech.

Frames: walk front threequarter profile night blink emotion speech low

Capture High at normal distance and normal conversation distance in daylight. Include frontal, three-quarter and profile angles, local night lighting, closed blink, peak emotional reaction and a consonant closure. Match the front pose on Low. Supply a matched short motion sequence for review as described in the shared guide. Use kind faces.

## Mandatory face criteria

- [ ] likeness - Follow the recorded likeness rule and match supported landmarks. Age, proportions and individual features survive the turn and lighting change. No identity drift, beauty filter or adult ageing on a child.
- [ ] anatomy - Cheeks, jaw, nose, ears and neck hold volume in profile with plausible asymmetry. Eyelids wrap the globe. Lip corners meet without gaps, teeth clipping or collapsed cheeks.
- [ ] eyes - Both eyes focus on the same plausible target. Moist lid margins, small gaze shifts, iris depth, sclera tint and moving catchlights read naturally. Lids close fully without frozen gaze or clockwork blinks.
- [ ] skin - Pigmentation, fine pores, roughness and soft light scattering suit the age and survive both lights. No wax, airbrushed cheeks, uniform pore noise, baked glints or harsh face-to-neck boundary.
- [ ] hair - Hairline, brows, lashes and sideburns follow growth direction. No helmet edge, grey cap, floating cards or shimmering transparency.
- [ ] expression - Point to a line and timestamp where the face anticipates, expresses and releases the Fish cue. Contrast another cue. No canned smile, mechanical brow loop or overacting.
- [ ] speech - Cite the audible closure and release time. Check lips, jaw and cheeks together on consonants, vowels and silence. No lag, clipping, frozen cheeks, sliding paint or lip movement during inner thoughts.
- [ ] tiers - Low retains identity, eye direction and lip alignment. The head remains grounded in the scene without special portrait lighting. Record the Mid check in run notes.

## Scene variants

Record sources, reused parts and the likeness rule. For supported adult
likeness, fit visible landmarks before binding the game head to the rig.
Compare at the photo angle with hair and hat on before skin work. Check
neck gaps, collar, cap shape, hairline edges and skin noise. Keep the
hidden helper inferred and the child fictional. Use scene-local files
and a separate GLB. Skin garments or attach moving pieces to bones under
a userData.live ancestor before static batching.
