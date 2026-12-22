import { colourSet, portable } from './models'
import type { Condition } from '../../../materials/condition'
import { casing, conditionDetails } from './wear'
import { face, finishes } from './variants'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod } from '../../../engine/objects'

export function crt(seed?: number, condition: Condition = 'used') {
  const tv = new T.Group()
  const model = seed === undefined ? undefined : Math.abs(Math.trunc(seed)) % finishes.length
  if (model === 1) return colourSet(condition)
  if (model === 2 || model === 3) return portable(model === 3, condition)
  const palette = model === undefined ? undefined : finishes[model]
  const black = '#211f1e'
  const silver = '#999588'
  box(tv, [0, 0.024, 0], [0.48, 0.048, 0.29], black)
  box(tv, [0, 0.228, -0.04], [0.5, 0.36, 0.306], palette ? casing(palette[0], condition) : '#48332b')
  box(tv, [0, 0.23, 0.125], [0.52, 0.378, 0.06], palette ? casing(palette[1], condition) : black)
  box(tv, [-0.052, 0.23, 0.16], [0.391, 0.326, 0.014], palette?.[2] ?? silver)
  if (model !== undefined) {
    face(tv, model, condition)
    conditionDetails(tv, condition)
    return tv
  }
  const glass = new T.Mesh(
    new RoundedBoxGeometry(0.376, 0.31, 0.112, 4, 0.054),
    new T.MeshStandardMaterial({ color: '#39484a', roughness: 0.19 }),
  )
  glass.position.set(-0.052, 0.23, 0.138)
  tv.add(glass)
  for (const h of [0.27, 0.355]) {
    rod(tv, [0.2, h, 0.155], [0.2, h, 0.177], 0.034, silver, 20)
    box(tv, [0.2, h, 0.181], [0.01, 0.053, 0.009], black).rotation.z = h * 11
  }
  for (let i = 0; i < 11; i++) box(tv, [0.2, 0.074 + i * 0.013, 0.157], [0.076, 0.004, 0.004], silver)
  for (let i = 0; i < 15; i++) box(tv, [0.252, 0.324, 0.06 - i * 0.014], [0.004, 0.093, 0.006], black)
  return tv
}
