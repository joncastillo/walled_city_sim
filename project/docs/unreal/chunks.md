# World in chunks

This branch is a fork that adds a second client: an Unreal Engine 5.8 game with ray tracing. Both clients are meant
to fetch the same world from a server, piece by piece, as the player walks.

The web game builds the world in TypeScript when the page opens. An export step writes that world out once, as files.

    web game (TypeScript)  --export-->  chunk files  --server-->  Unreal game
                                                              \->  web client (not built yet)

## Make and serve the chunks

1. Start a dev server: `npx vite --port 5391 --strictPort`.
2. Build the scene once and keep it open: `node tools/chunks/host.mjs http://127.0.0.1:5391`.
   It prints "ready" after about nine minutes. It uses the graphics card and several GB of memory.
3. Export: `node tools/chunks/export.mjs --radius=40`. Leave out `--radius` for the whole world.
   `--start=NAME` picks a start from `world/kowloon/starts.ts` (`arrival` if left out).
4. Serve: `node tools/chunks/serve.mjs`. The world is then at `http://127.0.0.1:5392/`.

The files go to `.local/chunks/world/`. They are large and are not kept in Git.
Run the tests with `node --experimental-strip-types --test tools/chunks/chunks.test.mjs`.

## Format

| File | Holds |
| --- | --- |
| `manifest.json` | The list of chunks, the lamps, the sun and the start |
| `chunks/X_Y_Z-HASH.glb` | Everything that stands still in one cube of the world, named after its contents |
| `pictures/HASH.png` | One picture, named after its contents and shared by chunks |

Units are metres with y up, as in the web game and in glTF. The world is cut into cubes of 8 m. A thing belongs
to the cube that holds the middle of its box, so a chunk's `box` in the list can reach past its cube.

Each chunk lists the byte size of its geometry and the pictures it uses. The manifest lists picture sizes once.
On launch, Unreal counts each required file once and checks the disk cache before it starts downloading
the opening area. Older manifests show the bytes received and the chunk progress with no download total.

A chunk is a binary glTF 2.0 file with one mesh. Each part of the mesh is one look (material). Points are already in
world metres: no node moves them. Numbers are 32-bit. Pictures are named by address (`../pictures/HASH.png`).
A look can use `KHR_materials_emissive_strength` and `KHR_materials_unlit`, and `extras.lamp` marks a bulb or sign.
The metallic-roughness picture keeps roughness in green and metalness in blue. Where a map is missing,
the material's scalar value still applies. The export uses a single UV placement for these maps.
Normal maps preserve the source strength in `normalTexture.scale`. If the horizontal and vertical strengths differ,
`normalTexture.extras.scaleXY` holds both values for Unreal. Older chunks default to full strength until re-exported.
If a surface only has a bump map, the exporter turns changes in its red channel into a tangent-space normal map.
The conversion uses a texel step. The web shader takes a screen-pixel step, so the result can vary with distance.
It skips compressed height pictures, a different UV layout and cement panels with generated coordinates.
An authored normal map always takes priority. Gauze uses its green thread coverage as opacity and its red thread
shading as colour. Its filtered translucent material does not reproduce WebGL's per-sample depth or backlighting.
A surface with an authored lightmap has `extras.light` with the texture index and gain. Its coordinates are in
`TEXCOORD_1`. Unreal uses the scene fixtures by default. `-WebBakes` displays the exported diffuse lightmaps for comparison.
The main alley reflector exports its original basin mask as the opacity of a thin, reflective water surface.
`extras.noCollision` keeps that surface out of walking collision. The manifest also records rain areas for Unreal's
`-Rain` mode, which animates falling streaks in those areas. A sheltered area of no size is a leak: `drip` names its
bead (`pipe`, `wall`, `runoff` or `thread`) and the seconds between drops. `curtain` lists the edge of a sheet that
pours in heavy rain. `Sky/FallingWater.cpp` draws both, with the numbers of `leaks.ts` and `drip/curtain.ts`. A scene
exported before these fields existed shows plain drops and no waterfall.
The film that the paving's shader draws there becomes one smooth sheet with a picture of its pools (`lane-pools.ts`).
The concrete under it is exported dull (`chunkDull`). Scans used only for their brightness are stored grey (`chunkGrey`).

`manifest.json`:

    { "version": 1, "assetRevision": "SHA-256 of the manifest before adding this field",
      "immutableAssetNames": true, "cell": 8,
      "chunks": [{ "id": "0_0_-1", "file": "chunks/0_0_-1-HASH.glb", "bytes": 1, "triangles": 1, "box": [[x, y, z], [x, y, z]] }],
      "lamps": [{ "at": [x, y, z], "color": [r, g, b], "strength": candela, "reach": metres, "fill": false, "room": true }],
      "sun": { "at": [x, y, z], "toward": [x, y, z], "color": [r, g, b], "strength": 1 },
      "start": { "at": [x, y, z], "yaw": radians } }

The optional `objects` list holds a public object ID and, where available, its title and English caption.
A chunk's optional `inspect` array maps collision faces to that list. Each triple gives the first face, the end
(exclusive) and the object index, all starting at zero. Count faces in material order. Skip nonblocking surfaces
and triangles that repeat a corner. Gaps have no subject. This index does not change the GLB file or its hash.

Colours are linear. Unreal skips lights marked `fill`, including a movable
home lamp parked in the shop when the browser switches it off.

### Fluorescent lights

The two shop tubes carry a `tube` vector in world metres and a `tubeRadius`
in metres. For example, `[2.213, 0, 0]` runs from 1.1065 m left of `at`
to 1.1065 m right. The exporter measures the luminous glass. Older lists
without these fields keep their point lights.

Only a material slot made entirely of glowing glass inside a measured
tube lets the light pass through. A mixed slot, the casing and nearby
objects retain their shadows. The glass at either end belongs to the same
lamp. Creating extra lights there made the wall bright while the cabinet
stayed dark. Moving the light below the glass instead caused glare.

For the 31 December check we used the same night cameras and three nearby
chunks in the local Unreal client. We kept the street exposure fixed.
Median pixel brightness in the side view went from 20.3 to 35.7 on a
0 to 255 scale. The WebGL reference was 40.5. In the view looking up at
the tube it went from 101.7 to 69.9, against 79.3 in WebGL. These are
screen readings from the local test. The public loader needs a new build
and a manifest with the tube measurements to show the change.

## Outside the static chunks

- People, animals and objects that are moved while drawing, such as the flyover. Sprites, lines and points.
- Wear and dirt that a patched shader paints, the web reflection camera and its live ripple effects.
- Pictures are plain PNG, and shapes are not packed. A full export is many GB.

## Unreal game

The project is in `unreal/Kowloon/`. It has no map and no models of its own. On an empty map it makes a sky, reads
`manifest.json` from the server named in `Config/DefaultGame.ini`, and keeps the chunks within 60 m of the player
standing. See [the Unreal notes](../../../unreal/Kowloon/README.md) to build and run it.

Unreal checks the server's manifest when entering the map. It stores downloaded GLBs and pictures in
`Saved/ChunkCache`. New exports declare `immutableAssetNames` and reuse unchanged files by their content-named
URLs across world revisions. Editing a chunk or its texture changes the URL and the client downloads the new file
when it needs that area. Set the `KOWLOON_DOWNLOADS` environment variable to a full folder path to keep these
files there instead, so several builds can share them. Publish the files before the manifest and give any edited file a new content name.
Older manifests use a separate cache per revision. Unreal still builds render and collision data when it loads a chunk.

## Publish the native scene

Export without a radius from the release revision. From `project/`, run
`node tools/chunks/publish.mjs .local/chunks/unreal-original` with
`CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in the environment.
The command checks the exported files and uses the AWS CLI with an R2-enabled
Cloudflare token to sync the chunks and pictures. S3 multipart uploads handle
large chunks, and a retry reuses immutable files already uploaded. The manifest
is uploaded last. The website Worker serves that export at
`https://kowloon.joncastillo.dev/unreal-scene/`.

From the clean release checkout, run `npm run build:windows -- --release`.
Find both archives under `.local/builds/unreal/<version>/`. The version is the
short Git commit for the build. Verify that the loader fetches the public
manifest, then upload both archives to the GitHub release `unreal-preview`.
Keep the version in each filename.

Run `npm run release:site` after both uploads finish. The homepage displays
the commit and links to the matching Windows and Linux archives from the newest
complete pair. Keep older assets if their published download URLs are still in use.

### Publish lighting without re-exporting meshes

Use the full running export scene and the exact current public
`/unreal-scene/manifest.json` as the starting point. Save the public manifest
locally as `current-manifest.json`. From `project/`, run:

    node tools/chunks/export.mjs --lighting-from=current-manifest.json --out=.local/chunks/lighting
    node tools/chunks/publish.mjs .local/chunks/lighting --lighting-only --dry-run

The export reads the lights from the running scene and keeps the chunk list,
objects, start position and other scene data from the public manifest.
After reviewing the result, drop `--dry-run` to publish. The publish command
checks the live manifest again and uses its storage ETag to prevent
overwriting a newer scene revision. It uploads the manifest alone.

Use the full scene export when geometry, textures, baked lightmaps or other
scene data change. Its upload reuses unchanged content-named chunks and images.
Rebuild the Unreal executable when native code or packaged content changes.

## Include the residents

Mei ships with the loader. The other residents use a separate level.
To include the animated cast, export it from the local scene with
`node tools/chunks/cast.mjs http://127.0.0.1:5173 .local/chunks/unreal-cast high --all`
from `project/`. Run `unreal/Kowloon/Tools/import_cast.py` with the Unreal
Python commandlet, then pass `--with-cast` to `build-loaders.mjs`. The
packaged cast uses the recorded animation loops. The city still streams from
the scene server.

The development page advances the scene at 30 steps per second. Each ten-second
take includes 301 poses, counting the start and end. This avoids a negative
first step when a browser frame predates the recorder's clock. An update error
or a completely frozen set of rigs stops the recording. A particular resident
can still stand still during the take. Check the moving and still entries in
`cast-progress.jsonl` and watch the imported animation before packaging.

Use a fresh output folder after changing the scene. For an interrupted export
of the same scene, add `--resume`. The exporter skips old progress entries
that have no motion check and records those characters again. Only use the
manifest from a successful export. The recorded loops do not include the
browser's conversations or responses to visitors.

The cast export binds rigid attachments such as hair and rollers to their
original joints. Otherwise the importer can leave them at the last recorded
pose while the actor moves. Check the head and its reflection during a turn.
The export also converts bump maps on the recorded characters to normal maps
because the Unreal importer skips the glTF bump extension.

### 31 December recording check

The earlier export contained 25,800 tracks but no changing poses. The
scene had reported a shop update error while the recorder continued
sampling. In the new ten-second take, 11 of 161 characters moved, 144
held one pose and six had no tracks. The Unreal editor imported and
placed the 11 moving characters with animation. The barber and customer
were visible in the mirror. This check does not cover a packaged full
cast or prove that a resident with a still pose has no other animation.
