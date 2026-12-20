# Documentary narration

One narrator talks about the place. There is no story or mission.

- `lines/<area>.json` is a list of `{ "id", "title", "place"?, "lines": [{ "en", "yue", "tl", "expression", "source" }] }`.
- An id is one kind of thing. Tag meshes with `tag(object, id)` or `about(group, id, build)` from `engine/tag.ts`. Signs registered with `notice` and props in `surroundings.ts` use their own ids.
- `place` is a name returned by `placeAt`. Its entry plays on the first visit.
- Each tap plays the next line for that id.
- `source` names where a fact comes from. Use "view" for a line that only describes what is modelled. Never present an invented shop, person or sign as a recorded one.
- Write new words. Do not copy sentences from books or captions.
- Record with `python tools/voices/documentary.py`. Clips are `voices/<id>-<line>-<language>.mp3`.
- `node tools/check-narration.mjs` checks the lines. Add `--coverage` to list what is still untagged.
