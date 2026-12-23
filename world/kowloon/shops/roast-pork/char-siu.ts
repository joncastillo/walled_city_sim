import { sections } from '../shared/said'
import * as T from 'three'
import { carcass } from '../../../../components/props/pork'
import { box, glow, light, random, rod, wire } from '../../../../engine/objects'
import { enamel } from '../../../../components/signs/enamel'
import { aged } from '../../../../materials/oxidation'
import { painted } from '../../../../materials/painted'
import { pbrFinish } from '../../../../materials/pbr/maps'
import { reclaimed } from '../../../../materials/reclaimed'
import { porkShop, street } from '../shared/south-plan'
import { roastKitchen } from './char-siu-back'

// A char siu workshop, after City of Darkness. Its placement and trade name are inferred.
export function charSiu(g: T.Group, scene: T.Scene, staff = true) {
  const maps = import.meta.glob<string>('../../../../components/props/pork/textures/*.webp', { eager: true, query: '?url', import: 'default' })
  const { x, west, east } = porkShop, face = street.south, deep = 3.5, back = face + 3.8 + deep, r = random(77)
  const said = sections(g)
  const floor = pbrFinish(maps, 'prop-butcher-floor', { envMapIntensity: .9 }), wall = painted('oldhall', '#3b3a33', 2), dark = '#2c2925', iron = aged('#4e4b42'), steel = aged('#9a9d96')
  floor.userData.grain = 3
  box(g, [x, -.042, face + 1.9 + deep / 2], [2.89, .084, 3.8 + deep], floor)
  box(g, [x, 1.25, back + .05], [east - west, 2.5, .1], wall)
  for (const s of [-1, 1]) box(g, [x + s * 1.525, 1.25, face + 2.015 + deep / 2], [.16, 2.5, 3.57 + deep], wall)
  box(g, [x, 2.56, face + 2.015 + deep / 2], [3.21, .12, 3.57 + deep], wall)
  for (const [a, b] of [[west, x - 1.365], [x + 1.365, east]]) box(g, [(a + b) / 2, 1.25, face + .115], [b - a, 2.5, .23], wall)
  box(g, [x, 2.8, face + .115], [east - west, .6, .23], wall)
  said('shop-kam-kee')
  const sign = enamel('\u{91d1}\u{8a18}\u{71d2}\u{5473}', 1.9, .46, '#e8d9b0', '#9c1f17', 0, 'KAM KEE ROAST PORK')
  // Out past the balcony brackets, so nothing crosses its face.
  sign.position.set(x, 2.8, face - .98)
  for (const dx of [-.8, .8]) {
    const bar = new T.Mesh(new T.BoxGeometry(.025, .025, .98), new T.MeshStandardMaterial({ color: '#3f3b36' }))
    bar.position.set(x + dx, 3.05, face - .49)
    g.add(bar)
  }
  sign.rotation.y = Math.PI
  g.add(sign)
  said('shop-kam-kee-sign')

  // Split carcasses crowd the wet floor, waiting to be washed and cut.
  for (const [name, dx, z, turn, size] of [['splayed-0', -.3, 1.02, .42, 1.22], ['splayed-1', .36, 1.9, -.5, 1.3], ['splayed-0', -.42, 2.72, 2.85, .9]] as const) {
    const pig = carcass(name)
    pig.position.set(x + dx, .004 + (z - 1) * .012, face + z)
    pig.rotation.y = turn
    pig.scale.set(size, size * 1.15, size * 1.12)
    g.add(pig)
  }
  said('shop-pig-carcass')
  // A pale pair hangs in front of the steel door.
  box(g, [x - .1, 1.05, back - .012], [1.04, 2.02, .03], aged('#77807c'))
  for (const s of [-.53, .53]) box(g, [x - .1 + s * .98, 1.05, back - .034], [.05, 2.06, .025], iron)
  box(g, [x + .3, 1.06, back - .045], [.05, .2, .04], iron)
  said('shop-cold-door')
  rod(g, [x - .8, 2.2, back - 0.5], [x + .7, 2.2, back - 0.5], .022, steel, 8)
  for (const [dx, size] of [[-.06, 1], [.1, .95]]) {
    const pig = carcass('hanging')
    pig.position.set(x + dx, 2.08, back - 0.5)
    pig.rotation.y = Math.PI + (r() - .5) * .5
    pig.scale.setScalar(size)
    g.add(pig)
    wire(g, [[x + dx, 2.2, back - 0.5], [x + dx, 2.07, back - 0.5]], .006, dark)
  }
  said('shop-pig-carcass')
  // Drum roasting oven with its lid and pipe.
  const oven: [number, number] = [x + 1.05, back - 0.6]
  rod(g, [oven[0], 0, oven[1]], [oven[0], 1.15, oven[1]], .34, aged('#6d685a'), 28)
  for (const y of [.1, .6, 1.12]) rod(g, [oven[0], y, oven[1]], [oven[0], y + .03, oven[1]], .352, iron, 28)
  rod(g, [oven[0], 1.15, oven[1]], [oven[0], 1.2, oven[1]], .3, iron, 28)
  rod(g, [oven[0], 1.2, oven[1]], [oven[0], 1.25, oven[1]], .04, dark, 10)
  said('shop-drum-oven')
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
  basin(x + 1.17, 0, face + .6, .19, '#a8281c')
  said('shop-basins')
  rod(g, [x - 1.14, 0, back - 0.4], [x - 1.14, .86, back - 0.4], .24, '#2f4f78', 24)
  said('shop-water-drum')
  rod(g, [x - .62, 0, back - 0.24], [x - .62, .62, back - 0.24], .13, '#8e9690', 20)
  rod(g, [x - .62, .62, back - 0.24], [x - .62, .72, back - 0.24], .05, iron, 12)
  wire(g, [[x - .62, .72, back - 0.24], [x, .5, back - 0.18], [x + .7, .12, back - 0.35], [oven[0] - .3, .14, oven[1]]], .012, '#7c3524')
  said('shop-gas-cylinders')
  const block: [number, number] = [x + 1.1, face + 1.45]
  rod(g, [block[0], 0, block[1]], [block[0], .62, block[1]], .2, reclaimed(1), 22)
  rod(g, [block[0], .62, block[1]], [block[0], .63, block[1]], .202, '#8a6a48', 22)
  box(g, [block[0] + .02, .642, block[1]], [.19, .008, .1], steel).rotation.y = .5
  rod(g, [block[0] + .1, .645, block[1] - .045], [block[0] + .19, .645, block[1] - .095], .016, '#4a2c17', 8)
  said('shop-chopping-block')
  // Buckets on a high shelf.
  box(g, [x + 1.33, 1.37, face + 2.3], [.22, .035, .9], reclaimed(3))
  basin(x + 1.3, 1.39, face + 2.5, .12, '#b9481c')
  basin(x + 1.3, 1.39, face + 2.1, .1, '#b9481c')
  box(g, [x - 1.3, 1.62, face + 1.9], [.28, .035, 1.3], reclaimed(2))
  for (let i = 0; i < 3; i++) basin(x - 1.3, 1.64, face + 1.45 + i * .43, .11 + r() * .03, i === 1 ? '#3f6b4c' : '#b9481c')
  said('shop-basins')
  box(g, [x, 2.42, face + 1.9], [1.24, .06, .11], iron)
  box(g, [x, 2.38, face + 1.9], [1.2, .025, .08], glow('#e8f4e2', .8))
  for (const dx of [-.5, .5]) box(g, [x + dx, 2.475, face + 1.9], [.012, .05, .012], iron)
  light(scene, [x, 2.05, face + 1.9], '#ffb98a', 1.3, 3.4)
  said('shop-tube-light')
  roastKitchen(g, scene, x, face, back, staff)
}
