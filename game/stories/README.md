# Building a story chapter

Start in game/stories/index.ts. The session selects the chapter factory.
Exploration with ?story=off runs without that factory or any mission gates.

Use knocks/ as a worked example.

- story.ts owns progression. Create fresh state per session. Consume events
  and return cues. Keep rendering, sound and DOM access out of these rules.
- circuit.ts holds the puzzle math. Run node tools/check-story.mjs to check
  the rules without a browser. Add a wrong answer and an out-of-order case.
- index.ts maps scene objects to events and plays cues. Keep input here.
  Pick returns an action for a click. Hover must never advance a mission.
- lines.json and voices/ contain English, Cantonese and Tagalog thoughts. Register
  unique IDs. Use lowercase letters and name clips id-0-en.mp3, id-0-yue.mp3 and id-0-tl.mp3.
- A chapter reports busy only while it owns input, and complete when supper
  can begin. The errand owns the groceries, dinner and final objective.

Run npm run build and check the route in both story and exploration mode.
New shared fixtures belong in world/. Episode-specific props can live beside
the chapter. Add changed views to tools/capture-plan.mjs before release.
