# Engine

Helpers here know nothing about Kowloon. Scenes pass in their own layout and state.

To find a helper by what it does, read [the shared code guide](../docs/shared-code.md). This page lists every
file once, so that none is forgotten. `npm run check:modules` fails when a file here is missing from the list.

## How the files talk to each other

Most files only import what they use. Three things go round the imports, and each has one place that lists it:

- Notes in `scene.userData`: [scene-notes.ts](scene-notes.ts) lists every note with its type, who writes it and
  who reads it. A note that is not listed does not compile.
- The scene's hooks before and after each view is drawn: see [Draw hooks](#draw-hooks) below. Their order matters.
- Parts of Three.js that its documentation does not promise: [three-internals.ts](three-internals.ts) holds them
  and names the three other files that change Three.js. Read them again after every Three.js upgrade.

## Draw hooks

Three.js calls `scene.onBeforeRender` before every view it draws: the player's view, each mirror and the wet
street's reflection. Several files put their own step there and keep the step that was there before. The game
sets them up in this order, and each new one runs outside the ones before it:

1. mirrors-ahead.ts `mirrorsAhead`, while the street is built (materials/wet.ts `paving`): draws the wet street's
   reflection and the mirrors before the view starts, so the view does not stop halfway to draw them.
2. batch-visibility.ts `batchVisibility`: leaves out what cannot show. It asks the graphics card before the
   earlier step runs, and judges the answers after it.
3. phone-start.ts `prepareView`, on the loading screen: holds back meshes that have not been sent to the
   graphics card yet. It looks only at what the step before left switched on.
4. still-scene.ts `restScene`: hands Three.js a flat list of what is left. It must be the last one set up.

So in each view the steps run from the last one inwards: 4 starts, calls 3, which calls 2, which calls 1.
A step that is set up in another order still runs, but sees the wrong objects.

Two more things touch the hooks. first-draws.ts switches all of them off for its own two-pixel draws and puts
them back. The still-picture views of the game (`?look` and `?study` in lane-studies.ts and lane-rooms.ts)
replace the hook outright with a step that places the camera, and are not meant for play.

## Files

Drawing less
- batch-visibility.ts: leaves out, for each view, what rooms, walls and the edge of the picture hide.
- occlusion-cull.ts: asks the graphics card which objects are wholly behind large still surfaces.
- late-answers.ts: takes those answers a frame or two later, so that the processor does not wait for the card.
- still-scene.ts: stops placing parts that do not move, and hands Three.js flat lists of what to draw.
- static-batch.ts: merges still geometry and keeps the triangle order that picking needs.
- spare-pictures.ts: on a computer, gives back the page's copy of a painted picture once the graphics card has it.
- draw-order.ts: draws solid things with the same shader after each other, which costs the processor less.
- shared-shapes.ts: puts the shapes of still meshes into shared lists, so those that look alike are drawn in one call.
- mobile-lights.ts: keeps the number of lamps fixed, lighting those that matter most to the player.
- mirrors-ahead.ts: draws each mirror just before the view that shows it, so that materials are not checked again.
- reflection-format.ts: stores a reflection the way the screen is stored, so both use one shader.
- device-room.ts: learns how much of the world this phone can hold, from one visit to the next and during play.
- areas.ts: picks the areas a device can hold and changes them during play.
- area-memory.ts: counts a shared picture once until its last resident user leaves.
- stream-pace.ts: adjusts optional streaming and shader work to recent frame times.
- stream-timing.ts: keeps bounded frame and piece timing samples for streaming diagnostics.
- ready-made/: the world as finished pieces, made at a release for phones and desktops. make.ts writes them: still.ts
  holds everything still, spots.ts finds where she can walk, sight.ts what is seen from there, divide.ts which parts go
  together, trim.ts leaves out detail too fine to see, pieces.ts merges them and pack.ts writes the file. index.ts and unpack.ts load them in the game, and alive.ts
  brings what moves. simple.ts shows a simple street with one picture until a piece arrives, and rough.ts and
  blocks.ts plain boxes where a release has no simple street.
- squeezed-picture.ts: packs pictures into the graphics card's own format while the game loads, an eighth of the memory. It first draws two known pictures, and is off where they come out wrong.
- squeeze-bc7.ts, squeeze-bc1.ts: the same for computers, whose cards know other blocks than phones. The second is for old cards.
- let-go.ts: takes a finished part out of the scene and gives its memory back. old-shaders.ts does so for its shaders.
- load-mode.ts, load-zones.ts: the loading setting, and unloading by zone or by distance with a crossfade.
- stream-detail.ts: fetches fine geometry near the player and frees it again.

Loading
- loading-steps.ts: the loading screen's list of steps, each with a meter and a count.
- shaders-ready.ts: builds every shader before play and waits for the graphics card.
- shader-words.ts: says in plain words what a shader draws, for the loading screen.
- first-draws.ts: draws one object for each shader ahead of play, so the first sight of it does not wait.
- actor-shaders.ts: prepares streamed character shaders in short batches when frame time allows.
- arrivals.ts: holds back an object built during play until its shaders are ready.
- shader-wait.ts: the same for what stood there already but comes into view for the first time, on a phone.
- hide-covered.ts: on a phone, leaves out of the view what stands behind solid surfaces, for pieces that arrive in play.
- cover-picture.ts: the small picture of distances it asks. It knows nothing of the scene.
- fade-in.ts: lets a solid mesh come in over a moment, with the same shader.
- fade-by.ts: shows a moving thing at any strength, such as a car that drives out of reach.
- send-all.ts: sends pictures and meshes to the graphics card on the loading screen.
- send-pictures.ts: sends the pictures near the player to the card before they come into view, a little a frame.
- upload-budget.ts: limits first-time mesh and texture uploads per frame and keeps each character's parts together.
- view-pictures.ts: fetches a surface's picture only when the player gets to see it.
- farther.ts: makes a surface count as farther away, so that it does not flicker against another in the same place.
- sharp-pictures.ts, squeeze-worker.ts: sharper pictures near the player on a phone, squeezed away from the page's thread.
- lazy-maps.ts: pictures painted in code, small first and in full near the player.
- packed-models.ts: loads 3D model files that the build packed, and tries a failed download again.
- scene-image.ts: fetches a picture, and tries once more when a new release has just gone out.

Phones and memory
- graphics-preferences.ts keeps the launcher and the in-game menu on the same saved settings.
- phone-detail.ts limits nearby texture upgrades and keeps a smaller copy for quick turns.
- quality.ts: the graphics setting and what follows from it.
- webgl-context.ts: stops a startup pass when its WebGL context is lost.
- phone-start.ts: spreads the first sending of meshes and pictures across frames, and takes back what is left behind.
- phone-textures.ts: shrinks pictures to a phone's limit and closes copies the page no longer needs.
- phone-scale.ts, view-scale.ts: automatic resolution, for phones and for computers.
- frame-clock.ts: recovers delayed WebGPU frame callbacks in a visible tab.
- frame-limit.ts: draws no more frames than are worth their heat.
- free-memory.ts: gives the memory of a finished list back at once, on a phone.
- passing.ts: slows and steers the player around nearby people in narrow spaces.
- auto-walk.ts: walks between places by itself, to test a phone with nobody holding it (`?walk=`).
- shared-buffers.ts: on lighter graphics puts many small lists of numbers into a few large buffers on the card.
- release-geometry.ts: stores mesh numbers smaller and drops the page's copy once the card has its own. High only drops, and only from merged meshes (`dropSentBatches`).
- startup-recovery.ts: starts lighter after the browser ended the page.
- last-place.ts: remembers where she stands, so that a closed page opens there again.
- kept-files.ts: keeps downloaded street files on the device for the next visit.
- one-copy.ts: on a phone, stops an older copy of the game in another tab and offers to continue there.

Building scenes
- objects.ts: boxes, rods, wires, lamps, paint, and merging what a builder made.
- surface-nets.ts: one closed mesh from a distance field.
- round.ts: rounds the low-sided tins, bottles and jars inside a merged mesh.
- cloth.ts: hanging cloth that sways and gives way to people.
- sites.ts: buildings and their street in one frame of metres.
- storeys.ts: builds a tall building a storey at a time for a phone: its shell always, each inside as an area.
- tag.ts, entities.ts: what an object is, for narration, picking and tools.
- check-seams.ts: counts overlapping box faces, which flicker.
- chunk-stream.ts: loads exported parts of the world around a view.

Light
- lens.ts (with lens.frag and occlusion.frag): the last pass on High. The game sets the scene note `exposure`
  from the player's place and time of day; the default is 1.5. Do not measure it from the view, or the light
  will change as the camera turns.
- webgpu-lens.ts: the native WebGPU trial's port of the High lens and contact shading, and a plain one without them.
- gpu-shaders/: draws the project's WebGL finishes (`onBeforeCompile`) on WebGPU. `tokens.ts` and `translate.ts` turn GLSL
  into WGSL with `builtins.ts`, `source.ts` takes a finish's shader apart, `values.ts` reads its uniforms and pictures,
  `changes.ts` tells when they changed, and
  `parts.ts` and `index.ts` put the parts where Three.js builds its own shader.
- actor-shadows.ts: projects moving people and rats from the active lamps into both desktop lenses.
- fixture-shadows.ts caches WebGPU shadow maps for fixed lamps and refreshes them when nearby geometry changes.
- preload-draws.ts: prepares decoded pictures, actors and the opening walk on the WebGPU loading screen.
- webgpu-arrivals.ts: on WebGPU, builds the shader of what comes into view meanwhile, and fades it in when it is ready.
- webgpu-compile.ts: prepares WebGPU draw lists in timed groups and limits simultaneous pipeline work during loading.
- webgpu-vertices.ts: aligns narrow vertex attributes for WebGPU without changing their values.
- floor-light.ts, scene-floor-light.ts: a floor's baked light picture, small first and in full when near.
- lighting/day-sources.ts: wrap window lights and unlit panes in fromSky(), then call daySources(scene) after
  building the scene to fade them for night.
- lighting/lamps.ts: bulbs, tubes and neon go out by day.
- lighting/probes.ts: load baked bounced light for a scene.
- lighting/surface-bake.ts, lighting/surface_bake.py: lay out and bake a light map for the boxes of a room.
- lighting/area-light.ts: path traced light maps for chosen places.

Player
- boom.ts: cameraBoom(clear) returns a smoothed camera distance. Pass a function that says whether the camera
  may occupy an x, z point in metres. It shortens the view before walls and never passes them.
- nearby.ts, pick-index.ts: what the player aims at, and a fast way to find what a ray hits.
- voice.ts: recorded voices and short sounds.
- worn.ts: motion for what a character wears or grows, such as hair, a hem or a sleeve. Points on links of fixed
  length trail the pose and never pass through the body. It knows nothing about three.js.

Measuring and reports
- frame-samples.ts, view-sweep.ts, gpu-time.ts: frame times over fixed windows, by heading, and on the card.
- crash-log.ts, debug-trail.ts, debug-send.ts: where a visit stopped, and the report a player can send.

Shared lists
- scene-notes.ts: every note in scene.userData, typed.
- three-internals.ts: every use of an undocumented part of Three.js.

## Using the engine in a new project

Keep the folder layout when copying it. The lens imports both .frag files.
To use texture variants in quality.ts, supply `__TEXTURE_TIERS__` in
the Vite configuration. `__TEXTURE_PREVIEWS__` gives view-pictures.ts its small
copies. Without it they are plain grey.

Notes that only your game keeps in scene.userData go in a file of your own that adds to the engine's list, as
engine/scene-notes.ts does here.
