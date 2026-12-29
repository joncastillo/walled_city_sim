import * as T from 'three'
import { random } from '../../../../../engine/objects'

// Keep the broad faces flat. The two extra rows on each axis bound a narrow bevel.
// The same cut is applied on both faces of a shared edge, including at the corners.
function edged(width: number, height: number, depth: number, nx: number, nz: number, radius: number) {
  const g = new T.BoxGeometry(width, height, depth, nx + 2, 3, nz + 2)
  const p = g.attributes.position
  function inset(value: number, span: number, divisions: number) {
    const step = Math.round((value / span + .5) * (divisions + 2))
    if (step === 0 || step === divisions + 2) return Math.sign(value) * span / 2
    return ((step - 1) / divisions - .5) * (span - 2 * radius)
  }
  const core = new T.Vector3(width / 2 - radius, height / 2 - radius, depth / 2 - radius)
  const min = core.clone().negate(), point = new T.Vector3(), nearest = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    const x = inset(p.getX(i), width, nx)
    const y = inset(p.getY(i), height, 1)
    const z = inset(p.getZ(i), depth, nz)
    point.set(x, y, z)
    nearest.copy(point).clamp(min, core)
    point.sub(nearest).clampLength(0, radius).add(nearest)
    p.setXYZ(i, point.x, point.y, point.z)
  }
  return g
}

export function paving(seed: number, width: number, depth: number, material: T.Material) {
  const g = edged(width, .01, depth, Math.ceil(width / .09), Math.ceil(depth / .09), .0025)
  const { position: p, normal, uv } = g.attributes
  const r = random(seed), u = r(), v = r()
  const cornerX = r() < .5 ? -1 : 1, cornerZ = r() < .5 ? -1 : 1
  const loss = .001 + r() ** 3 * .013
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const distance = width / 2 - x * cornerX + depth / 2 - z * cornerZ
    const chip = loss * Math.max(0, 1 - distance / .07) * (.5 + y / .01)
    p.setXYZ(i, x - cornerX * chip, y - chip * .22, z - cornerZ * chip)
    uv.setXY(i, u + (normal.getX(i) ? z : x) * 1.6, v + (normal.getY(i) ? z : y) * 1.6)
  }
  g.computeVertexNormals()
  return new T.Mesh(g, material)
}

export function plank(seed: number, long: number, material: T.Material) {
  const g = edged(.1, .032, long, 5, 18, .003)
  const { position: p, normal, uv } = g.attributes
  const r = random(seed), u = r(), v = r(), bow = .004 + r() * .005, phase = r() * 6
  const split = (r() - .5) * .06, frontLoss = .002 + r() ** 3 * .024, backLoss = r() ** 2 * .015
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const end = long / 2 - Math.abs(z)
    // Leave a flat bearing over each rail. One end has lost a strip along the grain.
    const rise = bow * Math.sin(Math.PI * Math.max(0, end - .15) / (long - .3))
    const notch = Math.max(0, 1 - Math.abs(x - split) / .019) * Math.max(0, 1 - end / .07)
    const edge = Math.sin(z * 9 + phase) * .025 + Math.sin(z * 38 + phase) * .014
    p.setXYZ(i, x * (1 + edge), y + rise, z - Math.sign(z) * notch * (z > 0 ? frontLoss : backLoss))
    uv.setXY(i, u + (normal.getX(i) ? y : x) * 4.2, v + (normal.getZ(i) ? y : z) / 1.6)
  }
  g.computeVertexNormals()
  return new T.Mesh(g, material)
}
