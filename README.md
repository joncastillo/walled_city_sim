# Kowloon Walled City

[Play](https://kowloon.joncastillo.dev/) | [Progress](https://kowloon.joncastillo.dev/progress/)

Explore a fictional version of Kowloon Walled City in 1989. Mei is preparing Mum's birthday supper. Start by asking Uncle Keung for soy sauce at the provisions shop.

## Creation guides

- [Record progress, scores and generations](docs/progress/README.md#update-the-progress-page)
- [Set up a new scene](ai_automation/SETUP.md) or [run the workflow](ai_automation/WORKFLOW.md)
- [Run Claude Code and Codex loops](docs/WORKFLOW_how_to_run_indefinitely.txt)
- [Reuse the workflow in another project](docs/WORKFLOW_how_to_reuse_in_another_project.txt)
- [How to create a face](docs/create-faces.md)
- [How to create an object](docs/create-objects.md)
- [How to create a room or scene](docs/create-scenes.md)
- [How to add sound effects and voices](docs/create-audio.md)

## Controls

- Walk with WASD or the arrow keys. Hold Shift to run. Drag to look or turn with Q and E.
- Left-click a person to talk or an object to inspect it. Press T to advance dialogue and Escape to leave.
- On a touchscreen, use the left pad to walk and drag elsewhere to look.
- Choose weather, time, voices, subtitles and texture quality from the menu.

## Run locally

Install Node 22, Python 3.11 or later and Pillow with WebP support. From the project root run these commands.

    npm ci
    npm run dev

Open the URL printed by Vite. For production, run `npm run build`. It checks [room lighting](engine/lighting/README.md), generates [texture tiers](docs/textures/quality.md) and writes dist/. A cold lighting check needs Chrome. Changed lightmaps also need Blender and NumPy.

## Views

Append a query to the local URL.

| Query | View |
| --- | --- |
| ?story=off | Walk without the errand |
| ?preview=facade | Balconies, drying poles, aerials and aircraft |
| ?preview=mei | Walk cycle |
| ?preview=pipe | Weathered plumbing |
| ?preview=sign | Enamel sign |

## Contributing

Read [AGENTS.md](AGENTS.md). Put reusable objects in components/ and place them in world/kowloon/. Add each new object to the [texture queue](docs/textures/pending.md) in the same commit.

See the [alley](world/kowloon/kwong-ming/workshop/README.md) and [facade](world/kowloon/south/frontage/README.md) notes for historical sources and estimates.
