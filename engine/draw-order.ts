import * as T from 'three'
import { shadersOf } from './three-internals.ts'

// Draws solid things in an order that costs the processor less: those with the same shader after each other, and among
// them those with the same pictures. Three.js goes by the age of the material, so on 2026-12-26 it changed shader
// 1,640 times a frame in the alley, and sent the lamps, the fog and the camera again after each change.
//
// Solid things hide each other by depth, so their order does not show. What is transparent keeps Three.js's order.
type Ranked = T.Material & { id: number, drawRank?: number }
type Item = { groupOrder: number, renderOrder: number, material: Ranked, z: number, id: number }

// Call it once the shaders are built. A material that comes later is drawn after the others, by its age.
export function drawByShader(renderer: T.WebGLRenderer, scene: T.Scene) {
  const words = new Map<Ranked, string>()
  scene.traverse(object => {
    for (const material of [(object as T.Mesh).material ?? []].flat() as Ranked[])
      if (!words.has(material)) words.set(material, wordsOf(renderer, material))
  })
  const order = [...words].sort(([a, one], [b, two]) => one < two ? -1 : one > two ? 1 : a.id - b.id)
  for (const [i, [material]] of order.entries()) material.drawRank = i
  renderer.setOpaqueSort(((a: Item, b: Item) =>
    a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || rank(a.material) - rank(b.material) || a.z - b.z || a.id - b.id
  ) as never)
  return order.length
}
const rank = (material: Ranked) => material.drawRank ?? 1e9 + material.id

const slots = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'bumpMap', 'alphaMap', 'emissiveMap'] as const
// The same width for every number, so that words sort as numbers do.
const wide = (number: number) => String(number).padStart(8, '0')
function wordsOf(renderer: T.WebGLRenderer, material: Ranked) {
  const shaders = shadersOf(renderer, material).map(shader => wide(shader.id)).sort().join()
  const pictures = slots.map(slot => {
    const picture = (material as unknown as Record<string, T.Texture | null | undefined>)[slot]
    return picture ? wide((picture.source as T.Source & { id: number }).id) : '-'
  })
  return shaders + '|' + pictures.join()
}
