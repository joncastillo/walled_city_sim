//<kam-kee-sign
import { hungTube } from '../../../../components/household/hung-tube'
import { kamKeeBoard } from './kam-kee-board'
//kam-kee-sign>
import { sections } from '../shared/said'
import * as T from 'three'
import { drumOven, gasCylinder, waterDrum } from '../../../../components/props/drum'
import { cleaver } from '../../../../components/props/pork/cuts'
import { carcass, spreader } from '../../../../components/props/pork'
import { box, light, random, rod, wire } from '../../../../../engine/objects'
import { enamel } from '../../../../components/signs/enamel'
import { aged } from '../../../../materials/oxidation'
import { painted } from '../../../../materials/painted'
import { pbrFinish } from '../../../../materials/pbr/maps'
import { reclaimed } from '../../../../materials/reclaimed'
import { porkShop, street } from '../shared/south-plan'
import { roastKitchen } from './char-siu-back'

// A baked box keeps its patch of the light map unseen while a modelled fitting stands in its place.
const unseen = new T.MeshStandardMaterial({ visible: false })

// A char siu workshop, after City of Darkness. Its placement and trade name are inferred.
export function charSiu(g: T.Group, scene: T.Scene, staff = true) {
  const maps = import.meta.glob<string>('../../../../components/props/pork/textures/*.webp', { eager: true, query: '?url', import: 'default' })
  const { x, west, east } = porkShop, face = street.south, deep = 3.5, back = face + 3.8 + deep, r = random(77)
  const said = sections(g)
  const floor = pbrFinish(maps, 'prop-butcher-floor', { envMapIntensity: .9 }), wall = painted('oldhall', '#8d8672', 2), iron = aged('#4e4b42'), steel = aged('#9a9d96')
  floor.userData.grain = 3
  box(g, [x, -.042, face + 1.9 + deep / 2], [2.89, .084, 3.8 + deep], floor)
  box(g, [x, 1.25, back + .05], [east - west, 2.5, .1], wall)
  for (const s of [-1, 1]) box(g, [x + s * 1.525, 1.25, face + 2.015 + deep / 2], [.16, 2.5, 3.57 + deep], wall)
  box(g, [x, 2.56, face + 2.015 + deep / 2], [3.21, .12, 3.57 + deep], wall)
  for (const [a, b] of [[west, x - 1.365], [x + 1.365, east]]) box(g, [(a + b) / 2, 1.25, face + .115], [b - a, 2.5, .23], wall)
  box(g, [x, 2.8, face + .115], [east - west, .6, .23], wall)
  said('shop-kam-kee')
  const sign = enamel('\u{91d1}\u{8a18}\u{71d2}\u{5473}', 1.9, .46, '#e8d9b0', '#9c1f17', 0, 'KAM KEE ROAST PORK')
  // Out past the balcony brackets, so nothing crosses its face. It hangs below the two bars, clear of its hood.
  sign.position.set(x, 2.72, face - .98)
  for (const dx of [-.8, .8]) {
    const bar = new T.Mesh(new T.BoxGeometry(.025, .025, 1), aged('#3f3b36'))
    bar.position.set(x + dx, 3.05, face - .5)
    g.add(bar)
  }
  sign.rotation.y = Math.PI
  g.add(sign)
  //<kam-kee-sign
  // Raised gold characters on red lacquer: the plane becomes the street face of a boxed board.
  kamKeeBoard(g, sign, x, 2.72, face - .98)
  //kam-kee-sign>
  said('shop-kam-kee-sign')

  // Split carcasses crowd the wet floor, waiting to be washed and cut.
  for (const [name, dx, z, turn, size] of [['splayed-0', -.3, 1.02, .42, 1.22], ['splayed-1', .08, 2.04, -.5, 1.3], ['splayed-0', -.42, 2.72, 2.85, .9]] as const) {
    const pig = carcass(name)
    pig.position.set(x + dx, .004 + (z - 1) * .012, face + z)
    pig.rotation.y = turn
    pig.scale.set(size, size * 1.15, size * 1.12)
    g.add(pig)
  }
  said('shop-pig-carcass')
  // The cold-room door in the right wall, clear of the range, with a pale pair hung beside it.
  const jamb = x + 1.43, mid = face + 3.7
  box(g, [jamb, 1.05, mid], [.03, 2.02, .96], aged('#77807c'))
  for (const s of [-.5, .5]) box(g, [jamb - .022, 1.05, mid + s], [.025, 2.06, .05], iron)
  box(g, [jamb - .022, 2.1, mid], [.025, .05, 1.05], iron)
  box(g, [jamb - .035, 1.06, mid - .3], [.04, .2, .05], iron)
  for (const y of [.3, 1.05, 1.8]) rod(g, [jamb - .03, y - .06, mid + .47], [jamb - .03, y + .06, mid + .47], .016, steel, 8)
  said('shop-cold-door')
  const hang = x + 1.02, beside = face + 2.68
  rod(g, [hang, 2.2, beside - .32], [hang, 2.2, beside + .32], .022, steel, 8)
  for (const dz of [-.28, .28]) rod(g, [hang, 2.2, beside + dz], [hang, 2.5, beside + dz], .008, steel, 6)
  for (const [dz, size, taper] of [[-.13, .9, .65], [.15, .85, 1]]) {
    const pig = carcass('hanging', 'raw', taper)
    pig.position.set(hang, 2.08, beside + dz)
    pig.rotation.y = Math.PI / 2 + (r() - .5) * .3
    pig.scale.setScalar(size)
    g.add(pig)
    // A loop over the rail, clear of its skin, and a link down to the spreader.
    const loop = new T.Mesh(new T.TorusGeometry(.027, .0045, 8, 24), steel)
    loop.position.set(hang, 2.2, beside + dz)
    g.add(loop)
    rod(g, [hang, 2.173, beside + dz], [hang, pig.position.y + spreader * size, beside + dz], .0045, steel, 8)
  }
  said('shop-pig-carcass')
  // Drum roasting oven with its lid and pipe.
  const oven: [number, number] = [x + 1.05, back - 0.6]
  const roaster = drumOven(.34, 1.15, '#6d685a')
  roaster.position.set(oven[0], 0, oven[1])
  roaster.rotation.y = Math.PI + .5
  g.add(roaster)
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
    // Enamel knocked off the rolled rim to black iron, and a greasy tide ring inside.
    const chip = new T.MeshStandardMaterial({ color: '#17120e', roughness: .55, metalness: .5 })
    for (let k = 0; k < 6; k++) {
      const arc = new T.Mesh(new T.TorusGeometry(size, .0135, 5, 6, .06 + (k % 3) * .07), chip)
      arc.rotation.set(Math.PI / 2, 0, k * 1.13 + px * 7)
      arc.position.set(px, y + size * .55, z)
      g.add(arc)
    }
    const tide = new T.Mesh(new T.TorusGeometry(size * .83, .004, 4, 30).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#6b5132', roughness: .25, transparent: true, opacity: .8 }))
    tide.position.set(px, y + size * .22, z)
    g.add(tide)
  }
  basin(x - 1.05, 0, face + 2.7, .27, '#c4561f')
  basin(x - 1.05, .1, face + 2.7, .29, '#3f6b4c')
  basin(x + 1.17, 0, face + .6, .19, '#a8281c')
  said('shop-basins')
  const water = waterDrum(.24, .86)
  water.position.set(x - 1.18, 0, face + 4.5)
  g.add(water)
  said('shop-water-drum')
  // The range's cylinder stands in the corner before it, its hose run to the firebox front.
  const gas = face + 5.72, firebox = back - 1.27
  const bottle = gasCylinder(.13, .62)
  bottle.position.set(x - 1.28, 0, gas)
  bottle.rotation.y = 1.9
  g.add(bottle)
  wire(g, [[x - 1.28, .72, gas], [x - 1.22, .5, gas + .18], [x - 1.05, .12, firebox - .05], [x - .95, .2, firebox]], .012, '#7c3524')
  said('shop-gas-cylinders')
  const block: [number, number] = [x + 1.1, face + 1.45]
  rod(g, [block[0], 0, block[1]], [block[0], .62, block[1]], .2, reclaimed(1), 22)
  rod(g, [block[0], .62, block[1]], [block[0], .63, block[1]], .202, '#8a6a48', 22)
  const knife = cleaver()
  knife.position.set(block[0] + .03, .63, block[1] - .02)
  knife.rotation.y = .5
  // At work, the cook has it in their hand.
  if (!staff) g.add(knife)
  said('shop-chopping-block')
  // Buckets on a high shelf.
  box(g, [x + 1.33, 1.37, face + 2.3], [.22, .035, .9], reclaimed(3))
  basin(x + 1.3, 1.39, face + 2.5, .12, '#b9481c')
  basin(x + 1.3, 1.39, face + 2.1, .1, '#b9481c')
  box(g, [x - 1.3, 1.62, face + 1.9], [.28, .035, 1.3], reclaimed(2))
  for (let i = 0; i < 3; i++) basin(x - 1.3, 1.64, face + 1.45 + i * .43, .11 + r() * .03, i === 1 ? '#3f6b4c' : '#b9481c')
  said('shop-basins')
  // The plain box keeps its patch in the baked light; the fitting stands in its place.
  box(g, [x, 2.42, face + 1.9], [1.24, .06, .11], unseen)
  const tube = hungTube(1.2, 1.3, .08)
  tube.position.set(x, 2.42, face + 1.9)
  tube.rotation.y = Math.PI / 2
  g.add(tube)
  light(scene, [x, 2.05, face + 1.9], '#ffb98a', 1.3, 3.4)
  said('shop-tube-light')
  roastKitchen(g, scene, x, face, back, staff)
}
