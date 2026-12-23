import * as T from 'three'
import { textureURL } from '../../../engine/quality'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import url from './produce.glb?url'

export type Produce = 'apple' | 'pear' | 'lychee' | 'ginger' | 'potato' | 'onion' | 'lime'
let pieces: Map<string, T.Mesh[]> | undefined

export async function loadProduce() {
  if (pieces) return
  const found = new Map<string, T.Mesh[]>()
  const { scene } = await new GLTFLoader().loadAsync(textureURL('produce.glb', url))
  scene.updateMatrixWorld()
  scene.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    const kind = part.name.split('-')[0]
    part.geometry.applyMatrix4(part.matrixWorld)
    found.set(kind, [...found.get(kind) ?? [], part])
  })
  pieces = found
}

// Fill a tray with a loose heap. Origin at the center of its floor, size in metres.
export function heap(parent: T.Object3D, kind: Produce, position: [number, number, number],
  [width, depth]: [number, number], layers: number, random: () => number, scale = 1) {
  if (!pieces) throw Error('Call loadProduce before filling trays')
  const kinds = pieces.get(kind)!
  const size = kinds[0].geometry.boundingBox ?? (kinds[0].geometry.computeBoundingBox(), kinds[0].geometry.boundingBox!)
  const step = Math.max(size.max.x - size.min.x, size.max.z - size.min.z) * .97 * scale
  const rise = (size.max.y - size.min.y) * .72 * scale
  for (let layer = 0; layer < layers; layer++) {
    const across = Math.max(1, Math.floor(width / step) - layer), deep = Math.max(1, Math.floor(depth / step) - layer)
    for (let i = 0; i < across; i++) for (let j = 0; j < deep; j++) {
      if (layer && random() < .16) continue
      const source = kinds[Math.floor(random() * kinds.length)]
      const piece = new T.Mesh(source.geometry.clone(), source.material)
      piece.position.set(position[0] + (i - (across - 1) / 2 + .16 * (random() - .5)) * step,
        position[1] + layer * rise, position[2] + (j - (deep - 1) / 2 + .16 * (random() - .5)) * step)
      piece.rotation.set(.5 * (random() - .5), random() * 6.28, .5 * (random() - .5))
      piece.scale.setScalar(scale * (.92 + .14 * random()))
      parent.add(piece)
    }
  }
}
