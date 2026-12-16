# Kowloon Walled City simulation

Start with a documented route. Choose the date and place together based on the strongest surviving evidence. 1989 is a candidate, not a confirmed date for every scene.

## Before building the first alley

1. Find a route on a historical plan and match it to dated photographs or footage. Confirm access to the underlying material. A catalogue description alone cannot establish dimensions.
2. Record the plan's scale, orientation, date and alignment landmarks. Locate entrances, turns, stairs and openings before adding props. Work in metres and record ranges when measurements are uncertain.
3. Save a short source table in the location's README. For each feature include the source, creator, capture date, page or timecode, observed detail, uncertainty and reuse terms. Separate later evidence from conditions confirmed for the target date. Exclude AI-generated imagery.
4. Label features as documented, reconstructed from multiple observations, inferred or fictional. Leave unknown connections unresolved. Keep speculative geometry replaceable and gameplay changes separate.
5. Compare the first plain geometry with the source viewpoints. Check sightlines, proportions, route continuity and headroom before detailing surfaces. Record discrepancies and repeat the comparison after layout changes.

## Character generation and animation

1. **During research**, catalogue period clothing, hairstyles, footwear, tools and everyday activities from dated photographs and footage. Cite each observation. Use fictional individuals by default and distinguish design choices from historical evidence.
2. **With the first alley layout**, preview a simple articulated figure at several heights. Check eye level, stair clearance and whether two people can pass while carrying goods. Investigate mismatches against the sources before changing the architecture.
3. **Before population simulation**, build one complete resident in isolation. Fit clothing to a rigged body, then preview walking, turning and carrying a delivery crate. Check feet against steps and hands against the crate in the researched route.
4. **Expand from one resident** using a seeded generator that selects compatible body, hair, clothing and accessory variants. Save the seed and explicit choices for recurring characters. Allow artists to override each choice. Give children age-appropriate proportions and movement for rooftop scenes.
5. **Add behaviour separately** so changing a model preserves the resident's identity, schedule, relationships and memories.

## Where changes belong

- `world/<district>/<street>/<place>/` owns the evidence, layout, placement and comparison viewpoints.
- `components/<category>/<name>/` owns a reusable object and its isolated preview. Sample dimensions in a preview are not historical measurements.
- `components/characters/<name>/` holds reusable character parts or the generator. `characters/residents/<id>/` holds one resident's profile, appearance choices and references.
- `game/stories/<story>/` owns fictional events and alterations. The researched route must remain explorable without them.

See [contribution guidelines](AGENTS.md) for the iteration workflow.
