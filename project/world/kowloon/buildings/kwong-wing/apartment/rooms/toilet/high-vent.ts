import * as T from 'three'
import { rod } from '../../../../../../../../engine/objects'
import { chipped, softBox } from '../../../../../../../components/household/worn-kit'
import { metal } from '../../../../../../../components/household/fittings'

// U15 records two high vents. Keep the existing five bars and footprint.
// The blade pitch and painted steel surround are estimates for 1B.
export function highVent(parent: T.Group, wall: number, centre: number, z: number) {
  const vent = new T.Group()
  vent.name = 'High washroom vent'
  vent.position.set(wall, centre, z)
  parent.add(vent)

  const enamel = chipped('#77786b')
  const sill = chipped('#605b4d')
  const head = metal('#615c4e')
  // Leave the corridor wall intact. Set the dark throat behind the blades.
  softBox(vent, [.002, 0, 0], [.003, .179, .199], chipped('#20221f'), .0006, .23)
  for (const side of [-1, 1]) {
    softBox(vent, [.018, 0, side * .094], [.028, .18, .012], enamel, .0012, .21)
    softBox(vent, [.018, side * .084, 0], [.028, .012, .175], side < 0 ? sill : enamel, .0012, .21)
    for (const h of [-.072, .072]) {
      const at = side * .094
      rod(vent, [.0323, h, at], [.034, h, at], .0036, head, 10)
    }
  }
  // Tip the lips down into the room. The inlet valve starts 47 mm off
  // the wall, beyond the front of the frame even at the first vent.
  for (let i = -2; i <= 2; i++) {
    const blade = softBox(vent, [.018, i * .03, 0], [.034, .0024, .175], enamel, .0008, .21)
    blade.rotation.z = -.84
  }

  // Sample different strips of the chipped paint on each blade and jamb.
  for (const part of vent.children) {
    if (!(part instanceof T.Mesh) || part.material === head) continue
    const uv = part.geometry.attributes.uv
    const offset = z + part.position.z + part.position.y * .61
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 2 + offset / .105)
    }
  }
}
