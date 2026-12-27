// The helper at the back bench: a child of about 1.2 m from helper-woman.glb, rigged like the shared people.
import * as T from 'three'
import { textureURL } from '../../../../../../engine/quality'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import url from './helper-woman.glb?url'
import { describe } from '../../../../../../engine/entities'
import { glance } from '../../../../../components/characters/people/eyes'
import { reach, straighten, type Side } from '../../../../../components/characters/people/skeleton'
import { fingersOf } from '../../../../../components/characters/people/hand'
import { fingerBones, fingerSkin } from '../noodle-fingers'

let source: T.Group | undefined
export async function loadHelperWoman() {
  if (source) return
  const loaded = (await new GLTFLoader().loadAsync(textureURL('helper-woman.glb', url))).scene
  if (!source) fingered(source = loaded)
}

// Give the loaded file separate fingers.
function fingered(scene: T.Group) {
  const original = scene.getObjectByName('helper')!, added = fingerBones(original, 'helper')
  original.traverse(part => {
    if (!(part instanceof T.SkinnedMesh)) return
    const bones = part.skeleton.bones, joints = bones.map(b => b.name.slice('helper_'.length))
    if (fingerSkin(part.geometry, joints, 'helper').length === joints.length) return
    part.skeleton = new T.Skeleton([...bones, ...added], [...part.skeleton.boneInverses, ...added.map(() => new T.Matrix4())])
  })
}

function dress(material: T.MeshStandardMaterial) {
  const { map } = material, slot = material.name.split('.')[0]
  const look = new T.MeshPhysicalMaterial({ map, normalMap: material.normalMap, roughness: material.roughness })
  if (slot === 'Head') { look.color.set('#d3cac4'); look.roughness = .7; look.specularIntensity = .22 }
  else if (slot === 'Iris') { look.roughness = .1; look.specularIntensity = .9 }
  else if (slot === 'Limbs' || slot === 'Skin') { look.color.set('#d3cac4'); look.specularIntensity = .18; if (slot === 'Skin') look.side = T.DoubleSide }
  else look.specularIntensity = .14
  if (slot.startsWith('Hair')) {
    look.side = T.DoubleSide
    look.alphaTest = .5
    look.specularIntensity = .2
  }
  if (slot === 'Sweater' || slot === 'Rib' || slot === 'Band' || slot === 'Trousers' || slot === 'strap' || slot === 'helperstrap') look.side = T.DoubleSide
  // The same soft reflected fill the shared people carry.
  if (/^(Head|Limbs|Skin|Hair)/.test(slot)) {
    look.emissiveMap = map
    look.emissive.copy(look.color).multiplyScalar(.09)
  }
  return look
}

export function helperWoman() {
  if (!source) throw Error('Call loadHelperWoman before adding her')
  const original = source.getObjectByName('helper')!
  const { bones, curl, inverse, rest } = straighten(original, 'helper')
  const model = new T.Group(), faces: T.Mesh[] = []
  describe(model, 'person', 'helper')
  model.add(bones.hips)
  model.updateMatrixWorld(true)
  original.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    const look = dress(part.material)
    let mesh: T.Mesh
    if (part instanceof T.SkinnedMesh) {
      const joints = part.skeleton.bones.map(b => b.name.slice('helper_'.length) as keyof typeof bones)
      const skin = new T.SkinnedMesh(part.geometry, look)
      skin.bind(new T.Skeleton(joints.map(j => bones[j]), joints.map(inverse)), new T.Matrix4())
      skin.frustumCulled = false
      model.add(mesh = skin)
    } else {
      mesh = new T.Mesh(part.geometry, look)
      mesh.position.copy(rest.get('head')!).negate()
      bones.head.add(mesh)
    }
    if (part.morphTargetDictionary) {
      mesh.morphTargetDictionary = part.morphTargetDictionary
      mesh.morphTargetInfluences = part.morphTargetInfluences!.map(() => 0)
      faces.push(mesh)
    }
  })
  const fingers = fingersOf(bones, curl)
  return {
    model, bones, curl, head: bones.chin as T.Object3D,
    shape: fingers.shape, finger: fingers.finger, thumb: fingers.thumb, tip: fingers.tip, wrap: fingers.wrap, fingerTo: fingers.fingerTo, jointsIn: fingers.jointsIn,
    reach: (side: Side, target: T.Vector3) => reach(bones, side, target),
    // Zero is an open hand and one is a fist.
    close(side: Side, amount: number) {
      bones[`grip${side}`].quaternion.setFromAxisAngle(curl[side], amount * 1.15)
      bones[`tips${side}`].quaternion.setFromAxisAngle(curl[side], amount * 1.5)
    },
    // She is silent, so only the blink moves on its own.
    update(time: number) {
      const blink = glance('customer', time)
      for (const face of faces) if ('blink' in face.morphTargetDictionary!)
        face.morphTargetInfluences![face.morphTargetDictionary!.blink] = blink
    },
  }
}
