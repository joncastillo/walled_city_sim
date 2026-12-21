# Start here for every visual pass

Make Kowloon in 1989 believable from Mei's walking height, up close and in motion. Read AGENTS.md. Run commands from the project root unless stated otherwise.

## Start with real photos

Find two real photos before you paint or model. Save them in .local/reviews/<id>/<attempt>/ and note the source, rights, date and scale.

- **target.png** is the photo to match as closely as possible. Compare the outline, proportions, materials, colours, wear and surroundings from the same angle. Keep the details that make this particular place recognizable.
- **reference.png** is an independent check. Choose a different photograph of the same subject or material. Never reuse the source scan, another crop or a nearby video frame.

Use period Kowloon evidence for local details. Mark anything inferred. Keep private photos local. If a good reference is missing, leave the item pending. For fictional people, match the approved character design and use real photos to guide anatomy and materials.

Use these examples to judge the whole scene.

- [Koenji Station, Tokyo](https://github.com/norio/tokyo-platform) - compare scale, surface response, indirect light and detail that survives a moving camera. Inspect its [lighting implementation](https://github.com/norio/tokyo-platform/blob/main/scripts/bake.ts).
- [Sutro Baths, San Francisco](https://x.com/sharifshameem/status/2131470229683548483) and [reconstruction notes](https://github.com/flowith-ai/awesome-gpt-6.3-astra/blob/main/skills/gpt-6-3-astra-cases/recipes/sutro-baths-blender-6-3.md) - compare architectural proportions, historical evidence and coherent light across the room.

## Choose a task

Resume the assigned [ledger item](pending.md).
For an autonomous [object pass](../../ai_automation/subtasks/_workflow_object-and-material-pass.md#object-realism-pass),
keep the same owner through modelling, materials and in-game refinement.
Use the [object](objects.md), [face](faces.md) or [lighting](lighting.md)
guide for checks and [review.md](review.md) for blind reviews.

## Coordinated passes (only when explicitly requested)

Follow the [parallel workflow](../../ai_automation/WORKFLOW.md#parallel-work)
and [Kowloon handoff](../scene-workflow.md#parallel-handoff). Work on
existing materials while geometry changes elsewhere. Wait for stable UVs
before a final wrap. Use the review rules for the requested mode.

## Create and place an object

- Put the model, local behaviour, index.ts and a short README in components/<category>/<slug>/. Use metres. Document the pivot, size and preview command.
- Place it in the relevant world/kowloon/ module. Check support, clearance and collisions. Give new objects a narration tag and lines in game/documentary/objects/<id>.json.
- Add every new object to pending.md in the same commit, including placeholders. Give it a stable ID, source path, placement and guide. Group identical instances and list where to check them.

## Choose the tool

For a new repeating wall, ground surface or tile, write or reuse a texture generator.
Set the pattern in metres. Build tile courses and grout from the same grid.
Place damp below a leaking pipe and chips along exposed edges. Bake costly
patterns once and reuse the maps. Keep a licensed scan if it already
matches the reference and fits the phone budget.

Use Krea for distinctive artwork that code cannot capture well, such as
a carton illustration or a patch of peeling paint. Set readable lettering
by hand. Use period photos to check what belongs in the scene.

### Local ComfyUI setup

Place these files under your ComfyUI installation's `models/` folder:

    diffusion_models/krea2_turbo_int8_convrot.safetensors
    text_encoders/qwen3vl_4b_fp8_scaled.safetensors
    vae/qwen_image_vae.safetensors

Start ComfyUI with the arguments below. Replace `<checkout>` with the
absolute path to the project. Open `http://127.0.0.1:8199` to check it
is running before starting a painting pass.

    --port 8199 --input-directory "<checkout>/.local/work/in" --output-directory "<checkout>/.local/work/faces"

For a torn poster, paint the artwork in Krea and set the lettering. Use a
procedural mask to cut away paper and reveal the wall beneath. Give each
poster a stable seed so its tears stay put. Follow the reference. A loose corner might lose a strip while the pasted centre stays intact.

Try one surface before extending it along the street. Compare the old and
new versions with the reference at the same scale and light. If the grout
is too wide, fix its width in the generator and check again. Repeat until
the finish matches up close and at walking distance. If progress stalls,
keep the best version and record the mismatch in the ledger. For a
phone optimisation, check texture memory and frame times on the affected
tier. A baked procedural map still costs memory at its decoded size.

**Private photo trials.** For personal, non-commercial experiments, you may generate from a target photo even when the project has not bought a publication licence. Record the source and any known terms. Keep the independent review photo out of generation. Keep inputs, outputs and comparisons local. Check the terms before sharing or shipping anything derived from the photo.

Prepare a straight-on crop or UV guide with both dimensions divisible by 16. Local ComfyUI must use .local/work/in and .local/work/faces on port 8199.

    python tools/textures/paint.py .local/reference .local/work --from-photo label.png --source "Photo credit or URL" --prompt "Faded printed paper in even light" --strength 0.25 --seed 5

Compare input.png and attempt-1/output.png in the printed .local/photo-trials folder. Read settings.json to repeat the run. Hold the seed and prompt fixed when comparing strengths. Check outlines, text and colour drift. This mode skips tiling and leaves installed maps alone.

**Painting a production map.** Start with a cleared source or UV guide. Describe the scale and wear. Ask for even light, keep shadows out of the colour map and protect seams and facial landmarks.

For repeating tiles, configure one key in tools/textures/surfaces.json. The script stages candidates under `.local/painting-checks` and leaves installed maps alone. Local ComfyUI uses port 8199, .local/work/in and .local/work/faces. With photo2.jpg in .local/reference, run the following command.

    python tools/textures/paint.py .local/reference .local/work gate

Record the prompt, seed, strength and size. Use the correct UV guide for unique props and faces. Never tile them. Check that stains have not become dents in the normal map.

**Blender fixes physical shape and light.** Inspect the grey model first.

- Wrong silhouette, folds or contact? Fix the mesh or pivot. Edit simple procedural shapes in TypeScript. Paint cannot make a handle stand away from a door.
- Stretched checker squares? Correct the UV unwrap, seams and padding. Bake fine relief into normals when the silhouette already works.
- Sliding lips or broken eyelids? Check weights, bones and expression shapes. Preserve the existing rig on export. Fix playback timing in code.
- Light coming through walls? Check openings, wall thickness and [bake coverage](lighting.md#check-the-north-block). Run `npm run build` to refresh stale maps in registered rooms.

## Check a Krea painting

The Codex or Claude Code session making the texture judges each painting. Stay in the same session. [judge.py](../../tools/textures/judge.py) coordinates the handoff without calling another model.

1. Start [portrait.py](../../tools/textures/portrait.py) or [paint.py](../../tools/textures/paint.py) as a background command and watch its output. The script waits up to 15 minutes per painting.
2. Open the printed attempt folder. Read `request.json`. View `guide.png`, the named painting and, for surfaces, `repeat.png`. Inspect fine detail at full size. Only use images cleared for this session. Leave restricted inputs unrated.
3. Copy the `response` object into a temporary file. Set `reviewer` to `codex` or `claude-code`. Keep the hash. Give each criterion a score from 0 to 5 and at least five words describing visible evidence. Rename the completed file to `verdict.json` in that folder.
4. Check the command output. If a score falls below 4, review the next seed in its new folder. Stop after three attempts. A timeout or invalid answer leaves the painting unrated. Never invent a pass to keep a batch moving.

Read each attempt's `judge.json` under `.local/painting-checks` for scores, reasons, seed and file hash. Private photo trials stay in `.local/photo-trials` and use one fixed seed. Picking an existing variant also gets one check.

The scripts leave game files alone. Try a passing painting in a test checkout. Inspect the normal and roughness maps under moving light. Compare the result in play with the previous version. For formal review, include the artwork, report and changed maps in the [blind review](#run-the-judge) below. In autonomous mode, record the in-game result as self-reviewed.

## Make variants and device sizes

Check at least three placements of a repeating material together. Share the base maps. Vary tint, repairs or wear by position so each placement survives reload. Add a separate map when a distinctive mark still repeats in play. Inspect the group from both directions.

Name the source photo in the review log. Show the target beside each variant and score each one. Include all variants in the group capture. Publish the comparison only when photo rights permit. Otherwise keep it local and publish game captures with attribution.

For painted maps, make the High master first. Krea tiles default to 2048. Use 1024 for small surfaces when justified. Keep shared tiles in materials/painted. Store unique maps under the component's textures/ folder as prop-<slug>-<variant>-<map>.webp. Use lowercase letters, digits and hyphens. Pass the unique filename and imported URL to textureURL after quality selection.

Vite runs tools/texture_tiers.py to make [Mid and Low](quality.md) from each master. Restart after edits. Keep generated copies out of Git. Never repaint tiers separately. Players need neither Krea nor Blender.

## Run the judge

This section covers formal independent review. For [autonomous realism](../../ai_automation/WORKFLOW.md#autonomous-realism-mode),
inspect the matched views yourself and follow the [Kowloon review instructions](../scene-workflow.md#asset-review).
Keep the technical checks below. Only an independent pass can move a row to done.

Capture matching before/ and candidate/ PNGs under the attempt folder. Use every name on the guide's Frames line. Match camera, resolution, exposure, time, weather and pose. Confirm the target appears in the shot. Include matched motion.mp4 clips for faces, lighting and moving objects.

Use Python 3 and Pillow. Replace the example ID, guide, author and files. Include the source artwork and changed masters.

    $run = '.local/reviews/3/01'
    python tools/textures/review.py prepare $run objects painter1 .local/source.png materials/painted/painted-barecement-color.webp materials/painted/painted-barecement-normal.webp

Give a different reviewer only blind/, this guide and [review.md](review.md). The script randomizes A and B. The reviewer judges likeness, checks the photos are independent and fills in review.json. Then run the following command.

    python tools/textures/review.py check $run

Score each question from 0 to 5. Use 0 for missing evidence, 1 for broken, 2 for artificial, 3 for visible flaws, 4 for convincing and 5 for a close photographic match. The final score is the average times 20. Every score must reach 4 and the candidate must win. A tie, regression or doubt means retry in a fresh folder. The optional score.py measures tile similarity only.

## Finish

Run npm run build and npm run check:seams. Check ?textures=high, mid and low on desktop and phone. Record load sizes, performance and the Mid result. Commit changed lightmaps with their JSON. Recheck the merged scene.

After verification the coordinator runs the following command.

    python tools/textures/review.py finish $run "Describe the improvement and remaining limitation" --integration-verified

This moves the row to [done.md](done.md) with its score and comment. Commit both ledgers together. Use a fresh ID for later work. Publish only approved game captures in progress/objects with status reviewed.
