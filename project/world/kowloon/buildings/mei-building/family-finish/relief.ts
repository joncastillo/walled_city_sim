// What stands proud of the painted faces: paint lifting off the damp patches, and the knocked corners of the wash rooms.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../../../engine/objects'
import { add, finish } from '../flat-kit'
import { frameOf, height, type Face } from '../flat-shell'
import { scheme } from './plan'

// The paints as they look on the wall, under the smoke-yellowing that the painted picture lays over them.
const paint = { upper: '#a6a27d', dado: '#4f6150', old: '#9d8c66', render: '#6b6353' }

// A flake's underside shows as it curls, so these are two-sided and kept apart from the kit's shared finishes.
const skins = new Map<string, T.MeshStandardMaterial>()
function skin(colour: string) {
  let m = skins.get(colour)
  if (!m) skins.set(colour, m = new T.MeshStandardMaterial({ color: colour, roughness: .8, side: T.DoubleSide }))
  return m
}

// A ragged scrap about 'size' across, held along its top and curled 'lift' off the wall at its foot.
function scrap(r: () => number, size: number, lift: number) {
  const n = 11
  const outline = Array.from({ length: n }, (_, i) => {
    const a = i / n * Math.PI * 2, k = size * (.6 + r() * .55)
    return new T.Vector2(Math.cos(a) * k, Math.sin(a) * k * .7)
  })
  const shape = new T.ShapeGeometry(new T.Shape(outline)), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, lift * Math.max(0, .5 - at.getY(i) / size) ** 2)
  shape.computeVertexNormals()
  return shape
}

// Low damp patches only: higher up, hats, bags and pictures hang close to the wall.
export function liftedPaint(w: T.Object3D, face: Face) {
  const r = random(face.seed + 23), { length } = frameOf(face), parts = new Map<string, T.BufferGeometry[]>()
  const put = (colour: string, shape: T.BufferGeometry) => parts.set(colour, [...parts.get(colour) ?? [], shape])
  for (const mark of face.marks ?? []) {
    if (mark.kind !== 'damp' || mark.h > 1) continue
    for (let i = 0; i < 9; i++) {
      const size = .012 + r() ** 2 * .028
      const u = mark.u + (r() - .5) * mark.w * .8, h = mark.h - r() * mark.t * .4 + mark.t * .1
      // Keep clear of the corners, the skirting and the openings.
      if (u < .05 || u > length - .05 || h < .13) continue
      if (face.holes?.some(o => u > o.u[0] - .09 && u < o.u[1] + .09 && h > o.h[0] - .09 && h < o.h[1] + .09)) continue
      // The bare patch it came away from, then what is left hanging over the top of it.
      put(r() < .5 ? paint.render : paint.old, scrap(r, size * 1.15, 0).translate(u, h - size * .3, -.0012))
      put(h < scheme.rail ? paint.dado : paint.upper, scrap(r, size, .006 + r() * .008).translate(u, h, 0))
    }
  }
  for (const [colour, shapes] of parts) add(w, mergeGeometries(shapes), skin(colour), [0, 0, 0])
}

// A rounded plaster corner at x, z, painted to match both faces and chipped to the render where pails and stools hit
// it. 'inward' is the x direction from the corner into the wash-room block.
export function arris(g: T.Object3D, x: number, z: number, inward: 1 | -1) {
  const radius = .011, at = (low: number, top: number, colour: string, inset = 0) =>
    add(g, new T.CylinderGeometry(radius - inset, radius - inset, top - low, 12), finish(colour, .8), [x + inward * .006, (low + top) / 2, z + .006])
  const { rail } = scheme
  at(.09, .42, paint.dado)
  at(.42, .5, paint.render, .0022)
  at(.5, .71, paint.dado)
  at(.71, .745, paint.old, .001)
  at(.745, rail, paint.dado)
  at(rail, 1.31, paint.upper)
  at(1.31, 1.36, paint.old, .0012)
  at(1.36, height - .004, paint.upper)
}
