# How to create a face

Start with the person you want the player to recognize. Keep the same pose and camera while you work. A new haircut and a new lamp can both change how old someone looks.

```mermaid
flowchart TD
  A[Fit the head and test a blink] --> B{What needs work?}
  B -->|Colour looks right| C[Choose the better painting]
  B -->|Features shifted| D[Align eyes and lips]
  B -->|Colour or painted detail| E[Create or revise the painting with Krea]
  E --> J{Codex or Claude Code approves?}
  J -->|Yes| D --> C
  J -->|No| K[Retry up to twice, then inspect the scores]
  C --> F[Add pores, folds and shine]
  F --> G[Check hair and eyes in motion]
  G --> H[Compare the studio with the game]
```

## 1. Make the guide

For a new character, start with the rig and body in [people.py](../components/characters/people/people.py). Register the name, model group and skin profile beside the other characters. Use the same head UV layout or remap the face regions first. UVs tell the renderer which part of a flat painting belongs on each triangle.

Run these examples from the project root with Blender on your path. Keep the original avatars in `.local/rocketbox`. This example exports Mum's front view without changing a game model.

```sh
blender -b --python-exit-code 1 -P components/characters/people/people.py -- .local/rocketbox --mum --guide .local/guides --guide-only
```

## 2. Create or improve the painting

Krea and Blender are available throughout the workflow. Save the original as a baseline. Use a fictional guide or the current artwork to improve skin tone, painted detail or alignment. Keep the pose neutral and the light flat. For a shiny nose or a flat wrinkle, check roughness or relief first.

With local Krea 2 running in ComfyUI on port 8199, point its input and output to `.local/work/in` and `.local/work/faces`. Install Pillow and NumPy. Run this to check the setup, then remove `--dry-run` to generate and [screen](textures/common.md#check-a-krea-painting) a 1600 px painting.

```sh
python tools/textures/portrait.py .local/guides/mum.png .local/work "Mum, side-swept black hair, gentle tired eyes, subtle freckles" --dry-run
```

[portrait.py](../tools/textures/portrait.py) prints a local WebP path after the painting passes. It leaves the game files alone. Compare the eyelids, mouth opening and chin with the guide at the same size. If features drift, [align.py](../components/characters/people/align.py) uses pairs of guide and painting coordinates to correct the fit.

In your trial checkout, save the screened front as `mum-face.webp` beside `people.py`. For the sides and back, revise `mum-skin.webp` using the unwrapped UV layout. The portrait command above generates a frontal image only. [paint.py](../components/characters/people/paint.py) projects the front and fades it under the chin.

## 3. Give each detail the right job

| Detail | How it works | What to look for |
| --- | --- | --- |
| Freckles, veins and age spots | Paint colour only. | Turn a lamp. A freckle stays flat. |
| Pores | [wrinkles.ts](../components/characters/people/wrinkles.ts) generates small slopes over the original head normals. | Cheeks catch side light. Detail fades at a distance. |
| Wrinkles | Draw paths for the forehead, brow and eye corners. Tune resting depth separately from movement. | A smile gathers the cheeks. Mei has no resting adult lines. |
| Lip and skin shine | [portrait.ts](../components/characters/people/portrait.ts) builds a roughness map in memory. Lower values give narrower reflections. | The wet lid and lower lip catch more light than the cheek. |
| Eyes and hair | [eyes.ts](../components/characters/people/eyes.ts) controls glances and blinks. [hair.py](../components/characters/people/hair.py) grows strands from the scalp. | Check closed lids, side views, flyaways and the hairline against a bright wall. |

The skin relief and roughness are estimates. Krea supplies colour. A face painting alone cannot tell you the depth of a crease.

## 4. Build and inspect

Rebuild the affected [model groups](../components/characters/people/README.md). Restart Vite. Run `node tools/capture-cast.mjs` with Chrome installed. Open `index.html` in the printed folder. Try the blink, speaking and warm light views. The studio uses test poses. Check real lines, mouth timing and lighting in the game too.

See the [face review checklist](textures/faces.md) and [voice guide](create-audio.md).
