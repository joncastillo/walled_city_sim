import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../../engine/objects'
import { reclaimed } from '../../../../materials/reclaimed'
import { floor, tone, type Kit } from './parts'

// Provisional fit within the 1.1 m pavement strip. Leave the back open for the clerk.
export const counterCentre = (width: number) => .84 - width / 2
export const serviceTop = floor + .93
export const rackTop = floor + .91

// Glaze stands proud of the grout. The green courses turn the corners at the same height.
function facing(k: Kit, cx: number) {
  const r = random(302), pieces: T.BufferGeometry[] = []
  const dirt = new T.Color('#604832'), shade = new T.Color()
  const blank = new RoundedBoxGeometry(.097, .097, .008, 1, .002)
  for (let row = 0; row < 8; row++) {
    const y = floor + .138 + row * .1
    const tile = (x: number, z: number, angle: number) => {
      const piece = blank.clone().rotateY(angle).translate(x, y, z)
      const green = row === 1 || row === 6
      const tint = new T.Color(green ? '#326752' : '#cdd0bb').multiplyScalar(.86 + r() * .19)
      const p = piece.attributes.position, colors = new Float32Array(p.count * 3)
      // Ground splash collects along the bottom arris, especially at the ends.
      const splash = (.25 + .24 * r()) * (1 + .4 * Math.abs(x))
      for (let i = 0; i < p.count; i++) {
        const stain = row === 0 ? splash * (1 - T.MathUtils.smoothstep(p.getY(i) - y, -.05, .05)) : 0
        shade.copy(tint).lerp(dirt, stain).toArray(colors, i * 3)
      }
      piece.setAttribute('color', new T.BufferAttribute(colors, 3))
      pieces.push(piece)
    }
    for (let i = -7; i <= 7; i++) tile(i * .1, 1.065, 0)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) tile(side * .755, .71 + i * .1, side * Math.PI / 2)
    }
  }
  const glaze = tone('#fffdf5', .25, 2).clone()
  glaze.vertexColors = true
  k.add(mergeGeometries(pieces), glaze, cx, 0, 0)
}

export function counter(k: Kit, cx: number) {
  const wood = reclaimed(1)
  const trim = new T.MeshStandardMaterial({ color: '#b8bab4', roughness: .32, metalness: .72 })
  k.box(tone('#30261d', .9), cx, floor + .044, .86, 1.44, .086, .335)
  k.box(tone('#746d60', .9), cx, floor + .488, .86, 1.5, .8, .4)
  facing(k, cx)
  k.add(new RoundedBoxGeometry(1.58, .04, .45, 2, .006), wood, cx, serviceTop - .02, .865)
  k.add(new RoundedBoxGeometry(1.56, .022, .007, 2, .003), trim, cx, serviceTop - .02, 1.0945)

  // The case bridges the crate stack on two timber cheeks.
  const rack = cx - .39
  for (const side of [-1, 1]) k.box(wood, rack + side * .29, floor + .44, .439, .028, .878, .35)
  k.box(wood, rack, rackTop - .015, .439, .67, .03, .35)
}
