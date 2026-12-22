# Bake lighting on a Windows PC

Open a Local chat in the Walled City project. The folder should contain package.json and world/kowloon. If the project is empty, clone https://github.com/joncastillo/walled_city_sim.git into it first. Save any local edits before updating.

Install Blender, Google Chrome, Node.js 22 and Python 3. In PowerShell at the repository root, start with an up-to-date main checkout.

```powershell
git pull --ff-only
npm.cmd ci --ignore-scripts
npm.cmd run bake:devices
```

If Blender is outside Program Files, set $env:BLENDER_PATH to the full path of blender.exe and repeat the check. The command lists compatible Cycles devices and prints the backend the baker will use. It tries OptiX, CUDA, HIP and Metal in order, then CPU. Stop here if you expected a GPU and only see CPU. Check your graphics driver and Blender's Cycles settings.

To deliberately regenerate one atlas, choose a new branch and run a single room bake. The following example uses the alley.

```powershell
git switch -c lighting/alley-windows
python -m pip install numpy pillow
npm.cmd run bake:room -- world/kowloon/north-block/alley-light --refresh
npm.cmd run dev
```

Open the local address printed by Vite with /?preview=block&walk=1&start=alley appended. Compare shadows and noise. Stop Vite with Ctrl+C. For Kwong Wing 1/F use world/kowloon/buildings/kwong-wing/lighting/1 and /?area=lane&start=wing1A instead. The first-floor noise filter runs automatically.

Keep surface-light.json and surface-light.webp together. Review git status and push the pair on the lighting branch for review if you want to share the result. No Cloudflare credentials are needed.

## Bake the full queue on the 4090

Create a local lighting branch from the revision containing the queue. If another checkout prepared the queue on a feature branch, fetch that branch and use it as the starting point. Check that the device command lists the RTX 4090 and reports OPTIX. Run one queue at a time. Keep the PC awake.

```powershell
npm.cmd run bake:plan
npm.cmd run bake:all
npm.cmd run bake:plan
npm.cmd run check:building
npm.cmd run --ignore-scripts build
```

The plan exports every scene, checks the lightmap coordinates and reports which maps need rendering. It does not launch Blender or replace maps. A complete run should report 32 targets and zero pending on the final plan. The queue covers these areas.

- Kwong Wing has 13 levels from the street through the roof on level 12.
- Mei's building has 12 levels from the street through the roof on level 11.
- Seven other scenes cover Mei's day and night lighting, the barber, the south walk, the alley, Keung's shop and the noodle shop.

Each building level includes fixed surfaces such as stair flights, walls, landings and slabs. Mei's building uses approximate ceiling lights and neighboring floors to model shadows. Cycles traces diffuse light with up to eight bounces. Moving objects, reflections and surfaces outside the selected geometry still use the game renderer.

The queue checks for matching scene inputs and output files. To resume after an interruption, run bake:all again. Work already saved to valid map pairs is reused. If a job fails, record the last folder and error. Avoid running a second copy. Each successful job writes surface-light.webp and surface-light.json in the same folder as bake-scene.ts.

Compare the local game with and without &bake=off on the same route. Check both roof decks, stairs at street level and upstairs, the ninth-floor crossing and Mei's home by day and night. Look for black patches, seams, excessive brightness and console warnings about map keys. Review and commit only the matching map pairs. Keep the work on a separate branch until the images have been checked.

After a fresh Kwong Wing corridor bake, check the walls at `/?area=lane&start=wingHall2`, replacing 2 with the floor number. Isolated bright spots from the fluorescent lighting appeared on 2/F and 7/F through 11/F during the 4090 bake. If they recur, apply the existing 1/F noise filter to the affected pair and check the same view again. The example below treats 2/F. The filter updates the image hash and records its name in the metadata. Rerun the plan and build after filtering.

```powershell
python world/kowloon/buildings/kwong-wing/lighting/1/filter_light.py world/kowloon/buildings/kwong-wing/lighting/2
```
