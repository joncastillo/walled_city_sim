import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random, wire, type XYZ } from '../../../../engine/objects'

// The tarred board above the fuse boxes: rubber cables climbing from the boxes, slack between porcelain cleats.
// Uses the bay's own coordinates, on a wall at z = 0.
export function cableBoard(o: T.Object3D, seed: number) {
  const map = canvasMap(128, 320, c => {
    const r = random(seed)
    c.fillStyle = '#4a3c2e'; c.fillRect(0, 0, 128, 320)
    for (let i = 0; i < 80; i++) { c.fillStyle = i % 3 ? 'rgba(20,14,8,.35)' : 'rgba(140,116,84,.2)'; c.fillRect(r() * 128, r() * 320, 1 + r() * 2, 20 + r() * 120) }
    // Dust lies pale along the head and in the grain.
    for (let i = 0; i < 1600; i++) { c.fillStyle = 'rgba(168,156,128,.3)'; c.fillRect(r() * 128, r() * r() * 320, 1 + r() * 2, 1) }
  })
  const board = new T.Mesh(new T.BoxGeometry(.12, .3, .012), new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: .8 }))
  board.position.set(.364, .34, .006)
  o.add(board)
  const runs: [string, number, XYZ[]][] = [
    ['#4a443d', .0048, [[.355, .166, .042], [.33, .215, .022], [.326, .3, .019], [.334, .385, .023], [.326, .47, .019], [.327, .72, .019]]],
    ['#6a675e', .0036, [[.364, .166, .042], [.352, .23, .02], [.35, .3, .019], [.341, .39, .018], [.35, .47, .019], [.346, .72, .018]]],
    // Tapped off later, and left to hang in a slack loop.
    ['#70392a', .003, [[.368, .166, .042], [.392, .22, .024], [.377, .3, .019], [.405, .37, .024], [.374, .47, .019], [.37, .72, .018]]],
  ]
  for (const [color, radius, points] of runs) wire(o, points, radius, color)
  const porcelain = new T.MeshStandardMaterial({ color: '#8f8875', roughness: .3 })
  const screw = new T.MeshStandardMaterial({ color: '#5a4a38', roughness: .5, metalness: .6 })
  for (const y of [.3, .47]) {
    const cleat = new T.Mesh(new T.BoxGeometry(.066, .012, .016), porcelain)
    cleat.position.set(.349, y, .018)
    o.add(cleat)
    for (const x of [.317, .362]) {
      const head = new T.Mesh(new T.SphereGeometry(.0034, 8, 6), screw)
      head.position.set(x, y, .026); head.scale.z = .5
      o.add(head)
    }
  }
}
