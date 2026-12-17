import { kitchenette } from './kitchen'
import * as T from 'three'
import { box, glow, light, rod, wire } from '../../../../../engine/objects'
import { wallFinish } from '../../../../../materials/wall-finish'
import { extension, firstCeiling, firstY, opening, partition, secondCeiling, slabEnd } from './plan'

export function conversion(g: T.Group, scene: T.Scene, tile: T.Material, concrete: T.Material) {
  const [a, b, c, d] = extension
  const t = partition
  const paint = wallFinish('paint', 23, '#c4c6a2', .45)
  const x = (a + b) / 2
  const high = secondCeiling
  function panel(l: number, r: number, near: number, far: number, low: number, top: number, mat: T.Material = paint) {
    box(g, [(l + r) / 2, (low + top) / 2, (near + far) / 2], [r - l, top - low, far - near], mat)
  }
  panel(a, b + t, c, d, firstY - .19, firstY, tile)
  panel(a, b, c, d, high, high + .17)
  panel(a - t, a, c, d, firstY, high)
  panel(a - t, b, c - t, c, firstY, high)
  panel(a - t, b, d, d + t, firstCeiling, high)
  panel(b, b + t, c, opening[0], firstY, high)
  panel(b, b + t, opening[1], d, firstY, high)
  panel(b, b + t, opening[0], opening[1], firstY + 2.13, high)
  panel(b, b + t, opening[0], opening[1], firstY, firstY + .008, concrete)
  panel(a, b, c, slabEnd, firstCeiling, firstCeiling + .32, concrete)
  const wood = '#634936'
  for (const edge of opening)
    box(g, [b + t / 2, firstY + 1.07, edge], [t + .042, 2.14, .048], wood)
  box(g, [b + t / 2, firstY + 2.13, (opening[0] + opening[1]) / 2], [t + .046, .082, 1.2], wood)

  // The remaining strip of floor serves as overhead storage.
  for (const [dx, h, color] of [[-.55,.38,'#956542'], [0,.47,'#b48f62'], [.53,.32,'#816d54']] as const) {
    const y = firstCeiling + .32 + h / 2
    box(g, [x + dx, y, c + .45], [.49, h, .55], color)
    box(g, [x + dx, y, c + .727], [.059, h, .005], '#c09d67')
    box(g, [x + dx + .13, y, c + .728], [.12, .075, .006], '#e1d7bb')
  }
  kitchenette(g, scene)
  const z = -3.52
  wire(g, [[a, high - .08, z], [x, high - .11, z], [x, 5.16, z]], .012, '#41382d')
  rod(g, [x, 5.18, z], [x, 5.09, z], .14, '#445648', 24)
  rod(g, [x, 5.09, z], [x, 5.05, z], .11, glow('#fff3cd', 2), 24)
  light(scene, [x, 4.91, z], '#ffdeb0', 2.65, 3.35)
}
