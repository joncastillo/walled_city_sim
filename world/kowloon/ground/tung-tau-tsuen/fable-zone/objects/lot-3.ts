import * as T from 'three'
import { zone } from '../plan'

// Placeholder: a plain rendered front, 10 storeys. To be built by a Fable worker from the brief in ../plan.ts.
export function build() {
  const g = new T.Group(), high = 10 * zone.storey + 3.2
  const wall = new T.Mesh(new T.BoxGeometry(zone.lotWidth, high, 8), new T.MeshLambertMaterial({ color: '#8f887a' }))
  wall.position.set(zone.lotWidth / 2, high / 2, 4)
  g.add(wall)
  return g
}
