# Common instructions for every realism pass

Read this first, then the assigned rubric. Run from the repository root. Read AGENTS.md and the relevant project guides. Start production when assigned a target or asked to run the queue.

## Target

Aim for a believable, inhabited Kowloon in 1989 at walking height, in close conversation and in motion. Keep the fictional cast recognizable and exploration independent of the story. Benchmark the finished frame against both samples before judging.

- [Koenji Station, Tokyo](https://github.com/norio/tokyo-platform) - compare scale, surface response, indirect light and detail that survives a moving camera. Inspect its [lighting implementation](https://github.com/norio/tokyo-platform/blob/main/scripts/bake.ts).
- [Sutro Baths, San Francisco](https://x.com/sharifshameem/status/2131470229683548483) and [reconstruction notes](https://github.com/flowith-ai/awesome-gpt-6.3-astra/blob/main/skills/gpt-6-3-astra-cases/recipes/sutro-baths-blender-6-3.md) - compare architectural proportions, historical evidence and coherent light across the room.

Use period Kowloon photographs for local details. Never treat a rendering as historical evidence. Record the source, rights, scale and visible uncertainty. Reserve a different photograph for evaluation. A crop, recolour, upsample or sibling frame of the source is not independent. Do not copy reference pixels without rights. Keep private references local.

## Run the queue with five parallel agents

1. The coordinator reads [pending.md](pending.md) and [done.md](done.md). Start five parallel agents for production. Claim up to five independent rows in queue order, one per agent, in isolated branches or worktrees. If the host caps concurrency, fill available slots and run remaining assignments in waves. Never simulate independent reviewers. For a single named target restrict work to that target.
2. Coordinator alone updates the ledgers. Record owner, ID, attempt and exact write paths before dispatch. Agents own their object folders. Serialize shared atlases, GLBs, shader code, baking, shared GPU jobs and integration. Use separate work folders and ports. An idle agent can independently judge another agent's masked packet.
3. Dispatch [objects](objects.md), [faces](faces.md) or [lighting](lighting.md). Each must read this file first. Allow early lighting tests. Final room lighting waits for static layout and material sign-off. Never bake from a stale worktree.
4. On return, verify evidence and integrate one candidate at a time. Run the checks below. In one commit append the completed ID, object, final visual score, date, reviewer, evidence location and specific comments to done.md and remove its row from pending.md. Keep rejected work pending with the observed defect and next experiment. Do not count a trial or a blocked item as complete.
5. Refill each freed slot immediately. Continue until pending.md is empty. Re-read the queue after each merge for new work. If every remaining row is blocked by missing evidence, tools, budget or dependencies, record the blockers and resume from those rows when available. Never spin on the same failed attempt.

## Choose the right tool before every attempt

Inspect the target in the game from two angles, first normally and then with neutral grey material. Keep a baseline. Write one sentence describing the failure, its likely cause and what should change in the next comparison. Follow the specialist rubric for acceptance.

### Paint High masters with local Krea 2

Use Krea for visible surface colour and variation such as worn enamel, faded fabric, cement repairs, rust staining or subtle skin pigmentation. Start from an approved scan, existing master or the character's own UV guide. Keep a good scan unchanged where it already resolves the real material better. Use a separate photograph to judge the result. Krea output is fictional artwork.

1. Preserve the original input outside the destination folder. A recipe may read its own installed output. Keep every attempt tied to a known baseline to prevent successive repaints from erasing fine detail.
2. For shared repeating surfaces, inspect tools/textures/surfaces.json. Set scan, photo, patch, light, text, strength, seed, depth and size for one key. Use a clean scan at the intended physical scale. Start at 2048 for a close surface. Raising pixel count on a blurry source cannot restore lost features.
3. Use local ComfyUI at 127.0.0.1:8199 with the Krea 2 model files named in tools/textures/paint.py. The service must use the same work/in and work/faces directories as the script. Run one configured key per command. Omitting it processes all entries. Example for the existing gate recipe, with photo2.jpg in the photo folder.

       python tools/textures/paint.py .local/reference .local/work gate

4. State material, physical scale, age, sheltered areas and where use or water leaves marks. Request flat diffuse illumination. Preserve real lettering, plank spacing, edges and seams with masks or separate layers. Keep baked shadows, glints, reflections and fake depth out of the colour map. Log prompt, model, seed, strength and output dimensions. Change one variable per retry.
5. The tile script writes directly to materials/painted. Inspect both colour and generated normals under moving light. A black stain should not become a hole. Author roughness from the local surface condition. For props with unique UVs or heads, use Krea over the correct unwrapped map or face guide, keeping landmarks and UV islands fixed. Never run the seamless tile filter over a face, label or UV atlas.
6. Install only the High master. Generate smaller versions during the build. A build must never contact Krea, regenerate a painting or require a running ComfyUI server.

### Use Blender when the fault survives a repaint

- **Geometry and scale.** If the flat grey silhouette, thickness, spacing, contact or shadow is wrong, fix the mesh. Use Blender for curved profiles, worn edges, folds, irregular repairs, actual recesses and complex moving parts. For simple procedural boxes and pipes change their TypeScript dimensions at the source. Paint cannot give a flat grille parallax or make a handle cast the right shadow.
- **UV mapping and detail.** If a checker grid stretches, corners smear or a seam crosses a face, correct the unwrap and texel density first. Put seams behind natural joins, leave padding for mipmaps and inspect tangent normals. Bake high-detail relief onto a lighter mesh when its silhouette already holds. Keep colour, normal, roughness and lighting separate.
- **Characters and movement.** Export guides from the exact head, correct eyelid and lip volume, check jaw pivots and weights, and test expression shapes through a blink and speech. Preserve bone names, morph targets, units and animation bindings. Use the project's Blender export scripts for the affected cast. Fix timing and gaze in the runtime controller. Krea paints the skin.
- **Light transport.** Once the static scene is dressed, Blender Cycles calculates where light is blocked and how it bounces between surfaces. This depends on room geometry, lamps and material reflectance. Run npm run build for automatic per-scene checks. Only stale surface maps need Blender. Use the lighting guide for exclusions, reflection probes and visual checks.
- **Export and verify.** Keep editable sources local where required by licence. Verify metre scale, pivots, UV channels, material slots, normals, collision and the real camera after import. Inspect the actual Three.js build on High, Mid and Low. A studio render is a diagnostic. If the fault appears only in the game, check colour space, map assignment, exposure and shader response before repainting or remeshing.

## Create and place objects

- Give each reusable object a folder at components/<category>/<slug>/ with index.ts, README.md, a small public factory and preview instructions. Keep geometry, local animation, interaction points and defaults inside. Model in metres with a documented pivot and real dimensions.
- Instantiate it in world/kowloon/<district>/<place>/ or the relevant existing world module. Record the file, transform, support surface, access, collision and camera in the run notes. Keep story actions in game/stories. Inspectable props use game/stories/observations/objects/<id>.json.
- Add every new object to pending.md in the same change, including placeholders. Use a unique stable ID, object name, rubric, component path, placement and next action. Reuse a row for identical instances, listing placements. Split distinct finishes or people. Mark affected room lighting dirty when fixed layout changes.
- For unique object artwork use components/<category>/<slug>/textures/prop-<slug>-<map>.webp. Use unique lowercase names with digits and hyphens. Import the master as a Vite URL and call textureURL('prop-<slug>-<map>.webp', url) from engine/quality.ts when loading after quality selection. Shared tiles belong in materials/painted, faces in components/characters/people.
- Author High first. Local Krea paint.py defaults to 2048 for configured tiles. Use a documented 1024 override for small props or constrained authoring. Preserve grain scale and the editable source. Do not generate fresh Mid and Low paintings. Vite runs tools/texture_tiers.py on dev startup and build. See [size limits](../texture-quality.md). Restart after editing masters. Verify actual network URLs and dimensions on all three tiers.

## Run the visual judge

Use Python 3 with Pillow. The optional scan diagnostic also needs NumPy. See [lighting prerequisites](../../engine/lighting/README.md) for the scene exporter. Work under .local/reviews/<id>/<attempt>/ with before/ and candidate/ subfolders. Record baseline commit, author, asset paths, references, prompt or scan, seed, settings and the single intended improvement in notes outside blind/. Capture the exact PNG names from the rubric's Frames line in both folders. Save the independent reference as reference.png at the attempt root.

Match position, lens, resolution, time, weather, animation, exposure and render tier. Verify that the actual target is visible. Temporarily tint or hide the mesh to confirm when uncertain, then remove the diagnostic. Use the normal playable view as well as detail views. Put matched motion.mp4 clips in both folders for faces, moving props and all lighting reviews. Strip identifying overlays and metadata, preserve sync and review at real speed. Use equal shot lengths.

Example from PowerShell, replacing the path, author and input paths for the assigned row. Supply the source images used for creation and the actual changed masters. For lighting supply the baked map or source configuration.

    $run = '.local/reviews/3/01'
    python tools/textures/review.py prepare $run objects painter1 .local/source.png materials/painted/painted-barecement-color.webp materials/painted/painted-barecement-normal.webp
    python tools/textures/review.py check $run

Use faces or lighting instead of objects for the corresponding guide. Between commands give another reviewer only [review.md](review.md), this guide and blind/. Keep the key, author, logs, prompts and similarity scores hidden. The judge script shuffles A/B, generates criteria from Markdown and checks evidence integrity. A reviewer must actually inspect the frames and motion. File hashes cannot establish source independence, reviewer identity or perceptual quality.

Score every criterion from 0 to 5. Zero means missing evidence, 1 broken, 2 conspicuously artificial, 3 plausible with visible flaws, 4 convincing in all required views, 5 matches the photographic target even under close scrutiny. Final score is 100 times the sum divided by five times the number of criteria. Require every score at least 4, a clear candidate win and no functional regression. A tie, uncertainty or weaker view requires revision. Keep the baseline until accepted. Use a new attempt folder for each retry.

Optional tile diagnostic only: python tools/textures/score.py <tile> <independent-crop> --seamless. This cannot pass an asset. Never use it for faces or a complete scene.

## Closeout

Run npm run build and npm run check:seams on integration. The prebuild checks each registered scene independently. Review changed surface-light.webp and surface-light.json together before committing. Compare ?textures=high, ?textures=mid and ?textures=low, including a phone viewport. Record the Mid result, visual differences, delivered sizes, performance and any new errors. Recheck the merged scene where shared inputs changed. A failed integration reopens the row. Record only publishable game captures in progress/objects with status reviewed for accepted visual reviews. Keep raw work and reference photos out of the public build.

After integration, the coordinator runs the following command once for the accepted attempt. The folder's parent is the queue ID. The command rechecks the review, records the score and comment, then removes the pending row. Inspect and commit both ledger changes together. Use a fresh ID for a later refinement of an already reviewed object.

    python tools/textures/review.py finish $run "Describe the verified improvement and remaining limitation" --integration-verified
