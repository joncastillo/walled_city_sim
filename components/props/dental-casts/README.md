# Dental casts and tooth cards

Plaster jaw casts and cards of porcelain teeth, as a Kowloon City dentist showed them in the window (after P19).

- `jawCast(seed, tone, detail)`: one jaw about one unit wide, teeth up, front towards +z. Geometry with vertex colours.
- `castMaterial()`: the shared plaster finish for that geometry.
- `castHeap({ width, depth, height, seed, detail })`: casts heaped on a shelf as one mesh. detail 0 suits phones.
- `toothCard({ width, height, teeth, seed, label, upsideDown, detail })`: a black card with two rows of teeth.
- `tooth(kind, width, tall, thick, detail)`: a single incisor, eye tooth or molar.

Used by the P19 study (`world/kowloon/studies/shops/casts.ts`) and the lane clinic's left window
(`world/kowloon/shops/dentist/lane-clinic.ts`).
