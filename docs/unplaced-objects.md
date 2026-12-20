# Objects waiting for a place in Mei's building

The old building was demolished on 2026-12-21. These objects were made for it and are no longer in the game. Keep them, and put them back as the rooms are rebuilt. The last version that shows them in place is commit `5223ccd`.

Paths starting `upper/` are in `world/kowloon/kwong-ming/workshop/upper/`.

## Roof

| Object | Code |
|---|---|
| Lashed cluster of aerials with its tarpaulin, after the City of Darkness rooftop photograph | `components/electrical/roof-mast/` |
| TV aerials | `upper/aerials.ts` |
| Pigeon loft | `components/architecture/pigeon-loft/` |
| Children playing, the roof deck, parapet and neighbouring block | `upper/roof-play.ts`, `upper/roof-stairs.ts` |

## Homes

| Object | Code |
|---|---|
| Hung bed, mahjong table, umbrella | `components/household/{hung-bed,mahjong,umbrella}/` |
| Caged balcony, balcony door, washing machine, ceiling fan | `upper/{home-cage,home-extras}.ts` |
| Bunks, ladder, loft, sealed door | `upper/{sleeping-bay,loft,attic,sealed-door}.ts` |
| Kitchens, dining things, storage, shelves | `upper/{kitchen,dining,storage,things}.ts` |
| Family furniture, Mei's mother reading | `upper/{family,flat-details,flat-fabric,joined-home,rear-furniture,mum}.ts` |
| Windows and glazing | `upper/{casement,glazing}.ts` |

## Businesses

| Object | Code |
|---|---|
| Sewing, metal and other workrooms, laundry | `upper/{business,rooms,third-floor,fourth-room}.ts` |
| Neon lips sign | `upper/lips.ts` |

## Pipes, fittings and the street front

| Object | Code |
|---|---|
| Pipes in the light wells | `components/plumbing/lightwell-runs/`, `upper/lightwells.ts` |
| Water pipes and cables to the roof | `services.ts` in `kwong-ming/workshop/` |
| Wall advert and red notice on the old front | `advert` and `notice7` in `kwong-ming/workshop/lane-studies.ts` |
| Salon interior | `world/kowloon/studies/hairdresser/`, turned off in `kwong-ming/workshop/salon.ts` |
| Sparking meter | `kwong-ming/workshop/power-cut.ts` |
