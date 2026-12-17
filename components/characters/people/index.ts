import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import url from './people.glb?url'
import { glossy } from '../../../materials/shop-reflection'
import { mouthAt, type Mouth } from './mouth'
import { reach, straighten, type Side } from './skeleton'

export type PersonName = 'keeper' | 'barber' | 'customer' | 'mei'
export type Clothes = { top?: string, bottom?: string }
type Shape = keyof Mouth | 'smile' | 'blink' | 'brows'

let source: T.Group | undefined
export async function loadPeople() {
  source ??= (await new GLTFLoader().loadAsync(url)).scene
}

function dress(material: T.MeshStandardMaterial, clothes: Clothes) {
  // Blender numbers repeated names, such as Hair.001.
  const { map, name } = material
  // A lamp reflected in the eye keeps a face from looking blank.
  if (name.startsWith('Eyes')) return glossy({ map, shininess: 160, specular: '#ffffff' }, .1)
  if (name.startsWith('Hair')) return new T.MeshPhongMaterial({
    map, color: '#cfc8c2', specular: '#1d1a18', shininess: 22,
    alphaTest: .4, alphaToCoverage: true, side: T.DoubleSide,
  })
  const copy = material.clone()
  const soft = /^(Brows|Lashes)/.test(name)
  if (/^(Skin|Limbs)/.test(name)) copy.color.set('#d6c3b7')
  if (name.startsWith('Top')) copy.color.set(clothes.top ?? '#d8d0bd')
  if (name.startsWith('Bottom')) copy.color.set(clothes.bottom ?? '#39383a')
  if (/^(Top|Bottom)/.test(name)) copy.side = T.DoubleSide
  copy.metalness = 0
  copy.transparent = soft
  copy.depthWrite = !soft
  return copy
}

// Feet at the origin, facing -Z, in metres. Turn the bones to pose the body.
export function person(name: PersonName, clothes: Clothes = {}) {
  if (!source) throw Error('Call loadPeople before adding a person')
  const original = source.getObjectByName(name)!
  const { bones, rest, curl, inverse } = straighten(original, name)
  const model = new T.Group(), faces: T.Mesh[] = []
  model.add(bones.hips)
  model.updateMatrixWorld(true)
  original.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    const look = dress(part.material, clothes)
    let mesh: T.Mesh
    if (part instanceof T.SkinnedMesh) {
      const joints = part.skeleton.bones.map(b => b.name.slice(name.length + 1) as keyof typeof bones)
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
  const now: Record<Shape, number> = { open: 0, wide: 0, round: 0, smile: 0, blink: 0, brows: 0 }
  let words = '', since = 0
  return {
    model, bones, head: bones.chin as T.Object3D,
    reach: (side: Side, target: T.Vector3) => reach(bones, side, target),
    // Zero is an open hand and one is a fist.
    close(side: Side, amount: number) {
      bones[`grip${side}`].quaternion.setFromAxisAngle(curl[side], amount * 1.15)
      bones[`tips${side}`].quaternion.setFromAxisAngle(curl[side], amount * 1.5)
    },
    get talking() { return words !== '' },
    say(text: string) { words = text; since = 0 },
    hush() { words = '' },
    update(time: number, dt: number) {
      since += dt
      const mouth = words ? mouthAt(words, since) : null
      for (const key of ['open', 'wide', 'round'] as const)
        now[key] = T.MathUtils.damp(now[key], mouth?.[key] ?? 0, 24, dt)
      now.smile = T.MathUtils.damp(now.smile, words ? .32 : .12, 3, dt)
      now.brows = T.MathUtils.damp(now.brows, words ? .3 + .3 * Math.sin(since * 2.3) : 0, 5, dt)
      now.blink = Math.max(0, Math.sin(time * 1.49 + name.length)) ** 260
      for (const face of faces) for (const key in now) {
        const slot = face.morphTargetDictionary![key]
        if (slot !== undefined) face.morphTargetInfluences![slot] = now[key as Shape]
      }
    },
  }
}
export type Person = ReturnType<typeof person>
