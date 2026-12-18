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
