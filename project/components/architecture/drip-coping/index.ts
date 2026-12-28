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

// Where a length of nose has broken off: a stepped, stony face running from the top down into the groove,
// as [out, up] for the section points from `first` on.
const first = 3
const fracture: [number, number][] = [
  [.017, .037], [.031, .022], [.016, .011], [.025, -.004], [.012, -.011], [.012, -.018], [.008, -.021], [.006, -.025],
]

// The pointing left in a butt joint, just inside the section as [out, up]. Where the nose has gone, only the
// joint behind the break is left.
const pointing: [number, number][] = [
  [-.11, .005], [-.11, .022], [-.05, .04], [.042, .031], [.052, .018], [.052, -.018], [.046, -.024], [.042, -.01],
  [.004, -.009], [.004, .005],
]
const behind: [number, number][] = [[-.11, .005], [-.11, .022], [-.05, .036], [.002, .03], [.006, .004]]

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
    const count = Math.max(2, Math.ceil((b - a) / .035))
    const xs = Array.from({ length: count + 1 }, (_, i) => a + (b - a) * i / count)
    for (const edge of spall ?? []) for (const x of [edge - .006, edge + .006]) if (x > a && x < b) xs.push(x)
    xs.sort((p, q) => p - q)
    // Knocks run over a few stations and die away, and the growth on top spreads in patches.
    let knock = 0, moss = r()
    const rings = xs.map(x => {
      const broken = !!spall && x > spall[0] && x < spall[1]
      knock = r() < .07 ? .006 + r() * .011 : knock * .55
      const bite = knock + r() * .0018
      // The break is shallow at its two ends and deepest somewhere between.
      const depth = broken ? Math.min(1, .45 + Math.min(x - spall[0], spall[1] - x) / .07) : 0
      moss = T.MathUtils.clamp(moss + (r() - .5) * .45, 0, 1)
      return shape.map(([z, y, shade], j): Corner => {
        let out = z, up = y + lift
        if (j >= 3 && j <= 10) out += proud
        if (nose.includes(j)) {
          out -= bite
          if (j === 4) up -= bite * .25
          else up += bite * (broken ? .35 : .5)
        }
        const torn = broken ? fracture[j - first] : undefined
        if (torn) {
          out = T.MathUtils.lerp(out, torn[0] + (r() - .5) * .009, depth)
          up = T.MathUtils.lerp(up, torn[1] + lift + (r() - .5) * .006, depth)
        }
        // A broken face shows the stone in the mix.
        const paint = new T.Color(torn ? '#8c8172' : shade)
          .multiplyScalar(tone * (torn ? .65 + r() * .7 : .9 + r() * .2))
        // Black-green growth holds on the top, where water lies.
        if ((j === 2 || j === 3) && !torn && moss < .4) paint.lerp(new T.Color('#2f3a22'), .85 - moss * 1.4)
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
  // Each butt joint is pointed a little way back from the faces, so no daylight shows through it.
  for (const x of joints) {
    const broken = !!spall && x > spall[0] - .01 && x < spall[1] + .01
    const fill = new T.Shape((broken ? behind : pointing)
      .map(([z, y]) => new T.Vector2(z <= -.1 ? z + .12 - back : z, y)))
    // Its ends lie just inside the two lengths it joins.
    const mortar = new T.ExtrudeGeometry(fill, { depth: .007, bevelEnabled: false })
    mortar.rotateY(-Math.PI / 2).translate(x + .0035, 0, 0)
    const count = mortar.attributes.position.count, shade = new T.Color('#57534a')
    mortar.setAttribute('color', new T.Float32BufferAttribute(Array.from({ length: count }, () => shade.toArray()).flat(), 3))
    group.add(new T.Mesh(mortar, finish()))
  }
  if (spall) {
    // The bar the nose was cast round, rusted, bowed out by its own scale and never straight.
    const [a, b] = spall, iron = aged('#70462c')
    const bar: [number, number, number][] = [[a - .02, -.004, .012], [a + (b - a) * .28, -.007, .027],
      [a + (b - a) * .65, -.01, .031], [b + .02, -.003, .012]]
    for (let i = 1; i < bar.length; i++) rod(group, bar[i - 1], bar[i], .0048, iron, 7)
  }
  group.userData.joints = joints
  return group
}
