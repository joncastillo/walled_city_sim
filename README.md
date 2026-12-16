# Kowloon Walled City simulation

Start with a documented route. Choose the date and place together based on the strongest surviving evidence. 1989 is a candidate, not a confirmed date for every scene.

## Before building the first alley

1. Find a route on a historical plan and match it to dated photographs or footage. Confirm access to the underlying material. A catalogue description alone cannot establish dimensions.
2. Record the plan's scale, orientation, date and alignment landmarks. Locate entrances, turns, stairs and openings before adding props. Work in metres and record ranges when measurements are uncertain.
3. Save a short source table in the location's README. For each feature include the source, creator, capture date, page or timecode, observed detail, uncertainty and reuse terms. Separate later evidence from conditions confirmed for the target date. Exclude AI-generated imagery.
4. Label features as documented, reconstructed from multiple observations, inferred or fictional. Leave unknown connections unresolved. Keep speculative geometry replaceable and gameplay changes separate.
5. Compare the first plain geometry with the source viewpoints. Check sightlines, proportions, route continuity and headroom before detailing surfaces. Record discrepancies and repeat the comparison after layout changes.

## Where changes belong

- `world/<district>/<street>/<place>/` owns the evidence, layout, placement and comparison viewpoints.
- `components/<category>/<name>/` owns a reusable object and its isolated preview. Sample dimensions in a preview are not historical measurements.
- `game/stories/<story>/` owns fictional events and alterations. The researched route must remain explorable without them.

See [contribution guidelines](AGENTS.md) for the iteration workflow.
