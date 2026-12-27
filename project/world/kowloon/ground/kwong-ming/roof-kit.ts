import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, rod } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

export const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z)

// Pieces that ask for the same skin share it.
const skins = new Map<string, T.MeshStandardMaterial>()

// A canvas skin: a base tone, blotches of two other tones, fine speckle and, if asked, runs from the top.
export function mottled(seed: number, base: string, dark: string, pale: string, { blots = 240, runs = 0, size = 512, roughness = .85, metalness = 0 } = {}) {
  const key = [seed, base, dark, pale, blots, runs, size, roughness, metalness].join()
  const made = skins.get(key)
  if (made) return made
  const map = canvasMap(size, size, c => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, size, size)
    for (let i = 0; i < blots; i++) {
      const x = r() * size, y = r() * size, s = size / 80 + r() * r() * size / 7
      c.globalAlpha = .1 + r() * .28
      const g = c.createRadialGradient(x, y, 0, x, y, s)
      g.addColorStop(0, i % 3 ? dark : pale); g.addColorStop(1, (i % 3 ? dark : pale) + '00')
      c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2)
    }
    for (let i = 0; i < runs; i++) {
      const x = r() * size, y = r() * r() * size * .5, long = size * (.08 + r() * r() * .8)
      c.globalAlpha = .12 + r() * .4
      const g = c.createLinearGradient(0, y, 0, y + long)
      g.addColorStop(0, dark); g.addColorStop(1, dark + '00')
      c.fillStyle = g; c.fillRect(x, y, 1 + r() * r() * size / 30, long)
    }
    for (let i = 0; i < size * 12; i++) {
      c.globalAlpha = .08 + r() * .22
      c.fillStyle = i % 2 ? dark : pale
      c.fillRect(r() * size, r() * size, 1 + r() * 2, 1 + r() * 2)
    }
    c.globalAlpha = 1
  })
  const material = new T.MeshStandardMaterial({ map, roughness, metalness, bumpMap: map, bumpScale: 1.5 })
  skins.set(key, material)
  return material
}

export function block(p: T.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, material: T.Material | T.Material[]) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), material)
  m.position.set(x, y, z)
  p.add(m)
  return m
}

// A sagging line between two points.
export function line(p: T.Object3D, a: T.Vector3, b: T.Vector3, sag: number, radius: number, material: T.Material) {
  const mid = a.clone().lerp(b, .5)
  mid.y -= sag
  p.add(new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(a, mid, b), 16, radius, 4), material))
}

export const stick = (p: T.Object3D, a: T.Vector3, b: T.Vector3, radius: number, material: T.Material, sides = 6) =>
  rod(p, [a.x, a.y, a.z], [b.x, b.y, b.z], radius, material, sides)

// One mesh for each material, so that a piece made of many hundred small parts draws in a few calls.
export function bake(piece: T.Object3D) {
  piece.updateMatrixWorld(true)
  const parts = new Map<T.Material, T.BufferGeometry[]>()
  piece.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    const material = o.material as T.Material
    if (!parts.has(material)) parts.set(material, [])
    parts.get(material)!.push(o.geometry.clone().applyMatrix4(o.matrixWorld))
  })
  const all = new T.Group()
  for (const [material, list] of parts) {
    all.add(new T.Mesh(mergeGeometries(list), material))
    for (const g of list) g.dispose()
  }
  return all
}
