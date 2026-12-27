[Reconstruction](README.md)

# Run archive

[Faces and skin](faces.md) / [Streets and shops](street.md) / [Material and lighting trials](materials.md)

| Record | What survives |
| --- | --- |
| [Original lane](lane.md) | 71 studies, 922 recorded tries, 42 checker scores. Claude Sonnet 5.5 appears in 57 maker fields and as the edition default for 14 others. |
| [Earlier work](earlier.md) | 61 studies and 99 recorded tries. No named maker. |
| [Texture passes](surfaces.md) | Six surfaces, including rejected finishes and legacy similarity scores. |
| [Blind comparisons](comparisons.md) | Ten Sonnet, ten Fable and seven Astra runs with matched camera views. |
| [Shelves and salon](materials.md#three-treatments-for-one-shelf) | Nine timber comparisons and three lighting variants against the original. |

## Mei's home

| Reference crop | Saved room | Saved attic |
| --- | --- | --- |
| ![Reference crop](../../progress/data/studies/img/45b79c23740a68df.jpg) | ![Saved room](../../progress/data/studies/img/2558ec77d7160b73.jpg) | ![Saved attic](../../progress/data/studies/img/c135dae1edd970cc.jpg) |

*Left, [Grand Panorama](../../public/references/grand-panorama-1.jpg) by Hitomi Terasawa, scanned by Greg Jensen. Centre and right, Claude Sonnet 5.5 studies in Walled City Sim. [Attic reference crop](../../progress/data/studies/img/929e22f52c11d3af.jpg).*

The room scored 71 and the attic 68 in the maker's own review.
Neither has a separate checker score in the snapshot. The later code
changes below do not establish new scores.

## Sonnet contributions on 21 December 2026

These 18 commits explicitly credit Claude Sonnet 5.5 as a co-author.
A commit may cover multiple experiments. This list is separate from
the attempt counts above.

| Revision | Change |
| --- | --- |
| [2ef70523](https://github.com/joncastillo/walled_city_sim/commit/2ef7052335adedcd8b59d79bceff3705df82383c) | Put the things made for Mei's old flat back into her home and attic |
| [38851bbc](https://github.com/joncastillo/walled_city_sim/commit/38851bbcb7264f4000ef466d2172911331819898) | Model the drawn homes in Blender and crowd every home with them |
| [18710c96](https://github.com/joncastillo/walled_city_sim/commit/18710c964f67866537e8c0e4bbdbab1838947cc3) | Crowd Kwong Wing's flats with the drawn homes' things |
| [d53c15e1](https://github.com/joncastillo/walled_city_sim/commit/d53c15e17f600ce8608a497e93e23cfe377a6800) | Add a fan-cover cage across two road bays from photo P42 |
| [f0cfc778](https://github.com/joncastillo/walled_city_sim/commit/f0cfc778125acad1dc387c458412b361fc58fc5c) | Add the ownership tree (building, apartment, room, wall, part) and furnish Mei's attic |
| [63f640f0](https://github.com/joncastillo/walled_city_sim/commit/63f640f06d7dfd5f66535dbe6bd19e2a83b1bb30) | Rebuild Mei's beds, rack, washing, curtain, table, bags, washer and stored wall with real cloth, paint and tin |
| [81e0fefb](https://github.com/joncastillo/walled_city_sim/commit/81e0fefb8d474b15b3e6bbbe086fafc32a3173d2) | Refine Mei's room surfaces / worn pink paint, mosaic floor, stained ceiling, green window, door frames |
| [315e96d5](https://github.com/joncastillo/walled_city_sim/commit/315e96d57065719ab79e60488b96b24c5ff5c064) | Extend the ownership tree to a global root and everything the game draws |
| [7c4b9e44](https://github.com/joncastillo/walled_city_sim/commit/7c4b9e442d734f763a0c3a857c695f21b0901d3f) | Mei's room / east door leaf in dark wood, greyer ceiling |
| [f8b5f05b](https://github.com/joncastillo/walled_city_sim/commit/f8b5f05b562aa9a7c568573fc7783684f1e5dfcd) | Add the kitchen board and fuller shopping bags to Mei's home |
| [3d6e9913](https://github.com/joncastillo/walled_city_sim/commit/3d6e9913c44f48638d33f1233426bf934cedee54) | Refine Mei's toilet, corner and attic / tiles, painted walls, green window, ladder, bedding and bags |
| [7235c3de](https://github.com/joncastillo/walled_city_sim/commit/7235c3dedacee8f10dd5b02842398c80aa7a6e23) | Lighten Mei's cloth meshes and share one weave and one soil map |
| [f6c25a14](https://github.com/joncastillo/walled_city_sim/commit/f6c25a14bfad8fec2c94cc7f7bdd6de2b32fcb26) | Second pass on Mei's television, fan, sideboard, quilt, bags, bed and table from checker findings |
| [7d59a682](https://github.com/joncastillo/walled_city_sim/commit/7d59a68243af17db4cdd293e50fa0b3f4e525157) | Mei's rooms round two / stained tiles and trough, hung scoop, softer paint, crumpled bags, hung basket and rice bag, rumpled bedding |
| [72c356ca](https://github.com/joncastillo/walled_city_sim/commit/72c356ca4094f5a88dc00b1d7cff3047c7949669) | List the south block's flats, tanks and huts in the ownership tree |
| [2ca903b0](https://github.com/joncastillo/walled_city_sim/commit/2ca903b0c11ca24f000442cf866f31e7b22bfb15) | Mei's rooms round three / green coat breaking through the pink, reflective panes and sill jars, larger overlapping basket, rice bag and basin |
| [74599909](https://github.com/joncastillo/walled_city_sim/commit/74599909c93312fb7332c4dbe91bb2b7b1766705) | Third pass on Mei's bags, fan badge, quilt and television glass |
| [02f2b885](https://github.com/joncastillo/walled_city_sim/commit/02f2b885bc4aefb9a260e63f6c16890856a5b40e) | Give the 1/F acupuncture clinic its own surfaces and fittings |
