import * as T from 'three'
import { random } from '../../../../engine/objects'

// What a drain mat under a tap catches: hairs and broom fibres draped over the lips, torn greens and two
// cigarette ends. Each rests on the highest raised part below it, so nothing cuts into the sheet.

// The height of the sheet, lips, studs and grit at a point, taking in `near` metres round it.
export type Support = (x: number, z: number, near: number) => number

// `lanes` are the z of the flat channels between the rows of slots.
export function drainLitter(wide: number, long: number, seed: number, support: Support, lanes: number[]) {
  const g = new T.Group(), r = random(seed + 17)
  const spot = () => [(r() - .5) * (wide - .16), (r() - .5) * (long - .14)]

  const fibres = ['#3a2c1a', '#6e5a32', '#8b7c55'].map(color => new T.MeshStandardMaterial({ color, roughness: .4 }))
  for (let i = 0; i < 14; i++) {
    let [x, z] = spot(), turn = r() * 6.3
    const thick = i % 3 ? .00022 : .0005, curl = (r() - .5) * (i % 3 ? .45 : .08), steps = Math.round(14 + r() * 24)
    const way: [number, number][] = []
    for (let k = 0; k < steps; k++) {
      way.push([x, z])
      turn += curl * (.6 + r() * .4)
      x = T.MathUtils.clamp(x + Math.cos(turn) * .0022, -wide / 2 + .03, wide / 2 - .03)
      z = T.MathUtils.clamp(z + Math.sin(turn) * .0022, -long / 2 + .03, long / 2 - .03)
    }
    // A fibre spans the slots and sags gently between what holds it: the highest support nearby, then
    // smoothed over a shorter reach, so no point ends up below its own support.
    const high = way.map(([px, pz]) => support(px, pz, .0025))
    const reach = high.map((_, k) => Math.max(...high.slice(Math.max(0, k - 7), k + 8)))
    const spans = reach.map((_, k) => {
      const near = reach.slice(Math.max(0, k - 5), k + 6)
      return near.reduce((sum, y) => sum + y, 0) / near.length
    })
    const path = new T.CatmullRomCurve3(way.map(([px, pz], k) => new T.Vector3(px, spans[k] + thick + .0002, pz)))
    g.add(new T.Mesh(new T.TubeGeometry(path, steps * 2, thick, 4), fibres[i % 3]))
  }

  const greens = new T.MeshStandardMaterial({ vertexColors: true, roughness: .3, side: T.DoubleSide })
  const green = ['#36421c', '#585a2a', '#6e6036'].map(color => new T.Color(color))
  for (let i = 0; i < 7; i++) {
    // Washed to the low side.
    const x = -wide * (.08 + r() * .34), z = long * (r() * .7 - .3), size = .007 + r() * .012, turn = r() * 6
    const rest = support(x, z, size * 1.4) + .0004
    const at: number[] = [], tone: number[] = [], index: number[] = []
    const base = green[i % 3], cos = Math.cos(turn), sin = Math.sin(turn)
    const wither = 1 - .35 * r()
    // A torn length of outer leaf: a midrib, a ragged blade each side of it, curled and limp at the edges.
    const RIBS = 12
    for (let k = 0; k <= RIBS; k++) {
      const t = k / RIBS, along = (t - .5) * size * 2.3
      const half = size * .7 * Math.sin(Math.PI * (.06 + t * (i % 2 ? .9 : .78))) ** .8
      const curl = r() * .003, bend = Math.sin(t * 3.1 + i) * size * .12
      for (const side of [-1, -.55, 0, .55, 1]) {
        const off = bend + side * half * (Math.abs(side) === 1 ? .78 + r() * .34 : 1)
        const up = side === 0 ? .0012 : Math.abs(side) === 1 ? curl + r() * .0009 : .0003 + r() * .0008
        at.push(x + cos * along - sin * off, rest + up, z - sin * along - cos * off)
        // Pale midrib and side veins, browned and bruised toward the edge.
        const k2 = side === 0 ? 1.7 : (Math.abs(side) === 1 ? .55 : k % 3 ? .9 : 1.2) * (.75 + r() * .45)
        const brown = Math.abs(side) === 1 ? wither : 1
        tone.push(base.r * k2, base.g * k2 * brown, base.b * k2 * .9 * brown)
      }
    }
    for (let k = 0; k < RIBS; k++) for (let s = 0; s < 4; s++) {
      const a = k * 5 + s, b = a + 5
      index.push(a, b, a + 1, a + 1, b, b + 1)
    }
    const leaf = new T.BufferGeometry()
    leaf.setAttribute('position', new T.Float32BufferAttribute(at, 3))
    leaf.setAttribute('uv', new T.Float32BufferAttribute(new Array(at.length / 3 * 2).fill(0), 2))
    leaf.setAttribute('color', new T.Float32BufferAttribute(tone, 3))
    leaf.setIndex(index)
    leaf.computeVertexNormals()
    g.add(new T.Mesh(leaf, greens))
  }

  const paper = new T.MeshStandardMaterial({ color: '#b9b3a0', roughness: .7 })
  const filter = new T.MeshStandardMaterial({ color: '#9a6a34', roughness: .65 })
  const ash = new T.MeshStandardMaterial({ color: '#35312b', roughness: .9 })
  // Each has rolled into a channel between two rows of lips.
  for (const [x, lane, turn, burnt] of [[wide * .24, .68, .03, .016], [-wide * .3, .8, 3.11, .008]]) {
    const z = lanes[Math.round(lane * (lanes.length - 1))], thick = .0036, dx = Math.cos(turn), dz = -Math.sin(turn)
    const rest = Math.max(...[-.5, -.25, 0, .25, .5].map(k => support(x + dx * k * (.022 + burnt), z + dz * k * (.022 + burnt), thick))) + thick + .0002
    let along = -(.022 + burnt) / 2
    for (const [len, skin] of [[.014, filter], [burnt, paper], [.008, ash]] as const) {
      const round = new T.CylinderGeometry(thick, thick, len, 12, 6).rotateZ(Math.PI / 2), p = round.attributes.position
      // Pinched and creased where it was stubbed out, worst at the burnt end. It only shrinks, so it stays clear.
      for (let v = 0; v < p.count; v++) {
        const s = along + len / 2 + p.getX(v), squeeze = 1 - (.14 + .14 * Math.sin(s * 520 + p.getZ(v) * 900)) * T.MathUtils.smoothstep(s, -.006, .016)
        p.setY(v, p.getY(v) * squeeze)
      }
      round.computeVertexNormals()
      const bit = new T.Mesh(round, skin)
      bit.position.set(x + dx * (along + len / 2), rest, z + dz * (along + len / 2))
      bit.rotation.y = turn
      g.add(bit)
      along += len
    }
  }
  g.traverse(o => { if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true })
  return g
}
