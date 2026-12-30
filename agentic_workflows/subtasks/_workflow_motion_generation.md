# Create a character action

## Before you start

Start with the action the player needs to see. Reuse a good clip or
controller. Generate only the missing movement. Use the project's rig,
units, rights and [check policy](_workflow_shared_checks.md#when-to-check).

## Steps

### Plan the contacts

Write down the start pose, end pose, route, contacts and interruption
points. Put targets on the furniture, prop or other character so moving
the scene also moves the targets. Keep the action independent of dialogue.

| Action | What controls it |
| --- | --- |
| Stand up | Seat height, feet on the floor and weight shifting forward |
| Walk to a shelf | A clear route, stride and a stop within reach |
| Pick up an item | A reachable grip and a free hand |
| Give it to a child | The receiver's actual hand height and a shared contact cue |
| Return and sit | A clear seat, a turn and a controlled descent |

### Generate and retarget

1. Use the project's motion tool to generate missing transitions. Keep the
   character's skeleton and rest pose for playback.
2. Supply the starting pose and target contacts. Chain longer actions from
   the last played pose. Let the game handle obstacles. If generation is
   unavailable, reuse a clip or animate key poses in Blender.
3. In Blender, map bones by function. Align the rest poses, forward axes
   and scale. Retarget the hips and limbs to the character. Preserve the
   face rig. Clean up joint flips and sliding contacts before export.
4. Choose one owner for travel. For controller movement remove duplicate
   translation from the clip. For root motion let collision constrain
   the displacement. Blend clips at compatible foot and weight states.
   Match cadence to distance travelled. Check starting, walking, running,
   turning, slowing down and stopping at the speeds used in play.

### Fit the action to the scene

- Use inverse kinematics (IK) to keep planted feet and grips on target.
  Fade constraints in and out. Step closer or stop if a target is beyond
  reach. Adapt stride, posture, pauses and gestures to the individual's
  build, age, personality and intent.
- Attach the prop on grasp. Change ownership once when the receiver
  grips it. On interruption keep the last valid owner. Cancel gracefully
  if the seat becomes occupied or the receiver moves away.
- Layer gaze and speech gestures over the body without breaking contact.
  Drive lip shapes and expression accents from the playing line's clock.
  Keep neutral rest and listening poses independent of speech.
- If hair or clothing moves, pin the roots and attachments to the posed
  body. Apply wind in the wearer's frame. Limit long time steps, handle
  jumps in position and keep loose parts clear of the body and props.

### Deliver

For browser playback, bake reusable clips offline. Keep the motion generation model
and authoring tools out of the client. Save the rig version, inputs, clip
timing and contact events. On Low, simplify distant updates and secondary
motion while preserving gameplay events, speech timing and nearby grips.
Use the [motion review](_workflow_motion_review.md) when required.

## Grading criteria

| Check | Evidence to record |
| --- | --- |
| Motion | Replay the action in the game. Check stride, turns and transitions for sliding or double movement. |
| Contact | Move the target and replay. Hands and feet follow their targets without stretching through obstacles. |
| Ownership | Interrupt the transfer on both sides of the grip. Confirm a single owner and one visible prop. |
