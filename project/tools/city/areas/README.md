# Persistent map work

Use this queue for new construction, including the instruction "expand the map
from where we are working". Use the project's authenticated scene login on the
coordinator. Keep the original lane queue separate.

    python project/tools/city/areas/run.py status
    python project/tools/city/areas/run.py show yi-hok
    python project/tools/city/areas/run.py expand
    python project/tools/city/areas/run.py expand --apply

The preview reads the [verified source handoff](../review-places/README.md).
On a fresh checkout run that check first. Use `expand --offline` to rehearse a
first wave in memory. Live work needs the named database. The initial wave
starts at Mei's building above the Yamen and adds three adjoining lots.
Repetition resumes outstanding work. Use `--from-area ID` for another active
starting building. Check any change to source or boundary IDs before saving.

- `planned` means the boundary is indexed. Only active areas have work tickets.
- `show` lists stage versions and their checks. A source change invalidates
  the affected step and later work. The previous decision remains in history.
- A roof, wall face or alley segment has its own ID. A registered meter slot
  gives an estimate. Confirm the room before assigning a household or trade.
- Use `list field --kind surrounding` to find a site outside the walk.
  Preview `expand --surrounding ID`, then repeat with `--apply`. Check the
  visible outline, height range, silhouette, signs and occlusion from the
  playable edge. Keep adjoining rows grouped where no divisions are visible.
- `retirement` lists links back to the old catalog. Preserve linked source
  records when retiring old jobs or placements. The report reads direct
  database links. Check retained game modules and stored files as well.

The one-time split was verified before the duplicate jobs were closed in
the original database. `split.py` is a migration tool. Restore the current
map from its [backup](../../../docs/scene-database.md) for disaster recovery.

<!-- tool directory -->

## Find a command

Resume from Mei, inspect the next stage and preview work on adjacent buildings or exterior sites.

Example from the checkout root

    python project/tools/city/areas/run.py status

- [run.py](run.py) Show the current map, preview an expansion or coordinate the next task.
- [split.py](split.py) One-time migration of a verified map into separate storage. Ordinary work uses run.py.

[Browse the group and check its usage](../../../../tools/index.html#folder=project/tools/city/areas).
