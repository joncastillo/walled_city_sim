# Engine

Helpers here know nothing about Kowloon. Scenes pass in their own layout and state.

- boom.ts: cameraBoom(clear) returns a smoothed camera distance. Pass a function that says whether the camera may occupy an x, z point in metres. It shortens the view before walls and never passes them.
- lens.ts: desktop antialiasing, contact shade and film response. Set scene.userData.exposure from the player's place and time of day. The default is 1.5. Do not meter the view, or light will change as the camera turns.
- lighting/day-sources.ts: wrap window lights and unlit panes in fromSky(), then call daySources(scene) after building the scene to fade them for night.
- lighting/probes.ts: load baked bounced light for a scene.

## Using the engine in a new project

Keep the folder layout when copying it. The lens imports both .frag files.
To use texture variants in quality.ts, supply `__TEXTURE_TIERS__` in
the Vite configuration. `__TEXTURE_PREVIEWS__` gives view-pictures.ts its small
copies. Without it they are plain grey.
