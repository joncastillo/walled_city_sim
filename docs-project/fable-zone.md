# Fable-only zone

An experiment asked for by the owner on 2026-12-24: one stretch of the game is made by one model alone, so that models
can be compared. This stretch is made only by **Anthropic Claude Fable**.

## Where

The 28 m of Tung Tau Tsuen Road east of the original walk, from x 17.26 to x 45.16 on the road's own axes, up to the
junction with Tung Tsing Road. Code: `world/kowloon/ground/tung-tau-tsuen/fable-zone/`. Walk there from
`?start=road` by going east past the construction sign.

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
- A temporary construction sign and a chalk line across the street mark where the zone starts
  (`../fable-start.ts`, outside this folder). Those words are the project's own, not a period record.

## How it is made

Up to ten cheap rented machines (each at or under 0.080 USD an hour, label `walledcity-fable`) each run Claude Code
with the Fable model on a few objects. Blender work is done on those machines; heavy image and model generation is
done on the owner's PC. Tools, kept private in `.local/fable-fleet/`: `rent_fable.py` (rent), `fleet.py` (setup,
start, status, collect). Work is copied back to `D:/dev/vast-backup/fable` regularly and merged here after the usual
checks. A worker looks at its object alone with `?preview=fable&object=<name>&view=front` and
`node tools-project/fable-shot.mjs <name>`.

## Sources

The junction is known from two 1980s street photographs in the scene database (P03 and P06, private), described in
words in the briefs; from Greg Girard's 1987 facade (`public/references/study-5.jpg`); and from the resident plan
(`public/references/study-3.png`). Which business stood in which lot is not recorded: every shop name and trade in the
briefs is invented unless the brief says it is copied.
