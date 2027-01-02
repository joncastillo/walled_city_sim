# Find shared code by task

Open the [tool directory](../tools/index.html) in your local checkout to
search shared and Kowloon tools by task, filename or package command.
The [tool guide](../tools/README.md) describes terminal search and usage labels.

Start with the row for the feature you need. Paths are relative to the
project root. The browser starter uses viewport sizing and the seam check
immediately. Add other features when the scene needs them.

## Daily progress

Reuse [the task board](../tools/workflow/board/board.js) and the
[starter page](../port/web/progress/index.html). Follow the
[porting guide](PORTING_guide_for_creating_similar_projects.txt).

## Browser input and display

| To do this | Use |
| --- | --- |
| Read keyboard, pointer and touch movement | [apps/controls.ts](../apps/controls.ts). The touch stick uses an element with ID `pad`. |
| Pick an object on click or tap | [apps/object-tap.ts](../apps/object-tap.ts). Supply the function that chooses an object under the pointer. |
| Resize the canvas and camera together | [apps/viewport.ts](../apps/viewport.ts). |

## Scene engine

| To do this | Use |
| --- | --- |
| Build boxes, rods, wires and lights or batch geometry | [objects.ts](../engine/objects.ts) |
| Skin a lumpy solid as one mesh from a distance field | [surface-nets.ts](../engine/surface-nets.ts). Mesh once and share the geometry; see the [cat](../project/components/architecture/cage-balcony/cat.ts). |
| Identify an object after picking or batching | [tag.ts](../engine/tag.ts) |
| Pass a nearby person at a walking pace | [passing.ts](../engine/passing.ts). Supply nearby body positions and the normal fixed-obstacle clearance check. The character rig supplies the pose. |
| Keep a following camera clear of walls | [boom.ts](../engine/boom.ts). Supply your scene's clearance check. |
| Skip hidden rooms before drawing or uploading | [batch-visibility.ts](../engine/batch-visibility.ts). Register opaque rooms and every opening. See the [porting guide](PORTING_guide_for_creating_similar_projects.txt). |
| Leave out what walls hide, checked by the graphics card | [occlusion-cull.ts](../engine/occlusion-cull.ts). Hand the result of `enableOcclusion` to `useOcclusion`. Put parts that another object moves during drawing under a group with `userData.movedInDraw = true` |
| Send the lamps to each shader once per pass, not on every switch | [three-patch.ts](../tools/three-patch.ts). A build step for `vite.config.ts`; the picture does not change. |
| Draw a finish patched with `onBeforeCompile` on WebGPU | [gpu-shaders](../engine/gpu-shaders/index.ts). Nothing to do for a new finish: write it once, for WebGL. One that cannot be translated is listed in `kowloonUntranslated` with `?stats`. |
| Bring new things in on WebGPU without a stop | [webgpu-arrivals.ts](../engine/webgpu-arrivals.ts). It works for everything drawn; nothing to call. |
| Keep pictures right on WebGPU as pieces come and go | [webgpu-patch.ts](../tools/webgpu-patch.ts). A build step for `vite.config.ts`. |
| Paint a texture in code without slowing start-up | [lazy-maps.ts](../engine/lazy-maps.ts). `paintedMaps` paints row by row; a game that calls `deferPaintedMaps` gets a small copy first and the full picture near the player. |
| Keep a laptop cool on a fast screen | [frame-limit.ts](../engine/frame-limit.ts). `frameLimit().due(ms)` says at each refresh whether to draw: about 60 a second, 30 for `cool`, every refresh for `screen`. `frameSetting` wires the menu. |
| Lower the resolution by itself on a computer that cannot keep up | [view-scale.ts](../engine/view-scale.ts). `viewScale().sample(gap, script, frame)` once a frame; `share` is the part of the full width and height to draw. It leaves the picture alone when pixels are not the limit. Phones use [phone-scale.ts](../engine/phone-scale.ts). |
| Build every shader on the loading screen and show a count | [shaders-ready.ts](../engine/shaders-ready.ts). `shadersReady` builds one stand-in per material and way of drawing, then waits for the graphics card. |
| Download a surface picture only when the player sees it | [view-pictures.ts](../engine/view-pictures.ts). Call `fetchPicturesInView` before building the scene, make textures with `pictureInView` and call `picturesAround` each frame. On a phone, those near the player get sharper pictures in the same memory ([sharp-pictures.ts](../engine/sharp-pictures.ts)). |
| Keep the game's code at one byte a letter in memory | [plain-code.ts](../tools/plain-code.ts). A build step for `vite.config.ts`. Nothing to add for new code. |
| Halve the download of 3D models without changing a byte | [pack-models.ts](../tools/pack-models.ts). A build step for `vite.config.ts`. The page unpacks through [packed-models.ts](../engine/packed-models.ts), which stands in for Three's `GLTFLoader`. Code that reads a `.glb` itself calls `plainModel` first. A model's numbers are unpacked straight into the buffer that Three.js keeps, not copied. |
| Make repeating noise for a finish painted in code | [lattice-noise.ts](../project/materials/lattice-noise.ts). `fbm` keeps the random numbers it has worked out; call `dropLattices` when the painting is done. |
| Try out each shader before play, without sending the whole scene | [first-draws.ts](../engine/first-draws.ts). Run `some` on the loading screen and `whenStill` before each frame. |
| Give a loading step its own meter, count and status text | [loading-steps.ts](../engine/loading-steps.ts). List it in `showSteps` in `apps/main.ts`, then report with `stepBegin`, `stepCount` and `stepNow`, or `stepFiles` for downloads. Wait for `stepNow` between long parts, or the text cannot change. |
| Show an object built during play without stopping the game for its shaders | [arrivals.ts](../engine/arrivals.ts). It holds back what is added to a group until its shaders are ready. |
| Keep a turn or a corner from stopping a phone for shaders | [shader-wait.ts](../engine/shader-wait.ts). Hand `shaderWait(scene, camera)` to `prepareView`; it draws a mesh for the first time only once its shaders are built. Nothing to add for a new object. |
| Leave out what stands behind walls in a street that arrives in pieces | [hide-covered.ts](../engine/hide-covered.ts). Call `hideCovered(scene, camera, group, sent)` once; nothing to add for a new object. A wall serves as cover when it is solid, never moves and has triangles of at least 0.12 square metres. Something moved while the view is drawn needs `userData.movedInDraw`. `scene.userData.showCovered` turns it off to compare. |
| Keep thousands of small meshes from filling a phone's graphics memory | [shared-buffers.ts](../engine/shared-buffers.ts). Call `shareBuffers` with the WebGL context before anything is sent to the card. |
| Learn how much a phone can hold | [device-room.ts](../engine/device-room.ts). `roomShare` is the share to use, `lessRoom` and `learnRoom` change it. `memorySetting` is the player's choice of the smallest room. `learnRoom(most, resize)` also lets it grow during play on a device that keeps its frames on time. |
| Keep a growing world within a phone's memory | [areas.ts](../engine/areas.ts). `planAreas` picks what to build before anything is built, `areasAhead` builds and lets go during play. List the areas with their sizes, as in `world/kowloon/areas.ts`. |
| Build a tall building a storey at a time | [storeys.ts](../engine/storeys.ts). Give the building a `Storeyed`, as in `world/kowloon/buildings/kwong-wing/storeys.ts`, and name it in `ground/sites.ts`. [The rule](../agentic_workflows/subtasks/_workflow_shared_build-by-floor.md). |
| Load a world that a phone cannot build | [ready-made/](../engine/ready-made/index.ts). `npm run ready` opens the finished build, writes everything in it as pieces grouped by where they are seen from, and `readyWorld()` gives them as areas for `planAreas`. [How it works](../project/docs/architecture.md#the-street-made-ahead-for-phones). |
| Leave out detail too fine to see from anywhere she can stand | [trim.ts](../engine/ready-made/trim.ts) does it to everything when the pieces are made. Nothing to add for a new object. |
| Let someone at work or a running tap move on a phone too | [alive.ts](../engine/ready-made/alive.ts). Wrap the function that builds it: `const worker = alive('name', (group, ...) => { ... })`. |
| Change a number in shaders while the game runs | [live-uniforms.ts](../engine/ready-made/live-uniforms.ts). `liveUniform(name, value)` gives it a name, so finished pieces find it too. |
| Hold a large picture in an eighth of the memory | [squeezed-picture.ts](../engine/squeezed-picture.ts). `squeezedPictures(strips, spaces)` packs WebP strips on the graphics card as the game loads. Phones and Apple computers can draw from it. Elsewhere it gives null. |
| Show a simple street until a finished piece arrives | `node tools/make-simple.mjs dist` makes it from the finished pieces, and [simple.ts](../engine/ready-made/simple.ts) shows it. Nothing to add for a new object. |
| Show plain boxes until a finished piece arrives | [rough.ts](../engine/ready-made/rough.ts) works them out for everything when the pieces are made, and [blocks.ts](../engine/ready-made/blocks.ts) shows them. Nothing to add for a new object. |
| Add a small game to the loading screen | [waiting/](../project/apps/waiting/index.ts). Write a function that fills a box on the page and add it to the list. Quiz questions go in [trivia.ts](../project/apps/waiting/trivia.ts) and its hosts in [hosts.ts](../project/apps/waiting/hosts.ts). They come in random order. |
| Take a finished place out of the scene again | [let-go.ts](../engine/let-go.ts). `letGo(root)` gives back its shapes, lamps and pictures that nothing else shows. |
| Let a mesh fade in without another shader | [fade-in.ts](../engine/fade-in.ts). Call `fadeIn(mesh)` when it is first shown. |
| Fade a moving object by distance | [fade-by.ts](../engine/fade-by.ts). `fadeBy(object)` gives a function that takes a strength from 0 to 1. |
| Give back the memory of a list nothing reads again | [free-memory.ts](../engine/free-memory.ts). `free` it. This only does something on a phone, and only for a list nobody else holds. |
| Merge meshes while more is still built from the same shapes | `batch` in [objects.ts](../engine/objects.ts) with `copies` set. Without it the merge moves the shapes themselves, and later copies start from the wrong place. |
| Time a walk on this computer, and see which code ran in each freeze | `npm run speed` ([speed-walk.mjs](../project/tools/performance/speed-walk.mjs)). It waits until the graphics card is free. |
| Walk her through places by herself, to test a device | [auto-walk.ts](../engine/auto-walk.ts). Open the game with `?walk=` and location names, such as `?start=alley&walk=meiDoor,meiStair,acupuncture`. |
| Stop placing and listing objects that do not move | [still-scene.ts](../engine/still-scene.ts). Call `restScene` last, after other hooks into the scene. |
| Tell another file something through `scene.userData` | List the note in [scene-notes.ts](../engine/scene-notes.ts), or in the project's own `engine/scene-notes.ts`. A note that is not listed does not compile. |
| Add a step before each view is drawn (`scene.onBeforeRender`) | Keep the step that was there before and call it. Add yours to the order in the [engine list](../engine/README.md#draw-hooks). |
| Use a part of Three.js that its documentation does not promise | Put it in [three-internals.ts](../engine/three-internals.ts), so one file is read again after each Three.js upgrade. `standIn` gives an object without its children to draw or compile. |
| Send pictures and meshes to the graphics card on the loading screen, not at first sight | [send-all.ts](../engine/send-all.ts). `sendToCard` draws frames with one more group of objects kept in, nearest first, within a time limit. Build the shaders first. Code that hides meshes must leave them in while `scene.userData.nothingHidden` is set. |
| Send pictures to the graphics card before they come into view | [send-pictures.ts](../engine/send-pictures.ts). `picturesAhead` sends those near the player, nearest first: `now` on the loading screen, `frame` once a frame of play. Leave it off on phones, as it keeps more pictures on the card. |
| Unload storeys or distant parts and crossfade between scenes | [load-zones.ts](../engine/load-zones.ts) with the setting in [load-mode.ts](../engine/load-mode.ts). Supply zone boxes that stop inside the walls. |
| The airliner's sound as it comes over the roofs | [airliner.mp3](../project/public/sounds/airliner.mp3), 17 seconds, right overhead at 6.5 s. Made without a recording by [airliner.py](../project/tools/sounds/airliner.py). |
| Play a recorded voice or a short sound | [voice.ts](../engine/voice.ts) |
| Narrate a web page one line at a time, with a button that remembers the visitor's choice | [build-narration.js](../project/progress/build-narration.js). `narrator(button)` gives `speak`, `share`, `pause` and `drop`. |
| Broken render showing brick, trowelled cement repairs | [render-wear](../project/components/architecture/render-wear/README.md) |
| Make hanging cloth blow in the wind and drape round characters: garments, curtains, towels, sheets, valances | [cloth.ts](../engine/cloth.ts). Washing pegged to a line is in [line-wash](../project/components/household/line-wash/README.md). Call `suspend` on cloth meshes, or `drape` on a prop with a filter for its cloth; the game calls `fabricMotion` once after batching. `breeze` is how far the hem stirs and `heft` its weight (1 a shirt, 2 a wet towel or sheet). Calm cloth hangs exactly as modelled. Wind is stronger high up and weak under any slab or ceiling. Modelled props are listed by material in [pieces.ts](../project/components/household/clothesline/pieces.ts). `?cloth=off` compares without it. Each cloth mesh gets a box that holds all its motion (`geometry.userData.boxHoldsMotion`), so it is hidden behind walls like still meshes. If you change how far cloth can move, keep `boxTheMotion` true to it. |
| Move what a character wears or grows: hair locks, a skirt hem, an apron, a loose sleeve | [worn.ts](../engine/worn.ts). Build a piece with `lock`, `panel` and `together`; each frame set `home` from the pose and call `sway` with the body's capsules and the wind; `knock` gives a sudden shove. Plain numbers, no three.js. `npm run check:worn` tests and times it. For hanging props that no one wears, use cloth.ts above. |
| Paint a printed cloth under the cotton weave, or hang modelled washing | [print.ts](../project/components/household/cloth/print.ts) for `printed`, `cloth` and `plain`; [washing](../project/components/household/washing/index.ts) dresses the Blender garments of `tools/blender/b1/mei-wash.py` in them. |
| Hang a day's washing on open lines: sheets thrown over, pegged garments cut to outline, pegs, sagging lines and weathered posts | [rooftop-washing](../project/components/household/rooftop-washing/index.ts): `sagging` and `washLine`, `overLine`, `cutCloth` with the outlines in `garments.ts`, `pegs`. Mei's roof places it in `mei-building/roof-washing.ts`. |
| What stands and hangs on a caged balcony: potted plants, drying peel, crate, mop, dried sausage | [balcony-things](../project/components/household/balcony-things/index.ts). |
| Upper-floor front of a tenement: enclosed balconies, casements, scroll grilles, netting, awnings, poles, rusted riser, leafy shrubs and wire baskets | [front-floor](../project/components/architecture/front-floor/index.ts) and [plants](../project/components/architecture/front-floor/plants.ts); placed by [girard-floors](../project/world/kowloon/ground/tung-tau-tsuen/shops/girard-floors.ts). |
| Fill a whole small home: back room, living room with kitchen, lodger's room and front room | [packed-home](../project/components/interiors/packed-home/index.ts). Give a seed and a width. |
| Tenement cooking things: one-ring stove, gas cylinder, wok, enamel basin and urn, dry-goods jars, tiled splashback, utensil rail, greens | [cooking-things](../project/components/household/cooking-things/index.ts). |
| Lucky papers for a wall: diamond fuk paper and incense shelf, framed blessing card, red-ink slips | [wall-papers](../project/components/household/wall-papers/README.md). |
| A high plank of stored goods with brackets and things on hooks, seen from below | [goods-shelf](../project/components/household/goods-shelf/index.ts), `goodsShelf(height, seed)`. |
| Apply screen-space shading and exposure | [lens.ts](../engine/lens.ts) with its lens and occlusion shaders |
| Switch lamps or fade daylight sources | [lamps.ts](../engine/lighting/lamps.ts) and [day-sources.ts](../engine/lighting/day-sources.ts) |
| Apply bounced light or bake surface lighting | [probes.ts](../engine/lighting/probes.ts) for a light grid. For lightmaps, use [surface-bake.ts](../engine/lighting/surface-bake.ts), the [Blender baker](../engine/lighting/surface_bake.py) and the [map packer](../tools/pack_surfaces.py). |
| Set quality and reduce graphics memory use | [quality.ts](../engine/quality.ts), [phone-textures.ts](../engine/phone-textures.ts) and [mobile-lights.ts](../engine/mobile-lights.ts) |
| Diagnose a graphics crash | [crash-log.ts](../engine/crash-log.ts) |
| Go back to where the player stood after the browser closed the page | [last-place.ts](../engine/last-place.ts). `lastPlace` gives the place, `keepPlace` saves it during play. |
| Keep downloaded files on the device, and let the player remove them | [kept-files.ts](../engine/kept-files.ts). Only for files named by their content. |
| Keep one copy of the game running on a phone | [one-copy.ts](../engine/one-copy.ts). Await `onlyCopy` before anything heavy loads. |
| Learn where a visit stopped when the phone ended the page, and let the player send it | [debug-trail.ts](../engine/debug-trail.ts) notes each step in storage that outlives the page: call `beginVisit` first and `loadStep` before each heavy step. [debug-send.ts](../engine/debug-send.ts) shows the last visit and posts the report to `/api/debug-report`. |
| Break, repair, crack or tile a box wall | [wall-decay](../project/components/architecture/wall-decay/README.md) |
| Keep a window or front readable in deep shade | [self-light](../project/components/architecture/self-light/index.ts). `selfLight` gives solid parts a little emissive light. |
| Shape parts in a corner no lamp reaches | `paintedShade` in [self-light](../project/components/architecture/self-light/index.ts) paints one soft direction of shade into them. |
| A flat painted door leaf with latch and foot bolts, or a bare tube clipped to a wall | [painted-leaf](../project/components/architecture/painted-leaf/index.ts) and [wall-tube](../project/components/household/wall-tube/index.ts) |
| A lit room seen through an open door, or a tall barred opening onto the space under a stair | [lit-room](../project/components/architecture/lit-room/index.ts) and [barred-opening](../project/components/architecture/barred-opening/index.ts) |
| Worn concrete or stone underfoot: chipped blocks, and a pitted, wet, cracked surface | [worn-stone](../project/components/architecture/worn-stone/index.ts) |

## Street and shop fittings

| To do this | Use |
| --- | --- |
| Wear a road and pavement: patches, trenches, oil under parked vehicles, iron with rust stains, gutter dirt and water, cracked and relaid slabs, gum and spills | [road-wear](../project/components/street/road-wear/index.ts): `carriageway` and `pavement`; the caller gives the places, as [street-wear](../project/world/kowloon/ground/tung-tau-tsuen/shops/street-wear.ts) does. |
| Set up a hawker's table with awning, fruit trays or bottle carriers | [market-stall](../project/components/street/market-stall/index.ts) and [wares.ts](../project/components/street/market-stall/wares.ts). Await `loadGoods` and `loadProduce` first. |
| Add a slatted produce crate | [slat-crate](../project/components/props/slat-crate/index.ts) |
| Stand a tiled gas stove bench with a steamer or stock pot | [stove-bench](../project/components/household/stove-bench/index.ts) |
| Stand a round turned hardwood stool | [work-stool](../project/components/household/work-stool/index.ts) |
| Stand a terrazzo washing sink with its tap, waste and cloth | [trough-sink](../project/components/household/trough-sink/index.ts) |
| Stand a gooseneck work lamp with a switchable bulb on a bench | [bench-lamp](../project/components/household/bench-lamp/index.ts) |
| Add a shallow nailed market tray to heap produce in | [tray-crate](../project/components/props/tray-crate/index.ts) |
| Dress a shop: painted rear wall with fittings, and a terrazzo floor | [shop-recess](../project/components/architecture/shop-recess/index.ts) |
| Add hoods, lamps, gilding or hung goods round a shop name board | [shop-emblems](../project/components/signs/shop-emblems/index.ts) |
| Hang a quartz wall clock, or a stopped wind-up pendulum clock | [wall-clock](../project/components/household/wall-clock/index.ts) and [pendulum-clock](../project/components/household/pendulum-clock/index.ts) |
| Add a balance, lamp, stool, crates, bananas or a cooling basin to a stall | [fittings.ts](../project/components/street/market-stall/fittings.ts) and [extras.ts](../project/components/street/market-stall/extras.ts) |
| Drop torn cables or hang them under shelves | [fallen-wires](../project/components/electrical/fallen-wires/index.ts), [dangling-wires](../project/components/electrical/dangling-wires/index.ts) and [cable-kit](../project/components/electrical/cable-kit/index.ts) |
| Lay a fallen corrugated sheet | [fallen-sheet](../project/components/architecture/fallen-sheet/index.ts) |
| Stand a painted pedestrian railing along a kerb, boarded or plain | [guard-rail](../project/components/street/guard-rail/index.ts) |
| Dress a cast figure in a jacket, or finish skin and shoes for close views | [people](../project/components/characters/people/README.md) |
| Screw an old painted board flat to a wall | [painted-board](../project/components/signs/painted-board/index.ts) |
| Hang a sheet of rusty welded mesh, with a bent corner | [wire-panel](../project/components/props/wire-panel/index.ts) |
| Hang a white coat hanger | [coat-hanger](../project/components/household/coat-hanger/index.ts) |
| Knot a strip of cloth round an upright pipe | [tied-rag](../project/components/plumbing/tied-rag/index.ts) |
| Put a seated or standing figure's hand on a held or set-down thing, and judge a room group's motion up close | [hold.ts](../project/components/characters/room-people/hold.ts); `node tools/motion/rooms-shot.mjs` for pictures and `rooms-jumps.mjs` for pops |
| Frame and weather a shop name board | [shop-board](../project/components/signs/shop-board/index.ts) |
| Paste a spread of doctors' and tradesmen's bills on a wall | [bill-wall](../project/components/signs/bill-wall/index.ts) |
| Paste up a worn New Year print | [new-year-print](../project/components/signs/new-year-print/index.ts) |
| Give a painted facade some depth | [facade-relief](../project/components/architecture/facade-relief/index.ts) |
| Sling a rack of pipes overhead that cross without passing through one another, with rags, tape and torn card caught on it | [overhead-rack](../project/components/plumbing/overhead-rack/index.ts) |

## Props worth reusing

| To do this | Use |
| --- | --- |
| Nested enamel basins of folded dumplings under gauze; `dumplingShape` | [basin-stack](../project/components/props/basin-stack/index.ts) |
| A used carton, taped or open | [carton](../project/components/props/carton/README.md) |
| A red steel jerry can and the oil under it | [jerry-can](../project/components/props/jerry-can/README.md) |
| A water drum, gas cylinder, drum oven or rusty red oil drum | [drum](../project/components/props/drum/index.ts) |
| A nailed produce crate | [slat-crate](../project/components/props/slat-crate/index.ts) |
| A slotted plastic crate or basket, any size and colour | [lattice-crate](../project/components/props/lattice-crate/index.ts) |
| A small old iron water pump with flange and brass valve | [iron-pump](../project/components/plumbing/iron-pump/index.ts) |
| A screwed brass gate valve on a pipe along z, weeping lime, with a numbered tag | [gate-valve](../project/components/plumbing/gate-valve/index.ts), `gateValve({ radius, turn, wheel, number, tag, seed })`. |
| Worn sills, broken rubble and stone material | [worn-stone](../project/components/props/worn-stone/README.md) |
| A floured dusting trough with dough | [dough-trough](../project/components/props/dough-trough/index.ts) |
| Rounded furniture parts, varnished timber, chipped painted steel, scuffed vinyl | [worn-kit](../project/components/household/worn-kit/index.ts) |

## Tools to run

[Run one stage](00_WORKFLOW_how_to_run.txt) or [configure the workers](SETTINGS_how_to_configure.txt).

Use [scene.py](../tools/workflow/scene.py) for runs, scores, asset dependencies and worker claims. See [database commands](DATABASE_how_to_manage.txt).

| To do this | Start here |
| --- | --- |
| Check for overlapping box faces | `npm run check:seams`. The [browser check](../tools/scene-checks/check-scene-seams.mjs) reads the count from the [scene detector](../engine/check-seams.ts). |
| Index cutouts, caption them or find an existing model | [Reference search guide](../tools/reference-search/README.md). `search.py` handles all commands, including loading images, encoding crops and searching captions. Results come from one set at a time: the place itself, comparisons, AI pictures or our own renders. See `reference_sets.py`. |
| Find what a switch, fuse, meter or valve turns off | [service_links.py](../tools/workflow/service_links.py). It handles parts in series, two sources and several switches on one lamp. |
| Find the pictures, plans and rules an object comes from | [references.py](../project/tools/city/references.py). Give it an object ID. |
| Compare a render with a reference side by side | [compare.py](../tools/realism/compare.py) takes a reference, a render and an output image path. |
| Plan modular ground, buildings and rooms | [Layout guide](03_LAYOUT_how_to_run.txt) and [plan tracing](../agentic_workflows/subtasks/_workflow_layout_plan-tracing.md). |
| Capture static studies | [Batch capture](CAPTURE_how_to_run.txt) reuses the same camera across cutouts. |
| Grade a cutout | [Checker instructions](SCORING_how_to_review.txt) cover submit, score and completion. |
| Record a legacy JSON attempt | [score-study.mjs](../tools/scene-checks/score-study.mjs) takes the studies file, object ID and score. |
| Review two versions anonymously | Run [blind-page.mjs](../tools/visual-review/blind-page.mjs) with the review folder. It starts the server and viewer. Read or acknowledge comments with [feedback.mjs](../tools/visual-review/feedback.mjs). |
| Summarize local model usage | Run [usage.py](../tools/usage.py). It also reads Claude sessions through [claude_usage.py](../tools/claude_usage.py). |
| Check and fix what visitors report | [Feedback guide](12_FEEDBACK_how_to_run.txt). The host project supplies the command that pulls reports. |
| Run the host project's publication hook | [publish.mjs](../tools/publish.mjs) delegates to `tools/publish.mjs` when supplied. |

Use `tools/visual-review/check-feedback.mjs` and `tools/claude_usage_test.py`
when changing the feedback viewer or usage collector. When you add a shared
feature, add its entry point here. Document project-only tools in
`docs/architecture.md`.

## Scene identity and character control

Each Three.js scene node has a UUID for its lifetime. Use `entities(root, kind)`
from `engine/entities.ts`, or `window.sceneEntities(kind)` in the running game.
Omit the filter for the whole scene. Use `person`, `animal`, `object`, `scene`,
or `character` for both people and animals.

Records include an instance ID, kind, name, and reference photo IDs when
known. IDs last for the current scene session. Register a new character
at its placement root with `describe(root, 'person', name, references)`.
Existing narration tags supply names for props. Static source parts keep
metadata after batching and have no independent transform. Live records
expose their Three.js node. For instanced insects, use the instance index
with getMatrixAt/setMatrixAt and mark instanceMatrix.needsUpdate.

For example, an animation adapter can iterate the current person roots:

```js
for (const { id, node, references } of window.sceneEntities('person')) {
  // Pass the actor root and ID to your animation integration.
  console.log(id, node.position, references)
}
```

For frame budgets use [OPTIMIZE](10_OPTIMIZE_how_to_run.txt) and
[frame samples](../engine/frame-samples.ts).
