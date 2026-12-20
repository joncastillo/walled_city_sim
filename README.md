# Kowloon Walled City

[Play](https://kowloon.joncastillo.dev/) | [Progress and references](https://kowloon.joncastillo.dev/progress/)

Explore a fictional version of Kowloon Walled City in 1989.
Start with Mei on Tung Tau Tsuen Road and turn into Alley B. Seven shop interiors
open onto the north block, including a barber, a dentist and a noodle
factory. The ground outlines follow a resident plan. Shop assignments,
interiors and building heights are partly inferred. [Map notes](docs/map-block.md)

The original Kwong Ming Street scene has a separate story. Choose **Original
version** in Controls to help Mei get soy sauce for Mum's birthday supper,
or [walk the original lane without the errand](https://kowloon.joncastillo.dev/?area=lane&story=off).

## Controls

- **Keyboard and mouse:** Walk with WASD or the arrow keys. Hold Shift to run.
  Drag to look, or turn with Q and E.
- **Touch:** Nudge the left stick to walk. Push it to the edge to run.
  Drag elsewhere on the scene to look.
- **Location photos:** Tap a thumbnail at the lower right to see the full
  photo, its credit and Mei's commentary. Mei reads it in English. Choose
  **Voices off** to read silently, or **Location photos off** to hide the thumbnails.
- **Original lane:** Click a person or press T to talk. Click a nearby
  object to inspect it. Escape closes a conversation.

Open **Controls** to change the time, weather or texture quality, switch
versions, or open the progress page.

## Run locally

Install Node.js 22, Python 3.11 or later and Pillow with WebP support.
From the project root:

    npm ci
    npm run dev

Open the URL Vite prints. Run `npm run build` to check TypeScript, prepare
texture tiers and write the production files to `dist/`. A cold lighting
check needs Chrome. Rebuilding changed lightmaps also needs Blender and
NumPy. [Lighting setup](engine/lighting/README.md)

| Local URL | Opens |
| --- | --- |
| `/?preview=block` | Playable north block |
| `/` or `/?area=lane` | Original lane and birthday errand |
| `/?area=lane&story=off` | Original lane with the errand disabled |
| `/?preview=block&view=top` | North block from above |
| `/?preview=facade` | Facade flyover |
| `/?preview=mei` | Mei's walk cycle |
| `/?preview=pipe` | Weathered plumbing |
| `/?preview=sign` | Enamel sign |

## Work on the project

Read [AGENTS.md](AGENTS.md) and the [Kowloon settings](docs/scene-workflow.md).
Record each new or refined object or scene in the [ledger](docs/textures/pending.md).

- Start a new scene with [SETUP.md](ai_automation/SETUP.md).
  Build or resume one with [WORKFLOW.md](ai_automation/WORKFLOW.md).
  The workflow links to the relevant subtasks.
- Use the [long-run instructions](docs/WORKFLOW_how_to_run_indefinitely.txt)
  or [copy the workflow to another project](docs/WORKFLOW_how_to_reuse_in_another_project.txt).
- For Kowloon files and commands, see [faces](docs/create-faces.md),
  [objects](docs/create-objects.md), [scenes](docs/create-scenes.md)
  and [audio](docs/create-audio.md).
- [Record a progress update](docs/progress/README.md#update-the-progress-page)
  and follow the [release guide](docs/releases.md) when publishing.
