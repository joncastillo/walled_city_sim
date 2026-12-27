# Kowloon Walled City

This project recreates a small part of Kowloon Walled City as it was in 1989.
As you explore, Mei, a fictional girl growing up there, explains the places
you visit and shares stories about everyday life and culture in Hong Kong.

Three projects inspired this work. Folding@home inspired the distributed
workflow, and the *Sutro Baths* AI video by Astra and Norio's *K&#333;enji Station*,
made with Astra, inspired the reconstruction. The codebase is designed to
scale in the Folding@home style. A shared task queue lets many contributors
work in parallel to add new artefacts or refine existing ones.
[How to contribute](docs-project/contributors.md)

The project is built to be ported to new environments. The reusable engine
and scene-building tools live separately from Kowloon's assets and layout, so
another project can use the same workflow to build its own world.
[Porting guide](docs/PORTING_guide_for_creating_similar_projects.txt)

- [Explore Kowloon with Mei (third person)](https://kowloon.joncastillo.dev/?camera=third)
- [Explore Kowloon as Mei (first person)](https://kowloon.joncastillo.dev/?camera=first)

Press **V** while walking or choose **First person** or **Third person**
in the Controls panel to switch views.

On phones, choose **Sharper view** in Controls to raise the resolution.
Switch back to **Auto resolution** if movement slows down.

![Mei in Kwong Ming Street beside a lit noodle works, with overhead cables and a wet alley floor](docs-project/kwong-ming-night.webp)

## Project goals

1. Gradually build a faithful recreation of Kowloon Walled City using available references.
2. Create detailed, realistic scenes with believable environments and characters.
3. Make the simulation run smoothly across a range of devices, including phones.

## Graphics and loading

The simulation uses hundreds of textures. The browser can load models and
textures for objects outside the camera's view. Those assets can take up
memory even when they are off screen, which matters on phones and other
devices with limited memory. On lower settings, some textures get their
full detail only as you get close.

By default, the game picks a starting texture quality based on your
device. If the browser reloads the page after a graphics interruption
during startup, the game can use a lower setting. If the game detects a
graphics interruption while the page is still open, it offers a restart
link. If startup stops even with the lightest graphics, the game can
pause and let you choose whether to try again.

## How the scene takes shape

We based most of the scene on a limited set of reference photos. Fictional
elements fill gaps in the available references.

[Reconstructing Kowloon Walled City](progress/reconstruction/) follows the
work from a resident's street plan to a walkable building. Explore the
[map and cutaways](progress/reconstruction/kwong-wing/),
[face paintings](progress/reconstruction/faces.md) and
[illustrated run archive](progress/reconstruction/runs.md).

We use reference photos, maps and elevations to estimate dimensions in
metres and build the scene in stages.

1. **Prepare and index references.** Gather reference photos and crop
   individual details into cutouts. AI writes descriptions of the photos
   and cutouts. A vector database indexes those descriptions so a search
   like "equipment in a noodle factory" can find relevant cutouts.
   [Reference search](tools/reference-search/README.md)
2. **Prepare the area.** Lay out the ground and streets, and reserve a
   footprint for each building. The street code gives road surfaces and
   features their own IDs. For example, `road-asphalt` identifies the
   asphalt on Tung Tau Tsuen Road, much like an object ID identifies a
   piece of furniture. [Road code](world/kowloon/ground/tung-tau-tsuen/shops/index.ts#L43)
3. **Draft the buildings.** Fit each building to its footprint. Lay out
   walls, partitions, stairs and corridors, and place ready-made fittings
   such as toilets, stair handrails and metal entrance gates. We set toilet
   positions in the building layout so they line up across floors and the
   waste pipe can run straight down.
4. **Decide what each room is for.** Use plans, cutaways and photos to
   identify homes, clinics, workshops and other spaces. When a reference
   shows a trade without giving its address, we choose a plausible room
   for it and treat the placement as fictional.
5. **Fit and furnish each room.** Give each room its own module so its
   contents can be worked on separately. The module lists what belongs
   there and places objects relative to the room's own origin. A clinic,
   for example, gets a treatment couch, a needle tray and a wall chart.
   The building plan already fixes the toilet walls and door openings.
   We place furniture around those boundaries, then walk the furnished
   route and move anything that blocks access to the toilet or corridor.
6. **Review the draft objects.** Start new objects as simple polygonal
   models to check their size, placement and clearances. Give them IDs
   that identify the kind of object and can link it to a description.
7. **Refine the queued objects.** The workflow scans the scene's object IDs
   and queues the objects with reference cutouts ready for refinement.
   For each queued object, we make or revise a model, render it from the
   reference photo's angle, and judge the likeness. We repeat the cycle
   until the result meets the quality target or successive attempts stop
   improving it. We keep the best version. [Refinement workflow](ai_automation/05_WORKFLOW_REFINE.md)

Reconstructing the city is a slow process. The project uses millions of AI
tokens to describe references, write code and review results. Generating
images and rendering each round of revisions also takes substantial
computing power.

```mermaid
flowchart TD
    setup[Setup: Agree on scope] --> research[Research: Gather references]
    research --> layout[Layout: Build ground, shells and rooms]
    layout --> cutouts[Cutouts: Extract photo details and check access]
    cutouts --> refine[Refine: Reuse or build objects and check against photos]
    refine --> characters[Characters: Build faces, bodies and rigs]
    characters --> motion[Motion: Animate characters]
    motion --> audio[Audio: Add speech and sound]
    audio --> lighting[Lighting: Light the scene]
    lighting --> optimize[Optimize: Measure and improve performance]
    optimize --> playtest[Playtest: Test the combined game]
```

### Refinement examples

#### Cracked and peeling paint in Mei's building, 1/F

These nine game renders show the acupuncture clinic at play distance,
in close-up and under light grazing the wall. Look at the pale paint
around the cabinet and the green layer underneath. The original has
flat painted patches. The first revision makes the surface catch the
light, and the second gives the edges of the peeling paint more relief
and adds depth to the tile grout.

![First-floor clinic wall carousel showing flat paint, surface relief and raised paint edges from three angles, with review scores below](docs-project/clinic-wall-refinement.gif)

The blind review went from **18.5/40** for the original to **28.5/40**
for the latest revision shown. The intermediate revision has no recorded
score. The score applies to the wall revision across its views.

<details>
<summary>All nine wall renders and scores</summary>

![Three rows of clinic wall renders. Each row shows one revision from play distance, in close-up and under grazing light, with its review score below](docs-project/clinic-wall-refinement-stills.webp)

</details>

#### Paving slabs on Tung Tau Tsuen Road

The four slides cover every image in the published paving pass log. The
first three compare close-ups of the slab textures. Look for
lighter joints and more even color between slabs in Revision 2. Its
purple panel is the normal map, which makes small surface details catch
the light. The last slide shows the finished pavement under Mei's feet.

![Paving slab carousel showing the original texture, two revisions, and the installed pavement under Mei's feet](docs-project/paving-refinement.gif)

<details>
<summary>Still images and scores</summary>

| Original | Revision 1 | Revision 2 | Final in game |
| --- | --- | --- | --- |
| ![Early paving comparison](public/progress/textures/obj-paving-p0.webp) | ![Rebuilt slabs](public/progress/textures/obj-paving-p1.webp) | ![Refined slabs with normal map](public/progress/textures/obj-paving-p2.webp) | ![Installed pavement in the game](public/progress/textures/obj-paving-final.webp) |
| 70.4 / 100 | 78 / 100 | 91.7 / 100 | 91.7 / 100 |

[Surface study and credits](progress/reconstruction/surfaces.md#paving-slabs)

</details>

#### Image wrapping on the kettle and clinic stool

The kettle sequence starts with the original in-game model and a rejected
Hunyuan 3D draft. The Blender revisions refine the shape of the body,
handle and spout. The last two panels show the P-H3-Image paint guides
from three angles. Blender projects that paint onto the 3D mesh to give
the metal its color and wear. The in-game reviews went from **47.5/100**
to **77.5/100**. The two image guides were scored separately at **14/20**
and **18/20**. [Blender texture projection script](tools-project/blender/wing_kettle_finish.py)

![Kettle refinement from the original and Hunyuan draft through scored Blender revisions, ending with two scored P-H3-Image paint guides](docs-project/kettle-refinement.webp)

The first-floor clinic stool shows the same step on a smaller object.
Compare the unwrapped Blender mesh with the three image wraps. The
first wrap raised the score from **52.5/100** to **57.5/100**, the next
dropped back to **52.5/100**, and the retained wrap reached **62.5/100**.
The stool was scored for plausibility because there was no reference
photo for it.

![Four clinic stool renders showing the unwrapped Blender mesh and three image wraps, with scores below](docs-project/clinic-stool-refinement.webp)

## Types of scene assets

1. **Blender models.** We shape objects in Blender, a 3D modeling tool,
   and export them as `.glb` files for the game. Some exports live in
   `world/` alongside the scene code. Others, such as parts of Mei's
   building, live in `components/`.
2. **Shapes generated by code.** TypeScript in `world/` and `components/`
   can build shapes from settings such as size or color. For example,
   Kwong Wing's laundry code draws a shirt outline and gives it a color.
   This code builds the shape directly in Three.js, so the shirt needs no
   `.glb` file.
3. **Textures generated by code.** Texture generators draw details such
   as woven threads, dents or tile grout. A material can use a color map
   for its appearance, a normal map to make small bumps catch the light,
   and a roughness map to control how shiny or matte it looks. A generator
   can use a height map to calculate the normal map. Some generators only
   make the maps their material needs.
4. **Textures prepared ahead of time.** We also use saved images, such as
   scans or artwork painted with P-H3-Image. On character heads, a color
   texture wraps around the model. The face workflow can bake a normal map
   from a Blender sculpt and generate a separate roughness map for skin
   shine. [Character face workflow](docs-project/textures/faces.md)

## How the parts fit together

The folder structure reflects the scene hierarchy. Mei's building has a
`rooms/` folder, and the acupuncture clinic has its own folder inside it.
Follow the framed acupuncture chart from the street to the clinic wall.
The [street's site list](world/kowloon/ground/sites.ts) puts Mei's building
on its lot. The [building layout](world/kowloon/buildings/mei-building/layout.ts)
places the acupuncture clinic on its floor. The [clinic's `index.ts`](world/kowloon/buildings/mei-building/rooms/acupuncture-clinic/index.ts#L14)
lists the chart as `bodychart` and gives its position and orientation in
the room. The [Blender model](components/architecture/b1-parts/bodychart.glb)
supplies the frame and printed sheet. The clinic file determines where
the chart hangs.

The chart's object ID also links it to Mei's recorded description of the
chart. Tapping the chart plays a line. Some objects have a separate
approach trigger that plays a line when Mei walks close enough.
[Narration guide](game/documentary/README.md)

## Tools for building scenes

You can explore the finished scene in a browser. Install these tools for the
parts of the workflow you want to run locally.

- **ComfyUI** runs P-H3-Image when an object needs painted detail. Install
  ComfyUI and add the three model files. Follow the [ComfyUI install guide](https://docs.comfy.org/installation/system_requirements)
  and the [Kowloon painting setup](docs-project/textures/common.md#local-comfyui-setup).
- **Blender** renders reference views and bakes lighting when a room changes.
  Install Blender and make `blender` available on your PATH. The lighting
  tool also accepts `BLENDER_PATH` and reuses an existing bake when it still
  matches the room. See the [Blender download](https://www.blender.org/download/)
  and [lighting setup](engine-project/lighting/README.md).

## Run or resume a scene

Start with the [run instructions](docs/00_WORKFLOW_how_to_run.txt) and the
[Kowloon brief](docs-project/plan.md). Use Python 3.11+ and Node.js with npm.
Set up the [scene database](docs-project/scene-database.md) before running scene commands.

```sh
npm ci
python tools/workflow/scene.py snapshot lane-20261220
```

See [database setup and recovery](docs/DATABASE_how_to_manage.txt)
and [settings and budgets](docs/SETTINGS_how_to_configure.txt).

| Stage | Run guide | Agent instructions |
| --- | --- | --- |
| Agree on scope | [SETUP](docs/01_SETUP_how_to_run.txt) | [01_WORKFLOW_SETUP.md](ai_automation/01_WORKFLOW_SETUP.md) |
| Gather evidence | [RESEARCH](docs/02_RESEARCH_how_to_run.txt) | [02_WORKFLOW_RESEARCH.md](ai_automation/02_WORKFLOW_RESEARCH.md) |
| Build ground, shells and rooms | [LAYOUT](docs/03_LAYOUT_how_to_run.txt) | [03_WORKFLOW_LAYOUT.md](ai_automation/03_WORKFLOW_LAYOUT.md) |
| Extract cutouts and check access | [CUTOUTS](docs/04_CUTOUTS_how_to_run.txt) | [04_WORKFLOW_CUTOUTS.md](ai_automation/04_WORKFLOW_CUTOUTS.md) |
| Refine objects | [REFINE](docs/05_REFINE_how_to_run.txt) | [05_WORKFLOW_REFINE.md](ai_automation/05_WORKFLOW_REFINE.md) |
| Build faces, bodies and rigs | [CHARACTERS](docs/06_CHARACTERS_how_to_run.txt) | [06_WORKFLOW_CHARACTERS.md](ai_automation/06_WORKFLOW_CHARACTERS.md) |
| Animate characters | [MOTION](docs/07_MOTION_how_to_run.txt) | [07_WORKFLOW_MOTION.md](ai_automation/07_WORKFLOW_MOTION.md) |
| Add speech and sound | [AUDIO](docs/08_AUDIO_how_to_run.txt) | [08_WORKFLOW_AUDIO.md](ai_automation/08_WORKFLOW_AUDIO.md) |
| Light the scene | [LIGHTING](docs/09_LIGHTING_how_to_run.txt) | [09_WORKFLOW_LIGHTING.md](ai_automation/09_WORKFLOW_LIGHTING.md) |
| Measure and improve frame times | [OPTIMIZE](docs/10_OPTIMIZE_how_to_run.txt) | [10_WORKFLOW_OPTIMIZE.md](ai_automation/10_WORKFLOW_OPTIMIZE.md) |
| Test the combined game | [PLAYTEST](docs/11_PLAYTEST_how_to_run.txt) | [11_WORKFLOW_PLAYTEST.md](ai_automation/11_WORKFLOW_PLAYTEST.md) |

[Daily Progress](docs/PROGRESS_how_to_report.txt) shows each day's tasks,
blockers and reference images.
