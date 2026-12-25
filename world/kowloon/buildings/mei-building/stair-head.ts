import * as T from 'three'
import { box, random } from '../../../../engine/objects'
import { about } from '../../../../engine/tag'
import { aged } from '../../../../materials/oxidation'
import { stain } from '../../../../materials/stains'
import { brickHole, cementPatch } from '../../../../components/architecture/render-wear'
import notice from './no-dumping-notice.webp'
import { stairDoor } from './plan'

// Age and repair on the stair head's two outer walls, and what lies on its roof.
export function stairHead(g: T.Group, west: number, south: number, y: number, top: number) {
  const r = random(523), north = -4.15
  const onSouth = (o: T.Object3D, x: number, up: number) => { o.position.set(x, y + up, south); g.add(o) }
  const onWest = (o: T.Object3D, z: number, up: number) => {
    o.position.set(west, y + up, z)
    o.rotation.y = -Math.PI / 2
    g.add(o)
  }
  about(g, 'home-walls', () => {
    onWest(brickHole(.55, .42, 3), -3.35, .55)
    onWest(cementPatch(.8, .65, 7), -2.45, 1.55)
    onSouth(brickHole(.3, .24, 9), west + .2, 1.62)
    onSouth(brickHole(.42, .26, 12), -3.02 - .9, .52)
    onSouth(cementPatch(.66, .5, 4, '#9a998e'), -4.75, 1.9)
    onSouth(cementPatch(.4, .72, 15), stairDoor.to + .27, .85)
    // A cement skirting thrown on against the splash, broken at the doorway.
    const plinth = new T.MeshStandardMaterial({ color: '#57564d', roughness: .98 })
    const run = (from: number, to: number) => {
      for (let x = from; x < to - .01;) {
        const long = Math.min(to - x, .3 + r() * .35), high = .14 + r() * .05
        box(g, [x + long / 2, y + .003 + high / 2, south + .007], [long - .004, high, .014], plinth)
        x += long
      }
    }
    run(west, stairDoor.from - .05)
    run(stairDoor.to + .05, -1.6)
    for (let z = north; z < south - .02;) {
      const long = Math.min(south - z, .3 + r() * .35), high = .14 + r() * .05
      box(g, [west - .007, y + .003 + high / 2, z + long / 2], [.014, high, long - .004], plinth)
      z += long
    }
    // Rain off the roof edge leaves soft streaks, longest under the joints.
    for (let x = west + .2, i = 0; x < -1.8; x += .22 + r() * .3, i++)
      stain(g, 'run', [x, top - .06 - .3, south + .006 + i % 2 * .003], [.1 + r() * .16, .6], 'z+', '#2f2c24', .55 + r() * .25)
    for (let z = north + .2, i = 0; z < south - .1; z += .25 + r() * .3, i++)
      stain(g, 'run', [west - .006 - i % 2 * .003, top - .06 - .3, z], [.1 + r() * .18, .6], 'x-', '#2f2c24', .55 + r() * .25)
    stain(g, 'smudge', [west - .009, y + .3, -3], [1.6, .45], 'x-', '#27301d', .8)

    // A limewashed panel with the block's painted warning.
    const map = new T.TextureLoader().load(notice)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    const sign = new T.Mesh(new T.PlaneGeometry(1.02, .24), new T.MeshStandardMaterial({ map, roughness: .93 }))
    sign.position.set(-4.78, y + 1.3, south + .006)
    g.add(sign)

    // On top: tarred felt patches, bricks holding down a lifting sheet, and a length of old pipe.
    const felt = new T.MeshStandardMaterial({ color: '#24231f', roughness: .9 })
    const patches = [[-3.3, -2.6, .7, .45], [-2.3, -3.55, .55, .6], [-4.1, -3.6, .5, .4]]
    for (const [i, [x, z, w, d]] of patches.entries()) box(g, [x, top + .004 + i * .001, z], [w, .004, d], felt).rotation.y = i * .4 - .3
    box(g, [-2.9, top + .016, -2.5], [.8, .008, .42], aged('#7d8079')).rotation.y = .12
    for (const [x, z, turn] of [[-3.2, -2.42, .4], [-2.6, -2.6, 1.9], [-3.75, -3.3, .8]])
      box(g, [x, top + .055, z], [.21, .062, .1], '#7f4a37').rotation.y = turn
    box(g, [-2.05, top + .03, -2.9], [.05, .05, 1.3], aged('#6a4a36')).rotation.y = .5
  })
}
