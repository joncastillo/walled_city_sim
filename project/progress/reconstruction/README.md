# Reconstructing Kowloon Walled City

[From ink to skyline](full-city/reading.html) follows the resident plan through
a scale check, a street trace and a roof height test in four short films.

How do we turn a street plan and a handful of drawings into a building
you can walk through? Start with [Kwong Wing, Building 2](kwong-wing/).
The plan shows a tapered lot. Our first model was a rectangle. Correcting
that difference moved the entrance and changed the space behind the shops.

[![The traced outline of Kwong Wing compared with the original rectangular model](kwong-wing/footprint.svg)](kwong-wing/)

*Walled City Sim diagram based on an unnamed resident's 1980s plan,
supplied by the Kowloon Walled City Welfare Association and reproduced by
[Chung Hwa](https://www.chunghwabook.com.hk/blog/detail/id/404).*

## Illustrated studies

| Chapter | What to look for |
| --- | --- |
| [31 December 2026](2026-12-31/) | Browser materials, the Unreal cast, roof measurements and what blocked the work |
| [Kwong Wing](kwong-wing/) | The resident plan, two cutaways and the new door position |
| [Street placement](placement.md) | The two bends, the shop row and limits of the drawing |
| [Faces](faces.md) | Six head paintings, eight characters and a candlelight test |
| [Streets and shops](street.md) | The first alley, shop references, vehicles and water |
| [Materials and lighting](materials.md) | The asphalt experiment, timber shelves and salon lighting |
| [Refinement examples](refinement-examples.md) | Renders and scores for clinic paint, paving, a kettle and a stool |
| [Run archive](runs.md) | Original photos, cutouts, renders, scores and Sonnet contributions |

[![Eight fictional characters in daylight](../../public/progress/textures/cast-front.webp)](faces.md)

*Walled City Sim studio comparison. The team adapted Microsoft Rocketbox
models in Blender and painted the skin with Krea 2.*

## From a street plan to a walkable building

1. **Locate the entrance.** Match the lane junctions, lightwell and door
   marks. Trace the lot and record how we estimated its dimensions.
2. **Build the route.** Fit the walls and floor slabs to the same outline.
   Place the stairs, toilets and corridor before arranging the flats.
3. **Read the cutaways.** Look for details such as a half landing or a
   covered roof stair. Record which details the drawing shows and which
   we inferred for this address.
4. **Check the model.** Walk the route in both directions. Inspect sections
   through the stairs, rooms and services. Compare changes from the same
   camera so a different viewpoint cannot hide a gap or blocked doorway.

## Keeping the evidence together

Each [visual review](../../tools/visual-review/progress.md) connects
the original view, reference images, revisions and scores. Credit the artist
or photographer beside each image. Name the scan provider separately and
link the source. If a creator is unknown, say so.

When moving scene records to the scene database, compare the original and imported
IDs, scores and review history. Check that each crop still opens the right
source image. Keep conflicting versions for review. A successful similarity
search in Qdrant only verifies the search index.

See [scene records](../../../docs/DATABASE_how_to_manage.txt) and
[scene database guide](../../docs/scene-database.md) for storage details.
