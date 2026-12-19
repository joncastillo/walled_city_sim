# Create a character action

Start with the action the player needs to see. Reuse a good clip or
controller. Generate only the missing movement. Use the project's rig,
units, rights and [check policy](../WORKFLOW.md#when-to-check).

## Plan the contacts

Write down the start pose, end pose, route, contacts and interruption
points. Put targets on the furniture, prop or other character so moving
the scene also moves the targets. Keep the action independent of dialogue.

| Example beat | What controls it |
| --- | --- |
| Stand up | Seat height, feet on the floor and weight shifting forward |
| Walk to a shelf | A clear route, stride and a stop within reach |
| Pick up an item | A reachable grip and a free hand |
| Give it to a child | The receiver's actual hand height and a shared contact cue |
| Return and sit | A clear seat, a turn and a controlled descent |

## Generate and retarget

1. Use [NVIDIA MotionBricks](https://github.com/NVlabs/motionbricks)
   for missing human body transitions when the model, tools and usage
   rights are available. Use the SOMA skeleton for human motion. Keep the
   project skeleton and its rest pose for playback.
2. Provide four recent poses and up to four target poses at 30 Hz.
   The application chooses targets and handles obstacles. Chain longer
   actions using the last four played poses. Keep the generated timing.
   If unavailable, use suitable licensed clips or key poses in Blender.
3. In Blender, map bones by function. Align the rest poses, forward axes
   and scale. Retarget the hips and limbs to the character. Preserve the
   face rig. Clean up joint flips and sliding contacts before export.
4. Choose one owner for travel. For controller movement remove duplicate
   translation from the clip. For root motion let collision constrain
   the displacement. Blend clips at compatible foot and weight states.

## Fit the action to the scene

- Use inverse kinematics (IK) to keep planted feet and grips on target.
  Fade constraints in and out. Step closer or stop if a target is beyond
  reach. Adapt stride, posture, pauses and gestures to the individual's
  build, age, personality and intent.
- Attach the prop on grasp. Change ownership once when the receiver
  grips it. On interruption keep the last valid owner. Cancel gracefully
  if the seat becomes occupied or the receiver moves away.
- Layer gaze and speech gestures over the body without breaking contact.
  Drive lip shapes and expressions separately from speech timing.

## Deliver

For browser playback, bake reusable clips offline. Keep the model and
authoring tools out of the client. Save the rig version, inputs, clip
timing and contact events. On Low, simplify distant updates and secondary
motion while preserving gameplay events, speech timing and nearby grips.
Use the [motion review](_workflow_character-motion-review.md) when required.
