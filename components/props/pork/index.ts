import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { paintedMap } from '../../../materials/painted'
import url from './pork.glb?url'
import { roastSkin } from './roast'

export type Carcass = 'splayed-0' | 'splayed-1' | 'hanging'
export type Finish = 'raw' | 'roast'
let found: Map<string, T.Object3D> | undefined
const skins = new Map<string, T.Material>()

export async function loadPork() {
  if (found) return
  const { scene } = await new GLTFLoader().loadAsync(url)
  found = new Map(scene.children.map(part => [part.name, part]))
}

function surface(slot: string, finish: Finish) {
  const key = slot + finish
  // Roasted skin and flesh are lacquered alike; only the bone ends stay plain.
  if (!skins.has(key) && finish === 'roast' && slot !== 'Bone') skins.set(key, roastSkin(paintedMap('pigskin', 'normal')))
  if (!skins.has(key)) {
    const roast = finish === 'roast'
    const map = slot === 'Flesh' ? paintedMap('porkflesh', 'color') : slot === 'Skin' ? paintedMap('pigskin', 'color') : null
    const kind = slot === 'Flesh' ? 'porkflesh' : slot === 'Skin' ? 'pigskin' : null
    skins.set(key, new T.MeshPhysicalMaterial({ map, normalMap: kind && paintedMap(kind, 'normal'), roughnessMap: kind && paintedMap(kind, 'rough'), roughness: kind ? roast ? .6 : 1 : roast ? .28 : .42, clearcoat: roast ? .8 : .35, clearcoatRoughness: .3,
      color: slot === 'Bone' ? (roast ? '#b06a35' : '#a8906a') : roast ? '#a8441a' : slot === 'Flesh' ? '#c9a29a' : '#b58676' }))
  }
  return skins.get(key)!
}

// Split carcasses lie along X, origin on the floor. A hanging one has its origin at the hooks.
export function carcass(name: Carcass, finish: Finish = 'raw') {
  const source = found?.get(name)
  if (!source) throw Error('Call loadPork before placing carcasses')
  const made = source.clone(true)
  made.position.set(0, 0, 0)
  made.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    part.material = surface((part.material as T.Material).name, finish)
    // Static batching moves geometry in place, so every carcass needs its own.
    part.geometry = part.geometry.clone()
  })
  return made
}
