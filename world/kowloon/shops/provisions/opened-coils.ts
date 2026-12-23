import type * as T from 'three'
import { box, rod, wire } from '../../../../engine/objects'

// One packet has been opened to sell coils singly: a green double coil leans against the stack
// and another burns down on its tin stand. In the shelf's frame, front toward -X, y the shelf top.
export function openedCoils(g: T.Group, y: number) {
  const spiral = (cx: number, cy: number, cz: number, flat: boolean, from = 0) => {
    const points: [number, number, number][] = []
    for (let i = from; i <= 110; i++) {
      const a = i * .2, d = .006 + i * .00036
      points.push(flat ? [cx + Math.cos(a) * d, cy, cz + Math.sin(a) * d] : [cx + (Math.sin(a) * d) * .22, cy + Math.sin(a) * d, cz + Math.cos(a) * d])
    }
    wire(g, points, .0034, '#4c7a3a')
    return points
  }
  spiral(-.168, y + .046, .185, false)
  const lit = spiral(-.14, y + .03, .03, true, 18)
  rod(g, [-.14, y, .03], [-.14, y + .03, .03], .003, '#8a8c84', 6)
  box(g, [-.14, y + .002, .03], [.08, .003, .08], '#8a8c84')
  const [x, ly, z] = lit[lit.length - 1]
  box(g, [x, ly, z], [.008, .008, .008], '#d8d4ca')
  box(g, [x + .006, ly, z + .004], [.006, .006, .006], '#ff7a22')
}
