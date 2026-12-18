# Compare Uncle Keung's skin

Keep the current face painting, rig, eyes, hair and expressions. Test how
the skin catches light. Do not repaint the face or change the scene.

| Mode | What changes |
| --- | --- |
| A | Original game |
| B | Normal map only. Keep facial form and add fine surface detail. |
| C | Roughness map only. Vary the spread of highlights across the face. |
| D | Use B and C together. |
| E | Add a subtle approximation of light scattering through skin to D. |

## Author instructions

Run one solo medium effort implementation. Read AGENTS.md, the common
and face guides in docs/textures, and components/characters/people/README.md.
The coordinator handles references, captures, build, checks, commits
and blind review. Leave the queue and automation pause untouched.

Create components/characters/people/skin-trial.ts with this export:

    export async function applySkin(material: T.MeshPhysicalMaterial,
      mode: 'B' | 'C' | 'D' | 'E', low: boolean): Promise<void>

The coordinator calls it once on the keeper's existing Head material
after person('keeper') and before rendering. Do not edit the loader or
the rest of the game. No camera, light, pose, geometry or colour map edits.
Use only this file and small helper modules beside it named skin-trial-*.
Keep the implementation reusable. Avoid global state or per-frame work.

The coordinator supplies the original Rocketbox Business_Male_07 head
normal and specular images as inputs under public/face-input/. Use
/face-input/m018_head_normal.png and /face-input/m018_head_specular.png.
Inspect the UV layout with the existing keeper-skin.webp and exporter.
The original specular image is a guide, not a measured roughness map.
Use the same orientation as the GLB. Keep data linear and maps aligned.
Generate any derived maps at runtime using deterministic TypeScript.
Do not generate relief from colour brightness. Preserve the mouth and
eye islands. Keep detail age appropriate. Aim for 1024 or smaller on
desktop and 512 or smaller on Low. Retain a safe fallback if an input
is unavailable. Do not change shared textures or other characters.

B must keep original roughness. C must retain the existing normals.
E must retain D's maps. Explain the approximation and its limitations.
No Krea, outside assets, installs, network, agents, commits or publishing.
The coordinator supplies the same reference packet for evaluation.
Use the local TypeScript compiler if available. Stop when the code is
ready. Return files, technique, risks, checks and any missing steps.

## Local results

Open [the comparison](face-comparison.html) from this checkout. Pick a
model to see all five versions, or pick a treatment to compare models.
Use Motion to replay the turn with English dialogue.

Sonnet 5.5, Fable 5.2 and Astra 6.3 ran at medium effort. The combined
maps (D) look similar at conversation distance. Sonnet E adds a red tint
near the hairline and also softens the normals. Fable E wraps light around
shadow edges. Astra E varies that effect by region. None simulates light
passing through the ear.

Keep the current game material. The dark eyes and solid hairline stand
out more than the skin differences. Test [eyes and hair](../docs/textures/faces.md#check-eyes-and-hair-separately)
next. This was a studio comparison with shuffled model order for D and E.
It has no independent score, phone hardware check or in-game approval.

## Repeat the captures

Use separate checkouts under .local/face-medium for control, sonnet,
fable and astra. The trial code lives on bench/face-sonnet,
bench/face-fable and bench/face-astra. Keep source files local.
Convert the two Business_Male_07 TGA files to the PNG paths above
with ffmpeg. Preserve the original channels and orientation.

From each fresh checkout with Chrome, ffmpeg and project dependencies
available, run the matching command. Run one checkout at a time.

    node ../../../ai_automation/face-capture.mjs A
    node ../../../ai_automation/face-capture.mjs B C D E

The first command is for the control only. The second is for each trial.
The viewer reads .local/face-captures/02 inside each checkout.
Archive old captures before repeating a run.
