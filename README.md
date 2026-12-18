# Kowloon Walled City

Create reusable objects in `components/<category>/<slug>/` and place instances in the appropriate `world/kowloon/` module. Add every new object to the [texture queue](docs/textures/pending.md) in the same commit, even when the first material is a placeholder. Follow the [shared refinement instructions](docs/textures/common.md).

[Explore Kowloon](https://kowloon.joncastillo.dev/) | [Development log](https://kowloon.joncastillo.dev/progress/)

A third-person browser study of a fictional girl growing up in Kowloon.
The first errand takes Mei from a covered lane to a noodle workshop and home.
No AI service or model download is required.

## Run

With Node 22 installed, run npm ci and npm run dev. Open the local URL printed by Vite.
Run npm run build for the production bundle in dist/.

- Walk with WASD or arrows. Hold Shift to run. Drag to look or turn with Q and E (Delete and Page Down also work). On touchscreens use the left pad and drag elsewhere to look.
- Find the warm yellow sign on the right. Enter the workshop and approach the roller on the left. Tap the action or press Space. Return past the crates and enter the red doorway.
- Change weather and intensity at the top right. View flyover opens the separate facade study. Drag to orbit, zoom to inspect windows and replay for sound.

## Views

Append a query to the local URL.

| Query | View |
| --- | --- |
| ?story=off | Walk without the errand |
| ?home=original | Compare the closed partition with the default opening |
| ?preview=facade | Balconies, drying poles, aerials and aircraft |
| ?preview=mei | Walk cycle |
| ?preview=pipe | Weathered plumbing |
| ?preview=sign | Enamel sign |

The [alley](world/kowloon/kwong-ming/workshop/README.md) uses two approximate map junctions. The [facade](world/kowloon/south/frontage/README.md) is an unplaced study. The game is not a measured reconstruction. See [project guides](AGENTS.md) before contributing.

## Lighting builds

Run npm run build. The [per-scene lighting step](engine/lighting/README.md) reuses current lightmaps and regenerates stale ones before texture tiers are packed. Players need no Blender installation.
