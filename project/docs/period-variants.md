# Hong Kong object studies for 1989

Follow the [shared workflow](../../agentic_workflows/subtasks/period-variants.md).
Start with the [active area](../tools/city/areas/README.md). Search the
original lane and shared library for reusable construction, materials and
forms. A catalogue alone cannot place a model in a shop.

From the repository root, refresh the candidate list with PowerShell.

    python project/tools/period-variants/catalogue.py | Set-Content -Encoding ascii .local/period-families.csv

Review the candidate names. A folder can contain a whole shop or several
objects. Add verified groups to TYPES in catalogue.py. Search the scene
index and use the search links as leads. Look for local evidence from
1987-1990 first. For older designs, check whether they were still in use.

The [first batch](../tools/period-variants/hong-kong.json) uses M+ collection
records for Red A products and a dealer's lower-confidence description of an
export jar. The museum dates span the 1960s to the 1980s. The links describe
each design. Their photographs are not included. The outlines, material
settings and details of the undersides are estimates. The seat print, lid
decoration and painted flowers need reference checks and refinement.

## Choose a reference

Use the current placement file before generating a new variation. Mark each
new design with `variation` set to true. Include the area, bounds and attempt
inside `placement`. Give each object a stable local ID and family. An optional
`comparisons` list can narrow the [reviewed families](../tools/period-variants/comparisons.json).

    python project/tools/city/areas/run.py variants .local/place.json
    python project/tools/city/areas/run.py fit .local/place.json

A direct appearance record for this object takes priority. A text source
that establishes its position alone leaves the appearance open. For an
eligible missing design, the selector tries a reviewed comparison 65 percent
of the time. It favours the least used examples nearby. Other attempts call
for a new fictional study. The same inputs and attempt reproduce the choice.

Read the original and judge the visible feature, period, dimensions and use.
A similar sign from Nathan Road cannot establish a Kowloon shop name.
Keep transport routes, brands and premises specific to their source.
For a new attempt, change the attempt ID and record why. If a family has no
reviewed match, follow [the gap procedure](workflow-review.md#how-much-can-a-source-tell-us).

Copy the chosen evidence and its ID into the object brief. Record any
missing detail. Reuse a model's underlying construction when appropriate
and vary the contents, wear and arrangement. Check neighbouring layouts
and the playable route. The accepted packet keeps the choice, source ID,
content hash, version, bounds and pose. The placement check rejects
a changed source or a repeated fictional arrangement.

## Prepare a new design

Use an empty private folder for each revision. The example Blender script
builds rotational profiles. Supply a suitable generator for other methods.

    $batch = 'project/tools/period-variants/hong-kong.json'
    $dir = '.local/period/v1'
    blender -b --factory-startup --python-exit-code 1 --python project/tools/period-variants/build.py -- $batch $dir

Inspect each source record and the resulting model. Save the model and
preview as supporting assets. Use the active area's 04P and 05 steps
for placement and refinement. The earlier shared queue accepts only a
read-only check for the original map.

    python tools/period-variants/queue_drafts.py lane-20261220 $batch verify

Preserve the old asset IDs and the evidence for any reused study.
The original tasks stay closed to new drafts.
