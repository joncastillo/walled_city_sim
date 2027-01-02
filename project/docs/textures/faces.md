# Faces

## Two ways to make a face

Use the owner's cast rule from 2026-12-26 and the portrait selection
made for Mei on 2026-12-29. Ask for good-looking people in prompts
that make a person. Keep faces natural and age appropriate.

| Starting point | Method |
| --- | --- |
| Invented person without a picture to match | [Paint a cast head with Krea 2](#a-new-face) |
| Supplied or selected picture | [Fit the head to that portrait](#a-face-with-a-reference-picture) |

For a choice of original faces, [generate the portraits](#choosing-an-original-portrait)
before fitting. The selected one becomes the reference.

Follow the [likeness guide](../../../agentic_workflows/subtasks/_workflow_characters_people-and-animals.md#face-and-likeness).
Keep the fictional character recognizable. Use age-appropriate photos,
especially for Mei. Check who owns shared rig files before editing.

## Order of work

Owner's order on 2026-12-25: Mei first, then the people in the alley, then
the rest of the street. Mei is a 12 to 14 year old girl with long black
hair. Uncle Keung keeps his head. Characters in the Fable zone are not
part of this work; see [the cast split](cast-split.md).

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

## Choosing an original portrait

For a fresh selection like Mei's, start from the brief alone. Work on
the owner's PC with the local ComfyUI server. From `project/`, run
[the H3 command](../../tools/textures/h3.py) once per candidate.

    python tools/textures/h3.py --text-only --prompt "..." --size 1216 1344 --seed 702019

Describe one fictional person, age, features, hair, neutral expression,
soft light and an eye-level camera. Vary the identities and seeds. Keep
the framing comparable. Leave the starting head out of this step.
Save the numbered set, prompt, model, seed, size and workflow privately.
The command writes to `.local/h3/` by default.

Record the selection and distinguishing features with the task. For
example, `note TASK "Design H3 set A, portrait 3, same side part and ponytail"`.
Keep alternates separate. Use the selected picture to make fitting views.
For example, with the chosen picture saved locally as `chosen.png`, run

    python tools/textures/h3.py chosen.png --prompt "Edit <Picture 1>. Same person, neutral profile. Preserve hair and light."

Get a level front, both sides, three-quarter and back views as needed.
Mark generated views as inferred. Reject changes in age, features or
hair. Keep the original angle for comparison. A hair-free forehead is
a fitting aid only. Fit the [portrait head](#a-face-with-a-reference-picture)
and build the selected hairstyle on the rig.

## A new face

This is how the first cast was made. Run from the project root with ComfyUI on
port 8188 and the avatar files in `.local/rocketbox`.

1. Add the person to `PEOPLE` in [people.py](../../components/characters/people/people.py)
   with a head nobody else wears.
2. Write the flat guide views:
   `blender -b -P components/characters/people/people.py -- .local/rocketbox --guide .local/guides --guide-only`
3. Paint the front guide with
   `python tools/faces/krea.py .local/guides/name.png name-face.webp "who this is"`.
   The cast used strengths of 0.3 to 0.4. Higher strength moves the features.
4. Paint the whole unwrapped head the same way at a low strength (0.14 to 0.3)
   and save it as `name-skin.webp`.
5. Put both pictures beside `people.py`, rebuild, and
   [check in the game](#check-in-the-game-before-replacing). If the painting
   drifted, `align.py` bends it back using `name-marks.json`.

### One face per person on a shared head

For ordinary variants, `tools/faces/pack.py` paints a new Krea portrait
on a cast head and keeps a 1024 px picture and the moved points (about
0.14 MB) in `components/characters/faces/`.
`person(cast, { face: id })` wears it. In Mei's building, put the face ID
on the resident in the room's `items` list. For example,
`resident('family-home-reader', 'homeread', 5.7, 3.08, 'e', .36, .4)`
keeps the reader's portrait when the seat moves. Preserve the ID when moving
the seat or its room. From `project/`, run `node tools/faces/seats.mjs`
to refresh both coordinate lists for older records. Use `--check` to
verify the lists and the portrait files without writing them. Run `node tools/faces/residents-check.mjs`
to test the room builders with displaced and rotated seats.

- Ordinary variants load within 6 m after at least a second and 20
  frames in view. Mid and Low keep the fitted points and halve the texture.
  Children have separate rules under [Mei](#mei).
- Ask for black hair. Grey and white hair are still painted black.
- Ask for good-looking people, with soft flat light and matte skin.
- Render every new face on a head before keeping it: the flat picture hides white patches, stripes and dark necks.
- Then check in the game that it arrives. A studio render does not test which seat gets which face.

### Mei

The owner chose fictional portrait 3 on 2026-12-29. It was generated
from text alone with P-H3-Image. Portrait 8 was the second choice.
Use 3 for both the face and the hairstyle. Its seed was 702019,
size 1216 x 1344, W4A8 weights and er_sde sampler. Keep the round cheeks,
natural nose slope, subtle freckles and upper eyelid fold. The owner
asked for an olive complexion after choosing the portrait.

The fitted head uses the cast skeleton and expression targets.
`components/characters/faces/face-mei.bin` holds the fitted head, eye
and mouth positions in cast vertex order. The 3072 px `face-mei.webp`
contains the colour, closed lids and brown irises. It is loaded with the
cast at full size on all tiers. Keep the vertex order when rebuilding
the base cast and copy the desktop head to the phone cast as described
in the [cast notes](../../components/characters/people/README.md).
The [lead rig](../../components/characters/mei/README.md) builds the
swept hair, loose strands and moving ponytail in the game.

The girl at the candy bench has her own H3 set. The owner chose number
8 (seed 873501), including the hair. It was generated from text. Fit
the neutral view and keep the deep side part, loose temple strands,
low tie and full cheeks. Her number 3 (fitBhigh5day) is reserved for a
different girl. Its fitted head and hair are at f58e2293b. Do not use
that spare for Mei or the girl at the bench.

Her texture and the shop child's load at 3072 px on High. The child
on the freezer wears a swept bun with loose hairs at the ear and nape.
Keep the cheek mark and the neutral portrait with the repaired forehead.
Check the bun from both sides, then run `node tools/motion/sweet-check.mjs`
from `project/` for the seat, contact and reach checks on all three tiers.

The reader, clinic child and
street boy still use separate 2048 px Krea portraits. All five load on
first close view and use 1024 px on Mid and Low. Their rigs are
configured before the room poses are applied. See `people/children.ts` for the fitted profiles,
`people/lid-shape.ts` and `people/lashes.ts` for the moving fold and lashes, and
`people/eyes.ts` for glances, blinks and reflections. The portraits
are at rest. The rig adds the expression.

Keep the colour of the brows and cheeks separate from their relief.
`people/fitted-skin.ts` filters the three Krea paintings in close views and
sets the warmth and brow strokes. Check the rim of each ear, then
follow the short cuts and the sweet wrapper's tied hair to the nape.
Turn the head both ways. A black patch at the collar can come from the
hair on the next part of the texture even when the edges meet.

After changing any of these six heads, hairlines or collars, run
`node tools/faces/shade.mjs` from `project/` to bake the six
`shade-*.bin` files. Run `node tools/faces/shade.mjs --check` to verify
the stored shading, neck joins at three turns and closed lids from
45 angles per character. For an individual assignment, add
`--face wrapping-girl` (or the assigned ID) to both commands. This
keeps the bake and the checks inside that character's files. Also
inspect the face at rest, in speech and under the room lights.

#### Earlier cast head, 2026-12-27

These notes describe the base mesh before the fitted portrait and
moving hair were added.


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

The base hair had gaps at the shoulders and no wind motion. The
lead now replaces it at runtime.

### Rebuild the cast

These commands maintain the existing Rocketbox assets. Export custom heads
from their own Blender files as separate GLBs.

Run from components/characters/people in an isolated checkout. Use --guide-only to preserve the GLB. Keep the original avatar files local.

    blender -b -P people.py -- <avatar-folder> --guide <guide-folder> --guide-only
    blender -b -P people.py -- <avatar-folder>
    blender -b -P people.py -- <avatar-folder> --phone
    python phone.py

For Mum use --mum. For spare heads use --crowd. Keep both at High. Vite builds smaller variants. Run node tools/capture/capture-cast.mjs from the project root for a studio comparison. Check shared changes on all affected characters. Leave unplaced faces pending.

## A face with a reference picture

Keep the reference, drafts and fitting views private under `.local/`.
Fit a neutral face. Use the current talking rig if its topology fits.
Match the skull, lid margins, eye depth, nose, cheeks, jaw and neck in
small steps. Move the eyes and mouth with the head. Keep their UVs,
weights and expression targets. Wrap colour to the ears and neck.
Match hands in the same light. Build hair with volume around the head
and attach loose lengths to the rig. Compare both profiles, the original
angle and the moving face. See [Mei](#mei) for a working example.

### Earlier custom head trial

The 2026-12-26 Mei trial below used a separate sculpt. It did not ship.
These results predate the fitted portrait.

| View | State |
| --- | --- |
| Front | Accepted by the owner: "almost like her, i can accept" |
| Side | Not accepted: distortion, pale cheek edges, poor hair |
| Blink and talk | Not built |

1. Take one sharp front picture of the person: soft even light, plain
   background.
2. Make a copy with the hair pulled back, for the shape only, with
   `tools/textures/h3.py`:

       Edit <Picture 1>. The same person with exactly the same face shape,
       eyes, nose and mouth. Hair pulled back tight into a low bun, forehead
       and ears clear. Head and neck, facing straight ahead, soft flat even
       light, pure white background.

3. Shape the head from that copy: `tools/faces/cut.py`, then
   `shape.py` (Hunyuan3D 2.1), then `head.py` in Blender. Try up to three
   seeds and keep the best.
4. Scale the head to the game body. Move its face points to match the
   picture, in small smooth steps.
5. Look at the grey head from the front, 45 degrees and the side after every
   change. A hard edge or a sharp falloff in a move tears the cheek.
6. Lay the picture onto the face from the front. Take the forehead under a
   fringe from the tied-back copy.
7. The trial used a flat layer for hair and collar. It only worked
   head on. Use it for a front comparison only.

What the Mei trial showed:

- Judge the face large, beside the picture, in the game's shader. A small
  distance between face points does not mean a likeness.
- Use a long lens for comparisons. A close camera makes a face look long.
- Eye openings drive age. Measure them before showing a child's face.
- Hair made from bare strands or flat strips has been rejected.

The trial lacked these steps.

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

The owner chooses each fictional portrait and hairstyle **here**. Follow
the [portrait handoff](../../../agentic_workflows/subtasks/_workflow_characters_portrait-handoff.md).
Run H3 and Krea locally. Keep Mei, Keung, the noodle family, the shop
girl with the cheek mole, personal photos and shared rig edits here.
Respect the [building assignments](../scene-workflow.md#splitting-work-across-rented-agents).
A different worker can fit another person only when parallel work is requested.

1. Claim the person. Record the approved source ID, age, hairstyle and
   traits in the design note. Confirm the person owns a separate face.
   Verify the worker can read the chosen revision on main. From `project/`,
   prepare one private [draft](../../tools/rented-agents/character_task.py).
   This example assumes a locally approved fictional portrait.

       python tools/rented-agents/character_task.py prepare family-home-reader --approved-fictional .local/chosen.png \
         --profile .local/profile.json --choice h3-A-3 --age 8 --keep "Side part and cheek mole" --fix "Check lid closure" --minutes 30

2. Inspect `.local/character-tasks/ID/portrait.zip` and its `batch.json`.
   They contain the selected pixels, task details and transfer instructions.
   Preparation sends nothing. Confirm the claim, design, budget and worker
   before placing that single batch in the private feeder queue. Never
   post the packet to the public task board. Keep only one active fit per ID.
3. The [brief](../../tools/rented-agents/tasks/characters-template.md)
   requires a detached worktree. Only the person's existing face files can
   come back. Collect the private archive with `fleet.py collect` under
   `latest/out/shots/portraits/ID.zip`. A stopped fit needs local reissue.
   Collect the results before the machine retires.
4. Match `revision.json` to the sent packet and current design. Inspect
   the changed paths and run `git apply --check` on `candidate.patch`
   in an isolated checkout. Compare the seven sheets and repeat the
   [game checks](#check-in-the-game-before-replacing) here. Add the
   original to the guide locally. Record a missing view or stale base
   as pending. Submit with `present` and have an independent checker
   use `judge` before merging. Only passing rigs go to motion.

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

## Faces fitted after the first draw

Keep the head, eyes and mouth geometry marked `userData.live` before
`releaseGeometry` runs. On Mid, static normals and UVs leave memory after
upload. A later clone for the fitted portrait needs both. Check the first
view and the next few seconds. From `project/` run
`node tools/motion/waiting-check.mjs`. It warms up the cast, waits for
all three portraits and checks the woman's seated pose by the bed.

Mum and the barber use fitted heads with shared face and eye atlases.
Mum's blouse follows her skeleton with separate folds at the waist and
each sleeve. Run `node tools/motion/mum-check.mjs high mid low` for her
reading gaze, greeting, trip to the fridge, hand contact and return.
The test switches texture tiers in Chrome. Check a physical phone too.

## Check eyes and hair separately

1. **Eyes first.** Keep the skin fixed. Check that the iris can be seen around the pupil. Test a smooth reflective cornea and a thin wet lower lid. Move the light. The reflection should move across the eye and disappear behind a closed lid.
2. **Hair next.** Inspect the forehead, temples and crown against light and dark backgrounds. Break up the solid edge with fine grey strands that follow the growth direction. Keep skin sheen off the scalp hair. Watch for flicker on Low.

## Test in game

Compare calm and emotional lines in Cantonese, English and Tagalog. Record line IDs, cues and timecodes. Match A/B audio. Show a turn, blink, pause, speech and recovery in motion.mp4. For silent characters test the rig separately and show a real listening reaction. Follow tools/voices/README.md when replacing speech.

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
