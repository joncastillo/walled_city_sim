import * as T from 'three'
import { scan } from './scans'

// Painted sheet steel from Poly Haven CC0 scans, each 1 m across: Rusty Metal 02 (grey paint with rust
// bloom, tinted red-brown for gates) and Green Metal Rust (painted tank steel, for the teal enamel).
const cache = new Map<string, T.MeshStandardMaterial>()
const paints = {
  gate: { scan: 'rusty_metal_02', color: '#9a6048' },
  teal: { scan: 'green_metal_rust', color: '#ffffff' },
} as const

function sheet(kind: keyof typeof paints, tint: string) {
  const key = kind + tint
  if (!cache.has(key)) {
    const { map, normalMap, roughnessMap } = scan(paints[kind].scan)
    const color = new T.Color(paints[kind].color).multiply(new T.Color(tint))
    const made = new T.MeshStandardMaterial({ map, normalMap, roughnessMap, color, roughness: 1, metalness: .15, envMapIntensity: .35 })
    made.name = 'painted steel ' + kind
    made.userData.grain = 1
    cache.set(key, made)
  }
  return cache.get(key)!
}

export const gatePaint = (tint = '#ffffff') => sheet('gate', tint)
export const tealPaint = (tint = '#ffffff') => sheet('teal', tint)

// Bicycle parts: worn painted frame tubes and bare steel (Rusty Metal 02 scan, 1 m), and rubber.
const bikeCache = new Map<string, T.MeshStandardMaterial>()
function bikeMaterial(key: string, make: () => T.MeshStandardMaterial) {
  if (!bikeCache.has(key)) bikeCache.set(key, make())
  return bikeCache.get(key)!
}
export const bikePaint = (color: string) => bikeMaterial('paint' + color, () => {
  const { map, normalMap, roughnessMap } = scan('rusty_metal_02')
  const made = new T.MeshStandardMaterial({ map, normalMap, roughnessMap, color: new T.Color(color).multiplyScalar(1.15), roughness: .9, metalness: .3, envMapIntensity: .5 })
  made.userData.grain = 1
  return made
})
export const bikeSteel = () => bikeMaterial('steel', () => {
  const { map, normalMap, roughnessMap } = scan('rusty_metal_02')
  const made = new T.MeshStandardMaterial({ map, normalMap, roughnessMap, color: '#9aa8a8', roughness: .8, metalness: .6, envMapIntensity: .6 })
  made.userData.grain = 1
  return made
})
// Worn saddle leather: dark brown, with a polished top where the rider sits.
export const bikeSaddle = () => bikeMaterial('saddle', () =>
  new T.MeshStandardMaterial({ color: '#2e2018', roughness: .82, metalness: 0, envMapIntensity: .15 }))
export const bikeRubber = () => bikeMaterial('rubber', () => new T.MeshStandardMaterial({ color: '#1e1f1d', roughness: .88, metalness: 0, envMapIntensity: .15 }))
