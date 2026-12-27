import * as T from 'three'
import { random, rod } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { contactShadow } from '../../vehicles/contact-shadow'
import { bills, concrete, once, plate, rust, shadowGap, steel, weathered } from './finishes'
import { revolve, tinted, wrapped } from './shapes'

// A column in two diameters on a flanged base: service door and footway side toward -Z, number plate toward +Z.

const sides = tier === 'low' ? 20 : 32

function profile(height: number): [number, number][] {
  const joint = height * .45
  return [[0, .006], [.19, .006], [.19, .028], [.128, .032], [.125, .05], [.12, .62], [.135, .645], [.135, .69], [.09, .74],
    [.078, joint], [.092, joint + .03], [.092, joint + .09], [.064, joint + .13], [.052, height - .14], [.064, height - .11],
    [.064, height - .04], [.045, height - .012], [0, height]]
}

// The column's radius at height y.
function radiusAt(points: [number, number][]) {
  return (y: number) => {
    const i = points.findIndex(([, at], n) => n > 2 && at >= y)
    const [r0, y0] = points[i - 1], [r1, y1] = points[i]
    return r0 + (r1 - r0) * (y - y0) / (y1 - y0 || 1)
  }
}

// Grime splashed up the foot, a fouled patch on one side, and rust run down from under the collars.
function weather(height: number) {
  const joint = height * .45
  return (x: number, y: number, z: number): [number, number, number] => {
    const a = Math.atan2(x, z), ragged = Math.sin(a * 5 + 1) * .5 + Math.sin(a * 11 + y * 9) * .5
    const splash = T.MathUtils.clamp(1 - (y - .04) / (.3 + ragged * .1), 0, 1)
    const fouled = Math.max(0, Math.cos(a - 2.2)) ** 6 * T.MathUtils.clamp((.46 + ragged * .05 - y) / .12, 0, 1)
    let run = 0
    for (const [from, length] of [[.645, .34], [joint, .9], [height - .14, .7]]) {
      const down = (from - y) / length
      if (down >= 0 && down < 1) run = Math.max(run, (1 - down) * Math.max(0, Math.sin(a * 9 + from * 7) + Math.sin(a * 4 - from) - .7))
    }
    const shade = (1 - splash * .34) * (1 - fouled * .4) * (.95 + .05 * Math.sin(y * 3.1 + a * 2))
    run = Math.min(1, run)
    return [shade * (1 + run * .25), shade * (1 - splash * .06 - run * .3), shade * (1 - splash * .14 - run * .48)]
  }
}

// The concrete poured round the foot when the column was set: a low patch with an uneven edge, darkest at the post.
const patch = once(() => {
  const r = random(7), around = 28, points: number[] = [0, .007, 0], colors: number[] = [.45, .42, .38], index: number[] = []
  const edge = Array.from({ length: around }, () => .225 + r() * .04)
  for (const [scale, y, shade] of [[.72, .007, .62], [1, .004, 1], [1.05, -.02, .8]]) for (let i = 0; i < around; i++) {
    const a = i / around * Math.PI * 2, speck = shade * (.85 + r() * .3)
    points.push(Math.sin(a) * edge[i] * scale, y, Math.cos(a) * edge[i] * scale)
    colors.push(speck, speck, speck * .96)
  }
  for (let i = 0; i < around; i++) {
    const j = (i + 1) % around
    index.push(0, 1 + i, 1 + j)
    for (const ring of [1, 1 + around]) index.push(ring + i, ring + around + i, ring + j, ring + j, ring + around + i, ring + around + j)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(points.length / 3 * 2), 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
})

// Flange stiffeners, holding-down bolts with their washers and nuts.
function foot(g: T.Group) {
  for (let i = 0; i < 4; i++) {
    const turn = i * Math.PI / 2, web = new T.BoxGeometry(.056, .09, .01)
    const at = web.attributes.position
    for (let k = 0; k < at.count; k++) if (at.getX(k) > 0 && at.getY(k) > 0) at.setY(k, -.033)
    web.computeVertexNormals()
    const gusset = new T.Mesh(web, steel())
    gusset.position.set(Math.sin(turn) * .15, .074, Math.cos(turn) * .15)
    gusset.rotation.y = turn - Math.PI / 2
    g.add(gusset)
    const a = turn + Math.PI / 4, x = Math.sin(a) * .162, z = Math.cos(a) * .162
    rod(g, [x, .027, z], [x, .034, z], .021, steel(), 12)
    rod(g, [x, .034, z], [x, .049, z], .016, rust(), 6)
    rod(g, [x, .049, z], [x, .066, z], .008, rust(), 8)
  }
}

// The curved hatch over the fuses, on the footway side: a dark shut line, a lipped door, hinges and two screws.
function door(g: T.Group, radius: (y: number) => number) {
  const half = .47, low = .19, high = .54, back = Math.PI
  g.add(new T.Mesh(wrapped(radius, [low - .012, high + .012], [back - half - .07, back + half + .07], () => .0012), shadowGap()))
  const hatch = tinted(wrapped(radius, [low, high], [back - half, back + half], () => .006), () => [.9, .88, .84])
  // The same size of paint grain as on the column round it.
  const uv = hatch.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .15, uv.getY(i) * (high - low) * 1.6)
  g.add(new T.Mesh(hatch, weathered()))
  const on = (a: number, y: number, lift: number): [number, number, number] =>
    [Math.sin(a) * (radius(y) + lift), y, Math.cos(a) * (radius(y) + lift)]
  for (const side of [-half, half]) rod(g, on(back + side, low, .004), on(back + side, high, .004), .004, steel(), 6)
  for (const y of [low, high]) {
    const arc = new T.CatmullRomCurve3([-1, -.5, 0, .5, 1].map(t => new T.Vector3(...on(back + t * half, y, .004))))
    g.add(new T.Mesh(new T.TubeGeometry(arc, 16, .004, 6), steel()))
  }
  for (const y of [low + .06, high - .06]) rod(g, on(back - half - .03, y - .025, .006), on(back - half - .03, y + .025, .006), .007, rust(), 8)
  for (const y of [low + .04, high - .04]) rod(g, on(back, y, .004), on(back, y, .012), .01, shadowGap(), 8)
}

// Bills pasted over one another and half scraped off; the newest has a corner come away.
function pasted(g: T.Group, radius: (y: number) => number) {
  for (const [n, y, tall, from, width, lift, curl] of [
    [0, .82, .34, 2.2, 1.7, .0015, 0], [2, .93, .3, 3.3, 1.5, .0028, .02], [1, .79, .24, .5, 1.3, .0015, 0],
  ]) {
    const sheet = wrapped(radius, [y, y + tall], [from, from + width],
      (u, v) => lift + curl * Math.max(0, u + v - 1.45) ** 2 * 3, [n / 3, (n + 1) / 3], 18, 12)
    g.add(new T.Mesh(sheet, bills()))
  }
}

export function mast(g: T.Group, height: number) {
  const points = profile(height), radius = radiusAt(points)
  g.add(new T.Mesh(tinted(revolve(points, sides, y => y < 1.2 ? .045 : .2), weather(height)), weathered()))
  g.add(new T.Mesh(patch(), concrete()), contactShadow(.95, .95, .002))
  foot(g)
  door(g, radius)
  pasted(g, radius)
  g.add(new T.Mesh(wrapped(radius, [1.41, 1.59], [-.66, .66], () => .003), plate()))
  for (const y of [1.4, 1.6]) {
    const strap = new T.Mesh(new T.TorusGeometry(radius(y) + .002, .0045, 6, sides).rotateX(Math.PI / 2), steel())
    strap.position.y = y
    g.add(strap)
  }
  for (const y of [1.425, 1.575]) rod(g, [0, y, radius(y) + .002], [0, y, radius(y) + .007], .006, rust(), 8)
}
