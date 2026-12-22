# Documentary narration

Mei shows you around and talks about the place in her own voice. There is no story or mission.

- `lines/<area>.json` is a list of `{ "id", "title", "place"?, "lines": [{ "en", "yue", "tl", "de", "fr", "es", "expression", "source" }] }`.
  English is required. A line without one of the other languages is shown and heard in English.
  German, French and Spanish are part written (2020 of 3073 lines), have no clips and are not in the language menu.
  To offer one, finish its text and clips, then add its option to `#tongue` in `index.html`.
- An id is one kind of thing. Tag meshes with `tag(object, id)` or `about(group, id, build)` from `engine/tag.ts`. Signs registered with `notice` and props in `surroundings.ts` use their own ids.
- Room furniture stood by `stand` in `world/kowloon/interiors/furnishing.ts` answers to `room-<kind>`. Kinds that are the
  same thing share lines through `interiors/narrated.ts`. Their lines are in `lines/rooms-*.json`.
- Give each thing two or three lines: what it is, a sourced fact about the City or 1980s Hong Kong, and a short
  story or rumour from Mei marked `story; Mei is fictional`. Lettering gets a `read` with its English meaning.
- `place` is a name returned by `placeAt`. Its entry no longer plays by itself; a tap reads it.
- Each tap plays the next line for that id.
- `near` lines are the only speech that starts by itself, as Mei walks up. Keep them to Hong Kong culture that outsiders are unlikely to know (sayings, beliefs, superstitions, customs), tied to the thing in view. Each plays once, ever. The one exception to the subject rule is `intro-demolition`, Mei's three-part introduction, which `apps-project/discovery.ts` offers first. Add `?fresh` to hear them again. Clips are `<id>-near<line>-<language>.mp3`.
- `source` names where a fact comes from. Use "view" for a line that only describes what is modelled. Never present an invented shop, person or sign as a recorded one.
- Write new words. Do not copy sentences from books or captions.
- Record with `python tools-project/voices/documentary.py`. Clips are `public/narration/<id>-<line>-<language>.mp3`, loaded only when played. `--en` records English only. A plain run records English, Cantonese and Tagalog. `--languages de fr es` records only those languages.
- `node tools-project/check-narration.mjs` checks the lines. Add `--coverage` to list what is still untagged.

For recording a take, follow the [voice guide](../../tools-project/voices/README.md#record-documentary-lines).
For an impact sound, call `wake()` from a user gesture and `knock(pitch, delay)`
at impact; see [voice.ts](../../engine/voice.ts). For a continuous sound, follow
the [airliner](../../components/aircraft/airliner/pass.ts) and stop playback when the scene closes.
