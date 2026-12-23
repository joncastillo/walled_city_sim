// The barber and the customer of the salon in Mei's building: what they do, against the props that are placed there.
// Everything is in metres from the shop's inside north-west corner, a east and b south, so it moves with the shop.
// The day is one fixed loop, so any moment of it can be replayed and scored (tools-project/motion/score.mjs).
import * as T from 'three'
import { person } from '../../../../components/characters/people'
import { customer } from '../../../../components/characters/worker/customer'
import { broom } from '../../../../components/household/broom'
import { box, rod, paint } from '../../../../engine/objects'
import { salonPlaces as places } from './salon-places'
import { ease, keyed, plant, type Key, type Pose, type Spot, type Tool } from './salon-pose'
import walkData from './salon-walks.json'

type Station = keyof typeof places.stations
const walks = walkData as unknown as Record<string, number[][]>
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)

// The barber's own things, sized to be seen in the hand.
function tools() {
  const steel = new T.MeshStandardMaterial({ color: '#b9bcb6', roughness: .3, metalness: .85 })
  const make = (build: (g: T.Group) => void) => { const g = new T.Group(); build(g); return g }
  const comb = () => make(g => {
    box(g, [0, 0, 0], [.14, .02, .004], paint('#1c1b19'))
    for (let k = 0; k < 20; k++) box(g, [-.063 + k * .0066, -.017, 0], [.002, .016, .003], paint('#1c1b19'))
  })
  const scissors = () => make(g => {
    for (const s of [-1, 1]) {
      const half = new T.Group()
      box(half, [.05, 0, 0], [.09, .008, .003], steel)
      const ring = new T.Mesh(new T.TorusGeometry(.016, .004, 6, 14), paint(s > 0 ? '#9b2a22' : '#1c1b19'))
      ring.position.set(-.03, s * .006, 0)
      half.add(ring)
      half.rotation.z = s * .16
      half.name = 'blade'
      g.add(half)
    }
  })
  const spray = () => make(g => {
    const green = new T.MeshStandardMaterial({ color: '#639249', roughness: .35 })
    rod(g, [0, -.09, 0], [0, .03, 0], .042, green, 16)
    rod(g, [0, .03, 0], [0, .09, 0], .022, '#191812', 12)
    box(g, [0, .1, -.015], [.028, .028, .085], paint('#191812'))
  })
  const curler = () => make(g => rod(g, [-.03, 0, 0], [.03, 0, 0], .02, '#792a21', 10))
  return { comb, scissors, spray, curler }
}

// post is his place in the room's plan [a, b, radius], moved with him so the player cannot walk through him.
export function salonDay(origin: { x: number, z: number }, shop: T.Object3D, low: boolean, post: number[]) {
  const at = (a: number, y: number, b: number) => v(origin.x + a, y, origin.z + b)
  const self = person('barber', { top: '#e6dfcf', bottom: '#37353a', rolled: true })
  const { model, bones } = self
  model.name = 'salon-barber'
  model.updateMatrixWorld(true)
  const hipHeight = bones.hips.position.y - .012
  bones.hips.position.y = hipHeight
  model.updateMatrixWorld(true)
  const sole = bones.ankleL.getWorldPosition(v()).y + .012

  const client = customer()
  const seat = at(places.client[0], .008, places.client[1])
  client.model.position.copy(seat)
  // The customer's turning joint is the head bone, with the face's base below it.
  const neck = client.person.bones.head, chin = client.person.bones.chin
  // Points on the customer's head follow it as it bows and turns.
  const head = (x: number, y: number, z: number): Spot => () => neck.localToWorld(v(chin.position.x + x, chin.position.y + y, chin.position.z + z))

  // The props he takes up. The ones lying in the shop are hidden while he holds them.
  const rack = shop.getObjectByName('salon-spray'), laidComb = shop.getObjectByName('salon-comb'), stowed = shop.getObjectByName('salon-broom')
  if (!rack || !laidComb || !stowed) throw Error('The salon is missing its spray bottle, comb or broom')
  const make = tools()
  const held = { comb: make.comb(), scissors: make.scissors(), spray: make.spray(), curler: make.curler() }
  const inHand = { comb: held.comb, scissors: held.scissors, spray: held.spray, curler: held.curler }
  const tray = at(places.tray[0], places.tray[1], places.tray[2])
  const laidScissors = make.scissors()
  laidScissors.rotation.set(-Math.PI / 2, 0, .6)
  laidScissors.position.copy(tray).y += .002
  const sweeping = broom()
  sweeping.visible = false

  shop.updateMatrixWorld(true)
  const stowedBase = stowed.getWorldPosition(v())
  const stowedGrip = stowed.localToWorld(v(.076, 1.15, 0))
  const stowedTurn = stowed.getWorldQuaternion(new T.Quaternion())
  const stowedAxis = stowedGrip.clone().sub(stowedBase).normalize()
  const sprayAt = rack.getWorldPosition(v()).add(v(0, .1, 0))
  const combAt = laidComb.getWorldPosition(v()).add(v(0, .01, 0))

  // A point beside, above and ahead of the barber where he stands now.
  const own = (x: number, y: number, z: number): Spot => () => model.localToWorld(v(x, y, z))
  const fixed = (p: T.Vector3): Spot => () => p
  const ready: Pose = {
    R: own(.17, 1.01, -.24), L: own(-.17, .99, -.2), lean: -.03, turn: 0, nod: -.05, look: 0, crouch: 0, gripR: .45, gripL: .35,
  }

  // The broom runs from its head on the floor to the upper hand.
  type Broom = { foot: T.Vector3, top: T.Vector3 }
  const lerp = (a: Broom, b: Broom, t: number): Broom => ({ foot: a.foot.clone().lerp(b.foot, t), top: a.top.clone().lerp(b.top, t) })
  const atRest = (): Broom => ({ foot: stowedBase.clone(), top: stowedGrip.clone() })
  const carried = (): Broom => ({ foot: model.localToWorld(v(.08, .07, -.55)), top: model.localToWorld(v(.07, 1.12, -.24)) })
  const grips = (now: () => Broom): { R: Spot, L: Spot } => ({
    R: () => now().top,
    L: () => { const { foot, top } = now(), length = top.distanceTo(foot); return top.clone().lerp(foot, Math.min(.5, .25 / length)) },
  })
  let broomNow: Broom | null = null

  type Beat = {
    name: string, seconds: number, station: Station, to?: Station,
    pose?: (t: number) => Pose, holdR: [number, Tool][], holdL: [number, Tool][],
    broom?: (t: number) => Broom, client: 'watch' | 'bow' | 'read',
  }
  const beats: Beat[] = []
  let holdR: Tool = 'comb', holdL: Tool = null

  function act(name: string, station: Station, seconds: number, keys: Key[], more: {
    wave?: (t: number, pose: Pose, weight: number) => void, broom?: (t: number) => Broom, client?: Beat['client'],
  } = {}) {
    const curve = keyed([[0, {}], ...keys, [seconds, ready]], ready)
    const changes = (side: 'holdR' | 'holdL', start: Tool): [number, Tool][] => {
      const list: [number, Tool][] = [[0, start]]
      for (const [t, key] of keys) if (side in key) list.push([t, key[side]!])
      return list
    }
    const R = changes('holdR', holdR), L = changes('holdL', holdL)
    holdR = R[R.length - 1][1]
    holdL = L[L.length - 1][1]
    beats.push({
      name, station, seconds, holdR: R, holdL: L, broom: more.broom, client: more.client ?? 'watch',
      pose(t) {
        const pose = curve(t)
        more.wave?.(t, pose, ease(Math.min(t, seconds - t) / .8))
        return pose
      },
    })
  }
  function walk(to: Station, client: Beat['client'] = 'watch') {
    const from = beats[beats.length - 1].to ?? beats[beats.length - 1].station
    const clip = walks[from + '-' + to]
    beats.push({ name: 'walk ' + from + ' to ' + to, station: from, to, seconds: clip ? (clip.length - 1) / 30 : .5,
      holdR: [[0, holdR]], holdL: [[0, holdL]], client })
  }
  const nudge = (spot: Spot, x: number, y: number, z: number): Spot => () => spot().clone().add(v(x, y, z))

  // 1. Take rollers from the tray at his side and wind them on.
  const take = { turn: -.85, lean: -.2, nod: -.35, look: -.25 }
  const work = { turn: 0, lean: -.2, nod: -.3 }
  const crown = head(.03, .25, .05), side = head(.11, .17, .03)
  act('set curlers', 'home', 10, [
    [1.2, { ...take, L: ready.L, R: ready.R }],
    [2, { turn: -.55, R: ready.R, L: nudge(fixed(tray), 0, .04, .05), gripL: .7 }],
    [2.3, { holdL: 'curler' }],
    [3.6, { ...work, R: side, L: crown, gripL: .7, gripR: .6 }],
    [5.2, { R: nudge(side, 0, .03, 0), L: nudge(crown, 0, -.015, 0) }],
    [5.4, { holdL: null }],
    [6.2, { turn: -.55, lean: -.2, R: ready.R, L: nudge(fixed(tray), 0, .04, .05) }],
    [6.5, { holdL: 'curler' }],
    [7.8, { ...work, R: side, L: crown }],
    [8.8, { L: nudge(crown, -.02, -.02, 0) }],
    [9, { holdL: null }],
  ])
  // 2. Comb a lock through and check it.
  act('comb', 'home', 7, [
    [1.3, { ...work, R: head(.04, .25, .08), L: head(-.09, .17, .06), gripL: .7, gripR: .7 }],
    [5.6, { lean: -.18, nod: -.34 }],
  ], {
    wave(t, pose, w) {
      // Down through the lock, then gently back up.
      const u = (t * .55) % 1, here = pose.R
      const stroke = u < .66 ? ease(u / .66) : 1 - ease((u - .66) / .34)
      pose.R = () => here().clone().add(v(0, (.02 - .11 * stroke) * w, .03 * Math.sin(stroke * Math.PI) * w))
    },
  })
  act('check in the mirror', 'home', 4.5, [
    [1.1, { turn: -.5, look: -.55, nod: .02, lean: -.02, L: own(-.14, 1.02, -.2) }],
    [3.2, { look: -.7, nod: -.06 }],
  ])
  // 3. Round behind the chair to trim the hair at the nape.
  const together = { R: own(.04, 1.08, -.26), L: own(-.04, 1.08, -.26), nod: -.3 }
  act('take the scissors', 'home', 3.6, [
    [.8, together],
    [.95, { holdL: 'comb', holdR: null }],
    [2.2, { turn: -.75, lean: -.18, nod: -.35, R: nudge(fixed(tray), 0, .035, .02), L: ready.L, gripR: .65 }],
    [2.4, { holdR: 'scissors' }],
  ])
  walk('behind', 'bow')
  const napeL = head(-.045, .035, .105), napeR = head(.05, .05, .1)
  act('trim the nape', 'behind', 11, [
    [1.8, { lean: -.24, nod: -.4, R: napeR, L: napeL, gripL: .6, gripR: .65 }],
    [5.2, { R: nudge(napeR, .025, .01, 0), L: nudge(napeL, -.03, .005, 0) }],
    [6.4, { lean: -.1, nod: -.25, R: nudge(napeR, .03, -.02, .09), L: nudge(napeL, -.03, -.02, .09) }],
    [7.8, { lean: -.24, nod: -.4, R: nudge(napeR, -.04, .015, 0), L: nudge(napeL, .035, .01, 0) }],
    [9.6, {}],
  ], {
    client: 'bow',
    wave(t, pose, w) {
      // Snips in bunches, with the comb lifting the hair between them.
      const snip = Math.max(0, Math.sin(t * 9)) * (Math.sin(t * 1.9) > -.2 ? 1 : 0)
      const right = pose.R
      pose.gripR = pose.gripR - .25 * snip * w
      pose.R = () => right().clone().add(v(.012 * Math.sin(t * 9) * w, .007 * Math.sin(t * 1.9) * w, 0))
    },
  })
  walk('home', 'watch')
  act('put the scissors back', 'home', 3.6, [
    [1.3, { turn: -.75, lean: -.18, nod: -.35, R: nudge(fixed(tray), 0, .035, .02), L: ready.L }],
    [1.5, { holdR: null }],
    [2.6, together],
    [2.75, { holdR: 'comb', holdL: null }],
  ])
  // 4. Fetch the setting lotion from the counter, mist the rollers and take it back.
  const swap = (name: string, down: 'comb' | 'spray', up: 'comb' | 'spray') => {
    const spot = { comb: fixed(combAt), spray: fixed(sprayAt) }
    act(name, 'counter', 4.2, [
      [1.2, { R: spot[down], L: ready.L, lean: -.26, nod: -.42, turn: down === 'comb' ? -.12 : .05 }],
      [1.35, { holdR: null }],
      [1.9, { R: nudge(spot[down], 0, .09, .08), lean: -.14 }],
      [2.7, { R: spot[up], lean: -.26, turn: up === 'comb' ? -.12 : .05, gripR: .72 }],
      [2.85, { holdR: up }],
      [3.5, { R: nudge(spot[up], 0, .1, .1), lean: -.1 }],
    ], { client: 'read' })
  }
  walk('counter', 'read')
  swap('comb down, lotion up', 'comb', 'spray')
  walk('home')
  const mist = nudge(head(.02, .26, 0), .2, 0, .02)
  act('mist the rollers', 'home', 7, [
    [1.4, { lean: -.12, nod: -.28, R: mist, L: head(-.11, .2, .02), gripL: .15, gripR: .6 }],
    [3.4, { R: nudge(mist, .0, .035, -.09) }],
    [5.4, { R: nudge(mist, .0, -.02, .09) }],
  ], { wave(t, pose) { pose.gripR = pose.gripR + .2 * Math.max(0, Math.sin(t * 6.5)) } })
  walk('counter', 'read')
  swap('lotion back, comb up', 'spray', 'comb')
  walk('home')
  act('wipe his hands and rest', 'home', 6, [
    [1.3, { R: own(.06, 1.08, -.24), L: own(-.05, 1.05, -.24), lean: -.02, nod: -.3, gripR: .6, gripL: .6 }],
    [3.4, {}],
    [4.4, { R: own(.23, .93, -.05), L: own(-.22, 1, -.14), nod: .03, look: .35, lean: .02 }],
  ], {
    wave(t, pose, w) {
      if (t > 3.4) return
      const rub = .028 * Math.sin(t * 7) * w, right = pose.R, left = pose.L
      pose.R = () => right().clone().add(v(0, rub, 0))
      pose.L = () => left().clone().add(v(0, -rub, 0))
    },
  })
  // 5. Put the comb in his pocket, fetch the broom and sweep the cuttings behind the chair.
  act('pocket the comb', 'home', 2.4, [
    [1.1, { R: own(.17, .9, -.1), nod: -.25 }],
    [1.25, { holdR: null }],
  ])
  walk('broom', 'read')
  act('take the broom', 'broom', 3.6, [
    [1.6, { ...grips(atRest), lean: -.22, nod: -.3, gripR: .85, gripL: .85 }],
    [1.8, { holdR: 'broom' }],
    [3.6, { ...grips(carried) }],
  ], { client: 'read', broom: t => lerp(atRest(), carried(), ease((t - 1.8) / 1.6)) })
  beats[beats.length - 1].pose = keyed([[0, {}], [1.6, { ...grips(atRest), lean: -.22, nod: -.3, gripR: .85, gripL: .85 }],
    [1.8, {}], [3.6, { ...grips(carried), lean: -.04, nod: -.1 }]], ready)
  const carry: Pose = { ...ready, ...grips(carried), gripR: .85, gripL: .85 }
  walk('sweep', 'read')
  // Head strokes from in front of him towards his left, then lift and set back.
  const stroke = (t: number): Broom => {
    const each = 2.1, n = Math.floor(t / each), u = t / each - n
    const push = u < .68 ? ease(u / .68) : 1 - ease((u - .68) / .32)
    const lift = u < .68 ? 0 : .045 * Math.sin(Math.PI * (u - .68) / .32)
    const reach = [-.66, -.6, -.7, -.62, -.66][n % 5]
    const foot = model.localToWorld(v(.2 - .38 * push, .004 + lift, reach + .06 * push))
    const top = model.localToWorld(v(.1 - .08 * push, 1.08 + .01 * push, -.25))
    return { foot, top }
  }
  const sweeps = (t: number) => lerp(carried(), stroke(Math.max(0, t - 1.2)), ease(t / 1.2) * ease((12 - t) / 1.2))
  beats.push({
    name: 'sweep', station: 'sweep', seconds: 12, client: 'read', holdR: [[0, 'broom']], holdL: [[0, null]], broom: sweeps,
    pose(t) {
      const w = ease(t / 1.2) * ease((12 - t) / 1.2), u = (t % 2.1) / 2.1
      return { ...carry, ...grips(() => sweeps(t)), lean: -.04 - .2 * w, nod: -.1 - .3 * w,
        turn: w * .22 * (u < .68 ? ease(u / .68) * 2 - 1 : 1 - ease((u - .68) / .32) * 2), look: 0, crouch: .025 * w }
    },
  })
  walk('broom', 'read')
  act('stand the broom up', 'broom', 3.6, [], { client: 'read' })
  Object.assign(beats[beats.length - 1], {
    holdR: [[0, 'broom'], [2, null]], broom: (t: number) => lerp(carried(), atRest(), ease(t / 1.8)),
    pose: keyed([[0, { ...grips(carried), gripR: .85, gripL: .85 }], [1.8, { ...grips(atRest), lean: -.22, nod: -.3 }],
      [2, {}], [3.6, ready]], ready),
  })
  holdR = null
  walk('home', 'watch')
  act('take the comb out', 'home', 2.4, [
    [1.1, { R: own(.17, .9, -.1), nod: -.25 }],
    [1.25, { holdR: 'comb' }],
  ])
  // While the broom is carried its grips replace the hanging arms.
  const carrying = (beat: Beat) => beat.holdR[0][1] === 'broom' && !beat.pose

  const starts: number[] = []
  let loop = 0
  for (const beat of beats) { starts.push(loop); loop += beat.seconds }

  const talk: Pose = { ...ready, R: own(.22, 1.06, -.26), L: own(-.2, .99, -.16), nod: 0, lean: -.03 }
  const pick = (list: [number, Tool][], t: number) => list.reduce((now, [from, tool]) => t >= from ? tool : now, list[0][1])
  const stance = (station: Station) => {
    const { at: [a, b], face: [x, z] } = places.stations[station]
    return { a, b, yaw: Math.atan2(-x, -z) }
  }
  const ankleL = v(), ankleR = v()

  // Set the whole salon to one moment of the loop. talking and watching are 0 to 1.
  const read = { weight: 0, page: 0 }
  function seek(time: number, talking = 0, watch: T.Vector3 | null = null, clock = time) {
    const now = ((time % loop) + loop) % loop
    let i = beats.length - 1
    while (starts[i] > now) i--
    const beat = beats[i], t = now - starts[i]

    // Feet and body first: the hands' targets are measured from them.
    let a: number, b: number, yaw: number, bob = 0, stride = 0
    let left = 0, right = 0
    const clip = beat.to ? walks[beat.station + '-' + beat.to] : null
    if (clip) {
      const f = Math.min(clip.length - 2, Math.floor(t * 30)), s = Math.min(1, t * 30 - f)
      const row = clip[f].map((x, c) => x + (clip[f + 1][c] - x) * s)
      ;[a, b, yaw, bob] = row
      ankleL.copy(at(row[4], sole + row[6], row[5]))
      ankleR.copy(at(row[7], sole + row[9], row[8]))
      left = -(ankleL.x - origin.x - a) * Math.sin(yaw) - (ankleL.z - origin.z - b) * Math.cos(yaw)
      right = -(ankleR.x - origin.x - a) * Math.sin(yaw) - (ankleR.z - origin.z - b) * Math.cos(yaw)
      stride = ease(Math.min(t, beat.seconds - t) / .45)
    } else {
      ({ a, b, yaw } = stance(beat.station))
      const cos = Math.cos(yaw), sin = Math.sin(yaw)
      ankleL.copy(at(a - .11 * cos, sole, b + .11 * sin))
      ankleR.copy(at(a + .11 * cos, sole, b - .11 * sin))
    }
    model.position.copy(at(a, 0, b))
    model.rotation.y = yaw
    model.updateMatrixWorld(true)

    let pose: Pose
    if (beat.pose) pose = beat.pose(t)
    else if (carrying(beat)) pose = { ...carry }
    else {
      // Arms hang and swing against the legs, easing out of and back into the ready pose.
      const hang = { R: own(.25, .77, -.02 - .4 * left), L: own(-.25, .77, -.02 - .4 * right) }
      pose = { ...ready, nod: -.04, lean: -.04, gripR: beat.holdR[0][1] ? .7 : .3, gripL: beat.holdL[0][1] ? .7 : .3 }
      for (const hand of ['R', 'L'] as const) {
        const up = ready[hand], down = hang[hand]
        // A bottle is carried up in front, not swung.
        const keep = hand === 'R' && beat.holdR[0][1] === 'spray'
        if (!keep) pose[hand] = () => up().clone().lerp(down(), stride)
      }
    }
    if (talking > 0 && !clip) {
      const mix = (x: number, y: number) => x + (y - x) * talking
      const R = pose.R, L = pose.L, broomed = beat.holdR[0][1] === 'broom'
      pose = { ...pose, lean: mix(pose.lean, talk.lean), turn: mix(pose.turn, 0), nod: mix(pose.nod, 0), look: mix(pose.look, 0) }
      if (!broomed) {
        pose.R = () => R().clone().lerp(talk.R(), talking)
        pose.L = () => L().clone().lerp(talk.L(), talking)
      }
    }

    const quiet = low ? 0 : 1
    const breath = Math.sin(clock * 1.5) * quiet
    bones.hips.position.set(0, hipHeight + bob - pose.crouch, -.16 * Math.min(0, pose.lean))
    bones.torso.rotation.set(pose.lean + breath * .006, pose.turn, .012 * Math.sin(clock * .37) * quiet)
    model.updateMatrixWorld(true)
    plant(bones, 'L', ankleL, yaw)
    plant(bones, 'R', ankleR, yaw)
    // Looking at someone takes over from the work.
    let look = pose.look, nod = pose.nod
    if (watch) {
      const to = model.worldToLocal(watch.clone())
      const toward = T.MathUtils.clamp(Math.atan2(-to.x, -to.z) - pose.turn, -.95, .95)
      const w = Math.max(talking, .001)
      look += (toward - look) * w
      nod += (-.05 - nod) * w
    }
    bones.neck.rotation.set(nod * .4, look * .4, 0)
    bones.head.rotation.set(nod * .6 - pose.lean * .5, look * .6, 0)
    model.updateMatrixWorld(true)

    // The customer: settled, watching him in the glass, bowing for the scissors or reading.
    customerAt(beat, i, t, clock, model.position, watch)

    const toolR = pick(beat.holdR, t), toolL = pick(beat.holdL, t)
    broomNow = beat.broom ? beat.broom(t) : toolR === 'broom' ? carried() : null
    model.updateMatrixWorld(true)
    self.reach('R', pose.R().clone())
    self.reach('L', pose.L().clone())
    self.close('R', pose.gripR)
    self.close('L', pose.gripL)
    model.updateMatrixWorld(true)
    hold(toolR, toolL)
    for (const blade of held.scissors.children) blade.rotation.z = Math.sign(blade.rotation.z || 1) * (.04 + .22 * Math.max(0, pose.gripR - .35))
    sweeping.visible = !!broomNow && (toolR === 'broom' || beat.name === 'take the broom' && t >= 1.8)
    stowed!.visible = !sweeping.visible
    if (broomNow && sweeping.visible) {
      sweeping.position.copy(broomNow.foot)
      const axis = broomNow.top.clone().sub(broomNow.foot).normalize()
      sweeping.quaternion.setFromUnitVectors(stowedAxis, axis).multiply(stowedTurn)
    }
    return { beat: beat.name, index: i, t, walking: !!clip, toolR, toolL, pose }
  }

  function hold(right: Tool, left: Tool) {
    for (const [name, object] of Object.entries(inHand)) {
      const side = right === name ? 'R' : left === name ? 'L' : null
      object.visible = !!side
      if (!side) continue
      const hand = bones[`hand${side}`]
      if (object.parent !== hand) hand.add(object)
      object.position.set(0, -.075, -.015)
      object.rotation.set(0, name === 'comb' || name === 'curler' ? Math.PI / 2 : 0, name === 'scissors' ? -Math.PI / 2 : 0)
      // The bottle stays upright with its nozzle forward.
      if (name === 'spray') object.quaternion.copy(hand.getWorldQuaternion(new T.Quaternion()).invert())
        .multiply(new T.Quaternion().setFromAxisAngle(v(0, 1, 0), model.rotation.y))
    }
    rack!.visible = right !== 'spray'
    laidComb!.visible = right !== 'comb'
    laidScissors.visible = right !== 'scissors'
  }

  // Head, shoulders and hands of the customer.
  const reading = magazine()
  function customerAt(beat: Beat, i: number, t: number, clock: number, barber: T.Vector3, watch: T.Vector3 | null) {
    const before = beats[(i + beats.length - 1) % beats.length].client
    const s = ease(t / 1.6)
    const amount = (kind: Beat['client']) => (before === kind ? 1 - s : 0) + (beat.client === kind ? s : 0)
    const bow = amount('bow'), readw = amount('read'), still = 1 - bow - readw
    client.model.worldToLocal(tmp.copy(barber))
    const follow = T.MathUtils.clamp(Math.atan2(-tmp.x, -tmp.z), -.45, .45) * (tmp.z < .1 ? 1 : .25)
    // A shift in the chair now and then.
    const shift = Math.sin(clock * .47) ** 15 * (low ? 0 : 1)
    client.model.rotation.set(0, .025 * shift * still, 0)
    client.model.position.copy(seat)
    client.model.position.y += .004 * shift
    let yaw = follow * still + .05 * Math.sin(clock * .29) * still
    const pitch = -.05 + .022 * Math.sin(clock * .4) - .3 * bow - .3 * readw
    if (watch) {
      client.model.worldToLocal(tmp.copy(watch))
      const to = T.MathUtils.clamp(Math.atan2(-tmp.x, -tmp.z), -.79, .79)
      if (tmp.lengthSq() < 3.24 && tmp.z < .2) yaw += (to - yaw) * (1 - bow)
    }
    neck.rotation.set(pitch, yaw * (1 - bow), .02 * shift)
    client.model.updateMatrixWorld(true)
    read.weight = readw
    reading.update(readw, clock)
    if (client.person.talking) neck.rotation.x += .08 + .032 * Math.sin(clock * 4)
  }
  const tmp = v()

  function magazine() {
    const hands = person('barber', { top: '#b68c8a', bottom: '#3e3536' })
    hands.model.traverse(o => { if ((o as T.SkinnedMesh).isMesh) o.visible = o.name.startsWith('barberLimbs') })
    delete hands.model.userData.entity
    delete hands.model.userData.live
    // Sat in the chair inside the cape, so only the forearms come out.
    hands.model.position.set(0, -.4, -.02)
    client.model.add(hands.model)
    const book = new T.Group()
    const paper = new T.MeshLambertMaterial({ color: '#d8c7a4', side: T.DoubleSide })
    const ink = new T.MeshLambertMaterial({ color: '#8d3829', side: T.DoubleSide })
    for (const s of [-1, 1]) {
      const page = new T.Group()
      const sheet = new T.Mesh(new T.PlaneGeometry(.13, .19), paper)
      sheet.position.x = s * .065
      const print = new T.Mesh(new T.PlaneGeometry(.09, .075), ink)
      print.position.set(s * .065, .035, .001)
      page.add(sheet, print)
      page.rotation.y = -s * .14
      book.add(page)
    }
    const leaf = new T.Mesh(new T.PlaneGeometry(.125, .185), paper)
    const turning = new T.Group()
    leaf.position.x = .0625
    turning.add(leaf)
    turning.position.z = .002
    book.add(turning)
    client.model.add(book)
    const lap = v(0, .845, -.31)
    return {
      update(w: number, clock: number) {
        book.position.copy(lap).lerp(v(0, .93, -.33), w)
        book.rotation.set(-Math.PI / 2 + .75 * w, 0, 0)
        const page = (clock % 6.5) / 1.1
        turning.visible = w > .9 && page < 1
        turning.rotation.y = -Math.PI * ease(page)
        hands.model.visible = w > .02
        if (!hands.model.visible) return
        client.model.updateMatrixWorld(true)
        for (const [side, s] of [['L', -1], ['R', 1]] as const) {
          const grip = book.localToWorld(v(s * .12, -.045, -.012))
          const under = client.model.localToWorld(v(s * .12, .78, -.08))
          hands.reach(side, under.lerp(grip, w))
          hands.close(side, .55)
        }
      },
    }
  }

  for (const object of [held.comb, held.scissors, held.spray, held.curler]) object.visible = false

  let time = 0, talking = 0, attending = false, since = 0, greeting = 0, close = false
  const eye = v(), next = v()
  function update(clock: number, dt: number, eyeAt: T.Vector3) {
    since += dt
    // The cheap path: a dozen poses a second and no breathing, sway or shifting.
    if (low && since < 1 / 12) return
    const step = Math.min(.1, since)
    since = 0
    eye.copy(eyeAt)
    const near = eye.distanceToSquared(model.position) < 1.9 ** 2
    if (near && !close) greeting = 2.6
    close = near
    greeting -= step
    talking = T.MathUtils.damp(talking, attending ? 1 : 0, 4, step)
    if (talking < .002) talking = 0
    const state = seek(time, talking, attending || greeting > 0 ? eye : null, clock)
    post[0] = model.position.x - origin.x
    post[1] = model.position.z - origin.z
    // He stops to talk once any walk is done, and waits while somebody stands where he is going.
    let blocked = false
    if (state.walking) {
      seek(time + .5, talking, null, clock)
      next.copy(model.position)
      seek(time, talking, attending || greeting > 0 ? eye : null, clock)
      blocked = Math.hypot(next.x - eye.x, next.z - eye.z) < .42 && Math.abs(eye.y - 1.4) < .8
    }
    if (!blocked && !(attending && !state.walking)) time += step
    self.update(clock, step)
    client.person.update(clock, step)
  }

  return {
    model, client, extras: [laidScissors, sweeping], person: self, update, seek, beats, starts, duration: loop,
    held, targets: { tray, spray: sprayAt, comb: combAt, stowedGrip },
    attend(on: boolean) { attending = on },
    get broom() { return broomNow },
    read,
  }
}
export type SalonDay = ReturnType<typeof salonDay>
