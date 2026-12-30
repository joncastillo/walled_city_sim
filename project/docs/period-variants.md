# Hong Kong object studies for 1989

Follow the [shared workflow](../../agentic_workflows/subtasks/period-variants.md).
Start with the original lane. Keep period studies in the library, outside the
playable scene. Do not assign a model to a shop based on a catalogue alone.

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

## Run a batch

Set the [scene login](scene-database.md) and put Blender on PATH. Use a
fresh folder and a new ID for a revised draft. Copy the manifest format for
other designs. Each study needs a family, stable ID, source URL, period,
evidence and refinement note. The example Blender script uses rotational
profiles. Supply a matching Blender generator for other construction methods.
Produce FAMILY/ID.blend, .glb, .png and .json (the manifest row) in the batch
folder. Inspect the outputs before publishing.

    $queue = 'tools/period-variants/queue_drafts.py'
    $batch = 'project/tools/period-variants/hong-kong.json'
    $dir = '.local/period/v1'
    python $queue lane-20261220 $batch reserve
    blender -b --factory-startup --python-exit-code 1 --python project/tools/period-variants/build.py -- $batch $dir
    python $queue lane-20261220 $batch publish --folder $dir
    python $queue lane-20261220 $batch verify

The library preview and manual refine task share SCENE/period/FAMILY/ID.
The task lists asset IDs. Use python tools/workflow/scene.py media ASSET_ID
to fetch each file. The CLI checks upload hashes and commits with the scene
revision guard. Retry a conflict with the same files. Existing open, claimed
and finished tasks keep their state. A failed first upload leaves the task
blocked. Check the [private review page](scene-database.md#open-the-review-page)
and the verify output before handing off.
