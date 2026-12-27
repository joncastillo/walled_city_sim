# Kowloon in Unreal

An Unreal Engine 5.8 game that walks the same world as the web game, lit by ray tracing. It fetches the world in
chunks from a server. See [World in chunks](../../docs-project/chunks.md) for the files and how to make them.

## Build and run

Unreal Engine 5.8 is expected at `D:/dev/tools/UE_5.8`, with Visual Studio 2022 and its C++ tools.

1. Build: `Engine/Build/BatchFiles/Build.bat KowloonEditor Win64 Development -project=PATH/Kowloon.uproject`.
2. Make the parent materials once, and again after changing the script:
   `UnrealEditor-Cmd.exe PATH/Kowloon.uproject -run=pythonscript -script=PATH/Tools/make_surfaces.py`.
3. Export the original map from the full-quality web scene. Start the host with
   `node tools-project/chunks/host.mjs http://127.0.0.1:5396` and wait for `ready`.
   Then run `node tools-project/chunks/export.mjs --out=.local/chunks/unreal-original`.
4. Start the chunk server with `node tools-project/chunks/serve.mjs --out=.local/chunks/unreal-original`.
5. Run `UnrealEditor.exe PATH/Kowloon.uproject -game -windowed -ResX=1920 -ResY=1080`.

The full export uses the original textures and static geometry, including the street,
upper floors and rooftops. Unreal uses the original baked diffuse lighting on
surfaces that have lightmaps, alongside its ray-traced lighting.

| Option | Does |
| --- | --- |
| `-Night` | Starts at night with the lamps lit |
| `-Rain` or `-Rain=0.6` | Shows rain in the exported areas. The number sets intensity from 0 to 1 |
| `-NoWebBakes` | Disables the exported lightmaps for a ray tracing comparison |
| `-NoCast` | Omits the imported cast level, if present |
| `-ChunkServer=ADDRESS` | Fetches the world from another server |
| `-At=X,Y,Z,YAW,PITCH` | Starts at another place, in the web game's metres and radians |
| `-FirstPerson` | Starts in first person |
| `-Within=METRES` | Loads the world this near the player (60 if left out) |
| `-Preload` | Keeps the loading screen up until all chunks within the initial streaming radius are ready |
| `-BlackStreamingEdge` | Fades to black at the edge named by `-Within`. For a short-range preview |
| `-LampsOff` | Switches every lamp and sign off |
| `-LampLight=CANDELA` | Sets how strong the light at each lamp is by night (10 if left out) |
| `-LampGlow=TIMES` | Sets how much brighter lamp glass glows by night (20 if left out) |
| `-Exposure=STOPS` | Makes the picture brighter or darker than the camera would choose |
| `-Turn=DEGREES` | Faces another way at the start |
| `-Walk=X,Z;X,Z` | Walks her along these points, logs the frame times, then quits |
| `-Shot=FILE -ShotAfter=SECONDS` | Saves a picture after arriving, then quits |
| `-Walkthrough=JSON -TakeFolder=FOLDER` | Records the shared camera route as 2560 x 1440 frames, then quits |

Walk with WASD, look with the mouse, run with Shift, jump with Space, and press V for third person.

## Import the cast

Mei's own rig and idle, walk and run clips are in `Content/People/Mei`.
To record the other characters with the original rigs, run
`node tools-project/chunks/cast.mjs http://127.0.0.1:5396 .local/chunks/unreal-cast high --all`.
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
