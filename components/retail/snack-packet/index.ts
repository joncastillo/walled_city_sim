import * as T from 'three'
import { bakedMap } from '../../../materials/pbr/maps'
import { random } from '../../../engine/objects'

// A crimped foil snack packet hung from its top seal: puffed middle, flat ridged seals with pinked edges, a
// printed front from the shared picture and a plain foil back. .085 by .17. The origin is at the middle of the
// top edge; the front faces +Z.

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })
export const SNACKS = 6
const WIDE = .085, HIGH = .17, SEAL = .09
// The back of each, sampled from its own ground colour.
const backs = ['#b8382a', '#cfc4a4', '#6e2018', '#284c7c', '#bc8a24', '#2c6444']

let front: T.Material | undefined
const foils = new Map<number, T.Material>()

function skin(kind: number, side: 1 | -1, seed: number) {
  const r = random(seed * 977 + 3), phase = r() * 6.3
  const sheet = new T.PlaneGeometry(WIDE, HIGH, 14, 24), at = sheet.attributes.position, uv = sheet.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / (WIDE / 2), v = uv.getY(i)
    // 0 on the seals, 1 where the air is.
    const body = v < SEAL || v > 1 - SEAL ? 0 : Math.sin((v - SEAL) / (1 - 2 * SEAL) * Math.PI) ** .55
    const puff = body * Math.max(0, 1 - u ** 4) * (.013 + .002 * Math.sin(phase))
    const crinkle = (Math.sin(u * 9 + v * 17 + phase) * Math.sin(v * 31 - u * 5 + phase) * .0012) * body
    // Ridges pressed into the seals, and their pinked ends.
    const ridge = body ? 0 : Math.sin(u * 34) * .0005
    const pinked = v === 0 || v === 1 ? (Math.round((u + 1) * 7) % 2 ? .0028 : 0) * (v ? -1 : 1) : 0
    const x = at.getX(i) * (1 - .07 * body)
    at.setXYZ(i, side * x, at.getY(i) - HIGH / 2 + pinked, side * (puff + crinkle + ridge + .0003))
    uv.setX(i, side > 0 ? (kind + uv.getX(i)) / SNACKS : uv.getX(i))
  }
  sheet.computeVertexNormals()
  return sheet
}

export function snackPacket(kind: number, seed = 1) {
  const g = new T.Group(), k = kind % SNACKS
  front ??= new T.MeshPhongMaterial({ map: bakedMap(maps, 'snack-fronts', true), shininess: 55, specular: '#5a564c' })
  let foil = foils.get(k)
  if (!foil) foils.set(k, foil = new T.MeshPhongMaterial({ color: backs[k], shininess: 80, specular: '#8a857a' }))
  g.add(new T.Mesh(skin(k, 1, seed), front), new T.Mesh(skin(k, -1, seed), foil))
  return g
}
