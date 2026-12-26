import * as T from 'three'
import { person } from '../../../../../components/characters/people'
import { accessorise, idle, lookFor, weather } from '../../../../../components/characters/street-people'
import { contactShadow } from '../../../../../components/vehicles/contact-shadow'

// The last of the group by the awning at the right edge of public/references/study-5.jpg: a sleeveless white top and
// dark purple trousers, one forearm raised. The face is the project's cast. Feet on y 0, facing -Z.
export function raisedArmWalker() {
  const seed = 71
  const body = person('porter', { ownSkin: true, vest: 'trousers', top: '#e8e5dc', bottom: '#33283d', ...lookFor('porter', seed), face: 'street-raised-arm-walker' })
  const holder = new T.Group(), { model, bones } = body
  holder.add(model)
  model.scale.setScalar(.97)
  accessorise(body, 'porter', seed)
  weather(body, seed)
  model.updateMatrixWorld(true)
  const heel = bones.ankleL.getWorldPosition(new T.Vector3()).y / .97
  bones.elbowL.rotation.set(.14, -1.1, 0)
  bones.armL.rotation.z = -.04
  bones.armR.rotation.set(.55, 0, .2)
  bones.elbowR.rotation.set(1.75, 1.1, 0)
  body.close('L', .3)
  body.close('R', .6)
  bones.hips.rotation.z = .03
  bones.torso.rotation.z = -.03
  bones.head.rotation.set(-.05, -.2, 0)
  holder.updateMatrixWorld(true)
  let lowest = Infinity
  for (const s of ['L', 'R'] as const) for (const z of [.04, -.12])
    lowest = Math.min(lowest, bones[`ankle${s}`].localToWorld(new T.Vector3(0, -heel, z)).y)
  model.position.y -= lowest
  holder.updateMatrixWorld(true)
  body.update(0, .5)
  holder.add(contactShadow(.62, .55))
  idle(body, 'walk', seed)
  return holder
}

// Give one of the walkers already set down the shirt colour study-5 shows: a dark ground for the black and white leaf
// print, or plain white. The print itself is the figure's own and shows once the ground is dark.
export function shirtColour<O extends T.Object3D>(figure: O, colour: string) {
  figure.traverse(part => {
    if (part instanceof T.SkinnedMesh && part.name.endsWith('Top')) (part.material as T.MeshPhysicalMaterial).color.set(colour)
  })
  return figure
}
