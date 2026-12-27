import * as T from 'three'
import { lightGraphics } from '../../../../../../engine/quality'
import { marketStall } from '../../../../../components/street/market-stall'
import { produceTray } from '../../../../../components/street/market-stall/wares'
import { hydrant } from '../../../../../components/street/hydrant'
import { stallStock } from '../../../../../components/street/market-stall/stock'
import { motorbike } from '../../../../../components/vehicles/motorbike'
import { boxLorry as sharedBoxLorry } from '../../../../../components/vehicles/box-lorry'
import { stakeLorry as sharedStakeLorry } from '../../../../../components/vehicles/stake-lorry'
import { minibus } from '../../../../../components/vehicles/minibus'
import { saloon } from '../../../../../components/vehicles/saloon'
import { estateMarket } from '../../../north-block/estate-market'
import { flagPole, kerbGoods, railNotice, stripedBoard } from '../../../north-block/road-junction-fittings'
import { kentSign, kerbPost, litterBin } from '../../../north-block/road-kerbside'
import { nameStack, photoPerson } from '../../../north-block/road-photo-fittings'
import { washing } from '../../../north-block/road-washing'
import { roadFrontLife } from './front-life'
import { busStop, handcart, redLorry } from '../../../north-block/road-vehicles'
import { absent, kerbParked, road, sharedShift, standing } from './plan'
import { raisedArmWalker, shirtColour } from './road-walkers'
import { study5Goods } from './study5-goods'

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
  // Vehicles in the kerb lanes. The shared models of components/vehicles are centred with the nose toward +x; the
  // older ones of the traced block have the rear at the origin and the nose toward -x.
  const shared: Record<string, () => T.Object3D> = {
    'box-lorry': () => sharedBoxLorry(), 'stake-lorry': () => sharedStakeLorry(), minibus: () => minibus(),
    'saloon-silver': () => saloon('#7d8791', false, 'CD 4418'), 'hatchback-blue': () => saloon('#2f3f58', true, 'CH 9027'),
    'saloon-beige': () => saloon('#b9b29c', false, 'AY 2635'), 'hatchback-red': () => saloon('#7a2a22', true, 'DE 7182'),
  }
  const makers: Record<string, () => T.Object3D> = { 'red-lorry': () => redLorry() }
  for (const v of kerbParked) {
    // A phone gets the two that say most about the period.
    if (low && v.id !== 'minibus' && v.id !== 'box-lorry') continue
    const east = v.lane === 3, centred = v.id in shared, model = (shared[v.id] ?? makers[v.id])()
    model.rotation.y = east === centred ? 0 : Math.PI
    model.position.set(centred ? v.x : v.x + (east ? -v.length / 2 : v.length / 2), 0, road.lanes[v.lane])
    model.name = 'road-' + v.id
    group.add(model)
  }
  // At the city kerb, as in P06: the pillar hydrant, the KENT sign on its post, and east of them the fittings of
  // the P03 junction at the east end of the Fable zone (the signals, the corner store and the hung boards are built
  // there, in ../fable-zone).
  stand(hydrant(), 'hydrant')
  stand(kentSign(), 'kent-sign')
  stand(litterBin(), 'litter-bin')
  stand(kerbPost(), 'kerb-post')
  stand(nameStack(), 'name-stack')
  stand(flagPole(), 'orange-flag', Math.PI)
  stand(kerbGoods(), 'kerb-goods')
  stand(handcart(3), 'handcart', .12)
  stand(motorbike('#8a2f25'), 'motorbike', Math.PI / 2 + .25)
  // Under the estate.
  stand(hydrant(2), 'hydrant-estate', Math.PI)
  stand(litterBin(), 'litter-bin-estate', Math.PI)
  stand(busStop(), 'bus-stop')
  stand(handcart(5), 'handcart-far', 1.3)
  stand(stripedBoard(), 'striped-board', Math.PI)
  // The red and white notice of P03 hangs on the estate's kerb railing.
  const notice = railNotice()
  notice.position.set(9.1, 0, road.farCurb - .13)
  notice.name = 'road-rail-notice'
  group.add(notice)
  g.add(group)
  g.updateMatrixWorld(true)
  // The people and goods on the city pavement. A phone has no memory to spare for them.
  // Four of the walkers are corrected here to what study-5 shows: the girl's white top, the dark leaf-print shirt, the
  // green top seen from behind, and the raised arm.
  const built = low ? new Set<string>() : roadFrontLife((model, id, yaw, y) => {
    if (id === 'front-d2') shirtColour(model, '#f2eee6')
    if (id === 'front-d3') shirtColour(model, '#34363d')
    if (id === 'front-e1') return stand(model, id, Math.PI + .25, y)
    if (id === 'front-e5') return stand(raisedArmWalker(), id, Math.PI - .35, y)
    return stand(model, id, yaw, y)
  })
  if (!low) for (const id of study5Goods(stand)) built.add(id)
  for (const s of standing) if (s.id.startsWith('front-') && !built.has(s.id)) absent.add(s.id)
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
  far.add(washing(low, -88, 46))
  const blockers = standing.filter(s => s.z < road.farCurb).map(s => ({ x: s.x, z: s.z - sharedShift, hw: s.hw, hd: s.hd }))
  const produce: [string, string, string][][] = [[['apple', '\u{860b}\u{679c}', '$1'], ['pear', '\u{96ea}\u{68a8}', '$1'], ['lime', '\u{9752}\u{6ab8}', '5\u{6beb}']], [['potato', '\u{756a}\u{85af}', '$1'], ['onion', '\u{6d0b}\u{8471}', '8\u{6beb}'], ['lychee', '\u{8354}\u{679d}', '$3']]]
  estateMarket(far, far, blockers, low, i => {
    const table = marketStall({ width: 2.2, depth: .85, seed: 40 + i, ...(i % 2 ? { skirt: '#2f5c46' } : { awning: { paint: '#5f7560', stripe: '#31556a' } }) })
    const other = ([undefined, 'greens', 'eggs', undefined, 'enamel', 'clothes'] as const)[i]
    if (other) table.add(stallStock(other, 2.2, 300 + i))
    else produce[i ? 1 : 0].forEach(([kind, name, price], j) => {
      const tray = produceTray(kind as Parameters<typeof produceTray>[0], name, price, 300 + i * 7 + j)
      tray.position.set((j - 1) * .66, .867, 0)
      table.add(tray)
    })
    return table
  })
}
