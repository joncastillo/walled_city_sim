import * as T from 'three'
import { rod, paint, type XYZ } from '../../../engine/objects'

// What a shared toilet and wash room has besides its pan: a small wall sink, a shower head, and a bucket with a
// scoop. Above the fifth floor the water did not reach reliably, so there is always a bucket kept full there.
export const rationedFrom = 6

const enamel = '#d9d6ca', brass = '#b59a5c', steel = '#8b8c84'
const bar = (g: T.Object3D, a: XYZ, b: XYZ, r: number, color: string, sides = 8) => rod(g, a, b, r, paint(color), sides)

// A basin on the wall whose face is at x, standing out towards 'out' (+1 or -1), with its tap and waste pipe.
export function wallBasin(g: T.Object3D, x: number, y: number, z: number, out: number, plumbed = false) {
  const at = x + out * (plumbed ? .14 : .13)
  bar(g, [at, y + .72, z], [at, y + .82, z], .14, enamel, 18)
  bar(g, [at, y + (plumbed ? .82 : .821), z], [at, y + .824, z], .11, '#8f9a98', 18)
  bar(g, [x + out * .02, y + 1.02, z], [x + out * .12, y + 1.02, z], .012, brass)
  bar(g, [x + out * .12, y + 1.02, z], [x + out * .12, y + .95, z], .012, brass)
  bar(g, [x + out * .02, y + 1.02, z], [x + out * .02, y + 1.5, z], .014, steel)
  bar(g, [at, y + .72, z], [x + out * .02, y + .4, z], .018, steel)
  if (plumbed) {
    bar(g, [x, y + 1.5, z], [x + out * .02, y + 1.5, z], .014, steel)
    bar(g, [x, y + .4, z], [x + out * .02, y + .4, z], .018, steel)
  }
}

// A pipe up the wall at x with a shower rose on an arm.
export function shower(g: T.Object3D, x: number, y: number, z: number, out: number, plumbed = false) {
  const pipe = x + out * .02
  if (plumbed) {
    bar(g, [x, y + .95, z], [pipe, y + .95, z], .014, steel)
    bar(g, [x, y + 1.94, z], [pipe, y + 1.94, z], .018, steel)
  }
  bar(g, [pipe, y + .95, z], [pipe, y + 2.02, z], .014, steel)
  bar(g, [pipe, y + 2.02, z], [pipe + out * .2, y + 1.98, z], .012, steel)
  bar(g, [pipe + out * .2, y + 1.99, z], [pipe + out * .22, y + 1.93, z], .065, steel, 14)
  bar(g, [pipe, y + 1.05, z - .045], [pipe, y + 1.05, z + .045], .012, '#a5402f')
}

// A plastic bucket of stored water with a long handled scoop resting in it.
export function bucketAndScoop(g: T.Object3D, x: number, y: number, z: number, immersion = 0) {
  const pail = new T.Mesh(new T.CylinderGeometry(.16, .125, .3, 20, 1, true), paint('#a5402f'))
  pail.position.set(x, y + .15, z)
  g.add(pail)
  bar(g, [x, y, z], [x, y + .012, z], .125, '#a5402f', 20)
  bar(g, [x, y + .24, z], [x, y + .244, z], .148, '#7f9ea4', 20)
  const scoop = y - immersion
  bar(g, [x + .05, scoop + .25, z - .02], [x + .05, scoop + .32, z - .02], .06, '#3f6c9a', 14)
  bar(g, [x + .05, scoop + .31, z - .02], [x - .14, scoop + .42, z + .08], .012, '#3f6c9a')
}
