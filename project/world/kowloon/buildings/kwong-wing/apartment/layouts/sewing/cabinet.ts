import * as T from 'three'
import { rod } from '../../../../../../../../engine/objects'
import { crt } from '../../../../../../../components/household/crt'
import { lacquer, scuffs, softBox } from '../../../../../../../components/household/worn-kit'
import { markCondition } from '../../../../../../../materials/condition'
import { conditionFor } from '../../../../../condition'

// 1C, item 18. Local +Z faces the room. The layout sinks the origin 20 mm.
export function sewingCabinet(g: T.Object3D, seed: number) {
  const walnut = lacquer('#956344', .48)
  const veneer = lacquer('#bd895f', .56)
  const edge = lacquer('#ac7851', .33)
  const base = lacquer('#634536', .69)
  const brass = new T.MeshStandardMaterial({
    color: '#b58a52', metalness: .54, roughness: .48, map: scuffs(),
  })
  const polished = new T.MeshStandardMaterial({
    color: '#d0a366', metalness: .55, roughness: .29, map: scuffs(),
  })

  // A recessed kick board and a narrow lip under the overhanging top.
  softBox(g, [0, .046, .194], [.594, .05, .338], base)
  softBox(g, [0, .084, .208], [.644, .025, .396], walnut)
  softBox(g, [0, .347, .203], [.642, .5, .386], walnut)
  softBox(g, [0, .603, .21], [.65, .011, .402], base, .002)
  softBox(g, [0, .6245, .224], [.66, .031, .436], edge, .006)

  for (const side of [-1, 1]) {
    const x = side * .159
    // The field sits inside the opening, 6 mm behind the frame.
    softBox(g, [x, .347, .404], [.237, .398, .013], veneer, .003)
    for (const end of [-1, 1]) {
      softBox(g, [x + end * .138, .347, .407], [.037, .49, .019], walnut, .002)
      softBox(g, [x, .347 + end * .2225, .407], [.238, .044, .019], walnut, .002)
      const y = .347 + end * .175
      rod(g, [side * .321, y - .021, .407], [side * .321, y + .021, .407], .004, brass)
    }

    // Dark backplates and rubbed brass grips with finger clearance behind.
    const pull = side * .021
    for (const y of [.346, .412]) {
      rod(g, [pull, y, .417], [pull, y, .42], .009, brass, 16)
      rod(g, [pull, y, .4204], [pull, y, .438], .004, brass)
    }
    softBox(g, [pull, .379, .4435], [.011, .086, .01], polished, .004)
  }

  // Keep the portable set's original screen proportions and rest its feet on the lid.
  const condition = conditionFor(seed, 'home')
  const set = crt(seed, condition)
  markCondition(g, condition, set.userData.intentionalDamage)
  set.position.set(0, .6405, .245)
  g.add(set)

  const tin = new T.MeshStandardMaterial({ color: '#b5ac97', map: scuffs(), roughness: .39, metalness: .48 })
  for (const [i, color] of ['#8d3727', '#ded5bd', '#617552'].entries()) {
    const x = [.282, .273, .287][i], z = .16 + i * .078
    const paint = new T.MeshStandardMaterial({ color, map: scuffs(), roughness: .55 })
    rod(g, [x, .6405, z], [x, .643, z], .027, tin, 20)
    rod(g, [x, .6434, z], [x, .718, z], .026, paint, 20)
    rod(g, [x, .7184, z], [x, .727, z], .027, tin, 20)
    rod(g, [x, .7274, z], [x, .729, z], .023, paint, 20)
  }
}
