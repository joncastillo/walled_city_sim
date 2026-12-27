import * as T from 'three'
import { box, random, rod } from '../../../../../../engine/objects'
import { yagiAerial } from '../../../../../components/electrical/yagi-aerial'
import { tinShed } from '../../../../../components/architecture/tin-shed'

// What breaks each distant block's skyline: parapet, stair head, and by painting a different household habit on the
// roof. None is recorded; all inferred. Origin at the middle of the roof, width along X.
export function tenementRoof(kind: number, width: number, depth: number, render: string) {
  const g = new T.Group(), r = random(911 + kind * 57 + Math.round(width))
  const w = width / 2, d = depth / 2
  for (const s of [-1, 1]) {
    box(g, [0, .42, s * (d - .09)], [width, .84, .18], render)
    box(g, [s * (w - .09), .42, 0], [.18, .84, depth - .36], render)
  }
  box(g, [-w * .45, 1.35, d * .2], [2.6, 2.7, 3], render)
  box(g, [-w * .45, 2.76, d * .2], [2.9, .12, 3.3], '#6c685e')
  if (kind === 0) {
    // Water tanks up on brick piers, with their down pipes.
    for (const x of [-.05, .3, .65]) {
      for (const dx of [-.55, .55]) box(g, [w * x + dx, .5, -d * .2], [.3, 1, 1.3], '#86604c')
      rod(g, [w * x, 1, -d * .2], [w * x, 2.5, -d * .2], .85, '#8d9690', 18)
      rod(g, [w * x, 2.5, -d * .2], [w * x, 2.62, -d * .2], .3, '#6f746c', 12)
      rod(g, [w * x + .5, 1, -d * .2], [w * x + .5, 0, -d * .2], .045, '#55584f', 8)
    }
  } else if (kind === 1) {
    // Squatters' sheet sheds in a row.
    for (let i = 0; i < 3; i++) {
      const shed = tinShed(1.9 + r(), 1.7 + r() * .3, 1.8, 40 + i)
      shed.position.set(-w * .05 + i * w * .34, 0, -d + 1.9)
      g.add(shed)
    }
  } else if (kind === 2) {
    // A thicket of television aerials, one mast to a flat.
    for (let i = 0; i < 16; i++) {
      const mast = yagiAerial(1.8 + r() * 1.6, 60 + i)
      mast.position.set(-w + .8 + r() * (width - 1.6), .84, -d + .14 + (i % 3) * .5)
      mast.rotation.y = r() * .7
      g.add(mast)
    }
  } else {
    // Bamboo drying frames hung with sheets.
    for (let i = 0; i < 4; i++) {
      const x = -w * .1 + i * w * .27, z = -d + 1 + r()
      for (const s of [-1, 1]) rod(g, [x + s * .8, 0, z], [x + s * .8, 2.1, z], .035, '#a58f5c', 6)
      rod(g, [x - .95, 2.02, z], [x + .95, 2.02, z], .03, '#a58f5c', 6)
      for (const dx of [-.38, .4]) box(g, [x + dx, 1.45 - r() * .1, z], [.62, 1.1, .03], ['#d8d4c6', '#8d4436', '#4a6488', '#b59a54'][Math.floor(r() * 4)])
    }
  }
  return g
}
