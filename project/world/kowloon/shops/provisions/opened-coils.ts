import * as T from 'three'
import { box, rod, wire } from '../../../../../engine/objects'

// One packet has been opened to sell coils singly: a green double coil leans against the stack
// and another burns down on its tin stand. In the shelf's frame, front toward -X, y the shelf top.
export function openedCoils(g: T.Group, y: number) {
  // Coils are sold as two arms wound into each other. `arm` picks one, turned half way round.
  const spiral = (cx: number, cy: number, cz: number, flat: boolean, turns: number, arm = 0) => {
    const points: [number, number, number][] = []
    for (let i = 6; i <= turns; i++) {
      const a = i * .2 + arm * Math.PI, d = .004 + i * .00039
      points.push(flat ? [cx + Math.cos(a) * d, cy, cz + Math.sin(a) * d] : [cx + (Math.sin(a) * d) * .22, cy + Math.sin(a) * d, cz + Math.cos(a) * d])
    }
    wire(g, points, .0028, arm ? '#5c8a42' : '#44702f')
    return points
  }
  // The pair on show stands on the shelf, leaning back on the boxes.
  for (const arm of [0, 1]) spiral(-.162, y + .048, .185, false, 108, arm)
  // The lit one has burnt down from the outside to a small heart, its ash lying under where it was.
  const lit = spiral(-.14, y + .032, .03, true, 68)
  rod(g, [-.14, y, .03], [-.14, y + .032, .03], .0022, '#8a8c84', 6)
  rod(g, [-.14, y, .03], [-.14, y + .003, .03], .034, '#8a8c84', 24)
  const [x, ly, z] = lit[lit.length - 1]
  box(g, [x, ly, z], [.007, .006, .007], '#d8d4ca')
  box(g, [x + .005, ly, z + .003], [.0055, .0055, .0055], new T.MeshBasicMaterial({ color: '#ff7a22' }))
  for (let i = 0; i < 26; i++) {
    const a = 14 + i * .21, d = .004 + (a / .2) * .00039
    if (i % 4 === 3) continue
    box(g, [-.14 + Math.cos(a) * d, y + .0045, .03 + Math.sin(a) * d], [.006, .002, .004], i % 3 ? '#b9b4a8' : '#8a857a').rotation.y = -a
  }
}
