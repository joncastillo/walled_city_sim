// Now and then Mei's mother puts her book on the chair, walks to the fridge, looks inside and comes back.
// Places are metres from her chair in her room: x to the east, z to the south. The fridge door swings on its
// north side, a little in front of where she stops.
const chair = [0, 0]
const path = [chair, [.6, -.03], [1.15, -.5], [1.31, -1.33]]
export const hinge = { x: 1.73, z: -1.96 }
const speed = .55, lengths = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]))
const walk = lengths.reduce((a, b) => a + b, 0) / speed
// Seconds of reading before each trip, then the parts of the trip in order.
export const reading = 25
const parts = [['stand', 1.6], ['go', walk], ['face', .7], ['open', 1.6], ['look', 3], ['close', 1.3], ['turn', .7], ['back', walk], ['sit', 1.8]] as const
export const trip = parts.reduce((a, [, s]) => a + s, 0)

const ease = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) }
// Heading is the turn about the upright axis that faces a body along (x, z); zero faces north.
const facing = (x: number, z: number) => Math.atan2(-x, -z)
const mix = (a: number, b: number, t: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t

// Where she is after 'gone' metres of the path, and which way she walks there.
function along(gone: number, reverse: boolean) {
  const points = reverse ? [...path].reverse() : path, parts = reverse ? [...lengths].reverse() : lengths
  let i = 0
  while (i < parts.length - 1 && gone > parts[i]) gone -= parts[i++]
  const [a, b] = [points[i], points[i + 1]], t = Math.min(1, gone / parts[i])
  let heading = facing(b[0] - a[0], b[1] - a[1])
  // Turn into each next leg gradually.
  if (i && gone < .2) heading = mix(facing(a[0] - points[i - 1][0], a[1] - points[i - 1][1]), heading, ease(.5 + gone / .4))
  if (i < parts.length - 1 && parts[i] - gone < .2) heading = mix(heading, facing(points[i + 2][0] - b[0], points[i + 2][1] - b[1]), ease(.5 - (parts[i] - gone) / .4))
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, heading }
}

export type Trip = {
  x: number, z: number, heading: number,
  // 0 seated, 1 upright. Stride swings the legs, and how far the steps have come.
  up: number, stride: number, step: number,
  // How far the door stands open, 0 to 1; how much her hand is on its handle; how far she reaches in.
  door: number, handle: number, inside: number,
}

export function mumTrip(t: number): Trip | null {
  if (t < 0 || t >= trip) return null
  let part: typeof parts[number][0] = 'stand', long = 1
  for ([part, long] of parts) { if (t < long) break; t -= long }
  const s = t / long, end = path[path.length - 1], out = facing(path[1][0], path[1][1]), arrive = facing(end[0] - path[2][0], end[1] - path[2][1])
  const fridge = -Math.PI / 2, home = facing(path[0][0] - path[1][0], path[0][1] - path[1][1])
  const at = { x: end[0], z: end[1], heading: fridge, up: 1, stride: 0, step: 0, door: 0, handle: 0, inside: 0 }
  if (part === 'stand') return { ...at, x: 0, z: 0, heading: mix(0, out, ease(s * 1.6 - .6)), up: ease(s) }
  if (part === 'go' || part === 'back') {
    const gone = t * speed, total = walk * speed
    return { ...at, ...along(gone, part === 'back'), stride: Math.min(1, gone / .25, (total - gone) / .25), step: gone / .42 * Math.PI }
  }
  if (part === 'face') return { ...at, heading: mix(arrive, fridge, ease(s)) }
  if (part === 'open') return { ...at, handle: ease(s * 3) * (1 - ease(s * 3 - 2)), door: ease(s * 1.5 - .4) }
  if (part === 'look') return { ...at, door: 1, inside: ease(s * 4) * (1 - ease(s * 4 - 3)) }
  if (part === 'close') return { ...at, door: 1 - ease(s * 1.3 - .2), handle: ease(s * 3) * (1 - ease(s * 3 - 2)) }
  if (part === 'turn') return { ...at, heading: mix(fridge, facing(path[2][0] - end[0], path[2][1] - end[1]), ease(s)) }
  return { ...at, x: 0, z: 0, heading: mix(home, 0, ease(s * 1.8)), up: 1 - ease(s * 1.2 - .2) }
}
