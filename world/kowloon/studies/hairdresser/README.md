# Hairdresser layout study

[Greg Girard, Hairdresser, Kowloon Walled City, 1989](https://timigi.com/Stuff/Archive/kowloon/IMAGES/Walled_City037b.jpg), reproduced in [this archive](https://timigi.com/Stuff/Archive/kowloon/kowloon.html). Reference only. The photograph shows a long mirror, red seating, open shelves, a hood dryer, bottles and space for the hairdresser behind a customer. It does not establish the address, dimensions or outside entrance.

The customer wears rollers. The tray on the counter and striped towel over a chair adapt the tools and textiles in the photo. The photo does not establish the wider clientele.

The warm painted walls and lighter tile base follow the photograph. Tile size, floor finish and wear are inferred.

The game places this movable study beside the stair. Use ?salon=off to omit the shop. The open entrance and name are illustrative.

Layout in metres. The assumed clear room is 3.56 wide by 2.155 deep. The opening has about 1.055 clear between posts. Behind the chairs the collision clearance is 1.235 - 0.37 - 0.09 = 0.775. The route check uses 0.42 and 0.60 m diameter proxies. It checks access, not ergonomic suitability. Update layout.ts when measured evidence is available.

The two rows of hairstyle cards are fictional portraits from a local image model, standing in for the small portraits above the mirror. The hood has a tinted visor. Steam operation is unconfirmed.

Curved metal arm supports and rolled red arm pads follow the photo. The adjustable headrest, chair profiles, stock, tile sizes and hood mechanism are inferred. The photo does not establish whether the hood used steam.

The second pass on study-9 adds a blue mosaic floor, striped towels on hangers, a curler tray on a stand, a crowded counter, a two-pane mirror, red vinyl with chrome tube arms and a window air conditioner over the doorway. Sizes and positions are estimates from that one photo. The north block salon has its own room (../../shops/barber) and reuses the chairs, counter and mirror from here.

Cushion sections use metres from the pedestal centre at floor level. Run `blender -b --factory-startup -P cushions.py` here and commit cushions.glb. Preview at /?start=salon.

The build checks the surface lightmap automatically. Rebuild the separate desktop reflection probe from the repo root with `node tools-project/bake-salon.mjs path/to/blender`. Cycles uses averaged surface colours and a fixed tube. Compare /?start=salon with /?start=salon&bake=off. The mirror stays live.

The folding grille and clear rain curtain are inferred. The gate defaults open. Preview /?start=barber&gate=closed to block entry. Dry weather rolls up the sheet.

Desktop CC0 materials from Poly Haven: [wood](https://polyhaven.com/a/wood_table_001) and [leather relief](https://polyhaven.com/a/brown_leather) used as a vinyl approximation. Rotating pole placement is fictional.

The 1989 photo shows open storage and striped towels. The side cupboard, drawers and brush rail are inferred. Preview /?start=storage. Dimensions are in metres in layout.ts.

In the salon in Mei's building the street door stands open and the storage door is shut (shops/barber/salon-doors.ts),
with white tile and the name beside the doorway, a tube over it and the window unit above. The tile, name and leaves
follow City of Darkness p. 180 and study-9 loosely; their places and sizes are inferred. There the broom stands in the
far corner and the towel rail is fixed to the wall between the washroom way and the storage door.

The game has two working chairs and two waiting chairs against the front wall. Preview /?start=sweep.
