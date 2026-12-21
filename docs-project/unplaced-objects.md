# Reuse inventory for Mei's building

The old building was demolished on 2026-12-21. Check these existing assets before rebuilding a room. The list records candidates from the old building; verify each placement in the current scene. The last version that shows them in place is commit `5223ccd`.

Paths starting `upper/` are in `world/kowloon/kwong-ming/workshop/upper/`.

## Roof

The aerials, the lashed mast and the pigeon loft are back on the new roof.

| Object | Code |
|---|---|
| Children playing, the old roof deck and neighbouring block | `upper/roof-play.ts`, `upper/roof-stairs.ts` |

## Homes

Mei's home and the attic use her old things again, through `kwong-ming/old-home.ts`: the two bunks and patchwork bedding, wardrobe, high shelf and bags, table setting, mother reading, television cabinet, kitchen counter, telephone, posters, washing machine, fans, calendar, window blind, caged balcony, umbrella, hung bed and drawer towers.

| Candidate | Code |
|---|---|
| Balcony door | `upper/home-extras.ts` |
| Ladder, loft, sealed door, neighbours' bunks | `upper/{sleeping-bay,loft,attic,sealed-door}.ts` |
| Rear-room furniture, jar shelves and neighbour's things | `upper/{rear-furniture,joined-home}.ts` |
| Sewing machines and other loose things from the drawings | `upper/things.ts` |
| Windows and glazing | `upper/{casement,glazing}.ts` |

## Businesses

| Object | Code |
|---|---|
| Sewing, metal and other workrooms, laundry | `upper/{business,rooms,third-floor,fourth-room}.ts` |
| Neon lips sign | `upper/lips.ts` |

## Pipes, fittings and the street front

| Object | Code |
|---|---|
| Lightwell pipes (reused in Wing On) | `components/plumbing/lightwell-runs/`, `world/kowloon/kwong-ming/wing-on/lightwell.ts` |
| Water pipes and cables to the roof | `services.ts` in `kwong-ming/workshop/` |
| Wall advert and red notice on the old front | `advert` and `notice7` in `kwong-ming/workshop/lane-studies.ts` |
| Salon interior | `world/kowloon/studies/hairdresser/`, turned off in `kwong-ming/workshop/salon.ts` |
| Sparking meter | `kwong-ming/workshop/power-cut.ts` |
