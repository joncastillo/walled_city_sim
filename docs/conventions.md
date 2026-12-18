# Code and writing

- Write all authored files, comments, docs and commit messages in ASCII. No emoji, emoticons, em dashes or smart punctuation. Use Unicode escapes for Chinese game text.
- Keep each hand-written file at or below 1,000 lines. Aim for 50-200 lines per JS or TS module. Split by responsibility. Never compress code to fit. Exempt generated files such as lockfiles and external dependencies.
- Keep docs short, clear and easy to scan. Comment only when necessary to explain a decision in plain language.

## Components and geometry

- Keep each component's public API small. Document its units and how to preview it.
- Use metres. Give each surface one owner and derive adjoining edges from the same plan coordinates. End paving and reflections at the same seam. Never stack faces to hide gaps.

## Check geometry changes

Run `npm run check:seams` with Chrome installed. The check samples exposed faces of axis-aligned boxes with at least one side of 0.5 m or more. It includes thin slab edges but can miss small overlaps.

Inspect curves, rotated props and decals in motion. Walk through entrances and check that residents have room to work.
