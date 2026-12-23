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

We use maps and elevation references to estimate the dimensions in metres.
Each building fits a reserved footprint. We lay out stairs, toilets
and corridors before fitting individual rooms. We test
access with draft furniture, then extract and index details from photos.
The maker looks for reusable models and submits a matched game render.
A separate checker compares the cutout and render. Each new best resets
the count. Three consecutive ties or declines finish the cutout.

For [character faces](docs-project/textures/faces.md), we use photos to
shape the head in Blender. P-H3-Image can fill in missing skin detail. The
checker looks for a consistent likeness as the character turns and speaks.

For repeating surfaces, the agent writes or reuses code that draws patterns
such as tiles and grout. These are called procedural textures. When the code
cannot capture a distinctive detail, such as the artwork on a carton, the
agent uses P-H3-Image to paint it.

Start a new scene with Setup. When you resume, pick a stage whose inputs
are ready.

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

Use [batch capture](docs/CAPTURE_how_to_run.txt) for static studies.
Save a camera once and send the checker just the reference and game crop.
Unchanged frames can be reused without opening Chrome. See
[scoring and completion](docs/SCORING_how_to_review.txt) for the retry rule.

[Coordinate all stages](ai_automation/WORKFLOW.md) or
[port the workflow to another project](docs/PORTING_guide_for_creating_similar_projects.txt).
