// The clinic's ceiling fan is the shared three blade fan (components/household/ceiling-fan), with its wear, flex and
// pull chain, on a short rod so that the blades clear the doctor's head. The drawing shows a fan here.
import * as T from 'three'
import { ceilingFan } from '../ceiling-fan'

const ceiling = 2.52
let lit: T.MeshStandardMaterial | undefined

// The blades turn, so no baked light reaches them and their undersides went black. Give these the little light that
// comes back up off the walls and floor, in their own picture, without changing the fans elsewhere.
function bounced(vane: T.MeshStandardMaterial) {
  if (lit) return lit
  lit = vane.clone()
  lit.emissive.set('#ffffff')
  lit.emissiveMap = vane.map
  lit.emissiveIntensity = .03
  return lit
}

export function fan() {
  const g = new T.Group(), made = ceilingFan(.2, 1.9, 2.4)
  made.position.y = ceiling
  made.traverse(o => { if (o instanceof T.Mesh && o.userData.live) o.material = bounced(o.material as T.MeshStandardMaterial) })
  g.add(made)
  return g
}
