import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { scrapSkin, type Scraps } from './grille-skins'

// Fold a scrap over the crown of one cross wire. Distances are in metres.
// Leave a short flat bridge over the 6.8 mm wire before either tail drops.
function fold(a: T.Vector3, b: T.Vector3, width: number, length: number, r: () => number) {
  const sheet = new T.PlaneGeometry(1, 1, 8, 12)
  const p = sheet.attributes.position
  const centre = a.clone().lerp(b, .5)
  const dx = b.x - a.x
  const phase = r() * 6.28, bias = .3 + r() * .4
  const curl = .32 + .52 * r()
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = -2 * p.getY(i)
    const t = Math.max(0, (Math.abs(v) * 6 - 1) / 5)
    const tail = t * length * (v < 0 ? bias : 1 - bias)
    const ripple = Math.sin(phase + u * 12 + t * 3)
    const x = u * width * (1 - .17 * t * r())
    const z = Math.sign(v) * (Math.min(1, Math.abs(v) * 6) * .005 + tail * (curl + .13 * ripple))
    const y = .0073 - tail * (Math.sqrt(1 - curl * curl) + .1 * ripple + .09 * r())
    p.setXYZ(i, centre.x + x, centre.y + x * (b.y - a.y) / dx + y, centre.z + x * (b.z - a.z) / dx + z)
  }
  sheet.computeVertexNormals()
  return sheet
}

export type Support = (radius: number) => { a: T.Vector3, b: T.Vector3, x: number, z: number, heap: number } | undefined

export function foldedLitter(area: number, seed: number, support: Support,
  skins: Record<Scraps, T.Material>, pick: (kind: Scraps) => T.Color) {
  const g = new T.Group(), r = random(seed + 52)
  const batches = new Map<T.Material, T.BufferGeometry[]>()
  const mulch = scrapSkin('mulch', seed + 12)
  const kinds = ['paper', 'cloth', 'film', 'mulch', 'mulch'] as const
  for (let i = 0; i < area * 60; i++) {
    const place = support(.055)
    if (!place) continue
    const { a, b, heap } = place
    const kind = kinds[i % kinds.length]
    const scale = kind === 'mulch' ? .45 : .72 + heap * .28
    const width = Math.min(.076, (b.x - a.x) * .65) * scale
    const sheet = fold(a, b, width, (.055 + r() * .05) * scale, r)
    const color = kind === 'mulch' ? new T.Color().setScalar(.55 + r() * .4) : pick(kind)
    const tint = new T.BufferAttribute(new Float32Array(sheet.attributes.position.count * 3), 3)
    for (let j = 0; j < tint.count; j++) tint.setXYZ(j, color.r, color.g, color.b)
    sheet.setAttribute('color', tint)
    const skin = kind === 'mulch' ? mulch : skins[kind]
    if (!batches.has(skin)) batches.set(skin, [])
    batches.get(skin)!.push(sheet)
  }
  for (const [skin, sheets] of batches) {
    const material = skin.clone()
    material.vertexColors = true
    g.add(new T.Mesh(mergeGeometries(sheets), material))
    for (const sheet of sheets) sheet.dispose()
  }
  return g
}
