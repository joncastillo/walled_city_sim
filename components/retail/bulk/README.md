# Bulk goods

`riceBarrel(name, price, radius, height)` and `beerCrate(color, name, filled)`, stackable every .25 m. Safe to batch. Names are invented.

`riceSack(height, seed)` (`rice-sack.ts`) is an open jute sack of long grain; its cloth and mill stamp are one
wrap picture, `textures/rice-sack-cloth.webp`. Each seed slumps, creases and soils its own way, and the sack
carries its own floor shade. `spiltRice(drifts, clear, seed)` lays loose grain on the floor round one.

The barrel picks its grain from the name: a name with the sticky rice character gets short chalky grains and a
measuring tin, any other gets long grain and a scoop. `grain-heap.ts` builds the heap. The price slips for silk-bud
and sticky rice are picture files (`textures/rice-strip-*.webp`); other names are lettered on a canvas.

`tub.ts` builds the barrel itself: curved staves with V joints, a worn rim and round riveted iron hoops. Grime, rust
runs and tone differences are vertex colours over the shared plank scan.

The crate named Lion King gets the beer label in `textures/prop-beer-label.webp` (a drawn guide until painted). The soft drink crate holds waisted pop bottles with `textures/prop-soda-label.webp`.
Its bottles are clear glass over a separate drink. A `pockets` string (`beerCrate(color, name, true, pockets)`)
marks each of the 24 places full (F), returned empty (E) or bare (-); the location chooses it.
