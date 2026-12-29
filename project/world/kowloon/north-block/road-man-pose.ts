import * as T from 'three'
import type { Person } from '../../../components/characters/people'

// The sandals are built level in the cast's rest space. Undo the lean of the
// shins at each ankle, then measure the rubber soles in model space.
function plantFeet({ bones, model }: Person) {
  let lowest = Infinity
  for (const side of ['L', 'R'] as const) {
    const sign = side === 'L' ? -1 : 1
    const ankle = bones[`ankle${side}`]
    bones[`hip${side}`].rotation.set(1.85, 0, sign * .22)
    bones[`knee${side}`].rotation.x = -2.52
    const sandal = ankle.children.find(child => child instanceof T.Group)
    if (!sandal) {
      ankle.rotation.x = .67
      continue
    }
    const shin = bones[`hip${side}`].quaternion.clone().multiply(bones[`knee${side}`].quaternion)
    ankle.quaternion.copy(shin.invert()).multiply(sandal.quaternion.clone().invert())
    sandal.updateWorldMatrix(true, true)
    const bounds = new T.Box3().setFromObject(sandal, true)
    lowest = Math.min(lowest, model.worldToLocal(bounds.min).y)
  }
  if (Number.isFinite(lowest)) bones.hips.position.y += .001 - lowest
}

// Pull the cloth in beside each bent knee and bunch the loose hems above the
// sandals. Work on the vest outfit's private mesh, before the skin bends it.
function trouserFolds(geometry: T.BufferGeometry) {
  const { position } = geometry.attributes
  const ridge = (distance: number, width: number) => Math.exp(-((distance / width) ** 2))
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    if (y < .12 || y > .7) continue
    const side = Math.sign(x), across = Math.abs(x) - .106
    const outside = T.MathUtils.smoothstep(across, -.025, .045)
    const knee = y - .49 + .38 * z + side * .012
    const cuff = y - .185 - .32 * across - .22 * z
    const tuck = .005 * ridge(knee + .05, .026) - .004 * ridge(knee, .021) + .003 * ridge(knee - .05, .032)
    const hem = .004 * ridge(cuff, .022) - .0025 * ridge(cuff - .035, .018)
    const fold = outside * tuck + hem * T.MathUtils.smoothstep(y, .12, .155)
    position.setXYZ(i, x + side * fold * across / .065, y, z + fold * z / .075)
  }
  geometry.computeVertexNormals()
}

export function squat(body: Person) {
  const { model, bones } = body
  plantFeet(body)
  model.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    if (part.name.endsWith('Bottom')) trouserFolds(part.geometry)
    if (part.name.endsWith('Head') && part.material instanceof T.MeshPhysicalMaterial) {
      // Ease the extra head tint in dress(), keeping the cast's skin variation.
      const tint = new T.Color('#d3cac4')
      const lift = new T.Color(1 / tint.r, 1 / tint.g, 1 / tint.b).lerp(new T.Color(1, 1, 1), .35)
      part.material.color.multiply(lift)
      part.material.emissive.multiply(lift)
    }
  })
  bones.torso.rotation.x = -.36
  bones.neck.rotation.x = -.14
  bones.head.rotation.x = -.24

  // Bring the pads together with space for a slender pod. The simpler rig
  // has one joint for all four fingers and uses its bent tips instead.
  function pinch(side: 'L' | 'R') {
    const sign = side === 'L' ? -1 : 1
    const wrist = bones[`hand${side}`]
    wrist.rotation.set(-.2, -sign * .5, -sign * .15)
    const separate = !!bones[`grip1${side}`]
    if (separate) {
      const index = body.jointsIn(side, 'index', 'pinch')[3]
      const thumb = body.jointsIn(side, 'thumb', 'pinch')[3]
      const gap = thumb.sub(index).setLength(.024)
      body.shape(side, body.fingerTo(side, 'thumb', index.add(gap), 'pinch'))
    } else body.shape(side, 'pinch')

    const contact = () => {
      const tip = body.tip(side, 'index', new T.Vector3())
      return separate ? tip.lerp(body.tip(side, 'thumb', new T.Vector3()), .5) : tip
    }
    // reach() aims 7 cm past the wrist. Correct for the actual bent fingers.
    const target = model.localToWorld(new T.Vector3(sign * .046, .56 - sign * .008, -.54))
    const aim = target.clone(), pole = new T.Vector3(sign * .85, -.45, .2)
    for (let pass = 0; pass < 5; pass++) {
      body.reach(side, aim, pole)
      aim.add(target).sub(contact())
    }
    return model.worldToLocal(contact())
  }
  return [pinch('L'), pinch('R')]
}
