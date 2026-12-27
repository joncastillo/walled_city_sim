import * as T from 'three'
import { random, rod } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { scan } from '../../../materials/scans'

// A cast cement coping on the edge of a flat roof: a top falling outward, a nose standing off the wall and a groove
// under it that makes rain drop clear. It is cast in short lengths, chipped along the nose.
// It runs along +X from 0 to `long` with the wall face at z = 0, facing +Z, and the top of the roof slab at y = 0.

// The section as [out from the wall, up from the slab top, shade], round from the back edge on the roof.
const section: [number, number, string][] = [
  [-.12, 0, '#8d8a7e'], [-.12, .034, '#77766b'], [-.1, .05, '#6f7064'], [.044, .036, '#8e8d80'], [.06, .024, '#e6e2d4'],
  [.062, -.022, '#cbc6b6'], [.055, -.029, '#8a8578'], [.044, -.029, '#55524a'], [.04, -.013, '#3f3d36'],
  [.03, -.013, '#3f3d36'], [.026, -.025, '#57544a'], [.002, -.025, '#67645a'], [.002, 0, '#67645a'],
]
const nose = [4, 5, 6]

let cement: T.MeshStandardMaterial | undefined
const finish = () => cement ??= new T.MeshStandardMaterial({
  ...scan('concrete_floor_worn_001'), color: '#bdb9ad', vertexColors: true, roughness: .96,
  normalScale: new T.Vector2(.9, .9),
})

export type CopingOptions = {
  // Cut the end at 45 degrees round an outside corner, so two copings meet there.
  mitre?: 'start' | 'end',
  // A stretch, in metres from the start, where the nose has broken away and left its rusty bar bare.
  spall?: [number, number],
  // How far the back edge reaches from the wall face over the roof, for a thicker parapet.
  back?: number,
}

// The joints between the cast lengths are listed in userData.joints, for the streaks of water that leaves by them.
export function dripCoping(long: number, seed: number, { mitre, spall, back = .12 }: CopingOptions = {}) {
  const r = random(seed), group = new T.Group(), joints: number[] = []
  const position: number[] = [], uv: number[] = [], color: number[] = []
  // The three back corners move with the back edge.
  const shape = section.map(([z, y, shade]): [number, number, string] => [z <= -.1 ? z + .12 - back : z, y, shade])
  const profile = shape.map(([z, y]) => new T.Vector2(z, y))
  const caps = T.ShapeUtils.triangulateShape(profile, [])
  const along = [0]
  for (let i = 1; i < profile.length; i++) along.push(along[i - 1] + profile[i].distanceTo(profile[i - 1]))
  type Corner = { at: number[], uv: number[], color: T.Color }
  const triangle = (...corners: Corner[]) => {
    for (const c of corners) {
      position.push(...c.at)
      uv.push(...c.uv)
      color.push(c.color.r, c.color.g, c.color.b)
    }
  }
  for (let from = 0; from < long - .001;) {
    let to = from + .55 + r() * .3
    // No stub of a length is left at the end.
    if (long - to < .3) to = long
    const gap = .003, a = from ? from + gap : 0, b = to < long ? to - gap : long
    if (to < long) joints.push(to)
    const lift = (r() - .5) * .006, proud = r() * .004, tone = .86 + r() * .2
    // Stations along the length, with two more at each end of the break.
    const count = Math.max(2, Math.ceil((b - a) / .07))
    const xs = Array.from({ length: count + 1 }, (_, i) => a + (b - a) * i / count)
    for (const edge of spall ?? []) for (const x of [edge - .006, edge + .006]) if (x > a && x < b) xs.push(x)
    xs.sort((p, q) => p - q)
    const rings = xs.map(x => {
      const broken = !!spall && x > spall[0] && x < spall[1]
      const bite = broken ? .036 + r() * .014 : r() < .12 ? .007 + r() * .013 : r() * .0025
      const moss = r()
      return shape.map(([z, y, shade], j): Corner => {
        let out = z, up = y + lift
        if (j >= 3 && j <= 10) out += proud
        if (nose.includes(j)) {
          out -= bite
          if (j === 4) up -= bite * .25
          else up += bite * (broken ? .35 : .5)
        }
        // A broken face shows darker stone, and the groove goes with it.
        if (broken && j > 6 && j < 11) out = Math.min(out, .012)
        const paint = new T.Color(broken && nose.includes(j) ? '#8c8172' : shade).multiplyScalar(tone * (.9 + r() * .2))
        // Black-green growth holds on the top, where water lies.
        if ((j === 2 || j === 3) && moss < .3) paint.lerp(new T.Color('#2f3a22'), .45 + moss)
        const shift = mitre === 'start' && x === 0 ? -out : mitre === 'end' && x === long ? out : 0
        return { at: [x + shift, up, out], uv: [(x + seed % 7) / 2.8, along[j] / 2.8], color: paint }
      })
    })
    for (let i = 1; i < rings.length; i++) for (let j = 0; j < section.length; j++) {
      const k = (j + 1) % section.length, p = rings[i - 1], q = rings[i]
      triangle(p[j], q[k], q[j])
      triangle(p[j], p[k], q[k])
    }
    for (const [ring, flip] of [[rings[0], false], [rings[rings.length - 1], true]] as const)
      for (const [i, j, k] of caps) {
        // Wind each end to face away from the length, whichever way the triangulator ran.
        const turn = T.ShapeUtils.area([profile[i], profile[j], profile[k]]) > 0
        if (turn !== flip) triangle(ring[i], ring[j], ring[k])
        else triangle(ring[i], ring[k], ring[j])
      }
    from = to
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geometry.computeVertexNormals()
  group.add(new T.Mesh(geometry, finish()))
  if (spall) {
    const [a, b] = spall, mid = (a + b) / 2, iron = aged('#70462c')
    rod(group, [a - .02, -.004, .022], [mid, -.009, .034], .0055, iron, 6)
    rod(group, [mid, -.009, .034], [b + .02, -.003, .022], .0055, iron, 6)
  }
  group.userData.joints = joints
  return group
}
