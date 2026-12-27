import * as T from 'three'
import { random, wire, type XYZ } from '../../../../engine/objects'
import { jackets, torn } from '../cable-kit'

export type DanglingWires = {
  // Where cables torn at one end still hang from their support, and how far each drops. Metres.
  tails: { at: XYZ, drop: number, sway?: [number, number] }[],
  // Slack runs that have lost a tie between two supports and now sag in a deep loop.
  loops: { from: XYZ, to: XYZ, sag: number }[],
  // Broken lashings left on the support.
  ties: XYZ[],
  seed?: number,
}

const jute = new T.MeshStandardMaterial({ color: '#93794e', roughness: 1 })
const galvanised = new T.MeshStandardMaterial({ color: '#8f928c', roughness: .45, metalness: .7 })

export function danglingWires({ tails, loops, ties, seed = 67 }: DanglingWires) {
  const r = random(seed), g = new T.Group()
  tails.forEach(({ at: [x, y, z], drop, sway: [sx, sz] = [0, 0] }, n) => {
    // A torn cable falls almost plumb but keeps a kink from how it lay, and curls near the end.
    const radius = .0055 + (n % 4) * .0015
    const wave = () => (r() - .5) * .055
    const points: XYZ[] = [[x, y, z]]
    for (const t of [.18, .42, .66, .84]) points.push([x + sx * t * t + wave(), y - drop * t, z + sz * t * t + wave()])
    const hook = [(r() - .5) * .16, (r() - .5) * .16]
    const end: XYZ = [x + sx + hook[0], y - drop, z + sz + hook[1]]
    const bend: XYZ = [x + sx + hook[0] * .25, y - drop + .015, z + sz + hook[1] * .25]
    points.push(bend, end)
    wire(g, points, radius, jackets[n % jackets.length])
    torn(g, end, [hook[0], -.05 - r() * .05, hook[1]], radius, r)
  })
  loops.forEach(({ from, to, sag }, n) => {
    const points: XYZ[] = []
    for (let i = 0; i <= 10; i++) {
      const t = i / 10, p = new T.Vector3(...from).lerp(new T.Vector3(...to), t)
      p.y -= sag * 4 * t * (1 - t) * (1 + (t - .5) * .35)
      points.push([p.x + (i % 10 ? (r() - .5) * .025 : 0), p.y, p.z])
    }
    wire(g, points, .006 + (n % 3) * .0025, jackets[(n * 2 + 3) % jackets.length])
  })
  ties.forEach(([x, y, z], n) => {
    const string = n % 3 !== 2, material = string ? jute : galvanised, radius = string ? .0042 : .0024
    // Two turns still round the run, then the snapped end hanging.
    const turns: XYZ[] = []
    for (let i = 0; i <= 16; i++) {
      const a = i / 8 * Math.PI * 2
      turns.push([x + Math.cos(a) * .022, y + Math.sin(a) * .022, z + i * .0016])
    }
    wire(g, turns, radius, material)
    const long = .12 + r() * .26, lean = (r() - .5) * .1
    const tip: XYZ = [x + .022 + lean, y - long, z + .028 + (r() - .5) * .08]
    wire(g, [turns[16], [x + .03, y - long * .3, z + .03], [x + .02 + lean * .5, y - long * .7, z + .02], tip], radius, material)
    for (let i = 0; i < (string ? 7 : 1); i++)
      wire(g, [tip, [tip[0] + (r() - .5) * .04, tip[1] - .012 - r() * .03, tip[2] + (r() - .5) * .04]], string ? .0011 : radius, material)
  })
  return g
}
