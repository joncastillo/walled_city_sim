# Evidence for individual objects

## Map 8 review, 2 January 2027

The published scene catalog contains 122,618 generated links across
48,715 IDs. An ID may refer to a model, a scene group or a study.
Counting all of them as separate objects would overstate the coverage.

| What is counted | Records | Reading of at least one detail | Both place and appearance |
| --- | ---: | ---: | ---: |
| Mapped objects | 41,176 | 1,210 | 40 |
| Detailed scene records | 6,091 | 0 | 0 |
| Map aliases and groups | 1,193 | 1,073 | 13 |
| Standalone studies | 255 | 214 | 0 |

A direct reading might cover only a height, a colour, or a visible
part of a facade. Even two readings do not prove an entire building.
Of the map objects, 38,876 have comparisons without a direct reading
and 1,090 have rules alone. The 40 are 23 individual trees and 17
frontage fittings. The panorama supplies horizontal positions. Depths,
fastenings and clearances are inferred. The 18 pieces used to render
one hedge remain comparisons.

For the detailed scenes, 995 records have comparison pictures, 699
have design notes alone and 3,784 are explained only by the two fictional
buildings. Another 613 still lack usable evidence. These totals include
scene groups and old modules. They are not an order for new models.

## Next checks

| Area | Without a usable source | What to review |
| --- | ---: | --- |
| Kwong Ming Street | 307 | Check remaining wall finishes, gate, exposed pipes, loose goods and stock individually. |
| North block and its views | 130 | Check the remaining signs, minor fittings and street scenes. Leave paused work paused. |
| South Street | 74 | Check shared shop items against the original close-ups. The bicycle shop is fictional. |
| Tung Tau Tsuen Road | 71 | Use the dated elevation for the overall frontage. Verify each sign separately. |
| Noodle workshop | 11 | Resolve the three unnamed people, trough and finish against the wide shot. |
| Other groups and records | 20 | Separate scene roots, people, skyline groups and individual props. |

## Legacy shop checks

- Before `492d7137c`, workshop/massing.ts called wingOn in
  kwong-ming/wing-on/build.ts. Its plan moved to buildings/kwong-wing.
  The same function builds the fictional shell and emits wing-walls,
  wing-roof and wing-street-door. Match the old street parent, file and
  tag together for 103 records. A different split by storey prevents
  matching the numbered wall groups to individual walls.
- In `7403bc8e6^`, noodle-bench.ts calls kettle before the shop-teapot
  tag. Compare that group to the flour-covered kettle. Do not use the
  tag for other shops. The old and new noodle studies differ.
- See the [barber notes](../../world/kowloon/shops/barber/README.md).
  Two views show the same dryer, tiles and mirror from different angles.
  They support comparisons for a fictional salon. The clinic cuts likewise
  show the washer, window casts, equipment and name board independently
  of the estimated address.
- The second-hand television photo shows sets from the lane. It gives
  no view of the internal electronics, radio stock or hand tools. Keep
  these as design notes. A stock list cannot locate a shrine or wire.

The importer requires the same component and room part for a shared
comparison, or a named export. An exact object link takes precedence.

## Using the evidence

1. Run `python project/tools/city/source_review.py` from the repository
   root. Start with the small private summary in `.local/places/sources.json`.
   Search `sources.html` beside it by ID, subject, module or source.
   It reads the published records, including corrections. No login or
   network is needed to open the resulting file.
2. Inspect the original frame and the adjoining parts. A crop may show
   shape or material. A separate address, survey or sightline must
   establish its place. The [place review](places.md) keeps the map
   pins and disputed addresses separate. Check the date and the
   [reference set](reference-sets.json) before marking a direct reading.
3. For example, the P50 roof crop shows a rectangular cover. It does
   not establish what is underneath. The [provisions notes](../../world/kowloon/ground/kwong-ming/shelf-sources.md)
   describe form comparisons. The [1987 M+ frontage](https://www.mplus.org.hk/en/collection/objects/kowloon-walled-citytung-tau-tsuen-road-facade-20184/)
   can guide the spacing of projecting signs. It does not identify a
   particular in-game trader.
4. Record the location and appearance separately. Leave unresolved
   fields open. Use `python project/tools/city/references.py --gaps` to
   compare the proposed links. This writes a line per unresolved ID to
   `.local/places/source-gaps.jsonl`. Use a script to select just the lot
   and subject under review. Do not paste the full export into a prompt.
5. Follow the [publication procedure](../scene-database.md#where-each-object-comes-from).
   Check both graphics settings with `node project/tools/city/check-objects.mjs`
   when geometry changes. Record the source IDs and remaining assumptions in
   the task. Keep private reports, scans and originals out of the public build.
