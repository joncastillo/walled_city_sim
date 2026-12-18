# Run one fictional face pass

Read [common instructions](common.md) first. Invoke with "Run docs/textures/faces.md for <character>". With no target take the first pending head. Work on one character at a time, even for shared atlas or eye changes. Recheck other users of shared materials before closing a grouped row.

## Assign the work to the right layer

Treat these as five linked tasks. A skin-only improvement can be recorded as a partial pass. Keep the face pending until all five hold up together. Keep character-specific edits in components/characters/people/ and verify the shared rig on the rest of the cast.

1. **Geometry.** In people.py and the source mesh, check the silhouette untextured. Give upper and lower lids real thickness against the eyeball, cheeks soft volume, lips a rolled edge and the jaw a believable hinge. Preserve small left/right differences from the design. Do not add random lopsidedness. Turn the head and inspect neutral, blink, smile and open jaw for intersections. Correct skinning and shape keys before painting over a defect.
2. **Skin.** Paint pigmentation in base colour. Put scale-appropriate pores in a fine detail normal and vary roughness across forehead, nose, cheek, eyelid and lip. Verify those maps survive export and are bound by the Head material in index.ts. Test subtle light scattering at thin ears and nostrils under backlight. Compare to a neutral side light. Avoid baked redness, waxy highlights and uniform noise. Preserve broad colour variation on Low even when fine detail is reduced.
3. **Eyes.** Align lids, iris and pupils at the resting gaze. Give the cornea a moving reflection and the lower lid a narrow moisture line. Keep the sclera shaded by the lid. Animate focus on the listener, brief glances and small fixations. Use natural pauses between blinks, faster closing than opening, and lid follow on gaze changes. Check that eyes neither drift apart nor stare through Mei.
4. **Expressions.** Trace the line's expression field from game/stories through game/dialogue/index.ts to the speaker's rig. The Fish Audio tag sets vocal direction. Carry its intent separately into the face controller. Keep it out of subtitles and mouth timing text. Map intent to brows, eyelids, cheek tension and lip corners with adjustable intensity. Blend in during anticipation and relax after the line. For Keung's candle warning use brief concern and a glance toward the flame. Contrast with his warm handoff. Avoid a fixed speaking smile or periodic brow sine wave. Inner thoughts must not move the mouth.
5. **Speech.** Use the playing audio clock and language-specific timing data in mouth.ts (mouthAt) and index.ts (say). Preserve expression while jaw opening follows vowels, lips meet on M, B and P, and cheeks respond to the jaw. Ease between mouth shapes and inspect teeth and tongue clearance. Return to rest on interruption. After replacing a recording, follow tools/voices/README.md, use Fish expression cues and regenerate lip timings.

## Diagnose before painting

1. Read components/characters/people/README.md and inspect people.py, index.ts and the actual loaded GLB. Record age, head proportions, hairline, eyelid shape and distinctive asymmetry. Keep Mei recognizably a child. Use age-appropriate real photographs for anatomy and light response. Preserve the fictional identity. Do not transfer an actor's likeness or use an adult skin reference for Mei.
2. Capture the baseline below. Inspect flat grey geometry, neutral diffuse skin and the final shader separately. Check profile, jaw, eyelid contact and mouth volume first. Correct shape errors in mesh or rig, alignment in UVs, highlights in materials and expression timing in animation. Log any issue beyond scope. Sharpening cannot repair these.
3. From components/characters/people run Blender with the existing avatar sources in an isolated checkout. The guide run can also write a GLB. Keep source FBX files and guides local. If missing, record the missing build input. Never claim a loose WebP changed the shipped character.

    blender -b -P people.py -- <avatar-folder> --guide <guide-folder>
    blender -b -P people.py -- <avatar-folder>
    blender -b -P people.py -- <avatar-folder> --phone
    python phone.py

For Mum use --mum --phone instead of the main cast builds. For spare heads use --crowd then python phone.py crowd. Apply the same group flags when exporting guides. See the component README for alignment. Check the generated files, size budget and all changed faces before staging.

4. Keep the guide landmarks fixed. Paint the wrapped <name>-skin.webp and front <name>-face.webp at compatible exposure. Align nostrils, lip corners, eyelid margins, ears and the jaw seam. Inspect the blend around the temples and hairline. Use separate material response for cornea, skin and hair.

Prompt example: "Preserve the guide's exact expression, proportions, age, eyelid folds and lip boundary. Neutral diffuse colour, subtle uneven pigmentation, fine vellus hair, soft transitions around nose and ears. Keep natural asymmetry. No catchlights, painted shadows, cosmetics, smoothing, embossed pores or invented facial hair."

5. Replay the same recorded line at matched timestamps, including silence before and after. Watch one full head turn, blink, lip closure and response to the listener. Use a temporary in-engine preview for an unplaced or silent character. Keep it pending until seen in its intended setting. Automatic approach must keep the normal camera.

For speaking characters test a calm and a contrasting emotional line in Cantonese, English and Tagalog. Record line IDs, exact expression cues, playback language and matched timecodes. Use the same audio for A and B. Include a blink, a pause, a head turn, speech and recovery in each motion.mp4. Give the reviewer the line intent without identifying the candidate. For a silent character use a temporary rig test and a real listening reaction. Keep test dialogue out of gameplay.

Frames: walk front threequarter profile night blink emotion speech low

Capture High at normal distance and normal conversation distance in daylight. Include frontal, three-quarter and profile angles, local night lighting, closed blink, peak emotional reaction and a consonant closure. Match the front pose on Low. Supply a matched short motion sequence for review as described in the shared guide. Use kind faces.

## Mandatory face criteria

- [ ] identity - Age, proportions and individual features survive the turn and lighting change. No identity drift, copied likeness, beauty filter or adult ageing on a child.
- [ ] anatomy - Cheeks, jaw, nose, ears and neck hold volume in profile with plausible asymmetry. Eyelids wrap the globe. Lip corners meet without gaps, teeth clipping or collapsed cheeks.
- [ ] eyes - Both eyes focus on the same plausible target. Moist lid margins, small gaze shifts, iris depth, sclera tint and moving catchlights read naturally. Lids close fully without frozen gaze or clockwork blinks.
- [ ] skin - Pigmentation, fine pores, roughness and soft light scattering suit the age and survive both lights. No wax, airbrushed cheeks, uniform pore noise, baked glints or harsh face-to-neck boundary.
- [ ] hair - Hairline, brows, lashes and sideburns follow growth direction. No helmet edge, grey cap, floating cards or shimmering transparency.
- [ ] expression - Point to a line and timestamp where the face anticipates, expresses and releases the Fish cue. Contrast another cue. No canned smile, mechanical brow loop or overacting.
- [ ] speech - Cite the audible closure and release time. Check lips, jaw and cheeks together on consonants, vowels and silence. No lag, clipping, frozen cheeks, sliding paint or lip movement during inner thoughts.
- [ ] tiers - Low retains identity, eye direction and lip alignment. The head remains grounded in the scene without special portrait lighting. Record the Mid check in run notes.
