import * as T from 'three'
import { box, rod, wire, type XYZ } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { trunkX, trunkY } from './end-runs'
import { front, back, washroomPlan } from './home-plan'
import { firstY, secondY, firstCeiling, secondCeiling } from './upper/plan'
import { salon } from './salon'

export function roomServices(g: T.Group) {
  const galvanized = aged('#817963')
  const conduit = aged('#504c40')
  function route(points: XYZ[], radius = 0.013, finish = conduit) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i]
      rod(g, a, b, radius, finish, 10)
      if (i < points.length - 1) {
        const joint = new T.Mesh(new T.SphereGeometry(radius * 1.29, 8, 6), finish)
        joint.position.set(...b)
        g.add(joint)
      }
    }
  }
  function supply(...points: XYZ[]) {
    route(points, 0.019, galvanized)
  }

  // Take the home branches off the trunks before their final bends.
  const wetZ = (washroomPlan.front + washroomPlan.back) / 2
  supply(
    [1.27, 2.85, 7.94],
    [1.5, 2.85, 7.94],
    [1.5, 2.85, wetZ],
    [2.31, 2.85, wetZ],
    [2.31, 2.85, washroomPlan.back - 0.06],
    [2.31, 0.81, washroomPlan.back - 0.06],
    [2.31, 0.81, washroomPlan.back + 0.02],
  )
  for (const side of [-1, 1]) {
    box(g, [side * trunkX, trunkY, 7.9], [0.09, 0.12, 0.13], conduit)
  }
  route([
    [-trunkX, trunkY, 7.9],
    [-trunkX, trunkY, front - 0.13],
    [-trunkX, 3.06, front - 0.13],
    [-trunkX, 3.06, back - 0.19],
  ])
  for (const z of [front + 1.4, back - 1.44])
    route([
      [-trunkX, 3.06, z],
      [0, 3.06, z],
      [0, 3.1, z],
    ])
  route([
    [trunkX, trunkY, 8],
    [trunkX, trunkY, front + 0.29],
    [trunkX, 3.06, front + 0.29],
    [2.69, 3.06, front + 0.29],
    [2.69, 3.06, wetZ],
    [2.69, 3.1, wetZ],
  ])

  supply([1.27, 2.85, 3.69], [1.449, 2.85, 3.69], [1.449, 0.81, 3.69])
  for (const [side, z] of [
    [1, -3.99],
    [-1, 1.24],
  ]) {
    if (side < 0 && !salon.enabled) continue
    const y = side > 0 ? 2.94 : 2.59
    const x = side > 0 ? 3.5 : -3.34
    route([
      [side * trunkX, trunkY, z],
      [side * 1.56, trunkY, z],
      [side * 1.56, y, z],
      [x, y, z],
      [x, side > 0 ? 3 : 2.12, z],
    ])
    supply([side * 1.27, 2.85, z + 0.13], [side > 0 ? 5.54 : -1.82, 2.85, z + 0.13])
  }

  // The shared riser follows the stair wall above the handrail.
  const landing = firstCeiling - 0.14,
    top = secondCeiling - 0.16
  for (const water of [true, false]) {
    const z = water ? -0.19 : -0.26
    const lift = water ? 0 : -0.073
    const start: XYZ = water ? [-1.27, 2.85, z] : [-trunkX, trunkY, z]
    const points: XYZ[] = [
      start,
      [-1.78, 2.54 + lift, z],
      [-5.86, landing + lift, z],
      [-12.82, landing + lift, z],
      [-16.78, top + lift, z],
    ]
    if (water) {
      supply(...points, [-16.84, top, z], [-16.84, top, 3.08], [-16.84, secondY + 1.21, 3.08])
    } else {
      route([...points, [-18.21, top + lift, z], [-18.21, top + lift, -0.72]])
      route([
        [-8, landing + lift, z],
        [-8, landing + lift, -3.95],
        [-9.15, landing + lift, -3.95],
        [-9.15, firstCeiling, -3.95],
      ])
      route([
        [-8, landing + lift, -3.95],
        [-7.956, landing + lift, -4.31],
        [-7.956, firstY + 1.43, -4.31],
      ])
    }
  }
  box(g, [-7.95, firstY + 1.44, -4.49], [0.055, 0.075, 0.067], conduit)
  wire(
    g,
    [
      [-8.03, firstY + 1, -4.52],
      [-7.99, firstY + 0.91, -4.6],
      [-7.984, firstY + 1.44, -4.49],
    ],
    0.005,
  )
  route(
    [
      [-7.96, firstY + 1.44, -4.49],
      [-7.96, firstCeiling + 0.06, -4.49],
    ],
    0.006,
  )
}
