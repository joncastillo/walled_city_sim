# Stake-sided delivery lorry

`stakeLorry(color, number, sheet)` returns the lorry in metres: origin on the road under its middle, nose toward +X,
5.7 long and 2.05 wide (mirrors reach further out).

## The vehicle

An Isuzu Elf of the fourth generation (on sale from July 1984; the two-part grille with four rectangular lamps
lasted until the 1987 facelift), wide cab, right-hand drive, with a timber stake body. The company name, address,
telephone and plate number are invented.

## Sources

Looked at for shape; no photograph is stored or copied into a texture.

- Wikipedia, [Isuzu Elf](https://en.wikipedia.org/wiki/Isuzu_Elf): dates of the fourth generation, twin
  rectangular headlamps, seven-part grille on wide cabs.
- Wikimedia Commons, [Category: Isuzu Elf (4th generation)](https://commons.wikimedia.org/wiki/Category:Isuzu_Elf_(4th_generation)):
  "Isuzu elf nhr54 1 f.jpg" (front three quarter, flat bed), "ISUZU ELF 4th Model, Front View.jpg",
  "1986 Isuzu Elf NPR 596 2-door truck, with crane (26440960694).jpg" (wide cab of 1986, right-hand drive market).

## Dimensions

No period specification sheet was found. Length and width are the footprint the street already allows. Cab height
(2.27 m), wheelbase (3.36 m) and wheel size (0.78 m across) are judged from the photographs and are provisional.

## Files

| File | Holds |
| --- | --- |
| `index.ts` | the exported function and model loading |
| `finishes.ts`, `paintwork.ts`, `textures.ts` | every surface, painted in code; `paintwork.ts` is the cab's paint and wear |
| `model/*.py` | the model. Rebuild: `cd model && blender -b --factory-startup --python build.py` |
| `stake-lorry.glb`, `stake-lorry-phone.glb` | about 42,000 and 25,000 triangles |
| `art/door-sign.webp` | door lettering, white on black, used as a mask. A flat guide until it is painted |
