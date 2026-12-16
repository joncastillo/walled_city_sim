# Working on Kowloon

Build a third-person game about a fictional girl growing up in Kowloon Walled City. Start with one small playable route. Keep exploration independent of the mystery.

## House rules

- Write all authored files, comments, docs and commit messages in ASCII. No emoji, emoticons, em dashes or smart punctuation. Use Unicode escapes for Chinese game text.
- Keep each hand-written file at or below 1,000 lines. Aim for 50-200 lines per JS or TS module. Split by responsibility. Never compress code to fit. Exempt generated files such as lockfiles and external dependencies.
- Keep docs short, clear and easy to scan. Comment only when necessary to explain a decision in plain language.
- Work on one component or integration at a time. State the visible outcome. Commit completed steps separately with the inherited Git identity. Leave unrelated files alone.
- Keep tests minimal to conserve tokens and repository space. Inspect visual work or check the affected logic. Expand only for shared risks or failures. Avoid large logs and committed test captures.
- Avoid parallel agents and open-ended refinement unless requested. Preserve half the weekly allowance when the meter is available. Never infer it from token counts. Report commits, checks and uncertainty.

## Architecture and tools

- Use TypeScript, Three.js and Vite. Run npm run dev for previews and npm run build for type checking and bundling. Blender and GLB assets are optional.
- apps/ wires scenes together. engine/ holds shared runtime helpers. materials/ owns surface effects.
- components/<category>/<name>/ owns one reusable object, defaults and behaviour. Provide a small public entry and standalone preview. Document inputs, units and preview command nearby.
- world/<district>/<street>/<place>/ owns layout, object placement and historical evidence. Use metres. Cite dated maps and original photographs. Never use AI-generated photos as references. Separate evidence, inference and fiction. Allow dramatic lighting, textures and dressing.
- Keep simulation rules independent of rendering. Put fictional events in game/stories/<story>/. Keep resident profiles separate from reusable bodies and animation.

## Plan

1. Verify sources, prototype the alley and workshop, then check scale and camera clearance.
2. Refine materials, movement, sound and interactions. Benchmark on an actual phone.
3. Add residents, recorded Cantonese dialogue, daily routines and memory. Local AI is opt-in. Keep clues and saves compatible without models.
4. Expand to rooftops, neighbouring streets, later childhood chapters and a mystery.
