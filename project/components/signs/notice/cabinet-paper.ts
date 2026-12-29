import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { curlCorner } from './pasted'

// Fraction down the sheet at a given column of the 512-unit print.
export function tideHeight(x: number) {
  return .9 - .045 * Math.sin(x / 71 + 2) - .02 * Math.sin(x / 23)
}

// The fold between the two blocks of type has partly flattened under the paste.
// Keep the centre stuck and let the torn side buckle where the paper got wet.
export function cabinetPaper(width: number, height: number, side: number) {
  const plane = new T.PlaneGeometry(width, height, 64, 56)
  const at = plane.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i)
    const fold = y - height * (.005 - .01 * x / width)
    const ridge = (.0012 + .0005 * Math.sin(39 * x)) * Math.exp(-((fold / .005) ** 2))
    const fromSide = width / 2 - side * x
    const fromFoot = height / 2 + y
    const loose = Math.exp(-fromSide / .016) * (.0014 + .001 * Math.sin(91 * y + 18 * x))
    const torn = .008 * Math.exp(-(((fromSide + fromFoot) / .092) ** 2))
    const wave = Math.sin(114 * x + 27 * y + 1.3 * Math.sin(47 * x))
    const hem = Math.exp(-fromFoot / .018) * (.0016 + .0013 * wave)
    at.setZ(i, ridge + loose + torn + hem)
  }
  curlCorner(plane, -side, .052, .043)
  return plane
}

// A little more sheen where the paste soaked through along the tide line.
export function dampFinish(seed: number) {
  const map = canvasMap(256, 156, c => {
    const r = random(seed)
    const pixels = c.createImageData(256, 156)
    for (let x = 0; x < 256; x++) {
      const tide = 156 * tideHeight(2 * x) + r() * 2
      for (let y = 0; y < 156; y++) {
        const wet = T.MathUtils.smoothstep(y - tide, -4, 5)
        const offset = (y * 256 + x) * 4
        pixels.data[offset + 1] = 213 + 24 * r() - 62 * wet
        pixels.data[offset + 3] = 255
      }
    }
    c.putImageData(pixels, 0, 0)
  })
  map.colorSpace = T.NoColorSpace
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return map
}
