# Review one face

## How a face is painted

Owner's rule, 2026-12-26:

| The face | Painted with | Steps |
| --- | --- | --- |
| A new face: an invented person with no picture to copy | Krea 2 | [A new face](#a-new-face) |
| A face copied from a reference picture | P-H3-Image | [A head from one reference photo](#a-head-from-one-reference-photo) |

Ask for good-looking people in every prompt that makes a person (owner, 2026-12-26).

Do not swap them. Every face sits on a Microsoft Rocketbox head (MIT), which
already talks and blinks. MetaHuman was tried and dropped the same day; its
[record](metahuman.md) is history, not a route.

Follow the [likeness guide](../../ai_automation/subtasks/_workflow_characters_people-and-animals.md#face-and-likeness).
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

## Copying a face from a reference

1. **Reshape a game head.** Use this first. A game head
   already talks and blinks. The steps are in
   [A head from one reference photo](#a-head-from-one-reference-photo),
   then:

   | Step | Tool in [tools-project/faces](../../tools-project/faces) |
   | --- | --- |
   | Front and side views of both heads | `look.py` |
   | Matching face points | `marks.py` |
   | Reshape and repaint the game head | `fit.py` |
   | Measured likeness, from two front pictures | `likeness.py` |

   Each tool explains its arguments at the top of its file. The noodle
   maker was made this way. The owner allowed reshaping existing cast
   heads on 2026-12-25.

   The route is young. Its first salon barber (2026-12-25, 35 minutes,
   branch `faces/barber-quick`) matched the photo from the side. From
   the front it had black eye sockets, flat grey closed lids, no teeth
   in the open mouth and a hair smear on the forehead, though its
   likeness score rose from 63.6 to 68.9. A second round found the
   causes. The eyes and teeth were in place but unlit, as on the present
   cast heads; a head with its own file now gets a little fill light.
   The lids took one flat colour; they now copy the cheek skin. After
   that round the front beat the present head and the side did not:
   smudged ears, blotches at the temple, sideburn and jaw, and creases
   so strong that he looked gaunt and painted. So after `fit.py`, always
   run the [in-game check](#check-in-the-game-before-replacing). A fault that
   comes from the tools is fixed in the tools, once, for every person.

   Give a person their own head file, as the salon barber and the noodle
   maker have. Many people share one cast head, so changing a shared
   head changes them all.

   The second route below is slower. It was tried on the barber. It
   scored 46.8 of 100 at best and took many hours. Its fit and portrait
   skin worked. Its rebuilt hair, eyes, lids and teeth did not. Borrow
   from it only when the quick route falls short:

   | Need | Tool |
   | --- | --- |
   | A closer fit to the head shape | `wrap.py`, then `apply.py` |
   | Skin from several pictures with evened light | `bake.py`, then `paint.py` |
   | Clean cut onto white | `matte.py` |
   | Its shared face mesh, once | `template.py`, then `template_data.py` |
   | Hair cut from a second head shape | `hair.py`, `hair_build.py`, `hair_paint.py` |
   | Lit pictures and expressions of its mesh | `render.py` |
   | Hair and cloth motion | [worn.ts](../../engine/worn.ts) |

   `hair_cards.py` scored worse than the plain hair cap and is not used.
   The barber head is not loaded by the game.
2. **Independent review.** Send matched angles and a short turn, blink
   and speech clip. Record the sources, best version, checker feedback
   and any painting settings in the CHARACTERS review.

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

## Painting a front portrait straight onto a game head

Tried on 2026-12-26 for Mei and the salon customer. It gave a closer likeness
than reshaping from a generated shape, in under a minute per face once there
is a portrait. It keeps the game head's depth and moves only the face's
outline and features.

1. `python tools-project/faces/own_head.py components/characters/people/people.glb stock.glb <person>`
2. `python tools-project/faces/front.py stock.glb head.glb <person> portrait.png face_landmarker.task`
3. `python tools-project/faces/finish_head.py head.glb <person>`

Weak points: the sides and back take one plain skin tone or hair colour taken
as black, so grey or white hair is not handled yet.

## A face for each person

A person needs no head file of their own. `tools-project/faces/pack.py` paints a new Krea portrait on their cast
head and keeps only a 1024 px picture and the moved points (about 0.14 MB), in `components/characters/faces/`.
`person(cast, { face: id })` wears it. People placed by furniture in Mei's building are named in
`tools-project/faces/seats-by-room.json`; run `node tools-project/faces/seats.mjs` on it after moving a seat.

- A face is fetched once its owner has been within 6 m and on screen for a second. Below high graphics the picture
  is halved. Low graphics keeps the cast's heads.
- Ask for black hair. Grey and white hair are still painted black.
- Render every new face on a head before keeping it: the flat picture hides white patches, stripes and dark necks.
- Then check in the game that it arrives. A studio render does not test which seat gets which face.

## Faults to check on every head

The owner found each of these by eye on 2026-12-26. Look for all of them, close
up, before showing a head. Compare with the reference and the present head.

| Look at | Views | Fails when | Usual cause and fix |
| --- | --- | --- | --- |
| Ears | side, three-quarter | pointed, stretched, or painted off the ear of the mesh | The fit warped the ear. `fit.py` now moves a cast ear as one piece; use the stock ear painting. |
| Sideburns | side, three-quarter | blurred or smeared | Side views pasted over each other. Use the stock head's hair painting there, tinted. |
| Hair | front, side, back | breaks, skin-coloured gaps, a join | The same fix. The hair must read as one piece. |
| Eyelids | blink | flat discs, dark patches or stripes | The game paints closed lids in `lids.ts`. The lid must match the cheek and keep a soft lash line. |
| Skin detail | front, close | no pores, freckles or wrinkles for the age | Repaint the portrait face close up (step 2 below). |
| Shine | front, side | glossy or waxy | Ask for matte skin and even out highlights before the edit. |
| Likeness and age | front, photo angle | gaunt, painted creases, another person | Baked shadows. Ask for flat light in the portrait. |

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

## Rebuild the original cast

These commands maintain the existing Rocketbox assets. Export custom heads
from their own Blender files as separate GLBs.

Run from components/characters/people in an isolated checkout. Use --guide-only to preserve the GLB. Keep the original avatar files local.

    blender -b -P people.py -- <avatar-folder> --guide <guide-folder> --guide-only
    blender -b -P people.py -- <avatar-folder>
    blender -b -P people.py -- <avatar-folder> --phone
    python phone.py

For Mum use --mum. For spare heads use --crowd. Keep both at High. Vite builds smaller variants. Run node tools-project/capture-cast.mjs from the project root for a studio comparison. Check shared changes on all affected characters. Leave unplaced faces pending.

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

## Painting tools

- New face: [krea.py](../../tools-project/faces/krea.py), over the guide views of
  `people.py`.
- Copied face: [h3.py](../../tools-project/textures/h3.py), with the reference as
  its second picture. If it reframes the face, mark matching points and bend the
  painting with `components/characters/people/align.py`. For a sculpted GLB head,
  `tools-project/textures/glb-face.py` draws the view and bakes the painting back.

## A head from one reference photo

The owner approved the look on 2026-12-24 (noodle maker, hairdresser and
customer). Use it when a person has a clear photo. Keep the photos, portraits
and drafts under `.local/`; they stay private. Run from the project root
with ComfyUI on port 8188.

1. Crop the face from the reference.
2. Ask P-H3-Image (`tools-project/textures/h3.py`) for a sharp front portrait
   of that person: whole head with a margin, even light, white background.
   Then repaint the face alone, cropped close and enlarged to 1536 px, and
   paste it back in the same place. Without this the skin comes out glossy and
   smooth, and the head copies it. Even out studio highlights before the edit,
   because an edit keeps the shine it is given. The prompt that worked
   (2026-12-26):

       Edit <Picture 1>. Give this man rough weathered skin like a labourer who
       has worked in the sun for twenty years: many freckles and brown sun spots
       on the cheeks and nose, large visible pores, deep fine lines across the
       forehead, crow's feet, creases under the eyes, blotchy uneven tan, black
       stubble dots. Completely matte, powder dry, no highlight anywhere. Raw
       close-up photograph on an overcast day. Same face shape, same eyes, nose
       and mouth positions.

   Change the age and work to suit the person. If a painted ear does not sit on
   the ear of the mesh, use the stock head's own ear painting, tinted to match.
3. `python tools-project/faces/cut.py portrait.png name-cut.png`. The
   background must be pure white, or the shape comes out as a slab.
4. `python tools-project/faces/shape.py name-cut.png name` shapes the head
   with Hunyuan3D 2.1. Try another seed if it is wrong.
5. `blender -b -P tools-project/faces/head.py -- shape.glb <full path>/name-cut.png <folder>/name3d`
   cleans the mesh, lays the portrait on the front and draws side and back guides.
6. `python tools-project/faces/sides.py <folder> name "who this is"` paints
   the guides.
7. Run step 5 again with `<full path>/name-v` as a fourth argument. Without the
   painted views the sides and back are smeared or bald.
8. Line the portrait up with the shape. Run `look.py` on `name3d.blend`, then
   `blender -b -P tools-project/faces/clay.py -- name3d.blend new.json clay.png`
   and `python tools-project/faces/line_up.py <folder> name face_landmarker.task`.
   Use `name-cut-fit.png` in place of `name-cut.png` and repeat step 7. Without
   this the painted nose can sit below the shaped one and the nose comes out flat.

The salon hairdresser was made this way on 2026-12-25. `own_head.py` copies the
fitted head into its own file, so only that one person changes. Its marks are in
[barber-points.json](../../tools-project/faces/barber-points.json).

If a painted side view puts an ear off the shaped one, mark both in
`<folder>/name-v-ears.json` and run `head.py` again (the format is in the file;
the hairdresser's are in
[barber-ears.json](../../tools-project/faces/barber-ears.json)). The game gives
an own head its own lid colour and a little fill light in the eyes and mouth.

Judge it close up from the front, side and profile.

### Finish the game head

1. `python tools-project/faces/own_head.py fitted.glb own.glb <person>` puts the
   one head in its own file.
2. `python tools-project/faces/finish_head.py own.glb <person>` seats the eyes,
   removes the old owner's tied tail and grows single hair strands from the hair
   painted on the scalp, as the cast has. Run it once on a fresh `own.glb`.

What a trial on the old resident of 8/F showed (2026-12-26, not in the game):

- H3 cannot paint a flat head map from the plain head layout. It returns a front
  portrait instead. Given a flat map that already has the features in place (the
  one `fit.py` makes), it keeps the layout and can repaint parts of it.
- The pasted side views left the crown patchy. The old head's own hair painting,
  turned grey, covered it. That step is not yet a tool.
- Still wrong: hair too thick for a close crop, a hard shelf under the chin, skin
  too orange and shiny, and a weak side view.

### Not done yet

- **Talking and blinking.** The game moves a face with the `aa` and `blink`
  shapes (`components/characters/people`). The new mesh is one closed surface
  with a painted mouth, so it has neither. `fit.py` reshapes a game head,
  which has both shapes, to the new head and repaints it; see
  [Choose the tool](#choose-the-tool).
- Join the head to the body, and size the textures for desktop and phone.
- Hair is lumpy where the hairstyle is complex.

## A child's head from a chosen portrait (Mei trial, 2026-12-26)

Preview only. Nothing is in the game. The owner has not accepted the face.

### Two approaches

| | Stock head, repainted | Portrait head |
|---|---|---|
| Shape | The game's head, pushed to match face points seen from the front | The 3D head Hunyuan3D made from the portrait |
| Depth of nose, lids, lips, cheeks | Mostly the stock head's | Taken from the portrait |
| Blink and talk | Kept | Lost; must be rebuilt |
| Owner's verdict | "looks like an alien, our approach isnt working" | "way better but doesnt look like her still"; looks older |

### What the trial showed

- A small distance between face points (under 1% of eye spacing) does not mean a
  likeness. It only measures where points sit from the front.
- Judge the face large, beside the portrait, in the game's shader. Small pictures
  and a flat preview hid bad eyes, lips and ears.
- On the stock head, moving points one by one made ragged lids and parted lips.
  Smooth moves over the stock head's own detail fixed both.
- Painting the eyes onto the stock eyeball lost the lid fold and gave a blank
  stare. The portrait head keeps them.
- Eye size drives age. In the portrait head the eye openings came out 17% less
  open and 6% narrower than in the chosen picture, and the face looked older.
  Measure both before showing a child's face.
- A depth map baked from the shape made creases under the eyes. Pores only was
  clean. The game does not read a separate shine map.
- Long hair as bare strands looks like wire. See-through locks look better, but
  are still a flat black mass with a jagged fringe.
- The old head scale for Mei, `bones.head.scale.set(.955, 1, .975)` in
  [people/index.ts](../../components/characters/people/index.ts), narrows any new
  head. Remove it when a new head goes in.
- Own hair with see-through texture needs `dress()` in the same file to keep
  `alphaTest`.

### Still to do

1. The eyes are now opened and enlarged to within 3% of the chosen picture,
   measured on the render. The owner has not judged this yet.
2. Give the portrait head blinking and talking.
3. Paint the sides, clean the neck join, improve the hair.
4. Put it in the game and check it there. Then the child's clothes of 1989-90.

The trial scripts and pictures are private, in `.local/mei4` and `.local/mei5` of
the `faces_metahuman_sonnet` worktree. They are not in git, so deleting that
worktree loses them. A rigged child head bought or made elsewhere (for example
with MakeHuman) is the other route the owner raised; none has been tried.
