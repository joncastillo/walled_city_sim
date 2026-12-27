[Reconstructing Kowloon Walled City](README.md)

# Refinement examples

## Cracked and peeling paint in Mei's building, 1/F

These nine game renders show the acupuncture clinic at play distance,
in close-up and under light grazing the wall. Look at the pale paint
around the cabinet and the green layer underneath. The original has
flat painted patches. The first revision makes the surface catch the
light, and the second gives the edges of the peeling paint more relief
and adds depth to the tile grout.

![First-floor clinic wall carousel showing flat paint, surface relief and raised paint edges from three angles, with review scores below](../../docs-project/clinic-wall-refinement.gif)

The blind review went from **18.5/40** for the original to **28.5/40**
for the latest revision shown. The intermediate revision has no recorded
score. The score applies to the wall revision across its views.

<details>
<summary>All nine wall renders and scores</summary>

![Three rows of clinic wall renders. Each row shows one revision from play distance, in close-up and under grazing light, with its review score below](../../docs-project/clinic-wall-refinement-stills.webp)

</details>

## Paving slabs on Tung Tau Tsuen Road

The four slides cover every image in the published paving pass log. The
first three compare close-ups of the slab textures. Look for
lighter joints and more even color between slabs in Revision 2. Its
purple panel is the normal map, which makes small surface details catch
the light. The last slide shows the finished pavement under Mei's feet.

![Paving slab carousel showing the original texture, two revisions, and the installed pavement under Mei's feet](../../docs-project/paving-refinement.gif)

<details>
<summary>Still images and scores</summary>

| Original | Revision 1 | Revision 2 | Final in game |
| --- | --- | --- | --- |
| ![Early paving comparison](../../public/progress/textures/obj-paving-p0.webp) | ![Rebuilt slabs](../../public/progress/textures/obj-paving-p1.webp) | ![Refined slabs with normal map](../../public/progress/textures/obj-paving-p2.webp) | ![Installed pavement in the game](../../public/progress/textures/obj-paving-final.webp) |
| 70.4 / 100 | 78 / 100 | 91.7 / 100 | 91.7 / 100 |

[Surface study and credits](surfaces.md#paving-slabs)

</details>

## Image wrapping on the kettle and clinic stool

The kettle sequence starts with the original in-game model and a rejected
Hunyuan 3D draft. The Blender revisions refine the shape of the body,
handle and spout. The last two panels show the P-H3-Image paint guides
from three angles. Blender projects that paint onto the 3D mesh to give
the metal its color and wear. The in-game reviews went from **47.5/100**
to **77.5/100**. The two image guides were scored separately at **14/20**
and **18/20**. [Blender texture projection script](../../tools-project/blender/wing_kettle_finish.py)

![Kettle refinement from the original and Hunyuan draft through scored Blender revisions, ending with two scored P-H3-Image paint guides](../../docs-project/kettle-refinement.webp)

The first-floor clinic stool shows the same step on a smaller object.
Compare the unwrapped Blender mesh with the three image wraps. The
first wrap raised the score from **52.5/100** to **57.5/100**, the next
dropped back to **52.5/100**, and the retained wrap reached **62.5/100**.
The stool was scored for plausibility because there was no reference
photo for it.

![Four clinic stool renders showing the unwrapped Blender mesh and three image wraps, with scores below](../../docs-project/clinic-stool-refinement.webp)
