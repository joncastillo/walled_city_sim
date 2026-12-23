// The noodle workshop's day, one 48 s loop: the maker wraps two parcels of noodles, the helper carries fresh nests
// over and takes the parcels back, and the child edges up to the table for a noodle. Bodies are NVIDIA MotionBricks
// takes (tools-project/motion/noodle-takes.py); hands, feet, eyes and the things they handle are solved here.
// Everything is in the workshop's own metres, in the crew group, so the whole loop moves with the shop.
import * as T from 'three'
import type { Person } from '../../../../components/characters/people'
import type { Side } from '../../../../components/characters/people/skeleton'
import { ease, hand, handTurn, holdOf, plant } from '../../../../components/characters/people/pose'
import takes from './noodle-takes.json'
import type { Toddler } from './noodle2-child'

export const LOOP = 48
const rows = takes as unknown as Record<'maker' | 'helper' | 'child', number[][]>
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const UP = v(0, 1, 0)

// One frame of a take: see tools-project/keung-motion/bake.py for the columns.
function frame(name: keyof typeof rows, t: number) {
  const table = rows[name], f = Math.min(table.length - 2, Math.floor(t * 30)), s = Math.min(1, t * 30 - f)
  return table[f].map((x, c) => {
    const to = table[f + 1][c]
    // Headings wrap round.
    return c === 2 || c === 12 || c === 16 ? x + Math.atan2(Math.sin(to - x), Math.cos(to - x)) * s : x + (to - x) * s
  })
}

// Where a hand works: a point, the way its fingers and palm face as the person sees them, and how closed it is.
// A null is a hand left to the take.
type Grasp = { at: () => T.Vector3, f: T.Vector3, p: T.Vector3, grip: number } | null
type Track = [number, Grasp][]

function follow(track: Track, t: number) {
  let i = 0
  while (i < track.length - 2 && t >= track[i + 1][0]) i++
  const [t0, a] = track[i], [t1, b] = track[i + 1]
  return { a, b, s: ease((t - t0) / Math.max(1e-3, t1 - t0)) }
}

export type Crew = { maker: Person, helper: Person, child: Toddler }

export function noodleDay(crew: T.Group, { maker, helper, child }: Crew, props: {
  nest: () => T.Object3D, paper: T.Material, twine: T.Material, wood: T.Material,
}) {
  const make = <O extends T.Object3D>(o: O) => { crew.add(o); return o }
  // ---- the things handled ----
  const TOP = .877
  const PAPER = v(.7, TOP, -2.07), STOCK = [v(.56, TOP, -1.8), v(.76, TOP, -1.76)], PILE = [v(.55, TOP, -2.5), v(.74, TOP, -2.52)]
  const TRAY_HOME = v(-1.2, .9, -3.55), LOW = v(-1.45, .5, -3.95)
  const nests = [0, 1, 2, 3].map(() => make(props.nest()))
  const treat = make(new T.Group().add(props.nest()))
  treat.children[0].scale.setScalar(.42)
  treat.children[0].position.y = .03
  const sheet = make(new T.Group())
  const leaf = (side: number) => {
    const hinge = new T.Group(), mesh = new T.Mesh(new T.PlaneGeometry(.068, .19), props.paper)
    mesh.rotation.x = -Math.PI / 2
    mesh.position.x = side * .034
    hinge.add(mesh)
    return hinge
  }
  const flap = (side: number) => {
    const hinge = leaf(side), lid = leaf(side)
    lid.position.x = side * .068
    hinge.add(lid)
    hinge.position.x = side * .066
    sheet.add(hinge)
    return [hinge, lid]
  }
  const middle = new T.Mesh(new T.PlaneGeometry(.132, .19), props.paper)
  middle.rotation.x = -Math.PI / 2
  sheet.add(middle)
  const flaps = [flap(-1), flap(1)]
  const stack = make(new T.Group())
  for (let i = 0; i < 7; i++) {
    const page = new T.Mesh(new T.BoxGeometry(.27, .003, .19), props.paper)
    page.position.y = i * .0032
    page.rotation.y = .05 * Math.sin(i * 2.3)
    stack.add(page)
  }
  // The twine from his right hand to the parcel, and the strands she lifts out of the trough.
  const thread = (r: number, of: T.Material) => make(new T.Mesh(new T.CylinderGeometry(r, r, 1, 4).translate(0, .5, 0), of))
  const run = (line: T.Object3D, from: T.Vector3, to: T.Vector3) => {
    const along = to.clone().sub(from)
    line.position.copy(from)
    line.scale.y = along.length()
    line.quaternion.setFromUnitVectors(UP, along.normalize())
  }
  const twine = [thread(.0025, props.twine), thread(.0025, props.twine)]
  const strandsIn = (['L', 'R'] as const).map(() => Array.from({ length: 9 }, () => thread(.0022, props.twine)))
  const parcel = () => {
    const g = new T.Group()
    const body = new T.BoxGeometry(.15, .085, .17, 4, 3, 4), at = body.attributes.position
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i) / .075, y = at.getY(i) / .0425, z = at.getZ(i) / .085
      const soft = 1 - .12 * Math.max(0, x * x + y * y - 1) - .1 * Math.max(0, z * z + y * y - 1)
      at.setXYZ(i, at.getX(i) * soft, at.getY(i) * soft * (1 + .08 * Math.sin(x * 7 + z * 5)), at.getZ(i) * soft)
    }
    body.computeVertexNormals()
    g.add(new T.Mesh(body, props.paper))
    for (const [w, h, d] of [[.155, .09, .005], [.005, .09, .175]]) g.add(new T.Mesh(new T.BoxGeometry(w, h, d), props.twine))
    g.position.y = .0425
    return make(new T.Group().add(g))
  }
  const parcels = [parcel(), parcel()]
  const tray = make(new T.Group())
  tray.add(new T.Mesh(new T.BoxGeometry(.36, .012, .2), props.wood))
  for (const s of [-1, 1]) {
    const long = new T.Mesh(new T.BoxGeometry(.36, .03, .012), props.wood), short = new T.Mesh(new T.BoxGeometry(.012, .03, .2), props.wood)
    long.position.set(0, .012, s * .1)
    short.position.set(s * .18, .012, 0)
    tray.add(long, short)
  }

  // ---- the people ----
  type Body = Person | Toddler
  const rig = (who: Body) => {
    const { bones, model } = who
    model.position.set(0, 0, 0)
    model.rotation.set(0, 0, 0)
    bones.hips.rotation.set(0, 0, 0)
    bones.torso.rotation.set(0, 0, 0)
    crew.updateMatrixWorld(true)
    const at = (b: T.Object3D) => model.worldToLocal(b.getWorldPosition(v()))
    const scale = model.getWorldScale(v()).y
    return {
      who, hips: bones.hips.position.y - .012, sole: at(bones.ankleL).y * scale + .012, thigh: bones.hipL.position.y,
      width: Math.abs(bones.hipL.position.x) * scale, reach: (bones.kneeL.position.length() + bones.ankleL.position.length()) * .99,
      arm: bones.elbowL.position.length() + bones.handL.position.length(), scale,
    }
  }
  const people = { maker: rig(maker), helper: rig(helper), child: rig(child) }
  type Name = keyof typeof people
  const root = { maker: frame('maker', 0), helper: frame('helper', 0), child: frame('child', 0) }
  const yawOf = (name: Name) => root[name][2]
  // A point beside, above and ahead of someone where they stand now: (their right, up, ahead of them as -z).
  const own = (name: Name, x: number, y: number, z: number) => () => v(x, y, z).applyAxisAngle(UP, yawOf(name)).add(v(root[name][0], 0, root[name][1]))
  const fixed = (p: T.Vector3, x = 0, y = 0, z = 0) => () => p.clone().add(v(x, y, z))

  const g = (at: () => T.Vector3, f: number[], p: number[], grip = .4): Grasp => ({ at, f: v(...f), p: v(...p), grip })
  // Palm down over a thing, and palm in against the side of it.
  const over = (side: Side, at: () => T.Vector3, grip = .35) => g(at, [side === 'L' ? .25 : -.25, -.45, -1], [0, -1, .2], grip)
  const beside = (side: Side, at: () => T.Vector3, grip = .45) => g(at, [side === 'L' ? .2 : -.2, -.35, -1], [side === 'L' ? 1 : -1, -.2, 0], grip)
  const both = (thing: T.Vector3, y: number, half: number, grip = .45): [Grasp, Grasp] => {
    // Either side of a thing on the table, as the maker sees it.
    const across = v(half, 0, 0).applyAxisAngle(UP, frame('maker', 0)[2])
    return [beside('L', fixed(thing, -across.x, y, -across.z), grip), beside('R', fixed(thing, across.x, y, across.z), grip)]
  }
  // The tray in the helper's hands, held out a little further as she hands it over.
  const carry = (side: Side, out = .21, y = .86) => g(own('helper', side === 'L' ? -.175 : .175, y, -out), [0, -.2, -1], [side === 'L' ? 1 : -1, .5, 0], .7)

  const tracks: Record<Name, Record<Side, Track>> = { maker: { L: [], R: [] }, helper: { L: [], R: [] }, child: { L: [], R: [] } }
  const M = tracks.maker, H = tracks.helper
  const at = (name: Name, t: number, L: Grasp, R: Grasp) => { tracks[name].L.push([t, L]); tracks[name].R.push([t, R]) }
  // One parcel, from the nest on the stock to the parcel on the pile. Times are seconds after `from`.
  function wrap(from: number, stock: T.Vector3, pile: T.Vector3, resting: [Grasp, Grasp]) {
    const T_ = (s: number) => from + s
    at('maker', T_(0), ...resting)
    at('maker', T_(.9), ...both(stock, .05, .075, .35))
    at('maker', T_(1.15), ...both(stock, .04, .065, .55))
    at('maker', T_(1.65), ...both(PAPER, .14, .065, .55))
    at('maker', T_(2.15), ...both(PAPER, .045, .065, .55))
    // Fold one side over, then the other.
    at('maker', T_(2.6), ...both(PAPER, .02, .13, .5))
    at('maker', T_(3.15), over('L', fixed(PAPER, -.01, .085, -.02)), beside('R', fixed(PAPER, .09, .02, .09), .5))
    at('maker', T_(3.55), over('L', fixed(PAPER, .01, .06, .01), .2), beside('R', fixed(PAPER, .11, .03, .08), .5))
    at('maker', T_(4.1), over('L', fixed(PAPER, -.02, .07, -.03), .2), over('R', fixed(PAPER, .01, .085, .03)))
  }
  const hover: [Grasp, Grasp] = [over('L', fixed(PAPER, -.03, .09, -.11), .3), over('R', fixed(PAPER, -.01, .09, .11), .3)]
  // The twine goes round twice, is pulled tight, patted, and the parcel moved to the pile.
  function tie(from: number, pile: T.Vector3) {
    const T_ = (s: number) => from + s
    for (let k = 0; k < 9; k++) {
      const a = k / 4 * Math.PI * 2
      at('maker', T_(k * .28), over('L', fixed(PAPER, -.02, .095, -.05), .55),
        g(fixed(PAPER, .02 + .055 * Math.cos(a), .135 + .03 * Math.sin(a), .04 + .06 * Math.sin(a)), [-.3, -.6, -1], [-.3, -1, 0], .65))
    }
    at('maker', T_(2.75), g(fixed(PAPER, -.04, .11, -.1), [.3, -.5, -1], [1, -.3, 0], .8), g(fixed(PAPER, .06, .11, .12), [-.3, -.5, -1], [-1, -.3, 0], .8))
    at('maker', T_(3.0), g(fixed(PAPER, -.08, .13, -.17), [.3, -.5, -1], [1, -.3, 0], .85), g(fixed(PAPER, .1, .13, .19), [-.3, -.5, -1], [-1, -.3, 0], .85))
    at('maker', T_(3.4), over('L', fixed(PAPER, -.02, .1, -.03), .15), over('R', fixed(PAPER, 0, .1, .04), .15))
    at('maker', T_(3.65), over('L', fixed(PAPER, -.02, .12, -.03), .15), over('R', fixed(PAPER, 0, .12, .04), .15))
    at('maker', T_(3.9), ...both(PAPER, .05, .095, .5))
    at('maker', T_(4.4), ...both(PAPER, .15, .095, .5))
    at('maker', T_(4.9), ...both(pile, .05, .095, .5))
  }

  wrap(0, STOCK[0], PILE[0], hover)
  tie(4.4, PILE[0])
  at('maker', 9.9, ...both(PILE[0], .1, .12, .2))
  // He wipes his brow with the back of a wrist.
  at('maker', 10.25, null, g(own('maker', .26, 1.24, -.26), [-.6, .3, -.7], [-.5, -1, -.2], .2))
  at('maker', 10.65, null, g(own('maker', .14, 1.47, -.21), [-.9, .4, -.2], [0, -1, -.4], .2))
  at('maker', 11.0, null, g(own('maker', .0, 1.5, -.21), [-.9, .3, -.2], [0, -1, -.4], .2))
  at('maker', 11.35, null, g(own('maker', .12, 1.48, -.21), [-.9, .35, -.2], [0, -1, -.4], .2))
  wrap(12, STOCK[1], PILE[1], [null, null])
  tie(16.3, PILE[1])
  at('maker', 21.6, null, null)
  // He takes a nest from her tray in each hand and sets them on the stock.
  const trayAt = v(.115, .96, -2.43)
  const sideOfTray = v(.085, 0, -.028)
  at('maker', 22.6, over('L', fixed(trayAt, -sideOfTray.x, .08, -sideOfTray.z)), over('R', fixed(trayAt, sideOfTray.x, .08, sideOfTray.z)))
  at('maker', 22.95, over('L', fixed(trayAt, -sideOfTray.x, .055, -sideOfTray.z), .6), over('R', fixed(trayAt, sideOfTray.x, .055, sideOfTray.z), .6))
  // Held in close while he turns to the bench.
  const close_ = (side: Side) => over(side, own('maker', side === 'L' ? -.16 : .16, 1.1, -.29), .6)
  at('maker', 23.45, close_('L'), close_('R'))
  at('maker', 24.05, over('L', fixed(STOCK[0], 0, .14, 0), .6), over('R', fixed(STOCK[1], 0, .14, 0), .6))
  at('maker', 24.45, over('L', fixed(STOCK[0], 0, .055, 0), .6), over('R', fixed(STOCK[1], 0, .055, 0), .6))
  // Then lays the two parcels on the empty tray.
  at('maker', 25.0, beside('L', fixed(PILE[0], -.06, .06, -.04)), beside('R', fixed(PILE[1], .06, .06, .04)))
  at('maker', 25.25, beside('L', fixed(PILE[0], -.05, .05, -.035), .55), beside('R', fixed(PILE[1], .05, .05, .035), .55))
  at('maker', 26.2, beside('L', fixed(trayAt, -.14, .06, .03), .55), beside('R', fixed(trayAt, .14, .06, -.03), .55))
  at('maker', 26.5, beside('L', fixed(trayAt, -.18, .08, .04), .2), beside('R', fixed(trayAt, .18, .08, -.04), .2))
  at('maker', 27.4, null, null)
  // A moment's tidying of the twine, then he turns to the child, bends, talks and offers a noodle.
  at('maker', 28.8, over('L', fixed(PAPER, -.02, .06, -.08)), over('R', fixed(PAPER, 0, .06, .1)))
  at('maker', 30.0, over('L', fixed(PAPER, .08, .05, -.02)), over('R', fixed(PAPER, -.06, .05, .02)))
  const waist = (side: Side) => over(side, own('maker', side === 'L' ? -.17 : .17, .99, -.2), .3)
  at('maker', 31.0, waist('L'), waist('R'))
  at('maker', 31.7, waist('L'), over('R', fixed(STOCK[0], 0, .07, 0), .7))
  at('maker', 32.6, waist('L'), waist('R'))
  at('maker', 33.6, waist('L'), waist('R'))
  // Down to the child's height with it, held out until the small hand has it.
  const give = g(() => childPalm().add(v(0, .012, -.01)), [-.2, -.2, -1], [-.2, 1, 0], .65)
  at('maker', 35.2, waist('L'), give)
  at('maker', 36.6, waist('L'), give)
  at('maker', 37.6, waist('L'), g(own('maker', .2, 1.16, -.3), [-.2, .7, -.7], [-1, 0, -.3], .2))
  at('maker', 38.4, waist('L'), g(own('maker', .24, 1.2, -.3), [.2, .7, -.7], [-1, 0, .3], .2))
  at('maker', 39.6, null, null)
  // Stretches his back with both hands at the small of it.
  at('maker', 42.0, null, null)
  const onHips: [Grasp, Grasp] = [g(own('maker', -.21, .99, .02), [.1, -.8, -.6], [1, -.2, 0], .3), g(own('maker', .21, .99, .02), [-.1, -.8, -.6], [-1, -.2, 0], .3)]
  at('maker', 42.9, ...onHips)
  at('maker', 44.0, ...onHips)
  at('maker', 45.2, null, null)
  at('maker', LOOP, ...hover)

  // The helper: lifts and shakes strands at the trough, then takes up the tray.
  const TROUGH = v(-1.42, .9, -3.55)
  const strands = (side: Side, y: number, dz = 0) => g(fixed(TROUGH, .08, y, (side === 'L' ? 1 : -1) * .11 + dz), [side === 'L' ? .15 : -.15, -.5, -1], [side === 'L' ? .5 : -.5, -1, 0], y > .1 ? .6 : .25)
  const toss = (from: number, to: number) => {
    for (let t = from, k = 0; t < to; t += .6, k++) at('helper', t, strands('L', k % 2 ? .1 : .01, k % 4 > 1 ? .04 : -.02), strands('R', k % 2 ? .02 : .09, k % 3 ? -.04 : .02))
  }
  toss(0, 5.2)
  at('helper', 6.0, strands('L', .02, .06), strands('R', .02, -.06))
  at('helper', 7.4, strands('L', .02, -.06), strands('R', .02, .06))
  // Wipes her hands on her front and looks about.
  at('helper', 9.0, g(own('helper', -.05, .72, -.17), [.5, -1, -.1], [0, 0, 1], .2), g(own('helper', .05, .72, -.17), [-.5, -1, -.1], [0, 0, 1], .2))
  at('helper', 9.6, g(own('helper', -.07, .62, -.17), [.5, -1, -.1], [0, 0, 1], .2), g(own('helper', .03, .78, -.17), [-.5, -1, -.1], [0, 0, 1], .2))
  at('helper', 10.3, g(own('helper', -.03, .74, -.17), [.5, -1, -.1], [0, 0, 1], .2), g(own('helper', .07, .64, -.17), [-.5, -1, -.1], [0, 0, 1], .2))
  toss(11.2, 14)
  const atBench = (side: Side, y: number) => g(fixed(TRAY_HOME, 0, y, side === 'L' ? .175 : -.175), [0, -.2, -1], [side === 'L' ? 1 : -1, .5, 0], .7)
  at('helper', 14.6, atBench('L', .08), atBench('R', .08))
  at('helper', 15.2, atBench('L', .01), atBench('R', .01))
  at('helper', 16.4, carry('L'), carry('R'))
  at('helper', 19.8, carry('L'), carry('R'))
  // Holds it out to him at the height of the table, steady while he takes and loads it.
  const hold = (side: Side) => g(fixed(trayAt, side === 'L' ? -.166 : .166, 0, side === 'L' ? .056 : -.056), [-.3, -.15, -.95], [side === 'L' ? 1 : -1, .5, 0], .7)
  at('helper', 21.4, hold('L'), hold('R'))
  at('helper', 26.8, hold('L'), hold('R'))
  at('helper', 27.8, carry('L'), carry('R'))
  at('helper', 31.2, carry('L'), carry('R'))
  at('helper', 32.6, atBench('L', .06), atBench('R', .06))
  at('helper', 33.0, atBench('L', .01), atBench('R', .01))
  // The parcels go down under the bench, to be carried out later.
  const under = (side: Side, y: number) => beside(side, fixed(TRAY_HOME, 0, y, side === 'L' ? .11 : -.11), .5)
  at('helper', 33.6, under('L', .06), under('R', .06))
  at('helper', 34.7, beside('L', fixed(LOW, .06, .05, .08), .5), beside('R', fixed(LOW, .06, .05, -.08), .5))
  at('helper', 35.6, null, null)
  // She watches the child, then lays two fresh nests on the tray.
  at('helper', 37.6, null, g(own('helper', .1, 1.0, -.16), [-.6, .6, -.4], [0, 0, 1], .2))
  at('helper', 39.6, null, g(own('helper', .12, 1.02, -.16), [-.6, .6, -.4], [0, 0, 1], .2))
  toss(40.8, 42)
  const laying = (side: Side, y: number, spot: T.Vector3) => over(side, fixed(spot, 0, y, 0), y < .08 ? .25 : .6)
  const onTray = [v(TRAY_HOME.x, TRAY_HOME.y, TRAY_HOME.z + .09), v(TRAY_HOME.x, TRAY_HOME.y, TRAY_HOME.z - .09)]
  at('helper', 42.6, strands('L', .02), strands('R', .02))
  at('helper', 43.4, laying('L', .14, onTray[0]), laying('R', .14, onTray[1]))
  at('helper', 44.0, laying('L', .05, onTray[0]), laying('R', .05, onTray[1]))
  at('helper', 44.6, laying('L', .1, onTray[0]), laying('R', .1, onTray[1]))
  toss(45.6, 47)
  at('helper', LOOP, strands('L', .01, -.02), strands('R', .09, .02))
  for (const name of ['maker', 'helper'] as const) for (const side of ['L', 'R'] as const) tracks[name][side].sort((a, b) => a[0] - b[0])

  // ---- where each thing is ----
  type Where = [number, T.Vector3 | [Name, Side | 'both'] | null]
  const lift = (p: T.Vector3, y: number) => p.clone().setY(p.y + y)
  const slot = (x: number) => () => tray.localToWorld(v(x, .006, 0))
  const plans: [T.Object3D, (Where | [number, () => T.Vector3])[]][] = [
    [nests[0], [[0, STOCK[0]], [1.15, ['maker', 'both']], [2.15, PAPER], [4.4, null], [46, STOCK[0]]]],
    [nests[1], [[0, STOCK[1]], [13.15, ['maker', 'both']], [14.15, PAPER], [16.4, null], [46, STOCK[1]]]],
    [nests[2], [[0, slot(-.09)], [22.95, ['maker', 'L']], [24.45, STOCK[0]], [28, STOCK[0]], [46, null]]],
    [nests[3], [[0, slot(.09)], [22.95, ['maker', 'R']], [24.45, STOCK[1]], [28, STOCK[1]], [46, null]]],
    [parcels[0], [[0, null], [4.4, PAPER], [8.3, ['maker', 'both']], [9.3, PILE[0]], [25.25, ['maker', 'L']], [26.3, slot(-.09)], [33.4, ['helper', 'L']], [34.7, lift(LOW, 0).add(v(0, 0, .09))], [40, null]]],
    [parcels[1], [[0, null], [16.4, PAPER], [20.2, ['maker', 'both']], [21.2, PILE[1]], [25.25, ['maker', 'R']], [26.3, slot(.09)], [33.4, ['helper', 'R']], [34.7, lift(LOW, 0).add(v(0, 0, -.09))], [40, null]]],
  ]
  plans.push([treat, [[0, null], [31.7, ['maker', 'R']], [36.5, ['child', 'R']], [39.2, null]]])
  // Nests 2 and 3 come back onto the tray as she lays them there.
  for (const i of [2, 3]) plans[i][1].push([44, slot(i === 2 ? -.09 : .09)])
  // How far the paper's sides are folded over, and whether a sheet is out.
  const folds = (t: number, from: number) => [ease((t - from - 2.75) / .7), ease((t - from - 3.55) / .7)]

  const palmAt = (name: Name, side: Side) => people[name].who.bones[`hand${side}`].localToWorld(holdOf(side))
  const childPalm = () => crew.worldToLocal(palmAt('child', 'R'))
  const tmp = v(), turn = new T.Quaternion(), turnB = new T.Quaternion(), crewTurn = new T.Quaternion()
  const toWorld = (p: T.Vector3) => crew.localToWorld(p)

  function stand(name: 'maker' | 'helper' | 'child', t: number, clock: number) {
    const r = root[name], { who, hips, sole, thigh, width, reach, scale } = people[name], { bones, model } = who
    const [x, z, yaw, bob, lean, twist, roll, nod, look] = r
    // The child is short of the take's grown man: only the trunk and feet carry over.
    model.position.set(x, 0, z)
    model.rotation.set(0, yaw, 0)
    const left = tmp.set(r[9], sole + r[11], r[10]).clone(), right = v(r[13], sole + r[15], r[14])
    let drop = 0
    for (const [ankle, s] of [[left, -1], [right, 1]] as const) {
      const flat = (x + s * width * Math.cos(yaw) - ankle.x) ** 2 + (z - s * width * Math.sin(yaw) - ankle.z) ** 2
      drop = Math.max(drop, (hips + bob + thigh) * scale - ankle.y - Math.sqrt(Math.max(.05, (reach * scale) ** 2 - flat)))
    }
    const breath = .006 * Math.sin(clock * 1.5 + x * 7)
    bones.hips.position.y = hips + bob - Math.max(0, drop) / scale
    bones.hips.position.z = -.14 * Math.min(0, lean)
    bones.torso.rotation.set(lean + breath, twist, roll)
    bones.neck.rotation.set(nod * .4, look * .4, 0)
    bones.head.rotation.set(nod * .6 - lean * .35, look * .6, 0)
    model.updateMatrixWorld(true)
    plant(bones, 'L', toWorld(left), r[12] + crewYaw())
    plant(bones, 'R', toWorld(right), r[16] + crewYaw())
    model.updateMatrixWorld(true)
  }
  const crewYaw = () => { const e = new T.Euler().setFromQuaternion(crew.getWorldQuaternion(crewTurn), 'YXZ'); return e.y }

  function arms(name: 'maker' | 'helper', t: number) {
    const r = root[name], { who, arm, scale } = people[name], { bones } = who as Person, yaw = r[2]
    crew.getWorldQuaternion(crewTurn)
    for (const [side, c] of [['L', 17], ['R', 20]] as const) {
      // Left to the take: the hand hangs where the generated wrist is, brought in to this person's arm length.
      const hung = v(r[c], r[c + 1], r[c + 2])
      hung.multiplyScalar(Math.min(1, arm * .97 / Math.max(.01, hung.length())))
      const shoulder = crew.worldToLocal(bones[`arm${side}`].getWorldPosition(v()))
      const fingers = hung.clone().normalize().lerp(v(0, -1, -.25), .4).normalize()
      const idle = hung.applyAxisAngle(UP, yaw).multiplyScalar(scale).add(shoulder)
      idle.add(fingers.clone().applyAxisAngle(UP, yaw).multiplyScalar(.08 * scale))
      const palm = v(side === 'L' ? 1 : -1, 0, .25)
      const pose = (grasp: Grasp, at: T.Vector3, q: T.Quaternion) => {
        if (grasp) { at.copy(grasp.at()); q.copy(handTurn(side, grasp.f, grasp.p)) }
        else { at.copy(idle); q.copy(handTurn(side, fingers, palm)) }
        q.premultiply(turnAbout.setFromAxisAngle(UP, yaw))
        return grasp ? grasp.grip : .25
      }
      const { a, b, s } = follow(tracks[name][side], t)
      const from = v(), to = v()
      const gripA = pose(a, from, turn), gripB = pose(b, to, turnB)
      const far = from.distanceTo(to)
      from.lerp(to, s)
      // A hand that travels lifts over what is in the way.
      from.y += Math.min(.07, far * .14) * Math.sin(Math.PI * s)
      turn.slerp(turnB, s).premultiply(crewTurn)
      // The elbow goes out as the hand comes up.
      hand(bones, side, toWorld(from), turn, .55 + .35 * ease((from.y - 1.1) / .3) + (name === 'maker' ? .45 * during(t, 34, 37.6) : 0))
      who.close(side, gripA + (gripB - gripA) * s)
      const thumb = bones[`thumb${side}`], rest = v(0, -.8, -.6).normalize()
      const meet = holdOf(side).add(v(0, 0, -.012)).sub(thumb.position).normalize()
      thumb.quaternion.identity().slerp(new T.Quaternion().setFromUnitVectors(rest, meet), Math.max(0, gripA + (gripB - gripA) * s - .2))
    }
    bones.hips.updateMatrixWorld(true)
  }
  const turnAbout = new T.Quaternion()

  // Head turns to a thing or a person, over what the take does.
  function gaze(name: Name, target: T.Vector3, weight: number, down = 0) {
    const r = root[name], { bones } = people[name].who
    const dx = target.x - r[0], dz = target.z - r[1]
    const off = Math.atan2(-dx, -dz) - r[2] - bones.torso.rotation.y
    const yaw = T.MathUtils.clamp(Math.atan2(Math.sin(off), Math.cos(off)), -1.1, 1.1) * weight
    const eyes = bones.head.getWorldPosition(v()), flat = Math.hypot(dx, dz)
    const pitch = T.MathUtils.clamp(Math.atan2(target.y - crew.worldToLocal(eyes).y, flat), -.7, .5) * weight + down
    bones.neck.rotation.set(bones.neck.rotation.x * (1 - weight) + pitch * .4, bones.neck.rotation.y * (1 - weight) + yaw * .4, 0)
    bones.head.rotation.set(bones.head.rotation.x * (1 - weight) + pitch * .6, bones.head.rotation.y * (1 - weight) + yaw * .6, bones.head.rotation.z)
  }
  const during = (t: number, from: number, to: number, soft = .6) => ease((t - from) / soft) * ease((to - t) / soft)
  const headOf = (name: Name) => v(root[name][0], name === 'child' ? 1.0 : name === 'helper' ? 1.15 : 1.5, root[name][1])

  // The child's arms are short and padded, so they are swung by hand.
  function toddle(t: number, clock: number) {
    const { bones } = child
    const up = .25 * during(t, 31.4, 34.4, 1), meet = during(t, 34.6, 37.2, .8), take = during(t, 36.6, 39.4, .7), skip = during(t, 2.6, 7, .8) + during(t, 19.6, 26, .8)
    const hop = Math.abs(Math.sin(t * 4.2)) * during(t, 38.2, 40.6, .5)
    bones.hips.position.y += .025 * hop
    const shift = Math.sin(clock * .9) * (1 - up - meet - take)
    bones.hips.position.x = .018 * shift
    bones.torso.rotation.z += -.05 * shift
    bones.torso.rotation.z += .05 * Math.sin(clock * 2.1) * skip + .07 * Math.sin(t * 5) * during(t, 38.4, 46, 1)
    bones.armL.rotation.set(.3 + .2 * Math.sin(clock * 2.6) * skip, 0, -.5 + .15 * hop)
    bones.elbowL.rotation.set(.45 + .9 * take, 0, 0)
    bones.armR.rotation.set(.06 + 2.45 * up + 2.45 * meet + .9 * take, 0, .14 + .1 * up)
    bones.elbowR.rotation.set(.25 + .2 * up * (1 + Math.sin(t * 7)) + 1.7 * take, 0, 0)
    child.close('R', .3 + .5 * take)
  }

  let now = 0
  function seek(time: number, clock = time) {
    const t = now = ((time % LOOP) + LOOP) % LOOP
    for (const name of ['maker', 'helper', 'child'] as const) {
      root[name] = frame(name, t)
      stand(name, t, clock)
    }
    toddle(t, clock)
    crew.updateMatrixWorld(true)
    arms('maker', t)
    arms('helper', t)
    // Who looks at what.
    const paper = PAPER.clone(), her = headOf('helper'), him = headOf('maker'), small = headOf('child')
    const working = 1 - Math.max(during(t, 9.8, 12), during(t, 20.6, 27), during(t, 32.4, 39.8), during(t, 42, 45.4))
    gaze('maker', paper, .7 * working, -.06)
    gaze('maker', her, during(t, 20.4, 22.4) + during(t, 26.2, 28))
    gaze('maker', trayAt, during(t, 22.2, 23.4) + during(t, 25.7, 26.8, .4))
    gaze('maker', STOCK[0], .7 * during(t, 23.6, 24.8, .4))
    gaze('maker', small.clone().setY(.85), during(t, 32.6, 39.6))
    gaze('maker', small, .7 * during(t, 9.6, 12))
    const trough = TROUGH.clone()
    gaze('helper', trough, during(t, -1, 8.4) + during(t, 11, 14.8) + during(t, 40.2, 49))
    gaze('helper', small, during(t, 8.6, 11) + during(t, 36.2, 40.4))
    gaze('helper', him, during(t, 20.2, 22.4) + during(t, 26.4, 28.2))
    gaze('helper', trayAt, during(t, 22.4, 26.4))
    gaze('child', PAPER, during(t, -1, 3) + during(t, 9, 13) + during(t, 40.6, 49))
    gaze('child', him, during(t, 3, 9) + during(t, 13, 18) + during(t, 34, 40))
    gaze('child', her, during(t, 19, 28))
    gaze('child', v(.45, .9, -1.0), during(t, 28.4, 33.8))
    crew.updateMatrixWorld(true)

    // Things: in a hand, on the tray, or where they were left.
    const t2 = t
    const trayHeld = t >= 15.2 && t < 33
    if (trayHeld) {
      const l = crew.worldToLocal(palmAt('helper', 'L')), r = crew.worldToLocal(palmAt('helper', 'R'))
      tray.position.copy(l).add(r).multiplyScalar(.5)
      tray.position.y -= .012
      tray.rotation.set(0, Math.atan2(-(r.z - l.z), r.x - l.x), 0)
    } else {
      tray.position.copy(TRAY_HOME)
      tray.rotation.set(0, Math.PI / 2, 0)
    }
    tray.updateMatrixWorld(true)
    for (const [thing, plan] of plans) {
      let where: Where[1] | (() => T.Vector3) = plan[0][1]
      for (const [from, to] of plan) if (t2 >= from) where = to
      thing.visible = !!where
      if (!where) continue
      if (typeof where === 'function') {
        thing.position.copy(crew.worldToLocal(where()))
        thing.rotation.y = tray.rotation.y + Math.PI / 2
      } else if (Array.isArray(where)) {
        const [who, side] = where
        if (side === 'both') {
          thing.position.copy(crew.worldToLocal(palmAt(who, 'L'))).add(crew.worldToLocal(palmAt(who, 'R'))).multiplyScalar(.5)
        } else {
          thing.position.copy(crew.worldToLocal(palmAt(who, side)))
          if (thing === treat) {
            if (who === 'child') {
              const b = child.bones.handR
              thing.position.copy(crew.worldToLocal(b.getWorldPosition(v()).lerp(b.localToWorld(holdOf('R')), .45)))
            }
            thing.position.y -= .03
            continue
          }
          // A thing in one hand hangs beside the palm, towards the middle.
          thing.position.add(v((side === 'L' ? .05 : -.05) * (nests.includes(thing) ? 0 : 1), 0, 0).applyAxisAngle(UP, yawOf(who)))
        }
        thing.position.y -= .045
        thing.rotation.y = yawOf(who)
      } else {
        thing.position.copy(where)
        thing.rotation.y = frame('maker', 0)[2]
      }
    }
    // The sheet on the table: out until it becomes a parcel, then a fresh one is drawn over.
    const which = t < 12 ? 0 : 12
    const [first, second] = folds(t, which)
    const tied = t >= which + 4.4 && t < which + (which ? 8.2 : 8.3)
    sheet.visible = !tied
    const fresh = t >= 8.3 && t < 12 || t >= 20.2
    sheet.position.copy(PAPER).setY(PAPER.y + .002)
    stack.position.copy(PAPER).add(v(0, .002, -.23))
    stack.rotation.y = frame('maker', 0)[2]
    if (fresh) {
      const drawn = ease((t - (t < 12 ? 8.6 : 20.6)) / .8)
      sheet.position.lerpVectors(stack.position, sheet.position.clone(), drawn)
      sheet.position.y = PAPER.y + .002 + .022 * (1 - drawn) + .02 * Math.sin(Math.PI * drawn)
    }
    sheet.rotation.y = frame('maker', 0)[2]
    flaps.forEach(([hinge, lid], i) => {
      const f = fresh ? 0 : i ? second : first, way = i ? 1 : -1
      hinge.rotation.z = way * Math.PI / 2 * Math.min(1, f * 2)
      lid.rotation.z = way * Math.PI / 2 * Math.max(0, f * 2 - 1)
    })
    // The nest gives a little as the paper closes over it.
    nests[which ? 1 : 0].scale.set(1 - .08 * second, 1 - .3 * second, 1 - .08 * second)
    // Twine: paid out from his right hand, then one band round the parcel and the other.
    const tying = t - which - 4.4
    const knot = PAPER.clone().setY(PAPER.y + .088), grip = crew.worldToLocal(palmAt('maker', 'R')), left = crew.worldToLocal(palmAt('maker', 'L'))
    twine[0].visible = tying > 0 && tying < 3.3
    twine[1].visible = tying > 2.5 && tying < 3.3
    if (twine[0].visible) run(twine[0], knot, grip)
    if (twine[1].visible) run(twine[1], knot, left)
    for (const [i, packet] of parcels.entries()) {
      const bands = packet.children[0].children, since = t - (i ? 16.4 : 4.4)
      bands[1].visible = since > 1.2
      bands[2].visible = since > 2.3
    }
    // Strands hang from her fingers while she works the trough.
    for (const [i, side] of (['L', 'R'] as const).entries()) {
      const from = crew.worldToLocal(palmAt('helper', side)), working = t < 5.3 || t > 11.2 && t < 14 || t > 40.9 && t < 42 || t > 45.7 && t < 47.2
      strandsIn[i].forEach((line, k) => {
        line.visible = working && from.y > TROUGH.y + .03
        if (!line.visible) return
        const a = k * 2.4, end = v(from.x + Math.cos(a) * .045, TROUGH.y - .01, from.z + Math.sin(a) * .045)
        run(line, from, end.lerp(from, Math.max(0, 1 - .2 / Math.max(.01, from.y - end.y))))
      })
    }
  }

  seek(0)
  let time = 0
  return {
    duration: LOOP, seek: (t: number) => { seek(t); return 'loop ' + now.toFixed(1) },
    // eye is the player, in the world: the helper waits while somebody stands where she is going.
    update(clock: number, dt: number, eye: T.Vector3) {
      const next = frame('helper', (time + .7) % LOOP), here = frame('helper', time % LOOP)
      const walking = Math.hypot(next[0] - here[0], next[1] - here[1]) > .15
      const to = crew.worldToLocal(eye.clone())
      if (!(walking && Math.hypot(to.x - next[0], to.z - next[1]) < .45)) time += Math.min(.1, dt)
      maker.update(clock, dt)
      helper.update(clock, dt)
      child.update(clock)
      seek(time, clock)
    },
  }
}
export type NoodleDay = ReturnType<typeof noodleDay>
