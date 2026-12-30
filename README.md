# Kowloon Walled City

Explore a reconstruction of part of Kowloon Walled City as it stood in 1989.
Mei, a fictional girl growing up there, guides you through the streets and
shares stories about everyday life in Hong Kong.

- [Walk with Mei in third person](https://kowloon.joncastillo.dev/?camera=third)
- [Walk as Mei in first person](https://kowloon.joncastillo.dev/?camera=first)
- [Follow the project's progress](https://kowloon.joncastillo.dev/development_log)

Press **V** to switch views. On phones, choose **Sharper view** in Controls to
raise the resolution or **Auto resolution** if movement slows down.

![Mei in Kwong Ming Street beside a lit noodle works, with overhead cables and a wet alley floor](project/progress/reconstruction/kwong-ming-night.webp)

## Project goals

1. Gradually build a faithful recreation of Kowloon Walled City using available references.
2. Create detailed, realistic scenes with believable environments and characters.
3. Make the simulation run smoothly across a range of devices, including phones.

## Inspirations and contributions

Three projects inspired this work. Folding@home inspired the distributed
workflow, while the *Sutro Baths* AI video by Astra and Norio's *K&#333;enji Station*,
made with Astra, inspired the reconstruction.

A shared task queue lets the codebase scale in the Folding@home style. Many
contributors can work in parallel to add new artefacts or refine existing ones.
You can also share reference photos or report a detail that needs correcting.
[How to contribute](project/docs/contributors.md)

The website's News and Chat panel shows who is working and what each helper
is building. Here are three Vast workers improving different parts of the city
on 27 December 2026.

<img src="project/docs/progress/vast-work-panel.webp" width="360" alt="Public work panel showing three Vast workers improving the Walled City">

## How the scene takes shape

1. Gather maps, photographs and accounts. Record where details are inferred.
2. Lay out streets, buildings and rooms, then place models and furnishings.
3. Render objects from reference viewpoints, review the results and refine them.
4. Light and playtest the combined scene, then check performance across devices.

Read the [illustrated reconstruction guide](project/progress/reconstruction/) or the
[full scene workflow](agentic_workflows/WORKFLOW.md).

### Refining the clinic wall

Two revisions added relief to the peeling paint and depth to the tile grout.
The wall's blind review score rose from **18.5/40** to **28.5/40**.

![Clinic wall comparison showing the original surface and two revisions from three angles](project/progress/reconstruction/clinic-wall-refinement.gif)

See the [full renders and scores for the wall, paving, kettle and stool](project/progress/reconstruction/refinement-examples.md).

## Run locally

Use Node.js with npm and Python 3.11 or later.

```sh
npm ci
npm run dev
```

Vite prints the local address. For scene automation, start with the
[run instructions](docs/00_WORKFLOW_how_to_run.txt) and
[scene database setup](project/docs/scene-database.md). The
[build guide](project/docs/build.md) covers lighting bakes and release builds.

### Build and Admin tools

Run `npm run admin` from the repository root. Open the local address it
prints to start a build or open Merge Review and Vast Fleet. For terminal
builds and port options, see the [Admin guide](project/docs/merge-patches.md#start).

## Architecture and porting

The reusable engine and scene-building tools are separate from Kowloon's
assets and layout. That makes it possible to port the workflow to a new
environment and build a different world with the same tools.

Kowloon assets, site pages, and build output live in `project/`. The shared engine,
tools, and [agentic workflows](agentic_workflows/WORKFLOW.md) live at the repository root.

See the [architecture](project/docs/architecture.md), [shared code guide](docs/shared-code.md),
and [porting guide](docs/PORTING_guide_for_creating_similar_projects.txt).
