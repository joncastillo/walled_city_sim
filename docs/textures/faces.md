# Review one face

Read [common instructions](common.md) first. Pick the named character or the next open face. Open components/characters/people/README.md. Preserve the fictional character's identity. Use age-appropriate photos, especially for Mei.

## What to change

1. **Shape.** Turn the grey head. Check eyelid thickness, cheek volume, lip edges and jaw movement. Keep the slight asymmetry that makes this face recognizable.
2. **Skin.** Use Krea on the matching face guide and wrapped skin map. Keep landmarks fixed. Put fine pores in normals and vary roughness across the nose, cheeks and lips. Check light through ears under backlighting. Verify the material in index.ts actually uses each map.
3. **Eyes.** Give the cornea moving reflections and the lower lid a narrow wet edge. Aim both eyes at the listener. Include small glances, uneven pauses and blinks that close faster than they open.
4. **Expression.** Follow the Fish Audio expression field from the story through game/dialogue/index.ts to the rig. A voice tag alone cannot animate a face. Blend brows, cheeks, lids and lip corners into each reaction. Compare Keung's concern near the candle with his warmth during the handoff. Keep tags out of subtitles.
5. **Speech.** Check mouthAt in mouth.ts against the audio clock in index.ts. Lips meet on M, B and P. The jaw opens on vowels and cheeks follow. Stop naturally on interruption. Keep inner thoughts silent on the lips.

## Rebuild and test

Run from components/characters/people in an isolated checkout. Guide export can also overwrite the GLB. Keep the original avatar files local.

    blender -b -P people.py -- <avatar-folder> --guide <guide-folder>
    blender -b -P people.py -- <avatar-folder>
    blender -b -P people.py -- <avatar-folder> --phone
    python phone.py

For Mum use --mum --phone. For spare heads use --crowd then python phone.py crowd. Check shared changes on all affected characters. Leave unplaced faces pending.

Compare calm and emotional lines in Cantonese, English and Tagalog. Record line IDs, cues and timecodes. Match A/B audio. Show a turn, blink, pause, speech and recovery in motion.mp4. For silent characters test the rig separately and show a real listening reaction. Follow tools/voices/README.md when replacing speech.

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
