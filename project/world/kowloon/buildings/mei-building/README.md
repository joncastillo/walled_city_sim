# Mei's building

Lot 3A-4A has a street salon, a switchback stair, ten occupied floors
and a roof. Use `index.ts` for the building and `site.ts` for the map.

Each home or business has its own definition under `rooms/`.
[The ground map](../../ground/sites.ts) mounts the building and supplies
the salon, furniture and meter bank. Add `&plain` for a shell study.

| File | Holds |
|---|---|
| `plan.ts` | Sizes and positions, including the toilets and drain stack |
| `build.ts` | What is drawn |
| `switching.ts` | Which lamps are on and how bright: rooms follow Mei, the dimmer stair stays lit |
| `lights.ts`, `fittings.ts` | Where each floor's lamps are, shared with the light bake, and the fittings drawn at them |
| `walk.ts` | Where Mei can stand, heights and place names |
| `aerials.ts` | Roof aerials and washing lines |
| `roof-washing.ts` | The washing lines, what hangs on them and their posts |
| `roof-fittings.ts` | Roof deck, stair head door and tank, parapet wear and household things |
| `roof-garden.ts` | The potted garden along the west parapet, after photo blue2 |
| `tenth-*.ts`, `flat-shell.ts`, `flat-kit.ts` | The two 10/F flats: finished walls, floor, slab, lamps and household things |
| `neighbour-west-wall.ts` | The finished west wall of the 4/F neighbour's flat |
| `wall-pictures/` | The painted walls, floor and ceiling of 1/F, worked out in workers |
| `rooms/` | One folder per room module: size, door and windows |
| `layout.ts` | Where the rooms stand, what each one is used for, and the attics |

Check it on its own with `npm run check:building`. It takes a few seconds and needs no browser.
