# Private Building 2 review

Open the hosted page on the TX2 at `SCENE_DB_URL` with the scene login.
Share `/review/detail.html#passage1` on that address privately. It
refreshes from the [scene database](../../docs-project/scene-database.md#open-the-review-page)
every 30 seconds and shows the last sync time.

Open `/review/detail.html#hunyuan` to see all Hunyuan shapes first.
This is the starting view once a shape is recorded. Room links still
open their own history. Use a stable key per object. On each shot set
`"phase":"hunyuan"` for the source, masked input and shape drafts.
Use stage `Original` on the source and give each draft a distinct stage.
Include the UTC `timestamp`. Keep rejected drafts. Use separate phases
`blender` and `h3` for corrected meshes and colour wraps in the full history.

Set the scene login, then use `npm run review:progress -- --record FILE` as
described below. It uploads the images and adds the events to one shared
history. Give every event a unique ID, including the agent name. A known
ID keeps its first version. To correct a label or add a score, post a new
event with a new ID and the same key, stage and view. After each send,
confirm the posts appear in `/review/gallery.json`. Send again if they do not. Without the login it only updates the local
copy in `.local/board/`.

The database view shows cutouts, captures and scores. Stalled work stays pending.
The book view lists indexed references. The local archive retains older
room comparisons. Use UTC ISO timestamps on new local shots. Leave unknown
times and scores empty. On a fresh checkout seed pending areas from the
assigned hierarchy first.

Open `wing-map.html` for the [map and cutaways](../../progress/reconstruction/kwong-wing/).
The builder adds any local `wing-section.jpg`, `wing-rooms.jpg` and
`wing-wet.jpg` in the board folder. Edit the guide to update both views.

Record work in the scene database. Export the changes as a private JSON list, for example
`.local/batch.json`. Use the same key for one subject and a new ID per event.
Include group and title on new items. Photo paths are relative to the repo.

```json
[
  {"id":"rail-1","key":"entry","group":"Ground","title":"Street entrance","status":"Pending"},
  {"id":"rail-2","key":"entry","status":"Processing","shot":{"view":"Handrail","stage":"Original","src":".local/before.jpg"},"refs":[{"stage":"P38 / Rail bends","src":"progress/data/studies/img/f5a4e1dae28bd088.jpg"}]},
  {"id":"rail-3","key":"entry","shot":{"view":"Handrail","stage":"Revision 1","src":".local/after.jpg","score":4,"max":5}}
]
```

Run `npm run review:progress -- --record .local/batch.json` after claims,
captures and reviews. Keep the view name for matching cameras. Omit missing
scores. `max` is 5 when left out. Send `"max": 100` with a score out of 100,
or the command stops with `Score outside scale`. Check that it succeeded.

For work from a rented machine, set `shot.by` to the worker, such as
`vast-67472961-2` for its second card. The page shows it under the picture.

Before work starts, post every object in scope as Pending, one
entry each. Use Pending for blocked work. Use Done only after the scoped
check passes and the work is merged to origin main.
The page checks for updates every 20 seconds. Keep the archive private.

Record each Hunyuan draft immediately, including rejected shapes. Keep the
cutout key, use a different agent-prefixed ID per event and set the object's
status to Processing while work continues. Put all three pictures in one
record file. Use phase `hunyuan` and views `Front`, `55 degrees`, `90 degrees`.
Use the same stage on all views, such as `Hunyuan 256 / Draft 1`. Keep
angles in the view field. A fourth shot with the same stage, view
`Interactive model`, a preview picture and a GLB keeps the turnable
model beside its pictures. Add `shot.decision` and `shot.reason` for
selection or rejection. Use the same `shot.draft` value on all four
shots if the same number occurs in different batches.

For each Blender revision, use phase `blender`, a single stage such as
`Revision 1 / Blender`, its GLB and the camera names in the view fields.
Record the photo comparison and score on the matching revision.

The page gives each revision its own line. Start the stage with one label per
batch, such as `Revision 2 / Gate wear`, and use it for every camera in that
batch. Checks of the same picture join its line.

To show a 3D model, add `"glb":".local/shape.glb"` to a shot beside its
`src` picture. Visitors open the picture and turn the model by hand. Use a
self-contained GLB. Textures are reduced to 1024 px and the result must be
under 40 MB. Post rejected models too.

Use a stage such as `Round 5` or `Round 5 / Grip` for the ten-round
first-floor series. The header counts distinct rounds per subject, not
camera angles. Add a `stop` note to explain a retained view. Record the
active work with a Processing event and a short note.
