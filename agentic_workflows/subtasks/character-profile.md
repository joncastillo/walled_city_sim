# Character profile and object use

## Before you start

Before generating a fictional character, save a profile with the character ID.
Use the same profile for the model, the motion claim and the scene review.
Record what is known. Leave gender and sexuality unspecified unless supplied.
Use disability "none" for this edition. This is a design default for fictional
people. Never infer private details about real people from photographs.

## Steps

    python tools/workflow/scene.py profile PERSON AUTHOR PROFILE_JSON

This fictional barber's movements and work plan are provisional.

    {
      "role": "barber",
      "goal": "finish the fringe without getting hair in the customer's eyes",
      "interaction": "take the comb from the counter, lift a section and return the comb",
      "movement": "short side steps around the chair, pause when the customer turns",
      "handedness": "right",
      "posture": "leans from the hips to see the hairline",
      "pace": "slow near the ear",
      "relationships": "waits for the customer to settle",
      "gender": "unspecified",
      "sexuality": "unspecified",
      "disability": "none"
    }

Include only approved fictional traits in a portrait request sent to a rented worker. Never send
resident records or private research. Gender and sexuality do not determine
gait, grip or gestures. Use the person's own habits, age, skill, clothing,
fatigue and relationships where known. Record the reason for a motion choice.

### Decide, move and check

1. Choose a task from the role, current goal and room state. Check that the
   route is clear and the prop is available. Reserve it for one actor.
2. Choose a compatible clip or generate missing transitions. Use the placed
   prop's grip and support points to guide reach, finger closure and release.
3. Look towards the object before contact. Transfer its weight after closing
   the grip. Keep one visible object and update what changed in the room.
4. Test a missing tool, another actor using the tool, a blocked path and an interruption
   during use. Wait, choose another action or put the tool down safely.
   Resume from the actual state. Leave no duplicate or reserved props behind.
5. Replay a full cycle from two angles. Record the actor, prop, starting state,
   trigger, contacts, resulting state and clip with the motion in the database.
   Store review scores from 0 to 100. Keep raw distances and timings in their
   original units. A missing tool or impossible grip remains an open defect.

## Grading criteria

| Check | Evidence to record |
| --- | --- |
| Profile | Match the character ID, role, goal and movement choices to the saved profile. |
| Object use | Replay the grip, weight transfer and release from two angles. Check the final prop position and owner. |
| Interruption | Test an unavailable tool and a blocked route. Verify that no duplicate or stale reservation remains. |
