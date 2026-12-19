# Test one material in Kowloon

Use this prompt to start a trial. Replace the subject as needed.

> Run ai_automation/material-pilot.md on the provisions shopfront.
> Pick one repeated surface visible from the alley. Keep Krea off.
> Compare the current game, a real scan and the same scan with local wear.
> Return the matched views, costs and recommendation. Stop after this trial.

## Set the scope

Read [AGENTS.md](../AGENTS.md), the [plan](../docs/plan.md),
[common instructions](../docs/textures/common.md) and
[object guide](../docs/textures/objects.md). Check the branch, other
workers and usage. Work on a separate branch. Leave .local/PAUSE in place.

This is a single experiment. Use the evidence and review rules from the
guides. Skip queue scheduling, parallel workers and automatic painting.
Leave the [queue](../docs/textures/pending.md) and installed masters intact.
Do not start another item, run a final room bake, merge or publish.

1. Find the mesh, material and every place that shares it. Record the
   baseline commit and choose a camera where the defect is visible.
2. Save two independent photos and their source, date, rights and scale
   under .local/reviews/<id>/<attempt>/. Use a local study name if there
   is no queue ID. Keep restricted photos private. Stop if evidence is missing.
3. Name the defect at Mei's walking height. If the silhouette, placement,
   UVs or light is wrong, record the required fix and test it separately.
   Keep exploration playable with the story off.

## Choose how to make the surface

| What the player sees | First choice | Check |
| --- | --- | --- |
| Concrete, wood, plaster or fabric | A licensed scan at real scale | Grain, relief and reflections agree when the camera moves |
| Dampness, rust or grease | Local masks driven by the scene | Trace stains to leaks, fasteners or cooking areas |
| Labels, posters or signs | Licensed period artwork or original lettering | Check the wording, date, print size and orientation |
| Rolled rims, chipped edges or deep dents | Model the shape in a separate geometry pass | Check the silhouette and contact shadows |
| Missing decorative illustrations | Original artwork, with Krea optional when requested | Preserve lettering and record invented details |

Start with [installed scans](../materials/scans.ts). If needed, look for
a matching material on [Poly Haven](https://polyhaven.com/textures) or
[ambientCG](https://ambientcg.com/). Record the asset URL, licence and
physical coverage. A historical photo can guide the design without
granting permission to ship its pixels.

Keep the colour, OpenGL normal and roughness maps aligned. Use sRGB for
colour only. Keep shadows and highlights out of the colour map. Check
repeated materials in a 3 by 3 grid and from both walking directions.
For a production candidate, make at least three distinct, stable variants
and follow the [quality tiers](../docs/textures/quality.md).

### Example: a shelf of soup or crab meat cans

Check whether the label is paper or printed directly on metal. Use the
correct finish on the body and exposed metal on the lid and rims. Wrap a
flat label around the measured circumference. Put the seam at the back.
Check that the logo stays round and the Chinese lettering reads correctly.

Keep the same product design across matching cans. Vary small creases,
rim wear and fading. Keep paper damage off exposed metal. If the original
art is unavailable, mark any fictional substitute in the notes. Never
present generated packaging as evidence of what was sold in 1989.

## Run the comparison

1. Capture A, the unchanged game. Record the current material source.
2. Capture B with the selected scan or artwork. Keep the mesh, lighting,
   exposure, weather, camera path, resolution and timing fixed.
3. Capture C using B with only the local wear added. For example, darken
   plaster below a leaking joint and adjust its roughness there.
4. If the user requests Krea, add a separate D using the same framing and
   base material. Record the input, prompt, seed, strength, time and cost.
   Without a known Krea sample, draw no conclusions about Krea itself.

Use a fresh attempt folder per comparison. Copy A into before/ and put
one alternative in candidate/. Save walk, close, grazing, group, night
and low PNGs. Include Mid separately. Check moving highlights and look
for repeated marks after reload. Record download size and frame times on
the same device. Label missing phone checks and unknown costs explicitly.

Use [review.py](../tools/textures/review.py) prepare as shown in the common
guide. Include the source and changed maps. Give an independent reviewer
only each blind packet and the [review instructions](../docs/textures/review.md).
Run check after review. If B and C both win against A, compare B and C
directly before attributing any improvement to wear.

Report which version won, the strongest visible difference, remaining
defects, performance and evidence paths. Prefer the simpler version on
a tie. Keep the original if no candidate wins with every rating at least
4 out of 5. Leave unreviewed results provisional. Stop before review.py
finish. The coordinator handles integration and the final lighting pass.
