import * as T from 'three'
import { box, random } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { climber } from './climber'

let clay: T.Material | undefined, soil: T.Material | undefined

function planter(g: T.Group, seed: number) {
  // Radius, height and clay shade. Water darkens the foot and collects under the rolled lip.
  const rings = [
    [0, .005, .5], [.055, .005, .6], [.057, 0, .5], [.067, 0, .56], [.07, .003, .67],
    [.071, .012, .71], [.07, .014, .68], [.073, .03, .86], [.082, .078, 1], [.091, .127, .96],
    [.094, .15, .62], [.103, .152, .74], [.107, .155, .94], [.108, .17, 1], [.106, .175, 1.16],
    [.102, .177, 1.22], [.094, .177, 1.08], [.09, .174, .8], [.085, .15, .46],
  ]
  const sides = 48, shape = new T.LatheGeometry(rings.map(([x, y]) => new T.Vector2(x, y)), sides)
  const colors: number[] = [], r = random(seed)
  const streaks = Array.from({ length: sides }, () => r() ** 3)
  for (let i = 0; i <= sides; i++) {
    const runoff = streaks[i % sides]
    for (const [, y, shade] of rings) {
      const wash = y < .152 ? runoff * (.12 + y) : 0
      const salt = y < .031 ? runoff * .12 : 0
      const value = shade * (1 - wash)
      colors.push(value + salt, value + salt * 2, value + salt * 3)
    }
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  clay ??= new T.MeshStandardMaterial({ color: '#a45f40', vertexColors: true, roughness: .88 })
  g.add(new T.Mesh(shape, clay))
  soil ??= new T.MeshLambertMaterial({ color: '#33261b' })
  const earth = new T.Mesh(new T.CircleGeometry(.0849, sides), soil)
  earth.rotation.x = -Math.PI / 2
  earth.position.y = .15
  g.add(earth)
}

// Foot at the origin. The caller leaves clearance between the mounting plates and the wall at +z.
export function trailingPlant(reach: number, seed: number) {
  const g = new T.Group(), iron = aged('#565349')
  planter(g, seed)
  // Two flat straps carry the foot across the gap between the angle irons.
  for (const z of [-.042, .042]) box(g, [0, -.003, z], [.222, .005, .025], iron)
  const back = reach - .009
  for (const x of [-.09, .09]) {
    box(g, [x, -.13, reach - .004], [.045, .26, .008], iron)
    box(g, [x, -.016, (back - .096) / 2], [.019, .02, back + .096], iron)
    // Cut the diagonal flush below the arm and parallel to the wall at the other end.
    const brace = box(g, [x, 0, 0], [.014, .016, back - .08], iron)
    const p = brace.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const high = p.getY(i) > 0
      const front = p.getZ(i) < 0
      p.setXYZ(i, p.getX(i), front ? -.027 : high ? -.213 : -.229, front ? high ? .176 : .08 : back)
    }
    brace.geometry.computeVertexNormals()
  }
  climber(g, seed)
  return g
}
