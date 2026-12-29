import * as T from 'three'
import { tag } from '../../../../../../engine/tag'
import { box, rod } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { potPlant } from '../../../../../components/household/balcony-things'
import { railY, signAwning } from './sign-awning'
import { occupancy } from '../../../north-block/road-roof-kit'

// What public/references/study-5.jpg shows round the right-hand name boards and the board wall did not have: the
// brass side bars of the black and gold board, a plant behind the tall white one, two rods braced across the upper
// boards and the dark sloping edge of an awning among the low ones. Each is placed from the board it goes with
// (road-city4-boards.ts numbers them), and is left out if it would pass through anything. Depths are inferred.
type XYZ = [number, number, number]

export function rightSigns(g: T.Group, wall: (x: number, y: number) => number | null) {
  g.updateMatrixWorld(true)
  const board = (n: number) => {
    const sign = g.children.find(o => o.name === 'road-city4-board-' + n || o.getObjectByName('road-city4-board-' + n))
    if (!sign) return null
    // The first mesh is the painted face (or, for a few, the drum); its size is the board's.
    const face = (sign.getObjectByName('road-city4-board-' + n) ?? sign).children[0] as T.Mesh
    const b = new T.Box3().setFromObject(face)
    return { x: (b.min.x + b.max.x) / 2, y: (b.min.y + b.max.y) / 2, z: (b.min.z + b.max.z) / 2, w: b.max.x - b.min.x, h: b.max.y - b.min.y }
  }
  const room = occupancy(g, 2)
  // True if the straight run is free, sampled finely so that thin irons are not stepped over.
  const free = (a: XYZ, b: XYZ, half: number) => {
    const from = new T.Vector3(...a), to = new T.Vector3(...b), n = Math.ceil(from.distanceTo(to) / (half * 1.5))
    for (let i = 0; i <= n; i++) {
      const p = from.clone().lerp(to, i / n)
      if (!room.clear(new T.Box3(p.clone().subScalar(half), p.clone().addScalar(half)))) return false
    }
    return true
  }
  const iron = aged('#3b352d')

  const gold = board(1)
  if (gold) {
    const bars = new T.Group(), brass = aged('#a8853a')
    for (const s of [-1, 1]) {
      const x = gold.x + s * (gold.w / 2 + .034), foot = gold.y - gold.h / 2 - .025, top = gold.y + gold.h / 2 + .03
      if (!free([x, foot + .02, gold.z], [x, top - .02, gold.z], .014)) continue
      rod(bars, [x, foot, gold.z], [x, top, gold.z], .015, brass, 8)
      for (const y of [foot, top]) rod(bars, [x, y - .016, gold.z], [x, y + .016, gold.z], .024, brass, 8)
      // Clips back to the board's edge.
      for (const t of [-.4, 0, .4]) box(bars, [x - s * .019, gold.y + t * gold.h, gold.z], [.028, .03, .012], brass)
    }
    g.add(tag(bars, 'road-sign-city4'))
  }

  const tall = board(2)
  if (tall) {
    // The plant behind the tall white board: a pot on a two-rod arm from the front, part hidden by the board.
    const y = tall.y + tall.h * .12
    spot: for (const out of [.2, .4, .65, .9, 1.2]) for (const off of [.16, .3, .06, -.2]) {
      const x = tall.x - off - tall.w / 2, z = tall.z + out, face = wall(x, y)
      if (face == null || !room.clear(room.box(x - .2, y - .02, z - .2, x + .2, y + .62, z + .2))) continue
      if (!free([x, y - .04, z], [x, y - .04, face - .03], .02)) continue
      const bunch = new T.Group()
      for (const [dx, dy, dz, size, seed] of [[0, 0, 0, 1.45, 5], [.07, .1, .05, 1.1, 9], [-.08, .02, .08, 1, 13]]) {
        const plant = potPlant('leafy', seed)
        plant.position.set(x + dx, y + dy, z + dz)
        plant.rotation.y = seed
        plant.scale.setScalar(size)
        bunch.add(plant)
      }
      box(bunch, [x, y - .014, z + .03], [.34, .022, .26], aged('#6a5440'))
      rod(bunch, [x, y - .04, z - .08], [x, y - .04, face], .014, iron, 6)
      box(bunch, [x, y - .04, face - .008], [.07, .13, .014], iron)
      bunch.userData.hung = true
      g.add(tag(bunch, 'road-front-pots'))
      break spot
    }
  }

  const skin = board(6)
  if (skin) {
    // Two steel rods braced slantwise across the foot of the skin clinic's board and up toward the floors.
    const braces = new T.Group(), z = skin.z - .075
    for (const [dx, dy] of [[0, 0], [-.13, -.1]]) {
      const a: XYZ = [skin.x - skin.w * .1 + dx, skin.y - skin.h * .36 + dy, z]
      const b: XYZ = [skin.x - skin.w * .5 - .12 + dx, skin.y + skin.h * .9 + dy, z]
      if (!free(a, b, .012)) continue
      rod(braces, a, b, .011, iron, 6)
      const face = wall(b[0], b[1])
      if (face != null && free([b[0], b[1], z + .03], [b[0], b[1], face - .02], .012)) {
        rod(braces, b, [b[0], b[1], face], .011, iron, 6)
        box(braces, [b[0], b[1], face - .007], [.08, .08, .012], iron)
      }
      box(braces, [a[0], a[1], z], [.05, .035, .025], iron)
    }
    g.add(tag(braces, 'road-sign-city4'))
  }

  const low = board(11)
  if (low) {
    // The dark sloping edge of an old awning running up past the low boards, on two arms from the wall.
    // The nearest clear run to where the photograph has it, as long as the irons there allow.
    // It climbs from beside one low board to under the two-dentists' board, in front of the boards, so that both
    // still read; behind them is the fallback.
    const runs = [1.15, 1.05, 1.3].flatMap(rise => [-.2, -.3, -.42, -.55, -.7, -.85, .2, .36, .72, .9, 1.1].flatMap(depth =>
      [0, -.15, .15, -.3, .3].map(shift => ({ rise, depth, shift }))))
    const space = occupancy(g, 2)
    for (const { rise, depth, shift } of runs) {
      const z = low.z + depth
      const a: XYZ = [low.x + .4 + shift, low.y - .85, z], b: XYZ = [a[0] - rise * .5, a[1] + rise, z]
      const length = Math.hypot(b[0] - a[0], rise), angle = Math.atan2(rise, b[0] - a[0])
      const along = Math.cos(angle), up = Math.sin(angle)
      // Cover the whole tilted sheet in short strips, including the rail ends and the deepest fold.
      const clear = (t: number) => space.clear(space.box(
        a[0] + t * length * along - .18, a[1] + t * rise - .15, z - .04,
        a[0] + t * length * along + .2, a[1] + t * rise + .14, z + .03))
      let fits = true
      for (let i = 0; i <= 16; i++) if (!clear(i / 16)) { fits = false; break }
      if (!fits) continue
      const support = (choices: number[]) => {
        for (const t of choices) {
          const x = a[0] + t * length * along - railY * up, y = a[1] + t * rise + railY * along
          const face = wall(x, y)
          if (face == null || face < z + .06) continue
          if (!space.clear(space.box(x - .02, y - .02, z + .014, x + .02, y + .02, face - .009))) continue
          if (!space.clear(space.box(x - .047, y - .057, face - .022, x + .047, y + .057, face))) continue
          return { x, y, face }
        }
      }
      const lower = support([.12, .2, .06, .28]), upper = support([.9, .82, .94, .74])
      if (!lower || !upper) continue
      const awning = new T.Group(), panel = signAwning(length)
      panel.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z)
      panel.rotation.z = angle
      awning.add(panel)
      for (const { x, y, face } of [lower, upper]) {
        rod(awning, [x, y, z + .021], [x, y, face - .016], .013, iron, 8)
        box(awning, [x, y, face - .009], [.08, .1, .012], iron)
      }
      awning.userData.hung = true
      g.add(tag(awning, 'road-awning'))
      break
    }
  }
}
