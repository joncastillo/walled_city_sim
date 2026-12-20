# Mei's building

A bare building on lot 3A-4A of the resident map: a switchback stair from the street to the roof, empty floors, and an open shop on the street half of the ground floor, the back half sealed off.

The rest of the game imports `building` from `index.ts` and nothing else.

The building shows plain: stair, floors, windows, toilets and roof. Add `&rooms` to the address to fit the rooms.

| File | Holds |
|---|---|
| `plan.ts` | Sizes and positions, including the toilets and drain stack |
| `build.ts` | What is drawn |
| `walk.ts` | Where Mei can stand, heights and place names |
| `aerials.ts` | Roof aerials and washing lines |
| `rooms/` | One folder per room module: size, door and windows |
| `layout.ts` | Where the rooms stand, what each one is used for, and the attics |

Check it on its own with `npm run check:building`. It takes a few seconds and needs no browser.
