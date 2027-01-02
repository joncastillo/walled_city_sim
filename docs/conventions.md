# Code and writing

This is an experimental project. Use public photos, personal collections
and images supplied for the scene as references. Record where each image
came from and what detail it helps you reconstruct.

- Write all authored files, comments, docs and commit messages in ASCII. No emoji, emoticons, em dashes or smart punctuation.
- Keep each hand-written file at or below 1,000 lines. Aim for 50-200 lines per JS or TS module.
  Split by responsibility and keep the code readable. Generated files such as lockfiles and external dependencies are exempt.
- Keep a line of code at or below 140 characters. Give a long step a name and a line of its own.
- Keep docs short, clear and easy to scan. Comment only when necessary to explain a decision in plain language.
- Write headings that name the work. Avoid stock patterns such as "From X to Y", "Not X, never Y", and "No X, no Y".
- Avoid "Never X" in headings, instructions and prose. Say what to do instead.
  For example, "Keep the original photo with each crop."
- Use concrete words for what changed. Skip stock phrases such as "competitive moat", "delve into", "a rich tapestry",
  "a testament to", "seamless experience", and "game-changing". Keep technical terms when they describe something specific.

## Components and geometry

- Keep each component's public API small. Document its units and how to preview it.
- Use metres. Give each surface one owner and derive adjoining edges from the same plan coordinates.
  End paving and reflections at the same seam. Close gaps by aligning edges. Keep overlapping faces out of the seam.

## Check geometry changes

If the project provides `npm run check:seams`, run it with Chrome installed. The check samples exposed faces of axis-aligned boxes with at least one side of 0.5 m or more. It includes thin slab edges but can miss small overlaps.

Inspect curves, rotated props and decals in motion. Walk through changed
openings and check blocked routes on the lowest supported detail setting.

Commit generated assets with the metadata needed to load them. For baked
lighting, keep each changed lightmap and its metadata in the same commit.

Follow the [project conventions](../project/docs/conventions.md) for local checks.
