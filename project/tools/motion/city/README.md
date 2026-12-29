# City motion takes

From `project/`, run the following commands.

```
node --test tools/motion/city/routes.test.mjs
node tools/motion/city/prepare.mjs ../.local/routes.json
python tools/contribute/owner.py motion ../.local/routes.json
python tools/contribute/owner.py cpu
```

The third command sends the named numeric routes to the owner's spare CPU
queue. Repeating it with the same names and keys keeps the original jobs.
For one set, append `errand`, `neighbours`, `rooms`, `shops`, `pavement` or
`market` to the prepare command. No extra rentals are needed. The queue
creates one SOMA take and one dependent bake per entry.

The cues in `catalogue.mjs` and its imports describe intended actions. Read
the `beats` in order for each actor. Hold the last pose where another person,
a door, a prop or a line must finish first. Durations are seconds, floor
coordinates are metres and heading zero faces +Z. Some supporting characters
share a rig. The roster keys follow the individual faces and room seats.

- `street` uses the surveyed South Street bend, passage and lane. Test each
  returned frame for clearance. Wait for the counter to be free. Keep both
  conversational partners in sight until the last line.
- `salon`, `noodle`, `cycle`, `keeper` and `roof` use their own scene coordinates.
  Check the real chair, tools and tables with the actor present.
- `strip` is a walk towards or away from a local stop in clear space. Place it
  in the scene only after testing every footfall and the neighbouring traffic.
  Match the pace of pairs after generation. Keep bags and loads in their grips.
- `seat`, `chair`, `fixed` and `stand` supply the trunk and gaze under existing
  work. Discard horizontal drift. Keep the seated or standing support and
  solve the real hands. For `breath`, use only a small chest excursion.

The worker uses a common skeleton and scores walking faults. Its score does
not measure the correct action, proportions, crowded space, fingers, dialogue
or emotion. A checked take is a candidate. See the
[motion review](../../../../agentic_workflows/subtasks/_workflow_motion_review.md)
before using a take. Keep the private results under `.local/`.

## Recover and check a batch

Keep the original route file. The queue lists the last 500 jobs, and a full
cast makes more jobs than that. The collector uses the same two IDs as the
publisher, queries the bake first and saves only complete pairs. It can resume
without submitting work. Use a fresh folder for a different version of a batch.

```
python tools/motion/city/collect.py ../.local/routes.json ../.local/takes
python tools/motion/city/audit.py ../.local/routes.json ../.local/takes ../.local/checks.json
python -m unittest discover -s tools/motion/city
```

The collector needs owner access. The audit runs offline with NumPy and SciPy.
It reconstructs the retained trial, checks both endpoints and all joint
rotations, rebuilds the foot locks and compares each score. Missing pairs fail
the audit unless it runs with `--partial`. The report flags measurements to
inspect, including foot separation, reach and slide. Its limits are review
prompts for these walks. Use the actor's dimensions when deciding what fits.
