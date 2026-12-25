import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { about } from '../../../../engine/tag'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'
import { stain, type Facing } from '../../../../materials/stains'
import { roofSkin } from '../../../../components/props/roof/skin'
import { waterTank } from '../../../../components/architecture/rooftop'
import { steelDoor } from '../../../../components/architecture/steel-door'
import { potPlant } from '../../../../components/household/balcony-things'
import { plasticChair } from '../../../../components/household/plastic-chair'
import { pail } from '../../../../components/household/pail'
import { oilDrum } from '../../../../components/props/oil-drum'
import { bambooPole } from '../../../../components/props/bamboo-pole'
import { contact } from '../../../../components/props/rubbish/contact'
import { brokenBrick, crushedCan, leafBlade, loosePage } from '../../../../components/props/rubbish/scraps'
import { wovenBasket } from '../../../../components/props/rubbish/spoil'
import { floorY, inner, stair, stairDoor, top } from './plan'
import { gardenBeds, roofGarden } from './roof-garden'

// Mei's roof in 1989: the patched deck, the stair head with its door and water tank, parapet wear and what the
// households keep up here. All of it is inferred from rooftop views of the Walled City; no photo shows this lot.
// Appended after the building and kept out of the light bake, which counts the plain boxes under it.
export function roofFittings(parent: T.Group) {
  const g = new T.Group(), y = floorY(top), r = random(877)
  g.userData.storey = top
  parent.add(g)
  const iron = aged('#4a453d'), rusty = aged('#70462c'), zinc = aged('#8b8d86'), wood = reclaimed(1), dark = reclaimed(3)
  // The stair head's outer faces.
  const head = { west: stair.west - .12, south: stair.south + .12, top: y + 2.42 }
  const place = (o: T.Object3D, x: number, z: number, yaw = 0, up = 0) => {
    o.position.set(x, y + up, z)
    o.rotation.y = yaw
    g.add(o)
    return o
  }
  const shade = (x: number, z: number, wide: number, deep: number) => {
    const at = new T.Group()
    contact(at, wide, deep, .006)
    place(at, x, z)
  }

  about(g, 'home-roof-floor', () => {
    const wide = inner.east - inner.west, long = inner.south - inner.north
    const cx = (inner.west + inner.east) / 2, cz = (inner.north + inner.south) / 2
    // Open over the flights inside the stair head.
    const deck = roofSkin(wide, long, 389, [[-wide / 2, wide / 2, head.south - cz, long / 2], [-wide / 2, head.west - cx, -long / 2, head.south - cz],
      [stair.entry - cx, wide / 2, -long / 2, head.south - cz]], .3)
    // Greyed with soot: the deck's own material, so other roofs keep their pale screed.
    ;((deck.children[0] as T.Mesh).material as T.MeshStandardMaterial).color.set('#c2b9a6')
    place(deck, cx, cz, 0, .002)
    // Litter the wind has banked against the walls.
    const spot = (): [number, number] => {
      const side = Math.floor(r() * 4), along = r(), off = .07 + r() * r() * .3
      if (side === 0) return [inner.west + off, inner.north + 1.3 + along * (long - 1.5)]
      if (side === 1) return [inner.east - off, head.south + .1 + along * (inner.south - head.south - .2)]
      if (side === 2) return [inner.west + .2 + along * (wide - .4), inner.south - off]
      return [head.west + .1 + along * 3.2, head.south + off]
    }
    // Litter from the west wall lies in front of the garden, not under its pots.
    const clear = ([x, z]: [number, number]): [number, number] => {
      const bed = gardenBeds.filter(([, out, from, to]) => x < inner.west + out + .05 && z > from && z < to)
      return bed.length ? [x + Math.max(...bed.map(b => b[1])), z] : [x, z]
    }
    for (let i = 0; i < 46; i++) {
      const bit = new T.Group(), [x, z] = clear(spot())
      if (i < 9) brokenBrick(bit, .08 + r() * .1, i % 3 ? '#8b4f38' : '#77706a', r)
      else if (i < 11) loosePage(bit, r)
      else if (i < 14) { crushedCan(bit, i % 2 ? '#a33a2c' : '#8d9088', r) }
      else leafBlade(bit, .05 + r() * .05, .02 + r() * .015, ['#6d5a2c', '#8a7436', '#4d5a2a'][i % 3], r)
      place(bit, x, z, r() * 6.3, .003)
    }
    // Coax from the mast dragged across to the stair door, and a second lead to the pigeon side.
    const lay = (points: [number, number][], tone: string) => wire(g, points.map(([x, z]): XYZ => [x, y + .012, z]), .007, tone)
    lay([[-4.6, .75], [-4.1, .1], [-3.2, -.55], [-2.9, -1.35], [-2.72, -1.95]], '#1d1c1a')
    lay([[-5.9, .7], [-6.5, -.2], [-6.35, -1.4], [-6.25, -2.3], [-6.12, -2.75]], '#b7b2a2')
  })

  about(g, 'home-roof-parapet', () => {
    // Damp and moss along the foot, runs from under the coping, on each inner face.
    const faces: [Facing, number, number, number][] = [['x+', inner.west + .004, -2.9, inner.south], ['x-', inner.east - .004, head.south, inner.south],
      ['z-', inner.south - .004, inner.west, inner.east], ['z+', inner.north + .004, inner.west, head.west]]
    for (const [facing, at, from, to] of faces) {
      const alongX = facing[0] === 'z'
      const point = (a: number, up: number, lift = 0): XYZ => {
        const off = at + (facing[1] === '+' ? lift : -lift)
        return alongX ? [a, y + up, off] : [off, y + up, a]
      }
      for (let a = from + .35; a < to - .35; a += .55 + r() * .3) {
        stain(g, 'smudge', point(a, .11), [.8 + r() * .4, .3 + r() * .12], facing, r() < .55 ? '#27331c' : '#2b261d', .85)
        if (r() < .75) stain(g, 'run', point(a + r() * .2 - .1, .72, .002), [.16 + r() * .3, .5 + r() * .25], facing, r() < .25 ? '#63402a' : '#34332b', .7)
      }
    }
    // Scupper spouts at the deck with the green tongue the water leaves.
    for (const [x, z, out, facing] of [[inner.west, 1.15, 1, 'x+'], [inner.east, -.55, -1, 'x-'], [inner.east, 2.2, -1, 'x-']] as const) {
      box(g, [x + out * .004, y + .075, z], [.008, .1, .15], '#0d0c0b')
      for (const s of [-1, 1]) box(g, [x + out * .03, y + .045, z + s * .078], [.06, .05, .012], rusty)
      box(g, [x + out * .035, y + .022, z], [.07, .008, .17], rusty)
      stain(g, 'smudge', [x + out * .2, y + .006, z], [.55, .34], 'y+', '#232a19', .85)
    }
  })

  about(g, 'home-walls', () => {
    // The stair door, iron sheet on an angle frame, hooked back a little off the wall.
    const hinge = new T.Group(), leaf = steelDoor(.86, 1.96, 'teal', '#e0e4d4')
    leaf.position.set(-.43, .05, 0)
    hinge.add(leaf)
    place(hinge, stairDoor.from - .012, head.south + .025, .14)
    for (const x of [stairDoor.from - .012, stairDoor.to + .012]) box(g, [x, y + 1.0265, head.south + .006], [.05, 2.053, .024], rusty)
    box(g, [(stairDoor.from + stairDoor.to) / 2, y + 2.078, head.south + .006], [stairDoor.to - stairDoor.from + .08, .05, .024], rusty)
    // Raised sill that keeps the rain off the stair.
    box(g, [(stairDoor.from + stairDoor.to) / 2, y + .03, head.south - .06], [stairDoor.to - stairDoor.from - .004, .06, .13], wood)
    // A tin hood on two struts.
    const hood = box(g, [(stairDoor.from + stairDoor.to) / 2, y + 2.24, head.south + .17], [1.14, .014, .36], zinc)
    hood.rotation.x = .24
    for (const x of [stairDoor.from - .05, stairDoor.to + .05]) rod(g, [x, y + 2.02, head.south], [x, y + 2.2, head.south + .3], .008, iron, 6)
    // Iron rungs up the west side to the tank.
    const rung = head.west - .11
    for (const z of [-2.75, -2.37]) {
      rod(g, [rung, y + .28, z], [rung, y + 2.9, z], .014, rusty, 8)
      for (const h of [.35, 1.35, 2.3]) rod(g, [rung, y + h, z], [head.west, y + h, z], .009, iron, 6)
    }
    for (let h = .34; h < 2.6; h += .3) rod(g, [rung, y + h, -2.75], [rung, y + h, -2.37], .01, iron, 8)
    // Lime runs and soot down the stair head's face.
    for (let i = 0; i < 9; i++) stain(g, 'run', [head.west + .25 + i * .34 + r() * .12, head.top - .42 - r() * .06, head.south + .003 + i * .0002],
      [.2 + r() * .25, .7 + r() * .12], 'z+', i % 3 ? '#3d3b30' : '#6a4a30', .6)
    for (let x = head.west + .35; x < stairDoor.from - .4; x += .62) stain(g, 'smudge', [x, y + .16, head.south + .004], [.85, .38], 'z+', '#28301e', .8)
    // A fuse and aerial splitter box with its leads.
    box(g, [-4.05, y + 1.52, head.south + .04], [.26, .32, .08], aged('#56604f'))
    box(g, [-4.05, y + 1.52, head.south + .083], [.21, .27, .006], aged('#6b7563'))
    rod(g, [-4.0, y + 1.52, head.south + .086], [-4.0, y + 1.52, head.south + .1], .012, zinc, 10)
    for (const [dx, tone] of [[-.07, '#1d1c1a'], [0, '#b7b2a2'], [.07, '#1d1c1a']] as const)
      wire(g, [[-4.05 + dx, y + 1.68, head.south + .04], [-4.05 + dx * 1.6, y + 2.05, head.south + .02], [-4.3 + dx * 3, head.top - .05, head.south + .02], [-4.4 + dx * 3, head.top + .15, head.south - .2]], .006, tone)

    // The tank on the stair head roof and its feed: down the face to a standpipe tap.
    place(waterTank(4), -5.05, -3.1, .4, head.top - y)
    const run: XYZ[] = [[-5.2, head.top + .88, -2.75], [-5.45, head.top + .15, -2.2], [-5.5, head.top + .06, head.south + .05]]
    wire(g, run, .022, zinc)
    rod(g, run[2], [-5.5, y + .62, head.south + .05], .022, zinc, 10)
    for (const h of [.75, 1.5, 2.25]) box(g, [-5.5, y + h, head.south + .03], [.08, .025, .06], rusty)
    rod(g, [-5.5, y + .66, head.south + .05], [-5.5, y + .66, head.south + .16], .016, aged('#9a7c3c'), 10)
    rod(g, [-5.5, y + .66, head.south + .14], [-5.5, y + .6, head.south + .15], .012, aged('#9a7c3c'), 8)
    rod(g, [-5.54, y + .705, head.south + .11], [-5.46, y + .705, head.south + .11], .007, rusty, 6)
  })

  // Herbs, spring onions and an aloe on a plank across bricks under the tap side of the stair head.
  const bench = head.south + .2
  for (const x of [-5.15, -4.35, -3.82]) for (let i = 0; i < 3; i++) box(g, [x, y + .034 + i * .066, bench], [.11, .062, .22], i % 2 ? '#7c4533' : '#8a5039')
  box(g, [-4.48, y + .217, bench], [1.55, .035, .26], wood)
  for (const [i, kind] of (['leafy', 'onions', 'aloe', 'onions', 'leafy', 'aloe'] as const).entries())
    place(potPlant(kind, 40 + i * 3), -5.1 + i * .255 + (r() - .5) * .04, bench + (r() - .5) * .05, r() * 6, .235)
  place(potPlant('leafy', 71), -5.82, bench + .02, 1.2)
  place(pail('#4f7f9a', .13, .24), -5.5, head.south + .2, .5)
  stain(g, 'smudge', [-5.5, y + .007, head.south + .28], [.6, .5], 'y+', '#1f2118', .8)
  shade(-4.48, bench, 1.6, .4)

  // By the east parapet: a chair for the evening and a tray of vegetable drying on a crate.
  place(plasticChair('#a8503a'), -1.86, .62, -Math.PI / 2 - .2)
  shade(-1.86, .62, .6, .6)
  const crate: XYZ = [-1.91, y + .19, 1.45]
  for (const s of [-1, 1]) for (const t of [-1, 1]) box(g, [crate[0] + s * .2, y + .19, crate[2] + t * .15], [.04, .38, .04], dark)
  for (const h of [.06, .2, .34]) {
    for (const t of [-1, 1]) box(g, [crate[0], y + h, crate[2] + t * .172], [.44, .08, .014], wood)
    for (const s of [-1, 1]) box(g, [crate[0] + s * .222, y + h, crate[2]], [.014, .08, .33], wood)
  }
  const tray = new T.Group()
  const weave = new T.Mesh(new T.CylinderGeometry(.3, .3, .012, 36), reclaimed(2))
  const rim = new T.Mesh(new T.TorusGeometry(.3, .014, 8, 40).rotateX(Math.PI / 2), aged('#8a6a35'))
  rim.position.y = .016
  tray.add(weave, rim)
  for (let i = 0; i < 130; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * .26
    box(tray, [Math.cos(a) * d, .012 + r() * .008, Math.sin(a) * d], [.05 + r() * .03, .007, .012], ['#9a7b3c', '#7d6030', '#a58c50'][i % 3]).rotation.y = r() * 3
  }
  place(tray, crate[0], crate[2], 0, .386)
  shade(crate[0], crate[2], .55, .45)

  // South-east corner: washing day under the lines.
  place(pail('#b0493c', .17, .26), -1.79, 2.84, 2.1)
  const basket = new T.Group()
  wovenBasket(basket, random(19))
  place(basket, -1.79, 2.46, 1)
  shade(-1.79, 2.84, .4, .4)
  shade(-1.79, 2.46, .38, .38)
  stain(g, 'smudge', [-2.05, y + .008, 2.65], [1, .8], 'y+', '#23241c', .75)

  // South-west corner: a rain drum, offcuts of timber and spare bricks waiting for a use.
  place(oilDrum({ paint: '#3d5560', seed: 12 }), -8.1, 2.77, .7)
  shade(-8.1, 2.77, .52, .52)
  for (let i = 0; i < 4; i++) {
    const long = 1.15 + i * .13, plank = box(g, [inner.west + .17 - i * .008, y + long * .48, 2.42 - i * .105], [.026, long, .085], i % 2 ? wood : dark)
    plank.rotation.z = .25 - i * .012
    plank.rotation.x = (i - 1.5) * .02
  }
  for (let i = 0; i < 11; i++) {
    const row = i < 5 ? 0 : i < 9 ? 1 : 2, k = i - [0, 5, 9][row]
    box(g, [-7.6 + (k + row * .5) * .1, y + .033 + row * .064, 2.94 + row * .006], [.095, .06, .21], i % 4 ? '#854b37' : '#6f665c').rotation.y = (r() - .5) * .12
  }
  // Spare drying poles lying along the foot of the south parapet.
  for (let i = 0; i < 3; i++) bambooPole(g, [-6.45 + i * .1, y + .03, inner.south - .05 - i * .065], [-3.65 + i * .1, y + .03, inner.south - .07 - i * .062], .027, { seed: 3 + i, lash: i === 1 ? [.2, .75] : [] })

  // The potted garden along the west parapet.
  about(g, 'home-roof-garden', () => { place(roofGarden(), inner.west, 0) })

  g.traverse(o => { o.userData.excludeFromBake = true })
}
