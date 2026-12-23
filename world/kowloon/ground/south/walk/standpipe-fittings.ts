import * as T from 'three'
import { box, rod, wire } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'

// Pipe, taps and cap for the washing post on the pavement. In world metres, on the post of the clinic's model.
export function standpipeFittings() {
  const g = new T.Group(), x = 18.685, z = 15.91
  const zinc = new T.MeshStandardMaterial({ color: '#8a8f86', roughness: .45, metalness: .7 })
  const brass = new T.MeshStandardMaterial({ color: '#a8863c', roughness: .35, metalness: .8, emissive: '#2a1e08' })
  box(g, [x, .955, z], [.37, .05, .37], '#8f8a7c')
  box(g, [x, .988, z], [.29, .022, .29], '#a39d8e')
  // The supply comes up out of the ground on the side away from the washer and crooks over the top.
  const side = x - .2
  wire(g, [[side - .03, 0, z + .1], [side, .12, z + .1], [side, .94, z + .1], [side + .02, 1.04, z + .08], [x - .04, 1.045, z + .02]], .019, zinc)
  for (const y of [.2, .5, .8]) box(g, [side + .008, y, z + .1], [.028, .03, .075], '#6a4128')
  for (const [y, along] of [[.66, -.07], [.4, .06]]) {
    const tz = z + along
    rod(g, [side + .05, y, tz], [side - .07, y, tz], .017, brass, 12)
    rod(g, [side - .055, y, tz], [side - .055, y - .05, tz], .013, brass, 10)
    rod(g, [side - .03, y, tz], [side - .03, y + .045, tz], .007, brass, 8)
    rod(g, [side - .03, y + .045, tz - .032], [side - .03, y + .045, tz + .032], .006, brass, 8)
    rod(g, [side + .022, y, tz], [side + .032, y, tz], .028, '#5f4022', 14)
  }
  // Water running from the upper tap, and the splash it leaves.
  const water = new T.MeshPhongMaterial({ color: '#cfe6ea', transparent: true, opacity: .5, depthWrite: false, shininess: 120 })
  wire(g, [[side - .055, .61, z - .07], [side - .062, .4, z - .07], [side - .068, .06, z - .07]], .006, water)
  const wet = new T.Mesh(new T.CircleGeometry(.17, 28), new T.MeshStandardMaterial({ color: '#2a2a26', transparent: true, opacity: .55, roughness: .08, metalness: .3, depthWrite: false }))
  wet.rotation.x = -Math.PI / 2
  wet.position.set(side - .09, .02, z - .05)
  g.add(wet)
  g.userData.excludeFromBake = true
  return tag(g, 'shop-standpipe')
}
