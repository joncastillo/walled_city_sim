[Reconstructing Kowloon Walled City](../)

# Kwong Wing | Map and cutaways

**Building 2 stands on the west side of Kwong Ming Street, just north of
the lightwell.** The project calls the parcel `3-1`. Mei lives next door.

Open [index.html](index.html) from a checkout in a browser to switch between
the original plan, the old rectangle and the revised footprint. Select a
drawing to see it at full size.

## Finding the right parcel

We first labelled this building `9-11`. Checking the entrance against
the lightwell and the street frontage led us to parcel `3-1` in the
[street trace](../../../world/kowloon/ground/kwong-ming/trace.json).
The numbers identify the lot in our model. The plan gives no record
of who lived in each flat.

[![Resident plan of the Walled City](../../../public/references/study-3.png)](../../../public/references/study-3.png)

*An unnamed resident drew this plan in the 1980s. The Kowloon Walled City
Welfare Association supplied the copy reproduced by [Chung Hwa](https://www.chunghwabook.com.hk/blog/detail/id/404).*

Find the large white compound near the middle. Follow its lower edge to
the right, past the narrow blocks. Look for the small green patch marked
**Lat** beside the orange lane. The door is on the lane just above it.

## Where the door moved

![The north end widens and the street door moves north along the east edge](footprint.svg)

*Walled City Sim project drawing. The solid outline follows the
[hand trace](../../../world/kowloon/ground/kwong-ming/trace.json). The dashed
line is the previous model.*

We assigned 26 m to the stretch between [two junctions](../../../world/kowloon/ground/kwong-ming/map.ts). That gives
about 0.273 m per pixel on this copy. The four sides enclose about 93.0
square metres, up from 90.4. The [fit](../../../world/kowloon/buildings/kwong-wing/footprint.ts)
rotates and shifts the parcel to meet the playable lane. The map has no
scale bar. These dimensions and the positions of nearby buildings remain
estimates.

## How to read the cutaways

| Follow the stair | Follow the roofline |
| --- | --- |
| [![Green stair shaft with alternating flights](../../../public/references/grand-panorama-1.jpg)](../../../public/references/grand-panorama-1.jpg) | [![Stepped rooftops above a block of homes and shops](../../../public/references/arranz.jpg)](../../../public/references/arranz.jpg) |
| **Grand Panorama**. Illustration by Hitomi Terasawa. Scan by Greg Jensen, via [Colossal](https://www.thisiscolossal.com/2024/07/kowlooon-walled-city-illustration/). | **City of Anarchy**. Illustration by Adolfo Arranz, [South China Morning Post](https://store.scmp.com/products/city-of-anarchy-poster), 2013. |
| Start at the bottom of the green shaft on the right. The stairs turn at half landings, with rooms tight against the shaft. | Look above the pink rooms. Small shelters, tanks and pipes break up the roofline at different heights. |

### Three views through the game model

1. **Stairs.** A straight flight leads from the street to 1/F. The upper
   flights turn back on themselves under a [sloping zinc shelter](../../../world/kowloon/buildings/kwong-wing/common/stairs/roof-stair.ts).
2. **Flats.** Follow the [rear corridor](../../../world/kowloon/buildings/kwong-wing/plan.ts)
   past 1C, 1B and 1A. The rooms face the lane. The section shows how the
   window bays line up across floors.
3. **Services.** Look for the wet rooms by the corridor and the
   [9/F crossing](../../../world/kowloon/crossing.ts) to the workshop.
   The crossing, 12 storeys, internal partitions and rooftop fittings are
   reconstruction choices. Neither drawing identifies this particular lot.

The [private review](../../../tools-project/visual-review/progress.md) uses
the same guide. It adds the model sections when captures are available.
The captures stay private.
