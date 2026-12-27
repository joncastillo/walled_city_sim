import * as T from 'three'
import { box, random, wire } from '../../../../../engine/objects'
import { about } from '../../../../../engine/tag'
import { aged } from '../../../../materials/oxidation'
import { stain } from '../../../../materials/stains'
import { dripCoping } from '../../../../components/architecture/drip-coping'
import { brickHole, cementPatch } from '../../../../components/architecture/render-wear'
import notice from './no-dumping-notice.webp'
import { inner, stairDoor } from './plan'

// Age and repair on the stair head's two outer walls, and what lies on its roof.
export function stairHead(g: T.Group, west: number, south: number, y: number, top: number) {
  const r = random(523), north = inner.north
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
    // A coping on the two free edges of the roof slab, mitred at their corner. One piece has lost its nose.
    const southEdge = dripCoping(inner.east - west, 61, { mitre: 'start', spall: [.92, 1.27] })
    southEdge.position.set(west, top, south)
    const westEdge = dripCoping(south - north, 67, { mitre: 'end' })
    westEdge.position.set(west, top, north)
    westEdge.rotation.y = -Math.PI / 2
    g.add(southEdge, westEdge)

    // Rain gets past the drip at the joints and leaves long streaks there, with faint short ones between.
    // Streaks start under the lip. Over the doorway they stop above the hood.
    const lip = top - .026
    const streak = (face: 'south' | 'west', at: number, wide: number, long: number, tint: string, opacity: number, layer: number) => {
      const out = .0055 + layer * .0008
      const [from, to] = face === 'south' ? [west, inner.east] : [north, south]
      const a = Math.min(to - wide / 2, Math.max(from + wide / 2, at))
      const door = face === 'south' && a + wide / 2 > stairDoor.from - .1 && a - wide / 2 < stairDoor.to + .1
      const drop = door ? Math.min(long, .1) : long
      stain(g, 'run', face === 'south' ? [a, lip - drop / 2, south + out] : [west - out, lip - drop / 2, a],
        [wide, drop], face === 'south' ? 'z+' : 'x-', tint, opacity)
    }
    for (const [face, edge, start] of [['south', southEdge, west], ['west', westEdge, north]] as const) {
      const [from, to] = face === 'south' ? [west, inner.east] : [north, south]
      for (const [i, joint] of (edge.userData.joints as number[]).entries()) {
        streak(face, start + joint, .11 + r() * .1, .55 + r() * .75, '#2f2c24', .75, 0)
        // Lime washed out of the cement dries pale beside some joints.
        if (i % 3 === 1) streak(face, start + joint + .07, .06 + r() * .04, .25 + r() * .3, '#d2cfbf', .4, 1)
      }
      for (let a = from + .12, i = 0; a < to - .05; a += .16 + r() * .22, i++)
        streak(face, a, .1 + r() * .18, .16 + r() * r() * .6, '#3a372c', .5, 2 + i % 2)
      // The wall stays damp in the shelter of the lip.
      for (let a = from + .3; a < to - .2; a += .55)
        streak(face, a, .6, .09 + r() * .06, '#242a1c', .6, 4)
    }
    // Rust from the bare bar.
    streak('south', west + 1.04, .09, .7, '#7a3f1f', .7, 5)
    streak('south', west + 1.2, .05, .4, '#7a3f1f', .7, 5)

    // The slab has crept on the brickwork and cracked the render along the joint under it.
    for (const face of ['south', 'west'] as const) {
      const [from, to] = face === 'south' ? [west, inner.east] : [north, south]
      const points: [number, number, number][] = []
      for (let a = from; a < to; a += .09 + r() * .08) {
        const up = y + 2.3 + (r() - .5) * .014
        points.push(face === 'south' ? [a, up, south] : [west, up, a])
      }
      points.push(face === 'south' ? [to, y + 2.3, south] : [west, y + 2.3, to])
      wire(g, points, .0022, '#35322a')
    }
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
