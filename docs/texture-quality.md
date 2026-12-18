# Texture quality

Vite runs tools/texture_tiers.py on startup. Install Python 3 and Pillow
with WebP support. Restart Vite after replacing source artwork. Generated
files live in .local/texture-tiers and only the current set goes to dist.

Auto chooses Low for touch devices, limited memory or CPU, and software
rendering. It reserves High for recognized capable GPUs and uses Mid
otherwise. The browser cannot report actual free video memory.

- High uses the original artwork.
- Mid caps generated variants at 1024 pixels (768 for painted surfaces).
- Low uses 512 pixels (384 for painted surfaces), the lighter character
  mesh and the reduced lighting path.

Keung's dialogue portrait keeps a 2048 colour atlas on Mid and the
1024 phone atlas on Low. Other textures keep the usual limits. The
menu shows Fallback and the active tier after a forced downgrade.

Use ?textures=low, ?textures=mid or ?textures=high for a test run.
The menu saves the choice. Applying it restarts the scene. A failed startup
or graphics context loss limits quality in that tab on the next attempt.

Use one High master per map. Store unique prop maps at
components/<category>/<slug>/textures/prop-<slug>-<map>.webp. The basename
must be unique and use lowercase letters, digits and hyphens. Pass that
basename and the imported URL to textureURL after quality selection.
Do not commit generated Mid and Low copies. Existing offline copies are
excluded from automatic generation. The production bundle uses dist/tiers.
