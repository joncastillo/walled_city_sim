# Hong Kong urban taxi

`taxi(bodyColor?, waiting?)` returns a four-door sedan in metres. The origin is at road level under the body centre
and the nose points +X. It is about 4.69 long, 1.69 wide (2.07 over the mirrors) and 1.61 high with the roof sign.
`bodyColor` gives a private car of the same shell, without the sign and meter. `waiting` leaves out the driver and
shows the for-hire flag.

Await `loadTaxi()` before building a scene that copies or merges a taxi, as the traffic does. Without it the car
appears when its model arrives.

Run `npm run dev` and open `/?preview=taxi`. Add `&angle=40&dist=5.4&height=1.5` to hold the view, and
`&car=waiting` or `&car=blue` for the other forms.

## The model and its sources

The car is a Nissan Cedric Y30 sedan, the commercial model used as a taxi.

| Fact | Source |
| --- | --- |
| 4690 x 1690 x 1455 mm, wheelbase 2730, track 1430 and 1400, 14 inch wheels | Nissan Heritage Collection, [Cedric 4-door sedan GL, 1984](https://www.nissan-global.com/EN/HERITAGE_COLLECTION/cedric_4door_sedan_gl.html) |
| Taxi trim: grille and lamps, black bumpers, mouldings, steel wheels, tail garnish, door mirrors | Wikimedia Commons, "Nissan Cedric Y30 taxi in Johor Bahru", front left and rear left (modern photos of an old taxi in Malaysia) |
| Y30 Cedrics worked as Hong Kong taxis from the mid 1980s | [IMCDb, The Big Heat, 1988](https://www.imcdb.org/v730870.html) and [Tiger Cage, 1988](https://www.imcdb.org/v481187.html), fan-made listings, read only as search results; their pictures were not seen |
| Red body, silver roof | Hong Kong Transport Department, [Taxi](https://www.td.gov.hk/en/transport_in_hong_kong/public_transport/taxi/) |

Limits: no period photo of a Hong Kong taxi was available to compare. The plate numbers, fare card figures, driver
and interior colours are invented or estimated. The fare card is not checked against the 1989 fare table.

## Files

- `model.py` builds `taxi.glb` and the lighter `taxi-phone.glb` (Low setting):
  `blender -b --factory-startup --python components/vehicles/taxi/model.py`
- `index.ts` loads them and gives each material name its finish. `wear.ts` paints fade, road film, chips, rust,
  wiper arcs and lens flutes.
- `paint/roof-sign.webp` and `paint/fare-card.webp` are flat guides awaiting painted pictures.
