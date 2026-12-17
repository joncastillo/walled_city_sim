import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type XYZ = [number, number, number]
const paints = new Map<string, T.Material>()
export function paint(color: string) {
  if (!paints.has(color)) paints.set(color, new T.MeshLambertMaterial({ color }))
  return paints.get(color)!
}
export const glow = (color: string, intensity = 1) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(intensity) })

type Finish = string | T.Material
function mesh(parent: T.Object3D, geometry: T.BufferGeometry, finish: Finish, pos: XYZ) {
  const m = new T.Mesh(geometry, typeof finish === 'string' ? paint(finish) : finish)
  parent.add(m)
  m.position.set(...pos)
  return m
}
export function box(p: T.Object3D, position: XYZ, size: XYZ, material: Finish) {
  return mesh(p, new T.BoxGeometry(...size), material, position)
}
export function rod(p: T.Object3D, from: XYZ, to: XYZ, radius: number, material: Finish, sides = 10) {
  const a = new T.Vector3(...from),
    b = new T.Vector3(...to)
  const geo = new T.CylinderGeometry(radius, radius, a.distanceTo(b), sides)
  const m = mesh(p, geo, material, a.clone().lerp(b, 0.5).toArray())
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize())
  return m
}
export function wire(p: T.Object3D, points: XYZ[], radius = 0.012, color: Finish = '#201e1a') {
  const path = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)))
  return mesh(p, new T.TubeGeometry(path, points.length * 6, radius, 6), color, [0, 0, 0])
}
export function light(p: T.Object3D, pos: XYZ, color: string, power: number, range: number) {
  const l = new T.PointLight(color, power, range, 1.65)
  p.add(l)
  l.position.set(...pos)
  return l
}
export function random(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

// Only pass stationary geometry. Bake local transforms and batch by material.
export function batch(group: T.Group) {
  const buckets = new Map<T.Material, T.BufferGeometry[]>()
  group.updateMatrixWorld()
  group.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    const list = buckets.get(obj.material) ?? []
    list.push(obj.geometry.applyMatrix4(obj.matrixWorld))
    buckets.set(obj.material, list)
  })
  group.clear()
  for (const [mat, list] of buckets) {
    // Rounded boxes are unindexed, while standard boxes and cylinders have indices.
    const mixed = list.some(g => !!g.index !== !!list[0].index)
    const inputs = mixed ? list.map(g => g.index ? g.toNonIndexed() : g) : list
    group.add(new T.Mesh(mergeGeometries(inputs), mat))
    if (mixed) inputs.forEach((g, i) => { if (g !== list[i]) g.dispose() })
    list.forEach((g) => g.dispose())
  }
}
