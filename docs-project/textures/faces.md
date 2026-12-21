# Review one face

Read [common instructions](common.md) first. Follow the [cast build instructions](../../components/characters/people/README.md#build-a-face).
Keep the assigned character through in-game review. Check ownership of
shared rig files and model exports before editing. Preserve the fictional
character's identity. Use age-appropriate photos, especially for Mei.

## Choose the tool

Follow the [likeness pass](../../ai_automation/subtasks/_workflow_people-and-animals.md#face-and-likeness).
Reuse the Rocketbox rig and the character's existing face. Use photos
to guide proportions and skin detail. Keep the high-resolution Blender
master separate from the runtime mesh. The existing High export uses
3072 px face colour and 2048 px head normals.

If the Blender result holds up in the dialogue camera, skip generation.
Otherwise use the [Krea guide export](../../components/characters/people/README.md#build-a-face)
for missing skin detail. Keep the best version and record the source
views, seed, strength and checker findings in the refinement task.

## What to change

1. **Shape.** Turn the grey head. Check eyelid thickness, cheek volume, lip edges and jaw movement. Keep the slight asymmetry that makes this face recognizable.
2. **Skin.** Krea and Blender are enabled. Use them to improve existing paintings or geometry without asking again. Save the original for [comparison](#how-to-test-skin).
3. **Eyes.** Give the cornea moving reflections and the lower lid a narrow wet edge. Aim both eyes at the listener. Include small glances, uneven pauses and blinks that close faster than they open.
4. **Expression.** Follow the Fish Audio expression field from the story through game/dialogue/index.ts to the rig. A voice tag alone cannot animate a face. Blend brows, cheeks, lids and lip corners into each reaction. Compare Keung's concern near the candle with his warmth during the handoff. Keep tags out of subtitles.
5. **Speech.** Check mouthAt in mouth.ts against the audio clock in index.ts. Lips meet on M, B and P. The jaw opens on vowels and cheeks follow. Stop naturally on interruption. Keep inner thoughts silent on the lips.

## How to test skin

Keep the same face and turn it under a fixed light. A freckle should stay flat. A pore should catch light differently as the head turns.

| Map | What the game uses | What to test |
| --- | --- | --- |
| Colour | The front painting blends into the head wrap. | Repaint either or both with Krea. Check identity, skin tone and seams at the hairline, ears and neck. |
| Normal | The base comes from Rocketbox. The shader adds pores and expression folds independently of colour. | Check that a painted spot stays flat under side light. |
| Roughness | Each character has a generated map for cheeks, forehead, nose, lips and lids. | Try sharper highlights on the nose and softer ones on the cheeks. Keep the eyes and hair separate. |

Glossiness and roughness describe the same control in opposite directions. For a matching linear gloss map, use `roughness = 1 - glossiness`. Store only roughness for the game. Dark areas look glossy and bright areas look matte.

Keung's source has a specular image, which describes reflection strength. It has no separate gloss map. Use the specular image only as a guide to where shine might vary. Simply inverting it cannot recover measured roughness.

1. **Compare paintings.** [Screen each candidate](common.md#check-a-krea-painting). Compare it with the original using the same pose, camera, lighting and material settings.
2. **Test relief and shine.** Use the same chosen painting within this comparison so you can see what each map changes. Try normals alone, roughness alone and both together. You can revise the painting and repeat the comparison.
3. **Check in play.** Confirm the maps reach the game. Turn the head, blink and speak in daylight and at night on High, Mid and Low. Keep the version that looks better in motion and preserves the character's identity.

## Check eyes and hair separately

1. **Eyes first.** Keep the skin fixed. Check that the iris can be seen around the pupil. Test a smooth reflective cornea and a thin wet lower lid. Move the light. The reflection should move across the eye and disappear behind a closed lid.
2. **Hair next.** Inspect the forehead, temples and crown against light and dark backgrounds. Break up the solid edge with fine grey strands that follow the growth direction. Keep skin sheen off the scalp hair. Watch for flicker on Low.

## Rebuild and test

Run from components/characters/people in an isolated checkout. Use --guide-only to preserve the GLB. Keep the original avatar files local.

    blender -b -P people.py -- <avatar-folder> --guide <guide-folder> --guide-only
    blender -b -P people.py -- <avatar-folder>
    blender -b -P people.py -- <avatar-folder> --phone
    python phone.py

For Mum use --mum. For spare heads use --crowd. Keep both at High. Vite builds smaller variants. Run node tools-project/capture-cast.mjs from the project root for a studio comparison. Check shared changes on all affected characters. Leave unplaced faces pending.

Compare calm and emotional lines in Cantonese, English and Tagalog. Record line IDs, cues and timecodes. Match A/B audio. Show a turn, blink, pause, speech and recovery in motion.mp4. For silent characters test the rig separately and show a real listening reaction. Follow tools-project/voices/README.md when replacing speech.

Frames: walk front threequarter profile night blink emotion speech low

Capture High at normal distance and normal conversation distance in daylight. Include frontal, three-quarter and profile angles, local night lighting, closed blink, peak emotional reaction and a consonant closure. Match the front pose on Low. Supply a matched short motion sequence for review as described in the shared guide. Use kind faces.

## Mandatory face criteria

- [ ] likeness - Match the photo's anatomy and the established fictional design. Age, proportions and individual features survive the turn and lighting change. No identity drift, copied likeness, beauty filter or adult ageing on a child.
- [ ] anatomy - Cheeks, jaw, nose, ears and neck hold volume in profile with plausible asymmetry. Eyelids wrap the globe. Lip corners meet without gaps, teeth clipping or collapsed cheeks.
- [ ] eyes - Both eyes focus on the same plausible target. Moist lid margins, small gaze shifts, iris depth, sclera tint and moving catchlights read naturally. Lids close fully without frozen gaze or clockwork blinks.
- [ ] skin - Pigmentation, fine pores, roughness and soft light scattering suit the age and survive both lights. No wax, airbrushed cheeks, uniform pore noise, baked glints or harsh face-to-neck boundary.
- [ ] hair - Hairline, brows, lashes and sideburns follow growth direction. No helmet edge, grey cap, floating cards or shimmering transparency.
- [ ] expression - Point to a line and timestamp where the face anticipates, expresses and releases the Fish cue. Contrast another cue. No canned smile, mechanical brow loop or overacting.
- [ ] speech - Cite the audible closure and release time. Check lips, jaw and cheeks together on consonants, vowels and silence. No lag, clipping, frozen cheeks, sliding paint or lip movement during inner thoughts.
- [ ] tiers - Low retains identity, eye direction and lip alignment. The head remains grounded in the scene without special portrait lighting. Record the Mid check in run notes.
