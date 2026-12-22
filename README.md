# Kowloon Walled City

This project recreates a small part of Kowloon Walled City as it was in 1989.
As you explore, Mei, a fictional girl growing up there, explains the places
you visit and shares stories about everyday life and culture in Hong Kong.

[Explore Kowloon with Mei](https://kowloon.joncastillo.dev/)

Choose **First person** or **Third person** in Controls, or press **V**
while walking. [Start in first person](https://kowloon.joncastillo.dev/?camera=first).
On phones, choose **Sharper view** in Controls to raise the resolution.
Switch back to **Auto resolution** if movement slows down.

![Mei in Kwong Ming Street beside a lit noodle works, with overhead cables and a wet alley floor](docs-project/kwong-ming-night.webp)

## How the scene takes shape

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
shape the head in Blender. Krea can fill in missing skin detail. The
checker looks for a consistent likeness as the character turns and speaks.

For repeating surfaces, the agent writes or reuses code that draws patterns
such as tiles and grout. These are called procedural textures. When the code
cannot capture a distinctive detail, such as the artwork on a carton, the
agent uses Krea to paint it.

![Scene workflow: collect photo cutouts, lay out the scene, reuse or build objects, and refine them against the photo. Then add motion and voices and test in game.](docs-project/scene-workflow.png)

## Tools for building scenes

You can explore the finished scene in a browser. Install these tools for the
parts of the workflow you want to run locally.

- **ComfyUI** runs Krea when an object needs painted detail. Install ComfyUI
  with Krea 2 support, add the three model files and point its input and
  output folders at the checkout. Follow the [ComfyUI install guide](https://docs.comfy.org/installation/system_requirements)
  and the [Kowloon painting setup](docs-project/textures/common.md#local-comfyui-setup).
- **Blender** renders reference views and bakes lighting when a room changes.
  Install Blender and make `blender` available on your PATH. The lighting
  tool also accepts `BLENDER_PATH` and reuses an existing bake when it still
  matches the room. See the [Blender download](https://www.blender.org/download/)
  and [lighting setup](engine-project/lighting/README.md).

## Run or resume a scene

Start with the [run instructions](docs/00_WORKFLOW_how_to_run.txt) and the
[Kowloon brief](docs-project/plan.md). Use Python 3.11+, SQLite 3.38+
and Node.js with npm. From the repository root, prepare this checkout once.

```sh
npm ci
python tools/workflow/scene.py init
python tools/workflow/scene.py import
python tools/workflow/scene.py snapshot lane-20261220
```

Run init again after a schema update. See [database setup and recovery](docs/DATABASE_how_to_manage.txt),
[Cloudflare status](docs-project/cloudflare.md) and [settings and budgets](docs/SETTINGS_how_to_configure.txt).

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
