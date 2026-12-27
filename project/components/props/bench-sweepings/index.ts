import * as T from 'three'
import { mergeStatic } from '../../../../engine/static-batch'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { resistor, transistor } from '../electronic-parts'
import { sweepingsFilm, sweepingsShadows, type Shade } from './dirt'
import { paperMaterial, paperScrap } from './paper'

// What falls from an electrical repairer's bench and gets trodden about: snipped leads, stripped insulation,
// ends of flex, solder splashes, screws, washers, dead parts, torn paper, cigarette ends, fluff and black grit.
// True size, in metres, lying on y = 0 within wide x deep, thickest toward -z (put that side under the bench).
// feet are [x, z, radius] of whatever stands in the patch: nothing lies inside one, and dirt banks up round it.
// layer lifts the two flat sheets of dirt, so patches that overlap never share a plane.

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

export function benchSweepings(wide: number, deep: number, count: number, seed: number, feet: Foot[] = [], layer = 0) {
  const g = new T.Group(), r = random(seed), m = materials()
  const parts: Record<Look, T.BufferGeometry[]> = { matte: [], metal: [] }, sheets: T.BufferGeometry[] = [], shades: Shade[] = []
  const one = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  // Everything on the floor has been walked on: each piece is dulled toward the floor's grime by its own amount.
  const put = (look: Look, geometry: T.BufferGeometry, tone: string, x: number, y: number, z: number, yaw = 0, soil = r() * .5) => {
    const color = new T.Color(tone).lerp(dirt, soil), colors = new Float32Array(geometry.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts[look].push(geometry.rotateY(yaw).translate(x, y, z))
  }
  // A short length lying on the floor, bowed sideways by 'bend'. Open ended, so insulation reads as a sleeve.
  const length = (long: number, radius: number, bend: number, sides = 5) => new T.TubeGeometry(new T.QuadraticBezierCurve3(
    new T.Vector3(-long / 2, radius, 0), new T.Vector3(0, radius, bend), new T.Vector3(long / 2, radius, 0)), 5, radius, sides)

  const clear = (x: number, z: number, margin: number) => Math.abs(x) <= wide / 2 - margin && Math.abs(z) <= deep / 2 - margin &&
    feet.every(([fx, fz, radius]) => Math.hypot(x - fx, z - fz) > radius + margin)
  // A broom leaves its leavings in heaps: round every foot, and in a few corners it never reaches.
  const heaps: [number, number][] = feet.filter(([x, z]) => Math.abs(x) < wide / 2 && Math.abs(z) < deep / 2).map(([x, z]) => [x, z])
  for (let i = 0; i < 4; i++) heaps.push([(r() - .5) * wide * .75, -deep * (.2 + r() * .2)])
  // A spot in the patch, clear of its edges and of the feet by 'margin'. 'banked' is the share that goes to a heap.
  const spot = (margin = .02, banked = .5): [number, number] => {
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
      if (clear(x, z, margin)) return [x, z]
    }
    // The middle of the back edge lies between the feet.
    return [wide * .12, -deep / 2 + margin]
  }

  for (let i = 0; i < count; i++) {
    const [x, z] = spot(), yaw = r() * 6.3, kind = i % 12
    if (kind < 3) {
      // A component lead clipped off: tinned wire with a bend in it.
      put('metal', length(.012 + r() * .024, .00065, (r() - .5) * .012, 3), one(['#c9cbc3', '#a9aba2', '#b87a46']), x, 0, z, yaw)
    } else if (kind < 6) {
      // Insulation pulled off a wire end, a whisker of copper left in some.
      const long = .008 + r() * .016
      put('matte', length(long, .0017, (r() - .5) * .007), one(insulation), x, 0, z, yaw)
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
      shades.push([x, z, long + .01, .012, yaw])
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
    const [x, z] = spot(.004, .65), size = .0004 + r() ** 3 * .0017
    put('matte', new T.TetrahedronGeometry(size).scale(1, .6, 1), one(['#1c1710', '#1c1710', '#3a2f20', '#5c513e', '#8a8172']), x, size * .34, z, r() * 6.3, 0)
  }

  // Fluff: hair, thread and dust felted into loose tufts against the feet.
  for (let i = 0; i < Math.ceil(count / 18); i++) {
    const [x, z] = spot(.022, .95), tone = one(['#8a7e68', '#9a917e', '#6d604a'])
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
    const [x, z] = spot(.06, .3), turn = r() * 6.3, radius = .018 + r() * .018, sweep = 2.4 + r() * 2.4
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
    const [x, z] = spot(.035, .7)
    const points = Array.from({ length: 26 }, (_, k) => new T.Vector3(
      Math.cos(k * 1.9) * (.006 + r() * .017), .0004 + r() * .006, Math.sin(k * 1.9) * (.006 + r() * .017)))
    put('metal', new T.TubeGeometry(new T.CatmullRomCurve3(points), 160, .00028, 3), '#8c5a30', x, 0, z, 0, r() * .4)
    shades.push([x, z, .05, .05, 0])
  }

  // Cigarette ends, each bent and trodden its own way: stained paper, speckled cork, a black burnt end.
  for (let i = 0; i < Math.ceil(count / 55); i++) {
    const [x, z] = spot(.026), yaw = r() * 6.3, long = .009 + r() * .022, bend = (r() - .5) * .008, flat = .42 + r() * .3
    const stain = .18 + r() * .4
    const stub = (from: number, to: number, tone: string, soil: number) => {
      const shape = new T.CylinderGeometry(.0039, .0039, to - from, 10, 6).rotateZ(Math.PI / 2).translate((from + to) / 2, 0, 0)
      const at = shape.attributes.position
      for (let k = 0; k < at.count; k++) {
        const u = at.getX(k), trod = Math.max(0, 1 - Math.abs(u - long * .5) / .009)
        at.setXYZ(k, u, at.getY(k) * flat * (1 - trod * .35), at.getZ(k) * (1.12 + trod * .3) + bend * Math.sin((u + .012) * 90))
      }
      shape.computeVertexNormals()
      put('matte', shape, tone, x, .0039 * flat, z, yaw, soil)
    }
    stub(-.012, 0, '#a8763c', stain)
    stub(0, long, '#bcb298', stain)
    stub(long, long + .0016 + r() * .002, '#3a352e', 0)
    // Ash knocked off it.
    for (let k = 0; k < 14; k++) {
      const far = long + .006 + r() * .016, side = (r() - .5) * .016
      const ax = x + Math.cos(yaw) * far + Math.sin(yaw) * side, az = z - Math.sin(yaw) * far + Math.cos(yaw) * side
      if (clear(ax, az, .002)) put('matte', new T.TetrahedronGeometry(.0006 + r() * .0012).scale(1, .4, 1), '#8d8980', ax, .0004, az, r() * 6.3, r() * .2)
    }
    shades.push([x + Math.cos(yaw) * long * .3, z - Math.sin(yaw) * long * .3, long + .022, .014, yaw])
  }

  // Spent matches, burnt at the head.
  for (let i = 0; i < Math.ceil(count / 45); i++) {
    const [x, z] = spot(.026), yaw = r() * 6.3, long = .022 + r() * .018
    put('matte', new T.BoxGeometry(long, .0019, .0021), '#b09566', x, .001, z, yaw)
    put('matte', new T.SphereGeometry(.0017, 7, 5).scale(1.5, .8, .9).translate(long / 2, 0, 0), '#1d1813', x, .0014, z, yaw, 0)
  }

  // Torn job slips, newspaper and wrapping, creased and walked on.
  for (let i = 0; i < Math.ceil(count / 34); i++) {
    const [x, z] = spot(.05, .4), w = .03 + r() * .046, d = .022 + r() * .034, yaw = r() * 6.3
    sheets.push(paperScrap(w, d, i % 4, r).rotateY(yaw).translate(x, .0014 + i * .00022, z))
    shades.push([x, z, w * 1.15, d * 1.2, yaw])
  }

  // One cracked tuning knob, in the second patch only: ribbed brown moulding, its pale pointer line and brass insert.
  if (layer === 1) {
    const [kx, kz] = spot(.03)
    put('matte', new T.CylinderGeometry(.013, .015, .011, 28, 1, false, .7, 5.3), '#3a2416', kx, .0055, kz, 0, .15)
    for (let i = 0; i < 20; i++) {
      const a = .8 + i * .26
      put('matte', new T.BoxGeometry(.0012, .009, .0012), '#2c1b10', kx + Math.sin(a) * .0142, .0048, kz + Math.cos(a) * .0142, a, .1)
  }
    put('metal', new T.CylinderGeometry(.0042, .0042, .0006, 14), '#94783c', kx, .0114, kz)
    put('matte', new T.BoxGeometry(.0075, .0006, .0016), '#cfc6ac', kx + .0085, .0113, kz)
    shades.push([kx, kz, .046, .046, 0])
  }
  // Dead parts that missed the tin.
  for (let i = 0; i < Math.ceil(count / 90); i++) {
    const [ax, az] = spot(.03), [bx, bz] = spot(.03)
    resistor(g, ax, 0, az, r() * 6.3, i + seed)
    transistor(g, bx, 0, bz, r() * 6.3)
    shades.push([ax, az, .02, .02, 0], [bx, bz, .018, .018, 0])
  }

  for (const look of ['matte', 'metal'] as const) {
    g.add(new T.Mesh(mergeStatic(parts[look]), m[look]))
    parts[look].forEach(part => part.dispose())
  }
  g.add(new T.Mesh(mergeStatic(sheets), paperMaterial()))
  sheets.forEach(part => part.dispose())
  g.add(sweepingsFilm(wide, deep, heaps, seed, .0003 + layer * .0002), sweepingsShadows(shades, .00095 + layer * .00004))
  return g
}
