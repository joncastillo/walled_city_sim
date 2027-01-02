# How the game is built

From the source to the files that a browser loads. To publish a build, see
[releases](releases.md). For why the parts work as they do, see the
[architecture](architecture.md).

Run `npm run` commands from the checkout root. Run direct Vite commands
and the commands under `tools/` from `project/`.

Nothing in this list needs work for a new object. If your object needs a step by
hand to look right or to fit a phone, the build is wrong: fix the step.

## The whole way

| Step | Command | Makes | When |
| --- | --- | --- | --- |
| 1. Path traced light | `npm run bake:areas` | `area-light/` maps, in Git | By hand, after a chosen place changed |
| 2. Room light | `npm run bake:room -- ROOM_FOLDER` | `surface-light.*` maps, in Git | By itself, at the start of step 3 |
| 3. The game | `npm run build` | `project/dist/` | Every release |
| 4. Phone, Mid and Ultra scenery | `npm run ready:all` | `project/dist/ready/` | Every release, after step 3 |
| 5. Simple street | `npm run simple:all` | `project/dist/simple/` | Every release, after step 4 |
| 6. Check and publish | `npm run release` | The live site | Runs steps 2 to 5 itself |

`dist/` is never in Git. The light maps are, so commit the ones that change.

## Step 3: the game

`npm run build` does these in order and stops at the first that fails:

1. Bakes again each room whose inputs changed (`tools/lighting/bake-surfaces.mjs`).
2. Checks the modules and the building (`npm run check:modules`), then the types
   (`tsc`).
3. Runs Vite (`vite.config.ts`), which:
   - makes the smaller pictures and models for Mid and Low
     (`tools/street_tiers.py`, `texture_previews.py`);
   - packs the 3D models for download (`tools/pack-models.ts`);
   - writes the last Chinese and other special letters in the code as `\u` codes
     (`tools/plain-code.ts`), as one of them doubles a file's size in memory;
   - puts the street's code in a file of its own;
   - gives each file a name made from its contents, so that a return visit
     fetches only what changed;
   - writes the version and a short note on current work on the front page.

To try a change without baking, run `npx vite build` alone. A computer builds the
street in the browser from these files.

## Original map renderer trial

Run the original game scene through native WebGPU on a desktop at
`/play?graphics=play&engine=webgpu&textures=high&ready=off`. It uses
the original source assets and checked-in bakes. The separate chunk-based
alley and Unreal clients use the [exported world](unreal/chunks.md).

The project's finishes are written once, as patches of the Three.js WebGL shaders
(`onBeforeCompile`). On WebGPU they are translated the first time they are drawn
([gpu-shaders](../../engine/gpu-shaders/index.ts)), so a new finish needs no port. The High lens,
sky, wet ground, water films and salon mirror have their own WebGPU shaders.
Other custom `ShaderMaterial` finishes are skipped and counted until they are ported.

On desktop Ultra, both browser renderers place the live salon reflection behind
the worn glass in the prebuilt street. The pane follows the glass as its piece
loads and leaves. The second view runs only near the front of the glass with
the pane in view. Check `?start=salon` and turn towards the door and back.
Reflected surfaces can request shaders without bringing back boxes in the
main view. Once the first solid surface of a piece shows, its boxes fade even
if some details still need their shaders.

`?engine=webgpu&textures=low` runs the [street made ahead](#step-4-the-street-for-phones)
on WebGPU instead, in a finished build with its `ready/` folder. In eight places
compared on 2026-12-28 it looked the same as on WebGL, but see-through things such as
rain, glass and pools of lamp light are a little brighter: they are mixed before the
brightness curve, as at High. On a Mac the alley ran at 56 frames a second against 51.
New
things fade in once their shader is built, and what walls hide is not drawn.
`?wait=off` draws everything at once and `?covered=draw` draws what is hidden, to compare.

Every game release exports the phone, Mid and Ultra packs in sequence. Ultra uses
`high` in file names. To repeat just one desktop export after a web build, run
`npm run ready -- --tier=mid` or `npm run ready -- --tier=high` from the checkout root.
Both group the world into spatial chunks, preserve mesh detail, and share painted
textures as content-named PNG files. Mid uses its usual
texture tier and High keeps the encoded texture dimensions on load. The output
uses separate manifests and content names, so the phone cache stays available.
Open `/?engine=webgpu&textures=mid&ready=on` or
`/?engine=webgpu&textures=high&ready=on` to test them. Add
`--from=http://127.0.0.1:5424` to export from a local development server.
Desktop draws real geometry as chunks arrive. The bounds index gives nearby
floor and wall chunks priority. Use `?boxes=on` to inspect the phone-style
stand-ins on desktop.
Use the same ready option with WebGL to compare the two renderers. Check the
character list and the export's omissions before treating the streamed world as
a match for the original game.

Graphics Setup opens before normal play. Open it again from the in-game
settings or with `/play?graphics=setup`. Phones start with Phone scenery.
Choose Mid or Ultra scenery separately from texture quality to try a
desktop pack with a smaller streaming budget. After an interrupted launch,
the setup shows the lower choice before you enter the city.

On mobile, shader preparation runs in smaller batches while the loading
game is visible. Long individual driver calls can still delay input.
The benchmark generates independent meshes and textures in batches and saves
checkpoints as allocation rises. Reopen the page if the browser crashes. The
suggested streaming budget leaves a 20 percent reserve and can exceed the
manual presets for the tested renderer and texture quality. The report
distinguishes estimated asset memory from the JavaScript heap when available.

For a quick material comparison, run `node tools/finish-check/compare-finishes.mjs` in `project/`.
It uses local Chrome, needs no API or server and renders the same cards in WebGL and WebGPU.
It writes `.local/renderer-comparison/finishes/index.html` and `report.json`.
Use `--ready` to sample twelve common shader programs from the prebuilt original block and homes.
Pack reports go into `finishes-high` or `finishes-mid` alongside the source report.
Use `--ready=dist/ready` for another directory. Add `--tier=mid`, `--limit=40` or
`--match=mosquito` to narrow the run. The pack needs its matching pictures. Counts
refer to material entries, which can repeat across pieces.

Look at the biggest differences first. The score is the larger change in average colour or
local contrast across four-pixel squares, in percent of the display range. A high score is a
reason to look at the object in the scene. A flat card cannot test every mesh, light probe,
view angle or moving effect. The Unreal column reports what the glTF exporter carries over.
Check actual Unreal lighting and geometry in a matching Windows or Linux view.

With the local Vite server running, use
`node tools/capture/compare-renderers.mjs http://127.0.0.1:5396` to record
load time, frame times, material coverage and fixed views of the alley,
Tung Tau Tsuen Road, the shops and both rooftops. The script writes to
`.local/renderer-comparison/`. Treat the results as diagnostic until the
captures and material coverage match.
To compare the prebuilt package on both renderers, use
`node tools/capture/compare-renderers.mjs http://127.0.0.1:5425 streamed`.
Add `--tier=mid` to use Mid. This also records the number of assets requested
at startup, how many areas stand at each view, and a shot looking up the facade.

## Step 4: the street for phones

A phone cannot hold the street while it is built. `npm run ready` opens the
finished game in Chrome, lets it build everything once and saves the result
([more](architecture.md#the-street-made-ahead-for-phones)). In order:

1. **Collect.** Every mesh becomes a still shape and is cut into parts of at most
   2.5 m (`still.ts`, `parts.ts` in `engine/ready-made/`).
2. **Look.** From every spot she can walk to, the graphics card finds which parts
   are in sight (`spots.ts`, `sight.ts`). Parts that are never seen are left out.
3. **Group.** Parts seen from the same spots go in one piece (`divide.ts`).
4. **Trim.** Detail finer than a point of the phone's screen, from the nearest
   spot that sees it, is left out (`trim.ts`).
5. **Merge and write.** Each piece is merged and saved with its pictures and
   shaders (`pieces.ts`, `pack.ts`), with plain boxes to show until it arrives
   (`rough.ts`).

It needs a finished `dist/`, Chrome and about 8 GB of free memory, and takes five
to ten minutes. `CHROMIUM_PATH` names another browser. The report at the end says
how many pieces, megabytes and triangles there are, and what was left out.

Run it again after every build. The pieces hold the shaders and pictures of the
build they came from.

The Low game streams the Tung Tau Tsuen Road pavement cast separately from
these scenery files. The cast uses the existing clothes and street positions.
Only nearby groups are built, and their geometry counts against the same
budget as the scenery. Older phone packs also get these residents.
From `project/`, run `node tools/performance/phone-crowd-check.mjs PATH_TO_READY` with a
saved phone pack to check both ends of the pavement in an emulated iPhone.

## Step 5: the simple street

`npm run simple:all` makes the simple street for each graphics setting from
the finished pieces. It stands in for what has not arrived yet. It saves its
work in `.local/simple-kept`, so a bake that was stopped goes on from there, and
the next one only paints what changed. `PAGES=1 BATCH=60` needs the least
memory. Keep 10 GB free, as Mid used up to that on 2027-01-02.

## Step 6: check and publish

For welcome and Progress changes, `npm run release:site` builds and releases the
website without running game builds or bakes. See the [website release guide](releases.md#publish-the-website-only).

`npm run release` (`tools/publish.mjs`) runs only on a clean main:

1. `npm run check:seams`
2. `npm run report`
3. `python tools/daily_board.py --release` refreshes the Daily Tracker from the scene database
4. `npm run build`
5. `npm run ready:all` checks each pack against the files written in that run, and
   `npm run simple:all` makes the simple street of each.
6. The public board (`tools/public-board.mjs`)
7. A check that `dist/` holds only files on its list, then the upload

## Try a build

    npx vite build --outDir .local/dist-new
    node tools/make-ready.mjs .local/dist-new
    npx vite preview --outDir .local/dist-new

Open `/play?safe=1` to see what a phone sees.

To compare with every triangle kept, set `MAKE=&trim=off` when you run
`make-ready.mjs`.

## Reusing compressed street pieces

The ready export still builds the current scene and packs each piece. It checks the full
digest of those bytes before sending a piece from Chrome for compression. Unchanged
pieces can reuse verified gzip data from `project/.local/ready-cache/gzip-v1/`.
New pieces also store local mesh bounds so the renderer can skip a vertex scan.
The loader still reads older exports. Images use the existing export path. Set `READY_CACHE=off` to bypass the cache.
It is safe to remove the cache between builds to reclaim space.

## Comparing desktop streaming

With `ready=on` on desktop, smooth frames gradually shorten the pause between distant
pieces and allow more WebGPU preparation. Late frames reduce that work. Add
`&streamPace=off` to use the fixed 400 ms pause and 6 ms shader allowance for comparison.
A nearby visible piece can use a pause if both pieces fit in memory in either mode.
Compare the same walk at the same frame cap, resolution and cache state.

Add `&streamStats=1` to inspect `window.kowloonStream` in the browser. It keeps the last
600 frames, 100 stalls of at least 80 ms and 200 pieces. Times are milliseconds.
Frame update and draw measure CPU time including command submission. Piece read
includes the worker queue and transfer. Picture time includes asynchronous waits.
On desktop WebGPU, `shader` and `structure` show the time limits for starting shader work.
They share one clock per frame. After 350 ms without walking or turning, protected
structures can use up to 5 ms if the normal limit is lower. A single job can run over.
Add `&pieceWorker=off` to keep decompression in the worker but parse geometry on the page.

On desktop, Mid and Ultra default to **Stream scenery** when the pack is available,
including when Auto selects either quality. This downloads prepared sections of the city as you explore.
The launcher remembers an explicit choice to assemble instead.
**Assemble on device** builds the scene in the browser from source assets and may take
longer to start. **Stream scenery** offers three choices in Graphics settings.

- Keep moving streams details over boxes. This is the default.
- Wait at entry (`arrival=wait`) holds a step that needs a new structural piece while it loads.
  Turning away is allowed. Optional decorations and final shader work can still finish later.
- Preload nearby (`arrival=preload`) also uses the selected streaming budget at startup,
  or the desktop starting budget of 2 GiB on Ultra and 1.5 GiB on Mid. This is a local
  allocation estimate. It does not reserve GPU memory or load the entire map.

Preload estimates which pieces cover the view at the start and along the first six
walkable metres. It samples floors and walls every 25 cm. A closed door, an
impassable step or a steep camera angle stops the prediction. Repeated textures
with identical settings count once. The loader spends the remaining room on
other nearby pieces. It keeps recent details through short detours when space
permits. A longer walk or a tight budget can still bring back distant boxes.

On WebGPU, preload sends the decoded maps to the card, prepares the actors,
and draws the first view and nearby turns in batches behind the loading screen.
This can take longer to open. All desktop WebGPU modes with prebuilt scenery
wait for the first full view to finish on the GPU before play. Add
`&firstView=off` to measure the original handoff.

## Moving shadows and fitted lights

The desktop lenses on WebGL and WebGPU project up to four nearby silhouettes
from the posed meshes onto visible surfaces. This includes the player in first
person. The closest visible rat gets a slot even in a crowded room. Rat shadows
fade by 7 m and people by 12 m. The strongest eligible active bulb, tube, spot
or sun determines the direction. A fill light cannot cast one.

The project's `fixture-lights.ts` locates the shop and lane emitters from the
fittings at runtime. `salon-door.ts` clips the wall stain at the opening.
These corrections also work with an existing desktop export. They leave the
source map, texture files and baked lighting unchanged.
