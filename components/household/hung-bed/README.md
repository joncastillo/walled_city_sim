# Hung bed

hungBed(wood, width, length, rise) is a plank tray slung on four steel hangers, with mattress, quilt, blanket roll
and pillow. The origin is under its boards; rise is the height to the ceiling. sleeper.ts lays a person on it.

- index.ts: tray and bedding
- over-bed.ts: bedOverBed(wood), an iron bed with the slung one above it, ladder, curtain and stored things; variant 1 for a second household
- pad.ts: the soft shapes. They stay BoxGeometry so rooms can swap the cloth by size
- cloth.ts: printed bedding
- hangers.ts: rods, nuts, turnbuckles and ceiling eyes

Sizes are estimated from the Grand Panorama section drawings (P61 to P66), which give no true scale. The drawing
supports a bed slung above a bed with someone on it; hardware and prints are inferred. Run npm run dev and open
/?preview=hung-bed.
