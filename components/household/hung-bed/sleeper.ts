import * as T from 'three'
import { person } from '../../characters/people'

// Someone lying on top of the slung bed, head on the pillow at +Z, one knee up. Same origin as the bed. Call
// loadPeople and loadCrowd first.
export function sleeper() {
  const who = person('porter', { top: '#c4946a', bottom: '#4a4438' })
  who.model.userData.live = true
  who.model.rotation.x = Math.PI / 2
  who.model.scale.setScalar(.9)
  who.model.position.set(0, .265, -.86)
  who.bones.hipR.rotation.x = -.7
  who.bones.kneeR.rotation.x = 1.3
  who.update(0, .5)
  return new T.Group().add(who.model)
}
