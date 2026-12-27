// The 8/F's painted pictures: the door papers, the trade numbers on the landing and the old resident's portrait.
// The files are flat guides until the painted ones replace them.
import * as T from 'three'
import couplets from '../../../../components/signs/mei-eighth/couplets.webp'
import stamps from '../../../../components/signs/mei-eighth/wall-stamps.webp'
import portrait from '../../../../components/signs/mei-eighth/portrait.webp'
import { add, block, finish } from './flat-kit'

const made = new Map<string, T.MeshStandardMaterial>()
function picture(url: string, clear = false) {
  let m = made.get(url)
  if (m) return m
  const map = new T.TextureLoader().load(url)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  m = new T.MeshStandardMaterial({ map, roughness: .9, transparent: clear, depthWrite: !clear,
    emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .05 })
  made.set(url, m)
  return m
}
// A piece of one picture as a plane on a wall group. 'part' is [left, top, width, height] as shares of the picture.
function piece(w: T.Object3D, material: T.Material, part: [number, number, number, number], wide: number, tall: number, x: number, y: number, z = .006) {
  const shape = new T.PlaneGeometry(wide, tall, 2, 10), uv = shape.attributes.uv, at = shape.attributes.position
  const [a, b, c, d] = part
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, a + uv.getX(i) * c, 1 - b - (1 - uv.getY(i)) * d)
    // Old paste lets go here and there.
    at.setZ(i, Math.max(0, Math.sin(at.getY(i) * 23 + at.getX(i) * 61)) * .0025)
  }
  shape.computeVertexNormals()
  return add(w, shape, material, [x, y, z])
}

// The strips either side of a door and the banner over it, a to b being the opening.
export function doorCouplets(w: T.Object3D, a: number, b: number) {
  const paper = picture(couplets)
  piece(w, paper, [0, 0, .5, .875], .11, .77, a - .12, 1.42)
  piece(w, paper, [.5, 0, .5, .875], .11, .77, b + .12, 1.42)
  piece(w, paper, [0, .875, 1, .125], .5, .0625 * 2, (a + b) / 2, 2.24)
}
// One of the painted numbers, cut from the sheet: 0 drains, 1 moving, 2 wiring, 3 leaks, 4 the two fire warnings.
const cuts: [number, number, number, number][] = [
  [0, 0, .46, .46], [.5, 0, .5, .4], [0, .5, .5, .25], [.5, .46, .5, .26], [0, .74, .5, .24],
]
export function stamp(w: T.Object3D, which: number, x: number, y: number, wide: number) {
  const part = cuts[which]
  piece(w, picture(stamps, true), part, wide, wide * part[3] * 512 / (part[2] * 1024), x, y, .003)
}
export function portraitFrame(w: T.Object3D, x: number, y: number) {
  piece(w, picture(portrait), [0, 0, 1, 1], .22, .29, x, y, .012)
  const wood = finish('#2c1a10', .35, 0, 'wood')
  for (const s of [-1, 1]) {
    block(w, [x + s * .121, y, .012], [.022, .334, .022], wood)
    block(w, [x, y + s * .156, .012], [.22, .022, .022], wood)
  }
}
