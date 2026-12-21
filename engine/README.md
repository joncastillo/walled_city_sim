# Engine

Helpers here know nothing about Kowloon. Scenes pass in their own layout and state.

- boom.ts: cameraBoom(clear) returns a smoothed camera distance. Pass a function that says whether the camera may occupy an x, z point in metres. It shortens the view before walls and never passes them.
- lens.ts: desktop antialiasing, contact shade and film response. Set scene.userData.exposure from the player's place and time of day. The default is 1.5. Do not meter the view, or light will change as the camera turns.
- lighting/day-sources.ts: wrap window lights and unlit panes in fromSky(), then call daySources(scene) after building the scene to fade them for night.
- lighting/probes.ts: baked bounced light. See [lighting](lighting/README.md).

Weather sets rainLight in components/weather/rain so drops match the surrounding light.

## Using the engine in a new project

Keep the folder layout when copying it. The lens imports both .frag files.
To use drape.ts, provide the image-loading hook it imports from
`../materials/painted`. To use texture variants in quality.ts, supply
`__TEXTURE_TIERS__` in the Vite configuration. Neither feature is needed
for the starter cube.
