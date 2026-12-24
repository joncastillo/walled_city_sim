# Bulk goods

`riceBarrel(name, price, radius, height)` and `beerCrate(color, name, filled)`, stackable every .25 m. Safe to batch. Names are invented.

The barrel picks its grain from the name: a name with the sticky rice character gets short chalky grains and a
measuring tin, any other gets long grain and a scoop. `grain-heap.ts` builds the heap. The price slips for silk-bud
and sticky rice are picture files (`textures/rice-strip-*.webp`); other names are lettered on a canvas.
