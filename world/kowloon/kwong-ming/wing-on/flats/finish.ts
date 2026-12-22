import { pegRail } from './peg-rail'
import { papers } from './almanac'
import { housework } from './housework'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { rod, wire } from '../../../../../engine/objects'
import { floorY } from '../plan'
import { pegs } from './carriers'
import { cabinet, hardware, mirror, dress } from './cabinet'
import { finishBunk, finish } from './bunk'
import type { Piece } from '../../furnishing'
import { bedding, cotton } from './bedding'
import { reclaimed } from '../../../../../materials/reclaimed'

export function finishHungBed(bed: T.Group) {
  for (const o of bed.children.slice()) if (o instanceof T.Mesh && o.geometry.type === 'BoxGeometry') {
    const { width: w, height: h, depth: d } = o.geometry.parameters
    if (o.position.y < .06) o.material = reclaimed(2)
    else if (o.position.y === .18 || h === .12 || h === .025) {
      const { x, y, z } = o.position
      bed.remove(o)
      bedding(bed, [x, y - h / 2, z], [w, h, d], h === .12 ? 'ticking' : h === .025 ? 'indigo' : 'calico',
        h === .12 ? 'mattress' : h === .025 ? 'quilt' : 'pillow')
    } else o.material = cotton('indigo')
  }
  return bed
}

// Keep the shelf brackets, round the cases and wrap the fabric stacks in cotton.
function storage(prop: T.Object3D, name: string) {
  const wood = finish('wood')
  for (const [i, o] of prop.children.slice().entries()) {
    if (!(o instanceof T.Mesh)) continue
    if (o.geometry.type !== 'BoxGeometry') {
      o.material = finish('tube')
      continue
    }
    const { width: w, height: h, depth: d } = o.geometry.parameters
    const { x, y, z } = o.position
    if (name === 'loft' && !i) {
      o.material = reclaimed(0)
      continue
    }
    if (name === 'bolts' || i >= 3 && h < .17) {
      prop.remove(o)
      const fabrics = ['rose', 'calico', 'indigo', 'checks', 'jade'] as const
      const print = fabrics[i % fabrics.length]
      if (name === 'bolts') {
        const tuck = i % 2 ? .012 : 0
        bedding(prop, [x, .054 * i, z], [w - tuck, .054, d - tuck], print, 'bolt')
      } else bedding(prop, [x, y - h / 2, z], [w, h, d], print, 'quilt')
      continue
    }
    o.geometry = new RoundedBoxGeometry(w, h, d, 2, .012)
    o.material = i % 2 ? finish('hide') : wood
    const front = z + d / 2
    for (const dx of [-.32, .32]) {
      rod(prop, [x + w * dx, y - .019, front], [x + w * dx, y + .019, front], .006, finish('brass'))
    }
    wire(prop, [[x - .044, y, front], [x - .033, y - .016, front + .009],
      [x + .033, y - .016, front + .009], [x + .044, y, front]], .004, finish('dark'))
  }
}

export function finishFurniture(g: T.Group, items: Piece[], seed: number) {
  const placed = g.children.slice(-items.length)
  for (const [i, [name]] of items.entries()) {
    const prop = placed[i]
    const first = prop.position.y < floorY(2) - .2
    if (name.startsWith('tubebunk')) finishBunk(prop, seed, first)
    if (name === 'loft' || name === 'boxes' || name === 'bolts') storage(prop, name)
    if (name === 'tvcabinet') cabinet(prop, seed)
    if (first && name === 'bags') pegs(prop, seed)
    if (name === 'slash') mirror(prop)
    if (name === 'purpledress') dress(prop)
    if (name === 'wallclothes') pegRail(prop, seed)
    if (['almirah', 'stool', 'table', 'washstand'].includes(name)) hardware(prop, name)
    if (first) papers(prop, name)
    if (first) housework(prop, name)
    if (name !== 'sleepingLoft') continue
    for (const o of prop.children.slice()) {
      if (!(o instanceof T.Mesh)) continue
      if (o.position.y > 1.77 && o.geometry.type === 'BoxGeometry') prop.remove(o)
      else o.material = reclaimed(1)
    }
    bedding(prop, [0, 1.775, 0], [1.59, .08, .75], 'ticking', 'mattress')
    bedding(prop, [.58, 1.853, 0], [.32, .083, .55], 'calico', 'pillow')
    bedding(prop, [-.45, 1.853, 0], [.62, .07, .72], seed % 2 ? 'indigo' : 'rose', 'quilt')
  }
}
