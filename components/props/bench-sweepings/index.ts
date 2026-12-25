import * as T from 'three'
import { mergeStatic } from '../../../engine/static-batch'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { resistor, transistor } from '../electronic-parts'

// What falls from an electrical repairer's bench and gets trodden about: snipped leads, stripped insulation,
// ends of flex, solder splashes, screws, washers, dead parts, torn paper, cigarette ends and black grit.
// True size, in metres, lying on y = 0 within wide x deep, thickest toward -z (put that side under the bench).
// Materials are shared. The loose bits are one mesh per material; the dead parts are the shared electronic ones.

type Look = 'matte' | 'metal'
let finishes: Record<Look, T.Material> & { grime: T.Material } | undefined
function materials() {
  return finishes ??= {
    matte: new T.MeshStandardMaterial({ vertexColors: true, roughness: .68, side: T.DoubleSide }),
    metal: new T.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .65 }),
    // Black dust and filings ground into the floor, with a few bright crumbs of solder in it.
    grime: new T.MeshStandardMaterial({ roughness: .5, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(512, 512, c => {
      const r = random(5171)
      for (let i = 0; i < 2600; i++) {
        const a = r() * 6.3, d = r() ** .75 * 250, size = .7 + r() ** 3 * 5
        c.fillStyle = i % 29 === 0 ? 'rgba(168,170,160,.8)' : i % 11 === 0 ? `rgba(112,84,52,${.25 + r() * .4})` : `rgba(14,11,8,${.18 + r() * .5})`
        c.beginPath(); c.ellipse(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, size, size * (.3 + r() * .7), r() * 3, 0, 6.3); c.fill()
      }
    }) }),
  }
}

const insulation = ['#8e241b', '#1b1a18', '#c49a24', '#2c6b44', '#d5d0bf', '#2b4f86']

export function benchSweepings(wide: number, deep: number, count: number, seed: number) {
  const g = new T.Group(), r = random(seed), m = materials()
  const parts: Record<Look, T.BufferGeometry[]> = { matte: [], metal: [] }
  const one = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  const put = (look: Look, geometry: T.BufferGeometry, tone: string, x: number, y: number, z: number, yaw = 0) => {
    const color = new T.Color(tone), colors = new Float32Array(geometry.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts[look].push(geometry.rotateY(yaw).translate(x, y, z))
  }
  // A short length lying on the floor, bowed sideways by 'bend'. Open ended, so insulation reads as a sleeve.
  const length = (long: number, radius: number, bend: number, sides = 4) => new T.TubeGeometry(new T.QuadraticBezierCurve3(
    new T.Vector3(-long / 2, radius, 0), new T.Vector3(0, radius, bend), new T.Vector3(long / 2, radius, 0)), 4, radius, sides)
  // A spot in the patch, clear of its edges by 'margin'. Higher powers of r() crowd toward the bench.
  const spot = (margin = .02): [number, number] => [
    (r() + r() - 1) * (wide / 2 - margin), -deep / 2 + margin + r() ** 1.6 * (deep - margin * 2)]

  for (let i = 0; i < count; i++) {
    const [x, z] = spot(), yaw = r() * 6.3, kind = i % 12
    if (kind < 3) {
      // A component lead clipped off: bright tinned wire with a bend in it.
      put('metal', length(.012 + r() * .024, .0006, (r() - .5) * .012, 3), one(['#c9cbc3', '#b9bbb2', '#b87a46']), x, 0, z, yaw)
    } else if (kind < 6) {
      // Insulation pulled off a wire end, a whisker of copper left in some.
      const long = .008 + r() * .016, tone = one(insulation)
      put('matte', length(long, .0017, (r() - .5) * .006), tone, x, 0, z, yaw)
      if (kind === 5) put('metal', length(.012, .0005, .003, 3).translate(long / 2 + .005, .001, 0), '#b86d32', x, 0, z, yaw)
    } else if (kind === 6) {
      // A splash of solder shaken off the iron.
      const drop = new T.SphereGeometry(.0018 + r() * .0028, 7, 4).scale(1, .35, .65 + r() * .5)
      put('metal', drop, '#b4b6ae', x, .0008, z, yaw)
    } else if (kind === 7) {
      // A screw on its side: slotted head and shank.
      const long = .008 + r() * .009
      put('metal', new T.CylinderGeometry(.0034, .0034, .0022, 10).rotateZ(Math.PI / 2), '#8d8a80', x, .0034, z, yaw)
      put('metal', new T.CylinderGeometry(.0006, .0015, long, 7).rotateZ(Math.PI / 2).translate(long / 2, 0, 0), '#77746a', x, .0034, z, yaw)
      put('matte', new T.BoxGeometry(.0025, .0052, .0009), '#1a1815', x, .0034, z, yaw)
    } else if (kind === 8) {
      put('metal', new T.TorusGeometry(.0032 + r() * .002, .0009, 4, 10).rotateX(Math.PI / 2), one(['#8d8a80', '#a88a4a', '#5c4a3a']), x, .001, z)
    } else {
      // Grit and crumbs of broken moulding.
      const size = .0012 + r() * r() * .004
      put('matte', new T.OctahedronGeometry(size).scale(1, .5, .7 + r() * .6), one(['#27211a', '#4a3c2c', '#7a7266', '#17140f']), x, size * .45, z, yaw)
    }
  }

  // Ends of flex, curled as they came off the reel.
  for (let i = 0; i < Math.ceil(count / 70); i++) {
    const [x, z] = spot(.07), turn = r() * 6.3, radius = .02 + r() * .022, sweep = 2.4 + r() * 2.4
    const points = Array.from({ length: 7 }, (_, k) => {
      const a = turn + k / 6 * sweep, far = radius * (1 + (r() - .5) * .25)
      return new T.Vector3(Math.cos(a) * far, .0026, Math.sin(a) * far)
    })
    const tone = one(['#1b1a18', '#1b1a18', '#8e241b', '#d5d0bf'])
    put('matte', new T.TubeGeometry(new T.CatmullRomCurve3(points), 16, .0024, 5), tone, x, 0, z)
    for (const end of [points[0], points[6]])
      put('metal', length(.014, .0009, .003, 3), '#b86d32', x + end.x, .0017, z + end.z, r() * 6.3)
  }

  // Cigarette ends, trodden flat.
  for (let i = 0; i < Math.ceil(count / 55); i++) {
    const [x, z] = spot(.03), yaw = r() * 6.3
    const stub = (long: number, at: number, tone: string) => put('matte',
      new T.CylinderGeometry(.0038, .0038, long, 9).rotateZ(Math.PI / 2).translate(at, 0, 0).scale(1, .65, 1), tone, x, .0025, z, yaw)
    stub(.017, 0, '#d8d2c0')
    stub(.012, .0145, '#b07a3c')
    stub(.0012, -.009, '#2a2622')
  }

  // Torn job slips and wrapping paper, creased, one corner lifting.
  for (let i = 0; i < Math.ceil(count / 40); i++) {
    const [x, z] = spot(.055), w = .028 + r() * .05, d = .022 + r() * .035, phase = r() * 6
    const sheet = new T.PlaneGeometry(w, d, 6, 5).rotateX(-Math.PI / 2), at = sheet.attributes.position
    for (let k = 0; k < at.count; k++) {
      const u = at.getX(k) / w, v = at.getZ(k) / d, edge = Math.abs(u) > .45 || Math.abs(v) > .45
      const torn = edge ? .78 + r() * .22 : 1
      at.setXYZ(k, u * w * torn, .0012 + Math.abs(Math.sin(u * 11 + v * 7 + phase)) * .002 + Math.max(0, u + v - .6) * .02, v * d * torn)
    }
    sheet.computeVertexNormals()
    put('matte', sheet, one(['#b9ae91', '#a9a08a', '#94784f', '#c2bcaa']), x, 0, z, r() * 6.3)
  }

  // A cracked tuning knob: ribbed brown moulding with its pale pointer line.
  const [kx, kz] = spot(.06)
  put('matte', new T.CylinderGeometry(.013, .015, .011, 18, 1, false, .7, 5.3), '#3a2416', kx, .0055, kz)
  put('matte', new T.BoxGeometry(.01, .0008, .0016), '#cfc6ac', kx + .006, .0114, kz)
  // Dead parts that missed the tin.
  for (let i = 0; i < Math.ceil(count / 90); i++) {
    const [ax, az] = spot(.04), [bx, bz] = spot(.04)
    resistor(g, ax, 0, az, r() * 6.3, i + seed)
    transistor(g, bx, 0, bz, r() * 6.3)
  }

  for (const look of ['matte', 'metal'] as const) {
    g.add(new T.Mesh(mergeStatic(parts[look]), m[look]))
    parts[look].forEach(part => part.dispose())
  }
  const film = new T.Mesh(new T.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2), m.grime)
  film.position.y = .0004
  g.add(film)
  return g
}
