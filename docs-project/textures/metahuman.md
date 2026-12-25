# MetaHuman characters

> **Dropped by the owner on 2026-12-26.** Do not use this route. Faces are made
> as [faces](faces.md) says: Krea for a new face, P-H3-Image to copy a reference.
> This page is kept as a record.

This page records the MetaHuman route that was tried on the barber and what was
still open when it was dropped. The older
routes are in [faces](faces.md). The prompt that starts a session on this work
is in [the MetaHuman prompt](metahuman-prompt.md).

Status: a trial. The barber's head was fitted, painted and exported. Nothing
from this route is in the game yet.

## What you need

- Unreal Engine 5.8 on this PC, with the MetaHuman Character, Python Editor
  Script and Editor Scripting Utilities plugins switched on in a project.
- The owner's Epic sign-in, already cached in the editor. Skin pictures and
  rigging call Epic's service. There is no known key for this, so the Unreal
  steps run on this PC only, never on rented machines.
- Blender, and the Python environment with MediaPipe, OpenCV and SciPy that
  the face tools use.
- For each person: a front portrait with even light, and a head shape made
  from a shaved-head portrait. Use the shaved shape. With hair on, the skull
  is moulded around the hair.

Rented workers may make the portraits and head shapes and do the Blender
steps. They cannot do the Unreal steps.

## Steps

The tools are in `tools-project/faces/metahuman/`. Set `MH_WORK` to a work
folder under `.local/`. Run Unreal steps as:

    UnrealEditor.exe PROJECT.uproject -ExecutePythonScript=SCRIPT -unattended -nosplash -nopause

1. `prep_views.py` (Blender): render the head shape from the front. Writes
   `ortho.png`, `portrait.png` and `views.json` in a folder for the person.
2. `measure.py`: find the eyes and chin on `ortho.png`.
3. `prep_mesh.py` (Blender): write the head as `head.json` in centimetres,
   facing the way MetaHuman faces, eyes 161 cm up.
4. `fit.py` (Unreal, set `MH_FOLDER` and `MH_NAME`): make a MetaHuman, fit
   its head to the shape and portrait, add skin and a rig, export pictures.
   About 46 s for the fit, 100 s in all.
5. `rerig.py` (Unreal): dark eyes, and a rig with ready-made face shapes.
6. `export_mesh.py` (Unreal): write head, body and whole-body FBX files.
7. `render_fbx.py` (Blender): front, three-quarter and side pictures.
8. `warp.py`: line the portrait up with the front picture by 478 face points.
9. `paint_head.py` (Blender): paint the portrait onto the head's own skin
   picture and tint the stock skin to match at the join. Writes
   `Head_Basecolor_painted.png`.
10. `render_fbx.py` again with the painted picture, and compare with the
    portrait. `list_shapes.py` lists the face shapes in a head file.

## Run from MH_WORK

On 2026-12-26 all the tools ran on the barber with `MH_WORK` set to
`.local/mh`, from the shaved shape `shape-white-s1.glb` and the flat-lit
portrait `bald-front-flat.png`. Times: fit 135 s, rig with shapes 174 s.

- The `portrait.png` in the person's folder is the render of the head shape
  from `prep_views.py`. The photo portrait is only used by `warp.py`.
- The exported eye picture is dark brown after `rerig.py`. Pictures made
  before that step show light eyes.
- Unreal can crash while it quits after `export_mesh.py`. The FBX files are
  already written by then, so check `export_mesh.txt`, not the exit code.
- MediaPipe, OpenCV and SciPy are not in the system Python. Use the face
  tools' own environment.

## What was learned

- The head fit returns False with no message unless
  `body_conform_solve_settings.pipeline_name` is `head_only`.
- The fit needs a target mesh key. Any asset in `head_mesh` will do.
- Body settings: the list from `get_body_constraints` hands out copies.
  Collect the changed items and pass the new list to `set_body_constraints`.
- A height of 120 cm is accepted, but the proportions stay adult.
- Rig type `JOINTS_AND_BLEND_SHAPES` gives 859 face shapes, with
  `eye_blink_L`, `eye_blink_R` and jaw-open ones. The head file grows from
  4 MB to 33 MB, so the game must keep only the few shapes it uses.
- The head has 34,659 vertices and 874 bones before any thinning.
- Hair (38 styles), eyebrows (18) and one stock outfit attach by script. They
  have not been exported or shown in a picture yet.
- Epic's examples are in
  `Engine/Plugins/MetaHuman/MetaHumanCharacter/Content/Python/examples/`.

## Light game head

`game_head.py` writes a head for the game from the rig file and the painted maps:

```
python tools-project/faces/metahuman/game_head.py head.dna Maps components/characters/people/people.glb barber out.glb
```

It reads `head.dna` (`dna.py`), so no Blender step is needed.

- Use the rig's own lighter meshes (head LOD2, eyes, teeth, lashes). They share
  the painted texture layout. The barber's head file is about 1.9 MB before the
  build packs it.
- The rig moves mostly by joints. Its blend shapes are only small corrections:
  the blink shape moves 2 mm, the real blink 9 mm. So `blink` and `aa` are
  baked from the joints and shapes together.
- The head is lined up on the cast head's eyes, its neck is fitted to the cast
  neck, and it takes the cast's bone weights. Face bones are dropped.
- Hair (`hair.py`) is four thin cut-out layers on the head's own scalp, one
  picture of strands. About 4,000 triangles and one draw.
- The painted texture needs evening: portrait highlights and the stock neck
  differ in tone. The stock creases read too deep in the game, so the normal
  map is kept at under half. The stock picture has grey vest straps at the foot.
- In the game, give one person the head with `person(name, clothes, own)`, as
  `world/kowloon/shops/barber/hairdresser.ts` does. Add the file to
  `tools-project/publish.mjs` and `tools-project/texture_tiers.py`.

The barber wears the new head on the work branch, not on main. From the front it
beats the old head; the side is only a little better, and the hair is worse.

## Open

- Hair is flatter than in the portrait and its edge is hard. Make the sideburn
  and the soft front.
- Painted highlights show as patches on the nose and cheeks. Use a flat-lit
  portrait.
- The head has no smile or brow shapes.
- The side of the head and the ears still carry stock skin.
- Frame rate and memory on a phone are not measured.
- 1989 clothes that work in a web game.
- Children. No Epic preset exists. Third-party child MetaHumans are listed on
  Fab; price and licence are not confirmed.
- The MetaHuman licence for a web game outside Unreal is not checked. Check it
  before anything from this route is released.
