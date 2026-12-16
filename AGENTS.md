# Working on Kowloon

Work in small iterations. Pick one component or one integration change and state what a human should be able to see or do when it works. Commit each complete increment separately using the inherited Git identity. Keep unrelated changes out of the commit.

## Finding and changing things

- Keep every hand-written text file at or below 1,000 lines. Aim for 50–200 lines per JS or TS module and split by responsibility. Never compress code to fit. Generated files such as lockfiles and third-party dependencies are exempt.

- Put reusable objects in `components/<category>/<name>/` and real locations in `world/<district>/<street>/<place>/`. Keep the placement of a pipe in the alley folder and the pipe itself in its component folder.
- Give each component a small public entry point. Keep its defaults, behaviour and preview together. Split files by responsibility when they grow. Avoid scaffolding unused layers.
- A contributor should be able to preview one component with sample inputs without loading the city. Document its inputs, units and preview command nearby.
- Keep simulation rules independent of rendering. Put story-specific reactions in `game/stories/<story>/`. Exploring the city must work without a story.
- Record historical sources, dates and uncertainty beside each location. Never use AI-generated photos as references. Label inferred and fictional details.

## Iteration budget

- Start with the relevant folder and its public dependencies. Avoid parallel agents and open-ended refinement unless requested.
- Use the smallest meaningful check. Inspect a preview for visual changes or run a focused check for logic. Expand coverage for shared changes or failures. Keep logs short.
- Report the commit, check and remaining uncertainty. Aim to preserve half the weekly allowance. If the meter is available, pause before taking on work that risks crossing that threshold. Never estimate quota from token counts.
