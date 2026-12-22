import * as T from 'three'
import { box, rod, type XYZ } from '../../../../../../engine/objects'
import { tier } from '../../../../../../engine/quality'
import { floorY, landingHood, stair } from '../../plan'

// P38. The two pipes turn under the half landing. The smaller lines sit
// together on the same hangers. Their routes into the slab are inferred.
export function landingRack(g: T.Group, iron: T.Material, steel: T.Material, zinc: T.Material) {
  const { landing, turn, divide, end } = stair
  const half = landingHood.floor, ceiling = floorY(2) - .2
  const fall = (floorY(2) - half) / (turn - landing)
  const pitch = Math.atan(fall), cosine = Math.cos(pitch)
  const soffit = (x: number) => half - .22 + (turn - x) * fall
  const drop = .12, flat = half - .355
  const simple = tier === 'low'

  // Measure down at right angles to the concrete. All diameters touch
  // the upper edge of each saddle on both the slope and the level run.
  function saddle(x: number, roof: number, depth: number, angle: number) {
    const at = (d: number, z: number): XYZ =>
      [x - Math.sin(angle) * d, roof - Math.cos(angle) * d, divide + z]
    box(g, at(depth + .009, .258), [.032, .018, .37], iron).rotation.z = -angle
    for (const z of [.089, .427]) {
      rod(g, at(0, z), at(depth, z), .006, steel, 8)
      rod(g, at(0, z), at(.009, z), .014, iron, 10)
    }

    // Separate U bolts hold the pipes. A flat keeper spans the smaller lines.
    for (const [z, r] of [[.152, .034], [.225, .021]]) {
      const crown = new T.Mesh(new T.TorusGeometry(r + .003, .003, 5, simple ? 6 : 10, Math.PI), steel)
      crown.rotation.set(0, Math.PI / 2, -angle, 'ZYX')
      crown.position.set(...at(depth - r, z))
      g.add(crown)
      for (const side of [-1, 1]) {
        const leg = z + side * (r + .003)
        rod(g, at(depth - r, leg), at(depth, leg), .003, steel, 6)
        if (!simple) rod(g, at(depth + .018, leg), at(depth + .024, leg), .006, steel, 6)
      }
    }
    for (const z of [.266, .38])
      box(g, at(depth - .008, z), [.021, .016, .004], steel).rotation.z = -angle
    box(g, at(depth - .018, .323), [.021, .004, .118], steel).rotation.z = -angle
  }
  for (const t of [.24, .75]) {
    const x = landing + (turn - landing) * t
    saddle(x, soffit(x), drop, pitch)
  }
  saddle((turn + end) / 2, half - .18, half - .18 - flat, 0)

  const lines: [number, number, T.Material][] = [
    [.152, .034, zinc], [.225, .021, zinc],
    [.278, .008, iron], [.297, .008, steel], [.316, .008, iron],
    [.354, .006, steel], [.37, .006, iron],
  ]
  for (const [offset, r, finish] of lines) {
    const z = divide + offset, level = flat + r
    const line = (x: number): XYZ => [x, soffit(x) - (drop - r) / cosine, z]
    const corner = turn + (line(turn)[1] - level) / fall
    const top = landing - .1, start = landing + .02
    const sides = simple ? 6 : r > .01 ? 12 : 8
    const bend = (a: XYZ, b: XYZ, c: XYZ) => {
      const path = new T.QuadraticBezierCurve3(new T.Vector3(...a), new T.Vector3(...b), new T.Vector3(...c))
      const geometry = new T.TubeGeometry(path, 5, r, sides)
      const uv = geometry.attributes.uv, tile = finish.userData.grain
      const length = path.getLength()
      if (tile) for (let i = 0; i < uv.count; i++)
        uv.setXY(i, uv.getX(i) * length / tile, uv.getY(i) * 2 * Math.PI * r / tile)
      g.add(new T.Mesh(geometry, finish))
    }
    const low = corner - .08, across = corner + .08
    bend([top, ceiling, z], line(top), line(start))
    rod(g, line(start), line(low), r, finish, sides).rotateY(Math.PI / 2)
    bend(line(low), [corner, level, z], [across, level, z])
    rod(g, [across, level, z], [end, level, z], r, finish, sides).rotateY(Math.PI / 2)
    if (r < .01) continue
    rod(g, [top, ceiling - .015, z], [top, ceiling, z], r + .01, iron, 12)
    rod(g, [end - .023, level, z], [end, level, z], r + .01, iron, 12)
    // Sleeve unions sit clear of the bearings. The hex ends are wrench flats.
    const collar = (x: number) => {
      const at = (d: number) => line(x + d * cosine)
      rod(g, at(-.024), at(.024), r + .005, steel, sides)
      for (const sign of [-1, 1])
        rod(g, at(sign * .024), at(sign * .037), r + .01, iron, 6)
    }
    for (const x of [start + .042, landing + (r > .03 ? .94 : 1.14), low - .042]) collar(x)
  }
}
