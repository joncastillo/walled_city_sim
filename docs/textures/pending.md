# Object and scene ledger

Record every object or scene you create or refine here, in the same commit as the change. Give each distinct object, scene or check a stable ID. Append a row for each stage using the same ID. Do not edit old rows to hide a failure: add a new row. Keep private evidence in `.local/` and name its path.

Columns:

- Date: YYYY-MM-DD.
- ID: use a unique G number or a short task ID. The latest dated row wins, with the last entry breaking ties.
- What: the object or scene, and whether it was created or refined. Name the artifact and action in plain English. Date, ID, What and Status are public. Keep private paths in Files or Evidence only.
- Files: where the change lives.
- Evidence and limits: the view or check, the photo it follows, and what was not checked (hand walk, Low, phone, independent review).
- Status: Queued, Working, Blocked, Defective, Provisional, Self-reviewed, Verified, Done or Superseded. Give a reason for blocks. Reserve Verified for independent review and Done for completed non-visual checks. Record the next stage at handoff. See the [Checklist instructions](../progress/README.md#update-the-progress-page).

Follow [common instructions](common.md) and the [object checks](objects.md). The earlier queue (rows 1 to 28, O1 to O6, G1 to G24) was cleared on 2026-12-19. Recover it from git history or `.local/archive/pending-2026-12-19.md`.

| Date | ID | What | Files | Evidence and limits | Status |
| --- | --- | --- | --- | --- | --- |
| 2026-12-19 | G25 | Alley B extension walls, wall cable runs and denser cross cables | `world/kowloon/north-block/build.ts` | Lane closed to 1.5 m by stepped concrete and hollow block extension slabs with floor edges, pipes and barred slits, plus 130 cross cables and 80 wall runs. Refs: study-0, study-4, moma96, blue5. Alley, alley2 and mouth views, High, no errors. Flat vertex colour, no painted texture yet; not walked by hand | Provisional |
| 2026-12-19 | G26 | Cycle shop sliding gate and hung tubes over both road shops (slice S2) | `world/kowloon/north-block/build.ts` | Reuses the pleated fold gate (O2) pushed 60 percent open with the cut diamond band, and the hung tube (O3) over the cycle and barber doors. Refs: study-4, study-14, city2. Cycle and barber views, High, no errors | Provisional |
| 2026-12-19 | G27 | Patchwork extensions on the road faces and roof sheds (slice S3) | `world/kowloon/north-block/build.ts` | 2 to 4 concrete or hollow block boxes per road face from the fifth floor up, with barred window, rebar stubs and drip stain; two tin and block sheds per roof. Refs: blue2, study-13, panorama. Road and top views, High, no errors. Flat vertex colour | Provisional |
| 2026-12-19 | G28 | Caged balconies with laundry on road faces, wider height range (slice S4) | `world/kowloon/north-block/build.ts` | Roughly 30 percent of upper windows on road faces get a barred cage with three coloured laundry sheets; lot heights 8 to 14 storeys. Refs: blue1, study-12. Road view only, no balcony in frame, so not inspected up close | Provisional |
| 2026-12-19 | G29 | Rubber boots and bare-chested butcher (work clothes options) | `components/characters/people/work-clothes.ts` | Boots are a black shader band on the lower leg of the roast kitchen butcher and helper, not a modelled shape. Bare chest on the butcher. Cycle mechanic shirt and Mum blouse recoloured. Roast kitchen not captured, mechanic seen once in the cycle shop | Provisional |
| 2026-12-19 | G30 | Mei brow strokes softened (slice S7) | `components/characters/people/portrait.ts` | Added brow stroke overlay for Mei cut from alpha .58 to .22 with less scatter, so the painted brows no longer look doubled. Colour painting, eye and lip shapes unchanged, no Krea. High front neutral and smile only, Mid and Low not captured. Blind A/B packet not built (needs reference, target, nine frames and a motion clip) | Provisional |
| 2026-12-19 | G31 | Controls panel: Original version and New version links (refined scene UI) | `index.html` | Relative hrefs ?area=lane and ? (see apps/main.ts), so they work on 127.0.0.1 too. Both show in both versions. Build only; not clicked in a browser | Provisional |
| 2026-12-19 | G32 | Lane width 1.8 m and wall stair 0.7 m wide (refined scene, fixes G25 and G24) | `world/kowloon/north-block/plan.ts`, `elevation.ts` | Stair view, High, about 1.1 m clear beside the stair. Wider than the 1 to 1.5 m in study-0, study-4, moma96, blue5. Not walked by hand | Provisional |
| 2026-12-19 | G33 | Extension and lane lining walls use scanned and painted concrete (refined G25, G27) | `world/kowloon/north-block/build.ts`, `preview.ts` | Four merged materials (bare cement, worn cement, cracked render) at real scale. Alley, road, roadup views, High. From below, extensions read as dark slabs. Stair, pipes, floor still flat. Not checked on Low or by hand; no independent review | Provisional |
| 2026-12-19 | G34 | Wall stair treads and landing use worn cement (refined G24) | `world/kowloon/north-block/build.ts` | Stair view, High: speckled concrete treads. Pipes, handrail and lane floor still flat. Not checked on Low or by hand | Provisional |
| 2026-12-19 | G35 | Awnings removed from over the wall stair and gallery (refined G24) | `world/kowloon/north-block/awnings.ts`, `build.ts` | Scripted headroom test: 4 of 9 awnings had 0.38 to 1.23 m over the route; after the fix none is over it. No capture of the fix; not walked by hand; no independent review. The route itself remains unsupported by a source (docs/map-block.md) | Provisional |
| 2026-12-19 | G36 | Wall stair, gallery and their doors switched off; lane back to 1.5 m (refined scene, supersedes G24, G32, G34, G35) | `world/kowloon/north-block/elevation.ts`, `build.ts`, `awnings.ts`, `plan.ts` | No reference places the stair in alley B (docs/map-block.md). Route test: ground and cross lane open both ways, 0 blocked. Alley and cross views, High. Independent review of the earlier build: 19 of 22 for the candidate; this build not re-reviewed. Not hand-walked | Provisional |
| 2026-12-19 | G37 | Cross lane lamps (4, 2 on Low) (refined scene lighting) | `world/kowloon/north-block/preview.ts` | Same camera as the reviewed packet: cross lane view High and Low, wall and rubbish now readable. Adds point lights (4 High/Mid, 2 Low): phone cost not measured. Self-reviewed only | Provisional |
| 2026-12-19 | G38 | Mould and damp decals on the lane lining (refined G33) | `world/kowloon/north-block/build.ts` | Restores the green mould the lining had hidden; alley view High matches A for mould and keeps the scanned walls. Self-reviewed only; fewer decals on Low | Provisional |
| 2026-12-19 | G32 | Earlier lane widening | - | Replaced by G36 | Superseded |
| 2026-12-19 | G34 | Stair tread finish | - | Disabled in G36 | Superseded |
| 2026-12-19 | G35 | Stair awning filter | - | Disabled in G36 | Superseded |
| 2026-12-19 | MAP | North block preview against the resident plan | tools/map-trace/judge.py | Plan check only. Does not verify scale, headroom or appearance. | Done |
| 2026-12-19 | WALK | Alley B and cross lane route test | docs/map-block.md | G36 scripted test, both directions. Manual check still open. | Done |
| 2026-12-19 | Q1 | Alley B manual walkthrough on Mid and a physical phone | - | Follow up G36 | Queued |
| 2026-12-19 | Q2 | Caged balcony close-up and skyline comparison | - | Follow up G28 | Queued |
| 2026-12-19 | Q3 | Mei's face comparison in motion | - | Follow up G30 | Queued |
| 2026-12-19 | Q4 | Alley door frames and hardware | - | Overhaul S2 | Queued |
| 2026-12-19 | G39 | Extension and lane lining walls get a faint lift of their own colour so undersides are not black (refined G33) | `world/kowloon/north-block/build.ts` | Road face looking up, High: the large slab went from near-black to a concrete slab with its window; alley view still dark and not washed out. Self-reviewed only; Mid, Low and phone not checked | Provisional |
