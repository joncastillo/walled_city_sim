import { T, place, random, canvasMap } from './kit'
import type { Person } from '../../../../components/characters/people'

// A bobbed cut for the shared girl figure used as a small child, set on while she stands upright so that it then
// travels with the head. Place and turn her before calling this.
export function bobbed(g: T.Group, child: Person) {
  g.add(child.model)
  child.model.updateMatrixWorld(true)
  const scalp = g.worldToLocal(child.bones.head.getWorldPosition(new T.Vector3()))
  const black = new T.MeshStandardMaterial({ roughness: .92, map: canvasMap(128, 128, c => {
    const s = random(19)
    c.fillStyle = '#0d0a09'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 500; i++) {
      c.fillStyle = s() < .8 ? '#1b1411' : '#33261d'
      c.fillRect(s() * 128, s() * 128, 1, 8 + s() * 30)
    }
  }) })
  // An enlarged head takes an enlarged cut.
  const size = child.bones.head.scale.x > 1.15 ? child.bones.head.scale.x : 1
  const bob = place(g, new T.Group(), scalp.x, scalp.y + .066 * size, scalp.z, child.model.rotation.y)
  bob.scale.setScalar(size * (size > 1 ? 1.08 : 1))
  // Straight side locks to the jaw and a full back; the figure's own fringe covers the brow.
  const lock = new T.SphereGeometry(1, 16, 12)
  for (const [x, y, z, w, h, d] of [[-.05, .006, .02, .014, .07, .042], [.05, .006, .02, .014, .07, .042], [0, .008, .036, .056, .078, .034], [0, .056, .012, .062, .036, .066]])
    place(bob, new T.Mesh(lock, black), x, y, z).scale.set(w, h, d)
  bob.updateMatrixWorld(true)
  child.bones.head.attach(bob)
}
