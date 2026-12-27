# Name stack

`nameStack({ name, side, first })` builds a steel post with one enamel square for each character of `name`,
reading downwards. `side` is the width of a square and `first` the height of the lowest one, in metres. The foot
is at the origin, the squares hang toward -z and face +x and -x, and the ties reach a wall at z = .34.

The squares use the brush fonts in `public/fonts`, so call `loadSignFont()` before building, and check that the
font holds the characters you need. Used on Tung Tau Tsuen Road for the dentist's name.
