import * as T from 'three'
import { random } from '../../../../../../engine/objects'

// Shared makers for the South Street goods.
export function map(w: number, h: number, paint: (c: CanvasRenderingContext2D, r: () => number) => void, seed: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d')!, random(seed))
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  return t
}

export function mesh(g: T.Group, geometry: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geometry, material)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  g.add(m)
  return m
}

// A filled cloth sack lying flat: a box whose edges slump to thin seams, with soft lumps.
export function sackShape(w: number, h: number, d: number, seed: number, distant = false) {
  const geometry = new T.BoxGeometry(w, h, d, distant ? 8 : 36, distant ? 2 : 8, distant ? 4 : 16), p = geometry.attributes.position, r = random(seed)
  const a = r() * 6, b = r() * 6
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / (w / 2), v = p.getZ(i) / (d / 2), side = Math.sign(p.getY(i))
    const full = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 5)), .45) * Math.pow(Math.max(0, 1 - v ** 6), .35)
    const lump = 1 + .1 * Math.sin(u * 4 + a) * Math.sin(v * 3 + b) + .04 * Math.sin(u * 17 + v * 11 + a)
    const crease = 1 + .05 * Math.sin(u * 29 + Math.sin(v * 5 + a) * 2) * Math.abs(u) ** 2
    p.setY(i, p.getY(i) * (.16 + .84 * full) * lump * crease * (side < 0 ? .9 : 1.05) - .012 * u * u * (1 + Math.sin(a)))
    p.setX(i, p.getX(i) * (1 - .035 * Math.abs(v) ** 3) + .008 * Math.sin(v * 9 + b))
    p.setZ(i, p.getZ(i) * (1 - .12 * Math.abs(u) ** 6))
  }
  geometry.computeVertexNormals()
  return geometry
}

// Used by Vite for the close meshes and by the scene for distant ones.
export const stockShapes = {
  basket: (far: boolean) => far ? new T.IcosahedronGeometry(.0175, 0) : new T.SphereGeometry(.0175, 10, 8),
  drum: (far: boolean) => sackShape(.11, .03, .04, 29, far),
  sweets: (far: boolean) => sackShape(.045, .018, .03, 49, far),
}
