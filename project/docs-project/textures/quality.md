# Texture quality

Choose a tier in the game menu. The game saves your choice and restarts.
For a test run, add `?textures=high`, `?textures=mid` or `?textures=low` to the URL.

| Maximum long edge in pixels | High | Mid | Low |
| --- | --- | --- | --- |
| Standard maps | Original | 1024 | 512 |
| Maps in `materials/painted/` | Original | 768 | 384 |
| Face colour maps | Original | 2048 | 1024 |

Smaller originals stay at their existing size. Low also loads the simplified cast.
On a coarse-pointer device, High keeps the full character meshes, painted surfaces and street detail. It loads the cast with up to 2048 px face colour maps and selects the 1K wall and floor scans before download. Desktop High uses the original cast textures.

## Automatic selection

Auto picks Low for a coarse pointer, limited memory, few CPU threads, a small maximum texture size or software rendering. High requires a recognized GPU, at least eight threads and support for 16384-pixel textures. Other devices use Mid.

After an interrupted startup or graphics context loss, the next load in that tab may use a lower tier. The menu shows the active fallback. Change the menu setting to retry.

See [quality selection](../../../engine/quality.ts) and [texture generation](../../tools-project/texture_tiers.py) for the exact rules.

## Building 1 parts

A part in `components/architecture/b1-parts/` carries its pictures inside the model file. On Low the game loads a copy with the pictures at 256 pixels, made by [street_tiers.py](../../tools-project/street_tiers.py). The geometry is the same. Check a new part on Low as well as High.
