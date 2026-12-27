import * as T from 'three'
import picture from './newspaper.webp'
import { sceneImage } from '../../../../engine/scene-image'
import { hold } from '../../../materials/painted'
import { random } from '../../../../engine/objects'

// An opened-out daily lying flat, creased at the fold with lifted corners. The paper's name is invented.
// Origin at the middle of the underside, the head of the page toward -Z. Metres.
let paper: T.MeshStandardMaterial | undefined
function finish() {
  if (paper) return paper
  const map = new T.Texture()
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  hold(sceneImage(picture).then(image => { map.image = image; map.needsUpdate = true }))
  return paper = new T.MeshStandardMaterial({ map, roughness: .92, side: T.DoubleSide })
}

// Height of the sheet above its origin at (u, v), each -1 to 1 across the page, before the corners lift.
// The fold stands a little proud and the leaves cockle either side of it.
export const newspaperHeight = (u: number, v: number) => .0012 + .004 * Math.max(0, 1 - Math.abs(u) * 9) + .0008 * Math.sin(u * 11 + v * 7)

export function newspaper(width = .62, depth = .44, seed = 5) {
  const r = random(seed), sheet = new T.PlaneGeometry(width, depth, 24, 16).rotateX(-Math.PI / 2)
  const at = sheet.attributes.position
  const lift = [r(), r(), r(), r()]
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / width * 2, v = at.getZ(i) / depth * 2
    const corner = Math.max(0, Math.abs(u) + Math.abs(v) - 1.45) * lift[(u > 0 ? 1 : 0) + (v > 0 ? 2 : 0)]
    at.setY(i, newspaperHeight(u, v) + .022 * corner * corner)
  }
  sheet.computeVertexNormals()
  const g = new T.Group()
  g.add(new T.Mesh(sheet, finish()))
  return g
}
