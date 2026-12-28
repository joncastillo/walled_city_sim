# Kowloon in Unreal

An Unreal Engine 5.8 game that walks the same world as the web game, lit by ray tracing. It fetches the world in
chunks from a server. See [World in chunks](../../project/docs-project/unreal/chunks.md) for the files and how to make them.

## Build and run

Unreal Engine 5.8 is expected at `D:/dev/tools/UE_5.8`, with Visual Studio 2022 and its C++ tools.

1. Build: `Engine/Build/BatchFiles/Build.bat KowloonEditor Win64 Development -project=PATH/Kowloon.uproject`.
2. Make the parent materials once, and again after changing the script:
   `UnrealEditor-Cmd.exe PATH/Kowloon.uproject -run=pythonscript -script=PATH/Tools/make_surfaces.py`.
3. Start the chunk server: `node tools-project/chunks/serve.mjs` in `project/`.
4. Run: `UnrealEditor.exe PATH/Kowloon.uproject -game -windowed -ResX=1920 -ResY=1080`.

| Option | Does |
| --- | --- |
| `-Night` | Starts at night with the lamps lit |
| `-ChunkServer=ADDRESS` | Fetches the world from another server |
| `-At=X,Y,Z,YAW,PITCH` | Starts at another place, in the web game's metres and radians |
| `-FirstPerson` | Starts in first person |
| `-Within=METRES` | Loads the world this near the player (60 if left out) |
| `-LampsOff` | Switches every lamp and sign off |
| `-LampLight=CANDELA` | Sets how strong the light at each lamp is by night (10 if left out) |
| `-LampGlow=TIMES` | Sets how much brighter lamp glass glows by night (20 if left out) |
| `-Exposure=STOPS` | Makes the picture brighter or darker than the camera would choose |
| `-Turn=DEGREES` | Faces another way at the start |
| `-Walk=X,Z;X,Z` | Walks her along these points, logs the frame times, then quits |
| `-Shot=FILE -ShotAfter=SECONDS` | Saves a picture after arriving, then quits |

Walk with WASD, look with the mouse, run with Shift, jump with Space, and press V for third person.

## Where things are

| Folder | Holds |
| --- | --- |
| `Source/Kowloon/World/` | Reading chunk files, building meshes and materials, loading by distance |
| `Source/Kowloon/Sky/` | Sun, sky and lamps |
| `Source/Kowloon/Play/` | The player and the game's start |
| `Tools/` | Editor scripts that make the project's few assets |
| `Config/` | Ray tracing settings and the server address |
