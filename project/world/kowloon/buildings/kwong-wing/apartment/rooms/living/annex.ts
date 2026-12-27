import * as T from 'three'
import { box, glow, rod } from '../../../../../../../../engine/objects'
import { about } from '../../../../../../../../engine/tag'
import { reclaimed } from '../../../../../../../materials/reclaimed'
import { aged } from '../../../../../../../materials/oxidation'
import { stand, type Piece } from '../../../../../interiors/furnishing'
import { bays, corridor } from '../../../plan'
import { finishFurniture } from '../../layouts/finish'
import { chest, tune } from './chest'
import { linen } from './linen'
import type { Room } from '../../module'

export function annex({ kit: { g, solid }, n, bay, kind, y, ceiling }: Room) {
  const x = corridor + .05, z = bays[bay][0] + .05, south = bays[bay][1] - .05
  const wood = reclaimed(1), iron = aged('#655143')
  const seed = 72 + bay
  // A sheet partition screens the sleeping nook from the shared entrance.
  const split = x + 3.51, edge = z + [1.82, 1.72, 1.93][bay]
  for (const at of [edge + .03, south - .03])
    box(g, [split, (y + ceiling) / 2, at], [.07, ceiling - y, .06], wood)
  for (const h of [.085, 1.96]) box(g, [split, y + h, (edge + south) / 2], [.07, .08, south - edge - .12], wood)
  const length = south - edge - .12
  const sheet = aged(['#8f7663', '#72817d', '#8e8478'][bay])
  box(g, [split, y + 1.0225, (edge + south) / 2], [.012, 1.795, length], sheet)
  for (let at = edge + .095; at < south - .08; at += .074)
    box(g, [split - .013, y + 1.0225, at], [.014, 1.795, .023], sheet)
  solid(n, split - .035, split + .035, edge, south)

  const items: Piece[] = [
    ['tubebunk', x + 4.6, z + 2.56, 's', 1.85, .82],
    ['boxes', x + 3.18, z + 2.78, 's', .38, .36],
    ['bags', x + 2.56, south - .03, 's', 0, 0, .22],
    ['loft', x + 2.31, z + .14, 'n', 0, 0],
  ]
  if (kind === 'washer') {
    items.push(['washer', x + 1.8, z + .36, 'n', .6, .56],
      ['drawers', x + 2.7, z + .24, 'n', .83, .44],
      ['radio', x + 2.7, z + .24, 'n', 0, 0, .755],
      ['table', x + 2.31, z + 2.57, 's', .63, .64, .007],
      ['stool', x + 2.86, z + 2.39, 's', .3, .26, .006],
      ['washing', x + 2.64, z + .92, 'n', 0, 0, .375])
  } else if (kind === 'sewing') {
    items.push(['machine', x + 2.31, z + 2.59, 's', .82, .5, .006],
      ['stool', x + 2.98, z + 2.32, 's', .3, .26, .006],
      ['bolts', x + 2.4, z + .26, 'n', .55, .45])
  } else {
    items.push(['tub', x + 2.44, z + .48, 'n', .72, .72],
      ['drawers', x + 2.37, z + 2.74, 's', .83, .44],
      ['radio', x + 2.37, z + 2.74, 's', 0, 0, .755])
  }
  stand(g, y, items)
  const placed = g.children.slice(-items.length)
  finishFurniture(g, items, seed)
  for (const [i, [name, px, pz, , w, d]] of items.entries()) {
    if (w) solid(n, px - w / 2, px + w / 2, pz - d / 2, pz + d / 2)
    if (name === 'drawers') chest(placed[i])
    if (name === 'radio') tune(placed[i])
    if (name === 'washing') {
      linen(placed[i], name, seed)
      for (const end of [px - .78, px + .78])
        rod(g, [end, y + 2.425, pz], [end, ceiling, pz], .006, iron)
    }
  }
  for (const at of [x + 1.58, x + 3.82, x + 5.45])
    box(g, [at, ceiling - .062, (z + south) / 2], [.078, .124, south - z], wood)
  const at = x + 3.82, mid = z + 1.28
  rod(g, [at, ceiling - .124, mid], [at, ceiling - .355, mid], .009, '#272829')
  rod(g, [at, ceiling - .355, mid], [at, ceiling - .41, mid], .037, iron)
  about(g, 'wing-lamp', () => {
    const bulb = new T.Mesh(new T.SphereGeometry(.06, 14, 10), glow('#ffddb1', 1.8))
    bulb.position.set(at, ceiling - .46, mid)
    g.add(bulb)
  })
}
