# Kowloon Walled City

[Play](https://kowloon.joncastillo.dev/) | [Progress and references](https://kowloon.joncastillo.dev/progress/)

Explore a fictional version of Kowloon Walled City as Mei, a girl growing up
there in 1989. There is no mission. Walk around, look closely and listen to
what she has to say about the place.

The game opens on Kwong Ming Street. **Experimental version** in Controls opens
a north block traced from a resident plan. Shops, interiors and building heights
there are partly guesses. [Map notes](docs/map-block.md)

## Controls

- **Walk:** WASD or the arrow keys. Hold Shift to run. On a phone, nudge the
  left stick to walk and push it to the edge to run.
- **Look:** Drag the scene. On a keyboard you can also turn with Q and E.
- **Listen:** Click or tap an object, sign or poster, or press F, and Mei talks
  about it. She reads signs aloud in English. Escape stops her.
- **Photos:** Tap a thumbnail at the lower right to see a photo of the real
  place, its credit and what Mei says about it.

Open **Controls** to change the time of day, weather, texture quality, voice
language, subtitles or version. Some newer lines are recorded in English only.

## Run locally

Install Node.js 22, Python 3.11 or later and Pillow with WebP support.
From the project root:

    npm ci
    npm run dev

Open the address Vite prints. `npm run build` checks the TypeScript, prepares
the textures and writes the site to `dist/`. Checking the baked lighting needs
Chrome. Rebuilding it also needs Blender and NumPy.
[Lighting setup](engine/lighting/README.md)

| Local address | Opens |
| --- | --- |
| `/` | Original lane |
| `/?preview=block` | North block |
| `/?preview=block&view=top` | North block from above |
| `/?preview=street&full` | The whole traced street, in plain blocks |
| `/?preview=facade` | Flyover of the outside |
| `/?preview=mei` | Mei's walk cycle |
| `/?preview=pipe` | Weathered pipework |
| `/?preview=sign` | Enamel sign |

## Work on the project

Read [AGENTS.md](AGENTS.md) and the [Kowloon settings](docs/scene-workflow.md).
Record each new or improved object or scene in the [ledger](docs/textures/pending.md).

- Start a new scene with [SETUP.md](ai_automation/SETUP.md).
  Build or resume one with [WORKFLOW.md](ai_automation/WORKFLOW.md).
- Run it for a long time with the [long-run instructions](docs/WORKFLOW_how_to_run_indefinitely.txt),
  or [copy the workflow to another project](docs/WORKFLOW_how_to_reuse_in_another_project.txt).
- Guides for [faces](docs/create-faces.md), [objects](docs/create-objects.md),
  [scenes](docs/create-scenes.md) and [audio](docs/create-audio.md).
- [Record a progress update](docs/progress/README.md#update-the-progress-page)
  and follow the [release guide](docs/releases.md) when publishing.
