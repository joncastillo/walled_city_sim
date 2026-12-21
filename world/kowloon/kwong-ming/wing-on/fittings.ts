// Small household wares in metres. Every shell runs from the foot, up the
// outside and back down the inside so its rim is visible at eye level.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { paint, random, rod, type XYZ } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { canvasMap } from '../../../../materials/canvas-map'

type Finish = string | T.Material
const finishes = new Map<string, T.Material>()

// Narrow bands of reflected light, scuffs and tarnish on spun metal.
export function metal(base: string) {
  if (!finishes.has(base)) {
    const r = random(605)
    const map = canvasMap(256, 128, c => {
      c.fillStyle = base
      c.fillRect(0, 0, 256, 128)
      const sheen = c.createLinearGradient(0, 0, 256, 0)
      for (const [i, alpha] of [0, .07, .34, .09, 0, .05, .21, .02, 0].entries())
        sheen.addColorStop(i / 8, 'rgba(255,248,223,' + alpha + ')')
      c.fillStyle = sheen
      c.fillRect(0, 0, 256, 128)
      for (let i = 0; i < 950; i++) {
        c.fillStyle = i % 2 ? '#27201619' : '#ffffff17'
        c.fillRect(r() * 256, r() * 128, 1 + r() ** 4 * 43, .6)
      }
    })
    finishes.set(base, new T.MeshPhongMaterial({ map, shininess: 32, specular: '#605546' }))
  }
  return finishes.get(base)!
}

function place(g: T.Group, name: string, at: XYZ, geo: T.BufferGeometry, finish: Finish) {
  const part = new T.Mesh(geo, typeof finish === 'string' ? paint(finish) : finish)
  part.name = name
  part.position.set(...at)
  g.add(part)
  return part
}

export function soft(g: T.Group, name: string, at: XYZ, size: XYZ, radius: number, finish: Finish) {
  return place(g, name, at, new RoundedBoxGeometry(...size, 1, radius), finish)
}

export function turned(g: T.Group, name: string, at: XYZ, profile: [number, number][], finish: Finish, sides = 20) {
  const points = profile.map(([r, h]) => new T.Vector2(r, h))
  return place(g, name, at, new T.LatheGeometry(points, tier === 'low' ? Math.min(10, sides) : sides), finish)
}

export function bend(g: T.Group, name: string, points: XYZ[], width: number, finish: Finish) {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
  const tube = new T.TubeGeometry(path, points.length * (tier === 'low' ? 2 : 5), width, 8)
  return place(g, name, [0, 0, 0], tube, finish)
}

export function basin(g: T.Group, x: number, y: number, z: number, width: number, finish: Finish) {
  const k = width / .17
  const bowl = turned(g, 'Rolled basin and rim', [x, y, z], [
    [0, -.145], [.09, -.14], [.124, -.112], [.142, -.025], [.143, 0],
    [.167, 0], [.17, .007], [.165, .014], [.137, .014], [.13, .003],
    [.116, -.104], [.086, -.123], [.025, -.132], [0, -.132],
  ], finish, 28)
  bowl.scale.setScalar(k)
  rod(g, [x, y - .132 * k, z], [x, y - .128 * k, z], .024 * k, '#34362f', 14).name = 'Drain'
}

// A cast tap turned towards +Z. Do not let the outlet reach the water.
export function tap(g: T.Group, x: number, y: number, z: number, length: number) {
  const brass = metal('#a1844d')
  turned(g, 'Tap valve', [x, y, z], [
    [0, 0], [.033, 0], [.029, .013], [.016, .02], [.016, .105], [.022, .115],
    [.022, .138], [.013, .147], [.01, .17], [0, .17],
  ], brass, 12)
  bend(g, 'Swan neck', [
    [x, y + .125, z + .016], [x, y + .125, z + .04], [x, y + .185, z + length * .65],
    [x, y + .177, z + length], [x, y + .145, z + length],
  ], .012, brass)
  rod(g, [x, y + .145, z + length], [x, y + .122, z + length], .016, metal('#918878'), 10)
  for (const [dx, dz] of [[.045, 0], [0, .032]])
    rod(g, [x - dx, y + .17, z - dz], [x + dx, y + .17, z + dz], .007, '#8b3728', 8)
}
