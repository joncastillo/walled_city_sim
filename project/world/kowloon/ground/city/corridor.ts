import * as T from 'three'
import { local } from '../../survey/map'
import survey from './data/corridor-survey.json'

// Least-squares fit of the four published Yi Hok corners to the resident plan.
// Keep the marked source coordinates with the preview so it can be refitted.
const transform = [
  [.5140359, -.1543499],
  [.1506686, .4693465],
  [100.368713, 166.033548],
] as const

export function corridorPoint([u, v]: number[]) {
  return local([
    transform[0][0] * u + transform[1][0] * v + transform[2][0],
    transform[0][1] * u + transform[1][1] * v + transform[2][1],
  ])
}

export function surveyedCorridor() {
  const root = new T.Group()
  root.name = '1992 surveyed corridor preview'
  const { floorM, clearWidthM, clearHeightM } = survey.preview
  const floor = new T.MeshBasicMaterial({
    color: 0x4aadba, transparent: true, opacity: .25, depthTest: false, depthWrite: false, fog: false,
  })
  const frame = new T.LineBasicMaterial({
    color: 0xbff2f7, transparent: true, opacity: .85, depthTest: false, depthWrite: false, fog: false,
  })
  for (const path of survey.paths) {
    const points = path.line.map(corridorPoint)
    for (let i = 1; i < points.length; i++) {
      const { x, z } = points[i - 1], next = points[i]
      const dx = next.x - x, dz = next.z - z
      const run = Math.hypot(dx, dz)
      const segment = new T.Group()
      segment.name = path.id
      segment.position.set(x + dx / 2, floorM, z + dz / 2)
      segment.rotation.y = Math.atan2(dx, dz)
      const deck = new T.Mesh(new T.BoxGeometry(clearWidthM, .12, run), floor)
      deck.position.y = -.06
      deck.renderOrder = 20
      const shell = new T.BoxGeometry(clearWidthM, clearHeightM, run)
      const edges = new T.LineSegments(new T.EdgesGeometry(shell), frame)
      shell.dispose()
      edges.position.y = clearHeightM / 2
      edges.renderOrder = 21
      segment.add(deck, edges)
      root.add(segment)
    }
  }
  return root
}
