// The noodle workshop's day, one 48 s loop: the maker wraps two parcels of noodles, the helper carries fresh nests
// over and takes the parcels back, and the child edges up to the table for a noodle. Bodies are NVIDIA MotionBricks
// takes (tools-project/motion/noodle-takes.py); hands, feet, eyes and the things they handle are solved here.
// Everything is in the workshop's own metres, in the crew group, so the whole loop moves with the shop.
import * as T from 'three'
import type { Person } from '../../../../components/characters/people'
import type { Side } from '../../../../components/characters/people/skeleton'
import { ease, faceOf, holdOf } from '../../../../components/characters/people/pose'
import { actor, over, beside, g, UP, v, type Grasp, type Track } from './actor'
import takes from './noodle-takes.json'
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

// In its dance after the noodles (41.6 to 44.1 s, on the same beat as its body) it picks its feet up in turn.
rows.child.forEach((row, i) => {
  const t = i / 30, on = Math.min(1, Math.max(0, Math.min(t - 41.6, 44.1 - t) / .3)), beat = Math.sin((t - 41.6) * Math.PI / .6)
  row[11] += .07 * on * Math.max(0, beat)
  row[15] += .07 * on * Math.max(0, -beat)
})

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
    at('maker', T_(3.9), ...both(PAPER, .05, .095, .5))
    at('maker', T_(4.4), ...both(PAPER, .15, .095, .5))
    at('maker', T_(4.9), ...both(pile, .05, .095, .5))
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
  at('maker', 31.0, waist('L'), waist('R'))
  at('maker', 31.7, waist('L'), over('R', fixed(STOCK[0], 0, .07, 0), .7))
  at('maker', 32.6, waist('L'), waist('R'))
  at('maker', 33.6, waist('L'), waist('R'))
  // Down to the child's height with it, held out until the small hand has it.
  const give = g(() => childPalm().add(v(0, .012, -.01)), [-.2, -.2, -1], [-.2, 1, 0], .65)
  // His other hand rests on his thigh while he is down there.
  const onThigh = g(own('maker', -.15, .64, -.17), [.1, -1, -.25], [.2, -.2, 1], .25)
  at('maker', 34.6, onThigh, give)
  at('maker', 35.85, onThigh, give)
  at('maker', 36.1, onThigh, g(() => childPalm().add(v(0, .045, -.05)), [-.2, -.2, -1], [-.2, 1, 0], .3))
  // He pats the top of the child's head twice as the first bite goes in.
  const pat = (up: number) => g(() => crew.worldToLocal(child.bones.head.getWorldPosition(v())).add(v(0, up, -.02)), [0, -.25, -1], [0, -1, .25], .15)
  for (const [t, up] of [[37.0, .2], [37.5, .11], [37.9, .17], [38.3, .11], [38.8, .19]]) at('maker', t, onThigh, pat(up))
  at('maker', 39.6, null, null)
  // A moment to himself: two fingers to the cigarette for a long pull on it, then his head goes back to blow out.
  const lips = () => crew.worldToLocal(maker.bones.chin.localToWorld(v(.01, -.125, -.065)))
  const drag = g(lips, [-.95, .2, -.1], [0, -.2, 1], .72)
  at('maker', 40.35, null, drag)
  at('maker', 40.95, null, drag)
  // Stretches his back with both hands at the small of it.
  at('maker', 42.0, null, null)
  // The child dances, and he claps along on its beat.
  const clap = (s: number, apart: number) => g(own('maker', s * (.04 + apart), 1.22 + apart * .2, -.36), [-s * .3, .4, -1], [-s, 0, 0], .1)
  for (let k = 0; k < 4; k++) {
    at('maker', 42.2 + k * .6, clap(-1, .17), clap(1, .17))
    at('maker', 42.5 + k * .6, clap(-1, 0), clap(1, 0))
  }
  // Holds still for the bow, then claps the finish.
  at('maker', 44.6, clap(-1, .12), clap(1, .12))
  at('maker', 45.6, clap(-1, .12), clap(1, .12))
  for (let k = 0; k < 4; k++) {
    at('maker', 45.85 + k * .34, clap(-1, 0), clap(1, 0))
    at('maker', 46.02 + k * .34, clap(-1, .17), clap(1, .17))
  }
  at('maker', 47.6, null, null)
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
  at('helper', 35.6, null, null)
  // The helper steps out to watch the child and waves, a hand up by the face, then lays two fresh nests on the tray.
  const wave = (x: number) => ({ ...g(own('helper', .3 + 1.6 * x, 1.36, -.14), [0, 1, -.1], [0, 0, -1], .1)!, get f() { return v(.7 * Math.sin((now - 37) * 12) + x * 3, 1, -.1) } })
  at('helper', 36.6, null, null)
  for (let k = 0; k < 4; k++) at('helper', 37.1 + k * .3, null, wave(k % 2 ? .08 : -.03))
  // Then both hands, out of step, as the child does it.
  const other = (x: number, y: number) => g(own('helper', -.28 - x, y, -.16), [-x * 6, 1, -.1], [0, 0, -1], .1)
  for (let k = 0; k < 5; k++) at('helper', 38.45 + k * .3, other(k % 2 ? .1 : -.03, k % 2 ? 1.34 : 1.2), wave(k % 2 ? -.05 : .08))
  at('helper', 39.9, null, null)
  // She claps along with the child's dance, on its beat and up beside her face where the lane can see it.
  const cheer = (side: number, apart: number) => g(own('helper', side * (apart - .025), .96 + apart * .5, -.28), [-side * .3, .7, -.7], [-side, 0, 0], .1)
  // Straight from waving to clapping.
  for (let k = -2; k < 5; k++) {
    at('helper', 41.6 + k * .6, cheer(-1, .16), cheer(1, .16))
    at('helper', 41.9 + k * .6, cheer(-1, 0), cheer(1, 0))
  }
  at('helper', 44.4, cheer(-1, .1), cheer(1, .1))
  at('helper', 44.9, null, null)
  at('helper', 45.7, null, null)
  const laying = (side: Side, y: number, spot: T.Vector3) => over(side, fixed(spot, 0, y, 0), y < .08 ? .25 : .6)
  const onTray = [v(TRAY_HOME.x, TRAY_HOME.y, TRAY_HOME.z + .09), v(TRAY_HOME.x, TRAY_HOME.y, TRAY_HOME.z - .09)]
  at('helper', 46.2, laying('L', .14, onTray[0]), laying('R', .14, onTray[1]))
  at('helper', 46.8, laying('L', .05, onTray[0]), laying('R', .05, onTray[1]))
  at('helper', 47.3, laying('L', .1, onTray[0]), laying('R', .1, onTray[1]))
  at('helper', LOOP, strands('L', .01, -.02), strands('R', .09, .02))
  // The child: waits with hands behind, points at the tray, claps, peeks over the table, takes the noodles and
  // nibbles them away.
  const kid = (x: number, y: number, z: number) => own('child', x, y, z)
  const behind = (s: number) => g(kid(s * .06, .46, .1), [-s * .5, -.8, 0], [0, 0, -1], .4)
  const clasp = (s: number) => g(kid(s * .025, .55, -.17), [-s * .7, -.3, -.7], [-s, 0, 0], .5)
  const chin = () => crew.worldToLocal(child.bones.chin.getWorldPosition(v())).add(v(0, -.015, -.06).applyAxisAngle(UP, yawOf('child')))
  // The child's own reach stops short of the palm, so this aims on past the chin to bring the noodles to the lips.
  const mouth = g(() => {
    const lips = chin(), from = crew.worldToLocal(child.bones.armR.getWorldPosition(v()))
    return lips.addScaledVector(lips.clone().sub(from).normalize(), .09).add(v(0, -.012, 0))
  }, [-.3, .7, -.3], [-.2, 0, 1], .7)
  const near = g(kid(.09, .76, -.2), [-.2, .1, -1], [-.2, 1, 0], .6)
  at('child', 0, null, null)
  // First it twirls right round on its toes, arms flung out.
  const spread = (s: number) => g(kid(s * .34, .7, -.02), [s, .15, -.1], [0, -1, 0], .15)
  at('child', 1.0, null, null)
  at('child', 1.5, spread(-1), spread(1))
  at('child', 3.0, spread(-1), spread(1))
  at('child', 3.6, null, null)
  // Down on the heels, poking at a scrap on the floor.
  const knee = g(kid(-.1, .27, -.16), [.3, -.7, -.6], [.3, -1, .2], .3)
  for (let i = 0; i < 7; i++) at('child', 5.2 + i * .3, knee, g(kid(.25, i % 2 ? .47 : .24, -.26), [-.2, i % 2 ? .1 : -.45, -1], [0, -1, i % 2 ? .1 : .45], .1))
  at('child', 8, null, null)
  // Waiting is dull: it has a run of little hops, its arms flapping, while the maker looks its way.
  const HOPS = [9.2, 11.9] as const, hopAt = () => Math.abs(Math.sin((now - HOPS[0]) * Math.PI / .45))
  const wings = (s: number) => g(() => kid(s * (.24 + .07 * hopAt()), .52 + .42 * hopAt(), -.06)(), [s, .35, -.2], [0, -1, 0], .2)
  at('child', HOPS[0] + .15, wings(-1), wings(1))
  at('child', HOPS[1] - .15, wings(-1), wings(1))
  at('child', 12.4, behind(-1), behind(1))
  at('child', 13.5, behind(-1), behind(1))
  // Turned to the lane, it plays peekaboo: hands over its eyes, then flung open, twice.
  const hide = (side: number) => g(kid(side * .055, .9, -.2), [-side * .25, 1, 0], [0, 0, 1], .05)
  const boo = (side: number) => g(kid(side * .3, .86, -.13), [side * .5, 1, 0], [0, 0, -1], .05)
  at('child', 12.9, null, null)
  for (const t of [13.4, 14.7]) {
    at('child', t, hide(-1), hide(1))
    at('child', t + .5, hide(-1), hide(1))
    at('child', t + .7, boo(-1), boo(1))
    at('child', t + 1.1, boo(-1), boo(1))
  }
  at('child', 16.2, null, null)
  // She sees the tray coming, bounces and waves at the helper with both hands.
  const up = (s: number, out: boolean) => g(kid(s * (out ? .31 : .1), out ? .9 : 1.04, -.15), [s * (out ? .8 : -.1), 1, -.2], [0, 0, -1], .1)
  at('child', 16.4, null, null)
  for (let i = 0; i < 7; i++) at('child', 16.9 + i * .28, up(-1, i % 2 === 0), up(1, i % 2 === 1))
  at('child', 19.4, null, null)
  at('child', 20.6, null, null)
  at('child', 21.4, clasp(-1), g(kid(.1, .84, -.3), [0, .25, -1], [-1, 0, 0], .2))
  // The pointing hand jabs at the noodles as the tray comes by.
  for (const [t, up] of [[21.9, .9], [22.25, .83], [22.6, .91], [22.95, .84]]) at('child', t, clasp(-1), g(kid(.11, up, -.3), [0, .3, -1], [-1, 0, 0], .2))
  at('child', 23.2, clasp(-1), g(kid(.12, .88, -.3), [0, .35, -1], [-1, 0, 0], .2))
  // As the fresh nests come off the tray it hops round to the lane and cheers, arms pumping.
  const cheers = (s: number, high: boolean) => g(kid(s * (high ? .32 : .2), high ? 1.02 : .72, -.1), [s * .4, 1, -.1], [0, 0, -1], high ? .1 : .7)
  for (let i = 0; i < 9; i++) at('child', 23.7 + i * .3, cheers(-1, i % 2 === 0), cheers(1, i % 2 === 1))
  at('child', 26.7, clasp(-1), clasp(1))
  at('child', 27.4, clasp(-1), clasp(1))
  // She waves the helper off, one arm high and the other still held.
  for (let i = 0; i < 9; i++) at('child', 28.1 + i * .27, clasp(-1), up(1, i % 2 === 0))
  at('child', 31, null, null)
  // She pats the table edge while she waits to be noticed.
  for (let i = 0; i <= 6; i++) at('child', 31.9 + i * .28, null, g(fixed(v(.33, i % 2 ? 1.06 : .875, i % 2 ? -1.14 : -1.2)), [.5, i % 2 ? 1 : 0, -.6], [0, -1, i % 2 ? -.6 : 0], .2))
  const offer = g(kid(.08, .86, -.3), [-.2, .5, -.8], [-.2, 1, 0], .2)
  at('child', 34.8, null, offer)
  at('child', 36.05, null, offer)
  at('child', 36.7, g(kid(-.02, .74, -.22), [.6, 0, -.8], [0, 1, 0], .3), near)
  // Three bites.
  for (const [i, t] of [37.8, 39.1, 40.4].entries()) {
    at('child', t, null, mouth)
    at('child', t + .35, null, mouth)
    if (i < 2) at('child', t + .85, null, near)
  }
  const tummy = (a: number) => g(kid(-.02 + .04 * Math.cos(a), .52 + .04 * Math.sin(a), -.15), [.8, -.4, -.4], [0, 0, 1], .1)
  // Then it does a full-tummy dance: rubbing with one hand, the other waving high.
  for (let i = 0; i <= 8; i++) at('child', 41.6 + i * .3, tummy(i * 1.6), g(kid(i % 2 ? .24 : .34, i % 2 ? 1.0 : .82, -.1), [i % 2 ? .3 : .8, 1, -.2], [0, 0, -1], .1))
  // It finishes with a deep bow to the lane, arms swept out behind, and comes up with them high.
  const swept = (s: number) => g(kid(s * .3, .52, .08), [s * .6, -.6, .4], [0, 0, 1], .1)
  const ta = (s: number) => g(kid(s * .3, 1.0, -.06), [s * .6, 1, -.1], [0, 0, -1], .05)
  at('child', 44.3, null, null)
  at('child', 44.9, swept(-1), swept(1))
  at('child', 45.2, swept(-1), swept(1))
  at('child', 45.7, ta(-1), ta(1))
  at('child', 46.8, ta(-1), ta(1))
  at('child', 47.4, null, null)
  at('child', LOOP, null, null)
  for (const name of ['maker', 'helper', 'child'] as const) for (const side of ['L', 'R'] as const) tracks[name][side].sort((a, b) => a[0] - b[0])

  // The nest she winds, and the one already drying that it joins.
  const wound = make(props.nest()), dried = make(props.nest())
  dried.position.copy(SPARE)

  // The rubber ball she squats to play with. It stays where she leaves it.
  const BALL = v(-.41, .065, -.8)
  const ball = make(new T.Group().add(
    new T.Mesh(new T.SphereGeometry(.065, 16, 10), new T.MeshStandardMaterial({ color: '#2f7fb8', roughness: .55 })),
    new T.Mesh(new T.TorusGeometry(.061, .009, 6, 20), new T.MeshStandardMaterial({ color: '#e8e2c8', roughness: .6 }))))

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
  plans.push([treat, [[0, null], [31.7, ['maker', 'R']], [36, ['child', 'R']], [40.9, null]]])
  // Nests 2 and 3 come back onto the tray as she lays them there.
  for (const i of [2, 3]) plans[i][1].push([46.8, slot(i === 2 ? -.09 : .09)])
  // How far the paper's sides are folded over, and whether a sheet is out.
  const folds = (t: number, from: number) => [ease((t - from - 2.75) / .7), ease((t - from - 3.55) / .7)]

  const palmAt = (name: Name, side: Side) => people[name].palm(side)
  const childPalm = () => crew.worldToLocal(palmAt('child', 'R'))

  const gaze = (name: Name, target: T.Vector3, weight: number, down = 0) => people[name].gaze(target, weight, down)
  const during = (t: number, from: number, to: number, soft = .6) => ease((t - from) / soft) * ease((to - t) / soft)
  const headOf = (name: Name) => v(people[name].root[0], name === 'child' ? 1.0 : name === 'helper' ? 1.15 : 1.5, people[name].root[1])

  // Hops and sways on top of the take.
  function toddle(t: number, clock: number) {
    const { bones } = child
    const skip = during(t, 2.6, 7, .8) + during(t, 14.5, 19, .8)
    const hop = Math.abs(Math.sin(t * 5)) * (during(t, 28.1, 30.6, .3) + .6 * during(t, 41.2, 44.6, .5))
    const jumps = during(t, 16.8, 18.8, .3), peek = during(t, 13.1, 14.3, .3) + during(t, 14.8, 15.8, .25)
    bones.hips.position.y += .07 * peek
    bones.head.rotation.z += .28 * during(t, 13.5, 14.3, .25) - .28 * during(t, 15.0, 15.8, .25)
    bones.hips.position.y += .08 * Math.abs(Math.sin((t - 16.9) * Math.PI / .56)) * jumps
    bones.head.rotation.z += .14 * Math.sin((t - 16.9) * Math.PI / .28) * jumps
    const shift = Math.sin(clock * .9) * (1 - during(t, 31, 41, .8))
    // Up on the toes to see over the table.
    bones.hips.position.y += .03 * hop + .045 * during(t, 31.8, 34.2, .6) + .02 * Math.abs(Math.sin((t - 31.9) * Math.PI / .56)) * during(t, 31.9, 33.6, .2)
    bones.hips.position.x = .018 * shift
    bones.torso.rotation.z += .08 * Math.sin(clock * 2.3) * skip - .05 * shift
  }

  const biting = (t: number) => Math.max(...[37.8, 39.1, 40.4].map(at => during(t, at - .35, at + .7, .35)))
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
    for (const name of ['maker', 'helper', 'child'] as const) people[name].stand(t, clock, name === 'maker' ? .025 * wrapping * Math.abs(rock) + .03 * tug : name === 'child' ? (0.24 - .022 * Math.cos((t - 5.5) * Math.PI / .3)) * during(t, 4.7, 7.6, .6) + .06 * (1 - Math.abs(Math.sin((t - 9.2) * Math.PI / .45))) * during(t, 9.3, 11.9, .25) : name === 'helper' ? -.4 * Math.min(0, load(t)) : 0, name === 'maker' ? .05 * wrapping * rock : 0)
    maker.bones.torso.rotation.y += .12 * wrapping * rock
    maker.bones.torso.rotation.z -= .08 * wrapping * rock
    maker.bones.torso.rotation.x += .22 * tug
    const shake = during(t, 1.2, 2.2, .35) + during(t, 13.2, 14.2, .35)
    maker.bones.torso.rotation.x += .24 * shake
    maker.bones.head.rotation.x += .12 * shake
    maker.bones.head.rotation.z += .08 * wrapping * rock
    toddle(t, clock)
    // The twirl: once right round, pattering up and down. Its own heading turns too, so arms and eyes go with it.
    const spin = 2 * Math.PI * ease((t - 1.35) / 1.75)
    people.child.root[2] += spin
    child.model.rotation.y += spin
    child.model.position.y += .035 * Math.abs(Math.sin((t - 1.35) * Math.PI / .22)) * during(t, 1.35, 3.1, .25)
    // And for its peekaboo.
    const playing = during(t, 12.8, 16.4, .5), turnBy = Math.atan2(Math.sin(Math.PI - people.child.root[2]), Math.cos(Math.PI - people.child.root[2])) * playing
    people.child.root[2] += turnBy
    child.model.rotation.y += turnBy
    // Round to face the lane to share the good news, and back again.
    const round_ = during(t, 23.2, 27.2, .55), away = Math.atan2(Math.sin(Math.PI - people.child.root[2]), Math.cos(Math.PI - people.child.root[2])) * round_
    people.child.root[2] += away
    child.model.rotation.y += away
    child.model.position.y += .08 * Math.abs(Math.sin((t - 23.7) * Math.PI / .6)) * during(t, 23.3, 26.5, .3)
    // Off the floor at the top of each hop, knees giving as it lands.
    const hopping = during(t, 9.3, 11.9, .25), air = Math.abs(Math.sin((t - 9.2) * Math.PI / .45))
    child.model.position.y += .11 * air * hopping
    child.bones.head.rotation.z += .14 * hopping * Math.sin((t - 9.2) * Math.PI / .45)
    const cheering = during(t, 23.6, 26.5, .3), pump = Math.sin((t - 23.7) * Math.PI / .6)
    child.bones.torso.rotation.z += .2 * cheering * pump
    child.bones.head.rotation.z -= .12 * cheering * pump
    // The dance after its noodles: bouncing on the spot, body swinging one way and head the other.
    child.model.position.y += .07 * Math.abs(Math.sin((t - 45.7) * Math.PI / .34)) * during(t, 45.7, 47.1, .25)
    const dancing = during(t, 41.6, 44.1, .3), beat = Math.sin((t - 41.6) * Math.PI / .6)
    child.model.position.y += .11 * Math.abs(beat) * dancing
    child.bones.torso.rotation.z += .34 * beat * dancing
    child.bones.head.rotation.z -= .2 * beat * dancing
    child.bones.torso.rotation.x += (0.75 - .07 * Math.cos((t - 5.5) * Math.PI / .3)) * during(t, 4.7, 7.6, .6)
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
    // The child answers the helper's wave, holding the noodles up and jiggling them.
    const show = g(round('child', .34 + .08 * Math.sin((t - 37.9) * 11), 1.04, -.04), [.4 * Math.sin((t - 37.9) * 11), 1, -.2], [0, 0, -1], .6)
    people.child.arms(t, tracks.child, 0, [{ side: 'R', grasp: childs, weight: hello }, { side: 'R', grasp: show, weight: during(t, 37.9, 39.5, .35) * (1 - hello) }], true)
    // Who looks at what.
    const paper = PAPER.clone(), her = headOf('helper'), him = headOf('maker'), small = headOf('child')
    const working = 1 - Math.max(during(t, 9.8, 12), during(t, 20.6, 27), during(t, 32.4, 39.8), during(t, 42, 45.4))
    // Thanking her, his shoulders come round with his eyes, and he nods.
    people.maker.who.bones.torso.rotation.y += .4 * during(t, 26.8, 28.6, .65) * Math.sign(Math.sin(Math.atan2(people.maker.root[0] - her.x, people.maker.root[1] - her.z) - people.maker.root[2]))
    gaze('maker', paper, .7 * working, -.06)
    gaze('maker', her, during(t, 20.4, 22.4) + during(t, 26.2, 28.7))
    people.maker.who.bones.head.rotation.x -= .22 * during(t, 27.6, 28.1, .25)
    gaze('maker', MEET, during(t, 22.2, 23.4) + during(t, 25.7, 26.8, .4))
    gaze('maker', STOCK[0], .7 * during(t, 23.6, 24.8, .4))
    gaze('maker', small.clone().setY(1.02), during(t, 32.6, 39.6))
    // Setting the nests down, he looks over at the child's cheering, grins and nods.
    const pleased = during(t, 23.8, 25.5, .4)
    // His chest comes part of the way, so the neck is not wrung.
    people.maker.who.bones.torso.rotation.y += .45 * pleased * Math.sign(Math.sin(Math.atan2(people.maker.root[0] - small.x, people.maker.root[1] - small.z) - people.maker.root[2]))
    gaze('maker', small.clone().setY(1.0), .85 * pleased)
    people.maker.who.bones.head.rotation.x -= .26 * (during(t, 24.4, 24.75, .18) + during(t, 24.85, 25.2, .18))
    if (pleased > 0) faces[0]({ smile: pleased, brows: .8 * pleased, gasp: 0 })
    gaze('maker', small, .7 * during(t, 9.6, 12))
    // Straightening from the pat, the maker finds the helper waving and nods.
    gaze('maker', her, during(t, 39.2, 40.6, .4))
    gaze('maker', small.clone().setY(.9), during(t, 42.1, 46.6, .5))
    people.maker.who.bones.head.rotation.x -= .24 * during(t, 39.7, 40.2, .25)
    // As the child peeks, he looks round over his shoulder and nods.
    gaze('maker', small.clone().setY(.95), .75 * during(t, 13.5, 15.5, .5) + .6 * during(t, 17.1, 18.5, .4))
    // She arches into her stretch, chin up.
    const stretch = during(t, 8.9, 10.9, .6)
    people.helper.who.bones.head.rotation.x += .3 * stretch
    people.helper.who.bones.head.rotation.z += .14 * stretch * Math.sin((t - 8.9) * 3)
    // It chews each mouthful, head bobbing.
    const chewing = during(t, 38.15, 38.95, .2) + during(t, 39.45, 40.25, .2) + during(t, 40.75, 41.5, .2)
    people.child.who.bones.head.rotation.x += .13 * chewing * Math.sin(t * 17)
    people.child.who.bones.head.rotation.z += .09 * chewing * Math.sin(t * 8.5)
    // Head back to blow the smoke up.
    people.maker.who.bones.head.rotation.x += .36 * during(t, 41.0, 42.7, .5)
    people.maker.who.bones.neck.rotation.x += .16 * during(t, 41.0, 42.7, .5)
    people.maker.who.bones.torso.rotation.y += -.45 * during(t, 13.4, 15.6, .6) - .28 * during(t, 17, 18.6, .5)
    people.maker.who.bones.head.rotation.x -= .22 * (during(t, 14.4, 14.9, .25) + during(t, 17.7, 18.2, .25))
    // He rolls his head under the wrist, against the way it goes.
    people.maker.who.bones.head.rotation.y += (-.3 + .6 * ease((t - 10.6) / .7)) * during(t, 10.3, 11.6, .3)
    // Clapping for the child, he rocks from side to side with it and grins.
    const along = during(t, 42, 47.4, .4), sway = Math.sin((t - 41.6) * Math.PI / .6)
    const body = people.maker.who.bones
    body.torso.rotation.z += .11 * sway * along
    body.head.rotation.z += .16 * sway * along
    if (along > 0) faces[0]({ smile: along, brows: .7 * along, gasp: 0 })
    // A wide smile out from behind the cartons.
    const beam = during(t, 36.6, 39.8, .5)
    faces[1]({ smile: .5 * beam, brows: beam, gasp: .25 * beam })
    // Hips and shoulders swing with the waving, up on the toes at each beat.
    helper.bones.head.rotation.z += .14 * beam * Math.cos((t - 37) * 5.2)
    helper.bones.torso.rotation.z += .13 * beam * Math.sin((t - 37) * 5.2)
    helper.bones.hips.position.x -= .035 * beam * Math.sin((t - 37) * 5.2)
    helper.bones.hips.position.y += .03 * beam * Math.abs(Math.sin((t - 37) * 5.2))
    // Over the tray she grins at its cheering and bobs her head to it.
    const tickled = during(t, 23.8, 26.4, .4)
    helper.bones.head.rotation.z += .2 * tickled * Math.sin((t - 23.7) * Math.PI / .6)
    if (tickled > 0) faces[1]({ smile: tickled, brows: .8 * tickled, gasp: 0 })
    // Clapping, she sways with the child and grins.
    const joins = during(t, 40.2, 44.9, .4), lilt = Math.sin((t - 41.6) * Math.PI / .6)
    helper.bones.torso.rotation.z += .14 * joins * lilt
    helper.bones.head.rotation.z += .16 * joins * lilt
    helper.bones.hips.position.y += .025 * joins * Math.abs(lilt)
    if (joins > 0) faces[1]({ smile: .5 * joins, brows: joins, gasp: .2 * joins })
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
    gaze('child', PAPER, during(t, -1, 1.4) + during(t, 11.8, 13) + during(t, 47, 49))
    gaze('child', him, during(t, 9.1, 11.9, .3))
    // Full, she rubs her tummy and beams out at the lane.
    gaze('child', v(-.6, .8, 0), during(t, 41.2, 44.2, .5) + during(t, 45.8, 47.4, .35))
    child.bones.head.rotation.z += .16 * Math.sin(clock * 5) * during(t, 41.6, 44, .5)
    gaze('child', v(-.39, 0, -.8), during(t, 4.5, 7.4))
    gaze('child', him, during(t, 3, 4.5) + during(t, 7.6, 9) + during(t, 14.3, 14.8) + during(t, 34, 37.5))
    // Eating, she holds her face up to the lane.
    gaze('child', v(-.6, .95, 0), during(t, 37.4, 41.2, .4))
    gaze('child', v(-.3, .9, .5), during(t, 13, 16.3, .4))
    gaze('child', her, during(t, 16.3, 19.2, .4))
    gaze('child', her, during(t, 19, 23.4, .5) + during(t, 26.8, 28))
    gaze('child', v(-.3, 1.0, .5), during(t, 23.3, 26.9, .5))
    gaze('child', her, during(t, 27.6, 30.8, .4))
    gaze('child', v(.45, .9, -1.0), during(t, 30.8, 33.8, .4))
    gaze('child', her, during(t, 37.9, 39.4, .35))
    child.bones.torso.rotation.x -= .75 * during(t, 44.4, 45.5, .4)
    child.bones.head.rotation.x -= .25 * during(t, 44.4, 45.5, .4)
    // The maker answers the bow with a nod.
    maker.bones.head.rotation.x -= .26 * during(t, 45.25, 45.85, .25)
    child.bones.torso.rotation.z += .14 * during(t, 37.9, 39.5, .35) * Math.sin((t - 37.9) * 5.5)
    child.bones.head.rotation.x -= .4 * biting(t)
    child.bones.torso.rotation.x += .14 * biting(t)
    // Under the pats she tips her head into his hand and wriggles.
    child.bones.head.rotation.z += during(t, 37.2, 39, .3) * (.2 + .05 * Math.sin(clock * 11))
    // Chin up as she waves, so her eyes are seen. This goes after the gaze, which would overwrite it.
    helper.bones.head.rotation.x += .3 * beam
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
      tray.position.y -= .014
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
          if (thing === treat) {
            if (who === 'child') {
              const b = child.bones.handR
              thing.position.copy(crew.worldToLocal(b.getWorldPosition(v()).lerp(b.localToWorld(holdOf('R')), .45)))
            }
            thing.position.y -= .03
            // It goes down a bite at a time.
            thing.scale.setScalar(who === 'child' ? 1 - .25 * ((t2 > 38 ? 1 : 0) + (t2 > 39.3 ? 1 : 0) + (t2 > 40.6 ? 1 : 0)) : 1)
            continue
          }
          // A thing in one hand hangs beside the palm, towards the middle.
          thing.position.add(v((side === 'L' ? .05 : -.05) * (nests.includes(thing) ? 0 : 1), 0, 0).applyAxisAngle(UP, yawOf(who)))
        }
        thing.position.y -= .045
        thing.rotation.y = yawOf(who)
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
    wound.visible = t > 2.6 && t < 6.9
    if (wound.visible) {
      const held = crew.worldToLocal(palmAt('helper', 'L')).add(crew.worldToLocal(palmAt('helper', 'R'))).multiplyScalar(.5)
      held.y -= .04
      // It fattens as she winds, and comes to rest on the one below.
      wound.position.copy(WIND).setY(TROUGH.y + .045).lerp(held, ease((t - 2.8) / .4)).lerp(held, ease((t - 5.2) / .6)).lerp(SPARE, ease((t - 6.6) / .25))
      wound.scale.setScalar(.35 + .65 * ease((t - 2.6) / 2.4))
      wound.rotation.y = 4 * Math.min(t, 5.2)
    }
    // Its face: delight at its games and its food, the mouth wide for each bite and working as it chews.
    const joy = Math.min(1, during(t, 1.3, 3.3, .4) + during(t, 9.3, 12, .4) + during(t, 23.4, 26.9, .4) + during(t, 14, 16, .25) + during(t, 37.5, 42, .4))
    const wide = during(t, 37.6, 38.1, .2) + during(t, 38.9, 39.4, .2) + during(t, 40.2, 40.7, .2)
    const jaw = (during(t, 38.15, 38.95, .2) + during(t, 39.45, 40.25, .2) + during(t, 40.75, 41.5, .2)) * Math.abs(Math.sin(t * 11))
    for (const face of childFaces) {
      const set = (name: string, amount: number) => { if (name in face.morphTargetDictionary!) face.morphTargetInfluences![face.morphTargetDictionary![name]] = amount }
      set('smile', joy); set('brows', .8 * joy)
      // Otherwise its mouth and frown are left to its idle round.
      if (joy > 0) { set('aa', Math.max(wide, .55 * jaw)); set('pp', .5 * jaw); set('frown', 0); set('knit', 0); set('worry', 0) }
    }
    // Each bite takes a mouthful out of what it holds.
    const bitten = [38.05, 39.35, 40.65].filter(at => t >= at).length
    treat.children[0].scale.setScalar(.5 - .12 * bitten)
    // Under their hand it dribbles: it rides the palm at the top of each stroke, is pushed to the floor and comes back up.
    const play = during(t, 5.1, 7.4, .3)
    const paw = crew.worldToLocal(palmAt('child', 'R'))
    const stroke = ((t - 5.5) / .6 % 1 + 1) % 1, flight = Math.min(1, Math.abs(stroke - .5) / .35)
    const bounced = BALL.y + Math.max(0, paw.y - .06 - BALL.y) * Math.sin(flight * Math.PI / 2)
    ball.position.copy(BALL).lerp(v(paw.x, bounced, paw.z), play)
    ball.rotation.set(.3 + 2 * play * Math.sin(t * 5), t > 5.1 ? 3 * ease((t - 5.1) / 2.3) : 0, .5)
    // Strands hang from their fingers while they work the trough: they draw out of the dough as the hands lift, sag in
    // loose waves and swing, the lower ones lagging behind.
    for (const [i, side] of (['L', 'R'] as const).entries()) {
      const from = crew.worldToLocal(palmAt('helper', side)), working = t < 5.3 || t > 11.2 && t < 14.2 || t > 47.5
      const hank = strandsIn[i]
      hank.visible = working && from.y > TROUGH.y + .02
      if (!hank.visible) continue
      for (let k = 0; k < STRANDS; k++) {
        const a = k * 2.4, wide = .012 + .012 * (k % 3), top = v(from.x + Math.cos(a) * wide, from.y, from.z + Math.sin(a) * wide * 1.6)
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
