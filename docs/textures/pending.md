# Pending visual work

A full [object pass](objects.md) checks shape, materials and placement. Keep surface-only results labelled as such until the assembled object passes.

Add each new object here in its creation commit. Follow [common instructions](common.md). IDs stay stable. The coordinator records claims in the last column. Source paths are leads to verify. Legacy scores need independent review.

| ID | Object | Guide | Component or source | Placement or next action | Owner and attempt |
| --- | --- | --- | --- | --- | --- |
| 3 | Bare cement top storeys | objects | `world/kowloon/south/frontage/block.ts` | East skyline upper bays. Vary repeated runoff and localize repairs. Verify the correct building. | Open |
| 1 | Asphalt road | objects | `materials/street/asphalt` | Recheck the installed finish against independent evidence. | Open |
| 2 | Paving slabs | objects | `materials/street/paving` | Recheck the installed finish against independent evidence. | Open |
| 8 | Stair plaster | objects | `materials/painted/painted-stairplaster` | Recheck the installed finish against independent evidence. | Open |
| 9 | Lane floor | objects | `materials/painted/painted-lanefloor` | Recheck the installed finish against independent evidence. | Open |
| 10 | Hollow block walls | objects | `materials/painted/painted-hollowblock` | Recheck the installed finish against independent evidence. | Open |
| 4 | Scrap patchwork | objects | `materials/painted/painted-patchwork-*` | painted from photo crop; not scored yet | Open |
| 5 | Tenement facades (walled city blocks) | objects | `world/kowloon/south/frontage/block.ts` | remove pastel pink and teal; grey and rust with caged balconies | Done: block.ts already tints bays grey and brown through wallFinish exterior (now with P1 roughness and micro relief); cages and shared iron use I1. Distant billboards in distance.ts are flat images and stay as they are | Done (not scan based) |
| 6 | Exterior concrete wall (cracked) | objects | `materials/wall-finish.ts exterior` | replace scan with painted version | Kept the CC0 cracked_concrete_wall scan (known scale and provenance, which the brief prefers over a painted copy); it already has normal and roughness maps from the scan | Done (scan kept) |
| 7 | Plaster and oil paint halls | objects | `materials/painted/painted-oldhall-* painted-plaster-*` | heavy wear inside the walled city | Open |
| 11 | Red tile and teal tile | objects | `materials/painted/painted-redtile-* painted-teal-*` | Locate instance and confirm scale. | Open |
| 12 | Iron and gates | objects | `materials/painted/painted-iron-* painted-gate-*` | rust and peeling paint | Open |
| 13 | Roof surface | objects | `materials/painted/painted-roof-*` | tin and tar felt | Open |
| 14 | Pork flesh and pig skin | objects | `materials/painted/painted-porkflesh-* painted-pigskin-*` | match the carcass photograph | Open |
| 15 | Sacking carton film wrap paper sack | objects | `materials/painted/painted-sacking-* carton filmwrap papersack` | Locate instance and confirm scale. | Open |
| 16 | Rubbish and litter | objects | `components/props/rubbish` and `materials/painted/painted-litter-*` | Compare all four passage piles. Vary bag shapes, surface maps and debris layouts. | Open |
| 17 | Flour floor and grimy cream | objects | `materials/painted/painted-flourfloor-* grimycream` | Locate instance and confirm scale. | Open |
| 18 | Taxi and private cars | objects | `materials/liveries` | outside walls so newer; 5 views each | Open |
| 19 | Double decker bus | objects | `components/vehicles/double-decker` | [Vehicle pass](../create-objects.md#vehicles-and-machines). Check recessed doors, window seals, wheels, tread and panel relief close up and in motion. | Open |
| 20 | Face Uncle Keung | faces | `components/characters/people/keeper-skin.webp` | reference quality for other faces | Open |
| 21 | Face customer | faces | `components/characters/people/customer-skin.webp` | grey hair cap; below Keung | Open |
| 22 | Face barber | faces | `components/characters/people/barber-skin.webp` | below Keung | Open |
| 23-mum | Mum face | faces | `components/characters/people/mum-skin.webp` | Home and conversation | Open |
| 23-mei | Mei face | faces | `components/characters/people/mei-skin.webp` | Home and conversation | Open |
| 24-porter | Porter face | faces | `components/characters/people/porter-skin.webp` | Verify placement before acceptance. | Open |
| 24-clerk | Clerk face | faces | `components/characters/people/clerk-skin.webp` | Verify placement before acceptance. | Open |
| 24-elder | Elder face | faces | `components/characters/people/elder-skin.webp` | Verify placement before acceptance. | Open |
| 25 | Eyes | faces | `components/characters/people/eye.webp` | dull and glassy | Open |
| 26 | Cycle shop gates and tools | objects | `components/architecture/flower-gate components/props/cycle-shop` | canvas drawn; paint from photo | Open |
| 27 | Balcony cages and decks | objects | `components/architecture/balcony` | rust and timber | Open |
| 28 | Clothing from photos | objects | `components/characters/people (body textures)` | Use period singlets, shorts, work shirts and rubber boots. | Open |
| 29 | Salon steamer arms and hoods | objects | `world/kowloon/studies/hairdresser/hood.ts` | Check hinge wear and metal response above chairs. | Hood enamel is now physical cream enamel with clearcoat, the gate scan roughness for chips and pitting; checked in game at the salon start on High, no errors. Nickel hinges still use the shared chair metal | Done (enamel; hinges unchanged) |
| 30 | Salon style portraits | objects | `world/kowloon/studies/hairdresser/styling.ts` | Verify period styles, print scale and paper edges. | Checked in the salon start on High: twelve small prints, pinned with slightly uneven edges, scale about 10 cm each. The faces on them belong to the character activity and were not touched | Checked, no change |
| 31 | Salon waiting chairs | objects | `components/household/plastic-chair` | Front wall. Check moulded plastic sheen and contact. | Open |
| 32 | Salon fluorescent tube | objects | `world/kowloon/studies/hairdresser/index.ts` | Verify fixture housing and diffuser before final lighting. | Open |
| W1 | Butcher vests and flip-flops | objects | `components/characters/people/work-clothes.ts` | Check the block and rear table in the pork workshop. | Open |
| W2 | Handwritten water can labels | objects | `world/kowloon/kwong-ming/workshop/standpipe.ts` | Check all three letters by the taps. | Open |
| L1 | Street day and night | lighting | `engine/lighting/look.ts` | After street layout, verify dusk transitions and wet paving. | Open |
| L2 | Salon surface light | lighting | `world/kowloon/studies/hairdresser` | After salon layout and finishes. Check the mirror and entrance. | Open |
| M1 | Plank shelf boards | objects | `components/retail/plank-shelf` | Scan boards, 3 variants, High/Mid/Low checked in game. Phone hardware untested. | Done (batch 1, unpublished) |
| M3 | Plastic chair resin (row 31) | objects | `components/household/plastic-chair` | Shared 0.3 m resin tile tinted per chair. Review page 4-way compare; seen in game at the Mei home start on High, no errors; salon loads on High and Low. Mid not separately framed. | Done (batch 1, unpublished) |
| M2 | Printed round can | objects | `components/retail/goods` (can) | Wrapped label, 6 products x 3 wear variants, tinplate ends. Phone hardware untested. | Done (batch 1, unpublished) |
| M4 | Flour sacks (row 15) | objects | `components/props/flour-bag` | Kraft paper tile with creases and flour dust. Noodles start High/Mid/Low checked, no errors. | Done (batch 1, unpublished) |
| M5 | Jute sack (row 15) | objects | `components/props/sack` | Plain-weave tile at 0.25 m. Same checks. | Done (batch 1, unpublished) |
| M6 | Flour floor (row 17) | objects | `components/props/flour-bag` flourFloor | Concrete scan with flour drifts. Same checks. | Done (batch 1, unpublished) |
| M7 | Counter ice chest (row 11, teal) | objects | `world/kowloon/kwong-ming/workshop/keeper-wall.ts` | Green Metal Rust scan. Checked at keeper start on High/Mid/Low. Flatter than the old painted mottling. Red tile not started. | Done (batch 1, unpublished) |
| M8 | Gates and barred door sheets (row 12) | objects | `materials/shop-metal.ts` | Rusty Metal 02 scan, tinted. Loads without errors but no framed in-game view yet. | Provisional |
| M9 | Mung bean bag | objects | `components/props/pulse-bag` | Baked bean relief, film wrinkle tile. Review page checked, tsc clean. Cabinet starts tried; bag not framed in game, so not counted. | Provisional |
| N1 | Noodle machines: roller, mixer, cutter | objects | `world/kowloon/kwong-ming/workshop/flour.ts` cast, steel | Baked cast iron and brushed steel with flour drifts. Noodles start High/Mid/Low checked, no errors. | Done (batch 2, unpublished) |
| N2 | Noodle workshop bench | objects | `flour.ts` bench | Baked plank grain, seams, cuts and flour. Same checks. | Done (batch 2, unpublished) |
| N3 | Rice barrel heap | objects | `components/retail/bulk` | Baked grain domes at true grain size. Stock start High/Mid/Low checked, no errors. Barrel staves unchanged. | Done (batch 2, unpublished) |
| N4 | Drinks cooler enamel shell | objects | `components/retail/cold-case` | Baked enamel with chips and grime. Fresh start High/Low, no errors; little of the shell is lit in view, so only provisional. | Provisional |
| N5 | Cigarette packs | objects | `components/retail/cigarette-case` | Baked print, shared crinkle normal and roughness. Keeper start High, no errors, packs too small in view to judge. | Provisional |
| P1 | Painted surfaces: roughness maps and micro relief (rows 1-17 painted kinds: bare cement, plaster, stair plaster, old hall, hollow block, lane floor, iron, roof, patchwork, red tile, pork, litter, carton, sacks) | objects | `materials/painted`, `tools/materials/painted_upgrade.py` | Krea colour kept; roughness from rules; wall-finish no longer reads roughness from the colour map. Checked at passage, steps, rooftop, roast starts on High, no errors. Subtle change. | Done (batch 3, unpublished) |
| L3 | Fluorescent tubes dimmed (user request) | lighting | `stair-tubes.ts`, `upper/index.ts`, `upper/stair-core.ts`, `frontage.ts`, `open-shop.ts` | Tube glow and their point lights cut by about half or more; shared stair lamp cut to 0.4. Climb and landing starts checked on High. | Done (unpublished) |
| B1 | Butcher floor (row 11 red tile replaced there) | objects | `world/kowloon/south/walk/char-siu.ts` | Dark wet stained concrete from the CC0 scan, pools and blood estimated, compared with the Girard carcass photographs. Roast and butcher starts High, no errors. More work: walls, hanging meat, lighting. | Done (unpublished, refining) |
| B2 | Bicycles (frame, steel, tyres) | objects | `components/street/bicycle`, `materials/shop-metal.ts` | Rusty Metal 02 scan on frame tubes and steel parts, rubber as standard material. Cycles and mechanic starts High, no errors. Rack plates still read bright. Saddles are now a two-part dark worn leather shape instead of one flat brown box (mechanic start, High, no errors). | Done (refining) | 
| R1 | Bed ticking and quilt weave | objects | `components/household/cloth`, `workshop/upper/bedding.ts`, `flat-fabric.ts` | Cotton weave normal and roughness over the printed canvas colour. Kitchenette start High, no errors, subtle. | Done (unpublished) |
| L4 | Butcher tube lights dimmed | lighting | `char-siu.ts`, `char-siu-back.ts` | Fixture glows .8 and lights 1.3/1.4 so the shop reads darker like the Girard photographs. | Done (unpublished) |
| S1 | Asphalt road and paving slabs (rows 1, 2) | objects | `materials/street.ts`, `tools/materials/painted_upgrade.py street` | Roughness maps from rules (polished paths, oil, damp slabs, joint dust); colour and normal unchanged. Road, roadEdge, outside starts High, subtle, no visible errors. | Done (unpublished) |
| V1 | Taxi, private cars and double decker (rows 18, 19) | objects | `components/vehicles`, `materials/shop-reflection.ts` | Phong replaced by physical paint with clearcoat, metal chrome and glossy glass, lit by a small street reflection map. Livery pictures unchanged. Road and traffic starts High, subtle, no visible errors. Rows say five views each: only two views checked. | Done (unpublished) |
| R2 | Laundry cloth on balconies | objects | `components/architecture/balcony` | Cotton weave on hanging cloth, one shared material per colour. Laundry and drying starts High, no visible change. | Done (unpublished) |
| I1 | Aged iron and steel (shared `aged()` material: gates, cages, rails, frames, tools; rows 26, 27 ironwork) | objects | `materials/oxidation.ts` | Phong replaced by standard material using the painted gate normal and the new rule-based gate roughness map. Cycles, alley, plumbing starts High, no visible errors, slightly darker metal. | Done (unpublished) |
| L5 | Char siu stall baked bounce light | lighting | `world/kowloon/south/walk/bake-scene.ts`, `indirect.ts` | Blender bake of the stall's tubes and bounce into a 1024 light map for its 24 large boxes; the two butchers and the carcasses stay live lit. Roast start on High, no errors; a same-camera bake on/off comparison was not captured, so the effect is judged by eye only | Provisional |
| G1 | Salon grime decals (water runs, soot, smudges, scuffs, floor traffic) | objects | `materials/stains.ts`, `world/kowloon/studies/hairdresser/grime.ts` | Deterministic alpha decals from fixed seeds, tinted per use; placed where grime gathers. Barber and salon starts, High, no errors. Subtle: a yellowed ceiling, damp tones on the side walls and dark floor traffic. Not yet checked on Mid and Low | Provisional |
| G2 | Salon loose clutter (radio, roller tray, comb jar, tea glass, crumpled towel, bucket, looped cable) | objects | `world/kowloon/studies/hairdresser/mess.ts` | Rounded and lumpy loose items kept out of the baked light, so the salon bake is untouched. Salon start, High, no errors | Provisional |
| - | Row outcomes (all scopes) | objects | - | Painted kinds (rows 3, 4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17): roughness maps and micro relief added by P1; colour pictures still Krea, so these rows are improved but not rebuilt from scans. Rows 1, 2: S1. Rows 18, 19: V1. Row 26: bicycles B2 and shared aged iron I1. Row 27: laundry cloth weave and shared aged iron I1; deck surfaces untouched. Row 5 facades: already grey, gained P1 maps. Row 6 exterior concrete: CC0 scan kept. Row 29 steamer: enamel done. Row 30 portraits: checked, faces left to the character activity. Faces 20-25, 28 clothing, W1, W2, L1, L2 and the salon chairs lighting are left to the character activity. | Partly done |
