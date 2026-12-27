import * as T from 'three'
import { box, random, rod } from '../../../../../engine/objects'
import { paintedMap } from '../../../../materials/painted'
import { waterRuns } from './end-runs'

// Decades of patching on the three mains: split clamps over pinholes, inner-tube wraps wired on, and paint
// lifting off in scales. The sorts of repair are inferred from period lanes; so are the places.
export function waterWear(g: T.Group, i: number) {
  const { x, y, radius } = waterRuns[i]
  const r = random(907 + i)
  const steel = new T.MeshStandardMaterial({ color: '#8d8d86', roughness: .42, metalness: .75, bumpMap: paintedMap('wornenamel', 'color') })
  const rubber = new T.MeshStandardMaterial({ color: '#1c1b19', roughness: .85, bumpMap: paintedMap('hessian', 'color'), bumpScale: .6 })
  const rusted = new T.MeshStandardMaterial({ color: '#6d3a1d', roughness: .95, bumpMap: paintedMap('wornenamel', 'color'), bumpScale: 3 })
  const lime = new T.MeshStandardMaterial({ color: '#aaa590', roughness: 1 })
  // Split repair clamps: a band on a rubber gasket, drawn tight by two bolts under the pipe.
  for (const z of [-2.6 - i * .55, 2.2 + i * .45]) {
    rod(g, [x, y, z - .062], [x, y, z + .062], radius * 1.08, rubber, 18)
    rod(g, [x, y, z - .05], [x, y, z + .05], radius * 1.17, steel, 18)
    for (const end of [-.03, .03]) {
      for (const side of [-1, 1]) box(g, [x + side * .012, y - radius * 1.17 - .012, z + end], [.007, .03, .022], steel)
      rod(g, [x - .03, y - radius * 1.17 - .016, z + end], [x + .03, y - radius * 1.17 - .016, z + end], .005, rusted, 6)
      for (const side of [-1, 1]) rod(g, [x + side * .018, y - radius * 1.17 - .016, z + end], [x + side * .027, y - radius * 1.17 - .016, z + end], .0095, rusted, 6)
    }
  }
  // A strip of inner tube wound over a weep and lashed with tie wire, its tail hanging.
  for (const z of [-5.9 + i * .45, 5.5 - i * .62]) {
    let at = z - .09
    for (let k = 0; k < 6; k++, at += .03) rod(g, [x, y, at], [x, y, at + .036], radius * (1.07 + r() * .08), rubber, 14)
    for (const dz of [-.065, -.052, .06]) {
      const tie = new T.Mesh(new T.TorusGeometry(radius * 1.17, .0024, 5, 22), steel)
      tie.position.set(x, y, z + dz); tie.rotation.y = (r() - .5) * .2; g.add(tie)
    }
    const tail = box(g, [x + radius * .45, y - radius * 1.05 - .035, z + .05], [.004, .075, .026], rubber)
    tail.rotation.z = .25
  }
  // Scales of paint and rust standing off the metal, thickest on the underside toward the lane.
  const scale = new T.IcosahedronGeometry(1, 0)
  for (const centre of [-1.1, -4.3 - i * .3, .9, 3.8 + i * .2, -9.1, -12.7]) {
    for (let k = 0; k < 14; k++) {
      const a = -1.35 + (r() - .5) * 2.2, z = centre + (r() - .5) * .24
      const flake = new T.Mesh(scale, k % 5 ? rusted : lime)
      flake.position.set(x + Math.cos(a) * radius * 1.01, y + Math.sin(a) * radius * 1.01, z)
      flake.rotation.set(0, 0, a)
      flake.scale.set(.0022 + r() * .0018, .004 + r() * .009, .005 + r() * .014)
      g.add(flake)
    }
  }
}
