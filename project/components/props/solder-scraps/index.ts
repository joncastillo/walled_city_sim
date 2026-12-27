import * as T from 'three'
import { mergeStatic } from '../../../../engine/static-batch'
import { random } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'

// What drops round a set while it is soldered: splashes shaken off the iron, ends of cored solder, clipped
// component leads, slips of insulation and spots of burnt rosin flux. True size, in metres.
type Look = 'solder' | 'matte' | 'flux'
let made: Record<Look, T.Material> | undefined
const finishes = () => made ??= {
  solder: new T.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .85 }),
  matte: new T.MeshStandardMaterial({ vertexColors: true, roughness: .65 }),
  // Rosin sets glossy and amber; the paper shows through it.
  flux: new T.MeshStandardMaterial({ vertexColors: true, roughness: .12, transparent: true, opacity: .55, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -3 }),
}

// The patch is wide x deep about (at), turned by yaw. lie gives the height of the surface under a point, so the
// bits follow a creased sheet or step down off its edge. Positions are in the frame of whoever adds the group.
export function solderScraps({ at: [cx, cz], wide, deep, yaw = 0, count, seed, lie }:
  { at: [number, number], wide: number, deep: number, yaw?: number, count: number, seed: number, lie: (x: number, z: number) => number }) {
  const g = new T.Group(), r = random(seed), cos = Math.cos(yaw), sin = Math.sin(yaw)
  const parts: Record<Look, T.BufferGeometry[]> = { solder: [], matte: [], flux: [] }
  const put = (look: Look, geometry: T.BufferGeometry, tone: string, x: number, z: number, turn = 0) => {
    const color = new T.Color(tone), colors = new Float32Array(geometry.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts[look].push(geometry.rotateY(turn).translate(x, lie(x, z), z))
  }
  const run = (points: [number, number, number][], radius: number) =>
    new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), 8, radius, 5)
  const total = tier === 'low' ? count >> 1 : count
  for (let i = 0; i < total; i++) {
    const u = (r() - .5) * wide, v = (r() - .5) * deep, x = cx + u * cos + v * sin, z = cz - u * sin + v * cos
    const turn = r() * 6.3, kind = i % 8
    if (kind < 3) {
      // A splash: a low bead with a ragged rim, sometimes with a smaller one thrown beside it.
      const rad = .0012 + r() * r() * .0032, phase = r() * 6
      const bead = new T.SphereGeometry(rad, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), p = bead.attributes.position
      for (let k = 0; k < p.count; k++) {
        const a = Math.atan2(p.getZ(k), p.getX(k)), out = 1 + .28 * Math.sin(a * 3 + phase) + .16 * Math.sin(a * 5 - phase)
        p.setXYZ(k, p.getX(k) * out, p.getY(k) * .5, p.getZ(k) * out)
      }
      bead.computeVertexNormals()
      put('solder', bead, i % 16 ? '#c2c4bc' : '#8f918a', x, z, turn)
      if (i % 3 === 0) put('solder', new T.SphereGeometry(rad * .35, 6, 3).scale(1, .6, 1), '#c2c4bc', x + Math.cos(turn) * rad * 2.4, z + Math.sin(turn) * rad * 2.4)
    } else if (kind === 3) {
      // An end of cored solder, still with the curl of the reel.
      const long = .012 + r() * .016
      put('solder', run([[-long / 2, .0012, 0], [0, .0012, long * .22], [long / 2, .0012, long * .06], [long * .62, .004, -long * .14]], .0011), '#b4b6ae', x, z, turn)
    } else if (kind < 6) {
      // A lead snipped off a part, bright tinned wire or bare copper.
      const long = .008 + r() * .016
      put('solder', run([[-long / 2, .0006, 0], [0, .0006, 0], [long * .3, .0007, long * .08], [long * .4, .0007, long * .4]], .0005), kind === 4 ? '#d0d2ca' : '#c0804a', x, z, turn)
    } else if (kind === 6) {
      const long = .006 + r() * .009
      put('matte', run([[-long / 2, .0016, 0], [0, .0016, (r() - .5) * .004], [long / 2, .0016, 0]], .0016), ['#8e241b', '#1b1a18', '#c49a24', '#2b4f86'][i % 32 >> 3], x, z, turn)
    } else {
      const rad = .0035 + r() * .007, spot = new T.CircleGeometry(rad, 14).rotateX(-Math.PI / 2), p = spot.attributes.position
      for (let k = 1; k < p.count - 1; k++) {
        const out = .7 + r() * .5
        p.setXYZ(k, p.getX(k) * out, 0, p.getZ(k) * out)
      }
      // Close the rim on itself.
      p.setXYZ(p.count - 1, p.getX(1), 0, p.getZ(1))
      put('flux', spot.translate(0, .0003, 0), i % 16 < 8 ? '#7a4a14' : '#3e2408', x, z, turn)
    }
  }
  for (const look of ['solder', 'matte', 'flux'] as const) {
    if (!parts[look].length) continue
    g.add(new T.Mesh(mergeStatic(parts[look]), finishes()[look]))
    parts[look].forEach(part => part.dispose())
  }
  return g
}
