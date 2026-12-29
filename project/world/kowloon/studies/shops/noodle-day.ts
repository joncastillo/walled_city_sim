// The noodle workshop's day, one 48 s loop: the maker wraps two parcels of noodles, the helper carries fresh nests
// over and takes the parcels back, and their child stays by them: watches from the table's edge, squats over a ball,
// looks out to the lane, tugs the maker's sleeve and kneads the scrap of dough he gives. Bodies are NVIDIA MotionBricks
// takes (tools/motion/noodle-takes.py); hands, feet, eyes and the things they handle are solved here.
// Everything is in the workshop's own metres, in the crew group, so the whole loop moves with the shop.
import * as T from 'three'
import type { Person } from '../../../../components/characters/people'
import type { Side } from '../../../../components/characters/people/skeleton'
import { ease, faceOf, holdOf } from '../../../../components/characters/people/pose'
import { actor, over, beside, g, UP, v, type Grasp, type Track } from './actor'
import takes from './noodle-takes.json'
import { block, HAND_SHAPES, mixShapes, type HandShape, type Solid } from '../../../../components/characters/people/hand'
import { mixed, shapeAt, shapesFor, SHAPES, type FingerKey } from './noodle-hands'
import {
  beat, childShapes, contactPose, kneadStart, pokes, pressure, rollBeat, rollStart, rollStroke, strokes, taps,
} from './noodle2-child/grips'
import type { Toddler } from './noodle2-child'

export const LOOP = 48
const rows = takes as unknown as Record<'maker' | 'helper' | 'child', number[][]>
// The child's take keeps its feet planted while it turns round to eat, which leaves them crossed. Wherever they cross
// or nearly meet, they go under its hips instead, facing as it does, and lift a little on the way.
for (const row of rows.child) {
  const [x, z, yaw] = row, right = [Math.cos(yaw), -Math.sin(yaw)]
  const apart = (row[13] - row[9]) * right[0] + (row[14] - row[10]) * right[1]
  const w = Math.min(1, Math.max(0, (.14 - apart) / .1))
  if (!w) continue
  for (const [c, side] of [[9, -1], [13, 1]]) {
    row[c] += (x + side * .09 * right[0] - row[c]) * w
    row[c + 1] += (z + side * .09 * right[1] - row[c + 1]) * w
    row[c + 2] += .025 * Math.sin(Math.PI * w)
    row[c + 3] += Math.atan2(Math.sin(yaw - row[c + 3]), Math.cos(yaw - row[c + 3])) * w
  }
}

export type Crew = { maker: Person, helper: Person, child: Toddler }

export function noodleDay(crew: T.Group, { maker, helper, child }: Crew, props: {
  nest: () => T.Object3D, paper: T.Material, twine: T.Material, wood: T.Material,
}) {
  const make = <O extends T.Object3D>(o: O) => { crew.add(o); return o }
  // ---- the things handled ----
  const TOP = .877
  const PAPER = v(.7, TOP, -2.07), STOCK = [v(.56, TOP, -1.8), v(.76, TOP, -1.76)], PILE = [v(.55, TOP, -2.5), v(.74, TOP, -2.52)]
  const TRAY_HOME = v(-1.2, .72, -3.55), LOW = v(-1.45, .42, -3.83)
  const nests = [0, 1, 2, 3].map(() => make(props.nest()))
  // The scrap of dough the child is given: a small lumpy ball that gives as it is squeezed.
  const lump = new T.SphereGeometry(.027, 18, 12), skin = lump.attributes.position
  for (let i = 0; i < skin.count; i++) {
    const p = v().fromBufferAttribute(skin, i)
    p.multiplyScalar(1 + .09 * Math.sin(p.x * 190 + p.z * 70) + .07 * Math.sin(p.y * 240 - p.x * 90))
    skin.setXYZ(i, p.x, p.y, p.z)
  }
  lump.computeVertexNormals()
  const treat = make(new T.Group().add(new T.Mesh(lump, new T.MeshStandardMaterial({ color: '#ead9a6', roughness: .85, emissive: '#2a2414' }))))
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
  const dough = new T.MeshStandardMaterial({ color: '#e9c352', roughness: .7, emissive: '#3a2a08' })
  const smoke = Array.from({ length: 7 }, () => make(new T.Mesh(new T.SphereGeometry(.018, 8, 6),
    new T.MeshBasicMaterial({ color: '#d8d2c6', transparent: true, depthWrite: false }))))
  const childFaces: T.Mesh[] = []
  child.model.traverse(part => { if (part instanceof T.Mesh && part.morphTargetDictionary && 'smile' in part.morphTargetDictionary) childFaces.push(part) })
  // Each hand's hank is one instanced mesh: STRANDS strands, each a chain of LINKS short lengths.
  const STRANDS = 16, LINKS = 6, link = new T.Object3D()
  const strandsIn = (['L', 'R'] as const).map(() => {
    const hank = make(new T.InstancedMesh(new T.CylinderGeometry(.0034, .0034, 1, 4).translate(0, .5, 0), dough, STRANDS * LINKS))
    hank.frustumCulled = false
    return hank
  })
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
  type Name = 'maker' | 'helper' | 'child'
  const BALL = v(-.38, .065, -.84)
  const away = v(-1, 0, .35).normalize()
  const rollOfBall = (t: number) => pokes.reduce((sum, at) => {
    const elapsed = t - at
    return elapsed > 0 && elapsed < .65 ? sum + Math.sin(Math.PI * elapsed / .65) : sum
  }, 0)
  const ballAt = (t: number) => BALL.clone().addScaledVector(away, .045 * rollOfBall(t))
  // Where on the table it rolls its dough.
  const ROLL = v(.355, .903, -1.12)
  const people = {
    maker: actor(crew, maker, rows.maker), helper: actor(crew, helper, rows.helper), child: actor(crew, child, rows.child),
  }
  const yawOf = (name: Name) => people[name].root[2]
  const own = (name: Name, x: number, y: number, z: number) => people[name].own(x, y, z)
  const fixed = (p: T.Vector3, x = 0, y = 0, z = 0) => () => p.clone().add(v(x, y, z))

  // Either side of a thing on the table, as the maker sees it.
  const both = (thing: T.Vector3, y: number, half: number, grip = .45): [Grasp, Grasp] => {
    const across = v(half, 0, 0).applyAxisAngle(UP, people.maker.pose(0)[2])
    return [beside('L', fixed(thing, -across.x, y, -across.z), grip), beside('R', fixed(thing, across.x, y, across.z), grip)]
  }
  // The tray in the helper's hands, held out a little further as she hands it over.
  // Palms up under its two ends, fingers in and forward, so the tray rests on them.
  const under_ = (side: Side, at: () => T.Vector3) => g(() => at().add(v(0, load(now), 0)), [side === 'L' ? .7 : -.7, .05, -.7], [0, 1, 0], .12)
  const carry = (side: Side, out = .17, y = .79) => under_(side, own('helper', side === 'L' ? -.148 : .148, y, -out))

  // Where the trays change hands: between the maker and the helper, with its long side across the line from her to him.
  const MEET = v(-.05, .85, -2.32), toHim = v(.687, 0, .726), across = v(toHim.z, 0, -toHim.x)
  const met = (side: number, y = 0, back = 0) => MEET.clone().addScaledVector(across, side).addScaledVector(toHim, back).add(v(0, y, 0))

  const tracks: Record<Name, Record<Side, Track>> = { maker: { L: [], R: [] }, helper: { L: [], R: [] }, child: { L: [], R: [] } }
  const M = tracks.maker, H = tracks.helper
  const at = (name: Name, t: number, L: Grasp, R: Grasp) => { tracks[name].L.push([t, L]); tracks[name].R.push([t, R]) }
  // One parcel, from the nest on the stock to the parcel on the pile. Times are seconds after `from`.
  function wrap(from: number, stock: T.Vector3, pile: T.Vector3, resting: [Grasp, Grasp]) {
    const T_ = (s: number) => from + s
    at('maker', T_(0), ...resting)
    at('maker', T_(.9), ...both(stock, .05, .075, .35))
    at('maker', T_(1.15), ...both(stock, .04, .065, .55))
    // He holds it up and gives it two shakes, to knock the flour off.
    const shaking = v().lerpVectors(stock, PAPER, .6)
    for (const [s, y] of [[1.45, .33], [1.6, .23], [1.75, .34], [1.9, .25]]) at('maker', T_(s), ...both(shaking, y, .065, .55))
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
    at('maker', T_(3.9), ...both(PAPER, .05, .074, .5))
    at('maker', T_(4.4), ...both(PAPER, .15, .074, .5))
    at('maker', T_(4.9), ...both(pile, .05, .074, .5))
  }

  wrap(0, STOCK[0], PILE[0], hover)
  tie(4.4, PILE[0])
  at('maker', 9.75, both(PILE[0], .12, .11, .2)[0], g(own('maker', .25, 1.02, -.22), [-.2, -.6, -.8], [-1, -.2, 0], .2))
  // He wipes his brow with the back of a wrist.
  at('maker', 10.25, null, g(own('maker', .26, 1.24, -.26), [-.6, .3, -.7], [-.5, -1, -.2], .2))
  // From one temple to the other, the fingers hanging loose and the back of the wrist against him.
  const browWipe = (x: number, z: number) => g(own('maker', x, 1.45, z), [-1, -.25, .1], [.1, -.3, -1], .55)
  at('maker', 10.65, null, browWipe(.19, -.18))
  at('maker', 11.3, null, browWipe(-.06, -.23))
  wrap(12, STOCK[1], PILE[1], [null, null])
  tie(16.3, PILE[1])
  at('maker', 21.6, null, null)
  // He takes a nest from her tray in each hand and sets them on the stock.
  at('maker', 22.6, over('L', fixed(met(-.09, .08))), over('R', fixed(met(.09, .08))))
  at('maker', 22.95, over('L', fixed(met(-.09, .055)), .6), over('R', fixed(met(.09, .055)), .6))
  // Held in close while he turns to the bench.
  const close_ = (side: Side) => over(side, own('maker', side === 'L' ? -.16 : .16, 1.1, -.29), .6)
  at('maker', 23.45, close_('L'), close_('R'))
  at('maker', 24.05, over('L', fixed(STOCK[0], 0, .14, 0), .6), over('R', fixed(STOCK[1], 0, .14, 0), .6))
  at('maker', 24.45, over('L', fixed(STOCK[0], 0, .055, 0), .6), over('R', fixed(STOCK[1], 0, .055, 0), .6))
  // Then lays the two parcels on the empty tray.
  at('maker', 25.0, beside('L', fixed(PILE[0], -.06, .06, -.04)), beside('R', fixed(PILE[1], .06, .06, .04)))
  at('maker', 25.25, beside('L', fixed(PILE[0], -.05, .05, -.035), .55), beside('R', fixed(PILE[1], .05, .05, .035), .55))
  at('maker', 26.2, beside('L', fixed(met(-.145, .06)), .55), beside('R', fixed(met(.145, .06)), .55))
  at('maker', 26.5, beside('L', fixed(met(-.185, .08)), .2), beside('R', fixed(met(.185, .08)), .2))
  at('maker', 27.4, null, null)
  // A moment's tidying of the twine, then he turns to the child, bends, talks and offers a noodle.
  at('maker', 28.8, over('L', fixed(PAPER, -.02, .06, -.08)), over('R', fixed(PAPER, 0, .06, .1)))
  at('maker', 30.0, over('L', fixed(PAPER, .08, .05, -.02)), over('R', fixed(PAPER, -.06, .05, .02)))
  const waist = (side: Side) => over(side, own('maker', side === 'L' ? -.17 : .17, .99, -.2), .3)
  // His right arm hangs by the child, and gives as his sleeve is tugged.
  const tugs = (t: number) => Math.max(...[31.45, 31.95, 32.45].map(at => ease(1 - Math.abs(t - at) / .24)))
  const hang = g(() => own('maker', .25, .84, .03)().add(v(0, -.035 * tugs(now), .025 * tugs(now))), [0, -1, -.15], [-1, 0, 0], .25)
  at('maker', 31.0, waist('L'), hang)
  at('maker', 32.45, waist('L'), hang)
  // He pinches a scrap off for the child.
  at('maker', 32.9, waist('L'), over('R', fixed(STOCK[0], 0, .06, 0), .75))
  at('maker', 33.7, waist('L'), waist('R'))
  // Down to the child's height with it, held out until both small hands are under it.
  const give = g(() => childCup().add(v(0, .035, -.02)), [-.2, -.2, -1], [-.2, 1, 0], .65)
  // His other hand rests on his thigh while he is down there.
  const onThigh = g(own('maker', -.15, .64, -.17), [.1, -1, -.25], [.2, -.2, 1], .25)
  at('maker', 34.7, onThigh, give)
  at('maker', 35.85, onThigh, give)
  at('maker', 36.2, onThigh, g(() => childCup().add(v(0, .08, -.07)), [-.2, -.2, -1], [-.2, 1, 0], .2))
  // He ruffles the child's hair once.
  const pat = (up: number, aside = 0) => g(() => crew.worldToLocal(child.bones.head.getWorldPosition(v())).add(v(aside, up, -.02)), [0, -.25, -1], [0, -1, .25], .15)
  for (const [t, up, aside] of [[37.1, .22, 0], [37.5, .15, -.02], [37.9, .15, .03], [38.3, .15, -.02], [38.9, .24, 0]]) at('maker', t, onThigh, pat(up, aside))
  at('maker', 39.6, null, null)
  // A moment to himself: two fingers to the cigarette for a long pull on it, then his head goes back to blow out.
  const lips = () => crew.worldToLocal(maker.bones.chin.localToWorld(v(.01, -.125, -.065))).add(v(-.035, -.005, .09))
  const drag = g(lips, [-.95, .2, -.1], [0, -.2, 1], .72)
  at('maker', 40.35, null, drag)
  at('maker', 40.95, null, drag)
  at('maker', 42.0, null, null)
  // Stretches his back with both hands at the small of it.
  const loins = (s: number) => g(own('maker', s * .09, .98, .15), [-s * .7, -.6, 0], [0, 0, -1], .25)
  at('maker', 42.8, loins(-1), loins(1))
  at('maker', 43.7, loins(-1), loins(1))
  // Wipes the flour off his palms down the front of his thighs.
  const thigh = (s: number, y: number) => g(own('maker', s * .14, y, -.14), [0, -1, -.1], [0, 0, 1], .1)
  for (const [t, l, r] of [[44.4, .92, .9], [44.75, .68, .72], [45.05, .9, .88], [45.4, .7, .66]]) at('maker', t, thigh(-1, l), thigh(1, r))
  // Squares up the paper before the next round.
  at('maker', 46.3, over('L', fixed(PAPER, -.04, .05, -.13), .2), over('R', fixed(PAPER, -.04, .05, .13), .2))
  at('maker', 46.9, over('L', fixed(PAPER, -.03, .03, -.1), .2), over('R', fixed(PAPER, -.03, .03, .1), .2))
  at('maker', LOOP, ...hover)

  // The helper: lifts and shakes strands at the trough, then takes up the tray.
  const TROUGH = v(-1.42, .72, -3.55)
  const strands = (side: Side, y: number, dz = 0) => g(fixed(TROUGH, .08, y, (side === 'L' ? 1 : -1) * .11 + dz), [side === 'L' ? .15 : -.15, -.5, -1], [side === 'L' ? .5 : -.5, -1, 0], y > .1 ? .6 : .25)
  const toss = (from: number, to: number) => {
    for (let t = from, k = 0; t < to; t += .6, k++) at('helper', t, strands('L', k % 2 ? .1 : .01, k % 4 > 1 ? .04 : -.02), strands('R', k % 2 ? .02 : .09, k % 3 ? -.04 : .02))
  }
  toss(0, 2.4)
  // Then winds a nest, her hands going round each other, and sets it by for drying.
  const WIND = TROUGH.clone().add(v(.04, 0, 0)), SPARE = v(-1.4, TROUGH.y + .02, -3.27)
  const wind = (side: Side) => g(() => {
    const a = now * 6 + (side === 'L' ? 0 : Math.PI)
    return WIND.clone().add(v(.075 * Math.sin(a), .17 + .04 * Math.cos(a), .09 * Math.cos(a)))
  }, [side === 'L' ? .3 : -.3, -.5, -1], [side === 'L' ? 1 : -1, -.6, 0], .5)
  const UPTO = WIND.clone().add(v(.1, 0, 0))
  const holdNest = (side: Side, y: number, spot = SPARE) => g(fixed(spot, 0, y, side === 'L' ? .065 : -.065), [side === 'L' ? .2 : -.2, -.45, -1], [side === 'L' ? 1 : -1, -.3, 0], .5)
  at('helper', 2.8, wind('L'), wind('R'))
  at('helper', 5.2, wind('L'), wind('R'))
  // Holds it up to judge it before she puts it down.
  at('helper', 5.6, holdNest('L', .23, UPTO), holdNest('R', .23, UPTO))
  at('helper', 6.1, holdNest('L', .23, UPTO), holdNest('R', .23, UPTO))
  at('helper', 6.8, holdNest('L', .04), holdNest('R', .04))
  at('helper', 7.4, strands('L', .02, -.06), strands('R', .02, .06))
  // A great stretch after all that winding: elbows out, then both arms right up over the stacked cartons.
  const overhead = (s: number, out: number, y: number) => g(own('helper', s * out, y, -.06), [s * .2, 1, 0], [s * .3, 0, -1], .2)
  const gathered = (s: number) => g(own('helper', s * .26, 1.0, -.14), [-s * .6, .7, -.3], [-s, 0, -.4], .5)
  at('helper', 8.7, gathered(-1), gathered(1))
  at('helper', 9.5, overhead(-1, .2, 1.56), overhead(1, .2, 1.56))
  at('helper', 10.3, overhead(-1, .34, 1.5), overhead(1, .34, 1.5))
  // A good long hank pulled up high and shaken out, twice.
  const hoist = (from: number) => {
    at('helper', from, strands('L', .02), strands('R', .02))
    for (const [s, y] of [[.5, .27], [.75, .2], [1.0, .29], [1.25, .21], [1.55, .28]]) at('helper', from + s, strands('L', y), strands('R', y + (s % .5 ? -.04 : .02)))
  }
  toss(11.2, 11.8)
  hoist(12)
  const atBench = (side: Side, y: number) => under_(side, fixed(TRAY_HOME, 0, y, side === 'L' ? .148 : -.148))
  at('helper', 14.6, atBench('L', .08), atBench('R', .08))
  at('helper', 15.2, atBench('L', .024), atBench('R', .024))
  at('helper', 16.4, carry('L'), carry('R'))
  at('helper', 19.8, carry('L'), carry('R'))
  // Holds it out to him at the height of the table, steady while he takes and loads it.
  const hold = (side: Side) => under_(side, fixed(met(side === 'L' ? .148 : -.148, .012)))
  at('helper', 21.4, hold('L'), hold('R'))
  at('helper', 26.8, hold('L'), hold('R'))
  // The tray rides up as the nests come off it and sinks under the parcels: how far above where she holds it.
  const load = (t: number) => .035 * ease((t - 22.95) / .2) * ease((23.7 - t) / .5) - .06 * ease((t - 26.15) / .15) * ease((26.95 - t) / .55)
  at('helper', 27.8, carry('L'), carry('R'))
  at('helper', 31.2, carry('L'), carry('R'))
  at('helper', 32.6, atBench('L', .06), atBench('R', .06))
  at('helper', 33.0, atBench('L', .024), atBench('R', .024))
  // The parcels go down under the bench, to be carried out later.
  const under = (side: Side, y: number) => beside(side, fixed(TRAY_HOME, 0, y, side === 'L' ? .11 : -.11), .5)
  at('helper', 33.6, under('L', .06), under('R', .06))
  at('helper', 34.7, beside('L', fixed(LOW, .06, .05, .08), .5), beside('R', fixed(LOW, .06, .05, -.08), .5))
  // She comes up from under the bench with her palms turned in, not rolled over.
  const risen = (side: Side) => beside(side, own('helper', side === 'L' ? -.17 : .17, .66, -.2), .3)
  at('helper', 35.15, risen('L'), risen('R'))
  at('helper', 35.6, null, null)
  // Out where the lane can see her, she wipes her hands down her front and folds them while she watches the child.
  const apron = (s: number, y: number) => g(own('helper', s * .065, y, -.17), [-s * .2, -1, -.1], [0, 0, 1], .1)
  const folded = (s: number) => g(own('helper', s * -.022, .63 + .012 * s, -.19 - .012 * s), [-s, -.45, -.2], [-s * .2, 0, 1], .45)
  at('helper', 36.6, null, null)
  for (const [t, y] of [[37.3, .72], [37.7, .57], [38.1, .7], [38.5, .55]]) at('helper', t, apron(-1, y), apron(1, y - .03))
  at('helper', 39.3, folded(-1), folded(1))
  at('helper', 44.4, folded(-1), folded(1))
  at('helper', 45.2, null, null)
  at('helper', 45.7, null, null)
  const laying = (side: Side, y: number, spot: T.Vector3) => over(side, fixed(spot, 0, y, 0), y < .08 ? .25 : .6)
  const onTray = [v(TRAY_HOME.x, TRAY_HOME.y, TRAY_HOME.z + .09), v(TRAY_HOME.x, TRAY_HOME.y, TRAY_HOME.z - .09)]
  at('helper', 46.2, laying('L', .07, v(-1.4, .745, -3.18)), laying('R', .07, v(-1.4, .745, -3.34)))
  at('helper', 46.8, laying('L', .14, onTray[0]), laying('R', .14, onTray[1]))
  at('helper', 47.2, laying('L', .05, onTray[0]), laying('R', .05, onTray[1]))
  at('helper', 47.6, laying('L', .1, onTray[0]), laying('R', .1, onTray[1]))
  at('helper', LOOP, strands('L', .01, -.02), strands('R', .09, .02))

  // The child. Its wrists stay straight, so only where a hand goes is given; it aims on past a thing to lay the palm
  // on it.
  const kid = (x: number, y: number, z: number) => own('child', x, y, z)
  const shoulderOf = (side: Side) => crew.worldToLocal(child.bones[`arm${side}`].getWorldPosition(v()))
  const touch = (side: Side, at: () => T.Vector3, grip = .15, on = .045): Grasp => g(() => {
    const to = at()
    return to.addScaledVector(to.clone().sub(shoulderOf(side)).normalize(), on)
  }, [0, -.4, -1], [0, -1, 0], grip)
  const each = (t: number, f: (side: Side, s: number) => Grasp) => at('child', t, f('L', -1), f('R', 1))
  // Fingers hooked over the table's left rim; lift raises one hand, to tap.
  const rim = (side: Side, lift = 0) => touch(side, fixed(v(.362, .928 + lift, side === 'L' ? -1.09 : -.98)), .5)
  const onRim = (t: number) => each(t, side => rim(side))
  onRim(0)
  onRim(1.3)
  at('child', taps[0], rim('L'), rim('R', .045))
  onRim(1.8)
  at('child', taps[1], rim('L'), rim('R', .045))
  onRim(2.35)
  onRim(3.4)
  // Down on its heels, one hand on a knee, prodding the ball with the other.
  const knee = g(kid(-.1, .25, -.17), [.3, -.7, -.6], [.3, -1, .2], .3)
  // The arm solver reaches 7 cm beyond the wrist, then backs off 6 cm.
  // Aim with the extended index instead of carrying the palm to the ball.
  const tipLength = child.jointsIn('R', 'index', SHAPES.poke)[3].length()
  const prod = (up: number) => touch('R', () => ballAt(now).add(v(0, .075 + up, -.01)), .55, .13 - tipLength)
  at('child', 4.0, null, null)
  at('child', 5.1, knee, prod(.1))
  for (const t of pokes) { at('child', t - .25, knee, prod(.09)); at('child', t, knee, prod(0)); at('child', t + .22, knee, prod(.07)) }
  at('child', 7.9, knee, prod(.08))
  at('child', 8.6, null, null)
  at('child', 9.7, null, null)
  onRim(10.7)
  onRim(12.6)
  // Arms loose, rocking from foot to foot.
  const front = (s: number) => g(kid(s * .02, .5 + .008 * s, -.15), [-s * .7, -.5, -.3], [-s, 0, 0], .6)
  const hands = (t: number, f: (s: number) => Grasp) => at('child', t, f(-1), f(1))
  at('child', 13.2, null, null)
  at('child', 14.3, null, null)
  at('child', 16.1, null, null)
  // Rubs its nose with the back of a hand.
  at('child', 16.5, null, null)
  for (const [t, x] of [[17.0, .02], [17.25, -.015], [17.5, .025], [17.75, -.01]]) at('child', t, null, g(kid(x, .84, -.17), [-1, .3, 0], [0, 0, 1], .5))
  onRim(18.6)
  onRim(19.2)
  at('child', 20.0, null, null)
  hands(21.3, front)
  hands(23.2, front)
  // Scratches behind its ear while it watches the nests come off the tray.
  for (const [t, y] of [[23.8, .88], [24.05, .93], [24.3, .88], [24.55, .93], [24.8, .89]]) at('child', t, null, g(kid(.13, y, -.02), [-.3, 1, 0], [-1, 0, 0], .6))
  hands(25.6, front)
  hands(26.6, front)
  // Looking out, it holds the hem of its jacket in one hand.
  const hem = g(kid(-.11, .46, -.1), [.3, -1, -.3], [1, 0, 0], .85)
  at('child', 27.6, hem, null)
  at('child', 29.9, hem, null)
  at('child', 30.6, null, null)
  // Takes hold of the maker's sleeve and tugs it three times.
  const sleeve = () => {
    const wrist = maker.bones.handR.getWorldPosition(v()).lerp(maker.bones.elbowR.getWorldPosition(v()), .16)
    return crew.worldToLocal(wrist).add(v(0, -.008 - .012 * tugs(now), .002 + .008 * tugs(now)))
  }
  const pull = touch('R', sleeve, .95, .04)
  at('child', 31.15, null, pull)
  at('child', 32.55, null, pull)
  const together = (s: number) => g(kid(s * .026, .55, -.17), [-s * .7, -.3, -.7], [-s, 0, 0], .5)
  hands(33.5, together)
  hands(34.0, together)
  // Both hands up, cupped, for what he has.
  const cup = (s: number) => g(kid(s * .034, .68, -.25), [-s * .2, 0, -1], [0, 1, 0], .3)
  hands(34.8, cup)
  hands(36.2, cup)
  // It kneads: squeezing, one hand over the other and back.
  const knead = (k: number) => (s: number) => touch(s < 0 ? 'L' : 'R', kid(s * (k % 2 ? .006 : .018), .64 + (k % 4 === 1 ? .018 : k % 4 === 3 ? -.018 : 0) * s, -.21 + (k % 2 ? .012 : 0)), k % 2 ? .75 : .45)
  for (let k = 0; k < strokes; k++) hands(kneadStart + k * beat, knead(k))
  // Rolls it on the edge of the table, to and fro under its palms.
  const roll = (k: number) => (side: Side, s: number) => touch(side, fixed(ROLL, -.008, (s > 0 ? .012 : .028) + (k % 2 ? -.008 : .004), s * (s > 0 ? .012 : .03) + (k % 2 ? .022 : -.022)), .15)
  for (let k = 0; k < 6; k++) each(rollStart + k * rollBeat, roll(k))
  each(46.05, (side, s) => touch(side, fixed(ROLL, -.01, .015, s * .03), .7))
  hands(46.45, knead(1))
  // Into its jacket pocket to keep.
  at('child', 46.95, null, g(kid(.13, .46, -.07), [0, -1, 0], [-1, 0, 0], .8))
  at('child', 47.2, null, g(kid(.13, .42, -.06), [0, -1, 0], [-1, 0, 0], .8))
  onRim(LOOP)
  for (const name of ['maker', 'helper', 'child'] as const) for (const side of ['L', 'R'] as const) tracks[name][side].sort((a, b) => a[0] - b[0])

  // ---- the fingers ----
  // What each hand's fingers do, keyed to the moments its things are taken and let go: they open on the way, close
  // over about a quarter of a second as the palm arrives, and open again before the hand leaves.
  const fingers: Record<Name, Record<Side, FingerKey[]>> = { maker: { L: [], R: [] }, helper: { L: [], R: [] }, child: { L: [], R: [] } }
  const hands_ = (name: Name, ...keys: FingerKey[]) => { fingers[name].L.push(...keys); fingers[name].R.push(...keys) }
  const one = (name: Name, side: Side, ...keys: FingerKey[]) => fingers[name][side].push(...keys)
  // The maker: paper, a nest, the folds, the twine and the parcel, twice over.
  hands_('maker', [0, 'press'])
  for (const from of [0, 12]) {
    const tie_ = from ? 16.3 : 4.4
    hands_('maker', [from + .45, 'take'], [from + .95, 'nest', .25], [from + 2.3, 'take'], [from + 2.55, 'press'])
    one('maker', 'L', [tie_, 'press'], [tie_ + 2.4, 'pinch'], [tie_ + 3.25, 'flat'])
    one('maker', 'R', [tie_, 'pinch'], [tie_ + 3.25, 'flat'])
    hands_('maker', [tie_ + 3.6, 'take'], [tie_ + 3.85, 'parcel', .25], [tie_ + 4.9, 'take'], [tie_ + 5.25, 'loose', .5])
  }
  // Nests off her tray, the parcels onto it.
  hands_('maker', [22.3, 'take'], [22.75, 'nest', .25], [24.45, 'take'], [24.8, 'parcel', .5],
    [26.3, 'take'], [27, 'loose', .5], [28.5, 'press'])
  one('maker', 'L', [30.8, 'loose', .5], [34.2, 'flat'], [39.4, 'loose'], [42.4, 'flat'], [46, 'press'])
  // The scrap, pinched off and held out until the child has it; the ruffle; the cigarette; then as the other hand.
  one('maker', 'R', [30.8, 'loose', .5], [32.6, 'take'], [32.8, 'pinch', .2], [36.05, 'take'], [36.6, 'loose'],
    [37, 'take', .25], [37.4, 'loose', .2], [37.8, 'take', .2], [38.2, 'loose', .2], [38.7, 'take'], [39.3, 'loose'],
    [39.9, 'smoke', .4], [41.35, 'loose', .5], [42.4, 'flat'], [46, 'press'])
  // The helper: strands, the wound nest, her stretch, the tray, the parcels, her apron and the fresh nests.
  hands_('helper', [0, 'hook'], [5.3, 'nest'], [6.75, 'take'], [7.15, 'hook'], [8.2, 'loose', .4], [9, 'wide', .5],
    [10.7, 'loose', .5], [11.15, 'hook'], [14.3, 'take'], [14.9, 'under'], [33.05, 'parcel', .3], [34.75, 'take'], [35.2, 'loose', .4],
    [36.9, 'flat', .4], [38.7, 'clasp', .5], [44.5, 'loose', .5], [45.8, 'take'], [46.05, 'nest', .2], [47.25, 'take'], [47.5, 'hook'])
  // The child: hooked on the table, at the ball, fidgeting, at the maker's sleeve and with the dough.
  hands_('child', [0, 'hook'], [3.6, 'loose', .5])
  one('child', 'L', [4.6, 'flat'], [8.2, 'loose'])
  one('child', 'R', [4.7, 'poke', .4], [8.1, 'loose'])
  hands_('child', [10.3, 'hook', .4], [12.9, 'loose', .4], [18.2, 'hook', .4], [19.6, 'loose', .5], [21, 'clasp', .4])
  one('child', 'L', [23.6, 'loose'], [25.3, 'clasp'], [27.3, 'take', .25], [27.55, 'cloth', .2], [30, 'loose', .4])
  one('child', 'R', [23.6, 'hook', .2], [24.05, 'loose', .2], [24.3, 'hook', .2], [24.55, 'loose', .2], [24.8, 'hook', .2],
    [25.3, 'clasp'], [27.3, 'loose'], [30.8, 'take', .2], [31, 'cloth', .15], [32.55, 'take', .2])
  hands_('child', [33, 'clasp'], [34.4, 'offer', .4], [36, 'hold', .25])
  hands_('child', [43.4, 'flat', .25], [45.9, 'hold', .2])
  one('child', 'L', [46.9, 'loose', .4], [47.4, 'hook', .5])
  one('child', 'R', [46.7, 'pinch', .2], [47.2, 'take', .2], [47.45, 'hook', .5])
  for (const name of ['maker', 'helper', 'child'] as const) for (const side of ['L', 'R'] as const) fingers[name][side].sort((a, b) => a[0] - b[0])
  const both_ = (who: Person | Toddler) => ({ L: shapesFor(who, 'L'), R: shapesFor(who, 'R') })
  const shapes = { maker: both_(maker), helper: both_(helper), child: { L: childShapes(child, 'L'), R: childShapes(child, 'R') } }
  // Where a thumb and first finger meet, in the crew's metres.
  const tipA = v(), tipB = v()
  const pinchOf = (who: Person | Toddler, side: Side) =>
    crew.worldToLocal(who.tip(side, 'thumb', tipA).add(who.tip(side, 'index', tipB)).multiplyScalar(.5).clone())

  const crewOf = { maker, helper, child }
  const posed = { maker: {}, helper: {}, child: {} } as Record<Name, Record<Side, HandShape>>
  // What is in which hand and when, and each thing's real size, in its own space.
  const soft = block(v(0, .012, 0), v(.05, .018, .05)), ballOf = (radius: number): Solid => p => p.length() - radius
  const boxed = block(v(0, .0425, 0), v(.074, .043, .084)), board = block(v(0, .009, 0), v(.186, .015, .106))
  type Hold = { who: Name, side: Side, from: number, to: number, thing: () => T.Object3D, solid: Solid, free: HandShape, fit?: HandShape }
  const holds: Hold[] = []
  const holding = (who: Name, sides: Side[], from: number, to: number, thing: () => T.Object3D, solid: Solid, free = SHAPES.nest as HandShape) => {
    for (const side of sides) holds.push({ who, side, from, to, thing, solid, free })
  }

  // The nest she winds, and the one already drying that it joins.
  const wound = make(props.nest()), dried = make(props.nest())
  dried.position.copy(SPARE)

  // The rubber ball the child squats to prod. It rolls a little from each prod and settles back.
  const ball = make(new T.Group().add(
    new T.Mesh(new T.SphereGeometry(.065, 16, 10), new T.MeshStandardMaterial({ color: '#2f7fb8', roughness: .55 })),
    new T.Mesh(new T.TorusGeometry(.061, .009, 6, 20), new T.MeshStandardMaterial({ color: '#e8e2c8', roughness: .6 }))))
  ball.name = 'ball'

  // ---- where each thing is ----
  type Where = [number, T.Vector3 | [Name, Side | 'both'] | null]
  const lift = (p: T.Vector3, y: number) => p.clone().setY(p.y + y)
  const slot = (x: number) => () => tray.localToWorld(v(x, .006, 0))
  const plans: [T.Object3D, (Where | [number, () => T.Vector3])[]][] = [
    [nests[0], [[0, STOCK[0]], [1.15, ['maker', 'both']], [2.45, PAPER], [4.4, null], [44, STOCK[0]]]],
    [nests[1], [[0, STOCK[1]], [13.15, ['maker', 'both']], [14.45, PAPER], [16.4, null], [44, STOCK[1]]]],
    [nests[2], [[0, slot(-.09)], [22.95, ['maker', 'L']], [24.45, STOCK[0]], [28, STOCK[0]]]],
    [nests[3], [[0, slot(.09)], [22.95, ['maker', 'R']], [24.45, STOCK[1]], [28, STOCK[1]]]],
    [parcels[0], [[0, null], [4.4, PAPER], [8.3, ['maker', 'both']], [9.3, PILE[0]], [25.25, ['maker', 'L']], [26.3, slot(-.09)], [33.4, ['helper', 'R']], [34.7, lift(LOW, 0).add(v(0, 0, -.09))], [40, null]]],
    [parcels[1], [[0, null], [16.4, PAPER], [20.2, ['maker', 'both']], [21.2, PILE[1]], [25.25, ['maker', 'R']], [26.3, slot(.09)], [33.4, ['helper', 'L']], [34.7, lift(LOW, 0).add(v(0, 0, .09))], [40, null]]],
  ]
  plans.push([treat, [[0, null], [32.9, ['maker', 'R']], [36, ['child', 'both']], [43.7, ROLL], [46.05, ['child', 'both']], [46.7, ['child', 'R']], [47.15, null]]])
  // Two fresh nests from beside the trough, which she lays back on the tray.
  for (const i of [2, 3]) plans[i][1].push([44, null], [44.5, v(-1.4, .745, i === 2 ? -3.34 : -3.18)], [46.2, ['helper', i === 2 ? 'R' : 'L']], [47.2, slot(i === 2 ? -.09 : .09)])
  for (const from of [0, 12]) holding('maker', ['L', 'R'], from + .95, from + 2.35, () => nests[from ? 1 : 0], soft)
  holding('maker', ['L'], 22.75, 24.5, () => nests[2], soft)
  holding('maker', ['R'], 22.75, 24.5, () => nests[3], soft)
  holding('maker', ['L', 'R'], 8.1, 9.4, () => parcels[0], boxed, SHAPES.parcel)
  holding('maker', ['L', 'R'], 20.0, 21.3, () => parcels[1], boxed, SHAPES.parcel)
  holding('maker', ['L'], 25.05, 26.35, () => parcels[0], boxed, SHAPES.parcel)
  holding('maker', ['R'], 25.05, 26.35, () => parcels[1], boxed, SHAPES.parcel)
  holding('helper', ['L', 'R'], 5.4, 6.7, () => wound, soft)
  holding('helper', ['L', 'R'], 14.8, 33.1, () => tray, board, SHAPES.under)
  holding('helper', ['R'], 33.25, 34.75, () => parcels[0], boxed, SHAPES.parcel)
  holding('helper', ['L'], 33.25, 34.75, () => parcels[1], boxed, SHAPES.parcel)
  holding('helper', ['R'], 46.0, 47.3, () => nests[2], soft)
  holding('helper', ['L'], 46.0, 47.3, () => nests[3], soft)
  holding('child', ['L', 'R'], 35.9, 36.8, () => treat, ballOf(.027), SHAPES.hold)

  // How far the paper's sides are folded over, and whether a sheet is out.
  const folds = (t: number, from: number) => [ease((t - from - 2.75) / .7), ease((t - from - 3.55) / .7)]

  const palmAt = (name: Name, side: Side) => people[name].palm(side)
  // The child's hand is half a grown one: its palm is nearer the wrist than holdOf has it.
  const childPalm = (side: Side) => crew.worldToLocal(child.bones[`hand${side}`].localToWorld(v(side === 'L' ? .012 : -.012, -.052, .004)))
  const childCup = () => childPalm('L').add(childPalm('R')).multiplyScalar(.5)

  const gaze = (name: Name, target: T.Vector3, weight: number, down = 0) => people[name].gaze(target, weight, down)
  const during = (t: number, from: number, to: number, soft = .6) => ease((t - from) / soft) * ease((to - t) / soft)
  const headOf = (name: Name) => v(people[name].root[0], name === 'child' ? 1.0 : name === 'helper' ? 1.15 : 1.5, people[name].root[1])

  // What the take does not give the child: its weight never settled on one foot for long, down on its heels, and up
  // against the table.
  const squat = (t: number) => during(t, 4.4, 8.5, .8)
  const sway = (t: number, clock: number) => .022 * Math.sin(clock * 1.15 + 1.3 * Math.sin(clock * .43)) * (1 - squat(t)) * (1 - during(t, 34.5, 36.4, .5))
  const atRim = (t: number) => Math.max(during(t, -1, 4, .5), during(t, 10.3, 13.3, .5), during(t, 18.2, 20, .5), during(t, 43.4, 49, .6))
  function fidget(t: number, clock: number) {
    const { bones } = child, shift = sway(t, clock)
    bones.torso.rotation.z -= 2.2 * shift
    bones.head.rotation.z += 1.5 * shift
    bones.torso.rotation.x -= .1 * atRim(t) + .72 * squat(t)
    // It works its whole body into the kneading.
    const work = during(t, 36.8, 42.8, .5)
    bones.torso.rotation.z += .045 * work * Math.sin((t - kneadStart) * Math.PI / (2 * beat))
    bones.torso.rotation.x -= .05 * during(t, 43.6, 45.9, .4) * (1 + rollStroke(t))
  }

  let now = 0
  const faces = [maker, helper].map(person => faceOf(person.model))
  // greet: 0 to 1, how far they have looked up at someone passing, at their point in the workshop's metres;
  // since: how long that someone has been there.
  function seek(time: number, clock = time, greet = 0, passer?: T.Vector3, since = 0) {
    const t = now = ((time % LOOP) + LOOP) % LOOP
    // While he wraps and ties, his weight goes from foot to foot with what his hands are doing.
    const wrapping = during(t, .3, 8.6, .6) + during(t, 12.3, 20.4, .6), rock = Math.sin((t % 12) * 2.2)
    // And he sets himself back as he pulls the twine tight.
    const tug = during(t, 7.2, 8.0, .3) + during(t, 19.1, 19.9, .3)
    people.maker.stand(t, clock, .025 * wrapping * Math.abs(rock) + .03 * tug, .05 * wrapping * rock)
    people.helper.stand(t, clock, -.4 * Math.min(0, load(t)))
    people.child.stand(t, clock, (.23 + .012 * Math.sin(t * 5.2)) * squat(t), sway(t, clock))
    maker.bones.torso.rotation.y += .12 * wrapping * rock
    maker.bones.torso.rotation.z -= .08 * wrapping * rock
    maker.bones.torso.rotation.x += .22 * tug
    const shake = during(t, 1.2, 2.2, .35) + during(t, 13.2, 14.2, .35)
    maker.bones.torso.rotation.x += .24 * shake
    maker.bones.head.rotation.x += .12 * shake
    maker.bones.head.rotation.z += .08 * wrapping * rock
    fidget(t, clock)
    crew.updateMatrixWorld(true)
    // His elbow goes out while he offers the noodles down to the child.
    // As she turns to go he lifts a hand in thanks.
    const thanks = during(t, 26.8, 28.6, .65), bob = Math.sin((t - 26.8) * 10)
    const lifted = g(own('maker', .34 + .06 * bob, 1.45, -.24), [.1 + .4 * bob, 1, -.2], [0, 0, -1], .15)
    // Someone at the front: the grown ones come up out of their work and turn their chests to them, the child twists
    // round, and each waves a hand that has nothing in it.
    // The maker does not turn or wave while he has a parcel in his hands.
    // Nor with a nest in them.
    const full = during(t, 8.2, 9.5, .3) + during(t, 20.1, 21.4, .3) + during(t, 25.1, 26.5, .3)
      + during(t, 1.1, 2.6, .3) + during(t, 13.1, 14.6, .3) + during(t, 22.9, 24.5, .3)
    const freed = Math.max(0, 1 - full)
    const turned = { maker: 0, helper: 0, child: 0 }, glance = { maker: 0, helper: 0, child: 0 }
    if (greet > 0 && passer) for (const [name, who, most] of [['maker', maker, .85], ['helper', helper, .7], ['child', child, 1.3]] as const) {
      const r = people[name].root, off = Math.atan2(r[0] - passer.x, r[1] - passer.z) - r[2]
      const turn = T.MathUtils.clamp(Math.atan2(Math.sin(off), Math.cos(off)), -most, most)
      const by = name === 'maker' ? greet * freed : greet
      who.bones.torso.rotation.x = T.MathUtils.lerp(who.bones.torso.rotation.x, .02, by)
      who.bones.torso.rotation.y += (turn - who.bones.torso.rotation.y) * by
      turned[name] = turn * by
      // How much further the head has to come round than the chest.
      glance[name] = T.MathUtils.clamp(Math.atan2(Math.sin(off - turn), Math.cos(off - turn)), -1.1, 1.1)
    }
    crew.updateMatrixWorld(true)
    const hello = greet * ease((2.8 - since) / .4), swing = Math.sin(clock * 8)
    // The hand goes round with the chest, or it would wave behind them.
    const round = (name: Name, x: number, y: number, z: number) => () => {
      const r = people[name].root
      return v(x, y, z).applyAxisAngle(UP, r[2] + turned[name]).add(v(r[0], 0, r[1]))
    }
    // With the hand on the side they have turned to.
    const near = (name: 'maker' | 'helper') => turned[name] > 0 ? 'L' : 'R'
    const waving = (name: 'maker' | 'helper', y: number) => {
      const s = near(name) === 'L' ? -1 : 1
      return g(round(name, s * (.6 + .12 * swing), name === 'maker' ? y + .1 : y, -.14), [s * .45 * swing, 1, -.15], [0, 0, -1], .1)
    }
    const waved = hello * freed
    people.maker.arms(t, tracks.maker, .45 * during(t, 34, 37.6), thanks > waved ? { side: 'R', grasp: lifted, weight: thanks }
      // The other hand lets go of the work, or the arm would be drawn through him as he turns.
      : [{ side: near('maker'), grasp: waving('maker', 1.42), weight: waved }, { side: near('maker') === 'L' ? 'R' : 'L', grasp: null, weight: waved }])
    // Her knees give with it, and her chin follows.
    const weight = load(t)
    helper.bones.torso.rotation.x += 1.2 * weight + .24 * during(t, 8.9, 10.9, .6)
    // A small bow with the parcels handed over, before she turns away.
    helper.bones.torso.rotation.x -= .26 * during(t, 26.8, 27.9, .45)
    // Waiting with the empty tray, she shifts from one foot to the other and breathes out.
    const waits = ease((t - 23.6) / .6) * ease((25.8 - t) / .6)
    helper.bones.hips.position.x += .01 * Math.sin((t - 23.6) * 2.6) * waits
    helper.bones.torso.rotation.z -= .04 * Math.sin((t - 23.6) * 2.6) * waits
    crew.updateMatrixWorld(true)
    // Her hands are on the tray from the bench to the trough and back.
    people.helper.arms(t, tracks.helper, 0, { side: near('helper'), grasp: waving('helper', 1.2), weight: hello * (1 - during(t, 15, 33.2, .4)) })
    // Its palm stays close beside its face, which comes round further than its chest, so the short arm bends at the
    // elbow: held out straight it reads as pointing.
    const beside = new T.Vector3(.2 + .05 * Math.sin(clock * 9), 0, -.02).applyAxisAngle(UP, glance.child)
    const childs = g(round('child', beside.x, .87, beside.z), [.55 * Math.sin(clock * 9), 1, -.2], [-Math.sin(glance.child), 0, -Math.cos(glance.child)], .1)
    // Keep the wave out of the prods, the sleeve tugs and the dough work.
    const wave = hello * (1 - during(t, 4.6, 8.3, .4) - during(t, 30.6, 33, .4) - during(t, 34.4, 47.55, .4))
    people.child.arms(t, tracks.child, 0, { side: 'R', grasp: childs, weight: wave }, true)
    // Fingers, after the arms: each hand's own track, spread open where it waves.
    for (const [name, who] of [['maker', maker], ['helper', helper], ['child', child]] as const) for (const side of ['L', 'R'] as const) {
      let pose = shapeAt(shapes[name][side], fingers[name][side], t, clock, side)
      if (name === 'maker') {
        if (side === 'R') pose = mixed(pose, SHAPES.wide, thanks)
        if (waved >= thanks) pose = mixed(pose, side === near('maker') ? SHAPES.wide : SHAPES.loose, waved)
      } else if (name === 'helper') { if (side === near('helper')) pose = mixed(pose, SHAPES.wide, hello * (1 - during(t, 15, 33.2, .4))) }
      else {
        pose = contactPose(side, t, pose, shapes.child[side], side === 'R' && t > 31 && t < 33 ? tugs(t) : 0)
        if (side === 'R') pose = mixed(pose, SHAPES.wide, wave)
      }
      who.shape(side, pose)
      posed[name][side] = pose
    }
    // A hand that holds a thing closes on it: its fingers go from their track to the shape that fits, over a quarter
    // of a second, and let go the same way.
    for (const hold of holds) {
      const weight = ease((t - hold.from) / .25) * ease((hold.to - t) / .25)
      if (weight > 0 && hold.fit) crewOf[hold.who].shape(hold.side, mixed(posed[hold.who][hold.side], hold.fit, weight))
    }
    crew.updateMatrixWorld(true)
    // Who looks at what.
    const paper = PAPER.clone(), her = headOf('helper'), him = headOf('maker'), small = headOf('child')
    const working = 1 - Math.max(during(t, 9.8, 12), during(t, 20.6, 27), during(t, 31.4, 39.8), during(t, 42, 45.6))
    // Thanking her, his shoulders come round with his eyes, and he nods.
    people.maker.who.bones.torso.rotation.y += .4 * during(t, 26.8, 28.6, .65) * Math.sign(Math.sin(Math.atan2(people.maker.root[0] - her.x, people.maker.root[1] - her.z) - people.maker.root[2]))
    gaze('maker', paper, .7 * working, -.06)
    gaze('maker', her, during(t, 20.4, 22.4) + during(t, 26.2, 28.7))
    people.maker.who.bones.head.rotation.x -= .22 * during(t, 27.6, 28.1, .25)
    gaze('maker', MEET, during(t, 22.2, 23.4) + during(t, 25.7, 26.8, .4))
    gaze('maker', STOCK[0], .7 * during(t, 23.6, 24.8, .4))
    gaze('maker', small.clone().setY(.9), during(t, 31.5, 39.6))
    // Setting the nests down, he glances over at the child and smiles.
    const pleased = during(t, 24, 25.3, .5)
    gaze('maker', small.clone().setY(.95), .75 * pleased)
    if (pleased > 0) faces[0]({ smile: .7 * pleased, brows: .4 * pleased, gasp: 0 })
    gaze('maker', small, .7 * during(t, 9.6, 12))
    // Straightening from the child, he finds the helper watching and nods.
    gaze('maker', her, during(t, 39.2, 40.6, .4))
    // Easing his back, then watching the child at its dough while he wipes his hands.
    gaze('maker', small.clone().setY(.9), during(t, 43.8, 45.9, .5))
    people.maker.who.bones.head.rotation.x -= .24 * during(t, 39.7, 40.2, .25)
    // He looks round at the child now and then as he works.
    gaze('maker', small.clone().setY(.95), .55 * during(t, 2.2, 3.4, .5) + .6 * during(t, 14.6, 15.8, .5))
    // She arches into her stretch, chin up.
    const stretch = during(t, 8.9, 10.9, .6)
    people.helper.who.bones.head.rotation.x += .3 * stretch
    people.helper.who.bones.head.rotation.z += .14 * stretch * Math.sin((t - 8.9) * 3)
    // Head back to blow the smoke up.
    people.maker.who.bones.head.rotation.x += .36 * during(t, 41.0, 42.7, .5)
    people.maker.who.bones.neck.rotation.x += .16 * during(t, 41.0, 42.7, .5)
    people.maker.who.bones.torso.rotation.y += -.45 * during(t, 13.4, 15.6, .6) - .28 * during(t, 17, 18.6, .5)
    people.maker.who.bones.head.rotation.x -= .22 * (during(t, 14.4, 14.9, .25) + during(t, 17.7, 18.2, .25))
    // He rolls his head under the wrist, against the way it goes.
    people.maker.who.bones.head.rotation.y += (-.3 + .6 * ease((t - 10.6) / .7)) * during(t, 10.3, 11.6, .3)
    // Arching back with his hands behind him.
    maker.bones.torso.rotation.x += .16 * during(t, 42.4, 44, .6)
    // Grinning down as he gives the dough and ruffles the child's hair.
    const fond = during(t, 34.6, 39.4, .5)
    if (fond > 0) faces[0]({ smile: fond, brows: .7 * fond, gasp: 0 })
    // Smiles out from behind the cartons.
    const beam = during(t, 36.6, 43.8, .7)
    if (beam > 0) faces[1]({ smile: .7 * beam, brows: .3 * beam, gasp: 0 })
    crew.updateMatrixWorld(true)
    const trough = TROUGH.clone()
    gaze('helper', trough, during(t, -1, 8.4) + during(t, 11, 14.8) + during(t, 44.8, 49))
    gaze('helper', small, during(t, 8.6, 11) + during(t, 36.2, 45))
    gaze('helper', WIND.clone().setY(1.05), during(t, 5.4, 6.4, .3))
    helper.bones.head.rotation.z += .2 * during(t, 5.6, 6.3, .25)
    gaze('helper', small, during(t, 17.4, 19.6, .4))
    gaze('helper', him, during(t, 20.2, 22.4) + during(t, 26.4, 28.2))
    gaze('helper', MEET, during(t, 22.4, 23.9) + during(t, 25.4, 26.4, .4))
    // While he is at the bench she smiles down at the child.
    gaze('helper', small, during(t, 23.7, 25.5, .4))
    const lane = v(-.6, .95, .6), dough = childCup().add(v(0, .01, 0))
    gaze('child', PAPER, during(t, -1, 2) + during(t, 10.4, 13.2) + during(t, 17.9, 19.8) + during(t, 46.8, 49))
    gaze('child', him.clone().setY(1.2), during(t, 2, 3.8) + during(t, 9, 10, .4))
    gaze('child', BALL, during(t, 4.2, 8.3))
    gaze('child', lane, during(t, 13.6, 15.2, .5))
    gaze('child', MEET, during(t, 22.4, 26, .5))
    gaze('child', her, during(t, 19.7, 22.6, .5))
    // Someone goes past in the lane; its eyes follow before the rest of it does, and after them.
    gaze('child', v(-1.7 + 2.9 * ease((t - 27) / 2.9), 1.15, .9), during(t, 26.4, 30.3, .5))
    gaze('child', him, during(t, 30.4, 31, .3) + during(t, 31.5, 36, .4))
    gaze('child', dough, during(t, 36, 43.6, .5))
    gaze('child', him, during(t, 37.3, 38.6, .4))
    gaze('child', lane, during(t, 41.3, 42.6, .4))
    gaze('child', ROLL, during(t, 43.5, 46.6, .5))
    // Head tipped under his hand.
    child.bones.head.rotation.z += .14 * during(t, 37.3, 38.8, .35)
    // She nods as she offers the tray, and again as she takes the parcels away.
    helper.bones.head.rotation.x -= .24 * (during(t, 21.6, 22.1, .25) + during(t, 26.9, 27.4, .25))
    if (passer) {
      gaze('maker', passer, greet * .85)
      gaze('helper', passer, greet * .7)
      gaze('child', passer, greet)
    }
    crew.updateMatrixWorld(true)

    // Things: in a hand, on the tray, or where they were left.
    const t2 = t
    const trayHeld = t >= 15.2 && t < 33
    if (trayHeld) {
      const l = crew.worldToLocal(palmAt('helper', 'L')), r = crew.worldToLocal(palmAt('helper', 'R'))
      tray.position.copy(l).add(r).multiplyScalar(.5)
      // The wrists bend only so far, so the palms slope up to it: it sits down among the fingers.
      tray.position.y -= .007
      tray.rotation.set(0, Math.atan2(-(l.z - r.z), l.x - r.x), 0)
    } else {
      tray.position.copy(TRAY_HOME)
      tray.rotation.set(0, -Math.PI / 2, 0)
    }
    tray.updateMatrixWorld(true)
    for (const [thing, plan] of plans) {
      let where: Where[1] | (() => T.Vector3) = plan[0][1]
      for (const [from, to] of plan) if (t2 >= from) where = to
      thing.visible = !!where
      if (!where) continue
      if (thing === treat) {
        if (where instanceof T.Vector3) thing.position.copy(where).add(v(0, 0, .02 * rollStroke(t) * during(t, rollStart, 45.9, .3)))
        else if (Array.isArray(where)) {
          if (where[0] === 'child') thing.position.copy(where[1] === 'both' ? childCup() : childPalm('R'))
          else thing.position.copy(pinchOf(maker, 'R'))
        }
        // The dough bulges between the palms at the same instant the fingers close.
        const squeeze = pressure(t)
        const flat = during(t, 43.8, 45.9, .3)
        thing.scale.set(1 - .09 * squeeze - .12 * flat, 1 - .07 * squeeze - .18 * flat, 1 + .18 * squeeze + .45 * flat)
        thing.rotation.set(2.2 * flat * rollStroke(t), yawOf('child'), 0)
        continue
      }
      // Where it is put down next, to ease it there off the hand instead of jumping.
      const next = plan.find(([from]) => from > t2)
      if (typeof where === 'function') {
        thing.position.copy(crew.worldToLocal(where()))
        thing.rotation.y = tray.rotation.y + Math.PI / 2
      } else if (Array.isArray(where)) {
        const [who, side] = where
        if (side === 'both') {
          thing.position.copy(crew.worldToLocal(palmAt(who, 'L'))).add(crew.worldToLocal(palmAt(who, 'R'))).multiplyScalar(.5)
        } else {
          thing.position.copy(crew.worldToLocal(palmAt(who, side)))
          // A thing in one hand hangs beside the palm, towards the middle.
          thing.position.add(v((side === 'L' ? .05 : -.05) * (nests.includes(thing) ? 0 : 1), 0, 0).applyAxisAngle(UP, yawOf(who)))
        }
        thing.position.y -= .045
        // A nest off the tray keeps the way it lay.
        thing.rotation.y = thing === nests[2] || thing === nests[3] ? 0 : yawOf(who)
        // And off where it lay, it comes up into the hand.
        const i = plan.reduce((at, [from], k) => t2 >= from ? k : at, 0), last = i > 0 ? plan[i - 1][1] : null
        if (last && !Array.isArray(last) && thing !== treat)
          thing.position.lerp(typeof last === 'function' ? crew.worldToLocal(last()) : last, 1 - ease((t2 - plan[i][0]) / .25))
        // Parcels too: the last quarter second takes each to where it will rest.
        if (next && next[1] && !Array.isArray(next[1]) && (parcels as T.Object3D[]).includes(thing))
          thing.position.lerp(typeof next[1] === 'function' ? crew.worldToLocal(next[1]()) : next[1], ease((t - next[0] + .3) / .3))
        // His palms stop short of the paper: the nest slides off his fingers onto it instead of jumping there.
        const down = thing === nests[0] ? 2.15 : thing === nests[1] ? 14.15 : 0
        if (down && side === 'both') thing.position.lerp(PAPER, ease((t - down + .08) / .35))
      } else {
        thing.position.copy(where)
        thing.rotation.y = people.maker.pose(0)[2]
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
    stack.rotation.y = people.maker.pose(0)[2]
    if (fresh) {
      const drawn = ease((t - (t < 12 ? 8.6 : 20.6)) / .8)
      sheet.position.lerpVectors(stack.position, sheet.position.clone(), drawn)
      sheet.position.y = PAPER.y + .002 + .022 * (1 - drawn) + .02 * Math.sin(Math.PI * drawn)
    }
    sheet.rotation.y = people.maker.pose(0)[2]
    flaps.forEach(([hinge, lid], i) => {
      const f = fresh ? 0 : i ? second : first, way = i ? 1 : -1
      hinge.rotation.z = way * Math.PI / 2 * Math.min(1, f * 2)
      lid.rotation.z = way * Math.PI / 2 * Math.max(0, f * 2 - 1)
    })
    // The nest gives a little as the paper closes over it.
    nests[which ? 1 : 0].scale.set(1 - .08 * second, 1 - .3 * second, 1 - .08 * second)
    // Twine: paid out from his right hand, then one band round the parcel and the other.
    const tying = t - which - 4.4
    const knot = PAPER.clone().setY(PAPER.y + .088), grip = pinchOf(maker, 'R'), left = pinchOf(maker, 'L')
    twine[0].visible = tying > 0 && tying < 3.3
    twine[1].visible = tying > 2.5 && tying < 3.3
    if (twine[0].visible) run(twine[0], knot, grip)
    if (twine[1].visible) run(twine[1], knot, left)
    for (const [i, packet] of parcels.entries()) {
      const bands = packet.children[0].children, since = t - (i ? 16.4 : 4.4)
      bands[1].visible = since > 1.2
      bands[2].visible = since > 2.3
    }
    wound.visible = t > 2.6 && t < 6.9
    if (wound.visible) {
      const held = crew.worldToLocal(palmAt('helper', 'L')).add(crew.worldToLocal(palmAt('helper', 'R'))).multiplyScalar(.5)
      held.y -= .04
      // It fattens as she winds, and comes to rest on the one below.
      wound.position.copy(WIND).setY(TROUGH.y + .045).lerp(held, ease((t - 2.8) / .4)).lerp(held, ease((t - 5.2) / .6)).lerp(SPARE, ease((t - 6.6) / .25))
      wound.scale.setScalar(.35 + .65 * ease((t - 2.6) / 2.4))
      wound.rotation.y = 4 * Math.min(t, 5.2)
    }
    // Its face: pleased with what passes, and with what it is given.
    const joy = Math.min(1, .5 * during(t, 27.6, 29.8, .6) + during(t, 34.6, 39.4, .5) + .45 * during(t, 41.4, 46.8, .6))
    for (const face of childFaces) {
      const set = (name: string, amount: number) => { if (name in face.morphTargetDictionary!) face.morphTargetInfluences![face.morphTargetDictionary![name]] = amount }
      set('smile', joy); set('brows', .6 * joy)
      // Otherwise its mouth and frown are left to its idle round.
      if (joy > 0) { set('aa', 0); set('pp', 0); set('frown', 0); set('knit', 0); set('worry', 0) }
    }
    ball.position.copy(ballAt(t))
    ball.rotation.set(.3, .5 * ease((t - 5.5) / 2), .5 + rollOfBall(t) * .045 / .065)
    // Strands hang from their fingers while they work the trough: they draw out of the dough as the hands lift, sag in
    // loose waves and swing, the lower ones lagging behind.
    for (const [i, side] of (['L', 'R'] as const).entries()) {
      // Draped over her hooked fingers: the hank starts where they are, between the first and the third.
      const from = crew.worldToLocal(helper.tip(side, 'index', tipA).add(helper.tip(side, 'ring', tipB)).multiplyScalar(.5).clone()), working = t < 5.3 || t > 11.2 && t < 14.2 || t > 47.5
      const hank = strandsIn[i]
      hank.visible = working && from.y > TROUGH.y + .02
      if (!hank.visible) continue
      for (let k = 0; k < STRANDS; k++) {
        const a = k * 2.4, wide = .006 + .008 * (k % 3), top = v(from.x + Math.cos(a) * wide, from.y, from.z + Math.sin(a) * wide * 1.6)
        // The longest reach back into the trough; a few ends already hang clear of it.
        const long = Math.min(from.y - TROUGH.y + .01, .24 + .09 * ((k * .618) % 1))
        const point = (s: number) => {
          const lag = .032 * s * s * Math.sin(t * 9 - s * 3 - i), wave = .016 * Math.sin(s * 8 + a * 3) * Math.sin(Math.PI * Math.min(1, s * 1.3))
          return v(top.x + Math.cos(a) * .03 * s + wave + lag * .5, top.y - long * s, top.z + Math.sin(a) * .05 * s + wave * .7 + lag)
        }
        for (let n = 0, p = point(0); n < LINKS; n++) {
          const q = point((n + 1) / LINKS)
          run(link, p, q)
          link.updateMatrix()
          hank.setMatrixAt(k * LINKS + n, link.matrix)
          p = q
        }
      }
      hank.instanceMatrix.needsUpdate = true
    }
    // The smoke he blows out: each puff leaves his lips, drifts up and ahead, swells and thins away.
    const mouth = crew.worldToLocal(maker.bones.chin.localToWorld(v(0, -.05, -.12)))
    const ahead = v(0, 0, -1).applyAxisAngle(UP, yawOf('maker'))
    for (const [k, puff] of smoke.entries()) {
      const age = t - (41.25 + k * .16)
      puff.visible = age > 0 && age < 1.8
      if (!puff.visible) continue
      puff.position.copy(mouth).addScaledVector(ahead, .2 * Math.sqrt(age))
      puff.position.y += .13 * age
      puff.position.x += .025 * Math.sin(age * 5 + k * 2)
      puff.scale.setScalar(.8 + 2.6 * age)
      puff.material.opacity = .34 * Math.min(1, age * 6) * (1 - age / 1.8)
    }
  }

  // For looking at their hands (tools/motion/noodle-stage.ts).
  crew.userData.people = { maker, helper, child }
  crew.userData.things = { nests, parcels, tray, treat, wound, ball }
  // The scrap is held between thumb and first finger, so they close only until they are its width apart.
  let nip = 1
  while (nip > 0) {
    const pose = mixShapes(SHAPES.take, SHAPES.pinch, nip)
    if (maker.jointsIn('R', 'thumb', pose)[3].distanceTo(maker.jointsIn('R', 'index', pose)[3]) * .99 > .064) break
    nip -= .02
  }
  holds.push({ who: 'maker', side: 'R', from: 32.7, to: 36.2, thing: () => treat, solid: ballOf(.027), free: SHAPES.pinch, fit: mixShapes(SHAPES.take, SHAPES.pinch, nip) })
  // Fit each hold once, at its middle, on the thing as it then lies in the hand.
  for (const hold of holds) if (!hold.fit) {
    seek((hold.from + hold.to) / 2)
    crew.updateMatrixWorld(true)
    const who = crewOf[hold.who], hand = who.bones[`hand${hold.side}`], thing = hold.thing(), world = v()
    hold.fit = who.wrap(hold.side, p => hold.solid(thing.worldToLocal(world.copy(p).applyMatrix4(hand.matrixWorld))), { from: SHAPES.take, most: HAND_SHAPES.wrapThin, free: hold.free })
  }
  seek(0)
  let time = 0, greet = 0, waited = 0
  return {
    duration: LOOP, seek: (t: number) => { seek(t); return 'loop ' + now.toFixed(1) },
    // eye is the player, in the world: the helper waits while somebody stands where she is going.
    update(clock: number, dt: number, eye: T.Vector3) {
      const next = people.helper.pose((time + .7) % LOOP), here = people.helper.pose(time % LOOP)
      const walking = Math.hypot(next[0] - here[0], next[1] - here[1]) > .15
      const to = crew.worldToLocal(eye.clone())
      if (!(walking && Math.hypot(to.x - next[0], to.z - next[1]) < .45)) time += Math.min(.1, dt)
      // They look up as someone arrives, then go back to what they were doing.
      const near = Math.hypot(to.x - .1, to.z + .9) < 2.2
      waited = near ? waited + dt : 0
      greet = T.MathUtils.damp(greet, near && waited < 2.4 ? 1 : 0, 5, dt)
      maker.update(clock, dt)
      helper.update(clock, dt)
      child.update(clock)
      seek(time, clock, greet, to.clone(), waited)
      // His face is never quite at rest: a trace of a smile comes and goes, and now and then the brows lift.
      faces[0]({ smile: .08 * (.5 + .5 * Math.sin(clock * .7)), brows: .16 * Math.max(0, Math.sin(clock * 1.3)) ** 4, gasp: 0 })
      if (greet > .02) for (const face of faces) face({ smile: greet, brows: greet * during(waited, .2, 1.4, .3), gasp: 0 })
      const parting = during(time % LOOP, 26.8, 28.6, .5)
      if (parting > .02) faces[0]({ smile: parting, brows: .5 * parting, gasp: 0 })
    },
  }
}
export type NoodleDay = ReturnType<typeof noodleDay>
