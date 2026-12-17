# Kwong Ming pavement

Press G at /?start=bounce to compare indirect lighting. The desktop grid also covers nearby walls, props and Mei. Isolate bounce displays the irradiance map without the floor finish, reflections or direct lighting. Press G again to compare against black. The same 60 x 280 lightmap works on mobile. Use &bounce=off to start without it.

From the repo root with Chrome, Vite, Playwright, a C++17 compiler and Python with Pillow installed, run these PowerShell commands.

```
New-Item -ItemType Directory -Force .local/transport
node tools/transport/export.mjs .local/transport/alley.bin
g++ -O3 -std=c++17 -pthread tools/transport/bake.cpp -o .local/transport/bake.exe
.local/transport/bake.exe .local/transport/alley.bin .local/transport/light.rgb 768
python tools/transport/pack.py .local/transport/light.rgb
```

Rebuild after moving walls, fixtures or lights. Match the six lamp approximations in workshop/bake-lamps.hpp to the scene before baking. Try 32 samples for previews.

Each pixel covers 5 cm. Rays start on the flat lane between z = -7 and +7 m and follow up to three diffuse reflections. The exporter averages surface colors and omits transparent meshes. The bake excludes direct light, sky, specular reflections and moving objects. Disable it for alternate lighting configurations.

## Directional probes

Use the same triangle file. Each 25 cm grid point stores six diffuse hemispheres. Rebuild both maps together. The grid covers x and z from -5.5 to 5.5 m and twelve height layers. Thin walls can leak light within one cell. Check both sides of openings.

```
g++ -O2 -std=c++17 -pthread tools/transport/probes.cpp -o .local/transport/probes.exe
.local/transport/probes.exe .local/transport/alley.bin .local/transport/probes.rgb 384
python tools/transport/pack.py .local/transport/probes.rgb --probes
```
