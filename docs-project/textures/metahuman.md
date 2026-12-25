# MetaHuman characters

The owner chose MetaHuman for all characters on 2026-12-26. This page records
the route that was tried on the barber and what is still open. The older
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

## Open

- Put the head in the game on a game body, with only the blink and talk
  shapes, and check size and speed on phones.
- Hair and 1989 clothes that work in a web game.
- The side of the head and the ears still carry stock skin.
- The portrait's highlights are painted in. Use a flat-lit portrait.
- Children. No Epic preset exists. Third-party child MetaHumans are listed on
  Fab; price and licence are not confirmed.
- The MetaHuman licence for a web game outside Unreal is not checked. Check it
  before anything from this route is released.
