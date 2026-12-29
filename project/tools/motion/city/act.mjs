// Whole-body walking is inappropriate at a stool, operating table or ladder.
// For these takes extract only the spine and gaze, in the actor's own frame.
// The scene keeps its real hips, supporting limbs, props and contact solves.
const neutral = [.055, 0, 0]
const body = ([lean, head, turn, crouch = 0]) => ({ lean, head, turn, crouch })
const clip = (before, after, seconds) => ({
  from: [0, 0, 0], body: body(before),
  keys: after.map(([pose, duration]) => ({
    at: [0, 0, 0], body: body(pose), seconds: +(seconds * duration).toFixed(3)
  }))
})

// Each tuple is lean, pitch and turn in radians, then optional knee drop in metres.
// A job ends at a meaningful pose so the director can hold it as long as needed.
export function business(add, actor, place, seconds, rest, actions) {
  let from = rest || neutral
  for (const [name, cue, target, via, speed = 1] of actions) {
    const poses = via ? [[via, .81], [target, 1]] : [[target, 1]]
    add(actor, name, cue, clip(from, poses, seconds * speed), place)
    from = target
  }
}

export function bench(add, actor, seconds, direction, work, respond, cue, reply, setting = 'seat') {
  const down = [.145, .24, direction * .07]
  business(add, actor, setting, seconds, down, [
    [work, cue, [.2, .3, -.13 * direction], [.12, .16, .17 * direction]],
    [respond, reply, down, [.045, -.065, direction * .34], 1.16]
  ])
}

export function tend(add, actor, seconds, direction, work, respond, cue, reply, depth = .045) {
  const ready = [.06, .04, 0]
  business(add, actor, 'stand', seconds, ready, [
    [work, cue, [.22, .27, .09 * direction, depth], [.115, .15, -.17 * direction, depth * .38]],
    [respond, reply, ready, [.085, -.035, .36 * direction, .012], 1.12]
  ])
}
