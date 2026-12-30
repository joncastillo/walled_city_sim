# Realism TODO

## 1. Set measurable targets

- [ ] Agree on the proposed targets below. They are goals on a 0-100 scale.
- [ ] Establish a baseline for each category using repeatable tests. Record
  the route, camera, device and render tier. Leave untested categories unscored.
- [ ] Compare like experiences. Test whether a visitor can stop between
  viewpoints, step around a prop and enter a doorway. Record Ancient Egypt
  and AlUla separately.

| Category | Proposed target |
| --- | ---: |
| Photorealism | 98 |
| Textures and materials | 98 |
| Lighting | 98 |
| Architecture | 98 |
| Historical accuracy | 99 |
| Character appearance | 98 |
| Motion | 98 |
| Object interaction | 98 |
| Living population | 98 |
| Exploration | 99 |

## 2. Develop six core systems

Follow the [project goals](plan.md#project-goals). Check each change up close,
in motion and in the assembled scene. Cite period evidence for visible details.
Keep uncertain dimensions and layouts provisional. Check the
[shared code guide](../../docs/shared-code.md) before adding a new component.

- [ ] Materials - compare photogrammetry and displacement against period
  references. Check surface depth, roughness, small flaws and wear from use.
- [ ] Lighting - test indirect light, contact shadows, fluorescent lights,
  humidity and reflections in a separate lighting pass.
- [ ] Human appearance - check anatomy, skin, hair, clothing, facial
  expressions and eye movement at conversation distance.
- [ ] Motion - combine captured movement with inverse kinematics. Verify
  balance, weight transfer, foot placement and hand contact from two angles.
- [ ] Resident decisions - use roles, personalities, relationships, memories
  and schedules to choose actions. Test how residents handle interruptions.
- [ ] World simulation - preserve object states across visits. Test how
  weather, commerce, sanitation and electricity affect daily routines.

## 3. Give every character a life

- [ ] Generate a persistent profile for each resident with a role, goals,
  skills, relationships, routine and individual movement traits.
- [ ] Store gender and sexuality as profile details. Use explicit physical
  traits and preferences to guide motion. Default disability to none for now.
- [ ] Test a proposed barber routine against period evidence before treating
  it as historical fact. Start with the [existing salon sequence](../world/kowloon/shops/barber/salon-day.ts).
  - [ ] Arrive at 7:30 AM, unlock the shop, raise the shutter and turn on the lights.
  - [ ] Clean the tools, read while waiting and recognize a returning customer.
  - [ ] Adjust the chair to the customer, pick up the scissors and cut hair.
  - [ ] Collect payment, sweep the floor and visit a food stall for lunch.
- [ ] Move the scissors before the barber reaches for them. Verify that the
  barber finds them or pauses to search, then resumes the task when possible.

## 4. Make every object functional

- [ ] Define reusable actions, contact points, physical limits and state
  changes on each object. Let different residents use the same definitions.
- [ ] Chair - sit, move, rotate and support weight.
- [ ] Cup - grip, fill, drink, spill and break.
- [ ] Door - open, close, lock and knock. Check that a locked door blocks entry.
- [ ] Fan - switch on, oscillate and move nearby fabric.
- [ ] Newspaper - pick up, unfold, read and discard.
- [ ] Scissors - grip, open, close and cut.
- [ ] Noodle bowl - fill, carry, eat from and wash.
- [ ] Repeat each interaction with two residents of different heights.
  Check for sliding, clipping and objects moving before contact. Leave and
  return to verify that the resulting state persists.

## 5. Upgrade automated improvement workflows

### Compact shop route

- [x] Map [shop evidence](research/shop-map.html) separately from the playable route.
- [ ] Check the [address leads](research/shop-addresses.md) against 1987-1990 directories
  before reassigning doors or upstairs rooms.

- [x] Check the existing ground plan from the current south junction past bicycle
  repair to South Street. The sampled route reaches the street at about 17 m,
  the pork shop frontage at 21 m and the clinic frontage at 24 m. These are
  approximate game paths, not surveyed distances. See the [passage plan](../world/kowloon/ground/south/walk/plan.ts).
- [x] Anchor the [Tai Chang route](research/shop-map.html) to the public tap
  near No. 8 and the documented southern exit onto Lung Chun Road.
- [ ] Match the tap and exit photos to the walls and door openings before
  placing geometry. The current south junction tap is
  [fictional](../world/kowloon/ground/kwong-ming/README.md).
- [ ] Period Comparisons - find dated shop fittings, shutter tracks and wall finishes.
- [ ] Visual studies - capture the junction, passage turn and street from walking height.
  Make a private H3 guide per view with the existing walls, bend and doors fixed.
  Study a version without the taps. Keep inferred shops and fittings labeled.
- [ ] Reuse the walls, workshop, gate, supports and service runs. If relocating
  the taps, separate the water hardware, hoses and cans. Check drainage,
  running water, resident actions, collision, signs and narration together.
- [ ] Walk both directions in the rendered game, check the clinic basin and compare
  the three views. Extend only the missing connections.

### Secondary reference pilot

- [x] Limit new comparisons to 1987-1992. Keep earlier baselines intact.
- [x] Add a [research queue](../../agentic_workflows/subtasks/photo-research.md)
  for missing evidence and check file hashes before import.
- [x] Register [four in-period originals](research/hong-kong-period.md) and
  nine linked crops. Confirm keyword search and save 13 captions.
- [x] Verify image and text indexing for all 13 assets and check a sign crop against its source.
- [x] Split site research and period comparisons into separate request queues.
- [ ] Prioritize barber interiors, tools, plumbing and electrical fittings
  in the next search. Track originals separately from their crops.
- [x] Test weighted cutout scores, saved inputs, rejected attempts and old baselines in isolation.
- [ ] Choose a new sign or window AC cutout with a matching component. Check the
  primary evidence and save a walking view, close-up and control angle.
- [ ] Prepare a labeled H3 or Krea material guide for one missing detail. Reject
  altered geometry. Register the selected guide and save the settings.
- [ ] Run one live independent review. Check the saved weights, raw grades,
  resulting score and next claim. Confirm the improvement holds in motion.
- [ ] Compare the result with a blind human review before expanding the pilot.
- [ ] Add structured reference inputs to single-score contributor and rented
  worker jobs before enabling weighted reviews there. Test restart and streak limits.
- [ ] Confirm contributor and rented workers have the matching version after release.

### Workflow checks

Review each [scene workflow](scene-workflow.md) separately.

- [ ] Geometry - verify dimensions, silhouette and construction.
- [ ] Materials - verify roughness, bumps, displacement and weathering.
- [ ] Lighting - check shadows, bounce and reflections separately. Exclude
  lighting and exposure from original lane scores and pass decisions.
- [ ] Character - check anatomy, skin, clothes and expressions.
- [ ] Motion - check timing, balance, weight and natural variation.
- [ ] Interaction - check grip, contact, clipping and object response.
- [ ] Behaviour - check whether each decision fits the resident and situation.
- [ ] Historical accuracy - compare visible details with cited photos and records.
- [ ] Scene - review a continuous walk at eye level for overall believability.
- [ ] Verify that every score uses 0-100 and is saved in the scene database
  with its attempt and evidence, including rejected and tied results.
- [ ] Retain the best result. Test the default stop after three consecutive
  attempts without improvement and contributor settings through ten.
  Verify that a new best resets the count and a tie does not.
- [ ] Periodically run blind human reviews with matched renders and historical
  photographs. Record which details gave the render away and retest those details.
