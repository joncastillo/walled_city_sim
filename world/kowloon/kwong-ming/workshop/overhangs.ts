import * as T from 'three'
import { box, glow, light, rod } from '../../../../engine/objects'
import { northEdge, southEdge } from './map'
import { skyGaps } from './sky-gaps'

export function overhangs(shell: T.Group, scene: T.Scene, concrete: T.Material) {
  const iron = '#483f34'
  const cap = glow('#d7e8f5', 2.3)
  function slab(a: number, b: number, start: number, end: number) {
    box(shell, [(a+b)/2, 3.4, (start+end)/2], [b-a, .18, end-start], concrete)
  }
  let edge = northEdge
  for (const {west, east, north, south} of skyGaps) {
    const mid = (north + south) / 2
    const x = (west + east) / 2
    slab(-1.65, 1.65, edge, north)
    slab(-1.65, west, north, south)
    slab(east, 1.65, north, south)
    for (const side of [-1, 1]) {
      const face = side < 0 ? west : east
      box(shell, [face + side*.09, 6.745, mid], [.18, 6.51, south-north], concrete)
      rod(shell, [face-side*.052, 3.5, north+.18], [face-side*.052, 10, north+.18], .038, iron)
    }
    for (const z of [north, south])
      box(shell, [x, 6.745, z], [east-west, 6.51, .09], concrete)
    for (let z = .5 - 10; z < south; z += 2.5) {
      if (z > north) box(shell, [x, 3.364, z], [east-west, .108, .096], iron)
    }
    const daylight = new T.Mesh(new T.PlaneGeometry(east-west, south-north), cap)
    daylight.rotation.x = Math.PI/2
    daylight.position.set(x, 10, mid)
    shell.add(daylight)
    light(scene, [x, 2.76, mid], '#d6e7ff', 5.7, 4.16)
    edge = south
  }
  slab(-1.65, 1.65, edge, southEdge)
}
