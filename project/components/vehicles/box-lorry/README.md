# Box lorry

`boxLorry(color, number)` returns a box delivery lorry in metres: origin at road level under the middle, nose along +X,
5.9 long, 2.05 wide, 2.9 high (mirrors reach 2.4 across). `color` paints the cab, `number` is the plate.

## The real vehicle

An Isuzu Elf (N series, fourth generation, 1984 to 1993) wide forward-control cab with the February 1987 face: a
black band with the maker's name, two grille openings and four rectangular headlamps. Right-hand drive. The box is a
corrugated dry van with a rear roll door. The Elf's make sold strongly in Hong Kong; no photograph of this exact lorry
on Tung Tau Tsuen Road is known, so the choice of type is inferred. The road photo U24 shows a box lorry only at a
size too small to name the make.

Sizes used (read by eye from the photographs below against the tyre; no maker's drawing was found): cab 1.95 wide and
2.25 high, 7.00-16 tyres of 0.385 radius, wheelbase 3.36 m.

Sources, looked at for shape only; none is stored or used in a texture:

- Wikipedia, [Isuzu Elf](https://en.wikipedia.org/wiki/Isuzu_Elf): dates of the generation and its 1987 and 1990 faces.
- Wikimedia Commons, category [Isuzu Elf (4th generation)](https://commons.wikimedia.org/wiki/Category:Isuzu_Elf_(4th_generation)):
  "ISUZU ELF 250 front" (Tokumeigakarinoaoshima, CC0), "ISUZU ELF 4th Model, Front Perspective View" and
  "Isuzu ELF 4th Generation Front view" (Mj-bird, CC BY-SA 3.0), "1986 Isuzu Elf NPR 596 2-door truck, with crane"
  (Jeremy from Sydney, CC BY 2.0), "Isuzu Elf 3.9 left side on Section 3, Datong Road" (Solomon203, CC BY-SA 3.0).

Invented: the firm (Wing Lee Transport), its telephone number, the plate, the colours and every mark of wear.

## Files

| File | What it is |
| --- | --- |
| `model/*.py` | The model, built in code. Run `blender --background --python model/build.py` to write both files |
| `lorry.glb` | About 40,000 triangles |
| `lorry-phone.glb` | About 23,000 triangles, for lighter graphics |
| `paint.ts` | Cab, box, windscreen dirt and plates, drawn in metres to match the model's UVs |
| `materials.ts` | One material for each name in the model |
| `art/box-lorry-sign.png` | The firm's lettering on a white ground, multiplied onto the box. A flat guide until it is painted |
