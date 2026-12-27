import { tag } from '../../../../../engine/tag'
import * as T from 'three'
import { box, rod, wire, type XYZ } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { trunkX, trunkY } from './end-runs'
import { roof, roofShift } from './upper/ascent'
import { homeY, homeCeiling, secondY, firstCeiling, secondCeiling } from './upper/plan'
import { salon } from '../../shops/barber/plan'

export function roomServices(g: T.Group) {
  const galvanized = aged('#817963')
  const conduit = aged('#504c40')
  function route(points: XYZ[], radius = 0.013, finish = conduit) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i]
      tag(rod(g, a, b, radius, finish, 10), finish === galvanized ? 'lane-supply-pipes' : 'lane-conduit')
      if (i < points.length - 1) {
        const joint = new T.Mesh(new T.SphereGeometry(radius * 1.29, 8, 6), finish)
        joint.position.set(...b)
        g.add(tag(joint, finish === galvanized ? 'lane-supply-pipes' : 'lane-conduit'))
      }
    }
  }
  function supply(...points: XYZ[]) {
    route(points, 0.019, galvanized)
  }

  supply([-.814,2.85,1.472],[6.689,2.85,1.472],[6.689,.81,1.472])
  supply([-.814, 2.85, 3.69], [1.449, 2.85, 3.69], [1.449, 0.81, 3.69])
  for (const [side, z] of [
    [1, -3.99],
    [-1, 1.24],
  ]) {
    if (side < 0 && !salon.enabled) continue
    const y = side > 0 ? 2.94 : 2.59
    const x = side > 0 ? 3.5 : -3.34
    route([
      [-trunkX, trunkY, z],
      [side * 1.56, trunkY, z],
      [side * 1.56, y, z],
      [x, y, z],
      [x, side > 0 ? 3 : 2.12, z],
    ])
    supply([-.814, 2.85, z + 0.13], [side > 0 ? 5.54 : -1.82, 2.85, z + 0.13])
  }

  // The shared riser follows the stair wall above the handrail.
  const landing = firstCeiling - 0.14,
    top = secondCeiling - 0.16
  for (const water of [true, false]) {
    const z = water ? -0.19 : -0.26
    const lift = water ? 0 : -0.073
    const start: XYZ = water ? [-.814, 2.85, z] : [-trunkX, trunkY, z]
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
      route([[-8,landing+lift,z],[-8,homeCeiling-.19,z],[-8,homeCeiling-.19,-3.95],
        [-9.15,homeCeiling-.19,-3.95],[-9.15,homeCeiling,-3.95]])
      route([[-8,homeCeiling-.19,-3.95],[-7.92,homeCeiling-.19,-4.31],[-7.92,homeY+1.43,-4.31]])
    }
  }
  const mast = roofShift-40.52
  route([[-8.034,homeY+1.04,-4.5],[-7.95,homeY+.96,-4.64],[-7.95,homeY+1.45,-4.69],
    [-7.95,homeCeiling-.06,-4.69],[-7.95,homeCeiling-.06,-5.99],
    [-7.95,roof.y+.66,-5.99],[mast,roof.y+.66,-5.99],[mast,roof.y+.92,-5.6],
    [mast,roof.y+4.22,-5.6]],.006)
}
