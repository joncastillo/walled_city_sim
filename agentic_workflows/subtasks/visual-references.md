# Secondary visual references

Use these comparisons for a new cutout baseline when the primary evidence
leaves a material, finish or construction detail unresolved. Direct evidence
wins conflicts. Keep the original object's place, dimensions and likeness
separate from plausible details borrowed from elsewhere.

## Before refinement

1. Inspect the object close up, in motion and in context. Record the locked
   cameras and the primary photo or physical reference. Identify one gap.
2. Search the shared library, then public archives for the same kind of
   component in a similar use and condition. For this edition use Hong Kong
   photos taken in 1987-1992. Verify the year, location, source and visible
   feature. Label the photo as a comparison. Skip uncertain dates.
3. If useful, make a generated guide from the fixed baseline view. Keep
   openings, silhouettes, joins, object count and camera fixed. Ask for
   plausible surface detail. Reject invented fittings, changed lettering,
   baked shadows and geometry that fails in the second view. Keep the model,
   prompt, seed and input IDs with the guide. Follow local privacy rules.
4. Register the chosen files as supporting assets with scene.py asset.
   Record their IDs and use in the capture note. Keep supporting assets
   separate from original scene photos. Hold the guide fixed through all attempts.
5. Check the playable render independently before consulting either guide.
   Record the defect, evidence used and remaining uncertainty. Apply the
   host project's lighting exclusions. Score the playable result.

## Blank scenes and variations

An AI picture may fill a scene that has no photographs, or vary a design we
already have. It comes last, after primary pictures and period comparisons.

1. Search the primary set, then the comparison set. Write down what is missing.
2. Start from our own render of the empty room, so the walls, doors, windows and
   camera stay fixed. Describe the household, trade and year in the prompt.
   Use primary and comparison pictures to describe materials.
3. Make three to five pictures. Keep the known features fixed. Reject
   anachronisms and designs that obstruct access or conflict with a fixture.
4. Treat the result as a list of ideas. Build each object from its own evidence.
   For a variation, change wear, colour, contents or arrangement. Keep the size
   and construction of the evidenced design.
5. Register the picture as `generated` with its model, workflow, prompt,
   seed, camera, empty view, exact text and input IDs. Mark the study and
   every object invented from it as `fictional`. Keep real period
   comparisons and historical observations separate. Use `inferred`
   for a conclusion drawn from real evidence.
6. When a real picture turns up, it replaces the AI picture and the object is
   reviewed again.

A room filled this way gets no likeness score, because there is nothing real to
compare it with. Score its construction, materials and fit. The weights below
apply where direct evidence exists. A resident's recollection drawn by AI counts
0.35 against 1.0 for a photograph, because a person who was there checked it.

## Weights per criterion

| Evidence available | Direct review | Period comparison | Generated guide |
| --- | ---: | ---: | ---: |
| Direct only | 100% | 0% | 0% |
| Period photo | 70% | 30% | 0% |
| Generated guide | 80% | 0% | 20% |
| Both | 60% | 30% | 10% |

The direct review judges observed quality against the primary evidence
and real physical behaviour. Each secondary score measures how well the
render matches a relevant feature of the supporting reference. Omit any
unsupported secondary criterion. Missing references incur no penalty.

Period comparisons can inform construction, materials, wear, color and
reflections. Generated guides can inform materials, wear, color and
reflections. Neither type of reference can
establish scale, location, identity, historical confidence or likeness.
Leave unknown facts pending. Never use a secondary image to fill a missing
required primary grade. Do not change an established baseline.

Use the [checker input example](../../docs/SCORING_how_to_review.txt).
The weighted input applies to scene.py score with configured cutout criteria.
Other review paths keep their current scoring. Do not weight a result twice.
