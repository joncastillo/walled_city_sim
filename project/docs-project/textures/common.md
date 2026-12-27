# Start here for every visual pass

Make Kowloon in 1989 believable from Mei's walking height, up close and in motion. Read AGENTS.md. Run commands from the project root unless stated otherwise.

## Start with real photos

Find two real photos before you paint or model. Save them in .local/reviews/<id>/<attempt>/ and note the source, date and scale.

- **target.png** is the photo to match as closely as possible. Compare the outline, proportions, materials, colours, wear and surroundings from the same angle. Keep the details that make this particular place recognizable.
- **reference.png** is an independent check. Choose a different photograph of the same subject or material. Never reuse the source scan, another crop or a nearby video frame.

Use period Kowloon evidence for local details. Mark anything inferred. If a good reference is missing, leave the item pending. For fictional people, match the approved character design and use real photos to guide anatomy and materials.

Use these examples to judge the whole scene.

- [Koenji Station, Tokyo](https://github.com/norio/tokyo-platform) - compare scale, surface response, indirect light and detail that survives a moving camera. Inspect its [lighting implementation](https://github.com/norio/tokyo-platform/blob/main/scripts/bake.ts).
- [Sutro Baths, San Francisco](https://x.com/sharifshameem/status/2131470229683548483) and [reconstruction notes](https://github.com/flowith-ai/awesome-gpt-6.3-astra/blob/main/skills/gpt-6-3-astra-cases/recipes/sutro-baths-blender-6-3.md) - compare architectural proportions, historical evidence and coherent light across the room.

## Choose a task

Resume the assigned scene task.
For an [object pass](../../../agentic_workflows/subtasks/_workflow_refine_object-and-material-pass.md#object-realism-pass),
keep the same owner through modelling, materials and in-game refinement.
Use the [object](objects.md), [face](faces.md) or [lighting](lighting.md)
guide for checks and [review.md](review.md) for blind reviews.

## Coordinated passes (only when explicitly requested)

Follow the [parallel workflow](../../../agentic_workflows/subtasks/_workflow_shared_run.md#parallel-work)
and [Kowloon handoff](../scene-workflow.md#parallel-handoff). Work on
existing materials while geometry changes elsewhere. Wait for stable UVs
before a final wrap. Use the review rules for the requested mode.

## Create and place an object

- Put the model, local behaviour, index.ts and a short README in components/<category>/<slug>/. Use metres. Document the pivot, size and preview command.
- Place it in the relevant world/kowloon/ module. Check support, clearance and collisions. Give new objects a narration tag and lines in game/documentary/objects/<id>.json.
- Register every new object in the scene database, including placeholders. Give it a stable ID, source path, placement and guide. Group identical instances and list where to check them.

## Choose the tool

Start from an existing material in `public/surfaces`. Those have colour,
relief and shine, and are why the alley looks less like a game than the rooms.
Reference the files from the model. Do not pack copies into each model.
Use the [surface table](../scene-workflow.md#choose-the-surface) to pick code or P-H3-Image.

For a library map, use Poly Haven or ambientCG (both CC0). Read the terms
of any other source first. Never use a library map as it comes: tint it to
the 1989 palette and add wear in code per object. Make our own maps for
walls, floor tiles, painted doors and hessian. Record the source and
licence in [credits](../../materials/CREDITS.md).

For a new repeating wall, ground surface or tile, write or reuse a texture generator.
Set the pattern in metres. Build tile courses and grout from the same grid.
Place damp below a leaking pipe and chips along exposed edges. Bake costly
patterns once and reuse the maps. Keep a scan if it already
matches the reference and fits the phone budget.

Use P-H3-Image for distinctive artwork that code cannot capture well, such
as a carton illustration, a shop sign or a patch of peeling paint. It can
paint lettering and logos. Use period photos to check what belongs in the scene.

### Local ComfyUI setup

Place these files under your ComfyUI installation's `models/` folder:

    diffusion_models/p-h3-image_w4a8.safetensors
    text_encoders/p-h3-image_text_encoder_w4a8.safetensors
    vae/p-h3-image_vae_int8_convrot.safetensors

Open `http://127.0.0.1:8188` to check that ComfyUI is running. All agents
share its queue. Cancel only your own jobs.

For a torn poster, paint the artwork and lettering with P-H3-Image. Use a
procedural mask to cut away paper and reveal the wall beneath. Give each
poster a stable seed so its tears stay put. Follow the reference. A loose corner might lose a strip while the pasted centre stays intact.

Try one surface before extending it along the street. Compare the old and
new versions with the reference at the same scale and light. If the grout
is too wide, fix its width in the generator and check again. Repeat until
the finish matches up close and at walking distance. If progress stalls,
keep the best version and record the mismatch in the scene database. For a
phone optimisation, check texture memory and frame times on the affected
tier. A baked procedural map still costs memory at its decoded size.

**Photo trials.** Generate from the target photo. Save the independent photo for review.

Prepare a straight-on crop or UV guide. The [paint command](../../tools-project/textures/h3.py) rounds each side to a multiple of 32.

    python tools-project/textures/h3.py label.png --reference photo.png --source "Photo credit or URL" --seed 5 --prompt "Edit <Picture 1>. Match the faded printed paper in <Picture 2>. Keep all lettering, outlines and framing. Even light."

Compare the guide and output.png in the printed .local/h3 folder. Read settings.json to repeat the run. Hold the seed fixed when comparing prompts. Check outlines, text and colour drift. The command leaves installed maps alone.

**Painting a production map.** Start with a source image or UV guide. Describe the scale and wear. Ask for even light, keep shadows out of the colour map and protect seams and facial landmarks.

For repeating tiles, view the output repeated two by two and fix any visible seam before installing it. Use the correct UV guide for unique props and faces. Never tile them. Check that stains have not become dents in the normal map.

**Blender fixes physical shape and light.** Inspect the grey model first.

- Wrong silhouette, folds or contact? Fix the mesh or pivot. Edit simple procedural shapes in TypeScript. Paint cannot make a handle stand away from a door.
- Stretched checker squares? Correct the UV unwrap, seams and padding. Bake fine relief into normals when the silhouette already works.
- Sliding lips or broken eyelids? Check weights, bones and expression shapes. Preserve the existing rig on export. Fix playback timing in code.
- Light coming through walls? Check openings, wall thickness and [bake coverage](lighting.md#check-the-north-block). Run `npm run bake:room -- ROOM_FOLDER` to refresh a stale map in a room you own.

## Check a painting

The Codex or Claude Code session making the texture judges each painting. Stay in the same session.

1. View the guide, reference and output.png at full size. For repeating surfaces, view the two by two repeat too.
2. Score likeness, material, outline and lettering from 0 to 5. Give visible evidence for each score.
3. If a score falls below 4, change the prompt or seed and try again. Stop after three attempts and keep the best. Never invent a pass to keep a batch moving.
4. Record the scores, reasons, seed and file hash with the review. Keep private photo trials in `.local/h3`.

Try a passing painting in a test checkout. Inspect the normal and roughness maps under moving light. Give the checker matched in-game views. For formal review, include the artwork, report and changed maps in the [blind review](#run-the-judge) below. Use the checker feedback for the next edit.

## Make variants and device sizes

Check at least three placements of a repeating material together. Share the base maps. Vary tint, repairs or wear by position so each placement survives reload. Add a separate map when a distinctive mark still repeats in play. Inspect the group from both directions.

Name the source photo in the review log. Show the target beside each variant for independent scoring. Include all variants in the group capture.

For painted maps, make the High master first. Use 2048 px for shared tiles. Use 1024 for small surfaces when justified. Keep shared tiles in materials/painted. Store unique maps under the component's textures/ folder as prop-<slug>-<variant>-<map>.webp. Use lowercase letters, digits and hyphens. Pass the unique filename and imported URL to textureURL after quality selection.

Vite runs tools-project/texture_tiers.py to make [Mid and Low](quality.md) from each master. Restart after edits. Keep generated copies out of Git. Never repaint tiers separately. Players need neither ComfyUI nor Blender.

## Run the judge

This section covers formal independent review. For [visual refinement](../../../agentic_workflows/subtasks/_workflow_shared_checks.md#visual-refinement),
send matched views to the checker and follow the [Kowloon review instructions](../scene-workflow.md#asset-review).
Keep the technical checks below. Only an independent pass can establish acceptance.

Capture matching before/ and candidate/ PNGs under the attempt folder. Use every name on the guide's Frames line. Match camera, resolution, exposure, time, weather and pose. Confirm the target appears in the shot. Include matched motion.mp4 clips for faces, lighting and moving objects.

Use Python 3 and Pillow. Replace the example ID, guide, author and files. Include the source artwork and changed masters.

    $run = '.local/reviews/3/01'
    python tools-project/textures/review.py prepare $run objects painter1 .local/source.png materials/painted/painted-barecement-color.webp materials/painted/painted-barecement-normal.webp

Give a different reviewer only blind/, this guide and [review.md](review.md). The script randomizes A and B. The reviewer judges likeness, checks the photos are independent and fills in review.json. Then run the following command.

    python tools-project/textures/review.py check $run

Score each question from 0 to 5. Use 0 for missing evidence, 1 for broken, 2 for artificial, 3 for visible flaws, 4 for convincing and 5 for a close photographic match. The final score is the average times 20. Every score must reach 4 and the candidate must win. A tie, regression or doubt means retry in a fresh folder. The optional score.py measures tile similarity only.

## Finish

Run `npx tsc --noEmit`, `npx vite build` and `npm run check:seams`. Bake only rooms you own; `npm run build` rebakes every stale room in every building. Check ?textures=high, mid and low on desktop and phone. Record load sizes, performance and the Mid result. Commit changed lightmaps with their JSON. Recheck the merged scene.

The coordinator records the independent verdict, reviewer and evidence
in the scene reviews table. Keep blind packets private.
