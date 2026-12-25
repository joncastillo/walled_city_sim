# Fable-only zone

An experiment asked for by the owner on 2026-12-24: one stretch of the game is made by one model alone, so that models
can be compared. This stretch is made only by **Anthropic Claude Fable**.

## Where

The 28 m of Tung Tau Tsuen Road east of the original walk, from x 17.26 to x 45.16 on the road's own axes, up to the
junction with Tung Tsing Road. Code: `world/kowloon/ground/tung-tau-tsuen/fable-zone/`. Walk there from
`?start=road` by going east past the chalk line.

## Rules

- **Closed to every other model.** No Sonnet, Astra or other worker edits `fable-zone/` or scores, refines or reviews
  its objects. Rented machines run by other sessions must not be given its objects. Its review entries are in the
  group "Fable zone" and are posted as Processing or Done, never Pending, so the shared feeder does not hand them out.
- Fable does not use other models' help here either: no subagents on other models, no checker on another model. Scores
  on the review page for this zone are Fable's own and say so.
- One file per object in `fable-zone/objects/`. `plan.ts` holds the briefs and positions and `index.ts` places the
  objects. Workers change only their own object files.
- The ordinary project rules still hold: the [project goals](plan.md#project-goals), sources for what is copied,
  invention labelled as invention, no research photos on rented machines, no Krea, never edit Kwong Wing.
- A dashed chalk line across the street, and the chalked words "Beyond here are purely Claude Fable" on the pavement
  before it, mark where the zone starts (`../fable-start.ts`, outside this folder; owner, 2026-12-25). The works sign
  that stood there is gone. Those words are the project's own, not a period record.
- The other two compared places carry a sprayed mark by their street door: the Anthropic mark with "Sonnet" on Mei's
  building and the OpenAI knot with "Astra" on Kwong Wing (`world/kowloon/ground/kwong-ming/credit-signs.ts`).
- Shared pieces (people, furniture, props) that workers improve for other places also show in Kwong Wing; the owner
  keeps those improvements (2026-12-25). Only Kwong Wing's own folder stays closed.

## How it is made

Up to six cheap rented machines (owner, 2026-12-25; it was fifteen) (each at or under 0.070 USD an hour, label `walledcity-fable`) each run Claude Code
with the Fable model on a few objects. Blender work is done on those machines; heavy image and model generation is
done on the owner's PC. The steps and tools are in
[Splitting work across rented agents](scene-workflow.md#splitting-work-across-rented-agents). Work is copied back to
`D:/dev/vast-backup/fable` every 10 minutes and merged here after the usual checks. Each machine speaks in the game's
speech bubbles under its own name, such as "Vast Fable France".

## State, 2026-12-24

- Round one (21 objects, merged): the nine lots, hung boards, kerb railings, signals, island, road markings, street
  lamp, white van, canvas lorry, four pedestrians, double-decker bus, red taxi, newspaper stand. The makers' own scores
  run from 66 to 78 out of 100. The most common fault they name: no cast shadows of their own in the single-object
  preview, and painted rather than modelled relief.
- Round two (12 objects, in work): hawker stall, shop people for lots 1 to 8, minibus, estate railing, bus stop and
  queue, post box and telephone, roofs, overhead cables, pavement dirt, parked bikes, a porter with a handcart.
- Heights: the workers read "storeys" in two ways (with or without the ground floor), so some lots are one storey
  lower than their placeholder. Left as built: the real heights of this row are not recorded.
- Not done: narration lines for zone objects, scene database records, a phone-weight version (phones build the zone in
  full today), frame-time measurement with the zone in view. A worker looks at its object alone with `?preview=fable&object=<name>&view=front` and
`node tools-project/fable-shot.mjs <name>`.

## Sources

The junction is known from two 1980s street photographs in the scene database (P03 and P06, private), described in
words in the briefs; from Greg Girard's 1987 facade (`public/references/study-5.jpg`); and from the resident plan
(`public/references/study-3.png`). Which business stood in which lot is not recorded: every shop name and trade in the
briefs is invented unless the brief says it is copied.
