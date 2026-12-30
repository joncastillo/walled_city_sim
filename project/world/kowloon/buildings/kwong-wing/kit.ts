import { fitPanel } from './perimeter'
import * as T from 'three'
import { box, glow, random, rod } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { wallFinish } from '../../../../materials/wall-finish'
import { aged } from '../../../../materials/oxidation'
import { hangingCloth } from '../../../../components/household/clothesline'
import { streetWindow, fascia, bays, floorY, lot, shell } from './plan'
import { solids } from './walk'
import { entryFinish, landingGuard } from './common/stairs/entry-stair'
import { streetCoat, wornHead } from './street-wall'
import { windowFrame } from './window'
import { windowSill1A } from './window-sill-1a'
import { washPlaster } from './apartment/rooms/toilet/wash-plaster'
import { passageFinish } from './common/corridor/passage-finish'

const cloth = ['#8c4a3c', '#54707c', '#d2cbb4', '#6d7a52', '#8a6f8a', '#b08d57', '#3f5a78', '#c9c4b8']

export function createKit(parent: T.Group) {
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
    finish: T.Material, doors: [number, number, '1A'?][] = [], head = 2.05) {
    let at = from
    for (const [mid, half, frame] of [...doors].sort((a, b) => a[0] - b[0])) {
      span(x - t / 2, x + t / 2, at, mid - half - .05, y, y + h, finish)
      // The 1A corridor trim supplies both jambs and a full-depth timber head.
      const lintel = y + head + (frame ? .05 : 0)
      span(x - t / 2, x + t / 2, mid - half - .05, mid + half + .05, lintel, y + h, finish)
      if (!frame) for (const side of [-1, 1]) {
        const z = mid + side * (half + .025)
        span(x - t / 2 - .02, x + t / 2 + .02, z - .025, z + .025, y, y + head, wood)
      }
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
    const first = n === 1 ? streetCoat() : outer
    if (n === 1) span(a, a + fascia.depth, lot.north, lot.south, floorY(1), base, first)
    let at = lot.north
    for (const bay of bays.keys()) {
      const {mid, width, sill, head} = streetWindow(n,bay), half = width/2
      // The pier before 1B also forms the right side of 1A.
      const coat = bay === 0 ? first : outer
      span(a, b, at, mid - half, base, y + h, bay <= 1 ? first : outer)
      span(a, b, mid - half, mid + half, base, sill, coat)
      const lintel = span(a, b, mid - half, mid + half, head, y + h, coat)
      if (n === 1 && bay === 0) wornHead(lintel, b - a, y + h - head, width)
      if (n === 1) {
        const frame = windowFrame(width, head - sill, 30 + bay, bay === 0 ? '1A' : undefined)
        frame.position.set(a, sill, mid)
        g.add(frame)
      } else for (let z = mid - half + .1; z < mid + half - .02; z += .17) rod(g, [x, sill, z], [x, head, z], .011, iron, 6)
      if (n === 1 && bay === 0) {
        const ledge = windowSill1A(width, x + shell / 2 + .07 - b)
        ledge.position.set(b, sill, mid)
        g.add(ledge)
      } else span(b, x + shell / 2 + .07, mid - half - .06, mid + half + .06, sill - .06, sill, concrete)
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
  const stairDetails = landingGuard()
  const tileStep = entryFinish(stairDetails)
  return { g, bare, concrete, outer, stairPaint, soffit, commonWall, inner, tiles, wood, iron, rail, tube, span, perimeter, solid, put, wallZ, front, drape, shirt, washing, bowls, shelf, washCoat, stairDetails, tileStep, cloth }
}

export type WingKit = ReturnType<typeof createKit>
