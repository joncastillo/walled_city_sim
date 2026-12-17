import * as T from 'three'
import { carcass } from '../../../../components/props/pork'
import { box, glow, light, random, rod, wire } from '../../../../engine/objects'
import { enamel } from '../../../../components/signs/enamel'
import { aged } from '../../../../materials/oxidation'
import { painted } from '../../../../materials/painted'
import { reclaimed } from '../../../../materials/reclaimed'
import { porkShop, street } from './plan'

// A char siu workshop, after City of Darkness. Its placement and trade name are inferred.
export function charSiu(g: T.Group, scene: T.Scene) {
  const { x, west, east } = porkShop, face = street.south, back = face + 3.8, r = random(77)
  const wall = painted('oldhall', '#8a7a66', 2), dark = '#2c2925', iron = aged('#4e4b42'), steel = aged('#9a9d96')
  box(g, [x, -.042, face + 1.9], [2.89, .084, 3.8], painted('redtile', '#c9b8b0', 1.2))
  box(g, [x, 1.25, back + .05], [east - west, 2.5, .1], wall)
  for (const s of [-1, 1]) box(g, [x + s * 1.525, 1.25, face + 2.015], [.16, 2.5, 3.57], wall)
  box(g, [x, 2.56, face + 2.015], [3.21, .12, 3.57], wall)
  for (const [a, b] of [[west, x - 1.365], [x + 1.365, east]]) box(g, [(a + b) / 2, 1.25, face + .115], [b - a, 2.5, .23], wall)
  box(g, [x, 2.8, face + .115], [east - west, .6, .23], wall)
  const sign = enamel('\u{91d1}\u{8a18}\u{71d2}\u{5473}', 1.9, .46, '#e8d9b0', '#9c1f17', 0, 'KAM KEE ROAST PORK')
  sign.position.set(x, 2.8, face - .03)
  sign.rotation.y = Math.PI
  g.add(sign)

  // Split carcasses on the wet floor, waiting to be washed and cut.
  for (const [name, dx, z, turn] of [['splayed-0', -.32, 1.5, .32], ['splayed-1', .4, 2.35, -2.75]] as const) {
    const pig = carcass(name)
    pig.position.set(x + dx, .002, face + z)
    pig.rotation.y = turn
    g.add(pig)
  }
  // Rails at the front carry finished pork, rails at the back the raw.
  rod(g, [x - 1.42, 2.2, face + .55], [x - .35, 2.2, face + .55], .018, steel, 8)
  rod(g, [x - 1.42, 2.14, face + 3.25], [x + 1.42, 2.14, face + 3.25], .022, steel, 8)
  function hang(dx: number, z: number, high: number, size: number, finish: 'raw' | 'roast') {
    const pig = carcass('hanging', finish)
    pig.position.set(x + dx, high - .12, face + z)
    pig.rotation.y = Math.PI + (r() - .5) * .7
    pig.scale.setScalar(size)
    g.add(pig)
    for (const s of [-1, 1]) wire(g, [[x + dx + s * .05, high + .02, face + z], [x + dx + s * .05 * size, high - .13, face + z]], .004, dark)
  }
  hang(-1.12, .55, 2.2, .72, 'roast')
  hang(-.62, .55, 2.2, .66, 'roast')
  hang(.15, 3.25, 2.14, 1, 'raw')
  hang(.62, 3.25, 2.14, .92, 'raw')
  // Strips of char siu on their hooks.
  const glaze = new T.MeshPhysicalMaterial({ color: '#8c2a12', roughness: .25, clearcoat: .9 })
  for (let i = 0; i < 9; i++) {
    const px = x - 1.36 + i * .052, drop = .26 + r() * .16
    wire(g, [[px, 2.2, face + .5], [px, 1.8, face + .48]], .003, dark)
    const strip = new T.Mesh(new T.CapsuleGeometry(.02 + r() * .008, drop, 4, 10), glaze)
    strip.position.set(px, 1.8 - drop / 2, face + .48)
    strip.rotation.z = (r() - .5) * .12
    g.add(strip)
  }
  // Drum roasting oven with its lid and pipe.
  const oven: [number, number] = [x + 1.05, face + 3.2]
  rod(g, [oven[0], 0, oven[1]], [oven[0], 1.15, oven[1]], .34, aged('#6d685a'), 28)
  for (const y of [.1, .6, 1.12]) rod(g, [oven[0], y, oven[1]], [oven[0], y + .03, oven[1]], .352, iron, 28)
  rod(g, [oven[0], 1.15, oven[1]], [oven[0], 1.2, oven[1]], .3, iron, 28)
  rod(g, [oven[0], 1.2, oven[1]], [oven[0], 1.25, oven[1]], .04, dark, 10)
  // Basins, a blue water drum, gas and the chopping block.
  function basin(px: number, y: number, z: number, size: number, tone: string) {
    const skin = new T.MeshStandardMaterial({ color: tone, roughness: .4, side: T.DoubleSide })
    const shell = new T.Mesh(new T.CylinderGeometry(size, size * .72, size * .55, 26, 1, true), skin)
    shell.position.set(px, y + size * .28, z)
    g.add(shell)
    const rim = new T.Mesh(new T.TorusGeometry(size, .012, 6, 30), skin)
    rim.rotation.x = Math.PI / 2
    rim.position.set(px, y + size * .55, z)
    g.add(rim)
    rod(g, [px, y + .004, z], [px, y + .014, z], size * .72, tone, 26)
  }
  basin(x - 1.05, 0, face + 2.7, .27, '#c4561f')
  basin(x - 1.05, .1, face + 2.7, .29, '#3f6b4c')
  basin(x + 1.12, 0, face + .72, .22, '#c4561f')
  rod(g, [x - 1.14, 0, face + 3.4], [x - 1.14, .86, face + 3.4], .24, '#2f4f78', 24)
  rod(g, [x - .62, 0, face + 3.56], [x - .62, .62, face + 3.56], .13, '#8e9690', 20)
  rod(g, [x - .62, .62, face + 3.56], [x - .62, .72, face + 3.56], .05, iron, 12)
  wire(g, [[x - .62, .72, face + 3.56], [x, .5, face + 3.62], [x + .7, .12, face + 3.45], [oven[0] - .3, .14, oven[1]]], .012, '#7c3524')
  const block: [number, number] = [x + 1.1, face + 1.45]
  rod(g, [block[0], 0, block[1]], [block[0], .62, block[1]], .2, reclaimed(1), 22)
  rod(g, [block[0], .62, block[1]], [block[0], .63, block[1]], .202, '#8a6a48', 22)
  box(g, [block[0] + .02, .642, block[1]], [.19, .008, .1], steel).rotation.y = .5
  rod(g, [block[0] + .1, .645, block[1] - .045], [block[0] + .19, .645, block[1] - .095], .016, '#4a2c17', 8)
  // Buckets on a high shelf.
  box(g, [x - 1.3, 1.62, face + 1.9], [.28, .035, 1.3], reclaimed(2))
  for (let i = 0; i < 3; i++) basin(x - 1.3, 1.64, face + 1.45 + i * .43, .11 + r() * .03, i === 1 ? '#3f6b4c' : '#b9481c')
  box(g, [x, 2.42, face + 1.9], [1.24, .06, .11], iron)
  box(g, [x, 2.38, face + 1.9], [1.2, .025, .08], glow('#e8f4e2', 2.2))
  light(scene, [x, 2.05, face + 1.9], '#ffdcb4', 4.2, 4)
}
