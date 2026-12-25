# Kowloon Motor Bus double-decker

`doubleDecker()` returns a Leyland Victory Mk2 with an Alexander-style body in Kowloon Motor Bus cream and red.
Metres. The nose points +X, the doors are on -Z and the road is 7 cm below the origin. Call `loadDoubleDecker()`
first, or let the street's painted-picture wait hold it, as the game does.

## Why this bus

Kowloon Motor Bus took 540 Victory Mk2s from 1979 to 1983, all with Alexander bodies, and ran them until 1998. It was
the common double-decker of the company in the years 1985 to 1989.

| | Real bus | Model |
| --- | --- | --- |
| Length | 9.72 m | 10.4 m over the bumpers |
| Width | 2.5 m | 2.44 m, mirrors 2.93 m |
| Height | 4.4 to 4.5 m (sources differ) | 4.55 m over the roof hatches |

Length and width are kept from the earlier model so that parking places and walk blocks stay valid. The wheel
positions are kept too, for the road film in `shops/traffic.ts`.

## Sources

- [Cantonese Wikipedia, Leyland Victory Mk2](https://zh-yue.wikipedia.org/wiki/%E5%88%A9%E8%98%AD%E5%8B%9D%E5%88%A9%E4%BA%8C%E5%9E%8B): size, front door over the front wheel.
- [Wikipedia, Leyland Victory Mark 2](https://en.wikipedia.org/wiki/Leyland_Victory_Mark_2): fleet numbers and years.
- Wikimedia Commons, [KMB CK183 CK2025 30X](https://commons.wikimedia.org/wiki/File:KMB_CK183_CK2025_30X.jpg) (1997, CC BY-SA 3.0): cream body, red roof and skirt, front windows, blind box, grille, lamps.
- Wikimedia Commons, [Victory Mk II 9.7 m](https://commons.wikimedia.org/wiki/File:Leyland_Victory_MK_II_9.7m_(2).jpg) (2023) and [Citybus 36](https://commons.wikimedia.org/wiki/File:CTB_36_(6092771338).jpg) (2004): the Alexander front, side windows and front door of the same body in other fleets.

No photograph is stored here or used in a texture. `public/references/study-5.jpg`, the road photo at hand, shows no bus.

## Inferred

The middle exit door, seat layout, stairs, cab, underbody, rear face, the route (1A), plate, fleet number and the
advertisement are not checked against a photograph of this type.

## Files

- `model/build.py` (Blender) writes `bus.glb` (about 43,000 triangles) and `bus-low.glb` (about 18,000, for Low).
- `model/paint.py` draws `paint/`: livery, wear, shine and relief, and the lettering guides.
- `preview.ts` shows the bus alone. It has no `?preview=` address yet; import it from a scratch page.
- The explorer lays its traffic before models arrive, so `index.ts` fills early copies when the file is in.

`paint/bus-letters.webp` and `paint/bus-advert.webp` are flat guides waiting for painted pictures. Running
`model/paint.py` again writes the guides over the painted files.
