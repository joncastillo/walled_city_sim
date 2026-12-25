[Reconstruction](README.md) / [Run archive](runs.md)

# Painting faces for a moving camera

![Three versions of Keung with the same pose and light](../../public/progress/textures/keeper-heads.webp)

*Uncle Keung, 18 December 2026. From left to right, the original, full
painting and half blend. Walled City Sim renders of a Microsoft Rocketbox
adaptation. Claude Sonnet 5.5 directed the local Krea 2 painting runs.*

A deep crease looked convincing on a flat image of Keung. On his moving
face it looked like a crack. We kept half of the original skin colour so
that the mesh and the light could do more of the work.

## From the flat map to the shop

![Six strengths painted on Keung's unwrapped head](../../public/progress/textures/keeper-strengths.webp)

*Sonnet and Krea 2, whole-head trial. The upper row broke the skin into
patches. The team chose strength 0.16 from the lower row, then blended
the result with the original. Strength controls repainting, not opacity.*

| Painting and model | Studio and shop |
| --- | --- |
| ![Keung's front painting and close render](../../public/progress/textures/keeper-close.webp) | ![The painted eyes at two viewing distances](../../public/progress/textures/keeper-eyes.webp) |

*Walled City Sim, Keung study. The left pair checks where the painted
mouth meets the model. The right pair checks how much of the brown iris
survives the shop light.*

![An original eyeball followed by three Krea paintings](../../public/progress/textures/eye-paintings.webp)

*Sonnet and Krea 2, eye trial. The stock eye is followed by strengths
0.40, 0.50 and 0.60. The first repaint was kept. The moving reflection
comes from the eye shader.*

## Eight characters, two kinds of detail

![Keung, barber, customer, Mum, Mei, porter, clerk and elder](../../public/progress/textures/faces-all.webp)

*Walled City Sim, first cast sheet. The fictional heads use
[Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox)
models adapted in Blender. Krea painted the colour over model guides.*

Freckles should stay flat. Lines around a smile should catch a moving
light. We separated the paint from the surface relief and varied the
shine around the nose, lower lids and forehead. Mei has no lines at rest.
Her [colour retouch](../../progress/updates/2026-12-19-mei-softer-face.md)
left her jaw and cheek shape unchanged. That pass was self-reviewed.

| Character | Front painting | Whole head | Recorded seed and first strength |
| --- | --- | --- | --- |
| Keung | [Front](../../components/characters/people/keeper-face.webp) | [Skin](../../components/characters/people/keeper-skin.webp) | Whole head 0.16 |
| Barber | [Front](../../components/characters/people/barber-face.webp) | [Skin](../../components/characters/people/barber-skin.webp) | Unknown |
| Customer | [Front](../../components/characters/people/customer-face.webp) | [Skin](../../components/characters/people/customer-skin.webp) | Unknown |
| Mei | [Front](../../components/characters/people/mei-face.webp) | [Skin](../../components/characters/people/mei-skin.webp) | Unknown |
| Mum | [Front](../../components/characters/people/mum-face.webp) | [Skin](../../components/characters/people/mum-skin.webp) | 465 / 0.32 |
| Porter | [Front](../../components/characters/people/porter-face.webp) | [Skin](../../components/characters/people/porter-skin.webp) | 466 / 0.40 |
| Clerk | [Front](../../components/characters/people/clerk-face.webp) | [Skin](../../components/characters/people/clerk-skin.webp) | 467 / 0.37 |
| Elder | [Front](../../components/characters/people/elder-face.webp) | [Skin](../../components/characters/people/elder-skin.webp) | 468 / 0.35 |

The last four front paintings used their original seeds again at 1600 px
and strength 0.28. The [cast build notes](../../components/characters/people/README.md)
record those settings. The linked maps are the versions in this checkout.

## Testing the result

| Daylight | Smile |
| --- | --- |
| ![Eight neutral expressions](../../public/progress/textures/cast-front.webp) | ![The same cast smiling](../../public/progress/textures/cast-smile.webp) |
| **Candlelight** | **Low quality in Chrome** |
| ![Warm low light](../../public/progress/textures/cast-candle.webp) | ![Reduced textures and geometry](../../public/progress/textures/cast-low.webp) |

*Walled City Sim studio captures, 19 December. Top row in each image
shows Keung, Mum, Mei and Clerk. Below are Elder, Barber, Customer and
Porter. The customer appears without the salon chair or cape.*

High used 3072 px colour and 2048 px normals. Low used a simpler mesh,
1024 px colour and 512 px normals. The [capture tool](../../tools-project/capture-cast.mjs)
checks fixed views. Test a speaking mouth and a blink in the actual shop
before accepting a face. The archive records Chrome checks only.

## Since then

The owner's rule from 26 December: Krea paints a new face, and P-H3-Image copies
a face from a reference picture. Both go on a Rocketbox head, which already
talks and blinks. A MetaHuman trial on the barber was dropped the same day.

![The old resident of 8/F: the shared head beside a trial head copied from a portrait](../../public/progress/textures/old-resident-trial.webp)

*Studio renders, 26 December. Left, the head he shares with Uncle Keung. Right,
a trial head copied from his portrait, with single hair strands. It is not in
the game yet: the hair is too thick, the chin has a hard edge and the skin is
too orange.*

[Face review method](../../docs-project/textures/faces.md) /
[Original texture log](../../progress/index.html#textures) /
[Next, the street](street.md)
