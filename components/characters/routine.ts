import * as T from 'three'

// One pose in the person's own space. Hands are points in metres, turns are radians.
export type Pose = {
  left: T.Vector3, right: T.Vector3
  turn: number, lean: number, look: number, nod: number, gripLeft: number, gripRight: number
}
export type Action = { name: string, seconds: [number, number], often?: number, pose: (t: number, pose: Pose) => void }

const newPose = (): Pose => ({ left: new T.Vector3(), right: new T.Vector3(),
  turn: 0, lean: 0, look: 0, nod: 0, gripLeft: .3, gripRight: .3 })

// Drift between short actions for uneven lengths of time, as people do, instead of looping one.
export function routine(actions: Action[], first = actions[0]) {
  const goal = newPose(), now = newPose()
  let action = first, since = 0, until = T.MathUtils.lerp(...first.seconds, Math.random()), started = false
  function choose() {
    const others = actions.filter(a => a !== action)
    let pick = Math.random() * others.reduce((sum, a) => sum + (a.often ?? 1), 0)
    action = others.find(a => (pick -= a.often ?? 1) <= 0) ?? others[0]
    since = 0
    until = T.MathUtils.lerp(...action.seconds, Math.random())
  }
  return {
    get doing() { return action.name },
    update(dt: number, override?: Action) {
      since += dt
      if (!override && since > until) choose()
      Object.assign(goal, { turn: 0, lean: 0, look: 0, nod: 0, gripLeft: .3, gripRight: .3 })
      ;(override ?? action).pose(since, goal)
      const ease = started ? 1 - Math.exp(-dt * 4.2) : 1
      started = true
      now.left.lerp(goal.left, ease)
      now.right.lerp(goal.right, ease)
      for (const key of ['turn', 'lean', 'look', 'nod', 'gripLeft', 'gripRight'] as const)
        now[key] += (goal[key] - now[key]) * ease
      return now
    },
  }
}
