import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import url from './pork.glb?url'
import { roastSkin } from './roast'
import { hocks, porkSkin, seep } from './skin'

export type Carcass = 'splayed-0' | 'splayed-1' | 'hanging'
export type Finish = 'raw' | 'roast'
export { spreader } from './skin'
let found: Map<string, T.Object3D> | undefined
let roast: T.Material | undefined

export async function loadPork() {
  if (found) return
  const { scene } = await new GLTFLoader().loadAsync(url)
  found = new Map(scene.children.map(part => [part.name, part]))
}

// The glaze tiles finely, as the carcass picture covers the whole animal once.
function glazed() {
  if (!roast) {
    const made = roastSkin()
    made.map = made.map!.clone()
    made.map.wrapS = made.map.wrapT = T.RepeatWrapping
    made.map.repeat.set(3, 3)
    roast = made
  }
  return roast
}

// Split carcasses lie along X, origin on the floor, and bring the wet they lie in.
// A hanging one has its origin at the hooks through its hocks; hang it by its spreader bar.
export function carcass(name: Carcass, finish: Finish = 'raw') {
  const source = found?.get(name)
  if (!source) throw Error('Call loadPork before placing carcasses')
  const made = new T.Group(), body = source.clone(true)
  body.position.set(0, 0, 0)
  body.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    part.material = finish === 'roast' ? glazed() : porkSkin((part.material as T.Material).name === 'Hung' ? 'hung' : 'split')
    // Static batching moves geometry in place, so every carcass needs its own.
    part.geometry = part.geometry.clone()
  })
  made.add(body, name === 'hanging' ? hocks() : seep(name === 'splayed-0' ? 0 : 1))
  return made
}
