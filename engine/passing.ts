// Slow down and steer around people in a narrow space. The supplied
// clearance test still owns walls, furniture and other fixed obstacles.
export type Footprint = { x: number, z: number, key: object }
type Point = { x: number, z: number }
const clearance = .32
const near = .7

export function personClear(from: Point, x: number, z: number, people: readonly Footprint[]) {
  return people.every(person => {
    const dx = x - person.x, dz = z - person.z
    const gap = dx * dx + dz * dz
    // An animated character can step into the player's space. Always
    // allow the player to get further away from that character.
    return gap >= clearance ** 2 || gap >= (from.x - person.x) ** 2 + (from.z - person.z) ** 2
  })
}

export function passingStep<T extends Footprint>() {
  let last: object | undefined, side = 1
  return (from: Point, step: Point, dt: number, people: readonly T[], open: (x: number, z: number) => boolean) => {
    const length = Math.hypot(step.x, step.z)
    if (!length || dt <= 0) { last = undefined; return }
    const x = step.x / length, z = step.z / length
    const acrossX = -z, acrossZ = x
    let candidate: T | undefined, best = near ** 2, offset = 0
    for (const person of people) {
      const dx = person.x - from.x, dz = person.z - from.z
      const ahead = dx * x + dz * z, lateral = dx * acrossX + dz * acrossZ
      const range = dx * dx + dz * dz
      if (ahead < -.12 || Math.abs(lateral) > clearance + .075 || range >= best) continue
      candidate = person
      best = range
      offset = lateral
    }
    if (!candidate) { last = undefined; return }
    const other = candidate
    // Look for a clear place beside the body. Keep the same side until
    // Mei passes it, unless the route closes or the player turns away.
    const gap = clearance + .035
    const canPass = (s: number) => open(
      other.x + acrossX * (clearance + .006) * s,
      other.z + acrossZ * (clearance + .006) * s,
    )
    const prefer = other.key === last ? side : offset <= 0 ? 1 : -1
    if (!canPass(prefer) && !canPass(-prefer)) return
    side = canPass(prefer) ? prefer : -prefer
    last = other.key
    const sideways = Math.max(-.8, Math.min(.8, (offset + gap * side) * 2.8))
    const forward = .95 - .43 * Math.abs(sideways)
    const distance = Math.min(length, dt * .52) / Math.hypot(forward, sideways)
    step.x = (x * forward + acrossX * sideways) * distance
    step.z = (z * forward + acrossZ * sideways) * distance
    return other
  }
}
