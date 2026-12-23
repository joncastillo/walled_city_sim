# Kowloon Walled City

This project recreates a small part of Kowloon Walled City as it was in 1989.
As you explore, Mei, a fictional girl growing up there, explains the places
you visit and shares stories about everyday life and culture in Hong Kong.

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

[Reconstructing Kowloon Walled City](docs/reconstruction/) follows the
work from a resident's street plan to a walkable building. Explore the
[map and cutaways](docs/reconstruction/kwong-wing/),
[face paintings](docs/reconstruction/faces.md) and
[illustrated run archive](docs/reconstruction/runs.md).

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

Each carousel shows every image in the published pass log, from the
original to the installed result. Some images show several variants or
include a reference crop. The scores are out of 100 and measure texture
similarity to a reference scan.

#### Peeling stairwell paint

The first slide shows the original paint texture on the left and the
reference plaster scan on the right. Look for the shift from hard-edged
peeling patches to vertical damp streaks. We installed the softer finish
because it looked more convincing on the wall.

![Stairwell plaster carousel showing the original paint beside the reference, two revisions, and the installed texture](docs-project/stair-plaster-refinement.gif)

<details>
<summary>Still images and scores</summary>

| Original | Revision 1 | Revision 2 | Final texture |
| --- | --- | --- | --- |
| ![Original paint and reference](public/progress/textures/obj-stairplaster-p0.webp) | ![Hard-edged damp and peeling paint trials](public/progress/textures/obj-stairplaster-p1.webp) | ![Three damp-streak variants](public/progress/textures/obj-stairplaster-p2.webp) | ![Installed plaster texture](public/progress/textures/obj-stairplaster-p3.webp) |
| 41.8 / 100 | 94.8 / 100 | 92.1 / 100 | 90 / 100 |

The other two damp-streak variants in Revision 2 scored 87 and 84.5.
[Surface study and credits](docs/reconstruction/surfaces.md#stair-plaster)

</details>

#### Paving slabs on Tung Tau Tsuen Road

The first three slides compare close-ups of the slab textures. Look for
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

[Surface study and credits](docs/reconstruction/surfaces.md#paving-slabs)

</details>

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
blockers and reference images. [Port the template](docs/PORTING_guide_for_creating_similar_projects.txt)
to reuse it in another scene.
