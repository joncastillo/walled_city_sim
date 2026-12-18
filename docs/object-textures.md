# Object textures

Goal: ultra realistic textures for every object, painted from real photographs. Lower quality versions for phones are made later from the finished ones. Never use AI generated historical photographs as references.

## Rule 1: match the reference photos

Every texture must be built from real reference photographs and must keep as close a likeness to them as possible: the same material, colour, wear, scale and mood. Name the photo(s) in the progress log. Before you call a texture done, put it next to the photo and check that someone could believe both show the same thing. A texture that scores well but does not look like the reference fails. Do not remove wear or detail from the photo just to raise a score. AI generated historical photographs are never references.

## Rule 2: repeated textures need variants

Any texture that tiles across many surfaces (walls, floors, tiles, paving, roofs, grilles) must ship at least 3 variants of the same material: same photo reference and likeness, different wear, stains, patches and crack layout, so that no repeat is visible and neighbouring surfaces differ. Name them `<name>-v1`, `-v2`, `-v3`. Score each variant, log all of them in the progress picture, and have the scene pick a variant per surface (seeded by position). A single tile used everywhere does not pass.

## Files

- `docs/textures/pending.csv`: objects still to refine, in priority order. Columns: `id,object,kind,files,reference,notes`.
- `docs/textures/done.csv`: finished objects. Columns: `id,object,kind,final_score,passes,date,notes`.
- Keep both files as plain CSV, one object per line, no quotes unless a field has a comma, ASCII only.

## Where textures live

- `materials/painted/painted-<name>-color.webp` and `-normal.webp`: tiling surfaces (1024).
- `materials/street/`: road and pavement, with `-phone` copies (512).
- `materials/facades/`, `materials/liveries/`: tenement and vehicle paintings.
- `components/characters/people/*-skin.webp`: character heads.
- `surfaces/`: CC0 scans used by `materials/scans.ts`.
- `.local/` (git ignored): work folders, candidates and reference crops.

Phone sizes: run `python tools/textures/make-lods.py` after a batch. It makes `-mid` (1024) and `-phone` (512) copies of every master, renormalising normal maps. Keep masters large. Today the painted textures are shrunk in the browser on touch devices; moving them to the `-phone` files is a later step.

## Loop

1. Take the first line of `pending.csv`.
2. Find or confirm a real photograph of that material or object (see `public/references`, `.local/reference`). Crop a small area of the material to use as the reference. Keep the photo for the side by side check in step 5.
3. Make the texture. Start from the photo crop (resized to 1024) as the Krea input with `tools/textures/paint.py` (strength 0.5 to 0.7). Inside the walled city add heavy age and wear. Outside it keep things newer and cleaner. Make it seamless and add a normal map.
4. Score it: `python tools/textures/score.py <texture> <photo crop> --seamless`.
5. Look at it in the game too, from the camera a player would use. The score only counts if it also looks right there. Put it next to the reference photo and judge the likeness (colour, wear, scale). Show the photo and the result together in the progress log picture.
6. Under 90: change the prompt, strength or seed, then go back to step 3. Keep the best version. Stop at 90 or more.
7. Install the texture, commit, then move the line from `pending.csv` to `done.csv` with the final score and number of passes.
8. Take the next line.

## Score (0 to 100, pass at 90, the quality of the Sutro Baths sample)

The script measures seven things against the photo crop: fine detail, large patches, tonal range, brightness, colour variety, colour cast and no visible repeat. Tiling textures also get a seamless edge check. Each is 0 to 100 and the total is a weighted mean. The weights are in `score.py`.

The game view must also show: believable scale, no stretched or blurry texels at normal distance, wear in the right places (edges, seams, below sills and pipes), and no look of a flat colour or a cartoon. If the view fails, the object fails whatever the number says.

Textures are made at 1024 and up. Keep a 2048 master if the object is seen close up.

## Plain materials: start from a scan

For plain materials (asphalt, concrete, plaster, tile) first try a free CC0 photographic scan from Poly Haven (api.polyhaven.com/files/<name>) or ambientCG. Use it as the reference and as the base. Krea tends to lose the real look, so use it only where the result scores higher, and for things that are specific to the place (facades, shopfronts, signs, clothing). Credit the scan in materials/CREDITS.md. Asphalt passed this way.

## Limits of the score

The score compares against one photo crop, so it is only as good as that crop. Use a crop at least 600 pixels wide, sharp, and of the same material. A small or blurry crop made the first asphalt pass rate pale concrete above good asphalt. If the crop is weak, say so in the log, rely on the side by side look, and keep the object in the pending list until a better photo is found. Never mark an object done below 90.

## Lighting

Lighting uses the same idea. `tools/lighting/run.mjs` takes four street screenshots for each candidate set of values in `engine/lighting/look.ts`. `tools/lighting/grade.py` scores them against photographic bands (brightness, crushed blacks, clipped whites, colour, hot spots). Pass is 90. Look at the pictures as well as the numbers.

Street lighting passed with a score of 96.0 on 18 December 2026.
