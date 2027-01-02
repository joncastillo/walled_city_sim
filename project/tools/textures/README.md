# Painted surfaces

Read [common instructions](../../docs/textures/common.md) before any run. For individual props, follow the [object guide](../../docs/textures/objects.md).

Use [h3.py](h3.py) for surfaces, signs, labels and fictional faces. The active Codex or Claude Code session inspects each painting. See [scores and retries](../../docs/textures/common.md#check-a-painting). Keep unattended automation paused.

For a surface, a scan supplies structure and a photo patch guides colour and contrast. Describe the wear in the prompt. Check the estimated normal for false dents. Keep private photos and trial results out of Git.

<!-- tool directory -->

## Find a command

Prepare surface images and compare finish trials before using them in the game.

- [comfy-trial.py](comfy-trial.py) Private photo trial through any running ComfyUI, over its HTTP API only (no shared folders needed).
- [h3.py](h3.py) Paint an image with P-H3-Image through the local ComfyUI.
- [paint.py](paint.py) Paint tiling surfaces with a local Krea 2 model, guided by reference photographs.
- [portrait.py](portrait.py) Screen a local Krea candidate from a square fictional character guide.

[Browse the group and check its usage](../../../tools/index.html#folder=project/tools/textures).
