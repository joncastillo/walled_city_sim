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

## Finish on this computer

Use the same SOMA v6 FP32 model, skeleton and Python dependencies as
[the walk generator](../../keung-motion/). This path needs no account or
rental. From `project/` with a prepared route file, run the following.

```
python tools/motion/city/offline.py ../.local/routes.json soma.onnx skel.json ../.local/local-takes --threads 4
```

To finish a partly downloaded batch, append `--existing ../.local/takes`.
Keep the two directories separate. Repeat the same command to resume. It
checks existing results first and loads the model only for missing pairs.
Each new take runs until three consecutive trials fail to improve its score.
The local folder contains private takes, checks and a combined `review.json`
with the source of each result. This does not claim or close remote jobs.
Use a new local folder after changing the requests. Review contacts and
acting on the game rig before selecting a take.

## Fit motion guides locally

Pass `--cues ../.local/cues.json` to both the preparation and offline
commands above. Keep cues local. The offline run also saves `guides.json`.
It preserves the original takes and fits targets at 30 frames per second.
The marks give the frame at each requested pose.

- `upper` contains torso pitch, twist, roll, neck pitch and yaw in radians.
  Keep the actor's existing seat, hands, props and leg contacts.
- `walk` contains the first 17 columns described in `keung-motion/bake.py`.
  The two pavement companions share arrival times. Check the proposed
  stride on each rig, and apply the root and gait only once.
- `check` records the walking measurements after fitting. Raw measurements
  remain in `review.json`. Neither report approves a clip for play.

## Walk from the street to Uncle Keung's shop and back

Open the game with `?walk=keungReturn`. Movement input or a location change
ends the guided walk. The usual collision checks, foot placement and
conversation still run. To rebuild the guide from the 15 checked Mei takes
in one folder and run the staged test, use the following commands.

```
python tools/motion/city/visit.py ../.local/routes.json ../.local/takes world/kowloon/ground/kwong-ming/keung/visit.json
node tools/motion/city/visit-check.mjs
node tools/motion/mum-check.mjs high low
node tools/motion/waiting-check.mjs
```

<!-- tool directory -->

## Find a command

Place residents on routes and check their actions against the map and rooms.

- [audit.py](audit.py) Review the individual measurements on returned clips.
- [collect.py](collect.py) Fetch finished pairs from a saved list of requests.
- [offline.py](offline.py) Generate missing city motion takes on this computer, with no queue or network.
- [visit.py](visit.py) Keep Mei's checked root paths and timing.

[Browse the group and check its usage](../../../../tools/index.html#folder=project/tools/motion/city).
