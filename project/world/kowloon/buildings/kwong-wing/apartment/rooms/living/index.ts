import { wallClock as flatClock } from './flat-clock'
import { westShelf } from './west-shelf'
import { topLoader } from '../../../../../../../components/household/top-loader'
import { washer1B } from './washer'
import { chest, tune } from './chest'
import { sewingChest } from './sewing-chest'
import { linen } from './linen'
import { sewingCurtain } from './sewing-curtain'
import { finishFurniture, finishHungBed } from '../../layouts/finish'
import { lightGraphics } from '../../../../../../../../engine/quality'
import { box, rod } from '../../../../../../../../engine/objects'
import { stand, type Piece } from '../../../../../interiors/furnishing'
import { crowdedWall } from '../../../../../../../components/household/crowded-wall'
import { mahjongPlayers } from '../../../../../../../components/household/mahjong/players'
import { sewingWorker } from '../../../../../../../components/household/sewing-machine/worker'
import { foldingTable } from '../../../../../../../components/household/folding-table'
import { hungBed } from '../../../../../../../components/household/hung-bed'
import { sleeper } from '../../../../../../../components/household/hung-bed/sleeper'
import { ceilingFan } from '../../../../../../../components/household/ceiling-fan'
import { bathFan } from './bath-fan'
import { wallClock } from '../../../../../../../components/household/wall-clock'
import { bays, flats, corridor, kitchen, openFlat, toiletEnd, toiletSide } from '../../../plan'
import type { Room } from '../../module'

// What stands in a flat is its module's list. The kitchen is built in, and the fan and clock hang in every one.
export function living({ kit, n, kind, bay, y, ceiling, seed }: Room) {
  const { g, wood, iron, solid, put } = kit
  const x0 = corridor + .05, north = bays[bay][0] + .05
  const slung = n === 1 && kind === 'bath'
  const sewingFlat = n === 1 && bay === 2
  const south = bays[bay][1] - .05
  const doc = 'wing-flat-' + kind
  // Keep the rotating disc away from the laundry, the light and the bed hangers.
  const fan = n === 1 && bay === 0 ? bathFan(seed) : ceilingFan(.22, seed, 1.9)
  put(n, fan, 'thing-ceiling-fan', x0 + 2.4, ceiling, north + 1.33)
  const clock = n === 1 && bay === 0 ? flatClock() : wallClock()
  put(n, clock, 'home-wall-clock', x0 + .55, y + 2.27, toiletSide(bay) + .03)

  // The high shelves fit above the beds. The full panels would run through both mattresses.
  const west = n === 1 && bay === 0 ? westShelf() : crowdedWall(2.2, 53, 'upper')
  put(n, west, doc, x0 + 2.47, y, south, Math.PI)
  put(n, crowdedWall(1.4, 37, 'upper'), doc, x0 + 4.77, y, south, Math.PI)
  const width = kind === 'washer' ? 1.5 : 2.2
  put(n, crowdedWall(width, 53, 'rail'), doc, x0 + 1.49 + width / 2, y, north)
  if (kind === 'washer') put(n, crowdedWall(.8, 11, 'rail'), doc, toiletEnd + .03, y, north + .97, Math.PI / 2)

  const items = flats[kind].items.map(([piece, x, z, ...rest]): Piece => {
    if (slung && piece === 'can') return [piece, x0 + x, north + z, rest[0], rest[1], rest[2], .001]
    // On the first floor the high bed takes the place of the north-wall storage.
    if (slung && piece === 'loft') return x < 3
      ? [piece, x0 + 1.52, north + .86, 'w', 0, 0]
      : [piece, x0 + .14, north + 2.32, 'w', 0, 0, .34]
    return [piece, x0 + x, north + z, ...rest]
  })
  // A locked flat is seen through the barred street window. In recovery keep
  // the near furnishings and curtains, with simple silhouettes behind.
  // Use the full list for collision. Never swap detail as the player walks.
  if (lightGraphics && !openFlat(n, bay)) {
    stand(g, y, items.filter(([piece, x]) => x >= kitchen || piece === 'bedcurtain'))
    for (const [piece, x, z, , w, d, lift = 0] of items) {
      if (x >= kitchen || !w || !d) continue
      const base = y + lift
      if (piece.startsWith('tubebunk')) {
        for (const top of [.45, 1.55]) box(g, [x, base + top, z], [w - .02, .14, d - .02], '#867666')
        for (const dx of [-1, 1]) for (const dz of [-1, 1])
          box(g, [x + dx * (w / 2 - .02), base + .9, z + dz * (d / 2 - .02)], [.04, 1.8, .04], iron)
      } else {
        const h = piece === 'fridge' || piece === 'almirah' ? 1.7 : piece === 'stool' ? .42 : .76
        box(g, [x, base + h / 2, z], [w, h, d], piece === 'fridge' ? '#999a8b' : '#6e4a30')
      }
    }
  } else {
    const start = g.children.length
    stand(g, y, items)
    if (n === 1) {
      // stand also adds contact shadows between the tagged furnishings.
      const pieces = slung
        ? g.children.slice(start).filter(piece => piece.userData.furnishing)
        : g.children.slice(-items.length)
      finishFurniture(g, items, seed, slung ? pieces : undefined)
      for (const [i, [kind]] of items.entries()) {
        if (sewingFlat && kind === 'bedcurtain') {
          const curtain = g.children.slice(start).find(o => o.userData.furnishing === kind)!
          sewingCurtain(curtain, ceiling - y)
          continue
        }
        if (kind === 'washing' || kind === 'clothespole' || kind === 'bedcurtain') linen(pieces[i], kind, seed + i)
        if (kind === 'washer') {
          const machine = g.children.slice(start).find(piece => piece.userData.furnishing === 'washer')
          if (machine) {
            if (bay === 1) washer1B(machine)
            else topLoader(machine)
          }
        }
        if (kind === 'drawers') chest(pieces[i])
        if (kind === 'radio') tune(pieces[i])
      }
    }
  }
  for (const [piece, x, z, , , , up = 0] of items) {
    if (lightGraphics && !openFlat(n, bay) && x < kitchen && piece !== 'bedcurtain') continue
    if (piece === 'washing' || piece === 'bedcurtain') {
      if (sewingFlat && piece === 'bedcurtain') continue
      const rail = piece === 'washing' ? .78 : .55
      const at = y + up + (piece === 'washing' ? 2.05 : 1.92)
      for (const end of [x - rail, x + rail]) rod(g, [end, at, z], [end, ceiling, z], .006, iron, 6)
    }
    if (piece === 'sleepingLoft') {
      // The wall supports the back. Hang the front edge and block the ladder feet.
      for (const end of [x - .82, x + .82]) rod(g, [end, y + 1.75, z - .41], [end, ceiling, z - .41], .009, iron, 6)
      solid(n, x - .76, x - .46, z - .6, z - .42)
    }
    if (piece === 'purpledress') rod(g, [x, y + 1.85, z - .08], [x, y + 1.85, z], .006, iron, 6)
  }
  // Provisional fit in 1C between the folded cloth and the kitchen return.
  if (n === 1 && bay === 2 && kind === 'sewing') put(n, sewingChest(), doc, x0 + 3.64, y, north + .24, 0, true)
  // On 1/F, where Mei can look in, the woman of the sewing flat is at her machine.
  const machine = items.find(([piece]) => piece === 'machine')
  if (kind === 'sewing' && n === 1 && machine) {
    const her = sewingWorker(1, false)
    her.position.set(machine[1], y, machine[2])
    put(n, her, 'wing-flat-sewing', machine[1], y, machine[2])
  }
  if (n === 1 && kind === 'washer') put(n, foldingTable(), 'thing-folding-table', x0 + 3.42, y + .006, north + 1, .1, true)
  if (slung) {
    put(n, finishHungBed(hungBed(wood, .66, 1.7, .92)), 'thing-hung-bed', x0 + 2.68, y + 1.6, north + .51, Math.PI / 2)
    put(n, sleeper(), 'thing-hung-bed', x0 + 2.68, y + 1.6, north + .51, Math.PI / 2)
  }
  // Where the door stands open, the neighbours are at their game.
  const table = items.find(([piece]) => piece === 'mahjong')
  if (table && openFlat(n, bay)) put(n, mahjongPlayers(), 'wing-flat-mahjong', table[1], y, table[2])
  for (const [, x, z, , w, d] of items) if (w) solid(n, x - w / 2, x + w / 2, z - d / 2, z + d / 2)
}
