import * as T from 'three'
import { pbrFinish } from '../../../materials/pbr/maps'
import { shopReflection } from '../../../materials/shop-reflection'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

// Printed round can. Model units: radius 0.05 m, height 0.14 m. The label wraps the body once.
// Maps are made by tools-project/materials/food_can.py. Wear variants are 1 (clean), 2 (yellowed) and 3 (rusty).
const CAN_HEIGHT = .14, LABEL_HEIGHT = .17, LID_RADIUS = .0525
export const canArt = ['tea', 'biscuits', 'beans', 'chips', 'peanuts', 'milk']

// Paper or lithographed label for product kind 0-5. Ink stays flat; relief comes from the seam, creases and dents.
export function canLabel(kind: number, variant: number) {
  return pbrFinish(maps, 'prop-food-can-' + canArt[kind] + '-v' + variant, {
    normalFrom: 'prop-food-can-v' + variant, clampV: true, envMap: shopReflection(), envMapIntensity: .45,
  })
}

// Tinplate ends and rims with seam rings, scratches and rust.
export function canMetal(variant: number) {
  return pbrFinish(maps, 'prop-food-can-lid-v' + variant, { metalness: .7, envMap: shopReflection(), envMapIntensity: .9 })
}

// Fit one instance's UVs. The label keeps its printed proportions at any height and
// the ends map from above. Call on a cloned geometry, scaleY being the instance's height scale.
export function shapeCan(part: T.Mesh, slot: string, scaleY: number) {
  const { uv, position } = part.geometry.attributes
  for (let i = 0; i < uv.count; i++) {
    if (slot === 'Print') uv.setY(i, .5 + (uv.getY(i) - .5) * CAN_HEIGHT * scaleY / LABEL_HEIGHT)
    else if (slot === 'Metal') uv.setXY(i, position.getX(i) / (2 * LID_RADIUS) + .5, position.getZ(i) / (2 * LID_RADIUS) + .5)
  }
}
