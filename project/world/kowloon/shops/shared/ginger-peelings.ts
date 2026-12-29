import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../../engine/objects'
import { SIEVE_PITCH } from '../../../../components/retail/bamboo-sieve'
import type { restingPlace } from './resting'

// A strip torn along the fibres. The middle rests on the cane and the thin ends curl up.
function peeling(r: () => number) {
  const half = .003 + r() * .003, width = .0013 + r() * .0017
  const curl = .001 + r() * .002, bend = (r() - .5) * .002
  const strip = new T.PlaneGeometry(2, 2, 6, 2)
  const { position, uv } = strip.attributes
  const u = r(), v = r()
  for (let i = 0; i < position.count; i++) {
    const t = position.getX(i), side = position.getY(i)
    const x = t * half * (.85 + r() * .15)
    const z = bend * t * t + side * width * (1 - .68 * t * t) * (.6 + r() * .4)
    const y = curl * t * t * (1 + .4 * t) + Math.abs(side) * (.0002 + r() * .0006)
    position.setXYZ(i, x, y, z)
    uv.setXY(i, u + x / .07, v + z / .06)
  }
  strip.computeVertexNormals()
  return strip
}

export function scatterPeelings(g: T.Group, at: T.Vector3, floor: number, bed: ReturnType<typeof restingPlace>,
  materials: { earth: T.Material, flake: T.Material }) {
  const r = random(901), grit: T.BufferGeometry[] = [], flakes: T.BufferGeometry[] = []
  const placed: { x: number, z: number, radius: number }[] = []
  // Reserve space for the larger curls first. Keep the lowest point over a crossing, away from the holes.
  for (let i = 0; i < 190; i++) {
    const peel = i < 36
    const crossing = () => (Math.round(r() * 14) - 7) * SIEVE_PITCH + (r() - .5) * .002
    const x = crossing(), z = crossing()
    const size = .00055 + r() ** 3 * .00145
    const part = peel ? peeling(r) : new T.DodecahedronGeometry(size).scale(1, .45 + r() * .3, .8 + r() * .4)
    part.rotateY(r() * 2 * Math.PI)
    part.computeBoundingBox()
    const p = part.attributes.position
    let radius = 0
    for (let k = 0; k < p.count; k++) radius = Math.max(radius, Math.hypot(p.getX(k), p.getZ(k)))
    if (Math.hypot(x, z) + radius > .089 || !bed.bare(x, z, radius) ||
        placed.some(a => Math.hypot(x - a.x, z - a.z) < radius + a.radius + .0002)) {
      part.dispose()
      continue
    }
    placed.push({ x, z, radius })
    const tint = new T.Color(peel ? '#fff1cf' : '#62492f').multiplyScalar(.55 + r() * .6)
    const colors = new Float32Array(p.count * 3)
    for (let k = 0; k < p.count; k++) {
      const light = .72 + .28 * Math.min(1, (p.getY(k) - part.boundingBox!.min.y) / .001)
      colors.set([tint.r * light, tint.g * light, tint.b * light], k * 3)
    }
    part.setAttribute('color', new T.BufferAttribute(colors, 3))
    part.translate(x, floor - part.boundingBox!.min.y, z)
    if (peel) flakes.push(part)
    else grit.push(part)
  }
  for (const [parts, material] of [[grit, materials.earth], [flakes, materials.flake]] as const) {
    if (!parts.length) continue
    const mesh = new T.Mesh(mergeGeometries(parts), material)
    mesh.position.copy(at)
    g.add(mesh)
    parts.forEach(part => part.dispose())
  }
}
