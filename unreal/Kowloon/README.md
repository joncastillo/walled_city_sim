# Kowloon in Unreal

An Unreal Engine 5.8 game that walks the same world as the web game, lit by ray tracing. It fetches the world in
chunks from a server. See [World in chunks](../../project/docs/unreal/chunks.md) for the files and how to make them.

## Build and run

Unreal Engine 5.8 is expected at `D:/dev/tools/UE_5.8`, with Visual Studio 2022 and its C++ tools.

1. Build: `Engine/Build/BatchFiles/Build.bat KowloonEditor Win64 Development -project=PATH/Kowloon.uproject`.
2. Make the parent materials once, and again after changing the script:
   `UnrealEditor-Cmd.exe PATH/Kowloon.uproject -run=pythonscript -script=PATH/Tools/make_surfaces.py`.
   `Tools/make_water.py` makes the two materials of the falling water in the same way.
3. From `project/`, export the original map from the full-quality web scene. Start the host with
   `node tools/chunks/host.mjs http://127.0.0.1:5396` and wait for `ready`.
   Then run `node tools/chunks/export.mjs --out=.local/chunks/unreal-original`.
4. Start the chunk server with `node tools/chunks/serve.mjs --out=.local/chunks/unreal-original`.
5. Run `UnrealEditor.exe PATH/Kowloon.uproject -game -windowed -ResX=1920 -ResY=1080 -ChunkServer=http://127.0.0.1:5392/`.

The full export uses the original textures and static geometry, including the street,
upper floors and rooftops. By day, direct sun reaches exposed surfaces and the
covered lanes rely on the visible fixtures. At night, the fixtures provide the light.
Unreal traces shadows and bounce from those sources. The streamed lightmaps remain
available for comparison with `-WebBakes`.

Collision is registered as soon as a chunk mesh is built. Its textures can
finish loading while Mei stands on the surface. The initial loading screen
still waits for nearby textures. Movement stops when it reaches a missing
collision chunk or the edge of the streamed scene.

## Package the native loaders

Run these from the repository root in a clean checkout. Set `UE_ROOT` if UE 5.8 is installed somewhere
other than the default path on your build machine. These commands use Unreal Automation Tool and write
Development packages under `.local/builds/unreal/`. Append `-- --dry-run` to print the packaging plan.

| Command | Build machine | Packages |
| --- | --- | --- |
| `npm run build:windows` | Windows | Windows x86-64 and Linux x86-64 |
| `npm run build:windows-x64` | Windows | Windows x86-64 |
| `npm run build:linux-x64` | Windows with Epic's matching Linux cross-toolchain | Linux x86-64 |
| `npm run build:mac` or `npm run build:mac-arm` | Mac with UE 5.8 and Xcode | Apple Silicon arm64 |

Add `-- --release` to `npm run build:windows` to also make versioned ZIP and tar.gz
downloads. See [publishing the Unreal preview](../../project/docs/unreal/chunks.md#publish-the-native-scene).

The packages contain the Unreal runtime, surface templates and the current Mei pawn assets. The city and
its baked lightmaps come from the chunk server. Pass `-ChunkServer=ADDRESS` for a server reachable from the
player's device. NPCs imported into the editor for local previews are excluded by requiring a clean checkout.
Streaming the full cast into packaged clients is still pending. Ubuntu 22.04 is the Linux test baseline.

| Option | Does |
| --- | --- |
| `-Night` | Starts at night with the lamps lit |
| `-Rain` or `-Rain=0.6` | Sets the rain in the exported areas, from 0 to 1. Without it, light rain (0.29) falls as in the web game. `-Rain=0` starts dry |
| `-NoTextureMips` | Uses only full-size pictures to compare distant texture shimmer |
| `-WebBakes` | Shows the original web lightmaps where exported, including any baked sky fill |
| `-NoCast` | Omits the imported cast level, if present |
| `-NoHUD` | Hides the control bar and skips saved camera preferences |
| `-ChunkServer=ADDRESS` | Fetches the world from another server |
| `-At=X,Y,Z,YAW,PITCH` | Starts at another place, in the web game's metres and radians |
| `-FirstPerson` | Starts in first person |
| `-Within=METRES` | Loads the world this near the player (60 if left out) |
| `-Preload` | Keeps the loading screen up until all chunks within the initial streaming radius are ready |
| `-BlackStreamingEdge` | Fades to black at the edge named by `-Within`. For a short-range preview |
| `-LampsOff` | Switches every lamp and sign off |
| `-LampLight=CANDELA` | Sets the spill from fixtures without an authored light (10 if left out) |
| `-LampGlow=TIMES` | Sets how bright the lamp glass appears (3 if left out) |
| `-Exposure=STOPS` | Uses a fixed bias in stops. Without this option the camera eases from +0.35 indoors to +0.9 on the street by day and +1.9 at night. The in-app control adjusts either by up to two stops. |
| `-Turn=DEGREES` | Faces another way at the start |
| `-Walk=X,Z;X,Z` | Walks her along these points, logs the frame times, then quits |
| `-Shot=FILE -ShotAfter=SECONDS` | Saves a picture after arriving, then quits |
| `-Walkthrough=JSON -TakeFolder=FOLDER` | Records the shared camera route as 2560 x 1440 frames, then quits |

## Controls

Walk with WASD, look with the mouse, run with Shift, jump with Space and press V to switch views.

| Action | Keyboard or mouse | Gamepad |
| --- | --- | --- |
| Inspect the object at the centre of the view | F | Right trigger |
| Open Settings and release the pointer | Tab or Escape | Menu |
| Open News | N | View |
| Close the panel and walk again | Escape | B |

Use the mouse, Tab or the directional pad to move between controls. Settings saves camera view, field of view and
look sensitivity on return to the city. Time of day, rain and exposure last for the current session. Rain needs
a scene with rain areas. The control bar stays out of `-Shot`, `-Walk` and `-Walkthrough` captures.

Inspect looks up to eight metres from the camera. The next [chunk export](../../project/docs/unreal/chunks.md)
adds the object index and English captions. Older scenes still provide the close-up. A labelled object can also
show its public description and contributors. News reads the same public updates as the website.
Neither request runs in the background while walking.

After packaging, run the `Kowloon` test group with a graphics device. It checks the texture mip chain on the GPU,
inspection ranges and public text. Compare a slow walk past signs and grilles with and without `-NoTextureMips`.
Check the view and shadow when entering and leaving Inspect, then open News and return before it loads.

## Import the cast

Mei's own rig and idle, walk and run clips are in `Content/People/Mei`.
To record the other characters with the original rigs, run from `project/`:
`node tools/chunks/cast.mjs http://127.0.0.1:5396 .local/chunks/unreal-cast high --all`.
Add `--resume` to reuse completed files from an interrupted capture of the same scene.
Run `UnrealEditor-Cmd.exe PATH/Kowloon.uproject -run=pythonscript -script=PATH/Tools/import_cast.py` to import
the cast level. Its characters loop the recorded poses from the web scene. Their web AI, conversations and
full animation state machines still need an Unreal implementation.

## Where things are

| Folder | Holds |
| --- | --- |
| `Source/Kowloon/World/` | Reading chunk files, building meshes and materials, loading by distance |
| `Source/Kowloon/Sky/` | Sun, sky and lamps |
| `Source/Kowloon/Play/` | The player and the game's start |
| `Tools/` | Editor scripts that make the project's few assets |
| `Config/` | Ray tracing settings and the server address |
