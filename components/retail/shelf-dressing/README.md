# Shelf dressing

`openCabinet(cabinet, height, seed, wood)` builds an open plank cabinet facing -X with a .81 clear width:
bowed end boards, a planked back, a top board and floor grime. It returns:

- `shelf(y, seed)`: one sagged board with its liner, nosing, cleats, nails and shade.
- `settle()`: call after the last shelf. It lowers whatever was added to each shelf onto the sagged top,
  so callers can place goods at the flat height `y + .0195`.

The newsprint liner is `textures/shelf-newsprint.webp`.
