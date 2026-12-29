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

// Draw in the flanks below the hams and above the shoulders. Each horizontal
// slice only narrows, so the hooks and the clearance around the body stay put.
function shapeFlanks(geometry: T.BufferGeometry, taper: number) {
  const position = geometry.getAttribute('position'), normal = geometry.getAttribute('normal')
  const bands = [[-.51, .19, .085], [-.745, .125, .045]]
  const n = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i)
    if (y <= -.92 || y >= -.28) continue
    let width = 1, slope = 0
    for (const [centre, radius, depth] of bands) {
      const t = (y - centre) / radius
      if (Math.abs(t) >= 1) continue
      const amount = depth * taper
      width -= amount * (1 - t * t) ** 2
      slope += 4 * amount * t * (1 - t * t) / radius
    }
    position.setX(i, x * width)
    // Transform the exported normals together across the front/back UV seam.
    n.fromBufferAttribute(normal, i)
    n.x /= width
    n.y -= x * slope * n.x
    n.normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
  }
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
}

// Split carcasses lie along X, origin on the floor, and bring the wet they lie in.
// A hanging one has its origin at the hooks through its hocks; hang it by its spreader bar.
// Taper runs from the original outline (0) to the narrowest flank (1).
export function carcass(name: Carcass, finish: Finish = 'raw', taper = 0) {
  const source = found?.get(name)
  if (!source) throw Error('Call loadPork before placing carcasses')
  const made = new T.Group(), body = source.clone(true)
  body.position.set(0, 0, 0)
  body.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    part.material = finish === 'roast' ? glazed() : porkSkin((part.material as T.Material).name === 'Hung' ? 'hung' : 'split')
    // Static batching moves geometry in place, so every carcass needs its own.
    part.geometry = part.geometry.clone()
    if (name === 'hanging' && taper > 0) shapeFlanks(part.geometry, Math.min(1, taper))
  })
  made.add(body, name === 'hanging' ? hocks() : seep(name === 'splayed-0' ? 0 : 1))
  return made
}
