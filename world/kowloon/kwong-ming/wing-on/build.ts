import * as T from 'three'
import { lightGraphics } from '../../../../engine/quality'
import { box, glow, random, rod, wire } from '../../../../engine/objects'
import { about, tag } from '../../../../engine/tag'
import { stand, type Piece } from '../furnishing'
import { mahjongPlayers } from '../../../../components/household/mahjong/players'
import { sewingWorker } from '../../../../components/household/sewing-machine/worker'
import { wallFinish } from '../../../../materials/wall-finish'
import { aged } from '../../../../materials/oxidation'
import { enamel } from '../../../../components/signs/enamel'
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
import { bays, flats, corridor, door, doorZ, floors, floorY, kitchen, lot, middle, openFlat, shell, stair, toiletEnd, toiletSide, top, type Kind } from './plan'
import { solids } from './walk'
import { lightwell, wellDoor } from './lightwell'

const cloth = ['#8c4a3c', '#54707c', '#d2cbb4', '#6d7a52', '#8a6f8a', '#b08d57', '#3f5a78', '#c9c4b8']

export function wingOn(parent: T.Group) {
  const g = new T.Group()
  parent.add(g)
  const concrete = wallFinish('cement', 33, '#8f8c84', .9)
  const outer = wallFinish('plaster', 41, '#a7a294', 1.1)
  const inner = wallFinish('plaster', 58, '#b9b3a0', .7)
  const tiles = wallFinish('tile', 71, '#b9c2bb', .5)
  const wood = aged('#7a5d42'), iron = aged('#55514a'), rail = aged('#6b5142')
  const tube = glow('#e4f4e0', 1.1)

  function span(a: number, b: number, c: number, d: number, low: number, high: number, finish: T.Material | string) {
    return box(g, [(a + b) / 2, (low + high) / 2, (c + d) / 2], [b - a, high - low, d - c], finish)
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
      span(x - t / 2, x + t / 2, at, mid - half, y, y + h, finish)
      span(x - t / 2, x + t / 2, mid - half, mid + half, y + head, y + h, finish)
      for (const s of [-1, 1]) span(x - t / 2 - .02, x + t / 2 + .02, mid + s * half - .025, mid + s * half + .025, y, y + head, wood)
      at = mid + half
    }
    span(x - t / 2, x + t / 2, at, to, y, y + h, finish)
  }

  // The street face: a barred window to each room.
  function front(y: number, h: number, n: number) {
    const x = lot.east + shell / 2, a = lot.east + .011, b = lot.east + shell - .006
    let at = lot.north
    for (const [mid, half] of bays.map((_, i): [number, number] => [middle(i), .72])) {
      span(a, b, at, mid - half, y, y + h, outer)
      span(a, b, mid - half, mid + half, y, y + .9, outer)
      span(a, b, mid - half, mid + half, y + 2.15, y + h, outer)
      for (let z = mid - half + .1; z < mid + half - .02; z += .17) rod(g, [x, y + .9, z], [x, y + 2.15, z], .011, iron, 6)
      span(x + shell / 2, x + shell / 2 + .07, mid - half - .06, mid + half + .06, y + .84, y + .9, concrete)
      const r = random(n * 31 + Math.round(mid * 7))
      if (r() < .7) {
        const out = lot.east + shell + .22
        rod(g, [out, y + .86, mid - half], [out, y + .86, mid + half], .012, rail, 6)
        for (let z = mid - half + .2; z < mid + half - .2; z += .4)
          drape(out, y + .86, z, Math.PI / 2, .3, .3 + r() * .25, cloth[Math.floor(r() * cloth.length)])
      }
      at = mid + half
    }
    span(a, b, at, lot.south, y, y + h, outer)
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
    for (let x = x0 + .2; x < x1 - .15; x += .32 + r() * .1) {
      const color = cloth[Math.floor(r() * cloth.length)]
      if (r() < .55) shirt(x, y, z + (r() - .5) * .02, (r() - .5) * .5, color)
      else drape(x, y, z, 0, .24 + r() * .08, .3 + r() * .25, color)
    }
  }
  // Small enough to pass in the narrow corridor, so it does not block.
  function pot(x: number, z: number, y: number, seed: number) {
    const r = random(seed)
    rod(g, [x, y, z], [x, y + .24, z], .08, '#9a5a3c', 12)
    rod(g, [x, y + .22, z], [x, y + .26, z], .095, '#8a4e34', 12)
    for (let i = 0; i < 26; i++) {
      const a = r() * Math.PI * 2, out = r() * .09, high = .4 + r() * .35
      wire(g, [[x, y + .27, z], [x + Math.cos(a) * out * .5, y + high * .8, z + Math.sin(a) * out * .5], [x + Math.cos(a) * out, y + high, z + Math.sin(a) * out]], .004, '#47603a')
      const leaf = new T.Mesh(new T.CircleGeometry(.045 + r() * .02, 6), new T.MeshLambertMaterial({ color: i % 3 ? '#4f7040' : '#6a8a4c', side: T.DoubleSide }))
      leaf.position.set(x + Math.cos(a) * out, y + high, z + Math.sin(a) * out)
      leaf.rotation.set(-1.2 + r() * .8, a, r())
      leaf.scale.set(1, .6, 1)
      g.add(leaf)
    }
  }
  function bowls(x: number, y: number, z: number, count: number) {
    for (let i = 0; i < count; i++) rod(g, [x, y + i * .028, z], [x, y + i * .028 + .03, z], .07, i % 2 ? '#d9d5c6' : '#b9c4c2', 14)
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
  // Ladles and pans hung by the handle from a rail.
  function utensils(x0: number, x1: number, y: number, z: number, seed: number) {
    const r = random(seed)
    rod(g, [x0, y, z], [x1, y, z], .008, iron, 6)
    for (let x = x0 + .07; x < x1 - .04; x += .13) {
      const long = .18 + r() * .14
      rod(g, [x, y, z], [x, y - long, z], .006, iron, 5)
      rod(g, [x, y - long, z - .012], [x, y - long, z + .012], .03 + r() * .045, r() < .5 ? '#8b8a84' : '#4b4a46', 14)
    }
  }

  // The toilet by the door: its own walls to the ceiling, a door, a squat pan, a high cistern and a bucket.
  function toilet(n: number, bay: number, y: number, ceiling: number) {
    const north = bays[bay][0] + .05, side = toiletSide(bay), west = corridor + .05
    about(g, 'wing-toilet', () => {
      wallZ(toiletEnd, north, side + .03, y, ceiling - y, .06, inner)
      solid(n, toiletEnd - .03, toiletEnd + .03, north, side + .03)
      const a = west + .22, b = west + .9
      for (const [from, to] of [[west, a], [b, toiletEnd - .03]]) {
        span(from, to, side - .03, side + .03, y, ceiling, inner)
        solid(n, from, to, side - .03, side + .03)
      }
      span(a, b, side - .03, side + .03, y + 2.02, ceiling, inner)
      // The door stands open against the inside wall.
      span(a - .03, a + .01, side - .7, side - .04, y, y + 1.98, '#5d7062')
      span(west, west + .012, north, side - .03, y, y + 1.6, tiles)
      span(west + .012, toiletEnd - .03, north, north + .012, y, y + 1.6, tiles)
      span(west + .2, west + .75, north + .15, north + .75, y, y + .09, '#dcd8ca')
      span(west + .34, west + .61, north + .3, north + .66, y + .09, y + .1, '#2a2926')
      span(west + .02, west + .2, north + .2, north + .6, y + 1.8, y + 2.08, '#dcd8ca')
      rod(g, [west + .08, y + .09, north + .4], [west + .08, y + 1.8, north + .4], .018, iron, 6)
      // The flush chain and its handle, hanging from the high cistern.
      rod(g, [west + .17, y + 1.92, north + .57], [west + .24, y + 1.92, north + .57], .008, iron, 6)
      for (let i = 0; i < 24; i++) rod(g, [west + .24, y + 1.92 - i * .032, north + .57], [west + .24, y + 1.9 - i * .032, north + .57 + (i % 2 ? .004 : -.004)], .006, '#8b8d86', 5)
      rod(g, [west + .24, y + 1.15, north + .57], [west + .24, y + 1.06, north + .57], .016, wood, 8)
      solid(n, west, west + .75, north, north + .7)
      wallBasin(g, toiletEnd - .03, y, north + .85, -1)
      shower(g, toiletEnd - .03, y, north + .38, -1)
      if (n >= rationedFrom || (n + bay) % 3) bucketAndScoop(g, toiletEnd - .25, y, north + .25)
    })
  }

  // The kitchen at the window end: a tiled counter with stove, sink and gas, shelves and hanging pans above.
  function cooking(n: number, bay: number, y: number, seed: number) {
    const north = bays[bay][0] + .05
    about(g, 'wing-kitchen', () => {
      const x0 = kitchen + .1, x1 = lot.east - .12
      span(x0, x1, north, north + .5, y + .72, y + .8, tiles)
      for (const x of [x0 + .04, (x0 + x1) / 2, x1 - .04]) span(x - .025, x + .025, north, north + .46, y, y + .72, concrete)
      span(x0, x1, north, north + .012, y + .8, y + 1.3, tiles)
      // Two burners with a wok and a kettle.
      span(x0 + .08, x0 + .72, north + .08, north + .42, y + .8, y + .86, '#3c3d3b')
      rod(g, [x0 + .24, y + .86, north + .25], [x0 + .24, y + .94, north + .25], .15, '#2f302e', 18)
      rod(g, [x0 + .56, y + .86, north + .25], [x0 + .56, y + 1.0, north + .25], .09, '#a8aaa4', 16)
      span(x0 + .85, x1 - .05, north + .06, north + .42, y + .8, y + .815, '#7d8784')
      rod(g, [x0 + 1.1, y + .8, north + .08], [x0 + 1.1, y + 1.02, north + .08], .014, iron, 8)
      rod(g, [x0 + 1.1, y + 1.02, north + .08], [x0 + 1.1, y + 1.02, north + .24], .014, iron, 8)
      rod(g, [x0 + .35, y, north + .25], [x0 + .35, y + .58, north + .25], .16, '#b0483a', 16)
      wire(g, [[x0 + .35, y + .6, north + .25], [x0 + .3, y + .75, north + .15], [x0 + .3, y + .82, north + .2]], .012, '#2a2a28')
      rod(g, [x0 + 1.0, y, north + .25], [x0 + 1.0, y + .2, north + .25], .17, '#5b7a58', 16)
      shelf(x0, x1, north, 1, y + 1.55, seed)
      shelf(x0, x1 - .4, north, 1, y + 1.92, seed + 4)
      utensils(x0 + .1, x1 - .1, y + 1.48, north + .06, seed + 2)
      solid(n, x0, x1, north, north + .52)
    })
  }

  // What stands in a flat is its module's list. The kitchen is built in, and the fan and clock hang in every one.
  function furnish(n: number, kind: Kind, bay: number, y: number, ceiling: number) {
    const x0 = corridor + .05, north = bays[bay][0] + .05, seed = n * 13 + bay * 7
    cooking(n, bay, y, seed)
    put(n, ceilingFan(.22, seed, 1.9), 'thing-ceiling-fan', -5, ceiling, middle(bay))
    put(n, wallClock(), 'home-wall-clock', -4.1, y + 1.9, north + .03)
    const items = flats[kind].items.map(([piece, x, z, ...rest]): Piece => [piece, x0 + x, north + z, ...rest])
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
    } else stand(g, y, items)
    // On 1/F, where Mei can look in, the woman of the sewing flat is at her machine.
    const machine = items.find(([piece]) => piece === 'machine')
    if (kind === 'sewing' && n === 1 && machine) {
      const her = sewingWorker(1, false)
      her.position.set(machine[1], y, machine[2])
      put(n, her, 'wing-flat-sewing', machine[1], y, machine[2])
    }
    if (n === 1 && kind === 'washer') put(n, foldingTable(), 'thing-folding-table', x0 + 3.4, y, north + 1.3, .5, true)
    if (n === 1 && kind === 'bath') {
      put(n, hungBed(wood, .66, 1.7, .92), 'thing-hung-bed', x0 + 4.6, y + 1.6, north + .4, Math.PI / 2)
      put(n, sleeper(), 'thing-hung-bed', x0 + 4.6, y + 1.6, north + .4, Math.PI / 2)
    }
    // Where the door stands open, the neighbours are at their game.
    const table = items.find(([piece]) => piece === 'mahjong')
    if (table && openFlat(n, bay)) put(n, mahjongPlayers(), 'wing-flat-mahjong', table[1], y, table[2])
    for (const [, x, z, , w, d] of items) if (w) solid(n, x - w / 2, x + w / 2, z - d / 2, z + d / 2)
  }

  // The corridor: pipes along the back wall, a drying pole, and on 1/F a bird cage and a pot by a door.
  function passage(n: number, y: number, ceiling: number) {
    const wall = lot.west
    about(g, 'wing-pipes', () => {
      for (const [dx, high, size, color] of [[.05, 2.42, .03, '#6c6f68'], [.1, 2.34, .022, '#7a5a46'], [.04, 2.26, .014, '#2f2f2c'], [.06, .2, .025, '#6c6f68']] as const)
        rod(g, [wall + dx, y + high, lot.north], [wall + dx, y + high, lot.south - .1], size, color, 8)
      for (const z of [-16.4, -13.1, -9.9]) {
        rod(g, [wall + .06, y, z], [wall + .06, ceiling, z], .028, '#6c6f68', 8)
        wire(g, [[wall + .06, y + 2.42, z + .2], [wall + .2, y + 2.3, z + .5], [wall + .07, y + 2.26, z + .9]], .008, '#232321')
      }
      for (let z = lot.north + .6; z < lot.south - .5; z += 1.4) span(wall, wall + .13, z, z + .03, y + 2.22, y + 2.46, iron)
    })
    about(g, 'wing-pole', () => {
      const x = wall + .34, high = y + 2.14, r = random(n * 41)
      rod(g, [x, high, -15.9], [x, high, -9.4], .018, '#b59a5c', 8)
      for (const z of [-15.8, -12.6, -9.5]) rod(g, [wall, ceiling - .06, z], [x, high, z], .007, iron, 5)
      for (let z = -15.6; z < -9.7; z += .36 + r() * .16) {
        if (n === 1 && z > -13.2 && z < -12.1) continue
        const color = cloth[Math.floor(r() * cloth.length)]
        if (r() < .5) shirt(x, high, z, Math.PI / 2 + (r() - .5) * .4, color)
        else drape(x, high, z, Math.PI / 2, .24 + r() * .1, .28 + r() * .28, color)
      }
    })
    if (n === 1) {
      // Things from the panorama drawing along the 1/F corridor wall: umbrellas, hanks and bags, and two cats on a shelf.
      put(n, umbrellaRow(7), 'thing-umbrella', wall + .07, y + 1.42, -10.15, Math.PI / 2)
      put(n, hungHanks(3), 'thing-hung-bags', wall + .02, y + 1.72, -12.0, Math.PI / 2)
      put(n, hungBags(2, 2), 'thing-hung-bags', wall + .02, y + 1.72, -14.6, Math.PI / 2)
      about(g, 'thing-cat', () => span(wall, wall + .24, -11.55, -10.75, y + .9, y + .93, wood))
      put(n, cat(2, 1.4, true), 'thing-cat', wall + .14, y + .93, -10.93, Math.PI / 2)
      put(n, cat(1, .6), 'thing-cat', wall + .12, y + .93, -11.33, Math.PI / 2)
      put(n, birdCage(.22), 'thing-bird-cage', wall + .34, y + 2.14, -12.65, .7)
      about(g, 'wing-plant', () => pot(corridor - .15, doorZ(1) - .62, y, 77))
    }
  }

  function flights(n: number) {
    const low = floorY(n), h = floorY(n + 1) - low, rise = h / 16
    if (!n) {
      for (let i = 0; i < 16; i++) {
        const b = stair.foot - i * stair.tread
        span(b - stair.tread, b, stair.divide + .05, lot.south, Math.max(0, (i + 1) * rise - .24), (i + 1) * rise, concrete)
      }
      about(g, 'wing-stair', () => rod(g, [stair.foot, .9, lot.south - .06], [stair.landing, floorY(1) + .9, lot.south - .06], .024, rail, 8))
      return
    }
    for (let i = 0; i < 8; i++) {
      const a = stair.landing + i * stair.tread
      span(a, a + stair.tread, stair.inner + .06, stair.divide - .05, low + (i + 1) * rise - .2, low + (i + 1) * rise, concrete)
      const b = stair.turn - (i + 1) * stair.tread, at = low + h / 2 + (i + 1) * rise
      span(b, b + stair.tread, stair.divide + .05, lot.south, at - .2, at, concrete)
    }
    span(stair.turn, stair.end, stair.inner + .06, lot.south, low + h / 2 - .18, low + h / 2, concrete)
    about(g, 'wing-stair', () => {
      rod(g, [stair.landing, low + .9, stair.divide - .08], [stair.turn, low + h / 2 + .9, stair.divide - .08], .024, rail, 8)
      rod(g, [stair.turn, low + h / 2 + .9, stair.divide + .08], [stair.landing, low + h + .9, stair.divide + .08], .024, rail, 8)
      rod(g, [stair.turn, low + h / 2, stair.divide], [stair.turn, low + h / 2 + .95, stair.divide], .03, rail, 8)
    })
  }

  for (const list of solids) list.length = 0
  // The ground floor: shops behind the street wall, and the stair up from the door.
  about(g, 'wing-walls', () => {
    const high = floorY(1) - .2
    span(lot.west - shell, lot.east + shell, lot.north - shell, lot.north, 0, high, outer)
    // The south wall, with a door into the lightwell.
    for (const [a, b, low] of [[lot.west - shell, wellDoor.from, 0], [wellDoor.from, wellDoor.to, wellDoor.head], [wellDoor.to, lot.east + shell, 0]])
      span(a, b, lot.south, lot.south + shell - .004, low, high, outer)
    for (const x of [wellDoor.from, wellDoor.to - .05]) span(x, x + .05, lot.south - .012, lot.south + .02, 0, wellDoor.head - .05, wood)
    span(wellDoor.from, wellDoor.to, lot.south - .012, lot.south + .02, wellDoor.head - .05, wellDoor.head, wood)
    span(lot.west - shell, lot.west, lot.north, lot.south, 0, high, outer)
    // The street wall of the older lane stops short of this corner.
    span(lot.east, lot.east + .188, lot.north, -16.672, 0, 3.4, outer)
    span(stair.foot, lot.east, stair.divide - .05, stair.divide + .05, 0, high, inner)
    span(stair.turn, stair.foot, stair.divide - .05, stair.divide + .05, 0, 2.4, inner)
    span(lot.west, lot.east, stair.inner - .05, stair.inner + .05, 0, high, inner)
  })
  about(g, 'wing-stair', () => flights(0))
  lightwell(g)

  for (let n = 1; n <= top; n++) {
    const y = floorY(n), h = n < top ? floorY(n + 1) - y : 1.1
    // The floor slab, open over the stair.
    about(g, n === top ? 'wing-roof' : 'wing-walls', () => {
      span(lot.west, lot.east, lot.north, stair.inner, y - .2, y, concrete)
      span(lot.west, stair.landing, stair.inner, lot.south, y - .2, y, concrete)
      span(stair.end, lot.east, stair.inner, lot.south, y - .2, y, concrete)
    })
    about(g, n === top ? 'wing-roof' : 'wing-walls', () => {
      const low = y - .2, high = n === top ? y + h : floorY(n + 1) - .2
      span(lot.west - shell, lot.east + shell, lot.north - shell, lot.north, low, high, outer)
      span(lot.west - shell, lot.east + shell, lot.south, lot.south + shell - .004, low, high, outer)
      span(lot.west - shell, lot.west, lot.north, lot.south, low, high, outer)
      if (n < top) front(low, high - low, n)
      else span(lot.east + .011, lot.east + shell - .006, lot.north, lot.south, low, high, outer)
    })
    if (n === top) break
    const ceiling = floorY(n + 1) - .2
    about(g, 'wing-stair', () => flights(n))
    about(g, 'wing-walls', () => {
      span(stair.landing, lot.east, stair.inner - .05, stair.inner + .05, y, ceiling, inner)
      span(stair.end, stair.end + .1, stair.inner + .05, lot.south, y, ceiling, inner)
    })
    about(g, 'wing-walls', () => {
      wallZ(corridor, lot.north, stair.inner - .05, y, ceiling - y, .1, inner, bays.map((_, b) => [doorZ(b), .42]))
      for (const [b, [, south]] of bays.entries()) {
        if (b < 2) span(corridor + .05, lot.east, south - .05, south + .05, y, ceiling, inner)
        const dado = ['#6f7f73', '#7d8a94', '#8c7a63'][(n + b) % 3]
        span(toiletEnd + .03, kitchen, bays[b][0] + .05, bays[b][0] + .062, y, y + 1.1, dado)
        span(corridor + .05, lot.east, bays[b][1] - (b < 2 ? .062 : .062), bays[b][1] - .05, y, y + 1.1, dado)
      }
    })
    for (const [b, kind] of floors[n].entries()) {
      if (!openFlat(n, b)) about(g, 'wing-walls', () => {
        const at = doorZ(b)
        span(corridor - .022, corridor + .022, at - .42, at + .42, y, y + 2.05, wood)
        span(corridor - .05, corridor + .05, at + .28, at + .33, y + .98, y + 1.03, iron)
        span(corridor - .028, corridor + .028, at - .09, at + .09, y + 1.45, y + 1.72, '#a3241c')
      })
      toilet(n, b, y, ceiling)
      about(g, 'wing-flat-' + kind, () => furnish(n, kind, b, y, ceiling))
    }
    passage(n, y, ceiling)
    about(g, 'wing-lamp', () => {
      for (const b of [0, 1, 2]) span(-5.4, -4.6, middle(b) - .035, middle(b) + .035, ceiling - .05, ceiling - .01, tube)
      for (const z of [-15, -11.5, -7.6]) span(-8.66, -8.58, z - .35, z + .35, ceiling - .06, ceiling - .02, tube)
    })
  }

  // The roof: a rail round the stair, a brick hut for the water tank and lines of washing.
  const roof = floorY(top)
  about(g, 'wing-roof', () => {
    rod(g, [stair.landing, roof + .95, stair.inner], [stair.end, roof + .95, stair.inner], .025, rail, 8)
    for (const x of [stair.landing, stair.turn, stair.end]) rod(g, [x, roof, stair.inner], [x, roof + .95, stair.inner], .022, rail, 8)
    span(-3.6, -2.0, -17.8, -16.2, roof, roof + 1.7, wallFinish('cement', 90, '#9c6a52', .4))
    for (const z of [-14.4, -11.4]) {
      for (const x of [-7.8, -2.4]) rod(g, [x, roof, z], [x, roof + 2.3, z], .03, iron, 8)
      washing(-7.8, -2.4, roof + 2.2, z, Math.round(-z * 10))
    }
  })
  solid(top, -3.6, -2.0, -17.8, -16.2)
  about(g, 'home-aerials', () => {
    for (let i = 0; i < 9; i++) {
      const x = -8.6 + (i % 3) * .5, z = -15.2 + i * .4, h = 1.6 + (i * 37 % 10) / 8
      rod(g, [x, roof + 1.1, z], [x, roof + 1.1 + h, z], .012, iron, 5)
      for (let k = 0; k < 4; k++) rod(g, [x - .22, roof + 1.1 + h - k * .14, z], [x + .22, roof + 1.1 + h - k * .14, z], .007, iron, 4)
    }
  })

  // The street door the plan shows, near the south end of the frontage.
  about(g, 'wing-street-door', () => {
    for (const z of [door.from - .03, door.to - .03]) span(-1.72, -1.47, z, z + .06, 0, 2.2, wood)
    span(-1.72, -1.47, door.from + .03, door.to - .03, 2.14, 2.2, wood)
    const sign = enamel('\u5149\u69ae\u6a13', .5, .2, '#f5f0dc', '#304638', .5)
    sign.position.set(-1.488, 2.42, (door.from + door.to) / 2)
    sign.rotation.y = Math.PI / 2
    g.add(sign)
  })
  for (const part of g.children) part.userData.doc ??= 'wing-walls'
  return g
}
