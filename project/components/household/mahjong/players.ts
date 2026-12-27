import * as T from 'three'
import { person } from '../../characters/people'

// Four at the table and one looking on, as the panorama drawing shows them. Same origin as the table, the players
// on its four stools. Call loadPeople and loadCrowd first.
export function mahjongPlayers(seats: [number, number][] = [[0, -.5], [0, .5], [-.5, 0], [.5, 0]]) {
  const g = new T.Group()
  // Align each cast member's seated pose with the .435 m stools and the floor.
  const who = [
    ['elder', '#c49a6a', -.24, 1.26], ['clerk', '#b8704a', -.297, 1.365],
    ['porter', '#d0b088', -.267, 1.312], ['clerk', '#8a8a74', -.297, 1.365],
  ] as const
  for (const [i, [x, z]] of seats.entries()) {
    const [kind, top, height, bend] = who[i % who.length]
    const sitter = person(kind, { top, bottom: '#33332f' })
    const out = new T.Vector2(x, z).normalize(), yaw = Math.atan2(out.x, out.y)
    sitter.model.userData.live = true
    sitter.model.position.set(x, height, z)
    sitter.model.rotation.y = yaw
    g.add(sitter.model)
    const { bones } = sitter
    bones.hipL.rotation.x = bones.hipR.rotation.x = bend
    bones.kneeL.rotation.x = bones.kneeR.rotation.x = -bend
    bones.torso.rotation.x = -.18 - (i % 2) * .12
    bones.head.rotation.x = -.2
    sitter.model.updateMatrixWorld(true)
    for (const [side, across] of [['L', 1], ['R', -1]] as const) {
      sitter.reach(side, g.localToWorld(new T.Vector3(out.x * .26 + across * out.y * .11, .78, out.y * .26 - across * out.x * .11)))
      sitter.close(side, .35)
    }
    sitter.update(0, .5)
  }
  // The neighbour who stands behind to watch.
  const watcher = person('porter', { top: '#c8946a', bottom: '#2c3038' })
  watcher.model.userData.live = true
  watcher.model.position.set(-.55, .005, -.55)
  watcher.model.rotation.y = -Math.PI * 3 / 4
  watcher.bones.head.rotation.x = -.25
  g.add(watcher.model)
  watcher.update(0, .5)
  return g
}
