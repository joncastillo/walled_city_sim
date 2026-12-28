import { bathStool } from './bath/stool'
import { pegRail } from './peg-rail'
import { papers } from './almanac'
import { fitMachine } from './sewing/machine'
import { housework } from './housework'
import { foldedTowel } from './bath/cases'
import { bathTub } from './bath/tub'
import { bathCan } from './bath/can'
import * as T from 'three'
import { luggage } from './luggage'
import { floorY } from '../../plan'
import { pegs } from './carriers'
import { cabinet, hardware, mirror, dress } from './cabinet'
import { finishBunk, finish } from './bunk'
import type { Piece } from '../../../../interiors/furnishing'
import { bedding, cotton } from './bedding'
import { reclaimed } from '../../../../../../materials/reclaimed'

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
function storage(prop: T.Object3D, name: string, seed: number, fitted = false) {
  let base = fitted ? .0006 : 0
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
    if (name === 'bolts' || h < .17) {
      prop.remove(o)
      const fabrics = ['rose', 'calico', 'indigo', 'checks', 'jade'] as const
      const print = fabrics[i % fabrics.length]
      if (name === 'bolts') {
        const tuck = i % 2 ? .012 : 0
        bedding(prop, [x, .054 * i, z], [w - tuck, .054, d - tuck], print, 'bolt')
      } else if (name === 'boxes') {
        // Keep the folded tea towels flat where each one supports the next.
        const layers = i === 2 ? 3 : 1
        for (let j = 0; j < layers; j++) {
          const fabric = fabrics[(seed + i + j) % fabrics.length]
          if (fitted && layers === 3) {
            foldedTowel(prop, [x, base + j * h / layers, z], [w, h / layers, d], fabric, j)
            continue
          }
          bedding(prop, [x + j * .004, base + j * h / layers, z], [w - j * .009, h / layers, d - j * .006],
            fabric, layers === 1 ? 'quilt' : 'bolt')
        }
        base += h
      } else bedding(prop, [x, y - h / 2, z], [w, h, d], print, 'quilt')
      continue
    }
    prop.remove(o)
    if (fitted) {
      // Leave room for the handle inside the original collision footprint.
      luggage(prop, [x, base, z - .006], [w, h - .0005, d - .014], seed + i, true)
    } else luggage(prop, [x, name === 'loft' ? 1.875 : base, z], [w, h, d], seed + i)
    base += h
  }
}

export function finishFurniture(g: T.Group, items: Piece[], seed: number, flat1A?: T.Object3D[]) {
  const placed = flat1A ?? g.children.slice(-items.length)
  for (const [i, [name]] of items.entries()) {
    const prop = placed[i]
    // Floor shadows can shift the tail slice. Find the 1C machine by its tag.
    if (name === 'machine') {
      const [, x, z] = items[i]
      const machine = g.children.find(o => o.userData.furnishing === 'machine' && o.position.x === x && o.position.z === z)
      if (machine && machine.position.y < floorY(2) - .2) fitMachine(machine)
      continue
    }
    if (prop.userData.furnishing === 'machine') continue
    const first = prop.position.y < floorY(2) - .2
    if (name.startsWith('tubebunk')) finishBunk(prop, seed, first)
    if (name === 'loft' || name === 'boxes' || name === 'bolts') storage(prop, name, seed, !!flat1A && name === 'boxes')
    if (name === 'tvcabinet') cabinet(prop, seed)
    if (first && name === 'bags') pegs(prop, seed)
    if (name === 'slash') mirror(prop)
    if (name === 'purpledress') dress(prop)
    if (name === 'wallclothes') pegRail(prop, seed)
    if (flat1A && name === 'stool') bathStool(prop)
    else if (['almirah', 'stool', 'table', 'washstand'].includes(name)) hardware(prop, name)
    if (first) papers(prop, name)
    if (flat1A && name === 'tub') bathTub(prop)
    else if (flat1A && name === 'can') bathCan(prop)
    else if (first) housework(prop, name)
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
