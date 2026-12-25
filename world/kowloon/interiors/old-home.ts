// The things made for Mei's old flat, cut from where they stood there and set on their own, so a room module can
// name them. Each has its back to -Z and its middle at the origin, like the other kinds in furnishing.ts. They keep
// their narration tags.
import * as T from 'three'
import { box, rod } from '../../../engine/objects'
import { carrierBag } from '../../../components/household/carrier-bag'
import { orangeNet } from '../../../components/household/carrier-bag/orange-net'
import { about, tag } from '../../../engine/tag'
import { goodsShelf } from '../../../components/household/goods-shelf'
import { reclaimed } from '../../../materials/reclaimed'
import { hungBags } from '../../../components/household/hung-bags'
import { hungBed } from '../../../components/household/hung-bed'
import { bedOverBed } from '../../../components/household/hung-bed/over-bed'
import { umbrella } from '../../../components/household/umbrella'
import { ceilingFan } from '../../../components/household/ceiling-fan'
import { plasticChair } from '../../../components/household/plastic-chair'
import { plasticDrawers } from '../../../components/household/plastic-drawers'
import { atticBags, atticHung } from '../../../components/household/attic-bags'
import { familyWardrobe } from '../ground/kwong-ming/upper/family'
import { flatDetails } from '../ground/kwong-ming/upper/flat-details'
import { storage } from '../ground/kwong-ming/upper/storage'
import { meisThings, meisTableTop, meisPantry } from './meis-things'
import { washing } from '../../../components/household/washing'
import { tableSetting } from '../ground/kwong-ming/upper/dining'
import { kitchenCounter } from '../ground/kwong-ming/upper/kitchen'
import { phoneStand, posters } from '../ground/kwong-ming/upper/joined-home'
import { homeCage } from '../ground/kwong-ming/upper/home-cage'
import { wallCalendar } from '../ground/kwong-ming/upper/flat-fabric'
import { readingMum } from '../ground/kwong-ming/upper/mum'
import { flat, partition, homeY, table, tvSeats } from '../ground/kwong-ming/upper/plan'

// Builds with the old coordinates, then turns the result about the point (x, y, z) that becomes its origin.
function cut(x: number, y: number, z: number, yaw: number, build: (g: T.Group) => void, scale = 1) {
  const outer = new T.Group(), inner = new T.Group()
  build(inner)
  inner.position.set(-x, -y, -z)
  outer.add(inner)
  outer.rotation.y = yaw
  const piece = new T.Group()
  outer.scale.setScalar(scale)
  piece.add(outer)
  return piece
}
// The cage with Mei's towels modelled and pegged, in place of the flat ones.
function meiCage() {
  // Building 1's window (rooms/side-home) as the cage sees it, the cage hanging .15 east of the window's middle.
  const piece = cut(-9.28, homeY, flat[2] - partition, 0, g => homeCage(g, [-.45, .75, .9, 2.15]))
  const towels = new T.Group(), old: T.Mesh[] = []
  if (washing(towels, 'mei-wash-cage')) {
    piece.traverse(o => { if (o instanceof T.Mesh && o.userData.doc === 'home-towels') old.push(o) })
    // Batching merges hidden meshes back in, so it is their material that is switched off.
    const unseen = new T.MeshBasicMaterial({ visible: false })
    for (const o of old) o.material = unseen
    piece.add(tag(towels, 'home-towels'))
  }
  return piece
}
// Adds only those parts of a builder whose narration tag passes.
function only(g: T.Group, keep: (doc: string) => boolean, build: (g: T.Group) => void) {
  const all = new T.Group()
  build(all)
  for (const part of [...all.children]) if (keep(part.userData.doc)) g.add(part)
}
const middle = ([a, b, c, d]: number[]) => [(a + b) / 2, (c + d) / 2]
const quarter = Math.PI / 2
const loose = (build: () => T.Object3D, id: string, y = 0) => () => {
  const g = new T.Group(), thing = build()
  thing.position.y = y
  g.add(tag(thing, id))
  return g
}

export const oldHome: Record<string, () => T.Object3D> = {
  ...meisThings,
  // The high shelf of stored goods, pushed north to clear the rack over the bed.
  highshelf: () => { const g = new T.Group(), shelf = goodsShelf(); shelf.position.x = .1; g.add(shelf); return g },
  'mei-wardrobe': () => cut(-8.1, 0, -2.85, quarter, g => familyWardrobe(g, 0)),
  // Market bags and a net of oranges on a nailed batten. The wall here is only 0.36 wide, from the open corner
  // (x = -0.02) to the door, so all of it hangs toward +X.
  'mei-bags': () => {
    const piece = new T.Group(), g = new T.Group()
    box(g, [.155, 1.79, .011], [.33, .055, .02], reclaimed(1))
    for (const x of [.012, .298]) box(g, [x, 1.79, .022], [.008, .008, .003], '#3c3028')
    for (const [x, y, z, color, size, seed, greens] of [[.082, 1.787, .082, '#ab413b', .84, 3, true], [.222, 1.775, .098, '#d9ad45', .72, 8, false]] as const) {
      const bag = carrierBag({ color, size, seed, greens })
      bag.position.set(x, y, z)
      bag.rotation.y = seed === 3 ? .12 : -.2
      g.add(bag)
    }
    const net = orangeNet()
    net.position.set(.205, 1.29, 0)
    g.add(net)
    piece.add(tag(g, 'home-shopping-bags'))
    return piece
  },
  // The family table with rice bowls, chopsticks, water jug, homework and stools.
  'mei-table': () => cut(middle(table)[0], 0, middle(table)[1], 0, g => {
    const [x, z] = middle(table), [w, d] = [table[1] - table[0], table[3] - table[2]]
    about(g, 'home-table', () => meisTableTop(g, x, z, w, d))
    tableSetting(g, 0)
  }, .8),
  // The set that stood on the kitchen shelf is now the one on the fridge.
  // Its small fridge is left out too: the family's one fridge is under the television.
  // Cut about the counter's middle, as the room places it, with its back parts just proud of the plaster.
  'mei-kitchen': () => cut(-11.056, 0, -3.975, quarter, g => {
    kitchenCounter(g, g, 0)
    g.getObjectByName('kitchen-set')?.removeFromParent()
    const fridge: T.Object3D[] = []
    g.traverse(o => { if (o.userData.doc === 'home-fridge') fridge.push(o) })
    for (const part of fridge) part.removeFromParent()
  }).add(meisPantry(-.724, 1.24, -.064)),
  'mei-phone': () => cut(-9.61, 0, .6, quarter, phoneStand, .6),
  'mei-posters': () => cut(-10.11, 0, -.672, 0, g => posters(g)),
  'mei-calendar': () => cut(.07, 0, 2.07, -quarter, g => wallCalendar(g, { x: 0, side: 1, width: 0, y: 0 } as Parameters<typeof wallCalendar>[1], 1)),
  // The paper blind that hung in the window.
  'mei-shade': () => cut(-9.005, 0, -5.71, 0, g => only(g, doc => doc === 'home-window-shade', inner => flatDetails(inner, 0))),
  // The caged balcony outside the window: its back is the outer face of the wall.
  'mei-cage': meiCage,
  'mei-chair': loose(() => plasticChair('#56766c'), 'home-chairs'),
  // Mei's mother with her book, on her chair. She turns to Mei as she comes near.
  'mei-mum': () => {
    const [a, b, c, d] = tvSeats[0]
    return cut((a + b) / 2, homeY, (c + d) / 2, -2.07 + Math.PI, g => {
      const chair = plasticChair('#865044')
      chair.position.set((a + b) / 2, homeY, (c + d) / 2)
      chair.rotation.y = 2.07
      chair.scale.setScalar(.86)
      g.add(tag(chair, 'home-chairs'))
      const mum = readingMum(g as unknown as T.Scene), mei = new T.Vector3(), self = new T.Vector3()
      mum.update(0, 1, mum.model.position, true)
      // Posed every frame as she is drawn; the batch leaves live things as they are.
      let drawn = false, last = 0
      mum.model.userData.live = true
      mum.model.userData.movedInDraw = true
      mum.model.traverse(o => {
        if (!(o instanceof T.Mesh) || drawn) return
        drawn = true
        o.frustumCulled = false
        o.onBeforeRender = (_renderer, _scene, camera) => {
          const time = performance.now() / 1000
          if (time - last < .015) return
          mum.update(time, Math.min(.1, time - last), mei.copy(camera.position).setY(mum.model.getWorldPosition(self).y), true)
          last = time
        }
      })
    })
  },
  'mei-ceilingfan': loose(() => ceilingFan(.14, 2.6, 1.8), 'thing-ceiling-fan', 2.4),
  // Hung by its crook on a nail, under the bags.
  'mei-umbrella': loose(() => {
    const g = umbrella()
    rod(g, [.028, -.004, -.08], [.028, -.004, .012], .003, '#4c3c2e', 8)
    return g
  }, 'thing-umbrella', 1.36),
  // Two cords take the rail up to the ceiling, 2.52 m above the floor.
  'mei-hungbags': loose(() => {
    const g = hungBags(4, 11)
    for (const x of [-.38, .38]) rod(g, [x, 0, .012], [x, .8, .012], .003, '#4a3a2a', 4)
    return g
  }, 'thing-hung-bags', 1.72),
  'mei-hungbed': loose(() => hungBed(reclaimed(1), .66, 1.7, .8), 'thing-hung-bed', 1.65),
  // 10/F, the flat with the washing machine: in place of the modelled bed of the same size.
  hungbed2: loose(() => bedOverBed(reclaimed(1)), 'thing-hung-bed'),
  // The same bed in the 10/F bunk flat and the 8/F old resident's room.
  'hungbed-flat': loose(() => bedOverBed(reclaimed(1), { variant: 1 }), 'thing-hung-bed'),
  'mei-drawers': loose(() => plasticDrawers(5, 3), 'home-plastic-drawers'),
  'mei-attic-bags': loose(atticBags, 'thing-hung-bags'),
  'mei-attic-hung': loose(atticHung, 'thing-hung-bags'),
  'mei-drawers2': loose(() => plasticDrawers(4, 1), 'home-plastic-drawers'),
}
