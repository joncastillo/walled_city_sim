import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { asCloth } from '../../../../materials/grain'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { about } from '../../../../../engine/tag'
import { topLoader } from '../../../../components/household/top-loader'
import { washBasin } from '../../../../components/household/wash-basin'
import { washTile } from '../../../../components/plumbing/wash-corner/tile'
import { washBucket } from '../../interiors/washroom'
import { paintedMap } from '../../../../materials/painted'
import { sprayBottle } from '../../../../components/props/toiletries'
import { shopFinish } from '../../../../materials/shop-finish'
import { bucketAndScoop, shower } from '../../../../components/plumbing/wet-kit'
import { wallFinish } from '../../../../materials/wall-finish'
import { broom } from '../../../../components/household/broom'
import { bareBulb, campBed, enamelMug, flask, hungSmock, slippers, wallSheet } from '../../../../components/household/rest-corner'
import { stool } from '../../../../components/props/stool'
import { carton } from '../../../../components/household/storeroom'
import { radio } from '../../../../components/household/radio'
import calendar from './prints/calendar.webp'

const solid = (color: string, roughness = .7) => new T.MeshStandardMaterial({ color, roughness })

// The salon's own trigger spray, turned to face out from the shelf.
export function spray(g: T.Group, x: number, y: number, z: number, color: string) {
  const bottle = sprayBottle(color)
  bottle.position.set(x, y, z)
  bottle.rotation.y = Math.PI / 2
  g.add(bottle)
}

// A box of washing powder, its printed face on both broad sides and plain blue card elsewhere.
export function powder(g: T.Group, x: number, y: number, z: number) {
  const face = paintedMap('soapbox', 'color')
  const print = new T.MeshStandardMaterial({ map: face, roughness: .7 })
  const card = shopFinish('greyboard', .8, 0, '#3a66b0', .3)
  box(g, [x, y + .12, z], [.11, .24, .17], card)
  for (const side of [-1, 1]) {
    const front = new T.Mesh(new T.PlaneGeometry(.17, .24), print)
    front.position.set(x + side * .0556, y + .12, z)
    front.rotation.y = side * Math.PI / 2
    g.add(front)
  }
}

// Folded towels in a stack.
export function folded(g: T.Group, x: number, y: number, z: number, n: number) {
  // Each towel is folded in half, so it shows a soft rolled edge and the split between its two leaves.
  const cloth = [asCloth(solid('#8fa4c0', 1)), asCloth(solid('#d6d0bd', 1))]
  for (let i = 0; i < n; i++) {
    const at = y + .02 + i * .042, skew = .008 * Math.sin(i * 2.7 + x * 9)
    for (const [dy, depth] of [[-.01, .2], [.009, .193]] as const) {
      const leaf = new T.Mesh(new RoundedBoxGeometry(.28, .02, depth, 3, .0095), cloth[i % 2])
      leaf.position.set(x + skew, at + dy, z + (dy > 0 ? .002 : 0))
      leaf.rotation.y = skew * 4
      g.add(leaf)
    }
    rod(g, [x + skew - .13, at, z + .093], [x + skew + .13, at, z + .093], .019, cloth[i % 2], 12)
  }
}

// The twin of the flat's top loader, its control panel against the wall on -X.
export function washer(g: T.Group, x: number, y: number, z: number) {
  const machine = new T.Group()
  topLoader(machine)
  machine.position.set(x, y, z)
  machine.rotation.y = Math.PI / 2
  g.add(machine)
  wire(g, [[x, y + .2, z + .28], [x + .08, y + .04, z + .4], [x + .28, y + .02, z + .46]], .022, '#8b8d86')
  // A brass tap on the wall, its green hose clipped into the back of the drum, a towel flung over the lid's corner
  // and the wet patch the old seals leave.
  const brass = solid('#9a7a3a', .4)
  brass.metalness = .7
  rod(g, [x - .3, y + 1.22, z - .2], [x - .22, y + 1.22, z - .2], .016, brass, 12)
  rod(g, [x - .25, y + 1.22, z - .2], [x - .25, y + 1.27, z - .2], .006, brass, 8)
  rod(g, [x - .28, y + 1.272, z - .2], [x - .22, y + 1.272, z - .2], .007, brass, 8)
  wire(g, [[x - .22, y + 1.21, z - .2], [x - .18, y + 1.02, z - .26], [x - .24, y + .86, z - .14], [x - .2, y + .93, z - .02]], .014, '#3f6a4a')
  const cloth = new T.PlaneGeometry(.26, .42, 12, 14), at = cloth.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i), v = .21 - at.getY(i), over = Math.max(0, v - .16)
    // Flat on the lid for its first third, then it falls down the side.
    at.setXYZ(i, u * (1 - over * .5), -over, Math.min(v, .16) - .16 + Math.sin(u * 60) * .014 * Math.min(1, over * 9))
  }
  cloth.computeVertexNormals()
  const towel = new T.Mesh(cloth, new T.MeshStandardMaterial({ color: '#8fa4c0', roughness: 1, side: T.DoubleSide }))
  towel.position.set(x + .1, y + .93, z + .28)
  g.add(towel)
  const pool = new T.Mesh(new T.CircleGeometry(.3, 24), new T.MeshStandardMaterial({ color: '#10120e', roughness: .05, transparent: true, opacity: .4, depthWrite: false }))
  pool.rotation.x = -Math.PI / 2
  pool.scale.set(1.1, .7, 1)
  pool.position.set(x + .34, y + .004, z + .16)
  g.add(pool)
}

// The two rooms behind the salon. (x, z) is the shop's north-west inside corner; the salon wall is at z + 2.6.
export function salonBack(g: T.Group, x: number, z: number) {
  const y = .006, r = random(771)

  about(g, 'shop-salon-walls', () => {
    box(g, [x + .95, .005, z + 3.84], [1.9, .006, 2.48], washTile(1.9, 2.48, true))
    box(g, [x + .006, .8, z + 3.84], [.012, 1.6, 2.48], washTile(2.48, 1.6))
    // The washroom's curtain, drawn most of the way aside. The storage has a door (salon-doors.ts).
    for (let i = 0; i < 5; i++)
      box(g, [x + .73 + i * .045, 1.03, z + 2.63 + (i % 2) * .03], [.05, 2, .012], i % 2 ? '#7a6a3c' : '#8a3a2a')
  })

  // The toilet and wash area: a sink, the washing machine, a bucket and a basket of used towels.
  about(g, 'shop-basin', () => {
    // Wider utility basin behind the curtain. The public photo does not show this corner.
    const basin = washBasin(.62)
    basin.rotation.y = Math.PI / 2
    basin.position.set(x + .19, 0, z + 2.92)
    g.add(basin)
  })
  about(g, 'shop-shower', () => shower(g, x + 1.9, 0, z + 4.55, -1))
  // On the tiles, which stand 8 mm up.
  about(g, 'washroom-bucket', () => bucketAndScoop(g, x + 1.68, .0082, z + 4.2, 0, true))
  about(g, 'home-washer', () => {
    washer(g, x + .31, y, z + 3.55)
    powder(g, x + .12, y + .98, z + 3.34)
    spray(g, x + .14, y + .98, z + 3.76, '#5a8f6a')
  })
  about(g, 'shop-wash-bucket', () => washBucket(g, x + .28, y, z + 4.75))
  about(g, 'shop-folded-towels', () => {
    const bx = x + 1.62, bz = z + 2.95
    rod(g, [bx, y, bz], [bx, y + .34, bz], .17, solid('#a58a55', .9), 18)
    for (let i = 0; i < 11; i++) {
      const a = r() * 6.3, d = r() * .1
      const cloth = box(g, [bx + Math.cos(a) * d, y + .35 + r() * .09, bz + Math.sin(a) * d], [.16 + r() * .1, .03, .09 + r() * .06],
        solid(['#c9c2b0', '#8fa4c0', '#b4a58c', '#d4cdb8'][i % 4], 1))
      cloth.rotation.set((r() - .5) * .9, r() * 3, (r() - .5) * .9)
    }
  })

  // Storage, behind its shut door: shelves of stock along the street side.
  const sx = x + 3.52
  // Keep the portable radio off the counter in the view shown in study-9.
  about(g, 'shop-salon-radio', () => {
    const set = radio('portable', '#3b3a35')
    set.position.set(sx, 2.065, z + 4.6)
    set.rotation.y = -Math.PI / 2
    g.add(set)
  })
  about(g, 'shop-shelf-odds', () => {
    const timber = shopFinish('rosewood', .6, 0, '#88908c', .6), post = shopFinish('rosewood', .6, 0, '#687270', .6)
    for (const high of [.45, 1.0, 1.55, 2.05]) box(g, [sx, high, z + 3.85], [.4, .03, 2.3], timber)
    for (const dz of [2.72, 3.85, 4.98]) for (const dx of [-.18, .18]) box(g, [sx + dx, 1.04, z + dz], [.035, 2.08, .035], post)
    for (let i = 0; i < 5; i++) spray(g, sx - .06, 1.015, z + 2.95 + i * .13, ['#5a8f6a', '#c9b24a', '#6a8fb5'][i % 3])
    for (let i = 0; i < 4; i++) powder(g, sx, 1.015, z + 3.85 + i * .2)
    // Bars of laundry soap, stacked crosswise.
    for (let i = 0; i < 12; i++)
      box(g, [sx - .08 + (i % 3) * .08, .49 + Math.floor(i / 6) * .045, z + 4.3 + (Math.floor(i / 3) % 2) * .15], [.065, .04, .13], shopFinish('manila', .55, 0, '#e8bc48', .3))
    for (const [i, dz] of [2.95, 3.3, 3.65].entries()) folded(g, sx, 1.565, z + dz, 5 - i)
    // Tins of setting lotion and spare bottles.
    for (let i = 0; i < 9; i++) {
      const at = sx + (r() - .5) * .14
      rod(g, [at, 1.565, z + 4 + i * .11], [at, 1.68 + r() * .09, z + 4 + i * .11], .035, shopFinish('tinplate', .34, .6, ['#5f8fca', '#c8594c', '#f9f2dc'][i % 3], .3), 16)
    }
    // Tied cartons of supplies, marked in brush characters: towels, shampoo, sundries. A little askew.
    for (const [dz, high, label, high0, deep, askew] of [[2.95, .32, '\u{6bdb}\u{5dfe}', .47, .42, .05], [3.5, .26, '\u{6d17}\u{982d}\u{6c34}', .47, .42, -.07], [4.45, .3, '\u{96dc}\u{7269}', .47, .42, .03], [3.2, .3, '\u{96dc}\u{7269}', .02, .5, -.04], [4.3, .3, '\u{6bdb}\u{5dfe}', .02, .5, .06]] as const) {
      // The label faces the room, to the west.
      const box0 = carton(deep, high, .34, label)
      box0.position.set(sx, high0, z + dz)
      box0.rotation.y = -Math.PI / 2 + askew
      g.add(box0)
    }
  })
  // The rest of the storage room is where someone from the salon lies down between customers: a folding cot
  // along the washroom partition, with their flask, mug, smocks and slippers. Inferred.
  about(g, 'shop-shelf-odds', () => {
    const place = (o: T.Object3D, dx: number, high: number, dz: number, turn = 0) => {
      o.position.set(x + dx, high, z + dz)
      o.rotation.y = turn
      g.add(o)
    }
    place(campBed(), 2.35, y, 4.08)
    place(stool(solid('#5c3f27', .6), .42, .16), 2.22, y, 2.9)
    place(flask(), 2.17, y + .425, 2.88, 2.2)
    place(enamelMug(), 2.31, y + .425, 2.96, .7)
    place(slippers(), 2.83, y, 3.55, -.15)
    place(wallSheet(calendar), 2.004, 1.66, 3.45, Math.PI / 2)
    place(hungSmock('#6f8f8a', 5), 2.32, 1.72, 5.075, Math.PI)
    place(hungSmock('#b9b3a0', 11), 2.86, 1.66, 5.075, Math.PI)
    // Stood far enough out for its head to clear the wall, the handle tipped back to rest on it.
    const spare = broom(91)
    spare.rotation.z = -.058
    place(spare, 3.14, y, 4.87, -Math.PI / 2)
    place(bareBulb(), 2.65, 2.675, 3.7)
    // Old limewash on the far wall, green to the same height as the sides.
    box(g, [x + 2.875, 1.95, z + 5.072], [1.75, 1.45, .012], wallFinish('paint', 83, '#9a9b93', .34))
    box(g, [x + 2.875, .615, z + 5.072], [1.75, 1.22, .012], wallFinish('paint', 84, '#566b5e', .34))
  })
}
