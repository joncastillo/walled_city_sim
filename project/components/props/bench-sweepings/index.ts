import * as T from 'three'
import { mergeStatic } from '../../../../engine/static-batch'
import { random } from '../../../../engine/objects'
import { resistor, transistor } from '../electronic-parts'
import { sweepingsFilm, sweepingsShadows, type Shade } from './dirt'
import { cigarette } from './cigarette'
import { brokenKnob } from './knob'
import { paperMaterial, paperScrap } from './paper'

// What falls from an electrical repairer's bench and gets trodden about: snipped leads, stripped insulation,
// ends of flex, solder splashes, screws, washers, dead parts, torn paper, cigarette ends, fluff and black grit.
// True size, in metres, lying on y = 0 within wide x deep, thickest toward -z (put that side under the bench).
// feet are [x, z, radius] of whatever stands in the patch: nothing lies inside one, and dirt banks up round it.
// layer lifts the two flat sheets of dirt, so patches that overlap never share a plane.
// occupied holds earlier footprints in patch coordinates and receives each new one.

export type Foot = [x: number, z: number, radius: number]
type Look = 'matte' | 'metal'
let finishes: Record<Look, T.Material> | undefined
function materials() {
  return finishes ??= {
    matte: new T.MeshStandardMaterial({ vertexColors: true, roughness: .72, side: T.DoubleSide }),
    metal: new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .65 }),
  }
}

const insulation = ['#7a241b', '#1b1a18', '#1b1a18', '#a8842a', '#2c5a3c', '#b9b4a2', '#2b4670']
const dirt = new T.Color('#3d3122')

export function benchSweepings(wide: number, deep: number, count: number, seed: number, feet: Foot[] = [], layer = 0,
  occupied: Foot[] = []) {
  const g = new T.Group(), r = random(seed), m = materials()
  const parts: Record<Look, T.BufferGeometry[]> = { matte: [], metal: [] }, sheets: T.BufferGeometry[] = [], shades: Shade[] = []
  const one = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  // Everything on the floor has been walked on: each piece is dulled toward the floor's grime by its own amount.
  const put = (look: Look, geometry: T.BufferGeometry, tone: string, x: number, y: number, z: number, yaw = 0, soil = r() * .5) => {
    const color = new T.Color(tone).lerp(dirt, soil), colors = new Float32Array(geometry.attributes.position.count * 3)
    const vertices = geometry.attributes.position
    let bottom = 0
    for (let i = 0; i < vertices.count; i++) {
      bottom = Math.min(bottom, vertices.getY(i) + y)
      color.toArray(colors, i * 3)
    }
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts[look].push(geometry.rotateY(yaw).translate(x, y - bottom, z))
  }
  // A short length lying on the floor, bowed sideways by 'bend'. Open ended, so insulation reads as a sleeve.
  const length = (long: number, radius: number, bend: number, sides = 5) => new T.TubeGeometry(new T.QuadraticBezierCurve3(
    new T.Vector3(-long / 2, radius, 0), new T.Vector3(0, radius, bend), new T.Vector3(long / 2, radius, 0)), 5, radius, sides)

  // Trace the actual curve so a bowed clipping cannot separate from its shade.
  function shadeWire(tube: T.TubeGeometry, x: number, z: number, yaw: number) {
    const { path, radius } = tube.parameters
    const span = path.getLength() * .64
    for (const t of [1 / 6, .5, 5 / 6]) {
      const { x: u, z: v } = path.getPointAt(t)
      const tangent = path.getTangentAt(t)
      shades.push([x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw),
        span, radius * 3 + .001, yaw - Math.atan2(tangent.z, tangent.x)])
    }
  }

  // Nearby patches can share floor space. Index their footprints in 10 cm cells.
  const cells = new Map<number, Foot[]>()
  const key = (x: number, z: number) => Math.floor(x * 10) + 10000 * Math.floor(z * 10)
  function index(piece: Foot) {
    const [x, z, radius] = piece
    for (let i = Math.floor((x - radius) * 10); i <= Math.floor((x + radius) * 10); i++) {
      for (let j = Math.floor((z - radius) * 10); j <= Math.floor((z + radius) * 10); j++) {
        const id = i + 10000 * j
        if (!cells.has(id)) cells.set(id, [])
        cells.get(id)!.push(piece)
      }
    }
  }
  occupied.forEach(index)
  const clear = (x: number, z: number, margin: number) => Math.abs(x) <= wide / 2 - margin && Math.abs(z) <= deep / 2 - margin &&
    feet.every(([fx, fz, radius]) => Math.hypot(x - fx, z - fz) > radius + margin)
  function reserve(x: number, z: number, margin: number) {
    if (!clear(x, z, margin)) return false
    const centre = key(x, z)
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const nearby = cells.get(centre + i + 10000 * j)
      if (nearby?.some(([u, v, radius]) => (u - x) ** 2 + (v - z) ** 2 <= (radius + margin) ** 2)) return false
    }
    const piece: Foot = [x, z, margin]
    occupied.push(piece)
    index(piece)
    return true
  }
  // A broom leaves its leavings in heaps: round every foot, and in a few corners it never reaches.
  const heaps: [number, number][] = feet.filter(([x, z]) => Math.abs(x) < wide / 2 && Math.abs(z) < deep / 2).map(([x, z]) => [x, z])
  for (let i = 0; i < 4; i++) heaps.push([(r() - .5) * wide * .75, -deep * (.2 + r() * .2)])
  // A spot in the patch, clear of its edges and of the feet by 'margin'. 'banked' is the share that goes to a heap.
  const spot = (margin = .02, banked = .5): [number, number] | undefined => {
    for (let attempt = 0; attempt < 40; attempt++) {
      let x: number, z: number
      if (r() < banked) {
        const [hx, hz] = one(heaps), a = r() * 6.3, far = margin + .012 + r() * r() * .15
        x = hx + Math.cos(a) * far
        z = hz + Math.sin(a) * far * .7
      } else {
        x = (r() + r() - 1) * (wide / 2 - margin)
        z = -deep / 2 + margin + r() ** 1.6 * (deep - margin * 2)
      }
      if (reserve(x, z, margin)) return [x, z]
    }
  }

  // Reserve space for the larger pieces before scattering grit.
  const knob = layer === 1 && spot(.017)
  if (knob) {
    const [x, z] = knob
    const { shell, socket } = brokenKnob()
    parts.matte.push(shell.translate(x, 0, z))
    put('metal', socket, '#ac8849', x, 0, z, 0, .18)
    shades.push([x, z, .041, .041, 0])
  }
  // Fluff: hair, thread and dust felted into loose tufts against the feet.
  for (let i = 0; i < Math.ceil(count / 18); i++) {
    const place = spot(.028, .95)
    if (!place) continue
    const [x, z] = place, tone = one(['#8a7e68', '#9a917e', '#6d604a'])
    // Short kinked fibres, crowded in the middle and thinning to strays.
    for (let k = 0; k < 34; k++) {
      const a = r() * 6.3, far = r() ** 1.5 * .017
      const from = new T.Vector3(Math.cos(a) * far, .0004 + r() * .004 * (1 - far / .017), Math.sin(a) * far * .7)
      const to = () => from.clone().add(new T.Vector3((r() - .5) * .011, 0, (r() - .5) * .011))
      put('matte', new T.TubeGeometry(new T.CatmullRomCurve3([from, to(), to()]), 4, .00014, 3), tone, x, 0, z, 0, r() * .35)
    }
    shades.push([x, z, .044, .034, 0])
  }

  // Ends of flex, curled as they came off the reel.
  for (let i = 0; i < Math.ceil(count / 70); i++) {
    const place = spot(.06, .3)
    if (!place) continue
    const [x, z] = place, turn = r() * 6.3, radius = .018 + r() * .018, sweep = 2.4 + r() * 2.4
    const points = Array.from({ length: 7 }, (_, k) => {
      const a = turn + k / 6 * sweep, far = radius * (1 + (r() - .5) * .25)
      return new T.Vector3(Math.cos(a) * far, .0026, Math.sin(a) * far)
    })
    const tone = one(['#1b1a18', '#1b1a18', '#7a241b', '#b9b4a2'])
    put('matte', new T.TubeGeometry(new T.CatmullRomCurve3(points), 20, .0024, 7), tone, x, 0, z, 0, r() * .35)
    for (const end of [points[0], points[6]])
      put('metal', length(.012, .0009, .003, 3), '#b86d32', x + end.x, .0017, z + end.z, r() * 6.3)
  }

  // A snarl of bare copper pulled out of a dead winding.
  for (let i = 0; i < Math.ceil(count / 120); i++) {
    const place = spot(.035, .7)
    if (!place) continue
    const [x, z] = place
    const points = Array.from({ length: 26 }, (_, k) => new T.Vector3(
      Math.cos(k * 1.9) * (.006 + r() * .017), .0004 + r() * .006, Math.sin(k * 1.9) * (.006 + r() * .017)))
    put('metal', new T.TubeGeometry(new T.CatmullRomCurve3(points), 160, .00028, 3), '#8c5a30', x, 0, z, 0, r() * .4)
    shades.push([x, z, .05, .05, 0])
  }

  // Cigarette ends, each bent and trodden its own way: stained paper, speckled cork, a black burnt end.
  for (let i = 0; i < Math.ceil(count / 55); i++) {
    const place = spot(.036)
    if (!place) continue
    const [x, z] = place, yaw = r() * 6.3, long = .009 + r() * .022, bend = (r() - .5) * .008, flat = .42 + r() * .3
    const stain = .18 + r() * .4
    const stub = cigarette(long, bend, flat, stain, .0016 + r() * .002, seed + i)
    parts.matte.push(stub.rotateY(yaw).translate(x, 0, z))
    // Ash knocked off it.
    for (let k = 0; k < 14; k++) {
      const far = long + .006 + r() * .016, side = (r() - .5) * .016
      const ax = x + Math.cos(yaw) * far + Math.sin(yaw) * side, az = z - Math.sin(yaw) * far + Math.cos(yaw) * side
      if (reserve(ax, az, .002)) put('matte', new T.TetrahedronGeometry(.0006 + r() * .0012).scale(1, .4, 1), '#8d8980', ax, .0004, az, r() * 6.3, r() * .2)
    }
    // Follow the bent paper instead of centring a single dark spot under it.
    for (let k = 0; k < 5; k++) {
      const u = -.012 + (long + .014) * (k + .5) / 5, v = bend * Math.sin((u + .012) * 90)
      shades.push([x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw), .017, .013, yaw])
    }
  }

  // Spent matches, burnt at the head.
  for (let i = 0; i < Math.ceil(count / 45); i++) {
    const place = spot(.026)
    if (!place) continue
    const [x, z] = place, yaw = r() * 6.3, long = .022 + r() * .018
    put('matte', new T.BoxGeometry(long, .0019, .0021), '#b09566', x, .001, z, yaw)
    put('matte', new T.SphereGeometry(.0017, 7, 5).scale(1.5, .8, .9).translate(long / 2, 0, 0), '#1d1813', x, .0014, z, yaw, 0)
  }

  // Torn job slips, newspaper and wrapping, creased and walked on.
  for (let i = 0; i < Math.ceil(count / 34); i++) {
    const place = spot(.05, .4)
    if (!place) continue
    const [x, z] = place, w = .03 + r() * .046, d = .022 + r() * .034, yaw = r() * 6.3
    sheets.push(paperScrap(w, d, i % 4, r).rotateY(yaw).translate(x, 0, z))
    shades.push([x, z, w * 1.15, d * 1.2, yaw])
  }

  // Dead parts that missed the tin.
  for (let i = 0; i < Math.ceil(count / 90); i++) {
    const first = spot(.019), second = spot(.02)
    if (!first || !second) continue
    const [ax, az] = first, [bx, bz] = second
    resistor(g, ax, 0, az, r() * 6.3, i + seed)
    transistor(g, bx, 0, bz, r() * 6.3)
    shades.push([ax, az, .02, .02, 0], [bx, bz, .018, .018, 0])
  }

  for (let i = 0; i < count; i++) {
    const kind = i % 12
    const place = spot(kind === 5 ? .024 : kind >= 8 ? .007 : .02)
    if (!place) continue
    const [x, z] = place, yaw = r() * 6.3
    if (kind < 3) {
      // A component lead clipped off: tinned wire with a bend in it.
      const long = .012 + r() * .024
      const lead = length(long, .00065, (r() - .5) * .012, 3)
      shadeWire(lead, x, z, yaw)
      put('metal', lead, one(['#c9cbc3', '#a9aba2', '#b87a46']), x, 0, z, yaw)
    } else if (kind < 6) {
      // Insulation pulled off a wire end, a whisker of copper left in some.
      const long = .008 + r() * .016
      const sleeve = length(long, .0017, (r() - .5) * .007)
      shadeWire(sleeve, x, z, yaw)
      put('matte', sleeve, one(insulation), x, 0, z, yaw)
      if (kind === 5) for (const splay of [-.0014, .0012])
        put('metal', length(.011, .0003, splay, 3).translate(long / 2 + .005, .001, splay), '#b86d32', x, 0, z, yaw)
    } else if (kind === 6) {
      // A splash of solder shaken off the iron: a bead with a few flat tongues run out of it.
      const size = .0016 + r() * .0028
      put('metal', new T.SphereGeometry(size, 9, 5).scale(1, .38, .65 + r() * .5), '#a9aba3', x, size * .3, z, yaw, r() * .25)
      for (let k = 0; k < 3; k++) {
        const a = r() * 6.3
        put('metal', new T.SphereGeometry(size * (.3 + r() * .4), 7, 4).scale(1.5, .25, .6).rotateY(-a),
          '#a9aba3', x + Math.cos(a) * size * 1.1, size * .12, z + Math.sin(a) * size * 1.1, 0, r() * .25)
      }
    } else if (kind === 7) {
      // A screw on its side: slotted head, shank and the ridges of its thread.
      const long = .008 + r() * .009
      put('metal', new T.CylinderGeometry(.0034, .0034, .0022, 10).rotateZ(Math.PI / 2), '#8d8a80', x, .0034, z, yaw)
      put('metal', new T.CylinderGeometry(.0006, .0015, long, 7).rotateZ(-Math.PI / 2).translate(long / 2, 0, 0), '#77746a', x, .0034, z, yaw)
      for (let at = .0024; at < long - .002; at += .0016)
        put('metal', new T.TorusGeometry(.0017 - .0009 * at / long, .0003, 3, 8).rotateY(Math.PI / 2).translate(at, 0, 0), '#77746a', x, .0034, z, yaw)
      put('matte', new T.BoxGeometry(.0006, .0052, .0009).translate(-.0014, 0, 0), '#1a1815', x, .0034, z, yaw)
      shades.push([x, z, .009, .011, yaw],
        [x + Math.cos(yaw) * long * .5, z - Math.sin(yaw) * long * .5, long * 1.4, .006, yaw])
    } else if (kind === 8) {
      put('metal', new T.TorusGeometry(.0032 + r() * .002, .0013, 6, 14).rotateX(Math.PI / 2).scale(1, .5, 1),
        one(['#8d8a80', '#94783c', '#5c4a3a']), x, .0007, z)
    } else {
      // Crumbs of broken moulding and plaster.
      const size = .0012 + r() * r() * .0042
      put('matte', new T.DodecahedronGeometry(size).scale(1, .45, .6 + r() * .6), one(['#27211a', '#4a3c2c', '#7a7266', '#17140f']), x, size * .34, z, yaw)
    }
  }

  // Grit: thousands of specks give the floor a tooth, thickest in the heaps.
  for (let i = 0; i < count * 5; i++) {
    const place = spot(.004, .65)
    if (!place) continue
    const [x, z] = place, size = .0004 + r() ** 3 * .0017
    put('matte', new T.TetrahedronGeometry(size).scale(1, .6, 1), one(['#1c1710', '#1c1710', '#3a2f20', '#5c513e', '#8a8172']), x, size * .34, z, r() * 6.3, 0)
  }

  for (const look of ['matte', 'metal'] as const) {
    if (!parts[look].length) continue
    g.add(new T.Mesh(mergeStatic(parts[look]), m[look]))
    parts[look].forEach(part => part.dispose())
  }
  if (sheets.length) g.add(new T.Mesh(mergeStatic(sheets), paperMaterial()))
  sheets.forEach(part => part.dispose())
  // Keep contact shading below the solids, including where two patches meet.
  for (const piece of g.children) piece.position.y += .00055
  g.add(sweepingsFilm(wide, deep, heaps, seed, .00004 + layer * .00004))
  if (shades.length) g.add(sweepingsShadows(shades, .00016 + layer * .00012))
  return g
}
