import * as T from 'three'
import { paint, random, wire } from '../../../../engine/objects'
import { pbrFinish } from '../../../materials/pbr/maps'
import type { XYZ } from '../../../../engine/objects'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

// Jute cloth in one of three tints. The weave tile is 0.25 m, so UVs must be scaled by true size in metres.
export function jute(seed: number) {
  return pbrFinish(maps, 'prop-jute-sack', { color: ['#d9c9a6', '#cdbd98', '#c2ab80'][seed % 3], key: String(seed % 3), envMapIntensity: .15 })
}

export function sack(parent: T.Group, position: XYZ, size: XYZ, tilt: XYZ, seed: number) {
  const r = random(seed)
  const cloth = jute(seed)
  const bundle = new T.Group()
  bundle.position.set(...position)
  bundle.rotation.set(...tilt)
  bundle.scale.set(...size)
  parent.add(bundle)

  const geometry = new T.SphereGeometry(1, 56, 44)
  const points = geometry.attributes.position
  const phase = r() * Math.PI * 2
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i)
    const y = points.getY(i)
    const z = points.getZ(i)
    const angle = Math.atan2(z, x)
    const shoulder = T.MathUtils.smoothstep(y, 0.38, 0.92)
    const fold = 1 + 0.06 * Math.cos(angle * 7 + phase + y * 2) + 0.055 * Math.cos(angle * 3 - y)
    // The fill settles: a fat foot that spreads where it meets the floor.
    const slump = 1 + .2 * Math.exp(-(((y + .55) / .3) ** 2)) * (1 + .4 * Math.cos(angle * 2 + phase))
    // Cloth drawn into the tie pleats; creases run across where the weight folds it.
    const pleat = .09 * T.MathUtils.smoothstep(y, .45, .85) * Math.abs(Math.sin(angle * 8 + phase))
    const crease = .035 * Math.max(0, Math.sin(y * 17 + Math.sin(angle * 3 + phase) * 2.4)) ** 6 * (1 - shoulder)
    const lumps = .03 * Math.sin(x * 7 + phase) * Math.sin(y * 6 - phase) * Math.sin(z * 8 + 1)
    const width = (1 - shoulder * 0.73) * fold * slump * (1 - pleat - crease + lumps)
    const height = Math.max(-0.77, y * 0.91)
    points.setXYZ(i, x * width + height * 0.1, height, z * width)
  }
  geometry.computeVertexNormals()
  const uv = geometry.attributes.uv
  // Whole tiles round the girth, taken from the sphere's own seam, so the weave never smears.
  const turns = Math.max(1, Math.round(2 * Math.PI * size[0] * .8 / .25))
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * turns, points.getY(i) * size[1] / .25)
  bundle.add(new T.Mesh(geometry, cloth))
  // The mouth above the tie flares into loose pleats, open and ragged.
  const neck = new T.CylinderGeometry(1, .5, .2, 48, 4, true)
  const rim = neck.attributes.position
  for (let i = 0; i < rim.count; i++) {
    const x = rim.getX(i), y = rim.getY(i), z = rim.getZ(i), a = Math.atan2(z, x), up = y / .2 + .5
    const k = .24 * (1 + up * (.34 * Math.sin(a * 9 + phase) + .16 * Math.sin(a * 4)))
    rim.setXYZ(i, x * k, y + up * (.03 * Math.sin(a * 5 + phase) + .012 * Math.sin(a * 23)), z * k)
  }
  neck.computeVertexNormals()
  const open = cloth.clone()
  open.side = T.DoubleSide
  const mouth = new T.Mesh(neck, open)
  mouth.position.set(0.09, 0.91, 0)
  mouth.rotation.z = -0.16
  bundle.add(mouth)
  // Twine wound several times, knotted, with the ends left hanging.
  for (let k = 0; k < 4; k++) {
    const tie = new T.Mesh(new T.TorusGeometry(0.133, 0.011, 6, 32), paint(k % 2 ? '#5d4a30' : '#6d583b'))
    tie.rotation.set(Math.PI / 2 + (r() - .5) * .12, (r() - .5) * .12, 0)
    tie.position.set(0.085, .818 + k * .016, 0)
    bundle.add(tie)
  }
  for (const [dx, dz, drop] of [[.17, .1, .18], [.12, .16, .1]]) wire(bundle,
    [[dx, 0.84, dz * .8], [dx + .1, 0.79, dz + .05], [dx + .15, 0.82 - drop, dz + .09]], 0.009, '#6d583b')
  // The sewn side seam, stitch by stitch.
  const seam = phase
  for (let k = 0; k < 22; k++) {
    const row = 6 + Math.round(k * 1.4), col = Math.round(((seam / (Math.PI * 2)) % 1) * 56)
    const i = row * 57 + col
    const at = new T.Vector3().fromBufferAttribute(points, i), out = new T.Vector3().fromBufferAttribute(geometry.attributes.normal, i)
    at.addScaledVector(out, .006)
    const side = new T.Vector3(0, 1, 0).cross(out).normalize().multiplyScalar(.03)
    wire(bundle, [at.clone().sub(side).toArray(), at.clone().addScaledVector(out, .01).toArray(), at.clone().add(side).toArray()], .004, '#4f3f28')
  }
}
