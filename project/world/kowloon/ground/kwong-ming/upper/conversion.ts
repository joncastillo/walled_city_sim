import { about, tag } from '../../../../../../engine/tag'
import { sealedDoor } from './sealed-door'
import { kitchenette } from './kitchen'
import { loft } from './loft'
import { attic } from './attic'
import * as T from 'three'
import { box, glow, light, rod, wire } from '../../../../../../engine/objects'
import { wallFinish } from '../../../../../materials/wall-finish'
import { extension, homeCeiling, homeY, opening, partition, loftCeiling, loftY } from './plan'

export function conversion(g: T.Group, scene: T.Scene, tile: T.Material, concrete: T.Material) {
  const first = g.children.length
  const [a, b, c, d] = extension
  const t = partition
  const paint = wallFinish('hall', 23, '#c4c6a2', .5)
  const x = (a + b) / 2
  const high = loftCeiling
  function panel(l: number, r: number, near: number, far: number, low: number, top: number, mat: T.Material = paint) {
    box(g, [(l + r) / 2, (low + top) / 2, (near + far) / 2], [r - l, top - low, far - near], mat)
  }
  panel(a, b + t, c, d, homeY - .19, homeY, tile)
  panel(a, b, c, d, high, high + .17)
  panel(a - t, a, c, d, homeY, high)
  panel(a - t, b, c - t, c, homeY, high)
  about(g, 'home-sealed-door', () => { sealedDoor(g,paint,scene) })
  panel(b, b + t, c, opening[0], homeY, high)
  panel(b, b + t, opening[1], d, homeY, high)
  // At loft level the same opening leads through into the room above the flat.
  panel(b, b + t, opening[0], opening[1], homeY + 2.13, loftY - .05)
  panel(b, b + t, opening[0], opening[1], loftY - .05, loftY + .008, concrete)
  panel(b, b + t, opening[0], opening[1], loftY + 2.13, high)
  panel(b, b + t, opening[0], opening[1], homeY, homeY + .008, concrete)
  loft(g,scene,concrete)
  attic(g)
  const wood = '#634936'
  about(g, 'home-loft-opening', () => { for (const edge of opening)
    box(g, [b + t / 2, homeY + 1.07, edge], [t + .042, 2.14, .048], wood)
  box(g, [b + t / 2, homeY + 2.13, (opening[0] + opening[1]) / 2], [t + .046, .082, 1.2], wood)
  for (const edge of opening) box(g, [b + t / 2, loftY + 1.07, edge], [t + .042, 2.14, .048], wood) })

  kitchenette(g, scene)
  const z = -3.52
  const lamp = homeY+2.23
  const lampStart = g.children.length
  wire(g, [[b, lamp, z], [x,lamp+.04,z], [x,lamp,z]], .012, '#41382d')
  rod(g, [x, lamp, z], [x,lamp-.06,z], .14, '#445648', 24)
  const bulb = glow('#fff3cd', 2)
  rod(g, [x, lamp-.06,z], [x,lamp-.08,z], .11, bulb, 24)
  for (const part of g.children.slice(lampStart)) tag(part, 'home-kitchen-lamp')
  const source = light(scene, [x,lamp-.2,z], '#ffdeb0', 2.65, 3.35)
  source.name = 'kitchen-lamp'
  source.userData.dim = (level:number) => {
    source.intensity = 2.65 * level
    bulb.color.set('#fff3cd').multiplyScalar(.04 + 1.96 * level)
  }
  for (const part of g.children.slice(first)) part.userData.doc ??= 'home-walls'
}
