# Dental casts and tooth cards

Plaster jaw casts and cards of porcelain teeth, as a Kowloon City dentist showed them in the window (after P19).

- `jawCast(seed, tone, detail, marks)`: one jaw about one unit wide, teeth up, front towards +z. Geometry with vertex
  colours. `marks` picks the form (plate, arch, slab, piece), blue pencil, trimmed stumps, sockets, wax and stain.
- `castMaterial()`: the shared plaster finish for that geometry.
- `castHeap({ width, depth, height, seed, detail })`: casts heaped on a shelf as one mesh. detail 0 suits phones.
- `toothCard({ width, height, teeth, seed, label, upsideDown, detail, face, back })`: a black card with two rows of
  teeth. `face` gives a painted card face; `back` sets back teeth only.
- `fittings.ts`: the case rail and card track, grey and black cloths, brass brush, wax sticks, foil, knotted bag and
  sand board (after photo moma98).
- `pictures/tooth-cards.webp`: the four printed card faces, a flat guide until painted.
- `tooth(kind, width, tall, thick, detail)`: a single incisor, eye tooth or molar.

Used by the P19 study (`world/kowloon/studies/shops/casts.ts`) and the lane clinic's left window
(`world/kowloon/shops/dentist/window-display.ts`).
