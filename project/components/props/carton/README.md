# Carton

`carton(width, height, depth, seed, options)` builds a used corrugated carton.
Units are metres. The origin is the middle of the base. The flap seam runs along X.

Options: `tone` 0-2, `mark` 0-3 (printed name), `dirt`, and `open` (flap angle
in radians; 0 keeps the carton taped shut).

`handling.ts` adds despatch slips, crayon lot numbers, tears and a floor tide mark.

Print is painted in code. It is not copied from a period carton, so treat the
wording as inferred. Preview it in the noodle workshop (`?start=noodles`) or on
the delivery handcart.
