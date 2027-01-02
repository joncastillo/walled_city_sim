# Kowloon architecture

The game uses TypeScript and Three.js. Vite builds the browser app.

## Modules

- `apps/` handles shared browser input, object picking and viewport sizing.
- `apps/main.ts` starts Kowloon. The same folder holds exploration,
  weather, narration interactions, location photos and the game's interface.
- `progress/` is a separate page in the base Vite build. The game menu
  links to it. `report.js` connects the public ledger and score data to
  the views. `scoring.js` groups generations by ID. See the
  [progress guide](progress/README.md#update-the-progress-page).
- `tools/contribute/` serves [outside contributors](contributors.md): accounts, photos,
  reports, agent tasks, boards, coins and chat. Its pages are the welcome page (`progress/welcome.html`), Your
  contributions (`progress/contributions.html`) and the side panel on every page (`progress/side-panel.js`),
  `public/contribute.py` lends an agent and `apps/feedback.ts` reports from inside the game.
- `tools/debug-report.js` takes the [debug reports](debug-reports.md) of the "Send debug info" button.
  `tools/debug-reports.py` moves them into the scene database and prints them.
  `board.py` sends the work board from the TX2, and `feedback.py` files visitor reports as
  scene database tasks for the feedback stage.
- `engine/` provides shared rendering and simulation code.
- `engine/` holds Kowloon's lighting settings, painted model wraps
  and performance reporting. `tools/` holds its builds, captures,
  asset recipes and publishing commands. Reusable tools live in `tools/`.
- `materials/` defines surface effects.
- `components/<category>/<slug>/` contains a reusable object and its public API.
- `world/kowloon/` assembles objects into places. Each building groups its floors and roof in one folder.
- `game/documentary/` holds the narration: one narrator, a comment for each kind of thing. There is no story or mission.

## Repos

The project is being split into five repos. Each folder keeps its name and its
place inside the new repo, so paths in this document still work after the move.
Work in `walled_city_sim` until the switch is announced.

| Repo | Folders |
| --- | --- |
| `fragmentry-engine` | `engine/`, `apps/`, `port/` and the tests that only use them |
| `fragmentry-workflows` | The workflow guides, `docs/` and `tools/` |
| `fragmentry-project-assets-kowloon` | `project/components/`, `project/materials/`, `project/world/`, `project/engine/`, voices, surface pictures and the tools that make them |
| `fragmentry-project-website-kowloon` | `project/apps/`, `project/game/`, `project/progress/`, `project/public/` and the publishing tools |
| `fragmentry-project-main-kowloon` | `project/docs/`, `unreal/`, the map tools and the setup script |

The website may use assets and the engine. Assets may use the engine. The engine
uses neither of them.

Only scripts that the project uses are copied. Trials, one-time imports and
old shortcuts stay in `walled_city_sim`, which becomes the archive.

## Tool folders

New tools follow this layout. Older tools move to it before the switch.

    tools/
      _read_glb/                          helper shared by several tools
        README.md
        read_glb.py
      face_improver/                      a tool you run
        README.md
        face_improver.py
        face_improver.test.py
        _face_improver_subroutine/        helper used only by this tool
          README.md
          face_improver_subroutine.py

1. Give each tool its own folder.
2. Start a helper's folder with `_`. A helper is code that other scripts call
   and nobody runs directly.
3. Put a helper inside the tool that uses it. When a second tool needs it, move
   it up beside the tools.
4. Keep tests beside the script they check.
5. Name folders and files in lowercase, with `_` between words. Python cannot
   import a name that contains `-`. `README.md` keeps its usual name.
6. Keep trial scripts in `.local/`, which Git ignores.

Each tool and helper has a README with these parts, in this order:

| Part | What to write |
| --- | --- |
| Goal | One sentence on what it is for |
| Type | `Tool you run` or `Helper` |
| Used by | The commands, tools or people that use it |
| Run it | A command ready to copy. Leave this out for a helper |
| What it needs | Programs, files and settings |
| What it changes | The files it writes, deletes or publishes. Say `Nothing` if it only reads |

## Adding a place

Work under `world/kowloon/`. Keep the existing URL and review IDs.

| Folder | What belongs here |
| --- | --- |
| `survey/` | Resident plan, scale and South Street alignment |
| `ground/` | Streets, shop positions and the building list in `sites.ts` |
| `buildings/<name>/` | Floor plan, common stairs, roof, walking, lighting and room addresses |
| `shops/<name>/` | One shop's fittings and its public `index.ts` |
| `interiors/` and `shops/shared/` | Shared furnishing and shop parts |

1. Register a building once in [ground/sites.ts](../world/kowloon/ground/sites.ts).
   Use its public entry point for rendering and `site.ts` for map dimensions.
   The two existing buildings share a metric frame. Moving one requires
   refitting its frontage, street grade, lightwell and 9/F crossing.
2. Pick a home in Mei's `layout.ts` or Kwong Wing's `plan.ts`.
   Mei's room definitions live in `rooms/`. Kwong Wing pairs a layout in
   `apartment/layouts/` with toilet, kitchen and living room builders in
   `apartment/rooms/`. Keep each room's collision shapes with its fittings.
3. Give a shop a public entry point and a data-only `plan.ts` when needed.
   Change a Tung Tau Tsuen tenant in `ground/tung-tau-tsuen/shops/plan.ts`.
   The sign, aisle, front and inside links follow the tenant. Keep street
   coordinates out of reusable parts. Use `components/` for shared objects.

`npm run check:modules` checks imports, lot conflicts, shop swaps, links and
Mei's building. The build runs it too. Run `npm run check:seams` for the
browser walk, all 99 Kwong Wing room slots and the 9/F crossing.
Run `npm run bake:plan` before rebaking changed surfaces.

## Repeated objects

Keep one entry point per object family in `components/<category>/<slug>/index.ts`.
For example, [TVs](../components/household/crt/), [air conditioners](../components/household/window-aircon/)
and [utensil rails](../components/household/utensil-rail/) live under `components/household/`.
Keep distinct shape generators and cached finishes together in the family folder.
`world/kowloon/condition.ts` picks wear by location. Each generator applies it
and tags intentional damage using `materials/condition.ts`.

The room or street in `world/kowloon/` owns the placement, clearance and seed.
Use a stable room and slot so a reload or a change in drawing order keeps the same variant.
Save the generator and its inputs in Git. Keep review captures in `.local/`.

## Ownership tree

From the project folder, `node tools/placement/hierarchy.mjs SCENE` prints planned owners for Mei's building and the lane survey. An attic belongs to the home that climbs into it.

For a partial addition, keep the existing scene tree. From the repository root run

    node project/tools/city/owners.mjs lane-20261220 | python tools/workflow/scene.py hierarchy extend lane-20261220 -

The survey uses `lane-20261220/resident/building/LOT` and `lane-20261220/resident/street/STREET`. The building has a walls branch with individual entrance IDs and a roof branch with parapets and enclosures. Fittings use the same ID in the game, hierarchy and object inventory. The component file can serve several instances. Every instance keeps its own owner and review history. Existing occupied shells retain their old owners. The map register also includes retained boundaries.

Run `node project/tools/city/mesh-check.mjs` to check merged triangle ranges,
door jambs, clear openings, paving and recessed drain beds. The draft leaf
turns inward. Collision still reserves the interior until access is verified.

`node tools/placement/harvest.mjs SCENE URL` adds everything else the game draws, under `global > project > scene > area`. Give it a local dev server. It reads the scene with mesh merging off. `scene.py hierarchy load SCENE -` replaces the entire tree. Use it only for a complete, reviewed harvest of that scene. List everything with `scene.py hierarchy tree global`.

## Measure performance

Add `?stats` to the game address. A box shows the seconds each load step took, frame rate, worst frame, draw calls, triangles, and texture and script memory. Tools can read the same numbers from `kowloonStats`. The code is in `engine/perf.ts`.

CPU time includes game updates and draw submission. GPU time uses delayed
WebGL queries. An unavailable timer shows n/a. The two times can overlap.

Measure before and after any optimisation, on the tier it targets. Texture memory is an estimate of decoded size, not file size.

## Directional performance

Open ?start=noodles&stats&sweep and leave controls alone. The camera
checks eight headings on the usual boom. Read the slowest heading and
p95 on screen or window.kowloonSweep for each view. Repeat at arrival
and road. Use a separate run without sweep for route measurements.
After building, run `node tools/scene-checks/check-shop-turn.mjs --safe` to
check a complete phone turn. Omit `--safe` to check automatic settings. Set
WEBKIT_PATH to the Playwright WebKit launcher or CHROMIUM_PATH to Chromium.
Add `--start=lightwell` to look up the shaft. Use --desktop for High. These checks detect crashes and incomplete turns.
Run `node tools/scene-checks/check-alley-walk.mjs --arrival` to walk past the
noodle workshop and back, checking for reloads and WebGL context loss.
Measure frame budgets separately on the target hardware.

## Street rendering

Static batches keep their world transforms and a spatial index for picking.
Keep animated parts live. The main street uses up to 16 desktop point
lights. Check doorways and reflections after a lighting or wall change.

Vite compiles the South Street basket, drum and sweets into separate
geometry files. Simple meshes remain in view while nearby detail loads.
Move away to release it. Edit stockShapes in lane-goods-kit.ts and
restart Vite to regenerate the files. Run npm run check:seams to test.

On High, both apartment buildings start with smaller lighting maps.
Original maps load one at a time within 6 m of the floor center height.
Beyond 10 m the smaller maps take over. Low keeps the 512 pixel maps.

## Work saved in each frame

The street has about 35,000 objects. These steps keep them cheap and do not change the picture.
Each has a switch to compare with.

- High and Mid skip what walls hide (`?occlusion=off`).
- On Mid a reflection is stored in the screen's colour format, so it shares the view's shaders
  ([reflection-format.ts](../../engine/reflection-format.ts)).
- The lamp pool takes in lamps built after play starts. Any other way of raising the number of
  visible lights makes Three.js build every shader again ([mobile-lights.ts](../../engine/mobile-lights.ts)).
- Desktop WebGPU High reserves two slots in that pool for shadows from nearby
  bulbs and tubes. Solid stationary meshes also use layer 30 for those views.
  Turning reuses their depth maps. Moving the lamp or streaming a nearby piece
  refreshes them. People and rats still use moving silhouettes. Compare with
  `?fixtureShadows=off` ([fixture-shadows.ts](../../engine/fixture-shadows.ts)).
- Still objects are not placed or listed again each frame (`?rest=off`,
  [still-scene.ts](../../engine/still-scene.ts)). An object that starts to move may be up to five frames late.
- On Mid and High each shader is drawn once ahead of play (`?card=later`, [first-draws.ts](../../engine/first-draws.ts)).
- On High the pictures within 40 m go to the card nearest first: many on the loading screen, then about a million
  pixels a frame ([send-pictures.ts](../../engine/send-pictures.ts), `?ahead=off`).
- On a computer with full loading the Fable zone is built on the loading screen, before the shaders are handed over;
  otherwise two seconds into play. Never paint while the card builds shaders: reading pixels back waits for them all. Each object, and each part that joins it later, stays hidden until its shaders are
  ready ([arrivals.ts](../../engine/arrivals.ts)). Building an object during play takes up to half a second of one frame.

## Loading screen

`showSteps` in `apps/main.ts` lists the steps this device goes through. Each has a meter and, where the
number is known, a count. The line below says what is being worked on
([loading-steps.ts](../../engine/loading-steps.ts)). The first `progress` element stays the bar for the whole load:
the page's scripts and the Fable zone read it.

## Pictures on demand

Shared surface pictures (`materials/painted.ts`, `scans.ts`, `street.ts`, `pbr/maps.ts` and the cloth
weave) start as copies of 4 by 4 pixels that come with the page. The real file is fetched when the
player first sees the surface or comes within 7 m. After a minute out of view and beyond 45 m the
small copy returns. Use `?pictures=first` to fetch them all on the loading screen.
`tools/texture_previews.py` makes the small copies during the build.

Load a picture directly if code reads its pixels. Pictures inside model files and pictures loaded by
a single prop still arrive at the start.

## Models in the build

The build packs every `.glb` with gzip and keeps its name; the page unpacks it. The host sends these files
as they are, so without this step nothing shrinks them. On 2026-12-24 all quality levels together went from
459 to 216 MB and the start of a Mid game from 246 to 135 MB.

Leaving five floors of Mei's building (2, 3, 7, 9 and 10) out of the start was measured on the same day. It saves about
2 s, 370 MB on the graphics card and, by file size, some 20 MB of download. The rooms are not built on demand yet.

## Pictures painted by workers

Four wall, floor and ceiling pictures of 1/F in Mei's building are worked out texel by texel. That took 30 s of the
loading screen. `world/kowloon/buildings/mei-building/wall-pictures/` now paints them in workers during the
downloads, byte for byte the same. Add a picture to `list.ts` and keep graphics code out of that folder.
A tool that does not call `paintWallsAhead` paints them on the spot.

## Loading modes

The prebuilt world streams pieces within its memory budget. For the scene built in
the browser, use the diagnostic URLs `?loading=scene` or `?loading=distance` to
compare these behaviours. The old saved menu choice is ignored.

- Full load keeps everything. It is the default.
- One scene at a time treats each storey of Kwong Wing and Mei's building as a
  scene. Inside, it keeps that storey, the storeys its stair joins and the street
  within 24 m. On the street and roofs it keeps the outdoors and the two ground
  floors. A crossfade covers each change. Zones are in `world/kowloon/load-zones.ts`.

- Load by distance keeps everything within 28 m of the camera and unloads it
  again beyond 34 m. Most of the map lies within that range, so it saves little
  except on the roofs, where distant buildings disappear.

An unloaded mesh is not drawn, culled or picked. Its buffers leave the graphics
card and upload again on return. Low and Mid also free its textures. High keeps
them, because uploading them again took seconds. The page keeps its own copy of
every mesh, so load time and script memory do not change. The street is batched
per storey in these modes. The code is in `engine/load-zones.ts`.

Room finishes painted in code start as a small copy, except on a desktop at High
with full loading: there every picture is painted in full on the loading screen
(about 1.6 s more, measured 2026-12-23), so no frame of play pays for one.
`?paint=later` brings the small copies back there, to compare. Elsewhere the full
picture is painted within 10 m of the player, a few milliseconds a frame. Low and the
lighter modes go back to the small copy beyond 26 m. Captures with
`studyCapture` and the light bakes get full pictures at once. Paint a new
finish through `paint` in the room surfaces module so it is deferred too.
The code is in `engine/lazy-maps.ts`.

Run `node tools/performance/measure-load.mjs --tour` after a build to measure a mode.
Add `--phone` for the phone profile and `--query=loading=scene` for a mode.
`node tools/performance/check-load-modes.mjs` checks a scene change in the browser.

A phone closes a page that grows too large and shows no error. After a build,
`node tools/performance/measure-phone-memory.mjs` reports the page's memory while the
phone profile loads and what holds it afterwards. On 2026-12-23 the page peaked
at 1,627 MB and settled at 1,508 MB. Do not let a change raise these.
By 2026-12-24 new scenery had raised them to 2,578 MB and 2,014 MB, and an
iPhone 14 no longer loaded the game. The cloth motion kept a full copy of a
mesh's points for every separate strand; one copy for each mesh took the settled
figure to 1,766 MB. The peak, about 2,400 MB, comes while the whole street is
built and grouped in one go, and is still too high for that phone.
The game frees the Building 1 model files once the building stands
(`releaseB1Parts`), so a part must be placed while the street is built.

By the evening of 2026-12-24 more scenery had taken the phone profile to a peak
of 3,256 MB and 2,256 MB settled. Since then an iPhone on lighter graphics gets
Mei's building bare: walls, floors and plain stairs, with no fitted rooms and
none of the Building 1 model files (`apps/explore.ts` calls the
building's `leaveBare`). That measured 2,278 MB at the peak, 1,674 MB settled and a
third of the loading time. `?fitted` in the address brings the rooms back on
such a phone. The rooms return when storeys are built on demand.

An iPhone's own reports that evening showed the page closed while the street was
built, with 90,000 separate meshes in it and the merge still to come. On the phone
profile the street stood as 155,000 separate meshes just before the merge. On lighter
graphics the street now merges each stretch as soon as it is built (`mergeAsBuilt`
in `world/kowloon/ground/kwong-ming/street.ts`), except the lane and Mei's lot, which
later steps still search mesh by mesh. That leaves 92,000 for the last merge and
took the same build from 2,342 MB at the peak and 2,142 MB settled to 2,115 MB and
1,889 MB. `?merge=late` brings the single merge back, to compare. The same reports
showed the phone starting twice on a Mid setting saved in its menu, so an iPhone or
iPad no longer follows a saved Mid or High (`engine/quality.ts`).

On 2026-12-25 that merge began to run after every early step, from the shop fronts and
Kwong Wing on. A building or a run of wires that only touches the lane now gives up each
piece that stands clear of it. The last merge takes 58,000 meshes in place of 90,000. In
the iPhone 14 Pro Max simulator, one run each, the page's peak went from 988 MB to 918 MB,
and the settled page stayed at about 760 MB. These numbers are Safari's own and cannot be
compared with the phone profile's above. Without the South Street shops the page settles at
about 650 MB and loads 10 seconds sooner, but the default start stands beside them. The
finished street has the same 13,283,062 triangles in the same places as with `?merge=late`.
A piece that merges early gets its own copy of any shape that a waiting piece also uses, as
the merge moves the shape itself.

Full desktop WebGPU now also merges finished stretches when building High in
the browser. It still builds the furnished storeys and uses full precision.
The lane waits for its light map, and the lot waits for the old building to
come down. The loader keeps the wall panels and, in development, the seam
boxes before grouping the meshes. At the end it rejoins batches that share
the original name, material, attributes and spatial cell, so the intermediate
steps need no extra draws. Picking uses the original triangle ranges.
`?merge=late` keeps the single final merge. Inspection tools, exports and
`?parts` also keep the individual source records.

The first runs on a real iPhone 14 Pro Max followed that day, watched over the local
network. Safari closed the page in four places, and each has its own remedy, all on
lighter graphics:

- While the South Street shops were fitted. `study-shops.ts` wrote out every corner of
  every triangle; with shared corners its shapes went from 105 MB to 53 MB. The four
  shops now come one at a time during play, as an area of their own (see [Areas](#areas-on-lighter-graphics)).
- While the graphics were prepared. Every large picture was made smaller at once, so the
  page held both copies. This now happens as each part stands (`fitPictures` in
  `apps/explore.ts`), and that step holds 201 MB of pictures in place of 327 MB.
- On the walk into the lane, with 2,674 meshes on the graphics card. Well past its limit,
  `meshResidency` now takes off whatever is out of view at once.
- After three minutes of play, with 3,611 meshes. What was glimpsed during a turn was sent
  but never listed, so it never came off. It is now listed as it is sent.

- By the barber's, looking up the lane. Everything in that direction counts as in view, so
  7,182 meshes and 775 MB went to the card. Lighter graphics now skips what walls hide, as
  High does: 1,856 meshes and about 300 MB at that spot in the simulator.
- On the turn into the lane, again. The beam over the lane's south end had since been taken
  away, so the whole lane was in view: 4,000 meshes and 490 MB. Two causes were found.
  Walls stored in the packed form did not count as cover, and most of a phone's walls are.
  And Safari gives each buffer on the card at least 16 KB, however little is in it.
  `engine/shared-buffers.ts` now puts small ones together. The same view, 3,600 meshes,
  takes 217 MB (449 MB with `?buffers=own`). The pictures are the same.
- While the lane pieces were built, with 503 MB of shapes and 238 MB of pictures. Shapes
  are now packed and pictures made smaller as each stretch stands, not at the end.
  The page's peak went from 957 MB to between 852 and 924 MB in the simulator.

On an iPhone 14 Pro Max that same day the page held 1,316 MB while the roadside was built,
with 438 MB of shapes and pictures in it. The simulator showed about 850 MB, so do not
trust it for the peak. Most of the rest was shapes the merges were done with, which Safari
had not cleared away yet. Mei's lot is now merged as soon as her building stands, which
takes the pieces before the last merge from 63,000 to 50,000. Each merge also gives its
finished lists back at once (`engine/free-memory.ts`; `?free=later` to compare).
How much that saves on the phone has not been measured yet.

Merging in stretches also had a fault: a merge moves the shapes it is given, and later
copies of the same shape then started from the wrong place. On phones that put some fans,
stools, pegs and washing machines of Kwong Wing in the wrong spot. The merges there now
work on copies (`copies` of `batch`), and the street is the same as with one last merge.

In play an iPhone went from 869 to 1,501 pictures on the card within two and a half
minutes and was then closed. Pictures have no limit of their own yet.
`?walk=` lets a phone walk a route by itself (`engine/auto-walk.ts`), to test this.

On lighter graphics an iPhone or iPad gets Kwong Wing a storey at a time (see
[Areas on lighter graphics](#areas-on-lighter-graphics)). The 33 flats on floors
1 to 11 all stand open. The shell keeps what shows at the street windows. Each
storey brings in its corridor and the contents of all three flats.

A phone also loses its graphics ("graphics interrupted") when too many meshes sit
on the graphics card. In Safari's engine each mesh cost about 130 KB there, far
more than its numbers, and one look around the street put 4,800 on the card. On
lighter graphics `meshResidency` in `engine/phone-start.ts` keeps at most 1,400
(1,100 after a crash) and takes the ones out of view longest off again. The page
keeps their numbers so they can go back, so `releaseGeometry` is called with
`keep` there. `?meshLimit=N` tries another limit.

On High with full loading `dropSentBatches` drops the page's copy of normals,
colours and texture positions of merged meshes once they are on the card. No
number is made smaller, so the picture stays the same. Without it the page came
close to the browser's memory limit and play stopped for up to 0.1 s at a time
for the clean-up (2026-12-25). Mark a mesh that is rewritten during play with
`geometry.userData.live`. `?copies=keep` keeps the copies, to compare.

The wet street draws the scene a second time from below. That pass leaves out
small and distant things and whatever a wall hides (`reflectGround` in
`engine/batch-visibility.ts`), and stops a storey above the street. On
2026-12-23 this took the street from 9,216 draws a frame to 5,698 and an
upstairs room from 6,646 to 2,480. Register any new mirror the same way.
The reflection is drawn before the view that shows it, not from inside it
(`materials/wet.ts`). Drawn from inside, it has its own list of lights and
Three checks every material again in both passes of every frame. Sight lines
to nearby things (`engine/pick-index.ts`) skip people beyond the ray's end.
Together these cut the frame's script time by a third in rain on 2026-12-23.

Sight lines never test the walker's own meshes, because every caller throws
such a hit away (`engine/nearby.ts`). A fixed mesh of 1,500 triangles or more
gets an index of its triangles the first time a ray reaches it, and a loose
mesh too far for the ray is left out early. Every hit still comes from Three's
own triangle test, so the answers are the same. Standing in the rain on
2026-12-23 the check ran ten times a second for about 24 ms each time, a tenth
of the frame. It now takes about 2 ms.

On a walk on 2026-12-24 the check still paused the game at fixed places. The
index for the stair steps (502,272 triangles) took 207 ms to build when a ray
first reached it, and thousands of loose meshes were tried for every ray. So a
large loose mesh that has stayed put for a second now gets an index too, and
the early no for a loose mesh uses the true place of its ball. On a computer
the indexes for large meshes within 9 m of the walker are built ahead, 1.5 ms
a frame (`buildAhead`, called from `apps/discovery.ts`). Phones do
not build ahead, to save memory. On the same walk, with other work keeping the
processor busy, rays over 5 ms fell from 184 to between 26 and 49 and the
usual check from 23 ms to between 12 and 18 ms.

A check that takes 15 ms in one frame is still a stutter three times a second.
So a check now comes in steps, one a frame: the candidates and two sight lines,
then two more each frame (`lookInSteps` in `engine/nearby.ts`). Within a step
nothing moves, so the place and size of every loose mesh is measured once for
all its rays (`still` in `engine/pick-index.ts`). On the same walk the most
one frame paid fell from 15 ms to about 3 ms, and steps over 16 ms from 42 of
91 checks to 2 of 244 steps. The answer arrives up to three frames later.

A picture, a mesh or a shader goes to the graphics card the first time it
comes into view, and that frame waits for it. On the same walk that was 192 MB
of pictures and 187 MB of mesh numbers. On a computer at High with full
loading the loading screen now sends the scene ahead, nearest the start first
(`engine/send-all.ts`, called from `apps/main.ts`): it draws frames
with one more group of objects kept in whatever the view. It stops after 12 s,
because a card busy with other work takes minutes; the rest goes during play
as before. With no limit (`?card=all`) 19,742 meshes and 3,699 pictures were
on the card before play, against 7,565 and 1,558. `?card=later` is the old
way. The time on a free card was not measured: the card was at 100% with
another program on 2026-12-24.

A computer has two automatic limits, both in the settings panel. Frames are
limited to about 60 a second on a faster screen (`engine/frame-limit.ts`;
`?frames=cool` gives 30 and `?frames=screen` every refresh). The resolution
falls while frames stay slow and the graphics chip is the limit, and comes
back when frames are quick (`engine/view-scale.ts`). It leaves the picture
alone when the page's script fills the frame, and takes a way down back when
half the pixels did not make frames quicker. Timing tools that compare
pictures or frame times should pass `?resolution=sharp`, which turns the
automatic resolution off.

On High graphics on a computer the graphics card itself says what is hidden
(`engine/occlusion-cull.ts`, switched on in `apps/main.ts`). Before a
view is drawn, the large faces of still, solid meshes are drawn into a depth
picture, and one draw tests the box of every object against it. The answer is
read back in the same frame, so nothing appears late. Objects wholly behind
those faces or off the picture are left out. The reflection also leaves out
what no wet ground in sight can show, and is not drawn when no wet ground is in
sight. `?occlusion=off` draws everything in view, to compare, and
`?occlusion=on` tries it on another graphics setting, where it is not proven.
On 2026-12-23, standing at the street's busiest spot, a frame's script time
fell from 66 ms to 37 ms with the same picture, and in a slow turn from 27 ms
to 23 ms, measured by switching it on and off inside one page while other jobs
kept the computer busy. A later step the same day took that spot's view from
about 1,200 draws to 770 and its reflection from 1,170 to 1,000.

Reading the answer in the same frame makes the processor wait until the card
has finished. In a test of the phone's game on a Mac that took 8.5 of the 20 ms
a frame. `?late=on` takes the answers a frame or two later
(`engine/late-answers.ts`): it asks for the place where she will be by then, and
hides nothing where she turned out to be elsewhere. It is off, as an iPhone 14
Pro Max was no quicker with it (2026-12-26): there most of a frame goes to the
2,000 things that it draws. It can hide a moving object for one frame.

A phone that loads the finished pieces of the street does not ask at all. Those
pieces are only what is seen from near her, so the check left out nothing at
the places where it was compared, and cost 7 to 15 ms a frame in the iPhone
simulator (2026-12-26). `?occlusion=on` brings it back, to compare.

Hanging cloth is judged like any other mesh, on every graphics setting. Its
points move, so the cloth code states a box that holds every place they can
reach and marks the geometry with `userData.boxHoldsMotion`
(`boxTheMotion` in `engine/cloth.ts`). A mesh whose shape is rewritten while
the game runs (`geometry.userData.live`) and that states no such box is always
drawn when Three has it in view, as cloth was before. Hidden cloth was 685 of
2,262 draws a frame at the start of the street. On 2026-12-24 hiding it took
13% off a frame's script time standing there and 15% walking, with no pixel
changed. All 316 pieces were thrown to their limits: 97.7 million points
checked, none outside its box.

The build changes one habit of the Three.js renderer (`tools/three-patch.ts`,
added in `vite.config.ts`). Three.js sends every lamp to a shader again each
time drawing switches to that shader. The build makes it send them once per
shader per pass. In the page console, `__lampsEverySwitch = true` brings the
stock behaviour back, to compare. On 2026-12-23 this took 5% off a frame's
script time standing on the street, 4% turning and 11% walking, and 85 checked
frames had no pixel changed. The dev server runs stock Three.js. The build
fails when a Three.js upgrade no longer matches the text it changes.

A part that another object moves while the frame is drawn (inside an
`onBeforeRender`) must sit under a group with `userData.movedInDraw = true`.
Such parts are never tested. The airliner and the reading mother are the two
so far. People and other parts animated before the frame is drawn need no mark. A
material that reads the wet street's reflection must call `readsGround`
(`engine/batch-visibility.ts`) with how far it reads sideways.

## Baked light

Two kinds of baked light ship with the game.

- Room and floor maps (`surface-light.*`). `npm run build` bakes again every room whose inputs changed and
  skips the rest.
- Path traced maps of chosen places (`area-light/`): the lane in four stretches, the clinic, the home, the
  landing and the salon. No build makes these. `npm run bake:areas` loads the game once, compares each place with
  its bake, bakes again the places that changed and leaves the others. `npm run bake:areas -- --list` only
  reports. `npm run bake:area -- clinic` bakes one place whatever its state.

A place has changed when a mesh that takes its light is not in the bake or a baked mesh is gone. A new colour or
lamp alone is not seen: bake that place by name. One bake keeps the graphics card for 3 to 20 minutes. Commit the
new maps.

## Downloads

Files under `assets/` and `tiers/` carry a hash of their content in their name. `public/_headers` tells browsers
to keep them for a year, so a return visit fetches only the page and the files that changed. Every other file is
asked about again on each visit. The host packs text files in transit but not model files (`.glb`).

The rule for `assets/` also covers the answer "not found". A browser that asks for a file before a release has finished
uploading keeps that answer, so models are tried again under a new address (`engine/packed-models.ts`).

The files of the street made ahead are also kept by the game itself (`engine/kept-files.ts`). Safari's own store lost
half of them: an iPhone 14 Pro Max fetched 63 of 126 MB again on its second visit (2026-12-28). "Downloads" in the
menu lists them by the places of the Locations list and removes what the player ticks. Files of an earlier release go
by themselves. Safari can also clear them, for example after a week without a visit.

## The street made ahead for phones

A phone cannot build the street: the page then holds about 3,000 MB, and an
iPhone closes it near 1,600. So `npm run ready` builds it once, in the finished
game opened with `?make`, and writes it to `dist/ready` (`engine/ready-made/`).
Lighter graphics then loads those files and builds nothing. Where this comes in
a release is in [how the game is built](build.md).

1. Every mesh becomes a still shape in metres of the world, cut into parts of
   at most 2.5 m.
2. The maker walks everywhere she can go, from every start in the game, about
   1.6 m between spots.
3. At each spot, and from two places beside it, the graphics card draws the
   number of each part all round.
   Parts that are never seen are left out: more than half of them.
4. Parts seen from the same spots are merged into one piece. Pieces that share
   pictures share one copy.
5. Detail finer than a point of the phone's screen, from the nearest spot that
   sees it, is left out (`engine/ready-made/trim.ts`).
6. The phone loads the pieces that are seen from within 4 m of her, up to
   `readyRoom` megabytes, and lets go of those behind her. They are areas like
   the ones below, so they fade in.

What moves is not in the pieces. Things that the game finds by name are kept
whole (`keptWhole` in `world/kowloon/areas.ts`). People at work and running
water are built by their own code: wrap the builder in `alive`
(`engine/ready-made/alive.ts`), and the phone calls it when she is near. Other
movement stands still on a phone. The report at the end of `npm run ready`
lists what was left out.

A phone starts with 150 MB of pieces. Near Uncle Keung's shop 192 MB are in sight
from one spot, so his shelves never came. Now a piece wholly behind her counts
as 3 m farther, and one she will see clearly later makes way for one she sees
now (`engine/areas.ts`). What still does not fit, or has not arrived, shows as
plain boxes in its own colours (`engine/ready-made/rough.ts` and `blocks.ts`).
The release works these out for every object by itself.

### Detail too fine to see

On 2026-12-27 trimming took the pieces from 29.6 to 21.5 million triangles, from
1,163 to 1,043 MB and from 760 to 687 MB to download. The same views with and
without it differed by at most 0.3% of the picture in two rooms.

Lighter copies for far away, swapped in as she walks, were measured and not
built. What she sees from one spot holds about 36 MB on average, and the pieces
in sight mostly start within a metre of her. They could halve the triangles again
if a phone turns out to be held up by those, but would save little memory.

### The simple street

Plain boxes do not look like a street. `tools/make-simple.mjs` makes
one that does from the finished pieces, for every object by itself:

1. Each piece is simplified to at most 4 cm from the real surface and cut into
   flat patches.
2. From every spot she can reach, the graphics card draws the number of each
   patch. Patches that are never seen are left out.
3. Each patch is photographed straight on, once by even light and once in the
   dark for the baked light. A patch that is always far away gets fewer points.
4. All photographs go on one large picture, which the device packs into its
   graphics card's own format (`engine/squeezed-picture.ts`): ETC2 on phones,
   BC7 on computers, and BC1 on old cards.

On 2027-01-02 it took the 19.4 million triangles of the phone pack to 336,460,
drawn as one object, with 13.6 MB to download. Each graphics setting has its own. A piece is drawn from it until the real one has faded
in. `?simple=off` shows the boxes instead, and `?reach=6` keeps pieces simple
that are more than 6 m from her, on every graphics setting. Reflections are not painted on, as they move
with her.

On 2026-12-26 a real iPhone lost its graphics on a long run to the main road.
Shaders of pieces left behind were never given back and had gone from 230 to
587. Now about 300 are kept (`engine/old-shaders.ts`), and the graphics process
holds about 250 MB where it held 320 on the same walk.

The page was also closed at 1,598 MB because the whole phone was out of memory
(its own log says so). Each material held the unpacked file of its piece, as a
function made inside `unpack` keeps everything around it. Without that the page
stays near 1,300 MB on the same walk, where it had climbed to 1,940.

A number that shaders read and the game changes must come from
`liveUniform(name, value)`, or it stays as it was when the files were made.

On 2026-12-26 a web view on a Mac that counts memory as an iPhone does walked
from the alley up to the clinic. The page peaked between 1,249 and 1,585 MB in
ten runs and settled near 1,260. An iPhone 14 Pro Max made the same walk twice
without closing the page; short readings showed up to 1,300 MB. It ran at 18 to
43 frames a second there, with dips to 6 on the stairs. Before
the pieces were unzipped by our own code (`engine/ready-made/unpack.ts`) it
peaked near 1,900.

New scenery needs no list and no measuring: it is cut and placed by itself at
the next release. `?ready=off` builds the street on the phone, to compare. A
site without the files does the same.

## Areas on lighter graphics

Lighter graphics builds only the areas around the start that fit the phone.
`world/kowloon/areas.ts` lists each area with its size in megabytes of
shapes, how far away a spot is, and how near the player must be before it is
built. The lane, the shell of Kwong Wing and all of Mei's building are always
built.

A building is split by storey (`engine/storeys.ts`). Its outer walls, slabs and
roof always stand. The inside of each storey is an area, and height counts in
how far away it is. `ground/sites.ts` names the `storeys` of a building, and its
areas follow from that. Mei's building has none yet, so `npm run check:areas`
reports it.

- Before anything is built, `planAreas` takes the area the start stands in
  and near ones that fit `phoneRoom`.
- During play `areasAhead` builds the next area as the player comes near.
  Far ones are let go if it needs the room. She waits at the edge of an area
  that does not stand yet.
- With nothing else to do it also builds the nearest areas that still fit,
  and leaves a fifth of the room free. Small ones come one after another while
  frames are on time, and one every 6 s otherwise.
- Each phone learns its own room (`engine/device-room.ts`, `area-room` in its
  storage). After a closed page or lost graphics it goes back to what lasted
  before, or to half, and never lower: with an eighth the street was mostly
  plain boxes. Five minutes of play with the room full gives a tenth back on
  the next visit, up to `readyRoom`. Raise `use` there once the game needs much
  less memory, so that phones forget limits from older versions.
- A phone with strength to spare gets more than `readyRoom`, up to the whole
  street. After a minute with the room full and nine frames in ten on time, the
  room grows by a quarter during play, at most three times a visit. On time is
  60 a second, or 30 in the sharp view up to twice `readyRoom`. It goes
  back if most frames come late after that. A share is kept once it has lasted
  a minute, and one that closed the page is not tried again. The next visit
  starts with `readyRoom` and gets the rest back in quick steps while frames
  are on time. On 2026-12-27 an iPhone 14 Pro Max walked the street with
  `?room=300`; the page took 1,470 MB. Another
  walk with all of 293 MB given at once lost its graphics after 19 s.
- "Safer memory use" in the menu, or `?memory=safer`, keeps half of `readyRoom`
  and learns nothing from that visit. It applies at once. "Auto memory use" goes
  back to what the phone had learned.
- An iPhone seems to count whatever the page has touched, also what it gave back.
  In the simulator `footprint` shows both; on 2026-12-27 they added up to what
  the phone reported (about 1,180 MB). So hold less at once while loading, and
  copy nothing twice.
- iOS has no fixed limit for the page: it closes something when the whole phone is
  full. On 2026-12-27 an iPhone 14 Pro Max let the page reach 2,770 MB while a
  second game page (1,290 MB) and Facebook (586 MB) were open too. Close old test
  tabs before measuring, as each keeps its memory for a while.
- After a closed page she stands where she was (`engine/last-place.ts`). The place
  is saved every 2 s and kept for half an hour, for the same `?start`. A page that
  had run for a minute starts again without asking. After two tries that end
  within a minute the usual start is used. A reload or a link starts afresh.
- On a phone or tablet only the newest copy of the game runs
  (`engine/one-copy.ts`). An older tab reloads without the game, keeps her place
  and shows "Continue here". On an iPhone 14 Pro Max (2026-12-28) the older tab
  went from 1,114 to 109 MB; without this it kept 1,064 MB. Safari and the home-screen app cannot see each other,
  so one of each can still run. Addresses for tests, such as `?walk`, are left out.
- The sharper view goes past twice the page's points, to 2.5 and 3, only while
  nearly every frame is on time (`engine/phone-scale.ts`).
- Busy spots want more finished pieces than fit. What looks large from where
  she stands comes first (`looksSmall` in `engine/ready-made/index.ts`), and
  the rest stay plain boxes.
- New small things fade in (`engine/fade-in.ts`). Walls and other broad things show
  at once, so that nobody sees through them.
- The next three finished pieces are put together before their turn, and all
  pictures of a piece are unpacked at once. One after another they took a
  frame each, so plain boxes stayed until she stood in front of them.
- Cars fade with distance and at the ends of the road (`engine/fade-by.ts`).
- Finished pieces hold their paintings (signs, chalk, stains) with up to 512
  points a side. A phone unpacks 128 and gets the rest, squeezed, within 7 m
  (`ownPicture` in `engine/view-pictures.ts`). They used to be cut to 96, and no
  sign could be read. Relief and shine maps load on phones too, when in view.
- A download that fails is tried again (`engine/packed-models.ts`), and an area that fails up to three times.

No area may be larger than `areaLimit` (50 MB). The sizes are measured:
`npm run check:areas -- --write` saves them in `world/kowloon/area-sizes.json`.

To add a large place, build it as one group, list it there and add it to
`buildArea` in `apps/explore.ts`. Then run a build and
`npm run check:areas`. It builds each area as a phone does. It fails when one
is larger than stated or than the limit, or when the areas at any start need
more than `phoneRoom`. Split the area then. `?areas=all` builds everything, to compare.
The load steps name each area and its size.

`phoneRoom` is an estimate: 130 MB, where an iPhone 14 Pro Max closed most
loads with 170 MB of areas beside the lane. No phone has confirmed it yet.

### What fills the phone's memory

Measured on 2026-12-25 with the phone version in the Mac's own web view, which
counts memory as the iPhone does (about 1,550 MB in play, 1,615 MB on an iPhone
14 Pro Max shortly before it closed the page):

- After all downloads the page holds about 360 MB. Building the street adds the rest.
- While it builds, the page peaks near 3,000 MB, mostly short-lived objects. Chrome counts
  about 200 MB of objects in use at the start of play, but Safari's engine keeps about 700 MB
  for them. With the scene taken apart about 600 MB still stays.
- Clearing up more often does not help: the peak went from 2,964 to 2,852 MB.
- Pictures and shapes on the graphics card count as the page's memory, 300 to 400 MB.
- The scene has 22,800 meshes and 10,100 materials, of which about 3,800 meshes are
  drawn near the start. 20,000 small meshes alone cost about 90 MB.

So smaller areas alone do not keep a phone's page open. The street has to arrive
already built.

## Phone recovery

On iOS, Auto starts with lighter materials, one asset loader at a time
and up to 72 new meshes per frame. Use `?safe=1` to reduce painted
textures further and upload up to 48 new meshes per frame. Base colors
and baked lighting stay in both modes.

Low phone views start at one pixel per CSS pixel (0.9 on retry).
Sustained slow frames reduce resolution. Four seconds of fast frames
restore one step. The range is 0.8 to 1.25, capped at 560000 pixels.
Sharper view uses 1.25 to 2 pixels per CSS pixel, capped at 1500000.
Use `?resolution=sharp` to try it. Recovery starts on Auto.
At the entrance, prepare alley shaders before play. During play, submit
up to 24 or 40 new meshes per frame, largest first. Aim for 2 or 3 MiB
of new geometry and textures per frame. Allow a larger mesh on its own.
Hold resolution increases while uploads wait. Small details may appear
after walls on the first turn. The sweep waits for each view to finish.
Use normal quality for final visual reviews.

With session storage, an interrupted Low launch or visible walk selects
lighter graphics on the next load. A second interruption waits for a tap.
A phone keeps no records of merged parts, and an iPhone does not load the doctors' cast, as its
bare building has no rooms. Page memory is highest at 'Building apartments', before objects are merged.
Normal navigation and backgrounding clear the walk marker. Test cold launch,
turning and walking on a physical phone. Record device, OS, last loading
message and any reload. Keep recovery results separate from normal Low.

## Location data

A place's `plan.ts` defines dimensions, doors and fixtures. Rendering and collision use the same measurements. `world/kowloon/navigation.ts` connects routes between places.

## Study captures

[study.py](../tools/realism/study.py) stores matched cameras in
the scene database and batches uncached views through [study.mjs](../tools/realism/study.mjs).
The development-only study mode in apps/main.ts draws the scene
on demand through the game lens. See [capture instructions](../../docs/CAPTURE_how_to_run.txt).
Use the regular game for animated subjects and integration tests.
