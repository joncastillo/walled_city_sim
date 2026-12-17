import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import url from './people.glb?url'
import { glossy } from '../../../materials/shop-reflection'
import { mouthAt, type Mouth } from './mouth'

export type PersonName = 'keeper' | 'barber' | 'customer' | 'mei'
type Shape = keyof Mouth | 'smile' | 'blink' | 'brows'

let source: T.Group | undefined
export async function loadPeople() {
  source ??= (await new GLTFLoader().loadAsync(url)).scene
}

function dress(material: T.MeshStandardMaterial) {
  const { map } = material
  // A lamp reflected in the eye keeps a face from looking blank.
  if (material.name.startsWith('Eyes')) return glossy({ map, shininess: 160, specular: '#ffffff' }, .1)
  if (material.name.startsWith('Hair')) return new T.MeshPhongMaterial({
    map, color: '#cfc8c2', specular: '#1d1a18', shininess: 22,
    alphaTest: .4, alphaToCoverage: true, side: T.DoubleSide,
  })
  const copy = material.clone()
  if (copy.name.startsWith('Skin')) copy.color.set('#d6c3b7')
  // Blender numbers repeated names, such as Hair.001.
  const soft = /^(Brows|Lashes)/.test(copy.name)
  copy.metalness = 0
  copy.transparent = soft
  copy.depthWrite = !soft
  return copy
}

// Chin at the origin, facing -Z, in metres. The neck runs down inside a collar.
export function person(name: PersonName) {
  if (!source) throw Error('Call loadPeople before adding a person')
  const head = source.getObjectByName(name)!.clone()
  head.position.set(0, 0, 0)
  const faces: T.Mesh[] = []
  head.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    part.material = dress(part.material)
    if (part.morphTargetDictionary) faces.push(part)
  })
  const now: Record<Shape, number> = { open: 0, wide: 0, round: 0, smile: 0, blink: 0, brows: 0 }
  let words = '', since = 0
  return {
    head,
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
