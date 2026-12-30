import { Vector3 } from 'three'
import type { Person } from '../../../../components/characters/people'
import { block, either, HAND_SHAPES, mixShapes, rod, type Solid } from '../../../../components/characters/people/hand'
import { clasp, lay, loose } from '../../../../components/characters/people/holds'

// Radius and height in metres, from the crown to the turned lip.
export const bowlProfile = [[0, .09], [.05, .085], [.085, .06], [.1, 0], [.108, 0]]

// A fingertip above the bench sees the outside of the inverted bowl. Measure
// to the nearest point on its section, including the corners between slopes.
export function bowlSurface(base: Vector3): Solid {
  const section = bowlProfile.map(([r, h]) => new Vector3(r, h, 0))
  const edges = section.slice(1).map((end, i) => rod(section[i], end, 0))
  const sample = new Vector3()
  return p => {
    const radius = Math.hypot(p.x - base.x, p.z - base.z), height = p.y - base.y
    sample.set(radius, height, 0)
    let distance = height // The bench continues beyond the lip.
    for (const [i, edge] of edges.entries()) {
      const a = section[i], b = section[i + 1]
      const inside = radius >= a.x && radius <= b.x && (height - a.y) * (b.x - a.x) < (radius - a.x) * (b.y - a.y)
      if (inside) return -edge(sample)
      distance = Math.min(distance, edge(sample))
    }
    return distance
  }
}

// Pose before the shop halves are moved apart, while shop and world axes coincide.
export function smithHands(man: Person, x: number, back: number, second: boolean) {
  // Press down across the stock. Only the fingers beyond the anvil can hook underneath.
  const stock = rod(new Vector3(x - .34, .73, back + .5), new Vector3(x - .1, .73, back + .5), .035)
  const anvil = block(new Vector3(x - .22, .69, back + .5), new Vector3(.1, .055, .06))
  const across = new Vector3(second ? .12 : -.08, 0, -1)
  lay(man, 'L', new Vector3(x - (second ? .16 : .18), .765, back + .5), new Vector3(0, 1, 0), across,
    { solid: either(stock, anvil), shape: HAND_SHAPES.wrapThick })

  // Rest on the near slope with the longer fingers reaching across the crown.
  const base = new Vector3(x + .14, .635, back + .54)
  const [radius, height] = bowlProfile[1]
  const slope = (bowlProfile[0][1] - height) / radius
  const offset = second ? .041 : .034
  const palm = base.clone().add(new Vector3(0, height + (radius - offset) * slope, offset))
  lay(man, 'R', palm, new Vector3(0, 1, slope), new Vector3(second ? -.32 : -.14, 0, -1),
    { solid: bowlSurface(base), shape: mixShapes(HAND_SHAPES.flat, HAND_SHAPES.bowl, .45) })
}

export function ropeHands(hauler: Person, top: Vector3, bottom: Vector3, radius: number) {
  const rope = rod(bottom, top, radius)
  for (const [side, y] of [['L', 1.24], ['R', 1.05]] as const) {
    const elbow = new Vector3(side === 'L' ? -.5 : .5, -1, .2)
    const grip = clasp(hauler, side, top.clone().setY(y), new Vector3(0, 1, 0), radius, { elbow })
    // Wrist limits can turn the fist away from the rope. Close on the fixed
    // line through both hands, even when it runs obliquely across the palm.
    const hand = hauler.bones[`hand${side}`], world = new Vector3()
    hand.updateWorldMatrix(true, false)
    const scale = hand.getWorldScale(new Vector3()).x
    const line: Solid = p => rope(world.copy(p).applyMatrix4(hand.matrixWorld)) / scale
    hauler.shape(side, hauler.wrap(side, line, { most: 'wrapThin', free: grip }))
  }
}

export function loftHands(who: Person, seated: boolean) {
  // The seated man's extended hands hang more open than the porter's.
  for (const side of ['L', 'R'] as const) {
    const relaxed = loose((seated ? 8 : 3) + (side === 'L' ? 0 : 2.3))
    const open = seated ? HAND_SHAPES.flatCarry : HAND_SHAPES.flat
    who.shape(side, mixShapes(open, relaxed, (seated ? .47 : .85) + (side === 'L' ? .12 : 0)))
  }
}
