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

Open the local address printed by Vite with /?preview=block&walk=1&start=alley appended. Compare shadows and noise. Stop Vite with Ctrl+C. For Kwong Wing 1/F use world/kowloon/kwong-ming/wing-on/lighting/1 and /?area=lane&start=wing1A instead. The first-floor noise filter runs automatically.

Keep surface-light.json and surface-light.webp together. Review git status and push the pair on the lighting branch for review if you want to share the result. No Cloudflare credentials are needed.
