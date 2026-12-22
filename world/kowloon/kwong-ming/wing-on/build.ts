import { entranceGate, stairServices } from './stair-services'
import { headerTank } from './header-tank'
import { roofStair } from './roof-stair'
import { topLoader } from '../../../../components/household/top-loader'
import { link } from '../../crossing'
import { fitPanel, mountOnBack } from './perimeter'
import { bridge } from './bridge'
import { annex, patchedFront, patchedHall, stringers } from './extension'
import { reclaimed } from '../../../../materials/reclaimed'
import { chest, tune } from './chest'
import { linen } from './linen'
import { finishFurniture, finishHungBed } from './flats/finish'
import * as T from 'three'
import { lightGraphics } from '../../../../engine/quality'
import { box, glow, random, rod, wire } from '../../../../engine/objects'
import { about, tag } from '../../../../engine/tag'
import { stand, type Piece } from '../furnishing'
import { crowdedWall } from '../../../../components/household/crowded-wall'
import { mahjongPlayers } from '../../../../components/household/mahjong/players'
import { sewingWorker } from '../../../../components/household/sewing-machine/worker'
import { wallFinish } from '../../../../materials/wall-finish'
import { aged } from '../../../../materials/oxidation'
import { enamel } from '../../../../components/signs/enamel'
import { hangingShirt } from '../../../../components/household/clothesline/shirt'
import { hangingCloth } from '../../../../components/household/clothesline'
import { birdCage } from '../../../../components/household/bird-cage'
import { foldingTable } from '../../../../components/household/folding-table'
import { hungBags, hungHanks } from '../../../../components/household/hung-bags'
import { hungBed } from '../../../../components/household/hung-bed'
import { sleeper } from '../../../../components/household/hung-bed/sleeper'
import { umbrellaRow } from '../../../../components/household/umbrella'
import { cat } from '../../../../components/animals/cat'
import { ceilingFan } from '../../../../components/household/ceiling-fan'
import { wallClock } from '../../../../components/household/wall-clock'
import { bucketAndScoop, rationedFrom, shower, wallBasin } from '../../../../components/plumbing/wet-kit'
import { entryGoing, streetWindow, fascia, frontReturn, bays, flats, corridor, door, doorZ, floors, floorY, kitchen, lot, middle, openFlat, shell, stair, toiletEnd, toiletSide, top, type Kind } from './plan'
import { worktop } from './cooking-tiles'
import { hob, sinkUnit, sinkDeck, gasCylinder } from './cooking'
import { pantry } from './pantry'
import { conditionFor } from '../../condition'
import { utensilRail } from '../../../../components/household/utensil-rail'
import { cistern, floorPan, porcelainBasin, showerRose, washPail } from './wash'
import { metal, turned, soft } from '../../../../components/household/fittings'
import { solids } from './walk'
import { squatPan } from '../workshop/washroom'
import { lightwell, wellDoor } from './lightwell'
import { concreteFlight, landingRails, entryFinish, entranceRail, landingGuard } from './entry-stair'
import { windowFrame } from './window'
import { washPlaster } from './wash-plaster'
import { passageFinish } from './passage-finish'
import { flatFinish } from './flat-finish'
import { batten, corridorHardware, riserX, doorTrim, plant } from './passage'

const cloth = ['#8c4a3c', '#54707c', '#d2cbb4', '#6d7a52', '#8a6f8a', '#b08d57', '#3f5a78', '#c9c4b8']

export function wingOn(parent: T.Group) {
  const g = new T.Group()
  parent.add(g)
  const bare = wallFinish('bare', 108, '#b2aea4', .91)
  const concrete = wallFinish('cement', 33, '#8f8c84', .9)
  const outer = passageFinish('shell')
  const stairPaint = wallFinish('stairs', 38, '#e4dac7', .84)
  const soffit = wallFinish('cement', 184, '#b2a58e', .67)
  const commonWall = passageFinish('partition')
  const inner = wallFinish('plaster', 58, '#b9b3a0', .7)
  const tiles = wallFinish('tile', 71, '#b9c2bb', .5)
  const wood = aged('#7a5d42'), iron = aged('#55514a'), rail = aged('#6b5142')
  const tube = glow('#e4f4e0', 1.1)

  function span(a: number, b: number, c: number, d: number, low: number, high: number, finish: T.Material | string) {
    return box(g, [(a + b) / 2, (low + high) / 2, (c + d) / 2], [b - a, high - low, d - c], finish)
  }
  function perimeter(...args: Parameters<typeof span>) {
    return fitPanel(span(...args))
  }
  const solid = (n: number, a: number, b: number, c: number, d: number) => solids[n].push([a, b, c, d])
  // Stand a finished object; one on the floor blocks the ground it covers.
  function put(n: number, piece: T.Object3D, id: string, x: number, y: number, z: number, yaw = 0, blocks = false) {
    piece.position.set(x, y, z)
    piece.rotation.y = yaw
    g.add(tag(piece, id))
    if (blocks) {
      const b = new T.Box3().setFromObject(piece)
      solid(n, b.min.x, b.max.x, b.min.z, b.max.z)
    }
    return piece
  }

  // A wall running along z, broken by doorways [middle, half width].
  function wallZ(x: number, from: number, to: number, y: number, h: number, t: number,
    finish: T.Material, doors: [number, number][] = [], head = 2.05) {
    let at = from
    for (const [mid, half] of [...doors].sort((a, b) => a[0] - b[0])) {
      span(x - t / 2, x + t / 2, at, mid - half - .05, y, y + h, finish)
      span(x - t / 2, x + t / 2, mid - half - .05, mid + half + .05, y + head, y + h, finish)
      for (const s of [-1, 1]) span(x - t / 2 - .02, x + t / 2 + .02, mid + s * (half + .025) - .025, mid + s * (half + .025) + .025, y, y + head, wood)
      at = mid + half + .05
    }
    span(x - t / 2, x + t / 2, at, to, y, y + h, finish)
  }

  // The street face: a barred window to each room.
  function front(y: number, h: number, n: number) {
    const x = lot.east + shell / 2, a = lot.east, b = lot.east + shell - .006
    // The same panel closes the shopfront and receives the light below
    // all three windows. Keep it in the playable model for the bake.
    const base = n === 1 ? fascia.top : y
    if (n === 1) span(a, a + fascia.depth, lot.north, lot.south, floorY(1), base, outer)
    let at = lot.north
    for (const bay of bays.keys()) {
      const {mid, width, sill, head} = streetWindow(n,bay), half = width/2
      span(a, b, at, mid - half, base, y + h, outer)
      span(a, b, mid - half, mid + half, base, sill, outer)
      span(a, b, mid - half, mid + half, head, y + h, outer)
      if (n === 1) {
        const frame = windowFrame(width, head - sill, 30 + bay)
        frame.position.set(a, sill, mid)
        g.add(frame)
      } else for (let z = mid - half + .1; z < mid + half - .02; z += .17) rod(g, [x, sill, z], [x, head, z], .011, iron, 6)
      span(b, x + shell / 2 + .07, mid - half - .06, mid + half + .06, sill - .06, sill, concrete)
      const r = random(n * 31 + Math.round(mid * 7))
      if (r() < .7) {
        const out = lot.east + shell + .22
        for (const z of [mid - half, mid + half])
          rod(g, [x + shell / 2 + .07, sill - .04, z], [out, sill - .04, z], .012, rail, 6)
        rod(g, [out, sill - .04, mid - half], [out, sill - .04, mid + half], .012, rail, 6)
        for (let z = mid - half + .2; z < mid + half - .2; z += .4)
          drape(out, sill - .04, z, Math.PI / 2, .3, .3 + r() * .25, cloth[Math.floor(r() * cloth.length)])
      }
      at = mid + half
    }
    span(a, b, at, lot.south, base, y + h, outer)
  }

  // A cloth over a line: soft folds and two pegs. yaw turns the line it hangs from.
  function drape(x: number, y: number, z: number, yaw: number, width: number, drop: number, color: string, id?: string) {
    const piece = new T.Group()
    hangingCloth(piece, 0, () => 0, 0, width, drop, color, '#d8d2c0', false)
    piece.position.set(x, y, z)
    piece.rotation.y = yaw
    g.add(id ? tag(piece, id) : piece)
  }
  // A shirt on a hanger, from the hanger hook at y.
  function shirt(x: number, y: number, z: number, yaw: number, color: string) {
    const s = new T.Shape()
    const points: [number, number][] = [[-.06, -.08], [-.17, -.11], [-.28, -.3], [-.2, -.34], [-.14, -.23],
      [-.15, -.62], [.15, -.62], [.14, -.23], [.2, -.34], [.28, -.3], [.17, -.11], [.06, -.08], [0, -.12]]
    points.forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b))
    const piece = new T.Group()
    piece.add(new T.Mesh(new T.ShapeGeometry(s), new T.MeshLambertMaterial({ color, side: T.DoubleSide })))
    rod(piece, [-.14, -.1, .006], [.14, -.1, .006], .006, iron, 5)
    rod(piece, [0, -.1, 0], [0, 0, 0], .004, iron, 5)
    piece.position.set(x, y, z)
    piece.rotation.y = yaw
    g.add(piece)
  }
  function washing(x0: number, x1: number, y: number, z: number, seed: number) {
    const r = random(seed)
    rod(g, [x0, y, z], [x1, y, z], .012, rail, 6)
    for (let x = x0 + .32; x < x1 - .32; x += .58 + r() * .04) {
      const color = cloth[Math.floor(r() * cloth.length)]
      if (r() < .55) shirt(x, y, z, (r() - .5) * .5, color)
      else drape(x, y, z, 0, .24 + r() * .08, .3 + r() * .25, color)
    }
  }
  function bowls(x: number, y: number, z: number, count: number) {
    for (let i = 0; i < count; i++) rod(g, [x, y + i * .03, z], [x, y + (i + 1) * .03, z], .07, i % 2 ? '#d9d5c6' : '#b9c4c2', 14)
  }
  function shelf(x0: number, x1: number, wall: number, side: number, y: number, seed: number) {
    const r = random(seed), edge = wall + side * .24
    span(x0, x1, Math.min(wall, edge), Math.max(wall, edge), y, y + .025, wood)
    for (let x = x0 + .09; x < x1 - .09; x += .17 + r() * .06) {
      const z = wall + side * .12, t = .08 + r() * .16, kind = r()
      if (kind < .35) bowls(x, y + .025, z, 1 + Math.floor(r() * 4))
      else rod(g, [x, y + .025, z], [x, y + .025 + t, z], .035 + r() * .03, ['#b8b2a0', '#7b8f86', '#a9745a', '#5d6f7d', '#c2a14a'][Math.floor(r() * 5)], 12)
    }
  }
  const washCoat = washPlaster()
  // The toilet by the door: its own walls to the ceiling, a door, a squat pan, a high cistern and a bucket.
  function toilet(n: number, bay: number, y: number, ceiling: number) {
    const north = bays[bay][0] + .05, side = toiletSide(bay), west = corridor + .05
    about(g, 'wing-toilet', () => {
      const partition = n === top - 1 ? bare : washCoat
      wallZ(toiletEnd, north, side + .03, y, ceiling - y, .06, partition)
      solid(n, toiletEnd - .03, toiletEnd + .03, north, side + .03)
      const a = west + .22, b = west + .9
      for (const [from, to] of [[west, a], [b, toiletEnd - .03]]) {
        span(from, to, side - .03, side + .03, y, ceiling, partition)
        solid(n, from, to, side - .03, side + .03)
      }
      span(a, b, side - .03, side + .03, y + 2.02, ceiling, partition)
      // The door stands open against the inside wall.
      if (n === 1) {
        soft(g, 'Painted door', [a - .02, y + .99, side - .365], [.04, 1.98, .67], .005, aged('#5d7062'))
        for (const h of [.15, 1.71]) span(a, a + .01, side - .115, side - .03, y + h, y + h + .088, iron)
        rod(g, [a, y + .97, side - .61], [a + .05, y + .97, side - .61], .016, iron)
        rod(g, [a + .05, y + .97, side - .61], [a + .05, y + .97, side - .49], .012, iron)
      } else span(a - .04, a, side - .7, side - .03, y, y + 1.98, '#5d7062')
      solid(n, a - .04, a, side - .7, side - .03)
      // Keep the thin repair skim on the two backing walls. U15 shows
      // flaking plaster down to the floor, without a grid of wall tiles.
      const lining = n === top - 1 ? tiles : washCoat
      span(west, west + .012, north, side - .03, y, y + 1.6, lining)
      span(west + .012, toiletEnd - .03, north, north + .012, y, y + 1.6, lining)
      // U15: a raised pan, ribbed foot rests and two high vent grilles.
      span(west + .2, west + .75, north + .17, north + .73, y, y + .072, tiles)
      const pan = new T.Group()
      if (n === 1) floorPan(pan)
      else squatPan(pan, 0, 0)
      pan.rotation.y = Math.PI / 2
      pan.position.set(west + .475, y + .072, north + .45)
      g.add(pan)
      for (const z of [north + .28, north + .52]) {
        span(west, west + .012, z - .10, z + .10, y + 2.18, y + 2.36, '#252825')
        for (let i = 0; i < 5; i++) {
          const at = y + 2.2 + i * .034
          span(west + .012, west + .023, z - .10, z + .10, at, at + .009, iron)
        }
      }
      if (n === 1) cistern(g, west, y, north + .4, ceiling, bay)
      else span(west, west + .2, north + .2, north + .6, y + 1.8, y + 2.08, '#dcd8ca')
      rod(g, [west + .08, y + .05, north + .4], [west + .08, y + 1.8, north + .4], .018, iron, 6)
      rod(g, [west + .08, y + .05, north + .4], [west + .2, y + .05, north + .4], .018, iron, 6)
      // The flush chain and its handle, hanging from the high cistern.
      rod(g, [west + .2, y + 1.92, north + .57], [west + .24, y + 1.92, north + .57], .008, iron, 6)
      const pull = west + .24, chain = north + .57
      for (let i = 0; i < 24; i++) {
        const at = y + 1.92 - i * .032
        rod(g, [pull, at, chain + i % 2 * .004], [pull, at - .032, chain + (i + 1) % 2 * .004], .006, '#8b8d86', 5)
      }
      rod(g, [pull, y + 1.152, chain], [pull, y + 1.06, chain], .016, wood, 8)
      solid(n, west, west + .75, north, north + .75)
      const wall = toiletEnd - .03
      if (n === 1) porcelainBasin(g, wall, y, north + .85, bay)
      else wallBasin(g, wall, y, north + .85, -1, true)
      solid(n, wall - .28, wall, north + .71, north + .99)
      if (n === 1) showerRose(g, wall, y, north + .38)
      else shower(g, wall, y, north + .38, -1, true)
      if (n >= rationedFrom || (n + bay) % 3) {
        if (n === 1) washPail(g, wall - .22, y, north + .25)
        else bucketAndScoop(g, wall - .22, y, north + .25, .03)
        solid(n, wall - .38, wall - .06, north + .09, north + .41)
      }
    })
  }

  // The kitchen at the window end: a tiled counter with stove, sink and gas, shelves and hanging pans above.
  function cooking(n: number, bay: number, y: number, seed: number) {
    const north = bays[bay][0] + .05
    about(g, 'wing-kitchen', () => {
      const x0 = kitchen + .1, x1 = lot.east - .12
      // A notch behind the stove lets the gas line rise past the counter.
      const counter = n === 1 ? worktop(bay) : tiles
      const sinkX = x0 + 1.27
      if (n === 1) {
        span(x0, sinkX - .154, north + .07, north + .5, y + .72, y + .8, counter)
        span(sinkX + .154, x1, north + .07, north + .5, y + .72, y + .8, counter)
        for (const [from, to] of [[.07, .096], [.404, .5]]) {
          span(sinkX - .154, sinkX + .154, north + from, north + to, y + .72, y + .8, counter)
        }
      } else span(x0, x1, north + .07, north + .5, y + .72, y + .8, counter)
      span(x0, x0 + .32, north, north + .07, y + .72, y + .8, counter)
      span(x0 + .38, x1, north, north + .07, y + .72, y + .8, counter)
      for (const x of [x0 + .04, (x0 + x1) / 2, x1 - .04]) span(x - .025, x + .025, north, north + .46, y, y + .72, concrete)
      span(x0, x1, north, north + .012, y + .8, y + 1.3, counter)
      // Two burners with a wok and a kettle.
      const gas = x0 + .35
      if (n === 1) {
        hob(g, x0, y + .8, north)
        sinkDeck(g, sinkX, y + .8, north + .25)
        sinkUnit(g, sinkX, y + .8, north + .25, bay)
        gasCylinder(g, gas, y, north + .25)
      } else {
        span(x0 + .08, x0 + .72, north + .08, north + .42, y + .8, y + .86, '#3c3d3b')
        rod(g, [x0 + .24, y + .86, north + .25], [x0 + .24, y + .94, north + .25], .15, '#2f302e', 18)
        rod(g, [x0 + .56, y + .86, north + .25], [x0 + .56, y + 1.0, north + .25], .09, '#a8aaa4', 16)
        span(x0 + .85, x1 - .05, north + .06, north + .42, y + .8, y + .815, '#7d8784')
        rod(g, [x0 + 1.1, y + .815, north + .08], [x0 + 1.1, y + 1.02, north + .08], .014, iron, 8)
        rod(g, [x0 + 1.1, y + 1.02, north + .08], [x0 + 1.1, y + 1.02, north + .24], .014, iron, 8)
        rod(g, [x0 + .35, y, north + .25], [x0 + .35, y + .58, north + .25], .16, '#b0483a', 16)
        rod(g, [gas, y + .58, north + .25], [gas, y + .62, north + .25], .032, iron, 8)
      }
      wire(g, [
        [gas, y + .62, north + .25], [gas, y + .65, north + .24], [gas, y + .66, north + .08],
        [gas, y + .71, north + .04], [gas, y + .8, north + .04], [gas, y + .83, north + .08],
      ], .012, '#2a2a28')
      if (n === 1) {
        turned(g, 'Enamel washing bowl', [x0 + 1, y, north + .25], [
          [0, 0], [.115, 0], [.13, .015], [.162, .14], [.17, .146], [.17, .156],
          [.16, .156], [.125, .023], [.11, .008], [0, .008],
        ], metal('#537561'))
        pantry(g, x0, y + 1.55, north, x1 - x0, seed, wood)
        pantry(g, x0, y + 1.92, north, x1 - x0 - .4, seed + 4, wood)
      } else {
        rod(g, [x0 + 1.0, y, north + .25], [x0 + 1.0, y + .2, north + .25], .17, '#5b7a58', 16)
        shelf(x0, x1, north, 1, y + 1.55, seed)
        shelf(x0, x1 - .4, north, 1, y + 1.92, seed + 4)
      }
      utensilRail(g, x0 + .1, y + 1.48, north + .06, seed + 2, n === 1, conditionFor(seed + 2, 'kitchen'))
      solid(n, x0, x1, north, north + .5)
    })
  }

  // What stands in a flat is its module's list. The kitchen is built in, and the fan and clock hang in every one.
  function furnish(n: number, kind: Kind, bay: number, y: number, ceiling: number) {
    const x0 = corridor + .05, north = bays[bay][0] + .05, seed = n * 13 + bay * 7
    cooking(n, bay, y, seed)
    if (n === top - 1) return annex(g, n, bay, kind, y, ceiling)
    const slung = n === 1 && kind === 'bath'
    const south = bays[bay][1] - .05
    const doc = 'wing-flat-' + kind
    // Keep the rotating disc away from the laundry, the light and the bed hangers.
    put(n, ceilingFan(.22, seed, 1.9), 'thing-ceiling-fan', x0 + 2.4, ceiling, north + 1.33)
    put(n, wallClock(), 'home-wall-clock', x0 + .55, y + 2.27, toiletSide(bay) + .03)

    // The high shelves fit above the beds. The full panels would run through both mattresses.
    put(n, crowdedWall(2.2, 53, 'upper'), doc, x0 + 2.47, y, south, Math.PI)
    put(n, crowdedWall(1.4, 37, 'upper'), doc, x0 + 4.77, y, south, Math.PI)
    const width = kind === 'washer' ? 1.5 : 2.2
    put(n, crowdedWall(width, 53, 'rail'), doc, x0 + 1.49 + width / 2, y, north)
    if (kind === 'washer') put(n, crowdedWall(.8, 11, 'rail'), doc, toiletEnd + .03, y, north + .97, Math.PI / 2)

    const items = flats[kind].items.map(([piece, x, z, ...rest]): Piece => {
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
      stand(g, y, items)
      if (n === 1) {
        const pieces = g.children.slice(-items.length)
        finishFurniture(g, items, seed)
        for (const [i, [kind]] of items.entries()) {
          if (kind === 'washing' || kind === 'clothespole' || kind === 'bedcurtain') linen(pieces[i], kind, seed + i)
          if (kind === 'washer') topLoader(pieces[i])
          if (kind === 'drawers') chest(pieces[i])
          if (kind === 'radio') tune(pieces[i])
        }
      }
    }
    for (const [piece, x, z, , , , up = 0] of items) {
      if (lightGraphics && !openFlat(n, bay) && x < kitchen && piece !== 'bedcurtain') continue
      if (piece === 'washing' || piece === 'bedcurtain') {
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

  // The corridor: pipes along the back wall, a drying pole, and on 1/F a bird cage and a pot by a door.
  function passage(n: number, y: number, ceiling: number) {
    const firstFitting = g.children.length
    const wall = lot.west
    about(g, 'wing-pipes', () => {
      for (const [dx, high, size, color] of [[.05, 2.42, .03, '#6c6f68'], [.1, 2.34, .022, '#7a5a46'], [.04, 2.26, .014, '#2f2f2c'], [.06, .2, .025, '#6c6f68']] as const)
        rod(g, [wall + dx, y + high, lot.north], [wall + dx, y + high, lot.south], size, color, 8)
      for (const z of [-16.4, -13.1, -9.26]) {
        const pipe = n === 1 ? riserX : wall + .06
        rod(g, [pipe, y, z], [pipe, ceiling, z], .028, '#6c6f68', 8)
        wire(g, [[wall + .06, y + 2.42, z + .2], [wall + .2, y + 2.3, z + .5], [wall + .04, y + 2.26, z + .9]], .008, '#232321')
      }
      if (n !== 1) for (let z = lot.north + .6; z < lot.south - .5; z += 1.4) span(wall, wall + .13, z, z + .03, y + 2.22, y + 2.46, iron)
    })
    about(g, 'wing-pole', () => {
      const x = wall + .34, high = y + 2.14, r = random(n * 41)
      rod(g, [x, high, -15.9], [x, high, -9.4], .018, '#b59a5c', 8)
      for (const z of [-15.8, -12.6, -9.5]) rod(g, [wall, ceiling - .06, z], [x, high, z], .007, iron, 5)
      for (let z = -15.6; z < -9.7; z += .58 + r() * .09) {
        if (n === 1 && z > -13.2 && z < -12.1) continue
        const color = cloth[Math.floor(r() * cloth.length)]
        if (r() < .5) {
          const yaw = Math.PI / 2 + (r() - .5) * .4
          if (n === 1) put(n, hangingShirt(color, Math.round(-z * 100)), 'wing-pole', x, high, z, yaw)
          else shirt(x, high, z, yaw, color)
        } else drape(x, high, z, Math.PI / 2, .24 + r() * .1, .28 + r() * .28, color)
      }
    })
    if (n === 1) {
      // Things from the panorama drawing along the 1/F corridor wall: umbrellas, hanks and bags, and two cats on a shelf.
      about(g, 'thing-umbrella', () => {
        span(wall, wall + .015, -10.465, -9.835, y + 1.38, y + 1.42, wood)
        for (let i = 0; i < 7; i++) {
          const z = -10.15 + .27 - i * .09 - .026
          rod(g, [wall + .045, y + 1.401, z], [wall + .09 + (i % 2) * .04, y + 1.401, z], .008, iron, 6)
        }
      })
      about(g, 'thing-hung-bags', () => {
        for (const [z, half] of [[-12, .3], [-14.6, .2]])
          span(wall, wall + .022, z - half, z + half, y + 1.7, y + 1.74, wood)
      })
      put(n, umbrellaRow(7), 'thing-umbrella', wall + .07, y + 1.42, -10.15, Math.PI / 2)
      put(n, hungHanks(3), 'thing-hung-bags', wall + .02, y + 1.72, -12.0, Math.PI / 2)
      put(n, hungBags(2, 2), 'thing-hung-bags', wall + .02, y + 1.72, -14.6, Math.PI / 2)
      about(g, 'thing-cat', () => span(wall, wall + .24, -11.58, -10.78, y + .9, y + .93, wood))
      put(n, cat(2, 1.4, true, true), 'thing-cat', wall + .16, y + .93, -10.96, Math.PI / 2)
      put(n, cat(1, .6, false, true), 'thing-cat', wall + .12, y + .93, -11.35, Math.PI / 2)
      put(n, birdCage(.22), 'thing-bird-cage', wall + .34, y + 2.14, -12.65, .7)
      solid(n, wall, wall + .24, -11.58, -10.78)
      solid(n, wall, wall + .18, -10.77, -9.51)
      solid(n, corridor - .245, corridor - .055, doorZ(1) - .715, doorZ(1) - .525)
      put(n, corridorHardware(), 'wing-pipes', 0, y, 0)
    }
    for (const part of g.children.slice(firstFitting)) mountOnBack(part)
    if (n === 1) {
      put(n, plant(77), 'wing-plant', corridor - .15, y, doorZ(1) - .62)
      for (const b of [0, 1, 2]) {
        const trim = doorTrim(b)
        trim.position.y += y
        g.add(tag(trim, 'wing-walls'))
      }
    }
  }

  const stairDetails = landingGuard()
  const tileStep = entryFinish(stairDetails)
  function flights(n: number) {
    const low = floorY(n), h = floorY(n + 1) - low, rise = h / 16
    const patched = n === top - 1
    if (!n) {
      for (let i = 0; i < 16; i++) {
        const b = stair.foot - i * entryGoing
        tileStep(span(b - entryGoing, b, stair.divide + .05, lot.south, Math.max(0, (i + 1) * rise - .24), (i + 1) * rise, concrete), 1, i)
      }
      entranceRail(g)
      return
    }
    for (let i = 0; i < 8; i++) {
      const a = stair.landing + i * stair.tread
      const level = low + (i + 1) * rise, tread = patched ? .055 : .2
      const upStep = span(a, a + stair.tread, stair.inner + .06, stair.divide - .05, level - tread, level, patched ? reclaimed(i) : concrete)
      if (n === 1) tileStep(upStep, -1, i)
      const b = stair.turn - (i + 1) * stair.tread, at = low + h / 2 + (i + 1) * rise
      const backStep = span(b, b + stair.tread, stair.divide + .05, lot.south, at - tread, at, patched ? reclaimed(i + 1) : concrete)
      if (n === 1) tileStep(backStep, 1, i)
    }
    if (patched) stringers(g, low, h, iron)
    else concreteFlight(g, low, h, n===1 ? soffit : concrete)
    const half = span(stair.turn, stair.end, stair.inner + .06, lot.south, low + h / 2 - .18, low + h / 2, patched ? reclaimed(1) : concrete)
    if (n === 1) tileStep(half, 0)
    about(g, 'wing-stair', () => {
      landingRails(g, low, h, n === 1, patched)
      // Each post starts on a tread and ends at the sloping handrail.
      for (const i of [0, 3, 7]) {
        const x = stair.landing + (i + .5) * stair.tread
        const up = stair.divide - .08, down = stair.divide + .08
        rod(g, [x, low + (i + 1) * rise, up], [x, low + .9 + (i + .5) * rise, up], .018, iron, 8)
        rod(g, [x, low + h - i * rise, down], [x, low + h + .9 - (i + .5) * rise, down], .018, iron, 8)
      }
    })
  }

  for (const list of solids) list.length = 0
  // Carry the entrance and stair down to the lane subgrade, leaving shop floors to their owners.
  about(g, 'wing-walls', () => {
    perimeter(lot.west - shell, lot.east, stair.inner - .05, lot.south + shell - .004, -.14, 0, concrete)
    span(lot.east, -1.5, door.from, door.to, -.14, 0, concrete)
  })
  // The ground floor: shops behind the street wall, and the stair up from the door.
  about(g, 'wing-walls', () => {
    const high = floorY(1) - .2
    perimeter(lot.west - shell, lot.east + shell, lot.north - shell, lot.north, 0, high, outer)
    // The south wall, with a door into the lightwell.
    for (const [a, b, low] of [[lot.west - shell, wellDoor.from, 0], [wellDoor.from, wellDoor.to, wellDoor.head], [wellDoor.to, lot.east + shell, 0]])
      perimeter(a, b, lot.south, lot.south + shell - .004, low, high, outer)
    for (const x of [wellDoor.from, wellDoor.to - .05]) span(x, x + .05, lot.south, lot.south + .02, 0, wellDoor.head - .05, wood)
    span(wellDoor.from, wellDoor.to, lot.south - .012, lot.south + .02, wellDoor.head - .05, wellDoor.head, wood)
    perimeter(lot.west - shell, lot.west, lot.north, lot.south, 0, high, outer)
    // The street wall of the older lane stops short of this corner.
    span(lot.east, lot.east + .188, lot.north, frontReturn, 0, floorY(1), outer)
    // Turn from the plan entrance into the street flight. Close the
    // underside beside the stair without running a divider across the door.
    span(stair.foot - .1, stair.foot, stair.inner + .05, stair.divide - .05, 0, high, stairPaint)
    span(stair.turn, stair.foot, stair.divide - .05, stair.divide + .05, 0, 2.4, stairPaint)
    perimeter(lot.west, lot.east, stair.inner - .05, stair.inner + .05, 0, high, stairPaint)
  })
  about(g, 'wing-stair', () => flights(0))
  lightwell(g)

  for (let n = 1; n <= top; n++) {
    const y = floorY(n), h = n < top ? floorY(n + 1) - y : 1.1
    const added = n === top - 1
    const facade = added ? bare : outer
    const partition = added ? bare : inner
    // The floor slab, open over the stair.
    about(g, n === top ? 'wing-roof' : 'wing-walls', () => {
      perimeter(lot.west, lot.east, lot.north, stair.inner, y - .2, y, n === 1 ? passageFinish('floor') : concrete)
      const landing = perimeter(lot.west, stair.landing, stair.inner, lot.south, y - .2, y, concrete)
      if (n === 1) tileStep(landing, 0)
      span(stair.end, lot.east, stair.inner, lot.south, y - .2, y, concrete)
    })
    about(g, n === top ? 'wing-roof' : 'wing-walls', () => {
      const low = y - .2, high = n === top ? y + h : floorY(n + 1) - .2
      perimeter(lot.west - shell, lot.east + shell, lot.north - shell, lot.north, low, high, facade)
      if (n === link.floor) {
        perimeter(lot.west - shell, link.from, lot.south, link.a, low, high, facade)
        perimeter(link.to, lot.east + shell, lot.south, link.a, low, high, facade)
        perimeter(link.from, link.to, lot.south, link.a, y + link.head, high, facade)
        g.add(bridge())
      } else perimeter(lot.west - shell, lot.east + shell, lot.south, lot.south + shell - .004, low, high, facade)
      perimeter(lot.west - shell, lot.west, lot.north, lot.south, low, high, facade)
      if (added) patchedFront(g, low, high, bare)
      else if (n < top) front(low, high - low, n)
      else span(lot.east, lot.east + shell - .006, lot.north, lot.south, low, high, facade)
    })
    if (n === top) break
    const ceiling = floorY(n + 1) - .2
    about(g, 'wing-stair', () => flights(n))
    about(g, 'wing-walls', () => {
      span(stair.landing, lot.east, stair.inner - .05, stair.inner + .05, y, ceiling, added ? bare : n===1 ? stairPaint : commonWall)
      span(stair.end, stair.end + .1, stair.inner + .05, lot.south, y, ceiling, added ? bare : n===1 ? stairPaint : commonWall)
    })
    about(g, 'wing-walls', () => {
      // Line the end bay flush with the same datum used for the other partitions.
      const dividing = added ? partition : flatFinish('plaster')
      span(corridor + .05, lot.east, lot.north, lot.north + .05, y, ceiling, dividing)
      wallZ(corridor, lot.north, stair.inner - .05, y, ceiling - y, .1, added ? bare : commonWall, bays.map((_, b) => [doorZ(b), .42]))
      for (const [b, [, south]] of bays.entries()) {
        if (b < 2) span(corridor + .05, lot.east, south - .05, south + .05, y, ceiling, dividing)
        if (added) continue
        const tint = ['#6f7f73', '#7d8a94', '#8c7a63'][(n + b) % 3]
        const dado = flatFinish('paint', tint)
        span(toiletEnd + .03, kitchen, bays[b][0] + .05, bays[b][0] + .062, y, y + 1.1, dado)
        span(corridor + .05, lot.east, bays[b][1] - (b < 2 ? .062 : .062), bays[b][1] - .05, y, y + 1.1, dado)
      }
    })
    for (const [b, kind] of floors[n].entries()) {
      if (!openFlat(n, b)) about(g, 'wing-walls', () => {
        const at = doorZ(b)
        span(corridor - .022, corridor + .022, at - .42, at + .42, y, y + 2.05, wood)
        for (const side of [-1, 1]) {
          const face = corridor + side * .022
          span(face + Math.min(0, side * .028), face + Math.max(0, side * .028), at + .28, at + .33, y + .98, y + 1.03, iron)
          span(face + Math.min(0, side * .006), face + Math.max(0, side * .006), at - .09, at + .09, y + 1.45, y + 1.72, '#a3241c')
        }
      })
      toilet(n, b, y, ceiling)
      about(g, 'wing-flat-' + kind, () => furnish(n, kind, b, y, ceiling))
    }
    if (added) about(g, 'wing-walls', () => patchedHall(g, y, ceiling))
    else passage(n, y, ceiling)
    about(g, 'wing-lamp', () => {
      if (n === 1) {
        for (const b of [0, 1, 2]) put(n, batten(.8, tube), 'wing-lamp', -5.8, ceiling, middle(b), Math.PI / 2)
        for (const z of [-15, -11.5, -7.6]) put(n, batten(.7, tube), 'wing-lamp', -8.62, ceiling, z)
        return
      }
      if (!added) for (const b of [0, 1, 2]) span(-6.2, -5.4, middle(b) - .035, middle(b) + .035, ceiling - .04, ceiling, tube)
      for (const z of [-15, -11.5, -7.6]) span(-8.66, -8.58, z - .35, z + .35, ceiling - .04, ceiling, tube)
    })
  }

  // The roof: a rail round the stair, a brick hut for the water tank and lines of washing.
  const roof = floorY(top)
  about(g, 'wing-roof', () => {
    for (const fixture of [roofStair(), headerTank()]) {
      fixture.position.y = roof
      g.add(fixture)
    }
    rod(g, [stair.landing, roof + .95, stair.inner], [stair.end, roof + .95, stair.inner], .025, rail, 8)
    for (const x of [stair.landing, stair.turn, stair.end]) rod(g, [x, roof, stair.inner], [x, roof + .95, stair.inner], .022, rail, 8)
    span(-3.6, -2.0, -17.8, -16.2, roof, roof + 1.7, wallFinish('cement', 90, '#9c6a52', .4))
    for (const z of [-14.4, -11.4]) {
      for (const x of [-7.8, -2.4]) {
        rod(g, [x, roof, z], [x, roof + 2.3, z], .03, iron, 8)
        solid(top, x - .03, x + .03, z - .03, z + .03)
      }
      washing(-7.8, -2.4, roof + 2.2, z, Math.round(-z * 10))
    }
  })
  solid(top, -3.6, -2.0, -17.8, -16.2)
  about(g, 'home-aerials', () => {
    for (let i = 0; i < 9; i++) {
      const x = -8.6 + i * .55, z = lot.north - shell / 2, h = 1.6 + (i * 37 % 10) / 8
      rod(g, [x, roof + 1.1, z], [x, roof + 1.1 + h, z], .012, iron, 5)
      for (let k = 0; k < 4; k++) rod(g, [x - .22, roof + 1.1 + h - k * .14, z], [x + .22, roof + 1.1 + h - k * .14, z], .007, iron, 4)
    }
  })

  // The street door the plan shows, near the south end of the frontage.
  about(g, 'wing-street-door', () => {
    for (const z of [door.from, door.to - .06]) span(-1.72, -1.47, z, z + .06, 0, 2.2, wood)
    span(-1.72, -1.47, door.from + .06, door.to - .06, 2.14, 2.2, wood)
    // Two straps fix the sign to the timber head, clear of the lane lintel.
    const centre = (door.from + door.to) / 2
    for (const z of [centre - .18, centre + .18]) span(-1.5, -1.488, z - .012, z + .012, 2.2, 2.52, iron)
    const sign = enamel('\u5149\u69ae\u6a13', .5, .2, '#f5f0dc', '#304638', .5)
    sign.position.set(-1.488, 2.42, centre)
    sign.rotation.y = Math.PI / 2
    g.add(sign)
  })
  g.add(tag(entranceGate(), 'wing-street-door'))
  g.add(tag(stairServices(), 'wing-stair'))
  g.add(tag(stairDetails, 'wing-stair'))
  for (const part of g.children) part.userData.doc ??= 'wing-walls'
  return g
}
