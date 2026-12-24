import * as T from 'three'
import { lightGraphics } from '../../../../../engine/quality'
import { marketStall } from '../../../../../components/street/market-stall'
import { produceTray } from '../../../../../components/street/market-stall/wares'
import { motorbike } from '../../../../../components/vehicles/motorbike'
import { estateMarket } from '../../../north-block/estate-market'
import { cornerStore, flagPole, hungBoard, kerbGoods, railNotice, stripedBoard } from '../../../north-block/road-junction-fittings'
import { hydrant, kentSign, kerbPost, litterBin, signal } from '../../../north-block/road-kerbside'
import { nameStack, photoPerson, washing } from '../../../north-block/road-photo-fittings'
import { boxLorry, busStop, car, handcart, minibus, redLorry, stakeLorry } from '../../../north-block/road-vehicles'
import { van } from '../../../north-block/vehicles'
import { kerbParked, road, sharedShift, standing } from './plan'

// The objects copied from the 1980s photographs of Tung Tau Tsuen Road (scene database P03 and P06, and the photo
// guide's road pictures), set on this road. Each is built by the same code as on the traced block; plan.ts says where
// it stands here, and Mei walks round it. Where a thing stands along the road is invented unless a note says otherwise.
// far is the group Mei Tung House hangs in: it is measured in the traced block's road coordinates.
export function photoCutouts(g: T.Group, far: T.Group) {
  const low = lightGraphics, group = new T.Group()
  group.name = 'road-photo-cutouts'
  const at = (id: string) => standing.find(s => s.id === id)!
  const stand = (model: T.Object3D, id: string, yaw = 0, y?: number) => {
    const { x, z } = at(id)
    // The pavements stand 9 cm proud of the carriageway on the block; here they are level with y 0.
    model.position.set(x, y ?? 0, z)
    model.rotation.y = yaw
    model.name = 'road-' + id
    group.add(model)
    return model
  }
  // Vehicles in the kerb lanes. Each model has its rear at the origin and its nose toward -x.
  const makers: Record<string, () => T.Object3D> = {
    'box-lorry': () => boxLorry(), 'stake-lorry': () => stakeLorry(), 'saloon-silver': () => car('#7d8791'), 'hatchback-blue': () => car('#2f3f58', true),
    'red-lorry': () => redLorry(), minibus, van: () => van('#d7d9d2'), 'saloon-beige': () => car('#b9b29c'), 'hatchback-red': () => car('#7a2a22', true),
  }
  for (const v of kerbParked) {
    // A phone gets the two that say most about the period.
    if (low && v.id !== 'minibus' && v.id !== 'box-lorry') continue
    const model = makers[v.id](), east = v.lane === 3
    model.rotation.y = east ? Math.PI : 0
    model.position.set(v.x + (east ? -v.length / 2 : v.length / 2), 0, road.lanes[v.lane])
    model.name = 'road-' + v.id
    group.add(model)
  }
  // At the city kerb, as in P06: the swan-neck hydrant, the KENT sign on its post, and east of them the fittings of
  // the P03 junction, which lies beyond the end of the walk.
  stand(hydrant(), 'hydrant')
  stand(kentSign(), 'kent-sign')
  stand(litterBin(), 'litter-bin')
  stand(kerbPost(), 'kerb-post')
  stand(signal(0), 'signal-city')
  stand(nameStack(), 'name-stack')
  stand(flagPole(), 'orange-flag', Math.PI)
  stand(kerbGoods(), 'kerb-goods')
  stand(handcart(3), 'handcart', .12)
  stand(motorbike('#8a2f25'), 'motorbike', Math.PI / 2 + .25)
  // Under the estate.
  stand(hydrant(), 'hydrant-estate', Math.PI)
  stand(litterBin(), 'litter-bin-estate', Math.PI)
  stand(busStop(), 'bus-stop')
  stand(handcart(5), 'handcart-far', 1.3)
  stand(signal(0), 'signal-estate', Math.PI)
  stand(stripedBoard(), 'striped-board', Math.PI)
  // The red and white notice of P03 hangs on the estate's kerb railing.
  const notice = railNotice()
  notice.position.set(9.1, 0, road.farCurb - .13)
  notice.name = 'road-rail-notice'
  group.add(notice)
  // East of the walk the first tenement's face stands at z .3. The P03 corner store is built against it, and the
  // three white boards of P06 hang from it.
  const tenementFace = .3
  const store = cornerStore(3.4)
  store.g.position.set(20.6, 0, tenementFace - .02)
  store.g.rotation.y = Math.PI
  store.g.name = 'road-corner-store'
  group.add(store.g)
  const boards: [string, string[], string, number, number, number, number][] = [
    ['road-board-bonesetter', ['\u{4e2d}\u{91ab}\u{8dcc}\u{6253}', '\u{5c08}\u{6cbb}\u{5947}\u{96e3}\u{96dc}\u{75c7}'], '#a8322a', 23.4, 3.95, 1.7, .62],
    ['road-board-dentist', ['\u{9127}\u{5a49}\u{5bb9}\u{7259}\u{79d1}'], '#1b1b1d', 25.2, 3.4, 1.5, .4],
    ['road-board-clinic', ['\u{8d99}\u{5929}\u{8056}\u{91ab}\u{52d9}\u{6240}'], '#1b1b1d', 27, 4.4, 1.6, .42],
  ]
  for (const [name, lines, ink, x, y, wide, high] of boards) {
    const board = hungBoard(lines, ink, wide, high, x)
    board.position.set(x, y, tenementFace)
    board.rotation.y = Math.PI
    board.name = name
    group.add(board)
  }
  g.add(group)
  g.updateMatrixWorld(true)
  store.keeper.update(0, .5)
  // The four people of the photographs.
  if (!low) for (const [id, yaw] of [['man-squatting', .5], ['man-at-shop', Math.PI + .12], ['walker-red-bag', Math.PI / 2], ['man-white-shirt', .35]] as const) {
    const { holder, settle } = photoPerson('road-' + id)
    stand(holder, id, yaw)
    settle()
  }
  // Washing on poles from the slab's windows, and the market on the pavement under it. Both are measured on the
  // traced block's road, so they hang in the estate's group. The market keeps clear of what stands at the far kerb.
  // A phone has no memory to spare for either.
  if (low) return
  far.add(washing(low, -64, 42))
  const blockers = standing.filter(s => s.z < road.farCurb).map(s => ({ x: s.x, z: s.z - sharedShift, hw: s.hw, hd: s.hd }))
  const produce: [string, string, string][][] = [[['apple', '\u{860b}\u{679c}', '$1'], ['pear', '\u{96ea}\u{68a8}', '$1'], ['lime', '\u{9752}\u{6ab8}', '5\u{6beb}']], [['potato', '\u{756a}\u{85af}', '$1'], ['onion', '\u{6d0b}\u{8471}', '8\u{6beb}'], ['lychee', '\u{8354}\u{679d}', '$3']]]
  estateMarket(far, far, blockers, low, i => {
    const table = marketStall({ width: 2.2, depth: .85, seed: 40 + i, ...(i % 2 ? { skirt: '#2f5c46' } : { awning: { paint: '#5f7560', stripe: '#31556a' } }) })
    produce[i % 2].forEach(([kind, name, price], j) => {
      const tray = produceTray(kind as Parameters<typeof produceTray>[0], name, price, 300 + i * 7 + j)
      tray.position.set((j - 1) * .66, .867, 0)
      table.add(tray)
    })
    return table
  })
}
